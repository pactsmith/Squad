// Model Context Protocol (MCP) Mock Execution Runner & Workspace Tool Architecture
// Simulates realistic MCP request/response cycles with latency and audit logging.

export const DEFAULT_WORKSPACE_MCP_CONNECTORS = [
  {
    id: 't-github',
    name: 'GitHub MCP Server',
    desc: 'Issues, Pull Requests, Repository Tree inspection',
    icon: 'code_blocks',
    status: 'Connected',
    permissions: 'Read/Write with Approval Gate',
    endpoint: 'mcp://github.internal.squad.net/v1',
    version: '1.4.2',
    latency: '45ms',
    capabilities: ['issues:read', 'issues:write_gated', 'pull_requests:read', 'repo_tree:inspect'],
    defaultLatency: 215,
    sampleOperations: [
      {
        name: 'inspect_repo_tree',
        label: 'Inspect Repo Tree',
        defaultParams: { repo: 'pactsmith/Squad', branch: 'main', path: 'src/telemetry' },
        simulatedResponse: {
          path: 'src/telemetry',
          nodes: ['ingest_worker.rs', 'buffer_pool.rs', 'can_bus_parser.rs', 'fallback_envelope.rs'],
          commit: 'a89c4f1',
          branch: 'main'
        }
      },
      {
        name: 'fetch_issue',
        label: 'Fetch Issue #482',
        defaultParams: { repo: 'pactsmith/Squad', issueNumber: 482 },
        simulatedResponse: {
          id: 482,
          title: '[Perf] Ingest buffer contention under 14k/s payload spikes',
          state: 'open',
          labels: ['performance', 'high-priority'],
          assignee: 'sachin-varma'
        }
      },
      {
        name: 'list_pull_requests',
        label: 'List Open PRs',
        defaultParams: { repo: 'pactsmith/Squad', state: 'open' },
        simulatedResponse: {
          count: 2,
          items: [
            { number: 483, title: 'feat: add TimescaleDB typed-column compression policy', author: 'database-arch' },
            { number: 484, title: 'fix: enforce CAN-bus fallback envelope', author: 'qa-agent' }
          ]
        }
      }
    ]
  },
  {
    id: 't-postgres',
    name: 'PostgreSQL MCP Server',
    desc: 'Read-only schema queries, EXPLAIN ANALYZE',
    icon: 'database',
    status: 'Connected',
    permissions: 'Read-Only',
    endpoint: 'mcp://timescaledb-cluster.internal:5432/telematics',
    version: '2.11.0',
    latency: '28ms',
    capabilities: ['schema:inspect', 'query:explain_analyze', 'hypertable:partitions'],
    defaultLatency: 140,
    sampleOperations: [
      {
        name: 'explain_analyze',
        label: 'EXPLAIN ANALYZE Query',
        defaultParams: {
          query: 'EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM telemetry_packets WHERE vehicle_id = $1 AND epoch_ns > $2'
        },
        simulatedResponse: {
          planningTime: '1.42ms',
          executionTime: '8.15ms',
          chunkScanned: 'telemetry_packets_chunk_2026_w44',
          bufferHits: 14820,
          indexScan: 'idx_telemetry_vehicle_epoch'
        }
      },
      {
        name: 'inspect_schema',
        label: 'Inspect Hypertable Schema',
        defaultParams: { table: 'telemetry_packets' },
        simulatedResponse: {
          columns: 9,
          typedColumns: [
            'vehicle_id:uuid',
            'epoch_ns:int8',
            'accel_x:float4',
            'accel_y:float4',
            'accel_z:float4',
            'speed_mph:float4',
            'brake_pct:float4',
            'heading:float4'
          ],
          extensionColumn: 'vendor_payload:jsonb (GIN indexed)',
          compression: 'lz4, segment_by: vehicle_id'
        }
      },
      {
        name: 'check_partition_metrics',
        label: 'Check Partition Health',
        defaultParams: { hypertable: 'telemetry_packets' },
        simulatedResponse: {
          activeChunks: 8,
          compressedChunks: 7,
          compressionRatio: '88.4%',
          diskFootprint: '4.2 GB (was 36.1 GB uncompressed)'
        }
      }
    ]
  },
  {
    id: 't-notion',
    name: 'Notion MCP Server',
    desc: 'RFCs, architecture documentation',
    icon: 'description',
    status: 'Connected',
    permissions: 'Read-Only',
    endpoint: 'mcp://notion-api.internal/v1/workspace-docs',
    version: '1.0.8',
    latency: '62ms',
    capabilities: ['pages:search', 'specs:read_rfc', 'docs:sync'],
    defaultLatency: 195,
    sampleOperations: [
      {
        name: 'search_rfc',
        label: 'Search RFC-441',
        defaultParams: { query: 'RFC-441: TimescaleDB Ingestion Envelope' },
        simulatedResponse: {
          documentId: 'rfc-441-telematics-envelope',
          title: 'RFC-441: High-Throughput Connected Fleet Telematics Architecture',
          lastEdited: '2026-10-28',
          status: 'Approved',
          sections: ['1. Problem Statement', '2. TimescaleDB Partition Layout', '3. Fault Envelope Isolation']
        }
      },
      {
        name: 'read_architecture_spec',
        label: 'Read Telemetry Architecture Spec',
        defaultParams: { docId: 'spec-telemetry-v2' },
        simulatedResponse: {
          docId: 'spec-telemetry-v2',
          title: 'Edge Ingest Architecture Specification v2.4',
          author: 'Sachin Varma',
          signOffs: ['Elena Rostova', 'Database Architect']
        }
      }
    ]
  }
];

