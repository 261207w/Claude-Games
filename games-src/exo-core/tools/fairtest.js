// how many hits does the perfect bot still take? args: startWave waves seeds [upgrades]
const O = require("./oracle.js"), C = require("../r6/gyre-core.js");
const [sw, nw, ns, ups] = [+process.argv[2] || 1, +process.argv[3] || 3, +process.argv[4] || 4, process.argv[5] || ""];
const up = Object.fromEntries(ups.split(",").filter(Boolean).map((x) => [x, 1]));
let hits = 0, waves = 0, dead = 0;
for (let sd = 1; sd <= ns; sd++) { const r = O.play(sd * 17, { W: 40, depth: 45, init: { up, start: sw, nofair: !!process.env.NOFAIR }, stopWave: sw + nw - 1 }); hits += r.hits.length; waves += Math.max(1, r.s.wave - sw + 1); if (r.s.over) dead++; }
console.log("start", sw, "waves/seed", nw, "hits", hits, "per wave", (hits / waves).toFixed(2), "deaths", dead + "/" + ns);
