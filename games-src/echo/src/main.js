// Echo v0.8: NIGHT FLIGHT. You are a bat flying blind down an endless cave. Wingbeats light the rock right
// around you; a click throws a cone of sound ahead and the cave answers in light, far rock a beat later.
// Between clicks you fly from memory. Moths only show when a click hits them; eating one gives a click back.
// The old maze game lives on the git branch game/echo-maze.
import { Vector3 } from 'three';
import { $, clamp, rng, store, S, scene, camera, renderer, U, makePoints, killPoints, pulse, litAt, resetPulses, resize, setSkin, initAudio, setVol, tone, hiss, noise, env, out, panner, setListener, A } from './core.js';
import { SKINS, drawPreview } from './skins.js';

const VERSION = '0.8.0';
const DEBUG = /[?&]debug/.test(location.search);
const onSite = /netlify\.app$/.test(location.hostname) || location.pathname.includes('/games/echo');
document.querySelectorAll('.hubLink').forEach((a) => (a.href = onSite ? '../../' : 'https://exo-core-tidal.netlify.app/'));
document.querySelectorAll('.verNum').forEach((e) => (e.textContent = 'v' + VERSION));
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
S.touchUI = store.get('touchUI', false);

// ---------- the cave ----------
const ZL = 450; // zone length in metres
const ZONES = [
  { name: 'The Hollow', col: [0.42, 0.58, 0.74], w: { spike: 1, pillar: 0, veil: 0 }, gap: 12, narrow: 1 },
  { name: 'The Ribs', col: [0.52, 0.48, 0.78], w: { spike: 0.45, pillar: 0.55, veil: 0 }, gap: 10, narrow: 1 },
  { name: 'The Veils', col: [0.34, 0.68, 0.6], w: { spike: 0.4, pillar: 0.2, veil: 0.4 }, gap: 9.5, narrow: 1.05 },
  { name: 'The Teeth', col: [0.74, 0.55, 0.42], w: { spike: 0.8, pillar: 0.12, veil: 0.08 }, gap: 6.5, narrow: 0.86 },
  { name: 'The Deep', col: [0.6, 0.42, 0.76], w: { spike: 0.5, pillar: 0.28, veil: 0.22 }, gap: 6.5, narrow: 0.92 },
];
const zoneIdx = (s) => Math.max(0, Math.floor(s / ZL));
const zoneOf = (s) => { const i = zoneIdx(s); const z = ZONES[i % ZONES.length]; const lap = Math.floor(i / ZONES.length); return { ...z, gap: Math.max(4.5, z.gap - lap * 1.2), i }; };
const cx = (s) => 4.2 * Math.sin(s * 0.029) + 2.4 * Math.sin(s * 0.071 + 1.3);
const cy = (s) => 2.6 * Math.sin(s * 0.041 + 2.1) + 1.1 * Math.sin(s * 0.113);
function narrowAt(s) {
  const i = zoneIdx(s), f = clamp((s - i * ZL) / 40, 0, 1);
  const a = i > 0 ? zoneOf((i - 1) * ZL).narrow : 1, b = zoneOf(s).narrow;
  return a + (b - a) * f;
}
function chamber(s) { const i = Math.round(s / ZL); if (i < 1) return 1; const d = s - i * ZL; return d > -25 && d < 35 ? 1 + 0.75 * Math.sin(((d + 25) / 60) * Math.PI) : 1; }
const rad = (s) => (5.1 + 1.3 * Math.sin(s * 0.047 + 0.5) + 0.7 * Math.sin(s * 0.13)) * narrowAt(s) * chamber(s);
const CH = 40;
let seed = 1, chunks = new Map(), obst = [], moths = [];

