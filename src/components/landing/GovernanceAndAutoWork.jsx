import { useState, useEffect } from 'react';
import SquadBot from './SquadBot';

const AUTONOMY_STEPS = [
  {
    id: 'open',
    time: '02:14',
    short: '1. Opens workspace',
    actor: 'DeployAgent',
    title: 'Opened #releases and scanned recent commits',
    detail: 'Collected 4 merged PRs since v2.3.9 and verified staging health.',
    needsUser: false,
    badge: 'Running',
  },
  {
    id: 'call',
    time: '02:16',
    short: '2. Calls you for code',
    actor: 'DeployAgent',
    title: 'Paused for human approval before tagging',
    detail: 'Write access to main requires explicit squad confirmation.',
    needsUser: true,
    badge: 'Take over',
  },
  {
    id: 'fill',
    time: '08:01',
    short: '3. Stages release',
    actor: 'DeployAgent',
    title: 'Generated v2.4.0 release changelog',
    detail: 'Summarized PR diffs, migration notes, and breaking-change checks.',
    needsUser: false,
    badge: 'Staging',
  },
  {
    id: 'upload',
    time: '08:02',
    short: '4. Attaches check logs',
    actor: 'ReviewerAgent',
    title: 'Attached 18/18 passing CI reports',
    detail: 'Linked test suite artifacts and HMAC audit results to the release.',
    needsUser: false,
    badge: 'Verified',
  },
  {
    id: 'publish',
    time: '08:03',
    short: '5. Publishes',
    actor: 'DeployAgent',
    title: 'Published release v2.4.0 to #releases',
    detail: 'Posted final release link and notified the squad in real time.',
    needsUser: false,
    badge: 'Published',
  },
];

const TOOL_OPTIONS = ['Read only', 'Read & write', 'Ask for approval'];

const INITIAL_TOOLS = {
  'GitHub MCP': 'Ask for approval',
  'Supabase MCP': 'Read only',
  'Infra MCP': 'Ask for approval',
};

