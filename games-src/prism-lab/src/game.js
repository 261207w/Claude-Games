(() => {
  const VERSION = "0.2.0";
  const D = Math.PI / 180;
  const $ = id => document.getElementById(id);
  document.querySelectorAll(".v").forEach(e => (e.textContent = "v" + VERSION));

  // ---------- Saved settings/progress ----------
  const KEY = "prismlab.v1";
  let save = { done: [], sound: true, angles: true, last: 0, dev: false, sandbox: null };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

  // ---------- Hub link (falls back to the live site when opened outside it) ----------
  if (!/netlify\.app$|^localhost$|^127\./.test(location.hostname)) {
    document.querySelectorAll("[data-hub]").forEach(a => { a.href = "https://exo-core-tidal.netlify.app/"; a.target = "_blank"; a.rel = "noopener"; });
  }

  // ---------- Sound ----------
  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (ac && ac.state === "suspended") ac.resume();
  }
  function tone(freq, t0 = 0, dur = 0.35, vol = 0.12, type = "sine") {
    if (!save.sound || !ac) return;
    const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const NOTE = { 1: 523.3, 2: 659.3, 4: 784, 3: 587.3, 5: 698.5, 6: 880, 7: 1046.5 };
  window.addEventListener("pointerdown", audio, { capture: true });
  window.addEventListener("keydown", audio, { capture: true });

  // ---------- Screens ----------
  function show(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id));
    screen = id;
    if (id === "game") layout();
    if (id === "title") drawTitleArt();
  }
  let screen = "title";
  function overlay(id, on) {
    $(id).classList.toggle("on", on);
    if (on) { const b = $(id).querySelector("button.primary"); b && b.focus(); }
  }
  const anyOverlay = () => ["ovNote", "ovWin", "ovSet", "ovAdd"].find(id => $(id).classList.contains("on"));

  // ---------- Level state ----------
  let sandbox = false, L = null, lvIdx = 0, pieces = [], sel = -1, charge = [], wasOk = [], won = false, res = null, dirty = true, touched = false;
  function loadLevel(i) {
    sandbox = false; setModeUI();
    lvIdx = Math.max(0, Math.min(PL_LEVELS.length - 1, i));
    save.last = lvIdx; store();
    const raw = PL_LEVELS[lvIdx];
    L = { ...raw, sources: raw.sources.map(s => ({ ...s, a: s.a * D })), walls: raw.walls || [] };
    pieces = raw.pieces.map(p => ({ ...p, a: p.a * D }));
    sel = pieces.findIndex(p => !p.fixed);
    charge = L.targets.map(() => 0); wasOk = L.targets.map(() => false);
    won = false; dirty = true; touched = false;
    $("lvTitle").innerHTML = `<small>${lvIdx + 1}/${PL_LEVELS.length}</small>${raw.name}`;
    $("noteTitle").textContent = `${lvIdx + 1}. ${raw.name}`;
    $("noteText").textContent = raw.note;
    setHint(lvIdx === 0 ? "Drag the mirror · drag its ● handle to turn it" : "");
    updSel();
    show("game");
    overlay("ovNote", true);
  }
  // ---------- Sandbox (dev mode) ----------
  function setModeUI() {
    $("gAdd").hidden = $("gDel").hidden = !sandbox;
    $("gInfo").hidden = $("gReset").hidden = sandbox;
  }
  function loadSandbox() {
    sandbox = true; setModeUI();
    L = { name: "Sandbox", sources: [], walls: [], targets: [] };
    pieces = Array.isArray(save.sandbox) && save.sandbox.length ? save.sandbox.map(p => ({ ...p })) : [
      { type: "source", color: "W", x: 90, y: 350, a: 0 },
      { type: "prism", x: 400, y: 350, a: 0 },
      { type: "mirror", x: 620, y: 560, a: 0.6 },
      { type: "target", need: "R", x: 880, y: 600, a: 0 },
    ];
    sel = 0; charge = []; wasOk = []; won = false; dirty = true; touched = true;
    $("lvTitle").innerHTML = "<small>Dev</small>Sandbox";
    setHint("Tap ＋ to add pieces · ✕ deletes the selected one");
    setTimeout(() => sandbox && setHint(""), 4000);
    updSel(); show("game");
  }
  function saveSandbox() { if (sandbox) { save.sandbox = pieces.map(p => ({ ...p })); store(); } }
  const ADD = [
    ["Optics"], ["Prism", { type: "prism" }, "#cfe6ff"], ["Mirror", { type: "mirror" }, "#e9eeff"],
    ["Filters"], ...["R", "G", "B", "Y", "M", "C"].map(c => [PL.MASK_NAME[PL.MASK[c]] + " filter", { type: "filter", color: c }, c]),
    ["Lights"], ...["W", "R", "G", "B"].map(c => [PL.MASK_NAME[PL.MASK[c]] + " light", { type: "source", color: c }, c]),
    ["Targets"], ...["R", "G", "B", "Y", "M", "C", "W"].map(c => [PL.MASK_NAME[PL.MASK[c]] + " dot", { type: "target", need: c }, c]),
  ];
  (() => {
    const g = $("addGrid");
    ADD.forEach(([label, def, col]) => {
      if (!def) { const h = document.createElement("h4"); h.textContent = label; g.appendChild(h); return; }
      const b = document.createElement("button");
      const c = col.length === 1 ? `rgb(${PL.MASK_RGB[PL.MASK[col]].join(",")})` : col;
      b.innerHTML = `<span class="sw" style="background:${c};color:${c}"></span>${label}`;
      b.onclick = () => addPiece(def);
      g.appendChild(b);
    });
  })();
  function addPiece(def) {
    const p = { ...def, x: 500, y: 350, a: 0 };
    outer: for (let r = 0; r < 520; r += 30) {
      for (let k = 0; k < Math.max(1, r / 10); k++) {
        const a = k / Math.max(1, r / 10) * Math.PI * 2, x = 500 + Math.cos(a) * r, y = 350 + Math.sin(a) * r * 0.7;
        if (PL.validPos(L, pieces, -1, x, y)) { p.x = x; p.y = y; break outer; }
      }
    }
    pieces.push(p); sel = pieces.length - 1; dirty = true; updSel(); saveSandbox();
    overlay("ovAdd", false);
  }
  function deleteSel() {
    if (!sandbox || !pieces[sel]) return;
    pieces.splice(sel, 1); sel = Math.min(sel, pieces.length - 1); dirty = true; updSel(); saveSandbox();
  }
  $("gAdd").onclick = () => overlay("ovAdd", true);
  $("gDel").onclick = deleteSel;
  $("addClose").onclick = () => overlay("ovAdd", false);
  $("addClear").onclick = () => { pieces = []; sel = -1; dirty = true; updSel(); saveSandbox(); overlay("ovAdd", false); };
  $("bSandbox").onclick = loadSandbox;
  $("bSandbox").hidden = !save.dev;

  function setHint(t) { const h = $("hint"); h.textContent = t; h.style.opacity = t ? 1 : 0; }
  const NAMES = { prism: "Prism", mirror: "Mirror", filter: "Filter", source: "Light", target: "Target" };
  function updSel() {
    const p = pieces[sel];
    let t = "";
    if (p) t = (p.type === "filter" || p.type === "source" ? PL.MASK_NAME[PL.MASK[p.color]] + " " + NAMES[p.type].toLowerCase()
      : p.type === "target" ? PL.MASK_NAME[PL.MASK[p.need]] + " target" : NAMES[p.type]) + (p.pinned ? " (turn only)" : "");
    $("selName").textContent = t;
    ["rL5", "rL1", "rR1", "rR5"].forEach(id => ($(id).disabled = !p));
  }
  const movable = () => pieces.map((p, i) => (p.fixed ? -1 : i)).filter(i => i >= 0);
  function nextPiece(dir = 1) {
    const m = movable(); if (!m.length) return;
    const k = m.indexOf(sel);
    sel = m[(k + dir + m.length) % m.length]; updSel();
  }
  function rotate(deg) {
    const p = pieces[sel]; if (!p || p.fixed) return;
    p.a = Math.round((p.a / D + deg) * 10) / 10 * D; dirty = true; touch(); saveSandbox();
  }
  function moveBy(dx, dy) {
    const p = pieces[sel]; if (!p || p.fixed || p.pinned) return;
    tryMove(sel, p.x + dx, p.y + dy); touch(); saveSandbox();
  }
  function tryMove(i, x, y) {
    const p = pieces[i];
    if (PL.validPos(L, pieces, i, x, y)) { p.x = x; p.y = y; }
    else if (PL.validPos(L, pieces, i, x, p.y)) p.x = x;
    else if (PL.validPos(L, pieces, i, p.x, y)) p.y = y;
    dirty = true;
  }
  function touch() { if (!touched) { touched = true; setHint(""); } }

  // ---------- Layout / view transform ----------
  const cv = $("cv"), ctx = cv.getContext("2d");
  let dpr = 1, sc = 1, ox = 0, oy = 0, rot = false, cw = 0, ch = 0;
  function layout() {
    const r = $("stage").getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cw = r.width; ch = r.height;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    rot = ch > cw * 1.1; // portrait: turn the board sideways to use the space
    const ew = rot ? PL.H : PL.W, eh = rot ? PL.W : PL.H;
    sc = Math.min(cw / ew, ch / eh) * 0.98;
    ox = (cw - ew * sc) / 2; oy = (ch - eh * sc) / 2;
  }
  function toWorld(sx, sy) {
    if (!rot) return [(sx - ox) / sc, (sy - oy) / sc];
    return [(sy - oy) / sc, PL.H - (sx - ox) / sc];
  }
  function screenDelta(dx, dy) { return rot ? [dy, -dx] : [dx, dy]; } // screen-direction -> world-direction
  window.addEventListener("resize", () => { if (screen === "game") layout(); if (screen === "title") drawTitleArt(); });
  if (window.ResizeObserver) new ResizeObserver(() => screen === "game" && layout()).observe($("stage"));

  // ---------- Pointer input ----------
  let drag = null;
  const HANDLE_D = 82;
  function handlePos(p) { return [p.x + Math.cos(p.a) * HANDLE_D, p.y + Math.sin(p.a) * HANDLE_D]; }
  cv.addEventListener("pointerdown", ev => {
    if (won) return;
    const r = cv.getBoundingClientRect();
    const [wx, wy] = toWorld(ev.clientX - r.left, ev.clientY - r.top);
    const p = pieces[sel];
    const tol = px => Math.max(px / sc, 0);
    if (p && !p.fixed && p.type !== "target") {
      const [hx, hy] = handlePos(p);
      if (Math.hypot(wx - hx, wy - hy) < Math.max(26, tol(26))) {
        drag = { mode: "rot", id: ev.pointerId };
        cv.setPointerCapture(ev.pointerId); touch(); ev.preventDefault(); return;
      }
    }
    let best = -1, bd = Math.max(58, tol(30));
    pieces.forEach((q, i) => {
      if (q.fixed) return;
      const d = Math.hypot(wx - q.x, wy - q.y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) {
      sel = best; updSel();
      const q = pieces[best];
      drag = q.pinned ? null : { mode: "move", id: ev.pointerId, dx: q.x - wx, dy: q.y - wy };
      if (drag) cv.setPointerCapture(ev.pointerId);
      touch(); ev.preventDefault();
    }
  });
  cv.addEventListener("pointermove", ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const r = cv.getBoundingClientRect();
    const [wx, wy] = toWorld(ev.clientX - r.left, ev.clientY - r.top);
    const p = pieces[sel];
    if (drag.mode === "move") tryMove(sel, wx + drag.dx, wy + drag.dy);
    else { p.a = Math.round(Math.atan2(wy - p.y, wx - p.x) / D) * D; dirty = true; }
  });
  const endDrag = ev => { if (drag && ev.pointerId === drag.id) { drag = null; saveSandbox(); } };
  cv.addEventListener("pointerup", endDrag);
  cv.addEventListener("pointercancel", endDrag);
  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("touchmove", e => { if (screen === "game") e.preventDefault(); }, { passive: false });

  // ---------- Buttons ----------
  $("bPlay").onclick = () => {
    const firstUndone = PL_LEVELS.findIndex((_, i) => !save.done.includes(i));
    loadLevel(firstUndone >= 0 ? firstUndone : save.last);
  };
  $("bLevels").onclick = openLevels;
  $("bSettings").onclick = () => openSettings();
  $("lvBack").onclick = () => show("title");
  $("gMenu").onclick = openLevels;
  $("gInfo").onclick = () => overlay("ovNote", true);
  $("gReset").onclick = () => { const keep = lvIdx; loadLevel(keep); overlay("ovNote", false); };
  $("gSet").onclick = () => openSettings();
  $("noteGo").onclick = () => { overlay("ovNote", false); cv.focus && cv.focus(); };
  $("rL5").onclick = () => rotate(-5); $("rL1").onclick = () => rotate(-1);
  $("rR1").onclick = () => rotate(1); $("rR5").onclick = () => rotate(5);
  $("nextP").onclick = () => nextPiece(1);
  $("winLevels").onclick = () => { overlay("ovWin", false); openLevels(); };
  $("winNext").onclick = () => {
    overlay("ovWin", false);
    if (lvIdx < PL_LEVELS.length - 1) loadLevel(lvIdx + 1); else openLevels();
  };
  function openLevels() {
    const g = $("lvGrid"); g.innerHTML = "";
    if (save.dev) {
      const b = document.createElement("button");
      b.innerHTML = "<b>∞</b><small>Sandbox</small>"; b.onclick = loadSandbox; g.appendChild(b);
    }
    PL_LEVELS.forEach((lv, i) => {
      const b = document.createElement("button");
      if (save.done.includes(i)) b.className = "done";
      b.innerHTML = `<b>${i + 1}</b><small>${lv.name}</small>`;
      b.onclick = () => loadLevel(i);
      g.appendChild(b);
    });
    show("levels");
    g.firstChild && g.firstChild.focus();
  }
  function openSettings() { updSettings(); overlay("ovSet", true); }
  function updSettings() {
    $("sSound").textContent = save.sound ? "On" : "Off";
    $("sAngles").textContent = save.angles ? "On" : "Off";
    $("sDev").textContent = save.dev ? "On" : "Off";
    $("bSandbox").hidden = !save.dev;
  }
  $("sSound").onclick = () => { save.sound = !save.sound; store(); updSettings(); };
  $("sAngles").onclick = () => { save.angles = !save.angles; store(); updSettings(); };
  $("sDev").onclick = () => { save.dev = !save.dev; store(); updSettings(); };
  $("sWipe").onclick = () => { save.done = []; save.last = 0; store(); $("sWipe").textContent = "Done"; };
  $("sClose").onclick = () => overlay("ovSet", false);

  // ---------- Keyboard ----------
  window.addEventListener("keydown", ev => {
    const k = ev.key, ov = anyOverlay();
    if (k === "Escape") {
      if (ov === "ovSet") overlay("ovSet", false);
      else if (ov === "ovAdd") overlay("ovAdd", false);
      else if (ov === "ovNote") overlay("ovNote", false);
      else if (ov === "ovWin") { overlay("ovWin", false); openLevels(); }
      else if (screen === "game") openLevels();
      else if (screen === "levels") show("title");
      ev.preventDefault(); return;
    }
    if (ov || screen !== "game" || won) return;
    const onBtn = document.activeElement && /BUTTON|A/.test(document.activeElement.tagName);
    const step = ev.shiftKey ? 2 : 10, rs = ev.shiftKey ? 1 : 5;
    let d = null;
    if (k === "ArrowLeft") d = [-step, 0]; else if (k === "ArrowRight") d = [step, 0];
    else if (k === "ArrowUp") d = [0, -step]; else if (k === "ArrowDown") d = [0, step];
    if (d) { const [wx, wy] = screenDelta(d[0], d[1]); moveBy(wx, wy); ev.preventDefault(); return; }
    const kl = k.toLowerCase();
    if (kl === "q" || k === "[") { rotate(-rs); ev.preventDefault(); }
    else if (kl === "e" || k === "]") { rotate(rs); ev.preventDefault(); }
    else if (kl === "n" || (k === " " && !onBtn)) { nextPiece(ev.shiftKey ? -1 : 1); ev.preventDefault(); }
    else if (kl === "r" && !sandbox) { loadLevel(lvIdx); overlay("ovNote", false); }
    else if (sandbox && (k === "Delete" || k === "Backspace")) { deleteSel(); ev.preventDefault(); }
    else if (sandbox && (k === "+" || kl === "a")) { overlay("ovAdd", true); ev.preventDefault(); }
  });

  // ---------- Drawing ----------
  const rgba = (m, a) => { const c = PL.MASK_RGB[m]; return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const crgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const LETTER = { 1: "R", 2: "G", 4: "B", 3: "Y", 5: "M", 6: "C", 7: "W" };
  const BAND_RGB = {}; PL.BANDS.forEach(b => (BAND_RGB[b.nm] = b.rgb));
  let parts = [];
  function burst(x, y, m) {
    const c = PL.MASK_RGB[m];
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 220;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.5, max: 1.1, c });
    }
  }
  function uprightText(txt, x, y, size, color) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = color; ctx.font = `800 ${size}px -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, 0, 0); ctx.restore();
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawBoard(px, t) {
    const g = ctx.createRadialGradient(PL.W * 0.5, PL.H * 0.45, 50, PL.W * 0.5, PL.H * 0.5, PL.W * 0.7);
    g.addColorStop(0, "#141a3a"); g.addColorStop(0.6, "#0c1026"); g.addColorStop(1, "#070912");
    ctx.fillStyle = g; ctx.fillRect(0, 0, PL.W, PL.H);
    // dotted lab grid
    ctx.fillStyle = "rgba(140,160,255,.16)";
    const ds = Math.max(2.2, 1.6 * px);
    for (let x = 50; x < PL.W; x += 50) for (let y = 50; y < PL.H; y += 50) ctx.fillRect(x - ds / 2, y - ds / 2, ds, ds);
    ctx.strokeStyle = "rgba(140,160,255,.05)"; ctx.lineWidth = 1 * px; ctx.beginPath();
    for (let x = 250; x < PL.W; x += 250) { ctx.moveTo(x, 0); ctx.lineTo(x, PL.H); }
    for (let y = 250; y < PL.H; y += 250) { ctx.moveTo(0, y); ctx.lineTo(PL.W, y); }
    ctx.stroke();
    // frame
    ctx.strokeStyle = "#323a6e"; ctx.lineWidth = 3 * px; rrect(0, 0, PL.W, PL.H, 14); ctx.stroke();
  }
  function drawWall(w) {
    ctx.save();
    const g = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
    g.addColorStop(0, "#272d55"); g.addColorStop(1, "#171b36");
    ctx.fillStyle = g; rrect(w.x, w.y, w.w, w.h, 6); ctx.fill(); ctx.clip();
    ctx.strokeStyle = "rgba(255,210,63,.08)"; ctx.lineWidth = 8;
    ctx.beginPath(); for (let k = -w.h; k < w.w + w.h; k += 26) { ctx.moveTo(w.x + k, w.y); ctx.lineTo(w.x + k - w.h, w.y + w.h); } ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#454d8a"; ctx.lineWidth = 2; rrect(w.x, w.y, w.w, w.h, 6); ctx.stroke();
  }
  function drawTarget(tg, i, t) {
    const need = tg.need, got = tg.got, c = charge[i] || 0, R = PL.TARGET_R;
    const full = c >= 1;
    if (full) { // glow
      const gl = ctx.createRadialGradient(tg.x, tg.y, R * 0.5, tg.x, tg.y, R * 3);
      gl.addColorStop(0, rgba(need, 0.45)); gl.addColorStop(1, rgba(need, 0));
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(tg.x, tg.y, R * 3, 0, 7); ctx.fill();
    }
    // housing
    ctx.beginPath(); ctx.arc(tg.x, tg.y, R + 10, 0, 7);
    const hg = ctx.createLinearGradient(tg.x, tg.y - R, tg.x, tg.y + R);
    hg.addColorStop(0, "#2b3263"); hg.addColorStop(1, "#141832");
    ctx.fillStyle = hg; ctx.fill();
    ctx.beginPath(); ctx.arc(tg.x, tg.y, R, 0, 7); ctx.fillStyle = "#04050b"; ctx.fill();
    if (got && !tg.ok) { ctx.fillStyle = rgba(got, 0.22); ctx.fill(); }
    // segmented ring: 12 ticks, lit as it charges
    const n = 12, spin = full ? t / 900 : 0;
    for (let k = 0; k < n; k++) {
      const a0 = spin + k * (Math.PI * 2 / n) - Math.PI / 2 + 0.06, a1 = a0 + Math.PI * 2 / n - 0.12;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, R + 5, a0, a1);
      ctx.strokeStyle = k < Math.min(1, c) * n ? rgba(need, 1) : rgba(need, 0.28);
      ctx.lineWidth = 4.5; ctx.stroke();
    }
    if (c > 0) {
      const cg = ctx.createRadialGradient(tg.x - R * 0.3, tg.y - R * 0.3, 1, tg.x, tg.y, R);
      cg.addColorStop(0, "#fff"); cg.addColorStop(0.35, rgba(need, 1)); cg.addColorStop(1, rgba(need, 0.6));
      ctx.beginPath(); ctx.arc(tg.x, tg.y, R * 0.92 * Math.min(1, c), 0, 7); ctx.fillStyle = cg; ctx.fill();
    }
    uprightText(LETTER[need], tg.x, tg.y + 1, 19, c >= 0.55 ? "rgba(7,8,15,.85)" : rgba(need, 0.95));
  }
  function drawSource(s, t) {
    const col = PL.MASK[s.color || "W"];
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
    ctx.fillStyle = "rgba(0,0,0,.35)"; rrect(-28, -17, 54, 40, 10); ctx.fill();
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, "#3a4280"); g.addColorStop(0.5, "#252b58"); g.addColorStop(1, "#151935");
    ctx.fillStyle = g; rrect(-30, -20, 52, 40, 10); ctx.fill();
    ctx.strokeStyle = "#6c76c4"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#11142a"; rrect(14, -11, 14, 22, 4); ctx.fill();
    for (let k = 0; k < 3; k++) { ctx.fillStyle = "rgba(160,170,255,.35)"; ctx.fillRect(-22 + k * 9, -12, 4, 24); }
    const pulse = 0.75 + 0.25 * Math.sin(t / 260);
    const ag = ctx.createRadialGradient(26, 0, 1, 26, 0, 16);
    ag.addColorStop(0, "#fff"); ag.addColorStop(0.3, rgba(col, pulse)); ag.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(26, 0, 16, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawPiece(p, i, t) {
    const segs = PL.pieceSegs(p, i);
    if (p.type === "prism") {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(segs[0].ax + 4, segs[0].ay + 6);
      segs.forEach(s => ctx.lineTo(s.bx + 4, s.by + 6)); ctx.closePath();
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(segs[0].ax, segs[0].ay);
      segs.forEach(s => ctx.lineTo(s.bx, s.by)); ctx.closePath();
      const g = ctx.createLinearGradient(p.x - 60, p.y - 60, p.x + 60, p.y + 60);
      g.addColorStop(0, "rgba(200,230,255,.30)"); g.addColorStop(0.5, "rgba(140,180,255,.10)"); g.addColorStop(1, "rgba(220,200,255,.24)");
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      // faint rainbow sheen across the glass
      const sh = ctx.createLinearGradient(p.x - 50, p.y, p.x + 50, p.y);
      ["#ff4d6d", "#ffd23f", "#3dffa0", "#4dc3ff", "#9d6bff"].forEach((c, k) => sh.addColorStop(k / 4, c + "1c"));
      ctx.fillStyle = sh; ctx.fillRect(p.x - 70, p.y - 70, 140, 140);
      ctx.restore();
      ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(225,240,255,.95)"; ctx.lineWidth = 2.5; ctx.stroke();
      // bright highlight on one edge
      const s0 = segs[0];
      ctx.beginPath(); ctx.moveTo(s0.ax + (s0.bx - s0.ax) * 0.15, s0.ay + (s0.by - s0.ay) * 0.15);
      ctx.lineTo(s0.ax + (s0.bx - s0.ax) * 0.7, s0.ay + (s0.by - s0.ay) * 0.7);
      ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.stroke();
      ctx.restore();
    } else if (p.type === "mirror") {
      const s = segs[0];
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      const L = PL.MIRROR_LEN / 2;
      ctx.fillStyle = "rgba(0,0,0,.3)"; rrect(-L + 2, -5, L * 2, 14, 7); ctx.fill();
      ctx.fillStyle = "#2a305e"; rrect(-12, -12, 24, 24, 6); ctx.fill(); // mount
      ctx.strokeStyle = "#5b64aa"; ctx.lineWidth = 2; ctx.stroke();
      const g = ctx.createLinearGradient(-L, 0, L, 0);
      g.addColorStop(0, "#9aa3c8"); g.addColorStop(0.3, "#ffffff"); g.addColorStop(0.55, "#b9c2ea"); g.addColorStop(0.8, "#ffffff"); g.addColorStop(1, "#8b94bd");
      ctx.fillStyle = g; rrect(-L, -4, L * 2, 8, 4); ctx.fill();
      ctx.strokeStyle = "rgba(40,46,90,.9)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
    } else if (p.type === "filter") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      const L = PL.FILTER_LEN / 2, m = PL.MASK[p.color];
      ctx.fillStyle = "rgba(0,0,0,.3)"; rrect(-L + 2, -6, L * 2, 16, 4); ctx.fill();
      const g = ctx.createLinearGradient(0, -7, 0, 7);
      g.addColorStop(0, rgba(m, 0.85)); g.addColorStop(0.5, rgba(m, 0.4)); g.addColorStop(1, rgba(m, 0.8));
      ctx.fillStyle = g; rrect(-L, -7, L * 2, 14, 3); ctx.fill();
      ctx.fillStyle = "#2a305e"; rrect(-L - 6, -9, 10, 18, 3); ctx.fill(); rrect(L - 4, -9, 10, 18, 3); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(-L + 8, -5, L * 2 - 16, 2);
      ctx.restore();
    } else if (p.type === "source") drawSource(p, t);
    if (p.fixed || p.pinned) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fillStyle = p.fixed ? "#7b83b0" : "#ffd23f"; ctx.fill();
      ctx.strokeStyle = "#0b0d1a"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  function drawBeams(px, t) {
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    const flick = 0.92 + 0.08 * Math.sin(t / 90);
    // rainbow bands (visual only): wide soft strokes that blend into a smooth spectrum
    for (const b of res.beams) {
      if (!b.band) continue;
      const c = BAND_RGB[b.band];
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
      ctx.strokeStyle = crgba(c, b.inside ? 0.03 : 0.06); ctx.lineWidth = Math.max(24, 15 * px); ctx.stroke();
      ctx.strokeStyle = crgba(c, b.inside ? 0.08 : 0.2); ctx.lineWidth = Math.max(9, 6 * px); ctx.stroke();
    }
    for (const pass of [0, 1, 2]) {
      for (const b of res.beams) {
        if (b.band) continue;
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
        if (pass === 0) { ctx.strokeStyle = rgba(b.mask, (b.inside ? 0.06 : 0.09) * flick); ctx.lineWidth = Math.max(26, 16 * px); }
        else if (pass === 1) { ctx.strokeStyle = rgba(b.mask, b.inside ? 0.14 : 0.22); ctx.lineWidth = Math.max(9, 6 * px); }
        else { ctx.strokeStyle = b.mask === 7 ? "rgba(255,255,255,.95)" : rgba(b.mask, b.inside ? 0.7 : 0.95); ctx.lineWidth = Math.max(2.6, 2 * px); }
        ctx.stroke();
      }
    }
    // little sparks where beams strike something
    for (const b of res.beams) {
      if (b.band || b.inside) continue;
      const gl = ctx.createRadialGradient(b.x2, b.y2, 0, b.x2, b.y2, 12);
      gl.addColorStop(0, rgba(b.mask, 0.6 * flick)); gl.addColorStop(1, rgba(b.mask, 0));
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(b.x2, b.y2, 12, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  function draw(t, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#06070e"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    if (rot) ctx.transform(0, 1, -1, 0, PL.H, 0);
    const px = 1 / sc;
    drawBoard(px, t);
    for (const w of L.walls) drawWall(w);
    res.targets.forEach((tg, i) => drawTarget(tg, i, t));
    drawBeams(px, t);
    for (const s of L.sources) drawSource(s, t);
    pieces.forEach((p, i) => p.type !== "target" && drawPiece(p, i, t));
    // particles
    if (parts.length) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      parts = parts.filter(q => (q.life -= dt) > 0);
      for (const q of parts) {
        q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94;
        ctx.fillStyle = crgba(q.c, Math.min(1, q.life * 1.5));
        ctx.beginPath(); ctx.arc(q.x, q.y, 3 + q.life * 3, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    // selection + handle
    const p = pieces[sel];
    if (p && !won) {
      ctx.save();
      ctx.setLineDash([8, 8]); ctx.lineDashOffset = -t / 60;
      ctx.beginPath(); ctx.arc(p.x, p.y, 64, 0, 7);
      ctx.strokeStyle = "rgba(143,211,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.setLineDash([]);
      if (!p.fixed && p.type !== "target") {
        const [hx, hy] = handlePos(p);
        ctx.beginPath(); ctx.moveTo(p.x + Math.cos(p.a) * 64, p.y + Math.sin(p.a) * 64); ctx.lineTo(hx, hy);
        ctx.strokeStyle = "rgba(143,211,255,.7)"; ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, Math.max(13, 11 * px), 0, 7);
        ctx.fillStyle = "#8fd3ff"; ctx.fill();
        ctx.strokeStyle = "#07080f"; ctx.lineWidth = 3; ctx.stroke();
        if (save.angles) {
          const deg = ((Math.round(p.a / D * 10) / 10) % 360 + 360) % 360;
          const lx = p.x - Math.cos(p.a) * 92, ly = p.y - Math.sin(p.a) * 92;
          uprightText(deg.toFixed(0) + "°", lx, ly, Math.max(18, 13 * px), "rgba(143,211,255,.9)");
        }
      }
      ctx.restore();
    }
  }

  // ---------- Loop ----------
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (screen === "game" && L) {
      if (dirty || !res) { res = PL.trace(L, pieces, true); dirty = false; }
      while (charge.length < res.targets.length) { charge.push(0); wasOk.push(false); }
      charge.length = wasOk.length = res.targets.length;
      let all = res.targets.length > 0;
      res.targets.forEach((tg, i) => {
        charge[i] = tg.ok ? Math.min(1.2, charge[i] + dt * 1.8) : Math.max(0, charge[i] - dt * 3);
        const full = charge[i] >= 1;
        if (full && !wasOk[i]) { tone(NOTE[tg.need], 0, 0.5, 0.1, "triangle"); burst(tg.x, tg.y, tg.need); }
        wasOk[i] = full;
        if (!full) all = false;
      });
      if (all && !won && !sandbox && !anyOverlay()) {
        won = true; drag = null;
        if (!save.done.includes(lvIdx)) save.done.push(lvIdx);
        store();
        [523.3, 659.3, 784, 1046.5].forEach((f, k) => tone(f, 0.15 + k * 0.09, 0.5, 0.09, "triangle"));
        setTimeout(() => {
          const lastLv = lvIdx === PL_LEVELS.length - 1;
          $("winTitle").textContent = lastLv ? "Beta complete!" : `${PL_LEVELS[lvIdx].name} solved`;
          $("winText").textContent = lastLv ? "That's every level in this beta. More light, and a tilting marble mode, are on the way." :
            `Level ${lvIdx + 1} of ${PL_LEVELS.length} done.`;
          $("winNext").textContent = lastLv ? "Level list" : "Next level";
          overlay("ovWin", true);
        }, 900);
      }
      draw(t, dt);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Title art ----------
  function drawTitleArt() {
    const c = $("titleArt"); if (!c || screen !== "title") return;
    const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5);
    c.width = r.width * d; c.height = r.height * d;
    window.PLArt(c.getContext("2d"), c.width, c.height, false);
  }

  if (/[?&]debug/.test(location.search)) window.PLDebug = { load: loadLevel, pieces: () => pieces, set(i, x, y, a) { Object.assign(pieces[i], { x, y, a: a * D }); dirty = true; } };
  requestAnimationFrame(frame);
  drawTitleArt();
  setTimeout(drawTitleArt, 50);
})();