function genChunk(k) {
  const R = rng(seed * 7919 + k * 104729);
  const pts = [], cols = [];
  const s0 = k * CH, dens = S.dens, sq = Math.sqrt(dens);
  for (let ss = s0; ss < s0 + CH; ss += 0.55 / sq) {
    const r = rad(ss), c0 = cx(ss), c1 = cy(ss), wall = zoneOf(ss).col;
    const n = Math.round((Math.PI * 2 * r) / (0.6 / sq));
    for (let i = 0; i < n; i++) {
      const a = (i + R()) / n * Math.PI * 2;
      const rr = r * (1 + 0.07 * Math.sin(a * 5 + ss * 0.7) + 0.05 * (R() - 0.5));
      pts.push(c0 + Math.cos(a) * rr, c1 + Math.sin(a) * rr, -(ss + R() * 0.3));
      const t = 0.85 + R() * 0.3; cols.push(wall[0] * t, wall[1] * t, wall[2] * t);
    }
  }
  const list = [];
  if (k > 0) {
    for (let ss = s0 + R() * 8; ss < s0 + CH; ) {
      const z = zoneOf(ss), r = rad(ss), c0 = cx(ss), c1 = cy(ss);
      const inChamber = chamber(ss) > 1.05;
      const gap = z.gap * (0.7 + R() * 0.6) * (inChamber ? 1.6 : 1);
      const roll = R() * (z.w.spike + z.w.pillar + z.w.veil);
      if (roll < z.w.veil && !inChamber) { // red wall with one hole
        const ha = R() * 6.283, hr = r * (0.15 + R() * 0.45), hx = c0 + Math.cos(ha) * hr, hy = c1 + Math.sin(ha) * hr, hole = 1.55;
        const o = { t: 'veil', s: ss, hx, hy, hole };
        const n = Math.round(r * r * 34 * dens);
        for (let i = 0; i < n; i++) {
          const a = R() * 6.283, q = Math.sqrt(R()) * r * 0.97;
          const x = c0 + Math.cos(a) * q, y = c1 + Math.sin(a) * q;
          const dh = Math.hypot(x - hx, y - hy);
          if (dh < hole) continue;
          pts.push(x, y, -ss - R() * 0.15); cols.push(1, 0.36, 0.46);
        }
        for (let i = 0; i < 40 * dens; i++) { const a = (i / (40 * dens)) * 6.283; pts.push(hx + Math.cos(a) * hole, hy + Math.sin(a) * hole, -ss); cols.push(1, 0.6, 0.66); }
        list.push(o); ss += Math.max(gap, 9); continue;
      } else if (roll < z.w.veil + z.w.pillar) { // pillar across the cave
        const a = R() * 6.283, off = (R() - 0.5) * r * 0.9;
        const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
        const L = Math.sqrt(Math.max(0.1, r * r - off * off));
        const o = { t: 'pillar', s: ss, ax: c0 + nx * off - dx * L, ay: c1 + ny * off - dy * L, bx: c0 + nx * off + dx * L, by: c1 + ny * off + dy * L, az: -ss, r0: 0.5, r1: 0.5 };
        segPts(o, pts, cols, [1, 0.66, 0.52], R, dens); list.push(o);
      } else { // spike from the wall
        const a = R() * 6.283, len = r * (0.45 + R() * 0.45), base = 0.7 + R() * 0.5;
        const o = { t: 'spike', s: ss, ax: c0 + Math.cos(a) * r, ay: c1 + Math.sin(a) * r, bx: c0 + Math.cos(a) * (r - len), by: c1 + Math.sin(a) * (r - len), az: -ss, r0: base, r1: 0.04 };
        segPts(o, pts, cols, [1, 0.66, 0.52], R, dens); list.push(o);
      }
      ss += gap;
    }
    for (let ss = s0 + 6 + R() * 10; ss < s0 + CH - 4; ss += 13 + R() * 12) {
      const a = R() * 6.283, q = R() * rad(ss) * 0.6;
      for (let j = 0; j < 3; j++) {
        const s2 = ss + j * 2.2, x = cx(s2) + Math.cos(a + j * 0.3) * q, y = cy(s2) + Math.sin(a + j * 0.3) * q;
        if (list.some((o) => Math.abs(o.s - s2) < 1.2)) continue;
        moths.push(makeMoth(x, y, s2));
      }
    }
  }
  obst.push(...list);
  chunks.set(k, { p: makePoints(new Float32Array(pts), new Float32Array(cols)), list });
}
function segPts(o, pts, cols, col, R, dens) {
  const dx = o.bx - o.ax, dy = o.by - o.ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const n = Math.round(L * 26 * dens * (o.r0 + 0.3));
  for (let i = 0; i < n; i++) {
    const u = R(), r = o.r0 + (o.r1 - o.r0) * u, a = R() * 6.283;
    pts.push(o.ax + dx * u + nx * Math.cos(a) * r, o.ay + dy * u + ny * Math.cos(a) * r, o.az + Math.sin(a) * r);
    const t = 0.85 + R() * 0.3; cols.push(col[0] * t, col[1] * t, col[2] * t);
  }
}
function makeMoth(x, y, ms) {
  const p = []; for (let i = 0; i < 7; i++) p.push((Math.random() - 0.5) * 0.32, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.32);
  const obj = makePoints(new Float32Array(p), [1, 0.85, 0.35]);
  obj.position.set(x, y, -ms);
  return { x, y, s: ms, obj, ph: Math.random() * 6, lit: 0, tick: Math.random() };
}
function dropChunk(k) {
  const c = chunks.get(k); if (!c) return;
  killPoints(c.p); chunks.delete(k);
  const set = new Set(c.list); obst = obst.filter((o) => !set.has(o));
}
function resetWorld() {
  for (const k of [...chunks.keys()]) dropChunk(k);
  for (const m of moths) killPoints(m.obj); moths = []; obst = [];
  resetPulses();
}
function syncChunks() {
  const k0 = Math.floor(s / CH);
  for (let k = k0 - 1; k <= k0 + 3; k++) if (k >= 0 && !chunks.has(k)) genChunk(k);
  for (const k of [...chunks.keys()]) if (k < k0 - 1) dropChunk(k);
  for (let i = moths.length - 1; i >= 0; i--) if (moths[i].s < s - 10) { killPoints(moths[i].obj); moths.splice(i, 1); }
}

