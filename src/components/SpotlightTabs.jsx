import { useEffect, useRef } from 'react';
import {
  BEAM_H,
  BEAM_RES,
  BEAM_W,
  clamp,
  createSpotlight,
  drawBeam,
  layoutSpotlight,
  lerp,
  selectTab,
  stepSpotlight,
} from '../lib/spotlightBeam';
import styles from './SpotlightTabs.module.css';

const TABS = [
  { id: 'chat', label: 'Chats', icon: 'message-square' },
  { id: 'calls', label: 'Calls', icon: 'phone' },
  { id: 'workspaces', label: 'Workspaces', icon: 'folder-open' },
  { id: 'tasks', label: 'Tasks', icon: 'check-square' },
  { id: 'settings', label: 'Settings', icon: 'settings-2' },
];

const TAB_DIM = [142, 142, 149];
const TAB_LIT = [246, 246, 244];
const ICON_LIT = [255, 122, 85];

const mix = (a, b, u) =>
  `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;

function TabIcon({ name, className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === 'message-square' && (
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      )}
      {name === 'phone' && (
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      )}
      {name === 'folder-open' && (
        <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
      )}
      {name === 'check-square' && (
        <>
          <path d="m9 11 3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </>
      )}
      {name === 'settings-2' && (
        <>
          <path d="M20 7h-9" />
          <path d="M14 17H5" />
          <circle cx="17" cy="17" r="3" />
          <circle cx="7" cy="7" r="3" />
        </>
      )}
    </svg>
  );
}

export default function SpotlightTabs({ activeView, onSelectView }) {
  const barRef = useRef(null);
  const beamRef = useRef(null);
  const rimlightRef = useRef(null);
  const hoverRef = useRef(null);
  const activeRef = useRef(null);
  const causticRef = useRef(null);
  const tabRefs = useRef([]);
  const iconRefs = useRef([]);
  const probeRefs = useRef([]);
  const stateRef = useRef(null);
  const onSelectRef = useRef(onSelectView);
  onSelectRef.current = onSelectView;

  const activeIdx = TABS.findIndex((t) => t.id === activeView);

  useEffect(() => {
    if (stateRef.current) {
      selectTab(stateRef.current, activeIdx);
    }
  }, [activeIdx]);

  useEffect(() => {
    const beam = beamRef.current;
    const bar = barRef.current;
    const rimlight = rimlightRef.current;
    const hover = hoverRef.current;
    const active = activeRef.current;
    const caustic = causticRef.current;
    const g = beam?.getContext('2d');
    if (!beam || !bar || !rimlight || !hover || !active || !caustic || !g) return;

    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const s = createSpotlight(activeIdx);
    stateRef.current = s;
    let raf = 0;
    let disposed = false;

    const last = new WeakMap();
    const css = (el, prop, value) => {
      const v = String(value);
      let seen = last.get(el);
      if (!seen) last.set(el, (seen = new Map()));
      if (seen.get(prop) === v) return;
      seen.set(prop, v);
      el.style.setProperty(prop, v);
    };

    const frame = (now) => {
      if (s.start === null) {
        layoutSpotlight(
          s,
          probeRefs.current.map((p) => (p ? p.offsetWidth : 80)),
        );
        css(bar, '--w', `${s.BW}px`);
        tabRefs.current.forEach((tab, i) => {
          if (!tab) return;
          css(tab, '--x', `${s.X[i]}px`);
          css(tab, '--w', `${s.Wd[i]}px`);
        });
      }

      const reduced = query.matches || document.documentElement.classList.contains('reduced-motion');
      const { w, fo } = stepSpotlight(s, now, reduced);
      const f = clamp(fo);
      const hasActive = s.act >= 0;

      css(active, '--x', `${s.L.x}px`);
      css(active, '--w', `${w}px`);
      css(active, 'opacity', hasActive ? '1' : '0');

      css(hover, '--x', `${s.HL.x}px`);
      css(hover, '--w', `${Math.max(0, s.HR.x - s.HL.x)}px`);
      css(hover, 'opacity', String(clamp(s.HO.x)));

      css(beam, '--x', `${s.BM - BEAM_W / 2}px`);
      css(beam, 'opacity', hasActive ? String(lerp(0.45, 1, f)) : '0');
      if (hasActive) {
        drawBeam(g, s.beamT, w, fo, s.pulse, s.BM, s.BW / 2, clamp(s.SK, -10, 10));
      } else {
        g.setTransform(BEAM_RES, 0, 0, BEAM_RES, 0, 0);
        g.clearRect(0, 0, BEAM_W, BEAM_H);
      }

      const rw = w * lerp(0.3, 0.9, f);
      css(rimlight, '--x', `${s.BM - rw / 2}px`);
      css(rimlight, '--w', `${rw}px`);
      css(rimlight, 'opacity', hasActive ? (0.35 + 0.65 * f).toFixed(3) : '0');

      css(
        caustic,
        'background',
        `radial-gradient(60% 90% at 50% 0%,rgba(255,122,85,${(0.12 * f + 0.18 * s.pulse).toFixed(3)}),transparent 70%)`,
      );

      tabRefs.current.forEach((tab, i) => {
        if (!tab || !s.Wd[i]) return;
        const c = s.X[i] + s.Wd[i] / 2;
        const cov = hasActive ? clamp(1 - Math.abs(c - (s.L.x + w / 2)) / (s.Wd[i] * 0.7)) : 0;
        const lit = s.lit[i] || 0;
        const over = hasActive
          ? clamp((Math.min(s.L.x + w, s.X[i] + s.Wd[i]) - Math.max(s.L.x, s.X[i])) / s.Wd[i])
          : 0;
        const gate = clamp((over - 0.55) / 0.4);
        const k = Math.max(cov * 0.6, lit) * gate;
        const hk = s.hov === i && i !== s.act ? 0.45 : 0;
        const v = Math.max(k, hk);
        css(tab, 'color', mix(TAB_DIM, TAB_LIT, v));
        const icon = iconRefs.current[i];
        if (icon) {
          css(icon, 'color', mix(TAB_DIM, ICON_LIT, lit * gate));
        }
      });

      if (!disposed) raf = requestAnimationFrame(frame);
    };

    const ready = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    ready.then(() => {
      if (!disposed) raf = requestAnimationFrame(frame);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      stateRef.current = null;
    };
  }, []);

  const handleKeyDown = (e) => {
    const n = TABS.length;
    const from = tabRefs.current.indexOf(document.activeElement);
    const at = from < 0 ? Math.max(0, activeIdx) : from;
    const to =
      e.key === 'ArrowRight'
        ? (at + 1) % n
        : e.key === 'ArrowLeft'
          ? (at + n - 1) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : -1;
    if (to < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    onSelectRef.current?.(TABS[to].id);
    tabRefs.current[to]?.focus();
  };

  return (
    <div className={styles.dock}>
      <div ref={barRef} className={styles.bar}>
        <canvas
          ref={beamRef}
          className={styles.beam}
          width={BEAM_W * BEAM_RES}
          height={BEAM_H * BEAM_RES}
          aria-hidden="true"
        />
        <div ref={rimlightRef} className={styles.rimlight} />
        <div ref={hoverRef} className={`${styles.pill} ${styles.hover}`} />
        <div ref={activeRef} className={`${styles.pill} ${styles.active}`}>
          <div ref={causticRef} className={styles.caustic} />
        </div>
        <div
          role="tablist"
          aria-label="Workspace switcher"
          className={styles.tablist}
          onKeyDown={handleKeyDown}
        >
          {TABS.map(({ id, label, icon }, i) => {
            const isSelected = id === activeView;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                className={styles.tab}
                aria-selected={isSelected}
                tabIndex={isSelected || (activeIdx === -1 && i === 0) ? 0 : -1}
                onPointerEnter={() => {
                  if (stateRef.current) stateRef.current.hov = i;
                }}
                onPointerLeave={() => {
                  if (stateRef.current) stateRef.current.hov = -1;
                }}
                onClick={() => onSelectView(id)}
              >
                <span
                  ref={(el) => {
                    iconRefs.current[i] = el;
                  }}
                  className={styles.icon}
                >
                  <TabIcon name={icon} className={styles.icon} />
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.probe} aria-hidden="true">
          {TABS.map(({ id, label }, i) => (
            <div
              key={id}
              ref={(el) => {
                probeRefs.current[i] = el;
              }}
              className={styles.probeTab}
            >
              <span className={styles.probeIcon} />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
