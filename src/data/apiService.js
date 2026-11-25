// Centralized API Service Layer for Synapse / Squad
// 100% 3-Tier Architecture: All data operations route through Squad-Backend REST API (FastAPI)
// Supabase client is reserved exclusively for Realtime WebSocket channel subscriptions (apiService.sync)
import { supabase } from './supabaseClient.js';

export const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'http://localhost:8000/api/v1';

/**
 * Standard HTTP helper calling the Squad-Backend REST API (FastAPI).
 * Replaces direct client-side database queries with secure, validated backend endpoints.
 */
async function backendRequest(endpoint, options = {}) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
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
  // 1. AUTHENTICATION & PROFILES (Squad-Backend)
  // ==========================================
  auth: {
    async getProfileByEmail(email) {
      if (!email) return { data: null, error: 'Email required' };
      const normalized = email.trim().toLowerCase();
      return backendRequest(`/auth/profile/${encodeURIComponent(normalized)}`);
    },

    async getProfileByUsernameOrEmail(identifier) {
      if (!identifier) return { data: null, error: 'Identifier required' };
      const clean = identifier.trim().toLowerCase().replace(/^@/, '');
      return backendRequest(`/auth/profile/${encodeURIComponent(clean)}`);
    },

    async searchProfiles(query = '', excludeUserId = null) {
      try {
        const clean = (query || '').trim().toLowerCase().replace(/^@/, '');
        const qParams = new URLSearchParams({ q: clean, limit: '25' });
        if (excludeUserId) qParams.append('exclude_user_id', excludeUserId);
        const res = await backendRequest(`/auth/profiles/search?${qParams.toString()}`);
        return { data: res.data || [], error: res.error };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async getProfileById(id) {
      if (!id) return { data: null, error: 'User ID required' };
      return backendRequest(`/auth/profile/${encodeURIComponent(id)}`);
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

      return backendRequest('/auth/profiles/sync', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    async updatePreferences(userId, preferences) {
      if (!userId) return { data: null, error: 'User ID required' };
      return backendRequest(`/auth/preferences?user_id=${encodeURIComponent(userId)}`, {
        method: 'POST',
        body: JSON.stringify({ preferences: preferences || {} })
      });
    },

    async getPreferences(userId) {
      if (!userId) return { data: null, error: 'User ID required' };
      const res = await backendRequest(`/auth/profile/${encodeURIComponent(userId)}`);
      return { data: res.data?.preferences || null, error: res.error };
    },

    async updateProfile(userId, updates) {
      if (!userId) return { data: null, error: 'User ID required' };
      const payload = { id: userId, ...updates };
      if (updates.name && !payload.full_name) payload.full_name = updates.name;
      if (updates.role && !payload.role_title) payload.role_title = updates.role;
      return backendRequest('/auth/profiles/sync', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    async setOnlineStatus(userId, isOnline) {
      if (!userId) return { data: null, error: 'User ID required' };
      const payload = {
        user_id: userId,
        is_online: Boolean(isOnline),
        last_seen_at: new Date().toISOString()
      };
      const res = await backendRequest('/auth/presence', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      return { data: { id: userId, is_online: Boolean(isOnline), last_seen_at: payload.last_seen_at }, error: res.error };
    },

    setOfflineBeacon(userId) {
      if (!userId) return;
      try {
        const url = `${API_BASE_URL}/auth/presence`;
        const body = JSON.stringify({
          user_id: userId,
          is_online: false,
          last_seen_at: new Date().toISOString()
        });
        if (typeof fetch === 'function') {
          fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true
          }).catch(() => { });
        }
      } catch (e) {
        console.warn('Could not send offline beacon:', e);
      }
    }
  },

  // Alias for semantic compatibility
  get profiles() {
    return this.auth;
  },

  // ==========================================
  // 2. SQUADS & SQUAD MEMBERSHIPS (Squad-Backend)
  // ==========================================
  squads: {
    async getUserSquads(userId) {
      if (!userId) return { data: [], error: 'User ID required' };
      try {
        const res = await backendRequest(`/squads?user_id=${encodeURIComponent(userId)}`);
        if (res.error) return { data: [], error: res.error };

        const squadRows = res.data || [];
        const squads = squadRows.map((s) => ({
          id: s.id,
          title: s.title || s.name,
          type: s.type || 'group',
          icon: s.icon || s.avatar_emoji || 'hub',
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
          humans: [],
          permanentAgentIds: s.permanent_agent_ids || s.permanentAgentIds || ['backend-eng', 'qa-agent'],
          connectedTools: Array.isArray(s.connected_tools) ? s.connected_tools : [],
          createdAt: s.created_at,
          clearedAt: s.membership?.cleared_at || null,
          isPinned: Boolean(s.membership?.is_pinned),
          isArchived: Boolean(s.membership?.is_archived),
          isMuted: s.membership?.is_muted || false,
          isUnread: Boolean(s.membership?.is_unread),
          isFavourite: Boolean(s.membership?.is_favourite)
        }));

        return { data: squads, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async getSquadById(squadId, currentUserId = null) {
      if (!squadId) return { data: null, error: 'Squad ID required' };
      try {
        const sRes = await backendRequest(`/squads/${encodeURIComponent(squadId)}`);
        if (sRes.error || !sRes.data) return { data: null, error: sRes.error || 'Squad not found' };
        const s = sRes.data;

        // Fetch members
        const mRes = await backendRequest(`/squads/${encodeURIComponent(squadId)}/members`);
        const members = mRes.data || [];
        const currentMember = members.find((m) => m.user_id === currentUserId);

        const humans = members.map((m) => ({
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
            title: s.title || s.name,
            type: s.type || 'group',
            icon: s.icon || s.avatar_emoji || 'hub',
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

    async updateMemberChatState(squadId, userId, updates) {
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}/members/${encodeURIComponent(userId)}/state`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      });
    },

    async createSquad({ id, title, description, icon, tags, governance, permanentAgentIds }, creator) {
      if (!title) return { data: null, error: 'Title required' };
      const creatorId = creator?.id || creator?.dbId;
      const payload = {
        id: id || crypto.randomUUID(),
        name: title.trim(),
        title: title.trim(),
        description: description?.trim() || '',
        avatar_emoji: icon || 'hub',
        icon: icon || 'hub',
        type: 'group',
        tags: tags || [],
        governance: governance || {
          membersCanInvite: true,
          adminOnlyMessaging: false,
          requireAdminApprovalForTasks: true,
          aiRecordingConsentRequired: true,
          allowMemberAgentInvoking: true
        },
        permanent_agent_ids: permanentAgentIds || ['backend-eng', 'qa-agent'],
        connected_tools: []
      };

      const res = await backendRequest(`/squads?creator_id=${encodeURIComponent(creatorId || '')}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      return { data: res.data, error: res.error };
    },

    async joinSquad(squadId, user, role = 'member') {
      const userId = user?.id || user?.dbId;
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}/members`, {
        method: 'POST',
        body: JSON.stringify({ user_id: userId, role })
      });
    },

    async getOrCreateDirectChat(currentUser, targetUser) {
      const currentUid = currentUser?.id || currentUser?.dbId;
      const targetUid = targetUser?.id || targetUser?.dbId;
      if (!currentUid || !targetUid) return { data: null, error: 'Both user IDs required' };

      const sortedIds = [currentUid, targetUid].sort();
      const directSquadId = `dm_${sortedIds[0]}_${sortedIds[1]}`;

      const existing = await this.getSquadById(directSquadId, currentUid);
      if (existing.data) return { data: existing.data, error: null };

      const payload = {
        id: directSquadId,
        name: targetUser.name || targetUser.full_name || 'Direct Chat',
        title: targetUser.name || targetUser.full_name || 'Direct Chat',
        description: `Direct conversation between ${currentUser.name || 'User'} and ${targetUser.name || 'User'}`,
        avatar_emoji: 'chat',
        icon: 'chat',
        type: 'direct',
        tags: ['direct-chat'],
        initial_member_ids: [currentUid, targetUid],
        permanent_agent_ids: [],
        connected_tools: []
      };

      const res = await backendRequest(`/squads?creator_id=${encodeURIComponent(currentUid)}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      return { data: res.data, error: res.error };
    },

    async updateSquadGovernance(squadId, governance) {
      if (!squadId || !governance) return { data: null, error: 'Squad ID and governance required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ governance })
      });
    },

    async addMemberByUsername(squadId, usernameOrEmail, role = 'member') {
      if (!squadId || !usernameOrEmail) return { data: null, error: 'Squad ID and username required' };
      const pRes = await apiService.auth.getProfileByUsernameOrEmail(usernameOrEmail);
      if (!pRes.data) return { data: null, error: `User "${usernameOrEmail}" not found.` };
      const profile = pRes.data;

      const mRes = await backendRequest(`/squads/${encodeURIComponent(squadId)}/members`, {
        method: 'POST',
        body: JSON.stringify({ user_id: profile.id, role })
      });

      return {
        data: {
          id: profile.id,
          name: profile.full_name || profile.username,
          username: profile.username,
          role: profile.role_title || 'Member',
          avatar: profile.avatar_initials || 'ME',
          avatarUrl: profile.avatar_url || null,
          isOwner: role === 'owner',
          isAdmin: role === 'admin' || role === 'owner',
          isSelf: false,
          online: Boolean(profile.is_online)
        },
        error: mRes.error
      };
    },

    async removeMember(squadId, userId) {
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}/members/${encodeURIComponent(userId)}`, {
        method: 'DELETE'
      });
    },

    async updatePermanentAgents(squadId, permanentAgentIds) {
      if (!squadId) return { data: null, error: 'Squad ID required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ permanent_agent_ids: permanentAgentIds || [] })
      });
    },

    async updateConnectedTools(squadId, connectedTools) {
      if (!squadId) return { data: null, error: 'Squad ID required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}/tools`, {
        method: 'PUT',
        body: JSON.stringify({ tools: Array.isArray(connectedTools) ? connectedTools : [] })
      });
    },

    async deleteSquad(squadId) {
      if (!squadId) return { data: null, error: 'Squad ID required' };
      return backendRequest(`/squads/${encodeURIComponent(squadId)}`, {
        method: 'DELETE'
      });
    },

    async clearChatForUser(squadId, userId) {
      if (!squadId || !userId) return { data: null, error: 'Squad ID and User ID required' };
      const res = await backendRequest(`/squads/${encodeURIComponent(squadId)}/clear?user_id=${encodeURIComponent(userId)}`, {
        method: 'POST'
      });
      return { data: res.data, clearedAt: new Date().toISOString(), error: res.error };
    }
  },

  // ==========================================
  // 3. MESSAGES (Squad-Backend REST API)
  // ==========================================
  messages: {
    async clearChatForUser(squadId, userId) {
      return apiService.squads.clearChatForUser(squadId, userId);
    },

    async getMessages(squadId, currentUserId = null, { limit = 30, beforeCursor = null } = {}) {
      if (!squadId) return { data: [], error: 'Squad ID required' };
      try {
        const qParams = new URLSearchParams({ limit: String(limit) });
        if (currentUserId) qParams.append('user_id', currentUserId);
        if (beforeCursor) qParams.append('before_cursor', beforeCursor);

        const res = await backendRequest(`/squads/${encodeURIComponent(squadId)}/messages?${qParams.toString()}`);
        if (res.error) return { data: [], error: res.error };

        const rows = res.data || [];
        const mapped = rows.map((msg) => {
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
            text: msg.text || msg.content || '',
            isSelf: currentUserId ? (msg.sender_id === currentUserId) : false,
            senderId: msg.sender_id,
            sender_id: msg.sender_id,
            isAgent: Boolean(msg.is_agent),
            agentId: msg.agent_id,
            toolUsed: msg.tool_used,
            reactions: msg.reactions || {},
            replyTo: msg.reply_to || null,
            isPinned: Boolean(msg.is_pinned),
            isStarred: Boolean(msg.is_starred),
            forwarded: Boolean(msg.forwarded),
            readBy: Array.isArray(readBy) ? readBy : [],
            read_by: Array.isArray(readBy) ? readBy : [],
            deliveredTo: Array.isArray(deliveredTo) ? deliveredTo : [],
            delivered_to: Array.isArray(deliveredTo) ? deliveredTo : [],
            createdAt: msg.created_at
          };
        });

        return { data: mapped, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async getMessagesDelta(squadId, sinceTimestamp, currentUserId = null) {
      return this.getMessages(squadId, currentUserId, { limit: 50 });
    },

    async sendMessage({ id, squadId, senderId, senderName, roleTitle, text, type = 'message', isAgent = false, agentId = null, toolUsed = null, replyTo = null, forwarded = false }) {
      if (!squadId || !senderName || !text) {
        return { data: null, error: 'squadId, senderName, and text are required.' };
      }

      const payload = {
        id: id || crypto.randomUUID(),
        squad_id: squadId,
        sender_id: senderId || 'user',
        sender_name: senderName,
        sender_type: isAgent ? 'agent' : 'human',
        role_title: roleTitle || 'Software Engineer',
        content: text.trim(),
        text: text.trim(),
        type,
        is_agent: Boolean(isAgent),
        agent_id: agentId,
        tool_used: toolUsed,
        reply_to: replyTo,
        forwarded: Boolean(forwarded)
      };

      const res = await backendRequest(`/squads/${encodeURIComponent(squadId)}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.data) {
        const msg = res.data;
        return {
          data: {
            id: msg.id,
            time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: msg.type || 'message',
            sender: msg.sender_name,
            role: msg.role_title,
            text: msg.text || msg.content || '',
            isSelf: true,
            senderId: msg.sender_id,
            isAgent: Boolean(msg.is_agent),
            agentId: msg.agent_id,
            toolUsed: msg.tool_used,
            reactions: msg.reactions || {},
            replyTo: msg.reply_to || null,
            isPinned: Boolean(msg.is_pinned),
            isStarred: Boolean(msg.is_starred),
            forwarded: Boolean(msg.forwarded),
            readBy: [],
            deliveredTo: [],
            createdAt: msg.created_at
          },
          error: null
        };
      }
      return { data: null, error: res.error };
    },

    async updateMessage(messageId, updates) {
      if (!messageId) return { data: null, error: 'Message ID required' };
      return backendRequest(`/messages/${encodeURIComponent(messageId)}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      });
    },

    async togglePinMessage(messageId, isPinned) {
      return this.updateMessage(messageId, { is_pinned: Boolean(isPinned) });
    },

    async toggleStarMessage(messageId, isStarred) {
      return this.updateMessage(messageId, { is_starred: Boolean(isStarred) });
    },

    async deleteMessage(messageId, userId = null) {
      if (!messageId) return { data: null, error: 'Message ID required' };
      const q = userId ? `?mode=everyone&user_id=${encodeURIComponent(userId)}` : '?mode=everyone';
      return backendRequest(`/messages/${encodeURIComponent(messageId)}${q}`, {
        method: 'DELETE'
      });
    },

    async deleteMultipleMessages(messageIds) {
      if (!messageIds || messageIds.length === 0) return { error: null };
      return backendRequest('/messages/delete-batch', {
        method: 'POST',
        body: JSON.stringify(messageIds)
      });
    },

    async deleteMessageForUser(messageId, userId) {
      if (!messageId || !userId) return { error: 'Message ID and User ID required' };
      return backendRequest(`/messages/${encodeURIComponent(messageId)}?user_id=${encodeURIComponent(userId)}&mode=me`, {
        method: 'DELETE'
      });
    },

    async deleteMultipleMessagesForUser(messageIds, userId) {
      if (!messageIds || messageIds.length === 0 || !userId) return { error: null };
      return backendRequest(`/messages/delete-batch?user_id=${encodeURIComponent(userId)}`, {
        method: 'POST',
        body: JSON.stringify(messageIds)
      });
    },

    async markMessagesAsDelivered(squadId, userId, messageIds = null, userName = null) {
      if (!squadId || !userId) return { error: 'Squad ID and User ID required' };
      const ids = Array.isArray(messageIds) && messageIds.length > 0 ? messageIds : null;
      return backendRequest('/messages/delivered', {
        method: 'POST',
        body: JSON.stringify({ squad_id: squadId, user_id: userId, message_ids: ids, user_name: userName })
      });
    },

    async markMessagesAsRead(squadId, userId, messageIds = null, userName = null) {
      if (!squadId || !userId) return { error: 'Squad ID and User ID required' };
      const ids = Array.isArray(messageIds) && messageIds.length > 0 ? messageIds : null;
      return backendRequest('/messages/read', {
        method: 'POST',
        body: JSON.stringify({ squad_id: squadId, user_id: userId, message_ids: ids, user_name: userName })
      });
    },

    async markSquadAsRead(squadId, userId, lastMessageId = null) {
      if (!squadId || !userId) return { error: 'Squad ID and User ID required' };
      const qParams = new URLSearchParams({ user_id: userId });
      if (lastMessageId) qParams.append('last_message_id', lastMessageId);
      return backendRequest(`/squads/${encodeURIComponent(squadId)}/read?${qParams.toString()}`, {
        method: 'POST'
      });
    },

    async toggleReaction(messageId, userId, emoji) {
      if (!messageId || !userId || !emoji) return { data: null, error: 'All fields required' };
      return backendRequest(`/messages/${encodeURIComponent(messageId)}/reactions`, {
        method: 'POST',
        body: JSON.stringify({ user_id: userId, emoji })
      });
    },

    subscribeToSquadMessages(squadId, callbacks, currentUserId = null) {
      return apiService.sync.subscribeToSquadMessages(squadId, callbacks, currentUserId);
    },

    async addReaction(messageId, userId, emoji) {
      return this.toggleReaction(messageId, userId, emoji);
    },

    async removeReaction(messageId, userId, emoji) {
      return this.toggleReaction(messageId, userId, emoji);
    }
  },

  // ==========================================
  // 4. REALTIME WEBSOCKET SUBSCRIPTIONS
  // (Pure WebSocket Channel Listeners - No DB operations)
  // ==========================================
  sync: {
    // Consolidated cross-device sync channel for current user (memberships, squads, messages, profile)
    subscribeToAccountSync(userId, {
      onMemberChange,
      onSquadChange,
      onGlobalMessage,
      onProfileChange,
      onMemberProfileChange,
      onStatusChange
    }) {
      if (!userId) return () => { };

      const channelName = `account-sync-${userId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'squad_members', filter: `user_id=eq.${userId}` },
          (payload) => onMemberChange?.(payload)
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'squads' },
          (payload) => onSquadChange?.(payload)
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'messages' },
          (payload) => onGlobalMessage?.(payload)
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'profiles' },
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
        try { supabase.removeChannel(channel); } catch (e) { }
      };
    },

    // Room-scoped squad channel: listens to messages strictly within an active conversation
    subscribeToSquadRoom(squadId, { onInsert, onUpdate, onDelete }) {
      if (!squadId) return () => { };

      const channelName = `squad-room-${squadId}-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => onInsert?.(payload)
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => onUpdate?.(payload)
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => onDelete?.(payload)
        )
        .subscribe();

      return () => {
        try { supabase.removeChannel(channel); } catch (e) { }
      };
    },

    subscribeToSquadMessages(squadId, { onInsert, onUpdate, onDelete }, currentUserId = null) {
      if (!squadId) return () => { };

      const channel = supabase
        .channel(`squad_chat_${squadId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => {
            const raw = payload.new;
            if (!raw) return;

            let readBy = raw.read_by || [];
            if (typeof readBy === 'string') {
              try { readBy = JSON.parse(readBy); } catch (e) { readBy = []; }
            }
            let deliveredTo = raw.delivered_to || [];
            if (typeof deliveredTo === 'string') {
              try { deliveredTo = JSON.parse(deliveredTo); } catch (e) { deliveredTo = []; }
            }

            const incoming = {
              id: raw.id,
              time: new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              type: raw.type || 'message',
              sender: raw.sender_name,
              role: raw.role_title,
              text: raw.text || raw.content || '',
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

            if (onInsert) onInsert(incoming);
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => {
            const raw = payload.new;
            if (!raw) return;

            let readBy = raw.read_by || [];
            if (typeof readBy === 'string') {
              try { readBy = JSON.parse(readBy); } catch (e) { readBy = []; }
            }
            let deliveredTo = raw.delivered_to || [];
            if (typeof deliveredTo === 'string') {
              try { deliveredTo = JSON.parse(deliveredTo); } catch (e) { deliveredTo = []; }
            }

            const updated = {
              id: raw.id,
              time: raw.created_at ? new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
              type: raw.type || 'message',
              sender: raw.sender_name,
              role: raw.role_title,
              text: raw.text || raw.content || '',
              isSelf: currentUserId ? (raw.sender_id === currentUserId) : false,
              senderId: raw.sender_id,
              sender_id: raw.sender_id,
              isAgent: Boolean(raw.is_agent),
              agentId: raw.agent_id,
              toolUsed: raw.tool_used,
              reactions: raw.reactions || {},
              replyTo: raw.reply_to || null,
              isPinned: Boolean(raw.is_pinned),
              isStarred: Boolean(raw.is_starred),
              forwarded: Boolean(raw.forwarded),
              readBy: Array.isArray(readBy) ? readBy : [],
              read_by: Array.isArray(readBy) ? readBy : [],
              deliveredTo: Array.isArray(deliveredTo) ? deliveredTo : [],
              delivered_to: Array.isArray(deliveredTo) ? deliveredTo : [],
              updatedAt: raw.updated_at
            };

            if (onUpdate) onUpdate(updated);
          }
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'messages', filter: `squad_id=eq.${squadId}` },
          (payload) => {
            if (onDelete && payload.old) onDelete(payload.old.id);
          }
        )
        .subscribe();

      return () => {
        try { supabase.removeChannel(channel); } catch (e) { }
      };
    },

    subscribeToSquadChanges({ onInsert, onUpdate, onDelete }) {
      const channel = supabase
        .channel('public_squads_changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'squads' }, (payload) => {
          if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new);
          if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new);
          if (payload.eventType === 'DELETE' && onDelete) onDelete(payload.old?.id);
        })
        .subscribe();

      return () => {
        try { supabase.removeChannel(channel); } catch (e) { }
      };
    },

    subscribeToProfile(userId, onProfileUpdate) {
      if (!userId) return () => { };
      const channel = supabase
        .channel(`profile_sync_${userId}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` }, (payload) => {
          if (onProfileUpdate && payload.new) onProfileUpdate(payload.new);
        })
        .subscribe();

      return () => {
        try { supabase.removeChannel(channel); } catch (e) { }
      };
    },

    subscribeToPresence(userId, userInfo = {}, { onSync, onJoin, onLeave } = {}) {
      if (!userId) return { channel: null, unsubscribe: () => { } };

      const presenceChannel = supabase.channel('online-users', {
        config: { presence: { key: userId } }
      });

      presenceChannel
        .on('presence', { event: 'sync' }, () => {
          if (onSync) onSync(presenceChannel.presenceState());
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }) => {
          if (onJoin) onJoin(key, newPresences);
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          if (onLeave) onLeave(key, leftPresences);
        })
        .subscribe();

      return {
        channel: presenceChannel,
        unsubscribe: () => {
          try {
            presenceChannel.untrack();
            supabase.removeChannel(presenceChannel);
          } catch (e) { }
        }
      };
    }
  },

  // ==========================================
  // 5. STORAGE SERVICE (Squad-Backend)
  // ==========================================
  storage: {
    async uploadAvatar(userId, file) {
      if (!userId || !file) return { data: null, error: 'User ID and file required' };
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('bucket', 'avatars');
        formData.append('custom_path', `${userId}-${Date.now()}.${file.name?.split('.').pop() || 'jpg'}`);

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
    }
  },

  // ==========================================
  // 6. AI AGENTS & LANGGRAPH ORCHESTRATION
  // ==========================================
  agents: {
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
  // 7. UNIVERSAL MCP INTEGRATIONS & TOOLS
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
  }
};
