// Bot brain used live in the Bot Arena's "Design a bot" panel (the recorded bots in the arena were made offline by tools/mkbots.js).
// A bot looks ahead by trying button holds in the real engine (a beam search), then acts with a human-style delay and wobble.
(function (root) {
  const prng = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const M = 6;                                                     // ticks per decision step
  function stp(core, c, h, o) { if (o && o.p2) core.step(c, o.other ? o.other() : false, h); else core.step(c, h); }
  function value(core, s, o) { const th = o && o.p2 ? s.th2 : s.th; let v = s.lives * 1000 + s.armour * 350 + s.score * 2; if (s.over) v -= 1e5; for (const sh of s.shots) { if (core.TYPES[sh.type].harmless) continue; if (sh.r < 150) v -= (150 - sh.r) * 0.04 * Math.min(core.angDiff(sh.a, th), 1.6); } return v; }
  function beam(core, s, W, depth, o) {
    let b = [{ s, first: false, set: false, v: 0 }];
    for (let d = 0; d < depth; d++) { const nx = []; for (const n of b) for (const h of [false, true]) { const c = core.clone(n.s); for (let i = 0; i < M; i++) { stp(core, c, h, o); if (c.over) break; } nx.push({ s: c, first: n.set ? n.first : h, set: true, v: value(core, c, o) }); } nx.sort((p, q) => q.v - p.v); b = nx.slice(0, W); }
    return b[0].first;
  }
  // opts: D reaction in ticks, sigma wobble in ticks, W beam width, depth, foresight (can it see spawns that have not happened yet)
  function brain(core, seed, o) {
    const rnd = prng(seed * 31 + 7), D = o.D || 0, sg = o.sigma || 0; let pending = [], actual = false, desired = false, tick = 0, lastAt = -1, plan = [];
    const heldAt = (i) => { let a = actual; for (const p of pending) if (p.at <= tick + i) a = p.val; return a; };
    return (s) => {
      if (!plan.length) { const f = core.clone(s); f.nospawn = !o.foresight; for (let i = 0; i < D; i++) stp(core, f, heldAt(i), o); const h = beam(core, f, o.W || 12, o.depth || 36, o); plan = new Array(M).fill(h); }
      const want = plan.shift();
      if (want !== desired) { desired = want; const at = Math.max(lastAt + 1, tick + Math.max(0, D + Math.round(gauss(rnd) * sg))); pending.push({ at, val: want }); lastAt = at; }
      while (pending.length && pending[0].at <= tick) actual = pending.shift().val;
      tick++; return actual;
    };
  }
  const api = { brain, prng, M };
  if (typeof module !== "undefined") module.exports = api; else root.GyreBotlib = api;
})(typeof window !== "undefined" ? window : globalThis);
