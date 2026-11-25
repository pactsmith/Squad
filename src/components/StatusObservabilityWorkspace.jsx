export default function StatusObservabilityWorkspace() {
  const metricCards = [
    { label: 'Total Tokens Consumed', value: '—', note: 'Telemetry not connected yet' },
    { label: 'Avg. MCP Gateway Latency', value: '—', note: 'No gateway configured' },
    { label: 'Tool Executions', value: '—', note: 'Orchestrator not connected yet' },
    { label: 'Confidential Enclave', value: 'Not Connected', note: 'Runtime service pending' }
  ];

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      {/* 1. HEADER */}
      <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-semibold tracking-tight">
              Agent Status &amp; Observability
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[11px] font-semibold">
              Not Connected Yet
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Live agent runtime telemetry and execution traces are not connected yet.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            title="Agent observability service is not connected yet"
            className="px-3.5 py-1.5 rounded-xl font-label-md text-label-md flex items-center gap-1.5 bg-surface-container text-on-surface-variant/60 cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[17px]">network_check</span>
            <span>Run Diagnostic (Not connected)</span>
          </button>
        </div>
      </header>

      {/* 2. METRICS SUMMARY BAR */}
      <div className="bg-surface-container-lowest/80 px-4 sm:px-space-md py-space-sm border-b border-surface-container-low grid grid-cols-2 lg:grid-cols-4 gap-space-sm flex-shrink-0">
        {metricCards.map((card) => (
          <div key={card.label} className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container-high/60">
            <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              {card.label}
            </span>
            <p className="font-headline-md text-headline-sm text-on-surface font-bold mt-0.5">
              {card.value}
            </p>
            <span className="font-code-sm text-[10px] text-on-surface-variant">
              {card.note}
            </span>
          </div>
        ))}
      </div>

      {/* 3. HONEST EMPTY STATE */}
      <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center bg-surface">
        <div className="max-w-lg w-full bg-surface-container-lowest/90 backdrop-blur-xl p-8 rounded-3xl border border-surface-container-high shadow-sm text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl glass-icon-badge text-primary flex items-center justify-center mx-auto shadow-md">
            <span className="material-symbols-outlined text-[36px]">monitoring</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-on-surface font-headline-md tracking-tight">
              No Live Agent Telemetry Yet
            </h2>
            <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
              Agent orchestration, MCP gateways, and trace ingestion are not connected yet. Live node metrics, token usage, and decision traces will appear once the observability backend is wired.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low border border-dashed border-surface-container-high text-[11px] font-code-sm text-on-surface-variant flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[16px]">cloud_off</span>
            <span>Observability stream: Not connected yet</span>
          </div>
        </div>
      </div>
    </div>
  );
}
