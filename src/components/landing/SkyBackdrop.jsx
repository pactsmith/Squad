import { useEffect, useRef } from 'react';

/* Pre-built sky phase gradients (Night is the base .lp-pg-sky background) */
const SKY_GRADIENTS = {
  dawn: 'radial-gradient(ellipse 90% 55% at 50% 12%, var(--lp-sky-aura-glow) 0%, transparent 65%), linear-gradient(180deg, rgb(24, 52, 108) 0%, rgb(56, 86, 148) 30%, rgb(118, 132, 178) 62%, rgb(202, 162, 148) 87%, rgb(242, 198, 166) 100%)',
  day: 'radial-gradient(ellipse 90% 55% at 50% 12%, var(--lp-sky-aura-glow) 0%, transparent 65%), linear-gradient(180deg, rgb(25, 79, 172) 0%, rgb(47, 114, 218) 30%, rgb(88, 152, 242) 62%, rgb(143, 189, 251) 87%, rgb(196, 222, 254) 100%)',
  sunset: 'radial-gradient(ellipse 90% 55% at 50% 12%, var(--lp-sky-aura-glow) 0%, transparent 65%), linear-gradient(180deg, rgb(20, 44, 94) 0%, rgb(44, 72, 128) 30%, rgb(104, 116, 158) 62%, rgb(198, 146, 116) 87%, rgb(238, 180, 132) 100%)',
};

const PIXEL_STARS = [
  { x: '8%',  y: '14%', s: 3, d: '0s' },
  { x: '17%', y: '26%', s: 4, d: '0.7s' },
  { x: '26%', y: '11%', s: 3, d: '1.4s' },
  { x: '38%', y: '22%', s: 4, d: '0.4s' },
  { x: '49%', y: '9%',  s: 3, d: '1.8s' },
  { x: '61%', y: '19%', s: 4, d: '1.1s' },
  { x: '72%', y: '12%', s: 3, d: '0.3s' },
  { x: '84%', y: '25%', s: 4, d: '1.6s' },
  { x: '91%', y: '15%', s: 3, d: '0.9s' },
  { x: '14%', y: '44%', s: 3, d: '1.2s' },
  { x: '31%', y: '38%', s: 4, d: '0.5s' },
  { x: '56%', y: '34%', s: 3, d: '1.9s' },
  { x: '78%', y: '41%', s: 4, d: '0.8s' },
  { x: '93%', y: '36%', s: 3, d: '1.3s' },
];

