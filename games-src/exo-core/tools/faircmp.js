// perfect-bot hits per wave with and without the fairness pass: node tools/faircmp.js startWave seeds nofair(0/1)
const O = require("./oracle.js"); const sw = +process.argv[2], n = +process.argv[3], nf = process.argv[4] === "1"; let h = 0, w = 0, d = 0;
for (let i = 1; i <= n; i++) { const r = O.play(i * 29, { W: 70, depth: 50, init: { start: sw, nofair: nf }, stopWave: sw + 2 }); h += r.hits.length; w += 3; if (r.s.over) d++; }
console.log("start", sw, nf ? "NOFAIR" : "FAIR", "hits", h, "per wave", (h / w).toFixed(2), "deaths", d + "/" + n);
