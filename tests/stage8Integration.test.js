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

test('Stage 8: Authenticated backendRequest, AskAiModal universal router integration, and StatusObservabilityWorkspace', async () => {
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
  const origFetch = globalThis.fetch;

  try {
    const reactUrl = pathToFileURL(rootRequire.resolve('react')).href;
    const tlrUrl = pathToFileURL(rootRequire.resolve('@testing-library/react')).href;
    const React = (await import(reactUrl)).default;
    const { render, screen, fireEvent, waitFor, cleanup, act } = await import(tlrUrl);
    cleanupFn = cleanup;

    const { supabase } = await vite.ssrLoadModule('/src/data/supabaseClient.js');
    const { apiService, backendRequest } = await vite.ssrLoadModule('/src/data/apiService.js');
    const { store } = await vite.ssrLoadModule('/src/data/chatStore.js');
    const AskAiModal = (await vite.ssrLoadModule('/src/components/AskAiModal.jsx')).default;
    const StatusObservabilityWorkspace = (await vite.ssrLoadModule('/src/components/StatusObservabilityWorkspace.jsx')).default;

    let currentSession = {
      access_token: 'jwt-stage8-user-a',
      user: { id: 'user-a', email: 'alice@example.com', user_metadata: { full_name: 'Alice' } }
    };
    supabase.auth.getSession = async () => ({ data: { session: currentSession }, error: null });

    // 1. backendRequest attaches Bearer token and rejects unauthenticated sessions
    const fetchCalls = [];
    globalThis.fetch = async (url, init) => {
      fetchCalls.push({ url, init });
      return {
        ok: true,
        json: async () => ({ status: 'success', connections: [] })
      };
    };

    const authedRes = await apiService.integrations.getConnections('user-a');
    assert.equal(authedRes.error, null);
    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0].init.headers.Authorization, 'Bearer jwt-stage8-user-a');

    currentSession = null;
    const unauthRes = await backendRequest('/integrations/connections');
    assert.ok(unauthRes.error, 'Unauthenticated backendRequest must fail closed');
    assert.equal(fetchCalls.length, 1, 'Unauthenticated request must not hit fetch');
    currentSession = {
      access_token: 'jwt-stage8-user-a',
      user: { id: 'user-a', email: 'alice@example.com', user_metadata: { full_name: 'Alice' } }
    };

    // 2. AskAiModal routes through apiService.messages.sendMessage, prevents duplicate clicks, and displays safe replies
    const origSendMessage = apiService.messages.sendMessage;
    let resolvePendingSend;
    let sendCount = 0;
    apiService.messages.sendMessage = async (payload) => {
      sendCount += 1;
      return new Promise((resolve) => {
        resolvePendingSend = () =>
          resolve({
            data: { id: payload.id, text: payload.text, sender: 'Alice', isSelf: true },
            agentReplies: [
              { id: 'reply-1', sender: 'Tech Lead', role: 'Agent', text: 'Key point: deploy after schema migration.' }
            ],
            processingStatus: 'completed',
            error: null
          });
      });
    };

    const completedPayloads = [];
    render(
      React.createElement(AskAiModal, {
        message: { id: 'm1', sender: 'Bob', time: '10:00', text: 'Should we deploy before running migration 021?' },
        squadId: 'squad-alpha',
        currentUser: { id: 'user-a', name: 'Alice', role: 'Owner' },
        isDirectChat: false,
        onSuccess: (res) => completedPayloads.push(res),
        onClose: () => {}
      })
    );

    const summarizeBtn = screen.getByText('Summarize & Explain').closest('button');
    const actionItemsBtn = screen.getByText('Extract Action Items').closest('button');
    fireEvent.click(summarizeBtn);
    // Duplicate click while loading must be ignored
    fireEvent.click(actionItemsBtn);
    assert.equal(sendCount, 1);
    assert.ok(screen.getByText('Routing request to squad AI agents...'));

    await act(async () => {
      resolvePendingSend();
    });

    await waitFor(() => {
      assert.ok(screen.getByText('Key point: deploy after schema migration.'));
    });
    assert.equal(completedPayloads.length, 1);
    cleanup();

    // Direct chat shows honest restriction and disables actions
    render(
      React.createElement(AskAiModal, {
        message: { id: 'm2', sender: 'Bob', time: '10:01', text: 'Hey there' },
        squadId: 'dm-1',
        currentUser: { id: 'user-a', name: 'Alice', role: 'Member' },
        isDirectChat: true,
        onClose: () => {}
      })
    );
    assert.ok(screen.getByText('Squad channel required'));
    assert.equal(screen.getByText('Summarize & Explain').closest('button').disabled, true);
    cleanup();
    apiService.messages.sendMessage = origSendMessage;

    // 3. StatusObservabilityWorkspace displays real agent_runs, subscribes/cleans up, and keeps unsupported metrics Unavailable
    const origGetChats = store.getChats;
    const origGetRecentRuns = apiService.agents.getRecentRuns;
    const origSubscribe = apiService.agents.subscribeToAgentRuns;
    let unsubscribed = false;
    let realtimeCallback = null;

    store.getChats = () => [
      {
        id: 'squad-alpha',
        title: 'Alpha Engineering',
        type: 'group',
        messages: [
          { id: 'u1', processingStatus: 'failed', processingError: 'transient_timeout', retryable: true }
        ]
      }
    ];
    apiService.agents.getRecentRuns = async () => ({
      data: [
        { id: 'run-1', squad_id: 'squad-alpha', agent_id: 'tech-lead', status: 'thinking', mode: 'workflow', created_at: '2026-11-27T00:00:00Z' }
      ],
      error: null,
      tableMissing: false
    });
    apiService.agents.subscribeToAgentRuns = (_squadId, { onRunChange, onStatusChange }) => {
      realtimeCallback = onRunChange;
      onStatusChange?.('SUBSCRIBED');
      return () => {
        unsubscribed = true;
      };
    };

    const { unmount } = render(React.createElement(StatusObservabilityWorkspace));
    await waitFor(() => {
      assert.ok(screen.getByText('Tech Lead'));
      assert.ok(screen.getByText('Unavailable'));
      assert.ok(screen.getByText('transient_timeout'));
    });

    await act(async () => {
      realtimeCallback({
        eventType: 'UPDATE',
        new: { id: 'run-1', squad_id: 'squad-alpha', agent_id: 'tech-lead', status: 'completed', mode: 'workflow', created_at: '2026-11-27T00:00:00Z' }
      });
    });
    await waitFor(() => {
      assert.ok(screen.getByText('completed'));
    });

    unmount();
    assert.equal(unsubscribed, true, 'Realtime agent_runs subscription must clean up on unmount');

    store.getChats = origGetChats;
    apiService.agents.getRecentRuns = origGetRecentRuns;
    apiService.agents.subscribeToAgentRuns = origSubscribe;
  } finally {
    globalThis.fetch = origFetch;
    if (cleanupFn) cleanupFn();
    await vite.close();
    dom.window.close();
  }
});
