(function (root) {
  const C = root.GyreCore, FX = root.GyreFX, { LW, LH, CX, CY, P, TYPES } = C, store = root.Shell.store;
  const PCOL = { wide: "#7dff8a", twin: "#ff7ad9", slow: "#7ad0ff", nova: "#ffffff", armour: "#9fd2ff", aim: "#ffb454", reach: "#c6ff5a", chain: "#ffe14d", gold: "#ffd24d", heart: "#ff6b7d" };
  const PNAME = { wide: "WIDE SHIELD", twin: "TWIN SHIELD", slow: "SLOW TIME", nova: "NOVA", armour: "ARMOUR", aim: "AUTO AIM", reach: "REACH", chain: "CHAIN", gold: "GOLD RUSH", heart: "+1 LIFE" };
  const PHELP = { wide: "longer shield", twin: "second shield (the ghost fades)", slow: "enemies at half speed", nova: "destroys everything", armour: "absorbs 2 hits", aim: "steers your spin", reach: "catch from further off", chain: "kills blast neighbours", gold: "coins x2", heart: "restores a life" };
  const TIMED = ["wide", "twin", "slow", "aim", "reach", "chain", "gold"];
  const pos = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  function poly(ctx, x, y, r, n, rot) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + (i / n) * 6.2832; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  function starPath(ctx, x, y, R, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * 6.2832 - 1.5708, r = i % 2 ? R * 0.45 : R; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const circ = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); };

  // ---------------------------------------------------------------- icons (powerups, drawn not typed so they render everywhere)
  function icon(ctx, k, x, y, R, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.5, R * 0.22); ctx.lineCap = "round"; ctx.lineJoin = "round";
    const L = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    if (k === "wide") { ctx.beginPath(); ctx.arc(0, R * 0.4, R * 0.95, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else if (k === "twin") { ctx.beginPath(); ctx.arc(0, 0, R * 0.85, -0.7, 0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.85, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke(); }
    else if (k === "slow") { circ(ctx, 0, 0, R * 0.85); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -R * 0.5); ctx.lineTo(0, 0); ctx.lineTo(R * 0.4, R * 0.25); ctx.stroke(); }
    else if (k === "nova") { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); } }
    else if (k === "armour") { ctx.beginPath(); ctx.moveTo(0, -R * 0.95); ctx.lineTo(R * 0.75, -R * 0.5); ctx.lineTo(R * 0.6, R * 0.35); ctx.lineTo(0, R * 0.95); ctx.lineTo(-R * 0.6, R * 0.35); ctx.lineTo(-R * 0.75, -R * 0.5); ctx.closePath(); ctx.stroke(); }
    else if (k === "aim") { circ(ctx, 0, 0, R * 0.5); ctx.stroke(); L(R * 0.5, 0, R, 0); L(-R * 0.5, 0, -R, 0); L(0, R * 0.5, 0, R); L(0, -R * 0.5, 0, -R); }
    else if (k === "reach") { L(-R * 0.9, 0, R * 0.9, 0); L(-R * 0.9, 0, -R * 0.5, -R * 0.4); L(-R * 0.9, 0, -R * 0.5, R * 0.4); L(R * 0.9, 0, R * 0.5, -R * 0.4); L(R * 0.9, 0, R * 0.5, R * 0.4); }
    else if (k === "chain") { ctx.beginPath(); ctx.moveTo(R * 0.35, -R); ctx.lineTo(-R * 0.4, R * 0.1); ctx.lineTo(R * 0.35, R * 0.1); ctx.lineTo(-R * 0.3, R); ctx.stroke(); }
    else if (k === "gold") { circ(ctx, 0, 0, R * 0.85); ctx.stroke(); ctx.font = `800 ${R * 1.2}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", 0, R * 0.08); }
    else if (k === "heart") { ctx.beginPath(); ctx.moveTo(0, R * 0.8); ctx.bezierCurveTo(-R * 1.2, -R * 0.1, -R * 0.55, -R * 0.9, 0, -R * 0.3); ctx.bezierCurveTo(R * 0.55, -R * 0.9, R * 1.2, -R * 0.1, 0, R * 0.8); ctx.fill(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- themes ("texture packs")
  const bone = "#e8e2cf";
  function pixels(ctx, pat, x, y, size, col, snap) {
    const n = pat.length, cell = Math.max(2, size * 2 / n); let ox = x - (cell * n) / 2, oy = y - (cell * n) / 2;
    if (snap) { ox = Math.round(ox / cell) * cell; oy = Math.round(oy / cell) * cell; }
    ctx.fillStyle = col; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (pat[j][i] === "1") ctx.fillRect(ox + i * cell, oy + j * cell, cell + 0.4, cell + 0.4);
  }
  const PIX = { dart: ["01110", "11111", "11111", "11111", "01110"], swift: ["00100", "00110", "11111", "00110", "00100"], drifter: ["00100", "01110", "11111", "01110", "00100"], splitter: ["11011", "11111", "01110", "11111", "11011"], mine: ["11111", "10001", "10101", "10001", "11111"], star: ["00100", "11111", "01110", "01010", "10001"] };
  const THEMES = {
    classic: { name: "Classic", price: 0, blurb: "Deep space. Where it began.", font: 'system-ui,-apple-system,"Segoe UI",sans-serif',
      col: { dart: "#ff6b5a", swift: "#ffa94d", drifter: "#c58bff", splitter: "#5ab8ff", mine: "#b4bdd6", star: "#ffe66d", shield: "#7df9c4", core: "#ffd34d", coin: "#ffd34d" },
      bg: (w) => { const h = 232 + ((w * 11) % 70); return [`hsl(${h},48%,13%)`, `hsl(${h},55%,4%)`]; }, ring: "150,170,255", spoke: 0, shield: "glow", core: "orb" },
    neon: { name: "Neon", price: 60, blurb: "Hot wire. Everything glows.", font: '"Trebuchet MS",system-ui,sans-serif',
      col: { dart: "#ff2e88", swift: "#ffe600", drifter: "#b14bff", splitter: "#00e5ff", mine: "#ff8a00", star: "#ffffff", shield: "#00fff0", core: "#ffe600", coin: "#ffe600" },
      bg: (w) => ["#14012b", "#03000a"], ring: "255,60,190", spoke: 12, shield: "neon", core: "ring", stars: "neon",
      enemy(ctx, ty, x, y, sz, sh, s, ui, c) { ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 16; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineJoin = "round";
        if (ty === "dart") { circ(ctx, x, y, sz); ctx.stroke(); circ(ctx, x, y, sz * 0.35); ctx.fillStyle = c; ctx.fill(); }
        else if (ty === "swift") { poly(ctx, x, y, sz + 4, 3, sh.a + Math.PI); ctx.stroke(); }
        else if (ty === "drifter") { poly(ctx, x, y, sz + 3, 4, ui.time * 2); ctx.stroke(); }
        else if (ty === "splitter") { poly(ctx, x, y, sz + 2, 6, ui.time); ctx.stroke(); poly(ctx, x, y, sz * 0.5, 6, -ui.time); ctx.stroke(); }
        else if (ty === "mine") { ctx.strokeRect(x - sz * 0.8, y - sz * 0.8, sz * 1.6, sz * 1.6); }
        else { starPath(ctx, x, y, sz + 3, ui.time * 1.5); ctx.stroke(); }
        ctx.restore(); return true; } },
    zombie: { name: "Zombie", price: 150, blurb: "The dead are coming for the lantern.", font: 'Georgia,"Times New Roman",serif',
      col: { dart: "#8be04e", swift: "#c7ff3c", drifter: "#ff8fb1", splitter: bone, mine: "#7f8f73", star: "#ffd166", shield: bone, core: "#ffb347", coin: "#ffd166" },
      bg: (w) => ["#12200e", "#030603"], ring: "140,200,110", spoke: 0, shield: "bone", core: "lantern", stars: "spore", fog: true, vignette: "rgba(2,10,2,",
      enemy(ctx, ty, x, y, sz, sh, s, ui, c) { ctx.save(); ctx.translate(x, y);
        if (ty === "dart") { ctx.fillStyle = c; circ(ctx, 0, 0, sz + 1); ctx.fill(); ctx.fillStyle = "#10200a"; circ(ctx, -sz * 0.4, -sz * 0.15, sz * 0.24); ctx.fill(); circ(ctx, sz * 0.38, -sz * 0.2, sz * 0.18); ctx.fill(); ctx.strokeStyle = "#10200a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-sz * 0.45, sz * 0.45); ctx.lineTo(sz * 0.4, sz * 0.35); ctx.stroke(); }
        else if (ty === "swift") { ctx.rotate(sh.a + Math.PI); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(10, 0); ctx.lineTo(-9, 8); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#ff3b3b"; circ(ctx, 1, 0, 2.2); ctx.fill(); }
        else if (ty === "drifter") { ctx.fillStyle = c; circ(ctx, 0, 0, sz + 2); ctx.fill(); ctx.strokeStyle = "#a8476b"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -sz); ctx.bezierCurveTo(-4, -3, 4, 0, 0, sz); ctx.moveTo(-sz * 0.7, -2); ctx.bezierCurveTo(-3, 0, -4, 3, -sz * 0.5, 5); ctx.moveTo(sz * 0.7, -2); ctx.bezierCurveTo(3, 1, 4, 4, sz * 0.5, 5); ctx.stroke(); }
        else if (ty === "splitter") { ctx.fillStyle = c; circ(ctx, 0, -1, sz + 1); ctx.fill(); ctx.fillRect(-sz * 0.55, sz * 0.2, sz * 1.1, sz * 0.8); ctx.fillStyle = "#1b1a12"; circ(ctx, -sz * 0.4, -2, sz * 0.28); ctx.fill(); circ(ctx, sz * 0.4, -2, sz * 0.28); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(-2, 5); ctx.lineTo(2, 5); ctx.fill(); for (let i = -1; i <= 1; i++) ctx.fillRect(i * 3 - 0.6, sz * 0.5, 1.2, sz * 0.5); }
        else if (ty === "mine") { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-sz * 0.75, sz * 0.9); ctx.lineTo(-sz * 0.75, -sz * 0.2); ctx.arc(0, -sz * 0.2, sz * 0.75, Math.PI, 0); ctx.lineTo(sz * 0.75, sz * 0.9); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#2b3326"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -sz * 0.6); ctx.lineTo(0, sz * 0.4); ctx.moveTo(-sz * 0.4, -sz * 0.15); ctx.lineTo(sz * 0.4, -sz * 0.15); ctx.stroke(); }
        else { ctx.fillStyle = c; starPath(ctx, 0, 0, sz + 2, ui.time * 1.5); ctx.fill(); }
        ctx.restore(); return true; } },
    retro: { name: "Retro CRT", price: 100, blurb: "Phosphor green. Scanlines. 1983.", font: '"Courier New",ui-monospace,monospace',
      col: { dart: "#33ff66", swift: "#b6ff7a", drifter: "#1fbf4a", splitter: "#7dffa3", mine: "#ff5a4d", star: "#eaff9a", shield: "#b6ff7a", core: "#33ff66", coin: "#eaff9a" },
      bg: (w) => ["#03170a", "#000403"], ring: "50,255,110", spoke: 0, shield: "pixel", core: "pixel", stars: "pixel", scan: true, vignette: "rgba(0,8,2,", dotRing: true,
      enemy(ctx, ty, x, y, sz, sh, s, ui, c) { pixels(ctx, PIX[ty] || PIX.dart, x, y, sz + 3, c, true); return true; } },
  };
  const ORDER = ["classic", "neon", "zombie", "retro"];
  let T = THEMES.classic;

  // ---------------------------------------------------------------- view state
  const V = { parts: [], texts: [], warns: [], trail: [], bolts: [], coins: [], shake: 0, flash: 0, hitFlash: 0, nova: 0, banner: null, stars: [], pending: 0, bump: 0, rp: null,
    shop: { sel: 0, pressAt: 0, pending: false, release: false, holdP: 0, msg: "", msgT: 0, pv: null } };
  { let a = 12345; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 140; i++) V.stars.push({ x: (r() - 0.5) * 1800 + CX, y: (r() - 0.5) * 1800 + CY, s: r() * 1.4 + 0.4, p: r() * 6 }); }
  function ensure(ui) {
    if (ui.coins !== undefined) return;
    ui.coins = +(store("gyre.coins") || 0); ui.credited = 0;
    ui.owned = (store("gyre.owned") || "classic").split(",").filter((k) => THEMES[k]); if (!ui.owned.includes("classic")) ui.owned.push("classic");
    const t = store("gyre.theme"); T = THEMES[t && ui.owned.includes(t) ? t : "classic"]; ui.theme = Object.keys(THEMES).find((k) => THEMES[k] === T);
  }
  function setTheme(ui, id) { T = THEMES[id]; ui.theme = id; store("gyre.theme", id); }
  function commit(s, ui) { const d = s.coins - ui.credited; if (d > 0) { ui.coins += d; ui.credited = s.coins; store("gyre.coins", String(ui.coins)); } }
  const liveCoins = (s, ui) => Math.max(0, ui.coins + (ui.mode === "play" || ui.mode === "paused" ? s.coins - ui.credited : 0) - V.pending);

  function burst(x, y, col, n, speed, life) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, sp = speed * (0.35 + Math.random() * 0.8); V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: life * (0.6 + Math.random() * 0.5), m: life, c: col, s: 1.5 + Math.random() * 2.5 }); } }
  function text(x, y, t, col, size, life) { V.texts.push({ x, y, t, c: col, s: size || 16, l: life || 0.9, m: life || 0.9 }); }
  // coins burst out of a big kill, then home in on the counter. Screen-space sprites (the counter lives in the HUD).
  function flyCoins(ui, lx, ly, total) {
    const n = Math.min(9, total), sx = ui.ox + (CX + lx) * ui.scale, sy = ui.oy + (CY + ly) * ui.scale; let left = total;
    V.pending += total;
    for (let i = 0; i < n; i++) { const val = i === n - 1 ? left : Math.max(1, Math.round(total / n)); left -= val; const a = Math.random() * 6.2832, sp = (110 + Math.random() * 130) * Math.max(0.8, ui.scale * 0.9);
      V.coins.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: -i * 0.04, val, ph: Math.random() * 6 }); }
  }
  function coinTarget(ui) { const m = Math.min(ui.w, ui.h), u = Math.max(13, Math.min(30, m * 0.045)), pad = Math.max(14, m * 0.035); return [pad + ui.inset.l + u * 0.5, pad + ui.inset.t + u * 0.9 + u * 2.55 - u * 0.2]; }

  function consume(s, ui) {
    for (const e of s.fx) {
      const quiet = ui.mode === "ready" || ui.mode === "shop";
      const [x, y] = e.r !== undefined ? pos(e.a, e.r) : [0, 0];
      if (e.k === "kill") {
        burst(x, y, T.col[e.type], e.type === "splitter" || e.type === "mine" ? 20 : 11, 150, 0.55);
        if (!quiet) { if (e.type === "star") FX.star(); else FX.kill(e.combo, e.type); text(x, y - 10, "+" + e.pts, e.type === "star" ? T.col.star : "#eaffff", e.mult > 1 ? 20 : 15, 0.8); }
        if (e.far) text(x, y + 12, "FAR", T.col.shield, 11, 0.7);
        if (!quiet && e.coins >= 4) { flyCoins(ui, x, y, e.coins); V.shake = Math.max(V.shake, 4); }
      } else if (e.k === "hit" && !quiet) {
        FX.hit(); FX.buzz(45); if (!ui.reduced) { V.shake = 14; ui.freeze = 4; } V.hitFlash = 1; burst(0, 0, "#ff5a5a", 26, 220, 0.7);
      } else if (e.k === "armour") { FX.armour(); FX.buzz(30); burst(0, 0, PCOL.armour, 24, 200, 0.6); text(0, -50, e.left ? "ARMOUR  " + e.left + " LEFT" : "ARMOUR BROKEN", PCOL.armour, 15, 1.2); if (!ui.reduced) V.shake = 8; V.flash = 0.6; }
      else if (e.k === "boom") { burst(...pos(e.a, e.r), "#ffb4a0", 30, 260, 0.8); if (!quiet) FX.boom(); }
      else if (e.k === "split") { burst(x, y, T.col.splitter, 14, 160, 0.5); if (!quiet) FX.split(); }
      else if (e.k === "warn") { V.warns.push({ a: e.a, l: 0.65 }); FX.warn(); }
      else if (e.k === "tick") FX.tick();
      else if (e.k === "armed") FX.armed();
      else if (e.k === "heal") { FX.heal(); V.flash = 1; text(0, -46, "+1 LIFE", "#7dff9c", 18, 1.4); burst(0, 0, "#7dff9c", 20, 120, 0.8); }
      else if (e.k === "power") { burst(x, y, PCOL[e.p], 22, 170, 0.7); text(x, y - 14, PNAME[e.p], PCOL[e.p], 15, 1.3); FX.power(e.p); FX.buzz(20); }
      else if (e.k === "nova") { V.flash = 1; V.nova = 1; if (!ui.reduced) V.shake = 10; }
      else if (e.k === "bolt") { V.bolts.push({ x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, l: 0.25 }); FX.bolt(); }
      else if (e.k === "wave") { V.banner = { t: "WAVE " + e.w, l: 1.8, m: 1.8 }; FX.wave(); }
      else if (e.k === "clear") { FX.clear(e.flawless); if (e.flawless) text(0, 54, "FLAWLESS", T.col.shield, 16, 1.5); if (!quiet && e.coins) flyCoins(ui, 0, 0, e.coins); }
      else if (e.k === "dead") { FX.dead(); FX.buzz([80, 40, 140]); if (!ui.reduced) V.shake = 24; burst(0, 0, T.col.core, 50, 300, 1.2); }
    }
    s.fx.length = 0;
  }

  // ---------------------------------------------------------------- recording (playtest) ----------------------------------------------------------------
  let dbp = null; const getDb = () => dbp || (dbp = (root.claude && root.claude.use ? root.claude.use("db") : Promise.resolve(null)).catch(() => null));
  const rle = (log) => { const o = []; let cur = 0, n = 0; for (const h of log) { if (h === cur) n++; else { o.push(n); cur = h; n = 1; } } o.push(n); return o.join(","); };
  async function save(s, ui, fin) {
    try { const db = await getDb(); if (!db || !ui.log || ui.log.length < 60) return;
      await db.collection("runs").doc(ui.runId).set({ ver: "r6", theme: ui.theme, pw: s.ev.pw, coins: s.coins, absorbed: s.ev.absorbed, at: Date.now(), seed: s.seed, rle: rle(ui.log), ticks: ui.log.length, score: s.score, wave: s.wave, lives: s.lives, final: !!fin, deathBy: s.deathBy || "", kills: s.ev.kills, hits: s.ev.hits,
        inp: ui.inp, screen: { w: ui.w, h: ui.h, coarse: matchMedia("(pointer:coarse)").matches } }); } catch (_) {}
  }

  // ---------------------------------------------------------------- death replay: the last ~9 s of the run, 2x, looping behind the game-over card
  function rpBuild(s, ui) {
    if (!ui.log || ui.log.length < 120) { V.rp = null; return; }
    const log = ui.log, n = log.length, st = Math.max(0, n - 540), r = C.init(s.seed);
    for (let i = 0; i < st; i++) C.step(r, !!log[i]);
    r.fxOn = true; r.fx.length = 0; V.rp = { s: r, i: st, n, hold: 0, log }; V.trail.length = 0;
  }
  function rpFrame(ui) {
    const rp = V.rp; if (!rp) return;
    if (rp.s.over || rp.i >= rp.n) { if (++rp.hold > 50) rpBuild(rp.s, ui); return; }
    FX.off = true; for (let k = 0; k < 2 && !rp.s.over && rp.i < rp.n; k++) C.step(rp.s, !!rp.log[rp.i++]); consume(rp.s, ui); FX.off = false;
    V.trail.push({ th: rp.s.th, r: rp.s.r }); if (V.trail.length > 9) V.trail.shift();
  }

  // ---------------------------------------------------------------- shop (one input: tap = next, hold = select)
  function pvState() {
    if (V.shop.pv) return V.shop.pv; const s = C.init(1); s.wave = 5; s.lives = 3; s.nospawn = true; s.shots = [];
    ["dart", "swift", "drifter", "splitter", "mine", "star"].forEach((t, i) => s.shots.push({ type: t, a: i * 1.05 + 0.3, r: 130 + (i % 3) * 28, v: 0, t0: 0, size: TYPES[t].size, armed: t === "mine" ? 1 : 0 }));
    ["wide", "armour", "heart"].forEach((t, i) => s.shots.push({ type: t, a: 3.9 + i * 0.7, r: 180, v: 0, t0: 0, size: 10 }));
    s.armour = 2; return (V.shop.pv = s);
  }
  function shopItems() { return ORDER.concat("exit"); }
  function shopAct(ui) {
    const sh = V.shop, id = shopItems()[sh.sel];
    if (id === "exit") { ui.toggleShop(); return; }
    const th = THEMES[id];
    if (ui.owned.includes(id)) { setTheme(ui, id); FX.nav(); sh.msg = th.name.toUpperCase() + " EQUIPPED"; }
    else if (ui.coins >= th.price) { ui.coins -= th.price; ui.owned.push(id); store("gyre.coins", String(ui.coins)); store("gyre.owned", ui.owned.join(",")); setTheme(ui, id); FX.buy(); sh.msg = "UNLOCKED  " + th.name.toUpperCase(); V.flash = 1; }
    else { FX.nope(); sh.msg = "NEED " + (th.price - ui.coins) + " MORE COINS"; }
    sh.msgT = 1.8;
  }
  function shopFrame(ui, dt) {
    const sh = V.shop, pv = pvState(), n = shopItems().length;
    pv.th = (pv.th + dt * 2.1) % 6.2832; pv.r = 95 + 35 * Math.sin(ui.time * 1.4); sh.msgT -= dt;
    for (const o of pv.shots) if (o.type !== "mine") o.a += dt * 0.16;
    if (sh.pending) {
      const el = performance.now() - sh.pressAt;
      if (ui.held) { sh.holdP = Math.min(1, el / 450); if (el >= 450) { shopAct(ui); sh.pending = false; sh.holdP = 0; sh.release = true; } }
      else { if (!sh.release) { sh.sel = (sh.sel + 1) % n; FX.nav(); } sh.pending = false; sh.holdP = 0; sh.release = false; }
    } else if (sh.release && !ui.held) sh.release = false;
  }

  const G = {
    key: "gyre", LW, LH, bg: "#080b17", init: C.init, step: C.step, isOver: C.isOver, score: C.score,
    onAnyPress(s, ui) { FX.init(ui); ensure(ui); if (ui.mode === "shop" && !V.shop.pending) { V.shop.pressAt = performance.now(); V.shop.pending = true; V.shop.release = false; } },
    onGesture(ui) { FX.init(ui); },
    onStart(s, ui) { ensure(ui); V.parts.length = V.texts.length = V.warns.length = V.trail.length = V.bolts.length = V.coins.length = 0; V.banner = null; V.hitFlash = 0; V.pending = 0; V.rp = null; ui.credited = 0; FX.init(ui); FX.droneOn(true); },
    onOver(s, ui) { FX.droneOn(false); V.pending = 0; V.coins.length = 0; commit(s, ui); save(s, ui, true); rpBuild(s, ui); },
    onPause(ui) { FX.droneOn(false); const st = root.__lab && root.__lab.state; if (st && ui.log) { commit(st, ui); save(st, ui, false); } }, onResume() { FX.droneOn(true); },
    onMute(ui) { FX.mute(ui.muted); },
    onShop(ui, open) { ensure(ui); if (open) { V.shop.sel = Math.max(0, ORDER.indexOf(ui.theme)); V.shop.pending = false; V.shop.release = false; V.shop.msgT = 0; FX.init(ui); } },
    attract(s, ui) { // title-screen demo: shield breathes in and out, an occasional dart drifts in
      s.nospawn = true; s.fxOn = true; s.lives = P.LIVES; s.over = false;
      C.step(s, s.t % 220 < 70);
      if (s.t % 140 === 20) s.shots.push({ type: "dart", a: ((s.t * 0.37) % 6.28), r: P.SPAWN_R, v: 70, t0: s.t, size: 7 });
    },
    onFrame(s, ui, dt) {
      ensure(ui);
      if (s.fxOn) consume(s, ui); else s.fx.length = 0;
      for (const p of V.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.l -= dt; } V.parts = V.parts.filter((p) => p.l > 0);
      for (const t of V.texts) { t.y -= 22 * dt; t.l -= dt; } V.texts = V.texts.filter((t) => t.l > 0);
      for (const w of V.warns) w.l -= dt; V.warns = V.warns.filter((w) => w.l > 0);
      for (const b of V.bolts) b.l -= dt; V.bolts = V.bolts.filter((b) => b.l > 0);
      V.shake *= Math.pow(0.001, dt); if (V.shake < 0.3) V.shake = 0; V.flash *= Math.pow(0.02, dt); V.hitFlash *= Math.pow(0.03, dt); V.nova *= Math.pow(0.02, dt); V.bump *= Math.pow(0.01, dt);
      if (V.banner) { V.banner.l -= dt; if (V.banner.l <= 0) V.banner = null; }
      // flying coins
      const [tx, ty] = coinTarget(ui);
      for (const c of V.coins) { c.t += dt; if (c.t < 0) continue;
        if (c.t < 0.38) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.9; c.vy = c.vy * 0.9 + 260 * dt; }
        else { const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1, sp = 520 + (c.t - 0.38) * 1700; c.x += (dx / d) * Math.min(d, sp * dt); c.y += (dy / d) * Math.min(d, sp * dt); if (d < 14 || c.t > 2.2) { c.done = 1; V.pending = Math.max(0, V.pending - c.val); V.bump = 1; FX.coin(); } } }
      V.coins = V.coins.filter((c) => !c.done);
      if (ui.mode === "play") { V.trail.push({ th: s.th, r: s.r }); if (V.trail.length > 9) V.trail.shift(); FX.stance(s.r); } else if (ui.mode === "ready") { V.trail.push({ th: s.th, r: s.r }); if (V.trail.length > 9) V.trail.shift(); }
      else if (ui.mode === "over") rpFrame(ui);
      else if (ui.mode === "shop") shopFrame(ui, dt);
    },

    // ---------------------------------------------------------------- world
    draw(ctx, s0, ui) {
      V.keepT = T; if (ui.mode === "shop" && ORDER[V.shop.sel]) T = THEMES[ORDER[V.shop.sel]];
      const s = ui.mode === "shop" ? pvState() : ui.mode === "over" && V.rp ? V.rp.s : s0;
      const R = Math.hypot(ui.w, ui.h) / ui.scale / 2 + 40, w = s.wave || 0, tc = T.col, [g0, g1] = T.bg(w);
      const gx = ctx.createRadialGradient(CX, CY, 10, CX, CY, R); gx.addColorStop(0, g0); gx.addColorStop(1, g1);
      ctx.fillStyle = gx; ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      const sx = V.shake ? (Math.random() - 0.5) * V.shake : 0, sy = V.shake ? (Math.random() - 0.5) * V.shake : 0;
      ctx.save(); ctx.translate(sx, sy);
      if (T.fog) for (let i = 0; i < 3; i++) { const fx = CX + Math.sin(ui.time * 0.12 + i * 2.1) * 160, fy = CY + Math.cos(ui.time * 0.09 + i * 1.7) * 140, fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 200); fg.addColorStop(0, "rgba(120,170,90,.10)"); fg.addColorStop(1, "rgba(120,170,90,0)"); ctx.fillStyle = fg; ctx.fillRect(fx - 200, fy - 200, 400, 400); }
      for (const st of V.stars) {
        if (T.stars === "spore") { const yy = ((st.y - ui.time * (4 + st.s * 4)) % 1800 + 1800) % 1800 - 900 + CY; ctx.globalAlpha = 0.18 + 0.2 * Math.sin(ui.time + st.p); ctx.fillStyle = "#b9e48a"; circ(ctx, st.x + Math.sin(ui.time * 0.5 + st.p) * 8, yy, st.s * 1.1); ctx.fill(); }
        else if (T.stars === "pixel") { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(ui.time * 2 + st.p); ctx.fillStyle = "#33ff66"; ctx.fillRect(Math.round(st.x / 3) * 3, Math.round(st.y / 3) * 3, 3, 3); }
        else if (T.stars === "neon") { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(ui.time * 2 + st.p); ctx.fillStyle = st.p > 3 ? "#ff3cbe" : "#3cf0ff"; ctx.fillRect(st.x, st.y, st.s + 0.6, st.s + 0.6); }
        else { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(ui.time * 1.5 + st.p); ctx.fillStyle = "#cfd8ff"; ctx.fillRect(st.x, st.y, st.s, st.s); }
      } ctx.globalAlpha = 1;
      ctx.translate(CX, CY);
      if (T.spoke) { ctx.strokeStyle = `rgba(${T.ring},.10)`; ctx.lineWidth = 1; for (let i = 0; i < T.spoke; i++) { const a = i / T.spoke * 6.2832 + ui.time * 0.03; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 55, Math.sin(a) * 55); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke(); } }
      ctx.lineWidth = 1.2; if (T.dotRing) ctx.setLineDash([2, 5]); for (let r = 55; r < R; r += 55) { ctx.strokeStyle = `rgba(${T.ring},${r < 230 ? 0.13 : 0.06})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); } ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.arc(0, 0, P.SPAWN_R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      for (const wn of V.warns) { const [x, y] = pos(wn.a, P.SPAWN_R - 8); ctx.save(); ctx.translate(x, y); ctx.rotate(wn.a + Math.PI); ctx.globalAlpha = Math.min(1, wn.l * 3) * (0.5 + 0.5 * Math.sin(wn.l * 40)); ctx.fillStyle = tc.swift; ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(9, 0); ctx.lineTo(-9, 7); ctx.closePath(); ctx.fill(); ctx.restore(); }
      const pw = s.pw || {}, wk = pw.wide > 0 ? 1.6 : 1, half = (P.ARC * wk / 2) / s.r, tw = pw.twin > 0;
      // trail
      for (let i = 0; i < V.trail.length - 1; i++) { const t = V.trail[i], f = i / V.trail.length; ctx.globalAlpha = f * 0.22; ctx.strokeStyle = tc.shield; ctx.lineWidth = 8 * f + 2; ctx.beginPath(); ctx.arc(0, 0, t.r, t.th - (P.ARC * wk / 2) / t.r, t.th + (P.ARC * wk / 2) / t.r); ctx.stroke(); } ctx.globalAlpha = 1;
      // reach halo
      if (pw.reach > 0) { ctx.globalAlpha = 0.16 + 0.06 * Math.sin(ui.time * 8); ctx.strokeStyle = PCOL.reach; ctx.lineWidth = 36; ctx.beginPath(); ctx.arc(0, 0, s.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      // shields: the real one is solid and bright with its rope; the twin is a dashed ghost with a countdown, blinking when it is about to vanish
      const shieldCol = wk > 1 ? PCOL.wide : tc.shield;
      function arc(th, ghost) {
        ctx.save(); if (ghost) { const low = pw.twin < 150; ctx.globalAlpha = low ? (Math.floor(ui.time * 8) % 2 ? 0.15 : 0.7) : 0.7; }
        const col = ghost ? PCOL.twin : shieldCol;
        if (!ghost) { ctx.strokeStyle = `rgba(${T.ring},.0)`; ctx.strokeStyle = "rgba(125,249,196,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(th) * P.CORE, Math.sin(th) * P.CORE); ctx.lineTo(Math.cos(th) * s.r, Math.sin(th) * s.r); ctx.stroke(); }
        ctx.lineCap = T.shield === "pixel" ? "butt" : "round";
        if (ghost) ctx.setLineDash([12, 9]);
        ctx.shadowColor = col; ctx.shadowBlur = T.shield === "neon" ? 28 : 16; ctx.strokeStyle = col; ctx.lineWidth = T.shield === "neon" ? 5 : T.shield === "pixel" ? 8 : 9;
        if (T.shield === "pixel" && !ghost) ctx.setLineDash([7, 2]);
        ctx.beginPath(); ctx.arc(0, 0, s.r, th - half, th + half); ctx.stroke(); ctx.shadowBlur = 0; ctx.setLineDash([]);
        if (T.shield === "bone" && !ghost) { ctx.strokeStyle = "rgba(40,36,20,.55)"; ctx.lineWidth = 9; ctx.setLineDash([2, 10]); ctx.beginPath(); ctx.arc(0, 0, s.r, th - half, th + half); ctx.stroke(); ctx.setLineDash([]); }
        if (!ghost && T.shield !== "pixel") { ctx.strokeStyle = "#f4fffb"; ctx.lineWidth = T.shield === "neon" ? 1.6 : 3; ctx.beginPath(); ctx.arc(0, 0, s.r, th - half + 0.02, th + half - 0.02); ctx.stroke(); }
        if (ghost) { const mx = Math.cos(th) * s.r, my = Math.sin(th) * s.r, f = Math.max(0, pw.twin / C.PDUR.twin); ctx.lineCap = "round"; ctx.strokeStyle = PCOL.twin; ctx.lineWidth = 3; circ(ctx, mx, my, 11); ctx.globalAlpha *= 0.4; ctx.stroke(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(mx, my, 11, -1.5708, -1.5708 + 6.2832 * f); ctx.stroke(); }
        ctx.restore();
      }
      if (tw) arc(s.th + Math.PI, true);
      arc(s.th, false);
      // aim assist reticle
      if (s.aim) { const [ax, ay] = pos(s.aim.a, s.aim.r), k = s.aim.k; ctx.save(); ctx.translate(ax, ay); ctx.rotate(ui.time * 2); ctx.strokeStyle = PCOL.aim; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.rotate(1.5708); ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(13, 4); ctx.lineTo(18, 0); ctx.closePath(); ctx.stroke(); } ctx.restore(); ctx.fillStyle = PCOL.aim; ctx.font = "800 10px system-ui"; ctx.textAlign = "center"; ctx.fillText(k > 1.04 ? "FASTER" : k < 0.96 ? "SLOWER" : "", ax, ay - 22); }
      // enemies
      for (const sh of s.shots) {
        const [x, y] = pos(sh.a, sh.r), c = tc[sh.type] || "#fff", sz = sh.size, ty = sh.type; ctx.fillStyle = c; ctx.strokeStyle = c;
        if (TYPES[ty].power) { const k = 1 + 0.12 * Math.sin(ui.time * 6), pc = PCOL[ty]; ctx.shadowColor = pc; ctx.shadowBlur = 14; ctx.lineWidth = 3; ctx.strokeStyle = pc; circ(ctx, x, y, (sz + 4) * k); ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(8,11,23,.55)"; circ(ctx, x, y, sz + 3); ctx.fill(); icon(ctx, ty, x, y, sz * 0.78, pc); continue; }
        if (!(T.enemy && T.enemy(ctx, ty, x, y, sz, sh, s, ui, c))) {
          if (ty === "dart") { ctx.beginPath(); ctx.arc(x, y, sz, 0, 7); ctx.fill(); }
          else if (ty === "swift") { poly(ctx, x, y, sz + 3, 3, sh.a + Math.PI); ctx.fill(); }
          else if (ty === "drifter") { poly(ctx, x, y, sz + 2, 4, ui.time * 2); ctx.fill(); }
          else if (ty === "splitter") { poly(ctx, x, y, sz + 1, 6, ui.time); ctx.fill(); ctx.fillStyle = "rgba(8,11,23,.7)"; poly(ctx, x, y, sz * 0.45, 6, ui.time); ctx.fill(); }
          else if (ty === "star") { ctx.shadowColor = c; ctx.shadowBlur = 12; starPath(ctx, x, y, sz + 2, ui.time * 1.5); ctx.fill(); ctx.shadowBlur = 0; }
          else if (ty === "mine") ctx.fillRect(x - sz * 0.8, y - sz * 0.8, sz * 1.6, sz * 1.6);
        }
        if (ty === "mine" && sh.armed) { const f = (s.t - sh.armed) / P.MINE_FUSE, blink = Math.sin(f * f * 90) > 0; ctx.strokeStyle = blink ? "#ff5a5a" : "#7a2a2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, sz + 5, -1.5708, -1.5708 + 6.2832 * Math.max(0, 1 - f)); ctx.stroke(); ctx.fillStyle = blink ? "#ff5a5a" : "#3a1a1a"; ctx.fillRect(x - 3, y - 3, 6, 6); }
      }
      // chain bolts
      for (const b of V.bolts) { ctx.strokeStyle = PCOL.chain; ctx.shadowColor = PCOL.chain; ctx.shadowBlur = 10; ctx.lineWidth = 2.5; ctx.globalAlpha = Math.min(1, b.l * 5); ctx.beginPath(); ctx.moveTo(b.x0, b.y0); for (let i = 1; i < 4; i++) { const f = i / 4; ctx.lineTo(b.x0 + (b.x1 - b.x0) * f + (Math.random() - 0.5) * 12, b.y0 + (b.y1 - b.y0) * f + (Math.random() - 0.5) * 12); } ctx.lineTo(b.x1, b.y1); ctx.stroke(); ctx.shadowBlur = 0; } ctx.globalAlpha = 1;
      // core (+ armour ring, + i-frame flicker)
      const pulse = 1 + 0.06 * Math.sin(ui.time * 4), cc = T.core === "lantern" ? "#ffb347" : s.lives > 2 ? tc.core : s.lives > 1 ? "#ff9f4d" : "#ff5a5a";
      if (s.inv > 0 && Math.floor(s.inv / 4) % 2) ctx.globalAlpha = 0.35;
      ctx.shadowColor = cc; ctx.shadowBlur = 22; ctx.fillStyle = cc;
      if (T.core === "ring") { ctx.lineWidth = 4; ctx.strokeStyle = cc; circ(ctx, 0, 0, P.CORE * pulse); ctx.stroke(); circ(ctx, 0, 0, P.CORE * 0.4 * pulse); ctx.fill(); }
      else if (T.core === "pixel") { poly(ctx, 0, 0, P.CORE * pulse, 8, 0.39); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-P.CORE, -2, P.CORE * 2, 3); ctx.fillRect(-P.CORE, 7, P.CORE * 2, 3); ctx.fillRect(-P.CORE, -11, P.CORE * 2, 3); }
      else if (T.core === "lantern") { const fl = 1 + 0.08 * Math.sin(ui.time * 9) + 0.05 * Math.sin(ui.time * 23); circ(ctx, 0, 0, P.CORE * fl); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "#fff3c4"; circ(ctx, 0, 2, P.CORE * 0.5 * fl); ctx.fill(); ctx.strokeStyle = "#3b2a10"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -P.CORE); ctx.lineTo(0, P.CORE); ctx.moveTo(-P.CORE, 0); ctx.lineTo(P.CORE, 0); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(0, 0, P.CORE * pulse, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(-5, -6, 6, 0, 7); ctx.fill(); }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      for (let i = 0; i < (s.armour || 0); i++) { ctx.strokeStyle = PCOL.armour; ctx.shadowColor = PCOL.armour; ctx.shadowBlur = 10; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, P.CORE + 9, i * Math.PI + 0.35 + ui.time * 0.3, i * Math.PI + Math.PI - 0.35 + ui.time * 0.3); ctx.stroke(); } ctx.shadowBlur = 0; ctx.lineCap = "butt";
      // particles + popups
      for (const p of V.parts) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1;
      ctx.textAlign = "center"; for (const t of V.texts) { ctx.globalAlpha = Math.max(0, Math.min(1, t.l / t.m * 1.6)); ctx.fillStyle = t.c; ctx.font = `800 ${t.s}px ${T.font}`; ctx.fillText(t.t, t.x, t.y); } ctx.globalAlpha = 1;
      ctx.restore();
      if (V.hitFlash > 0.02) { ctx.fillStyle = `rgba(255,70,70,${V.hitFlash * 0.28})`; ctx.fillRect(CX - R, CY - R, R * 2, R * 2); }
      if (V.nova > 0.02) { ctx.save(); ctx.translate(CX, CY); ctx.strokeStyle = `rgba(255,255,255,${V.nova})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, (1 - V.nova) * 260, 0, 7); ctx.stroke(); ctx.restore(); }
      if (V.flash > 0.02) { ctx.fillStyle = `rgba(125,255,156,${V.flash * 0.12})`; ctx.fillRect(CX - R, CY - R, R * 2, R * 2); }
    },

    // ---------------------------------------------------------------- HUD / screens (screen px)
    drawHUD(ctx, s, ui) { try { hud(ctx, s, ui); } finally { if (V.keepT) T = V.keepT; } },
  };
  function hud(ctx, s, ui) {
    {
      ensure(ui);
      const W = ui.w, H = ui.h, m = Math.min(W, H), u = Math.max(13, Math.min(30, m * 0.045)), pad = Math.max(14, m * 0.035), tc = T.col;
      const L = pad + ui.inset.l, Rr = W - pad - ui.inset.r, Tp = pad + ui.inset.t + u * 0.9, B = H - pad - ui.inset.b;
      ctx.textBaseline = "alphabetic"; const F = (w, sz) => `${w} ${sz}px ${T.font}`;
      // theme post effects
      if (T.vignette) { const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.62); vg.addColorStop(0, T.vignette + "0)"); vg.addColorStop(1, T.vignette + "0.65)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
      if (T.scan) { ctx.fillStyle = "rgba(0,0,0,.2)"; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1); ctx.fillStyle = `rgba(80,255,120,${0.025 + 0.015 * Math.sin(ui.time * 40)})`; ctx.fillRect(0, 0, W, H); }
      const coinIcon = (x, y, r, a) => { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = tc.coin; circ(ctx, 0, 0, r); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = Math.max(1, r * 0.18); circ(ctx, 0, 0, r * 0.62); ctx.stroke(); ctx.restore(); };
      if (ui.mode === "shop") return drawShop(ctx, ui, W, H, u, pad, L, Rr, Tp, B, F, coinIcon);
      const live = ui.mode === "play" || ui.mode === "paused" || ui.mode === "over";
      const coinRow = () => { const bump = 1 + V.bump * 0.35; ctx.textAlign = "left"; coinIcon(L + u * 0.5, Tp + u * 2.35, u * 0.42 * bump); ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.8 * bump); ctx.fillText(String(Math.floor(liveCoins(s, ui))), L + u * 1.2, Tp + u * 2.63); };
      if (live) {
        ctx.textAlign = "left"; ctx.fillStyle = "rgba(200,215,255,.55)"; ctx.font = F(700, u * 0.55); ctx.fillText("SCORE", L, Tp - u * 1.05);
        ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.6); ctx.fillText(String(s.score), L, Tp + u * 0.55);
        ctx.fillStyle = "rgba(200,215,255,.5)"; ctx.font = F(600, u * 0.6); ctx.fillText("BEST " + Math.max(ui.best, s.score), L, Tp + u * 1.35);
        coinRow();
        ctx.textAlign = "center"; ctx.fillStyle = "rgba(200,215,255,.6)"; ctx.font = F(800, u * 0.8); ctx.fillText("WAVE " + Math.max(1, s.wave), W / 2, Tp);
        for (let i = 0; i < P.LIVES; i++) { const x = Rr - u * 0.6 - i * u * 1.5, y = Tp - u * 0.25; ctx.fillStyle = i < s.lives ? "#ff6b7d" : "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.moveTo(x, y + u * 0.55); ctx.bezierCurveTo(x - u, y - u * 0.1, x - u * 0.45, y - u * 0.7, x, y - u * 0.15); ctx.bezierCurveTo(x + u * 0.45, y - u * 0.7, x + u, y - u * 0.1, x, y + u * 0.55); ctx.fill(); }
        // powerup rows (right side): icon + remaining bar; dimmed while nothing threatens (timers are frozen then)
        { let k = 0; const rowY = (i) => Tp + u * 1.55 + i * u * 1.3, bw = u * 3.2;
          if (s.armour > 0) { const y = rowY(k++); icon(ctx, "armour", Rr - u * 0.6, y, u * 0.5, PCOL.armour); ctx.fillStyle = PCOL.armour; for (let i = 0; i < 2; i++) { ctx.globalAlpha = i < s.armour ? 1 : 0.2; ctx.fillRect(Rr - u * 1.5 - bw * 0.5 * (2 - i) + 2, y - 4, bw * 0.5 - 4, 8); } ctx.globalAlpha = 1; }
          for (const p of TIMED) { const left = s.pw[p]; if (left > 0) { const y = rowY(k++), f = left / C.PDUR[p], dim = s.threat || ui.mode !== "play" ? 1 : 0.45, blink = f < 0.2 && Math.floor(ui.time * 6) % 2;
            ctx.globalAlpha = blink ? 0.35 : dim; icon(ctx, p, Rr - u * 0.6, y, u * 0.5, PCOL[p]); ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fillRect(Rr - u * 1.5 - bw, y - 3, bw, 6); ctx.fillStyle = PCOL[p]; ctx.fillRect(Rr - u * 1.5 - bw, y - 3, bw * f, 6); ctx.globalAlpha = 1; } } }
        if (s.combo >= 2) { const mult = 1 + Math.min(4, Math.floor(s.combo / 6)), f = (s.combo % 6) / 6; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.3); ctx.fillText("×" + mult, W / 2, B - u * 1.9);
          ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(W / 2 - u * 2, B - u * 1.5, u * 4, 4); ctx.fillStyle = tc.shield; ctx.fillRect(W / 2 - u * 2, B - u * 1.5, u * 4 * (mult >= 5 ? 1 : f), 4); ctx.fillStyle = "rgba(200,215,255,.6)"; ctx.font = F(600, u * 0.55); ctx.fillText(s.combo + " in a row", W / 2, B - u * 0.7); }
        const sh = Math.min(H * 0.28, 150), sx = L + 4, sy = H / 2 - sh / 2 + u * 1.2, f = (s.r - P.RMIN) / (P.RMAX - P.RMIN);
        ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(sx, sy, 4, sh); ctx.fillStyle = tc.shield; ctx.fillRect(sx - 3, sy + sh * (1 - f) - 2, 10, 4);
        ctx.font = F(700, u * 0.5); ctx.textAlign = "left"; ctx.fillStyle = "rgba(200,215,255,.45)"; ctx.fillText("WIDE", sx + 14, sy + 6); ctx.fillText("TIGHT", sx + 14, sy + sh + 4);
      }
      // flying coins (screen space)
      for (const c of V.coins) { if (c.t < 0) continue; ctx.save(); ctx.translate(c.x, c.y); ctx.scale(Math.abs(Math.cos(c.t * 11 + c.ph)) * 0.8 + 0.2, 1); ctx.shadowColor = tc.coin; ctx.shadowBlur = 10; ctx.fillStyle = tc.coin; circ(ctx, 0, 0, u * 0.36); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.5; circ(ctx, 0, 0, u * 0.22); ctx.stroke(); ctx.restore(); }
      if (V.banner) { const b = V.banner, a = Math.min(1, b.l * 2, (b.m - b.l) * 3); ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 2.4); ctx.fillText(b.t, W / 2, H * 0.2); ctx.globalAlpha = 1; }
      if (ui.first && ui.mode === "play" && s.wave <= 2) { ctx.textAlign = "center"; ctx.font = F(700, u * 0.85); ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillText(ui.held ? "HOLD  →  tight orbit · fast spin · big shield" : "RELEASE  →  wide orbit · slow spin · long reach", W / 2, H - pad - ui.inset.b - u * 2.6 - (s.combo >= 2 ? u * 1.6 : 0)); }
      const veil = (a) => { ctx.fillStyle = `rgba(5,7,16,${a})`; ctx.fillRect(0, 0, W, H); };
      if (ui.mode === "ready") {
        veil(0.38); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(900, Math.min(W * 0.2, u * 4.6)); ctx.fillText("GYRE", W / 2, H * 0.2);
        ctx.font = F(600, u * 0.85); ctx.fillStyle = "rgba(220,230,255,.85)"; ctx.fillText("Guard the core. One button.", W / 2, H * 0.2 + u * 1.6);
        const y0 = H - pad - ui.inset.b - u * 6.2; ctx.fillStyle = tc.shield; ctx.font = F(800, u * 0.95); ctx.fillText("HOLD", W / 2 - u * 4.6, y0); ctx.fillText("RELEASE", W / 2 + u * 4.6, y0);
        ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(600, u * 0.72); ctx.fillText("tight · fast · big shield", W / 2 - u * 4.6, y0 + u * 1.2); ctx.fillText("wide · slow · long reach", W / 2 + u * 4.6, y0 + u * 1.2);
        const k = 0.6 + 0.4 * Math.sin(ui.time * 3.2); ctx.globalAlpha = k; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.1); ctx.fillText("TAP · CLICK · ANY KEY", W / 2, y0 + u * 3.4); ctx.globalAlpha = 1;
        if (ui.best) { ctx.font = F(700, u * 0.7); ctx.fillStyle = "rgba(255,230,130,.9)"; ctx.fillText("BEST " + ui.best, W / 2, H * 0.2 + u * 3.0); }
        coinIcon(W / 2 - u * 1.3, H * 0.2 + (ui.best ? u * 4.35 : u * 3.05), u * 0.42); ctx.fillStyle = "#fff"; ctx.font = F(800, u * 0.8); ctx.textAlign = "left"; ctx.fillText(String(ui.coins), W / 2 - u * 0.65, H * 0.2 + (ui.best ? u * 4.65 : u * 3.35)); ctx.textAlign = "center";
        ctx.font = F(700, u * 0.62); ctx.fillStyle = "rgba(220,230,255,.6)"; ctx.fillText("SHOP: the bag button  ·  or press S", W / 2, y0 + u * 4.5);
      } else if (ui.mode === "paused") {
        veil(0.55); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 2.4); ctx.fillText("PAUSED", W / 2, H / 2 - u * 0.5); ctx.font = F(600, u * 0.9); ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.fillText("tap or press any key to resume", W / 2, H / 2 + u * 1.2);
      } else if (ui.mode === "over") {
        const a = Math.min(0.5, (ui.time - (ui.overShown || (ui.overShown = ui.time))) * 1.4); veil(a);
        ctx.textAlign = "center"; ctx.globalAlpha = Math.min(1, a * 1.8); ctx.fillStyle = "#ff6b7d"; ctx.font = F(900, u * 2.4); ctx.fillText("CORE LOST", W / 2, H * 0.3);
        ctx.fillStyle = "#fff"; ctx.font = F(900, u * 3.6); ctx.fillText(String(s.score), W / 2, H * 0.3 + u * 4);
        if (ui.newBest) { ctx.fillStyle = tc.core; ctx.font = F(800, u * 1); ctx.fillText("★ NEW BEST ★", W / 2, H * 0.3 + u * 5.6); } else { ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.font = F(700, u * 0.9); ctx.fillText("best " + ui.best, W / 2, H * 0.3 + u * 5.6); }
        ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(600, u * 0.85); ctx.fillText(`wave ${s.wave}  ·  ${s.ev.kills} destroyed  ·  ${Math.round(s.t / 60)} s`, W / 2, H * 0.3 + u * 7);
        coinIcon(W / 2 - u * 3.3, H * 0.3 + u * 8.15, u * 0.4); ctx.fillStyle = tc.coin; ctx.font = F(800, u * 0.9); ctx.textAlign = "left"; ctx.fillText(`+${s.coins}   (${ui.coins} total)`, W / 2 - u * 2.6, H * 0.3 + u * 8.45); ctx.textAlign = "center";
        if (performance.now() > ui.overAt) { const k = 0.6 + 0.4 * Math.sin(ui.time * 3.2); ctx.globalAlpha = k; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.1); ctx.fillText("TAP TO RETRY", W / 2, H * 0.3 + u * 10.4); }
        ctx.globalAlpha = 0.75; if (V.rp) { ctx.fillStyle = "rgba(220,230,255,.85)"; ctx.font = F(700, u * 0.62); ctx.fillText("▶ DEATH REPLAY  ·  2×", W / 2, B - u * 0.3); }
        ctx.globalAlpha = 1;
      }
      if (ui.mode !== "over") ui.overShown = 0;
    }
  }

  // ---------------------------------------------------------------- shop screen
  function drawShop(ctx, ui, W, H, u, pad, L, Rr, Tp, B, F, coinIcon) {
    const sh = V.shop, items = shopItems(), land = W > H * 1.25, tc = T.col;
    ctx.fillStyle = "rgba(5,7,16,.18)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 1.6); ctx.fillText("SHOP", L, Tp + u * 0.6);
    ctx.textAlign = "right"; coinIcon(Rr - u * 0.4, Tp - u * 0.15, u * 0.5); ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.1); ctx.fillText(String(ui.coins), Rr - u * 1.2, Tp + u * 0.2);
    // card geometry
    const cards = [];
    if (land) { const free = (W - H) / 2 - pad * 1.2, cw = Math.max(150, Math.min(250, free)), ch = Math.min(u * 3.5, (H - Tp - u * 1.6 - 76) / items.length - 8), x = Rr - cw; items.forEach((id, i) => cards.push({ id, x, y: Tp + u * 1.6 + i * (ch + 8), w: cw, h: ch })); }
    else { const gap = 6, cw = (W - pad * 2 - ui.inset.l - ui.inset.r - gap * (items.length - 1)) / items.length, ch = u * 4.4, y = B - ch - u * 2.2; items.forEach((id, i) => cards.push({ id, x: L + i * (cw + gap), y, w: cw, h: ch })); }
    cards.forEach((c, i) => {
      const th = THEMES[c.id], sel = i === sh.sel, owned = c.id === "exit" || ui.owned.includes(c.id), eq = c.id === ui.theme, afford = th && ui.coins >= th.price;
      ctx.save(); rrect(ctx, c.x, c.y, c.w, c.h, 10); ctx.fillStyle = sel ? "rgba(20,28,60,.92)" : "rgba(10,14,30,.7)"; ctx.fill(); ctx.lineWidth = sel ? 3 : 1.2; ctx.strokeStyle = sel ? "#fff" : "rgba(255,255,255,.2)"; ctx.stroke();
      if (sel && sh.holdP > 0) { ctx.save(); rrect(ctx, c.x, c.y, c.w, c.h, 10); ctx.clip(); ctx.fillStyle = "rgba(125,249,196,.35)"; ctx.fillRect(c.x, c.y, c.w * sh.holdP, c.h); ctx.restore(); }
      ctx.textAlign = "center"; const cx = c.x + c.w / 2;
      if (c.id === "exit") { ctx.fillStyle = "#fff"; ctx.font = F(800, Math.min(u * 0.85, c.w * 0.2)); ctx.fillText("BACK", cx, c.y + c.h / 2 + u * 0.3); }
      else { const fs = Math.min(u * 0.78, c.w * 0.17, land ? 99 : c.w * 0.2); ctx.fillStyle = "#fff"; ctx.font = F(800, fs); ctx.fillText(land ? th.name : th.name.replace("Retro CRT", "Retro"), cx, c.y + c.h * 0.36);
        const sw = ["shield", "dart", "splitter", "core"]; sw.forEach((k, j) => { ctx.fillStyle = th.col[k]; ctx.fillRect(c.x + c.w * 0.15 + j * (c.w * 0.7 / 4), c.y + c.h * 0.46, c.w * 0.7 / 4 - 2, 5); });
        ctx.font = F(700, fs * 0.8); if (eq) { ctx.fillStyle = "#7dff9c"; ctx.fillText("EQUIPPED", cx, c.y + c.h * 0.86); } else if (owned) { ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.fillText("OWNED", cx, c.y + c.h * 0.86); }
        else { ctx.fillStyle = afford ? tc.coin : "rgba(220,230,255,.4)"; ctx.fillText(String(th.price), cx + fs * 0.4, c.y + c.h * 0.86); coinIcon(cx - ctx.measureText(String(th.price)).width / 2, c.y + c.h * 0.86 - fs * 0.28, fs * 0.34, afford ? 1 : 0.4); } }
      ctx.restore();
    });
    // description + feedback (landscape: left column, clear of the scene; portrait: under the title)
    const cur = items[sh.sel], th = THEMES[cur], wrap = (t, n) => { const w = t.split(" "), out = []; let l = ""; for (const x of w) { if ((l + " " + x).trim().length > n) { out.push(l); l = x; } else l = (l + " " + x).trim(); } out.push(l); return out; };
    if (land) {
      ctx.textAlign = "left"; let y = H * 0.4;
      if (th) { ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.15); ctx.fillText(th.name, L, y); ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(600, u * 0.75); y += u * 1.2; for (const ln of wrap(th.blurb, 24)) { ctx.fillText(ln, L, y); y += u * 1.0; } }
      if (sh.msgT > 0) { ctx.globalAlpha = Math.min(1, sh.msgT * 2); ctx.fillStyle = tc.shield; ctx.font = F(800, u * 0.9); y += u * 0.5; for (const ln of wrap(sh.msg, 18)) { ctx.fillText(ln, L, y); y += u * 1.1; } ctx.globalAlpha = 1; }
      ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.font = F(700, u * 0.66); ctx.fillText("TAP · next", L, B - u * 1.2); ctx.fillText("HOLD · select", L, B - u * 0.3);
    } else {
      ctx.textAlign = "center";
      if (th) { ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.15); ctx.fillText(th.name, W / 2, Tp + u * 2.2); ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(600, u * 0.78); ctx.fillText(th.blurb, W / 2, Tp + u * 3.4); }
      if (sh.msgT > 0) { ctx.globalAlpha = Math.min(1, sh.msgT * 2); ctx.fillStyle = tc.shield; ctx.font = F(800, u * 1.0); ctx.fillText(sh.msg, W / 2, H * 0.24); ctx.globalAlpha = 1; }
      ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.font = F(700, u * 0.66); ctx.fillText("TAP · next      HOLD · select", W / 2, B - u * 0.3);
    }
  }
  root.Shell.boot(G);
})(window);
