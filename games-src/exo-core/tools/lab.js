// node tools/lab.js <tether|ring> <runs> <maxSeconds> [label]
const path = require("path"); const fs = require("fs");
const B = require("./bots.js");
const [game, runsS, maxS, label = "run"] = process.argv.slice(2);
const dir = path.resolve(process.env.LAB_DIR || ".");
const core = require(path.join(dir, game + "-core.js"));
const planFn = { tether: B.tetherPlan, ring: B.ringPlan, gyre: B.gyrePlan }[game];
const runs = +runsS, maxTicks = +maxS * 60;
const skills = { perfect: { D: 0, sigma: 0 }, good: { D: 9, sigma: 2 }, average: { D: 15, sigma: 4 }, novice: { D: 24, sigma: 8 } };
const rows = []; const stat = (a) => { a = a.slice().sort((x, y) => x - y); const m = a.reduce((x, y) => x + y, 0) / a.length; return { mean: m, med: a[a.length >> 1], p10: a[Math.floor(a.length * 0.1)], p90: a[Math.floor(a.length * 0.9)] }; };
function batch(name, policyFactory) {
  const res = []; const t0 = Date.now();
  for (let seed = 1; seed <= runs; seed++) res.push(B.run(core, seed * 101, policyFactory, maxTicks));
  const sc = stat(res.map((r) => r.score)), tm = stat(res.map((r) => r.ticks / 60));
  const surv = res.filter((r) => !r.died).length / res.length;
  const presses = res.reduce((a, r) => a + r.ev.presses, 0) / res.reduce((a, r) => a + r.ticks / 60, 0);
  const row = { name, score: sc, time: tm, survived: surv, pressesPerSec: presses, ev: res.map((r) => r.ev), ms: Date.now() - t0 };
  rows.push(row);
  console.log(`${name.padEnd(18)} score med ${String(sc.med).padStart(5)} (p10 ${sc.p10}, p90 ${sc.p90})  time med ${tm.med.toFixed(1).padStart(6)}s  survived ${(surv * 100).toFixed(0).padStart(3)}%  presses/s ${presses.toFixed(2)}  [${row.ms}ms]`);
}
for (const [n, f] of Object.entries(B.naive)) batch("naive:" + n, f);
batch("naive:metronome90", (c, s) => B.naive.metronome(c, s, { period: 90, duty: 30 }));
for (const [n, k] of Object.entries(skills)) batch("planner:" + n, B.planner(planFn, { D: k.D, sigma: k.sigma }));
fs.mkdirSync(path.resolve(__dirname, "../logs"), { recursive: true });
fs.writeFileSync(path.resolve(__dirname, `../logs/${label}.json`), JSON.stringify(rows.map(({ ev, ...r }) => r), null, 1));
