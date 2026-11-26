import { useState, useEffect, useRef } from 'react';

const BOT_TONES = {
  cobalt:  { body: 'var(--lp-agent)',   hi: 'var(--lp-agent-2)',      eye: 'var(--lp-on-agent)', acc: 'headphones' },
  sky:     { body: 'var(--lp-agent-2)', hi: 'var(--lp-sky-cta-bg)',   eye: 'var(--lp-on-agent)', acc: 'tuft'       },
  cyan:    { body: 'var(--lp-info)',    hi: 'var(--lp-sky-cta-bg)',   eye: 'var(--lp-on-agent)', acc: 'visor'      },
  emerald: { body: 'var(--lp-ok)',      hi: 'var(--lp-sky-cta-bg)',   eye: 'var(--lp-on-agent)', acc: 'antenna'    },
  amber:   { body: 'var(--lp-warn)',    hi: 'var(--lp-sky-cta-bg)',   eye: 'var(--lp-on-agent)', acc: 'antenna'    },
};

export default function SquadBot({
  variant = 'cobalt',
  size = 44,
  interactive = true,
  label = 'Squad AI bot',
  note = '',
  onActivate,
  className = '',
  blinkDelay = '0s',
}) {
  const [isHopping, setIsHopping] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [gaze, setGaze] = useState({ x: 0, y: 0, lean: 0 });
  const botRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  /* Cursor-tracking: eyes & subtle lean follow pointer across the viewport */
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let rafId = null;
    let latestX = 0;
    let latestY = 0;

    const updateGaze = () => {
      rafId = null;
      const el = botRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = latestX - cx;
      const dy = latestY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = (dx / Math.max(dist, 120)) * 1.4;
      const ny = (dy / Math.max(dist, 120)) * 1.1;
      const clampX = Math.max(-1.4, Math.min(1.4, nx));
      const clampY = Math.max(-1.0, Math.min(1.0, ny));
      const lean = Math.max(-3.5, Math.min(3.5, (dx / 240) * 3.5));
      setGaze({ x: clampX, y: clampY, lean });
    };

    const onPointerMove = (e) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateGaze);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const tone = BOT_TONES[variant] || BOT_TONES.cobalt;
  const expressive = isHovered || isHopping;

  const triggerHop = () => {
    setIsHopping(false);
    window.requestAnimationFrame(() => {
      setIsHopping(true);
    });
    if (note) setShowNote(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsHopping(false);
      setShowNote(false);
    }, 1800);
    onActivate?.();
  };

  const botVisual = (
    <span
      ref={botRef}
      className={`lp-pixel-art lp-bot-lean relative inline-flex shrink-0 items-center justify-center ${
        isHopping ? 'lp-perch-hop' : ''
      }`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        transform: `rotate(${gaze.lean.toFixed(2)}deg)`,
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 16 16"
        className="h-full w-full"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Role-specific pixel accessory */}
        {tone.acc === 'antenna' && (
          <>
            <rect x="7" y="0" width="2" height="1" fill={tone.hi} />
            <rect x="7" y="1" width="2" height="1" fill={tone.body} />
          </>
        )}
        {tone.acc === 'tuft' && (
          <rect x="6" y="1" width="4" height="1" fill={tone.hi} />
        )}
        {tone.acc === 'headphones' && (
          <>
            <rect x="1" y="5" width="1" height="6" fill={tone.hi} />
            <rect x="14" y="5" width="1" height="6" fill={tone.hi} />
          </>
        )}

        {/* 16x16 Pixel-Stepped Squircle Body */}
        <rect x="4" y="2" width="8" height="1" fill={tone.body} />
        <rect x="3" y="3" width="10" height="1" fill={tone.body} />
        <rect x="2" y="4" width="12" height="9" fill={tone.body} />
        <rect x="2" y="13" width="11" height="1" fill={tone.body} />
        <rect x="3" y="14" width="9" height="1" fill={tone.body} />

        {/* Pixel Top Glint */}
        <rect x="4" y="3" width="6" height="1" fill={tone.hi} fillOpacity="0.35" />

        {/* Cursor-Tracking Pixel Eyes */}
        <g
          className="lp-bot-pupil"
          style={{ transform: `translate3d(${gaze.x.toFixed(2)}px, ${gaze.y.toFixed(2)}px, 0)` }}
        >
          {expressive ? (
            <g fill={tone.eye}>
              <rect x="4" y="8" width="1" height="1" />
              <rect x="5" y="7" width="1" height="1" />
              <rect x="6" y="8" width="1" height="1" />
              <rect x="9" y="8" width="1" height="1" />
              <rect x="10" y="7" width="1" height="1" />
              <rect x="11" y="8" width="1" height="1" />
            </g>
          ) : (
            <g className="lp-bot-eyes" style={{ animationDelay: blinkDelay, fill: tone.eye }}>
              <rect x="5" y="6" width="2" height="4" />
              <rect x="9" y="6" width="2" height="4" />
            </g>
          )}
        </g>
      </svg>
    </span>
  );

  if (!interactive) {
    return (
      <span className={`relative inline-flex items-center ${className}`}>
        {botVisual}
      </span>
    );
  }

  return (
    <span className={`relative inline-flex flex-col items-center ${className}`}>
      {note && (showNote || isHovered) && (
        <span
          role="status"
          className="lp-animate-fade-in pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-lg border border-[color:var(--lp-line-2)] bg-lp-raised px-2.5 py-1 text-[11px] font-medium text-lp-ink shadow-sm"
        >
          {note}
        </span>
      )}
      <button
        type="button"
        onClick={triggerHop}
        onMouseEnter={() => {
          setIsHovered(true);
          setIsHopping(true);
        }}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        aria-label={label}
        className="inline-flex cursor-pointer items-center justify-center rounded-xl transition-transform duration-150 active:scale-[0.94] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lp-agent focus-visible:ring-offset-2"
      >
        {botVisual}
      </button>
    </span>
  );
}
