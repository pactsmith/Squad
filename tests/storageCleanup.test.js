import test from 'node:test';
import assert from 'node:assert/strict';
import { CLEANUP_FLAG_KEY, runOneTimeStorageCleanup } from '../src/data/storageCleanup.js';

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
    snapshot() {
      return Object.fromEntries(map.entries());
    }
  };
}

test('storageCleanup runs cleanly on empty localStorage and sets one-time flag', () => {
  const storage = createMockStorage();
  globalThis.window = { localStorage: storage };

  try {
    runOneTimeStorageCleanup();
    assert.equal(storage.getItem(CLEANUP_FLAG_KEY), 'true');
    assert.deepEqual(storage.snapshot(), {
      [CLEANUP_FLAG_KEY]: 'true'
    });
  } finally {
    delete globalThis.window;
  }
});

test('storageCleanup deletes obsolete fake-DB prefixes while preserving real queue, auth, and UI preferences', () => {
  const storage = createMockStorage({
    synapse_auth_session_v1: '{"user":"legacy"}',
    synapse_tasks: '[{"id":"old"}]',
    synapse_tasks_default: '[]',
    synapse_tasks_v2: '[{"id":"task-1"}]',
    synapse_connected_repos_default: '[]',
    synapse_connected_repos_v2_u1: '[{"id":"repo-1"}]',
    synapse_squad_chats_v1: '{"sq-1":{}}',
    synapse_offline_sync_queue_v1: '[{"id":"q1","type":"SEND_MESSAGE"}]',
    'sb-project-auth-token': '{"access_token":"real-jwt"}',
    theme: 'ivory-slate',
    fontScale: '15',
    sidebarWidth: '300'
  });
  globalThis.window = { localStorage: storage };

  try {
    runOneTimeStorageCleanup();

    assert.equal(storage.getItem('synapse_auth_session_v1'), null);
    assert.equal(storage.getItem('synapse_tasks'), null);
    assert.equal(storage.getItem('synapse_tasks_default'), null);
    assert.equal(storage.getItem('synapse_tasks_v2'), null);
    assert.equal(storage.getItem('synapse_connected_repos_default'), null);
    assert.equal(storage.getItem('synapse_connected_repos_v2_u1'), null);
    assert.equal(storage.getItem('synapse_squad_chats_v1'), null);

    assert.equal(storage.getItem('synapse_offline_sync_queue_v1'), '[{"id":"q1","type":"SEND_MESSAGE"}]');
    assert.equal(storage.getItem('sb-project-auth-token'), '{"access_token":"real-jwt"}');
    assert.equal(storage.getItem('theme'), 'ivory-slate');
    assert.equal(storage.getItem('fontScale'), '15');
    assert.equal(storage.getItem('sidebarWidth'), '300');
    assert.equal(storage.getItem(CLEANUP_FLAG_KEY), 'true');
  } finally {
    delete globalThis.window;
  }
});

test('storageCleanup skips re-execution once synapse_cleanup_v1_done is set', () => {
  const storage = createMockStorage({
    [CLEANUP_FLAG_KEY]: 'true',
    synapse_tasks: 'should-not-be-touched-when-flag-set'
  });
  globalThis.window = { localStorage: storage };

  try {
    runOneTimeStorageCleanup();
    assert.equal(storage.getItem('synapse_tasks'), 'should-not-be-touched-when-flag-set');
  } finally {
    delete globalThis.window;
  }
});