// ---------- state ----------
let state = 'title', s = 0, px = 0, py = 0, vx = 0, vy = 0, speed = 13, charges = 3, rech = 0, wingT = 0;
let eaten = 0, grazes = 0, veils = 0, clicks = 0, lastZone = 0, flightT = 0, deadT = 0, msgT = 0, botOn = false;
const MAXC = 3, RECH = 1.6;
const stats = Object.assign({ best: 0, moths: 0, grazes: 0, veils: 0, zone: 1, crashes: 0, flights: 0, bestMoths: 0, bestGrazes: 0, bestScore: 0 }, store.get('flightStats', {}));
const saveStats = () => store.set('flightStats', stats);
const score = () => Math.floor(s) + eaten * 25 + grazes * 10;
let skin = Math.max(0, SKINS.findIndex((k) => k.id === store.get('skinId', 'dot')));
const isUnlocked = (i) => !!S.dev || SKINS[i].cond(stats);
function applySkin() { if (!isUnlocked(skin)) skin = 0; setSkin(skin); }
applySkin();

// ---------- audio ----------
let wind = null;
function startWind() {
  if (!A.ctx || wind) return;
  const AC = A.ctx, n = noise(36000), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'bandpass'; f.frequency.value = 400; f.Q.value = 0.6; g.gain.value = 0.0001;
  n.connect(f); f.connect(g); g.connect(A.master); n.start();
  const d = AC.createOscillator(), dg = AC.createGain(); d.type = 'sine'; d.frequency.value = 55; dg.gain.value = 0.0001; d.connect(dg); dg.connect(A.master); d.start();
  wind = { n, f, g, d, dg };
}
function stopWind() { if (!wind) return; try { wind.n.stop(); wind.d.stop(); } catch {} wind = null; }
function updWind() {
  if (!wind) return; const t = A.ctx.currentTime;
  const on = state === 'play' ? 1 : state === 'title' ? 0.4 : 0;
  wind.g.gain.setTargetAtTime(on * (0.025 + speed * 0.0022), t, 0.2);
  wind.f.frequency.setTargetAtTime(300 + speed * 22, t, 0.2);
  const z = zoneOf(s).i % ZONES.length;
  wind.d.frequency.setTargetAtTime([55, 49, 65.4, 41.2, 36.7][z], t, 1.5);
  wind.dg.gain.setTargetAtTime(on * 0.05, t, 0.8);
}
function sndClick() {
  tone(3600, { to: 2200, vol: 0.15, dur: 0.05, wet: 1.3 });
  setTimeout(() => tone(3200, { to: 2000, vol: 0.045, dur: 0.05, wet: 1.6 }), 230);
  setTimeout(() => tone(2900, { to: 1900, vol: 0.02, dur: 0.05, wet: 1.8 }), 470);
}

