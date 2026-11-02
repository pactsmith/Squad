// Synapse Workspace Conversational Intelligence & Router Engine
// Implements Router-controlled orchestration model per Synapse Product Specification
import { ALL_AGENTS } from './agentRegistry.js';
import { resolveWorkflowChain, MULTI_AGENT_WORKFLOW_TEMPLATES } from './orchestrationEngine.js';

export const ROUTING_MODES = {
  SILENT: 'MODE_SILENT',
  DIRECT_ROUTER: 'MODE_DIRECT_ROUTER',
  SINGLE_AGENT: 'MODE_SINGLE_AGENT',
  FALLBACK_SPECIALIST: 'MODE_FALLBACK_SPECIALIST',
  MULTI_AGENT: 'MODE_MULTI_AGENT'
};

/**
 * Common conversational fillers, acknowledgments and human banter
 * where the AI Router should deliberately remain silent.
 */
const SILENT_PATTERNS = [
  /^(ok|okay|k|cool|got it|sounds good|thanks|thank you|thx|ty|great|awesome|perfect|yep|yes|no|nope|sure|nice|agreed)(\s+@?[\w\s]+)?[\.!]*$/i,
  /^(good morning|gm|good afternoon|good evening|gn|good night|hello|hey|hi there|bye|cya|see you)(\s+@?[\w\s]+)?[\.!]*$/i,
  /^(agree|disagree|\+1|looks good to me|lgm|lgtm|will check|on it)[\.!]*$/i,
  /^(sounds good|got it|cool|nice|awesome|great|will do|sure thing)[,\s].*$/i,
  /.*(see you|join|meet).*(call|meeting|huddle|sync|lunch|standup|at \d+).*/i,
  /^@?[a-z\s]+ (coffee|lunch|standup|call|meeting|ready|afk|brb)\??$/i,
  /^[\p{Emoji}\s]+$/u
];

/**
 * Lightweight queries suitable for direct Router response without invoking specialists.
 */
const DIRECT_ROUTER_PATTERNS = [
  /^(who is in (this|the) (team|squad|workspace)\??)/i,
  /^(what is (this|the) (squad|workspace|channel) (about|for)\??)/i,
  /^(what agents? (are|is) (available|configured|active)\??)/i,
  /^(what tools? (are|is) connected\??)/i,
  /^(what is (synapse|squadchat)\??)/i,
  /^(help|status summary|summarize squad|workspace status)\??$/i
];

/**
 * Multi-agent trigger keywords (tasks requiring combined verification or cross-functional output).
 */
const MULTI_AGENT_PAIRS = [
  // 3-step Flagship Workflow: Tech Lead -> Database Architect -> QA Agent
  {
    workflowId: 'ARCHITECTURE_DATA_QA',
    triggers: [
      /(architecture|system design|pipeline|telemetry|compress).*(partition|database|schema|hypertable).*(test|qa|simulation|failure|edge\s*case|resilien)/i,
      /(partition|database|schema|hypertable).*(architecture|system design|telemetry).*(test|qa|simulation|failure|edge\s*case)/i,
      /(architecture|design).*(test|qa|simulation|validation|resilien)/i,
      /(tech\s*lead|lead).*(database|data\s*arch).*(qa|test)/i
    ],
    primary: 'tech-lead',
    secondary: 'database-arch',
    tertiary: 'qa-agent',
    description: 'End-to-End Architecture, Partitioning & Resilience Consensus'
  },
  {
    workflowId: 'BACKEND_QA',
    triggers: [
      /(backend|ingest|throughput|api).*(test|qa|verify|edge\s*case)/i,
      /(test|qa|verify).*(backend|ingest|throughput|api)/i
    ],
    primary: 'backend-eng',
    secondary: 'qa-agent',
    description: 'API Ingest & Edge-Case QA Regression Analysis'
  },
  {
    workflowId: 'BACKEND_SECURITY',
    triggers: [
      /(security|auth|token|credential).*(backend|api|database)/i,
      /(backend|api|database).*(security|auth|token|credential)/i
    ],
    primary: 'backend-eng',
    secondary: 'security-agent',
    description: 'Backend Implementation & Security Boundary Audit'
  },
  {
    workflowId: 'DATABASE_PERFORMANCE',
    triggers: [
      /(schema|partition|database).*(benchmark|latency|performance)/i,
      /(performance|latency).*(database|timescale|postgres|schema)/i
    ],
    primary: 'database-arch',
    secondary: 'performance-analyst',
    description: 'Database Partitioning & Latency Performance Benchmarking'
  }
];

/**
 * Specialist domain keyword dictionaries
 */
