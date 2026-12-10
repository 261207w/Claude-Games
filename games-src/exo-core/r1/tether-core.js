// Tether Climb R1 core. Pure, deterministic. step(state, held) once per 1/60 s.
(function (root) {
  const DT = 1 / 60, LW = 450, LH = 800;
  const P = { G: 700, REACH: 230, MINL: 50, REEL: 140, DRAG: 0.05, SPACING: 130, WALL: 14, VMAX: 700 };

  function hash(seed, i) { // stateless float in [0,1)
    let h = (seed ^ Math.imul(i + 0x9e3779b9, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  function anchorAt(seed, i) {
    return { x: 60 + hash(seed, i * 2 + 1) * (LW - 120), y: -P.SPACING * i - 90 + (hash(seed, i * 2 + 2) - 0.5) * 50 };
  }
  function init(seed) {
    return { seed, t: 0, px: LW / 2, py: 0, vx: 0, vy: -380, att: -1, L: 0, lava: 220, best: 0, over: false, prev: false, tgt: -1,
             ev: { attaches: 0, attachedTicks: 0, presses: 0 } };
  }
  function pickTarget(s) {
    const base = Math.floor((-s.py - 90) / P.SPACING);
    let best = -1, bd = 1e9;
    for (let i = Math.max(0, base - 2); i <= base + 4; i++) {
      const a = anchorAt(s.seed, i);
      if (a.y > s.py + 20) continue;
      const d = Math.hypot(a.x - s.px, a.y - s.py);
      if (d <= P.REACH && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function step(s, held) {
    if (s.over) return;
    s.t++;
    if (held && !s.prev) s.ev.presses++;
    if (s.att < 0) s.tgt = pickTarget(s); else s.tgt = s.att;
    if (held && s.att < 0 && s.tgt >= 0) {
      const a = anchorAt(s.seed, s.tgt);
      s.att = s.tgt; s.L = Math.max(P.MINL, Math.hypot(a.x - s.px, a.y - s.py)); s.ev.attaches++;
    } else if (!held && s.att >= 0) s.att = -1;
    s.prev = held;
    s.vy += P.G * DT;
    const dr = 1 - P.DRAG * DT; s.vx *= dr; s.vy *= dr;
    s.px += s.vx * DT; s.py += s.vy * DT;
    if (s.att >= 0) {
      s.ev.attachedTicks++;
      const a = anchorAt(s.seed, s.att);
      if (s.L > P.MINL) {
        const nl = Math.max(P.MINL, s.L - P.REEL * DT);
        // reeling in conserves angular momentum: tangential speed scales by L/nl
        const dx0 = s.px - a.x, dy0 = s.py - a.y, d0 = Math.hypot(dx0, dy0) || 1;
        const nx0 = dx0 / d0, ny0 = dy0 / d0, vr0 = s.vx * nx0 + s.vy * ny0;
        const k = s.L / nl; s.vx = (s.vx - vr0 * nx0) * k + vr0 * nx0; s.vy = (s.vy - vr0 * ny0) * k + vr0 * ny0;
        s.L = nl;
      }
      const sp = Math.hypot(s.vx, s.vy); if (sp > P.VMAX) { s.vx *= P.VMAX / sp; s.vy *= P.VMAX / sp; }
      const dx = s.px - a.x, dy = s.py - a.y, d = Math.hypot(dx, dy);
      if (d > s.L) {
        const nx = dx / d, ny = dy / d;
        s.px = a.x + nx * s.L; s.py = a.y + ny * s.L;
        const vr = s.vx * nx + s.vy * ny;
        if (vr > 0) { s.vx -= vr * nx; s.vy -= vr * ny; }
      }
    }
    if (s.px < P.WALL) { s.px = P.WALL; s.vx = Math.abs(s.vx) * 0.6; }
    if (s.px > LW - P.WALL) { s.px = LW - P.WALL; s.vx = -Math.abs(s.vx) * 0.6; }
    s.best = Math.max(s.best, -s.py);
    const secs = s.t * DT;
    s.lava -= (28 + Math.min(70, secs * 0.6)) * DT;
    if (s.py > s.lava) s.over = true;
  }
  const clone = (s) => ({ ...s, ev: { ...s.ev } });
  const api = { LW, LH, P, DT, init, step, clone, anchorAt, pickTarget, isOver: (s) => s.over, score: (s) => Math.floor(s.best / 10) };
  if (typeof module !== "undefined") module.exports = api; else root.TetherCore = api;
})(typeof window !== "undefined" ? window : globalThis);