// ---------- input ----------
const keys = {};
let stick = { x: 0, y: 0 }, drag = null;
const cv = $('#gl'), joy = $('#joy'), ptrs = new Map();
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space' && state === 'play') { e.preventDefault(); click(); }
  if (e.code === 'Escape') { if (state === 'play') pause(); else if (state === 'paused') resume(); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
cv.addEventListener('pointerdown', (e) => {
  if (state !== 'play') return;
  initAudio();
  ptrs.set(e.pointerId, { x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false });
  if (!drag) { drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY }; joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; }
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 12 && !p.moved) { p.moved = true; if (drag && drag.id === e.pointerId) joy.style.display = 'block'; }
  if (drag && drag.id === e.pointerId) {
    const k = 64 / S.sens;
    stick.x = clamp((e.clientX - drag.x0) / k, -1, 1); stick.y = clamp(-(e.clientY - drag.y0) / k, -1, 1);
    joy.firstElementChild.style.transform = `translate(${stick.x * 36}px,${-stick.y * 36}px)`;
  }
});
function endP(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (!p.moved && performance.now() - p.t < 350) click();
  if (drag && drag.id === e.pointerId) { drag = null; stick.x = 0; stick.y = 0; joy.style.display = 'none'; }
}
cv.addEventListener('pointerup', endP); cv.addEventListener('pointercancel', endP);
$('#clickBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); initAudio(); click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
addEventListener('blur', () => { if (state === 'play' && !DEBUG) pause(); });

// ---------- actions ----------
const tmpV = new Vector3();
function fwd() { camera.getWorldDirection(tmpV); return [tmpV.x, tmpV.y, tmpV.z]; }
function click() {
  if (state !== 'play') return;
  if (charges < 1) { tone(160, { vol: 0.05, dur: 0.07, type: 'square', wet: 0.1 }); return; }
  charges -= 1; clicks++;
  pulse(px, py, -s, { range: 62, str: 1.35, speed: 75, fade: 0.95, col: [0.55, 0.95, 1], dir: fwd(), cone: 0.72 });
  sndClick();
}
function wingbeat() {
  pulse(px, py, -s, { range: 8.5, str: 0.5, speed: 30, fade: 3, col: [0.4, 0.7, 1] });
  hiss(0.1, { f: 450, vol: 0.04, wet: 0.15 });
}
function say(t, d = 2.6) { const m = $('#msg'); m.textContent = t; m.classList.add('on'); msgT = d; }
function hint(t) { $('#hint').textContent = t; }

let run = null;
function begin() {
  initAudio(); startWind(); resetWorld(); hideScreens();
  seed = (Math.random() * 1e9) | 0;
  s = 0; px = cx(0); py = cy(0); vx = vy = 0; speed = 13; charges = MAXC; rech = 0; eaten = 0; grazes = 0; veils = 0; clicks = 0; wingT = 0; lastZone = 0; flightT = 0;
  state = 'play'; $('#hud').classList.add('on'); cv.focus({ preventScroll: true });
  $('#clickBtn').classList.toggle('on', isTouch || S.touchUI);
  say('The Hollow', 2.2);
  hint(stats.flights < 3 ? (isTouch ? 'Drag to steer · tap to click' : 'Arrows / WASD to steer · Space or click to click') : '');
  last = performance.now();
}
function crash(what) {
  if (state !== 'play' || (god && what !== 'test')) return;
  state = 'dead'; deadT = 0;
  pulse(px, py, -s, { range: 20, str: 2.4, speed: 25, fade: 0.7, col: [1, 0.25, 0.3] });
  hiss(0.6, { f: 300, vol: 0.4, type: 'lowpass', wet: 0.8 }); tone(120, { to: 40, vol: 0.3, dur: 0.6, type: 'triangle' });
  const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = S.calm ? 0.2 : 0.55; requestAnimationFrame(() => { f.style.transition = 'opacity .8s'; f.style.opacity = 0; });
  const before = SKINS.map((_, i) => SKINS[i].cond(stats));
  const sc = score(), m = Math.floor(s), newBest = m > stats.best;
  if (!botOn) {
    stats.flights++; stats.crashes++; stats.moths += eaten; stats.grazes += grazes; stats.veils += veils;
    stats.best = Math.max(stats.best, m); stats.bestScore = Math.max(stats.bestScore, sc);
    stats.bestMoths = Math.max(stats.bestMoths, eaten); stats.bestGrazes = Math.max(stats.bestGrazes, grazes);
    stats.zone = Math.max(stats.zone, zoneIdx(s) + 1); saveStats();
    dataSave({ v: VERSION, at: new Date().toISOString().slice(0, 10), m, zone: zoneIdx(s) + 1, hit: what, t: Math.round(flightT), clicks, moths: eaten, grazes, veils, score: sc });
  }
  const fresh = SKINS.filter((k, i) => !before[i] && k.cond(stats)).map((k) => k.name);
  const names = { wall: 'the cave wall', spike: 'a spike', pillar: 'a pillar', veil: 'a red veil' };
  $('#overTitle').textContent = newBest && !botOn ? 'New best!' : 'Crashed';
  $('#overText').innerHTML = `You hit ${names[what] || 'rock'} at <b>${m} m</b> in ${zoneOf(s).name}.<br>${eaten} moths · ${grazes} grazes · score <b>${sc}</b><br><span class="ver">Best ${stats.best} m · best score ${stats.bestScore}</span>` + (fresh.length ? `<br><span style="color:var(--gold)">New dots unlocked: ${fresh.join(', ')}</span>` : '');
  setTimeout(() => { if (state === 'dead') { state = 'over'; show('over'); $('#hud').classList.remove('on'); } }, 1100);
}

// ---------- gameplay data (on this device only) ----------
const DATA_KEY = 'flightData';
const dataLoad = () => { const d = store.get(DATA_KEY, []); return Array.isArray(d) ? d : []; };
function dataSave(r) { const d = dataLoad(); d.push(r); while (d.length > 150) d.shift(); store.set(DATA_KEY, d); }
function dataSummary(list) {
  if (!list.length) return null;
  const sm = { n: list.length, best: 0, avg: 0, hits: {}, zones: {}, clicksPerMin: 0, moths: 0 };
  let ct = 0;
  for (const r of list) {
    sm.best = Math.max(sm.best, r.m); sm.avg += r.m / list.length; sm.hits[r.hit] = (sm.hits[r.hit] || 0) + 1;
    sm.zones[r.zone] = (sm.zones[r.zone] || 0) + 1; sm.moths += r.moths / list.length;
    if (r.t > 0) { sm.clicksPerMin += (r.clicks / r.t) * 60; ct++; }
  }
  if (ct) sm.clicksPerMin /= ct;
  return sm;
}

// ---------- screens ----------
let prevScreen = 'title', settingsFrom = 'title', dataFrom = 'title', prevSettings = 'title';
function show(id) { hideScreens(); $('#' + id).classList.add('on'); const f = $('#' + id).querySelector('.btn.big, .btn'); if (f && !isTouch) f.focus({ preventScroll: true }); }
function hideScreens() { document.querySelectorAll('.screen').forEach((x) => x.classList.remove('on')); }
function pause() { if (state !== 'play') return; state = 'paused'; drag = null; stick = { x: 0, y: 0 }; joy.style.display = 'none'; ptrs.clear(); show('pause'); }
function resume() { state = 'play'; hideScreens(); $('#hud').classList.add('on'); if (A.ctx) A.ctx.resume(); cv.focus({ preventScroll: true }); last = performance.now(); }
function toTitle() { state = 'title'; resetWorld(); s = 0; $('#hud').classList.remove('on'); show('title'); updateBest(); }
function updateBest() { $('#best').textContent = stats.best ? `Best ${stats.best} m · best score ${stats.bestScore} · ${stats.moths} moths eaten` : ''; }
function renderChangelog() {
  const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  let html = '', inList = false;
  for (const line of (window.ECHO_CHANGELOG || '').split('\n')) {
    if (line.startsWith('## ')) { if (inList) { html += '</ul>'; inList = false; } html += '<h3>' + fmt(line.slice(3)) + '</h3>'; }
    else if (line.startsWith('- ')) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + fmt(line.slice(2)) + '</li>'; }
  }
  if (inList) html += '</ul>';
  $('#clBody').innerHTML = html;
}
renderChangelog();
document.querySelectorAll('[data-cl]').forEach((b) => (b.onclick = () => { prevScreen = $('#pause').classList.contains('on') ? 'pause' : $('#settings').classList.contains('on') ? 'settings' : 'title'; if (prevScreen === 'settings') prevSettings = settingsFrom; show('changelog'); }));
function renderDots() {
  const g = $('#dotsGrid'); g.innerHTML = '';
  const n = SKINS.filter((_, i) => isUnlocked(i)).length;
  $('#dotsInfo').textContent = n + ' of ' + SKINS.length + ' unlocked' + (S.dev ? ' (dev mode is on)' : '') + '. Tap one to use it.';
  SKINS.forEach((sk, i) => {
    const b = document.createElement('button'); b.className = 'dotBtn' + (i === skin ? ' on' : '') + (isUnlocked(i) ? '' : ' locked');
    const c = document.createElement('canvas'); c.width = c.height = 96; drawPreview(c, i, isUnlocked(i) ? '#7fe6ff' : '#55707c');
    const nm = document.createElement('span'); nm.textContent = sk.name;
    const rq = document.createElement('small'); rq.textContent = isUnlocked(i) ? (i === skin ? 'In use' : 'Unlocked') : sk.req;
    b.append(c, nm, rq); b.setAttribute('aria-label', sk.name + (isUnlocked(i) ? '' : ', locked: ' + sk.req));
    b.onclick = () => { if (!isUnlocked(i)) return; skin = i; store.set('skinId', sk.id); applySkin(); renderDots(); };
    g.appendChild(b);
  });
}
function renderData() {
  const sm = dataSummary(dataLoad()), body = $('#dataBody');
  if (!sm) { body.innerHTML = '<p>No flights recorded yet. Fly once and come back.</p>'; return; }
  const hits = Object.entries(sm.hits).map(([k, v]) => v + ' ' + k).join(', ');
  let h = `<p><b>${sm.n}</b> flights · best <b>${sm.best} m</b> · average <b>${Math.round(sm.avg)} m</b> · ${sm.moths.toFixed(1)} moths a flight · ${sm.clicksPerMin.toFixed(0)} clicks a minute<br>Crashed into: ${hits}</p>`;
  h += '<table class="dt"><thead><tr><th>Zone reached</th><th>Flights</th></tr></thead><tbody>';
  for (const [z, v] of Object.entries(sm.zones)) h += `<tr><td>${z} · ${ZONES[(z - 1) % ZONES.length].name}</td><td>${v}</td></tr>`;
  body.innerHTML = h + '</tbody></table>';
}
$('#dotsBtn').onclick = () => { prevScreen = 'title'; renderDots(); show('dots'); };
$('#dataBtn').onclick = () => { renderData(); $('#dataMsg').textContent = ''; dataFrom = prevScreen; prevScreen = 'settings'; show('pdata'); };
$('#dataCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(JSON.stringify({ game: 'echo', version: VERSION, flights: dataLoad() })); $('#dataMsg').textContent = 'Copied ' + dataLoad().length + ' flights.'; }
  catch { $('#dataMsg').textContent = 'Copy was blocked here. Try again on the website.'; }
};
$('#dataClear').onclick = () => { const b = $('#dataClear'); if (b.dataset.sure) { store.set(DATA_KEY, []); renderData(); b.textContent = 'Clear'; delete b.dataset.sure; $('#dataMsg').textContent = 'Cleared.'; } else { b.dataset.sure = '1'; b.textContent = 'Tap again to clear'; } };
$('#playBtn').onclick = begin;
$('#howBtn').onclick = () => { prevScreen = 'title'; show('how'); };
$('#setBtn').onclick = () => { prevScreen = 'title'; settingsFrom = 'title'; show('settings'); };
$('#pHowBtn').onclick = () => { prevScreen = 'pause'; show('how'); };
$('#pSetBtn').onclick = () => { prevScreen = 'pause'; settingsFrom = 'pause'; show('settings'); };
document.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => {
  if ($('#pdata').classList.contains('on')) { show('settings'); prevScreen = dataFrom; return; }
  if ($('#changelog').classList.contains('on') && prevScreen === 'settings') { show('settings'); prevScreen = prevSettings; return; }
  show(prevScreen);
}));
$('#pauseBtn').onclick = (e) => { e.stopPropagation(); pause(); };
$('#resumeBtn').onclick = resume;
$('#restartBtn').onclick = begin;
$('#quitBtn').onclick = toTitle;
$('#retryBtn').onclick = begin;
$('#overQuit').onclick = toTitle;
const sDens = $('#sDens'), sSize = $('#sSize'), sVol = $('#sVol'), sSens = $('#sSens'), sCalm = $('#sCalm'), sTouch = $('#sTouch'), sDev = $('#sDev');
sDens.value = S.dens; sSize.value = S.psize; sVol.value = S.vol; sSens.value = S.sens; sCalm.checked = S.calm; sTouch.checked = S.touchUI; sDev.checked = !!S.dev;
sDens.oninput = () => { S.dens = +sDens.value; store.set('dens', S.dens); resize(); };
sSize.oninput = () => { S.psize = +sSize.value; store.set('psize', S.psize); resize(); };
sVol.oninput = () => { setVol(+sVol.value); store.set('vol', S.vol); };
sSens.oninput = () => { S.sens = +sSens.value; store.set('sens', S.sens); };
sCalm.onchange = () => { S.calm = sCalm.checked; store.set('calm', S.calm); };
sTouch.onchange = () => { S.touchUI = sTouch.checked; store.set('touchUI', S.touchUI); };
sDev.onchange = () => { S.dev = sDev.checked; store.set('dev', S.dev); applySkin(); };
if (isTouch) sTouch.closest('label').style.display = 'none';
updateBest();