const PIXEL_CLOUDS = [
  { x: '7%',  y: '18%', scale: 1.0, dur: '34s', delay: '0s',   op: 0.28 },
  { x: '66%', y: '14%', scale: 1.2, dur: '42s', delay: '-8s',  op: 0.24 },
  { x: '20%', y: '62%', scale: 0.9, dur: '38s', delay: '-14s', op: 0.20 },
  { x: '74%', y: '68%', scale: 1.1, dur: '46s', delay: '-4s',  op: 0.24 },
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(t) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export default function SkyBackdrop() {
  const dawnRef = useRef(null);
  const dayRef = useRef(null);
  const sunsetRef = useRef(null);
  const starsRef = useRef(null);
  const moonRef = useRef(null);
  const sunRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applySkyAt = (progress) => {
      const p = clamp01(progress);

      // Crossfade pre-built sky layers via compositor-only opacity
      let dawnOp = 0;
      let dayOp = 0;
      let sunsetOp = 0;
      if (p <= 0.20) {
        dawnOp = smoothstep(p / 0.20);
      } else if (p <= 0.45) {
        dawnOp = 1;
        dayOp = smoothstep((p - 0.20) / 0.25);
      } else if (p <= 0.70) {
        dayOp = 1;
        sunsetOp = smoothstep((p - 0.45) / 0.25);
      } else if (p <= 0.88) {
        sunsetOp = 1 - smoothstep((p - 0.70) / 0.18);
      }

      if (dawnRef.current) dawnRef.current.style.opacity = dawnOp.toFixed(3);
      if (dayRef.current) dayRef.current.style.opacity = dayOp.toFixed(3);
      if (sunsetRef.current) sunsetRef.current.style.opacity = sunsetOp.toFixed(3);

      // Stars: bright in Night 1 (0..0.24), off in Day, bright again in Night 2 (0.72..1.0)
      let starOpacity = 0;
      if (p < 0.24) {
        starOpacity = (1 - p / 0.24) * 0.9;
      } else if (p > 0.72) {
        starOpacity = clamp01((p - 0.72) / 0.18) * 0.9;
      }
      if (starsRef.current) {
        starsRef.current.style.opacity = starOpacity.toFixed(2);
      }

      // Moon: starts high at Night 1, goes down into horizon by 0.28, rises again at 0.72..1.0
      let moonY = 180;
      let moonOp = 0;
      if (p <= 0.28) {
        const t = p / 0.28;
        moonY = t * 180;
        moonOp = clamp01(1 - t * 1.15);
      } else if (p >= 0.72) {
        const t = (p - 0.72) / 0.28;
        moonY = (1 - t) * 180;
        moonOp = clamp01(t * 1.15);
      }
      if (moonRef.current) {
        moonRef.current.style.opacity = moonOp.toFixed(2);
        moonRef.current.style.transform = `translate3d(0, ${moonY.toFixed(1)}px, 0)`;
      }

      // Sun: rises up from 0.16 -> 0.46, peaks at noon, sets down from 0.54 -> 0.80
      let sunY = 180;
      let sunOp = 0;
      if (p >= 0.16 && p <= 0.46) {
        const t = (p - 0.16) / 0.30;
        sunY = (1 - t) * 180;
        sunOp = clamp01(t * 1.25);
      } else if (p > 0.46 && p < 0.54) {
        sunY = 0;
        sunOp = 1;
      } else if (p >= 0.54 && p <= 0.80) {
        const t = (p - 0.54) / 0.26;
        sunY = t * 180;
        sunOp = clamp01(1 - t * 1.25);
      }
      if (sunRef.current) {
        sunRef.current.style.opacity = sunOp.toFixed(2);
        sunRef.current.style.transform = `translate3d(0, ${sunY.toFixed(1)}px, 0)`;
      }
    };

    if (prefersReduced) {
      applySkyAt(0);
      return undefined;
    }

    let maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    let rafId = null;

    const update = () => {
      rafId = null;
      const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      applySkyAt(progress);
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

  return (
    <div className="lp-pg-sky" aria-hidden="true">
      <div
        ref={dawnRef}
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: SKY_GRADIENTS.dawn, opacity: 0, willChange: 'opacity' }}
      />
      <div
        ref={dayRef}
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: SKY_GRADIENTS.day, opacity: 0, willChange: 'opacity' }}
      />
      <div
        ref={sunsetRef}
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: SKY_GRADIENTS.sunset, opacity: 0, willChange: 'opacity' }}
      />

      {/* Pixelated Moon (starts high, goes down at dawn, rises again at night) */}
      <div
        ref={moonRef}
        className="lp-celestial lp-pixel-art pointer-events-none absolute right-[8%] top-[12%] h-16 w-16 sm:h-20 sm:w-20"
        style={{
          opacity: 1,
          transform: 'translate3d(0, 0px, 0)',
        }}
      >
        <svg viewBox="0 0 16 16" className="h-full w-full" shapeRendering="crispEdges">
          <rect x="5" y="1" width="6" height="14" fill="var(--lp-sky-cta-bg)" fillOpacity="0.22" />
          <rect x="1" y="5" width="14" height="6" fill="var(--lp-sky-cta-bg)" fillOpacity="0.22" />
          <rect x="5" y="2" width="6" height="12" fill="var(--lp-sky-cta-bg)" />
          <rect x="2" y="5" width="12" height="6" fill="var(--lp-sky-cta-bg)" />
          <rect x="3" y="3" width="10" height="10" fill="var(--lp-sky-cta-bg)" />
          {/* Subtle pixel craters */}
          <rect x="5" y="5" width="2" height="2" fill="var(--lp-sky-2)" fillOpacity="0.35" />
          <rect x="9" y="8" width="3" height="2" fill="var(--lp-sky-2)" fillOpacity="0.30" />
        </svg>
      </div>

      {/* Pixelated Sun (rises up at dawn, sets down at dusk) */}
      <div
        ref={sunRef}
        className="lp-celestial lp-pixel-art pointer-events-none absolute left-[9%] top-[14%] h-16 w-16 sm:h-20 sm:w-20"
        style={{
          opacity: 0,
          transform: 'translate3d(0, 180px, 0)',
        }}
      >
        <svg viewBox="0 0 16 16" className="h-full w-full" shapeRendering="crispEdges">
          <rect x="4" y="1" width="8" height="14" fill="var(--lp-warn)" fillOpacity="0.32" />
          <rect x="1" y="4" width="14" height="8" fill="var(--lp-warn)" fillOpacity="0.32" />
          <rect x="5" y="2" width="6" height="12" fill="var(--lp-warn)" />
          <rect x="2" y="5" width="12" height="6" fill="var(--lp-warn)" />
          <rect x="3" y="3" width="10" height="10" fill="var(--lp-warn)" />
          <rect x="5" y="5" width="6" height="6" fill="var(--lp-sky-cta-bg)" fillOpacity="0.7" />
        </svg>
      </div>

      {/* Drifting Two-Tone Pixel Clouds */}
      {PIXEL_CLOUDS.map((cloud, idx) => (
        <div
          key={idx}
          className="lp-pixel-cloud lp-pixel-art pointer-events-none absolute"
          style={{
            left: cloud.x,
            top: cloud.y,
            opacity: cloud.op,
            animationDuration: cloud.dur,
            animationDelay: cloud.delay,
          }}
        >
          <svg
            viewBox="0 0 24 10"
            className="h-8 w-24 sm:h-10 sm:w-28"
            style={{ transform: `scale(${cloud.scale})` }}
            shapeRendering="crispEdges"
          >
            <rect x="7" y="1" width="8" height="3" fill="var(--lp-sky-cta-bg)" />
            <rect x="4" y="3" width="14" height="3" fill="var(--lp-sky-cta-bg)" />
            <rect x="1" y="5" width="22" height="4" fill="var(--lp-sky-cta-bg)" />
            <rect x="2" y="8" width="20" height="2" fill="var(--lp-sky-cta-bg)" fillOpacity="0.45" />
          </svg>
        </div>
      ))}

      {/* Crisp Square Pixel Night Stars */}
      <div ref={starsRef} className="pointer-events-none absolute inset-0" style={{ opacity: 0.9 }}>
        {PIXEL_STARS.map((star, idx) => (
          <span
            key={idx}
            className="lp-star lp-g-star lp-pixel-art"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.s}px`,
              height: `${star.s}px`,
              animationDelay: star.d,
            }}
          />
        ))}
      </div>
    </div>
  );
}
