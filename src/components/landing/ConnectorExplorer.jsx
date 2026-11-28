import { useState, useEffect, useRef } from 'react';
import SquadBot from './SquadBot';

const TYPEWRITER_HINTS = [
  'Search GitHub PRs or releases...',
  'Filter Supabase Realtime & RLS...',
  'Connect any HTTP or SSE MCP server...',
];

const CONSTELLATION_NODES = [
  { id: 'i1', label: 'GitHub', group: 'Code & CI', x: 74, y: 42 },
  { id: 'i2', label: 'Supabase', group: 'Data & Realtime', x: 326, y: 46 },
  { id: 'i3', label: 'Slack', group: 'Messaging', x: 64, y: 168 },
  { id: 'i4', label: 'Custom MCP', group: 'Custom MCP', x: 334, y: 166 },
];

export default function ConnectorExplorer({
  connectorsRef,
  integrations,
  categories,
  selectedCategory,
  onSelectCategory,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hintIdx, setHintIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: '50px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const currentHint = TYPEWRITER_HINTS[hintIdx] || TYPEWRITER_HINTS[0];
    if (prefersReduced) {
      setTypedLen(currentHint.length);
      return undefined;
    }
    if (!isVisible) return undefined;

    let pauseTimer = null;
    const timer = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev < currentHint.length) return prev + 1;
        if (pauseTimer === null) {
          pauseTimer = window.setTimeout(() => {
            pauseTimer = null;
            setHintIdx((h) => (h + 1) % TYPEWRITER_HINTS.length);
            setTypedLen(0);
          }, 900);
        }
        return prev;
      });
    }, 55);

    return () => {
      window.clearInterval(timer);
      if (pauseTimer !== null) window.clearTimeout(pauseTimer);
    };
  }, [hintIdx, isVisible]);

  const currentHint = TYPEWRITER_HINTS[hintIdx] || TYPEWRITER_HINTS[0];
  const animatedPlaceholder = currentHint.slice(0, typedLen);

  const normalized = searchQuery.trim().toLowerCase();
  const visibleConnectors = integrations.filter((item) => {
    const matchesCat =
      selectedCategory === 'All' || item.category === selectedCategory;
    const matchesQuery =
      !normalized ||
      item.name.toLowerCase().includes(normalized) ||
      item.detail.toLowerCase().includes(normalized) ||
      item.category.toLowerCase().includes(normalized);
    return matchesCat && matchesQuery;
  });

  return (
    <section
      ref={sectionRef}
      id="connectors"
      className="relative overflow-hidden border-t border-[color:var(--lp-sky-nav-line)] py-20"
      aria-labelledby="connectors-heading"
    >
      {/* Subtle large background watermark */}
      <span
        className="pointer-events-none absolute inset-x-0 bottom-0 select-none text-center font-display text-[clamp(5rem,18vw,13rem)] font-light leading-none tracking-[-0.05em] text-[color:var(--lp-sky-hero-ink)] opacity-[0.06]"
        aria-hidden="true"
      >
        Squad
      </span>

      <div
        ref={connectorsRef}
        className="lp-reveal relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6"
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[600px]">
            <h2
              id="connectors-heading"
              className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.08] tracking-[-0.03em] text-[color:var(--lp-sky-hero-ink)]"
            >
              Connected to what you already use.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-[color:var(--lp-sky-hero-lead)]">
              Plug in existing repositories, databases, and custom MCP servers without exposing API tokens to the client.
            </p>
          </div>

          <div className="w-full max-w-[340px]">
            <label htmlFor="connector-search" className="sr-only">
              Search MCP connectors
            </label>
            <input
              id="connector-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={animatedPlaceholder || 'Search connectors...'}
              className="min-h-[42px] w-full rounded-xl border border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-nav-bg)] px-4 py-2 text-sm text-[color:var(--lp-sky-hero-ink)] placeholder:text-[color:var(--lp-sky-hero-lead)] transition-colors duration-150 focus:border-[color:var(--lp-sky-hero-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)]"
            />
          </div>
        </div>

        {/* Interactive SVG Constellation MCP Graph */}
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-nav-bg)] p-6">
          <div className="relative w-full max-w-[420px]">
            <svg viewBox="0 0 400 210" className="h-auto w-full" aria-hidden="true">
              {CONSTELLATION_NODES.map((node) => {
                const isLit = hoveredNodeId === node.id;
                return (
                  <line
                    key={node.id}
                    x1="200"
                    y1="105"
                    x2={node.x}
                    y2={node.y}
                    stroke="var(--lp-sky-hero-ink)"
                    strokeOpacity={isLit ? 0.85 : 0.25}
                    strokeWidth={isLit ? 2 : 1.25}
                    strokeDasharray={isLit ? 'none' : '4 4'}
                  />
                );
              })}
            </svg>

            {/* Center Bot */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <SquadBot
                variant="cobalt"
                size={46}
                label="Hop MCP Hub Bot"
                note="MCP hub connected"
              />
            </div>

            {/* Constellation App Nodes */}
            {CONSTELLATION_NODES.map((node) => {
              const isLit = hoveredNodeId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  onFocus={() => setHoveredNodeId(node.id)}
                  onBlur={() => setHoveredNodeId(null)}
                  onClick={() => onSelectCategory(node.group)}
                  style={{
                    left: `${(node.x / 400) * 100}%`,
                    top: `${(node.y / 210) * 100}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] ${
                    isLit
                      ? 'border-[color:var(--lp-sky-cta-bg)] bg-[color:var(--lp-sky-cta-bg)] text-[color:var(--lp-sky-cta-ink)]'
                      : 'border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-nav-bg)] text-[color:var(--lp-sky-hero-ink)]'
                  }`}
                >
                  {node.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter connectors by category"
          className="mt-6 flex flex-wrap gap-2"
        >
          {categories.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectCategory(category)}
                className={`min-h-[38px] cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--lp-sky-hero-ink)] ${
                  isActive
                    ? 'border-[color:var(--lp-sky-cta-bg)] bg-[color:var(--lp-sky-cta-bg)] text-[color:var(--lp-sky-cta-ink)]'
                    : 'border-[color:var(--lp-sky-btn-line)] bg-[color:var(--lp-sky-btn-bg)] text-[color:var(--lp-sky-hero-ink)] hover:bg-[color:var(--lp-sky-btn-hover)]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div
          key={`${selectedCategory}-${normalized}`}
          className="lp-animate-fade-in mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))]"
        >
          {visibleConnectors.map((item, i) => {
            const isNodeHighlighted = hoveredNodeId === item.id;
            return (
              <div
                key={item.id}
                className={`lp-rv-card rounded-2xl border p-6 ${
                  isNodeHighlighted ? 'ring-2 ring-[color:var(--lp-agent)]' : ''
                }`}
                style={{ transitionDelay: `${i * 60}ms` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="relative inline-flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                      <span className="lp-st-ping absolute inset-0 rounded-full bg-lp-ok" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lp-ok" />
                    </span>
                    <p className="text-base font-medium text-lp-ink">{item.name}</p>
                  </div>
                  <span className="rounded-md bg-lp-sunken px-2 py-0.5 text-[11px] font-medium text-lp-ink-2">
                    {item.category}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-[1.55] text-lp-muted">{item.detail}</p>
                <p className="mt-4 text-xs font-medium text-lp-agent">{item.state}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
