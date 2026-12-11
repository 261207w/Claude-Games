// Collection: dice styles (bought with pips), stickers (one-off achievements) and daily challenges.
// Everything here is data plus small test functions; main.js feeds it roll results and events.

export const SKINS = [
  { id: 'classic', name: 'Classic', price: 0, sub: 'Uses your dice colour' },
  { id: 'glass', name: 'Resin glass', price: 60, sub: 'See-through, tinted by your dice colour' },
  { id: 'wood', name: 'Oak', price: 90, sub: 'Light, woody knock', snd: 'wood', mass: 0.6 },
  { id: 'glow', name: 'Glow', price: 140, sub: 'Numbers that glow in the dark' },
  { id: 'metal', name: 'Heavy metal', price: 180, sub: 'Twice the weight, rings like steel', snd: 'steel', mass: 2.2 },
  { id: 'galaxy', name: 'Galaxy', price: 240, sub: 'Swirling nebula with gold ink' },
  { id: 'gold', name: 'Solid gold', price: 500, sub: 'For the true dice goblin', snd: 'coin', mass: 2.6 },
];

// r = result of a settle: { d6:[..], d8:[..], d12:[..], d20:[..], all:[..], n } ; ctx = counters + settings
export const STICKERS = [
  { id: 'first', name: 'First rattle', desc: 'Roll for the first time.', pips: 10, ev: 'roll', t: (c) => c.rolls >= 1 },
  { id: 'doubles', name: 'Doubles', desc: 'Two six-sided dice land the same.', pips: 20, t: (c, r) => r.d6.length === 2 && r.d6[0] === r.d6[1] },
  { id: 'seven', name: 'Lucky seven', desc: 'Roll a 7 with two dice.', pips: 20, t: (c, r) => r.d6.length === 2 && r.d6[0] + r.d6[1] === 7 },
  { id: 'snake', name: 'Snake eyes', desc: 'Two dice, both showing 1.', pips: 50, t: (c, r) => r.d6.length === 2 && r.d6[0] === 1 && r.d6[1] === 1 },
  { id: 'boxcars', name: 'Boxcars', desc: 'Two dice, both showing 6.', pips: 50, t: (c, r) => r.d6.length === 2 && r.d6[0] === 6 && r.d6[1] === 6 },
  { id: 'straight', name: 'Straight', desc: '1-2-3-4-5 or 2-3-4-5-6 on five dice.', pips: 80, t: (c, r) => { const s = [...new Set(r.d6)].sort().join(''); return r.d6.length === 5 && (s === '12345' || s === '23456'); } },
  { id: 'five', name: 'Five of a kind', desc: 'Five or more dice, all the same.', pips: 150, t: (c, r) => r.d6.length >= 5 && r.d6.every(v => v === r.d6[0]) },
  { id: 'nat20', name: 'Natural 20', desc: 'Roll a 20 on a d20.', pips: 60, t: (c, r) => r.d20.includes(20) },
  { id: 'nat1', name: 'Critical fail', desc: 'Roll a 1 on a d20. Ouch.', pips: 30, t: (c, r) => r.d20.includes(1) },
  { id: 'fullset', name: 'Adventurer', desc: 'Roll a d6, d8, d12 and d20 together.', pips: 30, t: (c, r) => r.d6.length && r.d8.length && r.d12.length && r.d20.length },
  { id: 'goblin', name: 'Dice goblin', desc: 'Have 12 or more dice in the tray.', pips: 40, ev: 'tray', t: (c) => c.dice >= 12 },
  { id: 'packed', name: 'Packed', desc: 'Fill the tray with 40 things.', pips: 40, ev: 'tray', t: (c) => c.objects >= 40 },
  { id: 'pond', name: 'Duck pond', desc: 'Float a rubber duck.', pips: 25, ev: 'float', t: (c) => c.ducksFloating > 0 },
  { id: 'globe', name: 'Snow globe', desc: 'Turn on glitter and give it a shake.', pips: 25, ev: 'shake', t: (c) => c.glitter && c.liquid },
  { id: 'shaker', name: 'Shaker', desc: 'Shake or flick 30 times.', pips: 30, ev: 'shake', t: (c) => c.shakes >= 30 },
  { id: 'roller', name: 'High roller', desc: 'Roll 100 times.', pips: 60, ev: 'roll', t: (c) => c.rolls >= 100 },
  { id: 'grabby', name: 'Grabby', desc: 'Pick things up 25 times.', pips: 25, ev: 'grab', t: (c) => c.grabs >= 25 },
  { id: 'decor', name: 'Decorator', desc: 'Try five different floors.', pips: 25, ev: 'set', t: (c) => c.floorsTried >= 5 },
  { id: 'deep', name: 'Deep end', desc: 'Make the box 5.5 dice deep.', pips: 15, ev: 'set', t: (c) => c.depth >= 5.5 },
  { id: 'moon', name: 'Moonwalk', desc: 'Roll in Moon gravity.', pips: 15, ev: 'roll', t: (c) => c.grav === 'Moon' },
  { id: 'splash', name: 'Big splash', desc: 'Make 20 splashes.', pips: 25, ev: 'splash', t: (c) => c.splashes >= 20 },
  { id: 'stylist', name: 'Stylist', desc: 'Buy a dice style.', pips: 20, ev: 'buy', t: (c) => c.bought >= 1 },
  { id: 'pig', name: 'Pig champion', desc: 'Beat the Goblin at Pig.', pips: 80, ev: 'pig', t: (c) => (c.pigWins || 0) >= 1 },
  { id: 'hog', name: 'Road hog', desc: 'Bank 25 or more in one Pig turn.', pips: 40, ev: 'pig', t: (c) => (c.pigBest || 0) >= 25 },
  { id: 'yatzy', name: 'Score card', desc: 'Finish a game of Yatzy.', pips: 40, ev: 'yatzy', t: (c) => (c.yzGames || 0) >= 1 },
  { id: 'yatzy200', name: 'Two hundred club', desc: 'Score 200 or more in Yatzy.', pips: 100, ev: 'yatzy', t: (c) => (c.yzBest || 0) >= 200 },
  { id: 'liarcall', name: 'Caught you', desc: "Call Liar on a goblin and be right.", pips: 30, ev: 'liar', t: (c) => (c.lrGoodCalls || 0) >= 1 },
  { id: 'liarwin', name: 'Silver tongue', desc: "Beat both goblins at Liar's Dice.", pips: 120, ev: 'liar', t: (c) => (c.lrWins || 0) >= 1 },
  { id: 'daily', name: 'Daily roller', desc: 'Finish all three of a day\'s challenges.', pips: 50, ev: 'chal', t: (c) => c.dailyDone >= 3 },
];

