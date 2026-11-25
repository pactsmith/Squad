export default function FilesWorkspace() {
  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-semibold tracking-tight">
              Git Repositories &amp; Workspaces
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[11px] font-semibold">
              Not Connected Yet
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Git repository hosting and MCP filesystem connectors are not connected yet.
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Git repository backend is not connected yet"
          className="px-3.5 py-1.5 rounded-xl bg-surface-container text-on-surface-variant/60 font-label-md text-label-md flex items-center gap-1.5 cursor-not-allowed self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]">add_link</span>
          <span>Connect Repository</span>
        </button>
      </header>

      <div className="flex-1 h-full overflow-y-auto flex flex-col items-center justify-center p-6 text-center bg-surface">
        <div className="max-w-lg w-full bg-surface-container-lowest/90 backdrop-blur-xl p-8 rounded-3xl border border-surface-container-high shadow-sm space-y-5">
          <div className="w-16 h-16 rounded-3xl glass-icon-badge text-primary flex items-center justify-center mx-auto shadow-md">
            <span className="material-symbols-outlined text-[36px]">source</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-on-surface font-headline-md tracking-tight">
              No Git repositories connected yet
            </h2>
            <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
              Git repository integration is not connected yet. Linking GitHub repositories, reading live remote file trees, and inspecting pull request diffs require a backend repository service.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low border border-dashed border-surface-container-high text-[11px] font-code-sm text-on-surface-variant flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[16px]">cloud_off</span>
            <span>Repository integration status: Not connected yet</span>
          </div>

          <div className="pt-1">
            <button
              type="button"
              disabled
              title="Git repository backend is not connected yet"
              className="px-5 py-2.5 rounded-xl bg-surface-container text-on-surface-variant/60 text-xs font-semibold inline-flex items-center gap-2 cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[18px]">code_blocks</span>
              <span>Connect Git Repository (Not connected yet)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
