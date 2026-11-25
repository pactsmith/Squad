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

function createVirtualDomGlobals() {
  const storage = createStorageStub();
  const windowListeners = new Map();
  const docListeners = new Map();
  try {
    Object.defineProperty(globalThis.navigator, 'onLine', {
      value: true,
      configurable: true,
      writable: true
    });
  } catch (e) {
    // ignore if cannot define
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

function createEnvOverridePlugin(envValues) {
  return {
    name: 'test-env-override',
    config() {
      const define = {};
      for (const [k, v] of Object.entries(envValues)) {
        define[`import.meta.env.${k}`] = JSON.stringify(v);
      }
      return { define };
    }
  };
}

test('App renders Configuration Required gate when Supabase env vars are missing', async () => {
  createVirtualDomGlobals();
  const vite = await createServer({
    root: rootDir,
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true },
    appType: 'custom',
    plugins: [
      createEnvOverridePlugin({
        VITE_SUPABASE_URL: '',
        VITE_SUPABASE_ANON_KEY: ''
      })
    ]
  });

  try {
    const clientMod = await vite.ssrLoadModule('/src/data/supabaseClient.js');
    assert.equal(clientMod.isSupabaseConfigured, false);
    assert.equal(clientMod.supabase, null);

    const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
    const html = renderToStaticMarkup(React.createElement(App));
    assert.match(html, /Configuration Required/);
    assert.match(html, /Missing Supabase configuration/);
  } finally {
    await vite.close();
  }
});

test('Security suite: auth guard, query escaping, deleted_for RPC, scoped Realtime, logout teardown, and UI shells', async () => {
  createVirtualDomGlobals();

  const vite = await createServer({
    root: rootDir,
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true },
    appType: 'custom',
    plugins: [
      createEnvOverridePlugin({
        VITE_SUPABASE_URL: 'https://test-project.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'test-anon-key-only'
      })
    ]
  });

  try {
    const { supabase } = await vite.ssrLoadModule('/src/data/supabaseClient.js');

    // Track calls against mocked Supabase transport
    let currentSession = null;
    const authStateListeners = [];
    supabase.auth.getSession = async () => ({ data: { session: currentSession }, error: null });
    supabase.auth.onAuthStateChange = (cb) => {
      authStateListeners.push(cb);
      return { data: { subscription: { unsubscribe: () => {} } } };
    };
    supabase.auth.signOut = async () => {
      currentSession = null;
      for (const cb of authStateListeners) {
        await cb('SIGNED_OUT', null);
      }
      return { error: null };
    };

    const { apiService } = await vite.ssrLoadModule('/src/data/apiService.js');
    const { chatStore } = await vite.ssrLoadModule('/src/data/chatStore.js');
    const { syncManager } = await vite.ssrLoadModule('/src/data/syncManager.js');
    const { authStore } = await vite.ssrLoadModule('/src/data/authStore.js');

    const fromCalls = [];
    const rpcCalls = [];
    const channels = [];
    let removeAllChannelsCalls = 0;

    // Custom query recorder checking .or() and .ilike() usage
    const queryRowsByTable = {
      profiles: [],
      squad_members: [],
      squads: [],
      messages: []
    };

    supabase.from = (table) => {
      const chainLog = { table, ops: [] };
      fromCalls.push(chainLog);
      const builder = {
        select(cols) { chainLog.ops.push(['select', cols]); return builder; },
        insert(payload) { chainLog.ops.push(['insert', payload]); return builder; },
        update(payload) { chainLog.ops.push(['update', payload]); return builder; },
        upsert(payload, opts) { chainLog.ops.push(['upsert', payload, opts]); return builder; },
        delete() { chainLog.ops.push(['delete']); return builder; },
        eq(c, v) { chainLog.ops.push(['eq', c, v]); return builder; },
        neq(c, v) { chainLog.ops.push(['neq', c, v]); return builder; },
        in(c, v) { chainLog.ops.push(['in', c, v]); return builder; },
        ilike(c, v) { chainLog.ops.push(['ilike', c, v]); return builder; },
        or(expr) {
          chainLog.ops.push(['or', expr]);
          throw new Error(`Forbidden unescaped .or() call detected: ${expr}`);
        },
        order(c, o) { chainLog.ops.push(['order', c, o]); return builder; },
        limit(n) { chainLog.ops.push(['limit', n]); return builder; },
        maybeSingle() { return Promise.resolve({ data: null, error: null }); },
        single() { return Promise.resolve({ data: null, error: null }); },
        then(resolve) {
          return Promise.resolve({ data: queryRowsByTable[table] || [], error: null }).then(resolve);
        }
      };
      return builder;
    };

    let nextRpcResponse = { data: null, error: null };
    supabase.rpc = async (fnName, params) => {
      rpcCalls.push({ fnName, params });
      return nextRpcResponse;
    };

    supabase.channel = (name) => {
      const rec = {
        name,
        handlers: [],
        subscribed: false,
        unsubscribed: false,
        on(type, filterConfig, cb) {
          rec.handlers.push({ type, filterConfig, cb });
          return rec;
        },
        subscribe(statusCb) {
          rec.subscribed = true;
          channels.push(rec);
          statusCb?.('SUBSCRIBED');
          return rec;
        }
      };
      return rec;
    };
    supabase.removeChannel = (ch) => {
      if (ch) ch.unsubscribed = true;
    };
    supabase.removeAllChannels = async () => {
      removeAllChannelsCalls += 1;
      for (const ch of channels) ch.unsubscribed = true;
    };

    // ------------------------------------------------------------------
    // 1. Unauthenticated (no session): no requests allowed & no anon beacon
    // ------------------------------------------------------------------
    fromCalls.length = 0;
    rpcCalls.length = 0;

    const unauthSquads = await apiService.squads.getUserSquads('user-a');
    assert.match(unauthSquads.error, /Authentication required/);

    const unauthMsgs = await apiService.messages.getMessages('sq-1', 'user-a');
    assert.match(unauthMsgs.error, /Authentication required/);

    const unauthSend = await apiService.messages.sendMessage({ squadId: 'sq-1', text: 'hello' });
    assert.match(unauthSend.error, /Authentication required/);

    const unauthDel = await apiService.messages.deleteMessageForUser('msg-1', 'user-a');
    assert.match(unauthDel.error, /Authentication required/);

    const unauthSearch = await apiService.auth.searchProfiles('alice');
    assert.match(unauthSearch.error, /Authentication required/);

    const unauthUpload = await apiService.storage.uploadAvatar('user-a', new Blob(['x']));
    assert.match(unauthUpload.error, /Authentication required/);

    assert.equal(fromCalls.length, 0, 'Zero DB queries should execute without active session');
    assert.equal(rpcCalls.length, 0, 'Zero RPC calls should execute without active session');

    // Confirm setOfflineBeacon refuses to fire with anon key fallback when accessToken is null
    const fetchCalls = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url, opts) => {
      fetchCalls.push({ url, opts });
      return { ok: true };
    };
    try {
      apiService.auth.setOfflineBeacon('user-a', null);
      assert.equal(fetchCalls.length, 0, 'Beacon must not use ANON_KEY Bearer fallback');

      apiService.auth.setOfflineBeacon('user-a', 'jwt-token-abc');
      assert.equal(fetchCalls.length, 1);
      assert.equal(fetchCalls[0].opts.headers.Authorization, 'Bearer jwt-token-abc');
    } finally {
      globalThis.fetch = origFetch;
    }

    // ------------------------------------------------------------------
    // 2. Authenticated user session & query filter safety (.ilike vs .or)
    // ------------------------------------------------------------------
    currentSession = {
      access_token: 'jwt-user-a',
      user: { id: 'user-a', email: 'alice@example.com', user_metadata: { full_name: 'Alice' } }
    };
    for (const cb of authStateListeners) {
      await cb('SIGNED_IN', currentSession);
    }
    await new Promise((resolve) => setTimeout(resolve, 50));

    fromCalls.length = 0;
    const trickySearch = 'a,email.ilike.%_(admin)';
    const searchRes = await apiService.auth.searchProfiles(trickySearch, 'user-a');
    assert.equal(searchRes.error, null);
    assert.equal(fromCalls.length, 3, 'Should query username, full_name, email separately');
    for (const call of fromCalls) {
      const ilikeOp = call.ops.find(([op]) => op === 'ilike');
      assert.ok(ilikeOp, 'Expected parameterized .ilike() operation');
      assert.ok(ilikeOp[2].includes('\\%') && ilikeOp[2].includes('\\_'), 'LIKE wildcards must be escaped');
      assert.equal(call.ops.some(([op]) => op === 'or'), false, 'Must not call .or()');
    }

    fromCalls.length = 0;
    await apiService.squads.addMemberByUsername('sq-1', '@bob,role.eq.owner%');
    assert.equal(fromCalls.length, 2, 'Exact identifier lookup should run parameterized email + username queries');

    // ------------------------------------------------------------------
    // 3. Delete-for-user RPC failure has NO direct deleted_for table fallback
    // ------------------------------------------------------------------
    fromCalls.length = 0;
    rpcCalls.length = 0;
    nextRpcResponse = { data: null, error: { message: 'RPC timeout' } };

    const delSingleRes = await apiService.messages.deleteMessageForUser('msg-101', 'user-a');
    assert.equal(delSingleRes.error, 'RPC timeout');
    assert.equal(rpcCalls.length, 1);
    assert.equal(fromCalls.length, 0, 'Must NOT fall back to querying/updating messages.deleted_for directly');

    rpcCalls.length = 0;
    const delBulkRes = await apiService.messages.deleteMultipleMessagesForUser(['msg-101', 'msg-102'], 'user-a');
    assert.equal(delBulkRes.error, 'RPC timeout');
    assert.equal(rpcCalls.length, 1);
    assert.equal(fromCalls.length, 0, 'Bulk delete must NOT fall back to direct table update');

    // ------------------------------------------------------------------
    // 4. Scoped Realtime subscriptions & two-user/two-squad client isolation
    // ------------------------------------------------------------------
    channels.length = 0;
    chatStore.setActiveUser('user-a', { id: 'user-a', name: 'Alice', email: 'alice@example.com' });
    // Load Squad 1 into chatStore as User A's squad
    chatStore.loadSquadsFromSupabase = chatStore.loadSquadsFromSupabase;
    queryRowsByTable.squad_members = [
      {
        squad_id: 'sq-1',
        role: 'owner',
        squads: {
          id: 'sq-1',
          title: 'Squad One',
          type: 'group',
          owner_id: 'user-a',
          governance: {},
          permanent_agent_ids: [],
          connected_tools: []
        }
      }
    ];
    await chatStore.loadSquadsFromSupabase('user-a');
    syncManager.init('user-a');

    // Verify account-sync and squad-scope-sq-1 channels
    const accountChannel = channels.find((c) => c.name.startsWith('account-sync-user-a'));
    const squad1Channel = channels.find((c) => c.name.startsWith('squad-scope-sq-1'));
    assert.ok(accountChannel, 'Expected account-sync channel');
    assert.ok(squad1Channel, 'Expected squad-scope-sq-1 channel');

    // Confirm ZERO unfiltered postgres_changes listeners on messages or squads
    for (const ch of channels) {
      for (const h of ch.handlers) {
        if (h.filterConfig.table === 'messages') {
          assert.match(h.filterConfig.filter || '', /^squad_id=eq\./, 'Messages subscription must filter by squad_id=eq.<id>');
        }
        if (h.filterConfig.table === 'squads') {
          assert.match(h.filterConfig.filter || '', /^id=eq\./, 'Squads subscription must filter by id=eq.<id>');
        }
        if (h.filterConfig.table === 'squad_members') {
          assert.equal(h.filterConfig.filter, 'user_id=eq.user-a');
        }
      }
    }

    // Deliver real message in Squad 1 -> accepted; message in Squad 2 (User B) -> blocked at second layer!
    const sq1MsgHandler = squad1Channel.handlers.find((h) => h.filterConfig.table === 'messages').cb;
    sq1MsgHandler({
      eventType: 'INSERT',
      new: {
        id: 'm-sq1-1',
        squad_id: 'sq-1',
        sender_id: 'user-b',
        sender_name: 'Bob',
        text: 'Allowed in Squad 1',
        created_at: new Date().toISOString()
      }
    });
    assert.equal(chatStore.getChat('sq-1').messages.length, 1);

    // Mismatched or foreign squad payload rejected by handleScopedMessageDelta
    chatStore.handleScopedMessageDelta({
      eventType: 'INSERT',
      new: {
        id: 'm-sq2-secret',
        squad_id: 'sq-2',
        sender_id: 'user-b',
        sender_name: 'Bob',
        text: 'Secret Squad 2 message',
        created_at: new Date().toISOString()
      }
    });
    assert.equal(chatStore.getChat('sq-2'), null);
    assert.equal(chatStore.isMember('sq-2', 'user-a'), false);

    // deleted_for update hides message immediately for user-a
    sq1MsgHandler({
      eventType: 'UPDATE',
      new: {
        id: 'm-sq1-1',
        squad_id: 'sq-1',
        deleted_for: ['user-a'],
        created_at: new Date().toISOString()
      }
    });
    assert.equal(chatStore.getChat('sq-1').messages.length, 0);

    // Removing Squad 1 membership unsubscribes sq-1 channel automatically
    const memberHandler = accountChannel.handlers.find((h) => h.filterConfig.table === 'squad_members').cb;
    memberHandler({ eventType: 'DELETE', old: { squad_id: 'sq-1', user_id: 'user-a' } });
    assert.equal(squad1Channel.unsubscribed, true);
    assert.equal(chatStore.getChat('sq-1'), null);

    // Re-add sq-1 then test logout tears down channels & in-memory chats
    queryRowsByTable.squad_members = [
      {
        squad_id: 'sq-1',
        role: 'owner',
        squads: { id: 'sq-1', title: 'Squad One', type: 'group', owner_id: 'user-a' }
      }
    ];
    await chatStore.loadSquadsFromSupabase('user-a');
    assert.ok(chatStore.getChats('user-a')['sq-1']);

    await authStore.logout();
    assert.ok(removeAllChannelsCalls >= 1, 'logout must remove all Supabase channels');
    assert.equal(accountChannel.unsubscribed, true);
    assert.deepEqual(chatStore.getChats('user-a'), {}, 'logout must clear in-memory chats');

    // ------------------------------------------------------------------
    // 5. Render cleaned AuthScreen & unconfigured workspace empty states
    // ------------------------------------------------------------------
    const { default: AuthScreen } = await vite.ssrLoadModule('/src/components/AuthScreen.jsx');
    const authHtml = renderToStaticMarkup(React.createElement(AuthScreen));
    assert.match(authHtml, /Sign In/);
    assert.match(authHtml, /Create Account/);
    assert.doesNotMatch(authHtml, /Sachin Varma|Aman Gupta|Quick Demo/);

    const { default: TasksWorkspace } = await vite.ssrLoadModule('/src/components/TasksWorkspace.jsx');
    const tasksHtml = renderToStaticMarkup(React.createElement(TasksWorkspace));
    assert.match(tasksHtml, /No tasks yet/);
    assert.match(tasksHtml, /Not Connected Yet/);

    const { default: FilesWorkspace } = await vite.ssrLoadModule('/src/components/FilesWorkspace.jsx');
    const filesHtml = renderToStaticMarkup(React.createElement(FilesWorkspace));
    assert.match(filesHtml, /No Git repositories connected yet/);

    const { default: CallsWorkspace } = await vite.ssrLoadModule('/src/components/CallsWorkspace.jsx');
    const callsHtml = renderToStaticMarkup(React.createElement(CallsWorkspace));
    assert.match(callsHtml, /Voice &amp; Video Calling Not Connected Yet/);

    const { default: GroupVideoCallStage } = await vite.ssrLoadModule('/src/components/GroupVideoCallStage.jsx');
    const stageHtml = renderToStaticMarkup(React.createElement(GroupVideoCallStage, { chat: { title: 'Test Squad' } }));
    assert.match(stageHtml, /Voice &amp; Video Calling Not Connected Yet/);
    assert.doesNotMatch(stageHtml, /Sachin Varma/);

    const { default: StatusWorkspace } = await vite.ssrLoadModule('/src/components/StatusObservabilityWorkspace.jsx');
    const statusHtml = renderToStaticMarkup(React.createElement(StatusWorkspace));
    assert.match(statusHtml, /No Live Agent Telemetry Yet/);

    const { default: AskAiModal } = await vite.ssrLoadModule('/src/components/AskAiModal.jsx');
    const askHtml = renderToStaticMarkup(React.createElement(AskAiModal, { message: { sender: 'Alice', text: 'hi' }, onClose: () => {} }));
    assert.match(askHtml, /AI agents are not connected yet/);

    const { default: SettingsWorkspace } = await vite.ssrLoadModule('/src/components/SettingsWorkspace.jsx');
    const settingsHtml = renderToStaticMarkup(React.createElement(SettingsWorkspace));
    assert.match(settingsHtml, /Settings/);
    assert.match(settingsHtml, /Account &amp; Security/);
    assert.doesNotMatch(settingsHtml, /user@synapse\.ai|14 ms|Gemini 1\.5 Pro/);
  } finally {
    await vite.close();
  }
});

test.after(() => {
  setTimeout(() => process.exit(0), 100);
});
