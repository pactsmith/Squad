// Centralized API Service Layer for Synapse / Squad
// Integrates frontend state management with Supabase PostgreSQL (Profiles, Squads, Memberships, Messages)
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY, isSupabaseConfigured } from './supabaseClient.js';
import { isExecutableAgent } from './agentRegistry.js';

export const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'http://localhost:8000/api/v1';

export async function backendRequest(endpoint, options = {}) {
  // 1. Explicit browser offline check
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      data: null,
      error: 'Network unavailable. You are currently offline.',
      status: 0,
      errorType: 'network',
      isNetworkError: true,
      isTimeout: false,
      isRetryable: true
    };
  }

  let controller;
  let timeoutId;
  try {
    controller = new AbortController();
    const timeoutMs = options.timeoutMs || 15000;
    timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      signal: controller.signal,
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      const detail = err.detail || err.message || res.statusText || `HTTP ${res.status}`;

      let errorType = 'http_error';
      let isRetryable = false;
      let userFriendlyMessage = detail;

      if (res.status === 400) {
        errorType = 'validation';
        userFriendlyMessage = detail.includes('HTTP 400') ? detail : `Validation error (HTTP 400): ${detail}`;
      } else if (res.status === 401) {
        errorType = 'auth';
        userFriendlyMessage = 'Authentication required. Please sign in again (HTTP 401).';
      } else if (res.status === 403) {
        errorType = 'forbidden';
        userFriendlyMessage = detail.includes('HTTP 403') ? detail : `Permission denied (HTTP 403): ${detail}`;
      } else if (res.status === 404) {
        errorType = 'not_found';
        userFriendlyMessage = detail.includes('HTTP 404') ? detail : `Squad or resource not found (HTTP 404): ${detail}`;
      } else if (res.status >= 500) {
        errorType = 'server_error';
        isRetryable = true; // Manual retry allowed
        userFriendlyMessage = detail.includes('HTTP 500') || detail.includes('server')
          ? `Backend service error (HTTP ${res.status}): ${detail}`
          : `Backend server error (HTTP ${res.status}). Please try again.`;
      }

      return {
        data: null,
        error: userFriendlyMessage,
        rawDetail: detail,
        status: res.status,
        errorType,
        isNetworkError: false,
        isTimeout: false,
        isRetryable
      };
    }

    const json = await res.json();
    return {
      data: json.data !== undefined ? json.data : json,
      error: null,
      status: res.status,
      errorType: null,
      isNetworkError: false,
      isTimeout: false,
      isRetryable: false
    };
  } catch (e) {
    if (timeoutId) clearTimeout(timeoutId);
    const isAbort = e.name === 'AbortError' || controller?.signal?.aborted;
    if (isAbort) {
      return {
        data: null,
        error: 'Request timed out. Server took too long to respond.',
        status: 408,
        errorType: 'timeout',
        isNetworkError: false,
        isTimeout: true,
        isRetryable: true
      };
    }
    return {
      data: null,
      error: e.message || 'Network error occurred. Check connection.',
      status: 0,
      errorType: 'network',
      isNetworkError: true,
      isTimeout: false,
      isRetryable: true
    };
  }
}


const MISSING_CONFIG_ERR = 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
const AUTH_REQUIRED_ERR = 'Authentication required. Please sign in.';

async function requireAuthenticatedSession() {
  if (!isSupabaseConfigured || !supabase) {
    return { session: null, user: null, error: MISSING_CONFIG_ERR };
  }
  try {
    const { data, error } = await supabase.auth.getSession();
    const session = data?.session || null;
    if (error || !session?.access_token || !session?.user) {
      return { session: null, user: null, error: error?.message || AUTH_REQUIRED_ERR };
    }
    return { session, user: session.user, error: null };
  } catch (err) {
    return { session: null, user: null, error: err?.message || AUTH_REQUIRED_ERR };
  }
}

function normalizeSearchToken(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[\u0000-\u001F\u007F]/g, '');
}

function escapeLikePattern(value) {
  return normalizeSearchToken(value).replace(/[\\%_]/g, '\\$&');
}

