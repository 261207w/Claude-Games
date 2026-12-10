(() => {
  const VERSION = "0.1.0";
  const D = Math.PI / 180;
  const $ = id => document.getElementById(id);
  document.querySelectorAll(".v").forEach(e => (e.textContent = "v" + VERSION));

  // ---------- Saved settings/progress ----------
  const KEY = "prismlab.v1";
  let save = { done: [], sound: true, angles: true, last: 0 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

  // ---------- Hub link (falls back to the live site when opened outside it) ----------
  document.querySelectorAll("[data-hub]").forEach(a => a.addEventListener("click", ev => {
    const h = location.hostname;
    if (!/netlify\.app$|^localhost$|^127\./.test(h)) {
      ev.preventDefault();
      window.open("https://exo-core-tidal.netlify.app/", "_blank", "noopener");
    }
  }));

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
  const anyOverlay = () => ["ovNote", "ovWin", "ovSet"].find(id => $(id).classList.contains("on"));

  // ---------- Level state ----------
  let L = null, lvIdx = 0, pieces = [], sel = -1, charge = [], wasOk = [], won = false, res = null, dirty = true, touched = false;
  function loadLevel(i) {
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
  function setHint(t) { const h = $("hint"); h.textContent = t; h.style.opacity = t ? 1 : 0; }
  const NAMES = { prism: "Prism", mirror: "Mirror", filter: "Filter" };
  function updSel() {
    const p = pieces[sel];
    let t = "";
    if (p) t = (p.type === "filter" ? PL.MASK_NAME[PL.MASK[p.color]] + " filter" : NAMES[p.type]) + (p.pinned ? " (turn only)" : "");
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
    p.a = Math.round((p.a / D + deg) * 10) / 10 * D; dirty = true; touch();
  }
  function moveBy(dx, dy) {
    const p = pieces[sel]; if (!p || p.fixed || p.pinned) return;
    tryMove(sel, p.x + dx, p.y + dy); touch();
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
    if (p && !p.fixed) {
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
  const endDrag = ev => { if (drag && ev.pointerId === drag.id) drag = null; };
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
  }
  $("sSound").onclick = () => { save.sound = !save.sound; store(); updSettings(); };
  $("sAngles").onclick = () => { save.angles = !save.angles; store(); updSettings(); };
  $("sWipe").onclick = () => { save.done = []; save.last = 0; store(); $("sWipe").textContent = "Done"; };
  $("sClose").onclick = () => overlay("ovSet", false);

  // ---------- Keyboard ----------
  window.addEventListener("keydown", ev => {
    const k = ev.key, ov = anyOverlay();
    if (k === "Escape") {
      if (ov === "ovSet") overlay("ovSet", false);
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
    else if (kl === "r") { loadLevel(lvIdx); overlay("ovNote", false); }
  });

  // ---------- Drawing ----------
  const rgba = (m, a) => { const c = PL.MASK_RGB[m]; return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const LETTER = { 1: "R", 2: "G", 4: "B", 3: "Y", 5: "M", 6: "C", 7: "W" };
  function uprightText(txt, x, y, size, color) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = color; ctx.font = `700 ${size}px -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, 0, 0); ctx.restore();
  }
  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#07080f"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    if (rot) ctx.transform(0, 1, -1, 0, PL.H, 0);
    const px = 1 / sc; // one screen pixel in world units

    // board
    ctx.fillStyle = "#0b0d1a"; ctx.fillRect(0, 0, PL.W, PL.H);
    ctx.strokeStyle = "rgba(120,140,220,.07)"; ctx.lineWidth = 1 * px; ctx.beginPath();
    for (let x = 50; x < PL.W; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, PL.H); }
    for (let y = 50; y < PL.H; y += 50) { ctx.moveTo(0, y); ctx.lineTo(PL.W, y); }
    ctx.stroke();
    ctx.strokeStyle = "#2a2f52"; ctx.lineWidth = 2 * px; ctx.strokeRect(0, 0, PL.W, PL.H);

    // walls
    for (const w of L.walls) {
      ctx.fillStyle = "#1c2038"; ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#353b66"; ctx.lineWidth = 2 * px; ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // targets (base)
    L.targets.forEach((tg, i) => {
      const need = PL.MASK[tg.need], got = res.targets[i].got;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, PL.TARGET_R, 0, 7);
      ctx.fillStyle = "#05060c"; ctx.fill();
      if (got && !res.targets[i].ok) { ctx.fillStyle = rgba(got, 0.18); ctx.fill(); }
      if (charge[i] > 0) {
        ctx.beginPath(); ctx.arc(tg.x, tg.y, PL.TARGET_R * Math.min(1, charge[i]), 0, 7);
        ctx.fillStyle = rgba(need, 0.85); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(tg.x, tg.y, PL.TARGET_R + 5, 0, 7);
      ctx.strokeStyle = rgba(need, charge[i] >= 1 ? 1 : 0.75); ctx.lineWidth = 4; ctx.stroke();
      if (charge[i] >= 1) {
        ctx.beginPath(); ctx.arc(tg.x, tg.y, PL.TARGET_R + 12 + Math.sin(t / 200) * 3, 0, 7);
        ctx.strokeStyle = rgba(need, 0.3); ctx.lineWidth = 3; ctx.stroke();
      }
      uprightText(LETTER[need], tg.x, tg.y, 20, charge[i] >= 0.6 ? "#07080f" : rgba(need, 0.9));
    });

    // beams (additive)
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    for (const pass of [0, 1]) {
      for (const b of res.beams) {
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
        if (pass === 0) { ctx.strokeStyle = rgba(b.mask, b.inside ? 0.12 : 0.16); ctx.lineWidth = Math.max(12, 9 * px); }
        else { ctx.strokeStyle = rgba(b.mask, b.inside ? 0.7 : 0.95); ctx.lineWidth = Math.max(3, 2.2 * px); }
        ctx.stroke();
      }
    }
    ctx.restore();

    // sources
    for (const s of L.sources) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
      ctx.fillStyle = "#1f2444"; ctx.strokeStyle = "#5a63a8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-26, -18, 44, 36, 8) : ctx.rect(-26, -18, 44, 36); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgba(PL.MASK[s.color], 1); ctx.fillRect(14, -6, 10, 12);
      ctx.restore();
    }

    // pieces
    pieces.forEach((p, i) => {
      const segs = PL.pieceSegs(p, i);
      if (p.type === "prism") {
        ctx.beginPath(); ctx.moveTo(segs[0].ax, segs[0].ay);
        segs.forEach(s => ctx.lineTo(s.bx, s.by)); ctx.closePath();
        ctx.fillStyle = "rgba(170,210,255,.13)"; ctx.fill();
        ctx.strokeStyle = "rgba(210,235,255,.9)"; ctx.lineWidth = 2.5; ctx.stroke();
      } else if (p.type === "mirror") {
        const s = segs[0]; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by);
        ctx.strokeStyle = "#5d6488"; ctx.lineWidth = 10; ctx.stroke();
        ctx.strokeStyle = "#e9eeff"; ctx.lineWidth = 4; ctx.stroke();
      } else if (p.type === "filter") {
        const s = segs[0]; ctx.lineCap = "butt";
        ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by);
        ctx.strokeStyle = rgba(PL.MASK[p.color], 0.55); ctx.lineWidth = 12; ctx.stroke();
        ctx.strokeStyle = rgba(PL.MASK[p.color], 1); ctx.lineWidth = 2; ctx.stroke();
      }
      if (p.fixed || p.pinned) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fillStyle = p.fixed ? "#6b7299" : "#ffd23f"; ctx.fill();
      }
    });

    // selection + handle
    const p = pieces[sel];
    if (p && !won) {
      ctx.save();
      ctx.setLineDash([8, 8]); ctx.lineDashOffset = -t / 60;
      ctx.beginPath(); ctx.arc(p.x, p.y, 64, 0, 7);
      ctx.strokeStyle = "rgba(143,211,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.setLineDash([]);
      const [hx, hy] = handlePos(p);
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(p.a) * 64, p.y + Math.sin(p.a) * 64); ctx.lineTo(hx, hy);
      ctx.strokeStyle = "rgba(143,211,255,.7)"; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx, hy, Math.max(13, 11 * px), 0, 7);
      ctx.fillStyle = "#8fd3ff"; ctx.fill();
      ctx.strokeStyle = "#07080f"; ctx.lineWidth = 3; ctx.stroke();
      if (save.angles) {
        let deg = ((Math.round(p.a / D * 10) / 10) % 360 + 360) % 360;
        const lx = p.x - Math.cos(p.a) * 92, ly = p.y - Math.sin(p.a) * 92;
        uprightText(deg.toFixed(0) + "°", lx, ly, Math.max(18, 13 * px), "rgba(143,211,255,.9)");
      }
      ctx.restore();
    }
  }

  // ---------- Loop ----------
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (screen === "game" && L) {
      if (dirty || !res) { res = PL.trace(L, pieces); dirty = false; }
      let all = true;
      res.targets.forEach((tg, i) => {
        charge[i] = tg.ok ? Math.min(1.2, charge[i] + dt * 1.8) : Math.max(0, charge[i] - dt * 3);
        const full = charge[i] >= 1;
        if (full && !wasOk[i]) tone(NOTE[tg.need], 0, 0.5, 0.1, "triangle");
        wasOk[i] = full;
        if (!full) all = false;
      });
      if (all && !won && !anyOverlay()) {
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
        }, 700);
      }
      draw(t);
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
