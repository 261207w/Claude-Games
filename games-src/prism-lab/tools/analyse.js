// Summarises anonymous play records for a review.
// Usage: node tools/analyse.js plays.json   (a JSON array, or one JSON record per line)
// Get records from the test artifact's "plays" collection, or from a device: localStorage "prismlab.plays".
const fs = require("fs");
const txt = fs.readFileSync(process.argv[2] || 0, "utf8").trim();
let rows = txt.startsWith("[") ? JSON.parse(txt) : txt.split("\n").filter(Boolean).map(l => JSON.parse(l));
rows = rows.map(r => r.data || r);
const by = {};
for (const r of rows) (by[r.n + ". " + r.level] ||= []).push(r);
const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
console.log(`${rows.length} attempts, versions: ${[...new Set(rows.map(r => r.v))].join(", ")}`);
console.log("level".padEnd(24), "tries wins quits  winSecs  acts  undos  info  stars(1/2/3)  stuck(peak lit when quitting)");
Object.keys(by).sort((a, b) => parseInt(a) - parseInt(b)).forEach(k => {
  const a = by[k], w = a.filter(r => r.outcome === "win"), q = a.filter(r => r.outcome !== "win");
  const st = [1, 2, 3].map(s => w.filter(r => r.stars === s).length).join("/");
  const stuck = q.length ? (q.reduce((s, r) => s + (r.peakLit || 0), 0) / q.length).toFixed(2) : "-";
  console.log(k.padEnd(24), String(a.length).padStart(5), String(w.length).padStart(4), String(q.length).padStart(5),
    String(med(w.map(r => r.secs))).padStart(8), String(med(a.map(r => r.acts))).padStart(5), String(a.reduce((s, r) => s + r.undos, 0)).padStart(6),
    String(a.reduce((s, r) => s + r.info, 0)).padStart(5), st.padStart(13), stuck.padStart(8));
});
const inp = rows.reduce((s, r) => { for (const t in r.input || {}) s[t] = (s[t] || 0) + r.input[t]; return s; }, {});
console.log("input events:", JSON.stringify(inp), "| phones (coarse):", rows.filter(r => r.coarse).length, "of", rows.length);