// ---------- loop ----------
let last = performance.now(), T = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state !== 'paused') { T += dt; U.uTime.value = T; }
  if (state === 'play') step(dt);
  else if (state === 'dead') deadT += dt;
  else if (state === 'title') idle(dt);
  if (state !== 'paused') { syncChunks(); updMoths(dt); }
  placeCam();
  if (A.ctx) { const f = fwd(); setListener(px, py, -s, f[0], f[1], f[2]); updWind(); }
  if (state === 'play' || state === 'dead') hud();
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#msg').classList.remove('on'); }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function placeCam() {
  const la = 8, ox = px - cx(s), oy = py - cy(s);
  camera.position.set(px, py, -s);
  camera.up.set(Math.sin(-vx * 0.035), 1, 0);
  camera.lookAt(cx(s + la) + ox * 0.8, cy(s + la) + oy * 0.8, -(s + la));
}
let hudKey = '';
function hud() {
  const z = zoneOf(s), k = Math.floor(s) + '|' + z.i + '|' + Math.floor(charges) + '|' + eaten;
  if (k === hudKey) return; hudKey = k;
  $('#dist').textContent = Math.floor(s) + ' m';
  $('#zone').textContent = (z.i + 1) + ' · ' + z.name;
  $('#pips').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < Math.floor(charges)));
  $('#mothN').textContent = eaten ? eaten + (eaten === 1 ? ' moth' : ' moths') : '';
  $('#clickBtn').classList.toggle('empty', charges < 1);
}
function updMoths(dt) {
  for (const m of moths) {
    if (m.eaten) continue;
    m.ph += dt * 9; m.obj.position.set(m.x + Math.sin(m.ph * 0.3) * 0.3, m.y + Math.sin(m.ph) * 0.12, -m.s);
    m.lit = Math.max(m.lit - dt * 0.5, 0);
    const b = litAt(m.x, m.y, -m.s); if (b > 0.12) m.lit = Math.min(1.7, Math.max(m.lit, b * 1.5));
    m.obj.material.uniforms.uBase.value = m.lit;
    if (A.ctx && state === 'play' && m.s > s && m.s - s < 30) { // faint flutter you can hear
      m.tick -= dt; if (m.tick <= 0) { m.tick = 0.5 + Math.random() * 0.5; tone(5200 + Math.random() * 800, { vol: 0.03, dur: 0.02, wet: 0.2, pan: panner(m.x, m.y, -m.s) }); }
    }
  }
}
function step(dt) {
  flightT += dt;
  let ix = stick.x, iy = stick.y;
  if (keys.ArrowLeft || keys.KeyA) ix = -1; if (keys.ArrowRight || keys.KeyD) ix = 1;
  if (keys.ArrowUp || keys.KeyW) iy = 1; if (keys.ArrowDown || keys.KeyS) iy = -1;
  if (botOn) [ix, iy] = botSteer();
  const lat = 7.5;
  vx += (ix * lat - vx) * Math.min(1, dt * 7); vy += (iy * lat - vy) * Math.min(1, dt * 7);
  const ds = hold ? 0 : speed * dt, s1 = s; s += ds;
  // drift with the cave so curves you can't see don't push you into walls
  px += vx * dt + (cx(s) - cx(s1)); py += vy * dt + (cy(s) - cy(s1));
  speed = Math.min(30, 13 + s * 0.016);
  wingT -= dt; if (wingT <= 0) { wingT = 0.5; wingbeat(); }
  if (charges < MAXC) { rech += dt; if (rech > RECH) { rech = 0; charges += 1; } }
  const zi = zoneIdx(s); if (zi !== lastZone) { lastZone = zi; const z = zoneOf(s); say(z.name, 3); tone(330, { vol: 0.12, dur: 2.2, at: 0.3, wet: 1.5 }); tone(495, { vol: 0.08, dur: 2.2, at: 0.5, wet: 1.5 }); pulse(px, py, -s, { range: 45, str: 1, speed: 30, fade: 0.8, col: [0.7, 0.9, 1] }); }
  if (flightT > 6 && $('#hint').textContent) hint('');
  // collisions and grazes
  const wallGap = rad(s) * 0.9 - 0.25 - Math.hypot(px - cx(s), py - cy(s));
  if (wallGap < 0) return crash('wall');
  for (const o of obst) {
    if (Math.abs(o.s - s) > 2.5) continue;
    const passed = o.s <= s && o.s > s1 - 0.001;
    if (o.t === 'veil') {
      if (passed) { if (Math.hypot(px - o.hx, py - o.hy) > o.hole - 0.3) return crash('veil'); veils++; tone(880, { vol: 0.07, dur: 0.3, wet: 1 }); }
      continue;
    }
    const dx = o.bx - o.ax, dy = o.by - o.ay, L2 = dx * dx + dy * dy;
    const u = clamp(((px - o.ax) * dx + (py - o.ay) * dy) / L2, 0, 1);
    const qx = o.ax + dx * u, qy = o.ay + dy * u, d = Math.hypot(px - qx, py - qy, -s - o.az);
    const clear = d - (o.r0 + (o.r1 - o.r0) * u + 0.22);
    if (clear < 0) return crash(o.t);
    if (clear < 0.75) o.near = true;
    if (passed && o.near && !o.grazed) { o.grazed = true; grazes++; hiss(0.25, { f: 1800, to: 600, vol: 0.12, wet: 0.4 }); }
  }
  for (const m of moths) {
    if (m.eaten) continue;
    if (Math.abs(m.s - s) < 1 && Math.hypot(px - m.x, py - m.y) < 1.15) {
      m.eaten = true; m.obj.visible = false; eaten++; charges = Math.min(MAXC, charges + 1);
      tone(1320 + (eaten % 5) * 165, { vol: 0.12, dur: 0.25, wet: 0.8 });
    }
  }
}
function idle(dt) {
  s += 9 * dt; px = cx(s); py = cy(s); vx = 0;
  wingT -= dt; if (wingT <= 0) { wingT = 1.1; pulse(px, py, -s, { range: 55, str: 1.1, speed: 70, fade: 1, col: [0.55, 0.95, 1], dir: fwd(), cone: 0.72 }); }
}

