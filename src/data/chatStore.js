// Shared Chat & Calls Data Store for Synapse Squad Workspace
// Features background multi-agent orchestration, permanent agent pools, and temporary specialists
import { useState, useEffect } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from './agentRegistry.js';
import { evaluateMessageIntent, ROUTING_MODES } from './routerEngine.js';
import { runMultiAgentWorkflow, resolveWorkflowChain } from './orchestrationEngine.js';
import { executeMcpRequest, pingMcpServer, DEFAULT_WORKSPACE_MCP_CONNECTORS } from './mcpRunner.js';

// Initial Multi-Workspace Mock Data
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
    ownerId: 'h-sachin',
    governance: {
      membersCanInvite: true,
      adminOnlyMessaging: false,
      requireAdminApprovalForTasks: true,
      aiRecordingConsentRequired: true,
      allowMemberAgentInvoking: true
    },
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isOwner: true, isAdmin: true, online: true, avatar: 'SV' },
      { id: 'h-aman', name: 'Aman Sharma', role: 'Staff Systems Eng', isSelf: false, isOwner: false, isAdmin: true, online: true, avatar: 'AS' },
      { id: 'h-rahul', name: 'Rahul Sharma', role: 'Staff AI Researcher', isSelf: false, isOwner: false, isAdmin: false, online: true, avatar: 'RS' },
      { id: 'h-priya', name: 'Priya Shah', role: 'Staff Product Manager', isSelf: false, isOwner: false, isAdmin: false, online: true, avatar: 'PS' },
      { id: 'h-neha', name: 'Neha Kapoor', role: 'Staff Systems Architect', isSelf: false, isOwner: false, isAdmin: false, online: true, avatar: 'NK' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['backend-eng', 'qa-agent', 'product-mgr', 'security-agent'],
    temporaryAgents: [
      {
        id: 'database-arch',
        name: 'Database Architect',
        role: 'Database design & optimization',
        status: 'Working',
        invokedBy: 'Router',
        task: 'TimescaleDB hypertable partition schema migration',
        sessionStarted: '12:44 PM'
      }
    ],
    connectedTools: [
      {
        id: 't-github',
        name: 'GitHub MCP Server',
        desc: 'Issues, Pull Requests, Repository Tree inspection',
        status: 'Connected',
        permissions: 'Read/Write with Approval Gate',
        icon: 'code_blocks',
        latency: '45ms',
        endpoint: 'mcp://github.internal.squad.net/v1',
        capabilities: ['issues:read', 'issues:write_gated', 'pull_requests:read', 'repo_tree:inspect']
      },
      {
        id: 't-postgres',
        name: 'PostgreSQL MCP Server',
        desc: 'Read-only schema queries, EXPLAIN ANALYZE',
        status: 'Connected',
        permissions: 'Read-Only',
        icon: 'database',
        latency: '28ms',
        endpoint: 'mcp://timescaledb-cluster.internal:5432/telematics',
        capabilities: ['schema:inspect', 'query:explain_analyze', 'hypertable:partitions']
      },
      {
        id: 't-notion',
        name: 'Notion MCP Server',
        desc: 'RFCs, architecture documentation',
        status: 'Connected',
        permissions: 'Read-Only',
        icon: 'description',
        latency: '62ms',
        endpoint: 'mcp://notion-api.internal/v1/workspace-docs',
        capabilities: ['pages:search', 'specs:read_rfc', 'docs:sync']
      }
    ],
    activities: [
      { id: 'act-7', time: '12:46 PM', agentId: 'database-arch', agentName: 'Database Architect', type: 'task_complete', latency: '320ms', summary: 'Consensus verified: Formulated hybrid typed-column + JSONB partition strategy' },
      { id: 'act-6', time: '12:45 PM', agentId: 'database-arch', agentName: 'Database Architect', type: 'tool_use', toolName: 'PostgreSQL MCP', latency: '240ms', summary: 'Executed PostgreSQL MCP (explain_analyze_partition_scan)' },
      { id: 'act-5', time: '12:44 PM', agentId: 'database-arch', agentName: 'Database Architect', type: 'temporary_invoke', latency: '85ms', summary: 'Temporarily invoked by Router: TimescaleDB hypertable schema migration' },
      { id: 'act-4', time: '12:44 PM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'task_complete', latency: '290ms', summary: 'Confirmed 18,500 pkg/sec buffer batch limit without thread starvation' },
      { id: 'act-3', time: '12:43 PM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'tool_use', toolName: 'PostgreSQL MCP', latency: '210ms', summary: 'Executed PostgreSQL MCP (hypertable_compression_explain)' },
      { id: 'act-2', time: '12:42 PM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'invoke', latency: '40ms', summary: 'Invoked permanent agent for throughput & buffer capacity review' },
      { id: 'act-1', time: '12:42 PM', agentId: 'workspace-router', agentName: 'Workspace Router', type: 'router_analyze', mode: 'MODE_SINGLE_AGENT', latency: '75ms', summary: 'Router evaluated (MODE_SINGLE_AGENT): Telemetry ingest rate and TimescaleDB hypertable compression' }
    ],
    messages: [
      {
        id: 'msg-1',
        time: '12:40 PM',
        type: 'message',
        sender: 'Sachin Varma',
        role: 'Staff Eng · Systems',
        text: 'We are observing a 14,000 pkg/sec peak from the commercial connected fleet telemetry ingress. The raw collision accelerometer packets need schema-less extensions without slowing down hypertable compression. Can we review the database architecture?',
        isSelf: true
      },
      {
        id: 'msg-2',
        time: '12:42 PM',
        type: 'message',
        sender: 'Backend Engineer',
        agentId: 'backend-eng',
        agentType: 'permanent',
        role: 'API & backend systems architecture',
        isAgent: true,
        text: 'I examined the ingest pipeline benchmarks. The ingestion buffer worker pool can comfortably sustain up to 18,500 pkg/sec when batching 50ms windows. However, TimescaleDB compression policies require pre-defined column typing for hypertable chunks, so arbitrary sensor JSON payloads might cause compression bottlenecks.',
        toolUsed: 'PostgreSQL MCP'
      },
      {
        id: 'msg-3',
        time: '12:43 PM',
        type: 'message',
        sender: 'QA Agent',
        agentId: 'qa-agent',
        agentType: 'permanent',
        role: 'Testing, verification & edge cases',
        isAgent: true,
        text: 'I simulated three edge cases: sudden vehicle disconnection during rapid deceleration, out-of-order GPS epoch timestamps, and corrupted CAN bus sensor packets. Ingest drops to zero if deserialization fails on unknown fields unless we enforce a strict fallback envelope.',
        toolUsed: 'Test Runner MCP'
      },
      {
        id: 'msg-4',
        time: '12:44 PM',
        type: 'inline-event',
        icon: '✦',
        text: 'Router invoked Database Architect',
        badge: 'Temporary specialist · Working',
        eventColor: '#0f766e'
      },
      {
        id: 'msg-5',
        time: '12:46 PM',
        type: 'message',
        sender: 'Database Architect',
        agentId: 'database-arch',
        agentType: 'temporary',
        role: 'Database design & optimization',
        isAgent: true,
        text: 'I analyzed the Timescale hypertable schema. We should retain the 8 core indexed telemetry attributes (vehicle_id, epoch_ns, accel_x, accel_y, accel_z, speed_mph, brake_pct, heading) in standard typed columns, and route vendor-specific sensor extensions into a compressed JSONB column with partial GIN indexing. This preserves 100% ingest throughput while maintaining 90% compression ratios.',
        toolUsed: 'PostgreSQL MCP'
      },
      {
        id: 'msg-6',
        time: '12:47 PM',
        type: 'decision-card',
        title: 'Architectural Consensus: TimescaleDB Ingest Pipeline',
        summary: 'Adopt hybrid schema with 8 typed indexed dimensions + compressed JSONB payload. Maintains 14k/s ingest while accommodating vendor telemetry variances.',
        status: 'unresolved',
        author: 'Database Architect',
        votes: { agree: 4, disagree: 0 }
      },
      {
        id: 'msg-7',
        time: '12:48 PM',
        type: 'action-proposal',
        actionType: 'db-migration',
        reference: 'PostgreSQL MCP · Migration #ADT-882',
        proposedBy: 'Database Architect',
        proposedRole: 'Temporary Specialist',
        riskLevel: 'CRITICAL',
        description: 'Agent proposes executing the hypertable schema migration on the production telematics database. This will alter the ingest pipeline schema to add 8 typed columns and attach the compressed JSONB payload extension. This is a destructive state-change and requires explicit human approval before execution.',
        payload: `-- Migration: ADT-882 · TimescaleDB Hypertable Schema Update
-- Target: prod-telematics-db.timescaledb.internal
-- Impact: Adds 8 indexed typed columns + JSONB extension

ALTER TABLE telemetry_packets
  ADD COLUMN vehicle_id      UUID        NOT NULL,
  ADD COLUMN epoch_ns        BIGINT      NOT NULL,
  ADD COLUMN accel_x         FLOAT4,
  ADD COLUMN accel_y         FLOAT4,
  ADD COLUMN accel_z         FLOAT4,
  ADD COLUMN speed_mph       FLOAT4,
  ADD COLUMN brake_pct       FLOAT4,
  ADD COLUMN heading         FLOAT4,
  ADD COLUMN vendor_payload  JSONB       DEFAULT '{}';

SELECT add_compression_policy('telemetry_packets', INTERVAL '7 days');
CREATE INDEX idx_telemetry_vehicle_epoch ON telemetry_packets (vehicle_id, epoch_ns DESC);
CREATE INDEX idx_vendor_payload_gin      ON telemetry_packets USING gin (vendor_payload);`,
        payloadLabel: 'SQL Migration · Preview',
        impactSummary: 'Affects 3 production hypertable partitions · Estimated downtime: 0s (online migration) · Rollback: migration_rollback_882.sql',
        status: 'pending',
        agentId: 'database-arch'
      },
      {
        id: 'msg-8',
        time: '12:49 PM',
        type: 'action-proposal',
        actionType: 'github-issue',
        reference: 'GitHub MCP · Issue #ADT-483',
        proposedBy: 'Backend Engineer',
        proposedRole: 'Permanent Agent',
        riskLevel: 'MEDIUM',
        description: 'Backend Engineer proposes creating a tracked GitHub issue to document the ingestion buffer thread starvation root cause discovered during telemetry benchmarking.',
        payload: `// POST /repos/pactsmith/Squad-Telematics/issues
{
  "title": "[Perf] Ingestion Worker Thread Starvation at 18.5k pkg/sec",
  "body": "## Root Cause\nIngestion buffer thread pool saturates at >18,500 pkg/sec due to lock\ncontention in the batch aggregation stage. Observed during ADT sprint benchmarking.\n\n## Proposed Fix\n- Increase worker pool thread count from 12 → 24\n- Introduce async batch flush with backpressure signal\n\n## Linked RFCs\n- RFC-441: TimescaleDB Hypertable Partition Strategy\n- ADT-882: Schema Migration\n\n## Labels\n[ Performance ] [ Critical ] [ Sprint-Q4 ]",
  "labels": ["performance", "critical", "sprint-q4"],
  "assignees": ["sachin-varma", "aman-sharma"],
  "milestone": 3
}`,
        payloadLabel: 'GitHub API · Issue Payload',
        impactSummary: 'Creates a new tracked issue in pactsmith/Squad-Telematics. Assignees will receive notifications. No code is modified.',
        status: 'pending',
        agentId: 'backend-eng'
      }
    ]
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
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-priya', name: 'Priya Shah', role: 'Staff Product Manager', isSelf: false, isAdmin: true, online: true, avatar: 'PS' },
      { id: 'h-carlos', name: 'Carlos Mendez', role: 'Staff UI Architect', isSelf: false, isAdmin: false, online: true, avatar: 'CM' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['product-mgr', 'research-agent', 'content-strat'],
    temporaryAgents: [
      {
        id: 'market-analyst',
        name: 'Market Analyst',
        role: 'Competitive intelligence & pricing models',
        status: 'Working',
        invokedBy: 'Router',
        task: 'Datadog & Dynatrace competitor tier matrix',
        sessionStarted: '11:15 AM'
      }
    ],
    connectedTools: [
      {
        id: 't-notion',
        name: 'Notion MCP Server',
        desc: 'RFCs, architecture documentation, PRDs',
        status: 'Connected',
        permissions: 'Read-Only',
        icon: 'description',
        latency: '58ms',
        endpoint: 'mcp://notion-api.internal/v1/workspace-docs',
        capabilities: ['pages:search', 'specs:read_rfc', 'docs:sync']
      },
      {
        id: 't-github',
        name: 'GitHub MCP Server',
        desc: 'Issues, Pull Requests, Release tags',
        status: 'Connected',
        permissions: 'Read/Write with Approval Gate',
        icon: 'code_blocks',
        latency: '48ms',
        endpoint: 'mcp://github.internal.squad.net/v1',
        capabilities: ['issues:read', 'issues:write_gated', 'milestones:read']
      }
    ],
    activities: [
      { id: 'act-pl-1', time: '11:12 AM', agentId: 'workspace-router', agentName: 'Workspace Router', type: 'router_analyze', summary: 'Analyzed request: Enterprise launch positioning and competitive differentiation' },
      { id: 'act-pl-2', time: '11:12 AM', agentId: 'product-mgr', agentName: 'Product Manager', type: 'invoke', summary: 'Invoked by Router' },
      { id: 'act-pl-3', time: '11:13 AM', agentId: 'content-strat', agentName: 'Content Strategist', type: 'invoke', summary: 'Invoked by Router' },
      { id: 'act-pl-4', time: '11:15 AM', agentId: 'market-analyst', agentName: 'Market Analyst', type: 'temporary_invoke', summary: 'Temporarily invoked for competitor pricing benchmark' },
      { id: 'act-pl-5', time: '11:16 AM', agentId: 'market-analyst', agentName: 'Market Analyst', type: 'tool_use', summary: 'Used Notion MCP (search_gtm_research_pages)', toolName: 'Notion MCP' },
      { id: 'act-pl-6', time: '11:18 AM', agentId: 'market-analyst', agentName: 'Market Analyst', type: 'task_complete', summary: 'Completed task: Compiled tier benchmark table' }
    ],
    messages: [
      {
        id: 'msg-pl-1',
        time: '11:10 AM',
        type: 'message',
        sender: 'Sachin Varma',
        role: 'Staff Eng · Systems',
        text: 'How should we message our autonomous background agent orchestration against incumbent tools like Datadog Bits and Dynatrace Davis for the enterprise tier?',
        isSelf: true
      },
      {
        id: 'msg-pl-2',
        time: '11:12 AM',
        type: 'message',
        sender: 'Product Manager',
        agentId: 'product-mgr',
        agentType: 'permanent',
        role: 'Product scope, user stories & metrics',
        isAgent: true,
        text: 'Our primary differentiator is zero manual agent switching and sub-second background orchestration. Users don’t want another tool where they have to select "@Agent" on every single turn—they want autonomous team collaboration where the right specialist steps in automatically.',
        toolUsed: 'Notion MCP'
      },
      {
        id: 'msg-pl-3',
        time: '11:14 AM',
        type: 'message',
        sender: 'Content Strategist',
        agentId: 'content-strat',
        agentType: 'permanent',
        role: 'Messaging, developer docs & narrative',
        isAgent: true,
        text: 'I drafted the core hero messaging: "Invisible AI Orchestration for Modern Engineering Teams". Developers converse in normal natural language while the Router quietly coordinates permanent squad members and temporary specialists in the background.'
      },
      {
        id: 'msg-pl-4',
        time: '11:15 AM',
        type: 'inline-event',
        icon: '✦',
        text: 'Router invoked Market Analyst',
        badge: 'Temporary specialist · Working',
        eventColor: '#a16207'
      },
      {
        id: 'msg-pl-5',
        time: '11:18 AM',
        type: 'message',
        sender: 'Market Analyst',
        agentId: 'market-analyst',
        agentType: 'temporary',
        role: 'Competitive intelligence & pricing models',
        isAgent: true,
        text: 'Competitive analysis summary: Datadog Bits charges $30/seat and requires manual @-mentions. Dynatrace Davis is limited to anomaly notifications. Synapse provides true multi-agent background orchestration with permanent squad pools, making our $99/seat Team Tier 3.4x more cost-efficient.',
        toolUsed: 'Notion MCP'
      }
    ]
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
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-elena', name: 'Elena Rostova', role: 'Lead Architect', isSelf: false, isAdmin: true, online: true, avatar: 'ER' },
      { id: 'h-vikram', name: 'Vikram Patel', role: 'DevOps Lead', isSelf: false, isAdmin: false, online: true, avatar: 'VP' },
      { id: 'h-david', name: 'David Kim', role: 'SRE Principal', isSelf: false, isAdmin: false, online: false, avatar: 'DK' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['backend-eng', 'frontend-eng', 'qa-agent'],
    temporaryAgents: [
      {
        id: 'performance-analyst',
        name: 'Performance Analyst',
        role: 'System performance & latency analysis',
        status: 'Working',
        invokedBy: 'Router',
        task: 'P99 ingestion latency flamegraph profiling',
        sessionStarted: '10:05 AM'
      }
    ],
    connectedTools: [
      {
        id: 't-postgres',
        name: 'PostgreSQL MCP Server',
        desc: 'Read-only schema queries, EXPLAIN ANALYZE',
        status: 'Connected',
        permissions: 'Read-Only',
        icon: 'database',
        latency: '22ms',
        endpoint: 'mcp://timescaledb-cluster.internal:5432/telematics',
        capabilities: ['schema:inspect', 'query:explain_analyze', 'hypertable:partitions']
      },
      {
        id: 't-github',
        name: 'GitHub MCP Server',
        desc: 'Issues, Pull Requests, Repository Tree inspection',
        status: 'Connected',
        permissions: 'Read/Write with Approval Gate',
        icon: 'code_blocks',
        latency: '45ms',
        endpoint: 'mcp://github.internal.squad.net/v1',
        capabilities: ['issues:read', 'issues:write_gated', 'pull_requests:read', 'repo_tree:inspect']
      },
      {
        id: 't-k8s',
        name: 'Kubernetes MCP Server',
        desc: 'Pod autoscaling & cluster node telemetry',
        status: 'Connected',
        permissions: 'Read/Write with Approval Gate',
        icon: 'hub',
        latency: '34ms',
        endpoint: 'mcp://k8s-cluster.internal:6443/v1',
        capabilities: ['pods:read', 'telemetry:read', 'deployment:scale_gated']
      }
    ],
    activities: [
      { id: 'act-cp-1', time: '10:02 AM', agentId: 'workspace-router', agentName: 'Workspace Router', type: 'router_analyze', summary: 'Analyzed request: Kafka partition rebalance latency spikes' },
      { id: 'act-cp-2', time: '10:02 AM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'invoke', summary: 'Invoked by Router' },
      { id: 'act-cp-3', time: '10:05 AM', agentId: 'performance-analyst', agentName: 'Performance Analyst', type: 'temporary_invoke', summary: 'Temporarily invoked for GC flamegraph analysis' },
      { id: 'act-cp-4', time: '10:08 AM', agentId: 'performance-analyst', agentName: 'Performance Analyst', type: 'task_complete', summary: 'Completed task: G1GC tuning proposal drafted' }
    ],
    messages: [
      {
        id: 'msg-cp-1',
        time: '10:00 AM',
        type: 'message',
        sender: 'Elena Rostova',
        role: 'Lead Architect',
        text: 'The multi-tenant Kafka broker partition rebalancing is causing brief P99 latency spikes during node failovers. Can we inspect the thread pools?'
      },
      {
        id: 'msg-cp-2',
        time: '10:03 AM',
        type: 'message',
        sender: 'Backend Engineer',
        agentId: 'backend-eng',
        agentType: 'permanent',
        role: 'API & backend systems architecture',
        isAgent: true,
        text: 'We can throttle partition reassignment bandwidth to 50MB/s and reduce `leader.imbalance.per.broker.percentage` to 1%. This prevents saturation of the inter-broker network interface.'
      },
      {
        id: 'msg-cp-3',
        time: '10:05 AM',
        type: 'inline-event',
        icon: '✦',
        text: 'Router invoked Performance Analyst',
        badge: 'Temporary specialist · Working',
        eventColor: '#6d28d9'
      },
      {
        id: 'msg-cp-4',
        time: '10:08 AM',
        type: 'message',
        sender: 'Performance Analyst',
        agentId: 'performance-analyst',
        agentType: 'temporary',
        role: 'System performance & latency analysis',
        isAgent: true,
        text: 'CPU flamegraphs indicate JVM stop-the-world pauses account for 82% of the tail latency during rebalancing. Increasing G1GC young gen size from 4GB to 8GB eliminates 95% of the latency jitter without increasing heap footprint.'
      }
    ]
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
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-maya', name: 'Maya Lin', role: 'Chief Infosec Officer', isSelf: false, isAdmin: true, online: true, avatar: 'ML' },
      { id: 'h-wayne', name: 'Inspector Wayne', role: 'Lead Compliance Auditor', isSelf: false, isAdmin: false, online: false, avatar: 'IW' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['security-agent', 'compliance-agent'],
    temporaryAgents: [
      {
        id: 'vuln-researcher',
        name: 'Vulnerability Researcher',
        role: 'CVE exploit surface & dependency review',
        status: 'Working',
        invokedBy: 'Router',
        task: 'OpenSSL 3.2 cipher suite & CVE check',
        sessionStarted: '09:20 AM'
      }
    ],
    connectedTools: [
      {
        id: 't-github',
        name: 'GitHub MCP Server',
        desc: 'Security advisories & secret scanning audit',
        status: 'Connected',
        permissions: 'Read-Only',
        icon: 'code_blocks',
        latency: '42ms',
        endpoint: 'mcp://github.internal.squad.net/v1',
        capabilities: ['advisories:read', 'security:inspect']
      },
      {
        id: 't-vault',
        name: 'Vault KMS MCP Server',
        desc: 'Hardware security keys & token rotation',
        status: 'Connected',
        permissions: 'Read/Write with Approval Gate',
        icon: 'key',
        latency: '15ms',
        endpoint: 'mcp://vault.internal.squad.net:8200/v1',
        capabilities: ['keys:verify', 'tokens:rotate_gated']
      },
      {
        id: 't-notion',
        name: 'Notion MCP Server',
        desc: 'Compliance policies & SOC2 security RFCs',
        status: 'Connected',
        permissions: 'Read-Only',
        icon: 'description',
        latency: '55ms',
        endpoint: 'mcp://notion-api.internal/v1/workspace-docs',
        capabilities: ['specs:read_rfc', 'compliance:inspect']
      }
    ],
    activities: [
      { id: 'act-sec-1', time: '09:18 AM', agentId: 'workspace-router', agentName: 'Workspace Router', type: 'router_analyze', summary: 'Analyzed request: SOC2 credential rotation audit' },
      { id: 'act-sec-2', time: '09:18 AM', agentId: 'security-agent', agentName: 'Security Agent', type: 'invoke', summary: 'Invoked by Router' },
      { id: 'act-sec-3', time: '09:20 AM', agentId: 'vuln-researcher', agentName: 'Vulnerability Researcher', type: 'temporary_invoke', summary: 'Temporarily invoked for container CVE audit' },
      { id: 'act-sec-4', time: '09:22 AM', agentId: 'vuln-researcher', agentName: 'Vulnerability Researcher', type: 'task_complete', summary: 'Completed task: 0 critical vulnerabilities found' }
    ],
    messages: [
      {
        id: 'msg-sec-1',
        time: '09:15 AM',
        type: 'message',
        sender: 'Maya Lin',
        role: 'Chief Infosec Officer',
        text: 'We have our SOC2 Type II audit review this Friday. Can we verify that zero-trust rotation keys and dependency scanners are clean?'
      },
      {
        id: 'msg-sec-2',
        time: '09:18 AM',
        type: 'message',
        sender: 'Security Agent',
        agentId: 'security-agent',
        agentType: 'permanent',
        role: 'Zero-trust policies & credential governance',
        isAgent: true,
        text: 'All ephemeral session tokens are rotated every 4 hours via HashiCorp Vault KMS. Transit encryption employs TLS 1.3 with AES-256-GCM. No private keys touch non-volatile storage.',
        toolUsed: 'Vault KMS MCP'
      },
      {
        id: 'msg-sec-3',
        time: '09:19 AM',
        type: 'message',
        sender: 'Compliance Agent',
        agentId: 'compliance-agent',
        agentType: 'permanent',
        role: 'SOC2, audit logs & data residency',
        isAgent: true,
        text: 'Audit logging verifies 100% SHA-256 HMAC integrity. Every administrative access event is replicated across dual geographic regions in compliance with CC6.1 and CC6.6.'
      },
      {
        id: 'msg-sec-4',
        time: '09:20 AM',
        type: 'inline-event',
        icon: '✦',
        text: 'Router invoked Vulnerability Researcher',
        badge: 'Temporary specialist · Working',
        eventColor: '#b91c1c'
      },
      {
        id: 'msg-sec-5',
        time: '09:22 AM',
        type: 'message',
        sender: 'Vulnerability Researcher',
        agentId: 'vuln-researcher',
        agentType: 'temporary',
        role: 'CVE exploit surface & dependency review',
        isAgent: true,
        text: 'Scanned 284 production dependencies. Zero critical CVSS vulnerabilities detected in the base Ubuntu container images or runtime libraries.'
      }
    ]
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
    humans: [
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng', isSelf: true, isAdmin: false, online: true, avatar: 'SV' },
      { id: 'h-carlos', name: 'Carlos Mendez', role: 'Staff UI Architect', isSelf: false, isAdmin: true, online: true, avatar: 'CM' },
      { id: 'h-aisha', name: 'Aisha Noor', role: 'Design Technologist', isSelf: false, isAdmin: false, online: true, avatar: 'AN' }
    ],
    router: {
      id: 'workspace-router',
      name: 'Workspace Router',
      role: 'Background orchestration',
      status: 'Active'
    },
    permanentAgentIds: ['ux-designer', 'design-systems'],
    temporaryAgents: [
      {
        id: 'a11y-spec',
        name: 'Accessibility Specialist',
        role: 'WCAG compliance, screen readers & focus states',
        status: 'Working',
        invokedBy: 'Router',
        task: 'WAI-ARIA 1.2 landmark & focus trap check',
        sessionStarted: '08:45 AM'
      }
    ],
    connectedTools: [
      { id: 't-figma', name: 'Figma MCP Server', desc: 'Token extraction & asset sync', status: 'Connected', icon: 'palette' }
    ],
    activities: [
      { id: 'act-fa-1', time: '08:40 AM', agentId: 'workspace-router', agentName: 'Workspace Router', type: 'router_analyze', summary: 'Analyzed request: Design system contrast and ivory canvas aesthetics' },
      { id: 'act-fa-2', time: '08:41 AM', agentId: 'ux-designer', agentName: 'UX Designer', type: 'invoke', summary: 'Invoked by Router' },
      { id: 'act-fa-3', time: '08:45 AM', agentId: 'a11y-spec', agentName: 'Accessibility Specialist', type: 'temporary_invoke', summary: 'Temporarily invoked for WCAG AA validation' },
      { id: 'act-fa-4', time: '08:48 AM', agentId: 'a11y-spec', agentName: 'Accessibility Specialist', type: 'task_complete', summary: 'Completed task: Contrast ratios verified at 5.2:1' }
    ],
    messages: [
      {
        id: 'msg-fa-1',
        time: '08:35 AM',
        type: 'message',
        sender: 'Carlos Mendez',
        role: 'Staff UI Architect',
        text: 'We are standardizing our Anthropic Ivory #FAF9F5 light canvas tokens across all right-hand contextual panels. How do the agent accents contrast against the warm cream background?'
      },
      {
        id: 'msg-fa-2',
        time: '08:41 AM',
        type: 'message',
        sender: 'UX Designer',
        agentId: 'ux-designer',
        agentType: 'permanent',
        role: 'User flows, ergonomics & interaction architecture',
        isAgent: true,
        text: 'The warm cream canvas #FAF9F5 pairs harmoniously with subdued, sophisticated accent colors (deep indigo, forest sage, warm amber, rosewood, deep teal). Subtle left-accent borders on message cards provide immediate agent distinction without visual fatigue.'
      },
      {
        id: 'msg-fa-3',
        time: '08:45 AM',
        type: 'inline-event',
        icon: '✦',
        text: 'Router invoked Accessibility Specialist',
        badge: 'Temporary specialist · Working',
        eventColor: '#4d7c0f'
      },
      {
        id: 'msg-fa-4',
        time: '08:48 AM',
        type: 'message',
        sender: 'Accessibility Specialist',
        agentId: 'a11y-spec',
        agentType: 'temporary',
        role: 'WCAG compliance, screen readers & focus states',
        isAgent: true,
        text: 'WCAG AA validation complete: All agent text accents exceed 5.2:1 contrast against #FAF9F5 and card backgrounds. Color is never the sole visual indicator—each agent card includes the agent name, icon, and PERMANENT/TEMPORARY badge.'
      }
    ]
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
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, online: true, avatar: 'SV' },
      { id: 'h-rahul', name: 'Rahul Sharma', role: 'Staff AI Researcher', isSelf: false, online: true, avatar: 'RS' }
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
    messages: [
      {
        id: 'msg-rh-1',
        time: 'Yesterday',
        type: 'message',
        sender: 'Rahul Sharma',
        role: 'Staff AI Researcher',
        text: 'Hey Sachin, let me know when you are ready to review the multi-agent router orchestration logic. We can test it directly on the telemetry cluster.'
      }
    ]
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
      { id: 'h-sachin', name: 'Sachin Varma', role: 'Staff Eng · Systems', isSelf: true, online: true, avatar: 'SV' },
      { id: 'h-neha', name: 'Neha Kapoor', role: 'Staff Systems Architect', isSelf: false, online: true, avatar: 'NK' }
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
    messages: [
      {
        id: 'msg-nk-1',
        time: '10:15 AM',
        type: 'message',
        sender: 'Neha Kapoor',
        role: 'Staff Systems Architect',
        text: 'Hi Sachin, edge telemetry models are verified. Let me know if you want to hop on a call.'
      }
    ]
  }
};

// Global consolidated call records
let globalCalls = [];

// Helper to hydrate chat with derived agents array for backward compatibility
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
    isSelf: h.id === activeUserId
  }));
  return {
    ...chat,
    governance,
    humans,
    agents: [...permanentAgents, ...tempAgents]
  };
}

let activeUserId = 'h-sachin';
let storeChats = { ...INITIAL_CHATS };
let storeOrchestrationStatus = {};
let listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export const chatStore = {
  getOrchestrationStatus(chatId) {
    return storeOrchestrationStatus[chatId] || {
      isWorking: false,
      mode: null,
      agentName: null,
      statusText: null,
      icon: null
    };
  },

  setOrchestrationStatus(chatId, status) {
    storeOrchestrationStatus[chatId] = {
      ...(storeOrchestrationStatus[chatId] || {}),
      ...status
    };
    emitChange();
  },

  clearOrchestrationStatus(chatId) {
    storeOrchestrationStatus[chatId] = {
      isWorking: false,
      mode: null,
      agentName: null,
      statusText: null,
      icon: null
    };
    emitChange();
  },
  getChats() {
    const result = {};
    for (const [id, chat] of Object.entries(storeChats)) {
      result[id] = hydrateChat(chat);
    }
    return result;
  },

  getChat(chatId) {
    return hydrateChat(storeChats[chatId]) || null;
  },

  getAllCalls() {
    return globalCalls;
  },

  // Add message or event to chat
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

  // Update a message
  updateMessage(chatId, messageId, updates) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: storeChats[chatId].messages.map((m) => (m.id === messageId ? { ...m, ...updates } : m))
    };
    emitChange();
  },

  // Toggle emoji reaction on a message
  toggleReaction(chatId, messageId, emoji, userName) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      messages: storeChats[chatId].messages.map((m) => {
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

  // ── WORKSPACE MODEL CONTEXT PROTOCOL (MCP) TOOL MANAGEMENT ────────
  // Returns the live list of configured workspace MCP tools
  getConnectedTools(chatId) {
    if (!storeChats[chatId]) return [];
    return storeChats[chatId].connectedTools || [];
  },

  // Update tool online status ('Connected' | 'Idle')
  updateToolStatus(chatId, toolId, nextStatus) {
    if (!storeChats[chatId]) return false;
    const tools = storeChats[chatId].connectedTools || [];
    const tool = tools.find((t) => t.id === toolId);
    if (!tool) return false;

    storeChats[chatId] = {
      ...storeChats[chatId],
      connectedTools: tools.map((t) => (t.id === toolId ? { ...t, status: nextStatus } : t))
    };

    this.recordActivityEvent(chatId, {
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'tool_use',
      latency: '15ms',
      toolName: tool.name,
      summary: `Workspace MCP connector [${tool.name}] status updated to: ${nextStatus}`,
      metadata: { toolId, status: nextStatus }
    });

    emitChange();
    return true;
  },

  // Update tool permission model ('Read-Only' | 'Read/Write with Approval Gate')
  updateToolPermissions(chatId, toolId, nextPermissions) {
    if (!storeChats[chatId]) return false;
    const tools = storeChats[chatId].connectedTools || [];
    const tool = tools.find((t) => t.id === toolId);
    if (!tool) return false;

    storeChats[chatId] = {
      ...storeChats[chatId],
      connectedTools: tools.map((t) => (t.id === toolId ? { ...t, permissions: nextPermissions } : t))
    };

    this.recordActivityEvent(chatId, {
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'tool_use',
      latency: '12ms',
      toolName: tool.name,
      summary: `Workspace MCP connector [${tool.name}] permissions set to: ${nextPermissions}`,
      metadata: { toolId, permissions: nextPermissions }
    });

    emitChange();
    return true;
  },

  // Mock execution runner: simulates MCP request/response cycle with latency & audit logging
  async executeMcpTool(chatId, request) {
    if (!storeChats[chatId]) return null;
    return executeMcpRequest(chatId, request, this);
  },

  // Heartbeat ping test for an MCP server
  async pingMcpServer(chatId, toolId) {
    if (!storeChats[chatId]) return null;
    const res = await pingMcpServer(chatId, toolId, this);
    if (res?.latency) {
      const tools = storeChats[chatId].connectedTools || [];
      storeChats[chatId] = {
        ...storeChats[chatId],
        connectedTools: tools.map((t) => (t.id === toolId ? { ...t, latency: res.latency, status: 'Connected' } : t))
      };
      emitChange();
    }
    return res;
  },

    // Programmatic trigger for background multi-agent collaboration workflow
  runMultiAgentWorkflow(chatId, taskId, agentChain, options = {}) {
    if (!storeChats[chatId]) return null;
    return runMultiAgentWorkflow(taskId, agentChain, {
      chatId,
      store: this,
      chat: storeChats[chatId],
      ...options
    });
  },

  // Record an operational activity event in the AI Activity audit pipeline
  recordActivityEvent(chatId, event) {
    if (!storeChats[chatId]) return null;
    const timestamp = event.timestamp || event.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const agentDef = ALL_AGENTS[event.agentId] || null;
    const agentName = event.agentName || (event.agentId === 'workspace-router' ? 'Workspace Router' : (agentDef?.name || event.agentId));

    const newAct = {
      id: event.id || `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: event.type || 'operational_event', // 'router_analyze' | 'invoke' | 'tool_use' | 'temporary_invoke' | 'session_end' | 'task_complete' | 'pool_update' | 'approval_granted'
      agentId: event.agentId || 'workspace-router',
      agentName,
      summary: event.summary || 'Operational event executed',
      toolName: event.toolName || null,
      latency: event.latency || null, // e.g. '180ms', '240ms'
      mode: event.mode || null, // e.g. 'MODE_MULTI_AGENT', 'MODE_FALLBACK_SPECIALIST'
      status: event.status || 'success', // 'success' | 'running' | 'completed' | 'info'
      timestamp,
      time: timestamp,
      createdAt: Date.now(),
      metadata: event.metadata || null
    };

    // Prepend so that the AI Activity drawer displays reverse-chronological order (newest first)
    storeChats[chatId] = {
      ...storeChats[chatId],
      activities: [newAct, ...(storeChats[chatId].activities || [])]
    };

    emitChange();
    return newAct;
  },

  // Backward compatibility alias for addActivity
  addActivity(chatId, activity) {
    return this.recordActivityEvent(chatId, activity);
  },

  // ─────────────────────────────────────────────────────────────────────
  // HUMAN-IN-THE-LOOP ACTION APPROVAL GATE
  // Handles the 3 possible decisions on an Action Proposal Card:
  //   'approve'  → execute & log result to AI Activity drawer
  //   'reject'   → abort & record cancellation event
  //   'edit'     → update payload parameters (card stays pending)
  // ─────────────────────────────────────────────────────────────────────
  handleActionApproval(chatId, actionId, decision, userId = activeUserId, editedPayload = null) {
    const chat = storeChats[chatId];
    if (!chat) return { success: false, reason: 'chat_not_found' };

    const msgIndex = chat.messages.findIndex((m) => m.id === actionId);
    if (msgIndex === -1) return { success: false, reason: 'action_not_found' };

    const msg = chat.messages[msgIndex];
    if (msg.status === 'approved' || msg.status === 'rejected') {
      return { success: false, reason: 'already_settled' };
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const user = chat.humans?.find((h) => h.id === userId) || { name: userId, id: userId };
    const userName = user.name || userId;

    // ── APPROVE decision ──────────────────────────────────────────────
    if (decision === 'approve') {
      const payloadToExecute = editedPayload ?? msg.payload;

      // Simulate execution outcome (unique per action type)
      const resultMap = {
        'github-issue': { tag: 'Issue #ADT-483 Created', latency: '320ms' },
        'github-pr': { tag: 'PR Created & Linked', latency: '280ms' },
        'github-commit': { tag: 'Commit Pushed', latency: '350ms' },
        'db-migration': { tag: 'Migration ADT-882 Applied', latency: '1.84s' },
        'db-query': { tag: 'Query Executed', latency: '95ms' },
        'deployment': { tag: 'Deployment Triggered', latency: '520ms' },
        'notion-write': { tag: 'Notion Page Updated', latency: '180ms' },
        'webhook': { tag: 'Webhook Delivered (200 OK)', latency: '145ms' }
      };
      const result = resultMap[msg.actionType] || { tag: 'Executed', latency: '200ms' };

      const updatedMsg = {
        ...msg,
        status: 'approved',
        approvedBy: userName,
        executedAt: timeStr,
        executedPayload: payloadToExecute,
        resultTag: result.tag,
        executionLatency: result.latency
      };

      const updatedMessages = [...chat.messages];
      updatedMessages[msgIndex] = updatedMsg;

      storeChats[chatId] = {
        ...storeChats[chatId],
        messages: updatedMessages
      };

      // Log approval to AI Activity drawer
      this.recordActivityEvent(chatId, {
        agentId: msg.agentId || 'workspace-router',
        agentName: msg.proposedBy || 'Agent',
        type: 'approval_granted',
        latency: result.latency,
        toolName: msg.reference || msg.actionType,
        summary: `Human-in-the-loop gate passed: ${userName} approved "${msg.reference || msg.actionType}". Execution: ${result.tag}`,
        metadata: { actionId, decision: 'approve', approvedBy: userName }
      });

      emitChange();
      return { success: true, decision: 'approved', resultTag: result.tag, executionLatency: result.latency };
    }

    // ── REJECT decision ───────────────────────────────────────────────
    if (decision === 'reject') {
      const updatedMsg = {
        ...msg,
        status: 'rejected',
        rejectedBy: userName,
        rejectedAt: timeStr
      };

      const updatedMessages = [...chat.messages];
      updatedMessages[msgIndex] = updatedMsg;

      storeChats[chatId] = {
        ...storeChats[chatId],
        messages: updatedMessages
      };

      // Log rejection event to AI Activity drawer
      this.recordActivityEvent(chatId, {
        agentId: msg.agentId || 'workspace-router',
        agentName: msg.proposedBy || 'Agent',
        type: 'approval_rejected',
        latency: '0ms',
        toolName: msg.reference || msg.actionType,
        summary: `Action BLOCKED by ${userName}: "${msg.reference || msg.actionType}" was rejected. Execution aborted — no external state was modified.`,
        metadata: { actionId, decision: 'reject', rejectedBy: userName }
      });

      emitChange();
      return { success: true, decision: 'rejected' };
    }

    // ── EDIT decision (update payload, card stays pending) ────────────
    if (decision === 'edit' && editedPayload !== null) {
      const updatedMsg = { ...msg, payload: editedPayload };
      const updatedMessages = [...chat.messages];
      updatedMessages[msgIndex] = updatedMsg;

      storeChats[chatId] = {
        ...storeChats[chatId],
        messages: updatedMessages
      };

      emitChange();
      return { success: true, decision: 'edited' };
    }

    return { success: false, reason: 'unknown_decision' };
  },

  // Update the permanent agent pool for a group/workspace with RBAC guard
  updatePermanentPool(chatId, newAgentIds, userId = activeUserId) {
    if (!storeChats[chatId]) return false;
    const role = this.getUserRole(chatId, userId);
    if (role !== 'owner' && role !== 'admin') {
      console.warn('RBAC Guard: Only Squad Admins and the Squad Owner can configure the permanent agent pool.');
      return false;
    }

    const prevPool = storeChats[chatId].permanentAgentIds || [];
    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: newAgentIds
    };

    // Log operational event to AI Activity drawer
    this.addActivity(chatId, {
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'pool_update',
      summary: `Permanent pool updated by ${userId}: ${newAgentIds.length} agents configured (was ${prevPool.length})`
    });

    emitChange();
    return true;
  },

  // Add a single agent to the permanent agent pool (RBAC guarded)
  addPermanentAgent(chatId, agentId, userId = activeUserId) {
    if (!storeChats[chatId]) return false;
    const role = this.getUserRole(chatId, userId);
    if (role !== 'owner' && role !== 'admin') {
      console.warn('RBAC Guard: Only Squad Admins and the Squad Owner can add permanent agents.');
      return false;
    }

    const currentPool = storeChats[chatId].permanentAgentIds || [];
    if (currentPool.includes(agentId)) return true;

    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: [...currentPool, agentId]
    };

    const agentDef = ALL_AGENTS[agentId] || { name: agentId };
    this.addActivity(chatId, {
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'agent_added',
      summary: `Added ${agentDef.name} to permanent workspace roster`
    });

    emitChange();
    return true;
  },

  // Remove an agent from the permanent agent pool (RBAC guarded)
  removePermanentAgent(chatId, agentId, userId = activeUserId) {
    if (!storeChats[chatId]) return false;
    const role = this.getUserRole(chatId, userId);
    if (role !== 'owner' && role !== 'admin') {
      console.warn('RBAC Guard: Only Squad Admins and the Squad Owner can remove permanent agents.');
      return false;
    }

    const currentPool = storeChats[chatId].permanentAgentIds || [];
    if (!currentPool.includes(agentId)) return true;

    storeChats[chatId] = {
      ...storeChats[chatId],
      permanentAgentIds: currentPool.filter((id) => id !== agentId)
    };

    const agentDef = ALL_AGENTS[agentId] || { name: agentId };
    this.addActivity(chatId, {
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'agent_removed',
      summary: `Removed ${agentDef.name} from permanent workspace roster`
    });

    emitChange();
    return true;
  },

  // Summon an on-demand temporary specialist
  summonTemporarySpecialist(chatId, specialistId, task = 'Ad-hoc requirement consultation', userId = activeUserId) {
    if (!storeChats[chatId]) return false;
    const specialistDef = ALL_AGENTS[specialistId] || { id: specialistId, name: specialistId, role: 'Specialist' };
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    this.addTemporarySpecialist(chatId, {
      id: specialistDef.id,
      name: specialistDef.name,
      role: specialistDef.role,
      status: 'Working',
      invokedBy: userId === 'workspace-router' ? 'Router' : `Admin (${userId})`,
      task,
      sessionStarted: timeStr
    });

    // Compact transient inline system event in chat
    this.addMessage(chatId, {
      type: 'inline-event',
      icon: '✦',
      text: `Router invoked ${specialistDef.name}`,
      badge: 'Temporary Specialist · Working',
      eventColor: getAgentVisualIdentity(specialistDef.id).accentColor
    });

    this.addActivity(chatId, {
      time: timeStr,
      agentId: specialistDef.id,
      agentName: specialistDef.name,
      type: 'temporary_invoke',
      summary: `Temporarily invoked: ${task}`
    });

    emitChange();
    return true;
  },

  // Dismiss a temporary specialist session
  dismissSpecialist(chatId, specialistId, userId = activeUserId) {
    if (!storeChats[chatId]) return false;
    const current = storeChats[chatId].temporaryAgents || [];
    const specialist = current.find((a) => a.id === specialistId);
    const specialistName = specialist?.name || specialistId;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    this.removeTemporarySpecialist(chatId, specialistId);

    // Compact transient inline event in chat
    this.addMessage(chatId, {
      type: 'inline-event',
      icon: '✓',
      text: `${specialistName} session ended`,
      badge: 'Temporary Session Ended',
      eventColor: '#059669'
    });

    this.addActivity(chatId, {
      time: timeStr,
      agentId: specialistId,
      agentName: specialistName,
      type: 'session_end',
      summary: `Temporary session terminated by ${userId}`
    });

    emitChange();
    return true;
  },

  // Low-level helper: Add a temporary specialist to the chat store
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

  // Low-level helper: Complete and remove temporary specialist from active list
  removeTemporarySpecialist(chatId, specialistId) {
    if (!storeChats[chatId]) return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      temporaryAgents: (storeChats[chatId].temporaryAgents || []).filter((a) => a.id !== specialistId)
    };
    emitChange();
  },

  // Trigger background orchestration driven by the central Workspace Router Engine
  triggerBackgroundOrchestration(chatId, userText) {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const availableSpecialistIds = ['database-arch', 'performance-analyst', 'market-analyst', 'a11y-spec', 'vuln-researcher'];

    // 1. Evaluate intent through the Central Conversational Intelligence & Router Engine
    const decision = evaluateMessageIntent(
      userText,
      chat,
      chat.permanentAgentIds || [],
      availableSpecialistIds
    );

    // 2. Set initial transient indicator
    if (decision.mode !== ROUTING_MODES.SILENT) {
      this.setOrchestrationStatus(chatId, {
        isWorking: true,
        mode: decision.mode,
        agentName: 'Workspace Router',
        statusText: decision.statusText || 'Workspace Router is evaluating intent...',
        icon: 'hub'
      });
    }

    // 3. AI Activity record (Router audit trail without leaking private chain-of-thought)
    this.recordActivityEvent(chatId, {
      time: timeStr,
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'router_analyze',
      mode: decision.mode,
      latency: `${Math.floor(Math.random() * 25 + 50)}ms`,
      summary: `Router evaluated (${decision.mode}): ${decision.intent}`
    });

    // -----------------------------------------------------------------
    // MODE 1: SILENT (No intervention for human banter/acknowledgments)
    // -----------------------------------------------------------------
    if (decision.mode === ROUTING_MODES.SILENT) {
      setTimeout(() => {
        this.clearOrchestrationStatus(chatId);
      }, 350);
      return;
    }

    // -----------------------------------------------------------------
    // MODE 2: DIRECT_ROUTER (Lightweight squad meta-queries)
    // -----------------------------------------------------------------
    if (decision.mode === ROUTING_MODES.DIRECT_ROUTER) {
      setTimeout(() => {
        this.addMessage(chatId, {
          type: 'message',
          sender: 'Workspace Router',
          agentId: 'workspace-router',
          agentType: 'router',
          role: 'Conversational Intelligence',
          isAgent: true,
          text: decision.directReplyText || 'Workspace Router standing by.'
        });

        this.recordActivityEvent(chatId, {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agentId: 'workspace-router',
          agentName: 'Workspace Router',
          type: 'task_complete',
          latency: '95ms',
          summary: 'Direct response provided for workspace query'
        });

        this.clearOrchestrationStatus(chatId);
      }, 700);
      return;
    }

    // -----------------------------------------------------------------
    // MODE 3: MULTI_AGENT (Coordinated background multi-agent execution)
    // -----------------------------------------------------------------
    if (decision.mode === ROUTING_MODES.MULTI_AGENT) {
      const template = decision.agentChain
        ? decision
        : resolveWorkflowChain(userText);

      runMultiAgentWorkflow(
        decision.workflowId || template.id || 'workflow-multi-agent',
        template.agentChain,
        {
          chatId,
          userText,
          store: this,
          chat,
          consensusSummary: decision.consensusSummary || template.consensusSummary,
          primaryAgentId: decision.primaryAgentId || template.primaryAgentId
        }
      );

      return;
    }

    // -----------------------------------------------------------------
    // MODE 4: FALLBACK_SPECIALIST (On-demand temporary specialist)
    // -----------------------------------------------------------------
    if (decision.mode === ROUTING_MODES.FALLBACK_SPECIALIST) {
      const specialistDef = ALL_AGENTS[decision.specialistId] || ALL_AGENTS['database-arch'];

      // Add temporary specialist to workspace
      this.addTemporarySpecialist(chatId, {
        id: specialistDef.id,
        name: specialistDef.name,
        role: specialistDef.role,
        status: 'Working',
        invokedBy: 'Router',
        task: decision.intent,
        sessionStarted: timeStr
      });

      // Transient indicator for specialist
      this.setOrchestrationStatus(chatId, {
        isWorking: true,
        mode: decision.mode,
        agentName: specialistDef.name,
        statusText: `${specialistDef.name} (Temporary Specialist) is analyzing on-demand...`,
        icon: specialistDef.icon
      });

      // Post compact inline system event
      this.addMessage(chatId, {
        type: 'inline-event',
        icon: '✦',
        text: `Router invoked ${specialistDef.name}`,
        badge: 'Temporary Specialist · Working',
        eventColor: getAgentVisualIdentity(specialistDef.id).accentColor
      });

      this.recordActivityEvent(chatId, {
        time: timeStr,
        agentId: specialistDef.id,
        agentName: specialistDef.name,
        type: 'temporary_invoke',
        latency: '85ms',
        summary: `Temporarily invoked by Router: ${decision.intent}`
      });

      setTimeout(() => {
        const completedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const toolName = specialistDef.supportedTools?.[0] || 'PostgreSQL MCP';

        this.recordActivityEvent(chatId, {
          time: completedTime,
          agentId: specialistDef.id,
          agentName: specialistDef.name,
          type: 'tool_use',
          latency: '215ms',
          summary: `Executed ${toolName}`,
          toolName
        });

        let responseText = `Specialist analysis completed for: "${userText}". `;
        if (specialistDef.id === 'database-arch' || specialistDef.id === 'data-architect') {
          responseText += 'Evaluated hypertable storage partition mechanics. Recommend adopting 8 indexed typed columns for high-frequency telematics metrics with a compressed JSONB payload fallback for dynamic vendor extensions. Partition pruning will preserve sub-10ms query execution.';
        } else if (specialistDef.id === 'performance-analyst') {
          responseText += 'Flamegraph profiling completed. Detected thread lock contention during peak 14,000 pkg/sec ingestion. Increasing the worker buffer thread pool by 25% eliminates saturation.';
        } else if (specialistDef.id === 'market-analyst') {
          responseText += 'Completed competitive pricing synthesis. Enterprise alternatives enforce complex manual agent selection with steep per-seat fees; background orchestration delivers strong differentiation.';
        } else if (specialistDef.id === 'vuln-researcher') {
          responseText += 'Vulnerability surface inspection completed. Verified zero exploitable CVEs in the active telemetry deserialization path.';
        } else if (specialistDef.id === 'a11y-spec') {
          responseText += 'Accessibility audit complete. High-contrast indicators and ARIA landmarks confirm WCAG 2.1 AA compliance across all components.';
        } else {
          responseText += 'Specialized domain recommendations have been formulated and verified.';
        }

        this.addMessage(chatId, {
          type: 'message',
          sender: specialistDef.name,
          agentId: specialistDef.id,
          agentType: 'temporary',
          role: specialistDef.role,
          isAgent: true,
          text: responseText,
          toolUsed: toolName
        });

        this.recordActivityEvent(chatId, {
          time: completedTime,
          agentId: specialistDef.id,
          agentName: specialistDef.name,
          type: 'task_complete',
          latency: '310ms',
          summary: 'Completed task: Returned specialist recommendations'
        });

        this.clearOrchestrationStatus(chatId);

        // Lifecycle: Deactivate specialist
        setTimeout(() => {
          const endTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          this.addMessage(chatId, {
            type: 'inline-event',
            icon: '✓',
            text: `${specialistDef.name} completed`,
            badge: 'Temporary session ended',
            eventColor: '#059669'
          });

          this.recordActivityEvent(chatId, {
            time: endTime,
            agentId: specialistDef.id,
            agentName: specialistDef.name,
            type: 'session_end',
            latency: '20ms',
            summary: 'Temporary specialist session automatically terminated'
          });

          this.removeTemporarySpecialist(chatId, specialistDef.id);
        }, 1500);

      }, 1400);

      return;
    }

    // -----------------------------------------------------------------
    // MODE 5: SINGLE_AGENT (Permanent agent execution)
    // -----------------------------------------------------------------
    const agentDef = ALL_AGENTS[decision.primaryAgentId] || ALL_AGENTS['backend-eng'];

    this.setOrchestrationStatus(chatId, {
      isWorking: true,
      mode: decision.mode,
      agentName: agentDef.name,
      statusText: decision.statusText || `${agentDef.name} is evaluating requirement...`,
      icon: agentDef.icon || 'terminal'
    });

    this.recordActivityEvent(chatId, {
      time: timeStr,
      agentId: agentDef.id,
      agentName: agentDef.name,
      type: 'invoke',
      latency: '45ms',
      summary: `Invoked permanent agent for ${decision.intent}`
    });

    setTimeout(() => {
      const completedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const toolName = agentDef.supportedTools?.[0] || 'Workspace MCP';

      this.recordActivityEvent(chatId, {
        time: completedTime,
        agentId: agentDef.id,
        agentName: agentDef.name,
        type: 'tool_use',
        latency: '255ms',
        summary: `Executed ${toolName}`,
        toolName
      });

      let responseText = `Analysis complete for: "${userText}". `;
      if (agentDef.id === 'backend-eng') {
        responseText += 'Validation pipelines confirm system throughput can sustain the requested requirement. Worker pools batch operations effectively without degrading API response latencies.';
      } else if (agentDef.id === 'tech-lead') {
        responseText += 'Architecture review complete. The proposed design satisfies system boundary constraints and fits within our existing microservice topology.';
      } else if (agentDef.id === 'qa-agent') {
        responseText += 'Test suite simulated edge cases. Verification checks pass across regression scenarios with zero unhandled runtime rejections.';
      } else if (agentDef.id === 'product-mgr') {
        responseText += 'Mapped against current sprint deliverable milestones. User journey and acceptance criteria remain aligned with team roadmap.';
      } else if (agentDef.id === 'security-agent' || agentDef.id === 'sentinel') {
        responseText += 'Zero-trust perimeter rules verified. Cryptographic tokens and IAM service boundaries satisfy tenant isolation constraints.';
      } else if (agentDef.id === 'ux-designer') {
        responseText += 'Ergonomics review complete. Component progressive disclosure and visual density remain optimal on the cream workspace canvas.';
      } else {
        responseText += 'Evaluated and verified against workspace specifications.';
      }

      this.addMessage(chatId, {
        type: 'message',
        sender: agentDef.name,
        agentId: agentDef.id,
        agentType: 'permanent',
        role: agentDef.role,
        isAgent: true,
        text: responseText,
        toolUsed: toolName
      });

      this.recordActivityEvent(chatId, {
        time: completedTime,
        agentId: agentDef.id,
        agentName: agentDef.name,
        type: 'task_complete',
        latency: '290ms',
        summary: 'Completed task: Returned evaluation results'
      });

      this.clearOrchestrationStatus(chatId);
    }, 1300);
  },

  // Record a call event
  recordCallEvent(chatId, { callType, direction, title, duration, participants, status = 'ended' }) {
    const chat = storeChats[chatId];
    if (!chat) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const callMsg = {
      id: `call-event-${Date.now()}`,
      type: 'call-event',
      callType,
      direction,
      title: title || (callType === 'video' ? 'Group video call' : 'Group voice call'),
      time: timeStr,
      participantCount: participants ? participants.length : (chat.type === 'direct' ? 2 : 1),
      participants: participants || (chat.type === 'direct' 
        ? [chat.humans.find((h) => h.isSelf)?.name || 'Sachin Varma', chat.humans.find((h) => !h.isSelf)?.name || chat.title]
        : [chat.humans.find((h) => h.isSelf)?.name || 'Sachin Varma']),
      status
    };

    this.addMessage(chatId, callMsg);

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

  // Active User Persona Switcher (For testing Owner vs Admin vs Member permissions)
  getActiveUserId() {
    return activeUserId;
  },

  setActiveUserId(userId) {
    activeUserId = userId;
    emitChange();
  },

  getActiveUser() {
    if (activeUserId === 'h-aman') {
      return {
        id: 'h-aman',
        name: 'Aman Sharma',
        role: 'Staff Systems Eng',
        avatar: 'AS',
        isAdmin: true,
        isOwner: false
      };
    }
    if (activeUserId === 'h-rahul') {
      return {
        id: 'h-rahul',
        name: 'Rahul Sharma',
        role: 'Staff AI Researcher',
        avatar: 'RS',
        isAdmin: false,
        isOwner: false
      };
    }
    return {
      id: 'h-sachin',
      name: 'Sachin Varma',
      role: 'Staff Eng · Systems',
      avatar: 'SV',
      isAdmin: true,
      isOwner: true
    };
  },

  // Get current user's role in a specific squad: 'owner' | 'admin' | 'member' | null (null for direct 1-on-1 chats)
  getUserRole(chatId, userId = activeUserId) {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct' || !chat.humans) return null;
    if (chat.ownerId === userId) return 'owner';
    const member = chat.humans.find((h) => h.id === userId);
    if (member?.isOwner || chat.createdBy === member?.name) return 'owner';
    if (member?.isAdmin) return 'admin';
    return 'member';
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
  },

  // Update squad details (title, description, icon, tags) (Squad groups only)
  updateSquadDetails(chatId, { title, description, icon, tags }) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(icon !== undefined && { icon }),
      ...(tags !== undefined && { tags })
    };
    emitChange();
  },

  // Transfer squad ownership to another member (Squad groups only)
  transferOwnership(chatId, newOwnerId) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    const chat = storeChats[chatId];
    const previousOwnerId = chat.ownerId;
    chat.ownerId = newOwnerId;
    if (chat.humans) {
      chat.humans = chat.humans.map((h) => {
        if (h.id === newOwnerId) {
          return { ...h, isOwner: true, isAdmin: true };
        }
        if (h.id === previousOwnerId) {
          return { ...h, isOwner: false, isAdmin: true }; // Previous owner remains an Admin
        }
        return h;
      });
      const newOwner = chat.humans.find((h) => h.id === newOwnerId);
      if (newOwner) {
        chat.createdBy = newOwner.name;
      }
    }
    emitChange();
  },

  // Promote or demote admin role (Squad groups only)
  setMemberAdmin(chatId, memberId, isAdmin) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: storeChats[chatId].humans.map((h) => {
        if (h.id === memberId) {
          if (storeChats[chatId].ownerId === memberId) return h; // Cannot demote Owner
          return { ...h, isAdmin };
        }
        return h;
      })
    };
    emitChange();
  },

  // Add human member to group (Squad groups only)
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

  // Toggle admin role (Squad groups only)
  toggleAdminRole(chatId, memberId) {
    if (!storeChats[chatId] || storeChats[chatId].type === 'direct') return;
    storeChats[chatId] = {
      ...storeChats[chatId],
      humans: storeChats[chatId].humans.map((h) => {
        if (h.id === memberId) {
          if (storeChats[chatId].ownerId === memberId) return h;
          return { ...h, isAdmin: !h.isAdmin };
        }
        return h;
      })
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
