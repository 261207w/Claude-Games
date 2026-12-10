// Red Button play-data review. Usage: node analyse.js sessions.json
// sessions.json = array of docs from the artifact db collection "sessions" (export with db_list).
const docs = JSON.parse(require("fs").readFileSync(process.argv[2], "utf8")).map(d => d.data || d);
if (!docs.length) { console.log("No sessions yet."); process.exit(0); }
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const byVer = {}; docs.forEach(d => (byVer[d.ver] = byVer[d.ver] || []).push(d));
for (const [ver, ds] of Object.entries(byVer)) {
  console.log(`\n== v${ver}: ${ds.length} sessions`);
  console.log(`median session ${Math.round(med(ds.map(d => d.secs)) / 60)} min, median presses ${med(ds.map(d => d.delta.clicks))}`);
  const tot = k => ds.reduce((a, d) => a + (d.delta[k] || 0), 0);
  console.log(`totals: vents ${tot("vents")}, melts ${tot("overheats")}, luckies ${tot("luckies")}, rebuilds ${tot("rebuilds")}, decoys ${tot("decoys")}, power-cut fixes ${tot("fixes")}`);
  const inp = {}; ds.forEach(d => Object.entries(d.inp || {}).forEach(([k, v]) => inp[k] = (inp[k] || 0) + v));
  console.log("input:", JSON.stringify(inp), "| phones:", ds.filter(d => d.coarse).length);
  // where people stop: last thing bought before leaving, and how far they got
  const quitAt = {}; ds.forEach(d => { const last = (d.ev || []).filter(e => /^g:|^u:/.test(e[1])).pop(); const k = last ? last[1].split(":")[1] : "(bought nothing)"; quitAt[k] = (quitAt[k] || 0) + 1; });
  console.log("last purchase before leaving:", JSON.stringify(quitAt));
  // long gaps between purchases = places people get stuck
  const gaps = []; ds.forEach(d => { const b = (d.ev || []).filter(e => /^g:|^u:/.test(e[1])); for (let i = 1; i < b.length; i++) gaps.push([b[i][0] - b[i - 1][0], b[i][1]]); });
  gaps.sort((a, b) => b[0] - a[0]); console.log("longest waits before a purchase:", gaps.slice(0, 5).map(g => `${g[0]}s→${g[1]}`).join(", "));
  const firstRb = ds.map(d => (d.ev || []).find(e => /^rb:/.test(e[1]))).filter(Boolean).map(e => e[0]);
  if (firstRb.length) console.log(`first rebuild in session: median ${Math.round(med(firstRb) / 60)} min (${firstRb.length} sessions)`);
  const ev = {}; ds.forEach(d => (d.ev || []).filter(e => /^e:|^melt|^turbo/.test(e[1])).forEach(e => ev[e[1]] = (ev[e[1]] || 0) + 1));
  console.log("events:", JSON.stringify(ev));
}
