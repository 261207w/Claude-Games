// GYRE R2 core: a warden on a tether circles a fragile core. Hold = reel in (tight + fast), release = pay out (wide + slow).
// The tether is a blade: anything it touches is destroyed. Pure + deterministic; step(state, held) at 60 Hz.
(function (root) {
  const DT = 1 / 60, LW = 440, LH = 440, CX = 220, CY = 220, TAU = Math.PI * 2;
  const P = { CORE: 20, RMIN: 46, RMAX: 150, REEL_IN: 170, PAYOUT: 120, W0: 2.1, RREF: 105, ARC: 110, SHOT: 7, SPAWN_R: 214, LIVES: 3, FAR1: 110, FAR2: 140,
              V0: 80, VRAMP: 0.8, VMAX: 210, GAP0: 1.7, GAPMIN: 0.45, GAPRAMP: 0.0055, BURST: 0.1 };
  function rnd(s) { s.rng = (s.rng + 0x6d2b79f5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };
  function init(seed) {
    return { seed, rng: (seed * 2654435761) | 0, t: 0, th: 0, r: 100, prev: false, shots: [], queue: [], nextSpawn: 80, lives: P.LIVES, score: 0, combo: 0, over: false, nospawn: false,
             ev: { presses: 0, kills: 0, hits: 0, near: 0, holdTicks: 0, far: 0 } };
  }
  function spawn(s) {
    const secs = s.t * DT, v = Math.min(P.VMAX, P.V0 + secs * P.VRAMP);
    if (rnd(s) < P.BURST) { const base = rnd(s) * TAU, n = 3; for (let i = 0; i < n; i++) s.queue.push({ at: s.t + i * 10, a: base + (i - 1) * 0.35, v }); }
    else s.shots.push({ a: rnd(s) * TAU, r: P.SPAWN_R, v });
    const gap = Math.max(P.GAPMIN, P.GAP0 - secs * P.GAPRAMP);
    s.nextSpawn = s.t + Math.round(gap * 60 * (0.8 + rnd(s) * 0.4));
  }
  function step(s, held) {
    if (s.over) return;
    s.t++;
    if (held && !s.prev) s.ev.presses++;
    if (held) s.ev.holdTicks++;
    s.prev = held;
    const rPrev = s.r;
    s.r = Math.max(P.RMIN, Math.min(P.RMAX, s.r + (held ? -P.REEL_IN : P.PAYOUT) * DT));
    s.th = (s.th + (P.W0 * P.RREF / s.r) * DT) % TAU;
    if (!s.nospawn) {
      if (s.t >= s.nextSpawn) spawn(s);
      for (let i = s.queue.length - 1; i >= 0; i--) if (s.t >= s.queue[i].at) { const q = s.queue[i]; s.shots.push({ a: q.a, r: P.SPAWN_R, v: q.v }); s.queue.splice(i, 1); }
    }
    for (let i = s.shots.length - 1; i >= 0; i--) {
      const sh = s.shots[i]; const prevGap = sh.r - rPrev; sh.r -= sh.v * DT;
      const gap = sh.r - s.r;
      if ((prevGap > 0 && gap <= 0) || (prevGap < 0 && gap >= 0)) { // shot and shield passed through each other's radius this tick
        const half = (P.ARC / 2 + P.SHOT) / s.r, d = angDiff(sh.a, s.th);
        if (d <= half) {
          s.shots.splice(i, 1); s.combo++;
          const far = sh.r >= P.FAR2 ? 2 : sh.r >= P.FAR1 ? 1 : 0;
          s.score += Math.min(s.combo, 10) + far; s.ev.kills++; if (half - d < 0.12) s.ev.near++; s.ev.far += far > 0 ? 1 : 0; continue;
        }
      }
      if (sh.r <= P.CORE + P.SHOT) { s.shots.splice(i, 1); s.lives--; s.combo = 0; s.ev.hits++; if (s.lives <= 0) s.over = true; }
    }
  }
  const clone = (s) => ({ ...s, shots: s.shots.map((x) => ({ ...x })), queue: s.queue.map((x) => ({ ...x })), ev: { ...s.ev } });
  const api = { LW, LH, CX, CY, P, DT, TAU, init, step, clone, angDiff, isOver: (s) => s.over, score: (s) => s.score };
  if (typeof module !== "undefined") module.exports = api; else root.GyreCore = api;
})(typeof window !== "undefined" ? window : globalThis);
