import { useState, useRef, useEffect } from 'react';
import SquadBot from './SquadBot';

const STAGE_THREADS = [
  {
    id: 'release',
    channel: '#releases',
    topic: 'Production deployments and release checks',
    agent: 'DeployAgent',
    agentVariant: 'cobalt',
    human: 'Maya Chen',
    prompt: '@DeployAgent verify staging checks and stage v2.4.0.',
    reply: 'All 18 CI checks passed on main. Ready to merge PR #42 and tag v2.4.0 once you approve.',
    tool: 'GitHub MCP',
    action: 'Merge PR #42 and tag v2.4.0',
    approvedNote: 'DeployAgent: Production release v2.4.0 shipped with zero errors.',
  },
  {
    id: 'audit',
    channel: '#backend-api',
    topic: 'API endpoints, migrations, and MCP connectors',
    agent: 'ReviewerAgent',
    agentVariant: 'cyan',
    human: 'Liam Patel',
    prompt: '@ReviewerAgent audit the webhook signature handler.',
    reply: 'Constant-time HMAC verified in webhooks.py. Staged a replay-window unit test PR for review.',
    tool: 'Code Audit',
    action: 'Open replay-window test PR',
    approvedNote: 'ReviewerAgent: Opened PR #43 with test_webhook_replay_window.',
  },
  {
    id: 'incident',
    channel: '#incidents',
    topic: 'Realtime alerts and triage with AI teammates',
    agent: 'TriageAgent',
    agentVariant: 'emerald',
    human: 'Elena Rostova',
    prompt: '@TriageAgent inspect EU-West worker latency spike.',
    reply: 'Detected stale pool connections on worker-eu-02. Graceful recycle plan staged for sign-off.',
    tool: 'Infra MCP',
    action: 'Recycle EU-West worker pool',
    approvedNote: 'TriageAgent: Pool recycled cleanly; p95 latency back to 42ms.',
  },
];

const WEEKLY_BARS = [0.42, 0.65, 0.54, 0.82, 0.71, 0.94, 0.78];

