(() => {
  const VERSION = "0.9.1";
  const D = Math.PI / 180;
  const $ = id => document.getElementById(id);
  document.querySelectorAll(".v").forEach(e => (e.textContent = "v" + VERSION));

  // ---------- Saved settings/progress ----------
  const KEY = "prismlab.v1";
  let save = { done: [], sound: true, angles: true, last: 0, dev: false, sandbox: null, music: true, stars: {}, gfx: "auto" };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  // Progress is keyed by level name (v0.8 added levels; older saves used list positions)
  const OLD_ORDER = ["Bounce", "Around the wall", "Split the light", "Rainbow", "Filter", "Adding colours", "Half and half", "Magenta", "Newton's trick", "Wider", "Both ways", "Three lasers", "Yellow and blue", "Cyan"];
  if (save.done.some(x => typeof x === "number")) {
    save.done = save.done.map(x => (typeof x === "number" ? OLD_ORDER[x] : x)).filter(Boolean);
    const st = {}; for (const k in save.stars) st[/^\d+$/.test(k) ? OLD_ORDER[+k] : k] = save.stars[k]; save.stars = st;
    if (typeof save.last === "number") save.last = OLD_ORDER[save.last] || "";
  }
  const LID = i => PL_LEVELS[i].name;
  const isDone = i => save.done.includes(LID(i));
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

  // ---------- Graphics quality ----------
  const QUAL = {
    low: { label: "Low", dpr: 1, bands: 0, glow: 1, parts: 8, sparks: false, bloom: false, glass: false, dust: 0 },
    medium: { label: "Medium", dpr: 1.5, bands: 3, glow: 2, parts: 16, sparks: true, bloom: false, glass: true, dust: 18 },
    high: { label: "High", dpr: 2, bands: 1, glow: 3, parts: 26, sparks: true, bloom: false, glass: true, dust: 36 },
    ultra: { label: "Ultra", dpr: 3, bands: 1, glow: 3, parts: 40, sparks: true, bloom: true, glass: true, dust: 60 },
  };
  const QORDER = ["low", "medium", "high", "ultra"];
  const coarse = window.matchMedia && matchMedia("(pointer:coarse)").matches;
  let autoQ = coarse ? "medium" : "high";
  if (!QUAL[save.gfx] && save.gfx !== "auto") save.gfx = "auto";
  const qName = () => (save.gfx === "auto" ? autoQ : save.gfx);
  let Q = QUAL[qName()];
  function applyQ() {
    Q = QUAL[qName()];
    document.body.classList.toggle("noglass", !Q.glass);
    dirty = true;
    if (screen === "game") layout();
    menuResize();
  }
  // Auto mode steps down if the device can't keep up
  let fpsT = 0, fpsN = 0;
  function fpsWatch(dt) {
    if (save.gfx !== "auto" || document.hidden) return;
    fpsT += dt; fpsN++;
    if (fpsT >= 2.5) {
      const fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
      const i = QORDER.indexOf(autoQ);
      if (fps < 40 && i > 0) { autoQ = QORDER[i - 1]; applyQ(); if ($("ovSet").classList.contains("on")) updSettings(); }
    }
  }

  // ---------- Hub link (falls back to the live site when opened outside it) ----------
  if (!/netlify\.app$|^localhost$|^127\./.test(location.hostname)) {
    document.querySelectorAll("[data-hub]").forEach(a => { a.href = "https://exo-core-tidal.netlify.app/"; a.target = "_blank"; a.rel = "noopener"; });
  }

  // ---------- Sound (all synthesised with Web Audio) ----------
  let ac = null, master = null, wet = null, padBus = null, chargeOsc = null, chargeGain = null;
  const litVoices = {};
  function audio() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = 0.9; master.connect(comp);
      // reverb: decaying noise impulse
      const len = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      const conv = ac.createConvolver(); conv.buffer = ir;
      wet = ac.createGain(); wet.gain.value = 0.4; wet.connect(conv); conv.connect(master);
      // ambient lab pad (A major), slowly breathing filter
      padBus = ac.createGain(); padBus.gain.value = 0;
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 650; lp.Q.value = 0.8;
      const lfo = ac.createOscillator(), lfoG = ac.createGain(); lfo.frequency.value = 0.06; lfoG.gain.value = 280;
      lfo.connect(lfoG).connect(lp.frequency); lfo.start();
      padBus.connect(lp); lp.connect(master); lp.connect(wet);
      [110, 164.8, 220, 277.2].forEach((f, i) => [-5, 5].forEach(det => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = i ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = det;
        g.gain.value = i ? 0.045 : 0.09; o.connect(g).connect(padBus); o.start();
      }));
      // charging hum: rises in pitch while a dot fills
      chargeOsc = ac.createOscillator(); chargeOsc.type = "sawtooth"; chargeOsc.frequency.value = 120;
      chargeGain = ac.createGain(); chargeGain.gain.value = 0;
      const clp = ac.createBiquadFilter(); clp.type = "lowpass"; clp.frequency.value = 900;
      chargeOsc.connect(clp).connect(chargeGain).connect(master); chargeOsc.start();
    }
    if (ac.state === "suspended") ac.resume();
    setMusic();
  }
  function setMusic() { if (padBus) padBus.gain.setTargetAtTime(save.music ? 0.2 : 0, ac.currentTime, 0.8); }
  function blip({ f = 440, f2 = 0, dur = 0.12, vol = 0.1, type = "sine", rev = 0.2, at = 0 } = {}) {
    if (!save.sound || !ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    if (rev) { const s = ac.createGain(); s.gain.value = rev; g.connect(s); s.connect(wet); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  function click(f = 2500, vol = 0.05, at = 0) {
    if (!save.sound || !ac) return;
    const t = ac.currentTime + at, n = Math.floor(ac.sampleRate * 0.03), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 6; g.gain.value = vol;
    s.connect(bp).connect(g).connect(master); s.start(t);
  }
  function bell(f, at = 0, vol = 0.08) {
    [[1, 1], [2.76, 0.35], [5.4, 0.15], [8.93, 0.06]].forEach(([m, v]) => blip({ f: f * m, dur: 1.8 / Math.sqrt(m), vol: vol * v, rev: 0.7, at }));
  }
  // dots ring on an A-major pentatonic so everything sounds good together with the pad
  const NOTE = { 1: 659.3, 2: 554.4, 4: 880, 3: 740, 5: 987.8, 6: 1108.7, 7: 1318.5 };
  function setLit(i, f, on) {
    if (!ac || !padBus) return;
    if (on && !litVoices[i]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f / 2; g.gain.value = 0;
      g.gain.setTargetAtTime(0.06, ac.currentTime, 0.6);
      o.connect(g).connect(padBus); o.start(); litVoices[i] = { o, g };
    } else if (!on && litVoices[i]) {
      const v = litVoices[i]; delete litVoices[i];
      v.g.gain.setTargetAtTime(0, ac.currentTime, 0.3); v.o.stop(ac.currentTime + 2);
    }
  }
  function clearLit() { Object.keys(litVoices).forEach(k => setLit(k, 0, false)); }
  const sfx = {
    pick: () => blip({ f: 520, f2: 820, dur: 0.09, vol: 0.06, type: "triangle", rev: 0.1 }),
    drop: () => { blip({ f: 640, f2: 360, dur: 0.11, vol: 0.06, type: "triangle", rev: 0.1 }); click(900, 0.05); },
    tick: deg => click(2200 + (((deg % 90) + 90) % 90) * 12, 0.045),
    ui: () => blip({ f: 1100, dur: 0.05, vol: 0.025, rev: 0 }),
    full: m => bell(NOTE[m]),
    lost: () => blip({ f: 420, f2: 240, dur: 0.18, vol: 0.035, type: "triangle", rev: 0.2 }),
    win: () => { [880, 1108.7, 1318.5, 1760, 2217.5].forEach((f, k) => bell(f, 0.1 + k * 0.11, 0.07)); for (let k = 0; k < 8; k++) blip({ f: 2600 + Math.random() * 1800, dur: 0.25, vol: 0.015, rev: 0.9, at: 0.7 + k * 0.06 }); },
  };
  function setCharge(level) { // 0..1 progress of the fullest dot still filling
    if (!chargeGain) return;
    const on = save.sound && level > 0;
    chargeGain.gain.setTargetAtTime(on ? 0.018 + level * 0.02 : 0, ac.currentTime, 0.05);
    chargeOsc.frequency.setTargetAtTime(110 + level * 330, ac.currentTime, 0.05);
  }
  window.addEventListener("pointerdown", audio, { capture: true });
  window.addEventListener("keydown", audio, { capture: true });
  window.addEventListener("touchend", audio, { capture: true });
  document.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest("button, a.btn")) sfx.ui(); }, true);

  // ---------- Anonymous play data ----------
  // One small record per level attempt (time, actions, outcome, stars). No names or ids: just a random attempt id.
  // Saved to the Claude artifact database when the game runs as a Claude artifact (collection "plays", "plays-dev" in dev mode),
  // and the last 200 are kept on this device (localStorage "prismlab.plays"). Nothing is sent anywhere else.
  const TEL = (() => {
    let cur = null, dbp = null;
    const db = () => {
      if (!dbp) dbp = (window.claude && window.claude.use) ? window.claude.use("db").catch(() => null) : Promise.resolve(null);
      return dbp;
    };
    const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    function begin(i, resumed) {
      end("restart");
      const lv = PL_LEVELS[i];
      cur = { id: rid(), v: VERSION, level: lv.name, n: i + 1, chapter: lv.chapter, par: lv.par || 1, t0: performance.now(),
        acts: 0, moves: 0, turns: 0, places: 0, returns: 0, undos: 0, info: 0, peakLit: 0, input: { touch: 0, mouse: 0, pen: 0, key: 0 } };
      if (resumed) cur.resumed = true;
    }
    function bump(k) { if (cur) cur[k]++; }
    function act(key) { if (!cur) return; cur.acts++; if (/^rot/.test(key || "")) cur.turns++; else if (/^mv/.test(key || "")) cur.moves++; }
    function input(t) { if (cur && cur.input[t] !== undefined) cur.input[t]++; }
    function lit(frac) { if (cur && frac > cur.peakLit) cur.peakLit = Math.round(frac * 100) / 100; }
    function end(outcome, extra) {
      if (!cur) return;
      const r = cur; cur = null;
      r.secs = Math.round((performance.now() - r.t0) / 100) / 10; delete r.t0;
      if (outcome !== "win" && r.secs < 2 && !r.acts) return;
      Object.assign(r, { outcome, used: pieces.filter(q => q.tray && !q.off).length, stars: 0, gfx: save.gfx === "auto" ? "auto-" + autoQ : save.gfx,
        w: innerWidth, h: innerHeight, coarse: matchMedia("(pointer: coarse)").matches, at: new Date().toISOString().slice(0, 16) }, extra || {});
      try { const L = JSON.parse(localStorage.getItem("prismlab.plays") || "[]"); L.push(r); localStorage.setItem("prismlab.plays", JSON.stringify(L.slice(-200))); } catch (e) {}
      db().then(d => d && d.collection(save.dev ? "plays-dev" : "plays").doc(r.id).set(r)).catch(() => {});
    }
    return { begin, bump, act, input, lit, end, open: () => !!cur };
  })();
  window.addEventListener("pointerdown", ev => TEL.input(ev.pointerType || "mouse"), { capture: true });
  window.addEventListener("keydown", () => TEL.input("key"), { capture: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) TEL.end("closed");
    else if (screen === "game" && !sandbox && !won && L && !TEL.open()) TEL.begin(lvIdx, true);
  });

  // iOS: stop taps and double-taps from selecting button text, emoji and labels
  document.addEventListener("selectstart", ev => ev.preventDefault());
  document.addEventListener("dblclick", ev => ev.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", ev => { if (!ev.target.closest || !ev.target.closest("a[href]")) ev.preventDefault(); });
  const clearSel = () => { const s = window.getSelection && window.getSelection(); if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges(); };
  document.addEventListener("touchend", clearSel, { passive: true });
  document.addEventListener("pointerup", clearSel);

  // ---------- Screens ----------
  function show(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id));
    screen = id;
    if (id !== "game") TEL.end("quit");
    if (id === "game") layout();
    $("menuBg").style.display = id === "game" ? "none" : "";
    if (id === "title" || id === "levels") menuResize();
  }
  let screen = "title";
  function overlay(id, on) {
    $(id).classList.toggle("on", on);
    if (on) { const b = $(id).querySelector("button.primary"); b && b.focus(); }
  }
  const anyOverlay = () => ["ovLog", "ovNote", "ovWin", "ovSet", "ovAdd"].find(id => $(id).classList.contains("on"));

  // ---------- Level state ----------
  let relit = false, sandbox = false, L = null, lvIdx = 0, pieces = [], sel = -1, charge = [], wasOk = [], won = false, res = null, dirty = true, touched = false;
  function loadLevel(i) {
    sandbox = false; setModeUI();
    lvIdx = Math.max(0, Math.min(PL_LEVELS.length - 1, i));
    save.last = LID(lvIdx); store();
    const raw = PL_LEVELS[lvIdx];
    L = { ...raw, sources: raw.sources.map(s => ({ ...s, a: s.a * D })), walls: raw.walls || [] };
    pieces = raw.pieces.map(p => ({ ...p, a: p.a * D, off: !!p.tray }));
    sel = pieces.findIndex(p => !p.fixed && !p.off);
    charge = L.targets.map(() => 0); wasOk = L.targets.map(() => false); clearLit(); hist = []; updUndo();
    won = false; dirty = true; touched = false;
    const chp = PL_CHAPTERS[raw.chapter] || { name: "" };
    $("lvTitle").innerHTML = `<small>${chp.name} · ${lvIdx + 1}/${PL_LEVELS.length}</small>${raw.name}`;
    $("noteTitle").textContent = `${lvIdx + 1}. ${raw.name}`;
    $("noteText").textContent = raw.note;
    tutor("start");
    TEL.begin(lvIdx); hintN = 0; stuckNudge = performance.now(); updHintBtn();
    updSel(); renderTray();
    show("game");
    overlay("ovNote", true);
  }
  // ---------- Sandbox (dev mode) ----------
  function setModeUI() {
    $("gAdd").hidden = !sandbox;
    $("gInfo").hidden = $("gReset").hidden = sandbox;
    updSel(); renderTray();
  }
  // ---------- Tray: pieces waiting to be placed ----------
  const ICON = { mirror: "▬", prism: "▲", splitter: "◪", lens: "( )", lensC: ") (", filter: "●", source: "■", target: "◎" };
  const pieceKey = p => p.type + (p.color || "") + (p.concave ? "C" : "");
  function pieceName(p) {
    if (p.type === "filter" || p.type === "source") return PL.MASK_NAME[PL.MASK[p.color]] + " " + NAMES[p.type].toLowerCase();
    if (p.type === "target") return PL.MASK_NAME[PL.MASK[p.need]] + " target";
    if (p.type === "lens") return p.concave ? "Concave lens" : "Convex lens";
    return NAMES[p.type];
  }
  function renderTray() {
    const tr = $("tray");
    const hasTray = !sandbox && pieces.some(p => p.tray);
    tr.hidden = !hasTray;
    if (!hasTray) return;
    tr.innerHTML = "";
    const groups = new Map();
    pieces.forEach((p, i) => { if (p.off) { const k = pieceKey(p); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); } });
    const par = PL_LEVELS[lvIdx] && PL_LEVELS[lvIdx].par;
    if (par) { const pe = document.createElement("span"); pe.className = "par"; pe.textContent = `★★★ = ${par} piece${par > 1 ? "s" : ""}`; tr.appendChild(pe); }
    if (!groups.size) { const s0 = document.createElement("span"); s0.className = "trayEmpty"; s0.textContent = "Tray empty"; tr.appendChild(s0); }
    for (const idx of groups.values()) {
      const p = pieces[idx[0]], b = document.createElement("button");
      b.appendChild(pieceIcon(p));
      b.appendChild(document.createTextNode(pieceName(p)));
      if (idx.length > 1) { const n = document.createElement("b"); n.textContent = "×" + idx.length; b.appendChild(n); }
      b.setAttribute("aria-label", "Place " + pieceName(p));
      b.onclick = () => { if (!b.dataset.carried) placeFromTray(idx[0]); delete b.dataset.carried; };
      trayDrag(b, idx[0]);
      tr.appendChild(b);
    }
  }
  // Small picture of a piece for the tray, drawn with the same code as the board
  function pieceIcon(p) {
    const c = document.createElement("canvas"), d = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = 40 * d;
    const ic = c.getContext("2d"), keep = ctx; ctx = ic;
    const size = 128;
    ic.setTransform(40 * d / size, 0, 0, 40 * d / size, 20 * d, 20 * d);
    const q = { ...p, x: 0, y: 0, a: p.type === "prism" ? 0 : -Math.PI / 4, off: false, fixed: false, pinned: false };
    try { drawPiece(q, 0, 0); } finally { ctx = keep; }
    return c;
  }
  // Drag a piece straight out of the tray onto the board
  function trayDrag(b, i) {
    let st = null;
    b.addEventListener("pointerdown", ev => {
      if (won) return;
      st = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, carry: false };
      try { b.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    b.addEventListener("pointermove", ev => {
      if (!st || ev.pointerId !== st.id) return;
      if (!st.carry) {
        if (Math.hypot(ev.clientX - st.x, ev.clientY - st.y) < 10) return;
        st.carry = true; b.dataset.carried = "1"; b.classList.add("carry");
        snap(); TEL.bump("places"); const p = pieces[i]; p.off = false; [p.x, p.y] = findSpot(i); p.a = 0; sel = i; dirty = true; sfx.pick(); updSel(); tutor("placed");
        st.lift = ev.pointerType === "touch" ? 60 : 0;
      }
      const r = cv.getBoundingClientRect();
      const [wx, wy] = toWorld(ev.clientX - r.left, ev.clientY - r.top - st.lift);
      tryMove(i, wx, wy);
      $("tray").classList.toggle("drop", overTray(ev));
    });
    const end = ev => {
      if (!st || ev.pointerId !== st.id) return;
      const was = st.carry; st = null; b.classList.remove("carry"); $("tray").classList.remove("drop");
      if (!was) return;
      if (overTray(ev)) { pieces[i].off = true; hist.pop(); updUndo(); dirty = true; const m = movable(); sel = m.length ? m[0] : -1; }
      else { sfx.drop(); tutor("moved"); }
      updSel(); renderTray();
    };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
  }
  function findSpot(i) { // somewhere free near the middle, with room around it
    for (const room of [140, 100, 0]) {
      for (let r = 0; r < 520; r += 25) {
        const n = Math.max(1, Math.round(r / 10));
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2, x = 500 + Math.cos(a) * r, y = 350 + Math.sin(a) * r * 0.7;
          if (!PL.validPos(L, pieces, i, x, y)) continue;
          if (room && pieces.some((q, j) => j !== i && !q.off && Math.hypot(q.x - x, q.y - y) < room)) continue;
          return [x, y];
        }
      }
    }
    return [500, 350];
  }
  function placeFromTray(i) {
    const p = pieces[i]; if (!p || !p.off || won) return;
    snap(); TEL.bump("places"); p.off = false; [p.x, p.y] = findSpot(i); p.a = 0;
    sel = i; dirty = true; sfx.pick(); updSel(); renderTray(); tutor("placed");
  }
  function returnSel() {
    const p = pieces[sel]; if (!p || !p.tray || p.off || won) return;
    snap(); TEL.bump("returns"); p.off = true; dirty = true; sfx.drop();
    const m = movable(); sel = m.length ? m[0] : -1; updSel(); renderTray();
  }
  function loadSandbox() {
    TEL.end("quit"); sandbox = true; setModeUI();
    L = { name: "Sandbox", sources: [], walls: [], targets: [] };
    pieces = Array.isArray(save.sandbox) && save.sandbox.length ? save.sandbox.map(p => ({ ...p })) : [
      { type: "source", color: "W", x: 90, y: 350, a: 0 },
      { type: "prism", x: 400, y: 350, a: 0 },
      { type: "mirror", x: 620, y: 560, a: 0.6 },
      { type: "target", need: "R", x: 880, y: 600, a: 0 },
    ];
    sel = 0; charge = []; wasOk = []; won = false; dirty = true; touched = true; clearLit(); hist = []; updUndo();
    $("lvTitle").innerHTML = "<small>Dev</small>Sandbox";
    setHint("Tap ＋ to add pieces · ✕ deletes the selected one");
    setTimeout(() => sandbox && setHint(""), 4000);
    updSel(); show("game");
  }
  function saveSandbox() { if (sandbox) { save.sandbox = pieces.map(p => ({ ...p })); store(); } }
  const ADD = [
    ["Optics"], ["Prism", { type: "prism" }, "#cfe6ff"], ["Mirror", { type: "mirror" }, "#e9eeff"], ["Beam splitter", { type: "splitter" }, "#9fd0ff"],
    ["Convex lens", { type: "lens" }, "#bfe8ff"], ["Concave lens", { type: "lens", concave: true }, "#bfe8ff"],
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
    [p.x, p.y] = findSpot(-1);
    pieces.push(p); sel = pieces.length - 1; dirty = true; updSel(); saveSandbox();
    overlay("ovAdd", false);
  }
  function deleteSel() {
    if (!sandbox || !pieces[sel]) return;
    if (pieces[sel].type === "target") {
      const idx = L.targets.length + pieces.slice(0, sel).filter(q => q.type === "target").length;
      charge.splice(idx, 1); wasOk.splice(idx, 1); clearLit(); relit = true;
    }
    pieces.splice(sel, 1); sel = Math.min(sel, pieces.length - 1); dirty = true; updSel(); saveSandbox();
  }
  $("gAdd").onclick = () => overlay("ovAdd", true);
  $("gDel").onclick = () => (sandbox ? deleteSel() : returnSel());
  $("addClose").onclick = () => overlay("ovAdd", false);
  $("addClear").onclick = () => { pieces = []; sel = -1; dirty = true; updSel(); saveSandbox(); overlay("ovAdd", false); };
  $("bSandbox").onclick = loadSandbox;
  $("bSandbox").hidden = !save.dev;

  // Step-by-step hints on the first levels
  let tut = "";
  function tutor(ev) {
    if (sandbox) return;
    const nm = LID(lvIdx);
    if (nm === "Bounce") {
      if (ev === "start") { tut = "place"; setHint("Tap the mirror in the tray to place it"); }
      else if (ev === "placed" && tut === "place") { tut = "move"; setHint("Drag the mirror into the white beam"); }
      else if (ev === "moved" && tut === "move") { tut = "turn"; setHint("Now drag on empty board to turn it (or slide the strip)"); }
      else if ((ev === "turned" || ev === "jog") && tut === "turn") { tut = ""; setTimeout(() => !tut && setHint(""), 2500); setHint("Aim the light at the white dot"); }
    } else if (nm === "Focus") {
      if (ev === "start") { tut = "lp"; setHint("Tap the lens in the tray to place it"); }
      else if (ev === "placed" && tut === "lp") { tut = "lm"; setHint("Drag it so both beams go through it"); }
      else if (ev === "moved" && tut === "lm") { tut = "lt"; setHint("Edges bend more: slide it until the beams cross on the dot"); setTimeout(() => tut === "lt" && setHint(""), 8000); }
    } else if (nm === "Split the light") {
      if (ev === "start") { tut = "p"; setHint("Turning the prism changes how much each colour bends"); setTimeout(() => tut === "p" && setHint(""), 6000); }
    } else if (ev === "start") { tut = ""; setHint(""); }
  }
  function setHint(t) { const h = $("hint"); h.textContent = t; h.style.opacity = t ? 1 : 0; }
  const NAMES = { prism: "Prism", mirror: "Mirror", filter: "Filter", source: "Light", target: "Target", splitter: "Beam splitter", lens: "Lens" };
  function updSel() {
    const p = pieces[sel];
    $("selName").textContent = p ? pieceName(p) + (p.pinned ? " (turn only)" : "") : "";
    const canDel = sandbox ? !!p : !!(p && p.tray && !p.off);
    $("gDel").hidden = !canDel;
    $("gDel").textContent = sandbox ? "✕" : "↩";
    $("gDel").setAttribute("aria-label", sandbox ? "Delete selected piece" : "Put piece back in the tray");
    ["rL5", "rR5"].forEach(id => ($(id).disabled = !p || p.type === "target")); $("jog").classList.toggle("off", !p || p.type === "target");
  }
  const movable = () => pieces.map((p, i) => (p.fixed || p.off ? -1 : i)).filter(i => i >= 0);
  function nextPiece(dir = 1) {
    const m = movable(); if (!m.length) return;
    const k = m.indexOf(sel);
    sel = m[(k + dir + m.length) % m.length]; updSel();
  }
  // ---------- Undo ----------
  let hist = [], lastSnap = { t: 0, k: "" };
  const state = () => JSON.stringify(pieces.map(p => [p.x, p.y, p.a, !!p.off]));
  function snap(key) { // remember the board before a change; quick repeats of the same action merge into one step
    const now = performance.now();
    if (key && key === lastSnap.k && now - lastSnap.t < 700) { lastSnap.t = now; return; }
    lastSnap = { t: now, k: key || "" };
    TEL.act(key);
    const st = state();
    if (hist[hist.length - 1] !== st) { hist.push(st); if (hist.length > 100) hist.shift(); }
    updUndo();
  }
  function undo() {
    if (!hist.length || won) return;
    TEL.bump("undos");
    const st = JSON.parse(hist.pop());
    if (st.length !== pieces.length) { hist = []; updUndo(); return; }
    st.forEach(([x, y, a, off], i) => Object.assign(pieces[i], { x, y, a, off }));
    if (pieces[sel] && pieces[sel].off) { const m = movable(); sel = m.length ? m[0] : -1; }
    dirty = true; lastSnap = { t: 0, k: "" }; sfx.drop(); updSel(); renderTray(); saveSandbox(); updUndo();
  }
  function updUndo() { $("gUndo").disabled = !hist.length; }
  $("gUndo").onclick = undo;
  function rotate(deg) {
    const p = pieces[sel]; if (!p || p.fixed) return;
    snap("rot" + sel);
    const old = p.a / D, nd = Math.round((old + deg) * 10) / 10;
    p.a = nd * D; dirty = true; touch(); saveSandbox(); sfx.tick(nd);
  }
  function moveBy(dx, dy) {
    const p = pieces[sel]; if (!p || p.fixed || p.pinned) return;
    snap("mv" + sel);
    tryMove(sel, p.x + dx, p.y + dy); touch(); saveSandbox();
  }
  function tryMove(i, x, y) {
    const p = pieces[i];
    if (PL.validPos(L, pieces, i, x, y)) { p.x = x; p.y = y; }
    else if (PL.validPos(L, pieces, i, x, p.y)) p.x = x;
    else if (PL.validPos(L, pieces, i, p.x, y)) p.y = y;
    dirty = true;
  }
  function touch() { if (!touched) { touched = true; if (!tut) setHint(""); } }

  // ---------- Layout / view transform ----------
  const cv = $("cv"), gctx = cv.getContext("2d");
  let ctx = gctx; // drawing helpers draw into ctx; swapped for tray icons and the menu background
  let dpr = 1, sc = 1, ox = 0, oy = 0, rot = false, cw = 0, ch = 0;
  function layout() {
    const r = $("stage").getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, Q.dpr);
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
  window.addEventListener("resize", () => { if (screen === "game") layout(); menuResize(); });
  if (window.ResizeObserver) new ResizeObserver(() => screen === "game" && layout()).observe($("stage"));

  // ---------- Pointer input ----------
  // Touch: a piece lifts above your finger while dragging so you can see it; drag empty space to turn the
  // selected piece; two fingers twist it; the jog strip under the board gives fine turning.
  let drag = null, dragBefore = null;
  const ptrs = new Map();
  const ringR = () => Math.max(84, 50 / sc);   // dial ring radius (world units), at least 50px on screen
  const ringBand = () => Math.max(16, 15 / sc); // half-width of the grabbable ring
  const evWorld = ev => { const r = cv.getBoundingClientRect(); return toWorld(ev.clientX - r.left, ev.clientY - r.top); };
  let lastTick = 0;
  function tickCheck(oldDeg, newDeg) {
    if (Math.floor(oldDeg / 5) !== Math.floor(newDeg / 5)) {
      const now = performance.now();
      if (now - lastTick > 28) { lastTick = now; sfx.tick(newDeg); }
    }
  }
  function setAngle(p, a, magnet) { // snap to 0.5°, and (for free drags) stick to multiples of 15°
    let deg = a / D;
    const m = Math.round(deg / 15) * 15;
    deg = magnet && Math.abs(deg - m) < 1.2 ? m : Math.round(deg * 2) / 2;
    const old = p.a / D; p.a = deg * D; dirty = true; tickCheck(old, deg);
  }
  const turnable = p => p && !p.fixed && p.type !== "target";
  cv.addEventListener("pointerdown", ev => {
    if (won) return;
    ptrs.set(ev.pointerId, evWorld(ev));
    try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    ev.preventDefault();
    if (ptrs.size === 1) dragBefore = state();
    const p = pieces[sel];
    if (ptrs.size === 2 && turnable(p)) { // two-finger twist
      const [a, b] = [...ptrs.values()];
      drag = { mode: "twist", base: Math.atan2(b[1] - a[1], b[0] - a[0]), a0: p.a };
      return;
    }
    if (ptrs.size > 1) return;
    const [wx, wy] = evWorld(ev);
    const tol = px => px / sc;
    if (turnable(p)) { // grabbing the dial ring turns the piece
      const d = Math.hypot(wx - p.x, wy - p.y);
      const onOther = pieces.some((q, i) => i !== sel && !q.off && !q.fixed && Math.hypot(wx - q.x, wy - q.y) < 50);
      if (Math.abs(d - ringR()) < ringBand() * 1.3 && !onOther) {
        drag = { mode: "spin", id: ev.pointerId, start: Math.atan2(wy - p.y, wx - p.x), a0: p.a, sx: wx, sy: wy, live: true, ring: true };
        sfx.pick(); tutor("turned"); return;
      }
    }
    let best = -1, bd = Math.min(ringR() - ringBand() * 1.3, Math.max(58, tol(34)));
    pieces.forEach((q, i) => {
      if (q.fixed || q.off) return;
      const d = Math.hypot(wx - q.x, wy - q.y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) {
      sel = best; updSel();
      const q = pieces[best];
      if (q.pinned) drag = { mode: "spin", id: ev.pointerId, start: Math.atan2(wy - q.y, wx - q.x), a0: q.a, sx: wx, sy: wy, live: false };
      else {
        const l = ev.pointerType === "touch" ? screenDelta(0, -60) : [0, 0];
        drag = { mode: "move", id: ev.pointerId, dx: q.x - wx, dy: q.y - wy, lift: [l[0] / sc, l[1] / sc], moving: false };
      }
      sfx.pick(); return;
    }
    // empty space: turn the selected piece around its centre
    if (turnable(p) && Math.hypot(wx - p.x, wy - p.y) > 45) drag = { mode: "spin", id: ev.pointerId, start: Math.atan2(wy - p.y, wx - p.x), a0: p.a, sx: wx, sy: wy, live: false };
  });
  cv.addEventListener("pointermove", ev => {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.set(ev.pointerId, evWorld(ev));
    const p = pieces[sel];
    if (!drag || !p) return;
    if (drag.mode === "twist") {
      if (ptrs.size < 2) return;
      const [a, b] = [...ptrs.values()];
      setAngle(p, drag.a0 + Math.atan2(b[1] - a[1], b[0] - a[0]) - drag.base, true);
      return;
    }
    if (ev.pointerId !== drag.id) return;
    const [wx, wy] = evWorld(ev);
    if (drag.mode === "move") {
      if (!drag.moving) {
        if (Math.hypot(wx + drag.dx - p.x, wy + drag.dy - p.y) * sc < 6) return;
        drag.moving = true; drag.t0 = performance.now(); tutor("moved");
      }
      const f = Math.min(1, (performance.now() - drag.t0) / 140);
      tryMove(sel, wx + drag.dx + drag.lift[0] * f, wy + drag.dy + drag.lift[1] * f);
      if (pieces[sel].tray && !sandbox) $("tray").classList.toggle("drop", overTray(ev));
    } else if (drag.mode === "rot") setAngle(p, Math.atan2(wy - p.y, wx - p.x), true);
    else if (drag.mode === "spin") {
      if (!drag.live) { // ignore small wobbles so a tap never nudges the angle
        if (Math.hypot(wx - drag.sx, wy - drag.sy) * sc < 8) return;
        drag.live = true; drag.start = Math.atan2(wy - p.y, wx - p.x); drag.a0 = p.a; tutor("turned");
      }
      drag.guide = [wx, wy];
      setAngle(p, drag.a0 + Math.atan2(wy - p.y, wx - p.x) - drag.start, true);
    }
  });
  const overTray = ev => { const tr = $("tray"); if (tr.hidden) return false; const r = tr.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; };
  const endDrag = ev => {
    ptrs.delete(ev.pointerId);
    $("tray").classList.remove("drop");
    if (!drag) return;
    if (drag.mode === "move" && drag.moving && drag.id === ev.pointerId && !sandbox && pieces[sel] && pieces[sel].tray && overTray(ev)) {
      if (dragBefore) { hist.push(dragBefore); updUndo(); }
      pieces[sel].off = true; dirty = true; sfx.drop();
      const m = movable(); sel = m.length ? m[0] : -1; updSel(); renderTray();
      dragBefore = null; drag = null; return;
    }
    if (drag.mode === "twist" || drag.id === ev.pointerId) {
      if ((drag.mode === "move" && drag.moving) || (drag.mode === "spin" && drag.live) || drag.mode === "rot" || drag.mode === "twist") sfx.drop();
      if (dragBefore && dragBefore !== state()) { hist.push(dragBefore); if (hist.length > 100) hist.shift(); lastSnap = { t: 0, k: "" }; updUndo(); }
      dragBefore = null; drag = null; saveSandbox();
    }
  };
  cv.addEventListener("pointerup", endDrag);
  cv.addEventListener("pointercancel", endDrag);
  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("touchmove", e => { if (screen === "game") e.preventDefault(); }, { passive: false });

  // Jog strip: slide along it to turn the selected piece finely (5px = 1°)
  const jog = $("jog");
  let jg = null;
  jog.addEventListener("pointerdown", ev => {
    const p = pieces[sel]; if (!turnable(p)) return;
    jog.setPointerCapture(ev.pointerId); ev.preventDefault(); snap();
    jg = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, a0: p.a / D, vert: jog.clientHeight > jog.clientWidth };
    jog.classList.add("on"); tutor("jog");
  });
  jog.addEventListener("pointermove", ev => {
    if (!jg || ev.pointerId !== jg.id) return;
    const p = pieces[sel]; if (!p) return;
    const d = jg.vert ? jg.y - ev.clientY : ev.clientX - jg.x;
    setAngle(p, (jg.a0 + d / 5) * D, false);
    jog.style.backgroundPosition = (jg.vert ? `0 ${-d}px` : `${d}px 0`);
  });
  const jogEnd = ev => { if (jg && ev.pointerId === jg.id) { jg = null; jog.classList.remove("on"); saveSandbox(); } };
  jog.addEventListener("pointerup", jogEnd);
  jog.addEventListener("pointercancel", jogEnd);

  // ---------- Buttons ----------
  $("bPlay").onclick = () => {
    const firstUndone = PL_LEVELS.findIndex((_, i) => !isDone(i));
    const last = Math.max(0, PL_LEVELS.findIndex(l => l.name === save.last));
    loadLevel(firstUndone >= 0 ? firstUndone : last);
  };
  $("bLevels").onclick = openLevels;
  $("bSettings").onclick = () => openSettings();
  $("lvBack").onclick = () => show("title");
  $("gMenu").onclick = openLevels;
  $("gInfo").onclick = () => { TEL.bump("info"); overlay("ovNote", true); };
  $("gReset").onclick = () => { const keep = lvIdx; loadLevel(keep); overlay("ovNote", false); };
  $("gSet").onclick = () => openSettings();
  $("noteHint").onclick = () => { overlay("ovNote", false); showHint(); };
  $("noteGo").onclick = () => { overlay("ovNote", false); cv.focus && cv.focus(); };
  $("rL5").onclick = () => rotate(-5); $("rR5").onclick = () => rotate(5);
  $("winRetry").onclick = () => { overlay("ovWin", false); loadLevel(lvIdx); overlay("ovNote", false); };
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
    PL_CHAPTERS.forEach((chp, c) => {
      const idx = PL_LEVELS.map((lv, i) => (lv.chapter === c ? i : -1)).filter(i => i >= 0);
      if (!idx.length) return;
      const got = idx.reduce((s, i) => s + (save.stars[LID(i)] || 0), 0);
      const h = document.createElement("div"); h.className = "chap";
      h.innerHTML = `<span class="cn">Chapter ${c + 1}</span><b>${chp.name}</b><span class="cb">${chp.blurb}</span><span class="cs">★ ${got}/${idx.length * 3}</span>`;
      g.appendChild(h);
      idx.forEach(i => {
        const lv = PL_LEVELS[i], b = document.createElement("button");
        if (isDone(i)) b.className = "done";
        const st = save.stars[LID(i)] || 0;
        b.innerHTML = `<b>${i + 1}</b><small>${lv.name}</small><span class="stars">${[1, 2, 3].map(k => `<i class="${k <= st ? "on" : ""}">★</i>`).join("")}</span>`;
        b.setAttribute("aria-label", `Level ${i + 1}, ${lv.name}, ${st} of 3 stars`);
        b.onclick = () => loadLevel(i);
        g.appendChild(b);
      });
    });
    show("levels");
    const nb = g.querySelector("button:not(.done)") || g.querySelector("button");
    if (nb) { nb.focus({ preventScroll: true }); nb.scrollIntoView({ block: "center" }); }
  }
  function openSettings() { updSettings(); overlay("ovSet", true); }
  function updSettings() {
    $("sSound").textContent = save.sound ? "On" : "Off";
    $("sMusic").textContent = save.music ? "On" : "Off";
    $("sAngles").textContent = save.angles ? "On" : "Off";
    $("sDev").textContent = save.dev ? "On" : "Off";
    $("sGfx").textContent = save.gfx === "auto" ? `Auto (${QUAL[autoQ].label})` : QUAL[save.gfx].label;
    $("bSandbox").hidden = !save.dev;
  }
  $("sSound").onclick = () => { save.sound = !save.sound; store(); updSettings(); };
  $("sAngles").onclick = () => { save.angles = !save.angles; store(); updSettings(); };
  $("sMusic").onclick = () => { save.music = !save.music; store(); updSettings(); audio(); };
  $("sGfx").onclick = () => {
    const opts = ["auto", ...QORDER], i = opts.indexOf(save.gfx);
    save.gfx = opts[(i + 1) % opts.length]; store(); applyQ(); updSettings();
  };
  $("sDev").onclick = () => { save.dev = !save.dev; store(); updSettings(); };
  $("sWipe").onclick = () => { save.done = []; save.stars = {}; save.last = ""; store(); $("sWipe").textContent = "Done"; };
  $("sClose").onclick = () => overlay("ovSet", false);

  // ---------- In-game changelog ----------
  const CHANGELOG = /*CHANGELOG*/[];
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<b>$1</b>");
  let logFrom = null;
  function openLog() {
    if (!$("logList").childElementCount) {
      $("logList").innerHTML = CHANGELOG.map(e => {
        const intro = e.items.filter(x => x[0] === "~").map(x => "<p>" + fmt(x.slice(1)) + "</p>").join("");
        const lis = e.items.filter(x => x[0] !== "~").map(x => "<li>" + fmt(x) + "</li>").join("");
        return '<section><h4><span class="tag">v' + esc(e.v) + '</span>' + esc(e.title) + '<span class="dt">' + esc(e.date) + '</span></h4>' + intro + (lis ? "<ul>" + lis + "</ul>" : "") + "</section>";
      }).join("") || "<p>No changelog yet.</p>";
    }
    logFrom = document.activeElement;
    $("logList").scrollTop = 0;
    overlay("ovLog", true);
  }
  function closeLog() { overlay("ovLog", false); logFrom && logFrom.focus && logFrom.focus(); }
  document.querySelectorAll("[data-log]").forEach(b => b.onclick = openLog);
  $("logClose").onclick = closeLog;
  $("ovLog").addEventListener("pointerdown", ev => { if (ev.target.id === "ovLog") closeLog(); });

  // ---------- Keyboard ----------
  window.addEventListener("keydown", ev => {
    const k = ev.key, ov = anyOverlay();
    if (k === "Escape") {
      if (ov === "ovLog") closeLog();
      else if (ov === "ovSet") overlay("ovSet", false);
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
    if (kl === "h") { showHint(); ev.preventDefault(); return; }
    if (kl === "q" || k === "[") { rotate(-rs); ev.preventDefault(); }
    else if (kl === "e" || k === "]") { rotate(rs); ev.preventDefault(); }
    else if (kl === "n" || (k === " " && !onBtn)) { nextPiece(ev.shiftKey ? -1 : 1); ev.preventDefault(); }
    else if (kl === "z" || kl === "u") { undo(); ev.preventDefault(); }
    else if (kl === "r" && !sandbox) { loadLevel(lvIdx); overlay("ovNote", false); }
    else if (k === "Delete" || k === "Backspace") { sandbox ? deleteSel() : returnSel(); ev.preventDefault(); }
    else if (kl === "t" && !sandbox) { const i = pieces.findIndex(q => q.off); if (i >= 0) placeFromTray(i); ev.preventDefault(); }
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
    for (let i = 0; i < Q.parts; i++) {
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
  // ---------- Hints: ghost pieces from the level's stored solution ----------
  let hintN = 0, stuckNudge = 0;
  function ghostList() { const raw = PL_LEVELS[lvIdx]; return sandbox || !raw || !raw.sol ? [] : raw.sol.slice(0, hintN); }
  function showHint() {
    const sol = PL_LEVELS[lvIdx].sol || [];
    if (!sol.length) return;
    hintN = Math.min(sol.length, hintN + 1); TEL.bump("hints"); dirty = true;
    const [i] = sol[hintN - 1];
    setHint(`Hint ${hintN}/${sol.length}: the ghost shows where a ${pieceName(PL_LEVELS[lvIdx].pieces[i]).toLowerCase()} goes`);
    updHintBtn();
  }
  function updHintBtn() {
    const n = (PL_LEVELS[lvIdx] && PL_LEVELS[lvIdx].sol || []).length;
    $("noteHint").hidden = sandbox || !n || hintN >= n;
    $("noteHint").textContent = hintN ? `Show another hint (${hintN}/${n})` : "Show a hint";
  }
  function drawGhosts(t) {
    const gl = ghostList(); if (!gl.length || won) return;
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.14 * Math.sin(t / 300);
    gl.forEach(([i, x, y, a]) => {
      const q = { ...PL_LEVELS[lvIdx].pieces[i], x, y, a: a * D, off: false, tray: false };
      drawPiece(q, 100 + i, t);
      ctx.beginPath(); ctx.arc(x, y, 52, 0, 7); ctx.setLineDash([5, 7]); ctx.strokeStyle = "rgba(255,240,170,.9)"; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    });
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
    } else if (p.type === "splitter") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      const L = PL.SPLIT_LEN / 2;
      ctx.fillStyle = "rgba(0,0,0,.3)"; rrect(-L + 2, -4, L * 2, 12, 4); ctx.fill();
      const g = ctx.createLinearGradient(-L, 0, L, 0);
      g.addColorStop(0, "rgba(170,210,255,.55)"); g.addColorStop(0.5, "rgba(230,245,255,.85)"); g.addColorStop(1, "rgba(170,210,255,.55)");
      ctx.fillStyle = g; rrect(-L, -4, L * 2, 8, 3); ctx.fill();
      ctx.setLineDash([6, 5]); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-L + 4, 0); ctx.lineTo(L - 4, 0); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#2a305e"; rrect(-L - 5, -7, 9, 14, 3); ctx.fill(); rrect(L - 4, -7, 9, 14, 3); ctx.fill();
      ctx.restore();
    } else if (p.type === "lens") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
      const L = PL.LENS_LEN / 2;
      ctx.beginPath();
      if (!p.concave) { ctx.ellipse(0, 0, L, 13, 0, 0, Math.PI * 2); }
      else {
        ctx.moveTo(-L, -14); ctx.quadraticCurveTo(0, -2, L, -14); ctx.lineTo(L, 14);
        ctx.quadraticCurveTo(0, 2, -L, 14); ctx.closePath();
      }
      const g = ctx.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, "rgba(220,240,255,.55)"); g.addColorStop(0.5, "rgba(140,190,255,.15)"); g.addColorStop(1, "rgba(220,240,255,.45)");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(225,240,255,.95)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-L * 0.6, p.concave ? -9 : -8); ctx.lineTo(L * 0.2, p.concave ? -6 : -10);
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.stroke();
      ctx.restore();
    } else if (p.type === "source") drawSource(p, t);
    if (p.fixed || p.pinned) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fillStyle = p.fixed ? "#7b83b0" : "#ffd23f"; ctx.fill();
      ctx.strokeStyle = "#0b0d1a"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  function drawBeams(px, t, R = res) {
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    const flick = 0.92 + 0.08 * Math.sin(t / 90);
    // rainbow (visual only): neighbouring wavelengths are joined into filled strips with a colour
    // gradient across them, so the spectrum reads as one smooth band instead of separate lines
    const groups = new Map();
    for (const b of R.beams) {
      if (!b.band) continue;
      const k = b.fan + "_" + b.seq;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(b);
    }
    for (const g of groups.values()) {
      g.sort((a, b) => b.band - a.band);
      for (let i = 0; i < g.length; i++) {
        const a = g[i], c = BAND_RGB[a.band];
        if (Q.glow >= 3) {
          ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2);
          ctx.strokeStyle = crgba(c, a.inside ? 0.015 : 0.035); ctx.lineWidth = Math.max(26, 16 * px); ctx.stroke();
        }
        const b = g[i + 1];
        if (b && a.s0 === b.s0 && a.s1 === b.s1) {
          const c2 = BAND_RGB[b.band], al = a.inside ? 0.16 : 0.5;
          const gr = ctx.createLinearGradient((a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2, (b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
          gr.addColorStop(0, crgba(c, al)); gr.addColorStop(1, crgba(c2, al));
          ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2); ctx.lineTo(b.x2, b.y2); ctx.lineTo(b.x1, b.y1); ctx.closePath();
          ctx.fillStyle = gr; ctx.fill();
          ctx.strokeStyle = crgba(c, a.inside ? 0.05 : 0.12); ctx.lineWidth = Math.max(2, 1.5 * px); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2);
          ctx.strokeStyle = crgba(c, a.inside ? 0.1 : 0.3); ctx.lineWidth = Math.max(5, 3.5 * px); ctx.stroke();
        }
      }
    }
    for (const pass of [0, 1, 2]) {
      if ((pass === 0 && Q.glow < 3) || (pass === 1 && Q.glow < 2)) continue;
      for (const b of R.beams) {
        if (b.band) continue;
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
        if (pass === 0) { ctx.strokeStyle = rgba(b.mask, (b.inside ? 0.06 : 0.09) * flick); ctx.lineWidth = Math.max(26, 16 * px); }
        else if (pass === 1) { ctx.strokeStyle = rgba(b.mask, b.inside ? 0.14 : 0.22); ctx.lineWidth = Math.max(9, 6 * px); }
        else { const k = b.half ? 0.7 : 1; ctx.strokeStyle = b.mask === 7 ? `rgba(255,255,255,${0.95 * k})` : rgba(b.mask, (b.inside ? 0.7 : 0.95) * k); ctx.lineWidth = Math.max(2.6, 2 * px); }
        ctx.stroke();
      }
    }
    // little sparks where beams strike something
    if (Q.sparks) for (const b of R.beams) {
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
    pieces.forEach((p, i) => !p.off && p.type !== "target" && drawPiece(p, i, t));
    drawGhosts(t);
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
    drawDust(dt, PL.W, PL.H);
    if (Q.bloom) bloom(cv, ctx);
    // focal points of lenses: always on the lens tutorial, otherwise for the selected lens
    pieces.forEach((q, i) => {
      if (q.type !== "lens" || q.off || (i !== sel && LID(lvIdx) !== "Focus" && !sandbox) || (sandbox && i !== sel)) return;
      const nx = -Math.sin(q.a), ny = Math.cos(q.a), f = PL.LENS_F;
      ctx.save(); ctx.setLineDash([6 * px, 8 * px]); ctx.lineWidth = 1.2 * px; ctx.strokeStyle = "rgba(190,225,255,.22)";
      ctx.beginPath(); ctx.moveTo(q.x - nx * f * 1.3, q.y - ny * f * 1.3); ctx.lineTo(q.x + nx * f * 1.3, q.y + ny * f * 1.3); ctx.stroke(); ctx.setLineDash([]);
      for (const sgn of [-1, 1]) {
        const fx = q.x + nx * f * sgn, fy = q.y + ny * f * sgn;
        ctx.beginPath(); ctx.arc(fx, fy, 5 * px, 0, 7); ctx.fillStyle = q.concave ? "rgba(190,225,255,.35)" : "rgba(220,240,255,.8)"; ctx.fill();
        ctx.save(); ctx.translate(fx + 9 * px, fy - 9 * px); if (rot) ctx.rotate(-Math.PI / 2);
        ctx.font = `700 ${Math.max(12, 11 * px)}px -apple-system, Segoe UI, sans-serif`; ctx.fillStyle = "rgba(220,240,255,.7)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("F", 0, 0); ctx.restore();
      }
      ctx.restore();
    });
    // selection: dial ring to turn, grip in the middle to move
    const p = pieces[sel];
    if (p && !p.off && !won) {
      ctx.save();
      const RR = ringR(), BW = ringBand();
      if (turnable(p)) {
        const spinning = drag && (drag.mode === "spin" || drag.mode === "twist") && drag.live !== false;
        ctx.beginPath(); ctx.arc(p.x, p.y, RR, 0, 7);
        ctx.strokeStyle = spinning ? "rgba(143,211,255,.22)" : "rgba(143,211,255,.12)"; ctx.lineWidth = BW * 1.4; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.x, p.y, RR + BW * 0.7, 0, 7);
        ctx.strokeStyle = "rgba(143,211,255,.35)"; ctx.lineWidth = 1.5 * px; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.x, p.y, RR - BW * 0.7, 0, 7); ctx.stroke();
        for (let k = 0; k < 24; k++) { // ticks every 15°, longer at 45° and 90°
          const a = k * Math.PI / 12, big = k % 6 === 0 ? 1 : k % 3 === 0 ? 0.65 : 0.35;
          const r1 = RR - BW * 0.55 * big, r2 = RR + BW * 0.55 * big;
          ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); ctx.lineTo(p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2);
          ctx.strokeStyle = `rgba(190,225,255,${0.25 + big * 0.35})`; ctx.lineWidth = (k % 6 === 0 ? 2.2 : 1.4) * px; ctx.stroke();
        }
        const kx = p.x + Math.cos(p.a) * RR, ky = p.y + Math.sin(p.a) * RR, kr = Math.max(14, 14 * px);
        ctx.beginPath(); ctx.arc(p.x, p.y, RR, p.a - 0.35, p.a + 0.35);
        ctx.strokeStyle = "rgba(143,211,255,.8)"; ctx.lineWidth = 3 * px; ctx.lineCap = "round"; ctx.stroke();
        const kg = ctx.createRadialGradient(kx - kr * 0.3, ky - kr * 0.3, 1, kx, ky, kr);
        kg.addColorStop(0, "#ffffff"); kg.addColorStop(0.5, "#9fdcff"); kg.addColorStop(1, "#3c8fd8");
        ctx.beginPath(); ctx.arc(kx, ky, kr, 0, 7); ctx.fillStyle = kg; ctx.fill();
        ctx.strokeStyle = "rgba(7,8,15,.8)"; ctx.lineWidth = 2 * px; ctx.stroke();
        ctx.strokeStyle = "rgba(7,8,15,.75)"; ctx.lineWidth = 2 * px;
        ctx.beginPath(); ctx.arc(kx, ky, kr * 0.5, p.a + 0.6, p.a + 2.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx, ky, kr * 0.5, p.a + 3.7, p.a + 5.6); ctx.stroke();
        if (save.angles) {
          const deg = ((Math.round(p.a / D * 10) / 10) % 360 + 360) % 360, txt = deg.toFixed(0) + "°";
          const off = RR + BW + 18 * px, lx = p.x - Math.cos(p.a) * off, ly = p.y - Math.sin(p.a) * off;
          ctx.save(); ctx.translate(lx, ly); if (rot) ctx.rotate(-Math.PI / 2);
          const fs = Math.max(16, 13 * px); ctx.font = `800 ${fs}px -apple-system, Segoe UI, sans-serif`;
          const tw = ctx.measureText(txt).width + fs;
          ctx.fillStyle = "rgba(10,14,32,.8)"; rrect(-tw / 2, -fs * 0.75, tw, fs * 1.5, fs * 0.75); ctx.fill();
          ctx.strokeStyle = "rgba(143,211,255,.5)"; ctx.lineWidth = 1 * px; ctx.stroke();
          ctx.fillStyle = "#cfeaff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, 0, 1);
          ctx.restore();
        }
      } else {
        ctx.setLineDash([8, 8]); ctx.lineDashOffset = -t / 60;
        ctx.beginPath(); ctx.arc(p.x, p.y, 64, 0, 7);
        ctx.strokeStyle = "rgba(143,211,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
        ctx.setLineDash([]);
      }
      if (!p.pinned && !p.fixed) { // move grip: four little arrows
        const gr = Math.max(12, 11 * px);
        ctx.fillStyle = "rgba(10,14,32,.55)"; ctx.beginPath(); ctx.arc(p.x, p.y, gr * 1.25, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(200,230,255,.9)";
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2; ctx.save(); ctx.translate(p.x + Math.cos(a) * gr * 0.7, p.y + Math.sin(a) * gr * 0.7); ctx.rotate(a);
          ctx.beginPath(); ctx.moveTo(gr * 0.35, 0); ctx.lineTo(-gr * 0.15, -gr * 0.3); ctx.lineTo(-gr * 0.15, gr * 0.3); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      }
      if (drag && drag.mode === "spin" && drag.guide && !drag.ring) { // show the lever you're turning with
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(drag.guide[0], drag.guide[1]);
        ctx.strokeStyle = "rgba(143,211,255,.35)"; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(drag.guide[0], drag.guide[1], Math.max(10, 14 * px), 0, 7);
        ctx.strokeStyle = "rgba(143,211,255,.6)"; ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---------- Loop ----------
  let last = performance.now();
  function frame(t) {
    const rawDt = (t - last) / 1000, dt = Math.min(0.05, rawDt); last = t;
    if (rawDt < 0.5) fpsWatch(rawDt);
    if (screen === "title" || screen === "levels") drawMenu(t, dt);
    if (screen === "game" && L) {
      if (dirty || !res) { res = PL.trace(L, pieces, Q.bands); dirty = false; }
      while (charge.length < res.targets.length) { charge.push(0); wasOk.push(false); }
      charge.length = wasOk.length = res.targets.length;
      if (relit) { relit = false; res.targets.forEach((tg, i) => wasOk[i] && setLit(i, NOTE[tg.need], true)); }
      let all = res.targets.length > 0, filling = 0;
      res.targets.forEach((tg, i) => {
        charge[i] = tg.ok ? Math.min(1.2, charge[i] + dt * 1.8) : Math.max(0, charge[i] - dt * 3);
        const full = charge[i] >= 1;
        if (full && !wasOk[i]) { sfx.full(tg.need); burst(tg.x, tg.y, tg.need); setLit(i, NOTE[tg.need], true); }
        if (!full && wasOk[i]) { sfx.lost(); setLit(i, 0, false); }
        if (!full && charge[i] > 0 && tg.ok) filling = Math.max(filling, charge[i]);
        wasOk[i] = full;
        if (!full) all = false;
      });
      if (!sandbox && !won && !hintN && stuckNudge && performance.now() - stuckNudge > 150000) { stuckNudge = 0; setHint("Stuck? Tap i for a hint"); }
      if (!sandbox && L.targets.length) TEL.lit(wasOk.filter(Boolean).length / L.targets.length);
      if (all && !won && !sandbox && !anyOverlay()) {
        won = true; drag = null;
        if (!isDone(lvIdx)) save.done.push(LID(lvIdx));
        const par = PL_LEVELS[lvIdx].par || 1, used = pieces.filter(q => q.tray && !q.off).length;
        const stars = used <= par ? 3 : used <= par + 1 ? 2 : 1;
        save.stars[LID(lvIdx)] = Math.max(save.stars[LID(lvIdx)] || 0, stars);
        TEL.lit(1); TEL.end("win", { stars });
        store();
        sfx.win();
        setTimeout(() => {
          const lastLv = lvIdx === PL_LEVELS.length - 1;
          $("winStars").innerHTML = [1, 2, 3].map(k => `<span class="${k <= stars ? "on" : ""}">★</span>`).join("");
          const nextLv = PL_LEVELS[lvIdx + 1], chapEnd = !lastLv && nextLv.chapter !== PL_LEVELS[lvIdx].chapter;
          $("winTitle").textContent = lastLv ? "Beta complete!" : chapEnd ? `Chapter ${PL_LEVELS[lvIdx].chapter + 1} complete!` : `${PL_LEVELS[lvIdx].name} solved`;
          const pc = n => n + (n === 1 ? " piece" : " pieces");
          $("winText").textContent = `You used ${pc(used)}. ` + (stars === 3 ? (used < par ? "That beats par!" : "That's par: 3 stars.") : `Can you do it with ${pc(par)}? That's 3 stars.`) +
            (lastLv ? " That's every level in this beta." : chapEnd ? ` Next up: ${PL_CHAPTERS[nextLv.chapter].name}.` : "");
          $("winNext").textContent = lastLv ? "Level list" : "Next level";
          $("winRetry").hidden = stars === 3;
          overlay("ovWin", true);
        }, 900);
      }
      setCharge(filling);
      draw(t, dt);
    } else setCharge(0);
    requestAnimationFrame(frame);
  }

  // ---------- Effects shared by the board and the menu ----------
  let bc1 = null, bc2 = null;
  function bloom(src, c) { // Ultra: blurred bright copy added on top (cheap downscale blur)
    const w = src.width, h = src.height;
    if (!bc1) { bc1 = document.createElement("canvas"); bc2 = document.createElement("canvas"); }
    bc1.width = Math.max(1, w >> 2); bc1.height = Math.max(1, h >> 2);
    bc2.width = Math.max(1, w >> 3); bc2.height = Math.max(1, h >> 3);
    const b1 = bc1.getContext("2d"), b2 = bc2.getContext("2d");
    b1.drawImage(src, 0, 0, bc1.width, bc1.height);
    b1.globalCompositeOperation = "multiply"; b1.drawImage(bc1, 0, 0); b1.drawImage(bc1, 0, 0); // keep only bright parts
    b1.globalCompositeOperation = "source-over";
    b2.drawImage(bc1, 0, 0, bc2.width, bc2.height);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.55; c.drawImage(bc1, 0, 0, w, h);
    c.globalAlpha = 0.5; c.drawImage(bc2, 0, 0, w, h);
    c.restore();
  }
  let dust = [];
  function drawDust(dt, W, H) { // floating motes (High and Ultra)
    const n = Q.dust;
    while (dust.length < n) dust.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, r: 0.8 + Math.random() * 1.8, ph: Math.random() * 6 });
    if (dust.length > n) dust.length = n;
    if (!n) return;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const d of dust) {
      d.x = (d.x + d.vx * dt + W) % W; d.y = (d.y + d.vy * dt + H) % H; d.ph += dt;
      ctx.fillStyle = `rgba(190,210,255,${0.07 + 0.05 * Math.sin(d.ph)})`;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 2, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- Animated menu background: a live light show using the real physics ----------
  const mc = $("menuBg"), mctx = mc.getContext("2d");
  let mw = 0, mh = 0, mdpr = 1, aim = null, aimT = -99, menuTx = null;
  const par = [0, 0];
  const MENU = { sources: [{ x: 40, y: 330, a: 0, color: "W" }, { x: 960, y: 640, a: Math.PI * 1.12, color: "W" }], walls: [], targets: [] };
  const menuPieces = [
    { type: "prism", x: 330, y: 320, a: 0.2 }, { type: "prism", x: 640, y: 210, a: 1 }, { type: "prism", x: 720, y: 500, a: 2 },
    { type: "mirror", x: 880, y: 150, a: 0.9 }, { type: "lens", x: 480, y: 470, a: 1.4 }, { type: "splitter", x: 170, y: 560, a: 0.6 },
  ];
  function menuResize() {
    const r = mc.getBoundingClientRect(); mdpr = Math.min(window.devicePixelRatio || 1, Q.dpr);
    mw = r.width; mh = r.height; mc.width = Math.max(1, Math.round(mw * mdpr)); mc.height = Math.max(1, Math.round(mh * mdpr));
  }
  function drawMenu(t, dt) {
    if (!mw) menuResize();
    if (!mw) return;
    const T = t / 1000, aiming = aim && T - aimT < 5;
    menuPieces[0].a = 0.2 + Math.sin(T * 0.25) * 0.5;
    menuPieces[1].a += dt * 0.12; menuPieces[2].a -= dt * 0.09;
    menuPieces[3].a = 0.9 + Math.sin(T * 0.3) * 0.25; menuPieces[4].a = 1.4 + Math.sin(T * 0.2) * 0.4;
    menuPieces[1].y = 210 + Math.sin(T * 0.4) * 30; menuPieces[2].x = 720 + Math.cos(T * 0.33) * 40;
    const s0 = MENU.sources[0];
    const want = aiming ? Math.atan2(aim[1] - s0.y, aim[0] - s0.x) : Math.sin(T * 0.21) * 0.25;
    s0.a += (want - s0.a) * Math.min(1, dt * (aiming ? 8 : 2));
    MENU.sources[1].a = Math.PI * 1.12 + Math.sin(T * 0.17) * 0.2;
    const pt = aiming ? [aim[0] / 1000 - 0.5, aim[1] / 700 - 0.5] : [Math.sin(T * 0.1) * 0.3, Math.cos(T * 0.13) * 0.3];
    par[0] += (pt[0] - par[0]) * Math.min(1, dt * 2); par[1] += (pt[1] - par[1]) * Math.min(1, dt * 2);
    const R = PL.trace(MENU, menuPieces, Q.bands);
    const scl = Math.max(mw / 1000, mh / 700) * 1.08;
    const ox2 = (mw - 1000 * scl) / 2 - par[0] * 30, oy2 = (mh - 700 * scl) / 2 - par[1] * 20;
    menuTx = { scl, ox2, oy2 };
    const keep = ctx; ctx = mctx;
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createRadialGradient(mc.width * 0.5, mc.height * 0.4, 10, mc.width * 0.5, mc.height * 0.5, Math.max(mc.width, mc.height) * 0.75);
      g.addColorStop(0, "#151b40"); g.addColorStop(1, "#05060c"); ctx.fillStyle = g; ctx.fillRect(0, 0, mc.width, mc.height);
      ctx.setTransform(mdpr * scl, 0, 0, mdpr * scl, mdpr * ox2, mdpr * oy2);
      const px = 1 / scl;
      ctx.fillStyle = "rgba(140,160,255,.10)";
      for (let x = 50; x < 1000; x += 50) for (let y = 50; y < 700; y += 50) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      drawBeams(px, t, R);
      menuPieces.forEach((p, i) => drawPiece(p, i, t));
      MENU.sources.forEach(s => drawSource(s, t));
      drawDust(dt, 1000, 700);
      if (Q.bloom) bloom(mc, ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0); // soft dark pool behind the title so it reads
      const v = ctx.createRadialGradient(mc.width / 2, mc.height * 0.45, 0, mc.width / 2, mc.height * 0.45, Math.max(mc.width, mc.height) * 0.5);
      v.addColorStop(0, "rgba(5,6,12,.55)"); v.addColorStop(1, "rgba(5,6,12,0)"); ctx.fillStyle = v; ctx.fillRect(0, 0, mc.width, mc.height);
    } finally { ctx = keep; }
  }
  function menuAim(ev) {
    if (!menuTx) return;
    const r = mc.getBoundingClientRect();
    aim = [(ev.clientX - r.left - menuTx.ox2) / menuTx.scl, (ev.clientY - r.top - menuTx.oy2) / menuTx.scl]; aimT = performance.now() / 1000;
  }
  mc.addEventListener("pointerdown", ev => { menuAim(ev); try { mc.setPointerCapture(ev.pointerId); } catch (e) {} });
  mc.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse" || ev.buttons) menuAim(ev); });

  // ---------- Glass buttons: highlight follows the pointer, slight tilt, jelly wobble on press ----------
  const btnOf = ev => ev.target && ev.target.closest && ev.target.closest("button, a.btn");
  document.addEventListener("pointermove", ev => {
    if (ev.pointerType !== "mouse") return;
    const b = btnOf(ev); if (!b) return;
    const r = b.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    b.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); b.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    b.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg"); b.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
  });
  document.addEventListener("pointerout", ev => {
    const b = btnOf(ev);
    if (b && !b.contains(ev.relatedTarget)) ["--rx", "--ry", "--mx", "--my"].forEach(k => b.style.removeProperty(k));
  });
  document.addEventListener("pointerdown", ev => {
    const b = btnOf(ev); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", ((ev.clientX - r.left) / r.width * 100).toFixed(1) + "%");
    b.style.setProperty("--my", ((ev.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    b.classList.remove("wob"); void b.offsetWidth; b.classList.add("wob");
  }, true);
  document.addEventListener("animationend", ev => { if (ev.animationName === "jelly") ev.target.classList.remove("wob"); });
  const stagger = root => root && root.querySelectorAll && root.querySelectorAll("button, a.btn").forEach(b => b.style.getPropertyValue("--sd") || b.style.setProperty("--sd", (Math.random() * 6).toFixed(2) + "s"));
  stagger(document);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && (n.matches("button, a.btn") ? stagger(n.parentNode) : stagger(n))))).observe(document.body, { childList: true, subtree: true });

  if (/[?&]debug/.test(location.search)) window.PLDebug = { load: loadLevel, pieces: () => pieces, set(i, x, y, a) { Object.assign(pieces[i], { x, y, a: a * D, off: false }); dirty = true; renderTray(); } };
  applyQ();
  requestAnimationFrame(frame);
})();
