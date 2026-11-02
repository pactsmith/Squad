// Shared Chat & Calls Data Store for Synapse Squad Workspace
// Features background multi-agent orchestration, permanent agent pools, and temporary specialists
import { useState, useEffect } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from './agentRegistry';
import { supabase } from './supabaseClient';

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
      { id: 't-github', name: 'GitHub MCP Server', desc: 'Issues, PRs, Tree inspection', status: 'Connected', icon: 'code_blocks' },
      { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Read-only Schema & EXPLAIN', status: 'Connected', icon: 'database' },
      { id: 't-notion', name: 'Notion MCP', desc: 'Architecture specs & RFCs', status: 'Connected', icon: 'description' }
    ],
    activities: [
      { id: 'act-1', time: '12:42 PM', agentId: 'workspace-router', agentName: 'Workspace Router', type: 'router_analyze', summary: 'Analyzed request: Telemetry ingest rate and TimescaleDB hypertable compression' },
      { id: 'act-2', time: '12:42 PM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'invoke', summary: 'Invoked by Router' },
      { id: 'act-3', time: '12:43 PM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'tool_use', summary: 'Used PostgreSQL MCP (hypertable_compression_explain)', toolName: 'PostgreSQL MCP' },
      { id: 'act-4', time: '12:44 PM', agentId: 'backend-eng', agentName: 'Backend Engineer', type: 'task_complete', summary: 'Completed task: Confirmed 18,500 pkg/sec buffer batch limit' },
      { id: 'act-5', time: '12:44 PM', agentId: 'database-arch', agentName: 'Database Architect', type: 'temporary_invoke', summary: 'Temporarily invoked: JSONB hypertable schema variability' },
      { id: 'act-6', time: '12:45 PM', agentId: 'database-arch', agentName: 'Database Architect', type: 'tool_use', summary: 'Used PostgreSQL MCP (explain_analyze_partition_scan)', toolName: 'PostgreSQL MCP' },
      { id: 'act-7', time: '12:46 PM', agentId: 'database-arch', agentName: 'Database Architect', type: 'task_complete', summary: 'Completed task: Formulated hybrid typed-column + JSONB strategy' }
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
      { id: 't-notion', name: 'Notion MCP', desc: 'PRDs, Launch briefs & GTM plans', status: 'Connected', icon: 'description' },
      { id: 't-github', name: 'GitHub MCP', desc: 'Milestones & Release tags', status: 'Connected', icon: 'code_blocks' }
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
      { id: 't-k8s', name: 'Kubernetes MCP', desc: 'Pod autoscaling & node telemetry', status: 'Connected', icon: 'hub' },
      { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Query plans and index health', status: 'Connected', icon: 'database' }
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
      { id: 't-vault', name: 'Vault KMS MCP', desc: 'Hardware security keys', status: 'Connected', icon: 'key' },
      { id: 't-audit', name: 'Audit Vault MCP', desc: 'Immutable compliance trail', status: 'Connected', icon: 'verified' }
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

const STORAGE_KEY = 'synapse_squad_chats_v1';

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

function loadInitialChats() {
  if (typeof window === 'undefined') return { ...INITIAL_CHATS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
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

  // Asynchronously load user squads and messages from Supabase PostgreSQL
  async loadSquadsFromSupabase(userId = activeUserId) {
    if (!userId || typeof window === 'undefined') return;
    try {
      const { data: memberRows, error: mErr } = await supabase
        .from('squad_members')
        .select('squad_id, role, squads(*)')
        .eq('user_id', userId);

      if (mErr) {
        console.warn('Could not load squads from Supabase:', mErr);
        return;
      }

      if (memberRows && memberRows.length > 0) {
        for (const row of memberRows) {
          const s = row.squads;
          if (!s) continue;

          // Fetch all human members of this squad
          const { data: allMembers } = await supabase
            .from('squad_members')
            .select('user_id, role, profiles(id, full_name, role_title, avatar_initials, is_online)')
            .eq('squad_id', s.id);

          const humans = (allMembers || []).map((m) => ({
            id: m.user_id,
            name: m.profiles?.full_name || 'Member',
            role: m.profiles?.role_title || (m.role === 'owner' ? 'Squad Owner' : m.role === 'admin' ? 'Squad Admin' : 'Member'),
            avatar: m.profiles?.avatar_initials || 'ME',
            isOwner: m.role === 'owner',
            isAdmin: m.role === 'admin' || m.role === 'owner',
            isSelf: m.user_id === userId,
            online: Boolean(m.profiles?.is_online)
          }));

          // Fetch messages
          const { data: dbMsgs } = await supabase
            .from('messages')
            .select('*')
            .eq('squad_id', s.id)
            .order('created_at', { ascending: true });

          const messages = (dbMsgs || []).map((msg) => ({
            id: msg.id,
            time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: msg.type || 'message',
            sender: msg.sender_name,
            role: msg.role_title,
            text: msg.text,
            isSelf: msg.sender_id === userId,
            isAgent: Boolean(msg.is_agent),
            agentId: msg.agent_id,
            toolUsed: msg.tool_used
          }));

          const existingSquad = storeChats[s.id] || {};
          storeChats[s.id] = {
            id: s.id,
            title: s.title,
            type: s.type || 'group',
            icon: s.icon || 'hub',
            isWarning: Boolean(s.is_warning),
            description: s.description || '',
            tags: s.tags || [],
            ownerId: s.owner_id,
            governance: s.governance || existingSquad.governance || {
              membersCanInvite: true,
              adminOnlyMessaging: false,
              requireAdminApprovalForTasks: true,
              aiRecordingConsentRequired: true,
              allowMemberAgentInvoking: true
            },
            humans: humans.length > 0 ? humans : (existingSquad.humans || []),
            router: existingSquad.router || {
              id: 'workspace-router',
              name: 'Workspace Router',
              role: 'Background orchestration',
              status: 'Active'
            },
            permanentAgentIds: s.permanent_agent_ids || existingSquad.permanentAgentIds || ['backend-eng', 'qa-agent'],
            temporaryAgents: existingSquad.temporaryAgents || [],
            connectedTools: existingSquad.connectedTools || [
              { id: 't-github', name: 'GitHub MCP Server', desc: 'Issues, PRs, Tree inspection', status: 'Connected', icon: 'code_blocks' },
              { id: 't-postgres', name: 'PostgreSQL MCP', desc: 'Read-only Schema & EXPLAIN', status: 'Connected', icon: 'database' }
            ],
            activities: existingSquad.activities || [],
            messages: messages.length > 0 ? messages : (existingSquad.messages || [])
          };
        }
        emitChange();
      }
    } catch (err) {
      console.warn('loadSquadsFromSupabase exception:', err);
    }
  },

  // Join a squad as a Member
  joinSquad(chatId, user = null) {
    const currentUser = user || this.getActiveUser();
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    const alreadyMember = (chat.humans || []).some((h) => h.id === currentUser.id || h.id === currentUser.dbId);
    if (!alreadyMember) {
      const newMember = {
        id: currentUser.id,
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

      // Add join event
      this.addMessage(chatId, {
        type: 'inline-event',
        icon: 'person_add',
        text: `${currentUser.name} joined the squad as a Member`,
        badge: 'New Member',
        eventColor: '#059669'
      });

      emitChange();

      // Async sync to Supabase
      try {
        const uid = currentUser.dbId || currentUser.id;
        if (uid) {
          supabase.from('squad_members').upsert({
            squad_id: chatId,
            user_id: uid,
            role: 'member'
          }).then(() => {}).catch(console.warn);
        }
      } catch (err) {
        console.warn('joinSquad Supabase error:', err);
      }
    }
    return storeChats[chatId];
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

    // Async sync to Supabase PostgreSQL messages table
    try {
      supabase.from('messages').insert({
        id: newMsg.id,
        squad_id: chatId,
        sender_id: newMsg.agentId || activeUserId,
        sender_name: newMsg.sender || (newMsg.isSelf ? 'User' : 'System'),
        role_title: newMsg.role || 'Member',
        text: newMsg.text || newMsg.summary || '',
        type: newMsg.type || 'message',
        is_agent: Boolean(newMsg.isAgent),
        agent_id: newMsg.agentId || null,
        tool_used: newMsg.toolUsed || null
      }).then(() => {}).catch(() => {});
    } catch {}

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
    // If already exists, update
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

  // Trigger background orchestration simulation when a user sends a normal message
  triggerBackgroundOrchestration(chatId, userText) {
    const chat = storeChats[chatId];
    if (!chat || chat.type === 'direct') return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const lower = userText.toLowerCase();

    // 1. Router starts analysis
    this.addActivity(chatId, {
      time: timeStr,
      agentId: 'workspace-router',
      agentName: 'Workspace Router',
      type: 'router_analyze',
      summary: `Analyzed requirement: "${userText.slice(0, 45)}${userText.length > 45 ? '...' : ''}"`
    });

    // 2. Determine domain and choose agent from permanent pool or temporary specialist
    let targetAgentId = 'backend-eng';
    let needsSpecialist = false;
    let specialistId = null;

    if (lower.includes('database') || lower.includes('postgres') || lower.includes('migration') || lower.includes('timescale') || lower.includes('hypertable') || lower.includes('index') || lower.includes('schema')) {
      needsSpecialist = true;
      specialistId = 'database-arch';
    } else if (lower.includes('latency') || lower.includes('benchmark') || lower.includes('performance') || lower.includes('profil') || lower.includes('flamegraph') || lower.includes('speed')) {
      needsSpecialist = true;
      specialistId = 'performance-analyst';
    } else if (lower.includes('competitor') || lower.includes('market') || lower.includes('pricing') || lower.includes('datadog') || lower.includes('dynatrace')) {
      needsSpecialist = true;
      specialistId = 'market-analyst';
    } else if (lower.includes('vulnerability') || lower.includes('cve') || lower.includes('exploit') || lower.includes('openssl')) {
      needsSpecialist = true;
      specialistId = 'vuln-researcher';
    } else if (lower.includes('accessibility') || lower.includes('a11y') || lower.includes('screen reader') || lower.includes('aria') || lower.includes('contrast')) {
      needsSpecialist = true;
      specialistId = 'a11y-spec';
    } else if (lower.includes('test') || lower.includes('qa') || lower.includes('verify') || lower.includes('edge case')) {
      targetAgentId = 'qa-agent';
    } else if (lower.includes('product') || lower.includes('scope') || lower.includes('user') || lower.includes('feature')) {
      targetAgentId = 'product-mgr';
    } else if (lower.includes('security') || lower.includes('auth') || lower.includes('kms') || lower.includes('vault') || lower.includes('token')) {
      targetAgentId = 'security-agent';
    } else if (lower.includes('design') || lower.includes('ui') || lower.includes('ux') || lower.includes('component')) {
      targetAgentId = 'ux-designer';
    } else {
      // Pick first permanent agent or backend-eng
      targetAgentId = chat.permanentAgentIds?.[0] || 'backend-eng';
    }

    if (needsSpecialist && specialistId) {
      const specialistDef = ALL_AGENTS[specialistId];
      // 1. Temporarily invoke specialist
      this.addTemporarySpecialist(chatId, {
        id: specialistDef.id,
        name: specialistDef.name,
        role: specialistDef.role,
        status: 'Working',
        invokedBy: 'Router',
        task: `Ad-hoc requirement: ${userText.slice(0, 30)}...`,
        sessionStarted: timeStr
      });

      // 2. Post compact inline system event
      this.addMessage(chatId, {
        type: 'inline-event',
        icon: '✦',
        text: `Router invoked ${specialistDef.name}`,
        badge: 'Temporary specialist · Working',
        eventColor: getAgentVisualIdentity(specialistDef.id).accentColor
      });

      // 3. AI Activity record
      this.addActivity(chatId, {
        time: timeStr,
        agentId: specialistDef.id,
        agentName: specialistDef.name,
        type: 'temporary_invoke',
        summary: `Temporarily invoked by Router for ${specialistDef.role}`
      });

      // 4. Specialist executes and replies
      setTimeout(() => {
        const completedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        // Tool execution activity
        const toolName = specialistDef.supportedTools?.[0] || 'PostgreSQL MCP';
        this.addActivity(chatId, {
          time: completedTime,
          agentId: specialistDef.id,
          agentName: specialistDef.name,
          type: 'tool_use',
          summary: `Used ${toolName}`,
          toolName
        });

        // Agent message
        let responseText = `Specialist analysis completed for "${userText}". `;
        if (specialistId === 'database-arch') {
          responseText += `Evaluated storage engine constraints. Recommend implementing hypertable dimension chunking with dedicated compression segments. Partition pruning will maintain single-digit millisecond query execution.`;
        } else if (specialistId === 'performance-analyst') {
          responseText += `Bottleneck profiling completed. Identified thread contention during peak throughput. Adjusted connection pool concurrency parameters to eliminate buffer saturation.`;
        } else if (specialistId === 'market-analyst') {
          responseText += `Synthesized competitive positioning. Incumbents charge steep per-seat premiums for manual agent selection. Synapse’s background orchestration creates significant differentiation.`;
        } else if (specialistId === 'vuln-researcher') {
          responseText += `Completed security surface inspection. Zero exploitable entry points identified in the active execution path. Container ingress policies validated.`;
        } else if (specialistId === 'a11y-spec') {
          responseText += `Accessibility audit confirmed WCAG 2.1 AA compliance. Landmark regions, keyboard navigation focus rings, and contrast thresholds meet standard.`;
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

        this.addActivity(chatId, {
          time: completedTime,
          agentId: specialistDef.id,
          agentName: specialistDef.name,
          type: 'task_complete',
          summary: `Completed task: Returned specialist recommendations`
        });

        // 5. Lifecycle completion: Temporary specialist finishes session
        setTimeout(() => {
          const endTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          this.addMessage(chatId, {
            type: 'inline-event',
            icon: '✓',
            text: `${specialistDef.name} completed`,
            badge: 'Temporary session ended',
            eventColor: '#059669'
          });

          this.addActivity(chatId, {
            time: endTime,
            agentId: specialistDef.id,
            agentName: specialistDef.name,
            type: 'session_end',
            summary: `Temporary session ended`
          });

          this.removeTemporarySpecialist(chatId, specialistDef.id);
        }, 1500);

      }, 1400);

    } else {
      // Permanent agent execution
      const agentDef = ALL_AGENTS[targetAgentId] || ALL_AGENTS['backend-eng'];

      this.addActivity(chatId, {
        time: timeStr,
        agentId: agentDef.id,
        agentName: agentDef.name,
        type: 'invoke',
        summary: `Invoked by Router (Permanent workforce member)`
      });

      setTimeout(() => {
        const completedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const toolName = agentDef.supportedTools?.[0] || 'Workspace MCP';

        this.addActivity(chatId, {
          time: completedTime,
          agentId: agentDef.id,
          agentName: agentDef.name,
          type: 'tool_use',
          summary: `Used ${toolName}`,
          toolName
        });

        let responseText = `Analysis complete for: "${userText}". `;
        if (targetAgentId === 'backend-eng') {
          responseText += `Validation pipelines confirm system throughput can sustain the requested requirement. Worker pools batch operations effectively without degrading API response latencies.`;
        } else if (targetAgentId === 'qa-agent') {
          responseText += `Test suite simulated edge cases. Verification checks pass across regression scenarios with zero unhandled runtime rejections.`;
        } else if (targetAgentId === 'product-mgr') {
          responseText += `Mapped against current sprint deliverable milestones. User journey and acceptance criteria remain aligned with team roadmap.`;
        } else if (targetAgentId === 'security-agent') {
          responseText += `Zero-trust perimeter rules verified. Cryptographic tokens and IAM service boundaries satisfy tenant isolation constraints.`;
        } else if (targetAgentId === 'ux-designer') {
          responseText += `Ergonomics review complete. Component progressive disclosure and visual density remain optimal on the cream workspace canvas.`;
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

        this.addActivity(chatId, {
          time: completedTime,
          agentId: agentDef.id,
          agentName: agentDef.name,
          type: 'task_complete',
          summary: `Completed task: Returned evaluation results`
        });
      }, 1300);
    }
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
    if (activeUserId === 'h-aman' || activeUserId === 'c2222222-2222-2222-2222-222222222222') {
      return {
        id: activeUserId,
        dbId: 'c2222222-2222-2222-2222-222222222222',
        name: 'Aman Sharma',
        role: 'Staff Systems Eng',
        avatar: 'AS',
        isAdmin: true,
        isOwner: false
      };
    }
    if (activeUserId === 'h-rahul' || activeUserId === 'c3333333-3333-3333-3333-333333333333') {
      return {
        id: activeUserId,
        dbId: 'c3333333-3333-3333-3333-333333333333',
        name: 'Rahul Sharma',
        role: 'Staff AI Researcher',
        avatar: 'RS',
        isAdmin: false,
        isOwner: false
      };
    }
    if (activeUserId === 'h-sachin' || activeUserId === 'c1111111-1111-1111-1111-111111111111') {
      return {
        id: activeUserId,
        dbId: 'c1111111-1111-1111-1111-111111111111',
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

  // Create a brand new Squad
  createSquad({ title, description, icon = 'e911_emergency', tags = [], permanentAgentIds = ['backend-eng', 'qa-agent'], governance = {} }) {
    const user = this.getActiveUser();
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
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      ownerId: user.id,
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
      activities: [
        {
          id: `act-${Date.now()}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agentId: 'workspace-router',
          agentName: 'Workspace Router',
          type: 'router_analyze',
          summary: `Squad initialized: "${title}". Workspace Router standing by.`
        }
      ],
      messages: [
        {
          id: `msg-${Date.now()}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'inline-event',
          icon: '✦',
          text: `Squad "${title}" created by ${user.name} (👑 Squad Owner)`,
          badge: 'Initialized',
          eventColor: '#152434'
        },
        {
          id: `msg-${Date.now() + 1}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'message',
          sender: 'Workspace Router',
          agentId: 'workspace-router',
          role: 'Background orchestration',
          isAgent: true,
          text: `Welcome to the ${title} workspace! I am your invisible Workspace Router. Converse naturally with your squad members; I will coordinate your permanent agents and summon specialized on-demand agents whenever deep technical tasks arise.`
        }
      ]
    };

    storeChats = {
      ...storeChats,
      [id]: newSquad
    };
    emitChange();

    // Async sync new squad to Supabase PostgreSQL
    try {
      supabase.from('squads').upsert({
        id,
        title: title || 'New Squad',
        type: 'group',
        description: description || '',
        icon: icon || 'hub',
        tags: tags || [],
        owner_id: user.dbId || null,
        governance: newSquad.governance,
        permanent_agent_ids: newSquad.permanentAgentIds
      }).then(() => {
        if (user.dbId) {
          supabase.from('squad_members').upsert({
            squad_id: id,
            user_id: user.dbId,
            role: 'owner'
          });
        }
      }).catch(console.warn);
    } catch {}

    return newSquad;
  },

  // Get current user's role in a specific squad: 'owner' | 'admin' | 'member' | null (null for direct 1-on-1 chats)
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

  resetToDefaults() {
    storeChats = { ...INITIAL_CHATS };
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        console.warn('Failed to clear localStorage:', e);
      }
    }
    emitChange();
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};

// React hook for observing chatStore with optional selector support for re-render optimization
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