/* Split a headline string into word spans for staggered entry animation */
function AnimatedHeadline({ text }) {
  const words = text.split(' ');
  return (
    <span aria-label={text}>
      {words.map((word, i) => (
        <span
          key={i}
          className="lp-animate-word inline-block"
          style={{ animationDelay: `${60 + i * 50}ms` }}
          aria-hidden="true"
        >
          {word}{i < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
}

export default function HeroStage({
  agents,
  selectedAgentId,
  onSelectAgent,
  onGetStarted,
  rosterRef,
}) {
  const [stageId, setStageId] = useState('release');
  const [holdStatus, setHoldStatus] = useState({});
  const [holdingId, setHoldingId] = useState(null);
  const holdTimerRef = useRef(null);

  useEffect(() => () => {
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
  }, []);

  const activeStage =
    STAGE_THREADS.find((t) => t.id === stageId) || STAGE_THREADS[0];
  const stageApproval = holdStatus[activeStage.id] || 'pending';

  const startHold = () => {
    if (stageApproval !== 'pending') return;
    setHoldingId(activeStage.id);
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      setHoldingId(null);
      setHoldStatus((prev) => ({ ...prev, [activeStage.id]: 'approved' }));
    }, 650);
  };

  const cancelHold = () => {
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    setHoldingId(null);
  };

  const approveImmediately = () => {
    cancelHold();
    setHoldStatus((prev) => ({ ...prev, [activeStage.id]: 'approved' }));
  };

  return (
    <>
      {/* Hero Section over fixed scroll-driven sky canvas */}
      <section className="relative overflow-hidden">
        <div className="lp-dot-grid lp-dot-grid-layer" aria-hidden="true" />
        <div className="lp-hero-aura lp-aura-drift" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-[1180px] px-4 pb-12 pt-12 sm:px-6 sm:pt-16 lg:pt-20">
          <div className="mx-auto max-w-[780px] text-center">
            <h1 className="font-display text-[clamp(2.5rem,5.6vw,4.35rem)] font-light leading-[1.03] tracking-[-0.035em] text-[color:var(--lp-sky-hero-ink)] [text-wrap:balance] [overflow-wrap:break-word] min-w-0">
              <AnimatedHeadline text="Team and AI agents, in one chat." />
            </h1>

            <p
              className="mx-auto mt-6 max-w-[560px] text-[17px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)] lp-animate-fade-up sm:text-[18px]"
              style={{ animationDelay: '320ms' }}
            >
              Shared squad channels with MCP tools and human approval before actions run.
            </p>

            <div
              className="mt-8 flex flex-col items-center justify-center gap-3 lp-animate-fade-up sm:flex-row sm:gap-4"
              style={{ animationDelay: '420ms' }}
            >
              <button
                type="button"
                onClick={onGetStarted}
                className="lp-btn-lift inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[color:var(--lp-sky-cta-bg)] px-6 py-3 text-[15px] font-medium text-[color:var(--lp-sky-cta-ink)] shadow-sm transition-colors duration-150 hover:bg-[color:var(--lp-sky-cta-hover)] active:bg-[color:var(--lp-sky-cta-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2 sm:w-auto"
              >
                <span>Start a workspace</span>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>

              <a
                href="#workspace-preview"
                className="lp-btn-lift inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-nav-bg)] px-6 py-3 text-[15px] font-medium text-[color:var(--lp-sky-hero-ink)] transition-colors duration-150 hover:bg-[color:var(--lp-sky-btn-hover)] active:bg-[color:var(--lp-sky-btn-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2 sm:w-auto"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Elevated Hero Live Workspace Window (.hx-stage) */}
          <div
            className="lp-hx-rise relative mx-auto mt-12 max-w-[1040px]"
            style={{ animationDelay: '520ms' }}
          >
            {/* Perched interactive SquadBot companions */}
            <div className="lp-pt-peek absolute -top-7 right-6 z-20">
              <SquadBot
                variant={activeStage.agentVariant}
                size={46}
                label={`Hop ${activeStage.agent}`}
                note={stageApproval === 'approved' ? 'Shipped cleanly' : 'Waiting on your hold'}
                blinkDelay="0.3s"
              />
            </div>

            <div className="lp-rv-card overflow-hidden rounded-2xl border">
              <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)]">
                {/* Left Sidebar: Channels, Agents, Weekly Report */}
                <aside className="border-b border-[color:var(--lp-line)] bg-lp-side p-4 md:border-b-0 md:border-r">
                  <p className="px-2 text-xs font-medium text-lp-faint">Channels</p>
                  <div className="mt-2 flex flex-row gap-1 overflow-x-auto md:flex-col" role="tablist" aria-label="Hero live thread switcher">
                    {STAGE_THREADS.map((item) => {
                      const isActive = item.id === activeStage.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => {
                            cancelHold();
                            setStageId(item.id);
                          }}
                          className={`min-h-[36px] shrink-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent ${
                            isActive
                              ? 'bg-lp-ink text-lp-raised'
                              : 'text-lp-muted hover:bg-lp-sunken hover:text-lp-ink'
                          }`}
                        >
                          {item.channel}
                        </button>
                      );
                    })}
                  </div>

                  {/* Weekly Activity Mini-Bars */}
                  <div className="mt-5 hidden rounded-xl border border-[color:var(--lp-line)] bg-lp-raised p-3 md:block">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-lp-ink">MCP checks</span>
                      <span className="text-lp-ok">Healthy</span>
                    </div>
                    <div className="mt-2.5 flex h-10 items-end gap-1.5" aria-hidden="true">
                      {WEEKLY_BARS.map((ratio, idx) => (
                        <span
                          key={idx}
                          className="flex-1 rounded-sm bg-lp-agent/80 transition-transform duration-300"
                          style={{
                            height: '100%',
                            transformOrigin: 'bottom',
                            transform: `scaleY(${ratio})`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </aside>

                {/* Main Live Thread + Hold-to-Approve */}
                <div key={activeStage.id} className="lp-animate-fade-in flex flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--lp-line)] pb-3">
                      <div>
                        <p className="text-sm font-medium text-lp-ink">{activeStage.channel}</p>
                        <p className="text-xs text-lp-muted">{activeStage.topic}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          stageApproval === 'approved'
                            ? 'bg-[color:var(--lp-ok-soft)] text-lp-ok'
                            : 'bg-lp-warn-soft text-lp-warn'
                        }`}
                      >
                        {stageApproval === 'approved' ? `${activeStage.tool}: Approved` : `${activeStage.tool}: Pending`}
                      </span>
                    </div>

                    <div className="mt-4 space-y-4">
                      <div className="flex items-start gap-3">
                        <span
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lp-sunken text-xs font-medium text-lp-ink"
                          aria-hidden="true"
                        >
                          {activeStage.human.slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-lp-ink">{activeStage.human}</p>
                          <p className="mt-0.5 text-sm leading-[1.5] text-lp-muted">{activeStage.prompt}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <SquadBot variant={activeStage.agentVariant} size={32} interactive={false} />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-lp-ink">{activeStage.agent}</p>
                          <p className="mt-0.5 text-sm leading-[1.5] text-lp-ink-2">
                            {stageApproval === 'approved' ? activeStage.approvedNote : activeStage.reply}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Hold-to-Approve Action Bar */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color:var(--lp-line)] bg-lp-sunken px-4 py-3">
                    <span className="text-xs font-medium text-lp-ink">{activeStage.action}</span>

                    {stageApproval === 'pending' ? (
                      <button
                        type="button"
                        onPointerDown={startHold}
                        onPointerUp={cancelHold}
                        onPointerLeave={cancelHold}
                        onClick={(e) => {
                          if (e.detail === 0) approveImmediately();
                        }}
                        className="relative min-h-[36px] cursor-pointer overflow-hidden rounded-lg bg-lp-ink px-4 py-1.5 text-xs font-medium text-lp-raised transition-colors duration-150 hover:bg-lp-ink-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                      >
                        {holdingId === activeStage.id && (
                          <span
                            className="lp-cw-fill pointer-events-none absolute inset-0 bg-lp-ok/40"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">
                          {holdingId === activeStage.id ? 'Holding...' : 'Hold to approve'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setHoldStatus((prev) => ({ ...prev, [activeStage.id]: 'pending' }))
                        }
                        className="min-h-[36px] cursor-pointer rounded-lg border border-[color:var(--lp-line-2)] bg-lp-raised px-3.5 py-1.5 text-xs font-medium text-lp-ink transition-colors duration-150 hover:bg-lp-bg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                      >
                        Reset action
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Teammate Roster Strip (.ai) with running halo rings */}
      <section
        id="agent-roster"
        className="py-14"
        aria-label="AI teammate roster"
      >
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <p className="mb-6 text-center text-sm font-medium text-[color:var(--lp-sky-hero-lead)]">
            Select an AI teammate to jump into their live squad channel
          </p>
          <div
            ref={rosterRef}
            className="lp-reveal grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))]"
          >
            {agents.map((agent, i) => {
              const isSelected = selectedAgentId === agent.id;
              const botTones = ['cobalt', 'sky', 'cyan', 'emerald'];
              return (
                <button
                  key={agent.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectAgent(agent)}
                  className={`lp-rv-card flex w-full cursor-pointer flex-col justify-between whitespace-normal rounded-2xl border p-5 text-left transition-colors duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent focus-visible:ring-offset-2 ${
                    isSelected ? 'ring-2 ring-[color:var(--lp-agent)]' : ''
                  }`}
                  style={{ transitionDelay: `${i * 60}ms` }}
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="relative inline-flex shrink-0">
                        <span
                          className="lp-ac-halo absolute -inset-1 bg-lp-agent-soft"
                          style={{ borderRadius: 'var(--lp-agent-radius)' }}
                          aria-hidden="true"
                        />
                        <SquadBot
                          variant={botTones[i % botTones.length]}
                          size={40}
                          interactive={false}
                          blinkDelay={`${i * 0.9}s`}
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-lp-ink">
                          {agent.name}
                        </p>
                        <p className="text-xs text-lp-agent">
                          {agent.role}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-[14px] leading-[1.55] text-lp-muted">
                      {agent.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {agent.badges.map((badge) => (
                      <span
                        key={badge}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          isSelected
                            ? 'bg-lp-agent-soft text-lp-agent'
                            : 'bg-lp-sunken text-lp-ink-2'
                        }`}
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
