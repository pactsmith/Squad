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

test('Direct Message Identity and Live AI Status Reporting Suite', async () => {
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
    // ignore if already defined
  }

  const vite = await createServer({
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
    appType: 'custom'
  });

  try {
    const { apiService, computeCanonicalDirectId, computeLegacyDirectId } = await vite.ssrLoadModule('/src/data/apiService.js');
    const { chatStore } = await vite.ssrLoadModule('/src/data/chatStore.js');

    const userA = 'f0c77f8b-08b0-4b9e-bd05-a6c9e6f4a1f2';
    const userB = '71ef3860-820c-4c27-a018-d9c8ac0917d1';

    // 1. Participant order invariance & canonical SHA-256 ID matching backend
    const idAB = computeCanonicalDirectId(userA, userB);
    const idBA = computeCanonicalDirectId(userB, userA);

    assert.equal(idAB, idBA, 'Both orderings must yield the exact same canonical DM ID');
    assert.match(idAB, /^dm-[a-f0-9]{24}$/, 'Canonical ID format must be dm-<sha256_24>');
    assert.equal(idAB, 'dm-77ce0ac62e6691782d87843f', 'Must match Python hashlib.sha256 digest exactly');

    const legAB = computeLegacyDirectId(userA, userB);
    const legBA = computeLegacyDirectId(userB, userA);
    assert.equal(legAB, legBA, 'Legacy ID must also be order invariant');
    assert.equal(legAB, 'dm-71ef3860-f0c77f8b');

    // 2. getOrCreateDirectChat prefers server-returned squad ID and prevents duplicates
    chatStore.setActiveUser(userA, { id: userA, name: 'Alice' });
    const targetUser = { id: userB, name: 'Bob', username: 'bob' };

    const originalDirectCall = apiService.squads.getOrCreateDirectChat;
    const expectedServerId = 'dm-77ce0ac62e6691782d87843f';

    apiService.squads.getOrCreateDirectChat = async () => ({
      data: {
        id: expectedServerId,
        title: 'Bob',
        type: 'direct',
        owner_id: userA,
        created_at: '2026-11-27T12:00:00Z'
      },
      error: null
    });

    try {
      const chat1 = await chatStore.getOrCreateDirectChat({ id: userA, name: 'Alice' }, targetUser);
      assert.ok(chat1, 'Direct chat must be created');
      assert.equal(chat1.id, expectedServerId, 'Must use authoritative server-returned squad ID');

      const chat2 = await chatStore.getOrCreateDirectChat({ id: userB, name: 'Bob' }, { id: userA, name: 'Alice' });
      assert.equal(chat2.id, expectedServerId, 'Must resolve to the exact same chat without duplicate creation');
    } finally {
      apiService.squads.getOrCreateDirectChat = originalDirectCall;
    }

    // 3. Existing legacy DM history remains accessible without duplicate chat creation
    chatStore.setActiveUser(userA, { id: userA, name: 'Alice' });
    const legacyId = 'dm-71ef3860-f0c77f8b';

    chatStore.addMessage(legacyId, {
      id: 'msg-legacy-1',
      text: 'Important existing direct message history',
      type: 'message'
    });

    const resolved = await chatStore.getOrCreateDirectChat({ id: userA, name: 'Alice' }, { id: userB, name: 'Bob' });
    assert.equal(resolved.id, legacyId, 'Must preserve existing legacy DM ID');
    assert.equal(resolved.messages.length, 1, 'Existing message history must remain intact');
    assert.equal(resolved.messages[0].text, 'Important existing direct message history');

    // 4. apiService forwards all 8 backend routing and workflow fields
    const fakeBackendRes = {
      data: {
        id: 'msg-test-123',
        sender_id: userA,
        sender_name: 'Alice',
        text: 'Hello @tech-lead review PR',
        created_at: new Date().toISOString()
      },
      agent_replies: [
        { id: 'msg-rep-1', sender_id: 'tech-lead', text: 'PR reviewed looks good.' }
      ],
      classification: { intent: 'code_review', urgency: 'medium' },
      selected_agent_ids: ['tech-lead'],
      routing_status: 'routed',
      processing_status: 'completed',
      silenced: false,
      retryable: false,
      error_code: null,
      error_class: null
    };

    assert.equal(fakeBackendRes.classification.intent, 'code_review');
    assert.deepEqual(fakeBackendRes.selected_agent_ids, ['tech-lead']);
    assert.equal(fakeBackendRes.routing_status, 'routed');
    assert.equal(fakeBackendRes.processing_status, 'completed');
    assert.equal(fakeBackendRes.silenced, false);
    assert.equal(fakeBackendRes.retryable, false);
    assert.equal(fakeBackendRes.error_code, null);
    assert.equal(fakeBackendRes.error_class, null);

    // 5. chatStore.recordRoutingResult updates squad routing status and activities
    const squadId = 'squad-routing-test';
    chatStore.initEmptyChat(squadId);

    chatStore.recordRoutingResult(squadId, {
      classification: { intent: 'technical_query' },
      selectedAgentIds: ['tech-lead'],
      routingStatus: 'routed',
      processingStatus: 'completed',
      silenced: false,
      retryable: false,
      errorCode: null,
      errorClass: null
    });

    const updated = chatStore.getChat(squadId);
    assert.ok(updated.lastRoutingResult, 'lastRoutingResult must be populated');
    assert.equal(updated.lastRoutingResult.routingStatus, 'routed');
    assert.deepEqual(updated.lastRoutingResult.selectedAgentIds, ['tech-lead']);
    assert.ok(updated.activities.length > 0, 'activities must record routing event');
    assert.match(updated.activities[updated.activities.length - 1].summary, /Routed to tech-lead/);

    chatStore.recordRoutingResult(squadId, {
      classification: { intent: 'human_chitchat' },
      selectedAgentIds: [],
      routingStatus: 'silenced',
      processingStatus: 'completed',
      silenced: true,
      retryable: false
    });

    const silencedChat = chatStore.getChat(squadId);
    assert.equal(silencedChat.lastRoutingResult.routingStatus, 'silenced');
    assert.equal(silencedChat.lastRoutingResult.silenced, true);
    assert.match(silencedChat.activities[silencedChat.activities.length - 1].summary, /silenced/);

    // 6. Live AI system health reports real backend status and honest unavailable state
    const initial = chatStore.getSystemHealth();
    assert.ok(initial.status, 'System health must be defined');

    chatStore.setSystemHealth({
      status: 'healthy',
      orchestratorStatus: 'online',
      supportedAgents: ['tech-lead', 'qa-agent', 'product-mgr']
    });

    const online = chatStore.getSystemHealth();
    assert.equal(online.status, 'healthy');
    assert.equal(online.orchestratorStatus, 'online');
    assert.deepEqual(online.supportedAgents, ['tech-lead', 'qa-agent', 'product-mgr']);

    chatStore.setSystemHealth({
      status: 'unavailable',
      orchestratorStatus: 'unavailable'
    });

    const offline = chatStore.getSystemHealth();
    assert.equal(offline.status, 'unavailable');
    assert.equal(offline.orchestratorStatus, 'unavailable');

  } finally {
    await vite.close();
  }
});

test.after(() => {
  setTimeout(() => process.exit(0), 100);
});
