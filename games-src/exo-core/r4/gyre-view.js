(function (root) {
  const C = root.GyreCore, FX = root.GyreFX, { LW, LH, CX, CY, P, TYPES } = C;
  const COL = { dart: "#ff6b5a", swift: "#ffa94d", drifter: "#c58bff", splitter: "#5ab8ff", mine: "#b4bdd6", star: "#ffe66d", wide: "#7dff8a", twin: "#ff7ad9", slow: "#7ad0ff", nova: "#ffffff", shield: "#7df9c4", core: "#ffd34d" };
  const V = { parts: [], texts: [], warns: [], trail: [], shake: 0, flash: 0, hitFlash: 0, banner: null, stars: [], lastWave: 0, demoT: 0, nova: 0 };
  { let a = 12345; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 140; i++) V.stars.push({ x: (r() - 0.5) * 1800 + CX, y: (r() - 0.5) * 1800 + CY, s: r() * 1.4 + 0.4, p: r() * 6 }); }
  const PNAME = { wide: "WIDE SHIELD", twin: "TWIN SHIELD", slow: "SLOW TIME", nova: "NOVA" };
  const pos = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  function poly(ctx, x, y, r, n, rot) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + (i / n) * 6.2832; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  function starPath(ctx, x, y, R, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * 6.2832 - 1.5708, r = i % 2 ? R * 0.45 : R; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  function burst(x, y, col, n, speed, life) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, sp = speed * (0.35 + Math.random() * 0.8); V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: life * (0.6 + Math.random() * 0.5), m: life, c: col, s: 1.5 + Math.random() * 2.5 }); } }
  function text(x, y, t, col, size, life) { V.texts.push({ x, y, t, c: col, s: size || 16, l: life || 0.9, m: life || 0.9 }); }

  function consume(s, ui) {
    for (const e of s.fx) {
      const quiet = ui.mode === "ready";
      const [x, y] = e.r !== undefined ? pos(e.a, e.r) : [0, 0];
      if (e.k === "kill") {
        burst(x, y, COL[e.type], e.type === "splitter" ? 18 : 11, 150, 0.55);
        if (!quiet) { if (e.type === "star") FX.star(); else FX.kill(e.combo, e.type); text(x, y - 10, "+" + e.pts, e.type === "star" ? COL.star : "#eaffff", e.mult > 1 ? 20 : 15, 0.8); }
        if (e.far) text(x, y + 12, "FAR", COL.shield, 11, 0.7);
      } else if (e.k === "hit" && !quiet) {
        FX.hit(); FX.buzz(45); if (!ui.reduced) { V.shake = 14; ui.freeze = 4; } V.hitFlash = 1; burst(0, 0, "#ff5a5a", 26, 220, 0.7);
      } else if (e.k === "boom") { burst(...pos(e.a, e.r), "#ffb4a0", 30, 260, 0.8); if (!quiet) FX.boom(); }
      else if (e.k === "split") { burst(x, y, COL.splitter, 14, 160, 0.5); if (!quiet) FX.split(); }
      else if (e.k === "warn") { V.warns.push({ a: e.a, l: 0.65 }); FX.warn(); }
      else if (e.k === "power") { burst(x, y, COL[e.p], 22, 170, 0.7); text(x, y - 14, PNAME[e.p], COL[e.p], 15, 1.3); FX.power(e.p); FX.buzz(20); }
      else if (e.k === "nova") { V.flash = 1; V.nova = 1; if (!ui.reduced) V.shake = 10; }
      else if (e.k === "tick") FX.tick();
      else if (e.k === "armed") FX.armed();
      else if (e.k === "heal") { FX.heal(); V.flash = 1; text(0, -46, "+1 LIFE", "#7dff9c", 18, 1.4); burst(0, 0, "#7dff9c", 20, 120, 0.8); }
      else if (e.k === "wave") { V.banner = { t: "WAVE " + e.w, l: 1.8, m: 1.8 }; FX.wave(); }
      else if (e.k === "clear") { FX.clear(e.flawless); if (e.flawless) text(0, 54, "FLAWLESS", COL.shield, 16, 1.5); }
      else if (e.k === "dead") { FX.dead(); FX.buzz([80, 40, 140]); if (!ui.reduced) V.shake = 24; burst(0, 0, COL.core, 50, 300, 1.2); }
    }
    s.fx.length = 0;
  }

  // playtest recording: seed + every held tick is a complete replay (the sim is deterministic)
  let dbp = null; const getDb = () => dbp || (dbp = (root.claude && root.claude.use ? root.claude.use("db") : Promise.resolve(null)).catch(() => null));
  const rle = (log) => { const o = []; let cur = 0, n = 0; for (const h of log) { if (h === cur) n++; else { o.push(n); cur = h; n = 1; } } o.push(n); return o.join(","); };
  async function save(s, ui, fin) {
    try { const db = await getDb(); if (!db || !ui.log || ui.log.length < 60) return;
      await db.collection("runs").doc(ui.runId).set({ ver: "r5", pw: s.ev.pw, at: Date.now(), seed: s.seed, rle: rle(ui.log), ticks: ui.log.length, score: s.score, wave: s.wave, lives: s.lives, final: !!fin, deathBy: s.deathBy || "", kills: s.ev.kills, hits: s.ev.hits,
        inp: ui.inp, screen: { w: ui.w, h: ui.h, coarse: matchMedia("(pointer:coarse)").matches } }); } catch (_) {}
  }
  const G = {
    key: "gyre", LW, LH, bg: "#080b17", init: C.init, step: C.step, isOver: C.isOver, score: C.score,
    onAnyPress(s, ui) { FX.init(ui); }, onGesture(ui) { FX.init(ui); },
    onStart(s, ui) { V.parts.length = V.texts.length = V.warns.length = V.trail.length = 0; V.banner = null; V.hitFlash = 0; FX.init(ui); FX.droneOn(true); },
    onOver(s, ui) { FX.droneOn(false); save(s, ui, true); },
    onPause(ui) { FX.droneOn(false); const st = root.__lab && root.__lab.state; if (st && ui.log) save(st, ui, false); }, onResume() { FX.droneOn(true); },
    onMute(ui) { FX.mute(ui.muted); },
    attract(s, ui) { // title-screen demo: shield breathes in and out, an occasional dart drifts in
      s.nospawn = true; s.fxOn = true; s.lives = P.LIVES; s.over = false;
      C.step(s, s.t % 220 < 70);
      if (s.t % 140 === 20) s.shots.push({ type: "dart", a: ((s.t * 0.37) % 6.28), r: P.SPAWN_R, v: 70, t0: s.t, size: 7 });
    },
    onFrame(s, ui, dt) {
      if (s.fxOn) consume(s, ui); else s.fx.length = 0;
      for (const p of V.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.l -= dt; } V.parts = V.parts.filter((p) => p.l > 0);
      for (const t of V.texts) { t.y -= 22 * dt; t.l -= dt; } V.texts = V.texts.filter((t) => t.l > 0);
      for (const w of V.warns) w.l -= dt; V.warns = V.warns.filter((w) => w.l > 0);
      V.shake *= Math.pow(0.001, dt); if (V.shake < 0.3) V.shake = 0; V.flash *= Math.pow(0.02, dt); V.hitFlash *= Math.pow(0.03, dt); V.nova *= Math.pow(0.02, dt);
      if (V.banner) { V.banner.l -= dt; if (V.banner.l <= 0) V.banner = null; }
      if (ui.mode === "play") { V.trail.push({ th: s.th, r: s.r }); if (V.trail.length > 9) V.trail.shift(); FX.stance(s.r); } else if (ui.mode === "ready") { V.trail.push({ th: s.th, r: s.r }); if (V.trail.length > 9) V.trail.shift(); }
    },

    draw(ctx, s, ui) {
      const R = Math.hypot(ui.w, ui.h) / ui.scale / 2 + 40, w = s.wave || 0, hue = 232 + ((w * 11) % 70);
      const gx = ctx.createRadialGradient(CX, CY, 10, CX, CY, R); gx.addColorStop(0, `hsl(${hue},48%,13%)`); gx.addColorStop(1, `hsl(${hue},55%,4%)`);
      ctx.fillStyle = gx; ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
      const sx = V.shake ? (Math.random() - 0.5) * V.shake : 0, sy = V.shake ? (Math.random() - 0.5) * V.shake : 0;
      ctx.save(); ctx.translate(sx, sy);
      for (const st of V.stars) { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(ui.time * 1.5 + st.p); ctx.fillStyle = "#cfd8ff"; ctx.fillRect(st.x, st.y, st.s, st.s); } ctx.globalAlpha = 1;
      ctx.translate(CX, CY);
      ctx.lineWidth = 1.2; for (let r = 55; r < R; r += 55) { ctx.strokeStyle = `rgba(150,170,255,${r < 230 ? 0.1 : 0.05})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.arc(0, 0, P.SPAWN_R, 0, 7); ctx.stroke(); ctx.setLineDash([]); // where things appear
      for (const wn of V.warns) { const [x, y] = pos(wn.a, P.SPAWN_R - 8); ctx.save(); ctx.translate(x, y); ctx.rotate(wn.a + Math.PI); ctx.globalAlpha = Math.min(1, wn.l * 3) * (0.5 + 0.5 * Math.sin(wn.l * 40)); ctx.fillStyle = COL.swift; ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(9, 0); ctx.lineTo(-9, 7); ctx.closePath(); ctx.fill(); ctx.restore(); }
      // mines' fuse zone
      // trail of the shield
      const half = (P.ARC / 2) / s.r;
      for (let i = 0; i < V.trail.length - 1; i++) { const t = V.trail[i], f = i / V.trail.length; ctx.globalAlpha = f * 0.22; ctx.strokeStyle = COL.shield; ctx.lineWidth = 8 * f + 2; ctx.beginPath(); ctx.arc(0, 0, t.r, t.th - (P.ARC / 2) / t.r, t.th + (P.ARC / 2) / t.r); ctx.stroke(); } ctx.globalAlpha = 1;
      // rope
      ctx.strokeStyle = "rgba(125,249,196,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(s.th) * P.CORE, Math.sin(s.th) * P.CORE); ctx.lineTo(Math.cos(s.th) * s.r, Math.sin(s.th) * s.r); ctx.stroke();
      // shield (wide powerup lengthens it; twin adds an opposite one)
      const wk = s.pw && s.pw.wide > 0 ? 1.6 : 1, half2 = (P.ARC * wk / 2) / s.r, tw = s.pw && s.pw.twin > 0;
      for (const th of tw ? [s.th, s.th + Math.PI] : [s.th]) {
        ctx.strokeStyle = "rgba(125,249,196,.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(th) * P.CORE, Math.sin(th) * P.CORE); ctx.lineTo(Math.cos(th) * s.r, Math.sin(th) * s.r); ctx.stroke();
        ctx.shadowColor = wk > 1 ? COL.wide : tw ? COL.twin : COL.shield; ctx.shadowBlur = 16; ctx.strokeStyle = ctx.shadowColor; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, s.r, th - half2, th + half2); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = "#e9fff7"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, s.r, th - half2 + 0.02, th + half2 - 0.02); ctx.stroke(); ctx.lineCap = "butt";
      }
      // enemies
      for (const sh of s.shots) {
        const [x, y] = pos(sh.a, sh.r), c = COL[sh.type], sz = sh.size; ctx.fillStyle = c; ctx.strokeStyle = c;
        if (sh.type === "dart") { ctx.beginPath(); ctx.arc(x, y, sz, 0, 7); ctx.fill(); }
        else if (sh.type === "swift") { poly(ctx, x, y, sz + 3, 3, sh.a + Math.PI); ctx.fill(); }
        else if (sh.type === "drifter") { poly(ctx, x, y, sz + 2, 4, ui.time * 2); ctx.fill(); }
        else if (sh.type === "splitter") { poly(ctx, x, y, sz + 1, 6, ui.time); ctx.fill(); ctx.fillStyle = "rgba(8,11,23,.7)"; poly(ctx, x, y, sz * 0.45, 6, ui.time); ctx.fill(); }
        else if (TYPES[sh.type].power) { const k = 1 + 0.12 * Math.sin(ui.time * 6); ctx.shadowColor = c; ctx.shadowBlur = 14; ctx.lineWidth = 3; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y, (sz + 3) * k, 0, 7); ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = c; ctx.font = "800 " + (sz + 3) + "px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText({ wide: "W", twin: "2", slow: "S", nova: "\u2736" }[sh.type], x, y + 1); ctx.textBaseline = "alphabetic"; }
        else if (sh.type === "star") { ctx.shadowColor = c; ctx.shadowBlur = 12; starPath(ctx, x, y, sz + 2, ui.time * 1.5); ctx.fill(); ctx.shadowBlur = 0; }
        else if (sh.type === "mine") {
          ctx.fillRect(x - sz * 0.8, y - sz * 0.8, sz * 1.6, sz * 1.6);
          if (sh.armed) { const f = (s.t - sh.armed) / P.MINE_FUSE, blink = Math.sin(f * f * 90) > 0; ctx.strokeStyle = blink ? "#ff5a5a" : "#7a2a2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, sz + 5, -1.5708, -1.5708 + 6.2832 * (1 - f)); ctx.stroke(); ctx.fillStyle = blink ? "#ff5a5a" : "#3a1a1a"; ctx.fillRect(x - 3, y - 3, 6, 6); }
        }
      }
      // core
      const pulse = 1 + 0.06 * Math.sin(ui.time * 4), cc = s.lives > 2 ? COL.core : s.lives > 1 ? "#ff9f4d" : "#ff5a5a";
      ctx.shadowColor = cc; ctx.shadowBlur = 22; ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(0, 0, P.CORE * pulse, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.arc(-5, -6, 6, 0, 7); ctx.fill();
      // particles + popups
      for (const p of V.parts) { ctx.globalAlpha = Math.max(0, p.l / p.m); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } ctx.globalAlpha = 1;
      ctx.textAlign = "center"; for (const t of V.texts) { ctx.globalAlpha = Math.max(0, Math.min(1, t.l / t.m * 1.6)); ctx.fillStyle = t.c; ctx.font = `800 ${t.s}px system-ui,sans-serif`; ctx.fillText(t.t, t.x, t.y); } ctx.globalAlpha = 1;
      ctx.restore();
      if (V.hitFlash > 0.02) { ctx.fillStyle = `rgba(255,70,70,${V.hitFlash * 0.28})`; ctx.fillRect(CX - R, CY - R, R * 2, R * 2); }
      if (V.nova > 0.02) { ctx.save(); ctx.translate(CX, CY); ctx.strokeStyle = `rgba(255,255,255,${V.nova})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, (1 - V.nova) * 260, 0, 7); ctx.stroke(); ctx.restore(); }
      if (V.flash > 0.02) { ctx.fillStyle = `rgba(125,255,156,${V.flash * 0.12})`; ctx.fillRect(CX - R, CY - R, R * 2, R * 2); }
    },

    drawHUD(ctx, s, ui) {
      const W = ui.w, H = ui.h, m = Math.min(W, H), u = Math.max(13, Math.min(30, m * 0.045)), pad = Math.max(14, m * 0.035);
      const L = pad + ui.inset.l, Rr = W - pad - ui.inset.r, T = pad + ui.inset.t + u * 0.9, B = H - pad - ui.inset.b;
      ctx.textBaseline = "alphabetic"; const F = (w, sz) => `${w} ${sz}px system-ui,-apple-system,"Segoe UI",sans-serif`;
      const live = ui.mode === "play" || ui.mode === "paused" || ui.mode === "over";
      if (live) {
        ctx.textAlign = "left"; ctx.fillStyle = "rgba(200,215,255,.55)"; ctx.font = F(700, u * 0.55); ctx.fillText("SCORE", L, T - u * 1.05);
        ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.6); ctx.fillText(String(s.score), L, T + u * 0.55);
        ctx.fillStyle = "rgba(200,215,255,.5)"; ctx.font = F(600, u * 0.6); ctx.fillText("BEST " + Math.max(ui.best, s.score), L, T + u * 1.35);
        ctx.textAlign = "center"; ctx.fillStyle = "rgba(200,215,255,.6)"; ctx.font = F(800, u * 0.8); ctx.fillText("WAVE " + Math.max(1, s.wave), W / 2, T);
        // lives
        for (let i = 0; i < P.LIVES; i++) { const x = Rr - u * 0.6 - i * u * 1.5, y = T - u * 0.25; ctx.fillStyle = i < s.lives ? "#ff6b7d" : "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.moveTo(x, y + u * 0.55); ctx.bezierCurveTo(x - u, y - u * 0.1, x - u * 0.45, y - u * 0.7, x, y - u * 0.15); ctx.bezierCurveTo(x + u * 0.45, y - u * 0.7, x + u, y - u * 0.1, x, y + u * 0.55); ctx.fill(); }
        // combo
        if (s.combo >= 2) { const mult = 1 + Math.min(4, Math.floor(s.combo / 6)), f = (s.combo % 6) / 6; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.3); ctx.fillText("\u00d7" + mult, W / 2, B - u * 1.9);
          ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(W / 2 - u * 2, B - u * 1.5, u * 4, 4); ctx.fillStyle = COL.shield; ctx.fillRect(W / 2 - u * 2, B - u * 1.5, u * 4 * (mult >= 5 ? 1 : f), 4); ctx.fillStyle = "rgba(200,215,255,.6)"; ctx.font = F(600, u * 0.55); ctx.fillText(s.combo + " in a row", W / 2, B - u * 0.7); }
        // active powerups
        { let k = 0; for (const p of ["wide", "twin", "slow"]) { const left = s.pw[p]; if (left > 0) { const f = left / C.PDUR[p], y = T + u * 1.9 + k * u * 1.15; ctx.textAlign = "center"; ctx.fillStyle = COL[p]; ctx.font = F(800, u * 0.55); ctx.fillText(PNAME[p], W / 2, y); ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(W / 2 - u * 2, y + 4, u * 4, 4); ctx.fillStyle = COL[p]; ctx.globalAlpha = f < 0.25 && Math.floor(ui.time * 6) % 2 ? 0.4 : 1; ctx.fillRect(W / 2 - u * 2, y + 4, u * 4 * f, 4); ctx.globalAlpha = 1; k++; } } }
        // stance meter (left edge)
        const sh = Math.min(H * 0.28, 150), sx = L + 4, sy = H / 2 - sh / 2, f = (s.r - P.RMIN) / (P.RMAX - P.RMIN);
        ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(sx, sy, 4, sh); ctx.fillStyle = COL.shield; ctx.fillRect(sx - 3, sy + sh * (1 - f) - 2, 10, 4);
        ctx.font = F(700, u * 0.5); ctx.textAlign = "left"; ctx.fillStyle = "rgba(200,215,255,.45)"; ctx.fillText("WIDE", sx + 14, sy + 6); ctx.fillText("TIGHT", sx + 14, sy + sh + 4);
      }
      // wave banner
      if (V.banner) { const b = V.banner, a = Math.min(1, b.l * 2, (b.m - b.l) * 3); ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 2.4); ctx.fillText(b.t, W / 2, H * 0.2); ctx.globalAlpha = 1; }
      // first-run coaching
      if (ui.first && ui.mode === "play" && s.wave <= 2) { ctx.textAlign = "center"; ctx.font = F(700, u * 0.85); ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillText(ui.held ? "HOLD  →  tight orbit · fast spin · big shield" : "RELEASE  →  wide orbit · slow spin · long reach", W / 2, H - pad - ui.inset.b - u * 2.6 - (s.combo >= 2 ? u * 1.6 : 0)); }
      const veil = (a) => { ctx.fillStyle = `rgba(5,7,16,${a})`; ctx.fillRect(0, 0, W, H); };
      if (ui.mode === "ready") {
        veil(0.38); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(900, Math.min(W * 0.2, u * 4.6)); ctx.fillText("GYRE", W / 2, H * 0.2);
        ctx.font = F(600, u * 0.85); ctx.fillStyle = "rgba(220,230,255,.85)"; ctx.fillText("Guard the core. One button.", W / 2, H * 0.2 + u * 1.6);
        const y0 = H - pad - ui.inset.b - u * 6.2; ctx.fillStyle = COL.shield; ctx.font = F(800, u * 0.95); ctx.fillText("HOLD", W / 2 - u * 4.6, y0); ctx.fillText("RELEASE", W / 2 + u * 4.6, y0);
        ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(600, u * 0.72); ctx.fillText("tight · fast · big shield", W / 2 - u * 4.6, y0 + u * 1.2); ctx.fillText("wide · slow · long reach", W / 2 + u * 4.6, y0 + u * 1.2);
        const k = 0.6 + 0.4 * Math.sin(ui.time * 3.2); ctx.globalAlpha = k; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.1); ctx.fillText("TAP · CLICK · ANY KEY", W / 2, y0 + u * 3.4); ctx.globalAlpha = 1;
        if (ui.best) { ctx.font = F(700, u * 0.7); ctx.fillStyle = "rgba(255,230,130,.9)"; ctx.fillText("BEST " + ui.best, W / 2, H * 0.2 + u * 3.0); }
      } else if (ui.mode === "paused") {
        veil(0.55); ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = F(900, u * 2.4); ctx.fillText("PAUSED", W / 2, H / 2 - u * 0.5); ctx.font = F(600, u * 0.9); ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.fillText("tap or press any key to resume", W / 2, H / 2 + u * 1.2);
      } else if (ui.mode === "over") {
        const a = Math.min(0.72, (ui.time - (ui.overShown || (ui.overShown = ui.time))) * 1.4); veil(a);
        ctx.textAlign = "center"; ctx.globalAlpha = Math.min(1, a * 1.8); ctx.fillStyle = "#ff6b7d"; ctx.font = F(900, u * 2.4); ctx.fillText("CORE LOST", W / 2, H * 0.3);
        ctx.fillStyle = "#fff"; ctx.font = F(900, u * 3.6); ctx.fillText(String(s.score), W / 2, H * 0.3 + u * 4);
        if (ui.newBest) { ctx.fillStyle = COL.core; ctx.font = F(800, u * 1); ctx.fillText("★ NEW BEST ★", W / 2, H * 0.3 + u * 5.6); } else { ctx.fillStyle = "rgba(220,230,255,.7)"; ctx.font = F(700, u * 0.9); ctx.fillText("best " + ui.best, W / 2, H * 0.3 + u * 5.6); }
        ctx.fillStyle = "rgba(220,230,255,.8)"; ctx.font = F(600, u * 0.85); ctx.fillText(`wave ${s.wave}  ·  ${s.ev.kills} destroyed  ·  ${Math.round(s.t / 60)} s`, W / 2, H * 0.3 + u * 7);
        if (performance.now() > ui.overAt) { const k = 0.6 + 0.4 * Math.sin(ui.time * 3.2); ctx.globalAlpha = k; ctx.fillStyle = "#fff"; ctx.font = F(800, u * 1.1); ctx.fillText("TAP TO RETRY", W / 2, H * 0.3 + u * 9.4); }
        ctx.globalAlpha = 1;
      }
      if (ui.mode !== "over") ui.overShown = 0;
    },
  };
  root.Shell.boot(G);
})(window);
