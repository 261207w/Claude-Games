// Shared browser shell v3: ONE input signal, fixed-timestep loop, contain-fit canvas, pause/mute, hit-stop, safe-area HUD.
// A game supplies: LW, LH, bg, init(seed), step(state, held), isOver, score, draw(ctx,s,ui,alpha) [logical coords],
//                  drawHUD(ctx,s,ui) [screen px], optional: attract, onStart, onOver, onAnyPress, onFrame
(function (root) {
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { return null; } }
  function boot(G) {
    const cv = document.getElementById("c"), ctx = cv.getContext("2d");
    const q = new URLSearchParams(location.search), LOG = q.has("log");
    const ui = { mode: "title", gameMode: "classic", t: 0, overAt: 0, best: +(store(G.key + ".best") || 0), scale: 1, ox: 0, oy: 0, dpr: 1, w: 0, h: 0, freeze: 0, time: 0, held: false,
                 muted: store(G.key + ".muted") === "1" || q.has("mute"), inset: { t: 0, r: 0, b: 0, l: 0 }, first: !store(G.key + ".seen"), newBest: false, runs: 0, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches };
    ui.cv = cv; // the canvas element, so the view can apply colourway filters
    root.__lab = { heldLog: [], ui, get state() { return state; } };

    // ---------- input: everything collapses to one boolean ----------
    const SCREENS = new Set(["title", "menu", "shop", "replays", "settings", "stats", "codex", "bots", "watch", "log", "missions"]); ui.SCREENS = SCREENS;
    const keys = new Set(), pointers = new Set(), ptrPos = new Map(); let latch = false, latch2 = false;
    const isHeld = () => keys.size > 0 || pointers.size > 0;
    // two-player input: every key or touch belongs to one player. Split keyboard: left half of the keyboard is player 1, the rest player 2. Keyboard + mouse: keys are player 1, the mouse is player 2. Touch: top half (or left half) is player 1. Against an AI everything is player 1.
    const LEFTK = new Set("Backquote Digit1 Digit2 Digit3 Digit4 Digit5 KeyQ KeyW KeyE KeyR KeyT KeyA KeyS KeyD KeyF KeyG KeyZ KeyX KeyC KeyV KeyB ShiftLeft CapsLock Space".split(" "));
    const keySide = (c) => { const m = ui.mp; return !m || m.ai || m.ctrl === "mk" ? 0 : LEFTK.has(c) ? 0 : 1; };
    const ptrSide = (p) => { const m = ui.mp; if (!m || m.ai) return 0; if (m.ctrl === "mk" && p.type === "mouse") return 1; return (ui.h >= ui.w ? p.y < ui.h / 2 : p.x < ui.w / 2) ? 0 : 1; };
    const heldPair = () => { if (!ui.mp) return [isHeld(), false]; let a = false, b = false; for (const c of keys) { if (keySide(c)) b = true; else a = true; } for (const p of ptrPos.values()) { if (ptrSide(p)) b = true; else a = true; } return [a, b]; };
    const IGNORE = new Set(["Tab", "F5", "F11", "F12", "MetaLeft", "MetaRight", "ControlLeft", "ControlRight", "AltLeft", "AltRight"]);
    addEventListener("keydown", (e) => {
      if (IGNORE.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); if (e.repeat) return;
      if (G.onGesture) G.onGesture(ui);
      if (e.code === "KeyS" && G.onShop && ui.mode !== "play") { openShop(); return; }
      if (e.code === "KeyQ" && ui.mode !== "play" && ui.mode !== "menu" && ui.mode !== "title") { toMenu(); return; }
      if (G.onKey && G.onKey(e.code, ui)) return;
      if (e.code === "KeyP" || e.code === "Escape") { if (ui.mode === "shop") openShop(); else if (SCREENS.has(ui.mode)) { if (ui.mode !== "menu" && ui.mode !== "title") toMenu(); } else togglePause(); return; }
      if (e.code === "KeyM") { setMuted(!ui.muted); return; }
      ui.lastPtr = null; keys.add(e.code); if (keySide(e.code)) latch2 = true; else latch = true; if (ui.inp) ui.inp.key++; onPress();
    });
    addEventListener("keyup", (e) => { keys.delete(e.code); });
    const lp = (e) => { const r = cv.getBoundingClientRect(); ui.lastPtr = { x: e.clientX - r.left, y: e.clientY - r.top, id: e.pointerId, type: e.pointerType }; if (pointers.has(e.pointerId)) ptrPos.set(e.pointerId, ui.lastPtr); };
    addEventListener("wheel", (e) => { if (G.onWheel) G.onWheel(e.deltaY, ui); }, { passive: true });
    cv.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || pointers.has(e.pointerId)) { lp(e); if (G.onPointerMove) G.onPointerMove(ui); } });
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); pointers.add(e.pointerId); lp(e); ptrPos.set(e.pointerId, ui.lastPtr); if (ptrSide(ui.lastPtr)) latch2 = true; else latch = true; if (ui.inp) ui.inp[e.pointerType === "touch" ? "touch" : "mouse"]++; try { cv.setPointerCapture(e.pointerId); } catch (_) {} onPress(); });
    const up = (e) => { pointers.delete(e.pointerId); ptrPos.delete(e.pointerId); if (G.onGesture) G.onGesture(ui); }; // iOS only unlocks audio on release
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("lostpointercapture", up);
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    addEventListener("blur", () => { keys.clear(); pointers.clear(); ptrPos.clear(); if (ui.mode === "play") pause(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden && ui.mode === "play") pause(); });

    // ---------- small settings buttons (not gameplay input) ----------
    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;right:0;bottom:0;display:flex;gap:10px;padding:12px max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) 12px;z-index:5;pointer-events:none"; ui.badge = /netlify\.app$/.test(location.hostname) ? 54 : 0; if (ui.badge) bar.style.bottom = ui.badge + "px"; // the host puts a "Powered by" badge bottom-right: keep our buttons above it
    const mk = (label, fn) => { const b = document.createElement("button"); b.tabIndex = -1; b.setAttribute("aria-label", label);
      b.style.cssText = "pointer-events:auto;width:60px;height:60px;border-radius:16px;border:1px solid rgba(255,255,255,.18);background:rgba(10,14,28,.55);color:#dfe6ff;font:600 26px system-ui;backdrop-filter:blur(6px);touch-action:manipulation;cursor:pointer";
      b.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); }); b.addEventListener("click", (e) => { fn(); b.blur(); e.stopPropagation(); }); bar.appendChild(b); return b; };
    const bMenu = mk("Menu", () => toMenu()), bShop = null, bPause = mk("Pause", () => { if (ui.mode === "shop") openShop(); else if (!SCREENS.has(ui.mode)) togglePause(); }), bMute = mk("Sound", () => setMuted(!ui.muted));
    document.body.appendChild(bar);
    // where the corner buttons are, so screens can lay out around them
    function measureBar() { let r = null; for (const b of bar.children) if (b.style.display !== "none") { const q = b.getBoundingClientRect(); r = r ? { x: Math.min(r.x, q.left), y: Math.min(r.y, q.top), r: Math.max(r.r, q.right), b: Math.max(r.b, q.bottom) } : { x: q.left, y: q.top, r: q.right, b: q.bottom }; } ui.bar = r; }
    function syncButtons() { requestAnimationFrame(measureBar); bMenu.style.display = ["menu", "title", "play", "shop", "settings", "stats", "log", "codex", "replays", "bots", "missions"].includes(ui.mode) ? "none" : ""; bPause.style.display = ui.mode === "play" || ui.mode === "paused" ? "" : "none"; if (bShop) { bShop.textContent = "\u{1F6CD}"; bShop.style.opacity = ui.mode === "menu" || ui.mode === "over" || ui.mode === "shop" ? 1 : 0.35; } bMenu.textContent = "\u2630"; bMenu.style.opacity = ui.mode === "menu" || ui.mode === "title" ? 0.2 : ui.mode === "play" ? 0.35 : 1; bPause.textContent = ui.mode === "paused" ? "▶" : "❚❚"; bMute.textContent = ui.muted ? "\u{1F507}" : "\u{1F50A}"; bPause.style.opacity = ui.mode === "play" || ui.mode === "paused" ? 1 : 0.35; }
    function openShop() {
      if (ui.mode === "menu" || ui.mode === "over") { ui.prev = ui.mode; ui.mode = "shop"; if (G.onShop) G.onShop(ui, true); }
      else if (ui.mode === "shop") { ui.mode = ui.prev || "menu"; if (G.onShop) G.onShop(ui, false); if (ui.mode === "over") ui.overAt = performance.now() + 400; }
      syncButtons();
    }
    ui.toggleShop = () => { latch = false; openShop(); };
    function toMenu() { if (ui.mode === "shop" && G.onShop) G.onShop(ui, false); if (ui.mode === "play") return; ui.mode = "menu"; ui.menuAt = performance.now(); latch = false; if (G.onMenu) G.onMenu(ui); if (state && (state.mp || state.coop)) { ui.mp = null; ui.log2 = null; state = G.init(seedCounter++, {}); } syncButtons(); }
    ui.toMenu = () => { toMenu(); }; ui.go = (m) => { ui.mode = m; latch = false; if (G.onScreen) G.onScreen(ui, m); syncButtons(); }; ui.startGame = (gm) => { ui.gameMode = gm; latch = false; start(); }; ui.openShop = (tab) => { ui.shopTab = tab; if (ui.mode === "menu" || ui.mode === "over") openShop(); };
    function setMuted(m) { ui.muted = m; store(G.key + ".muted", m ? "1" : "0"); if (G.onMute) G.onMute(ui); syncButtons(); }

    let state = G.init(1, {});
    let seedCounter = (Date.now() & 0xffff) | 1; if (q.has("seed")) seedCounter = +q.get("seed") | 0;
    function start() { const daily = ui.gameMode === "daily" && ui.dailySeed; state = G.init(daily ? ui.dailySeed : seedCounter++, { zen: ui.gameMode === "zen", start: daily ? 1 : ui.startWave || 1, mp: ui.mp || null, daily: !!daily }); ui.log2 = ui.mp ? [] : null; latch2 = false; state.fxOn = true; ui.mode = "play"; ui.t = 0; ui.freeze = 0; ui.newBest = false; ui.runs++; ui.log = []; ui.inp = { key: 0, touch: 0, mouse: 0 }; ui.runId = "r" + Date.now(); if (G.onStart) G.onStart(state, ui); syncButtons(); }
    function pause() { if (ui.mode === "play") { ui.mode = "paused"; if (G.onPause) G.onPause(ui); syncButtons(); } }
    function resume() { if (ui.mode === "paused") { ui.mode = "play"; if (G.onResume) G.onResume(ui); syncButtons(); } }
    function togglePause() { if (ui.mode === "play") pause(); else resume(); }
    function onPress() {
      if (G.onAnyPress && G.onAnyPress(state, ui) === true) return;
      if (SCREENS.has(ui.mode)) return;
      if (false) start(); else if (ui.mode === "paused") resume(); else if (ui.mode === "over" && performance.now() > ui.overAt) start();
    }

    // ---------- layout ----------
    const probe = document.createElement("div"); probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; document.body.appendChild(probe);
    function resize() {
      requestAnimationFrame(measureBar);
      const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px";
      ui.dpr = dpr; ui.w = w; ui.h = h; ui.scale = Math.min(w / G.LW, h / G.LH); ui.ox = (w - G.LW * ui.scale) / 2; ui.oy = (h - G.LH * ui.scale) / 2;
      const cs = getComputedStyle(probe); ui.inset = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    }
    addEventListener("resize", resize); addEventListener("orientationchange", () => setTimeout(resize, 100)); resize(); syncButtons();

    // ---------- loop ----------
    const DT = 1000 / 60; let acc = 0, last = performance.now();
    function frame(now) {
      try { frameBody(now); } catch (e) { try { console.error(e); for (let i = 0; i < 16; i++) ctx.restore(); } catch (_) {} }
      requestAnimationFrame(frame);
    }
    function frameBody(now) {
      const dtms = Math.min(100, now - last); acc += dtms; last = now; ui.time += dtms / 1000; let n = 0;
      ui.held = ui.mp && ui.mode === "play" ? false : isHeld();
      if (ui.mode !== "paused") while (acc >= DT && n < 6) {
        acc -= DT; n++;
        if (ui.mode === "play") {
          if (ui.freeze > 0) { ui.freeze--; continue; }
          let held = ui.held || latch, held2 = false; latch = false;
          if (ui.mp) { const hp = heldPair(); held = hp[0] || held; ui.mp.h1 = held; held2 = hp[1] || latch2; latch2 = false; if (ui.mp.ai && G.mpAI) held2 = !!G.mpAI(state, ui); }
          if (LOG) root.__lab.heldLog.push(held ? 1 : 0);
          if (ui.log) ui.log.push(held ? 1 : 0);
          if (ui.log2) ui.log2.push(held2 ? 1 : 0);
          G.step(state, held, held2); ui.t++;
          if (G.isOver(state)) {
            ui.mode = "over"; ui.overAt = performance.now() + 700;
            const sc = G.score(state); if (sc > ui.best) { ui.best = sc; ui.newBest = true; store(G.key + ".best", String(sc)); }
            store(G.key + ".seen", "1"); ui.first = false; syncButtons(); if (G.onOver) G.onOver(state, ui);
          }
        } else if ((ui.mode === "menu" || ui.mode === "title" || ui.mode === "replays" || ui.mode === "settings" || ui.mode === "stats") && G.attract) G.attract(state, ui);
      } else acc = 0;
      if (G.onFrame) G.onFrame(state, ui, dtms / 1000);
      ctx.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
      ctx.fillStyle = G.bg; ctx.fillRect(0, 0, ui.w, ui.h);
      ctx.save(); ctx.translate(ui.ox, ui.oy); ctx.scale(ui.scale, ui.scale);
      G.draw(ctx, state, ui, acc / DT);
      ctx.restore();
      if (G.drawHUD) G.drawHUD(ctx, state, ui);
    }
    requestAnimationFrame(frame);
  }
  // Safari < 16 has no roundRect: simple fallback so drawing never throws
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.max(0, Math.min(typeof r === "number" ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2)); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this; };
  // ask the browser to keep our saves (Safari can otherwise clear site data after a week without a visit)
  try { if (typeof navigator !== "undefined" && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (_) {}
  root.Shell = { boot, store };
})(typeof window !== "undefined" ? window : globalThis);
