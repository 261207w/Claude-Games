// Bot library. A policy is a factory: (core, seed, opts) -> (state, tick) => held:boolean
// Skill model: reaction delay D (ticks between "decide" and "act") and timing jitter sigma (ticks).
// 60 ticks = 1 s.  D=15 ~ 250 ms (typical human), sigma=4 ~ 65 ms.
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function prng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- naive bots (used to detect dominant / degenerate strategies) ----
const naive = {
  idle: () => () => false,
  hold: () => () => true,
  mash: (core, seed) => { const r = prng(seed * 7 + 1); let h = false; return () => { if (r() < 0.12) h = !h; return h; }; },
  metronome: (core, seed, o = {}) => { const p = o.period || 60, d = o.duty || 20; return (s, t) => t % p < d; },
};

// ---- generic receding-horizon planner with human timing model ----
// planFn(core, predictedState, rnd, sigma, heldAtThatTime) -> array of intended held values starting at t+D.
// Human model: every press/release TRANSITION is delayed by D ticks plus one-sided Gaussian jitter (sigma ticks).
// Holding steady does not flicker. The bot predicts where it will be after its own queued actions land (as a person anticipates).
function planner(planFn, { D = 0, sigma = 0, commit = 6, glitch = 0 } = {}) {
  return (core, seed) => {
    const rnd = prng(seed * 31 + 7);
    let pending = [], actual = false, desired = false, plan = [], tick = 0, lastAt = -1;
    const heldAt = (i) => { let a = actual; for (const p of pending) if (p.at <= tick + i) a = p.val; return a; };
    return (s) => {
      if (plan.length === 0) {
        const f = core.clone(s); f.nospawn = true;
        for (let i = 0; i < D; i++) core.step(f, heldAt(i));
        const full = planFn(core, f, rnd, sigma, heldAt(D - 1 < 0 ? 0 : D - 1));
        plan = full.slice(0, commit); while (plan.length < commit) plan.push(full.length ? full[full.length - 1] : false);
      }
      const want = plan.shift();
      if (want !== desired) {
        desired = want;
        const at = Math.max(lastAt + 1, tick + Math.max(0, D + Math.round(gauss(rnd) * sigma)));
        pending.push({ at, val: want }); lastAt = at;
      }
      while (pending.length && pending[0].at <= tick) actual = pending.shift().val;
      tick++;
      // touchscreen contact glitch: with prob `glitch` per tick the finger momentarily lifts for that tick
      return glitch && actual && rnd() < glitch ? false : actual;
    };
  };
}

// ---- Tether Climb plan: wait w ticks, hold k ticks, release, coast ----
function tetherPlan(core, s, rnd, sigma) {
  // robust: score each candidate under timing noise (3 perturbed rollouts) so the bot prefers forgiving lines
  let best = null, bv = -1e18;
  const W = [0, 5, 10, 18, 28, 40], K = [0, 8, 16, 26, 38, 52, 70, 95];
  const sg = Math.round(sigma || 0);
  const pert = sg ? [[0, 0], [sg, 0], [-sg, sg], [0, -sg]] : [[0, 0]];
  for (const w0 of W) for (const k0 of K) {
    let tot = 0, dead = false;
    for (const [dw, dk] of pert) {
      const w = Math.max(0, w0 + dw), k = Math.max(0, k0 + dk);
      const f = core.clone(s); f.nospawn = true;
      const N = w0 + k0 + 45;
      for (let i = 0; i < N; i++) { core.step(f, i >= w && i < w + k); if (f.over) break; }
      let v = f.best + 0.4 * -f.py + (f.att >= 0 ? 12 : 0) + (f.tgt >= 0 ? 8 : 0) - Math.max(0, 90 - (f.lava - f.py)) * 4;
      if (f.over) { v -= 1e6; dead = true; }
      tot += v;
    }
    let v = tot / pert.length - (w0 + k0) * 0.05;
    if (v > bv) { bv = v; best = [w0, k0]; }
  }
  let [w, k] = best;
  if (sigma) { w = Math.max(0, Math.round(w + gauss(rnd) * sigma)); k = Math.max(0, Math.round(k + gauss(rnd) * sigma)); }
  const out = []; for (let i = 0; i < w + k; i++) out.push(i >= w);
  if (!out.length) out.push(false);
  return out;
}

