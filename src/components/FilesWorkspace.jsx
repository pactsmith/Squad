export default function FilesWorkspace() {
  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        <header className="flex-shrink-0 plum-pod rounded-3xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-bold tracking-tight">
                Git Repositories &amp; Workspaces
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.08] text-on-surface-variant font-code-sm text-[11px] font-semibold">
                Not Connected Yet
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Git repository hosting and MCP filesystem connectors are not connected yet.
            </p>
          </div>

          <button
            type="button"
            disabled
            title="Git repository backend is not connected yet"
            className="px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-on-surface-variant/60 font-label-md text-label-md flex items-center gap-1.5 cursor-not-allowed self-start sm:self-auto"
          >
            <span className="material-symbols-outlined text-[18px]">add_link</span>
            <span>Connect Repository</span>
          </button>
        </header>

        <div className="flex-1 plum-pod rounded-3xl overflow-y-auto flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-lg w-full bg-white/[0.04] backdrop-blur-xl p-8 rounded-3xl border border-white/[0.08] shadow-lg space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-tertiary/15 border border-tertiary/30 text-tertiary flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[32px]">source</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-on-surface font-headline-md tracking-tight">
                No Git repositories connected yet
              </h2>
              <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
                Git repository integration is not connected yet. Linking GitHub repositories, reading live remote file trees, and inspecting pull request diffs require a backend repository service.
              </p>
            </div>

            <div className="px-4 py-2.5 rounded-full bg-black/20 border border-dashed border-white/15 text-[11px] font-code-sm text-on-surface-variant inline-flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[16px]">cloud_off</span>
              <span>Repository integration status: Not connected yet</span>
            </div>

            <div className="pt-1">
              <button
                type="button"
                disabled
                title="Git repository backend is not connected yet"
                className="px-5 py-2.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-on-surface-variant/60 text-xs font-semibold inline-flex items-center gap-2 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">code_blocks</span>
                <span>Connect Git Repository (Not connected yet)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
