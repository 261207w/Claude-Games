// Summarise anonymous play data exported from the test artifact's "plays" collection.
// Usage: node tools/analyse.js plays.json   (plays.json = array of play documents)
const fs = require('fs');
const plays = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).map(p => p.data || p);
const n = plays.length; if (!n) { console.log('no plays yet'); process.exit(0); }
const sum = (f) => plays.reduce((a, p) => a + (f(p) || 0), 0);
const tally = (f) => { const t = {}; for (const p of plays) for (const [k, v] of Object.entries(f(p) || {})) t[k] = (t[k] || 0) + v; return Object.entries(t).sort((a, b) => b[1] - a[1]); };
console.log(`${n} play sessions, ${Math.round(sum(p => p.secs) / 60)} minutes total, median ${Math.round(plays.map(p => p.secs).sort((a, b) => a - b)[n >> 1] / 60)} min`);
console.log('versions', tally(p => ({ [p.v]: 1 })));
console.log('touch vs keyboard', tally(p => ({ touch: p.input.touch > p.input.key ? 1 : 0, keyboard: p.input.key >= p.input.touch ? 1 : 0 })));
console.log('starters', tally(p => p.starter ? { [p.starter]: 1 } : {}));
console.log('milestones reached', tally(p => Object.fromEntries(Object.keys(p.milestones || {}).map(k => [k, 1]))));
console.log('where sessions ended', tally(p => ({ [p.lastMap]: 1 })));
console.log('battles', tally(p => p.battles));
console.log('losses by map', tally(p => Object.fromEntries((p.losses || []).map(l => [l[0], 1]))));
console.log('what beat players', tally(p => Object.fromEntries((p.losses || []).map(l => [l[1], 1]))));
console.log('catches', tally(p => p.catches));
console.log('encounters', tally(p => p.enc));
console.log('shell changes', sum(p => p.shellChanges), 'menu use', tally(p => p.menus));
