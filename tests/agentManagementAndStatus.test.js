import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

function createStorageStub(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    get length() { return store.size; },
    key(i) { return Array.from(store.keys())[i] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); }
  };
}

test('Agent Management & Dynamic Status Suite', async (t) => {
  const storage = createStorageStub();
  try {
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      writable: true,
      configurable: true
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: storage,
      writable: true,
      configurable: true
    });
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true },
      writable: true,
      configurable: true
    });
  } catch (e) {
    // ignore
  }

  const vite = await createServer({
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
    appType: 'custom'
  });

  try {
    const { chatStore } = await vite.ssrLoadModule('/src/data/chatStore.js');
    const { isExecutableAgent, EXECUTABLE_AGENTS } = await vite.ssrLoadModule('/src/data/agentRegistry.js');

    await t.test('1. chatStore.addPermanentAgent and removePermanentAgent properly mutate squad agent pool', () => {
      const squadId = 'test-squad-agent-pool';
      chatStore.createSquad({
        title: 'Test Squad',
        description: 'For testing agents',
        permanentAgentIds: ['tech-lead']
      }, { id: 'test-user-1', name: 'Test User' });

      const chatBefore = chatStore.getChat(squadId) || Object.values(chatStore.getChats('test-user-1')).find(c => c.title === 'Test Squad');
      assert.ok(chatBefore, 'Squad must exist');
      const realSquadId = chatBefore.id;

      // Add QA Agent
      chatStore.addPermanentAgent(realSquadId, 'qa-agent');
      const chatAfterAdd = chatStore.getChat(realSquadId);
      assert.ok(chatAfterAdd.permanentAgentIds.includes('qa-agent'), 'qa-agent must be in permanentAgentIds');
      assert.ok(chatAfterAdd.permanentAgentIds.includes('tech-lead'), 'tech-lead must still be in permanentAgentIds');

      // Adding duplicate should not duplicate
      chatStore.addPermanentAgent(realSquadId, 'qa-agent');
      const chatDuplicateCheck = chatStore.getChat(realSquadId);
      assert.equal(chatDuplicateCheck.permanentAgentIds.filter(id => id === 'qa-agent').length, 1);

      // Add Product Manager
      chatStore.addPermanentAgent(realSquadId, 'product-mgr');
      assert.ok(chatStore.getChat(realSquadId).permanentAgentIds.includes('product-mgr'));

      // Remove QA Agent
      chatStore.removePermanentAgent(realSquadId, 'qa-agent');
      const chatAfterRemove = chatStore.getChat(realSquadId);
      assert.equal(chatAfterRemove.permanentAgentIds.includes('qa-agent'), false);
      assert.ok(chatAfterRemove.permanentAgentIds.includes('tech-lead'));
      assert.ok(chatAfterRemove.permanentAgentIds.includes('product-mgr'));
    });

    await t.test('2. isExecutableAgent accurately identifies backend executable agents vs template-only agents', () => {
      assert.ok(isExecutableAgent('tech-lead'));
      assert.ok(isExecutableAgent('qa-agent'));
      assert.ok(isExecutableAgent('product-mgr'));

      assert.equal(isExecutableAgent('workspace-router'), false);
      assert.equal(isExecutableAgent('security-agent'), false);
      assert.equal(isExecutableAgent('database-arch'), false);
      assert.equal(isExecutableAgent('non-existent'), false);
    });

    await t.test('3. Dynamic agent status reflects backend health and executable capabilities', () => {
      chatStore.setSystemHealth({
        status: 'healthy',
        orchestratorStatus: 'online',
        supportedAgents: ['tech-lead', 'qa-agent', 'product-mgr']
      });

      const health = chatStore.getSystemHealth();
      assert.equal(health.status, 'healthy');
      assert.equal(health.orchestratorStatus, 'online');
      assert.deepEqual(health.supportedAgents, ['tech-lead', 'qa-agent', 'product-mgr']);

      // Status resolution helper logic matching RightContextualPanel
      function resolveAgentStatus(agentId, sysHealth) {
        const isHealthy = sysHealth.status === 'healthy' || sysHealth.orchestratorStatus === 'online';
        const isExec = isExecutableAgent(agentId) || (sysHealth.supportedAgents || []).includes(agentId);
        if (isHealthy && isExec) return 'ONLINE';
        if (!isHealthy) return 'OFFLINE';
        return 'STANDBY';
      }

      assert.equal(resolveAgentStatus('tech-lead', health), 'ONLINE');
      assert.equal(resolveAgentStatus('qa-agent', health), 'ONLINE');
      assert.equal(resolveAgentStatus('product-mgr', health), 'ONLINE');
      assert.equal(resolveAgentStatus('database-arch', health), 'STANDBY');

      // Offline scenario
      const offlineHealth = { status: 'unavailable', orchestratorStatus: 'unavailable', supportedAgents: [] };
      assert.equal(resolveAgentStatus('tech-lead', offlineHealth), 'OFFLINE');
      assert.equal(resolveAgentStatus('qa-agent', offlineHealth), 'OFFLINE');
    });

    await t.test('4. Non-executable agents are strictly prevented from corrupting permanentAgentIds', () => {
      const squadId = 'test-squad-guard';
      chatStore.createSquad({
        title: 'Guard Squad',
        permanentAgentIds: ['qa-agent']
      }, { id: 'test-user-1', name: 'Test User' });

      const chat = Object.values(chatStore.getChats('test-user-1')).find(c => c.title === 'Guard Squad');
      assert.ok(chat);

      // Attempting to add template agent must be rejected
      chatStore.addPermanentAgent(chat.id, 'backend-eng');
      chatStore.addPermanentAgent(chat.id, 'security-agent');
      chatStore.addPermanentAgent(chat.id, 'database-arch');

      const chatAfterBadAdds = chatStore.getChat(chat.id);
      assert.equal(chatAfterBadAdds.permanentAgentIds.includes('backend-eng'), false);
      assert.equal(chatAfterBadAdds.permanentAgentIds.includes('security-agent'), false);
      assert.equal(chatAfterBadAdds.permanentAgentIds.includes('database-arch'), false);
      assert.deepEqual(chatAfterBadAdds.permanentAgentIds, ['qa-agent']);

      // Attempting to updatePermanentPool with mixed agents must filter out non-executable
      chatStore.updatePermanentPool(chat.id, ['qa-agent', 'backend-eng', 'tech-lead', 'security-agent']);
      const chatAfterMixedUpdate = chatStore.getChat(chat.id);
      assert.deepEqual(chatAfterMixedUpdate.permanentAgentIds, ['qa-agent', 'tech-lead']);
    });

    await t.test('5. chatStore.addMessage normalizes raw backend agent reply rows', () => {
      const squadId = 'test-squad-msg-norm';
      chatStore.createSquad({
        title: 'Norm Squad',
        permanentAgentIds: ['qa-agent']
      }, { id: 'test-user-1', name: 'Test User' });
      const chat = Object.values(chatStore.getChats('test-user-1')).find(c => c.title === 'Norm Squad');

      // Raw backend reply row
      const rawBackendReply = {
        id: 'agent-qa-agent-msg-12345',
        squad_id: chat.id,
        sender_id: 'qa-agent',
        sender_name: 'QA Agent',
        role_title: 'AI Specialist',
        text: 'Testing summary: All tests passed.',
        type: 'message',
        is_agent: true,
        agent_id: 'qa-agent',
        agent_type: 'reply',
        created_at: '2026-11-27T12:00:00.000Z'
      };

      chatStore.addMessage(chat.id, rawBackendReply);
      const stored = chatStore.getChat(chat.id).messages.find(m => m.id === 'agent-qa-agent-msg-12345');

      assert.ok(stored, 'Stored message must exist');
      assert.equal(stored.isAgent, true);
      assert.equal(stored.is_agent, true);
      assert.equal(stored.sender, 'QA Agent');
      assert.equal(stored.sender_name, 'QA Agent');
      assert.equal(stored.role, 'AI Specialist');
      assert.equal(stored.agentId, 'qa-agent');
      assert.equal(stored.text, 'Testing summary: All tests passed.');
      assert.ok(stored.time, 'time must be formatted');
    });
  } finally {
    await vite.close();
  }
});
