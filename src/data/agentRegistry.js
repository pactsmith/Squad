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

// Global Master Agent Definitions
export const ALL_AGENTS = {
  'workspace-router': {
    id: 'workspace-router',
    name: 'Workspace Router',
    role: 'Background orchestration',
    type: 'router',
    status: 'Active',
    icon: 'hub',
    description: 'Autonomous orchestration layer that evaluates user intent, delegates work to permanent agents or temporary specialists, and coordinates responses.',
    supportedTools: ['Routing Engine', 'Context Analyzer']
  },
  'backend-eng': {
    id: 'backend-eng',
    name: 'Backend Engineer',
    role: 'API & backend systems architecture',
    type: 'permanent',
    status: 'Available',
    icon: 'terminal',
    description: 'Designs scalable REST/gRPC endpoints, microservice communication, concurrency models, and business logic pipelines.',
    supportedTools: ['GitHub MCP', 'PostgreSQL MCP']
  },
  'qa-agent': {
    id: 'qa-agent',
    name: 'QA Agent',
    role: 'Testing, verification & edge cases',
    type: 'permanent',
    status: 'Available',
    icon: 'flaky',
    description: 'Validates code logic, simulates stress scenarios, inspects error boundaries, and runs regression test suites.',
    supportedTools: ['Test Runner MCP', 'GitHub MCP']
  },
  'product-mgr': {
    id: 'product-mgr',
    name: 'Product Manager',
    role: 'Product scope, user stories & metrics',
    type: 'permanent',
    status: 'Available',
    icon: 'inventory_2',
    description: 'Synthesizes customer requirements, crafts acceptance criteria, and balances delivery milestones.',
    supportedTools: ['Notion MCP', 'Jira MCP']
  },
  'security-agent': {
    id: 'security-agent',
    name: 'Security Agent',
    role: 'Zero-trust policies & credential governance',
    type: 'permanent',
    status: 'Available',
    icon: 'security',
    description: 'Enforces cryptographically signed communication, KMS key access boundaries, and vulnerability mitigations.',
    supportedTools: ['Vault KMS MCP', 'GitHub MCP']
  },
  'database-arch': {
    id: 'database-arch',
    name: 'Database Architect',
    role: 'Database design & query optimization',
    type: 'temporary',
    status: 'Working',
    icon: 'schema',
    description: 'Temporary specialist invoked for schema migrations, indexing strategies, timescale partitioning, and query plans.',
    supportedTools: ['PostgreSQL MCP']
  },
  'performance-analyst': {
    id: 'performance-analyst',
    name: 'Performance Analyst',
    role: 'System performance & latency analysis',
    type: 'temporary',
    status: 'Working',
    icon: 'speed',
    description: 'Temporary specialist invoked for profiling latency bottlenecks, memory flamegraphs, and GC pauses.',
    supportedTools: ['Prometheus MCP', 'Datadog MCP']
  },
  'research-agent': {
    id: 'research-agent',
    name: 'Research Agent',
    role: 'Market synthesis & technical research',
    type: 'permanent',
    status: 'Available',
    icon: 'travel_explore',
    description: 'Gathers competitive intelligence, benchmarks public industry implementations, and compiles research briefs.',
    supportedTools: ['Web Search MCP', 'Arxiv MCP']
  },
  'content-strat': {
    id: 'content-strat',
    name: 'Content Strategist',
    role: 'Messaging, developer docs & narrative',
    type: 'permanent',
    status: 'Available',
    icon: 'article',
    description: 'Structures release communications, technical copywriting, API developer guides, and announcement posts.',
    supportedTools: ['Notion MCP', 'GitHub MCP']
  },
  'market-analyst': {
    id: 'market-analyst',
    name: 'Market Analyst',
    role: 'Competitive intelligence & pricing models',
    type: 'temporary',
    status: 'Working',
    icon: 'monitoring',
    description: 'Temporary specialist analyzing competitor positioning, TAM sizing, and monetization tiers.',
    supportedTools: ['Notion MCP', 'Market Data MCP']
  },
  'frontend-eng': {
    id: 'frontend-eng',
    name: 'Frontend Engineer',
    role: 'UI rendering, state & client performance',
    type: 'permanent',
    status: 'Available',
    icon: 'devices',
    description: 'Builds responsive components, manages client state flows, and optimizes Web Vitals.',
    supportedTools: ['GitHub MCP', 'Figma MCP']
  },
  'ux-designer': {
    id: 'ux-designer',
    name: 'UX Designer',
    role: 'User flows, ergonomics & interaction architecture',
    type: 'permanent',
    status: 'Available',
    icon: 'design_services',
    description: 'Defines user mental models, information architecture, wireframes, and progressive disclosure flows.',
    supportedTools: ['Figma MCP']
  },
  'design-systems': {
    id: 'design-systems',
    name: 'Design Systems Agent',
    role: 'Tokens, component parity & design tokens',
    type: 'permanent',
    status: 'Available',
    icon: 'palette',
    description: 'Maintains cohesive color tokens, typography scales, spacing units, and component libraries.',
    supportedTools: ['Figma MCP', 'GitHub MCP']
  },
  'a11y-spec': {
    id: 'a11y-spec',
    name: 'Accessibility Specialist',
    role: 'WCAG compliance, screen readers & focus states',
    type: 'temporary',
    status: 'Working',
    icon: 'accessibility_new',
    description: 'Temporary specialist auditing contrast ratios, ARIA landmarks, keyboard traps, and assistive technology compatibility.',
    supportedTools: ['Axe MCP', 'Puppeteer MCP']
  },
  'compliance-agent': {
    id: 'compliance-agent',
    name: 'Compliance Agent',
    role: 'SOC2, audit logs & data residency',
    type: 'permanent',
    status: 'Available',
    icon: 'policy',
    description: 'Reviews compliance checklists, PII masking rules, tenant isolation barriers, and SOC2 evidence logs.',
    supportedTools: ['Audit Vault MCP']
  },
  'vuln-researcher': {
    id: 'vuln-researcher',
    name: 'Vulnerability Researcher',
    role: 'CVE exploit surface & dependency review',
    type: 'temporary',
    status: 'Working',
    icon: 'bug_report',
    description: 'Temporary specialist checking dependency trees for supply chain attacks, CVSS ratings, and unpatched zero-days.',
    supportedTools: ['Snyk MCP', 'GitHub Advisory MCP']
  },
  'data-analyst': {
    id: 'data-analyst',
    name: 'Data Analyst',
    role: 'Metrics, BI dashboards & cohort retention',
    type: 'permanent',
    status: 'Available',
    icon: 'analytics',
    description: 'Constructs telemetry dashboards, extracts user conversion funnels, and validates analytical models.',
    supportedTools: ['PostgreSQL MCP', 'BigQuery MCP']
  },
  'devops-agent': {
    id: 'devops-agent',
    name: 'DevOps Agent',
    role: 'CI/CD pipelines, container images & clusters',
    type: 'permanent',
    status: 'Available',
    icon: 'cloud_sync',
    description: 'Manages Kubernetes manifests, Docker build cache optimizations, and blue-green deployments.',
    supportedTools: ['Kubernetes MCP', 'GitHub Actions MCP']
  },
  'ux-researcher': {
    id: 'ux-researcher',
    name: 'UX Researcher',
    role: 'Usability interviews, card sorting & heatmaps',
    type: 'permanent',
    status: 'Available',
    icon: 'psychology',
    description: 'Conducts qualitative user interviews, usability audits, and card sorting experiments.',
    supportedTools: ['Figma MCP', 'Notion MCP']
  }
};

