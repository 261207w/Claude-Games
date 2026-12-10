// Checks every level is solvable (and not solved at start) by random search + hill climbing.
// Usage: node tools/solve.js [levelIndex]
const PL = require("../src/engine.js");
const LV = require("../src/levels.js");
const D = Math.PI / 180;

function load(L) {
  return {
    ...L,
    sources: L.sources.map(s => ({ ...s, a: s.a * D })),
    pieces: L.pieces.map(p => ({ ...p, a: p.a * D })),
  };
}

function distSeg(px, py, b) {
  const ex = b.x2 - b.x1, ey = b.y2 - b.y1, l2 = ex * ex + ey * ey || 1;
  let t = ((px - b.x1) * ex + (py - b.y1) * ey) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - b.x1 - t * ex, py - b.y1 - t * ey);
}

function score(L, pieces) {
  const res = PL.trace(L, pieces);
  let s = 0, ok = 0;
  res.targets.forEach(t => {
    if (t.ok) { ok++; return; }
    for (const bit of [1, 2, 4]) {
      if (t.need & bit) {
        if (t.got & bit) continue;
        let d = 2000;
        for (const b of res.beams) if (!b.inside && (b.mask & bit)) d = Math.min(d, distSeg(t.x, t.y, b));
        s += d;
      } else if (t.got & bit) s += 300;
    }
  });
  return { s, ok, all: ok === res.targets.length };
}

function solve(L, iters = 4000, restarts = 60) {
  const mov = L.pieces.map((p, i) => (p.fixed ? -1 : i)).filter(i => i >= 0);
  for (let r = 0; r < restarts; r++) {
    const P = L.pieces.map(p => ({ ...p }));
    for (const i of mov) {
      if (!P[i].pinned) {
        for (let k = 0; k < 200; k++) {
          const x = 50 + Math.random() * 900, y = 50 + Math.random() * 600;
          if (PL.validPos(L, P, i, x, y)) { P[i].x = x; P[i].y = y; break; }
        }
      }
      P[i].a = Math.random() * Math.PI * 2;
    }
    let cur = score(L, P);
    let temp = 60;
    for (let it = 0; it < iters; it++) {
      if (cur.all) return P;
      const i = mov[Math.floor(Math.random() * mov.length)];
      const old = { ...P[i] };
      const big = Math.random() < 0.1;
      if (!P[i].pinned && Math.random() < 0.6) {
        const nx = P[i].x + (Math.random() - 0.5) * (big ? 400 : 40);
        const ny = P[i].y + (Math.random() - 0.5) * (big ? 400 : 40);
        if (!PL.validPos(L, P, i, nx, ny)) continue;
        P[i].x = nx; P[i].y = ny;
      } else P[i].a += (Math.random() - 0.5) * (big ? 3 : 0.15);
      const nw = score(L, P);
      if (nw.s <= cur.s || Math.random() < Math.exp((cur.s - nw.s) / temp)) cur = nw;
      else P[i] = old;
      temp *= 0.999;
    }
  }
  return null;
}

const only = process.argv[2] !== undefined ? +process.argv[2] : -1;
LV.forEach((raw, idx) => {
  if (only >= 0 && idx !== only) return;
  const L = load(raw);
  const start = score(L, L.pieces);
  const t0 = Date.now();
  const sol = solve(L);
  console.log(`${idx + 1}. ${raw.name}: start ${start.all ? "ALREADY SOLVED!" : "unsolved"} | ` +
    (sol ? "solvable: " + sol.map(p => `${p.type}(${p.x.toFixed(0)},${p.y.toFixed(0)},${((p.a / D) % 360).toFixed(1)}°)`).join(" ") : "NO SOLUTION FOUND") +
    ` [${Date.now() - t0}ms]`);
});
