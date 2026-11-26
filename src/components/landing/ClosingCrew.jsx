import SquadBot from './SquadBot';

const SELF_HOSTED_POINTS = [
  'FastAPI backend with LangGraph orchestration',
  'Supabase PostgreSQL and Realtime sync',
  'AES-GCM encrypted MCP token vault under your keys',
];

const SHARED_SQUAD_POINTS = [
  'Multi-user channels with @agent mentions',
  'Per-role MCP approval policies and audit logs',
  'Live SSE agent streaming across teammates',
];

const CREW_MEMBERS = [
  { id: 'c1', name: 'DevAgent',      note: 'DevAgent: Engineering',   variant: 'sky',     size: 56,  delay: '0ms' },
  { id: 'c2', name: 'ReviewerAgent', note: 'ReviewerAgent: QA',       variant: 'cyan',    size: 76,  delay: '70ms' },
  { id: 'c3', name: 'TriageAgent',   note: 'TriageAgent: On-Call',    variant: 'emerald', size: 96,  delay: '140ms' },
  { id: 'c4', name: 'DeployAgent',   note: 'DeployAgent: Operations', variant: 'cobalt',  size: 124, delay: '210ms' },
  { id: 'c5', name: 'ReviewerAgent', note: 'ReviewerAgent: Security', variant: 'amber',   size: 96,  delay: '280ms' },
  { id: 'c6', name: 'TriageAgent',   note: 'TriageAgent: Alerts',     variant: 'sky',     size: 76,  delay: '350ms' },
  { id: 'c7', name: 'DevAgent',      note: 'DevAgent: Tests',         variant: 'cyan',    size: 56,  delay: '420ms' },
];

export default function ClosingCrew({
  deployRef,
  ctaRef,
  onGetStarted,
  onSignIn,
  onSelectAgent,
  agents,
}) {
  return (
    <>
      {/* Band 11: Starry Night Horizon Divider (.on) */}
      <section
        className="relative py-24 text-center"
        aria-hidden="true"
      >
        <div className="mx-auto max-w-[720px] px-4 sm:px-6">
          <p className="font-display text-[clamp(1.6rem,3vw,2.4rem)] font-light tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]">
            Your agents keep watch overnight, and wait for your morning sign-off.
          </p>
        </div>
      </section>

      {/* Band 12: Deployment Options (.pr) floating over sky */}
      <section
        id="deploy"
        className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
        aria-labelledby="deploy-heading"
      >
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div ref={deployRef} className="lp-reveal">
            <h2
              id="deploy-heading"
              className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
            >
              Just you, or the whole team.
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-[repeat(2,minmax(0,1fr))]">
              <div className="lp-rv-card rounded-2xl border p-6 sm:p-8">
                <h3 className="text-lg font-medium text-lp-ink">
                  Self-hosted stack
                </h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-lp-muted">
                  Run the React workspace with FastAPI, LangGraph orchestration, and Supabase PostgreSQL under your own environment keys.
                </p>
                <ul className="mt-5 space-y-2 border-t border-[color:var(--lp-line)] pt-4 text-sm text-lp-ink-2">
                  {SELF_HOSTED_POINTS.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>

              <div className="lp-rv-card relative rounded-2xl border p-6 sm:p-8">
                <div className="lp-pt-peek absolute -top-6 right-5">
                  <SquadBot
                    variant="sky"
                    size={42}
                    label="Hop Shared Squad bot"
                    note="Realtime squad sync"
                    blinkDelay="0.9s"
                  />
                </div>
                <h3 className="text-lg font-medium text-lp-ink">
                  Shared squad workspace
                </h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-lp-muted">
                  Invite teammates with role-based access, manage per-user MCP connections, and collaborate in real time.
                </p>
                <ul className="mt-5 space-y-2 border-t border-[color:var(--lp-line)] pt-4 text-sm text-lp-ink-2">
                  {SHARED_SQUAD_POINTS.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 13: Closing CTA (.dw) + Interactive Squad Crew (.dw-crew) */}
      <section
        className="relative overflow-hidden border-t border-[color:var(--lp-sky-nav-line)] pt-20 sm:pt-24"
        aria-labelledby="closing-cta-heading"
      >
        <div className="lp-dot-grid lp-dot-grid-layer" aria-hidden="true" />
        <div className="lp-hero-aura-bottom lp-aura-drift" aria-hidden="true" />

        <div
          ref={ctaRef}
          className="lp-reveal relative z-10 mx-auto max-w-[1180px] px-4 text-center sm:px-6"
        >
          <h2
            id="closing-cta-heading"
            className="mx-auto max-w-[640px] font-display text-[clamp(2.1rem,4.5vw,3.5rem)] font-light leading-[1.04] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)] lp-animate-fade-up"
          >
            Build your team today.
          </h2>
          <p
            className="mx-auto mt-4 max-w-[500px] text-[16px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)] lp-animate-fade-up"
            style={{ animationDelay: '120ms' }}
          >
            Create a squad, invite your teammates, and connect your first MCP tools in minutes.
          </p>

          <div
            className="mt-8 flex flex-col items-center justify-center gap-3 lp-animate-fade-up sm:flex-row sm:gap-4"
            style={{ animationDelay: '220ms' }}
          >
            <button
              type="button"
              onClick={onGetStarted}
              className="lp-btn-lift inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[color:var(--lp-sky-cta-bg)] px-6 py-3 text-[15px] font-medium text-[color:var(--lp-sky-cta-ink)] shadow-sm transition-colors duration-150 hover:bg-[color:var(--lp-sky-cta-hover)] active:bg-[color:var(--lp-sky-cta-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2 sm:w-auto"
            >
              <span>Launch workspace</span>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="lp-btn-lift inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-btn-bg)] px-6 py-3 text-[15px] font-medium text-[color:var(--lp-sky-hero-ink)] backdrop-blur-md transition-colors duration-150 hover:bg-[color:var(--lp-sky-btn-hover)] active:bg-[color:var(--lp-sky-btn-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2 sm:w-auto"
            >
              Sign in
            </button>
          </div>

          {/* 7-bot graduated horizon crew (.dw-crew) */}
          <div className="mt-16 flex flex-wrap items-end justify-center gap-3 pb-6 sm:gap-5">
            {CREW_MEMBERS.map((member, idx) => {
              const targetAgent = agents.find((a) => a.name === member.name);
              return (
                <div
                  key={member.id}
                  className="lp-g-stand flex items-end"
                  style={{ animationDelay: member.delay }}
                >
                  <SquadBot
                    variant={member.variant}
                    size={member.size}
                    label={`Hop ${member.name}`}
                    note={member.note}
                    blinkDelay={`${idx * 0.65}s`}
                    onActivate={() => targetAgent && onSelectAgent(targetAgent)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
