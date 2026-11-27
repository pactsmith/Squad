// Synapse Agent Registry & Identity Mapping
// Provides consistent visual identity, colors, roles, and metadata for background orchestration

export const AGENT_PALETTES = {
  'workspace-router': {
    accentColor: '#475569', // Slate 600
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#F1F5F9',
    avatarText: '#1E293B',
    nameColor: '#1E293B',
    badgeBg: '#F4F2EC',
    badgeText: '#475569',
    badgeBorder: '#E0DED4',
    dotColor: '#64748B',
    label: 'ROUTER'
  },
  'backend-eng': {
    accentColor: '#3730A3', // Indigo 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#EEF2FF',
    avatarText: '#3730A3',
    nameColor: '#312E81',
    badgeBg: '#F4F2EC',
    badgeText: '#3730A3',
    badgeBorder: '#E0DED4',
    dotColor: '#4338CA',
    label: 'SELECTED'
  },
  'tech-lead': {
    accentColor: '#3730A3', // Indigo 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#EEF2FF',
    avatarText: '#3730A3',
    nameColor: '#312E81',
    badgeBg: '#F4F2EC',
    badgeText: '#3730A3',
    badgeBorder: '#E0DED4',
    dotColor: '#4338CA',
    label: 'SELECTED'
  },
  'qa-agent': {
    accentColor: '#065F46', // Emerald 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#ECFDF5',
    avatarText: '#065F46',
    nameColor: '#064E3B',
    badgeBg: '#F4F2EC',
    badgeText: '#065F46',
    badgeBorder: '#E0DED4',
    dotColor: '#059669',
    label: 'SELECTED'
  },
  'product-mgr': {
    accentColor: '#92400E', // Amber 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FEF3C7',
    avatarText: '#92400E',
    nameColor: '#78350F',
    badgeBg: '#F4F2EC',
    badgeText: '#92400E',
    badgeBorder: '#E0DED4',
    dotColor: '#D97706',
    label: 'SELECTED'
  },
  'security-agent': {
    accentColor: '#9F1239', // Rose 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FFE4E6',
    avatarText: '#9F1239',
    nameColor: '#881337',
    badgeBg: '#F4F2EC',
    badgeText: '#9F1239',
    badgeBorder: '#E0DED4',
    dotColor: '#E11D48',
    label: 'SELECTED'
  },
  'database-arch': {
    accentColor: '#115E59', // Teal 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#CCFBF1',
    avatarText: '#115E59',
    nameColor: '#134E4A',
    badgeBg: '#F4F2EC',
    badgeText: '#115E59',
    badgeBorder: '#E0DED4',
    dotColor: '#0D9488',
    label: 'SPECIALIST'
  },
  'performance-analyst': {
    accentColor: '#5B21B6', // Violet 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#EDE9FE',
    avatarText: '#5B21B6',
    nameColor: '#4C1D95',
    badgeBg: '#F4F2EC',
    badgeText: '#5B21B6',
    badgeBorder: '#E0DED4',
    dotColor: '#7C3AED',
    label: 'SPECIALIST'
  },
  'research-agent': {
    accentColor: '#075985', // Sky 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#E0F2FE',
    avatarText: '#075985',
    nameColor: '#0C4A6E',
    badgeBg: '#F4F2EC',
    badgeText: '#075985',
    badgeBorder: '#E0DED4',
    dotColor: '#0284C7',
    label: 'SELECTED'
  },
  'content-strat': {
    accentColor: '#9A3412', // Orange 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FFEDD5',
    avatarText: '#9A3412',
    nameColor: '#7C2D12',
    badgeBg: '#F4F2EC',
    badgeText: '#9A3412',
    badgeBorder: '#E0DED4',
    dotColor: '#EA580C',
    label: 'SELECTED'
  },
  'market-analyst': {
    accentColor: '#854D0E', // Yellow-Amber 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FEF9C3',
    avatarText: '#854D0E',
    nameColor: '#713F12',
    badgeBg: '#F4F2EC',
    badgeText: '#854D0E',
    badgeBorder: '#E0DED4',
    dotColor: '#CA8A04',
    label: 'SPECIALIST'
  },
  'frontend-eng': {
    accentColor: '#155E75', // Cyan 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#CFFAFE',
    avatarText: '#155E75',
    nameColor: '#164E63',
    badgeBg: '#F4F2EC',
    badgeText: '#155E75',
    badgeBorder: '#E0DED4',
    dotColor: '#0891B2',
    label: 'SELECTED'
  },
  'ux-designer': {
    accentColor: '#86198F', // Fuchsia 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FAE8FF',
    avatarText: '#86198F',
    nameColor: '#701A75',
    badgeBg: '#F4F2EC',
    badgeText: '#86198F',
    badgeBorder: '#E0DED4',
    dotColor: '#C026D3',
    label: 'SELECTED'
  },
  'design-systems': {
    accentColor: '#1E40AF', // Blue 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#DBEAFE',
    avatarText: '#1E40AF',
    nameColor: '#172554',
    badgeBg: '#F4F2EC',
    badgeText: '#1E40AF',
    badgeBorder: '#E0DED4',
    dotColor: '#2563EB',
    label: 'SELECTED'
  },
  'a11y-spec': {
    accentColor: '#3F6212', // Lime 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#ECFCCB',
    avatarText: '#3F6212',
    nameColor: '#365314',
    badgeBg: '#F4F2EC',
    badgeText: '#3F6212',
    badgeBorder: '#E0DED4',
    dotColor: '#65A30D',
    label: 'SPECIALIST'
  },
  'compliance-agent': {
    accentColor: '#44403C', // Stone 700
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#E7E5E4',
    avatarText: '#292524',
    nameColor: '#1C1917',
    badgeBg: '#F4F2EC',
    badgeText: '#44403C',
    badgeBorder: '#E0DED4',
    dotColor: '#57534E',
    label: 'SELECTED'
  },
  'vuln-researcher': {
    accentColor: '#991B1B', // Red 800
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FEE2E2',
    avatarText: '#991B1B',
    nameColor: '#7F1D1D',
    badgeBg: '#F4F2EC',
    badgeText: '#991B1B',
    badgeBorder: '#E0DED4',
    dotColor: '#DC2626',
    label: 'SPECIALIST'
  },
  'data-analyst': {
    accentColor: '#065F46',
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#ECFDF5',
    avatarText: '#065F46',
    nameColor: '#064E3B',
    badgeBg: '#F4F2EC',
    badgeText: '#065F46',
    badgeBorder: '#E0DED4',
    dotColor: '#059669',
    label: 'SELECTED'
  },
  'devops-agent': {
    accentColor: '#3730A3',
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#EEF2FF',
    avatarText: '#3730A3',
    nameColor: '#312E81',
    badgeBg: '#F4F2EC',
    badgeText: '#3730A3',
    badgeBorder: '#E0DED4',
    dotColor: '#4338CA',
    label: 'SELECTED'
  },
  'ux-researcher': {
    accentColor: '#86198F',
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FAE8FF',
    avatarText: '#86198F',
    nameColor: '#701A75',
    badgeBg: '#F4F2EC',
    badgeText: '#86198F',
    badgeBorder: '#E0DED4',
    dotColor: '#C026D3',
    label: 'SELECTED'
  }
};

