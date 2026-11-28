import { useState, useEffect, useRef } from 'react';
import SkyBackdrop from './landing/SkyBackdrop';
import HeroStage from './landing/HeroStage';
import ComparisonAndSplit from './landing/ComparisonAndSplit';
import GovernanceAndAutoWork from './landing/GovernanceAndAutoWork';
import ConnectorExplorer from './landing/ConnectorExplorer';
import ClosingCrew from './landing/ClosingCrew';
import SquadBot from './landing/SquadBot';

/* Lightweight scroll-reveal hook using IntersectionObserver (threshold 0.15, fires once).
   ui-ux-pro-max rule: keep y offset small (8-16px) so it reads as a fade, not a slide.
   Hallmark Floor rule 7: lp-reveal / is-visible gracefully no-ops if CSS animations disabled. */
function useRevealOnScroll() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('is-visible');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

/* Split a headline string into word spans for staggered entry animation */
function AnimatedHeadline({ text, className }) {
  const words = text.split(' ');
  return (
    <span className={className} aria-label={text}>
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

const NAV_LINKS = [
  { label: 'Workspace', href: '#workspace-preview' },
  { label: 'Agents', href: '#agent-roster' },
  { label: 'Governance', href: '#approvals' },
  { label: 'Connectors', href: '#connectors' },
  { label: 'Deploy', href: '#deploy' },
];

const AGENT_STRIP = [
  {
    id: 'dev',
    name: 'DevAgent',
    role: 'Engineering',
    channelId: 'backend-api',
    badges: ['GitHub MCP', 'Code Review'],
    summary: 'Reviews diffs, writes tests, and opens pull requests inside squad threads.',
  },
  {
    id: 'ops',
    name: 'DeployAgent',
    role: 'Operations',
    channelId: 'releases',
    badges: ['GitHub MCP', 'Release Ops'],
    summary: 'Prepares releases, checks CI status, and waits for human sign-off to ship.',
  },
  {
    id: 'qa',
    name: 'ReviewerAgent',
    role: 'QA',
    channelId: 'backend-api',
    badges: ['Code Review', 'QA Audit'],
    summary: 'Audits endpoints, validates edge cases, and flags regressions early.',
  },
  {
    id: 'triage',
    name: 'TriageAgent',
    role: 'On-Call',
    channelId: 'incidents',
    badges: ['Infra MCP', 'Incident Triage'],
    summary: 'Correlates alerts, summarizes logs, and proposes safe remediation steps.',
  },
];

const WORKSPACE_TABS = [
  { id: 'channels', label: 'Channels' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'observability', label: 'Observability' },
];

const PREVIEW_CHANNELS = [
  {
    id: 'releases',
    name: 'releases',
    topic: 'Production deployments and release checks',
    messages: [
      {
        id: 'm1',
        author: 'Maya Chen',
        role: 'Lead Engineer',
        isAgent: false,
        initials: 'MC',
        time: '10:14',
        text: 'Staging checks passed. @DeployAgent please prepare the v2.4 release notes and PR check.',
      },
      {
        id: 'm2',
        author: 'DeployAgent',
        role: 'Ops Agent',
        isAgent: true,
        initials: 'DA',
        time: '10:14',
        text: 'Verified 18 passing checks on main via GitHub MCP. Ready to merge PR #42 and tag v2.4.0.',
      },
    ],
    approval: {
      action: 'Merge PR #42 and publish release v2.4.0',
      tool: 'GitHub MCP',
      detail: 'Target: main branch, 18/18 checks passed',
    },
    demoReply: {
      author: 'DeployAgent',
      role: 'Ops Agent',
      initials: 'DA',
      time: '10:15',
      text: 'Generated v2.4.0 changelog from 4 merged PRs and staged the GitHub release draft for your approval.',
    },
  },
  {
    id: 'backend-api',
    name: 'backend-api',
    topic: 'API endpoints, migrations, and MCP connectors',
    messages: [
      {
        id: 'm3',
        author: 'Liam Patel',
        role: 'Backend',
        isAgent: false,
        initials: 'LP',
        time: '09:42',
        text: '@ReviewerAgent can you audit the new webhook signature handler before we ship?',
      },
      {
        id: 'm4',
        author: 'ReviewerAgent',
        role: 'QA Agent',
        isAgent: true,
        initials: 'RA',
        time: '09:43',
        text: 'Reviewed app/api/v1/webhooks.py. Constant-time HMAC comparison is present; suggested adding a replay-window test.',
      },
    ],
    approval: {
      action: 'Open follow-up test PR in squad-backend',
      tool: 'GitHub MCP',
      detail: 'Adds test_webhook_replay_window to tests/test_webhooks.py',
    },
    demoReply: {
      author: 'ReviewerAgent',
      role: 'QA Agent',
      initials: 'RA',
      time: '09:44',
      text: 'Drafted test_webhook_replay_window in tests/test_webhooks.py and verified zero regressions locally.',
    },
  },
  {
    id: 'incidents',
    name: 'incidents',
    topic: 'Realtime alerts and triage with AI teammates',
    messages: [
      {
        id: 'm5',
        author: 'TriageAgent',
        role: 'On-Call Agent',
        isAgent: true,
        initials: 'TA',
        time: '08:05',
        text: 'Latency spike detected on worker queue (p95: 840ms). Identified stale connection pool in EU-West.',
      },
      {
        id: 'm6',
        author: 'Elena Rostova',
        role: 'SRE',
        isAgent: false,
        initials: 'ER',
        time: '08:06',
        text: 'Go ahead and stage the pool recycle, wait for my sign-off before restarting.',
      },
    ],
    approval: {
      action: 'Recycle EU-West worker connection pool',
      tool: 'Infra MCP',
      detail: 'Graceful drain, zero dropped jobs expected',
    },
    demoReply: {
      author: 'TriageAgent',
      role: 'On-Call Agent',
      initials: 'TA',
      time: '08:07',
      text: 'Prepared graceful pool drain plan for EU-West workers. Ready to execute as soon as you approve.',
    },
  },
];

const PREVIEW_TASKS = [
  { id: 't1', title: 'Audit webhook signature validation', owner: 'ReviewerAgent', status: 'Completed' },
  { id: 't2', title: 'Prepare v2.4.0 release changelog', owner: 'DeployAgent', status: 'Awaiting approval' },
  { id: 't3', title: 'Investigate EU-West queue latency', owner: 'TriageAgent', status: 'In progress' },
];

const PREVIEW_INTEGRATIONS = [
  { id: 'i1', name: 'GitHub', category: 'Code & CI', detail: 'PRs, commits, issues, and release tags', state: 'Connected' },
  { id: 'i2', name: 'Supabase', category: 'Data & Realtime', detail: 'Realtime messages, auth, and Postgres RLS', state: 'Connected' },
  { id: 'i3', name: 'Slack', category: 'Messaging', detail: 'Channel bridge and incident notifications', state: 'Ready to connect' },
  { id: 'i4', name: 'Custom MCP', category: 'Custom MCP', detail: 'Any HTTP or SSE Model Context Protocol server', state: 'Supported' },
];

const CONNECTOR_CATEGORIES = [
  'All',
  'Code & CI',
  'Data & Realtime',
  'Messaging',
  'Custom MCP',
];

const GOVERNANCE_ROLES = [
  {
    id: 'lead',
    label: 'Squad Lead',
    permissions: [
      { action: 'Run read-only MCP queries', access: 'Allowed', tone: 'ok' },
      { action: 'Approve pull request merges', access: 'Allowed', tone: 'ok' },
      { action: 'Authorize production deploys', access: 'Allowed', tone: 'ok' },
    ],
  },
  {
    id: 'engineer',
    label: 'Engineer',
    permissions: [
      { action: 'Run read-only MCP queries', access: 'Allowed', tone: 'ok' },
      { action: 'Approve pull request merges', access: 'Allowed', tone: 'ok' },
      { action: 'Authorize production deploys', access: 'Requires Lead', tone: 'warn' },
    ],
  },
  {
    id: 'observer',
    label: 'Observer',
    permissions: [
      { action: 'Run read-only MCP queries', access: 'Allowed', tone: 'ok' },
      { action: 'Approve pull request merges', access: 'View only', tone: 'muted' },
      { action: 'Authorize production deploys', access: 'Blocked', tone: 'muted' },
    ],
  },
];

const PREVIEW_OBSERVABILITY = [
  { id: 'o1', label: 'FastAPI health', value: 'Healthy', tone: 'ok' },
  { id: 'o2', label: 'Agent streaming', value: 'SSE active', tone: 'agent' },
  { id: 'o3', label: 'Credential store', value: 'AES-GCM encrypted', tone: 'ok' },
];

const BACKGROUND_STEPS = [
  { time: '02:14', actor: 'TriageAgent', text: 'Scanned overnight error logs and grouped 3 duplicate timeout warnings.' },
  { time: '02:16', actor: 'ReviewerAgent', text: 'Checked PR #42 migration against schema rules and posted summary.' },
  { time: '08:00', actor: 'DeployAgent', text: 'Prepared release checklist and paused for team approval in #releases.' },
];

const APPROVAL_CONTROLS = [
  'Agents pause before running write or deploy tools and post an interactive confirmation request.',
  'Only authorized squad members can approve or decline pending MCP tool executions.',
  'Every connected integration and tool call is logged for full team visibility.',
];

export default function LandingPage({ onGetStarted, onSignIn }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('channels');
  const [activeChannelId, setActiveChannelId] = useState('releases');
  const [selectedAgentId, setSelectedAgentId] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState('lead');
  const [connectorCategory, setConnectorCategory] = useState('All');
  const [approvalStates, setApprovalStates] = useState({});
  const [demoState, setDemoState] = useState({
    channelId: null,
    status: 'idle',
    wordCount: 0,
  });

  const navReadRef = useRef(null);
  const previewSectionRef = useRef(null);

  /* One ref per reveal section — Rules of Hooks: cannot call in a loop */
  const rosterRef = useRevealOnScroll();
  const workspaceRef = useRevealOnScroll();
  const comparisonRef = useRevealOnScroll();
  const bgWorkRef = useRevealOnScroll();
  const approvalsRef = useRevealOnScroll();
  const connectorsRef = useRevealOnScroll();
  const deployRef = useRevealOnScroll();
  const ctaRef = useRevealOnScroll();

  const activeChannel =
    PREVIEW_CHANNELS.find((ch) => ch.id === activeChannelId) || PREVIEW_CHANNELS[0];
  const approvalStatus = approvalStates[activeChannel.id] || 'pending';
  const activeRole =
    GOVERNANCE_ROLES.find((r) => r.id === selectedRoleId) || GOVERNANCE_ROLES[0];
  const filteredConnectors =
    connectorCategory === 'All'
      ? PREVIEW_INTEGRATIONS
      : PREVIEW_INTEGRATIONS.filter((item) => item.category === connectorCategory);

  const isStreamingDemo =
    demoState.channelId === activeChannel.id && demoState.status === 'streaming';
  const isDemoVisible =
    demoState.channelId === activeChannel.id && demoState.status !== 'idle';
  const demoWords = activeChannel.demoReply.text.split(' ');
  const streamedDemoText = demoWords.slice(0, demoState.wordCount).join(' ');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    let rafId = null;

    const update = () => {
      rafId = null;
      const y = window.scrollY;
      setIsScrolled(y > 40);
      if (!prefersReduced && navReadRef.current) {
        const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
        navReadRef.current.style.setProperty('--lp-read', ratio.toFixed(3));
      }
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const updateMetrics = () => {
      maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scheduleUpdate();
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateMetrics)
        : null;
    ro?.observe(document.documentElement);

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', updateMetrics, { passive: true });
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', updateMetrics);
      ro?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  /* Reset active demo stream when switching channels or workspace tabs */
  useEffect(() => {
    setDemoState({ channelId: null, status: 'idle', wordCount: 0 });
  }, [activeChannelId, activeTab]);

  /* Token-by-token streaming interval with reduced-motion and unmount cleanup */
  useEffect(() => {
    if (demoState.status !== 'streaming' || !demoState.channelId) return undefined;
    const targetChannel = PREVIEW_CHANNELS.find((ch) => ch.id === demoState.channelId);
    if (!targetChannel) return undefined;
    const totalWords = targetChannel.demoReply.text.split(' ').length;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDemoState({
        channelId: demoState.channelId,
        status: 'done',
        wordCount: totalWords,
      });
      return undefined;
    }

    const timer = window.setInterval(() => {
      setDemoState((prev) => {
        if (prev.status !== 'streaming') return prev;
        const nextCount = prev.wordCount + 1;
        if (nextCount >= totalWords) {
          return { ...prev, status: 'done', wordCount: totalWords };
        }
        return { ...prev, wordCount: nextCount };
      });
    }, 45);

    return () => window.clearInterval(timer);
  }, [demoState.status, demoState.channelId]);

  const handleRunDemo = () => {
    const totalWords = activeChannel.demoReply.text.split(' ').length;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDemoState({
        channelId: activeChannel.id,
        status: 'done',
        wordCount: totalWords,
      });
      return;
    }
    setDemoState({
      channelId: activeChannel.id,
      status: 'streaming',
      wordCount: 1,
    });
  };

  const setChannelApproval = (status) => {
    setApprovalStates((prev) => ({
      ...prev,
      [activeChannel.id]: status,
    }));
  };

  const handleSelectAgent = (agent) => {
    setSelectedAgentId(agent.id);
    setActiveTab('channels');
    setActiveChannelId(agent.channelId);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    previewSectionRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'nearest',
    });
  };

  return (
    <div
      className="lp-theme-root relative min-h-screen text-lp-ink font-sans antialiased selection:bg-lp-agent-soft selection:text-lp-ink"
    >
      <SkyBackdrop />
      {/* Sticky Top Navbar — morphs into floating pill on scroll */}
      <header className="sticky top-0 z-40 px-0 pt-0 sm:px-4 sm:pt-3">
        <div
          className={`lp-nav-shell mx-auto flex items-center justify-between border px-4 py-2.5 sm:px-6 ${
            isScrolled
              ? 'is-scrolled max-w-[920px] rounded-2xl border-[color:var(--lp-sky-nav-line)] bg-[color:var(--lp-sky-nav-bg)] shadow-lg'
              : 'max-w-[1180px] rounded-none border-x-0 border-t-0 border-b-[color:var(--lp-sky-nav-line)] bg-transparent sm:rounded-2xl sm:border-transparent'
          }`}
        >
          <span ref={navReadRef} className="lp-nav-read" aria-hidden="true" />
          <a
            href="#top"
            aria-label="Squad home"
            className="flex items-center rounded-lg py-1 text-[color:var(--lp-sky-hero-ink)] transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2"
          >
            <span className="font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]">
              Squad
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="lp-nav-link rounded-md px-1.5 py-1 text-[15px] font-normal text-[color:var(--lp-sky-hero-lead)] transition-colors duration-150 hover:text-[color:var(--lp-sky-hero-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={onSignIn}
              className="lp-nav-link min-h-[40px] rounded-lg px-3.5 py-2 text-sm font-medium text-[color:var(--lp-sky-hero-ink)] transition-colors duration-150 hover:bg-[color:var(--lp-sky-btn-bg)] active:bg-[color:var(--lp-sky-btn-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2"
            >
              Sign in
            </button>
            <span className="group relative inline-flex items-center">
              <span
                className="lp-gn-peek pointer-events-none absolute -top-2.5 right-1 z-0"
                aria-hidden="true"
              >
                <SquadBot variant="sky" size={24} interactive={false} blinkDelay="0.6s" />
              </span>
              <button
                type="button"
                onClick={onGetStarted}
                className="relative z-10 min-h-[40px] rounded-lg bg-[color:var(--lp-sky-cta-bg)] px-4 py-2 text-sm font-medium text-[color:var(--lp-sky-cta-ink)] transition-colors duration-150 hover:bg-[color:var(--lp-sky-cta-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] focus-visible:ring-offset-2"
              >
                Get started
              </button>
            </span>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-[color:var(--lp-sky-hero-ink)] transition-colors duration-150 hover:bg-[color:var(--lp-sky-btn-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)]"
            >
              {mobileMenuOpen ? (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[color:var(--lp-line)] bg-lp-raised px-4 py-4 md:hidden">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-lg px-3 text-[15px] text-lp-ink-2 transition-colors duration-150 hover:bg-lp-sunken"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 flex flex-col gap-2 border-t border-[color:var(--lp-line)] pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignIn();
                }}
                className="min-h-[44px] w-full rounded-lg border border-[color:var(--lp-line-2)] bg-lp-raised px-4 py-2.5 text-sm font-medium text-lp-ink transition-colors duration-150 hover:bg-lp-sunken active:bg-lp-sunken"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGetStarted();
                }}
                className="min-h-[44px] w-full rounded-lg bg-lp-ink px-4 py-2.5 text-sm font-medium text-lp-raised transition-colors duration-150 hover:bg-lp-ink-2 active:bg-lp-ink-2"
              >
                Get started
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="relative z-10">
        <HeroStage
          agents={AGENT_STRIP}
          selectedAgentId={selectedAgentId}
          onSelectAgent={handleSelectAgent}
          onGetStarted={onGetStarted}
          rosterRef={rosterRef}
        />

        {/* Interactive Multi-Tab Workspace Preview */}
        <section
          ref={previewSectionRef}
          id="workspace-preview"
          className="border-t border-[color:var(--lp-sky-nav-line)] py-20"
          aria-label="Workspace preview"
        >
          <div ref={workspaceRef} className="lp-reveal mx-auto max-w-[1180px] px-4 sm:px-6">
            <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <h2 className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]">
                  People and agents, on one team.
                </h2>
                <p className="mt-2 max-w-[540px] text-[15px] leading-[1.55] text-[color:var(--lp-sky-hero-lead)]">
                  Explore channels, tasks, connected MCP integrations, and live system observability in one workspace.
                </p>
              </div>

              {/* Workspace Mode Tabs */}
              <div
                role="tablist"
                aria-label="Workspace views"
                className="inline-flex flex-wrap gap-1 rounded-xl border border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-nav-bg)] p-1"
              >
                {WORKSPACE_TABS.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] ${
                        selected
                          ? 'bg-[color:var(--lp-sky-cta-bg)] text-[color:var(--lp-sky-cta-ink)] shadow-xs'
                          : 'text-[color:var(--lp-sky-hero-lead)] hover:text-[color:var(--lp-sky-hero-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lp-preview-frame overflow-hidden rounded-2xl border border-[color:var(--lp-line-2)] bg-lp-raised">
              {activeTab === 'channels' && (
                <div key="channels" className="lp-animate-fade-in grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)]">
                  {/* Left Channel & Agent Sidebar */}
                  <aside className="border-b border-[color:var(--lp-line)] bg-lp-side p-4 md:border-b-0 md:border-r">
                    <div className="mb-5">
                      <p className="px-2.5 text-xs font-medium text-lp-faint">
                        Channels
                      </p>
                      <div className="mt-2 flex flex-row gap-1 overflow-x-auto md:flex-col">
                        {PREVIEW_CHANNELS.map((channel) => {
                          const isActive = channel.id === activeChannel.id;
                          return (
                            <button
                              key={channel.id}
                              type="button"
                              onClick={() => setActiveChannelId(channel.id)}
                              aria-current={isActive ? 'true' : undefined}
                              className={`flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent ${isActive
                                ? 'bg-lp-raised font-medium text-lp-ink shadow-xs'
                                : 'text-lp-muted hover:bg-lp-sunken hover:text-lp-ink'
                                }`}
                            >
                              <span className="font-code-sm text-lp-faint">#</span>
                              <span>{channel.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="hidden border-t border-[color:var(--lp-line)] pt-4 md:block">
                      <p className="px-2.5 text-xs font-medium text-lp-faint">
                        AI teammates
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {AGENT_STRIP.slice(1).map((agent) => (
                          <li
                            key={agent.id}
                            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm text-lp-ink-2"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <span
                                className="inline-flex h-6 w-6 shrink-0 items-center justify-center bg-lp-agent-soft text-[11px] font-medium text-lp-agent"
                                style={{ borderRadius: 'var(--lp-agent-radius)' }}
                                aria-hidden="true"
                              >
                                {agent.name.slice(0, 2)}
                              </span>
                              <span className="truncate">{agent.name}</span>
                            </span>
                            <span className="ml-2 shrink-0 rounded-md bg-lp-sunken px-1.5 py-0.5 text-[11px] font-medium text-lp-muted">
                              {agent.role}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </aside>

                  {/* Main Channel Stream */}
                  <div className="flex min-h-[420px] flex-col justify-between bg-lp-raised">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--lp-line)] px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[15px] font-medium text-lp-ink">
                          <span className="font-code-sm text-lp-faint">#</span>
                          <span>{activeChannel.name}</span>
                        </div>
                        <p className="truncate text-xs text-lp-muted">
                          {activeChannel.topic}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-lp-agent-soft px-2.5 py-1 text-xs font-medium text-lp-agent">
                          MCP tools active
                        </span>
                        <button
                          type="button"
                          onClick={handleRunDemo}
                          disabled={isStreamingDemo}
                          className="min-h-[34px] rounded-lg border border-[color:var(--lp-line-2)] bg-lp-bg px-3 py-1 text-xs font-medium text-lp-ink transition-colors duration-150 hover:bg-lp-sunken active:bg-lp-sunken disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                        >
                          {isStreamingDemo
                            ? 'Streaming...'
                            : isDemoVisible
                              ? 'Replay agent demo'
                              : 'Run agent demo'}
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 space-y-5 px-5 py-5">
                      {activeChannel.messages.map((msg) => (
                        <div key={msg.id} className="flex items-start gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center text-xs font-medium ${msg.isAgent
                              ? 'bg-lp-agent text-lp-on-agent'
                              : 'bg-lp-sunken text-lp-ink'
                              }`}
                            style={{
                              borderRadius: msg.isAgent
                                ? 'var(--lp-agent-radius)'
                                : '9999px',
                            }}
                            aria-hidden="true"
                          >
                            {msg.initials}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-sm font-medium text-lp-ink">
                                {msg.author}
                              </span>
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${msg.isAgent
                                  ? 'bg-lp-agent-soft text-lp-agent'
                                  : 'bg-lp-sunken text-lp-muted'
                                  }`}
                              >
                                {msg.role}
                              </span>
                              <span className="font-code-sm text-xs text-lp-faint">
                                {msg.time}
                              </span>
                            </div>
                            <p className="mt-1 text-[14.5px] leading-[1.55] text-lp-ink-2">
                              {msg.text}
                            </p>
                          </div>
                        </div>
                      ))}

                      {isDemoVisible && (
                        <div
                          className="lp-animate-fade-in flex items-start gap-3"
                          aria-live="polite"
                          aria-busy={isStreamingDemo}
                        >
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center bg-lp-agent text-xs font-medium text-lp-on-agent"
                            style={{ borderRadius: 'var(--lp-agent-radius)' }}
                            aria-hidden="true"
                          >
                            {activeChannel.demoReply.initials}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-sm font-medium text-lp-ink">
                                {activeChannel.demoReply.author}
                              </span>
                              <span className="rounded-md bg-lp-agent-soft px-1.5 py-0.5 text-[11px] font-medium text-lp-agent">
                                {activeChannel.demoReply.role}
                              </span>
                              <span className="font-code-sm text-xs text-lp-faint">
                                {activeChannel.demoReply.time}
                              </span>
                            </div>
                            <p className="mt-1 text-[14.5px] leading-[1.55] text-lp-ink-2">
                              {streamedDemoText}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="ml-12 rounded-xl border border-[color:var(--lp-line-2)] bg-lp-sunken p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <svg
                                className="h-4 w-4 shrink-0 text-lp-warn"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                                <path d="M12 8v4" />
                                <path d="M12 16h.01" />
                              </svg>
                              <span className="text-sm font-medium text-lp-ink">
                                {activeChannel.approval.action}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-lp-muted">
                              {activeChannel.approval.tool}: {activeChannel.approval.detail}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${approvalStatus === 'approved'
                              ? 'bg-[color:var(--lp-ok-soft)] text-lp-ok'
                              : approvalStatus === 'rejected'
                                ? 'bg-lp-danger text-lp-on-agent'
                                : 'bg-lp-warn-soft text-lp-warn'
                              }`}
                          >
                            {approvalStatus === 'approved'
                              ? 'Approved'
                              : approvalStatus === 'rejected'
                                ? 'Declined'
                                : 'Awaiting approval'}
                          </span>
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center gap-2">
                          {approvalStatus === 'pending' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setChannelApproval('approved')}
                                className="min-h-[38px] rounded-lg bg-lp-ink px-3.5 py-1.5 text-xs font-medium text-lp-raised transition-colors duration-150 hover:bg-lp-ink-2 active:bg-lp-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                              >
                                Approve action
                              </button>
                              <button
                                type="button"
                                onClick={() => setChannelApproval('rejected')}
                                className="min-h-[38px] rounded-lg border border-[color:var(--lp-line-2)] bg-lp-raised px-3.5 py-1.5 text-xs font-medium text-lp-ink transition-colors duration-150 hover:bg-lp-bg active:bg-lp-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                              >
                                Decline
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setChannelApproval('pending')}
                              className="min-h-[38px] rounded-lg border border-[color:var(--lp-line-2)] bg-lp-raised px-3.5 py-1.5 text-xs font-medium text-lp-muted transition-colors duration-150 hover:text-lp-ink active:bg-lp-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                            >
                              Reset preview
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tasks' && (
                <div key="tasks" className="lp-animate-fade-in min-h-[420px] p-6 sm:p-8">
                  <div className="flex items-center justify-between border-b border-[color:var(--lp-line)] pb-4">
                    <h3 className="text-base font-medium text-lp-ink">
                      Squad Task Queue
                    </h3>
                    <span className="text-xs text-lp-muted">
                      Assigned across human and AI teammates
                    </span>
                  </div>
                  <ul className="mt-4 divide-y divide-[color:var(--lp-line)]">
                    {PREVIEW_TASKS.map((task) => (
                      <li
                        key={task.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-lp-ink">{task.title}</p>
                          <p className="mt-0.5 text-xs text-lp-muted">Owner: {task.owner}</p>
                        </div>
                        <span className="rounded-full bg-lp-sunken px-3 py-1 text-xs font-medium text-lp-ink-2">
                          {task.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeTab === 'integrations' && (
                <div key="integrations" className="lp-animate-fade-in min-h-[420px] p-6 sm:p-8">
                  <div className="flex items-center justify-between border-b border-[color:var(--lp-line)] pb-4">
                    <h3 className="text-base font-medium text-lp-ink">
                      Universal MCP Connectors
                    </h3>
                    <span className="text-xs text-lp-muted">
                      Encrypted at rest with live token validation
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {PREVIEW_INTEGRATIONS.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[color:var(--lp-line)] bg-lp-bg p-4"
                      >
                        <div>
                          <p className="text-sm font-medium text-lp-ink">{item.name}</p>
                          <p className="mt-1 text-xs text-lp-muted">{item.detail}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-lp-agent-soft px-2.5 py-1 text-xs font-medium text-lp-agent">
                          {item.state}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'observability' && (
                <div key="observability" className="lp-animate-fade-in min-h-[420px] p-6 sm:p-8">
                  <div className="flex items-center justify-between border-b border-[color:var(--lp-line)] pb-4">
                    <h3 className="text-base font-medium text-lp-ink">
                      Runtime Observability
                    </h3>
                    <span className="text-xs text-lp-muted">
                      FastAPI, Supabase, and SSE agent stream
                    </span>
                  </div>
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {PREVIEW_OBSERVABILITY.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[color:var(--lp-line)] bg-lp-bg p-5"
                      >
                        <p className="text-xs text-lp-muted">{item.label}</p>
                        <p className="mt-2 text-lg font-medium text-lp-ink">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bento Highlight Tiles (.bt) with 3D tilt hover */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[repeat(3,minmax(0,1fr))]">
              <div className="lp-rv-card lp-bento-tilt flex flex-col justify-between rounded-2xl border p-5">
                <div>
                  <p className="text-sm font-medium text-lp-ink">Shared Task Queue</p>
                  <p className="mt-1.5 text-xs leading-[1.55] text-lp-muted">
                    Track open PR audits, release checklists, and incident follow-ups assigned across humans and agents.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="mt-4 w-fit whitespace-nowrap rounded-lg bg-lp-sunken px-3 py-1.5 text-xs font-medium text-lp-ink transition-colors duration-150 hover:bg-lp-agent-soft hover:text-lp-agent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                >
                  Open Tasks
                </button>
              </div>

              <div className="lp-rv-card lp-bento-tilt flex flex-col justify-between rounded-2xl border p-5">
                <div>
                  <p className="text-sm font-medium text-lp-ink">Encrypted MCP Tools</p>
                  <p className="mt-1.5 text-xs leading-[1.55] text-lp-muted">
                    Connect GitHub, Supabase, Slack, or custom SSE MCP servers with backend token validation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('integrations')}
                  className="mt-4 w-fit whitespace-nowrap rounded-lg bg-lp-sunken px-3 py-1.5 text-xs font-medium text-lp-ink transition-colors duration-150 hover:bg-lp-agent-soft hover:text-lp-agent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                >
                  Open Integrations
                </button>
              </div>

              <div className="lp-card-lift lp-bento-tilt flex flex-col justify-between rounded-2xl border border-[color:var(--lp-sky-line)] bg-[color:var(--lp-sky-glass)] p-5">
                <div>
                  <p className="text-sm font-medium text-[color:var(--lp-sky-ink)]">Runtime Observability</p>
                  <p className="mt-1.5 text-xs leading-[1.55] text-[color:var(--lp-sky-ink-2)]">
                    Monitor FastAPI health, SSE agent streams, and AES-GCM vault status in real time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('observability')}
                  className="mt-4 w-fit whitespace-nowrap rounded-lg bg-lp-raised px-3 py-1.5 text-xs font-medium text-[color:var(--lp-sky-ink)] transition-colors duration-150 hover:bg-lp-agent-soft hover:text-lp-agent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent"
                >
                  Open Observability
                </button>
              </div>
            </div>
          </div>
        </section>

        <ComparisonAndSplit comparisonRef={comparisonRef} />

        <GovernanceAndAutoWork
          bgWorkRef={bgWorkRef}
          approvalsRef={approvalsRef}
          backgroundSteps={BACKGROUND_STEPS}
          governanceRoles={GOVERNANCE_ROLES}
          selectedRoleId={selectedRoleId}
          onSelectRole={setSelectedRoleId}
        />

        <ConnectorExplorer
          connectorsRef={connectorsRef}
          integrations={PREVIEW_INTEGRATIONS}
          categories={CONNECTOR_CATEGORIES}
          selectedCategory={connectorCategory}
          onSelectCategory={setConnectorCategory}
        />

        <ClosingCrew
          deployRef={deployRef}
          ctaRef={ctaRef}
          onGetStarted={onGetStarted}
          onSignIn={onSignIn}
          onSelectAgent={handleSelectAgent}
          agents={AGENT_STRIP}
        />
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[color:var(--lp-line)] bg-lp-bg py-10">
        <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center">
            <span className="font-display text-lg font-semibold leading-none tracking-[-0.03em] text-lp-ink">
              Squad
            </span>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-md py-1 text-sm text-lp-muted transition-colors duration-150 hover:text-lp-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent focus-visible:ring-offset-2"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onSignIn}
              className="rounded-md py-1 text-sm text-lp-muted transition-colors duration-150 hover:text-lp-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent focus-visible:ring-offset-2"
            >
              Sign in
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
