// Shared Chat & Calls Data Store for Synapse Squad Workspace
// Features background multi-agent orchestration, permanent agent pools, and temporary specialists
import { useState, useEffect } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from './agentRegistry';
import { apiService } from './apiService';

// Seeded Template Squads (Zero hardcoded mock messages; messages are loaded dynamically from backend)
const INITIAL_CHATS = {
  'accident-detection': {
    id: 'accident-detection',
    title: 'Accident Detection Team',
    type: 'group',
    icon: 'e911_emergency',
    isWarning: true,
    description: 'Real-time edge ML telemetry processing & collision verdict architecture for commercial connected fleets.',
    tags: ['Telematics', 'Edge-ML', 'High-Priority'],
    createdBy: 'Sachin Varma',
    createdAt: 'Oct 12, 2026',
    ownerId: 'c1111111-1111-1111-1111-111111111111',
    governance: {
      membersCanInvite: true,
      adminOnlyMessaging: false,
      requireAdminApprovalForTasks: true,
      aiRecordingConsentRequired: true,
      allowMemberAgentInvoking: true
    },
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isOwner: true, isAdmin: true, online: true, avatar: 'SV' },
      { id: 'c2222222-2222-2222-2222-222222222222', dbId: 'c2222222-2222-2222-2222-222222222222', name: 'Aman Sharma', role: 'Staff Systems Eng', isSelf: false, isOwner: false, isAdmin: true, online: true, avatar: 'AS' },
      { id: 'c3333333-3333-3333-3333-333333333333', dbId: 'c3333333-3333-3333-3333-333333333333', name: 'Rahul Sharma', role: 'Staff AI Researcher', isSelf: false, isOwner: false, isAdmin: false, online: true, avatar: 'RS' },
      { id: 'c4444444-4444-4444-4444-444444444444', dbId: 'c4444444-4444-4444-4444-444444444444', name: 'Priya Shah', role: 'Staff Product Manager', isSelf: false, isOwner: false, isAdmin: false, online: true, avatar: 'PS' },
      { id: 'c5555555-5555-5555-5555-555555555555', dbId: 'c5555555-5555-5555-5555-555555555555', name: 'Neha Kapoor', role: 'Staff Systems Architect', isSelf: false, isOwner: false, isAdmin: false, online: true, avatar: 'NK' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['backend-eng', 'qa-agent', 'product-mgr', 'security-agent'],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-github', name: 'GitHub MCP Server', desc: 'Issues, PRs, Tree inspection', status: 'Connected', icon: 'code_blocks' },
      { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Read-only Schema & EXPLAIN', status: 'Connected', icon: 'database' },
      { id: 't-notion', name: 'Notion MCP', desc: 'Architecture specs & RFCs', status: 'Connected', icon: 'description' }
    ],
    activities: [],
    messages: []
  },
  'product-launch': {
    id: 'product-launch',
    title: 'Product Launch Squad',
    type: 'group',
    icon: 'rocket_launch',
    isWarning: false,
    description: 'Q4 GA release coordination, enterprise self-serve tier, and competitive positioning.',
    createdBy: 'Priya Shah',
    createdAt: 'Sep 28, 2026',
    ownerId: 'c4444444-4444-4444-4444-444444444444',
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'c4444444-4444-4444-4444-444444444444', dbId: 'c4444444-4444-4444-4444-444444444444', name: 'Priya Shah', role: 'Staff Product Manager', isSelf: false, isAdmin: true, online: true, avatar: 'PS' },
      { id: 'h-carlos', dbId: null, name: 'Carlos Mendez', role: 'Staff UI Architect', isSelf: false, isAdmin: false, online: true, avatar: 'CM' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['product-mgr', 'research-agent', 'content-strat'],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-notion', name: 'Notion MCP', desc: 'PRDs, Launch briefs & GTM plans', status: 'Connected', icon: 'description' },
      { id: 't-github', name: 'GitHub MCP', desc: 'Milestones & Release tags', status: 'Connected', icon: 'code_blocks' }
    ],
    activities: [],
    messages: []
  },
  'core-platform': {
    id: 'core-platform',
    title: 'Core Platform Squad',
    type: 'group',
    icon: 'dns',
    isWarning: false,
    description: 'Core multi-tenant infrastructure, cluster scaling, and database migrations.',
    createdBy: 'Elena Rostova',
    createdAt: 'Aug 04, 2026',
    ownerId: 'h-elena',
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-elena', dbId: null, name: 'Elena Rostova', role: 'Lead Architect', isSelf: false, isAdmin: true, online: true, avatar: 'ER' },
      { id: 'h-vikram', dbId: null, name: 'Vikram Patel', role: 'DevOps Lead', isSelf: false, isAdmin: false, online: true, avatar: 'VP' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['backend-eng', 'frontend-eng', 'qa-agent'],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-k8s', name: 'Kubernetes MCP', desc: 'Pod autoscaling & node telemetry', status: 'Connected', icon: 'hub' },
      { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Query plans and index health', status: 'Connected', icon: 'database' }
    ],
    activities: [],
    messages: []
  },
  'security-room': {
    id: 'security-room',
    title: 'Security & Compliance Room',
    type: 'group',
    icon: 'lock',
    isWarning: false,
    description: 'Zero-trust governance, SOC2 compliance audit logs, and credential rotation.',
    createdBy: 'Maya Lin',
    createdAt: 'Jun 10, 2026',
    ownerId: 'h-maya',
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-maya', dbId: null, name: 'Maya Lin', role: 'Chief Infosec Officer', isSelf: false, isAdmin: true, online: true, avatar: 'ML' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['security-agent', 'compliance-agent'],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-vault', name: 'Vault KMS MCP', desc: 'Hardware security keys', status: 'Connected', icon: 'key' },
      { id: 't-audit', name: 'Audit Vault MCP', desc: 'Immutable compliance trail', status: 'Connected', icon: 'verified' }
    ],
    activities: [],
    messages: []
  },
  'frontend-arch': {
    id: 'frontend-arch',
    title: 'Frontend Architecture',
    type: 'group',
    icon: 'devices',
    isWarning: false,
    description: 'Design system tokens, web performance benchmarks, and micro-frontend federation.',
    createdBy: 'Carlos Mendez',
    createdAt: 'Sep 19, 2026',
    ownerId: 'h-carlos',
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-carlos', dbId: null, name: 'Carlos Mendez', role: 'Staff UI Architect', isSelf: false, isAdmin: true, online: true, avatar: 'CM' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['ux-designer', 'design-systems'],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-figma', name: 'Figma MCP Server', desc: 'Token extraction & asset sync', status: 'Connected', icon: 'palette' }
    ],
    activities: [],
    messages: []
  },
  'rahul-ai': {
    id: 'rahul-ai',
    title: 'Rahul Sharma',
    type: 'direct',
    icon: 'account_circle',
    online: true,
    description: 'Direct message channel with Rahul Sharma (Staff AI Systems Researcher).',
    createdBy: 'Direct conversation',
    createdAt: 'Jul 15, 2026',
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, online: true, avatar: 'SV' },
      { id: 'c3333333-3333-3333-3333-333333333333', dbId: 'c3333333-3333-3333-3333-333333333333', name: 'Rahul Sharma', role: 'Staff AI Researcher', isSelf: false, online: true, avatar: 'RS' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: [],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-code', name: 'Workspace Code MCP', desc: 'Repo diff & search', status: 'Connected', icon: 'terminal' }
    ],
    activities: [],
    messages: []
  },
  'neha-direct': {
    id: 'neha-direct',
    title: 'Neha Kapoor',
    type: 'direct',
    icon: 'account_circle',
    online: true,
    description: 'Direct message channel with Neha Kapoor (Staff Systems Architect).',
    createdBy: 'Direct conversation',
    createdAt: 'Jul 20, 2026',
    humans: [
      { id: 'c1111111-1111-1111-1111-111111111111', dbId: 'c1111111-1111-1111-1111-111111111111', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, online: true, avatar: 'SV' },
      { id: 'c5555555-5555-5555-5555-555555555555', dbId: 'c5555555-5555-5555-5555-555555555555', name: 'Neha Kapoor', role: 'Staff Systems Architect', isSelf: false, online: true, avatar: 'NK' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: [],
    temporaryAgents: [],
    connectedTools: [
      { id: 't-code', name: 'Workspace Code MCP', desc: 'Repo diff & search', status: 'Connected', icon: 'terminal' }
    ],
    activities: [],
    messages: []
  }
};

// Global consolidated call records
let globalCalls = [];

// Helper to hydrate chat with derived agents array
function hydrateChat(chat) {
  if (!chat) return null;
  const permanentAgents = (chat.permanentAgentIds || []).map((id) => {
    const base = ALL_AGENTS[id] || { id, name: id, role: 'Autonomous Agent', icon: 'smart_toy', status: 'Available' };
    return { ...base, isPermanent: true };
  });
  const tempAgents = (chat.temporaryAgents || []).map((t) => {
    const base = ALL_AGENTS[t.id] || { id: t.id, name: t.name || t.id, role: t.role || 'Specialist', icon: 'schema', status: 'Working' };
    return { ...base, ...t, isSpecialist: true, isTemporary: true };
  });
  const governance = chat.type === 'direct' ? null : (chat.governance || {
    membersCanInvite: true,
    adminOnlyMessaging: false,
    requireAdminApprovalForTasks: true,
    aiRecordingConsentRequired: true,
    allowMemberAgentInvoking: true
  });
  const humans = (chat.humans || []).map((h) => ({
    ...h,
    isSelf: h.id === activeUserId || h.dbId === activeUserId
  }));
  return {
    ...chat,
    governance,
    humans,
    agents: [...permanentAgents, ...tempAgents]
  };
}

const STORAGE_KEY = 'synapse_squad_chats_v2';

function getInitialActiveUserId() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('synapse_auth_session_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.user?.id) return parsed.user.id;
    }
  } catch (e) {
    console.warn('Could not read user id for chatStore:', e);
  }
  return null;
}

