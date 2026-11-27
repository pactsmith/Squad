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
  } finally {
    await vite.close();
  }
});
