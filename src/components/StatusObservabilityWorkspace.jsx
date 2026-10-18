import React, { useState, useEffect } from 'react';

export default function StatusObservabilityWorkspace() {
  const [isStreaming, setIsStreaming] = useState(true);
  const [selectedAgentFilter, setSelectedAgentFilter] = useState('all');

  const [agents, setAgents] = useState([
    {
      id: 'tech-lead',
      name: 'Tech Lead Agent',
      role: 'Architecture Review & Code Deliberation',
      status: 'Deliberating',
      statusColor: 'text-primary bg-primary/10',
      icon: 'terminal',
      cpu: 18,
      memory: '420 MB',
      tokensToday: '142,850',
      toolsUsed: ['github.create_issue', 'github.pull_request'],
      uptime: '99.98%'
    },
    {
      id: 'qa-agent',
      name: 'QA Verification Agent',
      role: 'Automated Regressions & Benchmark Specs',
      status: 'Idle (Awaiting PR)',
      statusColor: 'text-on-surface-variant bg-surface-container',
      icon: 'flaky',
      cpu: 4,
      memory: '210 MB',
      tokensToday: '45,210',
      toolsUsed: ['test_runner.execute', 'spec_validator'],
      uptime: '100%'
    },
    {
      id: 'data-architect',
      name: 'Data Architect Agent',
      role: 'TimescaleDB Hypertable & Schema Tuning',
      status: 'Executing MCP Tool',
      statusColor: 'text-secondary bg-secondary/10',
      icon: 'schema',
      cpu: 32,
      memory: '680 MB',
      tokensToday: '94,120',
      toolsUsed: ['postgres.explain_query', 'postgres.create_hypertable'],
      uptime: '99.95%'
    },
    {
      id: 'sentinel',
      name: 'System Sentinel',
      role: 'Zero-Retention Enclave & Cryptographic Guard',
      status: 'Active (Enclave Safe)',
      statusColor: 'text-emerald-600 bg-emerald-500/10',
      icon: 'security',
      cpu: 6,
      memory: '180 MB',
      tokensToday: '22,400',
      toolsUsed: ['enclave.rotate_keys', 'audit_verifier'],
      uptime: '100%'
    }
  ]);

  const [traces, setTraces] = useState([
    { id: 1, time: '15:48:12', agent: 'Tech Lead Agent', message: 'Analyzed WebRTC jitter buffer packet anomaly in stream context.', level: 'INFO', latency: '12ms' },
    { id: 2, time: '15:47:50', agent: 'Data Architect Agent', message: 'Generated hypertable SQL schema for telemetry partitioning.', level: 'SUCCESS', latency: '44ms' },
    { id: 3, time: '15:46:18', agent: 'System Sentinel', message: 'Enclave memory handshake refreshed with zero-retention verification.', level: 'SECURE', latency: '8ms' },
    { id: 4, time: '15:45:02', agent: 'Tech Lead Agent', message: 'Dispatched task-101 for human sign-off on GitHub pull request.', level: 'ACTION', latency: '19ms' },
    { id: 5, time: '15:42:30', agent: 'QA Verification Agent', message: 'Regression test spec #14 completed: 142 checks passed cleanly.', level: 'INFO', latency: '110ms' }
  ]);

  // Periodic simulated live trace event stream
  useEffect(() => {
    if (!isStreaming) return;
    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];
      const randomAgents = ['Tech Lead Agent', 'Data Architect Agent', 'System Sentinel', 'QA Verification Agent'];
      const pickedAgent = randomAgents[Math.floor(Math.random() * randomAgents.length)];
      const events = [
        'Heartbeat telemetry packet validated.',
        'Executed runtime context consensus check.',
        'Inspected real-time message stream for safety guardrails.',
        'Computed ephemeral memory encryption signature.'
      ];
      const pickedEvent = events[Math.floor(Math.random() * events.length)];

      const newTrace = {
        id: Date.now(),
        time: timeStr,
        agent: pickedAgent,
        message: pickedEvent,
        level: 'INFO',
        latency: `${Math.floor(Math.random() * 25 + 10)}ms`
      };

      setTraces(prev => [newTrace, ...prev.slice(0, 19)]);
    }, 4500);

    return () => clearInterval(interval);
  }, [isStreaming]);

  const filteredTraces = traces.filter(trace => {
    if (selectedAgentFilter === 'all') return true;
    return trace.agent.toLowerCase().includes(selectedAgentFilter.toLowerCase());
  });

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      {/* 1. HEADER & GLOBAL METRICS */}
      <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-semibold tracking-tight">
              Agent Status & Observability
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-code-sm text-[11px] font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              All Nodes Healthy
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Real-time telemetry, token utilization, and decision trace stream for autonomous agents.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsStreaming(!isStreaming)}
            className={`px-3.5 py-1.5 rounded-xl font-label-md text-label-md flex items-center gap-1.5 transition-all ${
              isStreaming ? 'glass-icon-btn-active text-white shadow-xs' : 'glass-icon-btn text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">{isStreaming ? 'pause' : 'play_arrow'}</span>
            <span>{isStreaming ? 'Live Stream Active' : 'Resume Stream'}</span>
          </button>
        </div>
      </header>

      {/* 2. METRICS STATS CARDS */}
      <div className="bg-surface-container-lowest/80 px-4 sm:px-space-md py-space-sm border-b border-surface-container-low grid grid-cols-2 lg:grid-cols-4 gap-space-sm flex-shrink-0">
        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Total Tokens Consumed Today</span>
          <p className="font-headline-md text-headline-sm text-primary font-bold mt-0.5">304,580</p>
          <span className="font-code-sm text-[10px] text-tertiary">↑ 12% vs yesterday</span>
        </div>

        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Avg. MCP Gateway Latency</span>
          <p className="font-headline-md text-headline-sm text-secondary font-bold mt-0.5">14.2 ms</p>
          <span className="font-code-sm text-[10px] text-emerald-600 font-medium">● 99.99% Reliability</span>
        </div>

        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Autonomous Tool Calls</span>
          <p className="font-headline-md text-headline-sm text-on-surface font-bold mt-0.5">28 Executed</p>
          <span className="font-code-sm text-[10px] text-on-surface-variant">4 pending approval</span>
        </div>

        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Confidential Enclave</span>
          <p className="font-headline-sm text-headline-sm text-emerald-600 font-bold mt-0.5">Zero-Retention</p>
          <span className="font-code-sm text-[10px] text-on-surface-variant">India (Mumbai Central)</span>
        </div>
      </div>

      {/* 3. MAIN DASHBOARD SPLIT: AGENT FLEET & TELEMETRY STREAM */}
      <div className="flex-1 overflow-y-auto p-space-md grid grid-cols-1 xl:grid-cols-12 gap-space-md">
        {/* LEFT COLUMN: ACTIVE AGENT FLEET (7 cols) */}
        <div className="xl:col-span-7 space-y-space-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              Autonomous Agent Fleet
            </h2>
            <span className="font-code-sm text-[11px] text-on-surface-variant">
              4 Active Nodes in Pool
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
            {agents.map((agent) => (
              <div key={agent.id} className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center shadow-2xs">
                      <span className="material-symbols-outlined text-[22px]">{agent.icon}</span>
                    </div>
                    <div>
                      <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">{agent.name}</h3>
                      <p className="font-code-sm text-[10px] text-on-surface-variant">{agent.uptime} uptime</p>
                    </div>
                  </div>
                </div>

                <p className="font-body-sm text-[11px] text-on-surface-variant line-clamp-2">
                  {agent.role}
                </p>

                <div className="pt-2 border-t border-surface-container-low space-y-2">
                  <div className="flex items-center justify-between font-code-sm text-[11px]">
                    <span className="text-on-surface-variant">Status:</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${agent.statusColor}`}>{agent.status}</span>
                  </div>

                  <div className="flex items-center justify-between font-code-sm text-[11px]">
                    <span className="text-on-surface-variant">Resource Usage:</span>
                    <span className="text-on-surface font-medium">{agent.cpu}% CPU · {agent.memory}</span>
                  </div>

                  <div className="flex items-center justify-between font-code-sm text-[11px]">
                    <span className="text-on-surface-variant">Tokens Processed:</span>
                    <span className="text-primary font-bold">{agent.tokensToday}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Token Consumption Visual Analytics Bar */}
          <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs space-y-2">
            <h3 className="font-headline-sm text-body-sm text-on-surface font-semibold">Tokens Utilization by Agent</h3>
            <div className="w-full h-3 rounded-full bg-surface-container-high overflow-hidden flex">
              <div className="h-full bg-primary" style={{ width: '47%' }} title="Tech Lead Agent (47%)" />
              <div className="h-full bg-secondary" style={{ width: '31%' }} title="Data Architect Agent (31%)" />
              <div className="h-full bg-tertiary-fixed" style={{ width: '15%' }} title="QA Agent (15%)" />
              <div className="h-full bg-surface-container-highest" style={{ width: '7%' }} title="Sentinel (7%)" />
            </div>
            <div className="flex items-center gap-4 pt-1 font-code-sm text-[11px] text-on-surface-variant flex-wrap">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary" /> Tech Lead (47%)</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-secondary" /> Data Architect (31%)</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-tertiary-fixed" /> QA Node (15%)</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-surface-container-highest" /> Sentinel (7%)</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: REAL-TIME TELEMETRY TRACE STREAM (5 cols) */}
        <div className="xl:col-span-5 flex flex-col h-full space-y-space-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              Live Decision Traces
            </h2>
            <div className="flex items-center gap-1.5">
              <select
                value={selectedAgentFilter}
                onChange={(e) => setSelectedAgentFilter(e.target.value)}
                className="px-2 py-1 rounded-lg bg-surface-container text-on-surface font-code-sm text-[11px] border border-surface-container-high focus:outline-none"
              >
                <option value="all">All Agents</option>
                <option value="tech">Tech Lead</option>
                <option value="data">Data Architect</option>
                <option value="qa">QA Verification</option>
                <option value="sentinel">Sentinel</option>
              </select>
              <button
                onClick={() => setTraces([])}
                className="w-8 h-8 rounded-lg glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                title="Clear stream"
              >
                <span className="material-symbols-outlined text-[17px]">delete_sweep</span>
              </button>
            </div>
          </div>

          <div className="flex-1 bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-xs p-3 overflow-y-auto space-y-2 max-h-[550px]">
            {filteredTraces.map((trace) => (
              <div key={trace.id} className="p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high/40 space-y-1 transition-all">
                <div className="flex items-center justify-between font-code-sm text-[10px]">
                  <span className="text-on-surface-variant/70">{trace.time} · {trace.latency}</span>
                  <span className={`px-1.5 py-0.2 rounded font-bold ${
                    trace.level === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-600' :
                    trace.level === 'ACTION' ? 'bg-amber-500/10 text-amber-600' :
                    trace.level === 'SECURE' ? 'bg-secondary/10 text-secondary' : 'bg-primary/10 text-primary'
                  }`}>
                    {trace.level}
                  </span>
                </div>
                <p className="font-code-sm text-[11px] font-semibold text-on-surface">
                  {trace.agent}
                </p>
                <p className="font-body-sm text-[11px] text-on-surface-variant leading-relaxed">
                  {trace.message}
                </p>
              </div>
            ))}

            {filteredTraces.length === 0 && (
              <div className="h-40 flex flex-col items-center justify-center text-center text-on-surface-variant">
                <div className="w-12 h-12 rounded-xl glass-icon-badge flex items-center justify-center text-on-surface-variant mb-2">
                  <span className="material-symbols-outlined text-[24px]">terminal</span>
                </div>
                <p className="font-body-sm text-xs mt-1">No trace events recorded yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
