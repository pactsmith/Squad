import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = fs.realpathSync.native(path.resolve(__dirname, '..'));
const rootRequire = createRequire(path.join(rootDir, 'package.json'));

function setupJsdomEnvironment() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost:3000/'
  });
  const { window } = dom;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.HTMLElement = window.HTMLElement;
  globalThis.HTMLInputElement = window.HTMLInputElement;
  globalThis.HTMLSelectElement = window.HTMLSelectElement;
  globalThis.HTMLButtonElement = window.HTMLButtonElement;
  globalThis.Node = window.Node;
  globalThis.Element = window.Element;
  globalThis.Event = window.Event;
  globalThis.MouseEvent = window.MouseEvent;
  globalThis.CustomEvent = window.CustomEvent;
  globalThis.getComputedStyle = window.getComputedStyle.bind(window);
  globalThis.localStorage = window.localStorage;
  if (typeof window.HTMLElement.prototype.scrollIntoView !== 'function') {
    window.HTMLElement.prototype.scrollIntoView = () => { };
  }
  try {
    Object.defineProperty(globalThis, 'navigator', {
      value: window.navigator,
      configurable: true
    });
  } catch {
    // ignore read-only navigator
  }
  return dom;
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

test('Part A: Agent UI components render in jsdom with mocked Supabase, scoped subscriptions, and honest error states', async () => {
  const dom = setupJsdomEnvironment();

  const vite = await createServer({
    root: rootDir,
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**/*'] } },
    appType: 'custom',
    ssr: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom/client']
    },
    plugins: [
      createEnvOverridePlugin({
        VITE_SUPABASE_URL: 'https://test-project.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'test-anon-key-only'
      })
    ]
  });

  let cleanupFn = null;
  let supabaseClient = null;
  try {
    const reactUrl = pathToFileURL(rootRequire.resolve('react')).href;
    const tlrUrl = pathToFileURL(rootRequire.resolve('@testing-library/react')).href;
    const React = (await import(reactUrl)).default;
    const { render, screen, fireEvent, waitFor, cleanup, act } = await import(tlrUrl);
    cleanupFn = cleanup;
    const { supabase } = await vite.ssrLoadModule('/src/data/supabaseClient.js');
    supabaseClient = supabase;

    let currentSession = {
      access_token: 'jwt-user-a',
      user: { id: 'user-a', email: 'alice@example.com', user_metadata: { full_name: 'Alice' } }
    };
    const authStateListeners = [];
    supabase.auth.getSession = async () => ({ data: { session: currentSession }, error: null });
    supabase.auth.onAuthStateChange = (cb) => {
      authStateListeners.push(cb);
      return { data: { subscription: { unsubscribe: () => { } } } };
    };
    supabase.auth.signOut = async () => {
      currentSession = null;
      for (const cb of authStateListeners) {
        await cb('SIGNED_OUT', null);
      }
      return { error: null };
    };

    const fromCalls = [];
    const channels = [];
    let removeAllChannelsCalls = 0;
    const tableBehavior = {};

    supabase.from = (table) => {
      const log = { table, ops: [] };
      fromCalls.push(log);
      const builder = {
        select(cols) { log.ops.push(['select', cols]); return builder; },
        insert(payload) { log.ops.push(['insert', payload]); return builder; },
        update(payload) { log.ops.push(['update', payload]); return builder; },
        upsert(payload, opts) { log.ops.push(['upsert', payload, opts]); return builder; },
        delete() { log.ops.push(['delete']); return builder; },
        eq(c, v) { log.ops.push(['eq', c, v]); return builder; },
        neq(c, v) { log.ops.push(['neq', c, v]); return builder; },
        in(c, v) { log.ops.push(['in', c, v]); return builder; },
        ilike(c, v) { log.ops.push(['ilike', c, v]); return builder; },
        order(c, o) { log.ops.push(['order', c, o]); return builder; },
        limit(n) { log.ops.push(['limit', n]); return builder; },
        maybeSingle() {
          const fn = tableBehavior[table]?.maybeSingle;
          return Promise.resolve(fn ? fn(log) : { data: null, error: null });
        },
        single() {
          const fn = tableBehavior[table]?.single;
          return Promise.resolve(fn ? fn(log) : { data: log.ops.find(([op]) => op === 'upsert')?.[1] || null, error: null });
        },
        then(resolve) {
          const fn = tableBehavior[table]?.list;
          const result = fn ? fn(log) : { data: [], error: null };
          return Promise.resolve(result).then(resolve);
        }
      };
      return builder;
    };

    supabase.rpc = async () => ({ data: null, error: null });
    supabase.channel = (name) => {
      const ch = {
        name,
        handlers: [],
        subscribed: false,
        unsubscribed: false,
        on(type, filterConfig, cb) {
          ch.handlers.push({ type, filterConfig, cb });
          return ch;
        },
        subscribe(statusCb) {
          ch.subscribed = true;
          channels.push(ch);
          statusCb?.('SUBSCRIBED');
          return ch;
        }
      };
      return ch;
    };
    supabase.removeChannel = (ch) => {
      if (ch) ch.unsubscribed = true;
    };
    supabase.removeAllChannels = async () => {
      removeAllChannelsCalls += 1;
      for (const ch of channels) ch.unsubscribed = true;
    };

    const registry = await vite.ssrLoadModule('/src/data/agentRegistry.js');
    const { apiService } = await vite.ssrLoadModule('/src/data/apiService.js');
    const { authStore } = await vite.ssrLoadModule('/src/data/authStore.js');
    const { chatStore } = await vite.ssrLoadModule('/src/data/chatStore.js');
    const { default: AgentMessageBubble } = await vite.ssrLoadModule('/src/components/AgentMessageBubble.jsx');
    const { default: AgentThinkingIndicator } = await vite.ssrLoadModule('/src/components/AgentThinkingIndicator.jsx');
    const { default: ManageAgentPoolModal } = await vite.ssrLoadModule('/src/components/ManageAgentPoolModal.jsx');
    const { default: AccidentDetectionChat } = await vite.ssrLoadModule('/src/components/AccidentDetectionChat.jsx');

    // ------------------------------------------------------------------
    // 1. agentRegistry.js: tech-lead template without fake connected status
    // ------------------------------------------------------------------
    assert.equal(registry.ALL_AGENTS['tech-lead'].id, 'tech-lead');
    assert.equal(registry.ALL_AGENTS['tech-lead'].name, 'Tech Lead');
    assert.equal(registry.ALL_AGENTS['tech-lead'].status, 'Template');
    assert.ok(registry.ALL_AGENTS['qa-agent']);
    assert.ok(registry.ALL_AGENTS['product-mgr']);

    // ------------------------------------------------------------------
    // 2. AgentMessageBubble: known agent_id, unknown agent_id, feedback click
    // ------------------------------------------------------------------
    const feedbackClicks = [];
    const { rerender } = render(
      React.createElement(AgentMessageBubble, {
        msg: {
          id: 'm-known',
          isAgent: true,
          agentId: 'tech-lead',
          agentType: 'reply',
          sender: 'Tech Lead',
          text: 'Inspect nginx upstream.',
          time: '12:00 PM'
        },
        feedbackRating: null,
        onFeedback: (msg, agentId, rating) => feedbackClicks.push({ id: msg.id, agentId, rating })
      })
    );
    assert.ok(screen.getByText('Tech Lead'));
    assert.ok(screen.getByText('Agent'));
    assert.ok(screen.getByText('reply'));

    fireEvent.click(screen.getByLabelText('Helpful agent reply'));
    fireEvent.click(screen.getByLabelText('Dismiss agent reply'));
    assert.deepEqual(feedbackClicks, [
      { id: 'm-known', agentId: 'tech-lead', rating: 'up' },
      { id: 'm-known', agentId: 'tech-lead', rating: 'dismiss' }
    ]);

    rerender(
      React.createElement(AgentMessageBubble, {
        msg: {
          id: 'm-unknown',
          isAgent: true,
          agentId: 'custom-incident-bot',
          sender: 'Incident Bot',
          text: 'Unknown agent fallback.',
          time: '12:01 PM'
        },
        feedbackUnavailable: true,
        onFeedback: () => { }
      })
    );
    assert.ok(screen.getByText('Incident Bot'));
    assert.ok(screen.getByText('Agent'));
    assert.ok(screen.getByText('Feedback table not deployed'));
    cleanup();

    // ------------------------------------------------------------------
    // 3. Thinking indicator lifecycle: queued -> thinking -> replied/silenced/failed
    // ------------------------------------------------------------------
    const thinkingView = render(
      React.createElement(AgentThinkingIndicator, {
        runs: [{ id: 'run-1', agent_id: 'tech-lead', status: 'queued' }]
      })
    );
    assert.ok(screen.getByText('Tech Lead is thinking...'));

    thinkingView.rerender(
      React.createElement(AgentThinkingIndicator, {
        runs: [{ id: 'run-1', agent_id: 'tech-lead', status: 'thinking' }]
      })
    );
    assert.ok(screen.getByText('Tech Lead is thinking...'));

    for (const terminal of ['replied', 'silenced', 'failed']) {
      thinkingView.rerender(
        React.createElement(AgentThinkingIndicator, {
          runs: [{ id: 'run-1', agent_id: 'tech-lead', status: terminal }]
        })
      );
      assert.equal(screen.queryByText(/is thinking/), null, `Indicator must clear on ${terminal}`);
    }

    thinkingView.rerender(
      React.createElement(AgentThinkingIndicator, { runs: [], error: 'Service offline' })
    );
    assert.ok(screen.getByText('Agent status unavailable: Service offline'));
    cleanup();

    // ------------------------------------------------------------------
    // 4. Feedback upsert (one per user per message) & missing-table states
    // ------------------------------------------------------------------
    tableBehavior.agent_feedback = {
      single: (log) => ({ data: log.ops.find(([op]) => op === 'upsert')[1], error: null })
    };
    fromCalls.length = 0;
    const fbUp = await apiService.agents.submitFeedback({
      messageId: 'm-1',
      squadId: 'sq-1',
      agentId: 'qa-agent',
      rating: 'down'
    });
    assert.equal(fbUp.error, null);
    const upsertOp = fromCalls.find((c) => c.table === 'agent_feedback').ops.find(([op]) => op === 'upsert');
    assert.equal(upsertOp[1].user_id, 'user-a');
    assert.equal(upsertOp[1].rating, 'down');
    assert.deepEqual(upsertOp[2], { onConflict: 'message_id,user_id' });

    tableBehavior.agent_feedback = {
      single: () => ({ data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.agent_feedback'" } })
    };
    const fbMissing = await apiService.agents.submitFeedback({
      messageId: 'm-1',
      squadId: 'sq-1',
      agentId: 'qa-agent',
      rating: 'up'
    });
    assert.equal(fbMissing.tableMissing, true);
    assert.match(fbMissing.error, /not deployed/);

    // ------------------------------------------------------------------
    // 5. ManageAgentPoolModal: admin editable vs non-admin read-only + missing table
    // ------------------------------------------------------------------
    chatStore.setActiveUser('user-a', { id: 'user-a', name: 'Alice', email: 'alice@example.com' });
    chatStore.chats = {
      'user-a': {
        'sq-1': {
          id: 'sq-1',
          title: 'Squad One',
          type: 'group',
          permanentAgentIds: ['tech-lead'],
          humans: [{ id: 'user-a', isOwner: true, isAdmin: true }],
          messages: []
        },
        'sq-2': {
          id: 'sq-2',
          title: 'Squad Two',
          type: 'group',
          permanentAgentIds: ['qa-agent'],
          humans: [{ id: 'user-a', isOwner: false, isAdmin: false }],
          messages: []
        }
      }
    };
    chatStore.getUserRole = (sqId) => (sqId === 'sq-1' ? 'owner' : 'member');

    // Non-admin read-only check
    render(
      React.createElement(ManageAgentPoolModal, {
        chat: { id: 'sq-2', title: 'Squad Two', type: 'group', permanentAgentIds: ['qa-agent'] },
        onClose: () => { },
        onSave: () => { },
        initialOrchestrationSettings: [{ agent_id: 'tech-lead', enabled: true, chattiness: 'balanced' }]
      })
    );
    assert.ok(screen.getByText(/Read-Only Mode/));
    assert.equal(screen.getByLabelText('Enable Tech Lead').disabled, true);
    assert.equal(screen.getByLabelText('Chattiness for Tech Lead').disabled, true);
    assert.equal(screen.queryByText('Save Changes'), null);
    cleanup();

    // Missing table honest notice
    render(
      React.createElement(ManageAgentPoolModal, {
        chat: { id: 'sq-1', title: 'Squad One', type: 'group', permanentAgentIds: ['tech-lead'] },
        onClose: () => { },
        onSave: () => { },
        initialOrchestrationSettings: [],
        initialSettingsMissing: true
      })
    );
    assert.ok(screen.getByText(/not deployed on this database yet/));
    cleanup();

    // Owner edits & persists squad_agent_settings
    tableBehavior.squad_agent_settings = {
      list: (log) => ({ data: log.ops.find(([op]) => op === 'upsert')?.[1] || [], error: null })
    };
    fromCalls.length = 0;
    let savedPool = null;
    render(
      React.createElement(ManageAgentPoolModal, {
        chat: { id: 'sq-1', title: 'Squad One', type: 'group', permanentAgentIds: ['tech-lead'] },
        onClose: () => { },
        onSave: (ids) => { savedPool = ids; },
        initialOrchestrationSettings: [{ agent_id: 'tech-lead', enabled: true, chattiness: 'balanced' }]
      })
    );
    fireEvent.change(screen.getByLabelText('Chattiness for Tech Lead'), { target: { value: 'silent' } });
    fireEvent.click(screen.getByLabelText('Enable QA Agent'));
    await act(async () => {
      fireEvent.click(screen.getByText('Save Changes'));
    });
    assert.deepEqual(savedPool, ['tech-lead']);
    const settingsUpsert = fromCalls.find((c) => c.table === 'squad_agent_settings')?.ops.find(([op]) => op === 'upsert');
    assert.ok(settingsUpsert, 'Expected squad_agent_settings upsert on save');
    assert.equal(settingsUpsert[1].find((r) => r.agent_id === 'tech-lead').chattiness, 'silent');
    assert.equal(settingsUpsert[1].find((r) => r.agent_id === 'qa-agent').enabled, false);
    cleanup();

    // Proactive chattiness is unsupported in UI options and rejected in API helper
    const { CHATTINESS_LEVELS } = await vite.ssrLoadModule('/src/components/ManageAgentPoolModal.jsx');
    assert.deepEqual(CHATTINESS_LEVELS, ['silent', 'balanced']);
    const proactiveRes = await apiService.agents.upsertSquadAgentSettings('sq-1', [
      { agent_id: 'tech-lead', enabled: true, chattiness: 'proactive' }
    ]);
    assert.equal(proactiveRes.data, null);
    assert.match(proactiveRes.error, /unsupported/i);

    // ------------------------------------------------------------------
    // 6. AccidentDetectionChat: squad-scoped agent_runs subscription,
    //    thinking indicator lifecycle, squad switch unsubscribe, & logout teardown
    // ------------------------------------------------------------------
    channels.length = 0;
    tableBehavior.agent_runs = { list: () => ({ data: [], error: null }) };
    tableBehavior.agent_feedback = { list: () => ({ data: [], error: null }) };
    tableBehavior.messages = { list: () => ({ data: [], error: null }) };

    // Ensure authStore reports user-a cleanly
    authStore.setSessionUser?.({ id: 'user-a', name: 'Alice', email: 'alice@example.com' });
    const origGetChats = chatStore.getChats.bind(chatStore);
    chatStore.getChats = () => chatStore.chats['user-a'] || {};
    chatStore.isMember = (cid, uid) => Boolean(uid && (chatStore.chats['user-a'] || {})[cid]);

    render(React.createElement(AccidentDetectionChat, { onNavigateCalls: () => { } }));

    await waitFor(() => {
      assert.ok(channels.some((c) => c.name.startsWith('agent-runs-sq-1')));
    });

    const sq1RunChannel = channels.find((c) => c.name.startsWith('agent-runs-sq-1'));
    assert.equal(sq1RunChannel.handlers[0].filterConfig.table, 'agent_runs');
    assert.equal(sq1RunChannel.handlers[0].filterConfig.filter, 'squad_id=eq.sq-1');

    // Emit queued -> thinking -> replied on sq-1 channel
    await act(async () => {
      sq1RunChannel.handlers[0].cb({
        eventType: 'INSERT',
        new: { id: 'live-run-1', squad_id: 'sq-1', agent_id: 'tech-lead', status: 'queued' }
      });
    });
    assert.ok(screen.getByText('Tech Lead is thinking...'));

    await act(async () => {
      sq1RunChannel.handlers[0].cb({
        eventType: 'UPDATE',
        new: { id: 'live-run-1', squad_id: 'sq-1', agent_id: 'tech-lead', status: 'replied' }
      });
    });
    assert.equal(screen.queryByText(/is thinking/), null);

    // Switch squad to sq-2 -> sq-1 agent_runs channel unsubscribes, sq-2 subscribes
    fireEvent.click(screen.getByText('Squad Two'));
    await waitFor(() => {
      assert.equal(sq1RunChannel.unsubscribed, true, 'Switching squad must unsubscribe previous agent_runs channel');
      assert.ok(channels.some((c) => c.name.startsWith('agent-runs-sq-2')));
    });

    const sq2RunChannel = channels.find((c) => c.name.startsWith('agent-runs-sq-2'));
    assert.equal(sq2RunChannel.handlers[0].filterConfig.filter, 'squad_id=eq.sq-2');

    // Logout tears down channels & unmount unsubscribes
    await act(async () => {
      await authStore.logout();
    });
    assert.ok(removeAllChannelsCalls >= 1, 'Logout must call supabase.removeAllChannels()');
    cleanupFn();
    assert.equal(sq2RunChannel.unsubscribed, true);

    // ------------------------------------------------------------------
    // 7. Stage 2 Agent Configuration Contract (CreateSquadModal, chatStore, hydration)
    // ------------------------------------------------------------------
    currentSession = {
      access_token: 'jwt-user-a',
      user: { id: 'user-a', email: 'alice@example.com', user_metadata: { full_name: 'Alice' } }
    };
    chatStore.getChats = origGetChats;
    const CreateSquadModal = (await vite.ssrLoadModule('/src/components/CreateSquadModal.jsx')).default;
    const origCreateSquad = chatStore.createSquad.bind(chatStore);
    const createdPayloads = [];
    chatStore.createSquad = (payload, creator) => {
      createdPayloads.push(payload);
      return origCreateSquad(payload, creator);
    };
    render(
      React.createElement(CreateSquadModal, {
        isOpen: true,
        onClose: () => {},
        onSquadCreated: () => {}
      })
    );
    assert.equal(screen.queryByRole('button', { name: /Backend Engineer/i }), null);
    fireEvent.change(screen.getByPlaceholderText(/Telematics Edge/i), { target: { value: 'Contract Squad' } });
    fireEvent.click(screen.getByText(/Create Squad/));
    assert.equal(createdPayloads.length, 1);
    assert.deepEqual(createdPayloads[0].permanentAgentIds, ['tech-lead', 'qa-agent']);
    cleanup();
    chatStore.createSquad = origCreateSquad;

    const emptySquad = origCreateSquad({ title: 'Silent Squad', permanentAgentIds: [] }, { id: 'user-a', name: 'Alice', role: 'owner' });
    assert.deepEqual(emptySquad.permanentAgentIds, []);
    const filteredSquad = origCreateSquad({ title: 'Filtered Squad', permanentAgentIds: ['tech-lead', 'backend-eng', 'security-agent'] }, { id: 'user-a', name: 'Alice', role: 'owner' });
    assert.deepEqual(filteredSquad.permanentAgentIds, ['tech-lead']);
    const defaultSquad = origCreateSquad({ title: 'Default Squad' }, { id: 'user-a', name: 'Alice', role: 'owner' });
    assert.deepEqual(defaultSquad.permanentAgentIds, ['tech-lead', 'qa-agent']);

    tableBehavior.squads = {
      list: () => ({
        data: [{ id: 'sq-hydrated-empty', title: 'Hydrated Empty', type: 'group', permanent_agent_ids: [] }],
        error: null
      })
    };
    tableBehavior.squad_members = {
      list: () => ({
        data: [
          {
            squad_id: 'sq-hydrated-empty',
            user_id: 'user-a',
            role: 'owner',
            squads: {
              id: 'sq-hydrated-empty',
              title: 'Hydrated Empty',
              type: 'group',
              permanent_agent_ids: []
            }
          }
        ],
        error: null
      })
    };
    await chatStore.loadSquadsFromSupabase('user-a');
    assert.deepEqual(chatStore.getChats('user-a')['sq-hydrated-empty']?.permanentAgentIds, []);

    // ------------------------------------------------------------------
    // 8. Stage 3 & 3.1 Shared Gateway: HTTP 202 in-flight, retryable failure UX
    //    with same stable ID, non-retryable config error, offline queue & Realtime dedupe
    // ------------------------------------------------------------------
    const fetchCalls = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url, opts) => {
      fetchCalls.push({ url, opts });
      const bodyObj = opts?.body ? JSON.parse(opts.body) : {};
      if (String(url).includes('/squads/sq-fail/messages')) {
        return {
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
          json: async () => ({ detail: { code: 'backend_down', message: 'Backend unavailable' } })
        };
      }
      if (bodyObj.id === 'msg-inflight-ui') {
        return {
          ok: true,
          status: 202,
          json: async () => ({
            data: { id: 'msg-inflight-ui', squad_id: 'sq-1', sender_id: 'user-a', sender_name: 'Alice', role_title: 'Squad Owner', text: 'in flight', is_agent: false, created_at: '2026-11-27T00:00:00Z' },
            user_message: { id: 'msg-inflight-ui', squad_id: 'sq-1', sender_id: 'user-a', sender_name: 'Alice', role_title: 'Squad Owner', text: 'in flight', is_agent: false, created_at: '2026-11-27T00:00:00Z' },
            agent_replies: [],
            processing_status: 'processing',
            routing_status: 'in_progress',
            silenced: false,
            retryable: false,
            idempotent_replay: true
          })
        };
      }
      if (bodyObj.id === 'msg-cfg-err') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: { id: 'msg-cfg-err', squad_id: 'sq-1', sender_id: 'user-a', sender_name: 'Alice', role_title: 'Squad Owner', text: 'cfg err', is_agent: false, created_at: '2026-11-27T00:00:00Z' },
            user_message: { id: 'msg-cfg-err', squad_id: 'sq-1', sender_id: 'user-a', sender_name: 'Alice', role_title: 'Squad Owner', text: 'cfg err', is_agent: false, created_at: '2026-11-27T00:00:00Z' },
            agent_replies: [],
            processing_status: 'failed',
            routing_status: 'error',
            silenced: false,
            retryable: false,
            error_class: 'configuration',
            error_code: 'unsupported_agent_configuration'
          })
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: bodyObj.id || 'msg-gw-1',
            squad_id: 'sq-1',
            sender_id: 'user-a',
            sender_name: 'Alice',
            role_title: 'Squad Owner',
            text: '@tech-lead check 502',
            is_agent: false,
            created_at: '2026-11-27T00:00:00Z'
          },
          user_message: {
            id: bodyObj.id || 'msg-gw-1',
            squad_id: 'sq-1',
            sender_id: 'user-a',
            sender_name: 'Alice',
            role_title: 'Squad Owner',
            text: '@tech-lead check 502',
            is_agent: false,
            created_at: '2026-11-27T00:00:00Z'
          },
          agent_replies: [
            {
              id: `agent-tech-lead-${bodyObj.id || 'msg-gw-1'}`,
              squad_id: 'sq-1',
              sender_id: 'tech-lead',
              sender_name: 'Tech Lead',
              role_title: 'Architecture & Reliability',
              text: 'Investigating the 502 gateway error.',
              is_agent: true,
              agent_id: 'tech-lead',
              agent_type: 'reply',
              created_at: '2026-11-27T00:00:01Z'
            }
          ],
          processing_status: 'completed',
          routing_status: 'routed',
          silenced: false
        })
      };
    };

    try {
      fromCalls.length = 0;
      const failSend = await apiService.messages.sendMessage({
        id: 'msg-fail-gw',
        squadId: 'sq-fail',
        text: 'hello'
      });
      assert.equal(failSend.data, null);
      assert.match(failSend.error, /Backend unavailable/i);
      assert.equal(
        fromCalls.some((c) => c.table === 'messages'),
        false,
        'sendMessage must never fall back to direct Supabase messages.insert'
      );

      // HTTP 202 processing_status: "processing" is treated as accepted (no error)
      const inFlightRes = await apiService.messages.sendMessage({
        id: 'msg-inflight-ui',
        squadId: 'sq-1',
        text: 'in flight'
      });
      assert.equal(inFlightRes.error, null);
      assert.equal(inFlightRes.processingStatus, 'processing');

      // Non-retryable configuration error
      const cfgErrRes = await apiService.messages.sendMessage({
        id: 'msg-cfg-err',
        squadId: 'sq-1',
        text: 'cfg err'
      });
      assert.equal(cfgErrRes.error, null);
      assert.equal(cfgErrRes.processingStatus, 'failed');
      assert.equal(cfgErrRes.retryable, false);
      assert.equal(cfgErrRes.errorClass, 'configuration');

      const { syncManager } = await vite.ssrLoadModule('/src/data/syncManager.js');
      const retryRes = await syncManager.executeAction('SEND_MESSAGE', {
        id: 'msg-gw-1',
        squadId: 'sq-1',
        text: '@tech-lead check 502'
      });
      assert.equal(retryRes.error, null);
      assert.equal(retryRes.data.id, 'msg-gw-1');
      assert.equal(retryRes.agentReplies.length, 1);
      assert.equal(retryRes.agentReplies[0].id, 'agent-tech-lead-msg-gw-1');
      const lastCall = fetchCalls[fetchCalls.length - 1];
      assert.match(String(lastCall.url), /\/api\/v1\/squads\/sq-1\/messages$/);
      assert.equal(lastCall.opts.headers.Authorization, 'Bearer jwt-user-a');
      assert.equal(JSON.parse(lastCall.opts.body).id, 'msg-gw-1');

      // Realtime deduplication: adding same reply ID twice keeps 1 message
      chatStore.addMessage('sq-hydrated-empty', retryRes.agentReplies[0]);
      chatStore.addMessage('sq-hydrated-empty', retryRes.agentReplies[0]);
      const hydratedMsgs = chatStore.getChats('user-a')['sq-hydrated-empty']?.messages || [];
      assert.equal(hydratedMsgs.filter((m) => m.id === 'agent-tech-lead-msg-gw-1').length, 1);

      // AccidentDetectionChat Retry UI reuses the exact same stable message ID
      chatStore.chats = {
        'user-a': {
          'sq-1': {
            id: 'sq-1',
            title: 'Squad One',
            type: 'group',
            permanentAgentIds: ['tech-lead'],
            humans: [{ id: 'user-a', isOwner: true, isAdmin: true }],
            messages: [
              {
                id: 'msg-retry-ui-1',
                time: '10:00',
                type: 'message',
                sender: 'Alice',
                senderId: 'user-a',
                role: 'Squad Owner',
                text: '@tech-lead retry me',
                isSelf: true,
                processingError: 'pipeline_error',
                retryable: true,
                errorClass: 'transient'
              },
              {
                id: 'msg-cfg-ui-1',
                time: '10:01',
                type: 'message',
                sender: 'Alice',
                senderId: 'user-a',
                role: 'Squad Owner',
                text: 'bad config',
                isSelf: true,
                processingError: 'unsupported_agent_configuration',
                retryable: false,
                errorClass: 'configuration'
              }
            ]
          }
        }
      };
      chatStore.getChats = () => chatStore.chats['user-a'] || {};
      chatStore.isMember = (cid, uid) => Boolean(uid && (chatStore.chats['user-a'] || {})[cid]);
      currentSession = {
        access_token: 'jwt-user-a',
        user: { id: 'user-a', email: 'alice@example.com', user_metadata: { full_name: 'Alice' } }
      };
      render(React.createElement(AccidentDetectionChat, { onNavigateCalls: () => { } }));
      assert.ok(screen.getByText('AI reply failed · Retry'));
      assert.ok(screen.getByText(/Agent configuration error/));
      await act(async () => {
        fireEvent.click(screen.getByText('AI reply failed · Retry'));
      });
      const retriedPayload = JSON.parse(fetchCalls[fetchCalls.length - 1].opts.body);
      assert.equal(retriedPayload.id, 'msg-retry-ui-1');
      cleanup();
    } finally {
      globalThis.fetch = origFetch;
    }
  } finally {
    cleanupFn?.();
    try {
      await supabaseClient?.auth?.stopAutoRefresh?.();
    } catch {
      // ignore if already stopped
    }
    await vite.close();
    dom.window.close();
    // React 18's scheduler opens a module-level MessageChannel in Node.js whose
    // MessagePort remains ref'd after tests complete; unref it so Node can exit.
    for (const handle of process._getActiveHandles()) {
      if (handle?.constructor?.name === 'MessagePort' && typeof handle.unref === 'function') {
        handle.unref();
      }
    }
  }
});
