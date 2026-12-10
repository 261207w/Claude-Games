// GYRE core (R3). Pure + deterministic. step(state, held) at 60 Hz. The only input is `held`.
// A warden on a tether circles a core. Hold = reel in (tight, fast, wide arc). Release = pay out (wide, slow, narrow arc).
(function (root) {
  const DT = 1 / 60, LW = 440, LH = 440, CX = 220, CY = 220, TAU = Math.PI * 2;
  const P = {
    CORE: 20, RMIN: 46, RMAX: 150, REEL_IN: 170, PAYOUT: 120, W0: 2.1, RREF: 105, SPINEXP: 1, ARC: 110, LIVES: 3, SPAWN_R: 214,
    V0: 52, VW: 2.8, VMAX: 170, FAR: 128, SPLIT_R: 128, MINE_R: 98, MINE_FUSE: 100, REST: 150,
    N0: 3, NW: 1.1, NMAX: 22, D0: 12, DW: 0.5, DMAX: 20,
  };
  const POWERS = ["wide", "slow", "armour", "twin", "aim", "nova", "reach", "chain", "gold", "heart"];
  const PDUR = { wide: 720, twin: 600, slow: 420, aim: 720, reach: 720, chain: 600, gold: 900 }; // ticks of *threat time* (they only run while enemies are on screen)
  const COINV = { dart: 1, swift: 1, drifter: 1, splitter: 4, mine: 4, star: 3 }, INV = 45, POWV = 105;
  const TYPES = {
    dart:     { size: 7,  speed: 1.0,  pts: 1 },
    swift:    { size: 5,  speed: 1.8,  pts: 2 },
    drifter:  { size: 7,  speed: 0.7,  pts: 2 },
    splitter: { size: 11, speed: 0.75, pts: 3 },
    mine:     { size: 9,  speed: 1.0,  pts: 3 },
    star:     { size: 9,  speed: 0.55, pts: 5, harmless: true },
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
  };
  function rnd(s) { s.rng = (s.rng + 0x6d2b79f5) | 0; let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };

  function init(seed) {
    const s = { seed, rng: (seed * 2654435761) | 0, t: 0, th: 0, r: 100, prev: false, shots: [], sched: [], lives: P.LIVES, score: 0, combo: 0, over: false, nospawn: false, fxOn: false, fx: [],
      pw: { wide: 0, twin: 0, slow: 0, aim: 0, reach: 0, chain: 0, gold: 0 }, pwIdx: 0, bag: [], armour: 0, inv: 0, coins: 0, aim: null, threat: false, wave: 0, waveHits: 0, waveStart: 0, rest: 60, deathBy: null,
      ev: { presses: 0, kills: 0, hits: 0, near: 0, far: 0, holdTicks: 0, heals: 0, pw: 0, armourHits: 0, absorbed: 0, kBy: {}, hBy: {}, pBy: {} } };
    return s;
  }
  function fx(s, e) { if (s.fxOn) s.fx.push(e); }

  // ---------------- wave director ----------------
  function mix(w) {
    const m = { dart: 10 };
    if (w >= 3) m.swift = 2.0 + 0.3 * w;
    if (w >= 4) { m.drifter = 2 + 0.3 * w; m.star = 1.1; }
    if (w >= 5) m.splitter = 1.5 + 0.25 * w;
    if (w >= 6) m.mine = 1.2 + 0.2 * w;
    return m;
  }
  function pick(s, m, only) {
    let tot = 0; const ks = Object.keys(m).filter((k) => !only || only.includes(k)); for (const k of ks) tot += m[k];
    let x = rnd(s) * tot; for (const k of ks) { x -= m[k]; if (x <= 0) return k; } return ks[0];
  }
  function patterns(w) { const p = ["stream"]; if (w >= 2) p.push("fan"); if (w >= 6) p.push("pincer"); if (w >= 4) p.push("spiral"); if (w >= 7) p.push("halfring"); return p; }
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
      if (!s.bag.length) { s.bag = s.pwIdx === 0 ? POWERS.slice() : shuffle(s, POWERS.slice()); s.pwIdx++; }
      const ty = s.bag.shift();
      if ((ty === "heart" && s.lives >= P.LIVES) || (ty === "armour" && s.armour >= 2)) { s.bag.push(ty); continue; }
      return ty;
    }
    return "nova";
  }
  function startWave(s) {
    s.wave++; s.waveHits = 0; s.waveStart = s.t;
    const w = s.wave, m = mix(w), total = Math.min(P.NMAX, Math.round(P.N0 + P.NW * w));
    const dur = Math.min(P.DMAX, P.D0 + P.DW * w), pats = patterns(w);
    let left = total, cursor = 0; const list = [];
    while (left > 0) {
      const name = pats[Math.floor(rnd(s) * pats.length)];
      const n = name === "fan" ? Math.min(left, 5) : name === "halfring" ? 5 : Math.min(left, 3 + Math.floor(rnd(s) * 5));
      const pat = makePattern(s, name, n, w, m);
      for (const e of pat) list.push({ at: s.t + 60 + Math.round((cursor + e.dt) * 60), a: e.a, type: e.type, pat: name });
      left -= pat.length; cursor += pat.length >= 5 ? 1.6 + rnd(s) * 1.2 : 1.0 + rnd(s) * 0.8;
      if (cursor > dur) cursor = dur;
    }
    // teaching moment: the first wave a type is available guarantees two of it, spaced out, with nothing else asked of you at that moment
    const prev = mix(w - 1 < 1 ? 0 : w - 1), now = mix(w);
    for (const ty of Object.keys(now)) if (!(ty in prev) && ty !== 'dart') for (let k = 0; k < 2; k++) list.push({ at: s.t + 60 + Math.round((2.5 + k * 3.5 + rnd(s)) * 60), a: rnd(s) * TAU, type: ty, pat: 'intro' });
    // powerups: one every wave from wave 2 (more later), dropped INTO the wave so they never arrive in dead air
    if (w >= 2) { const n = 1 + (w >= 5 && rnd(s) < 0.4 ? 1 : 0); for (let k = 0; k < n; k++) list.push({ at: s.t + 60 + Math.round((1.8 + rnd(s) * Math.max(2, dur - 4) + k * 2.5) * 60), a: rnd(s) * TAU, type: nextPower(s), pat: "power" }); }
    list.sort((a, b) => a.at - b.at); s.sched = list; s.lastAt = list.length ? list[list.length - 1].at : s.t;
    fx(s, { k: "wave", w });
  }
  const baseSpeed = (w) => Math.min(P.VMAX, P.V0 + P.VW * (w - 1));
  function spawnShot(s, e) {
    const T = TYPES[e.type], v = baseSpeed(s.wave) * T.speed;
    const sh = { type: e.type, a: e.a, r: P.SPAWN_R, v: T.power ? POWV : v, t0: s.t, size: T.size, pat: e.pat };
    if (e.type === "drifter") sh.drift = (rnd(s) < 0.5 ? -1 : 1) * (0.55 + rnd(s) * 0.4);
    s.shots.push(sh);
  }

  // ---------------- step ----------------
  function hitCore(s, sh) {
    if (s.inv > 0) { s.ev.absorbed++; fx(s, { k: "fizzle", a: sh.a }); return; }
    s.inv = INV;
    if (s.armour > 0) { s.armour--; s.ev.armourHits++; fx(s, { k: "armour", left: s.armour, a: sh.a }); return; }
    s.lives--; s.combo = 0; s.waveHits++; s.ev.hits++; s.ev.hBy[sh.type] = (s.ev.hBy[sh.type] || 0) + 1; const pk = sh.pat || 'split'; s.ev.pBy[pk] = (s.ev.pBy[pk] || 0) + 1;
    fx(s, { k: "hit", a: sh.a, type: sh.type });
    if (s.lives <= 0) { s.over = true; s.deathBy = sh.type; fx(s, { k: "dead" }); }
  }
  function kill(s, sh, far) {
    s.combo++; const mult = 1 + Math.min(4, Math.floor(s.combo / 6));
    const pts = TYPES[sh.type].pts * mult + (far ? 1 : 0);
    const cn = (COINV[sh.type] || 1) * (s.pw.gold > 0 ? 2 : 1); s.coins += cn; s.score += pts; s.ev.kills++; s.ev.kBy[sh.type] = (s.ev.kBy[sh.type] || 0) + 1; if (far) s.ev.far++;
    fx(s, { k: "kill", type: sh.type, a: sh.a, r: sh.r, pts, combo: s.combo, mult, far, coins: cn });
  }
  function collect(s, sh) {
    const k = TYPES[sh.type].power; s.ev.pw++; fx(s, { k: "power", p: k, a: sh.a, r: sh.r });
    if (k === "nova") { for (const o of s.shots) if (!TYPES[o.type].harmless) o.dead = true; fx(s, { k: "nova" }); }
    else if (k === "armour") s.armour = 2;
    else if (k === "heart") { if (s.lives < P.LIVES) { s.lives++; s.ev.heals++; } fx(s, { k: "heal" }); }
    else s.pw[k] = PDUR[k];
  }
  function step(s, held) {
    if (s.over) return;
    s.t++;
    if (held && !s.prev) s.ev.presses++;
    if (held) s.ev.holdTicks++;
    s.prev = held;
    s.r = Math.max(P.RMIN, Math.min(P.RMAX, s.r + (held ? -P.REEL_IN : P.PAYOUT) * DT));
    if (s.inv > 0) s.inv--;
    s.threat = false; for (const x of s.shots) if (!TYPES[x.type].harmless) { s.threat = true; break; }
    if (s.threat) for (const k in s.pw) if (s.pw[k] > 0) s.pw[k]--;
    // aim assist: nudge the spin so the shield arrives where the most urgent shot will be (slow if it would overshoot, speed up if it would undershoot)
    let spinK = 1; s.aim = null;
    if (s.pw.aim > 0) {
      let best = null, bt = 1.6; const sk = s.pw.slow > 0 ? 0.5 : 1;
      for (const sh of s.shots) { if (TYPES[sh.type].harmless || sh.type === "mine") continue; const tt = (sh.r - s.r) / (sh.v * sk); if (tt > 0.05 && tt < bt) { bt = tt; best = sh; } }
      if (best) { const w0 = P.W0 * P.RREF / s.r, e = ((((best.a - (s.th + w0 * bt)) % TAU) + TAU + Math.PI) % TAU) - Math.PI; if (Math.abs(e) < 1.5) spinK = 1 + Math.max(-0.5, Math.min(0.7, e * 0.9)); s.aim = { a: best.a, r: best.r, k: spinK }; }
    }
    s.th = (s.th + spinK * P.W0 * Math.pow(P.RREF / s.r, P.SPINEXP) * DT) % TAU;

    if (!s.nospawn) {
      if (s.wave === 0 || (s.sched.length === 0 && s.rest && s.t >= s.rest)) { if (s.wave === 0 ? s.t >= s.rest : true) { s.rest = 0; startWave(s); } }
      if (s.fxOn) for (let i = 0; i < s.sched.length && i < 10; i++) { const e = s.sched[i]; if (!e.w && e.type === 'swift' && s.t >= e.at - 36) { e.w = 1; fx(s, { k: 'warn', a: e.a }); } }
      while (s.sched.length && s.t >= s.sched[0].at) spawnShot(s, s.sched.shift());
      if (s.wave > 0 && !s.rest && s.sched.length === 0 && (s.shots.length === 0 || s.t > s.lastAt + 480)) {
        // wave cleared: flawless waves heal one life; breather before the next
        if (s.waveHits === 0 && s.lives < P.LIVES) { s.lives++; s.ev.heals++; fx(s, { k: "heal" }); }
        s.coins += s.waveHits === 0 ? 5 : 2; s.score += s.wave * (s.waveHits === 0 ? 5 : 2); fx(s, { k: "clear", w: s.wave, flawless: s.waveHits === 0, coins: s.waveHits === 0 ? 5 : 2 });
        s.rest = s.t + P.REST;
      }
    }

    for (let i = s.shots.length - 1; i >= 0; i--) {
      const sh = s.shots[i], T = TYPES[sh.type];
      if (sh.dead) { s.shots.splice(i, 1); kill(s, sh, false); continue; }
      // movement
      if (sh.type === "mine") {
        if (sh.r > P.MINE_R) { sh.r -= sh.v * DT; if (sh.r <= P.MINE_R) { sh.r = P.MINE_R; sh.armed = s.t; fx(s, { k: "armed", a: sh.a }); } }
        else if (sh.armed && (s.t - sh.armed) % 20 === 0 && s.t > sh.armed) { fx(s, { k: 'tick' }); }
        if (sh.r <= P.MINE_R && s.t - sh.armed >= P.MINE_FUSE) { s.shots.splice(i, 1); fx(s, { k: "boom", a: sh.a, r: sh.r }); hitCore(s, sh); if (s.over) return; continue; }
      } else { const sk = s.pw.slow > 0 && !T.harmless ? 0.5 : 1; sh.r -= sh.v * DT * sk; if (sh.drift) sh.a += sh.drift * DT * sk * (0.5 + 0.5 * Math.min(1, sh.r / 150)); }
      // splitter breaks apart once it is close enough
      if (sh.type === "splitter" && sh.r <= P.SPLIT_R) {
        s.shots.splice(i, 1); fx(s, { k: "split", a: sh.a, r: sh.r });
        for (const da of [-0.34, 0, 0.34]) s.shots.push({ type: "dart", a: sh.a + da, r: sh.r, v: baseSpeed(Math.max(1, s.wave)) * 1.15, t0: s.t, size: 6, pat: 'split' });
        continue;
      }
      // the shield: overlap in radius AND within the arc's half-width
      if (Math.abs(sh.r - s.r) <= sh.size + 3 + (s.pw.reach > 0 ? 12 : 0)) {
        const half = (P.ARC * (s.pw.wide > 0 ? 1.6 : 1) / 2 + sh.size) / s.r; let d = angDiff(sh.a, s.th); if (s.pw.twin > 0) d = Math.min(d, angDiff(sh.a, s.th + Math.PI));
        if (d <= half) { s.shots.splice(i, 1); if (T.power) { collect(s, sh); continue; } if (half - d < 0.12) s.ev.near++; kill(s, sh, sh.r >= P.FAR);
          if (s.pw.chain > 0) { const x0 = Math.cos(sh.a) * sh.r, y0 = Math.sin(sh.a) * sh.r; for (const o of s.shots) { if (o.dead || TYPES[o.type].harmless) continue; const x1 = Math.cos(o.a) * o.r, y1 = Math.sin(o.a) * o.r; if (Math.hypot(x1 - x0, y1 - y0) < 46) { o.dead = true; fx(s, { k: "bolt", x0, y0, x1, y1 }); } } }
          continue; }
      }
      if (sh.r <= P.CORE + sh.size) {
        s.shots.splice(i, 1);
        if (T.harmless) { fx(s, { k: "fizzle", a: sh.a }); continue; }
        hitCore(s, sh); if (s.over) return;
      }
    }
  }
  const clone = (s) => ({ ...s, shots: s.shots.map((x) => ({ ...x })), sched: s.sched.map((x) => ({ ...x })), fx: [], pw: { ...s.pw }, bag: s.bag.slice(), ev: { ...s.ev, kBy: { ...s.ev.kBy }, hBy: { ...s.ev.hBy }, pBy: { ...s.ev.pBy } } });
  const api = { POWERS, PDUR, COINV, INV, LW, LH, CX, CY, P, TYPES, DT, TAU, init, step, clone, angDiff, isOver: (s) => s.over, score: (s) => s.score };
  if (typeof module !== "undefined") module.exports = api; else root.GyreCore = api;
})(typeof window !== "undefined" ? window : globalThis);