/**
 * Returns the stable visual identity / color palette for an agent.
 * Ensures consistent accent color across messages, agent cards, activity events, and drawers.
 */
export function getAgentVisualIdentity(agentId, fallbackType = 'permanent') {
  if (AGENT_PALETTES[agentId]) {
    return {
      ...AGENT_PALETTES[agentId],
      icon: ALL_AGENTS[agentId]?.icon || 'smart_toy',
      name: ALL_AGENTS[agentId]?.name || agentId
    };
  }

  // Fallback defaults if an unknown ID is passed
  if (fallbackType === 'router' || agentId === 'workspace-router') {
    return {
      ...AGENT_PALETTES['workspace-router'],
      icon: 'hub',
      name: 'Workspace Router'
    };
  }

  if (fallbackType === 'temporary') {
    return {
      ...AGENT_PALETTES['database-arch'],
      label: 'SPECIALIST',
      icon: 'schema',
      name: agentId
    };
  }

  return {
    ...AGENT_PALETTES['backend-eng'],
    label: 'SELECTED',
    icon: 'terminal',
    name: agentId
  };
}

/**
 * Helper to get agent metadata
 */
export function getAgent(agentId) {
  return ALL_AGENTS[agentId] || null;
}

/**
 * Distinct, accessible color palettes for human team members in group chats.
 * Gives each user a unique personal color for their name, initial avatar, and message border.
 */
