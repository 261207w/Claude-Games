// replays the user's saved runs through the core and reports how they play and where they get hit
const fs = require("fs"), C = require("../r6/gyre-core.js");
const dir = process.argv[2], vers = (process.argv[3] || "r7,r8").split(",");
const unrle = (s) => { const a = s.split(",").map(Number), out = []; let v = 0; for (const n of a) { for (let i = 0; i < n; i++) out.push(v); v ^= 1; } return out; };
const rows = []; const patHit = {}, typeHit = {}; let holdT = 0, tot = 0, pressT = 0, hitsAll = 0, multi = 0;
for (const f of fs.readdirSync(dir)) {
  const r = JSON.parse(fs.readFileSync(dir + "/" + f)); if (!vers.includes(r.ver) || !r.rle) continue;
  const up = {}; (r.up || "").split(",").filter(Boolean).forEach((x) => (up[x] = 1));
  const log = unrle(r.rle), s = C.init(r.seed, { up, zen: r.zen, start: r.sw || r.startWave || 1 });
  let lastLives = s.lives, hits = [];
  for (let i = 0; i < log.length && !s.over; i++) {
    const before = s.shots.filter((x) => !C.TYPES[x.type].harmless && x.r < 200).length;
    C.step(s, !!log[i]);
    if (s.lives < lastLives) { hits.push({ t: i, w: s.wave, before, near: s.shots.filter((x) => !C.TYPES[x.type].harmless && x.r < 150).length }); }
    lastLives = s.lives;
  }
  for (const k in s.ev.pBy) patHit[k] = (patHit[k] || 0) + s.ev.pBy[k]; for (const k in s.ev.hBy) typeHit[k] = (typeHit[k] || 0) + s.ev.hBy[k];
  holdT += s.ev.holdTicks; tot += s.t; pressT += s.ev.presses; hitsAll += s.ev.hits;
  rows.push({ id: f.slice(0, 14), wave: r.wave, ver: r.ver, sw: r.sw || r.startWave || 1, ticks: r.ticks, hits: s.ev.hits, kills: s.ev.kills, absorbed: s.ev.absorbed, near: s.ev.near, far: s.ev.far, pressesPerMin: Math.round(s.ev.presses / (s.t / 3600)), hold: +(s.ev.holdTicks / s.t).toFixed(2), crowdAtHit: hits.map((h) => h.near).join("/") });
}
console.table(rows);
console.log("hits by pattern", patHit); console.log("hits by type", typeHit);
console.log("overall hold ratio", (holdT / tot).toFixed(2), "presses/min", Math.round(pressT / (tot / 3600)), "total hits", hitsAll);
