import { useState } from 'react';
import SquadBot from './SquadBot';

const COMPARISON_ROWS = [
  { label: 'Setup', solo: 'Simple', oss: 'Manual CLI', assistant: 'Simple', squad: 'Simple' },
  { label: 'Where it runs', solo: 'Browser tab', oss: 'Local machine', assistant: 'Single cloud', squad: 'Shared cloud or self-hosted' },
  { label: 'Autonomy', solo: 'Manual prompts', oss: 'Scripted', assistant: 'Single user', squad: 'Background prep + approval' },
  { label: 'AI model', solo: 'Locked', oss: 'Bring your own', assistant: 'Locked', squad: 'Any MCP & LLM provider' },
  { label: 'Team learning', solo: 'Stays private', oss: 'Stays local', assistant: 'Stays private', squad: 'Shared in squad channels' },
];

const HANDOFF_STEPS = [
  {
    id: 'ask',
    label: '1. Mention in channel',
    actor: 'Maya Chen',
    isAgent: false,
    detail: 'Tags @ReviewerAgent and @DeployAgent directly inside #releases with full PR context.',
  },
  {
    id: 'audit',
    label: '2. Parallel agent audit',
    actor: 'ReviewerAgent',
    isAgent: true,
    detail: 'Reads diff via GitHub MCP, verifies tests, and posts findings in the same thread.',
  },
  {
    id: 'stage',
    label: '3. Stage release action',
    actor: 'DeployAgent',
    isAgent: true,
    detail: 'Prepares release v2.4.0 and pauses on an explicit human-in-the-loop approval card.',
  },
  {
    id: 'approve',
    label: '4. Human sign-off',
    actor: 'Squad Lead',
    isAgent: false,
    detail: 'Approves once; the backend executes the MCP tool with encrypted credentials.',
  },
];

const PROOF_CARDS = [
  {
    title: 'AES-GCM Encrypted Vault',
    tag: 'Backend Security',
    body: 'GitHub, Supabase, and custom MCP tokens stay encrypted at rest on FastAPI and never touch browser localStorage.',
  },
  {
    title: 'Explicit Human Approval',
    tag: 'Tool Governance',
    body: 'Write, merge, and deploy MCP actions pause for an authorized teammate to click Approve or Decline in-channel.',
  },
  {
    title: 'Realtime Supabase Sync',
    tag: 'Shared Presence',
    body: 'Human messages, agent replies, and approval state changes broadcast across the whole squad in real time.',
  },
  {
    title: 'SSE Token Streaming',
    tag: 'Low-Latency UI',
    body: 'Agent reasoning and responses stream token by token into the thread so teammates follow progress immediately.',
  },
  {
    title: 'LangGraph Orchestration',
    tag: 'Stateful Agents',
    body: 'Multi-step tool graphs checkpoint cleanly between background prep and human sign-off without losing context.',
  },
  {
    title: 'Per-User MCP Connections',
    tag: 'Scoped Access',
    body: 'Each teammate connects and verifies their own MCP integrations while sharing outcomes in squad channels.',
  },
];

const PILLARS = [
  { title: 'Teamwork', body: 'Channels and direct messages with humans and specialized AI agents in one shared thread.' },
  { title: 'Governance', body: 'Your squad decides what each agent can read, stage, or execute with explicit approvals.' },
  { title: 'Freedom', body: 'Connect any HTTP or SSE MCP server and orchestrate workflows without vendor lock-in.' },
  { title: 'Easy to use', body: 'Sign in, create a squad channel, and mention an agent right from the composer.' },
];

const STACK_ITEMS = [
  'FastAPI',
  'LangGraph',
  'Model Context Protocol',
  'Supabase Realtime',
  'React 18',
];

