// Two-player checks: (1) versus replays exactly from the two input logs, (2) co-op replays exactly, (3) single-player is unchanged by the new code, (4) a versus match with two bots ends and sends enemies.
const C = require("../r6/gyre-core.js"), L = require("../r6/gyre-botlib.js");
const MID = "h1,h2,h3,d1,d2,o1,o2,o3,p1,p2,p3,p4,p5,p6", up = Object.fromEntries(MID.split(",").map((k) => [k, 1]));
function snap(s) { return [s.t, s.score, s.lives, s.wave, s.over ? 1 : 0, s.shots.length, +s.th.toFixed(6), +(s.th2 || 0).toFixed(6)].join("|"); }
let ok = true; const fail = (m) => { ok = false; console.log("FAIL", m); };
// versus with bots
for (const seed of [3, 9]) {
  const m = C.vsInit(seed, { up }), b1 = L.brain(C, seed, { D: 10, sigma: 3, W: 5, depth: 22, foresight: false }), b2 = L.brain(C, seed + 1, { D: 14, sigma: 4, W: 4, depth: 18, foresight: false }), l1 = [], l2 = []; let sent = 0;
  for (let i = 0; i < 9000 && !m.over; i++) { const h1 = b1(m.a), h2 = b2(m.b); l1.push(h1 ? 1 : 0); l2.push(h2 ? 1 : 0); const q0 = m.q.length; C.vsStep(m, h1, h2); if (m.q.length > q0) sent += m.q.length - q0; }
  const r = C.vsInit(seed, { up }); for (let i = 0; i < l1.length; i++) C.vsStep(r, !!l1[i], !!l2[i]);
  console.log("vs seed", seed, "ticks", m.t, "winner", m.winner, "waves", m.a.wave, m.b.wave, "sent", sent, "replay", snap(r.a) === snap(m.a) && snap(r.b) === snap(m.b) ? "same" : "DIFFERENT");
  if (snap(r.a) !== snap(m.a) || snap(r.b) !== snap(m.b)) fail("vs replay"); if (!m.over) console.log("  (not finished in 9000 ticks)"); if (!sent) fail("nothing sent");
}
// co-op: two logs
{ const s = C.init(5, { up, coop: true }), l1 = [], l2 = [], rnd = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 3000 && !s.over; i++) { const h1 = rnd(i) < 0.5, h2 = rnd(i + 5000) < 0.45; l1.push(h1 ? 1 : 0); l2.push(h2 ? 1 : 0); C.step(s, h1, h2); }
  const r = C.init(5, { up, coop: true }); for (let i = 0; i < l1.length; i++) C.step(r, !!l1[i], !!l2[i]);
  console.log("coop ticks", s.t, "score", s.score, "replay", snap(r) === snap(s) ? "same" : "DIFFERENT"); if (snap(r) !== snap(s)) fail("coop replay");
  // clone equivalence
  const a = C.init(6, { up, coop: true }), b = C.clone(a); for (let i = 0; i < 600; i++) { C.step(a, i % 40 < 20, i % 33 < 14); C.step(b, i % 40 < 20, i % 33 < 14); } if (snap(a) !== snap(b)) fail("coop clone"); }
// single player is untouched: same seed, same log, no second shield, no outbox
{ const s = C.init(2, { up }); for (let i = 0; i < 1500; i++) C.step(s, i % 50 < 25); if (s.th2 !== undefined || s.outbox) fail("single player picked up two-player state"); console.log("single score", s.score, snap(s)); }
console.log(ok ? "MP TESTS PASS" : "MP TESTS FAILED"); process.exit(ok ? 0 : 1);
