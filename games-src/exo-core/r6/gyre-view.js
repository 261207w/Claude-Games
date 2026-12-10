(function (root) {
  const C = root.GyreCore, FX = root.GyreFX, TH = root.GyreThemes, { LW, LH, CX, CY, P, TYPES } = C, rawStore = root.Shell.store;
  // DEV MODE: unlocks everything and keeps its own separate save data (coins, upgrades, stats, replays, run records) so test runs never mix with real play. Toggled in Settings; the page restarts to apply it.
  const DEV = rawStore("gyre.devflag") === "1", store = (k, v) => rawStore(DEV && k !== "gyre.set" ? k.replace(/^gyre\./, "gyre.dev.") : k, v);
  const { THEMES, ORDER, PCOL, ELCOL, ELNAME, ELHELP, ENEMY_INFO, CODEX, LANECOL, NODEICON, icon, tube, drawEnemy, rrect, circ, poly } = TH;
  const PNAME = { wide: "WIDE SHIELD", twin: "TWIN SHIELD", slow: "SLOW TIME", nova: "NOVA", armour: "ARMOUR", aim: "AUTO AIM", reach: "REACH", chain: "CHAIN", gold: "GOLD RUSH", heart: "+1 LIFE", sword: "SWORD", freeze: "FREEZE", magnet: "MAGNET", double: "DOUBLE POINTS", sentinel: "SENTINEL" };
  const TIMED = ["wide", "twin", "slow", "aim", "reach", "chain", "gold", "sword", "freeze", "magnet", "double", "sentinel"];
  const LANES = Object.keys(C.UPG), NROWS = Math.max(...Object.values(C.UPG).map((l) => l.length)), NODES = [].concat(...LANES.map((l) => C.UPG[l].map((n) => n.id)));
  const NODE = {}; LANES.forEach((l) => C.UPG[l].forEach((n, i) => { NODE[n.id] = { ...n, lane: l, i }; }));
  const pos = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const TAU = 6.2832, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let T = THEMES.classic;

  // ---------------------------------------------------------------- state
  const V = { parts: [], texts: [], warns: [], trail: [], bolts: [], coins: [], rings: [], sp: [], shake: 0, flash: 0, hitFlash: 0, nova: 0, banner: null, toast: null, stars: [], pending: 0, bump: 0, heartP: 0, rp: null, up: null, seen: null,
    hold: { pending: false, pressAt: 0, ptr: false, release: false, p: 0 },
    over: { rects: [], msg: "", msgT: 0 }, rep: { sel: 0, page: 0, rects: [], confirm: -1, list: [] }, setm: { sel: 0, rects: [] }, watch: null, wrects: [], title: { t: 0, rects: [] }, tbg: null, gif: { rec: false, frames: [], last: 0, msg: "", msgT: 0, busy: false },
    menu: { sel: 0, rects: [], t: 0, page: "main", prev: null, dir: 1, tr: 1, hz: [], zen: false, pulse: 0, lt: 0, opp: { coop: "friend", vs: "friend" }, soon: null }, back: { rect: null }, cam: { z: 1, tc: 0, tl: 1, rot: 0, col: [90, 140, 255], lt: 0 }, gh: { cells: [] }, sfx: 0, cx: { sel: 0, rects: [], t: 0, back: null }, bots: { cells: [], rects: [], ctl: {}, speed: 1, t: 0, sel: -1, selT: 0, hover: -1, ksel: 0, d: null, mouse: null },
    shop: { sel: 0, tab: "styles", themeSel: 0, scroll: 0, msg: "", msgT: 0, pv: null, rects: [], t: 0, pulse: {}, hint: 0 } };
  { let a = 12345; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 140; i++) V.stars.push({ x: (r() - 0.5) * 1800 + CX, y: (r() - 0.5) * 1800 + CY, s: r() * 1.4 + 0.4, p: r() * 6 }); }
  function loadUp() { if (V.up) return V.up; V.up = {}; (store("gyre.up") || "").split(",").filter((k) => NODE[k]).forEach((k) => (V.up[k] = 1)); return V.up; }
  V.off = new Set((store("gyre.off") || "").split(",").filter(Boolean)); // owned skills the player has switched off
  const saveOff = () => store("gyre.off", [...V.off].join(","));
  function effUp() { const o = {}; for (const k in loadUp()) if (!V.off.has(k)) o[k] = 1; return o; }
  // experimental features: switching them on adds the beta "Solid" style to the Styles page
  function applyExp(ui) { const i = ORDER.indexOf("solid"); if (ui.set.exp) { if (i < 0) ORDER.push("solid"); if (ui.owned && !ui.owned.includes("solid")) ui.owned.push("solid"); } else if (i >= 0) { ORDER.splice(i, 1); if (ui.theme === "solid") setTheme(ui, "classic"); } }
  function ensure(ui) {
    if (ui.coins !== undefined) return; loadUp();
    const num = (k) => { const v = +(store(k) || 0); return Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0; }; ui.coins = num("gyre.coins"); ui.credited = 0; ui.shards = num("gyre.shards"); ui.shCred = 0; ui.bestwave = +(store("gyre.bestwave") || 0);
    ui.owned = (store("gyre.owned") || "classic").split(",").filter((k) => THEMES[k]); if (DEV) ui.owned = ORDER.slice(); if (!ui.owned.includes("classic")) ui.owned.push("classic");
    const t = store("gyre.theme"); T = THEMES[t && ui.owned.includes(t) ? t : "classic"]; ui.theme = Object.keys(THEMES).find((k) => THEMES[k] === T);
    ui.set = Object.assign({ vol: 1, shake: 1, rspeed: 2, track: "drift", mvol: 0.5, sway: 1, bg: 1, bl: 1 }, (() => { try { return JSON.parse(store("gyre.set") || "{}"); } catch (_) { return {}; } })()); FX.setVol(ui.set.vol); FX.setMVol(ui.set.mvol); FX.track = ui.set.track; FX.setTheme(T.mode);
    applyExp(ui); if (store("gyre.theme") === "solid" && ui.owned.includes("solid")) setTheme(ui, "solid");
    loadReplays(); loadMore(); ui.startWave = +(store("gyre.sw") || 1); V.menu.zen = store("gyre.zen") === "1"; try { Object.assign(V.menu.opp, JSON.parse(store("gyre.opp") || "{}")); } catch (_) {} V.bestwave = ui.bestwave;
    if (DEV) { ui.owned = ORDER.slice(); V.up = {}; NODES.forEach((k) => (V.up[k] = 1)); ui.bestwave = Math.max(ui.bestwave, 40); V.bestwave = ui.bestwave; ui.coins = Math.max(ui.coins, 9999); ui.shards = Math.max(ui.shards, 999); }
    V.seen = new Set((store("gyre.seen") || "dart,star").split(",")); if (DEV) CODEX.forEach((e) => V.seen.add(e.id));
  }
  // ---- colourways (unlocked by waves played with a style) and lifetime stats, both kept in the browser
  const CW_NEED = [0, 20, 60];
  const cwName = (id, k) => k === 0 ? "Original" : THEMES[id].light ? ["", "Night", "Dusk"][k] : ["", "Aurora", "Dusk"][k];
  const cwFilter = (id, k) => !k ? "" : THEMES[id].light ? (k === 1 ? "invert(1) hue-rotate(180deg)" : "hue-rotate(150deg) saturate(1.25)") : (k === 1 ? "hue-rotate(125deg)" : "hue-rotate(245deg)");
  const cwOpen = (id) => { if (DEV) return 3; const w = V.tw[id] || 0; return CW_NEED.filter((n) => w >= n).length; }; // how many colourways of this style are unlocked (1 = just the original)
  const ST0 = () => ({ runs: 0, secs: 0, kills: 0, byType: {}, hits: 0, shocks: 0, powers: 0, deaths: 0, waves: 0, zenRuns: 0, coinsEarned: 0, shardsEarned: 0, inp: { key: 0, touch: 0, mouse: 0 }, themeRuns: {}, bestCombo: 0 });
  function loadMore() { const j = (k, d) => { try { const o = JSON.parse(store(k) || "{}"); if (o && typeof o === "object" && !Array.isArray(o)) { for (const key in o) if (o[key] !== null && (d[key] === undefined || typeof o[key] === typeof d[key])) d[key] = o[key]; } return d; } catch (_) { return d; } }; V.cw = j("gyre.cw", {}); V.tw = j("gyre.tw", {}); V.st = j("gyre.stats", ST0()); }
  const saveMore = () => { store("gyre.cw", JSON.stringify(V.cw)); store("gyre.tw", JSON.stringify(V.tw)); store("gyre.stats", JSON.stringify(V.st)); };
  const saveSet = (ui) => store("gyre.set", JSON.stringify(ui.set));
  function loadReplays() { try { const l = JSON.parse(store("gyre.replays") || "[]"); V.rep.list = Array.isArray(l) ? l.filter((r) => r && typeof r === "object" && Array.isArray(r.log)) : []; } catch (_) { V.rep.list = []; } }
  function storeReplays() { while (V.rep.list.length > 12) V.rep.list.pop(); try { store("gyre.replays", JSON.stringify(V.rep.list)); } catch (_) {} }
  const unrle = (str) => { const out = []; let cur = 0; for (const n of str.split(",")) { const k = +n; for (let i = 0; i < k; i++) out.push(cur); cur ^= 1; } return out; };
  // the replay button on the game-over screen: stores the whole run (seed + upgrades + input log) in the browser so it can be watched again later
  function saveReplay(s, ui) {
    if (!ui.log || ui.log.length < 120 || ui.replaySaved === ui.runId) { V.over.msg = ui.replaySaved === ui.runId ? "ALREADY SAVED" : "RUN TOO SHORT TO SAVE"; V.over.msgT = 1.6; return; }
    const mp = s.mp === "vs" ? "vs" : s.coop ? "coop" : null, vs = s.mp === "vs"; V.rep.list.unshift({ n: V.rep.list.reduce((m, r) => Math.max(m, r.n || 0), 0) + 1, id: ui.runId, at: Date.now(), seed: s.seed, up: Object.keys(vs ? MP_UP : s.up || {}).join(","), zen: !!s.zen, sw: s.startWave || 1, cv: C.CV, rle: rle(ui.log), ticks: ui.log.length, score: vs ? s.a.score : s.score, wave: vs ? Math.max(s.a.wave, s.b.wave) : s.wave, theme: ui.theme, mp, rle2: mp && ui.log2 ? rle(ui.log2) : undefined, win: vs ? s.winner : undefined, ai: mp && ui.mp ? !!ui.mp.ai : undefined }); storeReplays();
    ui.replaySaved = ui.runId; V.over.msg = "REPLAY SAVED  ·  find it under Replays"; V.over.msgT = 2.4; FX.buy();
  }
  function setTheme(ui, id) { T = THEMES[id]; ui.theme = id; store("gyre.theme", id); FX.setTheme(T.mode); }
  function commit(s, ui) {
    const dw = s.wave - (ui.twCred || 0); if (dw > 0 && !s.zen) { ui.twCred = s.wave; V.tw[ui.theme] = (V.tw[ui.theme] || 0) + dw; V.st.waves += dw; }
    const d = runCoins(s) - ui.credited; if (d > 0) { V.st.coinsEarned += d; ui.coins += d; ui.credited = runCoins(s); store("gyre.coins", String(ui.coins)); }
    if (!s.zen && s.wave > ui.bestwave) { ui.bestwave = s.wave; store("gyre.bestwave", String(s.wave)); }
  }
  const live = (ui) => ui.mode === "play" || ui.mode === "paused";
  // Zen never ends, so it pays half and at most ZEN_CAP coins per session (it was an idle coin farm)
  const ZEN_CAP = 60, runCoins = (s) => s.zen ? Math.min(ZEN_CAP, Math.floor(s.coins * 0.5)) : s.coins;
  const liveCoins = (s, ui) => Math.max(0, ui.coins + (live(ui) ? runCoins(s) - ui.credited : 0) - V.pending);
  // shards a run has earned so far. Checkpoint runs pay half rate for the waves they skipped past (they used to pay nothing until you beat your best).
  function runShards(s) { const mm = s.mmax || 1, from = s.shardFrom || 0, start = Math.max(1, s.startWave || 1), w = Math.max(0, s.wave - from) + (from > 0 ? Math.max(0, Math.min(s.wave, from) - start + 1) * 0.5 : 0); const played = Math.max(1, s.wave - start + 1), clean = Math.min(1, (s.ev.flaw || 0) / played); return Math.round(w * 1.1 * (0.75 + 0.6 * clean + 0.05 * mm) * (s.mod ? s.mod.shardK : 1)); }
  const liveShards = (s, ui) => ui.shards;
  // ---------------------------------------------------------------- daily challenge, missions and mastery (v2.0): reasons to come back
  const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const dailySeed = () => { let h = Math.imul(dayKey(), 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h % 900000) + 1000; };
  const DAILY_BONUS = 10;
  function loadDaily() { const d0 = { day: dayKey(), best: 0, wave: 0, paid: 0, runs: 0 }; try { const o = JSON.parse(store("gyre.daily") || "{}"); return o && o.day === dayKey() && typeof o.best === "number" ? o : d0; } catch (_) { return d0; } }
  const MIS = {
    kills: { t: (n) => "Block " + n + " enemies in one run", n: [40, 80, 150], sh: [6, 10, 16] },
    wave: { t: (n) => "Reach wave " + n, n: [5, 8, 11, 14, 17, 20], sh: [5, 8, 12, 16, 22, 28] },
    flaw: { t: (n) => "Clear " + n + " waves without a hit in one run", n: [2, 4, 7], sh: [6, 10, 16] },
    mult: { t: (n) => "Reach the ×" + n + " multiplier", n: [3, 4, 5], sh: [5, 8, 12] },
    power: { t: (n) => "Collect " + n + " powerups in one run", n: [2, 4, 6], sh: [6, 10, 14] },
    total: { t: (n) => "Block " + n + " enemies in total", n: [200, 500, 1000], sh: [8, 14, 22] },
    type: { t: (n, ty) => "Block " + n + " " + ((ENEMY_INFO[ty] || [ty.toUpperCase()])[0]) + " in one run", n: [4, 8, 12], sh: [7, 11, 15] },
  };
  const MIS_TYPES = ["swift", "drifter", "splitter", "mine", "bouncer", "zigzag", "phantom", "orbiter"];
  function newMission(ui, used) {
    const seenT = MIS_TYPES.filter((t) => V.seen && V.seen.has(t)), kinds = Object.keys(MIS).filter((k) => !used.includes(k) && (k !== "type" || seenT.length));
    const k = kinds[Math.floor(Math.random() * kinds.length)] || "kills", M = MIS[k], skill = Math.min(M.n.length - 1, Math.floor((V.st.runs || 0) / 12));
    let lv = Math.min(M.n.length - 1, Math.max(0, skill - 1 + Math.floor(Math.random() * 2)));
    if (k === "wave") { lv = M.n.findIndex((n) => n > (ui.bestwave || 0)); if (lv < 0) lv = M.n.length - 1; }
    const m = { k, lv, n: M.n[lv], sh: M.sh[lv], best: 0 }; if (k === "type") m.ty = seenT[Math.floor(Math.random() * seenT.length)]; if (k === "total") m.base = V.st.kills || 0; return m;
  }
  function loadMis(ui) { if (V.mis && V.mis.list) return V.mis; let o = null; try { o = JSON.parse(store("gyre.mis") || "null"); } catch (_) {} const list = o && Array.isArray(o.list) ? o.list.filter((m) => m && MIS[m.k] && typeof m.n === "number") : [];
    while (list.length < 3) list.push(newMission(ui, list.map((m) => m.k))); V.mis = { list, done: (o && o.done) || 0, sel: 0, rects: [], conf: 0 }; saveMis(); return V.mis; }
  function saveMis() { if (V.mis) store("gyre.mis", JSON.stringify({ list: V.mis.list, done: V.mis.done })); }
  const misText = (m) => MIS[m.k].t(m.n, m.ty);
  function misProg(m, s) { if (m.k === "kills") return s.ev.kills; if (m.k === "wave") return s.wave; if (m.k === "flaw") return s.ev.flaw || 0; if (m.k === "mult") return s.mmax || 1; if (m.k === "power") return s.ev.pw || 0; if (m.k === "total") return (V.st.kills || 0) - (m.base || 0); if (m.k === "type") return (s.ev.kBy && s.ev.kBy[m.ty]) || 0; return 0; }
  // called when a single-player run ends (death or quit). Pays completed missions and the daily bonus, returns lines to show.
  function settleRun(s, ui) {
    if (!s || s.zen || s.mp || s.coop) return [];
    const out = [], mi = loadMis(ui);
    mi.list.forEach((m, i) => { const p = misProg(m, s); m.best = Math.max(m.best || 0, Math.min(p, m.n)); if (p >= m.n) { ui.shards += m.sh; V.st.shardsEarned += m.sh; out.push("MISSION DONE  ·  +" + m.sh + " ◆"); mi.done++; mi.list[i] = newMission(ui, mi.list.map((x) => x.k)); } });
    if (s.daily) { const d = loadDaily(); d.runs++; if (s.score > d.best) { d.best = s.score; d.wave = s.wave; } if (!d.paid) { d.paid = 1; ui.shards += DAILY_BONUS; V.st.shardsEarned += DAILY_BONUS; out.push("DAILY BONUS  ·  +" + DAILY_BONUS + " ◆"); } store("gyre.daily", JSON.stringify(d)); }
    store("gyre.shards", String(ui.shards)); saveMis(); return out;
  }
  // mastery: an endless shard sink once the tree is done. Each rank adds 5% to end-of-run bonus coins.
  const masteryRank = () => { const v = +(store("gyre.mastery") || 0); return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; };
  const masteryCost = (r) => 40 + 20 * r;
  function masteryBuy(ui) { const mi = V.mis, r = masteryRank(), c = masteryCost(r); if (ui.shards < c) { FX.nope(); mi.msg = "NEED " + (c - ui.shards) + " MORE SHARDS"; mi.msgT = 1.8; return; }
    if (!(mi.conf > performance.now())) { mi.conf = performance.now() + 3000; FX.nav(); return; } mi.conf = 0; ui.shards -= c; store("gyre.shards", String(ui.shards)); store("gyre.mastery", String(r + 1)); FX.buy(); mi.msg = "MASTERY RANK " + (r + 1) + "!"; mi.msgT = 2; }
  function drawMissions(ui, k) {
    const { ctx, W, u, L, Rr, Tp, FG, DIM, F, veil, shardIcon } = k, mi = loadMis(ui); veil(0.66); mi.rects.length = 0;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText("MISSIONS", L, Tp + u * 0.5); ctx.fillStyle = DIM; ctx.font = F(700, u * 0.62); ctx.fillText(mi.done + " completed  ·  ◆ " + ui.shards, L, Tp + u * 1.4);
    const cw = Math.min(Math.min(Rr, W - L) - L, u * 26), x = L, avail = k.B - (Tp + u * 2.2), ch = Math.max(44, Math.min(u * 3.2, (avail - u * 0.5 * 4) / 5)); let y = Tp + u * 2.2;
    mi.list.forEach((m) => { rrect(ctx, x, y, cw, ch, 12); ctx.fillStyle = "rgba(12,16,34,.85)"; ctx.fill(); ctx.strokeStyle = "rgba(143,228,255,.45)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(800, fitSz(ctx, F, 800, misText(m), Math.min(u * 0.8, ch * 0.3), cw - u * 5)); ctx.fillText(misText(m), x + u * 0.7, y + ch * 0.42);
      const bw = cw - u * 5.2, fr = Math.min(1, (m.k === "total" ? Math.max(0, (V.st.kills || 0) - (m.base || 0)) : m.best || 0) / m.n); rrect(ctx, x + u * 0.7, y + ch * 0.64, bw, Math.max(4, ch * 0.12), 3); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fill(); if (fr > 0) { rrect(ctx, x + u * 0.7, y + ch * 0.64, Math.max(6, bw * fr), Math.max(4, ch * 0.12), 3); ctx.fillStyle = "#8fe4ff"; ctx.fill(); }
      ctx.textAlign = "right"; ctx.fillStyle = shardCol(); ctx.font = F(900, Math.min(u * 0.95, ch * 0.34)); ctx.fillText("+" + m.sh, x + cw - u * 1.3, y + ch * 0.6); shardIcon(x + cw - u * 0.85, y + ch * 0.48, u * 0.3); y += ch + u * 0.5; });
    const d = loadDaily(); rrect(ctx, x, y, cw, ch, 12); ctx.fillStyle = "rgba(40,32,8,.8)"; ctx.fill(); ctx.strokeStyle = "rgba(255,210,77,.55)"; ctx.stroke(); ctx.textAlign = "left"; ctx.fillStyle = "#ffd24d"; ctx.font = F(800, Math.min(u * 0.8, ch * 0.3)); ctx.fillText("DAILY CHALLENGE", x + u * 0.7, y + ch * 0.42); ctx.fillStyle = FG; ctx.font = F(600, fitSz(ctx, F, 600, "x", Math.min(u * 0.6, ch * 0.24), cw)); ctx.fillText(d.best ? "today's best " + d.best + " (wave " + d.wave + ")  ·  same run for everyone, no upgrades" : "same run for everyone today, no upgrades  ·  first run +" + DAILY_BONUS + " ◆", x + u * 0.7, y + ch * 0.75); y += ch + u * 0.5;
    const r = masteryRank(), c = masteryCost(r), mr = { x, y, w: cw, h: ch }; mi.rects[0] = mr; const sel = mi.sel === 0, conf = mi.conf > performance.now();
    btn(k, mr, conf ? "TAP AGAIN TO BUY  ·  " + c + " ◆" : "MASTERY ★" + r + "   ·   next rank " + c + " ◆", { sel, col: "#d49aff", left: true, sub: "each rank: +5% bonus coins at the end of a run", size: Math.min(u * 0.85, ch * 0.32) });
    if (mi.msgT > 0) { ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.8); ctx.fillText(mi.msg, x + cw / 2, Math.min(k.B - u * 0.2, y + ch + u * 1.1)); }
  }
  // shard blue disappears on the light styles: use a deep blue there (or the ink colour on the 4-shade Pocket style)
  const shardCol = () => T.light ? (T.pal ? T.fg : "#1f63c4") : "#4aa8ff"; // shards are only paid out by the end-of-run finale
  const upStr = () => Object.keys(loadUp()).join(",");

  // ---------------------------------------------------------------- particles, rings, coins
  function burst(x, y, col, n, speed, life) { n = Math.ceil(n * 0.6); if (V.parts.length > 260) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = speed * (0.35 + Math.random() * 0.8); V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: life * (0.6 + Math.random() * 0.5), m: life, c: col, s: 1.5 + Math.random() * 2.5 }); } }
  function sburst(x, y, col, n, speed, life, sz) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = speed * (0.3 + Math.random()); V.sp.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, l: life * (0.6 + Math.random() * 0.6), m: life, c: col, s: (2 + Math.random() * 3) * (sz || 1) }); } }
  function ring(x, y, r0, r1, life, col, w) { V.rings.push({ x, y, r0, r1, l: life, m: life, c: col, w: w || 3 }); }
  function text(x, y, t, col, size, life) { V.texts.push({ x, y, t, c: col, s: size || 16, l: life || 0.9, m: life || 0.9 }); }
  function flyCoins(ui, lx, ly, total) {
    const n = Math.min(26, total * 3), sx = ui.ox + (CX + lx) * ui.scale, sy = ui.oy + (CY + ly) * ui.scale; let left = total; V.pending += total;
    for (let i = 0; i < n; i++) { const val = i === n - 1 ? left : Math.floor(total / n); left -= val; const a = Math.random() * TAU, sp = (110 + Math.random() * 130) * Math.max(0.8, ui.scale * 0.9); V.coins.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: -i * 0.04, val, ph: Math.random() * 6 }); }
  }
  function coinTarget(ui) { const m = Math.min(ui.w, ui.h), u = Math.max(13, Math.min(30, m * 0.045)), pad = Math.max(14, m * 0.035); return [pad + ui.inset.l + u * 0.5, pad + ui.inset.t + u * 0.9 + u * 2.55 - u * 0.2]; }

  function consume(s, ui) {
    const quiet = ui.mode === "menu" || ui.mode === "shop";
    for (const e of s.fx) {
      if (ui.mode === "play" && V.st) { if (e.k === "kill") { V.st.kills++; V.st.byType[e.type] = (V.st.byType[e.type] || 0) + 1; if (e.combo > V.st.bestCombo) V.st.bestCombo = e.combo; } else if (e.k === "hit") V.st.hits++; else if (e.k === "shock") V.st.shocks++; else if (e.k === "power") V.st.powers++; }
      const [x, y] = e.r !== undefined ? pos(e.a, e.r) : [0, 0];
      // carriers: bomb blasts, coin payouts, ward armour
      if (e.k === "bomb") { burst(x, y, "#ff8a3c", 40, 260, 0.6); burst(x, y, "#fff2c0", 16, 180, 0.35); ring(x, y, 4, e.R, 0.4, "#ff8a3c", 6); ring(x, y, 2, e.R * 0.7, 0.25, "#fff", 3); if (!quiet) { FX.boom(); V.shake = Math.max(V.shake, 6); if (e.n > 0 && V.texts.length < 6) text(x, y - 16, "BOOM ×" + e.n, "#ffb070", 20, 1); } }
      else if (e.k === "cpay") { burst(x, y, "#ffd24d", 18, 160, 0.5); if (!quiet) { flyCoins(ui, x, y, e.coins); FX.coin(); if (V.texts.length < 6) text(x, y - 16, "+" + e.coins + " COINS", "#ffd24d", 16, 0.9); } }
      else if (e.k === "zap") { burst(x, y, PCOL.laser, 10, 160, 0.4); if (!quiet) FX.bolt(); }
      else if (e.k === "buddy") { if (!quiet && V.texts.length < 6) { const [bx, by] = pos(0, 0); text(bx, by - 30, e.left ? "BUDDY SHRINKS" : "BUDDY LOST", PCOL.buddy, 15, 1); } }
      else if (e.k === "ward") { ring(x, y, 4, 34, 0.4, "#7ad0ff", 4); if (!quiet) { FX.armour(); if (V.texts.length < 6) text(x, y - 16, "+ARMOUR", "#9fd2ff", 16, 0.9); } }
      if (e.k === "kill") {
        burst(x, y, T.col[e.type] || "#fff", e.type === "splitter" || e.type === "mine" || e.type === "hive" ? 22 : 11, 150, 0.55);
        if (!quiet) { if (e.type === "star") FX.star(); else FX.kill(e.combo, e.type); if ((e.pts >= 3 || e.mult > 1) && V.texts.length < 6) text(x, y - 10, "+" + e.pts, e.type === "star" ? T.col.star : T.light ? T.fg : "#eaffff", e.mult > 1 ? 20 : 15, 0.8); }
        if (!quiet) { ring(x, y, 2, 20, 0.2, T.light ? T.fg : "#ffffff", 3.5); ring(x, y, 6, 30, 0.32, T.col[e.type] || "#fff", 2); } // every block gets a crisp white pop where it landed
        if (!quiet && e.coins >= 4) { flyCoins(ui, x, y, e.coins); V.shake = Math.max(V.shake, 2); ring(x, y, 6, 34, 0.35, T.col[e.type] || "#fff", 3); }
      } else if (e.k === "hit" && !quiet) { if (ui.mode === "play" || ui.mode === "over") V.lastHit = { type: e.type, el: e.el };
        FX.hit(); FX.buzz(45); if (!ui.reduced) { V.shake = 9; ui.freeze = 4; } V.hitFlash = 1; V.heartP = 1; burst(0, 0, "#ff5a5a", 26, 220, 0.7); ring(0, 0, 20, 90, 0.45, "#ff5a5a", 4);
      } else if (e.k === "armour") { FX.armour(); FX.buzz(30); burst(0, 0, PCOL.armour, 24, 200, 0.6); text(0, -50, e.left ? "ARMOUR  " + e.left + " LEFT" : "ARMOUR BROKEN", PCOL.armour, 15, 1.2); if (!ui.reduced) V.shake = 8; V.flash = 0.6; ring(0, 0, 24, 70, 0.4, PCOL.armour, 3); }
      else if (e.k === "boom") { burst(...pos(e.a, e.r), "#ffb4a0", 30, 260, 0.8); ring(...pos(e.a, e.r), 8, 60, 0.45, "#ffb4a0", 4); if (!quiet) FX.boom(); }
      else if (e.k === "split") { burst(x, y, T.col.splitter, e.big ? 22 : 14, 160, 0.5); ring(x, y, 4, e.big ? 40 : 26, 0.35, T.col.splitter, 2); if (!quiet) FX.split(); }
      else if (e.k === "bounce") { burst(x, y, T.col[e.type] || "#fff", 14, 130, 0.4); ring(x, y, 4, 30, 0.3, "#fff", 3); text(x, y - 14, "BOUNCE", "#fff", 11, 0.6); if (!quiet) FX.tick(); }
      else if (e.k === "sentinel") { ring(0, 0, 12, 120, 0.5, PCOL.sentinel, 4); text(0, -62, "SENTINEL OUT", PCOL.sentinel, 14, 1.2); burst(0, 0, PCOL.sentinel, 16, 160, 0.5); if (!quiet) FX.power("sentinel"); }
      else if (e.k === "dive") { ring(x, y, 24, 6, 0.35, "#ff8ad8", 2); if (!quiet) FX.warn(); }
      else if (e.k === "shock") { const col = PCOL.sword; ring(0, 0, 10, e.rad, 0.5, col, 8); ring(0, 0, 6, e.rad * 0.7, 0.4, "#fff", 3); burst(0, 0, col, 28, 240, 0.6); V.flash = 0.8; if (!ui.reduced) V.shake = Math.max(V.shake, 7); if (!quiet) FX.shock(); }
      else if (e.k === "lastchance") { V.flash = 1; V.hitFlash = 1; V.nova = 1; ring(0, 0, 10, 300, 0.8, "#ff6b7d", 10); ring(0, 0, 6, 220, 0.6, "#fff", 4); text(0, -60, "LAST CHANCE", "#ff6b7d", 20, 1.8); if (!ui.reduced) V.shake = 18; burst(0, 0, "#ff6b7d", 40, 280, 1); if (!quiet) { FX.power("armour"); FX.buzz([40, 30, 100]); } }
      else if (e.k === "status") { text(0, -48, ELNAME[e.el], ELCOL[e.el], 15, 1); burst(0, 0, ELCOL[e.el], 16, 150, 0.5); V.hitFlash = Math.max(V.hitFlash, 0.4); if (!quiet) { FX.nope(); FX.buzz(20); } }
      else if (e.k === "warn") { V.warns.push({ a: e.a, l: 0.65 }); FX.warn(); }
      else if (e.k === "tick") FX.tick();
      else if (e.k === "armed") FX.armed();
      else if (e.k === "heal") { FX.heal(); V.flash = 1; V.heartP = 1; text(0, -46, "+1 LIFE", "#7dff9c", 18, 1.4); burst(0, 0, "#7dff9c", 20, 120, 0.8); ring(0, 0, 10, 60, 0.6, "#7dff9c", 3); }
      else if (e.k === "power") { if (ui.mode === "play" && !V.seen.has("pw:" + e.p)) { V.seen.add("pw:" + e.p); store("gyre.seen", [...V.seen].join(",")); } burst(x, y, PCOL[e.p] || "#fff", 22, 170, 0.7); ring(x, y, 6, 40, 0.45, PCOL[e.p] || "#fff", 3); text(x, y - 14, PNAME[e.p] || e.p, PCOL[e.p] || "#fff", 15, 1.3); FX.power(e.p); FX.buzz(20); }
      else if (e.k === "nova") { V.flash = 1; V.nova = 1; if (!ui.reduced) V.shake = 10; }
      else if (e.k === "bolt") { V.bolts.push({ x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, l: 0.25 }); FX.bolt(); }
      else if (e.k === "wave") { V.banner = { t: "WAVE " + e.w, l: 1.8, m: 1.8 }; FX.wave(); }
      else if (e.k === "clear") { FX.clear(e.flawless); if (e.flawless) text(0, 54, "FLAWLESS", T.col.shield, 16, 1.5); if (!quiet && e.coins) flyCoins(ui, 0, 0, e.coins); ring(0, 0, 20, 200, 0.7, T.col.shield, 2); }
      else if (e.k === "dead") { FX.dead(); FX.buzz([80, 40, 140]); if (!ui.reduced) V.shake = 24; burst(0, 0, T.col.core, 50, 300, 1.2); ring(0, 0, 10, 240, 0.9, T.col.core, 6); }
    }
    s.fx.length = 0;
  }

  // ---------------------------------------------------------------- recording (playtest)
  let dbp = null; const getDb = () => dbp || (dbp = (root.claude && root.claude.use ? root.claude.use("db") : Promise.resolve(null)).catch(() => null));
  const rle = (log) => { const o = []; let cur = 0, n = 0; for (const h of log) { if (h === cur) n++; else { o.push(n); cur = h; n = 1; } } o.push(n); return o.join(","); };
  async function save(s, ui, fin) {
    try { const db = await getDb(); if (!db || !ui.log || ui.log.length < 60) return;
      await db.collection(DEV ? "runs-dev" : "runs").doc(ui.runId).set({ ver: "r8", dev: DEV, startWave: s.startWave || 1, mode: s.zen ? "zen" : "classic", up: Object.keys(s.up || {}).join(","), shards: s.shards, theme: ui.theme, pw: s.ev.pw, coins: s.coins, absorbed: s.ev.absorbed, at: Date.now(), seed: s.seed, rle: rle(ui.log), ticks: ui.log.length, score: s.score, wave: s.wave, lives: s.lives, final: !!fin, deathBy: s.deathBy || "", kills: s.ev.kills, hits: s.ev.hits, shocks: s.ev.shocks, bounces: s.ev.bounces,
        inp: ui.inp, screen: { w: ui.w, h: ui.h, coarse: matchMedia("(pointer:coarse)").matches } }); } catch (_) {}
  }

  // ---------------------------------------------------------------- death replay
  function rpBuild(s, ui) {
    if (!ui.log || ui.log.length < 120) { V.rp = null; return; }
    const log = ui.log, n = log.length, st = Math.max(0, n - 540), r = C.init(s.seed, { up: s.up, zen: s.zen, start: s.startWave, coop: !!s.coop }), l2 = s.coop ? ui.log2 : null;
    for (let i = 0; i < st; i++) C.step(r, !!log[i], !!(l2 && l2[i]));
    r.fxOn = true; r.fx.length = 0; V.rp = { s: r, i: st, n, hold: 0, log, log2: l2 }; V.trail.length = 0;
  }
  function rpFrame(ui) {
    const rp = V.rp; if (!rp) return;
    if (rp.s.over || rp.i >= rp.n) { if (++rp.hold > 50) rpBuild(rp.s, ui); return; }
    rp.acc = (rp.acc || 0) + ui.set.rspeed; FX.off = true; for (; rp.acc >= 1 && !rp.s.over && rp.i < rp.n; rp.acc--) { const q = rp.i++; C.step(rp.s, !!rp.log[q], !!(rp.log2 && rp.log2[q])); } consume(rp.s, ui); FX.off = false;
    V.trail.push({ th: rp.s.th, r: rp.s.r }); if (V.trail.length > 9) V.trail.shift();
  }

  // ---------------------------------------------------------------- menu + shop input. Pointer: tap selects/acts, hold on the selected item buys. Keys / single switch: tap = next, hold = select.
  const HOLD_MS = 450, GAME_VERSION = "2.1.1 TIDAL";
  // checkpoints: you can start a run from any wave that is a multiple of 5, plus 1, once you have reached it
  const cpList = (ui) => { const out = [1]; for (let w = 6; w <= ui.bestwave; w += 5) out.push(w); return out; };
  const PAGE_IDS = { main: ["play", "skills", "styles", "codex", "settings", "replays", "back"], play: ["single", "zen", "wave", "coop", "coopopp", "vs", "vsopp", "daily", "missions", "bots", "back"] };
  const menuList = () => PAGE_IDS[V.menu.page] || PAGE_IDS.main;
  const PAGE_COL = { main: [90, 140, 255], play: [70, 255, 150] };
  const PAGE_CAM = { main: { z: 1, tl: 1, rot: 0 }, play: { z: 1.38, tl: 0.78, rot: 0.17 } };
  const BACKSCR = new Set(["codex", "replays", "settings", "stats", "log", "missions"]);
  V.lg = { scroll: 0, max: 0, drag: null, cache: null };
  const hitSmall = (rects, p) => { let b = -1, ba = 1e12; rects.forEach((r, i) => { if (r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h && r.w * r.h < ba) { ba = r.w * r.h; b = i; } }); return b; };
  function menuPage(ui, pg, dir) { const m = V.menu; V.navAt = performance.now(); m.prev = m.page; m.page = pg; m.dir = dir; m.tr = 0; m.sel = 0; m.t = 0; m.pulse = 1; V.hold.pending = false; V.hold.release = true; FX.glide(); }
  function menuBack(ui) { if (V.menu.page !== "main") menuPage(ui, "main", -1); else { V.title.t = 0; FX.glide(); ui.go("title"); } }
  const shopItems = () => ["tab:tree", "tab:styles", "exit"].concat(V.shop.tab === "styles" ? ORDER.concat(["cw"]) : NODES);
  const hit = (rects, p) => { for (let i = 0; i < rects.length; i++) { const r = rects[i]; if (r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return i; } return -1; };
  function startPick(ui) { const l = cpList(ui), i = Math.max(0, l.indexOf(ui.startWave)); ui.startWave = l[(i + 1) % l.length]; store("gyre.sw", String(ui.startWave)); }
  function menuAct(ui, id) {
    if (id === "play") return menuPage(ui, "play", 1);
    if (id === "back") return menuBack(ui);
    FX.nav();
    if (id === "single") { ui.mp = null; ui.startGame(V.menu.zen ? "zen" : "classic"); }
    else if (id === "zen") { V.menu.zen = !V.menu.zen; store("gyre.zen", V.menu.zen ? "1" : "0"); }
    else if (id === "wave") { if (cpList(ui).length < 2) FX.nope(); else startPick(ui); }
    else if (id === "coop" || id === "vs") { ui.mp = { kind: id, ai: V.menu.opp[id] === "bot", ctrl: ui.set.mpc ? "mk" : "split" }; ui.startGame("classic"); }
    else if (id === "coopopp" || id === "vsopp") { const k = id === "coopopp" ? "coop" : "vs"; V.menu.opp[k] = V.menu.opp[k] === "friend" ? "bot" : "friend"; store("gyre.opp", JSON.stringify(V.menu.opp)); }
    else if (id === "skills") ui.openShop("tree");
    else if (id === "styles") ui.openShop("styles");
    else if (id === "codex") { V.cx.sel = 0; ui.go("codex"); }
    else if (id === "bots") startBots(ui);
    else if (id === "daily") { ui.mp = null; ui.dailySeed = dailySeed(); ui.startGame("daily"); }
    else if (id === "missions") { loadMis(ui).sel = 0; ui.go("missions"); }
    else if (id === "replays") { V.rep.sel = 0; V.rep.page = 0; V.rep.confirm = -1; ui.go("replays"); }
    else if (id === "settings") { V.setm.sel = 0; ui.go("settings"); }
  }
  function pointerDown(ui) {
    const h = V.hold; if (performance.now() - (V.navAt || 0) < 280) { h.release = true; return; } h.release = false;
    if (BACKSCR.has(ui.mode) && V.back.rect && ui.lastPtr && hit([V.back.rect], ui.lastPtr) === 0) { h.release = true; FX.nav(); if (ui.mode === "log") logBack(ui); else if (ui.mode === "stats") ui.go("settings"); else ui.toMenu(); return; }
    if (ui.mode === "log") { if (ui.lastPtr) V.lg.drag = { y0: ui.lastPtr.y, s0: V.lg.scroll }; h.release = true; return; }
    if (ui.mode === "stats") { h.release = true; ui.go("settings"); return; }
    if (ui.mode === "codex") { const i = hit(V.cx.rects, ui.lastPtr); h.release = true; if (i === CODEX.length) ui.toMenu(); else if (i >= 0) { V.cx.sel = i; FX.nav(); } return; }
    if (ui.mode === "bots") { botPointer(ui); return; }
    if (ui.mode === "missions") { const mi = loadMis(ui); if (mi.rects[0] && hit(mi.rects, ui.lastPtr) === 0) { mi.sel = 0; h.release = true; masteryBuy(ui); } return; }
    if (ui.mode === "settings") { const sm = V.setm; if (sm.pageRect && hit([sm.pageRect], ui.lastPtr) === 0) { const pg = Math.floor(sm.sel / sm.per); sm.sel = ((pg + 1) % sm.pages) * sm.per; h.release = true; FX.nav(); return; } const i = hit(V.setm.rects, ui.lastPtr); if (i >= 0) { V.setm.sel = i; h.release = true; setCycle(ui, setRows()[i]); } return; }
    if (ui.mode === "replays") { const r = V.rep, p = ui.lastPtr, inR = (q) => q && p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h; h.release = true;
      if (inR(r.ctl.back)) { ui.toMenu(); return; } if (inR(r.ctl.prev)) { r.sel = Math.max(0, (r.page - 1) * repPage(ui)); FX.nav(); return; } if (inR(r.ctl.next)) { r.sel = Math.min(r.list.length - 1, (r.page + 1) * repPage(ui)); FX.nav(); return; }
      for (const i in r.del) if (inR(r.del[i])) { if (r.confirm === +i) { r.list.splice(+i, 1); storeReplays(); r.confirm = -1; r.sel = Math.min(r.sel, r.list.length - 1); FX.nope(); } else { r.confirm = +i; r.sel = +i; FX.nav(); } return; }
      for (const i in r.rects) if (inR(r.rects[i])) { r.confirm = -1; if (r.sel === +i) startWatch(ui, +i); else { r.sel = +i; FX.nav(); } return; } return; }
    if (ui.mode === "watch") { const w = V.watch, p = ui.lastPtr, inR = (q) => q && p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h; h.release = true; if (!w) return;
      if (inR(V.wrects[0])) { ui.go("replays"); return; } if (inR(V.wrects[1])) { w.speed = RSPEEDS[(RSPEEDS.indexOf(w.speed) + 1) % RSPEEDS.length]; FX.nav(); return; } if (inR(V.wrects[2])) { w.paused = !w.paused; FX.nav(); return; }
      if (inR(V.wrects[6])) { gifToggle(ui); return; }
      if (inR(V.wrects[5])) { const own = ORDER.filter((q) => ui.owned.includes(q) || DEV), i = own.indexOf(w.theme); w.theme = own[(i + 1) % own.length]; FX.nav(); return; }
      if (inR(V.wrects[3])) { const bar = V.wrects[4]; watchSeek(Math.floor(clamp((p.x - bar.x) / bar.w, 0, 1) * w.n)); V.trail.length = 0; } return; }
    if (ui.mode === "menu") { const i = hitSmall(V.menu.rects, ui.lastPtr); if (i >= 0) { V.menu.sel = i; h.release = true; menuAct(ui, menuList()[i]); } return; }
    const sh = V.shop, i = hit(sh.rects, ui.lastPtr); if (i < 0) return; const id = shopItems()[i];
    if (id === "exit" || id === "cw" || id.startsWith("tab:")) { sh.sel = i; h.release = true; shopAct(ui); return; }
    if (i !== sh.sel) { sh.sel = i; if (sh.tab === "styles") sh.themeSel = ORDER.indexOf(id); FX.nav(); h.release = true; sh.hint = 0; return; }
    h.pressAt = performance.now(); h.pending = true; h.ptr = true;
  }
  function keyDown() { const h = V.hold; h.release = false; h.pressAt = performance.now(); h.pending = true; h.ptr = false; }
  const KEYNAV = new Set(["menu", "settings", "shop", "codex", "replays", "bots", "stats", "log", "watch", "missions"]);
  function holdFrame(ui, n, next, act) {
    const h = V.hold;
    // keyboard conventions on top of the one-button scheme: Enter selects, arrows step forwards/backwards
    if (V.keyIntent) { const ki = V.keyIntent; V.keyIntent = null; h.pending = false; h.p = 0; h.release = false;
      if (ki === "act") act(); else if (ki === "next") next(); else if (ki === "prev") { const was = FX.off; FX.off = true; for (let i = 0; i < Math.max(0, n - 1); i++) next(); FX.off = was; FX.nav(); } return; }
    if (h.pending) {
      const el = performance.now() - h.pressAt;
      if (ui.held) { h.p = Math.min(1, el / HOLD_MS); if (el >= HOLD_MS) { act(); h.pending = false; h.p = 0; h.release = true; } }
      else { if (!h.release) { if (h.ptr) V.shop.hint = 1.4; else next(); } h.pending = false; h.p = 0; h.release = false; }
    } else if (h.release && !ui.held) h.release = false;
  }

  // ---------------------------------------------------------------- shop actions
  function pvState() {
    if (V.shop.pv) return V.shop.pv; const s = C.init(1, { up: { o2: 1, d5: 1 } }); s.wave = 12; s.t = 1000; s.nospawn = true; s.shots = []; s.swCd = 360;
    const list = ["dart", "swift", "drifter", "splitter", "mine", "star", "bouncer", "zigzag", "phantom", "orbiter", "hive", "brute", "charger", "gnat", "juggernaut", "dart", "wide", "armour", "sword"];
    list.forEach((t, i) => { const Tt = TYPES[t]; s.shots.push({ type: t, a: i * 0.74 + 0.2, r: 112 + (i % 3) * 36, v: 0, t0: 0, size: Tt.size, hp: Tt.hp || 1, phase: 1, el: i === 15 ? "fire" : undefined, armed: t === "mine" ? 980 : 0 }); });
    s.armour = 2; return (V.shop.pv = s);
  }
  function shopAct(ui) {
    const sh = V.shop, id = shopItems()[sh.sel];
    if (id === "exit") { ui.toggleShop(); return; }
    if (id === "tab:styles" || id === "tab:tree") { sh.tab = id.slice(4); sh.sel = 3; sh.t = 0; if (sh.tab === "styles") sh.sel = 3 + Math.max(0, ORDER.indexOf(ui.theme)), sh.themeSel = ORDER.indexOf(ui.theme); FX.nav(); return; }
    if (id === "cw") { const bid = ORDER[sh.themeSel]; if (!ui.owned.includes(bid)) { FX.nope(); sh.msg = "BUY THE STYLE FIRST"; return; }
      const open = cwOpen(bid), cur = V.cw[bid] || 0; if (open <= 1) { FX.nope(); sh.msg = "NEXT COLOURWAY AT " + CW_NEED[1] + " WAVES  ·  " + (V.tw[bid] || 0) + " SO FAR"; return; }
      V.cw[bid] = (cur + 1) % open; saveMore(); FX.nav(); sh.msg = cwName(bid, V.cw[bid]).toUpperCase() + " COLOURWAY"; if (V.cw[bid] === 0 && open < 3) sh.msg += "  ·  NEXT AT " + CW_NEED[open] + " WAVES"; return; }
    const rc = sh.rects[sh.sel], cx = rc ? rc.x + rc.w / 2 : ui.w / 2, cy = rc ? rc.y + rc.h / 2 : ui.h / 2;
    if (sh.tab === "styles") {
      const th = THEMES[id];
      if (ui.owned.includes(id)) { setTheme(ui, id); FX.nav(); sh.msg = th.name.toUpperCase() + " EQUIPPED"; sburst(cx, cy, "#7dff9c", 14, 200, 0.7); }
      else if (ui.coins >= th.price) { ui.coins -= th.price; ui.owned.push(id); store("gyre.coins", String(ui.coins)); store("gyre.owned", ui.owned.join(",")); setTheme(ui, id); FX.buy(); sh.msg = "UNLOCKED  " + th.name.toUpperCase(); V.flash = 1; sburst(cx, cy, "#ffd24d", 46, 380, 1.2); sburst(cx, cy, "#fff", 18, 260, 0.9); }
      else { FX.nope(); sh.msg = "NEED " + (th.price - ui.coins) + " MORE COINS"; }
    } else {
      const n = NODE[id], up = loadUp(), why = lockWhy(n, ui);
      if (up[id]) { const lane = C.UPG[n.lane];
        if (V.off.has(id)) { if (n.i > 0 && V.off.has(lane[n.i - 1].id)) { FX.nope(); sh.msg = "TURN ON " + lane[n.i - 1].name.toUpperCase() + " FIRST"; } else { V.off.delete(id); saveOff(); FX.buy(); sh.msg = n.name.toUpperCase() + "  ON"; } }
        else { let c = 0; for (let q = n.i + 1; q < lane.length; q++) if (up[lane[q].id] && !V.off.has(lane[q].id)) c++; for (let q = n.i; q < lane.length; q++) V.off.add(lane[q].id); saveOff(); FX.nav(); sh.msg = n.name.toUpperCase() + "  OFF" + (c ? "  ·  AND " + c + " THAT NEED IT" : ""); } }
      else if (why) { FX.nope(); sh.msg = why; }
      else { ui.shards -= n.cost; store("gyre.shards", String(ui.shards)); up[id] = 1; store("gyre.up", upStr()); FX.buy(); sh.msg = "UNLOCKED  " + n.name.toUpperCase(); sh.pulse[id] = 1; sburst(cx, cy, LANECOL[n.lane], 44, 340, 1.1); sburst(cx, cy, "#fff", 14, 220, 0.8); V.flash = 0.6; }
    }
    sh.msgT = 1.8;
  }
  // first skill the player can buy right now (index into NODES), or -1
  function affordNode(ui) { const up = loadUp(); for (let i = 0; i < NODES.length; i++) { const n = NODES[i]; if (!up[n.id] && !lockWhy(n, ui)) return i; } return -1; }
  // touch player? (last input was a touch, or nothing yet on a touch-first device). Keyboard presses set lastPtr to null.
  const isTouch = (ui) => ui.lastPtr ? ui.lastPtr.type === "touch" : ui.lastPtr === undefined && typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
  function lockWhy(n, ui) {
    const up = loadUp(); if (n.i > 0 && !up[C.UPG[n.lane][n.i - 1].id]) return "BUY " + C.UPG[n.lane][n.i - 1].name.toUpperCase() + " FIRST";
    if (n.best && ui.bestwave < n.best) return "REACH WAVE " + n.best + " FIRST (BEST " + ui.bestwave + ")";
    if (ui.shards < n.cost) return "NEED " + (n.cost - ui.shards) + " MORE SHARDS"; return null;
  }

  // per-frame ageing of particles, texts, shake etc. (shared by single player and each side of versus)
  function fxTick(dt) {
      for (const p of V.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.l -= dt; } V.parts = V.parts.filter((p) => p.l > 0);
      for (const p of V.sp) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy = p.vy * 0.95 + 300 * dt; p.l -= dt; } V.sp = V.sp.filter((p) => p.l > 0);
      for (const t of V.texts) { t.y -= 22 * dt; t.l -= dt; } V.texts = V.texts.filter((t) => t.l > 0);
      for (const r of V.rings) r.l -= dt; V.rings = V.rings.filter((r) => r.l > 0);
      for (const w of V.warns) w.l -= dt; V.warns = V.warns.filter((w) => w.l > 0);
      for (const b of V.bolts) b.l -= dt; V.bolts = V.bolts.filter((b) => b.l > 0);
      if (V.gif.msgT > 0 && !V.gif.rec && !V.gif.busy) V.gif.msgT -= dt; V.shake *= Math.pow(0.001, dt); if (V.shake < 0.3) V.shake = 0; V.flash *= Math.pow(0.02, dt); V.hitFlash *= Math.pow(0.03, dt); V.nova *= Math.pow(0.02, dt); V.bump *= Math.pow(0.01, dt); V.heartP *= Math.pow(0.02, dt);
      if (V.banner) { V.banner.l -= dt; if (V.banner.l <= 0) V.banner = null; }
      if (V.toast) { V.toast.l -= dt; if (V.toast.l <= 0) V.toast = null; }
  }

  // ---------------------------------------------------------------- game object
  const G = {
    key: DEV ? "gyre.dev" : "gyre", LW, LH, bg: "#080b17", init: (seed, o) => { const d = !!(o && o.daily), s = C.init(seed, { up: d ? {} : effUp(), zen: !d && !!(o && o.zen), start: d ? 1 : o && o.start, shardFrom: !d && o && o.start > 1 ? V.bestwave || 0 : 0 }); if (d) s.daily = true; return s; }, step: C.step, isOver: C.isOver, score: C.score,
    onAnyPress(s, ui) { FX.init(ui); ensure(ui); const m = ui.mode;
      if (m === "title") { const th = ui.lastPtr ? hit(V.title.rects, ui.lastPtr) : -1; if (th === 0) { titleStyle(ui, 1); return true; } if (th === 1) { goHub(); return true; } if (th === 2) { FX.nav(); V.lg.scroll = 0; V.logFrom = "title"; ui.go("log"); return true; } ui.go("menu"); V.menu.t = 0; V.menu.pulse = 1; FX.glide(); return true; }
      if (m === "over") { if (V.fin && ui.time - V.fin.t0 < 3.4) { if (ui.time - V.fin.t0 > 0.8) { V.fin.t0 = ui.time - 3.4; ui.overAt = performance.now() + 250; } return true; } if (ui.lastPtr) { const i = hit(V.over.rects, ui.lastPtr); if (i >= 0) { overAct(ui, i); return true; } } return false; }
      if (m === "menu" || m === "shop" || m === "replays" || m === "settings" || m === "stats" || m === "codex" || m === "bots" || m === "watch" || m === "log") { if (ui.lastPtr) pointerDown(ui); else keyDown(); } return false; },
    onKey(code, ui) { if (ui.mode === "title" && code === "Escape") { goHub(); return true; }
      if (KEYNAV.has(ui.mode)) { const ki = code === "Enter" || code === "NumpadEnter" ? "act" : code === "ArrowDown" || code === "ArrowRight" ? "next" : code === "ArrowUp" || code === "ArrowLeft" ? "prev" : null; if (ki) { V.keyIntent = ki; return true; } } if (BACKSCR.has(ui.mode) && ui.mode !== "log" && (code === "Escape" || code === "Backspace")) { if (ui.mode === "stats") ui.go("settings"); else ui.toMenu(); return true; }
      if (ui.mode === "log") { const pg = ui.h * 0.7; if (code === "ArrowDown" || code === "PageDown" || code === "Space") V.lg.scroll = Math.min(V.lg.max, V.lg.scroll + (code === "ArrowDown" ? 60 : pg)); else if (code === "ArrowUp" || code === "PageUp") V.lg.scroll = Math.max(0, V.lg.scroll - (code === "ArrowUp" ? 60 : pg)); else if (code === "Escape" || code === "Backspace" || code === "KeyQ") logBack(ui); return true; }
      if (ui.mode === "menu" && (code === "Escape" || code === "Backspace" || code === "KeyQ")) { menuBack(ui); return true; } if (code === "KeyR" && ui.mode === "over") { saveReplay(root.__lab.state, ui); return true; } if (code === "KeyR" && ui.mode === "play" && root.__lab.state && root.__lab.state.zen) { saveReplay(root.__lab.state, ui); V.toast = { t: V.over.msg, sub: "", c: "#7ad0ff", l: 2, m: 2 }; return true; } return false; },
    onScreen(ui, m) { V.navAt = performance.now(); V.hold.pending = false; V.hold.release = true; if (m === "menu") { V.menu.t = 0; V.menu.tr = 1; if (V.menu.page !== "main") V.menu.page = "main"; if (!V.gh.cells.length) ghInit(); } if (m === "settings") V.setm.sel = 0; if (m === "title") { V.title.t = 0; V.tbg = null; } if (m === "replays") V.rep.confirm = -1; },
    onGesture(ui) { FX.init(ui); },
    onPointerMove(ui) { onBotMove(ui); const d = V.lg.drag; if (d && ui.mode === "log") { if (ui.held && ui.lastPtr) V.lg.scroll = Math.max(0, Math.min(V.lg.max, d.s0 + d.y0 - ui.lastPtr.y)); else V.lg.drag = null; } },
    onWheel(dy, ui) { if (ui.mode === "log") V.lg.scroll = Math.max(0, Math.min(V.lg.max, V.lg.scroll + dy)); },
    onStart(s, ui) { ensure(ui); V.lastHit = null; FX.duck(false); V.parts.length = V.texts.length = V.warns.length = V.trail.length = V.bolts.length = V.coins.length = V.rings.length = 0; V.banner = null; V.toast = null; V.hitFlash = 0; V.pending = 0; V.rp = null; ui.credited = 0; ui.shCred = 0; ui.twCred = 0; ui.menuSaved = 0; V.st.runs++; if (s.zen) V.st.zenRuns++; V.st.themeRuns[ui.theme] = (V.st.themeRuns[ui.theme] || 0) + 1; FX.init(ui); FX.setTrack(ui.set.track); FX.droneOn(true); V.sfx = ui.reduced ? 0.35 : 0.9; FX.start(); ghInit(); },
    onOver(s, ui) { FX.level(0); FX.droneOn(false); FX.duck(true); V.texts.length = 0; V.toast = null; V.banner = null; V.pending = 0; V.coins.length = 0; commit(s, ui); V.fin = null;
      if (!s.zen) { const mm = s.mmax || 1, sh = runShards(s), cn = Math.round((s.score / 40 * (0.6 + 0.2 * mm) + s.wave * 3) * (1 + 0.05 * masteryRank())); ui.shards += sh; ui.coins += cn; store("gyre.shards", String(ui.shards)); store("gyre.coins", String(ui.coins)); V.st.shardsEarned += sh; V.st.coinsEarned += cn; V.fin = { t0: ui.time, sh, cn, mm, boom: 0 }; ui.overAt = performance.now() + 3500; } { const ms = settleRun(s, ui); if (ms.length) { V.over.msg = ms.join("    "); V.over.msgT = 5; } } if (!s.zen) V.st.deaths++; if (ui.inp) for (const k in ui.inp) V.st.inp[k] += ui.inp[k] ? 1 : 0; saveMore(); save(s, ui, true); rpBuild(s, ui); },
    onPause(ui) { FX.droneOn(false); const st = root.__lab && root.__lab.state; if (st && ui.log) { commit(st, ui); saveMore(); save(st, ui, false); } }, onResume() { FX.droneOn(true); },
    onMute(ui) { FX.mute(ui.muted); },
    onMenu(ui) { FX.level(0); FX.duck(false); FX.droneOn(false); V.watch = null; V.hold.pending = false; V.hold.release = true; V.rp = null; const st = root.__lab && root.__lab.state; if (st && st.zen && !st.mp && ui.log && ui.log.length >= 600 && ui.replaySaved !== ui.runId) saveReplay(st, ui); /* zen has no game over, so leaving the run saves it as a replay */ ui.mp = null; if (st && !st.mp && !st.coop && ui.log && ui.runId && ui.menuSaved !== ui.runId) { ui.menuSaved = ui.runId; V.pending = 0; V.coins.length = 0; commit(st, ui); if (!st.zen && !st.over) { const sh = runShards(st); if (sh > 0) { ui.shards += sh; V.st.shardsEarned += sh; store("gyre.shards", String(ui.shards)); V.menu.soon = { t: 2.4, txt: "+" + sh + " SHARDS FROM THAT RUN" }; } const ms = settleRun(st, ui); if (ms.length) V.menu.soon = { t: 3, txt: ms[0] }; saveMore(); } save(st, ui, false); } },
    onShop(ui, open) { ensure(ui); const sh = V.shop; if (open) { sh.tab = ui.shopTab || "tree"; ui.shopTab = null; sh.t = 0; sh.msgT = 0; sh.hint = 0; V.hold.pending = false; V.hold.release = true; sh.themeSel = Math.max(0, ORDER.indexOf(ui.theme)); sh.scroll = sh.themeSel; sh.sel = sh.tab === "styles" ? 3 + sh.themeSel : 3; if (sh.tab === "tree") { const ai = sh.pick >= 0 ? sh.pick : affordNode(ui); if (ai >= 0) sh.sel = 3 + ai; } sh.pick = -1; FX.init(ui); } },
    attract(s, ui) {
      s.nospawn = true; s.fxOn = true; s.lives = P.LIVES; s.over = false;
      C.step(s, s.t % 220 < 70);
      if (s.t % 110 === 20) { const ts = ["dart", "swift", "drifter", "bouncer", "zigzag"], ty = ts[(s.t / 110 | 0) % ts.length]; s.shots.push({ type: ty, a: ((s.t * 0.37) % 6.28), r: P.SPAWN_R, v: 70, t0: s.t, size: TYPES[ty].size, hp: TYPES[ty].hp || 1 }); }
    },
    onFrame(s, ui, dt) {
      ensure(ui); if (V.sfx > 0) V.sfx = Math.max(0, V.sfx - dt); 
      if (s.fxOn) consume(s, ui); else s.fx.length = 0;
      fxTick(dt);
      const [tx, ty] = coinTarget(ui);
      for (const c of V.coins) { c.t += dt; if (c.t < 0) continue;
        if (c.t < 0.38) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.9; c.vy = c.vy * 0.9 + 260 * dt; }
        else { const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1, sp = 520 + (c.t - 0.38) * 1700; c.x += (dx / d) * Math.min(d, sp * dt); c.y += (dy / d) * Math.min(d, sp * dt); if (d < 14 || c.t > 2.2) { c.done = 1; V.pending = Math.max(0, V.pending - c.val); V.bump = 1; FX.coin(); } } }
      V.coins = V.coins.filter((c) => !c.done);
      if (ui.mode === "play") {
        V.st.secs += dt;
        V.trail.push({ th: s.th, r: s.r }); if (V.trail.length > 9) V.trail.shift(); FX.stance(s.r);
        if (!V.toast) for (const sh of s.shots) { if (!sh.cr || s.t - sh.t0 > 30 || V.seen.has("cr:" + sh.cr)) continue; const ce = CODEX.find((c) => c.id === "cr:" + sh.cr); V.seen.add("cr:" + sh.cr); store("gyre.seen", [...V.seen].join(",")); V.toast = { t: "NEW  " + ce.name, sub: ce.line, c: sh.cr === "bomb" ? "#ff8a3c" : sh.cr === "coin" ? "#ffd24d" : "#7ad0ff", l: 3.6, m: 3.6 }; break; }
        if (!V.toast) for (const sh of s.shots) { if (TYPES[sh.type].power || s.t - sh.t0 > 30) continue; const k = sh.el ? "el:" + sh.el : sh.type;
          if (!V.seen.has(k) && (sh.el || ENEMY_INFO[sh.type])) { V.seen.add(k); store("gyre.seen", [...V.seen].join(",")); V.toast = sh.el ? { t: "NEW  " + ELNAME[sh.el], sub: ELHELP[sh.el], c: ELCOL[sh.el], l: 3.6, m: 3.6 } : { t: "NEW  " + ENEMY_INFO[sh.type][0], sub: ENEMY_INFO[sh.type][1], c: T.col[sh.type] || "#fff", l: 3.6, m: 3.6 }; break; } }
      } else if (ui.mode === "menu") { V.trail.push({ th: s.th, r: s.r }); if (V.trail.length > 9) V.trail.shift(); V.menu.t += dt; V.menu.pulse = Math.max(0, V.menu.pulse - dt * 1.6); if (V.tbg) titleFrame(ui, dt); if (ui.set.bg) ghStep(dt); if (V.menu.soon) { V.menu.soon.t -= dt; if (V.menu.soon.t <= 0) V.menu.soon = null; } holdFrame(ui, menuList().length, () => { V.menu.sel = (V.menu.sel + 1) % menuList().length; FX.nav(); }, () => menuAct(ui, menuList()[V.menu.sel])); }
      else if (ui.mode === "title") { V.title.t += dt; titleFrame(ui, dt); }
      else if (ui.mode === "codex") holdFrame(ui, CODEX.length + 1, () => { V.cx.sel = (V.cx.sel + 1) % (CODEX.length + 1); FX.nav(); }, () => ui.toMenu());
      else if (ui.mode === "bots") { botFrame(ui, dt); holdFrame(ui, BOT_KEYS.length, () => { V.bots.ksel = (V.bots.ksel + 1) % BOT_KEYS.length; FX.nav(); }, () => botAct(ui, BOT_KEYS[V.bots.ksel])); }
      else if (ui.mode === "stats") holdFrame(ui, 1, () => ui.go("settings"), () => ui.go("settings"));
      else if (ui.mode === "log") holdFrame(ui, 1, () => { V.lg.scroll = Math.min(V.lg.max, V.lg.scroll + ui.h * 0.7); if (V.lg.scroll >= V.lg.max - 1) V.lg.scroll = 0; }, () => logBack(ui));
      else if (ui.mode === "settings") holdFrame(ui, setRows().length, () => { V.setm.sel = (V.setm.sel + 1) % setRows().length; FX.nav(); }, () => setCycle(ui, setRows()[V.setm.sel]));
      else if (ui.mode === "replays") { const r = V.rep, n = r.list.length + 1; holdFrame(ui, n, () => { r.sel = (r.sel + 1) % n; FX.nav(); }, () => { if (r.sel >= r.list.length) ui.toMenu(); else startWatch(ui, r.sel); }); }
      else if (ui.mode === "watch") { watchFrame(ui, dt); holdFrame(ui, 2, () => { const w = V.watch; if (w) { w.speed = RSPEEDS[(RSPEEDS.indexOf(w.speed) + 1) % RSPEEDS.length]; FX.nav(); } }, () => ui.go("replays")); }
      else if (ui.mode === "over") { rpFrame(ui); if (V.over.msgT > 0) V.over.msgT -= dt; }
      else if (ui.mode === "missions") { const mi = loadMis(ui); if (mi.msgT > 0) mi.msgT -= dt; holdFrame(ui, 2, () => { mi.sel = (mi.sel + 1) % 2; FX.nav(); }, () => { if (mi.sel === 0) masteryBuy(ui); else ui.toMenu(); }); }
      else if (ui.mode === "shop") {
        const sh = V.shop, pv = pvState(), n = shopItems().length; sh.t += dt; sh.msgT -= dt; sh.hint -= dt;
        pv.sa += dt * 1.4; pv.th = (pv.th + dt * 2.1) % TAU; pv.r = 95 + 35 * Math.sin(ui.time * 1.4); for (const o of pv.shots) { if (o.type !== "mine") o.a += dt * 0.16; if (o.type === "phantom") o.ghost = ui.time % 2 > 1.3; }
        sh.scroll += (sh.themeSel - sh.scroll) * Math.min(1, dt * 10); for (const k in sh.pulse) { sh.pulse[k] -= dt * 1.4; if (sh.pulse[k] <= 0) delete sh.pulse[k]; }
        holdFrame(ui, n, () => { sh.sel = (sh.sel + 1) % n; while (shopItems()[sh.sel].startsWith("tab:")) sh.sel = (sh.sel + 1) % n; const id = shopItems()[sh.sel]; if (sh.tab === "styles" && ORDER.includes(id)) sh.themeSel = ORDER.indexOf(id); FX.nav(); }, () => shopAct(ui));
      }
    },

    // ---------------------------------------------------------------- world
    draw(ctx, s0, ui) {
      V.keepT = T; const inShop = ui.mode === "shop";
      if (inShop && V.shop.tab === "styles" && ORDER[V.shop.themeSel]) T = THEMES[ORDER[V.shop.themeSel]];
      if ((ui.mode === "title" || (ui.mode === "menu" && V.tbg)) && THEMES[titleTheme(ui)]) T = THEMES[titleTheme(ui)]; if (ui.mode === "watch" && V.watch && THEMES[V.watch.theme]) T = THEMES[V.watch.theme]; // saved replays can be viewed in any style you own
      if (ui.cv) { const tid = Object.keys(THEMES).find((q) => THEMES[q] === T) || "classic", f = cwFilter(tid, Math.min(V.cw[tid] || 0, cwOpen(tid) - 1)); if (V.curF !== f) { ui.cv.style.filter = f; V.curF = f; } }
      if (ui.cv) { const bl = ui.mode === "play" && V.sfx > 0 && !ui.reduced && !isTouch(ui) ? 8 * Math.pow(V.sfx / 0.9, 2) : 0, base = V.curF && V.curF !== "none" ? V.curF : ""; if (bl > 0.4) { ui.cv.style.filter = (base + " blur(" + bl.toFixed(1) + "px)").trim(); V.blurOn = 1; } else if (V.blurOn) { ui.cv.style.filter = base; V.blurOn = 0; } }
      const fin = ui.mode === "over" && V.fin && ui.time - V.fin.t0 < 3.4, over = ui.mode === "over", watching = ui.mode === "watch" && V.watch, ov = over ? overLayout(ui) : null;
      const s = inShop ? pvState() : over && V.rp && !fin ? V.rp.s : watching ? V.watch.s : (ui.mode === "title" || ui.mode === "menu") && V.tbg ? V.tbg.s : s0;
      const R = Math.hypot(ui.w, ui.h) / ui.scale / 2 + 40, w = s.wave || 0, tc = T.col, [g0, g1] = T.bg(w), t = ui.time;
      const gx = ctx.createRadialGradient(CX, CY, 10, CX, CY, R); gx.addColorStop(0, g0); gx.addColorStop(1, g1); ctx.fillStyle = gx; ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      const shk = V.shake * (ui.set ? ui.set.shake : 1), sx = shk ? (Math.random() - 0.5) * shk : 0, sy = shk ? (Math.random() - 0.5) * shk : 0;
      ctx.save(); ctx.translate(sx, sy);
      // gentle camera sway: the whole scene drifts and tilts a hair (setting can switch it off)
      const swy = ui.set && ui.set.sway && !ui.reduced && ui.mode !== "over" && ui.mode !== "shop" ? 1 : 0;
      if (swy) { ctx.translate(CX, CY); ctx.rotate(0.006 * Math.sin(t * 0.31)); ctx.translate(-CX + Math.sin(t * 0.23) * 3.5, -CY + Math.cos(t * 0.19) * 3); }
      const dX = 0, dY = 0; // the core stays put; the background rings are what drift
      if (T.fog) for (let i = 0; i < 3; i++) { const fx = CX + Math.sin(t * 0.12 + i * 2.1) * 160, fy = CY + Math.cos(t * 0.09 + i * 1.7) * 140, fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 200); fg.addColorStop(0, "rgba(120,170,90,.10)"); fg.addColorStop(1, "rgba(120,170,90,0)"); ctx.fillStyle = fg; ctx.fillRect(fx - 200, fy - 200, 400, 400); }
      if (T.rays) for (let i = 0; i < 4; i++) { const a = -1.57 + (i - 1.5) * 0.35 + Math.sin(t * 0.2 + i) * 0.05, g = ctx.createLinearGradient(CX, CY - 300, CX + Math.cos(a) * 500, CY - 300 + Math.sin(a) * 500); g.addColorStop(0, "rgba(255,255,255,.045)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(CX - 20, CY - 320); ctx.lineTo(CX + 20, CY - 320); ctx.lineTo(CX + Math.cos(a) * 520 + 90, CY - 320 + Math.sin(a) * -520 * -1 + 520); ctx.lineTo(CX + Math.cos(a) * 520 - 90, CY - 320 + 520); ctx.fill(); }
      if (T.sun) { const sg = ctx.createLinearGradient(0, CY - 20, 0, CY + 140); sg.addColorStop(0, "#fffb96"); sg.addColorStop(1, "#ff71ce"); ctx.globalAlpha = 0.4; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(CX, CY + 40, 100, 0, 7); ctx.fill(); ctx.globalAlpha = 0.4; ctx.fillStyle = g1; for (let i = 0; i < 6; i++) ctx.fillRect(CX - 130, CY + 40 + i * 18 + (t * 4) % 18 - 18, 260, 2 + i * 1.3); ctx.globalAlpha = 1; }
      if (T.grid) { ctx.strokeStyle = "rgba(255,255,255,.10)"; ctx.lineWidth = 1; for (let i = -400; i <= 400; i += 40) { ctx.beginPath(); ctx.moveTo(CX + i, CY - R); ctx.lineTo(CX + i, CY + R); ctx.moveTo(CX - R, CY + i); ctx.lineTo(CX + R, CY + i); ctx.stroke(); } }
      if (T.ruled) { ctx.strokeStyle = "rgba(70,100,170,.18)"; ctx.lineWidth = 1; for (let y = -500; y <= 500; y += 28) { ctx.beginPath(); ctx.moveTo(CX - R, CY + y); ctx.lineTo(CX + R, CY + y); ctx.stroke(); } ctx.strokeStyle = "rgba(220,90,90,.35)"; ctx.beginPath(); ctx.moveTo(CX - 190, CY - R); ctx.lineTo(CX - 190, CY + R); ctx.stroke(); }
      if (T.candy) { ctx.fillStyle = "rgba(255,255,255,.35)"; for (let i = -600; i < 600; i += 60) for (let j = -600; j < 600; j += 60) circ(ctx, CX + i + (j % 120 ? 30 : 0), CY + j, 6), ctx.fill(); }
      for (const st of V.stars) {
        const k = T.stars;
        if (k === "none" || k === "paper") continue;
        if (k === "spore") { const yy = ((st.y - t * (4 + st.s * 4)) % 1800 + 1800) % 1800 - 900 + CY; ctx.globalAlpha = 0.18 + 0.2 * Math.sin(t + st.p); ctx.fillStyle = "#b9e48a"; circ(ctx, st.x + Math.sin(t * 0.5 + st.p) * 8, yy, st.s * 1.1); ctx.fill(); }
        else if (k === "pixel") { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + st.p); ctx.fillStyle = "#33ff66"; ctx.fillRect(Math.round(st.x / 3) * 3, Math.round(st.y / 3) * 3, 3, 3); }
        else if (k === "neon") { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + st.p); ctx.fillStyle = st.p > 3 ? "#ff3cbe" : "#3cf0ff"; ctx.fillRect(st.x, st.y, st.s + 0.6, st.s + 0.6); }
        else if (k === "bubbles") { const yy = ((st.y - t * (10 + st.s * 14)) % 1800 + 1800) % 1800 - 900 + CY; ctx.globalAlpha = 0.35; ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1; circ(ctx, st.x + Math.sin(t + st.p) * 10, yy, st.s * 3 + 1); ctx.stroke(); }
        else if (k === "embers") { const yy = ((st.y - t * (30 + st.s * 30)) % 1800 + 1800) % 1800 - 900 + CY; ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 8 + st.p); ctx.fillStyle = st.p > 3 ? "#ffb02e" : "#ff5a1e"; ctx.fillRect(st.x + Math.sin(t * 2 + st.p) * 14, yy, st.s + 0.5, st.s + 0.5); }
        else if (k === "snow") { const yy = ((st.y + t * (14 + st.s * 10)) % 1800 + 1800) % 1800 - 900 + CY; ctx.globalAlpha = 0.8; ctx.fillStyle = "#fff"; circ(ctx, st.x + Math.sin(t * 0.7 + st.p) * 14, yy, st.s * 1.2); ctx.fill(); }
        else if (k === "sprinkles") { ctx.globalAlpha = 0.9; ctx.save(); ctx.translate(st.x, st.y); ctx.rotate(st.p); ctx.fillStyle = `hsl(${st.p * 60},85%,60%)`; ctx.fillRect(-4, -1.2, 8, 2.4); ctx.restore(); }
        else if (k === "dust") { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 0.8 + st.p); ctx.fillStyle = T.light ? "rgba(60,50,40,1)" : "#e8f0e0"; ctx.fillRect(st.x + Math.sin(t * 0.2 + st.p) * 6, st.y, st.s * 0.8, st.s * 0.8); }
        else { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 1.5 + st.p); ctx.fillStyle = "#cfd8ff"; ctx.fillRect(st.x, st.y, st.s, st.s); }
      } ctx.globalAlpha = 1;
      // the shop preview is shrunk and lifted so it never sits behind the card strip
      if (inShop) { const g = shopGeom(ui); if (V.shop.tab === "tree") { ctx.fillStyle = "rgba(0,0,0,0)"; } else { const k = Math.min(1, g.availPx / (440 * ui.scale)), dy = (g.availTop + g.availPx / 2 - ui.oy) / ui.scale - CY, dx = (g.pvx - ui.ox) / ui.scale - CX; ctx.translate(CX + dx, CY + dy); ctx.scale(k, k); ctx.translate(-CX, -CY); } }
      if (fin) { const a = ui.time - V.fin.t0, e = (q) => q * q * (3 - 2 * q), z = a < 1.5 ? 1 + 1.7 * e(a / 1.5) : 1 + 1.7 * (1 - e(Math.min(1, (a - 1.7) / 1.0))); ctx.translate(CX, CY); ctx.scale(z, z); ctx.translate(-CX, -CY); } // the camera pushes in on the core, then eases back out
      if (over && !fin) { // game over: the replay is shrunk into its frame on the left (top on portrait) and clipped to it
        const f = ov.frame; ctx.beginPath(); ctx.roundRect((f.x - ui.ox) / ui.scale, (f.y - ui.oy) / ui.scale, f.w / ui.scale, f.h / ui.scale, 14 / ui.scale); ctx.clip();
        ctx.translate(CX + ov.dx, CY + ov.dy); ctx.scale(ov.k, ov.k); ctx.translate(-CX, -CY);
      }
      { camStep(ui); let zx = 1; if (ui.mode === "play" && V.sfx > 0) { const e = V.sfx / 0.9; zx = 1 + 0.35 * e * e; } camApply(ctx, ui, zx); }
      ctx.translate(CX, CY);
      if (T.radar) { const a0 = (t * 1.6) % TAU; for (let i = 0; i < 16; i++) { ctx.fillStyle = `rgba(60,255,150,${0.08 * (1 - i / 16)})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0 - i * 0.06 - 0.06, a0 - i * 0.06); ctx.fill(); } ctx.strokeStyle = "rgba(120,255,190,.7)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * R, Math.sin(a0) * R); ctx.stroke(); }
      if (T.spoke) { ctx.strokeStyle = `rgba(${T.ring},.10)`; ctx.lineWidth = 1; for (let i = 0; i < T.spoke; i++) { const a = i / T.spoke * TAU + t * 0.03; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 55, Math.sin(a) * 55); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke(); } }
      ctx.lineWidth = T.tubeRings ? 2 : 1.2; if (T.dotRing) ctx.setLineDash([2, 5]); const ra = T.light ? 0.3 : 1;
      // the rings are alive: each breathes and drifts a little on its own, so the backdrop moves while the core stays still
      { let ri = 0; for (let r = 55; r < R; r += 55, ri++) { const rr = r + 4 * Math.sin(t * 0.45 + ri * 0.9), ox2 = Math.sin(t * 0.17 + ri * 1.3) * (3 + ri * 1.4), oy2 = Math.cos(t * 0.14 + ri * 1.1) * (3 + ri * 1.2); ctx.strokeStyle = `rgba(${T.ring},${(r < 230 ? 0.13 : 0.06) * ra * (T.tubeRings ? 1.6 : 1)})`; if (T.tubeRings) { ctx.shadowColor = `rgba(${T.ring},1)`; ctx.shadowBlur = 8; } ctx.beginPath(); ctx.arc(ox2, oy2, rr, 0, 7); ctx.stroke(); } } ctx.shadowBlur = 0; ctx.setLineDash([]);
      if (ui.set && ui.set.bg && !ui.mp && (ui.mode === "menu") && V.gh.cells.length) drawGhosts(ctx, ui, t);
      ctx.strokeStyle = T.light ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.12)"; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.arc(0, 0, P.SPAWN_R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      for (const wn of V.warns) { const [x, y] = pos(wn.a, P.SPAWN_R - 8); ctx.save(); ctx.translate(x, y); ctx.rotate(wn.a + Math.PI); ctx.globalAlpha = Math.min(1, wn.l * 3) * (0.5 + 0.5 * Math.sin(wn.l * 40)); ctx.fillStyle = tc.swift; ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(9, 0); ctx.lineTo(-9, 7); ctx.closePath(); ctx.fill(); ctx.restore(); }
      const pw = s.pw || {}, ak = s.arcK || 1, blade = pw.sword > 0, half = (P.ARC * ak / 2) / s.r, tw = pw.twin > 0, mod = s.mod || {};
      for (let i = 0; i < V.trail.length - 1; i++) { const tt = V.trail[i], f = i / V.trail.length; if (blade) { /* sword: a soft sweep behind the blade instead of the shield trail */ ctx.globalAlpha = f * 0.14; ctx.strokeStyle = PCOL.sword; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(Math.cos(tt.th) * 26, Math.sin(tt.th) * 26); ctx.lineTo(Math.cos(tt.th) * (P.BLADE_R - 14), Math.sin(tt.th) * (P.BLADE_R - 14)); ctx.stroke(); continue; } ctx.globalAlpha = f * 0.22; ctx.strokeStyle = tc.shield; ctx.lineWidth = 8 * f + 2; ctx.beginPath(); ctx.arc(0, 0, tt.r, tt.th - (P.ARC * ak / 2) / tt.r, tt.th + (P.ARC * ak / 2) / tt.r); ctx.stroke(); } ctx.globalAlpha = 1;
      if (pw.reach > 0) { ctx.globalAlpha = 0.16 + 0.06 * Math.sin(t * 8); ctx.strokeStyle = PCOL.reach; ctx.lineWidth = 36; ctx.beginPath(); ctx.arc(0, 0, s.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      if (pw.magnet > 0) { ctx.save(); ctx.strokeStyle = PCOL.magnet; ctx.globalAlpha = 0.25; ctx.lineWidth = 1.5; ctx.setLineDash([4, 8]); ctx.lineDashOffset = -t * 30; for (let r = 60; r < 210; r += 50) { ctx.beginPath(); ctx.arc(0, 0, r, s.th - 0.7, s.th + 0.7); ctx.stroke(); } ctx.setLineDash([]); ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; const mx = Math.cos(s.th) * s.r, my = Math.sin(s.th) * s.r; for (const q of s.shots) if (q.mag) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(Math.cos(q.a) * q.r, Math.sin(q.a) * q.r); ctx.stroke(); } ctx.restore(); }
      if (pw.freeze > 0) { ctx.fillStyle = `rgba(150,230,255,${0.08 + 0.03 * Math.sin(t * 6)})`; ctx.fillRect(-R, -R, R * 2, R * 2); }
      if (pw.laser > 0 && s.lz !== undefined) { const c = Math.cos(s.lz), sn = Math.sin(s.lz), end = P.SPAWN_R + 30, fade = pw.laser < 90 ? (Math.floor(t * 10) % 2 ? 0.35 : 1) : 1; ctx.save(); ctx.globalAlpha = fade; ctx.lineCap = "round"; ctx.shadowColor = PCOL.laser; ctx.shadowBlur = 20; ctx.strokeStyle = PCOL.laser; ctx.lineWidth = 7 + Math.sin(t * 40); ctx.beginPath(); ctx.moveTo(c * P.CORE, sn * P.CORE); ctx.lineTo(c * end, sn * end); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore(); }
      // shields (drawn with the core's slow drift)
      ctx.save(); ctx.translate(dX, dY);
      const st = s.acid > 0 ? ELCOL.acid : s.frost > 0 ? ELCOL.frost : s.volt > 0 ? ELCOL.volt : null, shieldCol = st || (pw.wide > 0 ? PCOL.wide : tc.shield), style = T.shield;
      function arc(th, ghost, short) {
        const hf = short ? half * 0.5 : half; ctx.save(); if (ghost) { const low = pw.twin < 150 && !short; ctx.globalAlpha = low ? (Math.floor(t * 8) % 2 ? 0.15 : 0.7) : short ? 0.4 + 0.15 * Math.sin(t * 3) : 0.7; }
        if (s.volt > 0 && !ghost) ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
        const col = ghost ? (short ? shieldCol : PCOL.twin) : shieldCol, A = () => { ctx.beginPath(); ctx.arc(0, 0, s.r, th - hf, th + hf); };
        if (!ghost) { ctx.strokeStyle = T.light ? "rgba(0,0,0,.25)" : "rgba(125,249,196,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(th) * P.CORE, Math.sin(th) * P.CORE); ctx.lineTo(Math.cos(th) * s.r, Math.sin(th) * s.r); ctx.stroke(); }
        ctx.lineCap = style === "pixel" ? "butt" : "round"; if (ghost) ctx.setLineDash([12, 9]);
        if (style === "tube") { ctx.setLineDash(ghost ? [12, 9] : []); tube(ctx, col, 5, A, 0.9 + 0.1 * Math.sin(t * 29)); }
        else if (style === "paper") { ctx.strokeStyle = "rgba(60,40,10,.3)"; ctx.lineWidth = 10; ctx.save(); ctx.translate(2, 3); A(); ctx.stroke(); ctx.restore(); ctx.strokeStyle = col; ctx.lineWidth = 9; A(); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.5; ctx.lineCap = "butt"; ctx.beginPath(); ctx.arc(0, 0, s.r - 4, th - hf, th + hf); ctx.stroke(); }
        else if (style === "bubble") { ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 14; A(); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, s.r + 6, th - hf, th + hf); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, s.r - 6, th - hf, th + hf); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.globalAlpha *= 0.6; A(); ctx.stroke(); }
        else if (style === "solid") { ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 11; ctx.save(); ctx.translate(3, 4); A(); ctx.stroke(); ctx.restore(); ctx.strokeStyle = col; ctx.lineWidth = 10; A(); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-1, -1.5, s.r - 2, th - hf + 0.04, th + hf - 0.04); ctx.stroke(); }
        else if (style === "line") { ctx.strokeStyle = col; for (let k = 0; k < 2; k++) { ctx.lineWidth = k ? 2 : 4.5; ctx.globalAlpha *= k ? 0.6 : 1; ctx.beginPath(); ctx.arc(k ? 1 : 0, k ? -1 : 0, s.r + (k ? 2 : 0), th - hf, th + hf); ctx.stroke(); } }
        else if (style === "flame") { const f = 1 + 0.18 * Math.sin(t * 23); ctx.shadowColor = "#ff5a1e"; ctx.shadowBlur = 22; ctx.strokeStyle = "#ff5a1e"; ctx.lineWidth = 11 * f; A(); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = "#ffd23a"; ctx.lineWidth = 6; A(); ctx.stroke(); ctx.strokeStyle = "#fff7c0"; ctx.lineWidth = 2.2; A(); ctx.stroke(); }
        else if (style === "ice") { ctx.strokeStyle = "rgba(20,80,130,.8)"; ctx.lineWidth = 11; A(); ctx.stroke(); ctx.strokeStyle = "#e6f8ff"; ctx.lineWidth = 8; A(); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2; A(); ctx.stroke(); }
        else { ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.strokeStyle = col; ctx.lineWidth = style === "pixel" ? 8 : 9; if (style === "pixel" && !ghost) ctx.setLineDash([7, 2]); A(); ctx.stroke(); ctx.shadowBlur = 0; ctx.setLineDash([]);
          if (style === "bone" && !ghost) { ctx.strokeStyle = "rgba(40,36,20,.55)"; ctx.lineWidth = 9; ctx.setLineDash([2, 10]); A(); ctx.stroke(); ctx.setLineDash([]); }
          if (!ghost && style !== "pixel") { ctx.strokeStyle = "#f4fffb"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, s.r, th - hf + 0.02, th + hf - 0.02); ctx.stroke(); } }
        if (ghost && !short) { const mx = Math.cos(th) * s.r, my = Math.sin(th) * s.r, f = Math.max(0, pw.twin / C.PDUR.twin); ctx.setLineDash([]); ctx.lineCap = "round"; ctx.strokeStyle = PCOL.twin; ctx.lineWidth = 3; circ(ctx, mx, my, 11); ctx.globalAlpha *= 0.4; ctx.stroke(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(mx, my, 11, -1.5708, -1.5708 + TAU * f); ctx.stroke(); }
        ctx.restore();
      }
      function sword(th) { const len = P.BLADE_R, c = Math.cos(th), sn = Math.sin(th), nx = -sn, ny = c, wd = 7; ctx.save(); ctx.shadowColor = PCOL.sword; ctx.shadowBlur = 18; ctx.fillStyle = "#fff4e6"; ctx.beginPath(); ctx.moveTo(c * (P.CORE + 10) + nx * wd, sn * (P.CORE + 10) + ny * wd); ctx.lineTo(c * (len - 12) + nx * 2.5, sn * (len - 12) + ny * 2.5); ctx.lineTo(c * (len + 6), sn * (len + 6)); ctx.lineTo(c * (len - 12) - nx * 2.5, sn * (len - 12) - ny * 2.5); ctx.lineTo(c * (P.CORE + 10) - nx * wd, sn * (P.CORE + 10) - ny * wd); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = PCOL.sword; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = "#ffcf9a"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(c * (P.CORE + 12) + nx * 13, sn * (P.CORE + 12) + ny * 13); ctx.lineTo(c * (P.CORE + 12) - nx * 13, sn * (P.CORE + 12) - ny * 13); ctx.stroke(); ctx.restore(); }
      if (tw) arc(s.th + Math.PI, true, false);
      if (mod.aegis && (s.holdRun || 0) <= P.FATIGUE) arc(s.th + Math.PI, true, true);
      if (s.buddy > 0 && !blade && !tw) { const hb = half * (s.buddy > 1 ? 0.5 : 0.25), th = s.th + Math.PI; ctx.save(); ctx.lineCap = "round"; ctx.globalAlpha = 0.8; ctx.shadowColor = PCOL.buddy; ctx.shadowBlur = 12; ctx.strokeStyle = PCOL.buddy; ctx.lineWidth = 7; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(0, 0, s.r, th - hb, th + hb); ctx.stroke(); ctx.restore(); }
      if (blade) sword(s.th); else arc(s.th, false, false);
      if (s.coop) { const h2 = (P.ARC * s.arcK * (pw.magnet > 0 ? 1.55 : 1) / 2) / Math.max(s.r2, 1); ctx.save(); ctx.lineCap = "round"; ctx.shadowColor = "#ff7ad9"; ctx.shadowBlur = 16; ctx.strokeStyle = "#ff7ad9"; ctx.lineWidth = 9; ctx.setLineDash([16, 6]); ctx.beginPath(); ctx.arc(0, 0, s.r2, s.th2 - h2, s.th2 + h2); ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, s.r2, s.th2 - h2 + 0.03, s.th2 + h2 - 0.03); ctx.stroke(); ctx.restore(); }
      // score multiplier: a quarter of the ring just outside the spawn radius, hugging it. It fills as the combo builds; a new tier sends a shockwave out from the number that spreads round the whole circle.
      if (ui.mode === "play" || ui.mode === "paused") { const mu = 1 + Math.min(4, Math.floor((s.combo || 0) / 6)), MR = s.fxOn ? (V.mr || (V.mr = { v: 1, t: -9 })) : { v: mu, t: -9 }; if (mu !== MR.v) { if (mu > MR.v) MR.t = t; MR.v = mu; }
        const RR = P.SPAWN_R + 7, hh = ui.h / ui.scale / 2, a0 = -Math.PI / 2 - 0.62, a1 = -Math.PI / 2 + 0.62, fr = mu >= 5 ? 1 : ((s.combo || 0) % 6) / 6, col = mu > 1 ? tc.shield : "rgba(255,255,255,.4)", ty = -Math.min(RR, hh - 10) + 24;
        ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, RR, a0, a1); ctx.stroke();
        if (fr > 0) { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, RR, a0, a0 + (a1 - a0) * fr); ctx.stroke(); }
                const age = t - MR.t; if (age >= 0 && age < 1.2) { const sp = Math.min(1, age / 0.7), al = Math.max(0, 1 - age / 1.2), ex = 0.62 + (Math.PI - 0.62) * (1 - Math.pow(1 - sp, 2));
          ctx.strokeStyle = "#ffe066"; ctx.shadowColor = "#ffb800"; ctx.shadowBlur = 14; ctx.globalAlpha = al; ctx.lineWidth = 7 * (1 - sp * 0.6) + 1; ctx.beginPath(); ctx.arc(0, 0, RR, -Math.PI / 2 - ex, -Math.PI / 2 + ex); ctx.stroke();
          const pk = 1 + 1.4 * Math.exp(-age * 7); ctx.fillStyle = "#ffe066"; ctx.font = `900 ${Math.round(22 * pk)}px ${T.font}`; ctx.fillText("×" + mu, 0, ty + 8 + age * 10); ctx.shadowBlur = 0; }
        ctx.restore(); }
      // satellites (skill tree) and the sentinel (powerup): shields the player does not steer
      if (mod.sats && (s.holdRun || 0) > P.FATIGUE) { ctx.save(); ctx.globalAlpha = 0.18; } if (mod.sats) for (let i = 0; i < mod.sats; i++) { const a = (s.sa || 0) + (i * TAU) / mod.sats, hh = P.SAT_ARC / 2 / P.SAT_R, A = () => { ctx.beginPath(); ctx.arc(0, 0, P.SAT_R, a - hh, a + hh); }; ctx.save(); ctx.lineCap = "round"; if (style === "tube") tube(ctx, tc.shield, 3, A, 1); else { ctx.shadowColor = tc.shield; ctx.shadowBlur = 10; ctx.strokeStyle = tc.shield; ctx.lineWidth = 4.5; A(); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4; A(); ctx.stroke(); } ctx.restore(); } if (mod.sats && (s.holdRun || 0) > P.FATIGUE) ctx.restore();
      if (pw.sentinel > 0 && s.sent) { if (s.sent.out) { const a = s.sent.a, hh = P.SENT_ARC / 2 / P.SENT_R; ctx.save(); ctx.lineCap = "round"; for (let q = 1; q <= 4; q++) { ctx.globalAlpha = 0.12 * (5 - q); ctx.strokeStyle = PCOL.sentinel; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, P.SENT_R, a - hh - q * 0.07, a + hh + q * 0.07); ctx.stroke(); } ctx.globalAlpha = 1; ctx.shadowColor = PCOL.sentinel; ctx.shadowBlur = 16; ctx.strokeStyle = PCOL.sentinel; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, P.SENT_R, a - hh, a + hh); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, P.SENT_R, a - hh, a + hh); ctx.stroke(); ctx.restore(); }
        else { const a = t * 2.2; ctx.save(); ctx.fillStyle = PCOL.sentinel; ctx.shadowColor = PCOL.sentinel; ctx.shadowBlur = 8; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 6); circ(ctx, Math.cos(a) * 30, Math.sin(a) * 30, 3.5); ctx.fill(); ctx.restore(); } }
      if (s.aim) { const [ax, ay] = pos(s.aim.a, s.aim.r), k = s.aim.k; ctx.save(); ctx.translate(ax, ay); ctx.rotate(t * 2); ctx.strokeStyle = PCOL.aim; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.rotate(1.5708); ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(13, 4); ctx.lineTo(18, 0); ctx.closePath(); ctx.stroke(); } ctx.restore(); ctx.fillStyle = PCOL.aim; ctx.font = "800 10px system-ui"; ctx.textAlign = "center"; ctx.fillText(k > 1.04 ? "FASTER" : k < 0.96 ? "SLOWER" : "", ax, ay - 22); }
      ctx.restore();
      // enemies
      for (const sh of s.shots) {
        if (inShop && V.shop.tab === "tree") break;
        const [x, y] = pos(sh.a, sh.r), sz = sh.size, ty = sh.type;
        if (TYPES[ty].power) { const k = 1 + 0.12 * Math.sin(t * 6), pc = PCOL[ty], age = Math.min(1, (s.t - sh.t0) / 14); ctx.save(); ctx.translate(x, y); ctx.scale(age, age); ctx.translate(-x, -y); ctx.shadowColor = pc; ctx.shadowBlur = 14; ctx.lineWidth = 3; ctx.strokeStyle = pc; circ(ctx, x, y, (sz + 4) * k); ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(8,11,23,.62)"; circ(ctx, x, y, sz + 3); ctx.fill(); icon(ctx, ty, x, y, sz * 0.78, pc); ctx.restore(); continue; }
        if (T.solid) solidEnemy(ctx, T, sh, s, ui, x, y, sz); else drawEnemy(ctx, T, sh, s, ui);
        if (sh.cr) crMark(ctx, sh.cr, x, y, sz, t);
        if (ty === "mine" && sh.armed) { const f = (s.t - sh.armed) / P.MINE_FUSE, blink = Math.sin(f * f * 90) > 0; ctx.strokeStyle = blink ? "#ff5a5a" : "#7a2a2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, sz + 5, -1.5708, -1.5708 + TAU * Math.max(0, 1 - f)); ctx.stroke(); if (!T.zombie) { ctx.fillStyle = blink ? "#ff5a5a" : "#3a1a1a"; ctx.fillRect(x - 3, y - 3, 6, 6); } }
      }
      for (const b of V.bolts) { ctx.strokeStyle = PCOL.chain; ctx.shadowColor = PCOL.chain; ctx.shadowBlur = 10; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.min(1, b.l * 5); ctx.beginPath(); ctx.moveTo(b.x0, b.y0); for (let i = 1; i < 4; i++) { const f = i / 4; ctx.lineTo(b.x0 + (b.x1 - b.x0) * f + (Math.random() - 0.5) * 12, b.y0 + (b.y1 - b.y0) * f + (Math.random() - 0.5) * 12); } ctx.lineTo(b.x1, b.y1); ctx.stroke(); ctx.shadowBlur = 0; } ctx.globalAlpha = 1;
      // core: heartbeat gets faster and sharper as lives run low
      ctx.save(); ctx.translate(dX, dY);
      const lives = s.lives === undefined ? 3 : s.lives, bps = lives > 2 ? 1.1 : lives > 1 ? 1.7 : 2.5, pulse = 1 + 0.035 * Math.sin(t * 4) + 0.055 * Math.pow(Math.max(0, Math.sin(t * bps * Math.PI)), 6), cc = T.core === "lantern" ? "#ffb347" : lives > 2 ? tc.core : lives > 1 ? "#ff9f4d" : "#ff5a5a", CR = P.CORE;
      if (s.inv > 0 && Math.floor(s.inv / 4) % 2) ctx.globalAlpha = 0.35;
      ctx.shadowColor = cc; ctx.shadowBlur = 22; ctx.fillStyle = cc; const ck = T.core;
      if (ck === "orb3d") { const R = CR * pulse; circ(ctx, 0, 0, R); ctx.fill(); ctx.shadowBlur = 0; const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.35, "rgba(255,255,255,0)"); g.addColorStop(0.7, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)"); ctx.fillStyle = g; circ(ctx, 0, 0, R); ctx.fill(); }
      else if (ck === "tube") { ctx.shadowBlur = 0; tube(ctx, cc, 4, () => { ctx.beginPath(); ctx.arc(0, 0, CR * pulse, 0, 7); }, 0.9 + 0.1 * Math.sin(t * 27)); ctx.fillStyle = cc; circ(ctx, 0, 0, CR * 0.38 * pulse); ctx.fill(); }
      else if (ck === "pixel") { poly(ctx, 0, 0, CR * pulse, 8, 0.39); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-CR, -2, CR * 2, 3); ctx.fillRect(-CR, 7, CR * 2, 3); ctx.fillRect(-CR, -11, CR * 2, 3); }
      else if (ck === "lantern") { const fl = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23); circ(ctx, 0, 0, CR * fl); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "#fff3c4"; circ(ctx, 0, 2, CR * 0.5 * fl); ctx.fill(); ctx.strokeStyle = "#3b2a10"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -CR); ctx.lineTo(0, CR); ctx.moveTo(-CR, 0); ctx.lineTo(CR, 0); ctx.stroke(); }
      else if (ck === "radar") { ctx.shadowBlur = 10; ctx.strokeStyle = cc; ctx.lineWidth = 2; for (const k of [1, 0.66, 0.33]) { circ(ctx, 0, 0, CR * k * pulse); ctx.stroke(); } ctx.fillStyle = cc; circ(ctx, 0, 0, 3); ctx.fill(); }
      else if (ck === "paper") { ctx.shadowBlur = 0; ctx.fillStyle = "rgba(60,40,10,.3)"; circ(ctx, 2, 3, CR * pulse); ctx.fill(); ctx.fillStyle = cc; circ(ctx, 0, 0, CR * pulse); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.stroke(); }
      else if (ck === "bubble") { ctx.shadowBlur = 0; ctx.fillStyle = cc; ctx.globalAlpha *= 0.55; circ(ctx, 0, 0, CR * pulse); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, CR * 0.7, 3.6, 4.6); ctx.stroke(); }
      else if (ck === "line") { ctx.shadowBlur = 0; ctx.strokeStyle = cc; ctx.lineWidth = 3; for (let k = 0; k < 2; k++) { circ(ctx, k, -k, CR * pulse); ctx.stroke(); } ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-CR * 0.6, i * 5); ctx.lineTo(CR * 0.6, i * 5 - 3); ctx.stroke(); } }
      else if (ck === "flame") { for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57, fl = 1 + 0.25 * Math.sin(t * 17 + i * 2); ctx.fillStyle = i % 2 ? "#ff7a1a" : "#ffb02e"; circ(ctx, Math.cos(a) * 6, Math.sin(a) * 6 - 3, CR * 0.6 * fl); ctx.fill(); } ctx.fillStyle = "#fff7c0"; circ(ctx, 0, 0, CR * 0.5); ctx.fill(); }
      else if (ck === "ice") { ctx.shadowBlur = 8; ctx.fillStyle = "#fff"; poly(ctx, 0, 0, CR * pulse, 6, t * 0.5); ctx.fill(); ctx.strokeStyle = "#1fa8c9"; ctx.lineWidth = 3; ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(0, 0, CR * pulse, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(-5, -6, 6, 0, 7); ctx.fill(); }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      for (let i = 0; i < (s.armour || 0); i++) { ctx.strokeStyle = PCOL.armour; ctx.shadowColor = PCOL.armour; ctx.shadowBlur = 10; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, CR + 9, i * Math.PI + 0.35 + t * 0.3, i * Math.PI + Math.PI - 0.35 + t * 0.3); ctx.stroke(); } ctx.shadowBlur = 0; ctx.lineCap = "butt";
      if (mod.sw) { const f = clamp(1 - Math.max(0, s.swCd) / mod.swCd, 0, 1), rdy = f >= 1; ctx.strokeStyle = rdy ? `rgba(255,154,90,${0.6 + 0.4 * Math.sin(t * 10)})` : "rgba(255,154,90,.5)"; ctx.lineWidth = rdy ? 3 : 2; ctx.beginPath(); ctx.arc(0, 0, CR + 17, -1.5708, -1.5708 + TAU * f); ctx.stroke(); }
      ctx.restore();
      for (const r of V.rings) { const f = 1 - r.l / r.m; ctx.globalAlpha = Math.max(0, r.l / r.m); ctx.strokeStyle = r.c; ctx.lineWidth = r.w * (1 - f * 0.6); ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - f, 2)), 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
      for (const p of V.parts) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1;
      ctx.textAlign = "center"; for (const tx of V.texts) { ctx.globalAlpha = Math.max(0, Math.min(1, tx.l / tx.m * 1.6)); ctx.fillStyle = tx.c; ctx.font = `800 ${tx.s}px ${T.font}`; ctx.fillText(tx.t, tx.x, tx.y); } ctx.globalAlpha = 1;
      ctx.restore();
      if (V.hitFlash > 0.02) { ctx.fillStyle = `rgba(255,70,70,${V.hitFlash * 0.28})`; ctx.fillRect(CX - R, CY - R, R * 2, R * 2); }
      if (V.nova > 0.02) { ctx.save(); ctx.translate(CX, CY); ctx.strokeStyle = `rgba(255,255,255,${V.nova})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, (1 - V.nova) * 260, 0, 7); ctx.stroke(); ctx.restore(); }
      if (V.flash > 0.02) { ctx.fillStyle = `rgba(125,255,156,${V.flash * 0.12})`; ctx.fillRect(CX - R, CY - R, R * 2, R * 2); }
    },
    drawHUD(ctx, s, ui) { if (V.gif.rec) gifCapture(ui); try { hud(ctx, s, ui); } finally { if (V.keepT) T = V.keepT; } },
  };

  // ---------------------------------------------------------------- two players (versus + co-op). Versus runs two ordinary games side by side; each side keeps its own particles etc. and is drawn into its own half of the screen.
  const MP_UP = (() => { const o = {}; "h1,h2,h3,d1,d2,o1,o2,o3,p1,p2,p3,p4,p5,p6".split(",").forEach((k) => (o[k] = 1)); return o; })(); // the fixed "medium build with everything unlocked" both players use
  const SIDE_KEYS = ["parts", "sp", "texts", "warns", "trail", "bolts", "coins", "rings", "shake", "flash", "hitFlash", "nova", "bump", "heartP", "pending", "banner", "toast"];
  const mkSide = () => ({ parts: [], sp: [], texts: [], warns: [], trail: [], bolts: [], coins: [], rings: [], shake: 0, flash: 0, hitFlash: 0, nova: 0, bump: 0, heartP: 0, pending: 0, banner: null, toast: null });
  V.sides = [mkSide(), mkSide()]; V.mpo = { rects: [], msg: "", until: 0 };
  function useSide(i, fn) { const sd = V.sides[i], keep = {}; for (const k of SIDE_KEYS) { keep[k] = V[k]; V[k] = sd[k]; } try { return fn(); } finally { for (const k of SIDE_KEYS) { sd[k] = V[k]; V[k] = keep[k]; } } }
  const mpOf = (s0, ui) => { const w = ui.mode === "watch" && V.watch ? V.watch.s : s0; return w && w.mp === "vs" ? w : null; };
  function mpAreas(ui) {
    const W = ui.w, H = ui.h, st = H >= W, A = st ? [{ x: 0, y: 0, w: W, h: H / 2 }, { x: 0, y: H / 2, w: W, h: H / 2 }] : [{ x: 0, y: 0, w: W / 2, h: H }, { x: W / 2, y: 0, w: W / 2, h: H }];
    return A.map((a) => { const sc = Math.min(a.w / LW, a.h / LH) * 0.96; return { ...a, scale: sc, ox: a.x + (a.w - LW * sc) / 2, oy: a.y + (a.h - LH * sc) / 2 }; });
  }
  const _init = G.init, _step = G.step, _draw = G.draw, _hud = G.drawHUD, _frame = G.onFrame, _start = G.onStart, _over = G.onOver, _pause = G.onPause, _any = G.onAnyPress;
  G.init = (seed, o) => { const mp = o && o.mp; if (!mp) return _init(seed, o);
    if (mp.kind === "vs") { const m = C.vsInit(seed, { up: MP_UP }); m.a.fxOn = m.b.fxOn = true; return m; }
    return C.init(seed, { up: MP_UP, coop: true }); };
  G.step = (s, h, h2) => (s.mp === "vs" ? C.vsStep(s, h, h2) : C.step(s, h, h2));
  G.isOver = (s) => !!s.over; G.score = (s) => (s.mp || s.coop ? 0 : C.score(s));
  // AI player: the same look-ahead brain the bot arena uses; versus: it plays side B; co-op: it steers the second shield
  const AI_LV = [{ D: 20, sigma: 6, W: 4, depth: 18 }, { D: 12, sigma: 4, W: 8, depth: 26 }, { D: 6, sigma: 2, W: 12, depth: 36, foresight: true }];
  let aiBrain = null, aiFor = null;
  G.mpAI = (s, ui) => { if (aiFor !== s) { aiFor = s; const lv = AI_LV[ui.set.bl | 0] || AI_LV[1]; aiBrain = root.GyreBotlib.brain(C, (s.seed | 0) + 5, s.mp === "vs" ? lv : { ...lv, p2: true, other: () => !!(ui.mp && ui.mp.h1) }); }
    return aiBrain(s.mp === "vs" ? s.b : s); };
  G.onStart = (s, ui) => { if (s.mp !== "vs") return _start(s, ui);
    ensure(ui); V.sides = [mkSide(), mkSide()]; V.parts.length = V.texts.length = V.warns.length = V.trail.length = V.bolts.length = V.coins.length = V.rings.length = 0; V.banner = null; V.toast = null; V.hitFlash = 0; V.pending = 0; V.rp = null; V.mpo = { rects: [], msg: "", until: 0 };
    FX.init(ui); FX.setTrack(ui.set.track); FX.droneOn(true); V.sfx = ui.reduced ? 0.35 : 0.9; FX.start(); };
  G.onOver = (s, ui) => { if (s.mp === "vs") { FX.droneOn(false); FX.dead && FX.dead(); return; } if (s.coop) { FX.droneOn(false); V.pending = 0; V.coins.length = 0; rpBuild(s, ui); return; } _over(s, ui); };
  G.onPause = (ui) => { const st = root.__lab && root.__lab.state; if (st && (st.mp || st.coop)) { FX.droneOn(false); return; } _pause(ui); };
  G.onFrame = (s, ui, dt) => { const m = mpOf(s, ui);
    if (!m) return _frame(s, ui, dt);
    if (ui.mode === "watch") { _frame(s, ui, dt); m.a.fxOn = m.b.fxOn = true; [m.a, m.b].forEach((sd, i) => useSide(i, () => fxTick(dt))); return; }
    ensure(ui); if (V.sfx > 0) V.sfx = Math.max(0, V.sfx - dt);
    [m.a, m.b].forEach((sd, i) => useSide(i, () => { if (sd.fxOn) consume(sd, ui); else sd.fx.length = 0; fxTick(dt); if (ui.mode === "play") { V.trail.push({ th: sd.th, r: sd.r }); if (V.trail.length > 9) V.trail.shift(); } })); };
  function mpLabels(ui) { const mp = ui.mp || {}; if (mp.ai) return ["YOU", "BOT · " + ["NOVICE", "MEDIUM", "PRO"][ui.set.bl | 0]]; if (mp.ctrl === "mk") return ["KEYBOARD", "MOUSE"];
    const coarse = matchMedia("(pointer:coarse)").matches, st = ui.h >= ui.w; return coarse ? (st ? ["TOP", "BOTTOM"] : ["LEFT", "RIGHT"]) : ["LEFT KEYS", "RIGHT KEYS"]; }
  G.draw = (ctx, s0, ui, al) => { const m = mpOf(s0, ui); if (!m) return _draw(ctx, s0, ui, al);
    V.keepT = T; if (ui.mode === "watch" && V.watch && THEMES[V.watch.theme]) T = THEMES[V.watch.theme];
    ctx.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0); const ar = mpAreas(ui);
    [m.a, m.b].forEach((sd, i) => { const a = ar[i], au = Object.create(ui); au.w = a.w; au.h = a.h; au.scale = a.scale; au.ox = a.ox; au.oy = a.oy; au.mode = ui.mode === "over" || ui.mode === "watch" ? "play" : ui.mode; au.mp = ui.mp || {};
      ctx.save(); ctx.beginPath(); ctx.rect(a.x, a.y, a.w, a.h); ctx.clip(); ctx.translate(a.ox, a.oy); ctx.scale(a.scale, a.scale); useSide(i, () => _draw(ctx, sd, au, al)); ctx.restore(); }); };
  G.drawHUD = (ctx, s0, ui) => { const m = mpOf(s0, ui); if (!m) return _hud(ctx, s0, ui);
    try { if (V.gif.rec) gifCapture(ui); const ar = mpAreas(ui), u = geom(ui).u, W = ui.w, H = ui.h, st = H >= W, lab = mpLabels(ui), tc = T.col, F = (w, sz) => `${w} ${sz}px ${T.font}`; ctx.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0); ctx.textBaseline = "alphabetic";
      // divider
      ctx.fillStyle = "rgba(255,255,255,.5)"; if (st) ctx.fillRect(0, H / 2 - 1, W, 2); else ctx.fillRect(W / 2 - 1, 0, 2, H);
      [m.a, m.b].forEach((sd, i) => { const a = ar[i], fs = Math.max(11, Math.min(u * 0.75, a.h * 0.05)), x = a.x + (i === 1 && !st ? 12 : 12), y = a.y + (st && i === 1 ? 6 : 0) + fs * 1.6;
        ctx.textAlign = "left"; ctx.fillStyle = i ? "#ff7ad9" : "#7ad0ff"; ctx.font = F(900, fs); ctx.fillText("P" + (i + 1) + " · " + lab[i], x, y);
        ctx.fillStyle = "#fff"; ctx.font = F(900, fs * 2); ctx.fillText(String(sd.score), x, y + fs * 2.1);
        const ml = sd.maxLives || P.LIVES; ctx.font = F(900, fs * 1.2); for (let q = 0; q < ml; q++) { ctx.fillStyle = q < sd.lives ? "#ff6b7d" : "rgba(255,255,255,.2)"; ctx.fillText("♥", x + q * fs * 1.3, y + fs * 3.7); }
        ctx.textAlign = "right"; ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(800, fs); ctx.fillText("WAVE " + sd.wave, a.x + a.w - 12, y);
        const inc = m.q.filter((e) => e.to === (i ? "b" : "a")).length; if (inc) { ctx.fillStyle = "#ffd24d"; ctx.font = F(900, fs); ctx.fillText("▼ " + inc + " INCOMING", a.x + a.w - 12, y + fs * 1.5); }
        if (sd.over && ui.mode === "play") { ctx.fillStyle = "rgba(5,7,16,.5)"; ctx.fillRect(a.x, a.y, a.w, a.h); ctx.textAlign = "center"; ctx.fillStyle = "#ff6b7d"; ctx.font = F(900, fs * 2.2); ctx.fillText("CORE LOST", a.x + a.w / 2, a.y + a.h / 2); } });
      // sent enemies fly across the divider on an arc
      for (const e of m.q) { const to = e.to === "b" ? 1 : 0, A = ar[1 - to], B = ar[to], p = Math.max(0, Math.min(1, 1 - (e.at - m.t) / m.deliv)), ax = A.x + A.w / 2, ay = A.y + A.h / 2, bx = B.x + B.w / 2, by = B.y + B.h / 2, k = Math.sin(p * Math.PI) * (st ? W : H) * 0.22 * (to ? 1 : -1);
        const x = ax + (bx - ax) * p + (st ? k : 0), y = ay + (by - ay) * p + (st ? 0 : k), col = (e.el && ELCOL[e.el]) || tc[e.type] || "#fff"; ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, Math.max(5, u * 0.45), 0, TAU); ctx.fill(); ctx.restore(); }
      if (ui.mode === "play" && V.sfx > 0) { const e = V.sfx / 0.9; ctx.fillStyle = `rgba(255,255,255,${0.6 * e * e})`; ctx.fillRect(0, 0, W, H); }
      if (ui.mode === "paused") { ctx.fillStyle = "rgba(5,7,16,.6)"; ctx.fillRect(0, 0, W, H); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 2.2); ctx.fillText("PAUSED", W / 2, H / 2); ctx.font = F(600, u * 0.85); ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.fillText("tap or press a key to resume", W / 2, H / 2 + u * 1.4); }
      if (ui.mode === "watch") _hud(ctx, s0, ui);
      if (ui.mode === "over") mpOver(ctx, m, ui, u, F);
      if (ui.mode !== "over") ui.overShown = 0;
    } finally { if (V.keepT) T = V.keepT; } };
  function mpOver(ctx, m, ui, u, F) { const W = ui.w, H = ui.h, a = Math.min(1, (ui.time - (ui.overShown || (ui.overShown = ui.time))) * 2), ai = ui.mp && ui.mp.ai, nm = ["PLAYER 1", ai ? "THE BOT" : "PLAYER 2"];
    ctx.fillStyle = `rgba(5,7,16,${0.55 * a})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a; const cw = Math.min(W * 0.86, u * 22), cx = W / 2, top = H / 2 - u * 7.2;
    ctx.textAlign = "center"; ctx.fillStyle = m.winner === 0 ? "#fff" : m.winner === 1 ? "#7ad0ff" : "#ff7ad9"; ctx.font = F(900, u * 2.2); ctx.fillText(m.winner === 0 ? "DRAW" : nm[m.winner - 1] + " WINS", cx, top + u * 1.6);
    ctx.fillStyle = "rgba(220,230,255,.85)"; ctx.font = F(700, u * 0.95); ctx.fillText(m.a.score + "  –  " + m.b.score + "   ·   " + fmtT(m.t) + "   ·   wave " + Math.max(m.a.wave, m.b.wave), cx, top + u * 3.2);
    const R = V.mpo.rects = [], labels = ["REMATCH", "SAVE REPLAY", "MENU"], bh = u * 2.5; labels.forEach((l, i) => { const r = { x: cx - cw / 2, y: top + u * 4.4 + i * (bh + u * 0.5), w: cw, h: bh }; R[i] = r; btn({ ctx, u, F }, r, l, { sel: i === 0, col: "#7dff9c" }); });
    if (V.mpo.msg && ui.time < V.mpo.until) { ctx.fillStyle = "#7dff9c"; ctx.font = F(800, u * 0.8); ctx.fillText(V.mpo.msg, cx, top + u * 4.4 + 3 * (bh + u * 0.5) + u * 0.5); } ctx.globalAlpha = 1; }
  G.onAnyPress = (s, ui) => { if (ui.mode === "over" && s.mp === "vs") { if (ui.lastPtr) { const i = hit(V.mpo.rects, ui.lastPtr); if (i >= 0) { FX.nav(); if (i === 0) { if (performance.now() > ui.overAt) ui.startGame(ui.gameMode); } else if (i === 1) { saveReplay(s, ui); V.mpo.msg = V.over.msg; V.mpo.until = ui.time + 2.4; } else ui.toMenu(); return true; } } return false; } return _any(s, ui); };

  // ---------------------------------------------------------------- layout helpers
  function geom(ui) { const W = ui.w, H = ui.h, m = Math.min(W, H), u = Math.max(13, Math.min(30, m * 0.045)), pad = Math.max(14, m * 0.035); return { W, H, u, pad, L: pad + ui.inset.l, Rr: (ui.mode !== "play" && ui.bar && W > H * 1.25) ? Math.min(W - pad - ui.inset.r, ui.bar.x - 6) : W - pad - ui.inset.r, Tp: pad + ui.inset.t + u * 0.9 + (BACKSCR.has(ui.mode) || ui.mode === "shop" || ui.mode === "bots" ? u * 2.5 : 0), B: (ui.mode !== "play" && ui.bar && !(W > H * 1.25)) ? Math.min(H - pad - ui.inset.b - (ui.badge || 0), ui.bar.y - 6) : H - pad - ui.inset.b - (ui.badge || 0), land: W > H * 1.25 }; }
  function shopGeom(ui) {
    const g = geom(ui), cw = clamp(g.u * 5.6, 84, 124), ch = g.u * 5.4;
    if (g.land) { const cy = (g.Tp + g.u * 3.2 + g.B) / 2 - ch / 2 + g.u * 1.2, availTop = g.Tp + g.u * 2.4; return { ...g, cw, ch, cy, cx: g.W * 0.74, pvx: g.W * 0.26, availTop, availPx: Math.min(g.W * 0.46, g.B - availTop - g.u * 1.2) }; }
    const cy = g.B - ch - g.u * 3.0, availTop = g.Tp + g.u * 3.5, availBot = cy - g.u * 3.6; return { ...g, cw, ch, cy, cx: g.W / 2, pvx: g.W / 2, availTop, availPx: Math.max(60, availBot - availTop) };
  }
  const wrap = (ctx, t, maxW) => { const w = t.split(" "), out = []; let l = ""; for (const x of w) { const n = l ? l + " " + x : x; if (ctx.measureText(n).width > maxW && l) { out.push(l); l = x; } else l = n; } out.push(l); return out; };

  function hud(ctx, s, ui) {
    ensure(ui);
    const { W, H, u, pad, L, Rr, Tp, B, land } = geom(ui), tc = T.col, light = !!T.light;
    const FG = light ? T.fg : "#fff", DIM = light ? `rgba(${T.dim},.75)` : "rgba(200,215,255,.6)", F = (w, sz) => `${w} ${sz}px ${T.font}`;
    ctx.textBaseline = "alphabetic"; V.back.rect = null;
    if (ui.mode === "play" && V.sfx > 0) { const e = V.sfx / 0.9, cx0 = ui.ox + CX * ui.scale, cy0 = ui.oy + CY * ui.scale; ctx.fillStyle = `rgba(255,255,255,${0.7 * e * e})`; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = `rgba(255,255,255,${e})`; ctx.lineWidth = 2 + 10 * e; ctx.beginPath(); ctx.arc(cx0, cy0, (1 - e) * Math.hypot(W, H) * 0.55, 0, 7); ctx.stroke(); }
    if (T.vignette) { const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.62); vg.addColorStop(0, T.vignette + "0)"); vg.addColorStop(1, T.vignette + "0.65)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
    if (T.scan) { ctx.fillStyle = "rgba(0,0,0,.2)"; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1); ctx.fillStyle = `rgba(80,255,120,${0.025 + 0.015 * Math.sin(ui.time * 40)})`; ctx.fillRect(0, 0, W, H); }
    const coinIcon = (x, y, r, a) => { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = tc.coin; circ(ctx, 0, 0, r); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = Math.max(1, r * 0.18); circ(ctx, 0, 0, r * 0.62); ctx.stroke(); ctx.restore(); };
    const shardIcon = (x, y, r, a) => { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = "#7ad0ff"; ctx.beginPath(); ctx.moveTo(0, -r * 1.15); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r * 1.15); ctx.lineTo(-r * 0.8, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = Math.max(1, r * 0.16); ctx.beginPath(); ctx.moveTo(0, -r * 1.15); ctx.lineTo(0, r * 1.15); ctx.moveTo(-r * 0.8, 0); ctx.lineTo(r * 0.8, 0); ctx.stroke(); ctx.restore(); };
    const veil = (a) => { ctx.fillStyle = light ? `rgba(${T.veil},${a})` : `rgba(5,7,16,${a})`; ctx.fillRect(0, 0, W, H); };
    const ctxs = { ctx, W, H, u, pad, L, Rr, Tp, B, land, FG, DIM, F, coinIcon, shardIcon, veil, light, tc };
    if (ui.mode === "shop") return drawShop(ui, ctxs);
    if (ui.mode === "title") return drawTitle(ui, ctxs);
    if (ui.mode === "menu") return drawMenu(ui, ctxs);
    if (ui.mode === "settings") { drawSettings(ui, ctxs); return drawBackBtn(ui, ctxs, "MENU"); }
    if (ui.mode === "stats") { drawStats(ui, ctxs); return drawBackBtn(ui, ctxs, "SETTINGS"); }
    if (ui.mode === "log") { drawLog(ui, ctxs); return drawBackBtn(ui, ctxs, V.logFrom === "title" ? "TITLE" : "SETTINGS"); }
    if (ui.mode === "codex") { drawCodex(ui, ctxs); return drawBackBtn(ui, ctxs, "MENU", V.cx.sel === CODEX.length); }
    if (ui.mode === "missions") { drawMissions(ui, ctxs); return drawBackBtn(ui, ctxs, "MENU"); }
    if (ui.mode === "bots") return drawBots(ui, ctxs);
    if (ui.mode === "replays") { drawReplays(ui, ctxs); return drawBackBtn(ui, ctxs, "MENU", !!V.rep.backSel); }
    if (ui.mode === "over" && V.fin && ui.time - V.fin.t0 < 3.4) { drawFinale(ui, ctxs); for (const p of V.sp) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1; return; }
    if (ui.mode === "over") { drawOver(ui, ctxs, s); for (const p of V.sp) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1; return; }
    if (ui.mode === "watch" && V.watch) s = V.watch.s;
    const lv = (live(ui) || ui.mode === "watch") && s.mp !== "vs";
    if (lv) {
      const maxL = s.maxLives || P.LIVES;
      ctx.textAlign = "left"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.55); ctx.fillText(ui.mode === "watch" ? "REPLAY" : s.zen ? "ZEN" : "SCORE", L, Tp - u * 1.05);
      ctx.fillStyle = FG; ctx.font = F(800, u * 1.6); ctx.fillText(String(s.score), L, Tp + u * 0.55);
      if (!s.zen) { ctx.fillStyle = DIM; ctx.font = F(600, u * 0.6); ctx.fillText("BEST " + Math.max(ui.best, s.score), L, Tp + u * 1.35); }
      if (ui.mode !== "watch") { const bump = 1 + V.bump * 0.35; ctx.textAlign = "left"; coinIcon(L + u * 0.5, Tp + u * 2.35, u * 0.42 * bump); ctx.fillStyle = FG; ctx.font = F(800, u * 0.8 * bump); ctx.fillText(String(Math.floor(liveCoins(s, ui))), L + u * 1.2, Tp + u * 2.63);
        if (!s.zen) { shardIcon(L + u * 0.5, Tp + u * 3.65, u * 0.36); ctx.fillStyle = shardCol(); ctx.font = F(800, u * 0.7); ctx.fillText(String(liveShards(s, ui)), L + u * 1.2, Tp + u * 3.88); } }
      ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = F(800, u * 0.8); ctx.fillText("WAVE " + Math.max(1, s.wave), W / 2, Tp);
      const hp = 1 + V.heartP * 0.35;
      for (let i = 0; i < maxL; i++) { const x = Rr - u * 0.6 - i * u * 1.5, y = Tp - u * 0.25, k = i === Math.max(0, s.lives - 1) ? hp : 1; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = i < s.lives ? "#ff6b7d" : light ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.moveTo(0, u * 0.55); ctx.bezierCurveTo(-u, -u * 0.1, -u * 0.45, -u * 0.7, 0, -u * 0.15); ctx.bezierCurveTo(u * 0.45, -u * 0.7, u, -u * 0.1, 0, u * 0.55); ctx.fill(); ctx.restore(); }
      if (s.mod && s.mod.lastChance && !s.lc) { icon(ctx, "revive", Rr - u * 0.6 - maxL * u * 1.5, Tp - u * 0.2, u * 0.5, "#ff9fb0"); }
      { let k = 0; const rowY = (i) => Tp + u * 1.55 + i * u * 1.3, bw = u * 3.2;
        if (s.armour > 0) { const y = rowY(k++); icon(ctx, "armour", Rr - u * 0.6, y, u * 0.5, PCOL.armour); ctx.fillStyle = PCOL.armour; for (let i = 0; i < 2; i++) { ctx.globalAlpha = i < s.armour ? 1 : 0.2; ctx.fillRect(Rr - u * 1.5 - bw * 0.5 * (2 - i) + 2, y - 4, bw * 0.5 - 4, 8); } ctx.globalAlpha = 1; }
        for (const p of TIMED) { const left = s.pw[p]; if (left > 0) { const y = rowY(k++), f = Math.min(1, left / C.PDUR[p]), dim = s.threat || ui.mode !== "play" ? 1 : 0.45, blink = f < 0.2 && Math.floor(ui.time * 6) % 2;
          ctx.globalAlpha = blink ? 0.35 : dim; icon(ctx, p, Rr - u * 0.6, y, u * 0.5, PCOL[p]); ctx.fillStyle = light ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.16)"; ctx.fillRect(Rr - u * 1.5 - bw, y - 3, bw, 6); ctx.fillStyle = PCOL[p]; ctx.fillRect(Rr - u * 1.5 - bw, y - 3, bw * f, 6); ctx.globalAlpha = 1; } }
        for (const [el, key, mx] of [["acid", "acid", 240], ["frost", "frost", 150], ["volt", "volt", 50]]) { if (s[key] > 0) { const y = rowY(k++); ctx.fillStyle = ELCOL[el]; circ(ctx, Rr - u * 0.6, y, u * 0.28); ctx.fill(); ctx.fillStyle = light ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.16)"; ctx.fillRect(Rr - u * 1.5 - bw, y - 3, bw, 6); ctx.fillStyle = ELCOL[el]; ctx.fillRect(Rr - u * 1.5 - bw, y - 3, bw * Math.min(1, s[key] / mx), 6); ctx.textAlign = "right"; ctx.font = F(800, u * 0.45); ctx.fillText(ELNAME[el], Rr - u * 1.7 - bw, y + 4); } } }
      FX.level(ui.mode === "play" && !s.over ? Math.min(4, Math.floor(s.combo / 6)) : 0);
      if (s.combo >= 2) { const mult = 1 + Math.min(4, Math.floor(s.combo / 6)), f = (s.combo % 6) / 6; ctx.textAlign = "center"; ctx.fillStyle = FG; ctx.font = F(800, u * 1.3); ctx.fillText("×" + mult, W / 2, B - u * 1.9);
        ctx.fillStyle = light ? "rgba(0,0,0,.15)" : "rgba(255,255,255,.15)"; ctx.fillRect(W / 2 - u * 2, B - u * 1.5, u * 4, 4); ctx.fillStyle = tc.shield; ctx.fillRect(W / 2 - u * 2, B - u * 1.5, u * 4 * (mult >= 5 ? 1 : f), 4); ctx.fillStyle = DIM; ctx.font = F(600, u * 0.55); ctx.fillText(s.combo + " in a row", W / 2, B - u * 0.7); }
    }
    for (const c of V.coins) { if (c.t < 0) continue; ctx.save(); ctx.translate(c.x, c.y); ctx.scale(Math.abs(Math.cos(c.t * 11 + c.ph)) * 0.8 + 0.2, 1); ctx.shadowColor = tc.coin; ctx.shadowBlur = 10; ctx.fillStyle = tc.coin; circ(ctx, 0, 0, u * 0.36); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.5; circ(ctx, 0, 0, u * 0.22); ctx.stroke(); ctx.restore(); }
    if (V.banner && ui.mode === "play") { const b = V.banner, a = Math.min(1, b.l * 2, (b.m - b.l) * 3), k = 1 + 0.5 * Math.pow(Math.max(0, 1 - (b.m - b.l) * 4), 2); ctx.save(); ctx.translate(W / 2, H * 0.2); ctx.scale(k, k); ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.fillStyle = FG; ctx.shadowColor = tc.shield; ctx.shadowBlur = 14; ctx.font = F(800, u * 2.4); ctx.fillText(b.t, 0, 0); ctx.restore(); }
    if (V.toast && ui.mode === "play") { const b = V.toast, a = Math.min(1, b.l * 2.5, (b.m - b.l) * 4), slide = (1 - Math.min(1, (b.m - b.l) * 4)) * u * 2; ctx.save(); ctx.globalAlpha = a; // NEW-enemy toast sits off the arena so it never covers incoming enemies: the side column in landscape, the band under WAVE in portrait
      const side = Math.max(0, ui.ox - L - 10), useSide = side >= u * 8, tx = useSide ? L : W / 2, y = (useSide ? H * 0.42 : Tp + u * 2.3) - slide; ctx.textAlign = useSide ? "left" : "center"; ctx.fillStyle = T.light ? T.fg : b.c; ctx.shadowColor = b.c; ctx.shadowBlur = T.light ? 4 : 12; ctx.font = F(900, fitSz(ctx, F, 900, b.t, u * 1.15, useSide ? side : Math.max(u * 9, W - pad * 2 - u * 10))); ctx.fillText(b.t, tx, y); ctx.shadowBlur = 0; ctx.fillStyle = FG; ctx.font = F(600, u * 0.75); let yy = y + u * 1.15; for (const ln of wrap(ctx, b.sub || "", useSide ? side : Math.max(u * 9, W - pad * 2 - u * 10))) { ctx.fillText(ln, tx, yy); yy += u * 0.95; } ctx.restore(); }
    // co-op: for the first few seconds, show which half of the screen (or which keys) each player uses
    if (ui.mode === "play" && s.coop && ui.mp && ui.t < 320) { const a = Math.min(1, ui.t / 15, (320 - ui.t) / 50), port = H >= W, mk = ui.mp.ctrl === "mk", touch = isTouch(ui), cols = [T.col.shield || "#7df9c4", "#ff7ad9"];
      const sub = (i) => i === 1 && ui.mp.ai ? "the bot plays this side" : touch ? "hold anywhere on this half" : mk ? (i ? "hold the mouse button" : "hold any key") : (i ? "right-hand keys (J K L, arrows, Enter)" : "left-hand keys (A S D, Space)");
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = "center";
      for (let i = 0; i < 2; i++) { const x0 = port ? 0 : i * W / 2, y0 = port ? i * H / 2 : 0, w = port ? W : W / 2, h = port ? H / 2 : H; if (touch && !(i === 1 && ui.mp.ai)) { ctx.fillStyle = cols[i]; ctx.globalAlpha = a * 0.07; ctx.fillRect(x0, y0, w, h); ctx.globalAlpha = a; }
        const cy = port ? (i ? H * 0.78 : H * 0.3) : H * 0.6, cx = x0 + w / 2, nm = i === 1 && ui.mp.ai ? "BOT" : "PLAYER " + (i + 1), st = sub(i), bw = Math.min(w - u, u * 13), bh = u * 3; ctx.fillStyle = "rgba(8,10,24,.8)"; rrect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 12); ctx.fill(); ctx.strokeStyle = cols[i]; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = cols[i]; ctx.font = F(900, fitSz(ctx, F, 900, nm, u * 1.1, bw - u)); ctx.fillText(nm, cx, cy - u * 0.1); ctx.fillStyle = "#fff"; ctx.font = F(700, fitSz(ctx, F, 700, st, u * 0.72, bw - u)); ctx.fillText(st, cx, cy + u * 0.95); }
      if (touch) { ctx.fillStyle = "rgba(255,255,255,.35)"; if (port) ctx.fillRect(0, H / 2 - 1, W, 2); else ctx.fillRect(W / 2 - 1, 0, 2, H); } ctx.restore(); }
    // first three runs: say the goal, then keep the hold/release hint up for waves 1-2 (top area in portrait, clear of the corner buttons)
    if (ui.mode === "play" && !s.mp && !s.coop && (V.st.runs || 0) <= 3 && s.wave <= 3) { const port = H > W * 1.1, ab = ui.oy + LH * ui.scale, side = Math.max(0, ui.ox - L - 10);
      // portrait: everything goes in the empty band under the arena; landscape: the card uses the side column when there is room
      const hy = port ? Math.min(ab + u * 5.6, B - u * 4.2) : H - pad - ui.inset.b - u * 2.6 - (s.combo >= 2 ? u * 1.6 : 0); ctx.textAlign = "center";
      if (s.wave <= 1 && ui.t < 300 && (s.holdRun || 0) <= 45) { const a = Math.min(1, ui.t / 20, (300 - ui.t) / 40), useSide = !port && side >= u * 7, bw = useSide ? side : Math.min(W - pad * 2, u * 17), bh = u * 3.6, bx = useSide ? L : W / 2 - bw / 2, by = port ? hy - u * 5.0 : useSide ? H * 0.42 : H * 0.62, cxm = bx + bw / 2; ctx.globalAlpha = a; ctx.fillStyle = "rgba(8,10,24,.78)"; rrect(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = F(900, fitSz(ctx, F, 900, "BLOCK THE ARROWS", u * 1.25, bw - u)); ctx.fillText("BLOCK THE ARROWS", cxm, by + bh * 0.45); ctx.fillStyle = "#ffd24d"; ctx.font = F(800, fitSz(ctx, F, 800, "protect the core", u * 0.85, bw - u)); ctx.fillText("protect the core", cxm, by + bh * 0.8); ctx.globalAlpha = 1; }
      // teach release: early runs where the player keeps holding get a pulsing LET GO card (holding past the fatigue point switches off satellites and Aegis)
      if ((s.holdRun || 0) > 45) { const k = Math.min(1, ((s.holdRun || 0) - 45) / 15), pu = 0.75 + 0.25 * Math.sin(ui.time * 9), bw = Math.min(W - pad * 2, u * 15), bh = u * 3.4, bx = W / 2 - bw / 2, by = port ? hy - u * 4.8 : H * 0.62; ctx.globalAlpha = k; ctx.fillStyle = "rgba(8,10,24,.82)"; rrect(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.strokeStyle = "#ffd24d"; ctx.lineWidth = 2; ctx.globalAlpha = k * pu; ctx.stroke(); ctx.globalAlpha = k; ctx.fillStyle = "#ffd24d"; ctx.font = F(900, fitSz(ctx, F, 900, "LET GO", u * 1.4, bw - u)); ctx.fillText("LET GO", W / 2, by + bh * 0.46); ctx.fillStyle = "#fff"; const t2 = "a wide orbit catches arrows early"; ctx.font = F(700, fitSz(ctx, F, 700, t2, u * 0.8, bw - u)); ctx.fillText(t2, W / 2, by + bh * 0.8); ctx.globalAlpha = 1; }
      ctx.font = F(700, Math.min(u * 0.85, (W - pad * 2) / 30)); ctx.fillStyle = FG; ctx.globalAlpha = 0.85; ctx.fillText(ui.held ? "HOLD  →  tight orbit · fast spin · big shield" : "RELEASE  →  wide orbit · slow spin · long reach", W / 2, hy); ctx.globalAlpha = 1; }
    for (const p of V.sp) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1;
    if (ui.mode === "paused") {
      veil(0.55); ctx.textAlign = "center"; ctx.fillStyle = FG; ctx.font = F(900, u * 2.4); ctx.fillText("PAUSED", W / 2, H / 2 - u * 0.5); ctx.font = F(600, u * 0.9); ctx.fillStyle = DIM; ctx.fillText("tap or press any key to resume", W / 2, H / 2 + u * 1.2); ctx.font = F(600, u * 0.7); ctx.fillText("menu: the ☰ button, or Q", W / 2, H / 2 + u * 2.6);
    }
    if (ui.mode === "watch") drawWatchBar(ui, ctxs);
    if (ui.mode !== "over") ui.overShown = 0;
  }

  // ---------------------------------------------------------------- shared widgets for the simple screens (menu, settings, replays, game over)
  function btn(k, r, label, o) {
    o = o || {}; const { ctx, u, F } = k; ctx.save(); rrect(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.3)); ctx.fillStyle = o.fill || (o.sel ? "rgba(20,28,60,.94)" : "rgba(10,14,30,.74)"); ctx.fill(); ctx.lineWidth = o.sel ? 3 : 1.4; ctx.strokeStyle = o.sel ? (o.col || "#fff") : o.edge || "rgba(255,255,255,.25)"; ctx.stroke();
    if (o.sel && V.hold.p > 0 && !V.hold.ptr && o.hold) { ctx.save(); rrect(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.3)); ctx.clip(); ctx.fillStyle = o.col || "#7dff9c"; ctx.globalAlpha = 0.35; ctx.fillRect(r.x, r.y, r.w * V.hold.p, r.h); ctx.restore(); }
    ctx.textAlign = o.left ? "left" : "center"; const tx = o.left ? r.x + (o.pad || r.h * 0.5) : r.x + r.w / 2; ctx.fillStyle = o.text || "#fff"; ctx.font = F(900, o.size || Math.min(u * 0.95, r.h * 0.38)); ctx.fillText(label, tx, r.y + r.h * (o.sub ? 0.47 : 0.62));
    if (o.sub) { ctx.fillStyle = o.subCol || "rgba(220,230,255,.75)"; ctx.font = F(600, Math.min(u * 0.65, r.h * 0.24)); ctx.fillText(o.sub, tx, r.y + r.h * 0.78); }
    ctx.restore();
  }
  const fmtT = (t) => { const m = Math.floor(t / 3600), sec = Math.floor((t % 3600) / 60); return m + ":" + String(sec).padStart(2, "0"); };
  const fmtD = (ms) => { const d = new Date(ms); return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); };

  // ---------------------------------------------------------------- title and menu
  // ---------------------------------------------------------------- title screen
  // a cinematic view: the core sits in the bottom-left corner, zoomed right in, a recorded bot defends it behind the title, which is curved around it
  const titleTheme = (ui) => { const id = ui.set && ui.set.tt; return id && THEMES[id] && (DEV || ui.owned.includes(id)) ? id : ui.theme; };
  const titleCore = (ui) => ({ x: ui.w * 0.17, y: ui.h * 0.83 });
  function titleStyle(ui, d) { const own = ORDER.filter((id) => DEV || ui.owned.includes(id)), i = Math.max(0, own.indexOf(titleTheme(ui))); ui.set.tt = own[(i + d + own.length) % own.length]; saveSet(ui); FX.nav(); }
  function titleInit() {
    V.tbg = null; const GB = root.GyreBots; if (!GB || GB.cv !== C.CV || !GB.runs || !GB.runs.length) return;
    const pool = GB.runs.filter((r) => /^(FULL|LATE) /.test(r.lab)); const r = (pool.length ? pool : GB.runs)[Math.floor(Math.random() * (pool.length ? pool.length : GB.runs.length))];
    const up = Object.fromEntries(r.u.split(",").filter(Boolean).map((x) => [x, 1])), sim = C.init(r.seed, { up }); sim.fxOn = true; V.tbg = { s: sim, log: unrle(r.rle), i: 0, acc: 0, end: 0 };
  }
  function titleFrame(ui, dt) {
    if (!V.tbg || V.tbg.s.over || V.tbg.i >= V.tbg.log.length) { if (V.tbg) { V.tbg.end += dt; if (V.tbg.end < 2.5) { FX.off = true; consume(V.tbg.s, ui); FX.off = false; return; } } titleInit(); if (!V.tbg) return; }
    const b = V.tbg; b.acc += dt * 60; let n = Math.min(Math.floor(b.acc), 6); b.acc -= Math.floor(b.acc); FX.off = true;
    while (n-- > 0 && b.i < b.log.length && !b.s.over) C.step(b.s, !!b.log[b.i++]); consume(b.s, ui); FX.off = false; V.trail.push({ th: b.s.th, r: b.s.r }); if (V.trail.length > 9) V.trail.shift();
  }
  // text laid along an arc around (cx, cy): letters are spaced by their real widths and stand on the circle
  function arcText(ctx, str, cx, cy, R, mid, font, col, glow) {
    ctx.save(); ctx.font = font; ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
    const ws = [...str].map((c) => ctx.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) / R; let a = mid - tot / 2;
    [...str].forEach((c, i) => { const am = a + ws[i] / 2 / R; ctx.save(); ctx.translate(cx + Math.cos(am) * R, cy + Math.sin(am) * R); ctx.rotate(am + Math.PI / 2); ctx.fillText(c, 0, 0); ctx.restore(); a += ws[i] / R; });
    ctx.restore(); return tot;
  }
  function camApply(ctx, ui, zx) {
    const c = V.cam, z = c.z * (zx || 1); if (z === 1 && c.tl === 1 && c.rot === 0 && c.tc < 0.001) return;
    const tcr = titleCore(ui), px = CX + ((tcr.x - ui.ox) / ui.scale - CX) * c.tc, py = CY + ((tcr.y - ui.oy) / ui.scale - CY) * c.tc; ctx.translate(px, py); ctx.rotate(c.rot); ctx.scale(z, z * c.tl); ctx.translate(-CX, -CY);
  }
  function camStep(ui) {
    const c = V.cam, m = ui.mode, now = ui.time, dt = Math.min(0.05, Math.max(0, now - (c.lt || now))); c.lt = now;
    let g = { z: 1, tc: 0, tl: 1, rot: 0, col: [90, 140, 255] };
    if (m === "title") g = { z: 2.45, tc: 1, tl: 0.7, rot: -0.28, col: [140, 170, 255] };
    else if (m === "menu") g = Object.assign({ tc: 0, col: PAGE_COL[V.menu.page] || PAGE_COL.main }, PAGE_CAM[V.menu.page] || PAGE_CAM.main);
    else if (m === "play" || m === "paused" || m === "shop" || m === "over" || m === "watch") { c.z = 1; c.tc = 0; c.tl = 1; c.rot = 0; return; }
    const k = 1 - Math.exp(-dt * 3.4); for (const key of ["z", "tc", "tl", "rot"]) c[key] += (g[key] - c[key]) * k; for (let i = 0; i < 3; i++) c.col[i] += (g.col[i] - c.col[i]) * k;
  }
  // faint bot games floating behind everything: random sizes, each tilted and drifting on its own slow loop. They restart instead of dying.
  function ghNew(i) { const GB = root.GyreBots, r = GB.runs[Math.floor(Math.random() * GB.runs.length)], up = Object.fromEntries(r.u.split(",").filter(Boolean).map((x) => [x, 1])), sim = C.init(r.seed + i, { up }); sim.fxOn = false; const R = Math.random;
    return { sim, log: unrle(r.rle), i: 0, acc: 0, wait: 0, delay: 0, hz: 0, idx: -9 - i, final: 0, live: false, rec: r, mine: false, r: 44 + R() * 52, ax: 0.35 + R() * 0.6, ay: 0.3 + R() * 0.6, wx: 0.05 + R() * 0.1, wy: 0.05 + R() * 0.1, px: R() * 7, py: R() * 7, rot: R() * 6, rw: (R() - 0.5) * 0.16, tl: 0.55 + R() * 0.25, tw: 0.1 + R() * 0.1 }; }
  function ghInit() { const GB = root.GyreBots, g = V.gh; g.cells = []; if (!GB || GB.cv !== C.CV || !GB.runs || !GB.runs.length) return; for (let i = 0; i < 5; i++) { const c = ghNew(i); c.i = Math.floor(Math.random() * 150); for (let j = 0; j < c.i; j++) C.step(c.sim, !!c.log[j]); g.cells.push(c); } g.cells.sort((a, z) => a.r - z.r); }
  function ghStep(dt) { const g = V.gh; for (let k = 0; k < g.cells.length; k++) { let c = g.cells[k]; c.acc += dt * 60; let n = Math.min(Math.floor(c.acc), 2); c.acc -= Math.floor(c.acc); while (n-- > 0) { C.step(c.sim, !!c.log[c.i++]); if (c.sim.over || c.i >= c.log.length) { const o = c; c = g.cells[k] = ghNew(k); c.r = o.r; c.ax = o.ax; c.ay = o.ay; c.px = o.px; c.py = o.py; c.wx = o.wx; c.wy = o.wy; c.rot = o.rot; break; } } c.sim.fx.length = 0; } }
  function drawGhosts(ctx, ui, t) {
    const g = V.gh, hw = ui.w / ui.scale / 2, hh = ui.h / ui.scale / 2, kk = { ctx, tc: T.col, u: 20, F: (w, sz) => `${w} ${sz}px ${T.font}` };
    g.cells.forEach((c) => { const x = Math.sin(t * c.wx + c.px) * hw * c.ax * 1.1, y = Math.sin(t * c.wy + c.py) * hh * c.ay * 1.1; ctx.save(); ctx.translate(x, y); ctx.rotate(c.rot + t * c.rw); ctx.scale(1, c.tl + 0.1 * Math.sin(t * c.tw + c.px)); drawCell(kk, c, 0, 0, c.r, 0.05 + 0.05 * ((c.r - 44) / 52), 0, ui, true); ctx.restore(); });
  }
  // back to the Claude Games hub (site root). Works from /games/exo-core/ or /games/exo-core/index.html.
  // the changelog returns to wherever it was opened from (the title screen version button, or Settings)
  function logBack(ui) { if (V.logFrom === "title") ui.go("title"); else ui.go("settings"); }
  // inside the hub (any host: Netlify, GitHub Pages under /Claude-Games/, localhost) the game lives at .../games/<id>/, so ../../ is the hub; anywhere else (a Claude artifact) open the live hub in a new tab
  function goHub() { if (/\/games\/[^/]+\/?(index\.html)?$/.test(location.pathname)) { location.href = "../../"; return; } const a = document.createElement("a"); a.href = "https://exo-core-tidal.netlify.app/"; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
  function drawHubBtn(ctx, r, u, F) {
    rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = "rgba(12,16,34,.82)"; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.font = F(900, r.h * 0.62); ctx.fillText("\u2039", r.x + r.h * 0.42, r.y + r.h * 0.68); ctx.font = F(800, Math.min(u * 0.8, r.h * 0.38)); ctx.fillText("ALL GAMES", r.x + r.h * 0.95, r.y + r.h * 0.63);
  }
  function drawTitle(ui, k) {
    const { ctx, W, H, u, FG, DIM, F, tc, pad } = k, t = V.title.t, pop = Math.min(1, t * 1.2), c = titleCore(ui), mid = -Math.PI / 4;
    const vg = ctx.createRadialGradient(c.x, c.y, Math.min(W, H) * 0.2, c.x, c.y, Math.hypot(W, H) * 0.9); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.45)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    let R = Math.hypot(W, H) * 0.46, size = (R * (Math.PI / 4)) / 6.2; R = Math.max(110, Math.min(R * 1.1, (W - c.x - pad - size * 0.6) / 0.8, (c.y - pad - size) / 0.62)); size = (R * (Math.PI / 4)) / 6.2;
    // same transform chain as the world: base scale, sway, camera. The letters sit on the same curve as the rings.
    const zs = ui.scale * 2.45, Rw = R / zs, sw = size / zs, tt = ui.time, swy = ui.set && ui.set.sway && !ui.reduced ? 1 : 0;
    ctx.save(); ctx.translate(ui.ox, ui.oy); ctx.scale(ui.scale, ui.scale);
    if (swy) { ctx.translate(CX, CY); ctx.rotate(0.006 * Math.sin(tt * 0.31)); ctx.translate(-CX + Math.sin(tt * 0.23) * 3.5, -CY + Math.cos(tt * 0.19) * 3); }
    camApply(ctx, ui, 1); ctx.translate(CX, CY);
    const rr = Rw * (0.92 + 0.08 * pop), span = arcText(ctx, "EXO CORE", 0, 0, rr, mid, F(900, sw), FG, tc.shield);
    // (the old shine pass drew a second, offset copy of the title, which read as ghost letters: removed)
    ctx.restore();
    ctx.textAlign = "left"; ctx.fillStyle = FG; ctx.font = F(800, u * 1.05); ctx.fillText(isTouch(ui) ? "TAP TO PLAY" : "CLICK TO PLAY", pad, pad + u * 1.2); 
    const bw = Math.min(u * 8.2, W * 0.45), bh = u * 1.9, bx = W - pad - bw, by = pad * 0.8; V.title.rects = [{ x: bx, y: by, w: bw, h: bh }]; const vr = { x: pad, y: pad + u * 1.9, w: Math.max(u * 7.4, 130), h: Math.max(u * 2.5, 48) }, hr = { x: pad, y: vr.y + vr.h + u * 0.5, w: vr.w, h: Math.max(u * 2.1, 44) }; V.title.rects.push(hr, vr); drawHubBtn(ctx, hr, u, F);
    // version number as a button (house standard): opens the in-game changelog
    rrect(ctx, vr.x, vr.y, vr.w, vr.h, 12); ctx.fillStyle = "rgba(12,16,34,.82)"; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.stroke(); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, fitSz(ctx, F, 800, "v" + GAME_VERSION, Math.min(u * 0.85, vr.h * 0.36), vr.w - u)); ctx.fillText("v" + GAME_VERSION, vr.x + vr.w / 2, vr.y + vr.h * 0.47); ctx.fillStyle = DIM; ctx.font = F(600, Math.min(u * 0.55, vr.h * 0.24)); ctx.fillText("View changelog", vr.x + vr.w / 2, vr.y + vr.h * 0.8);
    rrect(ctx, bx, by, bw, bh, 10); ctx.fillStyle = "rgba(8,12,28,.6)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1.3; ctx.stroke(); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.8); ctx.fillText("NEXT STYLE ›", bx + bw / 2, by + bh * 0.46); ctx.font = F(600, u * 0.5); ctx.fillStyle = DIM; ctx.fillText(THEMES[titleTheme(ui)].name, bx + bw / 2, by + bh * 0.8);
  }
  const MENU_COL = { play: "#7dff9c", skills: "#d49aff", styles: "#ffd24d", codex: "#8fe4ff", settings: "#b8c4e8", replays: "#ff9a5a", single: "#7dff9c", coop: "#4ac8ff", vs: "#ff6a8a", bots: "#ff7ad0", daily: "#ffd24d", missions: "#8fe4ff", back: "#b0b8d0" };
  const MENU_LABEL = { play: "PLAY", skills: "SKILLS", styles: "STYLES", codex: "CODEX", settings: "SETTINGS", replays: "REPLAYS", single: "SINGLE PLAYER", coop: "CO-OP", vs: "VERSUS", bots: "BOT ARENA", daily: "DAILY", missions: "MISSIONS", back: "BACK" };
  const MENU_ICON = { play: "ff", skills: "spin", styles: "bag", codex: "armour", settings: "aim", replays: "slow", single: "ff", coop: "twin", vs: "sword", bots: "sentinel" , daily: "clock", missions: "aim" };
  const MENU_SUB = (ui, id) => id === "skills" ? Object.keys(loadUp()).length + " / " + NODES.length + " unlocked" : id === "styles" ? ui.owned.length + " / " + ORDER.length + " owned" : id === "codex" ? CODEX.filter(known).length + " / " + CODEX.length + " found" : id === "settings" ? "sound · bots · more" : id === "replays" ? V.rep.list.length + " saved" : id === "single" ? (ui.best ? "best " + ui.best + " · wave " + ui.bestwave : "defend the core") : id === "coop" ? "two shields, one core" : id === "vs" ? "send enemies to your rival" : id === "bots" ? "watch 37 bots play · build your own" : id === "daily" ? (loadDaily().best ? "best today " + loadDaily().best : "+" + DAILY_BONUS + " ◆ today") : id === "missions" ? "3 goals · mastery ★" + masteryRank() : "";
  const fitSz = (ctx, F, wt, txt, sz, maxW) => { ctx.font = F(wt, sz); const w = ctx.measureText(txt).width; return w > maxW ? sz * maxW / w : sz; };
  function backRect(ui, k) { return { x: k.L, y: k.pad + ui.inset.t, w: k.u * 6.6, h: k.u * 2.2 }; }
  function drawBackBtn(ui, k, label, sel, hz) {
    const { ctx, u, F } = k, r = backRect(ui, k); V.back.rect = r; hz = hz || 0; ctx.save(); const cx = r.x + r.w / 2, cy = r.y + r.h / 2, sc = 1 + 0.06 * hz; ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = "rgba(12,16,34,.82)"; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.6; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.45)"; ctx.stroke();
    if (sel && V.hold.p > 0 && !V.hold.ptr) { rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = `rgba(255,255,255,${0.3 * V.hold.p})`; ctx.fill(); }
    ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.font = F(900, r.h * 0.62); ctx.fillText("‹", r.x + r.h * 0.42, r.y + r.h * 0.68); ctx.font = F(800, Math.min(u * 0.85, r.h * 0.4)); ctx.fillText(label, r.x + r.h * 0.95, r.y + r.h * 0.63); ctx.restore();
  }
  // shape helpers: every card kind draws its own outline so the menu is not a column of identical rectangles
  function holdFill(ctx, sel, a) { if (sel && V.hold.p > 0 && !V.hold.ptr) { ctx.fillStyle = `rgba(255,255,255,${a * V.hold.p})`; ctx.fill(); } }
  function drawOrb(ui, k, r, col, hz, sel) {
    const { ctx, F } = k, cx = r.x + r.w / 2, cy = r.y + r.h / 2, R = (r.w / 2) * (1 + 0.06 * hz), t = ui.time;
    ctx.save(); const g = ctx.createRadialGradient(cx, cy - R * 0.35, R * 0.1, cx, cy, R); g.addColorStop(0, col + "66"); g.addColorStop(1, "rgba(10,16,34,.9)");
    ctx.shadowColor = col; ctx.shadowBlur = 12 + 26 * hz; circ(ctx, cx, cy, R); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = sel ? 4 : 2.5; ctx.strokeStyle = sel ? "#fff" : col; ctx.stroke(); holdFill(ctx, sel, 0.3);
    ctx.lineCap = "round"; ctx.strokeStyle = col; ctx.lineWidth = Math.max(4, R * 0.07); for (let i = 0; i < 3; i++) { const a = t * 0.9 + i * TAU / 3; ctx.beginPath(); ctx.arc(cx, cy, R * 1.1, a, a + 0.75); ctx.stroke(); }
    ctx.lineWidth = Math.max(2, R * 0.035); ctx.globalAlpha = 0.55; for (let i = 0; i < 2; i++) { const a = -t * 0.6 + i * Math.PI; ctx.beginPath(); ctx.arc(cx, cy, R * 1.2, a, a + 1.1); ctx.stroke(); } ctx.globalAlpha = 1;
    icon(ctx, "ff", cx, cy - R * 0.14, R * 0.4, col); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = F(900, R * 0.27); ctx.fillText("PLAY", cx, cy + R * 0.56); ctx.restore();
  }
  function drawSat(ui, k, r, col, hz, sel, id) {
    const { ctx, u, F } = k, cx = r.x + r.w / 2, cy = r.y + r.h / 2, R = (r.w / 2) * (1 + 0.07 * hz), t = ui.time;
    ctx.save(); const g = ctx.createRadialGradient(cx, cy - R * 0.4, R * 0.1, cx, cy, R); g.addColorStop(0, col + "55"); g.addColorStop(1, "rgba(10,16,34,.92)");
    ctx.shadowColor = col; ctx.shadowBlur = 8 + 22 * hz; circ(ctx, cx, cy, R); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = sel ? 4 : 2; ctx.strokeStyle = sel ? "#fff" : col; ctx.stroke(); holdFill(ctx, sel, 0.3);
    if (sel || hz > 0.3) { ctx.lineCap = "round"; ctx.lineWidth = 3; ctx.strokeStyle = col; const a = t * 1.4; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, a, a + 1.0); ctx.stroke(); }
    icon(ctx, MENU_ICON[id], cx, cy - R * 0.22, R * 0.36, col); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = F(900, fitSz(ctx, F, 900, MENU_LABEL[id], R * 0.28, R * 1.6)); ctx.fillText(MENU_LABEL[id], cx, cy + R * 0.62); ctx.restore();
  }
  function drawTile(ui, k, r, col, hz, sel, id) {
    const { ctx, u, F } = k, cx = r.x + r.w / 2, cy = r.y + r.h / 2, sc = 1 + 0.05 * hz, sk = r.h * 0.2; ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    ctx.beginPath(); ctx.moveTo(r.x + sk, r.y); ctx.lineTo(r.x + r.w, r.y); ctx.lineTo(r.x + r.w - sk, r.y + r.h); ctx.lineTo(r.x, r.y + r.h); ctx.closePath();
    const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); g.addColorStop(0, col + "55"); g.addColorStop(1, "rgba(10,14,30,.86)"); if (hz > 0.02) { ctx.shadowColor = col; ctx.shadowBlur = 20 * hz; } ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; holdFill(ctx, sel, 0.3);
    ctx.lineWidth = sel ? 3 : 1.6; ctx.strokeStyle = sel ? "#fff" : col; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(r.x + sk, r.y); ctx.lineTo(r.x, r.y + r.h); ctx.stroke();
    const ir = r.h * 0.27, ix = r.x + r.h * 0.2 + sk + ir; ctx.fillStyle = col; circ(ctx, ix, cy, ir); ctx.fill(); icon(ctx, MENU_ICON[id], ix, cy, ir * 0.68, "#0a0e1c");
    const tx = ix + ir + u * 0.7, mw = r.x + r.w - sk - tx - u * 0.3, lab = MENU_LABEL[id], sub = MENU_SUB(ui, id), ls = fitSz(ctx, F, 900, lab, Math.min(u * 1.1, r.h * 0.3), mw);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, ls); ctx.fillText(lab, tx, cy - (sub ? r.h * 0.02 : -ls * 0.3)); if (sub) { const ss = fitSz(ctx, F, 600, sub, Math.min(u * 0.62, r.h * 0.17), mw); ctx.fillStyle = "rgba(220,230,255,.72)"; ctx.font = F(600, ss); ctx.fillText(sub, tx, cy + r.h * 0.26); } ctx.restore();
  }
  function drawPill(ui, k, r, col, hz, sel, id) {
    const { ctx, u, F } = k, cx = r.x + r.w / 2, cy = r.y + r.h / 2, sc = 1 + 0.04 * hz; ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = "rgba(10,14,30,.78)"; if (hz > 0.02) { ctx.shadowColor = col; ctx.shadowBlur = 16 * hz; } ctx.fill(); ctx.shadowBlur = 0; holdFill(ctx, sel, 0.3); ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeStyle = sel ? "#fff" : col; ctx.stroke();
    icon(ctx, MENU_ICON[id], r.x + r.h * 0.55, cy, r.h * 0.26, col); const sub = MENU_SUB(ui, id), tx = r.x + r.h * 1.0, mw = r.w - r.h * 1.3; ctx.textAlign = "left"; ctx.fillStyle = "#fff"; const ls = fitSz(ctx, F, 900, MENU_LABEL[id], Math.min(u * 0.95, r.h * 0.36), mw * 0.5); ctx.font = F(900, ls); ctx.fillText(MENU_LABEL[id], tx, cy + ls * 0.35);
    if (sub) { ctx.textAlign = "right"; ctx.fillStyle = "rgba(220,230,255,.65)"; ctx.font = F(600, Math.min(u * 0.6, r.h * 0.27)); const sw = ctx.measureText(sub).width; ctx.font = F(900, Math.min(u * 0.95, r.h * 0.36)); if (sw + ctx.measureText(MENU_LABEL[id]).width + r.h * 1.8 < r.w) { ctx.font = F(600, Math.min(u * 0.6, r.h * 0.27)); ctx.fillText(sub, r.x + r.w - r.h * 0.5, cy + r.h * 0.1); } } ctx.restore();
  }
  function drawPanel(ui, k, r, col, hz, sel, id, vert) {
    const { ctx, u, F } = k, cx = r.x + r.w / 2, cy = r.y + r.h / 2, sc = 1 + 0.025 * hz; ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    rrect(ctx, r.x, r.y, r.w, r.h, Math.min(24, r.h * 0.1)); const g = ctx.createLinearGradient(r.x, r.y, vert ? r.x : r.x + r.w, vert ? r.y + r.h : r.y); g.addColorStop(0, col + "55"); g.addColorStop(1, "rgba(8,12,28,.9)"); if (hz > 0.02) { ctx.shadowColor = col; ctx.shadowBlur = 26 * hz; } ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; holdFill(ctx, sel, 0.22); ctx.lineWidth = sel ? 4 : 2; ctx.strokeStyle = sel ? "#fff" : col; ctx.stroke();
    const ctlH = r.ctl ? r.ctl.h + u * 0.9 : 0, zoneH = r.h - ctlH - u * 0.4, ir = Math.max(4, Math.min(vert ? Math.min(r.w * 0.2, (zoneH - u * 4.4) / 2) : zoneH * 0.32, u * 3)); let ix, iy, tx, ta;
    if (vert) { ix = cx; iy = r.y + u * 0.9 + ir; tx = cx; ta = "center"; } else { ix = r.x + u * 0.9 + ir; iy = r.y + zoneH / 2 + u * 0.3; tx = ix + ir + u * 1.0; ta = "left"; }
    ctx.fillStyle = col; circ(ctx, ix, iy, ir); ctx.fill(); icon(ctx, MENU_ICON[id], ix, iy, ir * 0.62, "#0a0e1c"); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.globalAlpha = 0.5; circ(ctx, ix, iy, ir * 1.22); ctx.stroke(); ctx.globalAlpha = 1;
    const ty = vert ? iy + ir + u * 1.5 : iy - u * 0.1, mw = vert ? r.w - u * 1.4 : r.x + r.w - tx - u * 0.9, ls = fitSz(ctx, F, 900, MENU_LABEL[id], u * (vert ? 1.3 : 1.7), mw); ctx.textAlign = ta; ctx.fillStyle = "#fff"; ctx.font = F(900, ls); ctx.fillText(MENU_LABEL[id], tx, ty);
    const sub = MENU_SUB(ui, id); ctx.fillStyle = "rgba(220,230,255,.75)"; ctx.font = F(600, fitSz(ctx, F, 600, sub, u * 0.72, mw)); ctx.fillText(sub, tx, ty + u * (vert ? 1.1 : 1.0)); ctx.restore();
  }
  function drawCtl(ui, k, r, col, sel, hv, id) {
    const { ctx, u, F } = k, men = V.menu; ctx.save(); const hl = hv ? 0.2 : 0;
    if (id === "zen") { const on = men.zen; rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = `rgba(255,255,255,${0.1 + hl})`; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.4; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.4)"; ctx.stroke(); holdFill(ctx, sel, 0.3);
      ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(800, Math.min(u * 0.75, r.h * 0.42, r.w * 0.14)); ctx.fillText("ZEN", r.x + r.h * 0.4, r.y + r.h * 0.64); const pw = Math.min(r.h * 1.3, r.w * 0.3), ph = r.h * 0.56, px = r.x + r.w - pw - r.h * 0.2, py = r.y + r.h / 2 - ph / 2; rrect(ctx, px, py, pw, ph, ph / 2); ctx.fillStyle = on ? col : "rgba(255,255,255,.2)"; ctx.fill(); ctx.fillStyle = "#fff"; circ(ctx, on ? px + pw - ph / 2 : px + ph / 2, r.y + r.h / 2, ph * 0.4); ctx.fill(); }
    else if (id === "wave") { rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = `rgba(255,255,255,${0.1 + hl})`; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.4; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.4)"; ctx.stroke(); holdFill(ctx, sel, 0.3); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, Math.min(u * 0.75, r.h * 0.42)); ctx.fillText("WAVE " + ui.startWave + (cpList(ui).length > 1 ? " ›" : ""), r.x + r.w / 2, r.y + r.h * 0.64); }
    else { const k2 = id === "coopopp" ? "coop" : "vs", bot = men.opp[k2] === "bot"; rrect(ctx, r.x, r.y, r.w, r.h, r.h / 2); ctx.fillStyle = `rgba(255,255,255,${0.08 + hl})`; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.4; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.4)"; ctx.stroke();
      const hw = r.w / 2; rrect(ctx, r.x + 2 + (bot ? hw : 0), r.y + 2, hw - 4, r.h - 4, (r.h - 4) / 2); ctx.fillStyle = col; ctx.fill(); holdFill(ctx, sel, 0.3); ctx.textAlign = "center"; ctx.font = F(800, Math.min(u * 0.72, r.h * 0.4)); ctx.fillStyle = bot ? "rgba(255,255,255,.75)" : "#0a0e1c"; ctx.fillText("FRIEND", r.x + hw / 2, r.y + r.h * 0.64); ctx.fillStyle = bot ? "#0a0e1c" : "rgba(255,255,255,.75)"; ctx.fillText("BOT", r.x + hw * 1.5, r.y + r.h * 0.64); }
    ctx.restore();
  }
  function menuLayout(ui, k, pg, top) {
    const { W, u, L, Rr, B, land } = k, gap = u * 0.8, out = {}, bottom = B - u * 0.4, avail = bottom - top;
    if (pg === "main") {
      // radial layout: PLAY in the middle, the other entries on a ring around it
      const b = Math.min(avail * 0.33, W * 0.355), ry = b, rx = land ? Math.min(b * 1.7, W * 0.36) : b, cx = W / 2, cy = top + avail / 2, sr = b * 0.36, R = b * 0.44;
      out.play = { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, sh: "orb" };
      ["skills", "styles", "codex", "settings", "replays"].forEach((id, i) => { const a = -Math.PI / 2 + i * TAU / 5; out[id] = { x: cx + Math.cos(a) * rx - sr, y: cy + Math.sin(a) * ry - sr, w: 2 * sr, h: 2 * sr, sh: "sat" }; });
      out.ring = { cx, cy, rx, ry };
    } else {
      const bs = u * 2.6, cw = land ? W - 2 * L : Math.min(W * 0.92, u * 22), x0 = W / 2 - cw / 2, ph = avail - (land ? bs + gap : 2 * (bs + gap)), ch = u * 2;
      // bottom: DAILY · MISSIONS · BOT ARENA (one row in landscape, two in portrait)
      if (land) { const rw = (cw - u * 4.8 - 2 * gap) / 3; out.daily = { x: x0, y: bottom - bs, w: rw, h: bs, sh: "pill" }; out.missions = { x: x0 + rw + gap, y: bottom - bs, w: rw, h: bs, sh: "pill" }; out.bots = { x: x0 + 2 * (rw + gap), y: bottom - bs, w: rw, h: bs, sh: "pill" }; }
      else { const rw = (cw - gap) / 2; out.daily = { x: x0, y: bottom - 2 * bs - gap, w: rw, h: bs, sh: "pill" }; out.missions = { x: x0 + rw + gap, y: bottom - 2 * bs - gap, w: rw, h: bs, sh: "pill" }; out.bots = { x: x0, y: bottom - bs, w: cw - u * 4.8, h: bs, sh: "pill" }; }
      ["single", "coop", "vs"].forEach((id, i) => {
        const r = land ? { w: (cw - 2 * gap) / 3, h: ph, x: x0 + i * ((cw - 2 * gap) / 3 + gap), y: top } : { w: cw, h: (ph - 2 * gap) / 3, x: x0, y: top + i * ((ph - 2 * gap) / 3 + gap) }; r.sh = "panel"; r.vert = land; out[id] = r;
        const pad = u * 0.8, cy = r.y + r.h - pad - ch, iw = r.w - 2 * pad; r.ctl = { h: ch };
        if (id === "single") { out.zen = { x: r.x + pad, y: cy, w: iw * 0.5 - 4, h: ch, sh: "ctl" }; out.wave = { x: r.x + pad + iw * 0.5 + 4, y: cy, w: iw * 0.5 - 4, h: ch, sh: "ctl" }; }
        else out[id + "opp"] = { x: r.x + pad, y: cy, w: iw, h: ch, sh: "ctl" };
      });
    }
    return out;
  }
  function renderPage(ui, k, pg, xoff, live, dtm) {
    const { ctx, W, u, F, FG, coinIcon, shardIcon, tc } = k, men = V.menu, ids = PAGE_IDS[pg], top = k.top, lay = menuLayout(ui, k, pg, top), lp = ui.lastPtr, mouse = live && men.tr >= 1 && lp && lp.type === "mouse" && ui.mode === "menu";
    ctx.save(); ctx.translate(xoff, 0);
    const hy = k.hy; ctx.textAlign = "center"; ctx.fillStyle = FG; ctx.shadowColor = tc.shield; ctx.shadowBlur = 16; ctx.font = F(900, Math.min(W * 0.075, u * 2.1)); { const ttl = pg === "main" ? "EXO CORE" : "PLAY", brr = backRect(ui, k); ctx.fillText(ttl, Math.max(W / 2, brr.x + brr.w + 10 + ctx.measureText(ttl).width / 2), hy); } ctx.shadowBlur = 0;
    const row = hy + u * 1.7; coinIcon(W / 2 - u * 3.4, row, u * 0.4); ctx.textAlign = "left"; ctx.fillStyle = FG; ctx.font = F(800, u * 0.8); ctx.fillText(String(ui.coins), W / 2 - u * 2.8, row + u * 0.28); shardIcon(W / 2 + u * 0.8, row, u * 0.34); ctx.fillStyle = shardCol(); ctx.fillText(String(ui.shards), W / 2 + u * 1.4, row + u * 0.28);
    const rects = ids.map((id) => lay[id] || null), hv = mouse ? hitSmall(rects.map((r, i) => r && ids[i] !== "back" ? r : null), lp) : -1, kk = 1 - Math.exp(-dtm * 14);
    if (live) { ids.forEach((id, i) => { const tg = i === hv ? 1 : hv < 0 && i === men.sel ? 0.5 : 0; men.hz[i] = (men.hz[i] || 0) + (tg - (men.hz[i] || 0)) * kk; }); men.rects.length = 0; }
    const ctr = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    if (pg === "main" && lay.ring) { const g = lay.ring; ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 9]); ctx.beginPath(); ctx.ellipse(g.cx, g.cy, g.rx, g.ry, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 0.22; ctx.lineWidth = 1.5; for (const id of ["skills", "styles", "codex", "settings", "replays"]) { const q = lay[id]; ctx.strokeStyle = MENU_COL[id]; ctx.beginPath(); ctx.moveTo(g.cx, g.cy); ctx.lineTo(q.x + q.w / 2, q.y + q.h / 2); ctx.stroke(); } ctx.restore(); }
    ids.forEach((id, i) => {
      if (id === "back") { if (live) men.rects[i] = backRect(ui, k); return; }
      const r0 = lay[id], hz = live ? men.hz[i] || 0 : 0, sel = live && i === men.sel, col = MENU_COL[id], isCtl = r0.sh === "ctl";
      let ox = 0, oy = 0;
      if (pg === "main" && live) { const c0 = ctr(r0); ids.forEach((jd, j) => { if (j === i || jd === "back") return; const hj = men.hz[j] || 0; if (hj < 0.01) return; const c1 = ctr(lay[jd]), dx = c0.x - c1.x, dy = c0.y - c1.y, dd = Math.hypot(dx, dy) || 1, f = hj * u * 1.6 / (1 + dd / (u * 6)); ox += dx / dd * f; oy += dy / dd * f; }); }
      const r = Object.assign({}, r0, { x: r0.x + ox, y: r0.y + oy });
      if (live) men.rects[i] = { x: r.x + xoff, y: r.y, w: r.w, h: r.h };
      if (r.sh === "orb") drawOrb(ui, k, r, col, hz, sel); else if (r.sh === "sat") drawSat(ui, k, r, col, hz, sel, id); else if (r.sh === "tile") drawTile(ui, k, r, col, hz, sel, id); else if (r.sh === "pill") drawPill(ui, k, r, col, hz, sel, id); else if (r.sh === "panel") drawPanel(ui, k, r, col, hz, sel, id, r.vert);
      else if (isCtl) drawCtl(ui, k, r, id === "zen" || id === "wave" ? MENU_COL.single : MENU_COL[id === "coopopp" ? "coop" : "vs"], sel, hz > 0.5 && hv === i, id);
    });
    ctx.restore();
  }
  function drawMenu(ui, k) {
    const { ctx, W, H, u, F, veil, land } = k, men = V.menu, cam = V.cam; veil(0.3);
    const dtm = Math.min(0.05, Math.max(0, ui.time - (men.lt || ui.time))); men.lt = ui.time; if (men.tr < 1) men.tr = Math.min(1, men.tr + dtm * 3);
    const gc = cam.col.map(Math.round).join(","), gg = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, Math.hypot(W, H) * 0.62); gg.addColorStop(0, `rgba(${gc},.24)`); gg.addColorStop(1, `rgba(${gc},0)`); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
    if (men.pulse > 0) { ctx.strokeStyle = `rgba(${gc},${0.55 * men.pulse})`; ctx.lineWidth = 3 + 8 * men.pulse; ctx.beginPath(); ctx.arc(W / 2, H * 0.5, (1 - men.pulse) * Math.hypot(W, H) * 0.6, 0, 7); ctx.stroke(); }
    const br = backRect(ui, k); k.hy = br.y + br.h * 0.78; k.top = k.hy + u * 1.7 + u * 1.5; const e = 1 - Math.pow(1 - men.tr, 3);
    if (men.tr < 1 && men.prev && PAGE_IDS[men.prev]) { renderPage(ui, k, men.prev, -men.dir * W * e, false, dtm); renderPage(ui, k, men.page, men.dir * W * (1 - e), true, dtm); } else renderPage(ui, k, men.page, 0, true, dtm);
    const bi = menuList().length - 1; men.hz[bi] = men.hz[bi] || 0; const lp = ui.lastPtr, bh = lp && lp.type === "mouse" && hit([br], lp) === 0; men.hz[bi] += ((bh ? 1 : 0) - men.hz[bi]) * (1 - Math.exp(-dtm * 14)); men.rects[bi] = br;
    drawBackBtn(ui, k, men.page === "main" ? "TITLE" : "MENU", men.sel === bi, men.hz[bi]);
    if (men.soon) { const w = u * 14, h = u * 2.4, x = W / 2 - w / 2, y = k.B - h - u * 1.2; ctx.globalAlpha = Math.min(1, men.soon.t * 2); rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = "rgba(10,14,30,.92)"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = F(900, u * 0.9); ctx.fillText(men.soon.txt, W / 2, y + h * 0.63); ctx.globalAlpha = 1; }
    for (const p of V.sp) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- settings
  const VOLS = [0, 0.25, 0.5, 0.75, 1], RSPEEDS = [0.5, 1, 2, 4];
  const setRows = () => ["vol", "music", "mvol", "shake", "sway", "bg", "bl", "mpc", "rspeed", "stats", "log", "backup", "exp", "dev"].concat(DEV ? ["resetdev", "resetmain"] : []);
  // wipes saved progress (coins, shards, upgrades, replays, stats...) for the dev save or the real save, after a second confirming tap; then restarts the game
  function resetSave(which) {
    try { const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); for (const k of keys) { if (which === "dev" ? k.startsWith("gyre.dev.") : k.startsWith("gyre.") && !k.startsWith("gyre.dev.") && k !== "gyre.devflag" && k !== "gyre.set") localStorage.removeItem(k); } } catch (_) {}
    try { location.reload(); } catch (_) {}
  }
  // save backup: the whole save as one code the player can copy somewhere safe and paste back later (new phone, cleared browser)
  const BK_PRE = "EXO1-";
  function backupCode() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^gyre\./.test(k) && k !== "gyre.devflag" && !/replays$/.test(k) && DEV === k.startsWith("gyre.dev.")) o[DEV ? k.replace(/^gyre\.dev\./, "gyre.") : k] = localStorage.getItem(k); } } catch (_) {} return BK_PRE + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
  function backupRead(code) { try { code = String(code || "").replace(/\s+/g, ""); if (!code.startsWith(BK_PRE)) return null; const o = JSON.parse(decodeURIComponent(escape(atob(code.slice(BK_PRE.length))))); if (!o || typeof o !== "object") return null; const out = {}; let n = 0; for (const k in o) if (/^gyre\.[a-z0-9]+$/i.test(k) && k !== "gyre.devflag" && typeof o[k] === "string" && o[k].length < 200000) { out[k] = o[k]; n++; } return n ? out : null; } catch (_) { return null; } }
  function backupOpen(ui) {
    if (document.getElementById("exo-bk")) return; const code = backupCode();
    const d = document.createElement("div"); d.id = "exo-bk"; d.style.cssText = "position:fixed;inset:0;z-index:20;background:rgba(4,6,16,.92);display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));font:600 15px system-ui,sans-serif;color:#dfe6ff";
    const B = "min-height:48px;padding:0 18px;border-radius:14px;border:1px solid rgba(122,208,255,.6);background:rgba(20,40,70,.9);color:#fff;font:800 15px system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;touch-action:manipulation";
    d.innerHTML = '<div style="width:min(560px,100%);max-height:100%;overflow:auto;background:#0b1124;border:1px solid rgba(255,255,255,.15);border-radius:18px;padding:18px;box-sizing:border-box"><div style="font:900 22px system-ui,sans-serif;color:#fff;margin-bottom:6px">SAVE BACKUP</div><div style="opacity:.8;margin-bottom:10px">Copy this code and keep it somewhere safe. To restore, paste a code here and tap RESTORE.</div><textarea id="exo-bk-t" spellcheck="false" style="width:100%;height:140px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#050814;color:#bfe9ff;font:13px ui-monospace,monospace;padding:10px;resize:none;word-break:break-all"></textarea><div id="exo-bk-m" style="min-height:22px;margin:8px 0;color:#ffd24d"></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button id="exo-bk-c" style="' + B + '">COPY</button><button id="exo-bk-r" style="' + B + '">RESTORE</button><button id="exo-bk-x" style="' + B + ';margin-left:auto">CLOSE</button></div></div>';
    document.body.appendChild(d); const t = d.querySelector("#exo-bk-t"), m = d.querySelector("#exo-bk-m"); t.value = code; let conf = 0;
    const close = () => { d.remove(); V.navAt = performance.now(); V.hold.pending = false; V.hold.release = true; };
    d.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") close(); }); d.addEventListener("pointerdown", (e) => e.stopPropagation());
    d.querySelector("#exo-bk-x").onclick = close;
    d.querySelector("#exo-bk-c").onclick = () => { t.value = code; t.select(); const ok = () => { m.textContent = "Copied. Paste it into Notes or a message to yourself."; }; try { navigator.clipboard.writeText(code).then(ok, () => { document.execCommand("copy"); ok(); }); } catch (_) { try { document.execCommand("copy"); ok(); } catch (__) { m.textContent = "Select the code and copy it by hand."; } } };
    d.querySelector("#exo-bk-r").onclick = () => { const o = backupRead(t.value); if (!o) { m.textContent = "That code doesn't look right. Paste the whole thing, starting EXO1-"; conf = 0; return; } if (t.value.replace(/\s+/g, "") === code) { m.textContent = "That's your current save. Paste a different code to restore it."; return; } if (!conf) { conf = 1; m.textContent = "This replaces your current save. Tap RESTORE again to confirm."; return; }
      try { const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); const pre = DEV ? "gyre.dev." : "gyre."; for (const k of keys) if (DEV ? k.startsWith(pre) : k.startsWith("gyre.") && !k.startsWith("gyre.dev.") && k !== "gyre.devflag") localStorage.removeItem(k); for (const k in o) localStorage.setItem(DEV && k !== "gyre.set" ? k.replace(/^gyre\./, pre) : k, o[k]); } catch (_) { m.textContent = "Couldn't write the save on this browser."; return; }
      m.textContent = "Restored. Reloading..."; setTimeout(() => { try { location.reload(); } catch (_) {} }, 600); };
    setTimeout(() => { try { t.focus({ preventScroll: true }); t.select(); } catch (_) {} }, 50);
  }
  function setCycle(ui, id) {
    const st = ui.set, ids = FX.TRACK_IDS;
    if (id === "vol") { st.vol = VOLS[(VOLS.indexOf(st.vol) + 1) % VOLS.length]; FX.setVol(st.vol); FX.nav(); }
    else if (id === "music") { st.track = ids[(ids.indexOf(st.track) + 1) % ids.length]; FX.init(ui); FX.setTrack(st.track); FX.nav(); }
    else if (id === "mvol") { st.mvol = VOLS[(VOLS.indexOf(st.mvol) + 1) % VOLS.length] || 0.25; if (st.mvol === 0) st.mvol = 0.25; FX.setMVol(st.mvol); FX.nav(); }
    else if (id === "shake") { st.shake = st.shake ? 0 : 1; FX.nav(); }
    else if (id === "sway") { st.sway = st.sway ? 0 : 1; FX.nav(); }
    else if (id === "bg") { st.bg = st.bg ? 0 : 1; FX.nav(); }
    else if (id === "bl") { st.bl = ((st.bl || 0) + 1) % 3; FX.nav(); }
    else if (id === "exp") { st.exp = st.exp ? 0 : 1; applyExp(ui); FX.nav(); }
    else if (id === "mpc") { st.mpc = st.mpc ? 0 : 1; FX.nav(); }
    else if (id === "rspeed") { st.rspeed = RSPEEDS[(RSPEEDS.indexOf(st.rspeed) + 1) % RSPEEDS.length]; FX.nav(); }
    else if (id === "stats") { FX.nav(); ui.go("stats"); return; }
    else if (id === "backup") { FX.nav(); backupOpen(ui); return; }
    else if (id === "log") { FX.nav(); V.lg.scroll = 0; V.logFrom = "settings"; ui.go("log"); return; }
    else if (id === "resetdev" || id === "resetmain") { const c = V.setm.conf; if (c && c.id === id && performance.now() < c.until) { resetSave(id === "resetdev" ? "dev" : "main"); return; } V.setm.conf = { id, until: performance.now() + 4000 }; FX.nope(); return; }
    else if (id === "dev") { const c = V.setm.conf; if (!(c && c.id === id && performance.now() < c.until)) { V.setm.conf = { id, until: performance.now() + 4000 }; FX.nope(); return; } rawStore("gyre.devflag", DEV ? "0" : "1"); FX.nav(); try { location.reload(); } catch (_) {} return; }
    else if (id === "back") { ui.toMenu(); return; }
    saveSet(ui);
  }
  function drawSettings(ui, k) {
    const { ctx, W, H, u, L, Rr, Tp, FG, DIM, F, veil } = k, sm = V.setm; veil(0.62); sm.rects.length = 0;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText("SETTINGS", L, Tp + u * 0.5);
    const n = setRows().length, gap = u * 0.45, top = Tp + u * 1.9, cols2 = k.land ? 2 : 1, avail = k.B - u * 1.4 - top, perCol = Math.max(1, Math.min(Math.ceil(n / cols2), Math.floor((avail + gap) / (44 + gap)))), per = perCol * cols2, pages = Math.ceil(n / per), page = Math.min(pages - 1, Math.floor(sm.sel / per)), rowsN = perCol, bh = Math.min(u * 2.6, (avail - gap * (rowsN - 1)) / rowsN), bw = cols2 === 2 ? (Math.min(Rr, W - L) - L - gap) / 2 : Math.min(W - L * 2, u * 22), x = W / 2 - bw / 2; let y = top; sm.per = per; sm.pages = pages; sm.pageRect = null;
    // too many rows to fit at a comfortable size: show them a page at a time with a PAGE button (keyboard cycling flips pages by itself)
    if (pages > 1) { const pr = { x: Math.min(Rr, W - L) - u * 7, y: Tp - u * 0.9, w: u * 7, h: Math.max(44, u * 2.1) }; sm.pageRect = pr; btn(k, pr, "PAGE " + (page + 1) + "/" + pages + " ›", { col: "#7ad0ff", size: Math.min(u * 0.8, pr.h * 0.4) }); }
    const val = (id) => id === "vol" ? (ui.set.vol ? Math.round(ui.set.vol * 100) + "%" : "OFF") : id === "music" ? (FX.TRACKS[ui.set.track] ? FX.TRACKS[ui.set.track].name : "OFF") : id === "mvol" ? Math.round(ui.set.mvol * 100) + "%" : id === "shake" || id === "sway" || id === "bg" ? (ui.set[id] ? "ON" : "OFF") : id === "bl" ? ["NOVICE", "MEDIUM", "PRO"][ui.set.bl || 0] : id === "mpc" ? (ui.set.mpc ? "KEYS + MOUSE" : "SPLIT KEYS") : id === "exp" ? (ui.set.exp ? "ON" : "OFF") : id === "rspeed" ? ui.set.rspeed + "×" : id === "dev" ? (V.setm.conf && V.setm.conf.id === id && performance.now() < V.setm.conf.until ? "TAP AGAIN" : DEV ? "ON" : "OFF") : (id === "resetdev" || id === "resetmain") ? (V.setm.conf && V.setm.conf.id === id && performance.now() < V.setm.conf.until ? "TAP AGAIN" : "RESET") : "";
    const label = { vol: "SOUND VOLUME", music: "MUSIC", mvol: "MUSIC VOLUME", shake: "SCREEN SHAKE", sway: "CAMERA SWAY", bg: "BACKGROUND BOTS", bl: "BOT STRENGTH", mpc: "2 PLAYER KEYS (PC)", rspeed: "REPLAY SPEED", stats: "STATS", log: "CHANGELOG", backup: "SAVE BACKUP", exp: "EXPERIMENTAL FEATURES", dev: "DEV MODE", resetdev: "RESET DEV SAVE", resetmain: "RESET REAL SAVE", back: "BACK" },
      hint = { vol: "sound effects", music: "tap to change song  ·  OFF to mute", mvol: "background music level", shake: "hits, big kills, shockwaves", sway: "slow camera drift and tilt", bg: "faint bots playing behind the menu", bl: "AI opponent in co-op and versus", mpc: "split keyboard, or keyboard vs mouse", rspeed: "death replay and saved replays", stats: "lifetime numbers", backup: "copy or restore your progress as a code", log: "what changed in each version", exp: "unlocks the beta 3D style in Styles", dev: "unlocks everything · separate save · restarts the game", resetdev: "wipes the dev save only", resetmain: "wipes your REAL progress, replays and stats" };
    setRows().forEach((id, i) => { if (Math.floor(i / per) !== page) { sm.rects[i] = null; return; } const j = i - page * per, cI = cols2 === 2 ? Math.floor(j / rowsN) : 0, xx = cols2 === 2 ? L + cI * (bw + gap) : x; y = top + (j - cI * rowsN) * (bh + gap); const r = { x: xx, y, w: bw, h: bh }, sel = i === sm.sel; sm.rects[i] = r;
      btn(k, r, label[id], { sel, hold: true, left: id !== "back", sub: hint[id], col: "#7ad0ff", size: Math.min(u * 1.1, bh * 0.4) });
      if (id !== "back") { ctx.textAlign = "right"; ctx.fillStyle = "#7ad0ff"; ctx.font = F(900, Math.min(u * 1.2, bh * 0.45)); ctx.fillText(id === "stats" || id === "log" ? "›" : val(id), xx + bw - u * 0.8, y + bh * 0.64); } });
    ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.62); ctx.fillText("EXO CORE  v" + GAME_VERSION, W / 2, k.B - u * 0.3);
  }

  // ---------------------------------------------------------------- changelog: a scrollable wall of text (the text comes from docs/CHANGELOG.md at build time)
  function drawLog(ui, k) {
    const { ctx, W, H, u, L, Rr, Tp, F, DIM, veil } = k, lg = V.lg; veil(0.82); ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText("CHANGELOG", L, Tp + u * 0.5);
    const top = Tp + u * 1.4, bot = H - k.pad - ui.inset.b, mw = Math.min(Rr - L, u * 34), x0 = W / 2 - mw / 2;
    if (!lg.cache || lg.cache.w !== mw || lg.cache.u !== u) { const out = []; let y = 0; const src = (root.GyreChangelog || "No changelog in this build.").split("\n");
      for (const raw of src) { const ln = raw.trimEnd(); if (!ln || ln === "---" || ln.startsWith("|")) { if (!ln || ln === "---") y += u * 0.3; continue; }
        let type = "p", txt = ln; if (ln.startsWith("# ")) { type = "h1"; txt = ln.slice(2); } else if (ln.startsWith("## ")) { type = "h2"; txt = ln.slice(3); y += u * 0.8; } else if (ln.startsWith("- ")) { type = "b"; txt = ln.slice(2); }
        const sz = type === "h1" ? u * 1.2 : type === "h2" ? u * 1.05 : u * 0.78; ctx.font = F(type === "h2" || type === "h1" ? 900 : 600, sz); const ind = type === "b" ? u * 1.1 : 0, lines = wrap(ctx, txt, mw - ind);
        for (let i = 0; i < lines.length; i++) { out.push({ t: lines[i], type, y, x: ind, dot: type === "b" && i === 0, sz }); y += sz * 1.38; } y += type === "b" ? u * 0.25 : u * 0.2; }
      lg.cache = { w: mw, u, lines: out, H: y }; }
    const view = bot - top; lg.max = Math.max(0, lg.cache.H - view + u); lg.scroll = Math.max(0, Math.min(lg.max, lg.scroll));
    ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, view); ctx.clip();
    for (const l of lg.cache.lines) { const y = top + l.y - lg.scroll + l.sz; if (y < top - 4 || y > bot + l.sz) continue; ctx.font = F(l.type === "p" || l.type === "b" ? 600 : 900, l.sz); ctx.fillStyle = l.type === "h2" ? "#ffd24d" : l.type === "h1" ? "#fff" : "rgba(225,232,255,.9)"; ctx.textAlign = "left";
      if (l.dot) { ctx.fillStyle = "#7ad0ff"; ctx.fillText("•", x0 + u * 0.2, y); ctx.fillStyle = "rgba(225,232,255,.9)"; } ctx.fillText(l.t, x0 + l.x, y); }
    ctx.restore();
    if (lg.max > 0) { const th = Math.max(u * 2, view * (view / lg.cache.H)), ty = top + (view - th) * (lg.scroll / lg.max); ctx.fillStyle = "rgba(255,255,255,.28)"; rrect(ctx, W / 2 + mw / 2 + 6, ty, 4, th, 2); ctx.fill(); }
  }

  // ---------------------------------------------------------------- stats (lifetime numbers, kept in the browser)
  function drawStats(ui, k) {
    const { ctx, W, u, L, Rr, Tp, DIM, F, veil } = k, S = V.st; veil(0.7); ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText("STATS", L, Tp + u * 0.5);
    const tot = Object.values(S.inp).reduce((a, b) => a + b, 0) || 1, pc = (v) => Math.round((v / tot) * 100) + "%", fav = Object.entries(S.themeRuns).sort((a, b) => b[1] - a[1])[0], topK = Object.entries(S.byType).sort((a, b) => b[1] - a[1]).slice(0, 3).map((e) => e[0] + " " + e[1]).join(" · ");
    const rows = [["Runs played", S.runs + (S.zenRuns ? "  (" + S.zenRuns + " zen)" : "")], ["Time played", Math.floor(S.secs / 3600) + "h " + Math.floor((S.secs % 3600) / 60) + "m"], ["Best score", ui.best || 0], ["Best wave", ui.bestwave || 0], ["Waves survived", S.waves], ["Deaths", S.deaths],
      ["Enemies destroyed", S.kills], ["Best combo", S.bestCombo], ["Hits taken", S.hits], ["Shockwaves fired", S.shocks], ["Powerups grabbed", S.powers], ["Coins earned", S.coinsEarned], ["Shards earned", S.shardsEarned], ["Styles owned", ui.owned.length + " / " + ORDER.length],
      ["Touch / mouse / keys", pc(S.inp.touch) + " / " + pc(S.inp.mouse) + " / " + pc(S.inp.key)], ["Favourite style", fav ? THEMES[fav[0]].name + " (" + fav[1] + " runs)" : "–"], ["Most destroyed", topK || "–"]];
    const cols = W > 700 ? 2 : 1, per = Math.ceil(rows.length / cols), top = Tp + u * 2.2, rh = Math.min(u * 1.9, (k.B - u * 1.6 - top) / per), cw = (Rr - L - (cols - 1) * u) / cols;
    rows.forEach((r, i) => { const c = (i / per) | 0, y = top + (i % per) * rh + rh * 0.65, x0 = L + c * (cw + u);
      ctx.textAlign = "left"; ctx.fillStyle = DIM; ctx.font = F(700, Math.min(u * 0.78, rh * 0.42)); ctx.fillText(r[0], x0, y); ctx.textAlign = "right"; ctx.fillStyle = "#fff"; ctx.font = F(800, Math.min(u * 0.85, rh * 0.46)); ctx.fillText(String(r[1]), x0 + cw, y);
      ctx.strokeStyle = "rgba(255,255,255,.1)"; ctx.beginPath(); ctx.moveTo(x0, y + rh * 0.25); ctx.lineTo(x0 + cw, y + rh * 0.25); ctx.stroke(); });
    ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.62); ctx.fillText("tap to go back", W / 2, k.B - u * 0.3);
  }

  // ---------------------------------------------------------------- codex (in-game encyclopedia: entries unlock the first time you meet them)
  const known = (e) => V.seen.has(e.id);
  function codexIcon(k, e, x, y, cs, locked) {
    const { ctx } = k, R = cs * 0.34;
    if (locked) { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.font = k.F(900, cs * 0.5); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", x, y); ctx.textBaseline = "alphabetic"; return; }
    if (e.power) { ctx.save(); ctx.strokeStyle = PCOL[e.power]; ctx.lineWidth = 2; circ(ctx, x, y, R * 1.05); ctx.stroke(); icon(ctx, e.power, x, y, R * 0.7, PCOL[e.power]); ctx.restore(); return; }
    const ty = e.type || "dart", Tt = TYPES[ty], sc = Math.min(3, (cs * 0.3) / (Tt.size * 1.28));
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); drawEnemy(ctx, T, { type: ty, a: Math.PI, r: 0, size: Tt.size, t0: -999, hp: Tt.hp || 1, el: e.el, phase: 1, orb: 0 }, { t: 0 }, ui_ref); if (e.cr) crMark(ctx, e.cr, 0, 0, Tt.size, ui_ref ? ui_ref.time : 0); ctx.restore();
  }
  let ui_ref = null;
  function drawCodex(ui, k) {
    const { ctx, W, H, u, L, Rr, Tp, DIM, F, veil, land, FG } = k, cx = V.cx; ui_ref = ui; veil(0.72); cx.rects = [];
    const found = CODEX.filter(known).length;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText("CODEX", L, Tp + u * 0.5); ctx.fillStyle = DIM; ctx.font = F(700, u * 0.75); ctx.fillText(found + " / " + CODEX.length + " found", L + u * 6.2, Tp + u * 0.45);
    cx.rects[CODEX.length] = backRect(ui, k);
    const bot = k.B - u * 0.6, top = Tp + u * 1.9, gx0 = L, gx1 = land ? W * 0.56 : Rr, gap = u * 0.3, gw = gx1 - gx0, panelH = land ? 0 : u * 10.5, gh = bot - top - panelH;
    const cols = clamp(Math.floor(gw / (u * 3.6)), 4, 10); let cs = Math.min(u * 4.4, (gw - gap * (cols - 1)) / cols); const cats = ["ENEMIES", "ELEMENTS", "CARRIERS", "POWERUPS"];
    let rowsTot = 0; for (const c of cats) rowsTot += Math.ceil(CODEX.filter((e) => e.cat === c).length / cols); const need = rowsTot * (cs + gap) + cats.length * u * 1.2; if (need > gh) cs = Math.max(u * 1.6, cs * gh / need);
    let y = top; const sel = CODEX[cx.sel];
    for (const c of cats) { ctx.textAlign = "left"; ctx.fillStyle = DIM; ctx.font = F(800, u * 0.65); ctx.fillText(c, gx0, y + u * 0.7); y += u * 1.1; const list = CODEX.map((e, i) => [e, i]).filter((q) => q[0].cat === c);
      list.forEach(([e, i], j) => { const x = gx0 + (j % cols) * (cs + gap), yy = y + Math.floor(j / cols) * (cs + gap), lk = !known(e), sl = cx.sel === i; cx.rects[i] = { x, y: yy, w: cs, h: cs };
        rrect(ctx, x, yy, cs, cs, 8); ctx.fillStyle = sl ? "rgba(30,44,90,.95)" : "rgba(10,14,30,.7)"; ctx.fill(); ctx.lineWidth = sl ? 3 : 1; ctx.strokeStyle = sl ? "#fff" : "rgba(255,255,255,.2)"; ctx.stroke(); codexIcon(k, e, x + cs / 2, yy + cs / 2, cs, lk); });
      y += Math.ceil(list.length / cols) * (cs + gap) + u * 0.1; }
    // detail panel
    const px = land ? W * 0.59 : L, pw = land ? Rr - W * 0.59 : Rr - L, py = land ? top : bot - panelH, ph = land ? bot - u * 2.4 - top : panelH - u * 0.2;
    rrect(ctx, px, py, pw, ph, 12); ctx.fillStyle = "rgba(8,12,28,.82)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 1.2; ctx.stroke();
    if (sel) { const lk = !known(sel), ic = u * 3.2; ctx.fillStyle = "rgba(255,255,255,.06)"; rrect(ctx, px + u * 0.7, py + u * 0.7, ic, ic, 10); ctx.fill(); codexIcon(k, sel, px + u * 0.7 + ic / 2, py + u * 0.7 + ic / 2, ic * 1.15, lk);
      ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.15); ctx.fillText(lk ? "???" : sel.name, px + u * 1.2 + ic, py + u * 1.7); ctx.fillStyle = DIM; ctx.font = F(700, u * 0.62); ctx.fillText({ ENEMIES: "ENEMY", ELEMENTS: "ELEMENT", POWERUPS: "POWERUP" }[sel.cat] + (lk ? "  ·  not discovered yet" : ""), px + u * 1.2 + ic, py + u * 2.45);
      let ty = py + u * 0.7 + ic + u * 1.1; const tw = pw - u * 1.4; ctx.fillStyle = FG === "#fff" ? "rgba(235,242,255,.95)" : FG; ctx.font = F(600, u * 0.78);
      const lines = lk ? [sel.cr ? "Appears from wave " + sel.wave + "." : sel.type ? "Reach wave " + sel.wave + " to meet this enemy." : sel.el ? "Appears from wave " + sel.wave + "." : "Collect this powerup to learn about it."] : [sel.line].concat(wrap(ctx, sel.tip || "", tw));
      for (const ln of lk ? wrap(ctx, lines[0], tw) : [].concat(...lines.map((q) => (typeof q === "string" ? wrap(ctx, q, tw) : q)))) { if (ty > py + ph - u * 1.4) break; ctx.fillText(ln, px + u * 0.7, ty); ty += u * 1.05; }
      if (!lk && sel.type && !sel.cr) { const Tt = TYPES[sel.type], sp = Tt.speed > 1.3 ? "fast" : Tt.speed < 0.7 ? "slow" : "medium"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.64); ctx.fillText("First seen wave " + sel.wave + "  ·  " + (Tt.hp || 1) + (Tt.hp > 1 ? " hits" : " hit") + "  ·  " + sp + "  ·  " + (Tt.harmless ? "harmless" : Tt.pts + (Tt.pts === 1 ? " pt" : " pts")), px + u * 0.7, py + ph - u * 0.7); } }
  }

  // ---------------------------------------------------------------- bot arena
  // A battlefield: 37 bots packed in a filled circle, each defending its own core. Hover a bot to bring it forward (neighbours get nudged aside), click to zoom in and read about it.
  // The right-hand panel designs your own bot (reaction time, wobble, foresight, build) with cheats, and runs it live in the middle of the field.
  const BUILDS = { NONE: "", EARLY: "h1,d1,o1,p1", MID: "h1,h2,h3,d1,d2,o1,o2,o3,p1,p2,p3", LATE: "h1,h2,h3,h4,d1,d2,d3,d4,o1,o2,o3,o4,p1,p2,p3,p4,p5,a1,a2", FULL: "p1,p2,p3,p4,p5,p6,h1,h2,h3,h4,h5,d1,d2,d3,d4,d5,d6,o1,o2,o3,o4,o5,a1,a2,a3,a4,a5" };
  const BUILD_NAMES = ["NONE", "EARLY", "MID", "LATE", "FULL", "YOURS"], SKILL_NAMES = ["PERFECT", "PRO", "GOOD", "AVERAGE", "NOVICE"];
  const SKILLP = { PERFECT: { ms: 0, sg: 0, fs: 1 }, PRO: { ms: 100, sg: 1, fs: 0 }, GOOD: { ms: 150, sg: 2, fs: 0 }, AVERAGE: { ms: 250, sg: 4, fs: 0 }, NOVICE: { ms: 400, sg: 8, fs: 0 } };
  const BOT_KEYS = ["speed", "back", "skill", "build", "react", "wobble", "fore", "run", "lives", "inf", "start", "clear"];
  const botUp = (str) => Object.fromEntries(str.split(",").filter(Boolean).map((x) => [x, 1]));
  const D0 = () => ({ skill: "GOOD", build: "MID", ms: 150, sg: 2, fs: 0, lives: 3, inf: 0, start: 1 });
  function botReset(c) { c.sim = C.init(c.rec.seed, { up: botUp(c.rec.u) }); c.sim.fxOn = false; c.i = 0; c.wait = 0; c.delay = c.mine ? 0 : Math.random() * 1.5; }
  function startBots(ui) {
    const B = root.GyreBots, b = V.bots; b.cells = []; b.speed = 1; b.msg = ""; b.sel = -1; b.selT = 0; b.hover = -1; b.ksel = 0; b.d = b.d || D0(); b.mine = false;
    if (!B || B.cv !== C.CV || !B.runs.length) b.msg = "bot data is missing for this version";
    else {
      // hex positions, centre outwards
      const pos = []; for (let q = -3; q <= 3; q++) for (let r = Math.max(-3, -q - 3); r <= Math.min(3, -q + 3); r++) pos.push({ q, r, ring: (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2, x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
      pos.sort((a, z) => a.ring - z.ring || Math.atan2(a.y, a.x) - Math.atan2(z.y, z.x));
      const runs = B.runs.slice(); const tail = runs.splice(7); let sd = 7; for (let i = tail.length - 1; i > 0; i--) { sd = (sd * 1103515245 + 12345) >>> 0; const j = sd % (i + 1); const t = tail[i]; tail[i] = tail[j]; tail[j] = t; }
      const ord = runs.concat(tail);
      pos.forEach((p, i) => { const rec = ord[i]; if (!rec) return; const c = { rec, log: unrle(rec.rle), runs: 0, final: 0, best: 0, hx: p.x, hy: p.y, ring: p.ring, hz: 0, idx: b.cells.length }; botReset(c); b.cells.push(c); });
    }
    V.hold.pending = false; V.hold.release = true; ui.go("bots");
  }
  function botSkillSet(d, name) { const p = SKILLP[name]; d.skill = name; d.ms = p.ms; d.sg = p.sg; d.fs = p.fs; }
  function botRun(ui) {
    const b = V.bots, d = b.d, c0 = b.cells[0]; if (!c0) return; if (!root.GyreBotlib) return;
    const up = d.build === "YOURS" ? Object.assign({}, loadUp()) : botUp(BUILDS[d.build]), seed = 1 + Math.floor(Math.random() * 99999), D = Math.round(d.ms / 16.67);
    const sim = C.init(seed, { up, start: d.start }); sim.maxLives = sim.lives = d.lives; sim.fxOn = false;
    const own = { seed, u: Object.keys(up).join(","), lab: "YOURS", build: d.build.toLowerCase(), kind: "custom", skill: d.skill.toLowerCase(), D, sigma: d.sg };
    if (!b.saved) b.saved = c0; const c = { rec: own, log: [], runs: 0, final: 0, best: 0, hx: 0, hy: 0, ring: 0, hz: 0, idx: 0, mine: true, sim, i: 0, wait: 0, delay: 0, inf: d.inf, fs: d.fs };
    c.live = root.GyreBotlib.brain(C, seed, { D, sigma: d.sg, foresight: !!d.fs, W: d.skill === "PERFECT" ? 20 : 12, depth: 36 }); b.cells[0] = c; b.mine = true; FX.nav(); b.sel = 0;
  }
  function botClear(ui) { const b = V.bots; if (b.saved) { b.cells[0] = b.saved; b.saved = null; botReset(b.cells[0]); } b.mine = false; if (b.sel === 0) b.sel = -1; FX.nav(); }
  function botFrame(ui, dt) {
    const b = V.bots; b.t += dt;
    for (const c of b.cells) {
      c.hz += ((c.idx === b.hover ? 1 : 0) - c.hz) * Math.min(1, dt * 12);
      if (c.delay > 0) { c.delay -= dt; continue; }
      if (c.live) { if (c.sim.over) continue; const n = Math.min(b.speed, 8); for (let q = 0; q < n && !c.sim.over; q++) { if (c.inf) { c.sim.maxLives = Math.max(c.sim.maxLives, 3); c.sim.lives = Math.max(c.sim.lives, 3); } C.step(c.sim, c.live(c.sim)); } c.best = Math.max(c.best, c.sim.wave); if (c.sim.over) c.final = c.sim.wave; continue; }
      if (c.wait > 0) { c.wait -= dt; if (c.wait <= 0) botReset(c); continue; }
      for (let q = 0; q < b.speed; q++) { C.step(c.sim, !!c.log[c.i++]); if (c.sim.over || c.i >= c.log.length) { c.final = c.sim.wave; c.best = Math.max(c.best, c.final); c.runs++; c.wait = 2.5; break; } } c.best = Math.max(c.best, c.sim.wave);
    }
    b.selT += ((b.sel >= 0 ? 1 : 0) - b.selT) * Math.min(1, dt * 7);
    const m = b.mouse; b.hover = -1; if (m && b.sel < 0 && b.pos) { let bd = 1e9; for (const c of b.cells) { const p = b.pos[c.idx]; if (!p) continue; const dd = Math.hypot(m.x - p.x, m.y - p.y); if (dd < p.r * 0.95 && dd < bd) { bd = dd; b.hover = c.idx; } } }
  }
  // controls of the design panel: slider / choice / toggle / button
  const botCtl = (b) => { const d = b.d; return {
    skill: { t: "choice", label: "SKILL", val: d.skill, fn: (dir) => { const i = SKILL_NAMES.indexOf(d.skill); botSkillSet(d, SKILL_NAMES[(i + dir + 5) % 5]); } },
    build: { t: "choice", label: "BUILD", val: d.build, fn: (dir) => { const i = BUILD_NAMES.indexOf(d.build); d.build = BUILD_NAMES[(i + dir + 6) % 6]; } },
    react: { t: "slider", label: "REACTION", val: d.ms + " ms", f: d.ms / 400, fn: (dir, f) => { d.ms = f !== undefined ? Math.round(clamp(f, 0, 1) * 20) * 20 : (d.ms + dir * 20 + 420) % 420; if (d.ms > 400) d.ms = 0; d.skill = "CUSTOM"; } },
    wobble: { t: "slider", label: "WOBBLE", val: d.sg + " ticks", f: d.sg / 12, fn: (dir, f) => { d.sg = f !== undefined ? Math.round(clamp(f, 0, 1) * 12) : (d.sg + dir + 13) % 13; d.skill = "CUSTOM"; } },
    fore: { t: "toggle", label: "SEES SPAWNS AHEAD", val: d.fs ? "YES" : "NO", on: d.fs, fn: () => { d.fs = d.fs ? 0 : 1; d.skill = "CUSTOM"; } },
    lives: { t: "slider", label: "LIVES", val: String(d.lives), f: (d.lives - 1) / 8, cheat: 1, fn: (dir, f) => { d.lives = f !== undefined ? 1 + Math.round(clamp(f, 0, 1) * 8) : ((d.lives - 1 + dir + 9) % 9) + 1; } },
    inf: { t: "toggle", label: "INFINITE HEALTH", val: d.inf ? "ON" : "OFF", on: d.inf, cheat: 1, fn: () => { d.inf = d.inf ? 0 : 1; } },
    start: { t: "slider", label: "START WAVE", val: String(d.start), f: (d.start - 1) / 29, cheat: 1, fn: (dir, f) => { d.start = f !== undefined ? 1 + Math.round(clamp(f, 0, 1) * 29) : ((d.start - 1 + dir * 3 + 30) % 30) + 1; } },
    run: { t: "button", label: b.mine ? "RESTART MY BOT" : "RUN MY BOT", col: "#7dff9c", fn: () => botRun(ui_ref) },
    clear: { t: "button", label: "REMOVE MY BOT", col: "#ff9a9a", fn: () => botClear(ui_ref) } }; };
  function botAct(ui, key, f) {
    ui_ref = ui; const b = V.bots;
    if (key === "speed") { b.speed = b.speed === 1 ? 4 : b.speed === 4 ? 16 : 1; FX.nav(); return; } if (key === "back") { ui.toMenu(); return; }
    const c = botCtl(b)[key]; if (!c) return; c.fn(1, f); if (c.t !== "button") FX.nav();
  }
  function botPointer(ui) {
    const b = V.bots, p = ui.lastPtr, h = V.hold; h.release = true; if (!p) return; const inR = (q) => q && p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h;
    for (const k of ["speed", "back"]) if (inR(b.ctl[k])) { botAct(ui, k); return; }
    if (b.sel >= 0) { if (inR(b.ctl.copy)) { const c = b.cells[b.sel], d = b.d; if (c && c.rec.kind !== "custom") { d.ms = Math.round(c.rec.D * 16.67); d.sg = c.rec.sigma; d.fs = c.rec.kind === "oracle" ? 1 : 0; d.skill = "CUSTOM"; const nm = (c.rec.build || "none").toUpperCase(); d.build = BUILD_NAMES.includes(nm) ? nm : d.build; } b.sel = -1; FX.nav(); return; } if (inR(b.ctl.close)) { b.sel = -1; FX.nav(); return; } }
    else for (const k of ["skill", "build", "react", "wobble", "fore", "run", "lives", "inf", "start", "clear"]) { const r = b.ctl[k]; if (inR(r)) { b.ksel = BOT_KEYS.indexOf(k); const c = botCtl(b)[k]; if (c.t === "slider") { b.drag = k; botAct(ui, k, (p.x - r.x - r.w * 0.08) / (r.w * 0.84)); } else botAct(ui, k); return; } }
    let hitI = -1, bd = 1e9; for (const c of b.cells) { const q = b.pos && b.pos[c.idx]; if (!q) continue; const dd = Math.hypot(p.x - q.x, p.y - q.y); if (dd < q.r && dd < bd) { bd = dd; hitI = c.idx; } }
    if (hitI >= 0 && b.sel < 0) { b.sel = hitI; b.hover = -1; FX.nav(); } else if (b.sel >= 0 && hitI !== b.sel) { b.sel = hitI >= 0 ? hitI : -1; FX.nav(); } else if (b.sel >= 0) { b.sel = -1; FX.nav(); }
  }
  function onBotMove(ui) {
    if (ui.mode !== "bots") return; const b = V.bots, p = ui.lastPtr; if (!p) return; if (p.type === "mouse") b.mouse = { x: p.x, y: p.y };
    if (b.drag && ui.held) { const r = b.ctl[b.drag]; if (r) botAct(ui, b.drag, (p.x - r.x - r.w * 0.08) / (r.w * 0.84)); } else b.drag = null;
  }
  function drawBots(ui, k) {
    const { ctx, W, H, u, L, Rr, Tp, DIM, F, veil, tc, land, pad } = k, b = V.bots, t = ui.time; veil(0.8); ui_ref = ui; b.ctl = {};
    const cells = b.cells, waves = cells.map((c) => (c.live ? c.sim.wave : c.wait > 0 ? c.final : c.sim.wave)), alive = cells.filter((c) => !(c.live ? c.sim.over : c.wait > 0)).length, avg = waves.length ? Math.round(waves.reduce((a, q) => a + q, 0) / waves.length) : 0;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.4); ctx.fillText("BOT ARENA", L, Tp + u * 0.5); ctx.fillStyle = DIM; ctx.font = F(700, u * 0.66); ctx.fillText(cells.length ? alive + " alive  ·  average wave " + avg + "  ·  best " + Math.max(...waves) : (b.msg || ""), L, Tp + u * 1.35);
    const bw = u * 4.4, bh = u * 1.7; b.ctl.back = backRect(ui, k); b.ctl.speed = { x: Rr - bw, y: Tp - u * 0.8, w: bw, h: bh };
    drawBackBtn(ui, k, "MENU", b.ksel === 1 && !ui.lastPtr); btn(k, b.ctl.speed, b.speed + "×", { size: u * 0.9, col: "#ff9a5a", sel: b.ksel === 0 && !ui.lastPtr, hold: true });
    if (!cells.length) return;
    // layout: the battlefield on the left (top in portrait), the panel beside (below) it
    const top = Tp + u * 2.2, bot = k.B - u * 2.8, split = land ? W * 0.6 : 0, ar = land ? { x: L, y: top, w: split - L, h: bot - top } : { x: L, y: top, w: Rr - L, h: Math.min(Rr - L, (bot - top) * 0.52) }, pn = land ? { x: split + u * 0.6, y: top, w: Rr - split - u * 0.6, h: bot - top } : { x: L, y: ar.y + ar.h + u * 0.5, w: Rr - L, h: bot - ar.y - ar.h - u * 0.5 };
    const Ra = Math.min(ar.w, ar.h) / 2 - 2, acx = ar.x + ar.w / 2, acy = ar.y + ar.h / 2, rb = Ra / 7.15, dd = rb * 2.06, sel = b.sel, st = b.selT, hv = cells[b.hover];
    // ---- backdrop: the arena floor
    ctx.save(); const g = ctx.createRadialGradient(acx, acy, Ra * 0.1, acx, acy, Ra * 1.05); g.addColorStop(0, "rgba(22,32,68,.9)"); g.addColorStop(1, "rgba(6,9,20,.95)"); ctx.fillStyle = g; circ(ctx, acx, acy, Ra * 1.02); ctx.fill();
    ctx.strokeStyle = "rgba(125,170,255,.22)"; ctx.lineWidth = 2; circ(ctx, acx, acy, Ra * 1.02); ctx.stroke(); ctx.strokeStyle = "rgba(125,170,255,.1)"; ctx.lineWidth = 1; circ(ctx, acx, acy, Ra * 1.08); ctx.stroke();
    ctx.strokeStyle = "rgba(125,170,255,.18)"; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + t * 0.02, l = i % 5 ? 5 : 11; ctx.beginPath(); ctx.moveTo(acx + Math.cos(a) * Ra * 1.1, acy + Math.sin(a) * Ra * 1.1); ctx.lineTo(acx + Math.cos(a) * (Ra * 1.1 + l), acy + Math.sin(a) * (Ra * 1.1 + l)); ctx.stroke(); }
    ctx.setLineDash([3, 8]); ctx.strokeStyle = "rgba(125,170,255,.14)"; for (const f of [0.35, 0.62, 0.85]) { circ(ctx, acx, acy, Ra * f); ctx.stroke(); } ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(acx - Ra, acy); ctx.lineTo(acx + Ra, acy); ctx.moveTo(acx, acy - Ra); ctx.lineTo(acx, acy + Ra); ctx.strokeStyle = "rgba(125,170,255,.07)"; ctx.stroke();
    const sw = (t * 0.5) % TAU; for (let i = 0; i < 14; i++) { ctx.fillStyle = "rgba(90,160,255," + 0.05 * (1 - i / 14) + ")"; ctx.beginPath(); ctx.moveTo(acx, acy); ctx.arc(acx, acy, Ra, sw - i * 0.05 - 0.05, sw - i * 0.05); ctx.fill(); }
    ctx.restore();
    // ---- cells: positions with hover push and select-zoom
    b.pos = b.pos || {}; const order = cells.slice().sort((p, q) => (p.idx === sel) - (q.idx === sel) || p.hz - q.hz);
    const basePos = (c) => [acx + c.hx * dd, acy + c.hy * dd];
    for (const c of order) {
      let [x, y] = basePos(c), r = rb;
      for (const o of cells) { if (o === c || o.hz < 0.01) continue; const [ox, oy] = basePos(o), vx = x - ox, vy = y - oy, ds = Math.hypot(vx, vy) || 1, fall = Math.max(0, 1 - ds / (dd * 2.4)); x += (vx / ds) * o.hz * fall * rb * 0.55; y += (vy / ds) * o.hz * fall * rb * 0.55; }
      r *= 1 + 0.26 * c.hz;
      let alpha = 1;
      if (sel >= 0 || st > 0.01) { if (c.idx === sel) { const R2 = Ra * 0.8; x += (acx - x) * st; y += (acy - y) * st; r = r + (R2 - r) * st; } else { const vx = x - acx, vy = y - acy, ds = Math.hypot(vx, vy) || 1; x += (vx / ds) * st * Ra * 0.3; y += (vy / ds) * st * Ra * 0.3; alpha = 1 - 0.7 * st; } }
      b.pos[c.idx] = { x, y, r };
      drawCell(k, c, x, y, r, alpha, c.idx === sel ? st : 0, ui);
    }
    // hover label
    if (hv && b.pos[hv.idx]) { const p = b.pos[hv.idx], s2 = hv.sim, lb = (hv.rec.kind === "oracle" ? "PERFECT" : hv.rec.kind === "custom" ? "YOURS" : hv.rec.skill.toUpperCase()) + "  ·  " + (hv.rec.build || "").toUpperCase() + "  ·  wave " + s2.wave; ctx.font = F(800, u * 0.62); const tw = ctx.measureText(lb).width + u * 1.2, tx = clamp(p.x - tw / 2, L, Rr - tw), ty = Math.max(top + 2, p.y - p.r * 1.3 - u * 1.6); rrect(ctx, tx, ty, tw, u * 1.3, 8); ctx.fillStyle = "rgba(6,9,22,.92)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.stroke(); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText(lb, tx + tw / 2, ty + u * 0.88); }
    drawBotPanel(ui, k, pn);
  }
  // one bot's circle. detail > 0 draws the real enemy art and thicker shields (used when zoomed in)
  function drawCell(k, c, x, y, r, alpha, detail, ui, gh) {
    const { ctx, tc, u, F } = k, s = c.sim, dead = c.live ? s.over : c.wait > 0, pre = c.delay > 0, kk = (r * 0.98) / 214, minPx = 2.3 / kk, b = V.bots, selc = c.idx === b.sel;
    ctx.save(); ctx.globalAlpha = alpha; if (!gh) { circ(ctx, x, y, r); ctx.fillStyle = "rgba(5,8,20,.9)"; ctx.fill(); } ctx.save(); if (!gh) { circ(ctx, x, y, r); ctx.clip(); } ctx.translate(x, y); ctx.scale(kk, kk);
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 2 / kk; for (const q of [60, 110, 160]) { circ(ctx, 0, 0, q); ctx.stroke(); }
    if (!pre) {
      for (const sh of s.shots) { const x1 = Math.cos(sh.a) * sh.r, y1 = Math.sin(sh.a) * sh.r, T0 = TYPES[sh.type], pw = T0.power;
        if (detail > 0.5 && !pw) { drawEnemy(ctx, T, sh, s, ui); continue; }
        ctx.globalAlpha = alpha * (sh.ghost ? 0.35 : 1); ctx.fillStyle = pw ? PCOL[pw] || "#fff" : sh.el ? ELCOL[sh.el] : tc[sh.type] || tc.dart || "#fff"; ctx.beginPath(); ctx.arc(x1, y1, Math.max(pw ? 11 : sh.size * 1.25, minPx), 0, 7); if (pw) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(4, minPx * 0.6); ctx.stroke(); } else ctx.fill(); }
      ctx.globalAlpha = alpha; const col = s.pw.sword > 0 ? PCOL.sword : tc.shield, half = (P.ARC * (s.arcK || 1) / 2) / s.r; ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineWidth = Math.max(detail > 0.5 ? 9 : 14, minPx * 1.1);
      if (s.pw.sword > 0) { ctx.beginPath(); ctx.moveTo(Math.cos(s.th) * 22, Math.sin(s.th) * 22); ctx.lineTo(Math.cos(s.th) * P.BLADE_R, Math.sin(s.th) * P.BLADE_R); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(0, 0, s.r, s.th - half, s.th + half); ctx.stroke(); if (s.pw.twin > 0) { ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.arc(0, 0, s.r, s.th + Math.PI - half, s.th + Math.PI + half); ctx.stroke(); ctx.setLineDash([]); } }
      if (s.sent && s.sent.out && s.pw.sentinel > 0) { ctx.strokeStyle = PCOL.sentinel; ctx.lineWidth = Math.max(10, minPx); ctx.beginPath(); ctx.arc(0, 0, P.SENT_R, s.sent.a - 0.15, s.sent.a + 0.15); ctx.stroke(); }
      ctx.fillStyle = s.lives > 2 ? tc.core : s.lives > 1 ? "#ff9f4d" : "#ff5a5a"; ctx.beginPath(); ctx.arc(0, 0, Math.max(20, minPx * 1.3), 0, 7); ctx.fill(); }
    ctx.restore();
    if (dead && !gh) { ctx.fillStyle = "rgba(0,0,0,.55)"; circ(ctx, x, y, r); ctx.fill(); if (r > u * 2.6) { ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(900, Math.max(9, r * 0.3)); ctx.fillText("WAVE " + c.final, x, y + r * 0.1); } }
    if (gh) { ctx.globalAlpha = alpha * 1.4; ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(${T.ring},.9)`; circ(ctx, x, y, r * 0.98); ctx.stroke(); ctx.restore(); return; }
    ctx.globalAlpha = alpha; ctx.lineWidth = selc ? 3 : 1 + 2 * c.hz; ctx.strokeStyle = c.mine ? "rgba(255,225,77," + (0.5 + 0.3 * Math.sin(ui.time * 3)) + ")" : selc ? "#fff" : "rgba(160,190,255," + (0.07 + 0.5 * c.hz) + ")"; circ(ctx, x, y, r); ctx.stroke();
    ctx.restore();
  }
  function drawBotPanel(ui, k, pn) {
    const { ctx, u, F, DIM, land } = k, b = V.bots, d = b.d; rrect(ctx, pn.x, pn.y, pn.w, pn.h, 14); ctx.fillStyle = "rgba(8,12,28,.72)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1.2; ctx.stroke();
    const px = pn.x + u * 0.7, pw = pn.w - u * 1.4; ctx.textAlign = "left";
    if (b.sel >= 0 && b.cells[b.sel]) {
      const c = b.cells[b.sel], s = c.sim, r = c.rec, nm = r.kind === "oracle" ? "PERFECT BOT" : r.kind === "custom" ? "YOUR BOT" : r.skill.toUpperCase() + " BOT", counts = {}; for (const id of (r.u || "").split(",").filter(Boolean)) { const n = C.UPG && Object.keys(C.UPG).find((ln) => C.UPG[ln].some((q) => q.id === id)); if (n) counts[n] = (counts[n] || 0) + 1; }
      let y = pn.y + u * 1.6; ctx.fillStyle = r.kind === "custom" ? "#ffe14d" : "#fff"; ctx.font = F(900, u * 1.15); ctx.fillText(nm, px, y); y += u * 0.95; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.62); ctx.fillText(((r.build || "none") + " build  ·  " + (r.kind === "oracle" ? "searches the real game, sees the spawns" : r.kind === "custom" ? "your settings" : "plans a couple of seconds ahead")).toUpperCase(), px, y); y += u * 1.2;
      const rows = [["WAVE", s.wave + (c.best > s.wave ? "  (best " + c.best + ")" : "")], ["LIVES", s.lives + " / " + s.maxLives], ["SCORE", s.score], ["KILLS", s.ev.kills], ["HITS TAKEN", s.ev.hits], ["REACTION", r.kind === "oracle" ? "instant" : Math.round(r.D * 16.67) + " ms"], ["WOBBLE", r.kind === "oracle" ? "none" : r.sigma + " ticks"], ["RUNS", c.runs + (c.live ? "" : " finished")]];
      const colw = pw / 2; ctx.font = F(800, u * 0.66); rows.forEach(([a, v], i) => { const cx = px + (i % 2) * colw, cy = y + Math.floor(i / 2) * u * 1.55; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.5); ctx.fillText(a, cx, cy); ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.8); ctx.fillText(String(v), cx, cy + u * 0.78); }); y += Math.ceil(rows.length / 2) * u * 1.55 + u * 0.2;
      ctx.fillStyle = DIM; ctx.font = F(700, u * 0.5); ctx.fillText("UPGRADES", px, y); y += u * 0.2; let cx2 = px; for (const ln of Object.keys(C.UPG)) { const n = counts[ln] || 0, lab = (ln === "drops" ? "POWER" : ln.slice(0, 3).toUpperCase()) + " " + n + "/" + C.UPG[ln].length; ctx.font = F(800, u * 0.55); const w = ctx.measureText(lab).width + u * 0.7; if (cx2 + w > px + pw) { cx2 = px; y += u * 1.05; } rrect(ctx, cx2, y + u * 0.15, w, u * 0.9, 7); ctx.fillStyle = n ? "rgba(125,170,255,.22)" : "rgba(255,255,255,.06)"; ctx.fill(); ctx.fillStyle = n ? "#fff" : "rgba(220,230,255,.5)"; ctx.textAlign = "center"; ctx.fillText(lab, cx2 + w / 2, y + u * 0.8); ctx.textAlign = "left"; cx2 += w + u * 0.3; }
      const bh = u * 1.9, by = pn.y + pn.h - bh - u * 0.6; b.ctl.copy = { x: px, y: by, w: pw * 0.62 - 4, h: bh }; b.ctl.close = { x: px + pw * 0.62 + 4, y: by, w: pw * 0.38 - 4, h: bh }; if (r.kind !== "custom") btn(k, b.ctl.copy, "COPY TO DESIGNER", { size: u * 0.62, col: "#7dff9c" }); else b.ctl.copy = null; btn(k, r.kind !== "custom" ? b.ctl.close : { x: px, y: by, w: pw, h: bh }, "CLOSE", { size: u * 0.7 }); if (r.kind === "custom") b.ctl.close = { x: px, y: by, w: pw, h: bh };
      return;
    }
    // ---- design panel
    ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.0); ctx.fillText("DESIGN A BOT", px, pn.y + u * 1.4); ctx.fillStyle = DIM; ctx.font = F(600, u * 0.55); ctx.fillText("it plays live in the middle of the field", px, pn.y + u * 2.1);
    const C2 = botCtl(b), gap = u * 0.4, cw = (pw - gap) / 2, ch = Math.min(u * 2.9, (pn.h - u * 5.6) / 5); let y = pn.y + u * 2.6;
    const place = (key, col, row, span) => { const x = px + (span ? 0 : col * (cw + gap)), w = span ? pw : cw, r = { x, y: y + row * (ch + gap), w, h: ch }; b.ctl[key] = r; const c = C2[key], sel = b.ksel === BOT_KEYS.indexOf(key) && !ui.lastPtr, cheat = c.cheat;
      rrect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fillStyle = c.t === "button" ? "rgba(20,40,34,.85)" : "rgba(10,14,32,.8)"; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.2; ctx.strokeStyle = sel ? "#fff" : c.t === "button" ? c.col : cheat ? "rgba(255,170,90,.55)" : "rgba(255,255,255,.22)"; ctx.stroke();
      if (c.t === "button") { ctx.textAlign = "center"; ctx.fillStyle = c.col; ctx.font = F(900, Math.min(u * 0.78, ch * 0.34)); ctx.fillText(c.label, r.x + r.w / 2, r.y + r.h * 0.62); ctx.textAlign = "left"; return; }
      ctx.fillStyle = cheat ? "#ffb070" : DIM; ctx.font = F(700, Math.min(u * 0.5, ch * 0.22)); ctx.textAlign = "left"; ctx.fillText(c.label, r.x + r.w * 0.08, r.y + ch * 0.3); ctx.textAlign = "right"; ctx.fillStyle = "#fff"; ctx.font = F(900, Math.min(u * 0.74, ch * 0.3)); ctx.fillText(c.val, r.x + r.w * 0.92, r.y + ch * 0.3); ctx.textAlign = "left";
      const ty = r.y + ch * 0.68, tx0 = r.x + r.w * 0.08, tw = r.w * 0.84;
      if (c.t === "slider") { ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(tx0, ty); ctx.lineTo(tx0 + tw, ty); ctx.stroke(); ctx.strokeStyle = cheat ? "#ffb070" : "#7ad0ff"; ctx.beginPath(); ctx.moveTo(tx0, ty); ctx.lineTo(tx0 + tw * c.f, ty); ctx.stroke(); ctx.fillStyle = "#fff"; circ(ctx, tx0 + tw * c.f, ty, Math.max(4, ch * 0.1)); ctx.fill(); }
      else if (c.t === "toggle") { const pw2 = Math.min(tw, ch * 1.1), ph2 = ch * 0.2; rrect(ctx, tx0, ty - ph2 / 2, pw2, ph2, ph2 / 2); ctx.fillStyle = c.on ? (cheat ? "#ffb070" : "#7dff9c") : "rgba(255,255,255,.2)"; ctx.fill(); ctx.fillStyle = "#fff"; circ(ctx, tx0 + (c.on ? pw2 - ph2 / 2 : ph2 / 2), ty, ph2 * 0.42); ctx.fill(); }
      else { ctx.fillStyle = "rgba(220,230,255,.5)"; ctx.font = F(800, Math.min(u * 0.6, ch * 0.26)); ctx.textAlign = "center"; ctx.fillText("‹   tap to change   ›", r.x + r.w / 2, ty + ch * 0.1); ctx.textAlign = "left"; } };
    place("skill", 0, 0); place("build", 1, 0); place("react", 0, 1); place("wobble", 1, 1); place("fore", 0, 2); place("run", 1, 2);
    const cy = y + 3 * (ch + gap); ctx.fillStyle = "#ffb070"; ctx.font = F(800, u * 0.55); ctx.fillText("CHEATS", px, cy + u * 0.4); y = cy + u * 0.6;
    place("lives", 0, 0); place("inf", 1, 0); place("start", 0, 1); place("clear", 1, 1);
  }

  // ---------------------------------------------------------------- saved replays
  const REP_ROWS = (ui) => { const k = geom(ui); return Math.max(3, Math.min(8, Math.floor((k.B - (k.Tp + k.u * 4.2) - k.u * 1.4) / (k.u * 3)))); };
  function repPage(ui) { const n = REP_ROWS(ui), r = V.rep; r.page = clamp(Math.floor(r.sel / n), 0, Math.max(0, Math.ceil(V.rep.list.length / n) - 1)); return n; }
  function startWatch(ui, idx) {
    const r = V.rep.list[idx]; if (!r) return; const up = {}; r.up.split(",").filter(Boolean).forEach((x) => (up[x] = 1)); const log = unrle(r.rle);
    V.watch = { rec: r, theme: ui.owned.includes(r.theme) || DEV ? r.theme : ui.theme, up, log, log2: r.rle2 ? unrle(r.rle2) : null, n: log.length, speed: ui.set.rspeed, paused: false, acc: 0, i: 0, end: 0, s: null }; watchSeek(0); V.trail.length = 0; V.parts.length = V.texts.length = V.rings.length = V.coins.length = 0; ui.go("watch"); FX.droneOn(false);
  }
  const wStep = (w, i) => { const h = !!w.log[i], h2 = w.log2 ? !!w.log2[i] : false; if (w.rec.mp === "vs") C.vsStep(w.s, h, h2); else C.step(w.s, h, h2); };
  function watchSeek(target) {
    const w = V.watch, vs = w.rec.mp === "vs", sim = vs ? C.vsInit(w.rec.seed, { up: w.up }) : C.init(w.rec.seed, { up: w.up, zen: w.rec.zen, start: w.rec.sw, coop: w.rec.mp === "coop" }); w.s = sim; for (let i = 0; i < target && !sim.over; i++) wStep(w, i); sim.fxOn = true; if (vs) { sim.a.fxOn = sim.b.fxOn = true; sim.a.fx.length = sim.b.fx.length = 0; } else sim.fx.length = 0; w.i = target; w.end = 0;
  }
  function watchFrame(ui, dt) {
    const w = V.watch; if (!w) return; if (!w.paused) { w.acc += dt * 60 * w.speed; let n = Math.floor(w.acc); w.acc -= n; n = Math.min(n, 24); FX.off = w.speed > 2;
      while (n-- > 0 && w.i < w.n && !w.s.over) { wStep(w, w.i++); } if (w.s.mp === "vs") { [w.s.a, w.s.b].forEach((sd, i) => useSide(i, () => consume(sd, ui))); } else { consume(w.s, ui); V.trail.push({ th: w.s.th, r: w.s.r }); if (V.trail.length > 9) V.trail.shift(); } FX.off = false; if ((w.s.over || w.i >= w.n)) w.end += dt; } else if (w.s.mp === "vs") { w.s.a.fx.length = w.s.b.fx.length = 0; } else w.s.fx.length = 0;
  }
  function drawReplays(ui, k) {
    const { ctx, W, H, u, L, Rr, Tp, FG, DIM, F, veil } = k, r = V.rep, list = r.list; veil(0.62); r.rects = []; r.del = []; r.ctl = {};
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText("REPLAYS", L, Tp + u * 0.5);
    r.ctl.back = backRect(ui, k); r.backSel = r.sel === list.length;
    if (!list.length) { ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.9); ctx.fillText("No saved replays yet.", W / 2, H * 0.4); ctx.font = F(600, u * 0.75); ctx.fillText("After a run ends, press SAVE REPLAY (or the R key).", W / 2, H * 0.4 + u * 1.5); return; }
    const per = repPage(ui), p0 = r.page * per, bh = u * 2.6, gap = u * 0.4, bw = Math.min(W - L * 2, u * 26), x = W / 2 - bw / 2; let y = Tp + u * 2.2;
    for (let i = p0; i < Math.min(list.length, p0 + per); i++) {
      const it = list[i], rc = { x, y, w: bw - u * 2.6, h: bh }, sel = i === r.sel; r.rects[i] = rc;
      btn(k, rc, "", { sel, hold: true, col: "#ff9a5a" });
      ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.05); ctx.fillText("#" + (it.n || "·") + "  " + (it.mp ? (it.mp === "vs" ? "VERSUS " : "CO-OP ") : "") + it.score + (it.zen ? "  ZEN" : "") + (it.mp === "vs" ? (it.win === 0 ? " · DRAW" : " · P" + it.win + " WON") : ""), rc.x + u * 0.9, rc.y + bh * 0.46); ctx.fillStyle = "rgba(220,230,255,.75)"; ctx.font = F(600, u * 0.62); ctx.fillText("wave " + it.wave + "  ·  " + fmtT(it.ticks) + "  ·  " + fmtD(it.at), rc.x + u * 0.9, rc.y + bh * 0.8);
      ctx.textAlign = "right"; ctx.fillStyle = "#ff9a5a"; ctx.font = F(900, u * 0.9); ctx.fillText(sel ? "▶ WATCH" : "▶", rc.x + rc.w - u * 0.8, rc.y + bh * 0.6);
      const dr = { x: x + bw - u * 2.4, y, w: u * 2.4, h: bh }; r.del[i] = dr; btn(k, dr, r.confirm === i ? "SURE?" : "✕", { edge: "rgba(255,120,120,.5)", text: r.confirm === i ? "#ff8a8a" : "rgba(255,160,160,.9)", size: r.confirm === i ? u * 0.62 : u * 1.1 }); y += bh + gap;
    }
    const pages = Math.ceil(list.length / per); if (pages > 1) { r.ctl.prev = { x: W / 2 - u * 6, y: y + u * 0.2, w: u * 4, h: u * 2 }; r.ctl.next = { x: W / 2 + u * 2, y: y + u * 0.2, w: u * 4, h: u * 2 }; btn(k, r.ctl.prev, "‹", { size: u * 1.4 }); btn(k, r.ctl.next, "›", { size: u * 1.4 }); ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.7); ctx.fillText((r.page + 1) + " / " + pages, W / 2, y + u * 1.55); }
    ctx.textAlign = "center"; ctx.fillStyle = DIM; ctx.font = F(700, u * 0.62); ctx.fillText("tap a replay to select it, tap again to watch  ·  or: TAP = next, HOLD = watch", W / 2, k.B - u * 0.3);
  }
  // ---------------------------------------------------------------- GIF export of a replay (records the world while the replay plays; the HUD is left out)
  const GIFW = 432, GIFMAX = 120;
  function gifToggle(ui) { const g = V.gif; if (g.busy) return; if (g.rec) { gifStop(ui); return; } const w = V.watch; if (!w || !root.GyreGif) return; if (w.i >= w.n - 5) { watchSeek(0); V.trail.length = 0; } w.paused = false; g.rec = true; g.frames = []; g.hist = new Uint32Array(32768); g.last = performance.now(); g.c = null; g.msg = "RECORDING  ·  tap GIF again to stop"; g.msgT = 99; FX.nav(); }
  function gifCapture(ui) {
    const g = V.gif, now = performance.now(); if (now - g.last < 1000 / 15) return; g.last = now; const cv = ui.cv; if (!cv) return;
    const w = GIFW, h = Math.round((w * cv.height) / cv.width) & ~1; if (!g.c) { g.c = document.createElement("canvas"); g.c.width = w; g.c.height = h; g.x = g.c.getContext("2d", { willReadFrequently: true }); g.x.imageSmoothingQuality = "high"; }
    g.x.drawImage(cv, 0, 0, w, h); g.frames.push({ w, h, px: root.GyreGif.pack(g.x.getImageData(0, 0, w, h).data, w, h, g.hist) });
    const wt = V.watch; if (g.frames.length >= GIFMAX || (wt && wt.end > 1.2) || ui.mode !== "watch") gifStop(ui);
  }
  function gifStop(ui) {
    const g = V.gif; g.rec = false; if (g.frames.length < 4) { g.msg = "TOO SHORT"; g.msgT = 2; g.frames = []; return; } g.busy = true; g.msg = "ENCODING " + g.frames.length + " FRAMES…"; g.msgT = 99;
    setTimeout(async () => {
      const ix = root.GyreGif.toIndexed(g.frames, g.hist), bytes = root.GyreGif.encode(ix.frames, 7, ix.pal), blob = new Blob([bytes], { type: "image/gif" }); g.frames = [];
      try { const dl = root.claude && root.claude.use ? await root.claude.use("downloads") : null;
        if (dl) { await dl.save({ filename: "exo-core-replay.gif", data: blob }); g.msg = "GIF SAVED"; }
        else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "exo-core-replay.gif"; document.body.appendChild(a); a.click(); a.remove(); g.msg = "GIF DOWNLOADED"; }
      } catch (e) { g.msg = e && e.code === "declined" ? "SAVE CANCELLED" : "COULD NOT SAVE THE GIF HERE"; }
      g.busy = false; g.msgT = 3;
    }, 40);
  }
  function drawWatchBar(ui, k) {
    const { ctx, W, H, u, L, Rr, B, F } = k, w = V.watch; if (!w) return; V.wrects = [];
    const bh = u * 2, y = B - bh - u * 3.1, by = y - bh - u * 0.2, gp = u * 0.3, bw = (Rr - L - gp * 3) / 5.6;
    const b = { x: L, y, w: bw, h: bh }, sp = { x: L + bw + gp, y, w: bw * 0.8, h: bh }, pz = { x: L + bw * 1.8 + gp * 2, y, w: bw * 0.8, h: bh }, gf = { x: L + bw * 2.6 + gp * 3, y, w: bw * 0.9, h: bh }, st = { x: L + bw * 3.5 + gp * 4, y, w: Rr - L - bw * 3.5 - gp * 4, h: bh }, bar = { x: L, y: by + bh * 0.3, w: Rr - L, h: bh * 0.4 };
    btn(k, b, "BACK", { size: u * 0.8 }); btn(k, sp, w.speed + "×", { size: u * 0.95, col: "#ff9a5a" }); btn(k, pz, w.paused ? "▶" : "❚❚", { size: u * 0.9 }); btn(k, st, "STYLE: " + THEMES[w.theme].name.toUpperCase(), { size: Math.min(u * 0.8, st.h * 0.34), col: "#ffd24d" }); btn(k, gf, V.gif.busy ? "…" : V.gif.rec ? "● " + V.gif.frames.length : "GIF", { size: u * 0.8, col: "#ff6b8a", text: V.gif.rec ? "#ff8a9a" : "#fff" });
    ctx.fillStyle = "rgba(255,255,255,.18)"; rrect(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2); ctx.fill(); ctx.fillStyle = "#ff9a5a"; rrect(ctx, bar.x, bar.y, Math.max(bar.h, bar.w * (w.i / Math.max(1, w.n))), bar.h, bar.h / 2); ctx.fill();
    V.wrects = [b, sp, pz, { x: bar.x, y: by, w: bar.w, h: bh }, bar, st, gf]; if (V.gif.msgT > 0) { ctx.textAlign = "center"; ctx.fillStyle = "#ffb6c6"; ctx.font = F(800, u * 0.75); ctx.fillText(V.gif.msg, W / 2, k.Tp + u * 2.3); }
    ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = F(800, u * 0.8); ctx.fillText((w.end > 0.5 ? "REPLAY ENDED" : "REPLAY") + (w.rec.zen ? " · ZEN" : "") + (w.rec.sw > 1 ? " · FROM WAVE " + w.rec.sw : "") + (w.rec.cv !== C.CV ? " · OLD VERSION, MAY NOT MATCH" : ""), W / 2, k.Tp + u * 1.2);
  }

  // ---------------------------------------------------------------- game over: replay on the left (top on portrait), results on the right (below on portrait)
  function overLayout(ui) {
    const g = geom(ui), { W, H, u, pad, L, Rr } = g, top = pad + ui.inset.t, land = W > H * 1.15; let frame, panel;
    if (land) { frame = { x: L, y: top, w: W * 0.46 - L, h: H - top - pad - ui.inset.b }; panel = { x: W * 0.5 + u * 0.5, y: top, w: Rr - (W * 0.5 + u * 0.5), h: frame.h }; }
    else { frame = { x: L, y: top + u * 0.4, w: W - L - (W - Rr), h: Math.min(H * 0.36, W - L * 2) }; panel = { x: L, y: frame.y + frame.h + u * 0.8, w: Rr - L, h: g.B - (frame.y + frame.h + u * 0.8) }; }
    const size = Math.min(frame.w, frame.h), k = size / (440 * ui.scale), cx = frame.x + frame.w / 2, cy = frame.y + frame.h / 2;
    return { land, frame, panel, k, dx: (cx - ui.ox) / ui.scale - CX, dy: (cy - ui.oy) / ui.scale - CY };
  }
  function overAct(ui, i) {
    const st = root.__lab && root.__lab.state; FX.nav();
    if (i === 0) { if (performance.now() > ui.overAt) ui.startGame(ui.gameMode); } else if (i === 1) saveReplay(st, ui); else if (i === 2) ui.toMenu(); else if (i === 3) { const ai = affordNode(ui); V.shop.pick = ai; ui.openShop(ai >= 0 ? "tree" : "styles"); }
  }
  // ---------------------------------------------------------------- beta 3D look ("Solid"): the normal enemy drawing, stacked a few times in a darker shade for depth, then a soft highlight from one fixed light
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = (v) => Math.max(0, Math.round(v * k)); return "#" + [c(n >> 16 & 255), c(n >> 8 & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join(""); };
  function solidEnemy(ctx, T, sh, s, ui, x, y, sz) {
    const TD = T.dk || (T.dk = { ...T, col: Object.fromEntries(Object.entries(T.col).map(([k, v]) => [k, v[0] === "#" ? shade(v, 0.45) : v])) });
    for (let i = 3; i >= 1; i--) { ctx.save(); ctx.translate(i * 1.3, i * 1.8); drawEnemy(ctx, TD, sh, s, ui); ctx.restore(); }
    drawEnemy(ctx, T, sh, s, ui);
    if (!TYPES[sh.type].harmless && isFinite(sz) && isFinite(x) && isFinite(y)) { ctx.save(); const hx = x - sz * 0.32, hy = y - sz * 0.38, g = ctx.createRadialGradient(hx, hy, 0, hx, hy, sz * 0.8); g.addColorStop(0, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; circ(ctx, x, y, sz * 0.95); ctx.fill(); ctx.restore(); }
  }
  // ---------------------------------------------------------------- end-of-run finale: the core swells and shimmers, then bursts and pays out shards and coins
  const ph = () => Math.random() * 6;
  function drawFinale(ui, k) {
    const f = V.fin, t = ui.time - f.t0, { ctx, W, H, u, F } = k, cx = ui.ox + CX * ui.scale, cy = ui.oy + CY * ui.scale, cr = P.CORE * ui.scale;
    if (!f.boom && t > 1.5) { f.boom = 1; f.last = t; const big = Math.max(W, H), nc = Math.min(140, 16 + f.cn * 2), ns = Math.min(100, 12 + f.sh * 3); f.fl = [];
      for (let i = 0; i < nc + ns; i++) { const a = Math.random() * TAU, sp = big * (0.25 + Math.random() * 0.9); f.fl.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - big * 0.15, k: i < nc ? 0 : 1, r: ph(), z: 0.8 + Math.random() * 0.7 }); }
      sburst(cx, cy, "#ffd24d", 120, big * 1.0, 1.6, 1.4); sburst(cx, cy, "#4aa8ff", 90, big * 0.9, 1.6, 1.4); sburst(cx, cy, "#fff", 50, big * 1.3, 0.9); FX.buy(); V.shake = 14; }
    if (f.fl) { const dt = Math.min(0.05, t - f.last); f.last = t; const q = t - 1.5, al = Math.max(0, Math.min(1, (3.0 - q) * 1.2)); ctx.save();
      const home = q > 0.55, tx = W / 2, ty = H / 2 + u * 1; for (const c of f.fl) { if (home) { const dx = tx - c.x, dy = (ty + (c.k ? -u * 2.6 : 0)) - c.y, dd = Math.hypot(dx, dy) || 1, pull = Math.min(1, (q - 0.55) * 2.2); c.vx += dx / dd * 2600 * pull * dt; c.vy += dy / dd * 2600 * pull * dt; c.vx *= 0.9; c.vy *= 0.9; if (dd < u * 1.2) { c.gone = 1; } } if (c.gone) continue; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.985; c.vy = c.vy * 0.985 + (home ? 0 : 520) * dt; c.r += dt * 9; const sz = u * 0.5 * c.z; ctx.globalAlpha = al; ctx.save(); ctx.translate(c.x, c.y);
        if (c.k === 0) { ctx.scale(Math.abs(Math.cos(c.r)) * 0.8 + 0.2, 1); ctx.fillStyle = "#ffd24d"; ctx.shadowColor = "#ffb800"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, sz, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(120,70,0,.6)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, sz * 0.62, 0, TAU); ctx.stroke(); }
        else { ctx.rotate(Math.sin(c.r) * 0.5); ctx.fillStyle = "#6ec6ff"; ctx.shadowColor = "#4aa8ff"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(0, -sz * 1.3); ctx.lineTo(sz * 0.8, 0); ctx.lineTo(0, sz * 1.3); ctx.lineTo(-sz * 0.8, 0); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.moveTo(0, -sz * 1.3); ctx.lineTo(sz * 0.3, -sz * 0.2); ctx.lineTo(-sz * 0.5, -sz * 0.1); ctx.closePath(); ctx.fill(); }
        ctx.restore(); } ctx.restore(); }
    const veil = t < 1.5 ? Math.min(0.5, t * 0.45) : Math.max(0, 0.5 - (t - 1.5) * 0.35); ctx.fillStyle = `rgba(5,7,16,${veil})`; ctx.fillRect(0, 0, W, H);
    if (t < 1.5) { const p = t / 1.5, z = 1 + 1.7 * (p * p * (3 - 2 * p)), R = cr * z * (1 + 0.5 * p * p), j = p * 2.5; ctx.save(); ctx.translate(cx + (Math.random() - 0.5) * j, cy + (Math.random() - 0.5) * j); ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * (1.6 + p)); g.addColorStop(0, `rgba(255,240,170,${0.5 + 0.4 * p})`); g.addColorStop(1, "rgba(255,150,40,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * (1.6 + p), 0, TAU); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const q = (t * 1.8 + i / 3) % 1; ctx.globalAlpha = (1 - q) * 0.8; ctx.beginPath(); ctx.arc(0, 0, R * (1 + q * 1.1), 0, TAU); ctx.stroke(); } ctx.restore(); ctx.globalAlpha = 1; }
    else { const q = t - 1.5; if (q < 0.35) { ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - q / 0.35)})`; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = "rgba(255,230,150,.8)"; ctx.lineWidth = 6 * Math.max(0, 1 - q); ctx.beginPath(); ctx.arc(cx, cy, q * Math.hypot(W, H) * 0.9, 0, TAU); ctx.stroke();
      const a = Math.max(0, Math.min(1, (q - 0.2) * 3, (1.9 - q) * 3)), cp = Math.max(0, Math.min(1, (q - 0.3) / 0.9)), ee = 1 - Math.pow(1 - cp, 2), shv = Math.round(f.sh * ee), cnv = Math.round(f.cn * ee);
      if (cnv !== f.lastCn && cp < 1) { f.lastCn = cnv; if (!f.tickAt || ui.time - f.tickAt > 0.05) { f.tickAt = ui.time; FX.coin(); } } if (cp >= 1 && !f.dingd) { f.dingd = 1; FX.clear(true); }
      if (a > 0) { const fs = fitSz(ctx, F, 900, "+" + f.cn + " BONUS COINS", u * 2.2, W * 0.8), pw = Math.min(W * 0.9, fs * 11), ph = fs * 3.3; ctx.globalAlpha = a * 0.85; ctx.fillStyle = "rgba(6,8,20,.85)"; rrect(ctx, W / 2 - pw / 2, H / 2 - fs * 1.75, pw, ph, 16); ctx.fill();
        ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.fillStyle = "#6ec6ff"; ctx.font = F(900, fs); ctx.fillText("+" + shv + " SHARDS", W / 2, H / 2 - fs * 0.35); ctx.fillStyle = "#ffd24d"; ctx.fillText("+" + cnv + " BONUS COINS", W / 2, H / 2 + fs * 1.05); ctx.globalAlpha = 1; } }
  }

  // "killed by" card at the bottom of the death frame: a tiny looping diorama of the enemy hitting the core, plus its codex entry
  // the ring that shows an enemy is carrying something: orange + fuse spark = bomb, gold = coins, blue = ward
  function crMark(ctx, cr, x, y, sz, t) {
    const col = cr === "bomb" ? "#ff8a3c" : cr === "coin" ? "#ffd24d" : "#7ad0ff", rr = sz + 5 + Math.sin(t * 8) * 0.8; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.shadowColor = col; ctx.shadowBlur = 8;
    if (cr === "bomb") { ctx.setLineDash([5, 3]); ctx.lineDashOffset = -t * 20; circ(ctx, x, y, rr); ctx.stroke(); ctx.setLineDash([]); const fa = t * 5; ctx.fillStyle = Math.sin(t * 30) > 0 ? "#fff6c0" : "#ff5a2a"; circ(ctx, x + Math.cos(fa) * rr, y + Math.sin(fa) * rr, 2.6); ctx.fill(); }
    else { circ(ctx, x, y, rr); ctx.stroke(); if (cr === "coin") { ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t * 2 + i * TAU / 3; circ(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2); ctx.fill(); } } }
    ctx.restore();
  }
  function drawKilledBy(ui, k, fr, a) {
    const { ctx, u, F } = k, lh = V.lastHit, ty = TYPES[lh.type] ? lh.type : "dart", ce = CODEX.find((c) => c.id === ty) || {}, nm = (lh.el ? ELNAME[lh.el] + " " : "") + (ce.name || ty.toUpperCase());
    const m = u * 0.5, h = Math.min(fr.h * 0.4, u * 4.4), x = fr.x + m, y = fr.y + fr.h - h - m, w = fr.w - m * 2, dw = Math.min(h * 1.7, w * 0.36); ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(6,8,20,.88)"; rrect(ctx, x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = "rgba(255,107,125,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
    // diorama: the core on the right, the killer sliding in from the left on a loop, a flash when it lands
    ctx.save(); rrect(ctx, x + 4, y + 4, dw, h - 8, 9); ctx.clip(); ctx.fillStyle = "rgba(255,255,255,.04)"; ctx.fillRect(x + 4, y + 4, dw, h - 8);
    const cyD = y + h / 2, coreX = x + 4 + dw * 0.78, cr = h * 0.13, p = (ui.time * 0.7) % 1, ex = x + 4 + dw * (0.08 + 0.62 * Math.min(1, p / 0.8)); ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1; circ(ctx, coreX, cyD, cr * 2.4); ctx.stroke();
    ctx.fillStyle = (k.tc && k.tc.core) || "#ffd24d"; circ(ctx, coreX, cyD, cr); ctx.fill(); if (p > 0.8) { ctx.globalAlpha = a * (1 - (p - 0.8) / 0.2); ctx.fillStyle = "#ff6b7d"; circ(ctx, coreX, cyD, cr * (1.3 + (p - 0.8) * 6)); ctx.fill(); ctx.globalAlpha = a; }
    if (p <= 0.8) { const Tt = TYPES[ty], sc = Math.min(2.4, (h * 0.32) / (Tt.size * 1.28)); ctx.save(); ctx.translate(ex, cyD); ctx.scale(sc, sc); drawEnemy(ctx, T, { type: ty, a: Math.PI, r: 0, size: Tt.size, t0: -999, hp: Tt.hp || 1, el: lh.el, phase: 1, orb: 0 }, { t: 0 }, ui); ctx.restore(); }
    ctx.restore();
    // the codex text
    const tx = x + dw + u * 0.9, tw = x + w - tx - u * 0.5; ctx.textAlign = "left"; ctx.fillStyle = "#ff6b7d"; ctx.font = F(800, u * 0.55); ctx.fillText("KILLED BY", tx, y + h * 0.26);
    ctx.fillStyle = "#fff"; ctx.font = F(900, fitSz(ctx, F, 900, nm, u * 0.95, tw)); ctx.fillText(nm, tx, y + h * 0.5);
    const line = lh.el ? ELHELP[lh.el] : ce.line || ""; ctx.fillStyle = "rgba(220,228,255,.85)"; const fs = Math.min(u * 0.6, h * 0.15); ctx.font = F(600, fs); wrap(ctx, line, tw).slice(0, 2).forEach((l, i) => ctx.fillText(l, tx, y + h * 0.5 + fs * 1.45 * (i + 1)));
    ctx.restore(); return h + m;
  }
  function drawOver(ui, k, s) {
    const { ctx, W, H, u, FG, DIM, F, coinIcon, shardIcon, tc } = k, ov = overLayout(ui), fr = ov.frame, pn = ov.panel, a = Math.min(1, (ui.time - (ui.overShown || (ui.overShown = ui.time))) * 2);
    ctx.fillStyle = `rgba(5,7,16,${0.35 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); rrect(ctx, fr.x, fr.y, fr.w, fr.h, 14); ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = F(800, u * 0.62); ctx.fillText(V.rp ? "▶ DEATH REPLAY  ·  " + ui.set.rspeed + "×" : "THE LAST MOMENT", fr.x + u * 0.8, fr.y + u * 1.1);
    const cen = !ov.land, cx = cen ? pn.x + pn.w / 2 : pn.x; ctx.textAlign = cen ? "center" : "left"; ctx.globalAlpha = a; let y = pn.y + u * 1.8;
    ctx.fillStyle = "#ff6b7d"; ctx.font = F(900, u * (cen ? 1.7 : 2)); ctx.fillText("CORE LOST", cx, y); y += u * (cen ? 3 : 3.6);
    ctx.fillStyle = FG; ctx.font = F(900, u * (cen ? 3 : 3.8)); ctx.fillText(String(s.score), cx, y); y += u * 1.5;
    if (ui.newBest) { ctx.fillStyle = tc.core; ctx.font = F(800, u * 0.95); ctx.fillText("★ NEW BEST ★", cx, y); } else { ctx.fillStyle = DIM; ctx.font = F(700, u * 0.85); ctx.fillText("best " + ui.best, cx, y); } y += u * 1.3;
    ctx.fillStyle = DIM; ctx.font = F(600, u * 0.78); ctx.fillText(`wave ${s.wave}  ·  ${s.ev.kills} destroyed  ·  ${Math.round(s.t / 60)} s`, cx, y); y += u * 1.5;
    const w1 = u * 5.5; let x0 = cen ? cx - w1 : cx; coinIcon(x0 + u * 0.4, y - u * 0.25, u * 0.38); ctx.textAlign = "left"; ctx.fillStyle = tc.coin; ctx.font = F(800, u * 0.85); const ctxt = "+" + (s.coins + (V.fin ? V.fin.cn : 0)), sx = Math.max(x0 + w1 * 0.55, x0 + u * 1 + ctx.measureText(ctxt).width + u * 0.9); ctx.fillText(ctxt, x0 + u * 1, y); shardIcon(sx, y - u * 0.25, u * 0.32); ctx.fillStyle = shardCol(); ctx.fillText("+" + (V.fin ? V.fin.sh : 0), sx + u * 0.6, y); y += u * 1.2; if ((V.st.runs || 0) <= 3) { ctx.fillStyle = "rgba(220,228,255,.75)"; ctx.font = F(700, u * 0.62); ctx.fillText("◆ shards buy skills · coins buy styles", x0, y - u * 0.15); y += u * 0.8; }
    // buttons: retry, save replay, menu, shop
    const bh = u * 2.3, gap = u * 0.5, bw = (Math.min(pn.w, u * 26) - gap) / 2, bx = pn.x; V.over.rects.length = 0;
    const tch = isTouch(ui), canUp = affordNode(ui) >= 0, defs = [["RETRY", tch ? "tap anywhere" : "or press space", tc.shield], [ui.replaySaved === ui.runId ? "SAVED ✓" : "SAVE REPLAY", tch ? "" : "or press R", "#ff9a5a"], ["MENU", tch ? "" : "or press Q", "#b0b8d0"], [canUp ? "UPGRADE ◆" : "STYLES", canUp ? "you can buy a skill" : tch ? "" : "or press S", "#ffd24d"]];
    defs.forEach((d, i) => { const r = { x: bx + (i % 2) * (bw + gap), y: y + ((i / 2) | 0) * (bh + gap), w: bw, h: bh }; V.over.rects[i] = r;
      btn(k, r, d[0], { sel: i === 0 && performance.now() > ui.overAt, col: d[2], sub: d[1], size: u * 0.95 }); });
    // a skill is affordable: make the UPGRADE button impossible to miss (pulsing glow plus a bouncing callout)
    if (canUp && V.over.rects[3]) { const r = V.over.rects[3], t = ui.time, pu = 0.5 + 0.5 * Math.sin(t * 6), bob = Math.abs(Math.sin(t * 4)) * u * 0.35; ctx.save(); ctx.globalAlpha = a;
      ctx.shadowColor = "#ffd24d"; ctx.shadowBlur = 12 + 18 * pu; ctx.strokeStyle = `rgba(255,210,77,${0.55 + 0.45 * pu})`; ctx.lineWidth = 3; rrect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14); ctx.stroke(); ctx.shadowBlur = 0;
      const txt = "NEW SKILL READY!", fs = u * 0.62; ctx.font = F(900, fs); const tw = ctx.measureText(txt).width + u * 1.2, th = fs * 1.9, bx = Math.min(r.x + r.w - tw * 0.4, k.W - tw - 6), by = r.y - th * 0.75 - bob;
      ctx.fillStyle = "#ffd24d"; rrect(ctx, bx, by, tw, th, th / 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx + tw * 0.3, by + th - 1); ctx.lineTo(bx + tw * 0.3 + fs * 0.6, by + th + fs * 0.6); ctx.lineTo(bx + tw * 0.3 + fs * 1.2, by + th - 1); ctx.fill();
      ctx.fillStyle = "#1a1300"; ctx.textAlign = "center"; ctx.fillText(txt, bx + tw / 2, by + th * 0.68); ctx.restore(); }
    const kh = V.lastHit ? drawKilledBy(ui, k, fr, a) : 0;
    if (V.over.msgT > 0) { ctx.globalAlpha = Math.min(1, V.over.msgT * 2); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.shadowColor = "#ff9a5a"; ctx.shadowBlur = 10; ctx.font = F(800, u * 0.85); ctx.fillText(V.over.msg, fr.x + fr.w / 2, fr.y + fr.h - kh - u * 0.8); ctx.shadowBlur = 0; }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- shop screen: STYLES carousel and SKILL TREE grid
  function drawShop(ui, k) {
    const { ctx, W, H, u, L, Rr, Tp, FG, DIM, F, coinIcon, shardIcon, tc } = k, sh = V.shop, g = shopGeom(ui), items = shopItems(), styles = sh.tab === "styles", ptr = !!ui.lastPtr; sh.rects = [];
    const slide = 1 - Math.pow(1 - Math.min(1, sh.t * 3), 3);
    ctx.fillStyle = styles ? "rgba(5,7,16,.12)" : "rgba(5,7,16,.72)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.5); ctx.fillText(styles ? "STYLES" : "SKILLS", L, Tp + u * 0.5);
    ctx.textAlign = "right"; ctx.globalAlpha = styles ? 1 : 0.5; coinIcon(Rr - u * 0.4, Tp - u * 0.25, u * 0.42); ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.95); ctx.fillText(String(ui.coins), Rr - u * 1.1, Tp + u * 0.05);
    ctx.globalAlpha = styles ? 0.5 : 1; shardIcon(Rr - u * 4.4, Tp - u * 0.25, u * 0.34); ctx.fillStyle = "#7ad0ff"; ctx.fillText(String(ui.shards), Rr - u * 5.0, Tp + u * 0.05); ctx.globalAlpha = 1;
    const btn = (i, x, y, w, h, label, active, col) => { const sel = i === sh.sel; sh.rects[i] = { x, y, w, h }; rrect(ctx, x, y, w, h, 10); ctx.fillStyle = active ? "rgba(30,40,80,.95)" : "rgba(10,14,30,.7)"; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.2; ctx.strokeStyle = sel ? "#fff" : active ? col : "rgba(255,255,255,.22)"; ctx.stroke(); ctx.textAlign = "center"; ctx.fillStyle = active || sel ? "#fff" : "rgba(220,230,255,.7)"; ctx.font = F(800, u * 0.78); ctx.fillText(label, x + w / 2, y + h / 2 + u * 0.28); };
    const ty = Tp + u * 0.95, th = u * 1.9, tw = Math.min(u * 6.4, (Rr - L - u * 5.6) / 2 - 6);
    sh.rects[2] = backRect(ui, k); drawBackBtn(ui, k, "MENU", sh.sel === 2);
    // which currency each half spends, so the split is obvious
    ctx.save(); ctx.globalAlpha = slide; ctx.translate(0, (1 - slide) * 40);
    if (styles) {
      const th0 = THEMES[ORDER[sh.themeSel]], id = ORDER[sh.themeSel], owned = ui.owned.includes(id), eq = ui.theme === id;
      ctx.save(); if (g.land) { ctx.beginPath(); ctx.rect(W * 0.5, 0, W, H); ctx.clip(); }
      for (let j = 0; j < ORDER.length; j++) {
        const t2 = THEMES[ORDER[j]], x = g.cx - g.cw / 2 + (j - sh.scroll) * (g.cw + 8), i = 3 + j, sel = i === sh.sel; if (x > W + 10 || x + g.cw < (g.land ? W * 0.5 : -10)) { sh.rects[i] = null; continue; }
        const od = ui.owned.includes(ORDER[j]), qe = ui.theme === ORDER[j], af = ui.coins >= t2.price, y = g.cy - (sel ? 6 : 0); sh.rects[i] = { x, y, w: g.cw, h: g.ch };
        ctx.save(); rrect(ctx, x, y, g.cw, g.ch, 12); ctx.fillStyle = sel ? "rgba(20,28,60,.95)" : "rgba(10,14,30,.78)"; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.2; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.2)"; ctx.stroke();
        if (sel && V.hold.p > 0) { ctx.save(); rrect(ctx, x, y, g.cw, g.ch, 12); ctx.clip(); ctx.fillStyle = "rgba(125,249,196,.4)"; ctx.fillRect(x, y + g.ch * (1 - V.hold.p), g.cw, g.ch * V.hold.p); ctx.restore(); }
        const [b0, b1] = t2.bg(3), gr = ctx.createLinearGradient(x, y, x, y + g.ch * 0.45); gr.addColorStop(0, b0); gr.addColorStop(1, b1); ctx.fillStyle = gr; rrect(ctx, x + 5, y + 5, g.cw - 10, g.ch * 0.42, 8); ctx.fill();
        ["shield", "dart", "splitter", "core"].forEach((kk, q) => { ctx.fillStyle = t2.col[kk]; circ(ctx, x + g.cw * (0.2 + q * 0.2), y + 5 + g.ch * 0.21, g.cw * 0.07); ctx.fill(); });
        ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, Math.min(u * 0.78, g.cw * 0.15)); ctx.fillText(t2.name.replace("Retro CRT", "Retro CRT"), x + g.cw / 2, y + g.ch * 0.64); ctx.font = F(700, Math.min(u * 0.66, g.cw * 0.13));
        if (qe) { ctx.fillStyle = "#7dff9c"; ctx.fillText("EQUIPPED", x + g.cw / 2, y + g.ch * 0.88); } else if (od) { ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.fillText("OWNED", x + g.cw / 2, y + g.ch * 0.88); }
        else { ctx.fillStyle = af ? tc.coin : "rgba(220,230,255,.45)"; const pw = ctx.measureText(String(t2.price)).width; ctx.fillText(String(t2.price), x + g.cw / 2 + u * 0.4, y + g.ch * 0.88); coinIcon(x + g.cw / 2 - pw / 2 - u * 0.1, y + g.ch * 0.88 - u * 0.25, u * 0.3, af ? 1 : 0.4); }
        ctx.restore();
      }
      { const ci = 3 + ORDER.length, bid = id, open = cwOpen(bid), cur = V.cw[bid] || 0, sel = sh.sel === ci, pw = Math.min(g.cw * 3.4, u * 17, W - u * 8), ph = u * 1.35, px = g.cx - pw / 2, py = Math.min(g.cy + g.ch + u * 0.25, k.B - ph + u * 0.2);
        sh.rects[ci] = { x: px, y: py, w: pw, h: ph }; rrect(ctx, px, py, pw, ph, 10); ctx.fillStyle = "rgba(10,14,30,.82)"; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.2; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.25)"; ctx.stroke();
        if (sel && V.hold.p > 0) { ctx.save(); rrect(ctx, px, py, pw, ph, 10); ctx.clip(); ctx.fillStyle = "rgba(125,249,196,.4)"; ctx.fillRect(px, py + ph * (1 - V.hold.p), pw, ph * V.hold.p); ctx.restore(); }
        ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.72); const nxt = open < 3 ? "  ·  next at " + CW_NEED[open] + " waves" : ""; ctx.fillText("COLOURWAY  " + cwName(bid, cur).toUpperCase() + "  (" + open + "/3)" + (cur === 0 && open < 3 ? nxt : ""), g.cx, py + ph * 0.66); }
      ctx.restore(); const ay = g.cy - u * 0.5; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.15); ctx.fillText(th0.name, g.cx, ay - u * 1.35); ctx.fillStyle = "rgba(220,230,255,.85)"; ctx.font = F(600, u * 0.78); ctx.fillText(th0.blurb, g.cx, ay - u * 0.3);
      const sel = items[sh.sel] === id; if (sel && !owned) { ctx.fillStyle = ui.coins >= th0.price ? "#ffd24d" : "rgba(220,230,255,.5)"; ctx.font = F(800, u * 0.8); ctx.fillText(ptr ? "HOLD TO BUY  ·  " + th0.price : "HOLD TO BUY  ·  " + th0.price, g.cx, ay + u * 0.7); } else if (sel && !eq) { ctx.fillStyle = "#7dff9c"; ctx.font = F(800, u * 0.8); ctx.fillText("HOLD TO EQUIP", g.cx, ay + u * 0.7); }
    } else {
      // skill tree
      const land = k.land, gx1 = land ? W * 0.64 : Rr, y0 = Tp + u * 3.6, y1 = land ? k.B - u * 1.6 : H - k.pad - ui.inset.b - u * 6.6, cw = (gx1 - L) / LANES.length, rh = (y1 - y0 - u * 1.3) / NROWS, nr = Math.max(6, Math.min(cw * 0.34, rh * 0.4, (rh - u * 1.0) / 2)), up = loadUp(), lane = (id) => NODE[id];
      LANES.forEach((ln, c) => {
        const cx = L + cw * (c + 0.5), col = LANECOL[ln];
        if (ln === "drops") { ctx.save(); rrect(ctx, cx - cw / 2 + 2, y0 - u * 0.5, cw - 4, y1 - y0 + u * 0.4, 14); ctx.fillStyle = "rgba(255,225,77,.07)"; ctx.fill(); ctx.setLineDash([5, 6]); ctx.strokeStyle = "rgba(255,225,77,.5)"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
        ctx.textAlign = "center"; ctx.fillStyle = col; ctx.font = F(800, Math.min(u * 0.62, cw * 0.17)); ctx.fillText(ln === "drops" ? "POWERUPS" : ln.toUpperCase(), cx, y0 + u * 0.3);
        C.UPG[ln].forEach((nd, r) => {
          const cy = y0 + u * 1.3 + rh * (r + 0.5), i = 3 + NODES.indexOf(nd.id), sel = i === sh.sel, owned = !!up[nd.id], off = owned && V.off.has(nd.id), why = owned ? null : lockWhy(nd, ui), avail = !owned && !why, pre = r === 0 || up[C.UPG[ln][r - 1].id];
          sh.rects[i] = { x: cx - cw / 2, y: cy - rh / 2, w: cw, h: rh };
          if (r < C.UPG[ln].length - 1) { ctx.strokeStyle = owned && up[C.UPG[ln][r + 1].id] ? col : "rgba(255,255,255,.18)"; ctx.lineWidth = owned ? 3 : 2; ctx.beginPath(); ctx.moveTo(cx, cy + nr); ctx.lineTo(cx, cy + rh - nr); ctx.stroke(); }
          const pl = sh.pulse[nd.id] || 0, pr = 1 + (avail ? 0.05 * Math.sin(ui.time * 4 + r) : 0) + (sel ? 0.08 : 0); ctx.save(); ctx.translate(cx, cy); ctx.scale(pr, pr);
          if (pl > 0) { ctx.strokeStyle = col; ctx.globalAlpha = pl; ctx.lineWidth = 4; circ(ctx, 0, 0, nr * (1 + (1 - pl) * 1.8)); ctx.stroke(); ctx.globalAlpha = 1; }
          if (owned && !off) { ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillStyle = col; circ(ctx, 0, 0, nr); ctx.fill(); ctx.shadowBlur = 0; } else { ctx.fillStyle = "rgba(10,14,30,.9)"; circ(ctx, 0, 0, nr); ctx.fill(); }
          ctx.lineWidth = sel ? 3.5 : 2; ctx.strokeStyle = sel ? "#fff" : owned ? col : avail ? col : "rgba(255,255,255,.22)"; if (off) ctx.setLineDash([6, 5]); circ(ctx, 0, 0, nr); ctx.stroke(); ctx.setLineDash([]);
          if (nd.i === C.UPG[ln].length - 1) { ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.6; circ(ctx, 0, 0, nr + 5); ctx.stroke(); ctx.globalAlpha = 1; }
          ctx.globalAlpha = owned || avail ? 1 : pre ? 0.6 : 0.3; icon(ctx, NODEICON[nd.id], 0, 0, nr * 0.55, owned && !off ? "#0a0e1c" : col); ctx.globalAlpha = 1;
          if (sel && V.hold.p > 0) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, nr + 6, -1.5708, -1.5708 + TAU * V.hold.p); ctx.stroke(); }
          ctx.restore();
          if (off) { ctx.textAlign = "center"; ctx.font = F(800, Math.min(u * 0.55, cw * 0.15)); ctx.fillStyle = "#ff9a8a"; ctx.fillText("OFF", cx, cy + nr + u * 0.75); }
          if (!owned) { ctx.textAlign = "center"; ctx.font = F(800, Math.min(u * 0.55, cw * 0.15)); ctx.fillStyle = ui.shards >= nd.cost ? "#7ad0ff" : "rgba(220,230,255,.4)"; ctx.fillText(String(nd.cost), cx + 4, cy + nr + u * 0.75); shardIcon(cx - ctx.measureText(String(nd.cost)).width / 2, cy + nr + u * 0.55, u * 0.22, ui.shards >= nd.cost ? 1 : 0.4); }
        });
      });
      const nid = items[sh.sel], nd = NODE[nid]; const py = land ? Tp + u * 5 : H - k.pad - ui.inset.b - u * 5.6, px = land ? (W * 0.66 + Rr) / 2 : W / 2, pwid = land ? Rr - W * 0.66 : Math.min(W - u * 3, u * 26); ctx.textAlign = "center";
      if (nd) { const owned = !!up[nid], why = owned ? null : lockWhy(nd, ui); ctx.fillStyle = LANECOL[nd.lane]; ctx.font = F(900, u * 1.1); ctx.fillText(nd.name.toUpperCase(), px, py); ctx.fillStyle = "rgba(235,240,255,.9)"; ctx.font = F(600, u * 0.72); let yy = py + u * 1.05; for (const ln of wrap(ctx, nd.desc, pwid)) { ctx.fillText(ln, px, yy); yy += u * 0.95; }
        ctx.font = F(800, u * 0.78); if (owned) { const isOff = V.off.has(nid); ctx.fillStyle = isOff ? "#ff9a8a" : "#7dff9c"; ctx.fillText(isOff ? "OFF  ·  HOLD TO TURN ON" : "ON  ·  HOLD TO TURN OFF", px, yy + u * 0.3); } else if (!why) { ctx.fillStyle = "#7ad0ff"; ctx.fillText("HOLD TO BUY  ·  " + nd.cost + " shards", px, yy + u * 0.3); } else { ctx.fillStyle = "rgba(255,170,150,.9)"; for (const ln of wrap(ctx, why, pwid)) { ctx.fillText(ln, px, yy + u * 0.3); yy += u * 0.95; } } }
      else { ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(700, u * 0.8); ctx.fillText("Earn shards by clearing waves.", px, py + u * 0.5); ctx.fillText("Upgrades are permanent.", px, py + u * 1.6); }
    }
    ctx.restore();
    if (sh.msgT > 0) { ctx.globalAlpha = Math.min(1, sh.msgT * 2); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.shadowColor = tc.shield; ctx.shadowBlur = 10; ctx.font = F(800, u * 0.95); ctx.fillText(sh.msg, W / 2, Tp + u * 3.4); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
    if (styles || W > H * 1.1) { ctx.textAlign = "center"; ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.font = F(700, u * 0.62); ctx.fillText(ptr ? (sh.hint > 0 ? "HOLD the selected item to confirm" : "TAP to select  ·  HOLD to buy") : "TAP · next      HOLD · select", W / 2, k.B - u * 0.1); }
    for (const p of V.sp) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1;
  }
  root.Shell.boot(G); root.__lab.V = V;
})(window);
