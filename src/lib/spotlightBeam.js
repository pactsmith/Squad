// Compact spring state + 20px-grid dot-beam renderer for SpotlightTabs (no demo cursor).

export const BEAM_W = 320;
export const BEAM_H = 180;
export const BEAM_RES = 2;

const PITCH = 20;
const ROW_FOOT = 158;
const R_TOP = 1.6;
const R_FOOT = 4.6;
const R_UNLIT = 1.3;
const EDGE = 0.45;
const RING_MIN = 2.6;

const TAB_START = 5;
const TAB_GAP = 2;
const BAR_END = 3;

const PILL_K0 = 300;
const PILL_K_LEAD = 230;
const PILL_K_TRAIL = 150;
const PILL_K_RATE = 6;
const PILL_DAMPING = 1.0;

const HOVER_K = 420;
const HOVER_C = 36;
const FADE_K = 200;
const FADE_C = 26;

const SPEED_THIN = 35;
const FOCUS_THIN = 0.12;
const FOCUS_K = 90;
const FOCUS_C = 17;
const FOCUS_MAX = 1.25;
const BLOOM = 0.75;
const REARM = 0.4;
const PULSE_DECAY = 0.12;

const FOLLOW_RATE = 9;
const TILT_RATE = 6;
const TILT = -0.05;
const LIT_RATE = 9;

const DOT_INK = [42, 42, 50];
const DOT_HOT_TOP = [248, 120, 84];
const DOT_HOT_FOOT = [232, 70, 34];
const DOT_FLASH = [255, 122, 85];

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
const rgb = (a, b, u) =>
  `${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))}`;

const DUST = Array.from({ length: 34 }, () => ({
  x: Math.random(),
  y: Math.random(),
  s: 0.4 + Math.random() * 1.1,
  v: 0.04 + Math.random() * 0.08,
  p: Math.random() * 6,
}));

const RAYS = Array.from({ length: 9 }, (_, i) => ({
  o: (i - 4) / 4,
  a: 0.25 + Math.random() * 0.5,
  p: Math.random() * 6,
  s: 0.6 + Math.random() * 0.8,
}));

const spring = (k, c) => ({ x: 0, v: 0, k, c });
const pull = (s, target, dt) => {
  s.v += (s.k * (target - s.x) - s.c * s.v) * dt;
  s.x += s.v * dt;
};
const snap = (s, x) => {
  s.x = x;
  s.v = 0;
};

export function createSpotlight(initialAct = 0) {
  return {
    X: [],
    Wd: [],
    BW: 0,
    L: spring(PILL_K0, 0),
    R: spring(PILL_K0, 0),
    HL: spring(HOVER_K, HOVER_C),
    HR: spring(HOVER_K, HOVER_C),
    HO: spring(FADE_K, FADE_C),
    FO: { x: 1, v: 0 },
    BM: 0,
    SK: 0,
    bloomed: true,
    pulse: 0,
    act: initialAct,
    hov: -1,
    dirK: 0,
    lit: [],
    start: null,
    last: null,
    beamT: 0,
  };
}

export function layoutSpotlight(s, widths) {
  let x = TAB_START;
  s.X = [];
  s.Wd = [];
  widths.forEach((w) => {
    s.X.push(x);
    s.Wd.push(w);
    x += w + TAB_GAP;
  });
  s.BW = x + BAR_END;
  s.lit = widths.map((_, i) => (i === s.act ? 1 : 0));
}

export function selectTab(s, i) {
  if (i === s.act) return;
  if (i >= 0 && s.act >= 0) s.dirK = i > s.act ? 1 : -1;
  s.act = i;
}

export function stepSpotlight(s, now, reduced) {
  const T = now / 1000;
  const idx = s.act >= 0 && s.act < s.X.length ? s.act : 0;
  if (s.start === null && s.X.length > 0) {
    s.start = T;
    s.beamT = T;
    s.L.x = s.X[idx];
    s.R.x = s.X[idx] + s.Wd[idx];
    s.BM = s.X[idx] + s.Wd[idx] / 2;
    s.HL.x = s.L.x;
    s.HR.x = s.R.x;
  }
  const dt = s.last === null ? 1 / 60 : Math.min(0.04, T - s.last);
  s.last = T;
  if (!reduced) s.beamT = T;

  const { L, R, HL, HR, HO, FO } = s;
  const hasActive = s.act >= 0 && s.act < s.X.length;
  const targetL = hasActive ? s.X[s.act] : L.x;
  const targetR = hasActive ? s.X[s.act] + s.Wd[s.act] : R.x;

  const lead = s.dirK > 0 ? 'R' : 'L';
  const kL = lead === 'L' ? PILL_K_LEAD : PILL_K_TRAIL;
  const kR = lead === 'R' ? PILL_K_LEAD : PILL_K_TRAIL;
  L.k += (kL - L.k) * Math.min(1, dt * PILL_K_RATE);
  R.k += (kR - R.k) * Math.min(1, dt * PILL_K_RATE);
  L.c = 2 * Math.sqrt(L.k) * PILL_DAMPING;
  R.c = 2 * Math.sqrt(R.k) * PILL_DAMPING;
  pull(L, targetL, dt);
  pull(R, targetR, dt);
  if (reduced && hasActive) {
    snap(L, targetL);
    snap(R, targetR);
  }

  const hv = s.hov >= 0 && s.hov !== s.act && s.hov < s.X.length;
  if (hv) {
    pull(HL, s.X[s.hov], dt);
    pull(HR, s.X[s.hov] + s.Wd[s.hov], dt);
    if (reduced) {
      snap(HL, s.X[s.hov]);
      snap(HR, s.X[s.hov] + s.Wd[s.hov]);
    }
  }
  pull(HO, hv ? 1 : 0, dt);

  const speed = Math.abs(L.v) + Math.abs(R.v);
  const fT = speed > SPEED_THIN ? FOCUS_THIN : 1;
  FO.v += (FOCUS_K * (fT - FO.x) - FOCUS_C * FO.v) * dt;
  FO.x += FO.v * dt;
  const fo = clamp(FO.x, 0, FOCUS_MAX);
  if (fo > BLOOM && !s.bloomed) {
    s.bloomed = true;
    s.pulse = 1;
  }
  if (fo < REARM) s.bloomed = false;
  s.pulse *= Math.pow(PULSE_DECAY, dt);

  const w = Math.max(0, R.x - L.x);
  const midT = L.x + w / 2;
  s.BM += (midT - s.BM) * Math.min(1, dt * FOLLOW_RATE);
  s.SK += ((midT - s.BM) * TILT - s.SK) * Math.min(1, dt * TILT_RATE);
  if (reduced) {
    s.BM = midT;
    s.SK = 0;
  }

  s.lit.forEach((l, i) => {
    s.lit[i] = l + ((i === s.act ? 1 : 0) - l) * Math.min(1, dt * LIT_RATE);
  });

  return { w, fo };
}

