// Shared Chat & Calls Data Store for Synapse Squad Workspace
// Features background multi-agent orchestration, permanent agent pools, and temporary specialists
import { useState, useEffect } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity, isExecutableAgent } from './agentRegistry';
import { apiService, computeCanonicalDirectId, computeLegacyDirectId } from './apiService';
import { idbStorage } from './indexedDB.js';

export { computeCanonicalDirectId, computeLegacyDirectId };

export const FAILED_MESSAGES_STORAGE_KEY = 'synapse_failed_messages_v1';

export function getDurableFailedMessagesMap() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(FAILED_MESSAGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch (e) {
    return {};
  }
}

export function saveDurableFailedMessage(chatId, message) {
  if (typeof window === 'undefined' || !window.localStorage || !chatId || !message?.id) return;
  try {
    const map = getDurableFailedMessagesMap();
    const existingList = Array.isArray(map[chatId]) ? map[chatId] : [];
    const filtered = existingList.filter((m) => m.id !== message.id && m.clientMsgId !== message.id);
    map[chatId] = [...filtered, message];
    window.localStorage.setItem(FAILED_MESSAGES_STORAGE_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('Could not save failed message to localStorage:', e);
  }
}

export function removeDurableFailedMessage(chatId, messageId) {
  if (typeof window === 'undefined' || !window.localStorage || !chatId || !messageId) return;
  try {
    const map = getDurableFailedMessagesMap();
    if (!map[chatId]) return;
    map[chatId] = map[chatId].filter((m) => m.id !== messageId && m.clientMsgId !== messageId);
    if (map[chatId].length === 0) {
      delete map[chatId];
    }
    window.localStorage.setItem(FAILED_MESSAGES_STORAGE_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('Could not remove failed message from localStorage:', e);
  }
}

// In-memory chat state: all squads and messages load dynamically for the logged-in user from Supabase PostgreSQL
const INITIAL_CHATS = {};

// Global consolidated call records
let globalCalls = [];

// Live AI and orchestrator system health
let systemHealth = {
  status: 'unknown', // 'unknown' | 'healthy' | 'unavailable'
  orchestratorStatus: 'unknown', // 'unknown' | 'online' | 'unavailable'
  supportedAgents: ['tech-lead', 'qa-agent', 'product-mgr'],
  checkedAt: null
};

// Helper to hydrate chat with derived agents array
function hydrateChat(chat) {
  if (!chat) return null;
  const rawPermanent = chat.permanentAgentIds || chat.permanent_agent_ids || [];
  const permanentIds = Array.isArray(rawPermanent) ? rawPermanent.filter(isExecutableAgent) : [];
  const permanentAgents = permanentIds.map((id) => {
    const base = ALL_AGENTS[id] || { id, name: id, role: 'Autonomous Specialist', icon: 'smart_toy', status: 'Online' };
    return { ...base, isPermanent: true };
  });
  const tempAgents = (chat.temporaryAgents || []).filter(Boolean).map((t) => {
    const tId = t?.id || t;
    const base = ALL_AGENTS[tId] || { id: tId, name: t?.name || tId, role: t?.role || 'Specialist Template', icon: 'schema', status: 'Not connected' };
    return { ...base, ...(typeof t === 'object' ? t : {}), isSpecialist: true, isTemporary: true };
  });
  const governance = chat.type === 'direct' ? null : (chat.governance || {
    membersCanInvite: true,
    adminOnlyMessaging: false,
    requireAdminApprovalForTasks: true,
    aiRecordingConsentRequired: true,
    allowMemberAgentInvoking: true
  });
  const humans = (chat.humans || []).filter(Boolean).map((h) => ({
    ...h,
    isSelf: h?.id === activeUserId || h?.dbId === activeUserId
  }));

  const otherHuman = humans.find((h) => !h.isSelf) || humans[0];
  const directTitle = otherHuman ? (otherHuman.name || otherHuman.username || chat.title) : chat.title;
  const directAvatar = otherHuman ? (otherHuman.avatar || (otherHuman.name || 'U').slice(0, 2).toUpperCase()) : 'U';
  const directAvatarUrl = otherHuman?.avatarUrl || null;
  const directOnline = Boolean(otherHuman?.online);
  const directLastSeen = otherHuman?.lastSeenAt || otherHuman?.last_seen_at || null;

  const messagesList = Array.isArray(chat.messages) ? chat.messages : [];
  // Restore any durable failed messages for this chat if not already present
  const durableFailed = (getDurableFailedMessagesMap()[chat.id] || []);
  let mergedMessages = [...messagesList];
  for (const df of durableFailed) {
    if (!mergedMessages.some((m) => m.id === df.id || (df.clientMsgId && m.id === df.clientMsgId))) {
      mergedMessages.push(df);
    }
  }
  mergedMessages.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
  const lastMsg = mergedMessages.length > 0 ? mergedMessages[mergedMessages.length - 1] : null;

  // Calculate unread incoming messages for the active user
  let dynamicUnreadCount = 0;
  if (mergedMessages.length > 0 && activeUserId) {
    dynamicUnreadCount = mergedMessages.filter((m) => {
      if (!m || m.isSelf || m.senderId === activeUserId) return false;
      const readBy = Array.isArray(m.readBy) ? m.readBy : [];
      return !readBy.some((r) => r && (r.user_id === activeUserId || r.userId === activeUserId));
    }).length;
  }
  const finalUnreadCount = Math.max(dynamicUnreadCount, chat.unreadCount || 0);
  const isUnread = finalUnreadCount > 0 || Boolean(chat.isUnread);
  const lastActivity = chat.lastActivity || lastMsg?.createdAt || (chat.updatedAt || chat.updated_at || null);

  return {
    ...chat,
    title: chat.type === 'direct' ? directTitle : chat.title,
    icon: chat.type === 'direct' ? 'person' : (chat.icon || 'hub'),
    avatar: chat.type === 'direct' ? directAvatar : chat.avatar,
    avatarUrl: chat.type === 'direct' ? directAvatarUrl : chat.avatarUrl,
    online: chat.type === 'direct' ? directOnline : chat.online,
    lastSeenAt: chat.type === 'direct' ? directLastSeen : (chat.lastSeenAt || null),
    governance,
    humans,
    agents: chat.type === 'direct' ? [] : [...permanentAgents, ...tempAgents],
    isUnread,
    unreadCount: finalUnreadCount,
    lastActivity,
    messages: mergedMessages
  };
}

let activeUserId = null;
let customActiveUser = null;
let storeChats = {};
let listeners = new Set();
const hasOlderMessagesMap = {};

// Asynchronous background hydration from IndexedDB (restores older history without blocking initial mount)
if (typeof window !== 'undefined') {
  setTimeout(async () => {
    try {
      const cached = await idbStorage.getAllSquads();
      if (Array.isArray(cached) && cached.length > 0) {
        let changed = false;
        for (const s of cached) {
          if (s && s.id && !storeChats[s.id]) {
            storeChats[s.id] = s;
            changed = true;
          }
        }
        if (changed) {
          emitChange();
        }
      }
    } catch (e) {
      console.warn('Could not hydrate from IndexedDB:', e);
    }
  }, 10);
}

function isUserMemberOfChat(chat, userId) {
  if (!chat || !userId) return false;
  const isHumanMember = (chat.humans || []).some((h) => h && (h.id === userId || h.dbId === userId));
  return isHumanMember || (chat.type !== 'direct' && chat.ownerId === userId);
}

function parseDeletedForList(rawDeletedFor) {
  if (Array.isArray(rawDeletedFor)) return rawDeletedFor;
  if (typeof rawDeletedFor === 'string') {
    try {
      const parsed = JSON.parse(rawDeletedFor);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export const chatStore = {
  isMember(chatId, userId = activeUserId) {
    if (!chatId || !userId || !storeChats[chatId]) return false;
    return isUserMemberOfChat(storeChats[chatId], userId);
  },

  // Return user-scoped squads and direct messages
  getChats(userId = activeUserId) {
    if (!userId) return {};
    const result = {};
    for (const [id, chat] of Object.entries(storeChats)) {
      if (chat.type === 'direct') {
        // Direct messages are strictly private to participants
        const isParticipant =
          (chat.humans || []).some((h) => h && (h.id === userId || h.dbId === userId)) ||
          chat.ownerId === userId ||
          chat.owner_id === userId ||
          chat.membership?.user_id === userId ||
          Boolean(chat.userRole) ||
          (chat.id && chat.id.includes(userId));
        if (isParticipant) {
          result[id] = hydrateChat(chat);
        }
        continue;
      }

      // Group squads: visible only if user is member or creator/owner
      const isMember =
        (chat.humans || []).some((h) => h && (h.id === userId || h.dbId === userId)) ||
        chat.ownerId === userId ||
        chat.owner_id === userId ||
        chat.membership?.user_id === userId ||
        Boolean(chat.userRole);
      if (isMember) {
        result[id] = hydrateChat(chat);
      }
    }
    return result;
  },

  // Explore squads available to join
  getJoinableSquads(userId = activeUserId) {
    const result = [];
    for (const [id, chat] of Object.entries(storeChats)) {
      if (chat.type === 'group') {
        const isMember = (chat.humans || []).some((h) => h && (h.id === userId || h.dbId === userId)) || chat.ownerId === userId;
        if (!isMember) {
          result.push(hydrateChat(chat));
        }
      }
    }
    return result;
  },

  // Asynchronously load user squads and messages from Supabase PostgreSQL via centralized apiService
  async loadSquadsFromSupabase(userId = activeUserId) {
    if (!userId || typeof window === 'undefined') return;
    try {
      const { data: dbSquads, error: sErr } = await apiService.squads.getUserSquads(userId);
      if (sErr) {
        console.warn('Could not load squads from backend:', sErr);
        return;
      }

      if (dbSquads) {
        // Step 1: Immediate instant squad hydration (zero delay for chat list rendering)
        const nextChats = { ...storeChats };
        for (const s of dbSquads) {
          const existingSquad = storeChats[s.id] || {};
          nextChats[s.id] = {
            id: s.id,
            title: s.title,
            type: s.type || 'group',
            icon: s.icon || 'hub',
            isWarning: Boolean(s.is_warning),
            description: s.description || '',
            tags: s.tags || [],
            ownerId: s.ownerId || s.owner_id,
            userRole: s.userRole || s.user_role || s.membership?.role || existingSquad.userRole || 'member',
            governance: s.governance || existingSquad.governance || {
              membersCanInvite: true,
              adminOnlyMessaging: false,
              requireAdminApprovalForTasks: true,
              aiRecordingConsentRequired: true,
              allowMemberAgentInvoking: true
            },
            humans: (Array.isArray(s.humans) && s.humans.length > 0)
              ? s.humans
              : (Array.isArray(existingSquad.humans) && existingSquad.humans.length > 0)
                ? existingSquad.humans
                : [{ id: userId, dbId: userId, role: s.user_role || 'member' }],
            router: existingSquad.router || {
              id: 'workspace-router',
              name: 'Workspace Router',
              role: 'Not connected',
              status: 'Not connected'
            },
            permanentAgentIds: Array.isArray(s.permanent_agent_ids)
              ? s.permanent_agent_ids
              : (Array.isArray(s.permanentAgentIds) ? s.permanentAgentIds : (existingSquad.permanentAgentIds || ['backend-eng', 'qa-agent'])),
            temporaryAgents: existingSquad.temporaryAgents || [],
            connectedTools: Array.isArray(s.connectedTools)
              ? s.connectedTools
              : (Array.isArray(s.connected_tools)
                ? s.connected_tools
                : (Array.isArray(existingSquad.connectedTools) ? existingSquad.connectedTools : [])),
            activities: existingSquad.activities || [],
            messages: existingSquad.messages || [],
            lastActivity: existingSquad.lastActivity || s.updated_at || s.created_at || new Date(0).toISOString(),
            unreadCount: existingSquad.unreadCount || 0,
            isPinned: s.isPinned ?? s.is_pinned ?? existingSquad.isPinned ?? false,
            isArchived: s.isArchived ?? s.is_archived ?? existingSquad.isArchived ?? false,
            isMuted: s.isMuted ?? s.is_muted ?? existingSquad.isMuted ?? false,
            isUnread: s.isUnread ?? s.is_unread ?? existingSquad.isUnread ?? false,
            isFavourite: s.isFavourite ?? s.is_favourite ?? existingSquad.isFavourite ?? false,
            clearedAt: s.clearedAt || s.cleared_at || s.membership?.cleared_at || existingSquad.clearedAt || null
          };
        }
        storeChats = nextChats;
        emitChange();

        // Step 2: Concurrently fetch latest 30 messages in parallel without blocking UI
        await Promise.allSettled(
          dbSquads.map(async (s) => {
            const { data: dbMsgs } = await apiService.messages.getMessages(s.id, userId, { limit: 30 });
            if (Array.isArray(dbMsgs)) {
              idbStorage.putMessages(dbMsgs).catch(() => {});
              hasOlderMessagesMap[s.id] = dbMsgs.length >= 30;
              if (storeChats[s.id]) {
                const currentMsgs = storeChats[s.id].messages || [];

                // CRITICAL: Preserve all local pending, sending, and failed messages across Supabase sync!
                const unconfirmedLocal = currentMsgs.filter((m) =>
                  m && (m.status === 'pending' || m.status === 'sending' || m.status === 'failed')
                );

                const serverIds = new Set(dbMsgs.map((m) => m.id));
                const merged = [...dbMsgs];

                for (const localMsg of unconfirmedLocal) {
                  const isConfirmed = serverIds.has(localMsg.id) ||
                    (localMsg.clientMsgId && serverIds.has(localMsg.clientMsgId));
                  if (!isConfirmed) {
                    merged.push(localMsg);
                  }
                }

                // Also restore any durable failed messages stored in localStorage
                const durableFailed = (getDurableFailedMessagesMap()[s.id] || []);
                for (const df of durableFailed) {
                  if (!merged.some((m) => m.id === df.id || (df.clientMsgId && m.id === df.clientMsgId))) {
                    merged.push(df);
                  }
                }

                merged.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());

                const unread = merged.filter((m) => {
                  if (!m || m.isSelf || m.senderId === userId) return false;
                  const readBy = Array.isArray(m.readBy) ? m.readBy : [];
                  return !readBy.some((r) => r && (r.user_id === userId || r.userId === userId));
                }).length;

                storeChats[s.id] = {
                  ...storeChats[s.id],
                  messages: merged,
                  lastActivity: (merged.length > 0 && merged[merged.length - 1]?.createdAt) || storeChats[s.id].lastActivity,
                  unreadCount: unread
                };
              }
            }
          })
        );
        emitChange();
      }
    } catch (err) {
      console.warn('loadSquadsFromSupabase exception:', err);
    }
  },

  // Check if older paginated messages exist for this squad
  hasMoreHistory(chatId) {
    if (hasOlderMessagesMap[chatId] === undefined) return true;
    return Boolean(hasOlderMessagesMap[chatId]);
  },

  // Load older paginated messages (Reverse infinite scroll)
  async loadOlderMessages(chatId, limit = 30) {
    if (!storeChats[chatId]) return { loaded: 0, hasMore: false };
    const currentMessages = storeChats[chatId].messages || [];
    if (currentMessages.length === 0) {
      hasOlderMessagesMap[chatId] = false;
      return { loaded: 0, hasMore: false };
    }

    const oldestMsg = currentMessages[0];
    const beforeCursor = oldestMsg.createdAt;
    if (!beforeCursor) {
      hasOlderMessagesMap[chatId] = false;
      return { loaded: 0, hasMore: false };
    }

    try {
      // 1. Check local high-capacity IndexedDB first
      let olderMsgs = await idbStorage.getSquadMessages(chatId, { limit, beforeCursor });

      // 2. If not found in IndexedDB, fetch from Supabase
      if (!olderMsgs || olderMsgs.length < limit) {
        const { data: remoteMsgs } = await apiService.messages.getMessages(chatId, activeUserId, {
          limit,
          beforeCursor
        });
        if (Array.isArray(remoteMsgs) && remoteMsgs.length > 0) {
          olderMsgs = remoteMsgs;
          idbStorage.putMessages(remoteMsgs).catch(() => { });
        }
      }

      if (!olderMsgs || olderMsgs.length === 0) {
        hasOlderMessagesMap[chatId] = false;
        return { loaded: 0, hasMore: false };
      }

      if (olderMsgs.length < limit) {
        hasOlderMessagesMap[chatId] = false;
      }

      // Prepend older messages while strictly deduplicating by ID
      const existingIds = new Set(currentMessages.map((m) => m.id));
      const newOldies = olderMsgs.filter((m) => !existingIds.has(m.id));

      if (newOldies.length > 0) {
        storeChats[chatId] = {
          ...storeChats[chatId],
          messages: [...newOldies, ...currentMessages]
        };
        emitChange();
      }

      return { loaded: newOldies.length, hasMore: hasOlderMessagesMap[chatId] !== false };
    } catch (err) {
      console.warn('loadOlderMessages error:', err);
      return { loaded: 0, hasMore: false };
    }
  },

  // Set messages for a squad (Deduplicating by ID, preserving local unconfirmed & failed messages)
  setSquadMessages(chatId, newMessages = []) {
    if (!storeChats[chatId]) {
      storeChats[chatId] = {
        id: chatId,
        title: chatId,
        type: 'group',
        messages: [],
        humans: []
      };
    }
    const currentMsgs = storeChats[chatId].messages || [];
    const unconfirmedLocal = currentMsgs.filter((m) =>
      m && (m.status === 'pending' || m.status === 'sending' || m.status === 'failed')
    );
    const seen = new Set();
    const unique = [];
    for (const m of newMessages) {
      if (m && m.id && !seen.has(m.id)) {
        seen.add(m.id);
        unique.push(m);
      }
    }
    for (const local of unconfirmedLocal) {
      if (!seen.has(local.id) && (!local.clientMsgId || !seen.has(local.clientMsgId))) {
        seen.add(local.id);
        unique.push(local);
      }
    }
    const durableFailed = (getDurableFailedMessagesMap()[chatId] || []);
    for (const df of durableFailed) {
      if (!seen.has(df.id) && (!df.clientMsgId || !seen.has(df.clientMsgId))) {
        seen.add(df.id);
        unique.push(df);
      }
    }
    unique.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
    const lastMsg = unique.length > 0 ? unique[unique.length - 1] : null;
    const lastActivity = lastMsg?.createdAt || storeChats[chatId].lastActivity || new Date(0).toISOString();

    storeChats[chatId] = {
      ...storeChats[chatId],
      lastActivity,
      messages: unique
    };
    emitChange();
  },

  // Join a squad as a Member
  async joinSquad(chatId, user = null) {
    const currentUser = user || this.getActiveUser();
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    if (!currentUser) return;
    const currentUid = currentUser.id || currentUser.dbId;
    const alreadyMember = (chat.humans || []).some((h) => h && (h.id === currentUid || h.dbId === currentUid));
    if (!alreadyMember) {
      const newMember = {
        id: currentUid,
        dbId: currentUid,
        name: currentUser.name || 'Member',
        role: currentUser.role || 'Software Engineer',
        isSelf: true,
        isOwner: false,
        isAdmin: false,
        online: true,
        avatar: currentUser.avatar
      };

      storeChats[chatId] = {
        ...chat,
        humans: [...(chat.humans || []), newMember]
      };

      emitChange();

      // Async sync to Supabase via apiService
      await apiService.squads.joinSquad(chatId, currentUser, 'member');
    }
    return storeChats[chatId];
  },

  getChat(chatId) {
    return hydrateChat(storeChats[chatId]) || null;
  },

  getAllCalls() {
    return globalCalls;
  },

  initEmptyChat(chatId) {
    if (!chatId) return null;
    if (!storeChats[chatId]) {
      storeChats[chatId] = {
        id: chatId,
        title: chatId,
        type: 'group',
        ownerId: activeUserId,
        messages: [],
        activities: [],
        humans: activeUserId ? [{ id: activeUserId, dbId: activeUserId, role: 'owner', isSelf: true }] : []
      };
      emitChange();
    }
    return storeChats[chatId];
  },

  // Add message or event to chat (With duplicate prevention, lifecycle status, and lastActivity update)
  addMessage(chatId, message) {
    if (!storeChats[chatId]) {
      this.initEmptyChat(chatId);
    }
    const nowIso = message.createdAt || message.created_at || new Date().toISOString();
    const clientMsgId = message.clientMsgId || message.id || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const isAgent = Boolean(
      message.isAgent ||
      message.is_agent ||
      message.agentId ||
      message.agent_id ||
      (typeof message.senderId === 'string' && message.senderId.startsWith('agent-')) ||
      (typeof message.id === 'string' && message.id.startsWith('agent-'))
    );
    const sender = message.sender || message.sender_name || (isAgent ? (message.agentId || message.agent_id || 'Agent') : 'Member');
    const role = message.role || message.role_title || (isAgent ? 'Autonomous Specialist' : 'Member');
    const agentId = message.agentId || message.agent_id || (isAgent ? (message.senderId || 'qa-agent') : null);

    const newMsg = {
      id: message.id || clientMsgId,
      clientMsgId,
      status: message.status || 'sent',
      time: message.time || new Date(nowIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: nowIso,
      ...message,
      isAgent,
      is_agent: isAgent,
      sender,
      sender_name: sender,
      role,
      role_title: role,
      agentId,
      agent_id: agentId
    };

    const currentMessages = storeChats[chatId].messages || [];
    const existingIndex = currentMessages.findIndex((m) =>
      m.id === newMsg.id ||
      (m.clientMsgId && (m.clientMsgId === newMsg.id || m.clientMsgId === newMsg.clientMsgId)) ||
      (newMsg.clientMsgId && m.id === newMsg.clientMsgId)
    );

    let updatedMessages;
    if (existingIndex >= 0) {
      updatedMessages = [...currentMessages];
      updatedMessages[existingIndex] = {
        ...updatedMessages[existingIndex],
        ...newMsg
      };
    } else {
      updatedMessages = [...currentMessages, newMsg];
    }

    if (newMsg.status === 'failed') {
      saveDurableFailedMessage(chatId, newMsg);
    } else if (newMsg.status === 'sent') {
      removeDurableFailedMessage(chatId, newMsg.id);
      removeDurableFailedMessage(chatId, newMsg.clientMsgId);
    }

    storeChats[chatId] = {
      ...storeChats[chatId],
      lastActivity: nowIso,
      messages: updatedMessages
    };
    idbStorage.putMessage(newMsg).catch(() => {});
    emitChange();

    return newMsg;
  },

  // Reconcile optimistic message with server-confirmed message
  reconcileMessage(chatId, clientMsgId, serverMsg) {
    if (!storeChats[chatId]) {
      storeChats[chatId] = {
        id: chatId,
        title: chatId,
        type: 'group',
        messages: [],
        humans: []
      };
    }
    const currentMessages = storeChats[chatId].messages || [];
    const existingIndex = currentMessages.findIndex((m) =>
      m.id === clientMsgId || m.clientMsgId === clientMsgId || m.id === serverMsg.id
    );

    const reconciled = {
      ...(existingIndex >= 0 ? currentMessages[existingIndex] : {}),
      ...serverMsg,
      id: serverMsg.id,
      clientMsgId: clientMsgId || serverMsg.clientMsgId,
      status: 'sent',
      error: null,
      errorType: null,
      isRetryable: false
    };

    let updatedMessages;
    if (existingIndex >= 0) {
      updatedMessages = [...currentMessages];
      updatedMessages[existingIndex] = reconciled;
    } else {
      updatedMessages = [...currentMessages, reconciled];
    }

    removeDurableFailedMessage(chatId, clientMsgId);
    removeDurableFailedMessage(chatId, serverMsg.id);

    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: updatedMessages
    };
    idbStorage.putMessage(reconciled).catch(() => {});
    emitChange();
    return reconciled;
  },

  // Mark message as failed with specific error details and persist in durable local storage
  markMessageFailed(chatId, messageId, { error, errorType = 'http_error', status = 500, isRetryable = true }) {
    if (!storeChats[chatId]) {
      storeChats[chatId] = {
        id: chatId,
        title: chatId,
        type: 'group',
        messages: [],
        humans: []
      };
    }
    const currentMessages = storeChats[chatId].messages || [];
    let failedMsg = null;
    const updated = currentMessages.map((m) => {
      if (m.id === messageId || m.clientMsgId === messageId) {
        failedMsg = {
          ...m,
          status: 'failed',
          error: error || 'Failed to send message',
          errorType,
          httpStatus: status,
          isRetryable: Boolean(isRetryable),
          failedAt: new Date().toISOString()
        };
        return failedMsg;
      }
      return m;
    });

    if (failedMsg) {
      saveDurableFailedMessage(chatId, failedMsg);
    }

    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: updated
    };
    emitChange();
  },

  // Mark message as sending during retry
  markMessageSending(chatId, messageId) {
    if (!storeChats[chatId]) {
      storeChats[chatId] = {
        id: chatId,
        title: chatId,
        type: 'group',
        messages: [],
        humans: []
      };
    }
    const currentMessages = storeChats[chatId].messages || [];
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: currentMessages.map((m) => {
        if (m.id === messageId || m.clientMsgId === messageId) {
          return {
            ...m,
            status: 'sending',
            error: null,
            errorType: null
          };
        }
        return m;
      })
    };
    emitChange();
  },

  // Update a message
  updateMessage(chatId, messageId, updates) {
    if (!storeChats[chatId]) return;
    let targetMsg = null;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).map((m) => {
        if (m.id === messageId || m.clientMsgId === messageId) {
          targetMsg = { ...m, ...updates };
          return targetMsg;
        }
        return m;
      })
    };
    if (targetMsg) {
      idbStorage.putMessage(targetMsg).catch(() => { });
    }
    emitChange();
  },

  // Delete a message
  deleteMessage(chatId, messageId) {
    if (!storeChats[chatId]) return;
    removeDurableFailedMessage(chatId, messageId);
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).filter((m) => m.id !== messageId && m.clientMsgId !== messageId)
    };
    emitChange();
  },

  // Delete multiple messages
  deleteMultipleMessages(chatId, messageIds) {
    if (!storeChats[chatId] || !Array.isArray(messageIds) || messageIds.length === 0) return;
    const idsSet = new Set(messageIds);
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).filter((m) => !idsSet.has(m.id))
    };
    emitChange();
  },

  // Toggle pin message in squad chat
  togglePinMessage(chatId, messageId) {
    if (!storeChats[chatId]) return false;
    let nextPinned = false;
    let targetMsg = null;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).map((m) => {
        if (m.id === messageId) {
          nextPinned = !m.isPinned;
          targetMsg = { ...m, isPinned: nextPinned };
          return targetMsg;
        }
        return m;
      })
    };
    if (targetMsg) {
      idbStorage.putMessage(targetMsg).catch(() => { });
    }
    emitChange();
    apiService.messages.togglePinMessage(messageId, nextPinned).catch(console.warn);
    return nextPinned;
  },

  // Toggle star message
  toggleStarMessage(chatId, messageId) {
    if (!storeChats[chatId]) return false;
    let nextStarred = false;
    let targetMsg = null;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).map((m) => {
        if (m.id === messageId) {
          nextStarred = !m.isStarred;
          targetMsg = { ...m, isStarred: nextStarred };
          return targetMsg;
        }
        return m;
      })
    };
    if (targetMsg) {
      idbStorage.putMessage(targetMsg).catch(() => { });
    }
    emitChange();
    apiService.messages.toggleStarMessage(messageId, nextStarred).catch(console.warn);
    return nextStarred;
  },

  // Mark incoming messages as read/delivered in this chat
  markMessagesRead(chatId, userId, userName = 'Member') {
    if (!storeChats[chatId] || !userId) return;
    const nowIso = new Date().toISOString();
    let hasChanges = false;
    const updatedMsgs = [];

    storeChats[chatId] = {
      ...storeChats[chatId],
      isUnread: false,
      unreadCount: 0,
      messages: (storeChats[chatId].messages || []).map((m) => {
        if (!m || m.isSelf || m.senderId === userId || m.sender_id === userId || m.sender === userName) return m;
        const readBy = Array.isArray(m.readBy) ? [...m.readBy] : Array.isArray(m.read_by) ? [...m.read_by] : [];
        const deliveredTo = Array.isArray(m.deliveredTo) ? [...m.deliveredTo] : Array.isArray(m.delivered_to) ? [...m.delivered_to] : [];
        const alreadyRead = readBy.some((r) => r.user_id === userId || r.userId === userId);
        const alreadyDelivered = deliveredTo.some((d) => d.user_id === userId || d.userId === userId);

        let changed = false;
        if (!alreadyDelivered) {
          hasChanges = true;
          changed = true;
          deliveredTo.push({ user_id: userId, user_name: userName, delivered_at: nowIso });
        }
        if (!alreadyRead) {
          hasChanges = true;
          changed = true;
          readBy.push({ user_id: userId, user_name: userName, read_at: nowIso });
        }
        if (changed) {
          const mod = { ...m, readBy, read_by: readBy, deliveredTo, delivered_to: deliveredTo };
          updatedMsgs.push(mod);
          return mod;
        }
        return m;
      })
    };

    if (updatedMsgs.length > 0) {
      idbStorage.putMessages(updatedMsgs).catch(() => { });
    }

    const currentMsgs = storeChats[chatId].messages || [];
    const latestMsg = currentMsgs.length > 0 ? currentMsgs[currentMsgs.length - 1] : null;
    const unreadMessageIds = updatedMsgs.map((m) => m.id);

    // High-performance O(1) watermark update and Supabase read receipt broadcast
    apiService.messages.markSquadAsRead(chatId, userId, latestMsg?.id, latestMsg?.createdAt).catch(console.warn);
    apiService.messages.markMessagesAsDelivered(chatId, userId, unreadMessageIds.length > 0 ? unreadMessageIds : null, userName).catch(console.warn);
    apiService.messages.markMessagesAsRead(chatId, userId, unreadMessageIds.length > 0 ? unreadMessageIds : null, userName).catch(console.warn);
    emitChange();
  },

  // Toggle emoji reaction on a message (Strictly ONE reaction per user per message) & sync to Supabase Realtime
  toggleReaction(chatId, messageId, emoji, userIdentifier, altIdentifiers = []) {
    if (!storeChats[chatId]) return;
    const allUserIds = [userIdentifier, ...altIdentifiers].filter(Boolean);
    const isUserMatch = (u) => allUserIds.includes(u);

    let nextReactions = null;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).map((m) => {
        if (m.id !== messageId) return m;
        const currentReactions = { ...(m.reactions || {}) };
        const reactions = {};
        let userWasAlreadyOnThisEmoji = false;

        // 1. Remove this user from ALL existing reaction arrays
        for (const [em, usersList] of Object.entries(currentReactions)) {
          const list = Array.isArray(usersList) ? usersList : [];
          const hasUser = list.some(isUserMatch);
          if (hasUser) {
            if (em === emoji) {
              userWasAlreadyOnThisEmoji = true;
            }
            const filtered = list.filter((u) => !isUserMatch(u));
            if (filtered.length > 0) {
              reactions[em] = filtered;
            }
          } else if (list.length > 0) {
            reactions[em] = list;
          }
        }

        // 2. If the user was NOT already reacting with this exact emoji, add them
        // (If they were on this emoji, this click toggles off their reaction)
        if (!userWasAlreadyOnThisEmoji) {
          reactions[emoji] = [...(reactions[emoji] || []), userIdentifier];
        }

        nextReactions = reactions;
        return { ...m, reactions };
      })
    };
    emitChange();

    // Persist to Supabase so ALL other team members receive the reaction in real-time
    if (nextReactions !== null) {
      apiService.messages.updateMessage(messageId, { reactions: nextReactions })
        .catch((err) => console.warn('Could not sync reaction to Supabase:', err));
    }
  },

  // Toggle pin chat to top of the list (Cross-device synced)
  togglePinChat(chatId) {
    if (!storeChats[chatId]) return;
    const nextVal = !storeChats[chatId].isPinned;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isPinned: nextVal
    };
    emitChange();
    if (activeUserId) {
      apiService.squads.updateMemberChatState(chatId, activeUserId, { is_pinned: nextVal }).catch(console.warn);
    }
    return nextVal;
  },

  // Mute notifications (duration: '8 hours' | '1 week' | 'Always' | false) (Cross-device synced)
  muteChat(chatId, duration) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isMuted: duration
    };
    emitChange();
    if (activeUserId) {
      apiService.squads.updateMemberChatState(chatId, activeUserId, {
        is_muted: duration ? String(duration) : null
      }).catch(console.warn);
    }
    return duration;
  },

  // Toggle marked as unread (Cross-device synced)
  toggleUnreadChat(chatId) {
    if (!storeChats[chatId]) return;
    const nextVal = !storeChats[chatId].isUnread;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isUnread: nextVal
    };
    emitChange();
    if (activeUserId) {
      apiService.squads.updateMemberChatState(chatId, activeUserId, { is_unread: nextVal }).catch(console.warn);
    }
    return nextVal;
  },

  // Mark chat as read when opened (Cross-device synced)
  markChatAsRead(chatId) {
    if (!storeChats[chatId]) return;
    if (!storeChats[chatId].isUnread && (storeChats[chatId].unreadCount || 0) === 0) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isUnread: false,
      unreadCount: 0
    };
    emitChange();
    if (activeUserId) {
      apiService.squads.updateMemberChatState(chatId, activeUserId, { is_unread: false }).catch(console.warn);
    }
  },

  // Toggle favourite (Cross-device synced)
  toggleFavouriteChat(chatId) {
    if (!storeChats[chatId]) return;
    const nextVal = !storeChats[chatId].isFavourite;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isFavourite: nextVal
    };
    emitChange();
    if (activeUserId) {
      apiService.squads.updateMemberChatState(chatId, activeUserId, { is_favourite: nextVal }).catch(console.warn);
    }
    return nextVal;
  },

  // Archive / Unarchive chat (Cross-device synced)
  toggleArchiveChat(chatId) {
    if (!storeChats[chatId]) return;
    const nextVal = !storeChats[chatId].isArchived;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isArchived: nextVal
    };
    emitChange();
    if (activeUserId) {
      apiService.squads.updateMemberChatState(chatId, activeUserId, { is_archived: nextVal }).catch(console.warn);
    }
    return nextVal;
  },

  // Add/remove list label tag
  toggleChatListTag(chatId, tag) {
    if (!storeChats[chatId]) return;
    const currentTags = storeChats[chatId].listTags || [];
    const nextTags = currentTags.includes(tag)
      ? currentTags.filter((t) => t !== tag)
      : [...currentTags, tag];
    storeChats[chatId] = {
      ...storeChats[chatId],
      listTags: nextTags
    };
    emitChange();
    return nextTags;
  },

  // Clear messages from chat for the active user only (per-user isolation)
  clearChat(chatId, userId = activeUserId) {
    if (!storeChats[chatId]) return;
    const nowIso = new Date().toISOString();
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: [],
      clearedAt: nowIso
    };
    emitChange();

    // Persist per-user clear timestamp to Supabase squad_members
    const targetUserId = userId || activeUserId;
    if (targetUserId) {
      apiService.squads.clearChatForUser(chatId, targetUserId).catch((err) => {
        console.warn('Could not persist cleared_at to Supabase:', err);
      });
    }
  },

  // Toggle block (direct chat)
  toggleBlockChat(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isBlocked: !storeChats[chatId].isBlocked
    };
    emitChange();
    return storeChats[chatId].isBlocked;
  },

  // Delete chat
  deleteChat(chatId) {
    if (!storeChats[chatId]) return;
    delete storeChats[chatId];
    emitChange();
    apiService.squads.deleteSquad(chatId).catch(console.warn);
  },

  // Exit group
  exitGroup(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isExited: true,
      humans: (storeChats[chatId].humans || []).filter((h) => !h.isSelf)
    };
    emitChange();
  },

  // Add an orchestration activity event to the AI Activity log
  addActivity(chatId, activity) {
    if (!storeChats[chatId]) return;
    const newAct = {
      id: activity.id || `act-${Date.now()}`,
      time: activity.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...activity
    };
    storeChats[chatId] = {
      ...storeChats[chatId],
      activities: [...(storeChats[chatId].activities || []), newAct]
    };
    emitChange();
    return newAct;
  },

  // Record live routing metadata and create corresponding activity entry
  recordRoutingResult(chatId, routingData) {
    if (!chatId || !routingData) return;
    if (!storeChats[chatId]) {
      this.initEmptyChat(chatId);
    }
    const current = storeChats[chatId];
    const prevActivities = current.activities || [];
    const routingStatus = routingData.routingStatus || routingData.routing_status;
    const selectedAgentIds = routingData.selectedAgentIds || routingData.selected_agent_ids || [];
    const classification = routingData.classification;
    const errorCode = routingData.errorCode || routingData.error_code;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let newAct = null;
    if (routingStatus === 'routed' && selectedAgentIds.length > 0) {
      newAct = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        type: 'router_analyze',
        agentId: 'workspace-router',
        agentName: 'Workspace Router',
        summary: `Routed to ${selectedAgentIds.join(', ')}`,
        time: timeStr
      };
    } else if (routingStatus === 'silenced' || routingData.silenced) {
      newAct = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        type: 'router_analyze',
        agentId: 'workspace-router',
        agentName: 'Workspace Router',
        summary: 'Message evaluated — silenced (no agent response needed)',
        time: timeStr
      };
    } else if (routingStatus === 'error' || routingData.processingStatus === 'failed') {
      newAct = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        type: 'router_analyze',
        agentId: 'workspace-router',
        agentName: 'Workspace Router',
        summary: `Routing failed (${errorCode || 'pipeline error'})`,
        time: timeStr
      };
    }

    const nextActivities = newAct ? [...prevActivities, newAct] : prevActivities;

    storeChats[chatId] = {
      ...current,
      lastRoutingResult: {
        classification,
        selectedAgentIds,
        routingStatus,
        processingStatus: routingData.processingStatus || routingData.processing_status,
        silenced: Boolean(routingData.silenced),
        retryable: Boolean(routingData.retryable),
        errorCode,
        errorClass: routingData.errorClass || routingData.error_class,
        recordedAt: new Date().toISOString()
      },
      activities: nextActivities
    };
    emitChange();
  },

  getSystemHealth() {
    return { ...systemHealth };
  },

  setSystemHealth(newHealth) {
    systemHealth = {
      ...systemHealth,
      ...newHealth,
      checkedAt: new Date().toISOString()
    };
    emitChange();
  },

  async checkSystemHealth() {
    try {
      const res = await apiService.system.getHealth();
      if (res?.data && !res.error) {
        systemHealth = {
          status: res.data.status || 'healthy',
          orchestratorStatus: res.data.orchestratorStatus || 'online',
          supportedAgents: res.data.supportedAgents || ['tech-lead', 'qa-agent', 'product-mgr'],
          checkedAt: new Date().toISOString()
        };
      } else {
        systemHealth = {
          status: 'unavailable',
          orchestratorStatus: 'unavailable',
          supportedAgents: systemHealth.supportedAgents,
          checkedAt: new Date().toISOString()
        };
      }
    } catch {
      systemHealth = {
        status: 'unavailable',
        orchestratorStatus: 'unavailable',
        supportedAgents: systemHealth.supportedAgents,
        checkedAt: new Date().toISOString()
      };
    }
    emitChange();
    return systemHealth;
  },

  // Update the permanent agent pool for a group/workspace
  updatePermanentPool(chatId, newAgentIds) {
    if (!storeChats[chatId]) return;
    const validIds = Array.isArray(newAgentIds) ? newAgentIds.filter(isExecutableAgent) : [];
    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: validIds
    };
    emitChange();
    apiService.squads.updatePermanentAgents(chatId, validIds).catch(console.warn);
  },

  // Add a permanent agent to squad
  addPermanentAgent(chatId, agentId) {
    if (!storeChats[chatId] || !agentId) return;
    if (!isExecutableAgent(agentId)) {
      console.warn(`Cannot add agent ${agentId}: only executable agents (tech-lead, qa-agent, product-mgr) can be added to squad pool.`);
      return;
    }
    const current = (storeChats[chatId].permanentAgentIds || []).filter(isExecutableAgent);
    if (current.includes(agentId)) return;
    const updated = [...current, agentId];
    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: updated
    };
    emitChange();
    apiService.squads.updatePermanentAgents(chatId, updated).catch(console.warn);
  },

  // Remove a permanent agent from squad (Admin & Owner)
  removePermanentAgent(chatId, agentId) {
    if (!storeChats[chatId]) return;
    const current = storeChats[chatId].permanentAgentIds || [];
    const updated = current.filter((id) => id !== agentId);
    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: updated
    };
    emitChange();
    apiService.squads.updatePermanentAgents(chatId, updated).catch(console.warn);
  },

  // Add a temporary specialist to the chat
  addTemporarySpecialist(chatId, specialist) {
    if (!storeChats[chatId]) return;
    const current = storeChats[chatId].temporaryAgents || [];
    const existingIndex = current.findIndex((a) => a.id === specialist.id);
    let updated;
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = { ...updated[existingIndex], ...specialist };
    } else {
      updated = [...current, specialist];
    }
    storeChats[chatId] = {
      ...storeChats[chatId],
      temporaryAgents: updated
    };
    emitChange();
  },

  // Complete and remove temporary specialist from active list
  removeTemporarySpecialist(chatId, specialistId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      temporaryAgents: (storeChats[chatId].temporaryAgents || []).filter((a) => a.id !== specialistId)
    };
    emitChange();
  },

  // Record an orchestration activity for the observability drawer & trigger backend agent runner
  triggerBackgroundOrchestration(chatId, userText) {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.addActivity(chatId, {
      time: timeStr,
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'router_analyze',
      summary: `Analyzed requirement: "${userText.slice(0, 45)}${userText.length > 45 ? '...' : ''}"`
    });

    // Asynchronously call backend agent runner (Mock or LangGraph)
    if (apiService.agents?.deliberate) {
      apiService.agents.deliberate(chatId, {
        userId: activeUserId,
        prompt: userText,
        agentId: 'workspace-router',
        context: { squadName: chat.title, tools: chat.connectedTools || [] }
      }).then((res) => {
        if (res.data?.reply) {
          const resTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          this.addActivity(chatId, {
            time: resTime,
            agentId: res.data.agent_id || 'workspace-router',
            agentName: res.data.agent_name || 'Workspace Router',
            type: 'agent_deliberation',
            summary: res.data.reply.slice(0, 80) + (res.data.reply.length > 80 ? '...' : '')
          });

          // If an MCP tool was executed or a sensitive action confirmation is needed, post agent response to squad chat
          const isToolOrAiPrompt = res.data.tool_used || res.data.action_required === 'confirmation' ||
            /\b(@ai|ai|github|gmail|email|mail|drive|slack|notion|postgres|database|query|search)\b/i.test(userText);

          if (isToolOrAiPrompt) {
            const agentMsgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
            const agentMsg = {
              id: agentMsgId,
              time: resTime,
              type: 'message',
              sender: res.data.agent_name || 'Workspace Router',
              role: 'Autonomous Specialist',
              text: res.data.reply,
              isAgent: true,
              agentId: res.data.agent_id || 'workspace-router',
              toolUsed: res.data.tool_used,
              toolResult: res.data.tool_result,
              actionRequired: res.data.action_required,
              pendingAction: res.data.pending_action,
              createdAt: new Date().toISOString(),
              readBy: [],
              deliveredTo: []
            };
            this.addMessage(chatId, agentMsg);
            apiService.messages.sendMessage({
              id: agentMsgId,
              squadId: chatId,
              senderId: res.data.agent_id || 'workspace-router',
              senderName: res.data.agent_name || 'Workspace Router',
              roleTitle: 'Autonomous Specialist',
              text: res.data.reply,
              type: 'message',
              is_agent: true,
              agent_id: res.data.agent_id || 'workspace-router',
              tool_used: res.data.tool_used
            }).catch(() => {});
          }
        }
      }).catch(() => { });
    }
  },
  setActiveUserId(userId) {
    activeUserId = userId;
    emitChange();
  },

  setActiveUser(userId, customUser = null) {
    activeUserId = userId;
    customActiveUser = customUser || null;
    storeChats = {};
    emitChange();
  },

  getActiveUser() {
    if (customActiveUser && customActiveUser.id === activeUserId) {
      return customActiveUser;
    }
    return null;
  },

  resetUser() {
    activeUserId = null;
    customActiveUser = null;
    storeChats = {};
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('synapse_auth_session_v1');
      } catch { }
    }
    emitChange();
  },

  // Create a brand new Squad (Persisted to Supabase via apiService)
  createSquad({ title, description, icon = 'hub', tags = [], permanentAgentIds = [], governance = {} }, creator = null) {
    const user = creator || this.getActiveUser();
    if (!user || !user.id) return null;
    const id = (title || 'squad')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') + '-' + Math.random().toString(36).substring(2, 6);

    const newSquad = {
      id,
      title: title || 'New Squad',
      type: 'group',
      icon: icon || 'hub',
      isWarning: false,
      description: description || 'Collaborative engineering squad.',
      tags: tags.length > 0 ? tags : ['General', 'Engineering'],
      createdBy: user.name,
      createdAt: new Date().toISOString(),
      ownerId: user.dbId || user.id,
      governance: {
        membersCanInvite: true,
        adminOnlyMessaging: false,
        requireAdminApprovalForTasks: true,
        aiRecordingConsentRequired: true,
        allowMemberAgentInvoking: true,
        ...governance
      },
      humans: [
        {
          id: user.id,
          dbId: user.dbId || user.id,
          name: user.name,
          role: user.role,
          isSelf: true,
          isOwner: true,
          isAdmin: true,
          online: true,
          avatar: user.avatar
        }
      ],
      router: {
        id: 'workspace-router',
        name: 'Workspace Router',
        role: 'Not connected',
        status: 'Not connected'
      },
      permanentAgentIds: Array.isArray(permanentAgentIds) ? permanentAgentIds : [],
      temporaryAgents: [],
      connectedTools: [],
      activities: [],
      messages: [],
      lastActivity: new Date().toISOString(),
      unreadCount: 0,
      isUnread: false
    };

    storeChats = {
      ...storeChats,
      [id]: newSquad
    };
    emitChange();

    // Async sync new squad to Supabase PostgreSQL via centralized apiService
    apiService.squads.createSquad(newSquad, user).catch(console.warn);

    return newSquad;
  },

  // Get existing or create a new 1-on-1 Direct / Personal Chat with another user
  async getOrCreateDirectChat(currentUser, targetUser) {
    const user = currentUser || this.getActiveUser();
    const currentUid = user?.id || user?.dbId;
    const targetUid = targetUser?.id || targetUser?.dbId;
    if (!currentUid || !targetUid) return null;

    const canonicalId = computeCanonicalDirectId(currentUid, targetUid);
    const legacyId = computeLegacyDirectId(currentUid, targetUid);

    // 1. Check if canonical or legacy direct chat is already in storeChats
    if (storeChats[canonicalId]) {
      return storeChats[canonicalId];
    }
    if (storeChats[legacyId]) {
      return storeChats[legacyId];
    }

    // 2. Check if any existing direct chat between these two users exists
    for (const [id, c] of Object.entries(storeChats)) {
      if (c && c.type === 'direct') {
        const hasSelf = (c.humans || []).some((h) => h && (h.id === currentUid || h.dbId === currentUid));
        const hasTarget = (c.humans || []).some((h) => h && (h.id === targetUid || h.dbId === targetUid));
        if (hasSelf && hasTarget) {
          return c;
        }
      }
    }

    // 3. Resolve or create via authoritative backend / Supabase
    let serverChat = null;
    try {
      const res = await apiService.squads.getOrCreateDirectChat(user, targetUser);
      if (res?.data && !res.error) {
        serverChat = res.data;
      }
    } catch (e) {
      console.warn('Could not resolve direct chat via backend/Supabase:', e);
    }

    // 4. Use server-returned squad ID as authoritative identifier (fallback to canonicalId)
    const directChatId = serverChat?.id || canonicalId;

    if (storeChats[directChatId]) {
      return storeChats[directChatId];
    }

    const contactName = targetUser.full_name || targetUser.name || 'Team Member';
    const contactAvatar = targetUser.avatar_initials || targetUser.avatar || (contactName || 'TM').slice(0, 2).toUpperCase();
    const contactAvatarUrl = targetUser.avatar_url || targetUser.avatarUrl || null;

    const newDirectChat = {
      id: directChatId,
      title: serverChat?.title || contactName,
      type: 'direct',
      icon: 'person',
      isWarning: false,
      description: `Direct conversation with ${contactName}`,
      tags: ['Direct'],
      createdBy: user.name || 'You',
      createdAt: serverChat?.created_at || new Date().toISOString(),
      ownerId: currentUid,
      governance: null,
      humans: [
        {
          id: currentUid,
          dbId: currentUid,
          name: user.name || 'You',
          username: user.username || '',
          role: user.role || 'Software Engineer',
          isSelf: true,
          isOwner: false,
          isAdmin: false,
          online: true,
          avatar: user.avatar || 'ME',
          avatarUrl: user.avatarUrl || null
        },
        {
          id: targetUid,
          dbId: targetUid,
          name: contactName,
          username: targetUser.username || '',
          role: targetUser.role_title || targetUser.role || 'Member',
          isSelf: false,
          isOwner: false,
          isAdmin: false,
          online: Boolean(targetUser.is_online),
          lastSeenAt: targetUser.last_seen_at || targetUser.lastSeenAt || null,
          avatar: contactAvatar,
          avatarUrl: contactAvatarUrl
        }
      ],
      router: null,
      permanentAgentIds: [],
      temporaryAgents: [],
      connectedTools: [],
      activities: [],
      messages: [],
      lastActivity: new Date().toISOString(),
      unreadCount: 0,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      isUnread: false,
      isFavourite: false
    };

    storeChats = {
      ...storeChats,
      [directChatId]: newDirectChat
    };
    emitChange();

    return newDirectChat;
  },

  // Get current user's role in a specific squad: 'owner' | 'admin' | 'member' | null
  getUserRole(chatId, userId = activeUserId) {
    if (!chatId) return null;
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return null;
    if (chat.ownerId === userId || chat.owner_id === userId) return 'owner';
    if (chat.userRole) return chat.userRole;
    if (chat.membership?.role) return chat.membership.role;
    const member = (chat.humans || []).filter(Boolean).find((h) => h && (h.id === userId || h.dbId === userId));
    if (member?.isOwner) return 'owner';
    if (chat.createdBy && member?.name && chat.createdBy === member.name) return 'owner';
    if (member?.isAdmin) return 'admin';
    return member?.role === 'owner' ? 'owner' : member?.role === 'admin' ? 'admin' : (member ? 'member' : 'member');
  },

  // Update squad governance configuration (Squad groups only)
  updateSquadGovernance(chatId, newGov) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      governance: {
        ...(storeChats[chatId].governance || {
          membersCanInvite: true,
          adminOnlyMessaging: false,
          requireAdminApprovalForTasks: true,
          aiRecordingConsentRequired: true,
          allowMemberAgentInvoking: true
        }),
        ...newGov
      }
    };
    emitChange();
    apiService.squads.updateSquadGovernance(chatId, storeChats[chatId].governance).catch(console.warn);
  },

  // Transfer Squad Primary Ownership (Owner only)
  transferOwnership(chatId, targetUserId) {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    storeChats[chatId] = {
      ...chat,
      ownerId: targetUserId,
      humans: (chat.humans || []).filter(Boolean).map((h) => ({
        ...h,
        isOwner: h?.id === targetUserId,
        isAdmin: h?.id === targetUserId ? true : h?.isAdmin
      }))
    };
    emitChange();
  },

  // Member management (Squad groups only)
  async addMemberByUsername(chatId, username, role = 'member') {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') {
      return { success: false, error: 'Cannot add member to this conversation.' };
    }

    const { data: member, error } = await apiService.squads.addMemberByUsername(chatId, username, role);
    if (error || !member) {
      return { success: false, error: error || 'User not found' };
    }

    const alreadyIn = (chat.humans || []).some((h) => h && (h.id === member?.id || h.dbId === member?.id));
    if (!alreadyIn) {
      storeChats[chatId] = {
        ...chat,
        humans: [...(chat.humans || []), member]
      };
      emitChange();
    }

    return { success: true, member };
  },

  addHumanMember(chatId, member) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: [...storeChats[chatId].humans, member]
    };
    emitChange();
  },

  // Remove member from group (Squad groups only)
  async removeHumanMember(chatId, memberId) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    const targetId = typeof memberId === 'object' ? (memberId?.id || memberId?.dbId) : memberId;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: (storeChats[chatId].humans || []).filter(
        (h) => h && h.id !== targetId && h.dbId !== targetId
      )
    };
    emitChange();
    const res = await apiService.squads.removeMember(chatId, targetId);
    if (res?.error) {
      console.warn('Failed to remove member in Supabase:', res.error);
    }
    return res;
  },

  // Connect an MCP platform tool to a squad
  connectMcpTool(chatId, tool) {
    if (!storeChats[chatId]) return;
    const current = storeChats[chatId].connectedTools || [];
    const toolId = tool.id || `mcp-${Date.now()}`;
    const newTool = {
      id: toolId,
      name: tool.name,
      platform: tool.platform || tool.name,
      desc: tool.desc || tool.description || 'MCP protocol gateway',
      icon: tool.icon || 'extension',
      status: 'Connected',
      connectedAt: new Date().toISOString()
    };
    const updated = [...current.filter((t) => t.id !== toolId), newTool];
    storeChats[chatId] = {
      ...storeChats[chatId],
      connectedTools: updated
    };
    emitChange();
    apiService.squads.updateConnectedTools(chatId, updated).catch(console.warn);
  },

  // Disconnect / remove an MCP tool from a squad
  disconnectMcpTool(chatId, toolId) {
    if (!storeChats[chatId]) return;
    const current = storeChats[chatId].connectedTools || [];
    const updated = current.filter((t) => t.id !== toolId);
    storeChats[chatId] = {
      ...storeChats[chatId],
      connectedTools: updated
    };
    emitChange();
    apiService.squads.updateConnectedTools(chatId, updated).catch(console.warn);
  },

  // Toggle member admin privileges
  toggleMemberAdmin(chatId, memberId) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: (storeChats[chatId].humans || []).filter(Boolean).map((h) =>
        h?.id === memberId ? { ...h, isAdmin: !h.isAdmin } : h
      )
    };
    emitChange();
  },

  // ==========================================
  // CROSS-DEVICE REALTIME DELTA HANDLERS
  // ==========================================

  // Handle Realtime Delta: squad_members updates (pinned, archived, muted, unread, favourite, cleared, squad joined/left)
  handleMemberDelta(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    const squadId = newRecord?.squad_id || oldRecord?.squad_id;
    if (!squadId) return;

    if (eventType === 'DELETE') {
      // User left or was removed from this squad on another device
      if (storeChats[squadId]) {
        const copy = { ...storeChats };
        delete copy[squadId];
        storeChats = copy;
        emitChange();
      }
      return;
    }

    if (eventType === 'INSERT') {
      // User was added to a new squad on another device -> load it
      if (!storeChats[squadId] && activeUserId) {
        apiService.squads.getSquadById(squadId, activeUserId).then(({ data }) => {
          if (data) {
            storeChats = {
              ...storeChats,
              [squadId]: {
                ...data,
                router: {
                  id: 'workspace-router',
                  name: 'Workspace Router',
                  role: 'Not connected',
                  status: 'Not connected'
                },
                temporaryAgents: [],
                activities: [],
                messages: []
              }
            };
            emitChange();
          }
        });
      }
      return;
    }

    if (eventType === 'UPDATE' && newRecord) {
      if (storeChats[squadId]) {
        const existing = storeChats[squadId];
        const nextClearedAt = newRecord.cleared_at || existing.clearedAt;
        let messages = existing.messages || [];

        // If cleared_at timestamp was set on another device, filter out old messages
        if (newRecord.cleared_at && newRecord.cleared_at !== existing.clearedAt) {
          const clearedTime = new Date(newRecord.cleared_at).getTime();
          messages = messages.filter((m) => {
            if (!m.createdAt) return false;
            return new Date(m.createdAt).getTime() > clearedTime;
          });
        }

        storeChats[squadId] = {
          ...existing,
          isPinned: Boolean(newRecord.is_pinned),
          isArchived: Boolean(newRecord.is_archived),
          isMuted: newRecord.is_muted || false,
          isUnread: Boolean(newRecord.is_unread),
          isFavourite: Boolean(newRecord.is_favourite),
          clearedAt: nextClearedAt,
          messages
        };
        emitChange();
      }
    }
  },

  // Handle Realtime Delta: squads table updates (title, icon, governance, agents, mcp tools)
  handleSquadDelta(payload) {
    if (!activeUserId) return;
    const { eventType, new: newRecord, old: oldRecord } = payload;
    const squadId = newRecord?.id || oldRecord?.id;
    if (!squadId || !storeChats[squadId]) return;
    if (!isUserMemberOfChat(storeChats[squadId], activeUserId)) return;

    if (eventType === 'DELETE') {
      const copy = { ...storeChats };
      delete copy[squadId];
      storeChats = copy;
      emitChange();
      return;
    }

    if (eventType === 'UPDATE' && newRecord) {
      const existing = storeChats[squadId];
      storeChats[squadId] = {
        ...existing,
        title: newRecord.title || existing.title,
        description: newRecord.description !== undefined ? newRecord.description : existing.description,
        icon: newRecord.icon || existing.icon,
        tags: newRecord.tags || existing.tags,
        governance: newRecord.governance || existing.governance,
        permanentAgentIds: newRecord.permanent_agent_ids || existing.permanentAgentIds,
        connectedTools: Array.isArray(newRecord.connected_tools) ? newRecord.connected_tools : existing.connectedTools
      };
      emitChange();
    }
  },

  // Handle Realtime Delta: live messages strictly scoped to squads the active user belongs to
  handleScopedMessageDelta(payload, activeChatId = null) {
    if (!activeUserId) return;
    const { eventType, new: raw, old: oldRecord } = payload;
    if (!raw && !oldRecord) return;
    const squadId = raw?.squad_id || oldRecord?.squad_id;
    if (!squadId || !storeChats[squadId]) return;

    const existingChat = storeChats[squadId];
    // Second-layer client defense: verify current user is a participant of the target squad
    if (!isUserMemberOfChat(existingChat, activeUserId)) return;

    if (eventType === 'INSERT') {
      if (parseDeletedForList(raw.deleted_for).includes(activeUserId)) {
        return;
      }

      // Check if message should be ignored due to cleared_at
      if (existingChat.clearedAt && raw.created_at) {
        if (new Date(raw.created_at).getTime() <= new Date(existingChat.clearedAt).getTime()) {
          return;
        }
      }

      // Check if already in local message list (deduplicate against id and clientMsgId)
      const currentMsgs = existingChat.messages || [];
      const existingMatchIndex = currentMsgs.findIndex((m) =>
        m.id === raw.id ||
        (m.clientMsgId && (m.clientMsgId === raw.id || m.clientMsgId === raw.client_message_id)) ||
        (raw.client_message_id && m.id === raw.client_message_id) ||
        (m.isSelf && raw.sender_id === activeUserId && m.text === raw.text && Math.abs(new Date(m.createdAt || 0) - new Date(raw.created_at || 0)) < 15000)
      );

      const mapped = {
        id: raw.id,
        clientMsgId: raw.client_message_id || (existingMatchIndex >= 0 ? currentMsgs[existingMatchIndex].clientMsgId : raw.id),
        status: 'sent',
        time: new Date(raw.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: raw.type || 'message',
        sender: raw.sender_name,
        role: raw.role_title,
        text: raw.text || '',
        isSelf: raw.sender_id === activeUserId,
        senderId: raw.sender_id,
        isAgent: Boolean(raw.is_agent),
        agentId: raw.agent_id || null,
        agentType: raw.agent_type || null,
        toolUsed: raw.tool_used,
        reactions: raw.reactions || {},
        replyTo: raw.reply_to || null,
        isPinned: Boolean(raw.is_pinned),
        isStarred: Boolean(raw.is_starred),
        forwarded: Boolean(raw.forwarded),
        readBy: Array.isArray(raw.read_by) ? raw.read_by : [],
        deliveredTo: Array.isArray(raw.delivered_to) ? raw.delivered_to : [],
        createdAt: raw.created_at
      };

      let nextMessages;
      if (existingMatchIndex >= 0) {
        nextMessages = [...currentMsgs];
        nextMessages[existingMatchIndex] = {
          ...currentMsgs[existingMatchIndex],
          ...mapped
        };
        removeDurableFailedMessage(squadId, currentMsgs[existingMatchIndex].id);
        removeDurableFailedMessage(squadId, mapped.id);
      } else {
        nextMessages = [...currentMsgs, mapped];
      }

      const isCurrentActive = activeChatId === squadId;
      const isSelfMsg = raw.sender_id === activeUserId;
      const prevUnreadCount = existingChat.unreadCount || 0;
      const nextUnreadCount = isCurrentActive ? 0 : (isSelfMsg ? prevUnreadCount : prevUnreadCount + 1);
      const isUnread = isCurrentActive ? false : (nextUnreadCount > 0 || (isSelfMsg ? existingChat.isUnread : true));

      storeChats[squadId] = {
        ...existingChat,
        lastActivity: raw.created_at || new Date().toISOString(),
        messages: nextMessages,
        isUnread,
        unreadCount: nextUnreadCount
      };
      emitChange();
      return;
    }

    if (eventType === 'UPDATE' && raw) {
      if (parseDeletedForList(raw.deleted_for).includes(activeUserId)) {
        this.deleteMessage(squadId, raw.id);
        return;
      }

      let reactions = raw.reactions || {};
      if (typeof reactions === 'string') {
        try { reactions = JSON.parse(reactions); } catch (e) { reactions = {}; }
      }
      this.updateMessage(squadId, raw.id, {
        text: raw.text,
        reactions,
        replyTo: raw.reply_to || null,
        isPinned: Boolean(raw.is_pinned),
        isStarred: Boolean(raw.is_starred),
        readBy: Array.isArray(raw.read_by) ? raw.read_by : [],
        deliveredTo: Array.isArray(raw.delivered_to) ? raw.delivered_to : []
      });
      return;
    }

    if (eventType === 'DELETE' && oldRecord?.id) {
      this.deleteMessage(squadId, oldRecord.id);
    }
  },

  handleGlobalMessageDelta(payload, activeChatId = null) {
    return this.handleScopedMessageDelta(payload, activeChatId);
  },

  // Handle Realtime Delta: profiles table updates (online/offline status, last_seen_at, name, avatar)
  handleProfileDelta(payload) {
    const updated = payload?.new;
    if (!updated || !updated.id) return;

    let hasChanges = false;
    const nextChats = { ...storeChats };

    for (const [chatId, chat] of Object.entries(nextChats)) {
      if (!chat || !Array.isArray(chat.humans)) continue;
      const memberIndex = chat.humans.findIndex(
        (h) => h?.id === updated.id || h?.dbId === updated.id
      );

      if (memberIndex !== -1) {
        const existingHuman = chat.humans[memberIndex];
        const nextHuman = {
          ...existingHuman,
          name: updated.full_name || existingHuman.name,
          username: updated.username || existingHuman.username,
          avatar: updated.avatar_initials || existingHuman.avatar,
          avatarUrl: updated.avatar_url !== undefined ? updated.avatar_url : existingHuman.avatarUrl,
          online: Boolean(updated.is_online),
          lastSeenAt: updated.last_seen_at || existingHuman.lastSeenAt
        };

        const nextHumans = [...chat.humans];
        nextHumans[memberIndex] = nextHuman;

        nextChats[chatId] = {
          ...chat,
          humans: nextHumans
        };
        hasChanges = true;
      }
    }

    if (hasChanges) {
      storeChats = nextChats;
      emitChange();
    }
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};

// React hook for observing chatStore
export function useChatStore(selector) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (typeof selector !== 'function') {
      return chatStore.subscribe(() => setTick((t) => t + 1));
    }

    let currentSlice = selector(chatStore);
    return chatStore.subscribe(() => {
      try {
        const nextSlice = selector(chatStore);
        if (nextSlice !== currentSlice) {
          currentSlice = nextSlice;
          setTick((t) => t + 1);
        }
      } catch {
        setTick((t) => t + 1);
      }
    });
  }, [selector]);

  return chatStore;
}
