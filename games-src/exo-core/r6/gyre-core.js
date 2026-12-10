// GYRE core (R6). Pure + deterministic. step(state, held) at 60 Hz. The only input is `held`.
// A warden on a tether circles a core. Hold = reel in (tight, fast, wide arc). Release = pay out (wide, slow, narrow arc).
(function (root) {
  const DT = 1 / 60, LW = 440, LH = 440, CX = 220, CY = 220, TAU = Math.PI * 2;
  const P = {
    CORE: 20, RMIN: 46, RMAX: 150, REEL_IN: 170, PAYOUT: 120, W0: 2.1, RREF: 105, SPINEXP: 1, ARC: 110, LIVES: 3, SPAWN_R: 214,
    V0: 52, VW: 2.8, VW2: 3.2, VMAX: 250, FAR: 128, SPLIT_R: 128, MINE_R: 98, MINE_FUSE: 100, REST: 150,
    N0: 3, NW: 1.1, NW2: 0.8, NMAX: 36, D0: 12, DW: 0.5, DMAX: 22, GATE: 8, BLADE_R: 168, BLADE_W: 11, SENT_R: 92, SENT_ARC: 26, SAT_R: 124, SAT_ARC: 17, ORB_R: 96, ORB_T: 150, FATIGUE: 90, ELNEAR: 95, RATE: 1.1,
  };
  // ---- the skill tree: four lanes, each a path ending in a permanent capstone. Bought with SHARDS (separate from cosmetic coins).
  const UPG = {
    health: [
      { id: "h1", name: "Vitality I", desc: "+1 maximum life", cost: 3 },
      { id: "h2", name: "Plating", desc: "start every run with armour", cost: 5 },
      { id: "h3", name: "Last Chance", desc: "your first fatal hit leaves you on 1 life and blasts everything away", cost: 8 },
      { id: "h4", name: "Vitality II", desc: "+1 maximum life", cost: 18 },
      { id: "h5", name: "Immortal Core", desc: "capstone: regenerate a life every 25 seconds", cost: 30 },
    ],
    defence: [
      { id: "d1", name: "Wide Arc I", desc: "shield 12% longer", cost: 3 },
      { id: "d2", name: "Hardened", desc: "acid, frost and volt wear off twice as fast", cost: 6 },
      { id: "d3", name: "Wide Arc II", desc: "shield another 12% longer", cost: 9 },
      { id: "d4", name: "Thick Shield", desc: "catches shots slightly further off", cost: 20 },
      { id: "d5", name: "Satellites", desc: "two thin shields circle you on their own", cost: 22 },
      { id: "d6", name: "Aegis", desc: "capstone: a third satellite and a permanent ghost shield on the far side", cost: 39 },
    ],
    offence: [
      { id: "o1", name: "Spin I", desc: "spin 10% faster", cost: 3 },
      { id: "o2", name: "Shockwave", desc: "a pulse every 20 s destroys everything close to the core", cost: 7 },
      { id: "o3", name: "Spin II", desc: "spin another 10% faster", cost: 10 },
      { id: "o4", name: "Reactor", desc: "every kill charges the shockwave", cost: 21 },
      { id: "o5", name: "Overdrive", desc: "capstone: +15% spin, faster and wider shockwave", cost: 36 },
      { id: "o6", name: "Tidecaller", desc: "enemies slow down more when heading for your core and speed up more when heading for your shield", cost: 18 },
    ],
    arsenal: [
      { id: "a1", name: "Long Lasting", desc: "powerups last 25% longer", cost: 4 },
      { id: "a2", name: "Lucky Drops", desc: "powerups drop more often", cost: 6 },
      { id: "a3", name: "Sword Master", desc: "the sword powerup lasts twice as long", cost: 9 },
      { id: "a4", name: "Prospector", desc: "+50% shards from every wave", cost: 21 },
      { id: "a5", name: "Arsenal", desc: "capstone: every third wave starts with a free sword and wide shield", cost: 36 },
    ],
    // the CARRIERS lane: some enemies carry something. Bombs blow up enemies near them when you block them, coin carriers pay out, wards give you armour.
    carriers: [
      { id: "m1", name: "Demolition I", desc: "bomb carriers turn up more often (1 in 14 instead of 1 in 20)", cost: 4 },
      { id: "m2", name: "Big Bang", desc: "bomb blasts are half as big again", cost: 8 },
      { id: "m3", name: "Gold Rush", desc: "coin carriers are twice as common and pay double", cost: 10 },
      { id: "m4", name: "Demolition II", desc: "1 in 10 enemies carries a bomb", cost: 18 },
      { id: "m5", name: "Chain Reaction", desc: "capstone: bombs caught in a blast go off too, and every blast is bigger", cost: 30 },
    ],
    // the DROPS lane: which powerups can appear in a run. wide / slow / armour / life start unlocked; the stronger ones are bought here, in order.
    drops: [
      { id: "p1", name: "Twin Shield", desc: "unlocks the Twin Shield powerup", cost: 3 },
      { id: "p2", name: "Nova", desc: "unlocks the Nova powerup", cost: 5 },
      { id: "p3", name: "Magnet + Double", desc: "unlocks the Magnet and Double Points powerups", cost: 8 },
      { id: "p4", name: "Chain", desc: "unlocks the Chain powerup", cost: 11 },
      { id: "p5", name: "Sword", desc: "unlocks the Sword powerup", cost: 15 },
      { id: "p6", name: "Freeze + Sentinel", desc: "capstone: unlocks the Freeze and Sentinel powerups", cost: 22 },
    ],
  };
  function mods(up) {
    const m = { arc: 1, spin: 1, maxLives: P.LIVES, armour0: 0, lastChance: false, regen: 0, resist: 1, tol: 0, aegis: false, sats: 0, sw: false, swCd: 1200, swKill: 0, swR: 105, quick: false, start: 1, windfall: false, pwLong: 1, lucky: false, swordK: 1, shardK: 1, arsenal: false, tide: 0.12, bombP: 0.05, blastR: 46, coinP: 0.04, coinK: 1, chain: false };
    if (up.m1) m.bombP = 0.07; if (up.m4) m.bombP = 0.1; if (up.m2) m.blastR = 69; if (up.m3) { m.coinP = 0.08; m.coinK = 2; } if (up.m5) { m.chain = true; m.blastR += 20; }
    if (up.a1) m.pwLong = 1.25; if (up.a2) m.lucky = true; if (up.a3) m.swordK = 2; if (up.a4) m.shardK = 1.5; if (up.a5) m.arsenal = true;
    if (up.h1) m.maxLives++; if (up.h4) m.maxLives++; if (up.h2) m.armour0 = 1; if (up.h3) m.lastChance = true; if (up.h5) m.regen = 1500;
    if (up.d1) m.arc += 0.12; if (up.d3) m.arc += 0.12; if (up.d2) m.resist = 0.5; if (up.d4) m.tol = 4; if (up.d5) m.sats = 2; if (up.d6) { m.sats = 3; m.aegis = true; }
    if (up.o6) m.tide = 0.24; if (up.o1) m.spin += 0.1; if (up.o3) m.spin += 0.1; if (up.o2) m.sw = true; if (up.o4) m.swKill = 45; if (up.o5) { m.spin += 0.15; m.swCd = 720; m.swR = 135; m.sw = true; }
    m.powers = ["wide", "slow", "armour", "heart", "laser", "buddy"]; const add = (k, ...l) => { if (up[k]) m.powers.push(...l); }; add("p1", "twin"); add("p2", "nova"); add("p3", "magnet", "double"); add("p4", "chain"); add("p5", "sword"); add("p6", "freeze", "sentinel");
    return m;
  }
  const ELEMENTS = ["fire", "acid", "frost", "volt"];
  // the powerups that can drop (aim / reach / gold were cut to keep the screen readable; their code stays so old replays still play)
  const POWERS = ["wide", "slow", "armour", "twin", "nova", "chain", "heart", "sword", "freeze", "magnet", "double", "sentinel", "laser", "buddy"];
  const PDUR = { laser: 360, sentinel: 900, freeze: 200, magnet: 540, double: 600, sword: 480, wide: 900, twin: 750, slow: 420, aim: 720, reach: 720, chain: 600, gold: 900 }; // ticks of *threat time* (they only run while enemies are on screen)
  const COINV = { dart: 1, swift: 1, drifter: 1, splitter: 4, mine: 4, star: 3, bouncer: 4, zigzag: 2, phantom: 3, orbiter: 4, hive: 5, brute: 7, gnat: 1, charger: 4, juggernaut: 12 }, INV = 45, POWV = 105;
  const TYPES = {
    dart:     { size: 7,  speed: 1.0,  pts: 1, shape: "circle" },
    swift:    { size: 5,  speed: 1.8,  pts: 2, shape: "tri" },
    drifter:  { size: 7,  speed: 0.7,  pts: 2, shape: "diamond" },
    splitter: { size: 11, speed: 0.75, pts: 3, shape: "hex" },
    mine:     { size: 9,  speed: 1.0,  pts: 3, shape: "square" },
    star:     { size: 9,  speed: 0.55, pts: 5, harmless: true, shape: "star" },
    // tier two: deeper into the run
    bouncer:  { size: 9,  speed: 0.9,  pts: 4, hp: 2, shape: "plate", kb: 24, kbv: 2.6, rage: 1.35 }, // the first catch bounces it back out, angrier
    zigzag:   { size: 6,  speed: 1.4,  pts: 3, shape: "bolt" },
    phantom:  { size: 8,  speed: 1.0,  pts: 4, shape: "ring" },
    orbiter:  { size: 8,  speed: 1.1,  pts: 5, shape: "orb" },
    hive:     { size: 14, speed: 0.6,  pts: 6, shape: "cluster" },
    gnat:     { size: 4,  speed: 1.25, pts: 1, shape: "circle" },
    charger:  { size: 9,  speed: 0.55, pts: 5, shape: "wedge" },
    juggernaut: { size: 19, speed: 0.42, pts: 14, hp: 5, shape: "slab", kb: 8, kbv: 1.4, rage: 1.1 },
    brute:    { size: 15, speed: 0.5,  pts: 8, hp: 3, shape: "slab", kb: 12, kbv: 1.8, rage: 1.15 },
    wide: { size: 10, speed: 1, pts: 0, harmless: true, power: "wide" },
    twin: { size: 10, speed: 1, pts: 0, harmless: true, power: "twin" },
    slow: { size: 10, speed: 1, pts: 0, harmless: true, power: "slow" },
    nova: { size: 10, speed: 1, pts: 0, harmless: true, power: "nova" },
    armour: { size: 10, speed: 1, pts: 0, harmless: true, power: "armour" },
    aim: { size: 10, speed: 1, pts: 0, harmless: true, power: "aim" },
    reach: { size: 10, speed: 1, pts: 0, harmless: true, power: "reach" },
    chain: { size: 10, speed: 1, pts: 0, harmless: true, power: "chain" },
    gold: { size: 10, speed: 1, pts: 0, harmless: true, power: "gold" },
    heart: { size: 10, speed: 1, pts: 0, harmless: true, power: "heart" },
    sword: { size: 10, speed: 1, pts: 0, harmless: true, power: "sword" },
    sentinel: { size: 10, speed: 1, pts: 0, harmless: true, power: "sentinel" },
    laser: { size: 10, speed: 1, pts: 0, harmless: true, power: "laser" },
    buddy: { size: 10, speed: 1, pts: 0, harmless: true, power: "buddy" },
    freeze: { size: 10, speed: 1, pts: 0, harmless: true, power: "freeze" },
    magnet: { size: 10, speed: 1, pts: 0, harmless: true, power: "magnet" },
    double: { size: 10, speed: 1, pts: 0, harmless: true, power: "double" },
  };
  function rnd(s) { s.rng = (s.rng + 0x6d2b79f5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };

  function init(seed, opts) {
    const up = (opts && opts.up) || {}, mod = mods(up);
    const s = { sa: 0, sent: { out: false, a: 0, calm: 0 }, seed, zen: !!(opts && opts.zen), up, mod, maxLives: mod.maxLives, shards: 0, acid: 0, frost: 0, volt: 0, swCd: mod.swCd, lc: false, regenT: 0, arcK: 1, rng: (seed * 2654435761) | 0, t: 0, th: 0, r: 100, prev: false, shots: [], sched: [], lives: mod.maxLives, score: 0, combo: 0, over: false, nospawn: false, fxOn: false, fx: [],
      pw: { laser: 0, sentinel: 0, freeze: 0, magnet: 0, double: 0, sword: 0, wide: 0, twin: 0, slow: 0, aim: 0, reach: 0, chain: 0, gold: 0 }, pwIdx: 0, bag: [], armour: mod.armour0, inv: 0, coins: 0, aim: null, threat: false, wave: 0, waveHits: 0, waveStart: 0, rest: 60, deathBy: null,
      ev: { shocks: 0, bounces: 0, presses: 0, kills: 0, hits: 0, near: 0, far: 0, holdTicks: 0, heals: 0, pw: 0, flaw: 0, armourHits: 0, absorbed: 0, kBy: {}, hBy: {}, pBy: {} } };
    s.wave = Math.max(mod.start, (opts && opts.start) || 1) - 1; s.startWave = s.wave + 1; s.nofair = !!(opts && opts.nofair); if (opts && opts.coop) { s.coop = true; s.th2 = Math.PI; s.r2 = 100; s.prev2 = false; } if (opts && opts.vs) { s.vs = true; s.outbox = []; s.dens = opts.density || 0.45; } s.shardFrom = (opts && opts.shardFrom) || 0; // checkpoint runs only earn shards for waves beyond the old best
    return s;
  }
  function fx(s, e) { if (s.fxOn) s.fx.push(e); }

  // ---------------- wave director ----------------
  // new enemy types arrive on a slow, fixed schedule (one every ~2 waves) so the player only ever has to learn one new thing at a time
  const INTRO = { swift: 3, star: 4, drifter: 5, splitter: 6, mine: 8, bouncer: 10, zigzag: 12, phantom: 14, orbiter: 15, charger: 16, brute: 17, juggernaut: 19 };
  function mix(w) {
    const m = { dart: w > 10 ? Math.max(4, 10 - (w - 10) * 0.6) : 10 };
    for (const k in INTRO) if (w >= INTRO[k]) m[k] = k === "star" ? 1.1 : k === "juggernaut" || k === "brute" ? 0.9 + 0.25 * (w - INTRO[k]) : 1.6 + 0.3 * (w - INTRO[k]);
    return m;
  }
  function pick(s, m, only) {
    let tot = 0; const ks = Object.keys(m).filter((k) => !only || only.includes(k)); for (const k of ks) tot += m[k];
    let x = rnd(s) * tot; for (const k of ks) { x -= m[k]; if (x <= 0) return k; } return ks[0];
  }
  function patterns(w) { const p = ["stream"]; if (w >= 2) p.push("fan"); if (w >= 4) p.push("spiral"); if (w >= 7) p.push("halfring"); return p; }
  function makePattern(s, name, n, w, m) {
    const out = []; const base = rnd(s) * TAU; const dir = rnd(s) < 0.5 ? 1 : -1;
    if (name === "stream") for (let i = 0; i < n; i++) out.push({ dt: i * 0.95 + rnd(s) * 0.3, a: rnd(s) * TAU, type: pick(s, m) });
    else if (name === "fan") { const k = Math.min(n, 5); for (let i = 0; i < k; i++) out.push({ dt: i * 0.14, a: base + (i - (k - 1) / 2) * 0.3, type: i === Math.floor(k / 2) ? pick(s, m) : "dart" }); }
    else if (name === "pincer") { const ty = pick(s, m, ["dart", "swift", "drifter"]); for (let i = 0; i < n; i++) out.push({ dt: Math.floor(i / 2) * 0.55, a: base + (i % 2) * Math.PI + (i >> 1) * 0.15, type: ty }); }
    else if (name === "spiral") { const ty = pick(s, m, ["dart", "swift"]); for (let i = 0; i < n; i++) out.push({ dt: i * 0.4, a: base + dir * i * 0.5, type: ty }); }
    else if (name === "halfring") { const k = 5; for (let i = 0; i < k; i++) out.push({ dt: i * 0.05, a: base + (i - 2) * 0.62, type: "dart" }); }
    return out;
  }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nextPower(s) {
    for (let k = 0; k < 14; k++) {
      if (!s.bag.length) { s.bag = s.pwIdx === 0 ? s.mod.powers.slice() : shuffle(s, s.mod.powers.slice()); s.pwIdx++; }
      const ty = s.bag.shift();
      if ((ty === "heart" && s.lives >= s.maxLives) || (ty === "armour" && s.armour >= 2)) { s.bag.push(ty); continue; }
      return ty;
    }
    return "nova";
  }

  // ---------------- fairness pass ----------------
  // The shield only ever turns one way, and at a limited speed. So a set of spawns can be genuinely impossible (two shots on opposite sides arriving together).
  // After a wave is laid out we walk its blockable shots in arrival order and track the angles the shield could possibly be at (the "reach"). A shot that
  // could not be reached is first delayed a little (so patterns keep their shape but roll through), and rotated only if delaying is not enough.
  const FAIR_TYPES = { dart: 1, swift: 1, splitter: 1, charger: 1, zigzag: 1, phantom: 1, drifter: 1 };
  function fairen(s, list, w) {
    const v0 = baseSpeed(w), h0 = 0.42 * s.mod.arc * (s.pw.wide > 0 ? 1.3 : 1), wmin = 1.8 * s.mod.spin, wmax = 2.9 * s.mod.spin, h = h0;
    // drifters curve sideways as they fall, so their drift is fixed here (not at spawn) and their arrival angle is predicted; splitters arrive as three darts, so they get a narrower window
    for (const e of list) if (e.type === "drifter" && e.drift === undefined) e.drift = (rnd(s) < 0.5 ? -1 : 1) * (0.55 + rnd(s) * 0.4);
    const q = list.filter((e) => FAIR_TYPES[e.type]).map((e) => { const v = v0 * TYPES[e.type].speed, off = e.type === "drifter" ? e.drift * (64 / v + 0.85 * (50 / v)) : 0; return { e, off, hw: e.type === "splitter" ? Math.max(0.1, h - 0.3) : h, ta: e.at + ((P.SPAWN_R - 100) / v) * 60, d: 0 }; }).sort((a, b) => a.ta - b.ta);
    let reach = null, tPrev = 0;
    while (q.length) {
      const it = q.shift(), a = it.e.a + it.off, h = it.hw; let lo, hi, ok = false, r0 = 0, r1 = 0;
      if (!reach) { lo = a - h; hi = a + h; ok = true; }
      else {
        const dt = (it.ta - tPrev) / 60; r0 = reach.lo + wmin * dt; r1 = reach.hi + wmax * dt;
        if (r1 - r0 >= TAU - 2 * h) { lo = a - h; hi = a + h; ok = true; }
        else for (let k = -4; k <= 12 && !ok; k++) { const c = a + k * TAU; lo = Math.max(r0, c - h); hi = Math.min(r1, c + h); if (lo <= hi) ok = true; }
      }
      if (!ok) {
        if (it.d < 96) { it.d += 6; it.ta += 6; it.e.at += 6; let i = 0; while (i < q.length && q[i].ta <= it.ta) i++; q.splice(i, 0, it); continue; }
        const mid = (r0 + r1) / 2; it.e.a = (((mid - it.off) % TAU) + TAU) % TAU; lo = Math.max(r0, mid - h); hi = Math.min(r1, mid + h);
      }
      reach = { lo, hi }; tPrev = it.ta;
    }
  }
  function startWave(s) {
    s.wave++; s.waveHits = 0; s.waveStart = s.t;
    if (s.mod.arsenal && s.wave % 3 === 0) { s.pw.sword = 360; s.pw.wide = 360; fx(s, { k: "power", p: "sword", a: 0, r: 0 }); }
    const w = s.wave, m = mix(w), q = s.mod.quick && w <= 8 ? 0.75 : 1, total = s.dens ? Math.max(2, Math.round(Math.min(P.NMAX, P.N0 + P.NW * w + P.NW2 * Math.max(0, w - P.GATE)) * s.dens)) : Math.min(P.NMAX, Math.round(P.N0 + P.NW * w + P.NW2 * Math.max(0, w - P.GATE)));
    // arrivals are capped at about RATE per second: later waves get longer instead of denser (waves 14-16 used to be a wall even for a perfect bot)
    const dur = Math.max(Math.min(P.DMAX, P.D0 + P.DW * w), total / P.RATE), pats = patterns(w);
    let left = total, cursor = 0; const list = [];
    while (left > 0) {
      const name = pats[Math.floor(rnd(s) * pats.length)];
      const n = name === "fan" ? Math.min(left, 5) : name === "halfring" ? 5 : Math.min(left, 3 + Math.floor(rnd(s) * 5));
      const pat = makePattern(s, name, n, w, m);
      for (const e of pat) list.push({ at: s.t + 60 + Math.round((cursor + e.dt) * 60 * q), a: e.a, type: e.type, pat: name });
      left -= pat.length; cursor += pat.length >= 5 ? 1.6 + rnd(s) * 1.2 : 1.0 + rnd(s) * 0.8;
      if (cursor > dur) cursor = dur;
    }
    // teaching moment: the first wave a type is available guarantees two of it, spaced out, with nothing else asked of you at that moment
    const prev = mix(w - 1 < 1 ? 0 : w - 1), now = mix(w);
    for (const ty of Object.keys(now)) if (!(ty in prev) && ty !== 'dart') for (let k = 0; k < 2; k++) list.push({ at: s.t + 60 + Math.round((2.5 + k * 3.5 + rnd(s)) * 60), a: rnd(s) * TAU, type: ty, pat: 'intro' });
    // elemental variants arrive one at a time (waves 11, 13, 15, 17), two each
    if (w >= 11 && w <= 17 && w % 2 === 1) for (let k = 0; k < 2; k++) list.push({ at: s.t + 60 + Math.round((3 + k * 4 + rnd(s)) * 60), a: rnd(s) * TAU, type: "dart", el: ELEMENTS[(w - 11) / 2], pat: "intro" });
    // powerups: one every wave from wave 2 (more later), dropped INTO the wave so they never arrive in dead air
    if (w >= 2) { const n = 1 + (s.mod.windfall ? 1 : 0) + (s.mod.lucky && rnd(s) < 0.4 ? 1 : 0); for (let k = 0; k < n; k++) list.push({ at: s.t + 60 + Math.round((1.8 + rnd(s) * Math.max(2, dur - 4) + k * 2.5) * 60), a: rnd(s) * TAU, type: nextPower(s), pat: "power" }); }
    if (!s.nofair) fairen(s, list, w); list.sort((a, b) => a.at - b.at); s.sched = list; s.lastAt = list.length ? list[list.length - 1].at : s.t;
    fx(s, { k: "wave", w });
  }
  const baseSpeed = (w) => Math.min(P.VMAX, P.V0 + P.VW * (w - 1) + (P.VW2 - P.VW) * Math.max(0, w - P.GATE));
  function hash01(a, b) { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b | 0, 0xc2b2ae35); h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function spawnShot(s, e) {
    const T = TYPES[e.type], v = baseSpeed(s.wave) * T.speed;
    const sh = { type: e.type, a: e.a, r: P.SPAWN_R, v: T.power ? POWV : v, t0: s.t, size: T.size, pat: e.pat, hp: T.hp || 1 };
    let el = e.el; if (!el && s.wave >= 12 && !T.power && !T.harmless && rnd(s) < Math.min(0.3, 0.04 * (s.wave - 11))) el = ELEMENTS[Math.floor(rnd(s) * Math.min(4, Math.floor((s.wave - 11) / 2) + 1))]; if (el) { sh.el = el; if (el === "fire") sh.v *= 1.3; }
    if (!T.power && !T.harmless && !s.vs && e.pat !== "sent") { const q = hash01(s.seed, s.mc = (s.mc || 0) + 1), m = s.mod; if (s.wave >= 2 && q < m.bombP) sh.cr = "bomb"; else if (q >= 0.5 && q < 0.5 + m.coinP) sh.cr = "coin"; else if (s.wave >= 4 && q >= 0.9 && q < 0.915) sh.cr = "ward"; }
    if (e.type === "orbiter") { sh.orb = 0; sh.dir = rnd(s) < 0.5 ? -1 : 1; sh.phase = 0; }
    if (e.type === "drifter") sh.drift = e.drift !== undefined ? e.drift : (rnd(s) < 0.5 ? -1 : 1) * (0.55 + rnd(s) * 0.4);
    s.shots.push(sh);
  }

  // ---------------- step ----------------
  function blastAll(s, rad) { for (const o of s.shots) if (!TYPES[o.type].harmless && o.r <= rad && !o.dead) o.dead = true; }
  function hitCore(s, sh) {
    if (s.inv > 0) { s.ev.absorbed++; fx(s, { k: "fizzle", a: sh.a }); return; }
    s.inv = INV;
    if (s.armour > 0) { s.armour--; s.ev.armourHits++; fx(s, { k: "armour", left: s.armour, a: sh.a }); return; }
    if (s.buddy > 0) { s.buddy--; fx(s, { k: "buddy", left: s.buddy }); }
    s.lives -= 1; if (s.zen && s.lives < 1) s.lives = 1; s.combo = 0; s.waveHits++; s.ev.hits++; s.ev.hBy[sh.type] = (s.ev.hBy[sh.type] || 0) + 1; const pk = sh.pat || 'split'; s.ev.pBy[pk] = (s.ev.pBy[pk] || 0) + 1;
    fx(s, { k: "hit", a: sh.a, type: sh.type, el: sh.el });
    if (s.lives <= 0) {
      if (s.mod.lastChance && !s.lc) { s.lc = true; s.lives = 1; s.inv = 150; blastAll(s, 999); fx(s, { k: "lastchance" }); return; }
      s.lives = 0; s.over = true; s.deathBy = sh.type; fx(s, { k: "dead" });
    }
  }
  const sdiff = (x) => ((x % TAU) + TAU + Math.PI) % TAU - Math.PI;
  // Shields the player does not steer: the sentinel powerup (deploys under pressure, hunts the nearest threat) and the orbiting satellites (skill tree).
  function sideCatch(s, sh) {
    if (s.sent.out && s.pw.sentinel > 0 && Math.abs(sh.r - P.SENT_R) <= sh.size + 3 && angDiff(sh.a, s.sent.a) <= (P.SENT_ARC / 2 + sh.size) / P.SENT_R) return true;
    const n = (s.holdRun || 0) > P.FATIGUE ? 0 : s.mod.sats; for (let i = 0; i < n; i++) if (Math.abs(sh.r - P.SAT_R) <= sh.size + 3 && angDiff(sh.a, s.sa + (i * TAU) / n) <= (P.SAT_ARC / 2 + sh.size) / P.SAT_R) return true;
    return false;
  }
  function kill(s, sh, far) {
    if (s.vs && sh.pat !== "sent" && !TYPES[sh.type].harmless && !TYPES[sh.type].power) s.outbox.push({ type: sh.type, el: sh.el, a: sh.a, r: sh.r }); // versus: a defeated enemy is sent to the other player
    s.combo++; const mult = 1 + Math.min(4, Math.floor(s.combo / 6)); s.mmax = Math.max(s.mmax || 1, mult);
    const pts = (TYPES[sh.type].pts * mult + (far ? 1 : 0)) * (s.pw.double > 0 ? 2 : 1);
    const cn = Math.ceil((COINV[sh.type] || 1) * (s.pw.gold > 0 ? 2 : 1) * (s.mod.windfall ? 1.25 : 1)); s.coins += cn; if (s.mod.swKill) s.swCd -= s.mod.swKill; s.score += pts + (sh.el ? 2 : 0); s.ev.kills++; s.ev.kBy[sh.type] = (s.ev.kBy[sh.type] || 0) + 1; if (far) s.ev.far++;
    fx(s, { k: "kill", type: sh.type, a: sh.a, r: sh.r, pts, combo: s.combo, mult, far, coins: cn });
    if (sh.cr) carrierPop(s, sh);
  }
  function carrierPop(s, sh) {
    s.ev.cr = (s.ev.cr || 0) + 1;
    if (sh.cr === "coin") { const c = 5 * s.mod.coinK; s.coins += c; fx(s, { k: "cpay", a: sh.a, r: sh.r, coins: c }); }
    else if (sh.cr === "ward") { s.armour = Math.min(2, s.armour + 1); fx(s, { k: "ward", a: sh.a, r: sh.r }); }
    else if (sh.cr === "bomb" && (!sh.byBlast || s.mod.chain)) { const x0 = Math.cos(sh.a) * sh.r, y0 = Math.sin(sh.a) * sh.r, R = s.mod.blastR; let n = 0;
      for (const o of s.shots) { if (o.dead || TYPES[o.type].harmless || TYPES[o.type].power || o === sh) continue; if (Math.hypot(Math.cos(o.a) * o.r - x0, Math.sin(o.a) * o.r - y0) <= R + o.size) { o.dead = true; o.byBlast = true; n++; } }
      s.ev.blast = (s.ev.blast || 0) + n; fx(s, { k: "bomb", a: sh.a, r: sh.r, R, n }); }
  }
  function collect(s, sh) {
    const k = TYPES[sh.type].power; s.ev.pw++; fx(s, { k: "power", p: k, a: sh.a, r: sh.r });
    if (k === "nova") { for (const o of s.shots) if (!TYPES[o.type].harmless) o.dead = true; fx(s, { k: "nova" }); }
    else if (k === "armour") s.armour = 2;
    else if (k === "heart") { if (s.lives < s.maxLives) { s.lives++; s.ev.heals++; } fx(s, { k: "heal" }); }
    else if (k === "buddy") s.buddy = 2; // a half-size ghost shield opposite yours; no timer, shrinks on your next hit and goes on the one after
    else if (k === "laser") { s.pw.laser = Math.round(PDUR.laser * s.mod.pwLong); if (!(s.lzv)) { s.lz = s.th + Math.PI; s.lzv = 0.03; } }
    else s.pw[k] = Math.round(PDUR[k] * (s.mod.windfall ? 1.4 : 1) * s.mod.pwLong * (k === "sword" ? s.mod.swordK : 1));
    // a twin shield earns a both-sides assault, because that is what it is for
    if (k === "twin" && s.wave >= 2) { const b = rnd(s) * TAU, ty = s.wave >= 5 ? "swift" : "dart"; for (let i = 0; i < 4; i++) s.sched.push({ at: s.t + 90 + (i >> 1) * 36, a: b + (i % 2) * Math.PI + (i >> 1) * 0.15, type: ty, pat: "pincer" }); s.sched.sort((x, y) => x.at - y.at); s.lastAt = Math.max(s.lastAt, s.sched[s.sched.length - 1].at); }
  }
  function step(s, held, held2) {
    if (s.over) return;
    s.t++;
    if (held && !s.prev) s.ev.presses++;
    if (held) s.ev.holdTicks++;
    s.prev = held;
    // fatigue: holding the button for more than FATIGUE ticks switches off the satellites and the Aegis ghost shield until you let go (stops hold-forever beating real play)
    s.holdRun = held ? (s.holdRun || 0) + 1 : 0;
    if (s.volt > 0) s.volt--; else s.r = Math.max(P.RMIN, Math.min(P.RMAX, s.r + (held ? -P.REEL_IN : P.PAYOUT) * DT));
    if (s.acid > 0) s.acid--; if (s.frost > 0) s.frost--;
    s.arcK = (s.pw.wide > 0 ? 1.6 : 1) * s.mod.arc * (s.acid > 0 ? 0.7 : 1) * (s.coop ? 0.85 : 1);
    if (s.coop) { s.prev2 = !!held2; s.r2 = Math.max(P.RMIN, Math.min(P.RMAX, s.r2 + (held2 ? -P.REEL_IN : P.PAYOUT) * DT)); s.th2 = (s.th2 - s.mod.spin * (s.frost > 0 ? 0.5 : 1) * P.W0 * Math.pow(P.RREF / s.r2, P.SPINEXP) * DT + TAU) % TAU; }
    if (s.inv > 0) s.inv--;
    s.threat = false; for (const x of s.shots) if (!TYPES[x.type].harmless) { s.threat = true; break; }
    if (s.threat) for (const k in s.pw) if (s.pw[k] > 0) s.pw[k]--;
    // laser: a beam from the core that sweeps on its own, drifting and now and then changing direction; it destroys whatever it touches
    if (s.pw.laser > 0) { const q = hash01(s.seed ^ 0x51ed, s.t); s.lzv = (s.lzv || 0.03) + (q - 0.5) * 0.004; if (q < 0.006) s.lzv = -s.lzv; s.lzv = Math.max(-0.05, Math.min(0.05, Math.abs(s.lzv) < 0.018 ? Math.sign(s.lzv || 1) * 0.018 : s.lzv)); s.lz = (s.lz || 0) + s.lzv;
      for (const o of s.shots) { if (o.dead || TYPES[o.type].harmless || TYPES[o.type].power || o.r < P.CORE + 4) continue; if (angDiff(o.a, s.lz) <= 0.05 + o.size / Math.max(o.r, 20)) { o.dead = true; s.ev.laser = (s.ev.laser || 0) + 1; fx(s, { k: "zap", a: o.a, r: o.r }); } } }
    else s.lzv = 0;
    // aim assist: nudge the spin so the shield arrives where the most urgent shot will be (slow if it would overshoot, speed up if it would undershoot)
    let spinK = 1; s.aim = null;
    if (s.pw.aim > 0) {
      let best = null, bt = 1.6; const sk = s.pw.slow > 0 ? 0.5 : 1;
      for (const sh of s.shots) { if (TYPES[sh.type].harmless || sh.type === "mine") continue; const tt = (sh.r - s.r) / (sh.v * sk); if (tt > 0.05 && tt < bt) { bt = tt; best = sh; } }
      if (best) { const w0 = P.W0 * P.RREF / s.r, e = ((((best.a - (s.th + w0 * bt)) % TAU) + TAU + Math.PI) % TAU) - Math.PI; if (Math.abs(e) < 1.5) spinK = 1 + Math.max(-0.5, Math.min(0.7, e * 0.9)); s.aim = { a: best.a, r: best.r, k: spinK }; }
    }
    s.th = (s.th + spinK * s.mod.spin * (s.pw.sword > 0 ? 1.7 : 1) * (s.frost > 0 ? 0.5 : 1) * P.W0 * Math.pow(P.RREF / s.r, P.SPINEXP) * DT) % TAU;

    // sentinel: comes out once three or more threats are inside the ring, then slides to the nearest one; folds away when the pressure drops
    s.sa += 1.4 * DT;
    if (s.pw.sentinel > 0) {
      let n = 0, near = null; for (const o of s.shots) if (!TYPES[o.type].harmless && !o.dead && o.r < 175) { n++; if (!near || o.r < near.r) near = o; }
      if (!s.sent.out && n >= 3) { s.sent.out = true; s.sent.a = s.th + Math.PI; s.sent.calm = 0; fx(s, { k: "sentinel" }); }
      if (s.sent.out) { if (n <= 1) { if (++s.sent.calm > 90) s.sent.out = false; } else s.sent.calm = 0; if (near) { const dd = sdiff(near.a - s.sent.a), st = 6.5 * DT; s.sent.a += Math.abs(dd) < st ? dd : Math.sign(dd) * st; } }
    } else s.sent.out = false;
    // shockwave (upgrade) and regeneration (capstone)
    if (s.mod.sw && s.threat) { s.swCd--; if (s.swCd <= 0) { let any = false; for (const o of s.shots) if (!TYPES[o.type].harmless && o.r <= s.mod.swR) { any = true; break; } if (any) { blastAll(s, s.mod.swR); s.swCd = s.mod.swCd; s.ev.shocks++; fx(s, { k: "shock", rad: s.mod.swR }); } else s.swCd = 0; } }
    if ((s.mod.regen || s.zen) && !s.rest && s.lives < s.maxLives) { if (++s.regenT >= (s.zen ? 600 : s.mod.regen)) { s.regenT = 0; s.lives++; s.ev.heals++; fx(s, { k: "heal" }); } }
    if (!s.nospawn) {
      if (s.wave === 0 || (s.sched.length === 0 && s.rest && s.t >= s.rest)) { if (s.wave === 0 ? s.t >= s.rest : true) { s.rest = 0; startWave(s); } }
      if (s.fxOn) for (let i = 0; i < s.sched.length && i < 10; i++) { const e = s.sched[i]; if (!e.w && e.type === 'swift' && s.t >= e.at - Math.min(66, 36 + 3 * Math.max(0, s.wave - 6))) { e.w = 1; fx(s, { k: 'warn', a: e.a }); } }
      while (s.sched.length && s.t >= s.sched[0].at) spawnShot(s, s.sched.shift());
      if (s.wave > 0 && !s.rest && s.sched.length === 0 && (s.shots.length === 0 || s.t > s.lastAt + 480)) {
        // wave cleared: flawless waves heal one life; breather before the next
        if (s.wave % 3 === 0 && s.wave > s.shardFrom) s.shards += Math.round((1 + Math.floor(s.wave / 6) + (s.waveHits === 0 ? 1 : 0)) * s.mod.shardK); // shards are rare: only every third wave
        if (s.waveHits === 0 && s.lives < s.maxLives) { s.lives++; s.ev.heals++; fx(s, { k: "heal" }); }
        if (s.waveHits === 0) s.ev.flaw++; s.coins += s.waveHits === 0 ? 5 : 2; s.score += s.wave * (s.waveHits === 0 ? 5 : 2); fx(s, { k: "clear", w: s.wave, flawless: s.waveHits === 0, coins: s.waveHits === 0 ? 5 : 2 });
        s.rest = s.t + (s.mod.quick && s.wave <= 8 ? 90 : P.REST);
      }
    }

    for (let i = s.shots.length - 1; i >= 0; i--) {
      const sh = s.shots[i], T = TYPES[sh.type];
      if (sh.dead) { s.shots.splice(i, 1); kill(s, sh, false); continue; }
      const sk = T.harmless ? 1 : s.pw.freeze > 0 ? 0.1 : s.pw.slow > 0 ? 0.5 : 1; if (sh.cool > 0) sh.cool--;
      // tide: shots about to be blocked speed up a little, shots about to land on the core slow down a little (twice as much with Tidecaller)
      if (!T.harmless && !T.power && sh.type !== "mine" && sh.r > s.r + 24 && sh.r < 300) { const hf = (P.ARC * s.arcK / 2 + sh.size) / Math.max(s.r, 1) * 1.1; let blk = angDiff(sh.a, s.th) <= hf; if (!blk && s.coop) blk = angDiff(sh.a, s.th2) <= (P.ARC * s.arcK / 2 + sh.size) / Math.max(s.r2, 1) * 1.1; const tg = blk ? 1 + s.mod.tide : 1 - s.mod.tide * 0.75, cur = sh.tf || 1; sh.tf = cur + (tg - cur) * 0.08; } else if (sh.tf) sh.tf += (1 - sh.tf) * 0.2;
      if (sh.type === "charger") sh.v *= 1.009;
      // movement
      if (sh.type === "mine") {
        if (sh.r > P.MINE_R) { sh.r -= sh.v * DT; if (sh.r <= P.MINE_R) { sh.r = P.MINE_R; sh.armed = s.t; fx(s, { k: "armed", a: sh.a }); } }
        else if (sh.armed && (s.t - sh.armed) % 20 === 0 && s.t > sh.armed) { fx(s, { k: 'tick' }); }
        if (sh.r <= P.MINE_R && s.t - sh.armed >= P.MINE_FUSE) { s.shots.splice(i, 1); fx(s, { k: "boom", a: sh.a, r: sh.r }); hitCore(s, sh); if (s.over) return; continue; }
      } else if (sh.kb > 0) { sh.kb--; sh.r = Math.min(P.SPAWN_R, sh.r + sh.v * T.kbv * DT * sk); if (sh.kb === 0) sh.v *= T.rage; }
      else if (sh.type === "orbiter") {
        if (sh.phase === 0) { sh.r -= sh.v * DT * sk * (sh.tf || 1); if (sh.r <= P.ORB_R) { sh.r = P.ORB_R; sh.phase = 1; sh.orb = P.ORB_T; } }
        else if (sh.phase === 1) { sh.a += sh.dir * 1.5 * DT * sk; if (--sh.orb <= 0) { sh.phase = 2; sh.v *= 1.8; fx(s, { k: "dive", a: sh.a, r: sh.r }); } }
        else sh.r -= sh.v * DT * sk * (sh.tf || 1);
      } else {
        sh.r -= sh.v * DT * sk * (sh.tf || 1); if (sh.drift) sh.a += sh.drift * DT * sk * (0.5 + 0.5 * Math.min(1, sh.r / 150));
        if (sh.type === "zigzag") sh.a += Math.cos((s.t - sh.t0) * 0.09) * 0.0252 * sk;
        // magnet: anything near the shield is dragged along the ring toward it, and anything that slipped inside the ring is pulled back out onto it, so it can't sneak past to the core
        sh.mag = 0; if (s.pw.magnet > 0 && !s.mp && sh.r > P.CORE + 8 && sh.r < s.r + 70) { const dd = ((sh.a - s.th) % TAU + TAU * 1.5) % TAU - Math.PI; if (Math.abs(dd) < 1.0) { sh.mag = 1; sh.a -= Math.sign(dd) * Math.min(Math.abs(dd), 0.035 * sk); if (sh.r < s.r) sh.r = Math.min(s.r, sh.r + 2.6 * sk); } }
      }
      // splitter and hive break apart once they are close enough
      if (sh.type === "splitter" && sh.r <= P.SPLIT_R) {
        s.shots.splice(i, 1); fx(s, { k: "split", a: sh.a, r: sh.r });
        for (const da of [-0.34, 0, 0.34]) s.shots.push({ type: "dart", a: sh.a + da, r: sh.r, v: baseSpeed(Math.max(1, s.wave)) * 1.15, t0: s.t, size: 6, pat: 'split', hp: 1, el: sh.el });
        continue;
      }
      if (sh.type === "hive" && sh.r <= P.SPLIT_R + 14) {
        s.shots.splice(i, 1); fx(s, { k: "split", a: sh.a, r: sh.r, big: 1 });
        for (const da of [-0.5, -0.25, 0, 0.25, 0.5]) s.shots.push({ type: "dart", a: sh.a + da, r: sh.r, v: baseSpeed(Math.max(1, s.wave)) * 1.1, t0: s.t, size: 6, pat: 'split', hp: 1, el: sh.el });
        continue;
      }
      // the shield: overlap in radius AND within the arc's half-width. Phantoms slip through while faded.
      const solid = sh.type !== "phantom" || ((s.t - sh.t0) % 130) < 75; sh.ghost = !solid;
      const blade = s.pw.sword > 0, inBand = blade ? (sh.r <= P.BLADE_R && sh.r >= P.CORE + 4) : Math.abs(sh.r - s.r) <= sh.size + 3 + s.mod.tol + (s.pw.reach > 0 ? 12 : 0) + (s.pw.magnet > 0 ? 12 : 0) + (sh.r < s.r && !s.holdRun ? 6 : 0);
      let ok = false, half = 0, d = 9;
      if (!(sh.cool > 0) && solid && inBand) {
        // sword: the shield becomes a straight blade from the core out to BLADE_R, so the radius no longer matters, only the angle
        if (blade) { d = angDiff(sh.a, s.th); half = Math.asin(Math.min(1, (P.BLADE_W * s.arcK + sh.size) / Math.max(sh.r, 20))); if (Math.abs(sh.r - s.r) <= sh.size + 3 + s.mod.tol) half = Math.max(half, (P.ARC * s.arcK * 0.4 / 2 + sh.size) / Math.max(s.r, 1)); /* small guard shield on the blade */ ok = d <= half; }
        else { half = (P.ARC * s.arcK * (s.pw.magnet > 0 ? 1.55 : 1) / 2 + sh.size) / Math.max(s.r, 1); d = angDiff(sh.a, s.th); ok = d <= half; }
        if (!ok && s.pw.twin > 0) { const d1 = angDiff(sh.a, s.th + Math.PI); if (d1 <= half) { ok = true; d = d1; } }
        if (!ok && s.buddy > 0 && !blade) { const d1 = angDiff(sh.a, s.th + Math.PI); if (d1 <= (P.ARC * s.arcK * (s.buddy > 1 ? 0.5 : 0.25) / 2 + sh.size) / Math.max(s.r, 1)) { ok = true; d = d1; } }
        if (!ok && s.mod.aegis && (s.holdRun || 0) <= P.FATIGUE && angDiff(sh.a, s.th + Math.PI) <= (P.ARC * s.arcK * 0.25 + sh.size) / s.r) ok = true;
      }
      if (!ok && s.coop && !(sh.cool > 0) && solid && Math.abs(sh.r - s.r2) <= sh.size + 3 + s.mod.tol + (s.pw.reach > 0 ? 12 : 0) + (s.pw.magnet > 0 ? 12 : 0)) { const h2 = (P.ARC * s.arcK * (s.pw.magnet > 0 ? 1.55 : 1) / 2 + sh.size) / Math.max(s.r2, 1), d2 = angDiff(sh.a, s.th2); if (d2 <= h2) { ok = true; half = h2; d = d2; } }
      if (!ok && !T.harmless && !(sh.cool > 0) && solid) { ok = sideCatch(s, sh); if (ok) { half = 1; d = 0; } }
      {
        if (ok) {
          if (T.power) { s.shots.splice(i, 1); collect(s, sh); continue; }
          if (sh.el && s.r > P.ELNEAR) { /* caught far out: no penalty */ } else if (sh.el === "acid") { s.acid = Math.round(240 * s.mod.resist); fx(s, { k: "status", el: "acid" }); } else if (sh.el === "frost") { s.frost = Math.round(150 * s.mod.resist); fx(s, { k: "status", el: "frost" }); } else if (sh.el === "volt") { s.volt = Math.round(50 * s.mod.resist); fx(s, { k: "status", el: "volt" }); }
          if (sh.hp > 1) { sh.hp--; sh.cool = 16; sh.kb = T.kb; s.combo++; s.score += 1; s.ev.bounces++; fx(s, { k: "bounce", a: sh.a, r: sh.r, type: sh.type }); continue; }
          s.shots.splice(i, 1); if (half - d < 0.12) s.ev.near++; kill(s, sh, sh.r >= P.FAR);
          if (s.pw.chain > 0) { const x0 = Math.cos(sh.a) * sh.r, y0 = Math.sin(sh.a) * sh.r; for (const o of s.shots) { if (o.dead || TYPES[o.type].harmless) continue; const x1 = Math.cos(o.a) * o.r, y1 = Math.sin(o.a) * o.r; if (Math.hypot(x1 - x0, y1 - y0) < 46) { o.dead = true; fx(s, { k: "bolt", x0, y0, x1, y1 }); } } }
          continue;
        }
      }
      if (sh.r <= P.CORE + sh.size) {
        s.shots.splice(i, 1);
        if (T.harmless) { fx(s, { k: "fizzle", a: sh.a }); continue; }
        hitCore(s, sh); if (s.over) return;
      }
    }
  }
  // ---- two-player: versus is two ordinary games run in lockstep. A defeated enemy goes into a queue and arrives in the other game after a short flight, at an angle taken from a fixed sequence (so it never touches either game's random numbers).
  function send(s, type, el, a) { if (s.over) return; s.sched.push({ at: s.t + 1, a, type, el, pat: "sent" }); s.sched.sort((x, y) => x.at - y.at); s.lastAt = Math.max(s.lastAt || 0, s.t + 1); }
  function vsInit(seed, o) { o = o || {}; const mk = (sd) => init(sd, { up: o.up || {}, vs: true, density: o.dens || 0.45, start: o.start || 1 }); return { mp: "vs", a: mk(seed), b: mk(seed + 7919), t: 0, q: [], n: 0, over: false, winner: 0, deliv: o.deliv || 54, seed, score: 0 }; }
  function vsStep(m, h1, h2) {
    if (m.over) return; step(m.a, h1); step(m.b, h2); m.t++;
    for (const [src, dk] of [[m.a, "b"], [m.b, "a"]]) while (src.outbox.length) { const e = src.outbox.shift(); m.q.push({ at: m.t + m.deliv, to: dk, type: e.type, el: e.el, ang: ((m.n++) * 2.399963 + m.seed * 0.001) % TAU, from: dk === "b" ? "a" : "b", fa: e.a, fr: e.r, t0: m.t }); }
    for (let i = 0; i < m.q.length;) { const e = m.q[i]; if (m.t >= e.at) { send(m[e.to], e.type, e.el, e.ang); m.q.splice(i, 1); } else i++; }
    m.score = m.a.score; if (m.a.over || m.b.over) { m.over = true; m.winner = m.a.over && m.b.over ? 0 : m.a.over ? 2 : 1; }
  }
  const clone = (s) => ({ ...s, outbox: s.outbox ? [] : s.outbox, shots: s.shots.map((x) => ({ ...x })), sched: s.sched.map((x) => ({ ...x })), fx: [], pw: { ...s.pw }, sent: { ...s.sent }, bag: s.bag.slice(), ev: { ...s.ev, kBy: { ...s.ev.kBy }, hBy: { ...s.ev.hBy }, pBy: { ...s.ev.pBy } } });
  const api = { CV: 5, INTRO, UPG, mods, ELEMENTS, POWERS, PDUR, COINV, INV, LW, LH, CX, CY, P, TYPES, DT, TAU, init, step, clone, send, vsInit, vsStep, angDiff, isOver: (s) => s.over, score: (s) => s.score };
  if (typeof module !== "undefined") module.exports = api; else root.GyreCore = api;
})(typeof window !== "undefined" ? window : globalThis);