export function drawBeam(g, T, w, focus, pulse, bm, barCenter, tilt) {
  const W = BEAM_W;
  const H = BEAM_H;
  g.setTransform(BEAM_RES, 0, 0, BEAM_RES, 0, 0);
  g.clearRect(0, 0, W, H);
  const f = clamp(focus);
  const top = 4 + 6 * f;
  const bot = lerp(14, Math.max(24, w * 0.95), f);
  const lean = Math.tan((tilt * Math.PI) / 180);
  const rays = RAYS.map((r) => ({
    cx: r.o * bot * 0.36,
    br: 0.55 + 0.45 * Math.sin(T * r.s + r.p),
    a: r.a,
  }));

  const lit = (x, y) => {
    if (y > ROW_FOOT + 1) return 0;
    const yy = y / H;
    const dx = x - (W / 2 + (y - H) * lean);
    let breath = 0;
    let sum = 0;
    rays.forEach((r) => {
      const k = 1 / (1 + Math.abs(dx - r.cx * yy) / 14);
      breath += k * r.a * r.br;
      sum += k * r.a;
    });
    const half = (lerp(top, bot, yy) / 2) * lerp(1, 0.82 + 0.36 * (breath / sum), f) + PITCH / 2;
    return clamp((half - Math.abs(dx)) / (PITCH * 0.45));
  };

  const hot = smooth((f - 0.5) / 0.3);
  const first = Math.ceil((bm - W / 2 - barCenter) / PITCH);
  for (let k = first; ; k++) {
    const x = barCenter + k * PITCH - bm + W / 2;
    if (x > W) break;
    const side = smooth((W / 2 - 8 - Math.abs(x - W / 2)) / 60);
    for (let y = ROW_FOOT; y > 0; y -= PITCH) {
      const yy = y / H;
      const rise = smooth((yy - 0.08) / 0.4);
      const on = lit(x, y);
      const size = lerp(R_TOP, R_FOOT, Math.pow(yy, 1.5));
      if (on >= EDGE) {
        const r = size * lerp(0.72, 1, (on - EDGE) / (1 - EDGE)) * (1 + 0.12 * pulse);
        const accent = [
          lerp(lerp(DOT_HOT_TOP[0], DOT_HOT_FOOT[0], yy), DOT_FLASH[0], clamp(pulse)),
          lerp(lerp(DOT_HOT_TOP[1], DOT_HOT_FOOT[1], yy), DOT_FLASH[1], clamp(pulse)),
          lerp(lerp(DOT_HOT_TOP[2], DOT_HOT_FOOT[2], yy), DOT_FLASH[2], clamp(pulse)),
        ];
        g.fillStyle = `rgba(${rgb(DOT_INK, accent, hot)},${(lerp(0.25, 1, rise) * side).toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
        continue;
      }
      g.fillStyle = `rgba(255,255,255,${(0.08 * rise * side).toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, R_UNLIT, 0, Math.PI * 2);
      g.fill();
      if (on > 0.02 && size > RING_MIN) {
        g.strokeStyle = `rgba(255,255,255,${(0.22 * smooth(on / EDGE + 0.35) * rise * side * hot).toFixed(3)})`;
        g.lineWidth = 1.1;
        g.setLineDash([2, 2.4]);
        g.beginPath();
        g.arc(x, y, size, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    }
  }

  DUST.forEach((d) => {
    const yy = (((d.y - T * d.v) % 1) + 1) % 1;
    const half = lerp(top, bot, yy) / 2;
    const xx = W / 2 + (yy * H - H) * lean + (d.x - 0.5) * 2 * half * 0.9 + Math.sin(T + d.p) * 3;
    g.fillStyle = `rgba(${rgb(DOT_INK, DOT_HOT_FOOT, hot)},${((0.1 + 0.4 * yy) * (0.5 + 0.5 * Math.sin(T * 2 + d.p)) * f).toFixed(3)})`;
    g.beginPath();
    g.arc(xx, yy * H, d.s, 0, Math.PI * 2);
    g.fill();
  });
}