// Cleanly initialize store, ensuring no obsolete mock messages leak
function loadInitialChats() {
  if (typeof window === 'undefined') return { ...INITIAL_CHATS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        // Strip legacy mock messages if any exist
        for (const chat of Object.values(parsed)) {
          if (chat && Array.isArray(chat.messages)) {
            chat.messages = chat.messages.filter(
              (m) => m && !m.id?.startsWith('msg-1') && !m.id?.startsWith('msg-2') && !m.id?.startsWith('msg-3') && !m.id?.startsWith('msg-4') && !m.id?.startsWith('msg-5') && !m.id?.startsWith('msg-6') && !m.id?.startsWith('msg-pl-') && !m.id?.startsWith('msg-sec-') && !m.id?.startsWith('msg-fa-') && !m.id?.startsWith('msg-cp-') && !m.id?.startsWith('msg-rh-') && !m.id?.startsWith('msg-nk-')
            );
          }
        }
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Could not hydrate chats from localStorage:', e);
  }
  return { ...INITIAL_CHATS };
}

let activeUserId = getInitialActiveUserId();
let customActiveUser = null;
let storeChats = loadInitialChats();
let listeners = new Set();

function emitChange() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storeChats));
    } catch (e) {
      console.warn('Could not persist chats to localStorage:', e);
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

export const chatStore = {
  // Return user-scoped squads and direct messages
  getChats(userId = activeUserId) {
    if (!userId) return {};
    const result = {};
    for (const [id, chat] of Object.entries(storeChats)) {
      if (chat.type === 'direct') {
        // Direct messages are strictly private to participants
        const isParticipant = (chat.humans || []).some((h) => h.id === userId || h.dbId === userId);
        if (isParticipant) {
          result[id] = hydrateChat(chat);
        }
        continue;
      }

      // Group squads: visible only if user is member or creator/owner
      const isMember = (chat.humans || []).some((h) => h.id === userId || h.dbId === userId) || chat.ownerId === userId;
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
        const isMember = (chat.humans || []).some((h) => h.id === userId || h.dbId === userId) || chat.ownerId === userId;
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

      if (dbSquads && dbSquads.length > 0) {
        for (const s of dbSquads) {
          // Fetch messages for this squad from backend
          const { data: dbMsgs } = await apiService.messages.getMessages(s.id, userId);

          const existingSquad = storeChats[s.id] || {};
          storeChats[s.id] = {
            id: s.id,
            title: s.title,
            type: s.type || 'group',
            icon: s.icon || 'hub',
            isWarning: Boolean(s.is_warning),
            description: s.description || '',
            tags: s.tags || [],
            ownerId: s.ownerId,
            governance: s.governance || existingSquad.governance || {
              membersCanInvite: true,
              adminOnlyMessaging: false,
              requireAdminApprovalForTasks: true,
              aiRecordingConsentRequired: true,
              allowMemberAgentInvoking: true
            },
            humans: s.humans || existingSquad.humans || [],
            router: existingSquad.router || {
              id: 'workspace-router',
              name: 'Workspace Router',
              role: 'Background orchestration',
              status: 'Active'
            },
            permanentAgentIds: s.permanentAgentIds || existingSquad.permanentAgentIds || ['backend-eng', 'qa-agent'],
            temporaryAgents: existingSquad.temporaryAgents || [],
            connectedTools: existingSquad.connectedTools || [
              { id: 't-github', name: 'GitHub MCP Server', desc: 'Issues, PRs, Tree inspection', status: 'Connected', icon: 'code_blocks' },
              { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Read-only Schema & EXPLAIN', status: 'Connected', icon: 'database' }
            ],
            activities: existingSquad.activities || [],
            messages: dbMsgs || []
          };
        }
        emitChange();
      }
    } catch (err) {
      console.warn('loadSquadsFromSupabase exception:', err);
    }
  },

  // Set messages for a squad (Deduplicating by ID)
  setSquadMessages(chatId, newMessages = []) {
    if (!storeChats[chatId]) return;
    const seen = new Set();
    const unique = [];
    for (const m of newMessages) {
      if (m && m.id && !seen.has(m.id)) {
        seen.add(m.id);
        unique.push(m);
      }
    }
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: unique
    };
    emitChange();
  },

  // Join a squad as a Member
  async joinSquad(chatId, user = null) {
    const currentUser = user || this.getActiveUser();
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    const alreadyMember = (chat.humans || []).some((h) => h.id === currentUser.id || h.id === currentUser.dbId);
    if (!alreadyMember) {
      const newMember = {
        id: currentUser.id,
        dbId: currentUser.dbId || currentUser.id,
        name: currentUser.name,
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

  // Add message or event to chat (With duplicate prevention)
  addMessage(chatId, message) {
    if (!storeChats[chatId]) return null;
    const newMsg = {
      id: message.id || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      time: message.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...message
    };

    const currentMessages = storeChats[chatId].messages || [];
    const exists = currentMessages.some((m) => m.id === newMsg.id);
    if (exists) return newMsg;

    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: [...currentMessages, newMsg]
    };
    emitChange();

    return newMsg;
  },

  // Update a message
  updateMessage(chatId, messageId, updates) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).map((m) => (m.id === messageId ? { ...m, ...updates } : m))
    };
    emitChange();
  },

  // Delete a message
  deleteMessage(chatId, messageId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).filter((m) => m.id !== messageId)
    };
    emitChange();
  },

  // Toggle emoji reaction on a message
  toggleReaction(chatId, messageId, emoji, userName) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: (storeChats[chatId].messages || []).map((m) => {
        if (m.id !== messageId) return m;
        const reactions = { ...(m.reactions || {}) };
        const users = reactions[emoji] ? [...reactions[emoji]] : [];
        if (users.includes(userName)) {
          const filtered = users.filter((u) => u !== userName);
          if (filtered.length > 0) {
            reactions[emoji] = filtered;
          } else {
            delete reactions[emoji];
          }
        } else {
          reactions[emoji] = [...users, userName];
        }
        return { ...m, reactions };
      })
    };
    emitChange();
  },

  // Toggle pin chat to top of the list
  togglePinChat(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isPinned: !storeChats[chatId].isPinned
    };
    emitChange();
    return storeChats[chatId].isPinned;
  },

  // Mute notifications (duration: '8 hours' | '1 week' | 'Always' | false)
  muteChat(chatId, duration) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isMuted: duration
    };
    emitChange();
    return duration;
  },

  // Toggle marked as unread
  toggleUnreadChat(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isUnread: !storeChats[chatId].isUnread
    };
    emitChange();
    return storeChats[chatId].isUnread;
  },

  // Toggle favourite
  toggleFavouriteChat(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isFavourite: !storeChats[chatId].isFavourite
    };
    emitChange();
    return storeChats[chatId].isFavourite;
  },

  // Archive / Unarchive chat
  toggleArchiveChat(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      isArchived: !storeChats[chatId].isArchived
    };
    emitChange();
    return storeChats[chatId].isArchived;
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

  // Clear messages from chat
  clearChat(chatId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: []
    };
    emitChange();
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

  // Update the permanent agent pool for a group/workspace
  updatePermanentPool(chatId, newAgentIds) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: newAgentIds
    };
    emitChange();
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

  // Record an orchestration activity for the observability drawer (Zero fake chat message fabrication)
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
  },

  setActiveUserId(userId) {
    activeUserId = userId;
    emitChange();
  },

  setActiveUser(userId, customUser = null) {
    activeUserId = userId;
    if (customUser) {
      customActiveUser = customUser;
    }
    emitChange();
  },

  getActiveUser() {
    if (customActiveUser && customActiveUser.id === activeUserId) {
      return customActiveUser;
    }
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('synapse_auth_session_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.user) return parsed.user;
        }
      } catch {}
    }
    if (activeUserId === 'c2222222-2222-2222-2222-222222222222') {
      return {
        id: activeUserId,
        dbId: activeUserId,
        name: 'Aman Sharma',
        role: 'Staff Systems Eng',
        avatar: 'AS',
        isAdmin: true,
        isOwner: false
      };
    }
    if (activeUserId === 'c3333333-3333-3333-3333-333333333333') {
      return {
        id: activeUserId,
        dbId: activeUserId,
        name: 'Rahul Sharma',
        role: 'Staff AI Researcher',
        avatar: 'RS',
        isAdmin: false,
        isOwner: false
      };
    }
    if (activeUserId === 'c1111111-1111-1111-1111-111111111111') {
      return {
        id: activeUserId,
        dbId: activeUserId,
        name: 'Sachin Varma',
        role: 'Staff Eng · Systems',
        avatar: 'SV',
        isAdmin: true,
        isOwner: true
      };
    }
    return {
      id: activeUserId || 'user',
      name: 'Team Member',
      role: 'Software Engineer',
      avatar: 'TM',
      isAdmin: false,
      isOwner: false
    };
  },

  resetUser() {
    activeUserId = null;
    customActiveUser = null;
    emitChange();
  },

  // Create a brand new Squad (Persisted to Supabase via apiService)
  createSquad({ title, description, icon = 'hub', tags = [], permanentAgentIds = ['backend-eng', 'qa-agent'], governance = {} }, creator = null) {
    const user = creator || this.getActiveUser();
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
      description: description || 'Collaborative engineering squad with autonomous AI agents.',
      tags: tags.length > 0 ? tags : ['General', 'Engineering'],
      createdBy: user.name,
      createdAt: 'Just now',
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
        role: 'Background orchestration',
        status: 'Active'
      },
      permanentAgentIds: permanentAgentIds.length > 0 ? permanentAgentIds : ['backend-eng', 'qa-agent'],
      temporaryAgents: [],
      connectedTools: [
        { id: 't-github', name: 'GitHub MCP Server', desc: 'Issues, PRs, Tree inspection', status: 'Connected', icon: 'code_blocks' },
        { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Read-only Schema & EXPLAIN', status: 'Connected', icon: 'database' }
      ],
      activities: [],
      messages: []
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

  // Get current user's role in a specific squad: 'owner' | 'admin' | 'member' | null
  getUserRole(chatId, userId = activeUserId) {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct' || !chat.humans) return null;
    if (chat.ownerId === userId) return 'owner';
    const member = chat.humans.find((h) => h.id === userId || h.dbId === userId);
    if (member?.isOwner || chat.createdBy === member?.name) return 'owner';
    if (member?.isAdmin) return 'admin';
    return member?.role === 'owner' ? 'owner' : member?.role === 'admin' ? 'admin' : 'member';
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
      humans: (chat.humans || []).map((h) => ({
        ...h,
        isOwner: h.id === targetUserId,
        isAdmin: h.id === targetUserId ? true : h.isAdmin
      }))
    };
    emitChange();
  },

  // Member management (Squad groups only)
  addHumanMember(chatId, member) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: [...storeChats[chatId].humans, member]
    };
    emitChange();
  },

  // Remove member from group (Squad groups only)
  removeHumanMember(chatId, memberId) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: storeChats[chatId].humans.filter((h) => h.id !== memberId)
    };
    emitChange();
  },

  // Toggle member admin privileges
  toggleMemberAdmin(chatId, memberId) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: storeChats[chatId].humans.map((h) =>
        h.id === memberId ? { ...h, isAdmin: !h.isAdmin } : h
      )
    };
    emitChange();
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