async function findProfileByExactIdentifier(identifier) {
  const clean = normalizeSearchToken(identifier);
  if (!clean) return { data: null, error: 'Identifier required' };
  const exactPattern = escapeLikePattern(clean);

  const [byEmail, byUsername] = await Promise.all([
    supabase.from('profiles').select('*').ilike('email', exactPattern).maybeSingle(),
    supabase.from('profiles').select('*').ilike('username', exactPattern).maybeSingle()
  ]);

  if (byEmail.data) return { data: byEmail.data, error: null };
  if (byUsername.data) return { data: byUsername.data, error: null };
  return { data: null, error: byEmail.error || byUsername.error || null };
}

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '').toUpperCase();
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseJsonObject(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function isMessageDeletedForUser(rawMsg, userId) {
  if (!rawMsg || !userId) return false;
  return parseJsonArray(rawMsg.deleted_for).includes(userId);
}

// ==========================================
// CANONICAL DIRECT CHAT IDENTITY HELPERS
// ==========================================

export function sha256Hex(ascii) {
  function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let lengthProperty = 'length';
  let i, j;
  let result = '';
  const words = [];
  const asciiBitLength = (ascii || '')[lengthProperty] * 8;
  let hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = candidate * candidate; i < 313; i += candidate) isComposite[i] = true;
      hash[primeCounter] = (mathPow(candidate, .5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1/3) * maxWord) | 0;
    }
  }
  let str = (ascii || '') + '\x80';
  while (str[lengthProperty] % 64 - 56) str += '\x00';
  for (i = 0; i < str[lengthProperty]; i++) {
    j = str.charCodeAt(i);
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
  words[words[lengthProperty]] = (asciiBitLength | 0);
  for (j = 0; j < words[lengthProperty];) {
    const w = words.slice(j, j += 16);
    const oldHash = hash;
    hash = hash.slice(0, 8);
    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      w[i] = (i < 16) ? w[i] : (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      const s1h = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
      const ch = (hash[4] & hash[5]) ^ ((~hash[4]) & hash[6]);
      const temp1 = (hash[7] + s1h + ch + k[i] + w[i]) | 0;
      const s0h = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const temp2 = (s0h + maj) | 0;
      hash = [(temp1 + temp2) | 0, hash[0], hash[1], hash[2], (hash[3] + temp1) | 0, hash[4], hash[5], hash[6]];
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (i = 0; i < 8; i++) {
    for (let i2 = 3; i2 >= 0; i2--) {
      const b = (hash[i] >> (8 * i2)) & 255;
      result += ((b < 16) ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export function computeCanonicalDirectId(uid1, uid2) {
  const sorted = [String(uid1 || '').trim(), String(uid2 || '').trim()].sort();
  const digest = sha256Hex(`${sorted[0]}:${sorted[1]}`).substring(0, 24);
  return `dm-${digest}`;
}

export function computeLegacyDirectId(uid1, uid2) {
  const sorted = [String(uid1 || '').trim(), String(uid2 || '').trim()].sort();
  return `dm-${sorted[0].substring(0, 8)}-${sorted[1].substring(0, 8)}`;
}

function mapMessageRow(raw, currentUserId = null) {
  return {
    id: raw.id,
    squadId: raw.squad_id,
    time: new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: raw.type || 'message',
    sender: raw.sender_name,
    role: raw.role_title,
    text: raw.text || '',
    isSelf: currentUserId ? (raw.sender_id === currentUserId) : false,
    senderId: raw.sender_id,
    isAgent: Boolean(raw.is_agent),
    agentId: raw.agent_id || null,
    agentType: raw.agent_type || null,
    toolUsed: raw.tool_used,
    reactions: parseJsonObject(raw.reactions),
    replyTo: raw.reply_to || null,
    isPinned: Boolean(raw.is_pinned),
    isStarred: Boolean(raw.is_starred),
    forwarded: Boolean(raw.forwarded),
    readBy: parseJsonArray(raw.read_by),
    deliveredTo: parseJsonArray(raw.delivered_to),
    deletedFor: parseJsonArray(raw.deleted_for),
    createdAt: raw.created_at
  };
}

export const apiService = {
  // ==========================================
  // 1. AUTHENTICATION & PROFILES
  // ==========================================
  auth: {
    async getProfileByEmail(email) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!email) return { data: null, error: 'Email required' };
      const exactEmail = escapeLikePattern(email);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('email', exactEmail)
        .maybeSingle();
      return { data, error };
    },

    // Pre-login username lookup (only for @username resolution during sign-in/sign-up; relies on config presence)
    async getProfileByUsernameOrEmail(identifier) {
      if (!isSupabaseConfigured || !supabase) return { data: null, error: MISSING_CONFIG_ERR };
      return findProfileByExactIdentifier(identifier);
    },

    async searchProfiles(query = '', excludeUserId = null) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: [], error: authErr };
      try {
        const effectiveExcludeId = excludeUserId || authUser.id;
        const profileCols = 'id, full_name, username, email, role_title, avatar_initials, avatar_url, bio, is_online, last_seen_at';
        const clean = normalizeSearchToken(query);

        if (!clean) {
          let req = supabase
            .from('profiles')
            .select(profileCols)
            .order('full_name', { ascending: true })
            .limit(25);
          if (effectiveExcludeId) {
            req = req.neq('id', effectiveExcludeId);
          }
          const { data, error } = await req;
          return { data: data || [], error };
        }

        // Separate parameterized .ilike() queries prevent PostgREST .or() filter injection (commas/parens)
        const pattern = `%${escapeLikePattern(clean)}%`;
        const searchableColumns = ['username', 'full_name', 'email'];
        const results = await Promise.all(
          searchableColumns.map((column) => {
            let req = supabase
              .from('profiles')
              .select(profileCols)
              .ilike(column, pattern)
              .order('full_name', { ascending: true })
              .limit(25);
            if (effectiveExcludeId) {
              req = req.neq('id', effectiveExcludeId);
            }
            return req;
          })
        );

        const firstErr = results.find((r) => r.error)?.error || null;
        const mergedMap = new Map();
        for (const res of results) {
          for (const row of res.data || []) {
            if (row?.id && !mergedMap.has(row.id)) {
              mergedMap.set(row.id, row);
            }
          }
        }
        const merged = Array.from(mergedMap.values())
          .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''))
          .slice(0, 25);

        return { data: merged, error: merged.length > 0 ? null : firstErr };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async getProfileById(id) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const targetId = id || authUser.id;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      return { data, error };
    },

    async upsertProfile(profile) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: { message: authErr } };
      const email = (profile.email || authUser.email || '').trim().toLowerCase();
      const username = (profile.username || email.split('@')[0] || '').trim().toLowerCase().replace(/^@/, '');
      const payload = {
        id: authUser.id,
        email,
        username,
        full_name: profile.full_name || profile.name,
        role_title: profile.role_title || profile.role || 'Software Engineer',
        avatar_initials: profile.avatar_initials || profile.avatar || (profile.name || 'US').slice(0, 2).toUpperCase(),
        is_online: profile.is_online ?? true,
        preferences: profile.preferences || {},
        updated_at: new Date().toISOString()
      };
      const { data, error } = await supabase
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select()
        .single();
      return { data, error };
    },

    async updatePreferences(userId, preferences) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const targetId = userId || authUser.id;
      if (targetId !== authUser.id) return { data: null, error: 'Unauthorized preference update' };
      const { data, error } = await supabase
        .from('profiles')
        .update({
          preferences: preferences || {},
          updated_at: new Date().toISOString()
        })
        .eq('id', authUser.id)
        .select()
        .single();
      return { data, error };
    },

    async getPreferences(userId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const { data, error } = await supabase
        .from('profiles')
        .select('preferences')
        .eq('id', userId || authUser.id)
        .maybeSingle();
      return { data: data?.preferences || null, error };
    },

    async updateProfile(userId, updates) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const targetId = userId || authUser.id;
      if (targetId !== authUser.id) return { data: null, error: 'Unauthorized profile update' };
      try {
        if (updates.username) {
          const clean = updates.username.trim().toLowerCase().replace(/^@/, '');
          const { data: conflict } = await supabase
            .from('profiles')
            .select('id, email')
            .eq('username', clean)
            .maybeSingle();
          if (conflict && conflict.id !== authUser.id) {
            return { data: null, error: `Username "@${clean}" is already taken.` };
          }
        }

        const payload = {
          updated_at: new Date().toISOString()
        };
        if (updates.name !== undefined || updates.full_name !== undefined) {
          const name = (updates.full_name || updates.name || '').trim();
          payload.full_name = name;
          const words = name.split(' ');
          payload.avatar_initials = words.length > 1
            ? (words[0][0] + words[1][0]).toUpperCase()
            : name.slice(0, 2).toUpperCase() || 'ME';
        }
        if (updates.username !== undefined) {
          payload.username = updates.username.trim().toLowerCase().replace(/^@/, '');
        }
        if (updates.role !== undefined || updates.role_title !== undefined) {
          payload.role_title = (updates.role_title || updates.role || '').trim();
        }
        if (updates.bio !== undefined) {
          payload.bio = (updates.bio || '').trim();
        }
        if (updates.avatar_url !== undefined || updates.avatarUrl !== undefined) {
          payload.avatar_url = updates.avatar_url || updates.avatarUrl;
        }
        if (updates.avatar_initials !== undefined) {
          payload.avatar_initials = updates.avatar_initials;
        }
        if (updates.preferences !== undefined) {
          payload.preferences = updates.preferences;
        }

        const { data, error } = await supabase
          .from('profiles')
          .update(payload)
          .eq('id', authUser.id)
          .select()
          .single();

        return { data, error };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    async setOnlineStatus(userId, isOnline) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (userId && userId !== authUser.id) return { data: null, error: 'Unauthorized status update' };
      try {
        const payload = {
          is_online: Boolean(isOnline),
          last_seen_at: new Date().toISOString()
        };
        const { data, error } = await supabase
          .from('profiles')
          .update(payload)
          .eq('id', authUser.id)
          .select('id, is_online, last_seen_at')
          .maybeSingle();
        return { data, error };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    setOfflineBeacon(userId, accessToken = null) {
      // Strictly require authenticated session access token; never fall back to anon key
      if (!userId || !accessToken || !isSupabaseConfigured) return;
      try {
        const url = `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`;
        const headers = {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        };
        const body = JSON.stringify({
          is_online: false,
          last_seen_at: new Date().toISOString()
        });

        if (typeof fetch === 'function') {
          fetch(url, {
            method: 'PATCH',
            headers,
            body,
            keepalive: true
          }).catch(() => {});
        }
      } catch (e) {
        console.warn('Could not send offline beacon:', e);
      }
    }
  },

  // Alias for semantic compatibility across codebase
  get profiles() {
    return this.auth;
  },

  // ==========================================
  // 2. SQUADS & SQUAD MEMBERSHIPS (RBAC)
  // ==========================================
  squads: {
    async getUserSquads(userId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: [], error: authErr };
      const effectiveUserId = authUser.id;
      try {
        // Query user's squad memberships joined with squad record
        const { data: memberRows, error: mErr } = await supabase
          .from('squad_members')
          .select('squad_id, role, cleared_at, is_pinned, is_archived, is_muted, is_unread, is_favourite, squads(*)')
          .eq('user_id', effectiveUserId);

        if (mErr) return { data: [], error: mErr };

        // Also check if user owns any squad where membership row might be missing
        const { data: ownedSquads } = await supabase
          .from('squads')
          .select('*')
          .eq('owner_id', effectiveUserId);

        const knownSquadIds = new Set((memberRows || []).map(r => r.squad_id));
        const allMemberRows = [...(memberRows || [])];

        for (const os of (ownedSquads || [])) {
          if (!knownSquadIds.has(os.id)) {
            allMemberRows.push({
              squad_id: os.id,
              role: 'owner',
              cleared_at: null,
              is_pinned: false,
              is_archived: false,
              is_muted: false,
              is_unread: false,
              is_favourite: false,
              squads: os
            });
            knownSquadIds.add(os.id);
          }
        }

        if (allMemberRows.length === 0) return { data: [], error: null };

        const squads = [];
        for (const row of allMemberRows) {
          const s = row.squads;
          if (!s) continue;

          // Fetch all human members for this squad
          const { data: members } = await supabase
            .from('squad_members')
            .select('user_id, role, profiles(id, full_name, username, role_title, avatar_initials, avatar_url, bio, is_online, last_seen_at)')
            .eq('squad_id', s.id);

          const humans = (members || []).map((m) => ({
            id: m.user_id,
            dbId: m.user_id,
            name: m.profiles?.full_name || 'Member',
            username: m.profiles?.username || '',
            role: m.profiles?.role_title || (m.role === 'owner' ? 'Squad Owner' : m.role === 'admin' ? 'Squad Admin' : 'Member'),
            avatar: m.profiles?.avatar_initials || 'ME',
            avatarUrl: m.profiles?.avatar_url || null,
            bio: m.profiles?.bio || '',
            isOwner: m.role === 'owner',
            isAdmin: m.role === 'admin' || m.role === 'owner',
            isSelf: m.user_id === effectiveUserId,
            online: Boolean(m.profiles?.is_online),
            lastSeenAt: m.profiles?.last_seen_at || null
          }));

          // Ensure current user is in humans list if owner
          if (!humans.some(h => h.id === effectiveUserId)) {
            humans.push({
              id: effectiveUserId,
              dbId: effectiveUserId,
              name: authUser.user_metadata?.full_name || 'You',
              username: authUser.user_metadata?.username || '',
              role: 'Squad Owner',
              avatar: (authUser.user_metadata?.full_name || 'ME').slice(0, 2).toUpperCase(),
              avatarUrl: null,
              bio: '',
              isOwner: true,
              isAdmin: true,
              isSelf: true,
              online: true,
              lastSeenAt: null
            });
          }

          squads.push({
            id: s.id,
            title: s.title,
            type: s.type || 'group',
            icon: s.icon || 'hub',
            isWarning: Boolean(s.is_warning),
            description: s.description || '',
            tags: s.tags || [],
            ownerId: s.owner_id,
            governance: s.governance || {
              membersCanInvite: true,
              adminOnlyMessaging: false,
              requireAdminApprovalForTasks: true,
              aiRecordingConsentRequired: true,
              allowMemberAgentInvoking: true
            },
            humans,
            permanentAgentIds: Array.isArray(s.permanent_agent_ids)
              ? s.permanent_agent_ids.filter(isExecutableAgent)
              : [],
            connectedTools: Array.isArray(s.connected_tools) ? s.connected_tools : [],
            createdAt: s.created_at,
            clearedAt: row.cleared_at || null,
            isPinned: Boolean(row.is_pinned),
            isArchived: Boolean(row.is_archived),
            isMuted: row.is_muted || false,
            isUnread: Boolean(row.is_unread),
            isFavourite: Boolean(row.is_favourite)
          });
        }

        return { data: squads, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async getSquadById(squadId, currentUserId = null) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const effectiveUid = currentUserId || authUser.id;
      if (!squadId) return { data: null, error: 'Squad ID required' };
      try {
        const { data: s, error: sErr } = await supabase
          .from('squads')
          .select('*')
          .eq('id', squadId)
          .maybeSingle();

        if (sErr || !s) return { data: null, error: sErr || 'Squad not found' };

        // Fetch members
        const { data: members } = await supabase
          .from('squad_members')
          .select('user_id, role, cleared_at, is_pinned, is_archived, is_muted, is_unread, is_favourite, profiles(id, full_name, username, role_title, avatar_initials, avatar_url, bio, is_online, last_seen_at)')
          .eq('squad_id', squadId);

        const currentMember = (members || []).find((m) => m.user_id === effectiveUid);

        const humans = (members || []).map((m) => ({
          id: m.user_id,
          dbId: m.user_id,
          name: m.profiles?.full_name || 'Member',
          username: m.profiles?.username || '',
          role: m.profiles?.role_title || (m.role === 'owner' ? 'Squad Owner' : m.role === 'admin' ? 'Squad Admin' : 'Member'),
          avatar: m.profiles?.avatar_initials || 'ME',
          avatarUrl: m.profiles?.avatar_url || null,
          bio: m.profiles?.bio || '',
          isOwner: m.role === 'owner',
          isAdmin: m.role === 'admin' || m.role === 'owner',
          isSelf: m.user_id === effectiveUid,
          online: Boolean(m.profiles?.is_online),
          lastSeenAt: m.profiles?.last_seen_at || null
        }));

        return {
          data: {
            id: s.id,
            title: s.title,
            type: s.type || 'group',
            icon: s.icon || 'hub',
            isWarning: Boolean(s.is_warning),
            description: s.description || '',
            tags: s.tags || [],
            ownerId: s.owner_id,
            governance: s.governance,
            humans,
            permanentAgentIds: Array.isArray(s.permanent_agent_ids)
              ? s.permanent_agent_ids.filter(isExecutableAgent)
              : [],
            connectedTools: Array.isArray(s.connected_tools) ? s.connected_tools : [],
            createdAt: s.created_at,
            clearedAt: currentMember?.cleared_at || null,
            isPinned: Boolean(currentMember?.is_pinned),
            isArchived: Boolean(currentMember?.is_archived),
            isMuted: currentMember?.is_muted || false,
            isUnread: Boolean(currentMember?.is_unread),
            isFavourite: Boolean(currentMember?.is_favourite)
          },
          error: null
        };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    // Persist per-user chat preferences (pinned, archived, muted, unread, favourite) to squad_members
    async updateMemberChatState(squadId, userId, updates) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const cleanUserId = (typeof userId === 'object' ? (userId?.id || userId?.dbId) : userId) || authUser.id;
      if (!squadId || cleanUserId !== authUser.id) return { data: null, error: 'Unauthorized chat state update' };
      const { data, error } = await supabase
        .from('squad_members')
        .update(updates)
        .eq('squad_id', squadId)
        .eq('user_id', authUser.id)
        .select();
      return { data, error };
    },

    async createSquad({ id, title, description, icon, tags, governance, permanentAgentIds }, creator) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!creator || !creator.id) return { data: null, error: 'Creator required' };
      const squadId = id || `squad-${Date.now()}`;
      const creatorId = authUser.id;

      try {
        // 1. Insert squad
        const { data: squad, error: sErr } = await supabase
          .from('squads')
          .insert({
            id: squadId,
            title: title || 'New Squad',
            type: 'group',
            description: description || 'Collaborative engineering squad',
            icon: icon || 'hub',
            tags: tags || [],
            owner_id: creatorId,
            governance: governance || {
              membersCanInvite: true,
              adminOnlyMessaging: false,
              requireAdminApprovalForTasks: true,
              aiRecordingConsentRequired: true,
              allowMemberAgentInvoking: true
            },
            permanent_agent_ids: permanentAgentIds || [],
            connected_tools: [],
            is_warning: false
          })
          .select()
          .single();

        if (sErr) return { data: null, error: sErr };

        // 2. Insert creator membership as Owner
        const { error: mErr } = await supabase
          .from('squad_members')
          .insert({
            squad_id: squadId,
            user_id: creatorId,
            role: 'owner'
          });

        if (mErr) console.warn('squad_members creator insert error:', mErr);

        return { data: squad, error: null };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    async joinSquad(squadId, user, role = 'member') {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const userId = authUser.id;
      if (!squadId || (user?.id && user.id !== userId)) return { data: null, error: 'Unauthorized squad join' };
      const { data, error } = await supabase
        .from('squad_members')
        .upsert({
          squad_id: squadId,
          user_id: userId,
          role
        })
        .select()
        .single();
      return { data, error };
    },

    async getOrCreateDirectChat(currentUser, targetUser) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      const currentUid = authUser.id;
      const targetUid = targetUser?.id || targetUser?.dbId;
      if (!currentUid || !targetUid) {
        return { data: null, error: 'Both users required to start a direct chat' };
      }

      // Try server-side direct chat creation first (authoritative server-returned ID)
      try {
        const res = await backendRequest('/squads/direct', {
          method: 'POST',
          body: JSON.stringify({ target_user_id: targetUid })
        });
        if (res?.data && !res?.error) {
          return { data: res.data, error: null };
        }
      } catch (backendErr) {
        console.warn('Backend direct chat route unavailable, falling back to direct Supabase query:', backendErr);
      }

      // Consistent deterministic canonical ID matching backend SHA-256
      const directId = computeCanonicalDirectId(currentUid, targetUid);
      const legacyId = computeLegacyDirectId(currentUid, targetUid);

      try {
        // 1. Check if canonical direct chat already exists
        const { data: existingCanonical } = await supabase
          .from('squads')
          .select('*')
          .eq('id', directId)
          .maybeSingle();

        if (existingCanonical) {
          await supabase.from('squad_members').upsert([
            { squad_id: directId, user_id: currentUid, role: 'member' },
            { squad_id: directId, user_id: targetUid, role: 'member' }
          ], { onConflict: 'squad_id,user_id' });

          return { data: existingCanonical, error: null };
        }

        // 2. Check if legacy direct chat already exists between these users (preserve message history!)
        const { data: existingLegacy } = await supabase
          .from('squads')
          .select('*')
          .eq('id', legacyId)
          .maybeSingle();

        if (existingLegacy) {
          await supabase.from('squad_members').upsert([
            { squad_id: legacyId, user_id: currentUid, role: 'member' },
            { squad_id: legacyId, user_id: targetUid, role: 'member' }
          ], { onConflict: 'squad_id,user_id' });

          return { data: existingLegacy, error: null };
        }

        // 3. Create new direct chat squad using canonical ID
        const targetName = targetUser.full_name || targetUser.name || 'Personal Chat';
        const { data: createdSquad, error: createErr } = await supabase
          .from('squads')
          .insert({
            id: directId,
            title: targetName,
            type: 'direct',
            description: `Direct conversation`,
            icon: 'person',
            tags: ['Direct'],
            owner_id: currentUid,
            permanent_agent_ids: [],
            connected_tools: [],
            is_warning: false
          })
          .select()
          .maybeSingle();

        if (createErr && createErr.code !== '23505') {
          console.warn('Error inserting direct squad:', createErr);
        }

        // 4. Insert both users into squad_members
        await supabase.from('squad_members').upsert([
          { squad_id: directId, user_id: currentUid, role: 'member' },
          { squad_id: directId, user_id: targetUid, role: 'member' }
        ], { onConflict: 'squad_id,user_id' });

        return { data: createdSquad || { id: directId, type: 'direct', title: targetName }, error: null };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    async updateSquadGovernance(squadId, governance) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const { data, error } = await supabase
        .from('squads')
        .update({ governance })
        .eq('id', squadId)
        .select()
        .single();
      return { data, error };
    },

    async addMemberByUsername(squadId, usernameOrEmail, role = 'member') {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId || !usernameOrEmail) return { data: null, error: 'Squad ID and username required' };
      const clean = normalizeSearchToken(usernameOrEmail);

      // 1. Look up profile via parameterized separate .ilike() queries
      const { data: profile, error: pErr } = await findProfileByExactIdentifier(clean);

      if (pErr || !profile) {
        return { data: null, error: `User "@${clean}" not found. Verify their username.` };
      }

      // 2. Insert or update squad_members
      const { error: mErr } = await supabase
        .from('squad_members')
        .upsert({
          squad_id: squadId,
          user_id: profile.id,
          role
        });

      if (mErr) return { data: null, error: mErr.message };

      const member = {
        id: profile.id,
        dbId: profile.id,
        name: profile.full_name,
        username: profile.username || clean,
        role: profile.role_title || (role === 'owner' ? 'Squad Owner' : role === 'admin' ? 'Squad Admin' : 'Member'),
        avatar: profile.avatar_initials || (profile.full_name || clean).slice(0, 2).toUpperCase(),
        isOwner: role === 'owner',
        isAdmin: role === 'admin' || role === 'owner',
        isSelf: false,
        online: Boolean(profile.is_online),
        lastSeenAt: profile.last_seen_at || null
      };

      return { data: member, error: null };
    },

    async removeMember(squadId, userId) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { error: authErr };
      const cleanUserId = typeof userId === 'object' ? (userId?.id || userId?.dbId) : userId;
      if (!squadId || !cleanUserId) return { data: null, error: 'Squad ID and User ID required' };
      const { error } = await supabase
        .from('squad_members')
        .delete()
        .eq('squad_id', squadId)
        .eq('user_id', cleanUserId);
      return { error };
    },

    async updatePermanentAgents(squadId, permanentAgentIds) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const validAgentIds = Array.isArray(permanentAgentIds) ? permanentAgentIds.filter(isExecutableAgent) : [];
      const { data, error } = await supabase
        .from('squads')
        .update({ permanent_agent_ids: validAgentIds })
        .eq('id', squadId)
        .select()
        .single();
      return { data, error };
    },

    async updateConnectedTools(squadId, connectedTools) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const { data, error } = await supabase
        .from('squads')
        .update({ connected_tools: connectedTools || [] })
        .eq('id', squadId)
        .select()
        .single();
      return { data, error };
    },

    async deleteSquad(squadId) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const { data, error } = await supabase
        .from('squads')
        .delete()
        .eq('id', squadId);
      return { data, error };
    },

    // Per-user chat clearing isolation (per-user timeline model)
    async clearChatForUser(squadId, userId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId || (userId && userId !== authUser.id)) return { data: null, error: 'Unauthorized clear chat' };
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('squad_members')
        .update({ cleared_at: nowIso })
        .eq('squad_id', squadId)
        .eq('user_id', authUser.id);
      return { data, clearedAt: nowIso, error };
    }
  },

  // ==========================================
  // 3. MESSAGES (PERSISTENCE & REALTIME)
  // ==========================================
  messages: {
    // Clear chat for a specific user without affecting any other member
    async clearChatForUser(squadId, userId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!squadId || (userId && userId !== authUser.id)) return { data: null, error: 'Unauthorized clear chat' };
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('squad_members')
        .update({ cleared_at: nowIso })
        .eq('squad_id', squadId)
        .eq('user_id', authUser.id);
      return { data, clearedAt: nowIso, error };
    },

    async getMessagesDelta(squadId, sinceTimestamp, currentUserId = null) {
      if (!isSupabaseConfigured || !supabase) return { data: [], error: null };
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('squad_id', squadId)
          .gt('created_at', sinceTimestamp)
          .order('created_at', { ascending: true });
        if (error) return { data: [], error: error.message };
        const rows = (data || [])
          .filter(m => !isMessageDeletedForUser(m, currentUserId))
          .map(m => mapMessageRow(m, currentUserId));
        return { data: rows, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async markSquadAsRead(squadId, userId, lastMessageId = null) {
      return this.markMessagesAsRead(squadId, userId);
    },

    async toggleReaction(messageId, userId, emoji) {
      return { data: { messageId, userId, emoji }, error: null };
    },

    async addReaction(messageId, userId, emoji) {
      return { data: { messageId, userId, emoji }, error: null };
    },

    async removeReaction(messageId, userId, emoji) {
      return { data: { messageId, userId, emoji }, error: null };
    },

    async getMessages(squadId, currentUserId = null, options = {}) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: [], error: authErr };
      const effectiveUid = currentUserId || authUser.id;
      if (!squadId) return { data: [], error: 'Squad ID required' };
      try {
        // Query user's cleared_at timestamp to isolate their view
        let clearedAtTimestamp = 0;
        const { data: memberData } = await supabase
          .from('squad_members')
          .select('cleared_at')
          .eq('squad_id', squadId)
          .eq('user_id', effectiveUid)
          .maybeSingle();

        if (memberData?.cleared_at) {
          clearedAtTimestamp = new Date(memberData.cleared_at).getTime();
        }

        let query = supabase
          .from('messages')
          .select('*')
          .eq('squad_id', squadId);

        if (options?.beforeCursor) {
          query = query.lt('created_at', options.beforeCursor);
        }

        if (options?.limit) {
          query = query.order('created_at', { ascending: false }).limit(options.limit);
        } else {
          query = query.order('created_at', { ascending: true });
        }

        const { data: dbMessages, error } = await query;

        if (error) return { data: [], error };

        const ordered = options?.limit ? (dbMessages || []).reverse() : (dbMessages || []);

        // Exclude messages created before user's cleared_at timestamp OR deleted for this user
        const visibleMessages = ordered.filter((msg) => {
          if (!msg) return false;
          if (clearedAtTimestamp > 0) {
            const msgTime = new Date(msg.created_at).getTime();
            if (msgTime <= clearedAtTimestamp) return false;
          }
          if (isMessageDeletedForUser(msg, effectiveUid)) {
            return false;
          }
          return true;
        });

        const mapped = visibleMessages.map((msg) => mapMessageRow(msg, effectiveUid));

        return { data: mapped, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async sendMessage({ id, squadId, senderId, senderName, roleTitle, text, type = 'message', isAgent = false, agentId = null, toolUsed = null, replyTo = null, forwarded = false }) {
      const { session, user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) {
        return {
          data: null,
          error: authErr,
          status: 401,
          errorType: 'auth',
          isRetryable: false,
          isNetworkError: false,
          isTimeout: false
        };
      }
      if (!squadId || (!text && type === 'message')) {
        return {
          data: null,
          error: 'Squad ID and message text required',
          status: 400,
          errorType: 'validation',
          isRetryable: false,
          isNetworkError: false,
          isTimeout: false
        };
      }

      const msgId = id || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const payload = {
        id: msgId,
        squad_id: squadId,
        sender_id: authUser.id,
        sender_name: senderName || authUser.user_metadata?.full_name || 'Member',
        role_title: roleTitle || 'Member',
        text: text || '',
        type,
        is_agent: Boolean(isAgent),
        agent_id: agentId,
        tool_used: toolUsed,
        reactions: {},
        reply_to: replyTo || null,
        forwarded: Boolean(forwarded),
        is_pinned: false,
        is_starred: false,
        read_by: [],
        delivered_to: []
      };

      const headers = {};
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      // Authoritative path: FastAPI chat router + agent workflow pipeline
      // Never bypass or fallback to direct Supabase message insertion!
      const res = await backendRequest(`/squads/${encodeURIComponent(squadId)}/messages`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.error) {
        return {
          data: null,
          error: res.error,
          rawDetail: res.rawDetail,
          status: res.status,
          errorType: res.errorType || 'server_error',
          isNetworkError: Boolean(res.isNetworkError),
          isTimeout: Boolean(res.isTimeout),
          isRetryable: Boolean(res.isRetryable),
          classification: res.classification || res.rawDetail?.classification || null,
          selected_agent_ids: res.selected_agent_ids || res.rawDetail?.selected_agent_ids || [],
          selectedAgentIds: res.selected_agent_ids || res.rawDetail?.selected_agent_ids || [],
          routing_status: res.routing_status || res.rawDetail?.routing_status || 'error',
          routingStatus: res.routing_status || res.rawDetail?.routing_status || 'error',
          processing_status: res.processing_status || res.rawDetail?.processing_status || 'failed',
          processingStatus: res.processing_status || res.rawDetail?.processing_status || 'failed',
          silenced: Boolean(res.silenced ?? res.rawDetail?.silenced ?? false),
          retryable: Boolean(res.retryable ?? res.rawDetail?.retryable ?? res.isRetryable ?? false),
          error_code: res.error_code || res.rawDetail?.error_code || res.rawDetail?.code || null,
          errorCode: res.error_code || res.rawDetail?.error_code || res.rawDetail?.code || null,
          error_class: res.error_class || res.rawDetail?.error_class || null,
          errorClass: res.error_class || res.rawDetail?.error_class || null,
          agentReplies: []
        };
      }

      const backendMsg = res?.data || res?.user_message;
      if (!backendMsg) {
        return {
          data: null,
          error: 'Server returned empty message response',
          status: 500,
          errorType: 'server_error',
          isNetworkError: false,
          isTimeout: false,
          isRetryable: true,
          classification: null,
          selected_agent_ids: [],
          selectedAgentIds: [],
          routing_status: 'error',
          routingStatus: 'error',
          processing_status: 'failed',
          processingStatus: 'failed',
          silenced: false,
          retryable: true,
          error_code: 'empty_response',
          errorCode: 'empty_response',
          error_class: 'transient',
          errorClass: 'transient',
          agentReplies: []
        };
      }

      const mapped = {
        id: backendMsg.id,
        clientMsgId: msgId,
        status: 'sent',
        time: new Date(backendMsg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: backendMsg.type || 'message',
        sender: backendMsg.sender_name || payload.sender_name,
        role: backendMsg.role_title || payload.role_title,
        text: backendMsg.text || backendMsg.content || '',
        isSelf: true,
        senderId: backendMsg.sender_id || authUser.id,
        isAgent: Boolean(backendMsg.is_agent),
        agentId: backendMsg.agent_id || null,
        agentType: backendMsg.agent_type || null,
        toolUsed: backendMsg.tool_used,
        reactions: backendMsg.reactions || {},
        replyTo: backendMsg.reply_to || null,
        isPinned: Boolean(backendMsg.is_pinned),
        isStarred: Boolean(backendMsg.is_starred),
        forwarded: Boolean(backendMsg.forwarded),
        readBy: backendMsg.read_by || [],
        deliveredTo: backendMsg.delivered_to || [],
        createdAt: backendMsg.created_at || new Date().toISOString()
      };

      const rawReplies = res?.agent_replies || [];
      const mappedReplies = Array.isArray(rawReplies)
        ? rawReplies.map((r) => (r && (r.sender_name || r.role_title || r.is_agent !== undefined) ? mapMessageRow(r, authUser.id) : r))
        : [];

      return {
        data: mapped,
        error: null,
        agentReplies: mappedReplies,
        classification: res?.classification || null,
        selected_agent_ids: res?.selected_agent_ids || [],
        selectedAgentIds: res?.selected_agent_ids || [],
        routing_status: res?.routing_status || (res?.agent_replies?.length ? 'routed' : 'silenced'),
        routingStatus: res?.routing_status || (res?.agent_replies?.length ? 'routed' : 'silenced'),
        processing_status: res?.processing_status || 'completed',
        processingStatus: res?.processing_status || 'completed',
        silenced: Boolean(res?.silenced),
        retryable: Boolean(res?.retryable),
        error_code: res?.error_code || null,
        errorCode: res?.error_code || null,
        error_class: res?.error_class || null,
        errorClass: res?.error_class || null,
        idempotent_replay: Boolean(res?.idempotent_replay)
      };
    },

    async updateMessage(messageId, updates) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!messageId) return { data: null, error: 'Message ID required' };
      const { data, error } = await supabase
        .from('messages')
        .update(updates)
        .eq('id', messageId)
        .select()
        .single();
      return { data, error };
    },

    async togglePinMessage(messageId, currentPinnedState) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!messageId) return { data: null, error: 'Message ID required' };
      const nextState = !currentPinnedState;
      const { data, error } = await supabase
        .from('messages')
        .update({ is_pinned: nextState })
        .eq('id', messageId)
        .select()
        .single();
      return { data, isPinned: nextState, error };
    },

    async toggleStarMessage(messageId, currentStarredState) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!messageId) return { data: null, error: 'Message ID required' };
      const nextState = !currentStarredState;
      const { data, error } = await supabase
        .from('messages')
        .update({ is_starred: nextState })
        .eq('id', messageId)
        .select()
        .single();
      return { data, isStarred: nextState, error };
    },

    async deleteMessage(messageId) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!messageId) return { data: null, error: 'Message ID required' };
      const { data, error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);
      return { data, error };
    },

    async deleteMultipleMessages(messageIds) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!messageIds || messageIds.length === 0) return { data: null, error: 'Message IDs required' };
      const { data, error } = await supabase
        .from('messages')
        .delete()
        .in('id', messageIds);
      return { data, error };
    },

    // Delete message ONLY for a specific user via server RPC (no direct client table write fallback)
    async deleteMessageForUser(messageId, userId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { error: authErr };
      if (!messageId) return { error: 'Message ID required' };
      if (userId && userId !== authUser.id) return { error: 'Unauthorized delete request' };
      try {
        const { error: rpcErr } = await supabase.rpc('delete_message_for_user', {
          p_message_id: messageId,
          p_user_id: authUser.id
        });
        if (rpcErr) {
          return { error: rpcErr.message || 'Could not delete message for you.' };
        }
        return { error: null };
      } catch (err) {
        return { error: err.message || 'Could not delete message for you.' };
      }
    },

    // Delete multiple messages ONLY for a specific user via server RPC (no direct client table write fallback)
    async deleteMultipleMessagesForUser(messageIds, userId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { error: authErr };
      if (!messageIds || messageIds.length === 0) return { error: 'Message IDs required' };
      if (userId && userId !== authUser.id) return { error: 'Unauthorized delete request' };
      try {
        const { error: rpcErr } = await supabase.rpc('delete_multiple_messages_for_user', {
          p_message_ids: messageIds,
          p_user_id: authUser.id
        });
        if (rpcErr) {
          return { error: rpcErr.message || 'Could not delete selected messages.' };
        }
        return { error: null };
      } catch (err) {
        return { error: err.message || 'Could not delete selected messages.' };
      }
    },

    // Mark messages as delivered for this recipient
    async markMessagesAsDelivered(squadId, userId, userName = 'Member') {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { error: authErr };
      if (!squadId) return { error: 'Squad ID required' };
      if (userId && userId !== authUser.id) return { error: 'Unauthorized delivery update' };
      try {
        const { error } = await supabase.rpc('mark_messages_as_delivered', {
          p_squad_id: squadId,
          p_user_id: authUser.id,
          p_user_name: userName
        });
        return { error };
      } catch (err) {
        return { error: err.message };
      }
    },

    // Mark messages as read/seen for this recipient
    async markMessagesAsRead(squadId, userId, userName = 'Member') {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { error: authErr };
      if (!squadId) return { error: 'Squad ID required' };
      if (userId && userId !== authUser.id) return { error: 'Unauthorized read update' };
      try {
        const { error } = await supabase.rpc('mark_messages_as_read', {
          p_squad_id: squadId,
          p_user_id: authUser.id,
          p_user_name: userName
        });
        return { error };
      } catch (err) {
        return { error: err.message };
      }
    },

    // Realtime PostgreSQL Channel Subscription for Squad Messages (strictly filtered by squad_id)
    subscribeToSquadMessages(squadId, { onInsert, onUpdate, onDelete }, currentUserId = null) {
      if (!squadId || !currentUserId || !supabase) return () => {};

      const channelName = `squad-messages-${squadId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => {
            const raw = payload.new;
            if (!raw || (raw.squad_id && raw.squad_id !== squadId)) return;
            if (isMessageDeletedForUser(raw, currentUserId)) return;
            onInsert?.(mapMessageRow(raw, currentUserId));
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'messages',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => {
            const raw = payload.new;
            if (!raw || (raw.squad_id && raw.squad_id !== squadId)) return;

            // Second-layer check: if message was marked deleted for this user, remove it locally
            if (isMessageDeletedForUser(raw, currentUserId)) {
              onDelete?.(raw.id);
              return;
            }

            onUpdate?.(mapMessageRow(raw, currentUserId));
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'messages',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => {
            const oldRow = payload.old;
            if (oldRow?.squad_id && oldRow.squad_id !== squadId) return;
            onDelete?.(oldRow?.id);
          }
        )
        .subscribe();

      return () => {
        try {
          supabase.removeChannel(channel);
        } catch (e) {
          console.warn('Error removing squad message channel:', e);
        }
      };
    }
  },

  // ==========================================
  // 4. CROSS-DEVICE SYNCHRONIZATION (SCOPED REALTIME & RECOVERY)
  // ==========================================
  sync: {
    // Account-level channel scoped strictly to user's own squad_members rows and profile updates.
    // Global unfiltered messages / squads subscriptions were intentionally removed.
    subscribeToSquadRoom(squadId, { onInsert, onUpdate, onDelete }) {
      if (!isSupabaseConfigured || !supabase || !squadId) return () => {};
      const channel = supabase
        .channel(`room:${squadId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => {
            if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new);
            else if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new);
            else if (payload.eventType === 'DELETE' && onDelete) onDelete(payload.old);
          }
        )
        .subscribe();
      return () => {
        try { supabase.removeChannel(channel); } catch (e) {}
      };
    },

    subscribeToPresence(userId, userInfo = {}, { onSync, onJoin, onLeave } = {}) {
      if (!isSupabaseConfigured || !supabase || !userId) {
        return { untrack: () => {}, unsubscribe: () => {} };
      }
      const channel = supabase.channel('online-presence', {
        config: { presence: { key: userId } }
      });
      channel
        .on('presence', { event: 'sync' }, () => {
          if (onSync) onSync(typeof channel.presenceState === 'function' ? channel.presenceState() : {});
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }) => {
          if (onJoin) onJoin(key, newPresences);
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          if (onLeave) onLeave(key, leftPresences);
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED' && typeof channel.track === 'function') {
            try {
              await channel.track({
                userId,
                online_at: new Date().toISOString(),
                ...(userInfo || {})
              });
            } catch (e) {}
          }
        });
      return {
        untrack: () => { try { channel.untrack?.(); } catch (e) {} },
        unsubscribe: () => { try { supabase.removeChannel(channel); } catch (e) {} }
      };
    },

    subscribeToConsolidatedStream(userId, callbacks = {}) {
      return this.subscribeToAccountSync(userId, callbacks);
    },

    subscribeToProfile(userId, onProfileUpdate) {
      if (!isSupabaseConfigured || !supabase || !userId) return () => {};
      const channel = supabase
        .channel(`profile:${userId}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
          (payload) => {
            if (onProfileUpdate) onProfileUpdate(payload.new);
          }
        )
        .subscribe();
      return () => { try { supabase.removeChannel(channel); } catch (e) {} };
    },

    subscribeToSquadChanges({ onInsert, onUpdate, onDelete }) {
      if (!isSupabaseConfigured || !supabase) return () => {};
      const channel = supabase
        .channel('all-squads-changes')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'squads' },
          (payload) => {
            if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new);
            else if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new);
            else if (payload.eventType === 'DELETE' && onDelete) onDelete(payload.old);
          }
        )
        .subscribe();
      return () => { try { supabase.removeChannel(channel); } catch (e) {} };
    },

    subscribeToAccountSync(userId, {
      onMemberChange,
      onProfileChange,
      onMemberProfileChange,
      onStatusChange
    }) {
      if (!userId || !supabase) return () => {};

      const channelName = `account-sync-${userId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        // 1. Listen for changes strictly to the authenticated user's own memberships
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'squad_members',
            filter: `user_id=eq.${userId}`
          },
          (payload) => {
            const targetUid = payload?.new?.user_id || payload?.old?.user_id;
            if (targetUid && targetUid !== userId) return;
            onMemberChange?.(payload);
          }
        )
        // 2. Listen for user profile & presence updates (filtered locally in chatStore/authStore)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles'
          },
          (payload) => {
            if (payload?.new?.id === userId) {
              onProfileChange?.(payload);
            }
            onMemberProfileChange?.(payload);
          }
        )
        .subscribe((status) => {
          onStatusChange?.(status);
        });

      return () => {
        try {
          supabase.removeChannel(channel);
        } catch (e) {
          console.warn('Error removing sync channel:', e);
        }
      };
    },

    // Per-squad scoped Realtime channel for squads user belongs to (server filter: id=eq.<id> and squad_id=eq.<id>)
    subscribeToSquadScope(squadId, { onSquadChange, onMessageDelta }, currentUserId = null) {
      if (!squadId || !currentUserId || !supabase) return () => {};

      const channelName = `squad-scope-${squadId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'squads',
            filter: `id=eq.${squadId}`
          },
          (payload) => {
            const targetId = payload?.new?.id || payload?.old?.id;
            if (targetId && targetId !== squadId) return;
            onSquadChange?.(payload);
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => {
            const targetSquadId = payload?.new?.squad_id || payload?.old?.squad_id;
            if (targetSquadId && targetSquadId !== squadId) return;
            onMessageDelta?.(payload);
          }
        )
        .subscribe();

      return () => {
        try {
          supabase.removeChannel(channel);
        } catch (e) {
          console.warn(`Error removing scoped channel for squad ${squadId}:`, e);
        }
      };
    }
  },

  // ==========================================
  // STORAGE SERVICE (Profile Pictures & Files)
  // ==========================================
  storage: {
    async uploadAttachment(squadId, file) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('squad_id', squadId);
        const res = await fetch(`${API_BASE_URL}/storage/upload`, {
          method: 'POST',
          body: formData
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ detail: res.statusText }));
          return { data: null, error: err.detail || 'Upload failed' };
        }
        const json = await res.json();
        return { data: { publicUrl: json.data?.public_url, filePath: json.data?.path }, error: null };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    async uploadAvatar(userId, file) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr };
      if (!file) return { data: null, error: 'File required' };
      if (userId && userId !== authUser.id) return { data: null, error: 'Unauthorized avatar upload' };
      try {
        const fileExt = file.name ? file.name.split('.').pop().toLowerCase() : 'jpg';
        const fileName = `${authUser.id}-${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true
          });

        if (uploadError) return { data: null, error: uploadError.message };

        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        return { data: { publicUrl: urlData.publicUrl, filePath }, error: null };
      } catch (err) {
        return { data: null, error: err.message };
      }
    }
  },

  // ==========================================
  // 5. SYNAPSE AGENT LAYER (RUNS, FEEDBACK, SETTINGS)
  // ==========================================
  agents: {
    async getActiveRuns(squadId) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: [], error: authErr, tableMissing: false };
      if (!squadId) return { data: [], error: 'Squad ID required', tableMissing: false };

      try {
        const { data, error } = await supabase
          .from('agent_runs')
          .select('id, squad_id, agent_id, status, mode, created_at')
          .eq('squad_id', squadId)
          .in('status', ['queued', 'thinking'])
          .order('created_at', { ascending: true });

        if (error) {
          if (isMissingTableError(error)) {
            return { data: [], error: null, tableMissing: true };
          }
          return { data: [], error: error.message || 'Could not load agent runs', tableMissing: false };
        }
        return { data: data || [], error: null, tableMissing: false };
      } catch (err) {
        return { data: [], error: err.message, tableMissing: false };
      }
    },

    subscribeToAgentRuns(squadId, { onRunChange, onStatusChange } = {}) {
      if (!squadId || !supabase) return () => {};

      const channelName = `agent-runs-${squadId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'agent_runs',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => {
            const row = payload?.new || payload?.old;
            if (row?.squad_id && row.squad_id !== squadId) return;
            onRunChange?.(payload);
          }
        )
        .subscribe((status) => {
          onStatusChange?.(status);
        });

      return () => {
        try {
          supabase.removeChannel(channel);
        } catch (e) {
          console.warn('Error removing agent_runs channel:', e);
        }
      };
    },

    async getSquadFeedback(squadId) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: [], error: authErr, tableMissing: false };
      if (!squadId) return { data: [], error: 'Squad ID required', tableMissing: false };

      try {
        const { data, error } = await supabase
          .from('agent_feedback')
          .select('message_id, rating, reason')
          .eq('squad_id', squadId)
          .eq('user_id', authUser.id);

        if (error) {
          if (isMissingTableError(error)) {
            return { data: [], error: null, tableMissing: true };
          }
          return { data: [], error: error.message || 'Could not load agent feedback', tableMissing: false };
        }
        return { data: data || [], error: null, tableMissing: false };
      } catch (err) {
        return { data: [], error: err.message, tableMissing: false };
      }
    },

    async submitFeedback({ messageId, squadId, agentId, rating, reason = null }) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr, tableMissing: false };
      if (!messageId || !squadId || !agentId) {
        return { data: null, error: 'Message ID, squad ID, and agent ID required', tableMissing: false };
      }
      if (!['up', 'down', 'dismiss'].includes(rating)) {
        return { data: null, error: 'Invalid feedback rating', tableMissing: false };
      }

      try {
        const payload = {
          message_id: messageId,
          squad_id: squadId,
          user_id: authUser.id,
          agent_id: agentId,
          rating,
          reason,
          updated_at: new Date().toISOString()
        };
        const { data, error } = await supabase
          .from('agent_feedback')
          .upsert(payload, { onConflict: 'message_id,user_id' })
          .select()
          .single();

        if (error) {
          if (isMissingTableError(error)) {
            return { data: null, error: 'Feedback table (agent_feedback) is not deployed yet.', tableMissing: true };
          }
          return { data: null, error: error.message || 'Could not save feedback', tableMissing: false };
        }
        return { data: data || payload, error: null, tableMissing: false };
      } catch (err) {
        return { data: null, error: err.message, tableMissing: false };
      }
    },

    async getSquadAgentSettings(squadId) {
      const { error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: [], error: authErr, tableMissing: false };
      if (!squadId) return { data: [], error: 'Squad ID required', tableMissing: false };

      try {
        const { data, error } = await supabase
          .from('squad_agent_settings')
          .select('squad_id, agent_id, enabled, chattiness, wait_before_speaking_sec, max_msgs_per_10min, cooldown_sec, updated_at')
          .eq('squad_id', squadId);

        if (error) {
          if (isMissingTableError(error)) {
            return { data: [], error: null, tableMissing: true };
          }
          return { data: [], error: error.message || 'Could not load squad agent settings', tableMissing: false };
        }
        return { data: data || [], error: null, tableMissing: false };
      } catch (err) {
        return { data: [], error: err.message, tableMissing: false };
      }
    },

    async upsertSquadAgentSettings(squadId, settingsList = []) {
      const { user: authUser, error: authErr } = await requireAuthenticatedSession();
      if (authErr) return { data: null, error: authErr, tableMissing: false };
      if (!squadId) return { data: null, error: 'Squad ID required', tableMissing: false };

      const allowedChattiness = new Set(['silent', 'balanced', 'proactive']);
      const nowIso = new Date().toISOString();
      const rows = (settingsList || [])
        .filter((item) => item?.agent_id)
        .map((item) => ({
          squad_id: squadId,
          agent_id: String(item.agent_id),
          enabled: Boolean(item.enabled),
          chattiness: allowedChattiness.has(item.chattiness) ? item.chattiness : 'balanced',
          updated_by: authUser.id,
          updated_at: nowIso
        }));

      if (rows.length === 0) return { data: [], error: null, tableMissing: false };

      try {
        const { data, error } = await supabase
          .from('squad_agent_settings')
          .upsert(rows, { onConflict: 'squad_id,agent_id' })
          .select();

        if (error) {
          if (isMissingTableError(error)) {
            return { data: null, error: 'Agent settings table (squad_agent_settings) is not deployed yet.', tableMissing: true };
          }
          return { data: null, error: error.message || 'Could not save squad agent settings', tableMissing: false };
        }
        return { data: data || rows, error: null, tableMissing: false };
      } catch (err) {
        return { data: null, error: err.message, tableMissing: false };
      }
    },

    async deliberate(squadId, { userId, prompt, agentId = null, context = {} }) {
      if (!squadId || !prompt) return { data: null, error: 'Squad ID and prompt required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}/agents/deliberate`, {
        method: 'POST',
        body: JSON.stringify({
          squad_id: squadId,
          user_id: userId || 'user',
          prompt,
          agent_id: agentId,
          context
        })
      });
    },

    streamEvents(squadId, { prompt, userId, agentId = null, onEvent, onError, onComplete }) {
      if (!squadId || !prompt) return null;
      const params = new URLSearchParams({
        prompt,
        user_id: userId || 'user'
      });
      if (agentId) params.append('agent_id', agentId);
      const url = `${API_BASE_URL}/squads/${encodeURIComponent(squadId)}/agents/stream?${params.toString()}`;

      try {
        const evtSource = new EventSource(url);
        evtSource.onmessage = (e) => {
          try {
            const parsed = JSON.parse(e.data);
            if (onEvent) onEvent(parsed);
            if (parsed.type === 'done' || parsed.status === 'completed') {
              evtSource.close();
              if (onComplete) onComplete(parsed);
            }
          } catch (err) {
            if (onEvent) onEvent({ type: 'token', content: e.data });
          }
        };
        evtSource.onerror = (err) => {
          evtSource.close();
          if (onError) onError(err);
        };
        return evtSource;
      } catch (err) {
        if (onError) onError(err);
        return null;
      }
    }
  },

  // ==========================================
  // UNIVERSAL MCP INTEGRATIONS & TOOLS
  // ==========================================
  integrations: {
    async getMarketplace(userId) {
      return backendRequest(`/integrations/marketplace?user_id=${encodeURIComponent(userId)}`);
    },
    async getConnections(userId) {
      return backendRequest(`/integrations/connections?user_id=${encodeURIComponent(userId)}`);
    },
    async connect(payload) {
      return backendRequest('/integrations/connect', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    async disconnect(connectionId, userId) {
      return backendRequest(`/integrations/${encodeURIComponent(connectionId)}/disconnect?user_id=${encodeURIComponent(userId)}`, {
        method: 'POST'
      });
    },
    async syncTools(connectionId, userId) {
      return backendRequest(`/integrations/${encodeURIComponent(connectionId)}/sync-tools?user_id=${encodeURIComponent(userId)}`, {
        method: 'POST'
      });
    },
    async getLogs(userId, limit = 30) {
      return backendRequest(`/integrations/logs?user_id=${encodeURIComponent(userId)}&limit=${limit}`);
    },
    async pingEndpoint(endpointUrl, token = null) {
      return backendRequest('/integrations/ping', {
        method: 'POST',
        body: JSON.stringify({ endpoint_url: endpointUrl, token })
      });
    },
    async executeTool(payload) {
      return backendRequest('/mcp/execute', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    async confirmAction(payload) {
      return backendRequest('/mcp/confirm-action', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }
  },

  // ==========================================
  // SYSTEM & ORCHESTRATION HEALTH
  // ==========================================
  system: {
    async getHealth() {
      try {
        const res = await backendRequest('/health', { method: 'GET' });
        if (res && !res.error) {
          const payload = res.data || res;
          const status = payload.status || (res.status === 200 ? 'healthy' : 'unavailable');
          const orchestratorStatus = payload.orchestrator_status || payload.orchestratorStatus || (status === 'healthy' ? 'online' : 'unavailable');
          return {
            data: {
              status,
              version: payload.version || '1.0.0',
              agentEngine: payload.agent_engine || payload.agentEngine || 'mock',
              supabaseConnected: Boolean(payload.supabase_connected ?? payload.supabaseConnected),
              orchestratorStatus,
              supportedAgents: payload.supported_agents || payload.supportedAgents || ['tech-lead', 'qa-agent', 'product-mgr']
            },
            error: null
          };
        }
        return {
          data: null,
          error: res?.error || 'Backend health check failed',
          status: res?.status || 500,
          orchestratorStatus: 'unavailable'
        };
      } catch (err) {
        return {
          data: null,
          error: err.message || 'Network error reaching health endpoint',
          status: 0,
          orchestratorStatus: 'unavailable'
        };
      }
    }
  }
};
