// Shared Chat & Calls Data Store for Synapse Squad Workspace
import { useState, useEffect } from 'react';

// Initial Clean Data (without unwanted preloaded logs/messages)
const INITIAL_CHATS = {
  'accident-detection': {
    id: 'accident-detection',
    title: 'Accident Detection Team',
    type: 'group',
    icon: 'e911_emergency',
    isWarning: true,
    description: 'Real-time edge ML telemetry processing & collision verdict architecture for commercial connected fleets.',
    createdBy: 'Sachin Varma',
    createdAt: 'Oct 12, 2026',
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: true, online: true, avatar: 'SV' },
      { id: 'h-priya', name: 'Priya Shah', role: 'Staff Product Manager', isSelf: false, isAdmin: false, online: true, avatar: 'PS' },
      { id: 'h-elena', name: 'Elena Rostova', role: 'Principal Infrastructure', isSelf: false, isAdmin: false, online: false, avatar: 'ER' },
      { id: 'h-marcus', name: 'Marcus Vance', role: 'Senior Embedded Eng', isSelf: false, isAdmin: false, online: true, avatar: 'MV' },
      { id: 'h-sarah', name: 'Sarah Chen', role: 'Lead QA Architect', isSelf: false, isAdmin: false, online: false, avatar: 'SC' }
    ],
    agents: [
      { id: 'a-techlead', name: 'Tech Lead Agent', role: 'Permanent Member · Systems', status: 'Idle', icon: 'terminal', permissions: 'GitHub MCP Write, Postgres Read' },
      { id: 'a-qa', name: 'QA Verification Agent', role: 'Permanent Member · Test Suites', status: 'Idle awaiting PR review', icon: 'flaky', permissions: 'Read-only Test Runner' },
      { id: 'a-dataarch', name: 'Data Architect', role: 'Temporary Specialist · Session #402', status: 'Idle', icon: 'schema', isSpecialist: true, permissions: 'Postgres MCP Read' }
    ],
    tools: [
      { id: 't-github', name: 'GitHub MCP Server', desc: 'Issues, PRs, Tree inspection', status: 'Active', icon: 'code_blocks' },
      { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Read-only Schema & EXPLAIN', status: 'Active', icon: 'database' }
    ],
    messages: []
  },
  'core-platform': {
    id: 'core-platform',
    title: 'Core Platform Squad',
    type: 'group',
    icon: 'dns',
    description: 'Core multi-tenant infrastructure, cluster scaling, and database migrations.',
    createdBy: 'Elena Rostova',
    createdAt: 'Aug 04, 2026',
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-elena', name: 'Elena Rostova', role: 'Lead Architect', isSelf: false, isAdmin: true, online: true, avatar: 'ER' },
      { id: 'h-vikram', name: 'Vikram Patel', role: 'DevOps Lead', isSelf: false, isAdmin: false, online: true, avatar: 'VP' },
      { id: 'h-david', name: 'David Kim', role: 'SRE Principal', isSelf: false, isAdmin: false, online: false, avatar: 'DK' }
    ],
    agents: [
      { id: 'a-infra', name: 'Infra Ops Agent', role: 'Kubernetes Cluster Coordinator', status: 'Online', icon: 'deployed_code', permissions: 'Kubernetes MCP' },
      { id: 'a-mig', name: 'Migration Agent', role: 'Tenant Data Isolation Runner', status: 'Idle', icon: 'sync', permissions: 'Postgres Admin' }
    ],
    tools: [
      { id: 't-k8s', name: 'Kubernetes MCP', desc: 'Pod autoscaling & node telemetry', status: 'Active', icon: 'hub' }
    ],
    messages: []
  },
  'frontend-arch': {
    id: 'frontend-arch',
    title: 'Frontend Architecture',
    type: 'group',
    icon: 'devices',
    description: 'Design system tokens, web performance benchmarks, and micro-frontend federation.',
    createdBy: 'Carlos Mendez',
    createdAt: 'Sep 19, 2026',
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-carlos', name: 'Carlos Mendez', role: 'Staff UI Architect', isSelf: false, isAdmin: true, online: true, avatar: 'CM' },
      { id: 'h-aisha', name: 'Aisha Noor', role: 'Design Technologist', isSelf: false, isAdmin: false, online: true, avatar: 'AN' }
    ],
    agents: [
      { id: 'a-token', name: 'Design Token Bot', role: 'Figma to Tailwind Synchronizer', status: 'Online', icon: 'palette', permissions: 'Figma MCP' }
    ],
    tools: [
      { id: 't-figma', name: 'Figma MCP Server', desc: 'Token extraction & asset sync', status: 'Active', icon: 'image' }
    ],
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
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: true, online: true, avatar: 'SV' },
      { id: 'h-rahul', name: 'Rahul Sharma', role: 'Staff AI Researcher', isSelf: false, isAdmin: true, online: true, avatar: 'RS' }
    ],
    agents: [
      { id: 'a-rahul-bot', name: 'Rahul Copilot', role: 'Personal Deliberation Assistant', status: 'Active', icon: 'smart_toy', permissions: 'Local Code Workspace' }
    ],
    tools: [
      { id: 't-code', name: 'Workspace Code MCP', desc: 'Repo diff & search', status: 'Active', icon: 'terminal' }
    ],
    messages: []
  },
  'security-room': {
    id: 'security-room',
    title: 'Security & Compliance Room',
    type: 'group',
    icon: 'lock',
    description: 'Zero-trust governance, SOC2 compliance audit logs, and credential rotation.',
    createdBy: 'Maya Lin',
    createdAt: 'Jun 10, 2026',
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-maya', name: 'Maya Lin', role: 'Chief Infosec Officer', isSelf: false, isAdmin: true, online: true, avatar: 'ML' },
      { id: 'h-wayne', name: 'Inspector Wayne', role: 'Lead Compliance Auditor', isSelf: false, isAdmin: false, online: false, avatar: 'IW' }
    ],
    agents: [
      { id: 'a-sentinel', name: 'Sentinel Agent', role: 'Zero-Trust Policy Enforcer', status: 'Guarding', icon: 'security', permissions: 'KMS Vault MCP' }
    ],
    tools: [
      { id: 't-vault', name: 'Vault KMS MCP', desc: 'Hardware security keys', status: 'Active', icon: 'key' }
    ],
    messages: []
  }
};