const SPECIALIST_DOMAINS = {
  'database-arch': [
    'database', 'postgres', 'postgresql', 'timescaledb', 'timescale',
    'hypertable', 'partition', 'schema', 'query plan', 'explain analyze',
    'indexing', 'sql', 'jsonb', 'chunk'
  ],
  'performance-analyst': [
    'latency', 'throughput bottleneck', 'flamegraph', 'thread contention',
    'profiling', 'garbage collection', 'gc pause', 'buffer saturation',
    'p99', 'p95', 'concurrency limit', 'microbenchmark'
  ],
  'market-analyst': [
    'competitor', 'pricing', 'tam', 'market share', 'datadog tier',
    'dynatrace', 'monetization', 'tier matrix', 'competitive analysis'
  ],
  'a11y-spec': [
    'accessibility', 'a11y', 'wcag', 'screen reader', 'aria',
    'color contrast', 'keyboard navigation', 'focus trap'
  ],
  'vuln-researcher': [
    'vulnerability', 'cve', 'zero-day', 'exploit', 'supply chain',
    'dependency review', 'cvss', 'openssl exploit', 'container escape'
  ]
};

/**
 * Permanent agent domain keyword dictionaries
 */
const PERMANENT_DOMAINS = {
  'backend-eng': [
    'backend', 'api', 'rest', 'grpc', 'worker', 'pipeline', 'buffer',
    'server', 'endpoint', 'telemetry ingest', 'packet', 'controller', 'service'
  ],
  'tech-lead': [
    'architecture', 'rfc', 'system design', 'scalability', 'divergence',
    'consensus', 'lead', 'review', 'technical strategy', 'refactor'
  ],
  'qa-agent': [
    'test', 'qa', 'edge case', 'regression', 'benchmark simulation',
    'fuzz', 'corrupted packet', 'assertion', 'bug reproduction', 'stress test'
  ],
  'product-mgr': [
    'product', 'roadmap', 'milestone', 'acceptance criteria', 'user story',
    'sprint', 'feature priority', 'prd', 'customer requirement'
  ],
  'security-agent': [
    'security', 'zero-trust', 'kms', 'vault', 'encryption', 'tls',
    'jwt', 'rbac', 'access control', 'data residency', 'compliance enclave'
  ],
  'ux-designer': [
    'ui', 'ux', 'wireframe', 'flow', 'design', 'component layout',
    'ergonomics', 'visual hierarchy', 'theme', 'dark mode'
  ]
};

/**
 * Evaluates incoming human message intent and determines the least-complex routing path.
 * 
 * @param {string} message - The incoming human message string
 * @param {object} workspaceContext - Active workspace metadata (id, title, description, etc.)
 * @param {string[]} permanentPool - Array of configured permanent agent IDs in the workspace
 * @param {string[]} availableSpecialists - Array of available on-demand specialist IDs
 * @returns {object} Decision payload with mode, primaryAgentId, statusText, etc.
 */
