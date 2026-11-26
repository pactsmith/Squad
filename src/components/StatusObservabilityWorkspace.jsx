export default function StatusObservabilityWorkspace() {
  const metricCards = [
    { label: 'Total Tokens Consumed', value: '—', note: 'Telemetry not connected yet' },
    { label: 'Avg. MCP Gateway Latency', value: '—', note: 'No gateway configured' },
    { label: 'Tool Executions', value: '—', note: 'Orchestrator not connected yet' },
    { label: 'Confidential Enclave', value: 'Not Connected', note: 'Runtime service pending' }
  ];

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. HEADER POD */}
        <header className="flex-shrink-0 plum-pod rounded-3xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-bold tracking-tight">
                Agent Status &amp; Observability
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.08] text-on-surface-variant font-code-sm text-[11px] font-semibold">
                Not Connected Yet
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Live agent runtime telemetry and execution traces are not connected yet.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              title="Agent observability service is not connected yet"
              className="px-4 py-1.5 rounded-full font-label-md text-label-md flex items-center gap-1.5 bg-white/[0.06] border border-white/[0.08] text-on-surface-variant/60 cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[17px]">network_check</span>
              <span>Run Diagnostic (Not connected)</span>
            </button>
          </div>
        </header>

        {/* 2. METRICS SUMMARY PODS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 flex-shrink-0">
          {metricCards.map((card) => (
            <div key={card.label} className="plum-pod rounded-2xl p-4">
              <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                {card.label}
              </span>
              <p className="font-headline-md text-headline-sm text-on-surface font-bold mt-1">
                {card.value}
              </p>
              <span className="font-code-sm text-[11px] text-on-surface-variant/80 mt-0.5 block">
                {card.note}
              </span>
            </div>
          ))}
        </div>

        {/* 3. HONEST EMPTY STATE POD */}
        <div className="flex-1 plum-pod rounded-3xl overflow-y-auto p-6 flex items-center justify-center">
          <div className="max-w-lg w-full bg-white/[0.04] backdrop-blur-xl p-8 rounded-3xl border border-white/[0.08] shadow-lg text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-tertiary/15 border border-tertiary/30 text-tertiary flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[32px]">monitoring</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-on-surface font-headline-md tracking-tight">
                No Live Agent Telemetry Yet
              </h2>
              <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
                Agent orchestration, MCP gateways, and trace ingestion are not connected yet. Live node metrics, token usage, and decision traces will appear once the observability backend is wired.
              </p>
            </div>

            <div className="px-4 py-2.5 rounded-full bg-black/20 border border-dashed border-white/15 text-[11px] font-code-sm text-on-surface-variant inline-flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[16px]">cloud_off</span>
              <span>Observability stream: Not connected yet</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
