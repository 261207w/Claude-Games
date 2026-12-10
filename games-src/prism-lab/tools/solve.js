// Checks every level is solvable (and not solved at start) by random search + hill climbing.
// Usage: node tools/solve.js [levelIndex]
const PL = require("../src/engine.js");
const LV = require("../src/levels.js");
const D = Math.PI / 180;

function load(L) {
  return {
    ...L,
    sources: L.sources.map(s => ({ ...s, a: s.a * D })),
    pieces: L.pieces.map(p => ({ ...p, a: p.a * D, off: !!p.tray })),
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
  const mov = L.pieces.map((p, i) => (p.fixed || p.off ? -1 : i)).filter(i => i >= 0);
  if (!mov.length) return score(L, L.pieces).all ? L.pieces : null;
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
      if (cur.all) { // only accept solutions a player could actually set: whole-unit positions, 0.5° angles, with a little slack
        const ok = [0, -0.5, 0.5].every(da => {
          const Q = P.map(p => ({ ...p, x: Math.round(p.x), y: Math.round(p.y), a: (Math.round(p.a / D * 2) / 2) * D }));
          if (da) mov.forEach(i => (Q[i].a += da * D));
          return score(L, Q).all;
        });
        if (ok) return P.map(p => ({ ...p, x: Math.round(p.x), y: Math.round(p.y), a: (Math.round(p.a / D * 2) / 2) * D }));
        cur = { ...cur, all: false, s: cur.s + 1 };
      }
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

// Try the fewest tray pieces first, to find par.
function combos(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [h, ...t] = arr;
  return combos(t, k - 1).map(c => [h, ...c]).concat(combos(t, k));
}
const fmt = sol => sol.filter(p => !p.off).map(p => `${p.type}${p.color || ""}${p.concave ? "-" : ""}(${p.x.toFixed(0)},${p.y.toFixed(0)},${((p.a / D) % 360).toFixed(1)}°)`).join(" ");
const only = process.argv[2] !== undefined ? +process.argv[2] : -1;
LV.forEach((raw, idx) => {
  if (only >= 0 && idx !== only) return;
  const L = load(raw);
  const start = score(L, L.pieces);
  const t0 = Date.now();
  const tray = L.pieces.map((p, i) => (p.tray ? i : -1)).filter(i => i >= 0);
  let found = null, k;
  for (k = 0; k <= tray.length && !found; k++) {
    const seen = new Set();
    for (const c of combos(tray, k)) {
      const key = c.map(i => L.pieces[i].type + (L.pieces[i].color || "") + (L.pieces[i].concave ? "-" : "")).sort().join();
      if (seen.has(key)) continue; seen.add(key);
      const L2 = { ...L, pieces: L.pieces.map((p, i) => ({ ...p, off: p.tray ? !c.includes(i) : false })) };
      const sol = solve(L2, 3000, k === 0 ? 1 : +(process.env.R || 25));
      if (sol) { found = sol; break; }
    }
  }
  let par = found ? found.filter(p => p.tray && !p.off).length : -1;
  if (raw.sol && (par < 0 || raw.sol.length <= par)) { // hand-checked solution the random search missed
    const P = L.pieces.map(p => ({ ...p }));
    raw.sol.forEach(([i, x, y, a]) => Object.assign(P[i], { off: false, x, y, a: a * D }));
    const valid = raw.sol.every(([i, x, y]) => PL.validPos(L, P, i, x, y));
    if (valid && score(L, P).all) { found = P; par = raw.sol.length; } else console.log(`   stored solution for ${raw.name} FAILS`);
  }
  console.log(`${idx + 1}. ${raw.name}: ${start.all ? "ALREADY SOLVED! " : ""}par ${par} (level says ${raw.par})${par !== raw.par ? " <-- MISMATCH" : ""} | ${found ? fmt(found) : "NO SOLUTION"} [${Date.now() - t0}ms]`);
  if (found && process.env.SOL) console.log("SOL " + idx + " " + JSON.stringify(found.map((p, i) => [i, p]).filter(([, p]) => p.tray && !p.off).map(([i, p]) => [i, Math.round(p.x), Math.round(p.y), Math.round(((p.a / D) % 360 + 360) % 360 * 10) / 10])));
});