/**
 * Executes a simulated MCP request/response cycle with realistic latency.
 * Records the invocation into the AI Activity drawer with execution time and parameters.
 *
 * @param {string} chatId - Target workspace chat ID
 * @param {object} request - { toolId, toolName, operation, params, agentId, agentName }
 * @param {object} store - chatStore instance
 * @returns {Promise<object>} Execution result payload
 */
export async function executeMcpRequest(chatId, request = {}, store = null) {
  const {
    toolId,
    toolName,
    operation,
    params = {},
    agentId = 'workspace-router',
    agentName = 'Workspace Router'
  } = request;

  // Find connector configuration
  const connector = DEFAULT_WORKSPACE_MCP_CONNECTORS.find(
    (c) => c.id === toolId || c.name.toLowerCase().includes((toolName || '').toLowerCase())
  ) || {
    id: toolId || 't-generic',
    name: toolName || 'Workspace MCP',
    desc: 'Autonomous workspace capability',
    permissions: 'Read-Only',
    defaultLatency: 160
  };

  const connectorName = toolName || connector.name;
  const opName = operation || connector.sampleOperations?.[0]?.name || 'execute_query';

  // Find simulated output for this operation
  const opConfig = connector.sampleOperations?.find((o) => o.name === opName);
  const simulatedOutput = opConfig?.simulatedResponse || {
    status: 'ok',
    executedAt: new Date().toISOString(),
    payload: params
  };

  // Compute simulated latency with realistic jitter
  const baseLatency = connector.defaultLatency || 160;
  const jitter = Math.floor(Math.random() * 50 - 25);
  const latencyMs = Math.max(35, baseLatency + jitter);
  const latencyStr = `${latencyMs}ms`;

  // Simulate network round-trip delay
  await new Promise((resolve) => setTimeout(resolve, latencyMs));

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const paramKeys = Object.keys(params);
  const paramPreview = paramKeys.length > 0
    ? paramKeys.map((k) => `${k}=${JSON.stringify(params[k])}`).join(', ').substring(0, 70)
    : 'default params';

  // Record invocation in AI Activity drawer with execution time and parameters
  if (store && store.recordActivityEvent) {
    store.recordActivityEvent(chatId, {
      time: timeStr,
      agentId,
      agentName,
      type: 'tool_use',
      toolName: connectorName,
      latency: latencyStr,
      summary: `Executed ${connectorName} (${opName}): ${paramPreview}`,
      metadata: {
        toolId: connector.id,
        operation: opName,
        parameters: params,
        executionTime: latencyStr,
        protocol: 'mcp/1.0',
        status: '200 OK',
        permissions: connector.permissions
      }
    });
  }

  return {
    success: true,
    toolId: connector.id,
    toolName: connectorName,
    operation: opName,
    parameters: params,
    latency: latencyStr,
    latencyMs,
    permissions: connector.permissions,
    result: simulatedOutput,
    timestamp: timeStr
  };
}

/**
 * Pings an MCP server, verifies connection heartbeat, and records latency.
 *
 * @param {string} chatId - Target workspace chat ID
 * @param {string} toolId - Tool connector ID
 * @param {object} store - chatStore instance
 * @returns {Promise<object>} Ping result
 */
export async function pingMcpServer(chatId, toolId, store = null) {
  const connector = DEFAULT_WORKSPACE_MCP_CONNECTORS.find((c) => c.id === toolId);
  const toolName = connector?.name || toolId;

  const baseLatency = connector?.defaultLatency ? Math.floor(connector.defaultLatency / 4) : 32;
  const jitter = Math.floor(Math.random() * 16 - 8);
  const latencyMs = Math.max(12, baseLatency + jitter);
  const latencyStr = `${latencyMs}ms`;

  await new Promise((resolve) => setTimeout(resolve, latencyMs));

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (store && store.recordActivityEvent) {
    store.recordActivityEvent(chatId, {
      time: timeStr,
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'tool_use',
      toolName,
      latency: latencyStr,
      summary: `MCP Heartbeat ping: ${toolName} responded in ${latencyStr} (Status: Connected)`,
      metadata: {
        toolId,
        action: 'heartbeat_ping',
        status: 'Connected',
        latency: latencyStr
      }
    });
  }

  return {
    success: true,
    toolId,
    toolName,
    status: 'Connected',
    latency: latencyStr,
    latencyMs,
    timestamp: timeStr
  };
}