export default function GovernanceAndAutoWork({
  bgWorkRef,
  approvalsRef,
  governanceRoles,
  selectedRoleId,
  onSelectRole,
}) {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [toolPolicies, setToolPolicies] = useState(INITIAL_TOOLS);

  const activeRole =
    governanceRoles.find((r) => r.id === selectedRoleId) || governanceRoles[0];

  useEffect(() => {
    if (!isPlaying) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActiveStepIdx(AUTONOMY_STEPS.length - 1);
      setIsPlaying(false);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % AUTONOMY_STEPS.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const activeStep = AUTONOMY_STEPS[activeStepIdx] || AUTONOMY_STEPS[0];

  const derivedRules = Object.entries(toolPolicies).map(([tool, mode]) => ({
    label: `${tool}: ${mode === 'Read only' ? 'Query & inspect' : mode === 'Read & write' ? 'Direct write enabled' : 'Require human sign-off'}`,
    state: mode === 'Ask for approval' ? 'Approval gated' : mode === 'Read & write' ? 'Allowed' : 'Read only',
    tone: mode === 'Ask for approval' ? 'warn' : 'ok',
  }));

  return (
    <>
      {/* Band 8: 5-Step Autonomy Computer Simulator (.cw) over sky */}
      <section
        className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
        aria-labelledby="background-work-heading"
      >
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div
            ref={bgWorkRef}
            className="lp-reveal grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]"
          >
            <div>
              <h2
                id="background-work-heading"
                className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
              >
                The agents do the prep work, even while you sleep.
              </h2>
              <p className="mt-4 text-[15px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)]">
                Agents stage updates and verify checks in the background, then pause for your sign-off whenever a workflow needs human approval.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="lp-btn-lift inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[color:var(--lp-sky-cta-bg)] px-4 py-2 text-xs font-medium text-[color:var(--lp-sky-cta-ink)] transition-colors duration-150 hover:bg-[color:var(--lp-sky-cta-hover)] active:bg-[color:var(--lp-sky-cta-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)]"
                >
                  <span
                    className={`inline-block h-2 w-2 rounded-full bg-lp-agent ${isPlaying ? 'lp-cw-click' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isPlaying ? 'Pause simulation' : 'Play 5-step run'}</span>
                </button>
              </div>
            </div>

            {/* 5-Step Simulator Window */}
            <div className="lp-rv-card relative rounded-2xl border p-5 sm:p-6">
              <div className="lp-pt-peek absolute -top-6 right-5">
                <SquadBot
                  variant="amber"
                  size={42}
                  label="Hop Autonomy Bot"
                  note={activeStep.badge}
                  blinkDelay="0.7s"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--lp-line)] pb-3">
                <span className="text-xs font-medium text-lp-ink">
                  Agent runner: {activeStep.actor}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    activeStep.needsUser
                      ? 'bg-lp-warn-soft text-lp-warn'
                      : 'bg-[color:var(--lp-ok-soft)] text-lp-ok'
                  }`}
                >
                  {activeStep.badge}
                </span>
              </div>

              <div key={activeStep.id} className="lp-cw-call mt-4 rounded-xl border border-[color:var(--lp-line)] bg-lp-sunken p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-lp-ink">{activeStep.title}</p>
                  <span className="font-code-sm text-xs text-lp-faint">{activeStep.time}</span>
                </div>
                <p className="mt-1.5 text-sm leading-[1.55] text-lp-muted">{activeStep.detail}</p>

                {activeStep.needsUser && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveStepIdx(2);
                      }}
                      className="min-h-[34px] cursor-pointer rounded-lg bg-lp-agent px-3 py-1 text-xs font-medium text-lp-on-agent transition-colors duration-150 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                    >
                      Approve and resume
                    </button>
                  </div>
                )}
              </div>

              {/* 5-Step Progress Scrubber */}
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-lp-sunken">
                <div
                  key={activeStep.id}
                  className="lp-cw-fill h-full rounded-full bg-lp-agent"
                  style={{
                    transform: `scaleX(${(activeStepIdx + 1) / AUTONOMY_STEPS.length})`,
                  }}
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Autonomy timeline steps">
                {AUTONOMY_STEPS.map((step, idx) => {
                  const isCurrent = idx === activeStepIdx;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveStepIdx(idx);
                      }}
                      className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent ${
                        isCurrent
                          ? 'bg-lp-ink text-lp-raised'
                          : 'bg-lp-sunken text-lp-muted hover:text-lp-ink'
                      }`}
                    >
                      {step.short}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 9: Human-in-the-Loop Governance (.gv) + Per-Tool Segmented Matrix (.gv-card) */}
      <section
        id="approvals"
        className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
        aria-labelledby="approvals-heading"
      >
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div
            ref={approvalsRef}
            className="lp-reveal grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
          >
            <div>
              <h2
                id="approvals-heading"
                className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
              >
                The team decides what each agent may do.
              </h2>
              <p className="mt-4 max-w-[540px] text-[15px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)]">
                Every external MCP action passes through explicit human-in-the-loop confirmation, keeping credentials encrypted on the backend and out of the browser.
              </p>

              <div
                role="group"
                aria-label="Preview role permissions"
                className="mt-6 flex flex-wrap gap-2"
              >
                {governanceRoles.map((role) => {
                  const isSelected = role.id === activeRole.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectRole(role.id)}
                      className={`min-h-[38px] cursor-pointer rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] ${
                        isSelected
                          ? 'border-[color:var(--lp-sky-cta-bg)] bg-[color:var(--lp-sky-cta-bg)] text-[color:var(--lp-sky-cta-ink)]'
                          : 'border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-btn-bg)] text-[color:var(--lp-sky-hero-ink)] hover:bg-[color:var(--lp-sky-btn-hover)]'
                      }`}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>

              <ul
                key={activeRole.id}
                className="lp-animate-fade-in lp-rv-card mt-4 divide-y divide-[color:var(--lp-line)] rounded-xl border"
              >
                {activeRole.permissions.map((perm) => (
                  <li
                    key={perm.action}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <span className="text-lp-ink">{perm.action}</span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        perm.tone === 'ok'
                          ? 'bg-[color:var(--lp-ok-soft)] text-lp-ok'
                          : perm.tone === 'warn'
                          ? 'bg-lp-warn-soft text-lp-warn'
                          : 'bg-lp-sunken text-lp-ink-2'
                      }`}
                    >
                      {perm.access}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Interactive Agent Policy Card (.gv-card) with Per-Tool Segmented Toggles */}
            <div className="lp-rv-card relative rounded-2xl border p-6">
              <div className="lp-pt-peek absolute -top-6 right-5">
                <SquadBot
                  variant="amber"
                  size={42}
                  label="Hop Policy Guard"
                  note="Live tool policy active"
                  blinkDelay="1.5s"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--lp-line)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="relative inline-flex shrink-0">
                    <span
                      className="lp-ac-halo absolute -inset-1 bg-lp-agent-soft"
                      style={{ borderRadius: 'var(--lp-agent-radius)' }}
                      aria-hidden="true"
                    />
                    <SquadBot
                      variant="cobalt"
                      size={44}
                      interactive={false}
                      blinkDelay="0.2s"
                    />
                  </span>
                  <div>
                    <p className="text-base font-medium text-lp-ink">DeployAgent</p>
                    <p className="text-xs text-lp-muted">Operations Teammate</p>
                  </div>
                </div>
                <span className="rounded-full bg-lp-agent-soft px-3 py-1 text-xs font-medium text-lp-agent">
                  LangGraph
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-4 border-b border-[color:var(--lp-line)] py-4 text-xs">
                <div>
                  <dt className="text-lp-muted">Policy Owner</dt>
                  <dd className="mt-1 font-medium text-lp-ink">Maya Chen</dd>
                </div>
                <div>
                  <dt className="text-lp-muted">Active Channel</dt>
                  <dd className="mt-1 font-medium text-lp-ink">#releases</dd>
                </div>
              </dl>

              {/* Per-Tool Segmented Controls */}
              <div className="mt-4 space-y-3 border-b border-[color:var(--lp-line)] pb-4">
                {Object.entries(toolPolicies).map(([toolName, currentMode]) => (
                  <div key={toolName} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-lp-ink">{toolName}</span>
                    <div className="inline-flex rounded-lg bg-lp-sunken p-0.5">
                      {TOOL_OPTIONS.map((option) => {
                        const selected = currentMode === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setToolPolicies((prev) => ({ ...prev, [toolName]: option }))
                            }
                            className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent ${
                              selected
                                ? 'bg-lp-raised text-lp-ink shadow-xs'
                                : 'text-lp-muted hover:text-lp-ink'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <ul className="mt-4 space-y-2.5">
                {derivedRules.map((rule) => (
                  <li
                    key={rule.label}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-lp-ink-2">{rule.label}</span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        rule.tone === 'ok'
                          ? 'bg-[color:var(--lp-ok-soft)] text-lp-ok'
                          : 'bg-lp-warn-soft text-lp-warn'
                      }`}
                    >
                      {rule.state}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
