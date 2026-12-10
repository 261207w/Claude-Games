// "Perfect" bot: beam search over the real engine, WITH full knowledge of the upcoming spawn schedule (it clones the state including the RNG).
// If even this bot cannot avoid a hit, that moment is genuinely unavoidable for a human too.
const core = require("../r6/gyre-core.js");
const M = 6;                                   // ticks per decision step
function value(s) { let v = s.lives * 1000 + s.armour * 350 + s.score * 2; if (s.over) v -= 1e5;
  for (const sh of s.shots) { const T = core.TYPES[sh.type]; if (T.harmless) continue; if (sh.r < 150) v -= (150 - sh.r) * 0.04 * Math.min(core.angDiff(sh.a, s.th), 1.6); } return v; }
function plan(s, W, depth) {
  let beam = [{ s, first: null, v: 0 }];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const n of beam) for (const h of [false, true]) {
      const c = core.clone(n.s); let ok = true; for (let i = 0; i < M; i++) { core.step(c, h); if (c.over) break; }
      next.push({ s: c, first: n.first === null ? h : n.first, v: value(c) });
    }
    next.sort((a, b) => b.v - a.v); beam = next.slice(0, W);
  }
  return beam[0].first;
}
// runs one game; returns the button log, the final state and every moment the oracle still got hit
function play(seed, opts = {}) {
  const s = core.init(seed, opts.init || {}), log = [], hits = []; const W = opts.W || 24, depth = opts.depth || 30, maxT = opts.maxT || 60 * 60 * 4;
  let lastL = s.lives + s.armour;
  while (!s.over && log.length < maxT) {
    const h = plan(s, W, depth);
    for (let i = 0; i < M && !s.over; i++) { core.step(s, h); log.push(h); const l = s.lives + s.armour; if (l < lastL) hits.push({ t: log.length, wave: s.wave }); lastL = l; }
    if (opts.stopWave && s.wave > opts.stopWave) break;
  }
  return { log, s, hits };
}
module.exports = { play, plan };
if (require.main === module) {
  const seeds = [1, 2, 3], t0 = Date.now(); const up = Object.fromEntries((process.argv[2] || "").split(",").filter(Boolean).map((x) => [x, 1]));
  for (const sd of seeds) { const r = play(sd, { init: { up }, stopWave: +process.argv[3] || 14 }); console.log("seed", sd, "wave", r.s.wave, "lives", r.s.lives, "hits", JSON.stringify(r.hits), "dead", r.s.over, ((Date.now() - t0) / 1000).toFixed(0) + "s"); }
}
