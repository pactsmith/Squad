import { useEffect, useRef } from 'react';
import './PipCompanion.css';

const COLS = 19;
const ROWS = 14;
const PITCH = 8;
const DOT = 5.4;
const RADIUS = 1.8;
const GLOW_R = 4.2;
const SCREEN = { w: 164, h: 124, dpr: 2 };
const OX = (SCREEN.w - (COLS - 1) * PITCH) / 2;
const OY = (SCREEN.h - (ROWS - 1) * PITCH) / 2;
const TAU = Math.PI * 2;

const UNLIT = 'rgba(255,255,255,0.04)';
const LIT = (v) => `rgba(246,244,236,${v})`;

const EYE_COLS = [2, 10];
const FIXED_EXPRS = new Set(['heart', 'shy', 'cross', 'load']);

const E = {
  open: ['..###..', '.#####.', '#######', '#######', '#######', '#######', '.#####.', '..###..', '.......'],
  blink: ['.......', '.......', '.......', '.......', '#######', '.......', '.......', '.......', '.......'],
  read: ['.......', '.......', '.......', '.#####.', '#######', '#######', '.#####.', '.......', '.......'],
  heart: ['.......', '.##.##.', '#######', '#######', '.#####.', '..###..', '...#...', '.......', '.......'],
  shy: ['.......', '.......', '.......', '.......', '.#####.', '#######', '.......', '.......', '.......'],
  cross: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#', '.......', '.......'],
};

const RING = [
  [3, 1],
  [5, 2],
  [6, 4],
  [5, 6],
  [3, 7],
  [1, 6],
  [0, 4],
  [1, 2],
];

const cl = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, k) => a + (b - a) * k;
const sm = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const hash = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function bitmap(name, gx, gy, t, mask) {
  const g = new Float32Array(COLS * ROWS);
  EYE_COLS.forEach((ex, ei) => {
    if (mask && mask[ei]) return;
    if (name === 'load') {
      RING.forEach(([c, r], j) => {
        const ph = (((j / 8 - t * 1.6) % 1) + 1) % 1;
        g[(3 + r) * COLS + (ex + c)] = 0.25 + 0.75 * Math.pow(1 - ph, 3);
      });
      return;
    }
    const b = E[name] || E.open;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 7; c++) {
        if (b[r][c] === '#') {
          const x = ex + c + gx;
          const y = 2 + r + gy;
          if (x >= 0 && x < COLS && y >= 0 && y < ROWS) g[y * COLS + x] = 1;
        }
      }
    }
  });
  return g;
}

function drawLED(led, glow, A, B, k, glowRgb) {
  [led, glow].forEach((ctx) => {
    ctx.setTransform(SCREEN.dpr, 0, 0, SCREEN.dpr, 0, 0);
    ctx.clearRect(0, 0, SCREEN.w, SCREEN.h);
  });
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const kk = sm(cl((k - hash(i) * 0.4) / 0.6));
      const v = lerp(A[i], B[i], kk);
      const px = OX + x * PITCH;
      const py = OY + y * PITCH;
      led.fillStyle = UNLIT;
      led.beginPath();
      led.roundRect(px - DOT / 2, py - DOT / 2, DOT, DOT, RADIUS);
      led.fill();
      if (v > 0.01) {
        led.fillStyle = LIT(v);
        led.beginPath();
        led.roundRect(px - DOT / 2, py - DOT / 2, DOT, DOT, RADIUS);
        led.fill();
        glow.fillStyle = `rgba(${glowRgb},${v * 0.8})`;
        glow.beginPath();
        glow.arc(px, py, GLOW_R, 0, TAU);
        glow.fill();
      }
    }
  }
}

