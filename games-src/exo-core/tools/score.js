// Scores each idea 1-5 on six criteria. Weighted. Scores are my judgement, written down so they can be argued with.
const W = { fun: 3, oneButtonFit: 2, orientation: 2, depth: 2, novelty: 1, lightweight: 1 };
const ideas = [
  // name,                 fun oneButtonFit orientation depth novelty lightweight
  ["Tether Climb",          [5, 5, 5, 4, 3, 3]],
  ["Ring Guard",            [4, 5, 5, 4, 3, 5]],
  ["Dive & Glide",          [5, 5, 2, 3, 2, 3]],
  ["Gravity Flip Runner",   [3, 5, 3, 2, 1, 5]],
  ["Echo Lap",              [4, 4, 4, 4, 5, 3]],
  ["Pendulum Painter",      [3, 4, 4, 3, 3, 4]],
  ["Sand Pour",             [3, 5, 4, 3, 3, 2]],
  ["Pulse Orbit",           [3, 5, 5, 2, 2, 4]],
  ["Blob Split",            [4, 5, 4, 4, 4, 3]],
  ["Lane Courier",          [2, 4, 3, 2, 1, 5]],
  ["Parry Duel",            [3, 5, 4, 4, 2, 3]],
  ["Firefly Herd",          [3, 4, 4, 3, 4, 2]],
  ["Stack Slice",           [2, 5, 5, 1, 1, 5]],
  ["Planet Hop",            [4, 5, 4, 3, 4, 2]],
  ["Curve Snake",           [4, 5, 5, 3, 2, 4]],
];
const tot = Object.values(W).reduce((a, b) => a + b, 0);
const rows = ideas.map(([n, s]) => {
  const keys = Object.keys(W);
  const v = keys.reduce((a, k, i) => a + W[k] * s[i], 0) / tot;
  return { n, s, v };
}).sort((a, b) => b.v - a.v);
console.log("| # | Idea | fun | 1-btn | orient | depth | novel | light | **score /5** |");
console.log("|---|---|---|---|---|---|---|---|---|");
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.n} | ${r.s.join(" | ")} | **${r.v.toFixed(2)}** |`));
console.log("\nWeights: " + JSON.stringify(W));
