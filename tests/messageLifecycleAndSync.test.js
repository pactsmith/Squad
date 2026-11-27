import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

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

function createVirtualDomGlobals(initialStorage = {}) {
  const storage = createStorageStub(initialStorage);
  const windowListeners = new Map();
  const docListeners = new Map();
  try {
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true },
      configurable: true,
      writable: true
    });
  } catch (e) {
    // ignore
  }

  globalThis.localStorage = storage;
  globalThis.window = {
    localStorage: storage,
    location: { origin: 'http://localhost:3000' },
    navigator: globalThis.navigator,
    addEventListener(ev, fn) { windowListeners.set(ev, fn); },
    removeEventListener(ev) { windowListeners.delete(ev); }
  };
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener(ev, fn) { docListeners.set(ev, fn); },
    removeEventListener(ev) { docListeners.delete(ev); }
  };
  return storage;
}

test('Message Lifecycle: Error differentiation, optimistic rendering, server reconciliation, and durable retention', async () => {
  const storage = createVirtualDomGlobals();

  const viteServer = await createServer({
    root: rootDir,
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    plugins: [
      {
        name: 'test-env-override',
        config() {
          return {
            define: {
              'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://test-example.supabase.co'),
              'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-anon-key-12345'),
              'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://localhost:8000/api/v1')
            }
          };
        }
      }
    ]
  });

  try {
    const { backendRequest, apiService } = await viteServer.ssrLoadModule('/src/data/apiService.js');
    const {
      chatStore,
      FAILED_MESSAGES_STORAGE_KEY,
      getDurableFailedMessagesMap,
      saveDurableFailedMessage,
      removeDurableFailedMessage
    } = await viteServer.ssrLoadModule('/src/data/chatStore.js');
    const { syncManager } = await viteServer.ssrLoadModule('/src/data/syncManager.js');

    // ==========================================
    // 1. DIFFERENTIATE ERRORS
    // ==========================================
    // A. Network unavailable (navigator.onLine = false)
    globalThis.navigator.onLine = false;
    const netRes = await backendRequest('/test-network');
    assert.equal(netRes.errorType, 'network');
    assert.equal(netRes.isNetworkError, true);
    assert.equal(netRes.isRetryable, true);
    globalThis.navigator.onLine = true;

    // Mock fetch for HTTP response differentiation
    const originalFetch = globalThis.fetch;

    // B. Request Timeout
    globalThis.fetch = async () => {
      const abortErr = new Error('The user aborted a request.');
      abortErr.name = 'AbortError';
      throw abortErr;
    };
    const timeoutRes = await backendRequest('/test-timeout');
    assert.equal(timeoutRes.errorType, 'timeout');
    assert.equal(timeoutRes.isTimeout, true);
    assert.equal(timeoutRes.status, 408);
    assert.equal(timeoutRes.isRetryable, true);

    // C. HTTP 400 Validation Error
    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      json: async () => ({ detail: 'Missing required field' })
    });
    const valRes = await backendRequest('/test-400');
    assert.equal(valRes.errorType, 'validation');
    assert.equal(valRes.status, 400);
    assert.equal(valRes.isRetryable, false);

    // D. HTTP 401 Auth Error
    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({ detail: 'Invalid token' })
    });
    const authRes = await backendRequest('/test-401');
    assert.equal(authRes.errorType, 'auth');
    assert.equal(authRes.status, 401);
    assert.equal(authRes.isRetryable, false);

    // E. HTTP 403 Permission Error
    globalThis.fetch = async () => ({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      json: async () => ({ detail: 'Admin permission required' })
    });
    const forRes = await backendRequest('/test-403');
    assert.equal(forRes.errorType, 'forbidden');
    assert.equal(forRes.status, 403);
    assert.equal(forRes.isRetryable, false);

    // F. HTTP 404 Missing Squad
    globalThis.fetch = async () => ({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: async () => ({ detail: 'Squad not found' })
    });
    const notFoundRes = await backendRequest('/test-404');
    assert.equal(notFoundRes.errorType, 'not_found');
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.isRetryable, false);

    // G. HTTP 500 Backend Error
    globalThis.fetch = async () => ({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: async () => ({ detail: 'Agent workflow worker crashed' })
    });
    const srvRes = await backendRequest('/test-500');
    assert.equal(srvRes.errorType, 'server_error');
    assert.equal(srvRes.status, 500);
    assert.equal(srvRes.isRetryable, true); // Manual retry supported

    // Restore fetch
    globalThis.fetch = originalFetch;

    // ==========================================
    // 2. RELIABLE MESSAGE LIFECYCLE & RECONCILIATION
    // ==========================================
    const testSquadId = 'sq-lifecycle-1';
    chatStore.setActiveUserId('user-alice');
    // Initialize squad in store with user-alice as member
    chatStore.addMessage(testSquadId, {
      id: 'init-msg-1',
      text: 'Existing squad message',
      status: 'sent',
      senderId: 'user-alice'
    });

    // Step A: Optimistic addition in 'sending' status
    const clientMsgId = 'msg-opt-12345';
    const optimisticMsg = {
      id: clientMsgId,
      clientMsgId,
      text: 'Hello from optimistic state',
      sender: 'Alice',
      senderId: 'user-alice',
      isSelf: true,
      status: 'sending'
    };
    chatStore.addMessage(testSquadId, optimisticMsg);

    const chatAfterOptimistic = chatStore.getChat(testSquadId);
    const addedOpt = chatAfterOptimistic.messages.find((m) => m.id === clientMsgId);
    assert.ok(addedOpt, 'Optimistic message must be in store');
    assert.equal(addedOpt.status, 'sending', 'Status must be sending');

    // Step B: Server reconciliation (server confirms message with backend UUID)
    const serverConfirmedMsg = {
      id: 'server-uuid-9999',
      client_message_id: clientMsgId,
      text: 'Hello from optimistic state',
      sender: 'Alice',
      senderId: 'user-alice',
      created_at: new Date().toISOString(),
      is_self: true
    };
    chatStore.reconcileMessage(testSquadId, clientMsgId, serverConfirmedMsg);

    const chatAfterReconcile = chatStore.getChat(testSquadId);
    // There must NOT be duplicate messages!
    const matchingMsgs = chatAfterReconcile.messages.filter(
      (m) => m.id === 'server-uuid-9999' || m.id === clientMsgId || m.clientMsgId === clientMsgId
    );
    assert.equal(matchingMsgs.length, 1, 'Reconciliation must replace optimistic message without duplicating');
    assert.equal(matchingMsgs[0].id, 'server-uuid-9999');
    assert.equal(matchingMsgs[0].status, 'sent', 'Status must transition to sent');

    // ==========================================
    // 3. FAILED MESSAGE STATE & DURABLE RETENTION
    // ==========================================
    const failedMsgId = 'msg-opt-failed-1';
    chatStore.addMessage(testSquadId, {
      id: failedMsgId,
      clientMsgId: failedMsgId,
      text: 'Message that encountered HTTP 500',
      sender: 'Alice',
      senderId: 'user-alice',
      isSelf: true,
      status: 'sending'
    });

    // Mark failed with HTTP 500
    chatStore.markMessageFailed(testSquadId, failedMsgId, {
      error: 'Backend server error (HTTP 500). Please try again.',
      errorType: 'server_error',
      status: 500,
      isRetryable: true
    });

    const chatAfterFail = chatStore.getChat(testSquadId);
    const failedMsg = chatAfterFail.messages.find((m) => m.id === failedMsgId);
    assert.ok(failedMsg, 'Failed message must be present in chat');
    assert.equal(failedMsg.status, 'failed');
    assert.equal(failedMsg.errorType, 'server_error');
    assert.equal(failedMsg.isRetryable, true);

    // Verify durable storage (localStorage)
    const storedFailedMap = getDurableFailedMessagesMap();
    assert.ok(storedFailedMap[testSquadId], 'Failed message must be saved in localStorage');
    assert.ok(
      storedFailedMap[testSquadId].some((m) => m.id === failedMsgId),
      'Failed message must be saved with correct ID'
    );

    // ==========================================
    // 4. PRESERVE FAILED & PENDING MESSAGES ACROSS SYNC
    // ==========================================
    // Simulate setSquadMessages (as if loading fresh messages from Supabase)
    const freshServerMessages = [
      { id: 'server-msg-1', text: 'Message from another user', createdAt: new Date(Date.now() - 5000).toISOString() },
      { id: 'server-uuid-9999', text: 'Hello from optimistic state', createdAt: new Date(Date.now() - 2000).toISOString() }
    ];
    chatStore.setSquadMessages(testSquadId, freshServerMessages);

    const chatAfterServerSync = chatStore.getChat(testSquadId);
    const retainedFailed = chatAfterServerSync.messages.find((m) => m.id === failedMsgId);
    assert.ok(retainedFailed, 'Failed message MUST NOT be erased by server synchronization!');
    assert.equal(retainedFailed.status, 'failed');

    // ==========================================
    // 5. MANUAL RETRY FLOW
    // ==========================================
    // Transition to sending during retry
    chatStore.markMessageSending(testSquadId, failedMsgId);
    const chatRetrying = chatStore.getChat(testSquadId);
    assert.equal(
      chatRetrying.messages.find((m) => m.id === failedMsgId).status,
      'sending',
      'Retry must set message status back to sending'
    );

    // Confirm success upon retry
    chatStore.reconcileMessage(testSquadId, failedMsgId, {
      id: 'server-uuid-retried',
      text: 'Message that encountered HTTP 500',
      createdAt: new Date().toISOString()
    });

    const chatAfterRetrySuccess = chatStore.getChat(testSquadId);
    assert.ok(chatAfterRetrySuccess.messages.some((m) => m.id === 'server-uuid-retried'));
    assert.ok(!chatAfterRetrySuccess.messages.some((m) => m.id === failedMsgId));

    // Verify removed from durable failed storage
    const updatedFailedMap = getDurableFailedMessagesMap();
    const stillInFailed = (updatedFailedMap[testSquadId] || []).some((m) => m.id === failedMsgId);
    assert.equal(stillInFailed, false, 'Successfully retried message must be removed from durable failed storage');

    // ==========================================
    // 6. REALTIME DEDUPLICATION
    // ==========================================
    // Add another optimistic message
    const realOptId = 'msg-opt-realtime-test';
    chatStore.addMessage(testSquadId, {
      id: realOptId,
      clientMsgId: realOptId,
      text: 'Testing realtime deduplication',
      isSelf: true,
      status: 'sending'
    });

    // Realtime INSERT arrives with matching client_message_id
    chatStore.handleScopedMessageDelta({
      eventType: 'INSERT',
      new: {
        id: 'realtime-server-id-1',
        client_message_id: realOptId,
        squad_id: testSquadId,
        sender_id: 'user-alice',
        sender_name: 'Alice',
        text: 'Testing realtime deduplication',
        created_at: new Date().toISOString()
      }
    }, testSquadId);

    const chatAfterRealtime = chatStore.getChat(testSquadId);
    const matchingRealtime = chatAfterRealtime.messages.filter(
      (m) => m.id === 'realtime-server-id-1' || m.id === realOptId || m.clientMsgId === realOptId
    );
    assert.equal(matchingRealtime.length, 1, 'Realtime event must reconcile in place without duplicate');
    assert.equal(matchingRealtime[0].status, 'sent');

    // ==========================================
    // 7. ASK AI MODAL OPTIMISTIC PREVIEW
    // ==========================================
    const AskAiModalModule = await viteServer.ssrLoadModule('/src/components/AskAiModal.jsx');
    const AskAiModal = AskAiModalModule.default;
    const markup = renderToStaticMarkup(
      React.createElement(AskAiModal, {
        message: { id: 'ctx-msg-1', sender: 'Bob', text: 'Need deployment status' },
        onClose: () => {},
        onInsertMention: () => {},
        onSendPrompt: () => {}
      })
    );
    assert.match(markup, /Optimistic Message Preview/i);
    assert.match(markup, /Pending \/ Sending/i);
  } catch (err) {
    console.error('TEST ERROR DETAIL:', err);
    throw err;
  } finally {
    try {
      syncManager?.destroy?.({ skipOfflineUpdate: true });
    } catch (e) {
      // ignore
    }
    await viteServer.close();
  }
});

test.after(() => {
  setTimeout(() => process.exit(0), 100);
});
