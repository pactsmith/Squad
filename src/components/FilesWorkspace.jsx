export default function FilesWorkspace() {
  return (
    <div className="flex h-full w-full bg-[var(--lp-bg)] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. TOP HEADER */}
        <header className="flex-shrink-0 bg-[var(--lp-raised)] border border-[var(--lp-line-2)] rounded-2xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-[family-name:var(--lp-font-display)] text-xl sm:text-2xl text-[var(--lp-ink)] font-bold tracking-tight">
                Git Repositories &amp; Workspaces
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-[var(--lp-warn)] font-code-sm text-[11px] font-semibold">
                Not Connected Yet
              </span>
            </div>
            <p className="font-body-sm text-xs text-[var(--lp-muted)] mt-1">
              Connect Git repositories and remote file trees to inspect code and diffs.
            </p>
          </div>

          <button
            type="button"
            disabled
            title="Git repository backend is not connected yet"
            className="px-4 py-2 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)]/60 font-label-md text-xs flex items-center gap-1.5 cursor-not-allowed self-start sm:self-auto whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[17px]">add_link</span>
            <span className="whitespace-nowrap">Connect Repository</span>
          </button>
        </header>

        {/* 2. HONEST EMPTY STATE */}
        <div className="flex-1 bg-[var(--lp-raised)] border border-[var(--lp-line)] rounded-2xl overflow-y-auto flex flex-col items-center justify-center p-6 text-center shadow-xs">
          <div className="lp-rv-card max-w-md w-full p-8 rounded-2xl border space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[28px]">source</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[var(--lp-ink)] font-[family-name:var(--lp-font-display)] tracking-tight">
                No Git repositories connected yet
              </h2>
              <p className="text-xs text-[var(--lp-muted)] max-w-sm mx-auto leading-relaxed">
                Linking GitHub repositories and inspecting pull request diffs require a backend repository service.
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-full bg-[var(--lp-raised)] border border-dashed border-[var(--lp-line-2)] text-[11px] font-code-sm text-[var(--lp-muted)] inline-flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[15px]">cloud_off</span>
              <span>Repository integration status: Not connected yet</span>
            </div>

            <div className="pt-1">
              <button
                type="button"
                disabled
                title="Git repository backend is not connected yet"
                className="px-4 py-2 rounded-xl bg-[var(--lp-raised)] border border-[var(--lp-line)] text-[var(--lp-muted)]/60 text-xs font-medium inline-flex items-center gap-2 cursor-not-allowed whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">code_blocks</span>
                <span className="whitespace-nowrap">Connect Git Repository</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