// Global Master Agent Display Templates (Read-only UI metadata; execution backend not connected)
export const ALL_AGENTS = {
  'workspace-router': {
    id: 'workspace-router',
    name: 'Workspace Router',
    role: 'Background orchestration template',
    type: 'router',
    status: 'Template',
    icon: 'hub',
    description: 'Display template for an orchestration router that coordinates agent responses once connected.'
  },
  'backend-eng': {
    id: 'backend-eng',
    name: 'Backend Engineer',
    role: 'API & backend systems architecture',
    type: 'permanent',
    status: 'Template',
    icon: 'terminal',
    description: 'Display template for designing REST/gRPC endpoints, microservice communication, and business logic pipelines.'
  },
  'tech-lead': {
    id: 'tech-lead',
    name: 'Tech Lead',
    role: 'Architecture, PR reviews, production outages & backend reliability',
    type: 'permanent',
    status: 'Template',
    icon: 'architecture',
    description: 'Display template for architecture guidance, incident triage, and backend reliability.'
  },
  'qa-agent': {
    id: 'qa-agent',
    name: 'QA Agent',
    role: 'Testing, verification & edge cases',
    type: 'permanent',
    status: 'Template',
    icon: 'flaky',
    description: 'Display template for validating code logic, inspecting error boundaries, and running regression checks.'
  },
  'product-mgr': {
    id: 'product-mgr',
    name: 'Product Manager',
    role: 'Product scope, user stories & metrics',
    type: 'permanent',
    status: 'Template',
    icon: 'inventory_2',
    description: 'Display template for synthesizing requirements, acceptance criteria, and delivery milestones.'
  },
  'security-agent': {
    id: 'security-agent',
    name: 'Security Agent',
    role: 'Access policies & credential governance',
    type: 'permanent',
    status: 'Template',
    icon: 'security',
    description: 'Display template for reviewing communication security, access boundaries, and vulnerability mitigations.'
  },
  'database-arch': {
    id: 'database-arch',
    name: 'Database Architect',
    role: 'Database design & query optimization',
    type: 'temporary',
    status: 'Template',
    icon: 'schema',
    description: 'Display template for schema migrations, indexing strategies, partitioning, and query plans.'
  },
  'performance-analyst': {
    id: 'performance-analyst',
    name: 'Performance Analyst',
    role: 'System performance & latency analysis',
    type: 'temporary',
    status: 'Template',
    icon: 'speed',
    description: 'Display template for profiling latency bottlenecks and memory usage.'
  },
  'research-agent': {
    id: 'research-agent',
    name: 'Research Agent',
    role: 'Technical synthesis & documentation research',
    type: 'permanent',
    status: 'Template',
    icon: 'travel_explore',
    description: 'Display template for benchmarking public implementations and compiling research briefs.'
  },
  'content-strat': {
    id: 'content-strat',
    name: 'Content Strategist',
    role: 'Messaging, developer docs & narrative',
    type: 'permanent',
    status: 'Template',
    icon: 'article',
    description: 'Display template for structuring release communications, technical writing, and API guides.'
  },
  'market-analyst': {
    id: 'market-analyst',
    name: 'Market Analyst',
    role: 'Competitive positioning & pricing models',
    type: 'temporary',
    status: 'Template',
    icon: 'monitoring',
    description: 'Display template for analyzing positioning and monetization tiers.'
  },
  'frontend-eng': {
    id: 'frontend-eng',
    name: 'Frontend Engineer',
    role: 'UI rendering, state & client performance',
    type: 'permanent',
    status: 'Template',
    icon: 'devices',
    description: 'Display template for building responsive components, client state flows, and Web Vitals.'
  },
  'ux-designer': {
    id: 'ux-designer',
    name: 'UX Designer',
    role: 'User flows, ergonomics & interaction design',
    type: 'permanent',
    status: 'Template',
    icon: 'design_services',
    description: 'Display template for information architecture, wireframes, and progressive disclosure flows.'
  },
  'design-systems': {
    id: 'design-systems',
    name: 'Design Systems Agent',
    role: 'Tokens, component parity & design tokens',
    type: 'permanent',
    status: 'Template',
    icon: 'palette',
    description: 'Display template for maintaining color tokens, typography scales, spacing units, and components.'
  },
  'a11y-spec': {
    id: 'a11y-spec',
    name: 'Accessibility Specialist',
    role: 'WCAG compliance, screen readers & focus states',
    type: 'temporary',
    status: 'Template',
    icon: 'accessibility_new',
    description: 'Display template for auditing contrast ratios, ARIA landmarks, and keyboard navigation.'
  },
  'compliance-agent': {
    id: 'compliance-agent',
    name: 'Compliance Agent',
    role: 'Compliance, audit logs & data residency',
    type: 'permanent',
    status: 'Template',
    icon: 'policy',
    description: 'Display template for reviewing compliance checklists, PII masking rules, and tenant isolation.'
  },
  'vuln-researcher': {
    id: 'vuln-researcher',
    name: 'Vulnerability Researcher',
    role: 'CVE surface & dependency review',
    type: 'temporary',
    status: 'Template',
    icon: 'bug_report',
    description: 'Display template for checking dependency trees and security advisories.'
  },
  'data-analyst': {
    id: 'data-analyst',
    name: 'Data Analyst',
    role: 'Metrics, BI dashboards & retention',
    type: 'permanent',
    status: 'Template',
    icon: 'analytics',
    description: 'Display template for constructing telemetry metrics and validating analytical models.'
  },
  'devops-agent': {
    id: 'devops-agent',
    name: 'DevOps Agent',
    role: 'CI/CD pipelines, containers & clusters',
    type: 'permanent',
    status: 'Template',
    icon: 'cloud_sync',
    description: 'Display template for managing manifests, build optimizations, and deployments.'
  },
  'ux-researcher': {
    id: 'ux-researcher',
    name: 'UX Researcher',
    role: 'Usability feedback & qualitative analysis',
    type: 'permanent',
    status: 'Template',
    icon: 'psychology',
    description: 'Display template for synthesizing qualitative user feedback and usability audits.'
  }
};

