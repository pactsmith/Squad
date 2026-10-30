// Synapse Agent Registry & Identity Mapping
// Provides consistent visual identity, colors, roles, and metadata for background orchestration

export const AGENT_PALETTES = {
  'tech-lead': {
    accentColor: '#3730A3', // Steel Blue
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#EEF2FF',
    avatarText: '#3730A3',
    nameColor: '#312E81',
    badgeBg: '#F4F2EC',
    badgeText: '#3730A3',
    badgeBorder: '#E0DED4',
    dotColor: '#4338CA',
    label: 'PERMANENT'
  },
  'security-sentinel': {
    accentColor: '#9F1239', // Amber / Rose
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FFE4E6',
    avatarText: '#9F1239',
    nameColor: '#881337',
    badgeBg: '#F4F2EC',
    badgeText: '#9F1239',
    badgeBorder: '#E0DED4',
    dotColor: '#E11D48',
    label: 'PERMANENT'
  },
  'sentinel': {
    accentColor: '#9F1239', // Amber / Rose
    cardBorder: '#E7E5DC',
    bgTint: '#ffffff',
    avatarBg: '#FFE4E6',
    avatarText: '#9F1239',
    nameColor: '#881337',
    badgeBg: '#F4F2EC',
    badgeText: '#9F1239',
    badgeBorder: '#E0DED4',
    dotColor: '#E11D48',
    label: 'PERMANENT'
  },
  'data-architect': {
    accentColor: '#115E59', // Muted Red / Teal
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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
    label: 'PERMANENT'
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

export function normalizeAgentKey(idOrName) {
  if (!idOrName) return 'backend-eng';
  const clean = String(idOrName).toLowerCase().trim().replace(/\s+/g, '-');
  const aliasMap = {
    'tech-lead-agent': 'tech-lead',
    'techlead': 'tech-lead',
    'tech-lead': 'tech-lead',
    'qa': 'qa-agent',
    'qa-agent': 'qa-agent',
    'qa-verification-agent': 'qa-agent',
    'data-architect-agent': 'data-architect',
    'data-architect': 'data-architect',
    'database-arch': 'database-arch',
    'database-architect': 'database-arch',
    'security-agent': 'security-agent',
    'security-sentinel': 'security-sentinel',
    'system-sentinel': 'sentinel',
    'sentinel': 'sentinel',
    'workspace-router': 'workspace-router',
    'router': 'workspace-router',
    'backend-eng': 'backend-eng',
    'backend-engineer': 'backend-eng'
  };
  return aliasMap[clean] || clean;
}

/**
 * Returns the stable visual identity / color palette for an agent.
 * Ensures consistent accent color across messages, agent cards, activity events, and drawers.
 */
export function getAgentVisualIdentity(agentId, fallbackType = 'permanent') {
  const normalized = normalizeAgentKey(agentId);
  const matchedKey = AGENT_PALETTES[normalized] ? normalized : (AGENT_PALETTES[agentId] ? agentId : null);

  if (matchedKey) {
    const palette = AGENT_PALETTES[matchedKey];
    const agentMeta = ALL_AGENTS[matchedKey] || ALL_AGENTS[agentId];
    return {
      ...palette,
      icon: agentMeta?.icon || (palette.label === 'ROUTER' ? 'hub' : palette.label === 'SPECIALIST' ? 'schema' : 'terminal'),
      name: agentMeta?.name || agentId
    };
  }

  // Fallback defaults if an unknown ID is passed
  if (fallbackType === 'router' || normalized.includes('router') || agentId === 'workspace-router') {
    return {
      ...AGENT_PALETTES['workspace-router'],
      icon: 'hub',
      name: 'Workspace Router'
    };
  }

  if (fallbackType === 'temporary' || fallbackType === 'specialist') {
    return {
      ...AGENT_PALETTES['database-arch'],
      label: 'SPECIALIST',
      icon: 'schema',
      name: agentId
    };
  }

  return {
    ...AGENT_PALETTES['backend-eng'],
    label: 'PERMANENT',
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
