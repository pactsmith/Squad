import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = fs.realpathSync.native(path.resolve(__dirname, '..'));

function setupDom() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost:3000/'
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  return dom;
}

test('Stage 9: Frontend user isolation, logout/account switch cache clearing, and channel cleanup', async () => {
  const dom = setupDom();
  const vite = await createServer({
    root: rootDir,
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**/*'] } },
    appType: 'custom',
    plugins: [
      {
        name: 'test-env-override',
        config() {
          return {
            define: {
              'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://test-project.supabase.co'),
              'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-anon-key-only')
            }
          };
        }
      }
    ]
  });

  try {
    const { supabase } = await vite.ssrLoadModule('/src/data/supabaseClient.js');
    const { chatStore } = await vite.ssrLoadModule('/src/data/chatStore.js');
    const { authStore } = await vite.ssrLoadModule('/src/data/authStore.js');
    const { idbStorage } = await vite.ssrLoadModule('/src/data/indexedDB.js');

    let removedAllChannels = 0;
    supabase.removeAllChannels = async () => {
      removedAllChannels += 1;
      return [];
    };
    supabase.auth.signOut = async () => ({ error: null });

    // Seed User A state + IndexedDB cache
    chatStore.setActiveUser('user-a', { id: 'user-a', name: 'Alice' });
    chatStore.addMessage('squad-a', {
      id: 'm1',
      sender: 'Alice',
      senderId: 'user-a',
      text: 'Private to User A'
    });
    await idbStorage.putSquad({ id: 'squad-a', title: 'User A Squad', ownerId: 'user-a', humans: [{ id: 'user-a' }] });
    assert.equal((await idbStorage.getAllSquads()).length, 1);

    // Switching to User B clears User A in-memory and IndexedDB state
    chatStore.setActiveUser('user-b', { id: 'user-b', name: 'Bob' });
    assert.deepEqual(chatStore.getChats('user-b'), {});
    assert.deepEqual(chatStore.getChats('user-a'), {});
    assert.equal((await idbStorage.getAllSquads()).length, 0);

    // Logout clears channels, store, IndexedDB, and localStorage
    localStorage.setItem('synapse_auth_session_v1', JSON.stringify({ user: { id: 'user-b' } }));
    await idbStorage.putSquad({ id: 'squad-b', title: 'User B Squad', ownerId: 'user-b', humans: [{ id: 'user-b' }] });
    await authStore.logout();

    assert.equal(removedAllChannels >= 1, true);
    assert.equal(localStorage.getItem('synapse_auth_session_v1'), null);
    assert.equal((await idbStorage.getAllSquads()).length, 0);
    assert.deepEqual(chatStore.getChats('user-b'), {});
  } finally {
    await vite.close();
    dom.window.close();
  }
});