// Global consolidated call records (starts clean)
let globalCalls = [];

let storeChats = { ...INITIAL_CHATS };
let listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export const chatStore = {
  getChats() {
    return storeChats;
  },

  getChat(chatId) {
    return storeChats[chatId] || null;
  },

  getAllCalls() {
    return globalCalls;
  },

  // Add a message or event to a specific conversation
  addMessage(chatId, message) {
    if (!storeChats[chatId]) return;
    const newMsg = {
      id: message.id || `msg-${Date.now()}`,
      time: message.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...message
    };
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: [...storeChats[chatId].messages, newMsg]
    };
    emitChange();
    return newMsg;
  },

  // Update a message in chat (e.g. resolve decision, approve proposal)
  updateMessage(chatId, messageId, updates) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: storeChats[chatId].messages.map((m) => (m.id === messageId ? { ...m, ...updates } : m))
    };
    emitChange();
  },

  // Record a call event in both the specific conversation timeline AND global calls log
  recordCallEvent(chatId, { callType, direction, title, duration, participants, status = 'ended' }) {
    const chat = storeChats[chatId];
    if (!chat) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const callMsg = {
      id: `call-event-${Date.now()}`,
      type: 'call-event',
      callType, // 'voice' | 'video'
      direction, // 'incoming' | 'outgoing' | 'missed'
      title: title || (callType === 'video' ? 'Group video call' : 'Group voice call'),
      time: timeStr,
      duration: duration || '1 min',
      participantCount: participants ? participants.length : chat.humans.length,
      participants: participants || chat.humans.map((h) => h.name),
      status // 'ended' | 'missed' | 'active'
    };

    // Add to chat messages
    this.addMessage(chatId, callMsg);

    // Add to global calls
    const newGlobalCall = {
      id: `call-global-${Date.now()}`,
      chatId,
      contactName: chat.title,
      contactAvatar: chat.type === 'direct' ? chat.humans.find((h) => !h.isSelf)?.avatar || 'RS' : 'AD',
      type: callType,
      direction,
      status,
      time: `Today · ${timeStr}`,
      duration: duration || '1 min',
      participantCount: callMsg.participantCount
    };
    globalCalls = [newGlobalCall, ...globalCalls];
    emitChange();
  },

  // Add human member to group
  addHumanMember(chatId, member) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: [...storeChats[chatId].humans, member]
    };
    emitChange();
  },

  // Remove member from group
  removeHumanMember(chatId, memberId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: storeChats[chatId].humans.filter((h) => h.id !== memberId)
    };
    emitChange();
  },

  // Toggle admin role
  toggleAdminRole(chatId, memberId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: storeChats[chatId].humans.map((h) => (h.id === memberId ? { ...h, isAdmin: !h.isAdmin } : h))
    };
    emitChange();
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};

// React hook for observing chatStore
export function useChatStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    return chatStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  return chatStore;
}