export const HUMAN_COLOR_PALETTES = [
  {
    id: 'indigo',
    name: 'Indigo',
    light: {
      accentColor: '#4F46E5',
      avatarBg: '#EEF2FF',
      avatarText: '#3730A3',
      nameColor: '#312E81',
      bubbleBg: 'rgba(79, 70, 229, 0.035)',
      bubbleBorder: 'rgba(79, 70, 229, 0.22)'
    },
    dark: {
      accentColor: '#818CF8',
      avatarBg: 'rgba(99, 102, 241, 0.25)',
      avatarText: '#C7D2FE',
      nameColor: '#A5B4FC',
      bubbleBg: 'rgba(99, 102, 241, 0.12)',
      bubbleBorder: 'rgba(99, 102, 241, 0.35)'
    }
  },
  {
    id: 'emerald',
    name: 'Emerald',
    light: {
      accentColor: '#059669',
      avatarBg: '#ECFDF5',
      avatarText: '#065F46',
      nameColor: '#047857',
      bubbleBg: 'rgba(5, 150, 105, 0.035)',
      bubbleBorder: 'rgba(5, 150, 105, 0.22)'
    },
    dark: {
      accentColor: '#34D399',
      avatarBg: 'rgba(16, 185, 129, 0.25)',
      avatarText: '#A7F3D0',
      nameColor: '#6EE7B7',
      bubbleBg: 'rgba(16, 185, 129, 0.12)',
      bubbleBorder: 'rgba(16, 185, 129, 0.35)'
    }
  },
  {
    id: 'rose',
    name: 'Rose',
    light: {
      accentColor: '#E11D48',
      avatarBg: '#FFF1F2',
      avatarText: '#9F1239',
      nameColor: '#BE123C',
      bubbleBg: 'rgba(225, 29, 72, 0.035)',
      bubbleBorder: 'rgba(225, 29, 72, 0.22)'
    },
    dark: {
      accentColor: '#FB7185',
      avatarBg: 'rgba(244, 63, 94, 0.25)',
      avatarText: '#FECDD3',
      nameColor: '#FDA4AF',
      bubbleBg: 'rgba(244, 63, 94, 0.12)',
      bubbleBorder: 'rgba(244, 63, 94, 0.35)'
    }
  },
  {
    id: 'amber',
    name: 'Amber',
    light: {
      accentColor: '#D97706',
      avatarBg: '#FFFBEB',
      avatarText: '#92400E',
      nameColor: '#B45309',
      bubbleBg: 'rgba(217, 119, 6, 0.035)',
      bubbleBorder: 'rgba(217, 119, 6, 0.22)'
    },
    dark: {
      accentColor: '#FBBF24',
      avatarBg: 'rgba(245, 158, 11, 0.25)',
      avatarText: '#FDE68A',
      nameColor: '#FCD34D',
      bubbleBg: 'rgba(245, 158, 11, 0.12)',
      bubbleBorder: 'rgba(245, 158, 11, 0.35)'
    }
  },
  {
    id: 'violet',
    name: 'Violet',
    light: {
      accentColor: '#7C3AED',
      avatarBg: '#F5F3FF',
      avatarText: '#5B21B6',
      nameColor: '#6D28D9',
      bubbleBg: 'rgba(124, 58, 237, 0.035)',
      bubbleBorder: 'rgba(124, 58, 237, 0.22)'
    },
    dark: {
      accentColor: '#A78BFA',
      avatarBg: 'rgba(139, 92, 246, 0.25)',
      avatarText: '#DDD6FE',
      nameColor: '#C4B5FD',
      bubbleBg: 'rgba(139, 92, 246, 0.12)',
      bubbleBorder: 'rgba(139, 92, 246, 0.35)'
    }
  },
  {
    id: 'cyan',
    name: 'Cyan',
    light: {
      accentColor: '#0891B2',
      avatarBg: '#ECFEFF',
      avatarText: '#155E75',
      nameColor: '#0E7490',
      bubbleBg: 'rgba(8, 145, 178, 0.035)',
      bubbleBorder: 'rgba(8, 145, 178, 0.22)'
    },
    dark: {
      accentColor: '#22D3EE',
      avatarBg: 'rgba(6, 182, 212, 0.25)',
      avatarText: '#A5F3FC',
      nameColor: '#67E8F9',
      bubbleBg: 'rgba(6, 182, 212, 0.12)',
      bubbleBorder: 'rgba(6, 182, 212, 0.35)'
    }
  },
  {
    id: 'orange',
    name: 'Orange',
    light: {
      accentColor: '#EA580C',
      avatarBg: '#FFF7ED',
      avatarText: '#9A3412',
      nameColor: '#C2410C',
      bubbleBg: 'rgba(234, 88, 12, 0.035)',
      bubbleBorder: 'rgba(234, 88, 12, 0.22)'
    },
    dark: {
      accentColor: '#FB923C',
      avatarBg: 'rgba(249, 115, 22, 0.25)',
      avatarText: '#FED7AA',
      nameColor: '#FDBA74',
      bubbleBg: 'rgba(249, 115, 22, 0.12)',
      bubbleBorder: 'rgba(249, 115, 22, 0.35)'
    }
  },
  {
    id: 'teal',
    name: 'Teal',
    light: {
      accentColor: '#0D9488',
      avatarBg: '#F0FDFA',
      avatarText: '#115E59',
      nameColor: '#0F766E',
      bubbleBg: 'rgba(13, 148, 136, 0.035)',
      bubbleBorder: 'rgba(13, 148, 136, 0.22)'
    },
    dark: {
      accentColor: '#2DD4BF',
      avatarBg: 'rgba(20, 184, 166, 0.25)',
      avatarText: '#99F6E4',
      nameColor: '#5EEAD4',
      bubbleBg: 'rgba(20, 184, 166, 0.12)',
      bubbleBorder: 'rgba(20, 184, 166, 0.35)'
    }
  }
];

/**
 * Deterministically assigns a stable, distinctive color identity to any human user based on their name or ID.
 * Guarantees that Aman Sharma is always one color, Rahul is another, Priya is another, etc.
 */
export function getHumanVisualIdentity(senderName = '', userId = '', isDark = false) {
  const seed = (userId || senderName || 'User').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % HUMAN_COLOR_PALETTES.length;
  const palette = HUMAN_COLOR_PALETTES[index];
  return isDark ? palette.dark : palette.light;
}
