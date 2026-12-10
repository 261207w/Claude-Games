// Ring Guard R1 core. Press (edge) reverses the shield's spin. Shots fly in from all around.
(function (root) {
  const DT = 1 / 60, LW = 600, LH = 600, CX = 300, CY = 300;
  const P = { CORE: 22, SR: 60, HALF: 0.62, OMEGA: 2.4, SPAWN_R: 330, LIVES: 3 };
  const TAU = Math.PI * 2;
  function rnd(s) { s.rng = (s.rng + 0x6d2b79f5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };
  function init(seed) {
    return { seed, rng: seed * 2654435761 | 0, t: 0, th: 0, dir: 1, prev: false, shots: [], nextSpawn: 90, queue: [], lives: P.LIVES, score: 0, combo: 0, over: false, nospawn: false,
             ev: { presses: 0, blocks: 0, hits: 0, near: 0 } };
  }
  function spawn(s) {
    const secs = s.t * DT;
    const speed = 130 + Math.min(130, secs * 1.1);
    if (rnd(s) < 0.15) { const base = rnd(s) * TAU, n = 2 + (rnd(s) < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) s.queue.push({ at: s.t + i * 14, a: base + (i - 1) * 0.5, v: speed }); }
    else s.shots.push({ a: rnd(s) * TAU, r: P.SPAWN_R, v: speed });
    const gap = Math.max(0.35, 1.2 - secs * 0.007);
    s.nextSpawn = s.t + Math.round(gap * 60 * (0.8 + rnd(s) * 0.4));
  }
  function step(s, held) {
    if (s.over) return;
    s.t++;
    if (held && !s.prev) { s.dir = -s.dir; s.ev.presses++; }
    s.prev = held;
    s.th = (s.th + s.dir * P.OMEGA * DT) % TAU;
    if (!s.nospawn) {
      if (s.t >= s.nextSpawn) spawn(s);
      for (let i = s.queue.length - 1; i >= 0; i--) if (s.t >= s.queue[i].at) { const q = s.queue[i]; s.shots.push({ a: q.a, r: P.SPAWN_R, v: q.v }); s.queue.splice(i, 1); }
    }
    for (let i = s.shots.length - 1; i >= 0; i--) {
      const sh = s.shots[i]; const r0 = sh.r; sh.r -= sh.v * DT;
      if (r0 > P.SR && sh.r <= P.SR) {
        const d = angDiff(sh.a, s.th);
        if (d <= P.HALF) { s.shots.splice(i, 1); s.combo++; s.score += Math.min(s.combo, 10); s.ev.blocks++; if (P.HALF - d < 0.12) s.ev.near++; continue; }
      }
      if (sh.r <= P.CORE) { s.shots.splice(i, 1); s.lives--; s.combo = 0; s.ev.hits++; if (s.lives <= 0) s.over = true; }
    }
  }
  const clone = (s) => ({ ...s, shots: s.shots.map((x) => ({ ...x })), queue: s.queue.map((x) => ({ ...x })), ev: { ...s.ev } });
  const api = { LW, LH, CX, CY, P, DT, TAU, init, step, clone, angDiff, isOver: (s) => s.over, score: (s) => s.score };
  if (typeof module !== "undefined") module.exports = api; else root.RingCore = api;
})(typeof window !== "undefined" ? window : globalThis);