export default function ComparisonAndSplit({ comparisonRef }) {
  const [handoffIdx, setHandoffIdx] = useState(0);
  const activeHandoff = HANDOFF_STEPS[handoffIdx] || HANDOFF_STEPS[0];

  return (
    <>
      {/* Band 3: 4-Column Comparison Matrix + Solo vs Team Memory Trees (.cp) */}
      <section
        id="compare"
        className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
        aria-labelledby="comparison-heading"
      >
        <div ref={comparisonRef} className="lp-reveal mx-auto max-w-[1180px] px-4 sm:px-6">
          <div className="mx-auto max-w-[680px] text-center">
            <h2
              id="comparison-heading"
              className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
            >
              The other options were made for one person.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)]">
              When work moves into a team, private AI tabs fall short on shared context, security, and approval trails.
            </p>
          </div>

          {/* 4-Column Comparison Matrix */}
          <div className="lp-rv-card mt-10 overflow-x-auto rounded-2xl border p-4 sm:p-6">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[color:var(--lp-line)]">
                  <th className="py-3 pr-4 text-xs font-medium text-lp-muted">Capability</th>
                  <th className="px-4 py-3 text-xs font-medium text-lp-muted">Personal AIs</th>
                  <th className="px-4 py-3 text-xs font-medium text-lp-muted">Open source</th>
                  <th className="px-4 py-3 text-xs font-medium text-lp-muted">Personal assistants</th>
                  <th className="rounded-t-xl bg-lp-agent-soft px-4 py-3 text-xs font-medium text-lp-agent">Squad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--lp-line)]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label}>
                    <td className="py-3.5 pr-4 font-medium text-lp-ink">{row.label}</td>
                    <td className="px-4 py-3.5 text-lp-muted">{row.solo}</td>
                    <td className="px-4 py-3.5 text-lp-muted">{row.oss}</td>
                    <td className="px-4 py-3.5 text-lp-muted">{row.assistant}</td>
                    <td className="bg-lp-agent-soft/55 px-4 py-3.5 font-medium text-lp-ink">{row.squad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Solo AI vs Team Memory Trees */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[repeat(2,minmax(0,1fr))]">
            <div className="lp-rv-card rounded-2xl border p-6 sm:p-8">
              <h3 className="text-lg font-medium text-lp-muted">
                Everyone with their own AI
              </h3>
              <p className="mt-2 text-sm leading-[1.6] text-lp-muted">
                Prompts and tool outputs stay trapped in separate browser tabs with isolated memory.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[color:var(--lp-line)] pt-5 text-center text-xs">
                {['Maya', 'Liam', 'Elena'].map((person, idx) => (
                  <div key={person} className="space-y-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-lp-sunken font-medium text-lp-ink">
                      {person.slice(0, 1)}
                    </span>
                    <p className="text-lp-ink-2">{person}</p>
                    <p className="rounded-md bg-lp-sunken px-2 py-1 text-[11px] text-lp-faint">
                      Isolated tab {idx + 1}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lp-rv-card relative rounded-2xl border p-6 sm:p-8">
              <div className="lp-pt-peek absolute -top-6 right-5">
                <SquadBot
                  variant="emerald"
                  size={44}
                  label="Hop Squad companion"
                  note="Shared squad memory"
                  blinkDelay="1.2s"
                />
              </div>
              <h3 className="text-lg font-medium text-lp-ink">
                A team that works together
              </h3>
              <p className="mt-2 text-sm leading-[1.6] text-lp-ink-2">
                Humans and AI teammates share channels, context, and approval history in one place.
              </p>
              <div className="mt-6 border-t border-[color:var(--lp-line)] pt-5">
                <div className="rounded-xl bg-lp-agent-soft px-3 py-2 text-center text-xs font-medium text-lp-agent">
                  Squad Workspace: Shared channels, MCP tools, and audit trail
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-lp-ink-2">
                  <span className="rounded-md bg-lp-sunken px-2.5 py-1">Maya</span>
                  <span className="rounded-md bg-lp-sunken px-2.5 py-1">Liam</span>
                  <span className="rounded-md bg-lp-sunken px-2.5 py-1">DeployAgent</span>
                  <span className="rounded-md bg-lp-sunken px-2.5 py-1">ReviewerAgent</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 4: Split Workflow Showcase (.sl) over sky */}
      <section
        className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
        aria-labelledby="split-workflow-heading"
      >
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div>
            <h2
              id="split-workflow-heading"
              className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
            >
              One thread, many agents.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)]">
              Bring specialized engineering, QA, and on-call agents into the same conversation without context switching.
            </p>

            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Agent handoff steps">
              {HANDOFF_STEPS.map((step, idx) => {
                const isSelected = idx === handoffIdx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setHandoffIdx(idx)}
                    className={`min-h-[38px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] ${
                      isSelected
                        ? 'border-[color:var(--lp-sky-cta-bg)] bg-[color:var(--lp-sky-cta-bg)] text-[color:var(--lp-sky-cta-ink)]'
                        : 'border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-btn-bg)] text-[color:var(--lp-sky-hero-ink)] hover:bg-[color:var(--lp-sky-btn-hover)]'
                    }`}
                  >
                    {step.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={activeHandoff.id}
            className="lp-animate-fade-in lp-rv-card rounded-2xl border p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              {activeHandoff.isAgent ? (
                <SquadBot
                  variant="cyan"
                  size={40}
                  label={`Hop ${activeHandoff.actor}`}
                  note={activeHandoff.label}
                  blinkDelay="0.5s"
                />
              ) : (
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lp-sunken text-xs font-medium text-lp-ink"
                  aria-hidden="true"
                >
                  {activeHandoff.actor.slice(0, 2)}
                </span>
              )}
              <div>
                <p className="text-sm font-medium text-lp-ink">{activeHandoff.actor}</p>
                <p className="text-xs text-lp-agent">{activeHandoff.label}</p>
              </div>
            </div>
            <p className="mt-4 text-[15px] leading-[1.6] text-lp-ink-2">
              {activeHandoff.detail}
            </p>
          </div>
        </div>
      </section>

      {/* Band 5 & 6: 6-Card Proof Masonry (.tm) + 4 Sky Pillars + Stack Strip (.trust) */}
      <section
        className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
        aria-labelledby="architecture-proof-heading"
      >
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div className="mx-auto max-w-[640px] text-center">
            <h2
              id="architecture-proof-heading"
              className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
            >
              Built for real engineering teams.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)]">
              Every workspace pairs realtime collaboration with backend-enforced security and auditable MCP execution.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
            {PROOF_CARDS.map((card, i) => (
              <div
                key={card.title}
                className="lp-rv-card rounded-2xl border p-6"
                style={{ transitionDelay: `${i * 45}ms` }}
              >
                <span className="inline-block rounded-md bg-lp-agent-soft px-2 py-0.5 text-[11px] font-medium text-lp-agent">
                  {card.tag}
                </span>
                <h3 className="mt-3 text-base font-medium text-lp-ink">{card.title}</h3>
                <p className="mt-2 text-sm leading-[1.55] text-lp-muted">{card.body}</p>
              </div>
            ))}
          </div>

          {/* 4 Sky Pillars */}
          <div className="mt-16 grid grid-cols-1 gap-6 border-t border-[color:var(--lp-sky-nav-line)] pt-12 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))]">
            {PILLARS.map((pillar) => (
              <div key={pillar.title}>
                <h3 className="text-base font-medium text-[color:var(--lp-sky-hero-ink)]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.55] text-[color:var(--lp-sky-hero-lead)]">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>

          {/* Real Protocol & Stack Strip (.trust) */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {STACK_ITEMS.map((item) => (
              <span
                key={item}
                className="rounded-full border border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-btn-bg)] px-4 py-1.5 text-xs font-medium text-[color:var(--lp-sky-hero-ink)] backdrop-blur-sm"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