// Daily challenges: three per day, picked from the date. Each suggests a tray so it's one tap to try.
export const CHALLENGES = [
  { id: 'c7', name: 'Roll a 7', desc: 'Two dice adding up to 7.', tray: { die: 2 }, pips: 30, t: r => r.d6.length === 2 && r.d6[0] + r.d6[1] === 7 },
  { id: 'cdbl', name: 'Doubles', desc: 'Two dice showing the same number.', tray: { die: 2 }, pips: 30, t: r => r.d6.length === 2 && r.d6[0] === r.d6[1] },
  { id: 'c18', name: 'Big total', desc: '15 or more with three dice.', tray: { die: 3 }, pips: 40, t: r => r.d6.length === 3 && r.d6.reduce((a, b) => a + b, 0) >= 15 },
  { id: 'clow', name: 'Low roller', desc: '5 or less with three dice.', tray: { die: 3 }, pips: 40, t: r => r.d6.length === 3 && r.d6.reduce((a, b) => a + b, 0) <= 5 },
  { id: 'ceven', name: 'All even', desc: 'Four dice, every one even.', tray: { die: 4 }, pips: 40, t: r => r.d6.length === 4 && r.d6.every(v => v % 2 === 0) },
  { id: 'codd', name: 'All odd', desc: 'Four dice, every one odd.', tray: { die: 4 }, pips: 40, t: r => r.d6.length === 4 && r.d6.every(v => v % 2 === 1) },
  { id: 'c15', name: 'Hit 15', desc: 'A d20 showing 15 or more.', tray: { d20: 1 }, pips: 30, t: r => r.d20.some(v => v >= 15) },
  { id: 'c3six', name: 'Three sixes', desc: 'Three 6s at once (any number of dice).', tray: { die: 5 }, pips: 50, t: r => r.d6.filter(v => v === 6).length >= 3 },
  { id: 'cmatch', name: 'Matchmaker', desc: 'A d8 and a d12 showing the same number.', tray: { d8: 1, d12: 1 }, pips: 40, t: r => r.d8.some(v => r.d12.includes(v)) },
  { id: 'cnone', name: 'No sixes', desc: 'Six dice and not a single 6.', tray: { die: 6 }, pips: 40, t: r => r.d6.length === 6 && !r.d6.includes(6) },
  { id: 'cexact', name: 'Exactly 10', desc: 'Three dice adding up to exactly 10.', tray: { die: 3 }, pips: 35, t: r => r.d6.length === 3 && r.d6.reduce((a, b) => a + b, 0) === 10 },
  { id: 'cpair', name: 'Two pairs', desc: 'Four dice making two different pairs.', tray: { die: 4 }, pips: 45, t: r => { if (r.d6.length !== 4) return false; const s = [...r.d6].sort(); return s[0] === s[1] && s[2] === s[3] && s[1] !== s[2]; } },
];
export function todaysChallenges(d = new Date()) {
  let seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const pool = [...CHALLENGES], out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