const PALETTES = {
  coral: {
    ledGlow: '255,122,85',
    glowBg: 'radial-gradient(circle at 36% 32%, #fff3ee 0 16%, #ff9d7d 52%, #ff7a55 100%)',
    haloBg: 'radial-gradient(circle, rgba(255,122,85,0.45), rgba(255,122,85,0) 70%)',
    ear: '#ff7a55',
  },
  green: {
    ledGlow: '143,240,194',
    glowBg: 'radial-gradient(circle at 36% 32%, #f2fff9 0 16%, #8ff0c2 52%, #3fbf86 100%)',
    haloBg: 'radial-gradient(circle, rgba(143,240,194,0.55), rgba(143,240,194,0) 70%)',
    ear: '#8ff0c2',
  },
  red: {
    ledGlow: '255,122,110',
    glowBg: 'radial-gradient(circle at 36% 32%, #fff1ef 0 16%, #ff7a6e 52%, #e5484d 100%)',
    haloBg: 'radial-gradient(circle, rgba(255,110,100,0.55), rgba(255,110,100,0) 70%)',
    ear: '#ff7a6e',
  },
};

export default function PipCompanion({
  focusedField = null,
  textLength = 0,
  isPasswordHidden = true,
  hasError = false,
  isLoading = false,
  isSuccess = false,
}) {
  const rootRef = useRef(null);
  const stateRef = useRef({
    focusedField,
    textLength,
    isPasswordHidden,
    hasError,
    isLoading,
    isSuccess,
  });
  const animRef = useRef({
    expr: 'open',
    prev: 'open',
    changedAt: 0,
    errorAt: -10,
    successAt: -10,
    lastLen: textLength,
    hopAt: -10,
  });

  useEffect(() => {
    const prev = stateRef.current;
    const now = performance.now() / 1000;
    if (hasError && !prev.hasError) animRef.current.errorAt = now;
    if (isSuccess && !prev.isSuccess) animRef.current.successAt = now;
    if (textLength !== prev.textLength && focusedField) animRef.current.hopAt = now;
    stateRef.current = { focusedField, textLength, isPasswordHidden, hasError, isLoading, isSuccess };
  }, [focusedField, textLength, isPasswordHidden, hasError, isLoading, isSuccess]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const part = (name) => root.querySelector(`[data-part="${name}"]`);
    const parts = (name) => [...root.querySelectorAll(`[data-part="${name}"]`)];

    const led = part('led')?.getContext('2d');
    const ledGlow = part('ledGlow')?.getContext('2d');
    if (!led || !ledGlow) return;

    const pip = part('pip');
    const antenna = part('antenna');
    const glow = part('glow');
    const halo = part('halo');
    const earLights = parts('earLight');
    const [handL, handR] = parts('hand');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const renderFrame = (t) => {
      const s = stateRef.current;
      const a = animRef.current;
      const cover = s.focusedField === 'password' && s.isPasswordHidden;
      const isReading = Boolean(s.focusedField) && !cover;

      let want = 'open';
      if (s.hasError) want = 'cross';
      else if (s.isLoading) want = 'load';
      else if (s.isSuccess) want = 'heart';
      else if (cover) want = 'shy';
      else if (isReading) want = 'read';
      else if (!reduced && Math.floor(t * 10) % 41 === 0) want = 'blink';

      if (want !== a.expr) {
        a.prev = a.expr;
        a.expr = want;
        a.changedAt = t;
      }

      const gx = isReading ? Math.round(-2 + Math.min(1, s.textLength / 20) * 4) : 0;
      const gy = isReading ? 2 : 0;
      const rFor = (name) => (FIXED_EXPRS.has(name) ? [0, 0] : [gx, gy]);

      const A = bitmap(a.prev, ...rFor(a.prev), t);
      const B = bitmap(want, ...rFor(want), t);

      const k = reduced || want === 'blink' ? 1 : cl((t - a.changedAt) / 0.28);
      const pal = s.hasError ? PALETTES.red : s.isLoading || s.isSuccess ? PALETTES.green : PALETTES.coral;
      drawLED(led, ledGlow, A, B, k, pal.ledGlow);

      let ty = reduced ? 0 : 2 * Math.sin((t * TAU) / 2.4);
      let rot = 0;

      if (!reduced) {
        if (cover) ty += 8;
        const hopAge = t - a.hopAt;
        if (isReading && hopAge >= 0 && hopAge < 0.18) {
          ty -= 3 * Math.sin((Math.PI * hopAge) / 0.18);
        }
        const errAge = t - a.errorAt;
        if (s.hasError && errAge >= 0 && errAge < 0.9) {
          rot += 9 * Math.sin(errAge * TAU * 2.4) * Math.exp(-2.8 * errAge);
        }
        const sucAge = t - a.successAt;
        if (s.isSuccess && sucAge >= 0 && sucAge < 0.65) {
          ty -= 28 * Math.sin((Math.PI * sucAge) / 0.65);
        }
      } else if (cover) {
        ty = 6;
      }

      pip.style.transform = `translateY(${ty}px) rotate(${rot}deg)`;
      antenna.style.transform = `rotate(${reduced ? 0 : -rot * 1.4 + 2 * Math.sin((t * TAU) / 2.2)}deg)`;

      let lightOpacity = 0;
      if (s.hasError || s.isSuccess) lightOpacity = 1;
      else if (s.isLoading) lightOpacity = reduced ? 0.85 : 0.6 + 0.4 * Math.sin(t * TAU * 2.2);
      else if (isReading) lightOpacity = 0.35;

      glow.style.opacity = String(lightOpacity);
      glow.style.background = pal.glowBg;
      halo.style.opacity = String(lightOpacity * 0.9);
      halo.style.background = pal.haloBg;
      earLights.forEach((el) => {
        el.style.opacity = String(lightOpacity);
        el.style.background = pal.ear;
      });

      const hk = cover ? 1 : 0;
      const hands = [
        [lerp(18, 44, hk), lerp(148, 66, hk), 14 * hk],
        [lerp(134, 108, hk), lerp(148, 66, hk), -14 * hk],
      ];
      [handL, handR].forEach((h, i) => {
        const [hx, hy, hrot] = hands[i];
        h.style.transform = `translate(${hx}px, ${hy}px) rotate(${hrot}deg) scale(${1 + 0.45 * hk})`;
      });
    };

    if (reduced) {
      renderFrame(performance.now() / 1000);
      return undefined;
    }

    let raf = 0;
    const tick = () => {
      renderFrame(performance.now() / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [focusedField, textLength, isPasswordHidden, hasError, isLoading, isSuccess]);

  return (
    <div className="pip-companion" ref={rootRef} aria-hidden="true">
      <div className="pip-stage">
        <div className="pip-root" data-part="pip">
          <div className="pip-ear pip-ear-left">
            <i className="pip-ear-slot" />
            <b className="pip-ear-light" data-part="earLight" />
          </div>
          <div className="pip-ear pip-ear-right">
            <i className="pip-ear-slot" />
            <b className="pip-ear-light" data-part="earLight" />
          </div>
          <div className="pip-antenna" data-part="antenna">
            <div className="pip-stem" />
            <div className="pip-halo" data-part="halo" />
            <div className="pip-ball" />
            <div className="pip-glow" data-part="glow" />
          </div>
          <div className="pip-head">
            <div className="pip-bezel" />
            <div className="pip-screen">
              <canvas
                className="pip-led-glow"
                data-part="ledGlow"
                width={SCREEN.w * SCREEN.dpr}
                height={SCREEN.h * SCREEN.dpr}
              />
              <canvas
                className="pip-led"
                data-part="led"
                width={SCREEN.w * SCREEN.dpr}
                height={SCREEN.h * SCREEN.dpr}
              />
              <div className="pip-glass" />
              <div className="pip-arc" />
            </div>
          </div>
          <div className="pip-hand" data-part="hand">
            <div className="pip-palm" />
            <div className="pip-finger" style={{ left: 16 }} />
            <div className="pip-finger" style={{ left: 24 }} />
            <div className="pip-finger" style={{ left: 32 }} />
          </div>
          <div className="pip-hand" data-part="hand">
            <div className="pip-palm" />
            <div className="pip-finger" style={{ left: 16 }} />
            <div className="pip-finger" style={{ left: 24 }} />
            <div className="pip-finger" style={{ left: 32 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
