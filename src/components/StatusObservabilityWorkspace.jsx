export default function StatusObservabilityWorkspace() {
  const metricCards = [
    { label: 'Total Tokens Consumed', value: '—', note: 'Telemetry not connected yet' },
    { label: 'Avg. MCP Gateway Latency', value: '—', note: 'No gateway configured' },
    { label: 'Tool Executions', value: '—', note: 'Orchestrator not connected yet' },
    { label: 'Confidential Enclave', value: 'Not Connected', note: 'Runtime service pending' }
  ];

  return (
    <div className="flex h-full w-full bg-[var(--lp-bg)] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. HEADER */}
        <header className="flex-shrink-0 bg-[var(--lp-raised)] border border-[var(--lp-line-2)] rounded-2xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-[family-name:var(--lp-font-display)] text-xl sm:text-2xl text-[var(--lp-ink)] font-bold tracking-tight">
                Agent Status &amp; Observability
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-[var(--lp-warn)] font-code-sm text-[11px] font-semibold">
                Pending Telemetry
              </span>
            </div>
            <p className="font-body-sm text-xs text-[var(--lp-muted)] mt-1">
              Live agent telemetry and execution traces will stream here once connected.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              title="Agent observability service is not connected yet"
              className="px-4 py-2 rounded-xl font-label-md text-xs flex items-center gap-1.5 bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)]/60 cursor-not-allowed whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">network_check</span>
              <span className="whitespace-nowrap">Run Diagnostic</span>
            </button>
          </div>
        </header>

        {/* 2. METRICS SUMMARY PODS (Responsive minmax card grid) */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 flex-shrink-0">
          {metricCards.map((card) => (
            <div key={card.label} className="lp-rv-card border rounded-2xl p-4">
              <span className="font-code-sm text-[11px] text-[var(--lp-muted)] font-medium">
                {card.label}
              </span>
              <p className="font-[family-name:var(--lp-font-display)] text-xl text-[var(--lp-ink)] font-bold mt-1">
                {card.value}
              </p>
              <span className="font-code-sm text-[11px] text-[var(--lp-muted)]/80 mt-0.5 block">
                {card.note}
              </span>
            </div>
          ))}
        </div>

        {/* 3. HONEST EMPTY STATE */}
        <div className="flex-1 bg-[var(--lp-raised)] border border-[var(--lp-line)] rounded-2xl overflow-y-auto p-6 flex items-center justify-center shadow-xs">
          <div className="lp-rv-card max-w-md w-full p-8 rounded-2xl border text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[28px]">monitoring</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[var(--lp-ink)] font-[family-name:var(--lp-font-display)] tracking-tight">
                No Live Agent Telemetry Yet
              </h2>
              <p className="text-xs text-[var(--lp-muted)] max-w-sm mx-auto leading-relaxed">
                Live node metrics, token usage, and decision traces will appear once the observability backend is wired.
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-full bg-[var(--lp-raised)] border border-dashed border-[var(--lp-line-2)] text-[11px] font-code-sm text-[var(--lp-muted)] inline-flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[15px]">cloud_off</span>
              <span>Observability stream: Not connected yet</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
