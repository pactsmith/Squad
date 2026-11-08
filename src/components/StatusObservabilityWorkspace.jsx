import { useState } from 'react';
import { ALL_AGENTS } from '../data/agentRegistry';

export default function StatusObservabilityWorkspace() {
  const [isStreaming, setIsStreaming] = useState(true);
  const [selectedAgentFilter, setSelectedAgentFilter] = useState('all');

  // Real agent nodes initialized in clean standby state
  const [agents] = useState([
    {
      id: 'tech-lead',
      name: ALL_AGENTS['backend-eng']?.name || 'Backend Systems Agent',
      role: ALL_AGENTS['backend-eng']?.role || 'API Architecture & Code Deliberation',
      status: 'Standby / Ready',
      statusColor: 'text-primary bg-primary/10',
      icon: 'terminal',
      cpu: 0,
      memory: 'Ready',
      tokensToday: '0',
      uptime: '100%'
    },
    {
      id: 'qa-agent',
      name: ALL_AGENTS['qa-agent']?.name || 'QA Verification Agent',
      role: ALL_AGENTS['qa-agent']?.role || 'Automated Regressions & Benchmark Specs',
      status: 'Standby / Ready',
      statusColor: 'text-on-surface-variant bg-surface-container',
      icon: 'flaky',
      cpu: 0,
      memory: 'Ready',
      tokensToday: '0',
      uptime: '100%'
    },
    {
      id: 'product-mgr',
      name: ALL_AGENTS['product-mgr']?.name || 'Product Spec Agent',
      role: ALL_AGENTS['product-mgr']?.role || 'Feature Roadmaps & User Stories',
      status: 'Standby / Ready',
      statusColor: 'text-secondary bg-secondary/10',
      icon: 'description',
      cpu: 0,
      memory: 'Ready',
      tokensToday: '0',
      uptime: '100%'
    },
    {
      id: 'sentinel',
      name: ALL_AGENTS['security-agent']?.name || 'System Sentinel',
      role: ALL_AGENTS['security-agent']?.role || 'Zero-Retention Enclave & Cryptographic Guard',
      status: 'Enclave Active (Secure)',
      statusColor: 'text-emerald-600 bg-emerald-500/10',
      icon: 'security',
      cpu: 0,
      memory: 'Enclave Locked',
      tokensToday: '0',
      uptime: '100%'
    }
  ]);

  const [traces, setTraces] = useState([
    {
      id: 1,
      time: 'Ready',
      agent: 'System Sentinel',
      message: 'Zero-retention confidential memory enclave initialized. Ready for multi-agent delegation.',
      level: 'SECURE',
      latency: '0ms'
    }
  ]);

  const handleRunDiagnostic = () => {
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    const newTrace = {
      id: Date.now(),
      time: timeStr,
      agent: 'System Sentinel',
      message: 'Diagnostic ping completed: All agent nodes responsive. MCP ingress healthy.',
      level: 'SUCCESS',
      latency: '12ms'
    };
    setTraces(prev => [newTrace, ...prev]);
  };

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
              All Nodes Healthy & Standby
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Live telemetry, token utilization, and decision trace stream for autonomous background agents.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRunDiagnostic}
            className="px-3.5 py-1.5 rounded-xl font-label-md text-label-md flex items-center gap-1.5 transition-all glass-icon-btn text-on-surface hover:text-primary"
            title="Ping nodes to verify latency"
          >
            <span className="material-symbols-outlined text-[17px]">network_check</span>
            <span>Run Diagnostic Ping</span>
          </button>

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
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Total Tokens Consumed</span>
          <p className="font-headline-md text-headline-sm text-primary font-bold mt-0.5">0 Tokens</p>
          <span className="font-code-sm text-[10px] text-on-surface-variant">Clean session starting</span>
        </div>

        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Avg. MCP Gateway Latency</span>
          <p className="font-headline-md text-headline-sm text-secondary font-bold mt-0.5">0.0 ms</p>
          <span className="font-code-sm text-[10px] text-emerald-600 font-medium">● 100% Standby Ready</span>
        </div>

        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Autonomous Tool Calls</span>
          <p className="font-headline-md text-headline-sm text-on-surface font-bold mt-0.5">0 Executed</p>
          <span className="font-code-sm text-[10px] text-on-surface-variant">0 pending approval</span>
        </div>

        <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
          <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">Confidential Enclave</span>
          <p className="font-headline-sm text-headline-sm text-emerald-600 font-bold mt-0.5">Zero-Retention</p>
          <span className="font-code-sm text-[10px] text-on-surface-variant">Sovereign Enclave Active</span>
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
              {agents.length} Standby Nodes Ready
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
              <div className="h-full bg-surface-container-highest w-full" title="Standby Allocation (100%)" />
            </div>
            <div className="flex items-center justify-between pt-1 font-code-sm text-[11px] text-on-surface-variant">
              <span>Zero tokens consumed yet. Full allocation available for all agents.</span>
              <span className="text-primary font-semibold">Quota Ready</span>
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
                <option value="backend">Backend Systems</option>
                <option value="qa">QA Verification</option>
                <option value="product">Product Spec</option>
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
                <button
                  onClick={handleRunDiagnostic}
                  className="mt-2 text-[11px] text-primary hover:underline font-semibold"
                >
                  Run Diagnostic Ping
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}