// ---- Ring Guard plan: up to two reversals at chosen ticks ----
function ringPlan(core, s, rnd, sigma, prevHeld) {
  const G = []; for (let t = 0; t <= 56; t += 4) G.push(t);
  const cands = [[]]; for (const a of G) { cands.push([a]); for (const b of G) if (b >= a + 6) cands.push([a, b]); }
  let best = [], bv = -1e18;
  for (const c of cands) {
    const f = core.clone(s); f.nospawn = true; f.prev = prevHeld;
    const b0 = f.ev.blocks, h0 = f.ev.hits;
    for (let i = 0; i < 100; i++) { const pulse = c.some((t) => i === t); core.step(f, pulse); if (pulse === false && false) break; }
    let v = (f.ev.blocks - b0) * 100 - (f.ev.hits - h0) * 1000 - c.length * 0.5;
    // tie-break: prefer shield pointing toward nearest incoming shot at end
    let nearest = null; for (const sh of f.shots) if (!nearest || sh.r < nearest.r) nearest = sh;
    if (nearest) v -= core.angDiff(nearest.a, f.th) * 2;
    if (v > bv) { bv = v; best = c; }
  }
  const out = [];
  for (let i = 0; i < 12; i++) out.push(false);
  for (const t0 of best) { const t = Math.max(0, Math.round(t0 + (sigma ? gauss(rnd) * sigma : 0))); if (t < 12) out[t] = true; }
  // a pulse must be followed by a release tick to count as a new press next time
  for (let i = 1; i < out.length; i++) if (out[i] && out[i - 1]) out[i] = false;
  return out;
}

// ---- Gyre plan: two-phase hold patterns over a ~2.5 s horizon ----
function gyrePlan(core, s, rnd, sigma) {
  let best = null, bv = -1e18;
  const W = [0, 6, 14, 26], K = [0, 8, 16, 28, 44], W2 = [0, 12, 28], K2 = [0, 12, 28];
  const H = 150;
  for (const w of W) for (const k of K) for (const w2 of W2) for (const k2 of K2) {
    const f = core.clone(s); f.nospawn = true;
    const k0 = f.ev.kills, h0 = f.ev.hits;
    const e1 = w + k, s2 = e1 + w2, e2 = s2 + k2;
    for (let i = 0; i < H; i++) core.step(f, (i >= w && i < e1) || (i >= s2 && i < e2));
    let v = (f.ev.kills - k0) * 100 - (f.ev.hits - h0) * 1000;
    for (const sh of f.shots) { if (sh.r < 140) v -= (140 - sh.r) * 0.05 * Math.min(core.angDiff(sh.a, f.th), 1.5); }
    v -= (k + k2) * 0.01;
    if (v > bv) { bv = v; best = [w, k, w2, k2]; }
  }
  const [w, k, w2, k2] = best; const out = [];
  for (let i = 0; i < w + k + w2 + k2; i++) out.push((i >= w && i < w + k) || (i >= w + k + w2));
  if (!out.length) out.push(false);
  return out;
}

function run(core, seed, policy, maxTicks, sampleEvery = 1800) {
  const s = core.init(seed); const act = policy(core, seed);
  const samples = []; let n = 0;
  while (!core.isOver(s) && n < maxTicks) {
    core.step(s, !!act(s, n)); n++;
    if (n % sampleEvery === 0) samples.push(core.score(s));
  }
  return { ticks: n, wave: s.wave, score: core.score(s), died: core.isOver(s), samples, ev: s.ev };
}
module.exports = { naive, planner, tetherPlan, ringPlan, gyrePlan, run, prng };
// extra naive stances for orbit games
module.exports.naive.tight = () => () => true;
module.exports.naive.wide = () => () => false;
