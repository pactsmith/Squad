// Synapse Multi-Agent Background Orchestration & Output Consolidation Engine
// Implements unified response synthesis, sequential background handoffs, and multi-step observability.
import { ALL_AGENTS } from './agentRegistry.js';

/**
 * Predefined multi-agent workflow chain definitions.
 * Each chain contains sequential steps where intermediate outputs are coordinated
 * entirely in the background without spamming the human conversation stream.
 */
export const MULTI_AGENT_WORKFLOW_TEMPLATES = {
  // 3-step flagship workflow: Tech Lead -> Database Architect -> QA Agent
  ARCHITECTURE_DATA_QA: {
    id: 'workflow-arch-data-qa',
    title: 'End-to-End Architecture, Partitioning & Resilience Consensus',
    primaryAgentId: 'tech-lead',
    agentChain: [
      {
        stepNumber: 1,
        agentId: 'tech-lead',
        role: 'System Architecture & Bottleneck Analysis',
        toolName: 'GitHub MCP',
        toolOperation: 'inspect_architecture_rfc',
        latency: '45ms',
        toolLatency: '210ms',
        actionSummary: 'Tech Lead identified hypertable compression bottleneck',
        handOffNote: 'Tech Lead identified hypertable compression bottleneck.',
        generateOutput: (context) => {
          return `Analyzed telemetry ingest architecture and TimescaleDB chunk compression mechanics. The ingest worker pool handles up to 18,500 pkg/sec, but compression policies stall when incoming CAN-bus telemetry packets contain arbitrary dynamic JSON extensions. Recommended architectural boundary: strictly type the 8 primary indexed telemetry dimensions and decouple vendor payloads into a compressed JSONB column.`;
        }
      },
      {
        stepNumber: 2,
        agentId: 'database-arch',
        role: 'Database Partition & Storage Strategy',
        toolName: 'PostgreSQL MCP',
        toolOperation: 'explain_analyze_partition_scan',
        latency: '50ms',
        toolLatency: '240ms',
        actionSummary: 'Database Architect generated typed-column schema',
        handOffNote: 'Database Architect generated typed-column schema.',
        generateOutput: (context) => {
          return `Formulated hybrid hypertable partition layout. The 8 core dimensions (\`vehicle_id\`, \`epoch_ns\`, \`accel_x\`, \`accel_y\`, \`accel_z\`, \`speed_mph\`, \`brake_pct\`, \`heading\`) are stored in native typed columns for SIMD acceleration. Vendor extensions route to a compressed JSONB column with partial GIN indexing. Chunk partition interval set to 7 days, achieving 88% compression ratio while preserving sub-10ms query execution.`;
        }
      },
      {
        stepNumber: 3,
        agentId: 'qa-agent',
        role: 'Failure Mode & Edge Case Simulation',
        toolName: 'Test Runner MCP',
        toolOperation: 'simulate_can_bus_dropouts',
        latency: '40ms',
        toolLatency: '185ms',
        actionSummary: 'QA simulated CAN-bus deserialization failures',
        handOffNote: 'QA simulated CAN-bus deserialization failures.',
        generateOutput: (context) => {
          return `Executed automated failure mode simulations across three stress vectors: (1) sudden vehicle disconnection during rapid deceleration (-4.2g), (2) out-of-order GPS timestamps across cross-border cell towers, and (3) corrupted CAN-bus sensor payloads. Ingest maintains 100% resilience with zero buffer packet loss, provided the deserialization pipeline enforces our strict fallback envelope.`;
        }
      }
    ],
    consensusSummary: 'Adopt the hybrid TimescaleDB hypertable schema. Tech Lead validated architecture boundaries, Database Architect formulated partition pruning, and QA confirmed CAN-bus resilience.'
  },

  // 2-step workflow: Backend Engineer -> QA Agent
  BACKEND_QA: {
    id: 'workflow-backend-qa',
    title: 'Ingestion Pipeline & Edge-Case Verification',
    primaryAgentId: 'backend-eng',
    agentChain: [
      {
        stepNumber: 1,
        agentId: 'backend-eng',
        role: 'Throughput & Pipeline Capacity Review',
        toolName: 'PostgreSQL MCP',
        toolOperation: 'explain_analyze_buffer_pool',
        latency: '42ms',
        toolLatency: '230ms',
        actionSummary: 'Backend Engineer validated 18,500 pkg/sec buffer batch capacity',
        handOffNote: 'Backend Engineer confirmed worker concurrency limits.',
        generateOutput: (context) => {
          return `Evaluated worker concurrency and buffer capacity under high-frequency vehicle telemetry load. Ingestion buffer pools comfortably sustain 18,500 pkg/sec under 50ms batching windows without thread exhaustion.`;
        }
      },
      {
        stepNumber: 2,
        agentId: 'qa-agent',
        role: 'Edge Case & Failure Simulation',
        toolName: 'Test Runner MCP',
        toolOperation: 'simulate_packet_dropouts',
        latency: '55ms',
        toolLatency: '190ms',
        actionSummary: 'QA Agent simulated packet dropouts and decelerations',
        handOffNote: 'QA Agent verified regression envelope.',
        generateOutput: (context) => {
          return `Simulated sudden vehicle disconnection during rapid deceleration and corrupted CAN bus sensor payloads. Ingest remains resilient with zero unhandled runtime rejections under the strict fallback envelope.`;
        }
      }
    ],
    consensusSummary: 'Ingest pipeline meets target SLA; worker batching sustains 18.5k pkg/sec with validated edge-case resilience.'
  },

  // 2-step workflow: Database Architect -> Performance Analyst
  DATABASE_PERFORMANCE: {
    id: 'workflow-db-performance',
    title: 'Database Partitioning & Latency Performance Benchmarking',
    primaryAgentId: 'database-arch',
    agentChain: [
      {
        stepNumber: 1,
        agentId: 'database-arch',
        role: 'Hypertable Partition Layout',
        toolName: 'PostgreSQL MCP',
        toolOperation: 'explain_analyze_query_plan',
        latency: '45ms',
        toolLatency: '220ms',
        actionSummary: 'Database Architect evaluated chunk interval & GIN indexing',
        handOffNote: 'Database Architect drafted hypertable chunking strategy.',
        generateOutput: (context) => {
          return `Evaluated query plan across 240M telemetry rows. Applying partition pruning on epoch_ns reduces table scan latency from 420ms to 8ms. GIN index on vendor JSONB allows dynamic ad-hoc querying.`;
        }
      },
      {
        stepNumber: 2,
        agentId: 'performance-analyst',
        role: 'Flamegraph & Lock Contention Analysis',
        toolName: 'Profiler MCP',
        toolOperation: 'analyze_cpu_flamegraph',
        latency: '50ms',
        toolLatency: '200ms',
        actionSummary: 'Performance Analyst verified zero thread starvation under peak write load',
        handOffNote: 'Performance Analyst confirmed sub-15ms P99 latency.',
        generateOutput: (context) => {
          return `Flamegraph profiling shows CPU usage dominated by batch serialization (62%) with zero thread lock contention. Memory allocation remains steady with no G1GC stop-the-world spikes during peak ingestion.`;
        }
      }
    ],
    consensusSummary: 'Database partitioning reduces query times by 98%; performance flamegraphs confirm lock contention is eliminated.'
  },

  // 2-step workflow: Backend Engineer -> Security Sentinel
  BACKEND_SECURITY: {
    id: 'workflow-backend-security',
    title: 'Backend Implementation & Security Boundary Audit',
    primaryAgentId: 'backend-eng',
    agentChain: [
      {
        stepNumber: 1,
        agentId: 'backend-eng',
        role: 'Telemetry Ingress Deserialization Path',
        toolName: 'GitHub MCP',
        toolOperation: 'inspect_ingress_deserialization',
        latency: '40ms',
        toolLatency: '180ms',
        actionSummary: 'Backend Engineer audited packet deserialization routes',
        handOffNote: 'Backend Engineer validated input deserialization.',
        generateOutput: (context) => {
          return `Audited raw packet deserialization. Deserializer enforces schema validation before handing packets to worker pools, isolating malformed vendor frames into dead-letter storage.`;
        }
      },
      {
        stepNumber: 2,
        agentId: 'security-agent',
        role: 'Zero-Trust Perimeter & IAM Role Boundary',
        toolName: 'Vault MCP',
        toolOperation: 'verify_token_isolation',
        latency: '55ms',
        toolLatency: '170ms',
        actionSummary: 'Security Sentinel verified zero-trust IAM tokens and tenant isolation',
        handOffNote: 'Security Sentinel confirmed compliance boundaries.',
        generateOutput: (context) => {
          return `Verified cryptographic token rotation and IAM service roles. Telemetry streams transit over TLS 1.3 with forward secrecy. Tenant isolation boundaries prevent cross-fleet data leakage.`;
        }
      }
    ],
    consensusSummary: 'Ingress and zero-trust perimeter verified. Input sanitation and cryptographic tenant isolation meet enterprise SOC2 standards.'
  }
};