/**
 * Returns the stable visual identity / color palette for an agent.
 * Ensures consistent accent color across messages, agent cards, activity events, and drawers.
 */
const DARK_PLUM_AGENT_OVERRIDE = {
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  bgTint: '#2b202e',
  nameColor: '#f5ebe0',
  badgeBg: 'rgba(255, 255, 255, 0.08)',
  badgeText: '#bbaabf',
  badgeBorder: 'rgba(255, 255, 255, 0.1)',
  avatarBg: 'rgba(165, 148, 253, 0.14)',
  avatarText: '#a594fd',
  accentColor: '#a594fd'
};

export function getAgentVisualIdentity(agentId, fallbackType = 'permanent') {
  if (AGENT_PALETTES[agentId]) {
    const base = AGENT_PALETTES[agentId];
    return {
      ...base,
      ...DARK_PLUM_AGENT_OVERRIDE,
      dotColor: base.dotColor || '#a594fd',
      icon: ALL_AGENTS[agentId]?.icon || 'smart_toy',
      name: ALL_AGENTS[agentId]?.name || agentId
    };
  }

  // Fallback defaults if an unknown ID is passed
  if (fallbackType === 'router' || agentId === 'workspace-router') {
    return {
      ...AGENT_PALETTES['workspace-router'],
      ...DARK_PLUM_AGENT_OVERRIDE,
      icon: 'hub',
      name: 'Workspace Router'
    };
  }

  if (fallbackType === 'temporary') {
    return {
      ...AGENT_PALETTES['database-arch'],
      ...DARK_PLUM_AGENT_OVERRIDE,
      label: 'SPECIALIST',
      icon: 'schema',
      name: agentId
    };
  }

  return {
    ...AGENT_PALETTES['workspace-router'],
    ...DARK_PLUM_AGENT_OVERRIDE,
    label: 'AGENT',
    icon: 'smart_toy',
    name: agentId || 'Agent'
  };
}

/**
 * Helper to get agent metadata
 */
export function getAgent(agentId) {
  return ALL_AGENTS[agentId] || null;
}

/**
 * Backend executable agents that have real execution runners in SquadChat AgentServicePipeline.
 * The 17 template agents in ALL_AGENTS are display templates only and do not have backend runners.
 */
export const EXECUTABLE_AGENTS = [
  {
    id: 'tech-lead',
    name: 'Tech Lead',
    role: 'Architecture, reviews, outages & reliability',
    handle: '@tech-lead',
    icon: 'architecture',
    accentColor: '#3730A3'
  },
  {
    id: 'qa-agent',
    name: 'QA Agent',
    role: 'Testing, verification & edge cases',
    handle: '@qa-agent',
    icon: 'flaky',
    accentColor: '#065F46'
  },
  {
    id: 'product-mgr',
    name: 'Product Manager',
    role: 'Product scope, user stories & metrics',
    handle: '@product-mgr',
    icon: 'inventory_2',
    accentColor: '#92400E'
  }
];

export function isExecutableAgent(agentId) {
  return EXECUTABLE_AGENTS.some((a) => a.id === agentId);
}

