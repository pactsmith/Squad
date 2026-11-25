// One-time browser localStorage cleanup utility for Synapse (SquadChat)
// Removes obsolete fake-database keys by prefix while preserving real queues and UI preferences.

export const CLEANUP_FLAG_KEY = 'synapse_cleanup_v1_done';

const FAKE_DATA_PREFIXES = [
  'synapse_auth_session_',
  'synapse_tasks',
  'synapse_connected_repos',
  'synapse_squad_chats_'
];

const PRESERVED_KEYS = new Set([
  CLEANUP_FLAG_KEY,
  'synapse_offline_sync_queue_v1',
  'theme',
  'fontScale',
  'sidebarWidth'
]);

function shouldPreserveKey(key) {
  if (!key) return true;
  if (PRESERVED_KEYS.has(key)) return true;
  if (key.startsWith('sb-')) return true; // Supabase Auth session keys
  if (/^(theme|fontScale|sidebarWidth)$/i.test(key)) return true;
  if (key.includes('theme') || key.includes('fontScale') || key.includes('sidebarWidth')) return true;
  return false;
}

export function runOneTimeStorageCleanup() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (window.localStorage.getItem(CLEANUP_FLAG_KEY) === 'true') {
      return;
    }

    const keysToCheck = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) keysToCheck.push(key);
    }

    for (const key of keysToCheck) {
      if (shouldPreserveKey(key)) continue;
      if (FAKE_DATA_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        window.localStorage.removeItem(key);
      }
    }

    window.localStorage.setItem(CLEANUP_FLAG_KEY, 'true');
  } catch (err) {
    console.warn('Could not run one-time localStorage cleanup:', err);
  }
}

// Run immediately upon module import so cleanup executes before stores hydrate
runOneTimeStorageCleanup();