/**
 * Cohesive Output Synthesizer:
 * Takes intermediate agent outputs from each step in the chain and synthesizes them
 * into ONE unified, cohesive team response formatted with clear section headings.
 *
 * @param {string} taskTitle - Title of the collaborative task
 * @param {Array} stepResults - Array of { step, agentDef, outputText, toolName }
 * @param {object} primaryAgentDef - The primary agent identity delivering the message
 * @param {string} consensusSummary - High-level consensus recommendation
 * @returns {string} Formatted markdown text
 */
export function synthesizeUnifiedResponse(taskTitle, stepResults = [], primaryAgentDef = {}, consensusSummary = '') {
  let response = `**Unified Multi-Agent Assessment**\n\n`;
  response += `*Synthesized by ${primaryAgentDef.name || 'Workspace Team'} via background Router orchestration.*\n\n`;

  // Render each agent's section with clear headings
  stepResults.forEach((res, index) => {
    const num = index + 1;
    const agentName = res.agentDef?.name || `Agent ${num}`;
    const roleTitle = res.step?.role || res.agentDef?.role || 'Domain Analysis';

    response += `**${num}. ${roleTitle} (${agentName}):**\n`;
    response += `${res.outputText.trim()}\n\n`;
  });

  // Render unified consensus recommendation
  if (consensusSummary) {
    response += `**Consensus & Recommended Next Step:**\n`;
    response += `${consensusSummary.trim()}`;
  }

  return response;
}