// ---------- test bot (debug only): knows only rock that a click or wingbeat has lit ----------
const known = new Set();
function botSteer() {
  // learn what is lit now
  for (const o of obst) if (!known.has(o) && o.s > s && o.s - s < 60) {
    const x = o.t === 'veil' ? o.hx : (o.ax + o.bx) / 2, y = o.t === 'veil' ? o.hy : (o.ay + o.by) / 2;
    if (litAt(x, y, -o.s) > 0.25) known.add(o);
  }
  if (charges >= 1 && (bot.clickEvery ? (flightT % bot.clickEvery) < 0.02 : charges >= 2)) click();
  // pick a target in the cross-section 10 m ahead: path centre, pulled to veil holes, pushed off known rock
  const la = s + 3;
  let tx = cx(la), ty = cy(la);
  for (const o of known) {
    if (o.s < s - 1 || o.s > s + 16) continue;
    if (o.t === 'veil') { tx = o.hx; ty = o.hy; break; }
    const dx = o.bx - o.ax, dy = o.by - o.ay, L2 = dx * dx + dy * dy;
    const u = clamp(((tx - o.ax) * dx + (ty - o.ay) * dy) / L2, 0, 1), qx = o.ax + dx * u, qy = o.ay + dy * u;
    let ax = tx - qx, ay = ty - qy, d = Math.hypot(ax, ay) || 0.01;
    const need = o.r0 + (o.r1 - o.r0) * u + 1.3;
    if (d < need) { if (d < 0.05) { ax = -dy; ay = dx; d = Math.hypot(ax, ay); } tx += (ax / d) * (need - d); ty += (ay / d) * (need - d); }
  }
  const ex = tx - px, ey = ty - py, k = 0.6;
  return [clamp(ex * k, -1, 1), clamp(ey * k, -1, 1)];
}
const bot = { clickEvery: 0 };
let god = false, hold = false;
requestAnimationFrame(frame);
if (DEBUG) {
  window.EchoDebug = {
    begin, click, crash, pause, resume, pulse,
    get state() { return state; }, get s() { return s; }, get player() { return { px, py, vx, vy, speed, charges }; }, get obst() { return obst; }, get stats() { return stats; },
    set stick(v) { stick = v; }, set god(v) { god = v; }, set hold(v) { hold = v; }, setS(v) { s = v; px = cx(v); py = cy(v); },
    // fast headless runs: n flights, returns metres reached and what was hit
    runs(n = 5, opt = {}) {
      Object.assign(bot, opt); botOn = true; const res = [];
      for (let r = 0; r < n; r++) {
        begin(); known.clear(); hideScreens();
        let t = 0; const h = 1 / 60;
        while (state === 'play' && t < (opt.maxT || 300)) { T += h; U.uTime.value = T; placeCam(); step(h); syncChunks(); t += h; }
        res.push({ m: Math.floor(s), hit: state === 'play' ? 'timeout' : $('#overText').textContent.split(' at ')[0].replace('You hit ', ''), moths: eaten, grazes, clicks });
        state = 'title';
      }
      botOn = false; toTitle(); return res;
    },
  };
}