export function evaluateMessageIntent(message, workspaceContext = {}, permanentPool = [], availableSpecialists = []) {
  if (!message || typeof message !== 'string') {
    return {
      mode: ROUTING_MODES.SILENT,
      intent: 'Empty or non-text message',
      primaryAgentId: null,
      confidence: 1.0,
      statusText: null
    };
  }

  const cleanText = message.trim();
  const lowerText = cleanText.toLowerCase();

  // -------------------------------------------------------------
  // RULE 1: Check for MODE_SILENT (Human banter, greetings, simple acknowledgments)
  // -------------------------------------------------------------
  const isSilentMatch = SILENT_PATTERNS.some((pattern) => pattern.test(cleanText));
  if (isSilentMatch) {
    return {
      mode: ROUTING_MODES.SILENT,
      intent: 'Conversational acknowledgment / banter',
      primaryAgentId: null,
      confidence: 0.95,
      statusText: null
    };
  }

  // -------------------------------------------------------------
  // RULE 2: Check for MODE_DIRECT_ROUTER (Lightweight workspace meta-questions)
  // -------------------------------------------------------------
  const isDirectMatch = DIRECT_ROUTER_PATTERNS.some((pattern) => pattern.test(cleanText));
  if (isDirectMatch) {
    const permanentNames = permanentPool
      .map((id) => ALL_AGENTS[id]?.name || id)
      .join(', ');

    let directReplyText = `Workspace Router: This workspace is "${workspaceContext.title || 'Synapse Workspace'}". `;
    if (cleanText.toLowerCase().includes('agent') || cleanText.toLowerCase().includes('team')) {
      directReplyText += `Permanent agents currently on standby: ${permanentNames || 'None configured'}. Additional specialists are invoked dynamically when required.`;
    } else if (cleanText.toLowerCase().includes('tool')) {
      directReplyText += `Connected MCP capabilities include GitHub MCP and PostgreSQL MCP with human approval gates.`;
    } else {
      directReplyText += `I am coordinating the background agent team. Let us know what technical assistance you need!`;
    }

    return {
      mode: ROUTING_MODES.DIRECT_ROUTER,
      intent: 'Lightweight squad query answered directly by Workspace Router',
      primaryAgentId: 'workspace-router',
      directReplyText,
      confidence: 0.9,
      statusText: 'Workspace Router is answering directly...'
    };
  }

  // -------------------------------------------------------------
  // RULE 3: Check for MODE_MULTI_AGENT (Coordinated multi-agent workflow)
  // -------------------------------------------------------------
  for (const pair of MULTI_AGENT_PAIRS) {
    const matched = pair.triggers.some((regex) => regex.test(lowerText));
    if (matched) {
      const template = pair.workflowId && MULTI_AGENT_WORKFLOW_TEMPLATES[pair.workflowId]
        ? MULTI_AGENT_WORKFLOW_TEMPLATES[pair.workflowId]
        : resolveWorkflowChain(cleanText);

      const primaryAgent = ALL_AGENTS[template.primaryAgentId] || { name: template.primaryAgentId };
      const chainNames = template.agentChain.map((s) => (ALL_AGENTS[s.agentId]?.name || s.agentId)).join(' → ');

      return {
        mode: ROUTING_MODES.MULTI_AGENT,
        intent: template.title || pair.description,
        workflowId: template.id,
        agentChain: template.agentChain,
        primaryAgentId: template.primaryAgentId,
        consensusSummary: template.consensusSummary,
        confidence: 0.92,
        suggestedTools: template.agentChain.map((s) => s.toolName).filter(Boolean),
        statusText: `Workspace Router coordinating [${chainNames}] in background...`
      };
    }
  }

  // -------------------------------------------------------------
  // RULE 4: Check if request requires an on-demand TEMPORARY SPECIALIST
  // (Triggered if permanent pool lacks capability or specialist matches strongly)
  // -------------------------------------------------------------
  for (const [specialistId, keywords] of Object.entries(SPECIALIST_DOMAINS)) {
    const matchesKeyword = keywords.some((kw) => lowerText.includes(kw));
    if (matchesKeyword) {
      // Check if permanent pool already contains an equivalent agent
      const alreadyInPermanent = permanentPool.includes(specialistId);
      
      if (!alreadyInPermanent) {
        const specialistDef = ALL_AGENTS[specialistId] || { name: specialistId, role: 'Specialist' };
        return {
          mode: ROUTING_MODES.FALLBACK_SPECIALIST,
          intent: `Domain requires temporary specialist: ${specialistDef.role}`,
          primaryAgentId: specialistId,
          specialistId,
          confidence: 0.85,
          suggestedTools: specialistDef.supportedTools || ['PostgreSQL MCP'],
          statusText: `Router invoked ${specialistDef.name} (Temporary Specialist)...`
        };
      }
    }
  }

  // -------------------------------------------------------------
  // RULE 5: Check matching agent in the PERMANENT AGENT POOL
  // -------------------------------------------------------------
  let bestPermanentId = null;
  let maxScore = 0;

  for (const agentId of permanentPool) {
    const keywords = PERMANENT_DOMAINS[agentId] || [];
    let score = 0;
    for (const kw of keywords) {
      if (lowerText.includes(kw)) {
        score += 1;
      }
    }
    if (score > maxScore) {
      maxScore = score;
      bestPermanentId = agentId;
    }
  }

  // If a permanent agent has a clear match
  if (bestPermanentId && maxScore > 0) {
    const agentDef = ALL_AGENTS[bestPermanentId] || { name: bestPermanentId, role: 'Autonomous Agent' };
    return {
      mode: ROUTING_MODES.SINGLE_AGENT,
      intent: `Specialized domain query routed to permanent roster: ${agentDef.role}`,
      primaryAgentId: bestPermanentId,
      confidence: 0.8,
      suggestedTools: agentDef.supportedTools || ['Workspace MCP'],
      statusText: `${agentDef.name} is reviewing & evaluating in background...`
    };
  }

  // -------------------------------------------------------------
  // DEFAULT FALLBACK: Default to first permanent agent (e.g. backend-eng or tech-lead)
  // or stay silent if purely uninterpretable
  // -------------------------------------------------------------
  const defaultAgentId = permanentPool.find((id) => id === 'backend-eng' || id === 'tech-lead') || permanentPool[0] || 'backend-eng';
  const defaultAgentDef = ALL_AGENTS[defaultAgentId] || { name: 'Backend Engineer', role: 'API Systems' };

  return {
    mode: ROUTING_MODES.SINGLE_AGENT,
    intent: `General technical message routed to primary squad agent (${defaultAgentDef.name})`,
    primaryAgentId: defaultAgentId,
    confidence: 0.65,
    suggestedTools: defaultAgentDef.supportedTools || ['Workspace MCP'],
    statusText: `${defaultAgentDef.name} is processing in background...`
  };
}