/**
 * Matches user prompt intent to the most appropriate multi-agent workflow chain.
 *
 * @param {string} userText - User's prompt text
 * @returns {object} Workflow template definition
 */
export function resolveWorkflowChain(userText = '') {
  const lower = userText.toLowerCase();

  // Flagship 3-step chain match (Architecture + Database/Partition + QA/Simulation/Resilience)
  const isFullArchMatch =
    (lower.includes('architecture') || lower.includes('design') || lower.includes('pipeline') || lower.includes('telemetry') || lower.includes('compress')) &&
    (lower.includes('partition') || lower.includes('database') || lower.includes('hypertable') || lower.includes('schema')) &&
    (lower.includes('test') || lower.includes('qa') || lower.includes('edge case') || lower.includes('failure') || lower.includes('can') || lower.includes('disconnect') || lower.includes('resilien'));

  if (isFullArchMatch) {
    return MULTI_AGENT_WORKFLOW_TEMPLATES.ARCHITECTURE_DATA_QA;
  }

  // Security audit match
  if (
    (lower.includes('security') || lower.includes('auth') || lower.includes('token') || lower.includes('compliance')) &&
    (lower.includes('backend') || lower.includes('ingress') || lower.includes('api') || lower.includes('database'))
  ) {
    return MULTI_AGENT_WORKFLOW_TEMPLATES.BACKEND_SECURITY;
  }

  // Database performance match
  if (
    (lower.includes('schema') || lower.includes('partition') || lower.includes('database') || lower.includes('timescale')) &&
    (lower.includes('benchmark') || lower.includes('latency') || lower.includes('flamegraph') || lower.includes('performance') || lower.includes('profil'))
  ) {
    return MULTI_AGENT_WORKFLOW_TEMPLATES.DATABASE_PERFORMANCE;
  }

  // Ingest + QA match
  if (
    (lower.includes('backend') || lower.includes('ingest') || lower.includes('throughput') || lower.includes('buffer')) &&
    (lower.includes('test') || lower.includes('qa') || lower.includes('verify') || lower.includes('edge case'))
  ) {
    return MULTI_AGENT_WORKFLOW_TEMPLATES.BACKEND_QA;
  }

  // Broad architecture match default to 3-step flagship
  if (lower.includes('architecture') || (lower.includes('timescale') && lower.includes('edge'))) {
    return MULTI_AGENT_WORKFLOW_TEMPLATES.ARCHITECTURE_DATA_QA;
  }

  // Default to 3-step flagship for multi-agent tasks
  return MULTI_AGENT_WORKFLOW_TEMPLATES.ARCHITECTURE_DATA_QA;
}

