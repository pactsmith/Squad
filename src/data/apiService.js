// Centralized API Service Layer for Synapse / Squad
// Integrates frontend state management with Supabase PostgreSQL (Profiles, Squads, Memberships, Messages)
import { supabase } from './supabaseClient';

export const apiService = {
  // ==========================================
  // 1. AUTHENTICATION & PROFILES
  // ==========================================
  auth: {
    async getProfileByEmail(email) {
      if (!email) return { data: null, error: 'Email required' };
      const normalized = email.trim().toLowerCase();
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('email', normalized)
        .maybeSingle();
      return { data, error };
    },

    async getProfileById(id) {
      if (!id) return { data: null, error: 'User ID required' };
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      return { data, error };
    },

    async upsertProfile(profile) {
      const { data, error } = await supabase
        .from('profiles')
        .upsert({
          email: profile.email.trim().toLowerCase(),
          full_name: profile.full_name || profile.name,
          role_title: profile.role_title || profile.role || 'Software Engineer',
          avatar_initials: profile.avatar_initials || profile.avatar || 'US',
          is_online: profile.is_online ?? true,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      return { data, error };
    }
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
          .select('squad_id, role, squads(*)')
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
            .select('user_id, role, profiles(id, full_name, role_title, avatar_initials, is_online)')
            .eq('squad_id', s.id);

          const humans = (members || []).map((m) => ({
            id: m.user_id,
            dbId: m.user_id,
            name: m.profiles?.full_name || 'Member',
            role: m.profiles?.role_title || (m.role === 'owner' ? 'Squad Owner' : m.role === 'admin' ? 'Squad Admin' : 'Member'),
            avatar: m.profiles?.avatar_initials || 'ME',
            isOwner: m.role === 'owner',
            isAdmin: m.role === 'admin' || m.role === 'owner',
            isSelf: m.user_id === userId,
            online: Boolean(m.profiles?.is_online)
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
            createdAt: s.created_at
          });
        }

        return { data: squads, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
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

    async deleteSquad(squadId) {
      if (!squadId) return { data: null, error: 'Squad ID required' };
      const { data, error } = await supabase
        .from('squads')
        .delete()
        .eq('id', squadId);
      return { data, error };
    }
  },

  // ==========================================
  // 3. MESSAGES (PERSISTENCE & REALTIME)
  // ==========================================
  messages: {
    async getMessages(squadId, currentUserId = null) {
      if (!squadId) return { data: [], error: 'Squad ID required' };
      try {
        const { data: dbMessages, error } = await supabase
          .from('messages')
          .select('*')
          .eq('squad_id', squadId)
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
          isAgent: Boolean(msg.is_agent),
          agentId: msg.agent_id,
          toolUsed: msg.tool_used,
          reactions: msg.reactions || {},
          createdAt: msg.created_at
        }));

        return { data: mapped, error: null };
      } catch (err) {
        return { data: [], error: err.message };
      }
    },

    async sendMessage({ id, squadId, senderId, senderName, roleTitle, text, type = 'message', isAgent = false, agentId = null, toolUsed = null }) {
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
        reactions: {}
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
        isAgent: Boolean(data.is_agent),
        agentId: data.agent_id,
        toolUsed: data.tool_used,
        reactions: data.reactions || {},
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

    async deleteMessage(messageId) {
      if (!messageId) return { data: null, error: 'Message ID required' };
      const { data, error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);
      return { data, error };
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
            const mapped = {
              id: raw.id,
              time: new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              type: raw.type || 'message',
              sender: raw.sender_name,
              role: raw.role_title,
              text: raw.text || '',
              isSelf: currentUserId ? (raw.sender_id === currentUserId) : false,
              isAgent: Boolean(raw.is_agent),
              agentId: raw.agent_id,
              toolUsed: raw.tool_used,
              reactions: raw.reactions || {},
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
            onUpdate?.(payload.new);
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
  }
};

