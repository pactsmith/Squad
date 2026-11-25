// Centralized API Service Layer for Synapse / Squad
// Integrates frontend state management with Squad-Backend API & Supabase PostgreSQL
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseClient.js';

export const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'http://localhost:8000/api/v1';

/**
 * Standard HTTP helper calling the Squad-Backend REST API (FastAPI)
 * Automatically falls back to direct Supabase client if the backend is unreachable.
 */
async function backendRequest(endpoint, options = {}) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      signal: controller.signal,
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    clearTimeout(timeout);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      return { data: null, error: err.detail || `HTTP ${res.status}` };
    }
    const json = await res.json();
    return { data: json.data !== undefined ? json.data : json, error: null };
  } catch (e) {
    return { data: null, error: e.message, networkError: true };
  }
}

export const apiService = {
  // ==========================================
  // 1. AUTHENTICATION & PROFILES
  // ==========================================
  auth: {
    async getProfileByEmail(email) {
      if (!email) return { data: null, error: 'Email required' };
      const normalized = email.trim().toLowerCase();
      
      // Try Squad-Backend REST endpoint first
      const beRes = await backendRequest(`/auth/profile/${encodeURIComponent(normalized)}`);
      if (!beRes.networkError) {
        return beRes;
      }

      // Resilient fallback to direct Supabase
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('email', normalized)
        .maybeSingle();
      return { data, error };
    },

    async getProfileByUsernameOrEmail(identifier) {
      if (!identifier) return { data: null, error: 'Identifier required' };
      const clean = identifier.trim().toLowerCase().replace(/^@/, '');

      // Try Squad-Backend REST endpoint first
      const beRes = await backendRequest(`/auth/profile/${encodeURIComponent(clean)}`);
      if (!beRes.networkError) {
        return beRes;
      }

      // Resilient fallback
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .or(`email.ilike.${clean},username.ilike.${clean}`)
        .maybeSingle();
      return { data, error };
    },

    async searchProfiles(query = '', excludeUserId = null) {
      try {
        const clean = (query || '').trim().toLowerCase().replace(/^@/, '');
        const qParams = new URLSearchParams({ q: clean, limit: '25' });
        if (excludeUserId) qParams.append('exclude_user_id', excludeUserId);

        const beRes = await backendRequest(`/auth/profiles/search?${qParams.toString()}`);
        if (!beRes.networkError && beRes.data) {
          return { data: beRes.data, error: null };
        }

        let req = supabase
          .from('profiles')
          .select('id, full_name, username, email, role_title, avatar_initials, avatar_url, bio, is_online, last_seen_at')
          .order('full_name', { ascending: true })
          .limit(25);

        if (excludeUserId) {
          req = req.neq('id', excludeUserId);
        }

        if (clean) {
          req = req.or(`username.ilike.%${clean}%,full_name.ilike.%${clean}%,email.ilike.%${clean}%`);
        }

        const { data, error } = await req;
        return { data: data || [], error };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async getProfileById(id) {
      if (!id) return { data: null, error: 'User ID required' };
      
      const beRes = await backendRequest(`/auth/profile/${encodeURIComponent(id)}`);
      if (!beRes.networkError) {
        return beRes;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      return { data, error };
    },

    async upsertProfile(profile) {
      const email = (profile.email || '').trim().toLowerCase();
      const username = (profile.username || email.split('@')[0] || '').trim().toLowerCase().replace(/^@/, '');
      const payload = {
        email,
        username,
        full_name: profile.full_name || profile.name,
        role_title: profile.role_title || profile.role || 'Software Engineer',
        avatar_initials: profile.avatar_initials || profile.avatar || (profile.name || 'US').slice(0, 2).toUpperCase(),
        is_online: profile.is_online ?? true,
        preferences: profile.preferences || {},
        updated_at: new Date().toISOString()
      };
      if (profile.id) payload.id = profile.id;
      if (profile.avatar_url) payload.avatar_url = profile.avatar_url;
      if (profile.bio) payload.bio = profile.bio;

      const beRes = await backendRequest('/auth/profiles/sync', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!beRes.networkError && beRes.data) {
        return beRes;
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert(payload)
        .select()
        .single();
      return { data, error };
    },

    async updatePreferences(userId, preferences) {
      if (!userId) return { data: null, error: 'User ID required' };
      
      const beRes = await backendRequest(`/auth/preferences?user_id=${encodeURIComponent(userId)}`, {
        method: 'POST',
        body: JSON.stringify({ preferences: preferences || {} })
      });
      if (!beRes.networkError && beRes.data) {
        return beRes;
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({
          preferences: preferences || {},
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();
      return { data, error };
    },

    async getPreferences(userId) {
      if (!userId) return { data: null, error: 'User ID required' };
      const { data, error } = await supabase
        .from('profiles')
        .select('preferences')
        .eq('id', userId)
        .maybeSingle();
      return { data: data?.preferences || null, error };
    },

    async updateProfile(userId, updates) {
      if (!userId) return { data: null, error: 'User ID required' };
      try {
        if (updates.username) {
          const clean = updates.username.trim().toLowerCase().replace(/^@/, '');
          const { data: conflict } = await supabase
            .from('profiles')
            .select('id, email')
            .eq('username', clean)
            .maybeSingle();
          if (conflict && conflict.id !== userId) {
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
            : name.slice(0, 2).toUpperCase() || 'SV';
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
          .eq('id', userId)
          .select()
          .single();

        return { data, error };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    async setOnlineStatus(userId, isOnline) {
      if (!userId) return { data: null, error: 'User ID required' };
      try {
        const payload = {
          user_id: userId,
          is_online: Boolean(isOnline),
          last_seen_at: new Date().toISOString()
        };

        const beRes = await backendRequest('/auth/presence', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        if (!beRes.networkError) {
          return { data: { id: userId, is_online: Boolean(isOnline), last_seen_at: payload.last_seen_at }, error: null };
        }

        const { data, error } = await supabase
          .from('profiles')
          .update({ is_online: Boolean(isOnline), last_seen_at: payload.last_seen_at })
          .eq('id', userId)
          .select('id, is_online, last_seen_at')
          .maybeSingle();
        return { data, error };
      } catch (err) {
        return { data: null, error: err.message };
      }
    },

    setOfflineBeacon(userId) {
      if (!userId) return;
      try {
        const url = `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`;
        const headers = {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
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
      if (!userId) return { data: [], error: 'User ID required' };
      try {
        // Query user's squad memberships joined with squad record
        const { data: memberRows, error: mErr } = await supabase
          .from('squad_members')
          .select('squad_id, role, cleared_at, is_pinned, is_archived, is_muted, is_unread, is_favourite, squads(*)')
          .eq('user_id', userId);

        if (mErr) return { data: [], error: mErr };
        if (!memberRows || memberRows.length === 0) return { data: [], error: null };

        const squads = [];
        for (const row of memberRows) {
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
            isSelf: m.user_id === userId,
            online: Boolean(m.profiles?.is_online),
            lastSeenAt: m.profiles?.last_seen_at || null
          }));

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
            permanentAgentIds: s.permanent_agent_ids || ['backend-eng', 'qa-agent'],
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

        const currentMember = (members || []).find((m) => m.user_id === currentUserId);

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
          isSelf: m.user_id === currentUserId,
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
            permanentAgentIds: s.permanent_agent_ids || ['backend-eng', 'qa-agent'],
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
      const cleanUserId = typeof userId === 'object' ? (userId?.id || userId?.dbId) : userId;
      if (!squadId || !cleanUserId) return { data: null, error: 'Squad ID and User ID required' };
      const { data, error } = await supabase
        .from('squad_members')
        .update(updates)
        .eq('squad_id', squadId)
        .eq('user_id', cleanUserId)
        .select();
      return { data, error };
    },

    async createSquad({ id, title, description, icon, tags, governance, permanentAgentIds }, creator) {
      if (!creator || !creator.id) return { data: null, error: 'Creator required' };
      const squadId = id || `squad-${Date.now()}`;
      const creatorId = creator.dbId || creator.id;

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
            permanent_agent_ids: permanentAgentIds || ['backend-eng', 'qa-agent'],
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
      const userId = user.dbId || user.id;
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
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
      const currentUid = currentUser?.id || currentUser?.dbId;
      const targetUid = targetUser?.id || targetUser?.dbId;
      if (!currentUid || !targetUid) {
        return { data: null, error: 'Both users required to start a direct chat' };
      }

      // Consistent deterministic ID for direct conversation between two users
      const sortedIds = [currentUid, targetUid].sort();
      const directId = `dm-${sortedIds[0].substring(0, 8)}-${sortedIds[1].substring(0, 8)}`;

      try {
        // 1. Check if direct chat already exists
        const { data: existing, error: findErr } = await supabase
          .from('squads')
          .select('*')
          .eq('id', directId)
          .maybeSingle();

        if (existing) {
          // Ensure both users are members
          await supabase.from('squad_members').upsert([
            { squad_id: directId, user_id: currentUid, role: 'member' },
            { squad_id: directId, user_id: targetUid, role: 'member' }
          ], { onConflict: 'squad_id,user_id' });

          return { data: existing, error: null };
        }

        // 2. Create new direct chat squad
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

        // 3. Insert both users into squad_members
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
      if (!squadId || !usernameOrEmail) return { data: null, error: 'Squad ID and username required' };
      const clean = usernameOrEmail.trim().toLowerCase().replace(/^@/, '');

      // 1. Look up profile by username or email
      const { data: profile, error: pErr } = await supabase
        .from('profiles')
        .select('*')
        .or(`username.ilike.${clean},email.ilike.${clean}`)
        .maybeSingle();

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
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const { data, error } = await supabase
        .from('squads')
        .update({ permanent_agent_ids: permanentAgentIds || [] })
        .eq('id', squadId)
        .select()
        .single();
      return { data, error };
    },

    async updateConnectedTools(squadId, connectedTools) {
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
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const { data, error } = await supabase
        .from('squads')
        .delete()
        .eq('id', squadId);
      return { data, error };
    },

    // Per-user chat clearing isolation (WhatsApp/Telegram model)
    async clearChatForUser(squadId, userId) {
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('squad_members')
        .update({ cleared_at: nowIso })
        .eq('squad_id', squadId)
        .eq('user_id', userId);
      return { data, clearedAt: nowIso, error };
    }
  },

  // ==========================================
  // 3. MESSAGES (PERSISTENCE & REALTIME)
  // ==========================================
  messages: {
    // Clear chat for a specific user without affecting any other member
    async clearChatForUser(squadId, userId) {
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('squad_members')
        .update({ cleared_at: nowIso })
        .eq('squad_id', squadId)
        .eq('user_id', userId);
      return { data, clearedAt: nowIso, error };
    },

    async getMessages(squadId, currentUserId = null, { limit = 30, beforeCursor = null } = {}) {
      if (!squadId) return { data: [], error: 'Squad ID required' };
      try {
        // Query user's cleared_at timestamp to isolate their view
        let clearedAtTimestamp = 0;
        if (currentUserId) {
          const { data: memberData } = await supabase
            .from('squad_members')
            .select('cleared_at')
            .eq('squad_id', squadId)
            .eq('user_id', currentUserId)
            .maybeSingle();

          if (memberData?.cleared_at) {
            clearedAtTimestamp = new Date(memberData.cleared_at).getTime();
          }
        }

        // High-performance cursor pagination:
        // Order DESC to efficiently get newest messages, then reverse client-side for display
        let query = supabase
          .from('messages')
          .select('*')
          .eq('squad_id', squadId);

        if (beforeCursor) {
          query = query.lt('created_at', beforeCursor);
        }

        const { data: dbMessages, error } = await query
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) return { data: [], error };

        // Exclude messages created before user's cleared_at timestamp OR deleted for this user
        const visibleMessages = (dbMessages || []).filter((msg) => {
          if (!msg) return false;
          if (clearedAtTimestamp > 0) {
            const msgTime = new Date(msg.created_at).getTime();
            if (msgTime <= clearedAtTimestamp) return false;
          }
          if (currentUserId && msg.deleted_for) {
            let delList = msg.deleted_for;
            if (typeof delList === 'string') {
              try { delList = JSON.parse(delList); } catch (e) { delList = []; }
            }
            if (Array.isArray(delList) && delList.includes(currentUserId)) {
              return false;
            }
          }
          return true;
        });

        // Reverse so chronological order (oldest to newest) is restored
        const chronological = visibleMessages.reverse();

        const mapped = chronological.map((msg) => {
          let readBy = msg.read_by || [];
          if (typeof readBy === 'string') {
            try { readBy = JSON.parse(readBy); } catch (e) { readBy = []; }
          }
          let deliveredTo = msg.delivered_to || [];
          if (typeof deliveredTo === 'string') {
            try { deliveredTo = JSON.parse(deliveredTo); } catch (e) { deliveredTo = []; }
          }

          return {
            id: msg.id,
            time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: msg.type || 'message',
            sender: msg.sender_name,
            role: msg.role_title,
            text: msg.text || '',
            isSelf: currentUserId ? (msg.sender_id === currentUserId) : false,
            senderId: msg.sender_id,
            isAgent: Boolean(msg.is_agent),
            agentId: msg.agent_id,
            toolUsed: msg.tool_used,
            reactions: msg.reactions || {},
            replyTo: msg.reply_to || null,
            isPinned: Boolean(msg.is_pinned),
            isStarred: Boolean(msg.is_starred),
            forwarded: Boolean(msg.forwarded),
            readBy: Array.isArray(readBy) ? readBy : [],
            deliveredTo: Array.isArray(deliveredTo) ? deliveredTo : [],
            createdAt: msg.created_at
          };
        });

        return { data: mapped, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    // Delta-sync messages created after a given timestamp (used on reconnection)
    async getMessagesDelta(squadId, sinceTimestamp, currentUserId = null) {
      if (!squadId || !sinceTimestamp) return { data: [], error: 'Squad ID and sinceTimestamp required' };
      try {
        const { data: dbMessages, error } = await supabase
          .from('messages')
          .select('*')
          .eq('squad_id', squadId)
          .gt('created_at', sinceTimestamp)
          .order('created_at', { ascending: true });

        if (error) return { data: [], error };

        const mapped = (dbMessages || []).map((msg) => ({
          id: msg.id,
          time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: msg.type || 'message',
          sender: msg.sender_name,
          role: msg.role_title,
          text: msg.text || '',
          isSelf: currentUserId ? (msg.sender_id === currentUserId) : false,
          senderId: msg.sender_id,
          isAgent: Boolean(msg.is_agent),
          agentId: msg.agent_id,
          toolUsed: msg.tool_used,
          reactions: msg.reactions || {},
          replyTo: msg.reply_to || null,
          isPinned: Boolean(msg.is_pinned),
          isStarred: Boolean(msg.is_starred),
          forwarded: Boolean(msg.forwarded),
          readBy: msg.read_by || [],
          deliveredTo: msg.delivered_to || [],
          createdAt: msg.created_at
        }));

        return { data: mapped, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async sendMessage({ id, squadId, senderId, senderName, roleTitle, text, type = 'message', isAgent = false, agentId = null, toolUsed = null, replyTo = null, forwarded = false }) {
      if (!squadId || (!text && type === 'message')) {
        return { data: null, error: 'Squad ID and message text required' };
      }

      const msgId = id || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const payload = {
        id: msgId,
        squad_id: squadId,
        sender_id: senderId || 'user',
        sender_name: senderName || 'User',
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

      const { data, error } = await supabase
        .from('messages')
        .insert(payload)
        .select()
        .single();

      if (error) return { data: null, error };

      const mapped = {
        id: data.id,
        time: new Date(data.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: data.type || 'message',
        sender: data.sender_name,
        role: data.role_title,
        text: data.text || '',
        isSelf: true,
        senderId: data.sender_id,
        isAgent: Boolean(data.is_agent),
        agentId: data.agent_id,
        toolUsed: data.tool_used,
        reactions: data.reactions || {},
        replyTo: data.reply_to || null,
        isPinned: Boolean(data.is_pinned),
        isStarred: Boolean(data.is_starred),
        forwarded: Boolean(data.forwarded),
        readBy: [],
        deliveredTo: [],
        createdAt: data.created_at
      };

      return { data: mapped, error: null };
    },

    async updateMessage(messageId, updates) {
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
      if (!messageId) return { data: null, error: 'Message ID required' };
      const { data, error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);
      return { data, error };
    },

    async deleteMultipleMessages(messageIds) {
      if (!messageIds || messageIds.length === 0) return { data: null, error: 'Message IDs required' };
      const { data, error } = await supabase
        .from('messages')
        .delete()
        .in('id', messageIds);
      return { data, error };
    },

    // Delete message ONLY for a specific user (Other participants continue to see it)
    async deleteMessageForUser(messageId, userId) {
      if (!messageId || !userId) return { data: null, error: 'Message ID and User ID required' };
      try {
        const { error: rpcErr } = await supabase.rpc('delete_message_for_user', {
          p_message_id: messageId,
          p_user_id: userId
        });
        if (rpcErr) {
          const { data: curr } = await supabase
            .from('messages')
            .select('deleted_for')
            .eq('id', messageId)
            .maybeSingle();
          let list = curr?.deleted_for || [];
          if (typeof list === 'string') {
            try { list = JSON.parse(list); } catch (e) { list = []; }
          }
          if (!Array.isArray(list)) list = [];
          if (!list.includes(userId)) {
            list.push(userId);
            await supabase.from('messages').update({ deleted_for: list }).eq('id', messageId);
          }
        }
        return { error: null };
      } catch (err) {
        return { error: err.message };
      }
    },

    // Delete multiple messages ONLY for a specific user
    async deleteMultipleMessagesForUser(messageIds, userId) {
      if (!messageIds || messageIds.length === 0 || !userId) return { data: null, error: 'Message IDs and User ID required' };
      try {
        const { error: rpcErr } = await supabase.rpc('delete_multiple_messages_for_user', {
          p_message_ids: messageIds,
          p_user_id: userId
        });
        if (rpcErr) {
          for (const mId of messageIds) {
            await this.deleteMessageForUser(mId, userId);
          }
        }
        return { error: null };
      } catch (err) {
        return { error: err.message };
      }
    },

    // Mark messages as delivered for this recipient
    async markMessagesAsDelivered(squadId, userId, userName = 'Member') {
      if (!squadId || !userId) return { error: 'Squad ID and User ID required' };
      try {
        const { error } = await supabase.rpc('mark_messages_as_delivered', {
          p_squad_id: squadId,
          p_user_id: userId,
          p_user_name: userName
        });
        return { error };
      } catch (err) {
        return { error: err.message };
      }
    },

    // Mark messages as read/seen for this recipient
    async markMessagesAsRead(squadId, userId, userName = 'Member') {
      if (!squadId || !userId) return { error: 'Squad ID and User ID required' };
      try {
        const { error } = await supabase.rpc('mark_messages_as_read', {
          p_squad_id: squadId,
          p_user_id: userId,
          p_user_name: userName
        });
        return { error };
      } catch (err) {
        return { error: err.message };
      }
    },

    // High-performance O(1) squad-level watermark read updater (Migration 011)
    async markSquadAsRead(squadId, userId, lastMessageId = null, lastMessageTime = null) {
      if (!squadId || !userId) return { error: 'Squad ID and User ID required' };
      try {
        const cleanUid = typeof userId === 'object' ? (userId?.id || userId?.dbId) : userId;
        const targetTime = lastMessageTime || new Date().toISOString();
        
        // Try atomic stored procedure
        const { error: rpcErr } = await supabase.rpc('mark_squad_as_read', {
          p_squad_id: squadId,
          p_user_id: cleanUid,
          p_last_message_id: lastMessageId,
          p_last_message_time: targetTime
        });

        if (rpcErr) {
          // Graceful fallback to direct squad_members update
          await supabase
            .from('squad_members')
            .update({
              last_read_at: targetTime,
              last_read_message_id: lastMessageId,
              is_unread: false
            })
            .eq('squad_id', squadId)
            .eq('user_id', cleanUid);
        }
        return { error: null };
      } catch (err) {
        return { error: err.message };
      }
    },

    // Realtime PostgreSQL Channel Subscription for Squad Messages
    subscribeToSquadMessages(squadId, { onInsert, onUpdate, onDelete }, currentUserId = null) {
      if (!squadId) return () => {};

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
            let readBy = raw.read_by || [];
            if (typeof readBy === 'string') {
              try { readBy = JSON.parse(readBy); } catch (e) { readBy = []; }
            }
            let deliveredTo = raw.delivered_to || [];
            if (typeof deliveredTo === 'string') {
              try { deliveredTo = JSON.parse(deliveredTo); } catch (e) { deliveredTo = []; }
            }

            const mapped = {
              id: raw.id,
              time: new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              type: raw.type || 'message',
              sender: raw.sender_name,
              role: raw.role_title,
              text: raw.text || '',
              isSelf: currentUserId ? (raw.sender_id === currentUserId) : false,
              senderId: raw.sender_id,
              isAgent: Boolean(raw.is_agent),
              agentId: raw.agent_id,
              toolUsed: raw.tool_used,
              reactions: raw.reactions || {},
              replyTo: raw.reply_to || null,
              isPinned: Boolean(raw.is_pinned),
              isStarred: Boolean(raw.is_starred),
              forwarded: Boolean(raw.forwarded),
              readBy: Array.isArray(readBy) ? readBy : [],
              deliveredTo: Array.isArray(deliveredTo) ? deliveredTo : [],
              createdAt: raw.created_at
            };
            onInsert?.(mapped);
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
            if (!raw) return;

            // If message was marked deleted for this user, remove it locally
            if (currentUserId && raw.deleted_for) {
              let delList = raw.deleted_for;
              if (typeof delList === 'string') {
                try { delList = JSON.parse(delList); } catch (e) { delList = []; }
              }
              if (Array.isArray(delList) && delList.includes(currentUserId)) {
                onDelete?.(raw.id);
                return;
              }
            }

            let reactions = raw.reactions || {};
            if (typeof reactions === 'string') {
              try {
                reactions = JSON.parse(reactions);
              } catch (e) {
                reactions = {};
              }
            }
            let readBy = raw.read_by || [];
            if (typeof readBy === 'string') {
              try { readBy = JSON.parse(readBy); } catch (e) { readBy = []; }
            }
            let deliveredTo = raw.delivered_to || [];
            if (typeof deliveredTo === 'string') {
              try { deliveredTo = JSON.parse(deliveredTo); } catch (e) { deliveredTo = []; }
            }

            onUpdate?.({
              ...raw,
              time: new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isSelf: currentUserId ? (raw.sender_id === currentUserId) : false,
              sender: raw.sender_name,
              role: raw.role_title,
              senderId: raw.sender_id,
              reactions,
              replyTo: raw.reply_to || null,
              isPinned: Boolean(raw.is_pinned),
              isStarred: Boolean(raw.is_starred),
              forwarded: Boolean(raw.forwarded),
              readBy: Array.isArray(readBy) ? readBy : [],
              deliveredTo: Array.isArray(deliveredTo) ? deliveredTo : [],
              createdAt: raw.created_at
            });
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
            onDelete?.(payload.old?.id);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  },

  // ==========================================
  // 4. CROSS-DEVICE SYNCHRONIZATION (REALTIME & RECOVERY)
  // ==========================================
  sync: {
    // Single consolidated channel for cross-device state synchronization:
    // Listens to squad memberships, squads, messages, and profile preferences
    subscribeToAccountSync(userId, {
      onMemberChange,
      onSquadChange,
      onGlobalMessage,
      onProfileChange,
      onMemberProfileChange,
      onStatusChange
    }) {
      if (!userId) return () => {};

      const channelName = `account-sync-${userId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        // 1. Listen for changes to current user's memberships (pinned, archived, muted, unread, cleared_at, joined/left)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'squad_members',
            filter: `user_id=eq.${userId}`
          },
          (payload) => {
            onMemberChange?.(payload);
          }
        )
        // 2. Listen for changes to squad identity, governance, permanent agents, or connected tools
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'squads'
          },
          (payload) => {
            onSquadChange?.(payload);
          }
        )
        // 3. Listen for live messages across all conversations
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages'
          },
          (payload) => {
            onGlobalMessage?.(payload);
          }
        )
        // 4. Listen for user profile & presence updates across devices and other members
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

    // Zero-DB in-memory Supabase Realtime Presence channel
    // Tracks online state purely in WebSocket memory without hammering profiles table
    subscribeToPresence(userId, userInfo = {}, { onSync, onJoin, onLeave } = {}) {
      if (!userId) return { untrack: async () => {}, unsubscribe: () => {} };

      const presenceChannel = supabase.channel('synapse-presence-global', {
        config: {
          presence: {
            key: String(userId)
          }
        }
      });

      presenceChannel
        .on('presence', { event: 'sync' }, () => {
          const state = presenceChannel.presenceState();
          onSync?.(state);
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }) => {
          onJoin?.(key, newPresences);
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          onLeave?.(key, leftPresences);
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await presenceChannel.track({
              userId,
              name: userInfo.name || 'User',
              role: userInfo.role || 'Member',
              avatar: userInfo.avatar || 'SV',
              onlineAt: new Date().toISOString()
            });
          }
        });

      return {
        channel: presenceChannel,
        untrack: async () => {
          try {
            await presenceChannel.untrack();
          } catch (e) {
            console.warn('Could not untrack presence:', e);
          }
        },
        unsubscribe: () => {
          try {
            supabase.removeChannel(presenceChannel);
          } catch (e) {
            console.warn('Could not remove presence channel:', e);
          }
        }
      };
    },

    // Room-scoped squad channel: listens to messages strictly within an active conversation
    subscribeToSquadRoom(squadId, { onInsert, onUpdate, onDelete }) {
      if (!squadId) return () => {};

      const channelName = `squad-room-${squadId}-${Date.now()}`;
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
          (payload) => onInsert?.(payload)
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'messages',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => onUpdate?.(payload)
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'messages',
            filter: `squad_id=eq.${squadId}`
          },
          (payload) => onDelete?.(payload)
        )
        .subscribe();

      return () => {
        try {
          supabase.removeChannel(channel);
        } catch (e) {
          console.warn('Error removing squad room channel:', e);
        }
      };
    }
  },

  // ==========================================
  // STORAGE SERVICE (Profile Pictures & Files)
  // ==========================================
  storage: {
    async uploadAvatar(userId, file) {
      if (!userId || !file) return { data: null, error: 'User ID and file required' };
      try {
        const fileExt = file.name ? file.name.split('.').pop().toLowerCase() : 'jpg';
        const fileName = `${userId}-${Date.now()}.${fileExt}`;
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
  // 4. AI AGENTS & LANGGRAPH ORCHESTRATION
  // ==========================================
  agents: {
    /**
     * Executes one-shot deliberation or action via Squad-Backend API.
     * Powered by MockRunner or LangGraph based on AGENT_ENGINE.
     */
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

    /**
     * Real-time Server-Sent Events (SSE) stream for agent thoughts, tool calls, and LLM tokens.
     */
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
  }
};