/**
 * Collaboration Pipeline Function: runMultiAgentWorkflow
 *
 * Coordinates sequential agent handoffs entirely in the background:
 * 1. Executes each step in the agentChain sequentially with realistic simulated latency.
 * 2. Emits multi-step operational events (invocation, tool execution, handoff) to the AI Activity drawer.
 * 3. Keeps the main chat stream clean — NO intermediate spammy messages.
 * 4. Synthesizes all intermediate outputs into ONE single unified response delivered by the primary agent.
 *
 * @param {string} taskId - Unique task/workflow identifier
 * @param {Array} agentChain - Sequential step definitions
 * @param {object} inputContext - { chatId, userText, store, chat, consensusSummary, primaryAgentId }
 * @returns {Promise<object>} Result containing unifiedText, primaryAgent, and stepResults
 */
export async function runMultiAgentWorkflow(taskId, agentChain = [], inputContext = {}) {
  const { chatId, userText, store, consensusSummary, primaryAgentId } = inputContext;
  if (!store || !chatId || !agentChain.length) {
    console.error('runMultiAgentWorkflow missing required parameters', { chatId, agentChainLength: agentChain.length });
    return null;
  }

  const primaryId = primaryAgentId || agentChain[0]?.agentId || 'tech-lead';
  const primaryDef = ALL_AGENTS[primaryId] || { id: primaryId, name: primaryId, role: 'Lead Agent' };
  const allAgentNames = agentChain.map((s) => (ALL_AGENTS[s.agentId]?.name || s.agentId)).join(' → ');

  // 1. Initial Router orchestration status
  store.setOrchestrationStatus(chatId, {
    isWorking: true,
    mode: 'MODE_MULTI_AGENT',
    agentName: primaryDef.name,
    statusText: `Workspace Router coordinating [${allAgentNames}] in background...`,
    icon: 'hub'
  });

  const stepResults = [];
  const toolsUsedSet = new Set();

  // Helper for sequential delay
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // 2. Sequential execution of each step in the chain
  for (let i = 0; i < agentChain.length; i++) {
    const step = agentChain[i];
    const currentAgentDef = ALL_AGENTS[step.agentId] || { id: step.agentId, name: step.agentId, role: step.role };
    const nextStep = agentChain[i + 1] || null;
    const nextAgentDef = nextStep ? (ALL_AGENTS[nextStep.agentId] || { id: nextStep.agentId, name: nextStep.agentId }) : null;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Transient status update
    store.setOrchestrationStatus(chatId, {
      isWorking: true,
      mode: 'MODE_MULTI_AGENT',
      agentName: currentAgentDef.name,
      statusText: `${currentAgentDef.name} executing Step ${step.stepNumber} of ${agentChain.length} (${step.role})...`,
      icon: currentAgentDef.icon || 'smart_toy'
    });

    // Event 1: Agent Invocation
    store.recordActivityEvent(chatId, {
      time: timeStr,
      agentId: currentAgentDef.id,
      agentName: currentAgentDef.name,
      type: 'invoke',
      latency: step.latency || '45ms',
      summary: `Step ${step.stepNumber}: ${currentAgentDef.name} invoked for ${step.role}`
    });

    await delay(350);

    // Event 2: Tool Execution (if step specifies a tool)
    if (step.toolName) {
      toolsUsedSet.add(step.toolName);
      const toolTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      store.recordActivityEvent(chatId, {
        time: toolTimeStr,
        agentId: currentAgentDef.id,
        agentName: currentAgentDef.name,
        type: 'tool_use',
        toolName: step.toolName,
        latency: step.toolLatency || '210ms',
        summary: `Executed ${step.toolName} (${step.toolOperation || 'operation'})`
      });
      await delay(400);
    }

    // Generate intermediate content for synthesis
    const outputText = typeof step.generateOutput === 'function'
      ? step.generateOutput(inputContext)
      : (step.outputText || `${currentAgentDef.name} completed domain evaluation.`);

    stepResults.push({
      step,
      agentDef: currentAgentDef,
      outputText,
      toolName: step.toolName
    });

    // Event 3: Background Handoff Logging (as explicitly requested in spec)
    // "Every internal handoff (Agent A -> Agent B) must be logged in the AI Activity drawer:
    //  - 'Step 1: Tech Lead identified hypertable compression bottleneck.'
    //  - 'Step 2: Database Architect generated typed-column schema.'
    //  - 'Step 3: QA simulated CAN-bus deserialization failures.'"
    const handoffTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const handoffSummary = step.handOffNote || `Step ${step.stepNumber}: ${step.actionSummary || 'Step completed'}`;

    store.recordActivityEvent(chatId, {
      time: handoffTimeStr,
      agentId: currentAgentDef.id,
      agentName: currentAgentDef.name,
      type: 'handoff',
      latency: '25ms',
      summary: handoffSummary,
      metadata: {
        stepNumber: step.stepNumber,
        fromAgent: currentAgentDef.id,
        toAgent: nextAgentDef ? nextAgentDef.id : 'workspace-router'
      }
    });

    // If there is a next agent, log the handoff transition
    if (nextAgentDef) {
      store.recordActivityEvent(chatId, {
        time: handoffTimeStr,
        agentId: 'workspace-router',
        agentName: 'Workspace Router',
        type: 'handoff',
        latency: '15ms',
        summary: `Handoff: ${currentAgentDef.name} → ${nextAgentDef.name} for ${nextStep.role}`
      });
    }

    await delay(250);
  }

  // 3. Synthesize ONE single unified response
  const consolidatedTools = Array.from(toolsUsedSet).join(' + ');
  const toolAttributionString = consolidatedTools ? `Multi-Agent Consensus (${consolidatedTools})` : 'Multi-Agent Consensus';

  const unifiedResponseText = synthesizeUnifiedResponse(
    taskId,
    stepResults,
    primaryDef,
    consensusSummary || 'Collaborative assessment verified across system boundaries. Recommendations ready for implementation.'
  );

  const finalTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // 4. Post ONLY the single consolidated response to the chat stream
  store.addMessage(chatId, {
    type: 'message',
    sender: primaryDef.name,
    agentId: primaryDef.id,
    agentType: 'permanent',
    role: `${primaryDef.role} · Coordinated team synthesis`,
    isAgent: true,
    text: unifiedResponseText,
    toolUsed: toolAttributionString
  });

  // 5. Final completion record in AI Activity drawer
  store.recordActivityEvent(chatId, {
    time: finalTimeStr,
    agentId: 'workspace-router',
    agentName: 'Workspace Router',
    type: 'task_complete',
    latency: '520ms',
    summary: `Multi-agent workflow consolidated (${agentChain.length} steps): single unified response delivered to chat`
  });

  // 6. Clear transient status
  store.clearOrchestrationStatus(chatId);

  return {
    success: true,
    unifiedResponseText,
    primaryAgent: primaryDef,
    stepResults
  };
}

