// Flood your town: real place -> glass tank diorama -> GPU shallow-water flood.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const VERSION = '0.6.0';
const $ = (id) => document.getElementById(id);
const PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tick = () => new Promise((r) => requestAnimationFrame(() => r()));

// ---------------------------------------------------------------- settings
const LIQUIDS = {
  clear: { name: 'Clear water', sh: [0.36, 0.83, 0.91], dp: [0.03, 0.22, 0.43], murk: 0.35, glow: 0 },
  flood: { name: 'Muddy flood', sh: [0.62, 0.55, 0.38], dp: [0.25, 0.2, 0.12], murk: 1.0, glow: 0 },
  toxic: { name: 'Toxic slime', sh: [0.55, 1.0, 0.3], dp: [0.08, 0.4, 0.05], murk: 0.8, glow: 0.35 },
  choc: { name: 'Chocolate', sh: [0.5, 0.3, 0.17], dp: [0.22, 0.11, 0.05], murk: 1.4, glow: 0 },
  lava: { name: 'Lava', sh: [1.0, 0.75, 0.2], dp: [0.8, 0.12, 0.02], murk: 2.0, glow: 0.9 },
};
const SETS = [
  { g: 'Game' },
  { k: 'mode', lab: 'Style', sub: 'Arcade: weak buildings, giant waves, comets, ducks, damage bill and missions. Realistic: real strengths, no extras.', type: 'select', opts: [['arcade', 'Arcade (big and silly)'], ['real', 'Realistic']], def: 'arcade' },
  { k: 'sound', lab: 'Sound', type: 'check', def: true },
  { k: 'vol', lab: 'Volume', type: 'range', min: 0, max: 1, step: 0.05, def: 0.6, fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'shake', lab: 'Screen shake', type: 'check', def: true },
  { k: 'tod', lab: 'Time of day', sub: 'At night every window lights up, and goes dark when its building falls or floods.', type: 'select', opts: [['day', 'Day'], ['dusk', 'Sunset'], ['night', 'Night']], def: 'day' },
  { g: 'Map (rebuild to apply)' },
  { k: 'area', lab: 'Area size', sub: 'Width of the square that gets built. 1 mile is about 1.6 km.', type: 'range', min: 400, max: 3200, devMax: 10000, step: 100, def: 1600, fmt: (v) => fmtDist(v), fetch: 1 },
  { k: 'img', lab: 'Satellite detail', type: 'select', opts: [[16, 'Low'], [17, 'Medium'], [18, 'High']], dev: [[19, 'Max (dev)']], def: 18, fetch: 1 },
  { k: 'terrZ', lab: 'Terrain detail', type: 'select', opts: [[12, 'Low'], [13, 'Medium'], [14, 'High']], dev: [[15, 'Max (dev)']], def: 14, fetch: 1 },
  { k: 'exag', lab: 'Hill exaggeration', type: 'range', min: 0.5, max: 4, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) + '×', rebuild: 1 },
  { k: 'bscale', lab: 'Building height', type: 'range', min: 0.5, max: 3, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) + '×', rebuild: 1 },
  { k: 'wall', lab: 'Glass wall height', sub: 'How high the tank walls go above the highest ground.', type: 'range', min: 10, max: 200, devMax: 1000, step: 5, def: 60, fmt: (v) => v + ' m', rebuild: 1 },
  { g: 'Water' },
  { k: 'res', lab: 'Water resolution', sub: 'Grid size of the water simulation. Higher = finer streets, slower.', type: 'select', opts: [[256, 'Low (256)'], [384, 'Medium (384)'], [512, 'High (512)'], [768, 'Very high (768)'], [1024, 'Ultra (1024)']], dev: [[1536, '1536 (dev)'], [2048, '2048 (dev)'], [3072, 'Max 3072 (dev)']], def: 768, rebuild: 1 },
  { k: 'speed', lab: 'Simulation speed', sub: 'Steps per frame. Faster flooding costs more GPU.', type: 'range', min: 1, max: 16, devMax: 60, step: 1, def: 8, fmt: (v) => v + ' steps' },
  { k: 'tapR', lab: 'Tap stream width', type: 'range', min: 4, max: 60, step: 1, def: 14, fmt: (v) => v + ' m' },
  { k: 'wave', lab: 'Tsunami size', type: 'range', min: 0.2, max: 3, devMax: 10, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) + '×' },
  { k: 'rain', lab: 'Rain strength', type: 'range', min: 1, max: 300, step: 1, def: 40, fmt: (v) => v + ' mm/min' },
  { k: 'drain', lab: 'Drain speed', sub: 'How fast water soaks away when Drain is on.', type: 'range', min: 0.1, max: 6, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) + ' m/min' },
  { k: 'fric', lab: 'Thickness', sub: 'Low = runny water, high = slow syrup.', type: 'range', min: 0, max: 1, step: 0.01, def: 0.15, fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'liq', lab: 'Liquid', type: 'select', opts: Object.entries(LIQUIDS).map(([k, v]) => [k, v.name]), def: 'clear' },
  { k: 'murk', lab: 'Murkiness', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5, fmt: (v) => Math.round(v * 100) + '%' },
  { g: 'Destruction' },
  { k: 'collapse', lab: 'Buildings can collapse', sub: 'Strong, deep currents knock buildings down. The water then flows through the rubble.', type: 'check', def: true },
  { k: 'bstr', lab: 'Building strength', type: 'range', min: 0.2, max: 4, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) + '×' },
  { g: 'Display' },
  { k: 'drops', lab: 'Rain drops', type: 'select', opts: [[0, 'Off'], [8000, 'Some'], [20000, 'Lots'], [40000, 'Downpour']], dev: [[120000, 'Max (dev)']], def: 20000 },
  { k: 'caus', lab: 'Underwater light (caustics)', type: 'check', def: true },
  { k: 'lightning', lab: 'Lightning flashes', sub: 'Turn off if flashing light bothers you.', type: 'check', def: true },
  { k: 'pr', lab: 'Render sharpness', type: 'select', opts: [[0.75, 'Fast'], [1, 'Normal'], [1.5, 'Sharp'], [2, 'Max']], def: 1.5 },
  { k: 'glass', lab: 'Show glass tank', type: 'check', def: true },
  { k: 'bld', lab: 'Show buildings', sub: 'Hidden buildings still block water.', type: 'check', def: true },
  { k: 'stats', lab: 'Show flood stats', type: 'check', def: true },
  { g: 'Developer' },
  { k: 'dev', lab: 'Developer mode', sub: 'Unlocks max map size (10 km), max satellite and terrain detail, water resolution up to 3072 and up to 60 sim steps. Can be very slow or run out of memory.', type: 'check', def: false },
];
const S = {};
// phones: lighter defaults (a player's saved choices still win)
const PHONE = (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) && Math.min(window.screen.width, window.screen.height) < 900;
if (PHONE) {
  const PD = { area: 1200, img: 17, terrZ: 13, res: 256, speed: 4, drops: 8000, pr: 1, wall: 50 };
  for (const s of SETS) if (s.k in PD) s.def = PD[s.k];
}
function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('fyt.settings') || '{}'); } catch (e) {}
  for (const s of SETS) if (s.k) S[s.k] = saved[s.k] !== undefined ? saved[s.k] : s.def;
  S.flow = saved.flow !== undefined ? saved.flow : 0.6;
  clampSettings();
}
function saveSettings() { try { localStorage.setItem('fyt.settings', JSON.stringify(S)); } catch (e) {} }
function clampSettings() {
  for (const s of SETS) {
    if (!s.k) continue;
    if (s.type === 'range') S[s.k] = clamp(+S[s.k], s.min, S.dev && s.devMax ? s.devMax : s.max);
    if (s.type === 'select') {
      const all = s.opts.concat(S.dev && s.dev ? s.dev : []);
      if (!all.some((o) => String(o[0]) === String(S[s.k]))) S[s.k] = s.def;
      if (typeof s.def === 'number') S[s.k] = +S[s.k];
    }
  }
}
const flowM3 = () => Math.round(500 * Math.pow(1000, S.flow)); // 500 .. 500,000 m3/s (a magic tap)
function fmtDist(m) { return m >= 1000 ? (m / 1000).toFixed(1) + ' km (' + (m / 1609).toFixed(2) + ' mi)' : m + ' m'; }
function fmtNum(v) { return v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? Math.round(v / 1e3) + 'k' : Math.round(v).toString(); }

// ---------------------------------------------------------------- play data (Claude artifact db only)
const TL = {
  db: null,
  d: { v: VERSION, sid: Math.random().toString(36).slice(2, 12), t0: new Date().toISOString(), loads: [], secs: 0, tapOns: 0, tapMoves: 0, rain: 0, storms: 0, waves: 0, collapsed: 0, rebuilds: 0, drains: 0, empties: 0, poured: 0, maxFlooded: 0, maxDepth: 0, fps: 0, input: { key: 0, mouse: 0, touch: 0 }, screen: innerWidth + 'x' + innerHeight, errors: [] },
  t0: performance.now(), last: 0,
  async init() {
    try { if (!window.claude || !window.claude.use) return; const db = await window.claude.use('db'); if (db) this.db = db; } catch (e) {}
  },
  save() {
    const d = this.d; d.secs = Math.round((performance.now() - this.t0) / 1000);
    if (d.secs < 3) return;
    try { if (window.cgKit && window.cgKit.usage) window.cgKit.usage({ secs: d.secs, loads: d.loads.length, src: d.loads.map((l) => l.src).join(','), tapOns: d.tapOns, storms: d.storms, waves: d.waves, collapsed: d.collapsed, maxFlooded: d.maxFlooded, fps: d.fps, res: S.res }); } catch (e) {}
    if (!this.db) return;
    try { this.db.collection('sessions').doc(d.sid).set(JSON.parse(JSON.stringify(d))).catch(() => {}); } catch (e) {}
  },
  err(m) { if (this.d.errors.length < 20) this.d.errors.push(String(m).slice(0, 160)); },
};
addEventListener('pagehide', () => TL.save());
document.addEventListener('visibilitychange', () => { if (document.hidden) TL.save(); });
setInterval(() => TL.save(), 120000);
addEventListener('pointerdown', (e) => { TL.d.input[e.pointerType === 'touch' ? 'touch' : 'mouse']++; }, true);
addEventListener('keydown', () => { TL.d.input.key++; }, true);

// ---------------------------------------------------------------- mercator helpers
const lon2px = (lon, z) => ((lon + 180) / 360) * 256 * 2 ** z;
const lat2px = (lat, z) => { const s = Math.sin((lat * PI) / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * PI)) * 256 * 2 ** z; };
const px2lon = (x, z) => (x / (256 * 2 ** z)) * 360 - 180;
const px2lat = (y, z) => { const n = PI - (2 * PI * y) / (256 * 2 ** z); return (180 / PI) * Math.atan(Math.sinh(n)); };
const mpp = (lat, z) => (156543.03392 * Math.cos((lat * PI) / 180)) / 2 ** z;
const ESRI = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
const ESRI_LBL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`;
const TERR = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

async function fetchT(url, opt = {}, ms = 25000) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { ...opt, signal: ac.signal, mode: 'cors' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; } finally { clearTimeout(t); }
}
async function fetchBitmap(url) { const r = await fetchT(url); return await createImageBitmap(await r.blob()); }
async function pool(items, n, fn) { let i = 0; const run = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: n }, run)); }

// ---------------------------------------------------------------- UI basics
let screen = 'title', attract = false;
function show(id) {
  screen = id;
  for (const s of ['title', 'pick', 'load']) $(s).classList.toggle('on', s === id);
  $('game').style.display = id === 'game' ? 'block' : 'none';
  if (id !== 'title' && attract) { attract = false; if (controls) controls.autoRotate = false; }
  if (id === 'title' && world && !attract) { attract = true; controls.autoRotate = true; }
  $('tl').style.display = id === 'load' ? 'none' : 'flex';
  if (id === 'pick') { requestAnimationFrame(() => { PM.resize(); }); }
}
for (const id of ['verT', 'verS']) { $(id).firstElementChild.textContent = 'v' + VERSION; $(id).onclick = () => openModal('clM'); }
$('clBody').textContent = (window.FYT_CHANGELOG || 'No changelog.').trim();
let modalOpen = null, modalReturn = null;
function openModal(id) { if (modalOpen) $(modalOpen).classList.remove('on'); modalReturn = document.activeElement; modalOpen = id; $(id).classList.add('on'); const b = $(id).querySelector('.pri'); if (b) b.focus(); }
function closeModal() { if (!modalOpen) return; const id = modalOpen; $(id).classList.remove('on'); modalOpen = null; if (id === 'setM') onSettingsClosed(); if (modalReturn && modalReturn.focus) modalReturn.focus(); }
$('clClose').onclick = closeModal; $('setClose').onclick = closeModal;
for (const m of document.querySelectorAll('.modal')) m.addEventListener('pointerdown', (e) => { if (e.target === m) closeModal(); });

// settings UI
let setSnap = null;
function buildSettingsUI() {
  clampSettings();
  const b = $('setBody'); b.innerHTML = '';
  for (const s of SETS) {
    if (s.g) { if (s.g === 'Developer' || true) { const h = document.createElement('h3'); h.textContent = s.g; b.appendChild(h); } continue; }
    const row = document.createElement('div'); row.className = 'set';
    const lab = document.createElement('div'); lab.className = 'lab'; lab.textContent = s.lab; row.appendChild(lab);
    const val = document.createElement('div'); val.className = 'val'; row.appendChild(val);
    let input;
    if (s.type === 'range') {
      input = document.createElement('input'); input.type = 'range'; input.min = s.min; input.max = S.dev && s.devMax ? s.devMax : s.max; input.step = s.step; input.value = S[s.k];
      const upd = () => { val.textContent = s.fmt(+input.value); };
      input.oninput = () => { S[s.k] = +input.value; upd(); liveApply(); }; upd();
      if (S.dev && s.devMax) { const t = document.createElement('span'); t.className = 'devtag'; t.textContent = 'DEV MAX'; lab.appendChild(t); }
    } else if (s.type === 'select') {
      input = document.createElement('select');
      for (const [v, n] of s.opts.concat(S.dev && s.dev ? s.dev : [])) { const o = document.createElement('option'); o.value = v; o.textContent = n; input.appendChild(o); }
      input.value = S[s.k];
      input.onchange = () => { S[s.k] = typeof s.def === 'number' ? +input.value : input.value; liveApply(); };
    } else {
      input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!S[s.k];
      input.onchange = () => { S[s.k] = input.checked; if (s.k === 'dev') { clampSettings(); buildSettingsUI(); } liveApply(); };
    }
    input.setAttribute('aria-label', s.lab);
    if (s.type === 'range') { row.appendChild(input); } else { val.textContent = ''; row.replaceChild(input, val); }
    if (s.sub) { const sub = document.createElement('div'); sub.className = 'sub'; sub.textContent = s.sub; row.appendChild(sub); }
    b.appendChild(row);
  }
}
function openSettings() { setSnap = JSON.stringify(S); buildSettingsUI(); openModal('setM'); }
$('setBtn0').onclick = openSettings; $('setBtn').onclick = openSettings;
$('setReset').onclick = () => { const dev = S.dev; for (const s of SETS) if (s.k) S[s.k] = s.def; S.dev = dev; buildSettingsUI(); liveApply(); };
function onSettingsClosed() {
  saveSettings();
  if (!world || !setSnap) return;
  const old = JSON.parse(setSnap);
  const needFetch = SETS.some((s) => s.fetch && old[s.k] !== S[s.k]);
  const needBuild = SETS.some((s) => s.rebuild && old[s.k] !== S[s.k]);
  if (needFetch) toast('Map settings changed: open Menu > Rebuild to apply them.');
  else if (needBuild) rebuild(false);
}
function liveApply() {
  saveSettings(); SND.vol(); if (typeof U !== 'undefined') { U.topple.value = S.mode !== 'real' ? 1 : 0; if (S.tod !== setTod.last) { setTod.last = S.tod; setTod(S.tod); } }
  if (renderer) renderer.setPixelRatio(Math.min(devicePixelRatio || 1, S.pr));
  if (world) {
    if (world.glass) world.glass.visible = S.glass;
    if (world.bld) world.bld.visible = S.bld;
    setLiquid(); setWeather(world.weather, true);
  }
  $('stats').style.display = S.stats ? '' : 'none';
}
let toastT = 0;
function toast(msg) { const h = $('hint'); h.textContent = msg; h.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { h.style.display = 'none'; }, 5000); }

// ---------------------------------------------------------------- location picker
const PRESETS = [
  { id: 'venice', name: 'Venice', lat: 45.4372, lon: 12.3346 },
  { id: 'manhattan', name: 'Manhattan', lat: 40.7549, lon: -73.984 },
  { id: 'amsterdam', name: 'Amsterdam', lat: 52.3731, lon: 4.8922 },
  { id: 'london', name: 'Westminster, London', lat: 51.5007, lon: -0.1246 },
  { id: 'sf', name: 'San Francisco', lat: 37.7946, lon: -122.3999 },
  { id: 'paris', name: 'Paris', lat: 48.8546, lon: 2.3477 },
  { id: 'hongkong', name: 'Hong Kong', lat: 22.281, lon: 114.1588 },
  { id: 'rio', name: 'Rio de Janeiro', lat: -22.9068, lon: -43.1729 },
];
const PM = {
  z: 15, cx: 0, cy: 0, tiles: new Map(), fails: 0, ok: 0, name: 'Venice', src: 'venice',
  cv: null, ctx: null, w: 0, h: 0, dpr: 1,
  set(lat, lon, z, name, src) { this.z = z || this.z; this.cx = lon2px(lon, this.z); this.cy = lat2px(lat, this.z); if (name) this.name = name; this.src = src || 'map'; this.draw(); },
  center() { return { lat: px2lat(this.cy, this.z), lon: px2lon(this.cx, this.z) }; },
  resize() { const r = this.cv.getBoundingClientRect(); this.dpr = Math.min(devicePixelRatio || 1, 2); this.w = r.width; this.h = r.height; this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr); this.draw(); },
  img(url) {
    let im = this.tiles.get(url);
    if (!im) {
      im = new Image(); im.onload = () => { this.ok++; this.draw(); }; im.onerror = () => { this.fails++; im.bad = 1; this.msg(); };
      im.src = url; this.tiles.set(url, im);
      if (this.tiles.size > 600) { const k = this.tiles.keys().next().value; this.tiles.delete(k); }
    }
    return im;
  },
  msg() {
    const m = $('mapMsg');
    if (this.fails > 3 && this.ok === 0) { m.style.display = 'block'; m.textContent = "Can't reach the map servers from here. Claude test pages block outside internet, so real places only load on the website (or the file opened in a normal browser). Try the Demo town."; }
  },
  draw() {
    const c = this.ctx; if (!c || !this.w) return;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = '#101b2e'; c.fillRect(0, 0, this.w, this.h);
    const z = this.z, n = 2 ** z, x0 = this.cx - this.w / 2, y0 = this.cy - this.h / 2;
    for (const layer of [ESRI, ESRI_LBL]) {
      for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + this.h) / 256); ty++) {
        if (ty < 0 || ty >= n) continue;
        for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + this.w) / 256); tx++) {
          const wx = ((tx % n) + n) % n; const im = this.img(layer(z, wx, ty));
          const dx = tx * 256 - x0, dy = ty * 256 - y0;
          if (im.complete && im.naturalWidth) c.drawImage(im, dx, dy, 256, 256);
          else if (layer === ESRI) { c.strokeStyle = '#1d2d4a'; c.strokeRect(dx, dy, 256, 256); }
        }
      }
    }
    const lat = this.center().lat; const side = S.area / mpp(lat, z);
    c.fillStyle = 'rgba(0,0,0,.35)';
    const sx = this.w / 2 - side / 2, sy = this.h / 2 - side / 2;
    c.beginPath(); c.rect(0, 0, this.w, this.h); c.rect(sx + side, sy, -side, side); c.fill();
    c.strokeStyle = '#7fe3ff'; c.lineWidth = 2; c.strokeRect(sx, sy, side, side);
    c.fillStyle = '#7fe3ff'; c.font = '600 12px system-ui'; c.fillText(fmtDist(S.area), sx + 4, sy - 6);
  },
  zoom(d) { const nz = clamp(this.z + d, 3, 18); if (nz === this.z) return; const f = 2 ** (nz - this.z); this.cx *= f; this.cy *= f; this.z = nz; this.src = this.src === 'map' ? 'map' : this.src; this.draw(); },
};
function initPicker() {
  PM.cv = $('map'); PM.ctx = PM.cv.getContext('2d');
  new ResizeObserver(() => PM.resize()).observe($('mapWrap'));
  let drag = null;
  PM.cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; PM.cv.setPointerCapture(e.pointerId); PM.cv.style.cursor = 'grabbing'; });
  PM.cv.addEventListener('pointermove', (e) => { if (!drag) return; PM.cx -= e.clientX - drag.x; PM.cy -= e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; PM.src = 'map'; PM.name = 'Custom spot'; PM.draw(); });
  const end = () => { drag = null; PM.cv.style.cursor = 'grab'; };
  PM.cv.addEventListener('pointerup', end); PM.cv.addEventListener('pointercancel', end);
  PM.cv.addEventListener('wheel', (e) => { e.preventDefault(); PM.zoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  PM.cv.addEventListener('keydown', (e) => {
    const k = e.key, st = 80; let used = true;
    if (k === 'ArrowLeft') PM.cx -= st; else if (k === 'ArrowRight') PM.cx += st; else if (k === 'ArrowUp') PM.cy -= st; else if (k === 'ArrowDown') PM.cy += st;
    else if (k === '+' || k === '=') PM.zoom(1); else if (k === '-') PM.zoom(-1); else used = false;
    if (used) { e.preventDefault(); if (k.startsWith('Arrow')) { PM.src = 'map'; PM.name = 'Custom spot'; } PM.draw(); }
  });
  $('zin').onclick = () => PM.zoom(1); $('zout').onclick = () => PM.zoom(-1);
  const pr = $('presets');
  for (const p of PRESETS) { const b = document.createElement('button'); b.textContent = p.name; b.onclick = () => { PM.set(p.lat, p.lon, 15, p.name, p.id); }; pr.appendChild(b); }
  const db = document.createElement('button'); db.textContent = 'Demo town (offline)'; db.onclick = () => playDemo(); pr.appendChild(db);
  const ar = $('areaR');
  const upA = () => { $('areaV').textContent = fmtDist(S.area); };
  const amax = () => (S.dev ? 10000 : 3200);
  ar.value = (S.area - 400) / (amax() - 400);
  ar.oninput = () => { S.area = Math.round((400 + (+ar.value) * (amax() - 400)) / 100) * 100; upA(); PM.draw(); saveSettings(); };
  upA();
  let lastQ = 0;
  $('sForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = $('q').value.trim(); if (!q) return;
    if (performance.now() - lastQ < 1500) return; lastQ = performance.now();
    const res = $('results'); res.textContent = 'Searching…';
    try {
      const r = await fetchT('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=' + encodeURIComponent(q), {}, 12000);
      const js = await r.json(); res.textContent = '';
      if (!js.length) { res.textContent = 'Nothing found. Try a bigger place name.'; return; }
      for (const it of js) {
        const b = document.createElement('button'); b.textContent = it.display_name;
        b.onclick = () => { res.textContent = ''; PM.set(+it.lat, +it.lon, 15, it.display_name.split(',').slice(0, 2).join(','), 'search'); };
        res.appendChild(b);
      }
    } catch (err) { res.textContent = "Search couldn't reach the internet here (Claude test pages block it). Use the presets on the website, or the Demo town."; TL.err('search ' + err.message); }
  });
  $('pickBack').onclick = () => show('title');
  $('goBtn').onclick = () => { const c = PM.center(); loadPlace({ lat: c.lat, lon: c.lon, name: PM.name, src: PM.src }); };
  PM.set(PRESETS[0].lat, PRESETS[0].lon, 15, PRESETS[0].name, PRESETS[0].id);
}

// ---------------------------------------------------------------- loading UI
let loadAbort = null;
const LS = {
  steps: {},
  reset(title) { $('loadTitle').textContent = title; $('loadSteps').innerHTML = ''; this.steps = {}; this.bar(0); $('loadDemo').style.display = 'none'; },
  step(k, text, state) { let d = this.steps[k]; if (!d) { d = document.createElement('div'); $('loadSteps').appendChild(d); this.steps[k] = d; } d.textContent = text; d.className = state || ''; },
  bar(f) { const p = Math.round(clamp(f, 0, 1) * 100); $('lvl').style.height = p + '%'; $('loadPct').textContent = p + '%'; },
};
$('loadCancel').onclick = () => { if (loadAbort) loadAbort.cancelled = true; show(world ? 'game' : 'pick'); };
$('loadDemo').onclick = () => startDemo();

// ---------------------------------------------------------------- data fetching (real places)
let raw = null; // cached source data for rebuilds
async function fetchImagery(lat, lon, H, z, prog, ab) {
  const cx = lon2px(lon, z), cy = lat2px(lat, z), m = mpp(lat, z);
  const x0 = cx - H / m, x1 = cx + H / m, y0 = cy - H / m, y1 = cy + H / m;
  const maxT = renderer.capabilities.maxTextureSize;
  const size = Math.min(S.dev ? Math.min(maxT, 16384) : Math.min(maxT, PHONE ? 4096 : 8192), Math.round(x1 - x0));
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d'); c.fillStyle = '#556655'; c.fillRect(0, 0, size, size);
  const k = size / (x1 - x0); const list = [];
  for (let ty = Math.floor(y0 / 256); ty <= Math.floor(y1 / 256); ty++) for (let tx = Math.floor(x0 / 256); tx <= Math.floor(x1 / 256); tx++) list.push([tx, ty]);
  let done = 0, fails = 0;
  await pool(list, 8, async ([tx, ty]) => {
    if (ab.cancelled) return;
    try { const bm = await fetchBitmap(ESRI(z, tx, ty)); c.drawImage(bm, (tx * 256 - x0) * k, (ty * 256 - y0) * k, 256 * k + 0.5, 256 * k + 0.5); bm.close && bm.close(); }
    catch (e) { fails++; }
    done++; prog(done, list.length);
  });
  if (fails > list.length * 0.5) throw new Error('satellite tiles failed (' + fails + '/' + list.length + ')');
  return cv;
}
async function fetchElevation(lat, lon, H, z, ab) {
  const cx = lon2px(lon, z), cy = lat2px(lat, z), m = mpp(lat, z);
  const n = clamp(Math.round((2 * H) / m) + 1, 65, S.dev ? 1025 : 513);
  const x0 = cx - H / m, y0 = cy - H / m, span = (2 * H) / m;
  const tiles = new Map(); const need = [];
  for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + span) / 256); ty++) for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + span) / 256); tx++) need.push([tx, ty]);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d', { willReadFrequently: true });
  await pool(need, 6, async ([tx, ty]) => {
    if (ab.cancelled) return;
    const bm = await fetchBitmap(TERR(z, tx, ty));
    c.clearRect(0, 0, 256, 256); c.drawImage(bm, 0, 0); const id = c.getImageData(0, 0, 256, 256).data;
    const h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = id[i * 4] * 256 + id[i * 4 + 1] + id[i * 4 + 2] / 256 - 32768;
    tiles.set(tx + ',' + ty, h);
  });
  const at = (gx, gy) => { const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256); const t = tiles.get(tx + ',' + ty); if (!t) return 0; return t[(Math.floor(gy) - ty * 256) * 256 + (Math.floor(gx) - tx * 256)]; };
  const data = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const gx = x0 + (i / (n - 1)) * span - 0.5, gy = y0 + (j / (n - 1)) * span - 0.5;
    const fx = Math.floor(gx), fy = Math.floor(gy), ax = gx - fx, ay = gy - fy;
    data[j * n + i] = (at(fx, fy) * (1 - ax) + at(fx + 1, fy) * ax) * (1 - ay) + (at(fx, fy + 1) * (1 - ax) + at(fx + 1, fy + 1) * ax) * ay;
  }
  return { n, data }; // row 0 = north
}
function parseHeight(t) {
  const num = (s) => { if (s == null) return NaN; s = String(s).replace(',', '.'); const v = parseFloat(s); if (isNaN(v)) return NaN; return /ft|'/.test(s) ? v * 0.3048 : v; };
  let h = num(t.height);
  if (isNaN(h)) { const lv = num(t['building:levels']); if (!isNaN(lv)) h = lv * 3.2 + (num(t['roof:levels']) * 2.5 || 1.5); }
  if (isNaN(h)) {
    const b = t.building;
    h = { house: 7, detached: 7, semidetached_house: 7, terrace: 8, residential: 9, bungalow: 4.5, garage: 3, garages: 3, shed: 2.6, hut: 3, carport: 2.6, roof: 4, kiosk: 3, apartments: 15, commercial: 13, office: 18, retail: 9, industrial: 10, warehouse: 10, church: 18, cathedral: 30, school: 10, hospital: 20, hotel: 22, train_station: 14, stadium: 25 }[b] || 9;
  }
  return clamp(h, 2, 600);
}
async function fetchBuildings(lat, lon, H, ab, status) {
  const m = H / 111320, mlon = H / (111320 * Math.cos((lat * PI) / 180));
  const bb = [lat - m, lon - mlon, lat + m, lon + mlon].map((v) => v.toFixed(6)).join(',');
  const q = `[out:json][timeout:120];(way["building"](${bb});relation["building"]["type"="multipolygon"](${bb}););out geom qt;`;
  let lastErr;
  for (const url of OVERPASS) {
    if (ab.cancelled) return null;
    try {
      status('Buildings: asking ' + new URL(url).host + '…');
      const r = await fetchT(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 150000);
      const js = await r.json();
      if (!js.elements) throw new Error('bad reply');
      return js.elements;
    } catch (e) { lastErr = e; TL.err('overpass ' + url + ' ' + e.message); }
  }
  throw lastErr || new Error('no server');
}
function osmToBuildings(els, lat0, lon0, H) {
  const z = 20, cx = lon2px(lon0, z), cy = lat2px(lat0, z), m = mpp(lat0, z);
  const out = [];
  const ring = (geom) => geom.map((p) => [(lon2px(p.lon, z) - cx) * m, -(lat2px(p.lat, z) - cy) * m]);
  for (const el of els) {
    const t = el.tags || {};
    if (t.building === 'no' || t.building === 'construction' && !t.height) {}
    const h = parseHeight(t);
    if (el.type === 'way' && el.geometry) out.push({ pts: ring(el.geometry), h });
    else if (el.type === 'relation' && el.members) for (const mb of el.members) if (mb.role === 'outer' && mb.geometry) out.push({ pts: ring(mb.geometry), h });
  }
  return out.map((b) => ({ pts: clipSquare(b.pts, H), h: b.h })).filter((b) => b.pts.length >= 3 && Math.abs(polyArea(b.pts)) > 4);
}
function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }
function clipSquare(pts, H) {
  let p = pts.slice(); if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
  const edges = [[0, -1, H], [0, 1, H], [1, -1, H], [1, 1, H]]; // axis, sign, limit: keep sign*v <= limit
  for (const [ax, sg, lim] of edges) {
    if (!p.length) break; const o = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length]; const ina = sg * a[ax] <= lim, inb = sg * b[ax] <= lim;
      if (ina) o.push(a);
      if (ina !== inb) { const t = (lim - sg * a[ax]) / (sg * b[ax] - sg * a[ax]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    p = o;
  }
  return p;
}

async function loadPlace(place) {
  const ab = (loadAbort = { cancelled: false });
  show('load'); LS.reset('Building ' + place.name + '…');
  const H = S.area / 2, t0 = performance.now();
  const rec = { src: place.src, area: S.area, img: S.img, terrZ: S.terrZ, res: S.res, dev: S.dev, ok: false };
  TL.d.loads.push(rec);
  let fr = { img: 0, el: 0, b: 0 };
  const upBar = () => LS.bar(fr.img * 0.45 + fr.el * 0.15 + fr.b * 0.3);
  LS.step('img', 'Satellite photo…'); LS.step('el', 'Terrain heights…'); LS.step('b', 'Buildings…');
  const pImg = fetchImagery(place.lat, place.lon, H, S.img, (d, n) => { fr.img = d / n; upBar(); LS.step('img', `Satellite photo: ${d}/${n} tiles`); }, ab)
    .then((v) => { LS.step('img', 'Satellite photo', 'ok'); return v; });
  const pEl = fetchElevation(place.lat, place.lon, H, S.terrZ, ab).then((v) => { fr.el = 1; upBar(); LS.step('el', 'Terrain heights', 'ok'); return v; })
    .catch((e) => { TL.err('elev ' + e.message); LS.step('el', 'Terrain heights failed, using flat ground', 'err'); return null; });
  const pB = fetchBuildings(place.lat, place.lon, H, ab, (s) => LS.step('b', s)).then((els) => { fr.b = 1; upBar(); return els; })
    .catch((e) => { LS.step('b', "Buildings failed (" + e.message + "). Map will have no buildings.", 'err'); return null; });
  let img, el, els;
  try { [img, el, els] = await Promise.all([pImg, pEl, pB]); }
  catch (e) {
    TL.err('load ' + e.message);
    LS.step('img', "Couldn't download the satellite photo: " + e.message + '. Claude test pages block outside internet; real places work on the website.', 'err');
    $('loadDemo').style.display = 'inline-flex'; return;
  }
  if (ab.cancelled) return;
  const blds = els ? osmToBuildings(els, place.lat, place.lon, H) : [];
  if (els) LS.step('b', `Buildings: ${blds.length.toLocaleString()} found`, 'ok');
  if (!el) el = { n: 65, data: new Float32Array(65 * 65) };
  raw = { name: place.name, src: place.src, lat: place.lat, lon: place.lon, H, img, el, blds, key: [place.lat, place.lon, S.area, S.img, S.terrZ].join() };
  rec.buildings = blds.length; rec.fetchMs = Math.round(performance.now() - t0);
  await buildWorld(ab);
  rec.ok = !!world; rec.totalMs = Math.round(performance.now() - t0);
}

// ---------------------------------------------------------------- demo town (offline, procedural)
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
async function startDemo(bg) {
  const ab = (loadAbort = { cancelled: false });
  if (!bg) { show('load'); TL.d.loads.push({ src: 'demo', area: S.area, res: S.res, dev: S.dev, ok: true }); }
  LS.reset('Building Demo town…');
  const H = S.area / 2, R = rng(7), n = 257;
  const riverN = (e) => H * (0.18 * Math.sin((e / H) * 1.9 + 0.4) - 0.1 + 0.06 * Math.sin((e / H) * 5.3));
  const riverD = (e, nn) => Math.abs(nn - riverN(e));
  const rw = Math.max(28, H * 0.045);
  const data = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const e = -H + (i / (n - 1)) * 2 * H, nn = H - (j / (n - 1)) * 2 * H;
    let h = 14 + 10 * Math.sin(e / H * 2.1 + 1) * Math.cos(nn / H * 1.7) + 22 * Math.max(0, (nn / H) - 0.2) ** 2 + 6 * Math.sin(e / H * 6 + nn / H * 4);
    const d = riverD(e, nn); h -= 14 * Math.exp(-((d / (rw * 1.6)) ** 2)) + 8 * Math.exp(-((d / (rw * 5)) ** 2));
    data[j * n + i] = h;
  }
  LS.step('el', 'Hills and river', 'ok'); LS.bar(0.2); await tick();
  const size = 2048, cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
  const toPx = (e, nn) => [((e + H) / (2 * H)) * size, ((H - nn) / (2 * H)) * size];
  const id = c.createImageData(size, size), px = id.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const e = -H + (x / size) * 2 * H, nn = H - (y / size) * 2 * H, d = riverD(e, nn);
    const nz = Math.sin(x * 0.11) * Math.sin(y * 0.13) * 8 + Math.sin(x * 0.031 + y * 0.027) * 14 + (R() - 0.5) * 18;
    let r = 78 + nz, g = 104 + nz, b = 56 + nz * 0.6;
    if (d < rw) { const k = d / rw; r = 40 + 30 * k; g = 62 + 30 * k; b = 70 + 10 * k; }
    else if (d < rw * 1.25) { r = 150 + nz; g = 138 + nz; b = 108 + nz; }
    const o = (y * size + x) * 4; px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
  }
  c.putImageData(id, 0, 0);
  LS.step('img', 'Painted satellite photo', 'ok'); LS.bar(0.5); await tick();
  const block = 110, road = 16, blds = [];
  c.strokeStyle = '#6d6d6a'; c.lineWidth = (road / (2 * H)) * size;
  for (let v = -H + block / 2; v < H; v += block) {
    c.beginPath(); let a = toPx(v, -H), b2 = toPx(v, H); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    c.beginPath(); a = toPx(-H, v); b2 = toPx(H, v); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke();
  }
  for (let bx = -H + block / 2; bx < H - block / 2; bx += block) for (let by = -H + block / 2; by < H - block / 2; by += block) {
    const cxm = bx + block / 2, cym = by + block / 2; if (riverD(cxm, cym) < rw * 1.6 + block * 0.5) continue;
    const park = R() < 0.1; if (park) continue;
    const dist = Math.hypot(cxm, cym) / H; const tall = Math.max(0, 1 - dist * 1.4);
    const inner = block - road - 6, lots = R() < 0.5 ? 2 : 3;
    for (let a = 0; a < lots; a++) for (let b2 = 0; b2 < 2; b2++) {
      if (R() < 0.12) continue;
      const lw = inner / lots, lh = inner / 2, x0 = bx + road / 2 + 3 + a * lw + 2, y0 = by + road / 2 + 3 + b2 * lh + 2;
      const w = lw - 4 - R() * 6, hgt = lh - 4 - R() * 6;
      const h = 6 + R() * 8 + tall * tall * (20 + R() * 110);
      const pts = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + hgt], [x0, y0 + hgt]];
      blds.push({ pts, h });
      const g = 90 + R() * 90, rr = R() < 0.3 ? [150 + R() * 50, 80 + R() * 30, 60] : [g, g, g * 0.97];
      c.fillStyle = `rgb(${rr[0] | 0},${rr[1] | 0},${rr[2] | 0})`;
      const p0 = toPx(x0, y0 + hgt), p1 = toPx(x0 + w, y0); c.fillRect(p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1]);
    }
  }
  LS.step('b', `Buildings: ${blds.length} placed`, 'ok'); LS.bar(0.7); await tick();
  raw = { name: 'Demo town', src: 'demo', lat: 0, lon: 0, H, img: cv, el: { n, data }, blds, key: 'demo' + S.area };
  await buildWorld(ab, bg);
}

// ---------------------------------------------------------------- renderer + scene
let renderer, scene, camera, controls, world = null, sim = null, skyMesh = null;
const SUN = new THREE.Vector3(0.45, 0.8, 0.35).normalize();
// uniforms shared by every material (same objects, so one update reaches all)
const U = {
  sunDir: { value: SUN }, storm: { value: 0 }, flash: { value: 0 }, time: { value: 0 }, dark: { value: 0 },
  cS: { value: new THREE.Vector3(0.1, 0.6, 0.8) }, cD: { value: new THREE.Vector3(0.01, 0.05, 0.2) }, murk: { value: 0.5 },
  tW: { value: null }, tG: { value: null }, px: { value: new THREE.Vector2(1 / 512, 1 / 512) }, hasW: { value: 0 }, causOn: { value: 1 },
  bstate: { value: null }, bP: { value: 1 }, topple: { value: 1 }, night: { value: 0 }, dusk: { value: 0 },
};
const SKY_GLSL = `
vec3 skyCol(vec3 d){ float y=d.y;
  vec3 top=mix(vec3(0.16,0.38,0.70),vec3(0.13,0.15,0.19),storm); vec3 hor=mix(vec3(0.74,0.85,0.96),vec3(0.33,0.36,0.41),storm);
  top=mix(top,vec3(0.22,0.2,0.42)*(1.-0.5*storm),dusk); hor=mix(hor,vec3(1.,0.55,0.32)*(1.-0.5*storm),dusk);
  top=mix(top,vec3(0.008,0.014,0.04),night); hor=mix(hor,vec3(0.05,0.07,0.14),night);
  vec3 c=mix(hor,top,pow(clamp(y,0.,1.),0.5)); c=mix(c,hor*0.5,clamp(-y*3.,0.,1.));
  float s=max(dot(d,sunDir),0.); c+=mix(vec3(1.,0.86,0.62),vec3(0.8,0.85,1.),night)*(pow(s,mix(800.,3000.,night))*mix(6.,3.,night)+pow(s,10.)*0.22*(1.-0.8*night))*(1.-storm);
  if(night>0.01 && y>0.){ vec3 q=floor(d*180.); float h=fract(sin(dot(q,vec3(12.9898,78.233,45.164)))*43758.5453); c+=vec3(0.9,0.95,1.)*step(0.997,h)*night*(1.-storm)*smoothstep(0.,0.3,y); }
  c+=flash*vec3(0.8,0.86,1.); return pow(c,vec3(2.2)); }`;
const SHARED_GLSL = `uniform vec3 sunDir; uniform float storm, flash, time, dark, murk, hasW, causOn, night, dusk; uniform vec3 cS, cD; uniform sampler2D tW, tG; uniform vec2 px;
vec3 light(vec3 col, vec3 n){ float d=max(dot(n,sunDir),0.); float hemi=0.5+0.5*n.y; vec3 tint=mix(mix(vec3(1.),vec3(1.12,0.82,0.66),dusk),vec3(0.45,0.55,0.85),night); return col*tint*(0.42*hemi*(1.-0.6*night)+0.18*(1.-0.7*night)+0.78*d*(1.-0.7*dark)*(1.-0.85*night))*(1.-0.3*dark)+col*flash*0.6; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float caus(vec2 p,float t){ vec2 q=p*0.11; float c=0.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.7+t*0.7),cos(q.x*1.5-t*0.6))*0.7; c+=abs(sin(q.x+q.y)); } return pow(clamp(1.-c/3.,0.,1.),3.)*4.; }
${SKY_GLSL}`;
const COLLAPSE_GLSL = `attribute vec2 bb; attribute vec2 bc; uniform sampler2D bstate; uniform float bP, topple; varying float vC;
vec3 collapse(vec3 p){ vC=0.; if(bb.x<0.5) return p; float id=bb.x-1.; vec2 tc=(vec2(mod(id,bP),floor(id/bP))+0.5)/bP; vec4 st=texture2D(bstate,tc); float c=st.r; vC=c;
  if(c<=0.) return p; float hgt=max(p.y-bb.y,0.);
  if(topple>0.5 && dot(st.gb,st.gb)>0.01){ vec2 dir=normalize(st.gb); float a=c*c*1.5; vec2 rel=p.xz-bc; float al=dot(rel,dir); vec2 side=rel-dir*al;
    float ca=cos(a), sa=sin(a); float na=al*ca+hgt*sa, nh=-al*sa+hgt*ca; p.xz=bc+side+dir*na; p.y=bb.y+max(nh,0.)*(1.-0.45*c); return p; }
  p.y=bb.y+hgt*(1.-0.93*c); p.x+=c*hgt*0.1*sin(id*12.99); p.z+=c*hgt*0.1*cos(id*4.13); return p; }`;

function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, S.pr));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 100000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = PI * 0.49; controls.screenSpacePanning = false; controls.autoRotateSpeed = 0.5;
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${SHARED_GLSL} varying vec3 vD; void main(){ gl_FragColor=vec4(skyCol(normalize(vD)),1.);\n#include <colorspace_fragment>\n}`,
  }));
  skyMesh.frustumCulled = false; skyMesh.renderOrder = -10; scene.add(skyMesh);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  const gl = renderer.getContext();
  return !!(renderer.capabilities.isWebGL2 && gl.getExtension('EXT_color_buffer_float'));
}

function disposeWorld() {
  if (!world) return;
  if (sim) sim.dispose(); sim = null; U.hasW.value = 0;
  world.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  scene.remove(world.group); world.satTex.dispose(); if (world.bstate) world.bstate.dispose();
  world = null;
}

function satMat(bld) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, sat: { value: null }, H: { value: 1 } },
    vertexShader: `${bld ? COLLAPSE_GLSL : 'varying float vC;'} varying vec3 vP; varying vec3 vN; ${bld ? 'attribute vec2 aw; varying vec2 vW;' : ''}
      void main(){ vec3 p=${bld ? 'collapse(position)' : 'position'}; ${bld ? '' : 'vC=0.;'} vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); ${bld ? 'vW=aw;' : ''} gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${SHARED_GLSL} uniform sampler2D sat; uniform float H; varying vec3 vP; varying vec3 vN; varying float vC; ${bld ? 'varying vec2 vW;' : ''}
      void main(){ vec2 uv=vec2((vP.x+H)/(2.*H),(vP.z+H)/(2.*H)); vec3 s=texture2D(sat,uv).rgb; vec3 n=normalize(vN); vec3 em=vec3(0.);
      ${bld ? `
        if(n.y<0.6){ vec3 wall=mix(s,vec3(0.66,0.64,0.6),0.6); float f=fract(vW.y/3.2); float c=fract(vW.x/3.4);
          float win=step(0.3,f)*step(f,0.78)*step(0.2,c)*step(c,0.8); wall=mix(wall,vec3(0.16,0.2,0.27),0.45*win*step(2.5,vW.y));
          if(night>0.01){ vec2 cell=floor(vec2(vW.x/3.4,vW.y/3.2)); float h=hash(cell+floor(vP.xz*0.02)*7.13); float lit=step(0.4,h)*(1.-step(0.03,vC)); em=mix(vec3(1.,0.48,0.16),vec3(0.45,0.65,1.),step(0.88,h))*win*lit*step(2.5,vW.y)*(1.1+0.25*sin(time*0.7+h*40.)); }
          wall*=0.55+0.45*smoothstep(0.,8.,vW.y); s=wall; } else { s*=1.08; }
        s=mix(s,vec3(0.42,0.39,0.35)*(0.6+0.5*noise(vP.xz*0.7+vP.y)),clamp(vC*1.4,0.,1.));` : ''}
      if(hasW>0.5){
        vec2 su=vec2(uv.x,1.-uv.y)+vec2(n.x,-n.z)*px*1.6*step(n.y,0.6);
        float d=texture2D(tW,su).r;
        if(d>0.05){ float sub=texture2D(tG,su).r+d-vP.y;
          if(sub>0.){ em*=0.; s*=exp(-sub*(0.05+murk*0.22)*(vec3(1.)-cS*0.85)); s=mix(s,cD*0.7,1.-exp(-sub*0.035*(0.3+murk)));
            if(causOn>0.5) s+=cS*caus(vP.xz,time)*0.3*exp(-sub*(0.1+murk*0.2))*max(n.y,0.35); }
          else if(sub>-0.8) s*=0.78; }
      }
      gl_FragColor=vec4(light(s,n)+em*night,1.);\n#include <colorspace_fragment>\n}`,
  });
}

async function buildWorld(ab, bg) {
  LS.step('w', 'Building 3D model…'); await tick();
  disposeWorld();
  const { H, el, blds } = raw; const ex = S.exag;
  const group = new THREE.Group();
  let mn = Infinity, mxG = -Infinity; for (const v of el.data) { mn = Math.min(mn, v); mxG = Math.max(mxG, v); }
  const en = el.n;
  const elev = (e, nn) => { const fx = ((e + H) / (2 * H)) * (en - 1), fy = ((H - nn) / (2 * H)) * (en - 1); const x = clamp(Math.floor(fx), 0, en - 2), y = clamp(Math.floor(fy), 0, en - 2); const ax = clamp(fx - x, 0, 1), ay = clamp(fy - y, 0, 1); const d = el.data; return ((d[y * en + x] * (1 - ax) + d[y * en + x + 1] * ax) * (1 - ay) + (d[(y + 1) * en + x] * (1 - ax) + d[(y + 1) * en + x + 1] * ax) * ay - mn) * ex; };
  const gMax = (mxG - mn) * ex, baseY = -Math.max(12, H * 0.02);
  const satTex = new THREE.CanvasTexture(raw.img); satTex.colorSpace = THREE.SRGBColorSpace; satTex.flipY = false;
  satTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); satTex.generateMipmaps = true; satTex.minFilter = THREE.LinearMipmapLinearFilter;
  // terrain
  const tg = new THREE.PlaneGeometry(2 * H, 2 * H, Math.min(en - 1, 511), Math.min(en - 1, 511)); tg.rotateX(-PI / 2);
  const pos = tg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, elev(pos.getX(i), -pos.getZ(i)));
  tg.computeVertexNormals();
  const tMat = satMat(false); tMat.uniforms.sat.value = satTex; tMat.uniforms.H.value = H;
  const terrain = new THREE.Mesh(tg, tMat); group.add(terrain);
  // soil skirt with strata
  const sk = [], skN = 128;
  const sides = [(t) => [-H + t * 2 * H, H], (t) => [H, H - t * 2 * H], (t) => [H - t * 2 * H, -H], (t) => [-H, -H + t * 2 * H]];
  for (const f of sides) for (let i = 0; i < skN; i++) {
    const [e0, n0] = f(i / skN), [e1, n1] = f((i + 1) / skN); const h0 = elev(e0, n0), h1 = elev(e1, n1);
    sk.push(e0, h0, -n0, e0, baseY, -n0, e1, h1, -n1, e1, h1, -n1, e0, baseY, -n0, e1, baseY, -n1);
  }
  const skg = new THREE.BufferGeometry(); skg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3));
  const skMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { gm: { value: gMax } }, vertexShader: 'varying vec3 vp; void main(){ vp=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vp; float h(float x){return fract(sin(x*91.7)*437.5);} void main(){ float b=floor(vp.y*0.35+sin((vp.x+vp.z)*0.02)*1.5); vec3 c=mix(vec3(0.22,0.15,0.10),vec3(0.42,0.31,0.20),h(b)); c*=0.85+0.15*h(floor((vp.x+vp.z)*0.6)+b); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
  group.add(new THREE.Mesh(skg, skMat));
  // plinth with brass trim + display floor
  const pl = new THREE.Mesh(new THREE.BoxGeometry(2 * H * 1.06, H * 0.05, 2 * H * 1.06), new THREE.MeshStandardMaterial({ color: '#141a24', roughness: 0.6, metalness: 0.2 }));
  pl.position.y = baseY - H * 0.025; group.add(pl);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2 * H * 1.065, H * 0.006, 2 * H * 1.065), new THREE.MeshStandardMaterial({ color: '#d9a640', metalness: 0.85, roughness: 0.3 }));
  trim.position.y = baseY - H * 0.004; group.add(trim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(H * 60, H * 60), new THREE.ShaderMaterial({
    uniforms: { ...U, H: { value: H } }, depthWrite: true,
    vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${SHARED_GLSL} uniform float H; varying vec3 vP; void main(){ float r=length(vP.xz)/(H*26.); vec3 dir=normalize(vec3(vP.x,0.03*length(vP.xz),vP.z));
      vec3 c=mix(vec3(0.006,0.008,0.013),skyCol(dir)*0.35,smoothstep(0.25,1.,r)); float sq=max(abs(vP.x),abs(vP.z))/H; c*=0.35+0.65*smoothstep(1.02,1.9,sq);
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
  }));
  floor.rotation.x = -PI / 2; floor.position.y = baseY - H * 0.05; group.add(floor);
  // buildings
  LS.step('w', `Building 3D model: ${blds.length.toLocaleString()} buildings…`); await tick();
  const P = [], N = [], Wa = [], BB = [], BC = [], info = [];
  let t0 = performance.now(), tallest = 0;
  for (let bi = 0; bi < blds.length; bi++) {
    if (performance.now() - t0 > 40) { await tick(); if (ab.cancelled) return; LS.bar(0.75 + 0.15 * (bi / blds.length)); t0 = performance.now(); }
    let p = blds[bi].pts; if (polyArea(p) < 0) p = p.slice().reverse();
    let lo = Infinity, hi = -Infinity, mine = Infinity, maxe = -Infinity, minn = Infinity, maxn = -Infinity;
    for (const q of p) { const g = elev(q[0], q[1]); lo = Math.min(lo, g); hi = Math.max(hi, g); mine = Math.min(mine, q[0]); maxe = Math.max(maxe, q[0]); minn = Math.min(minn, q[1]); maxn = Math.max(maxn, q[1]); }
    const h = blds[bi].h * S.bscale, y0 = lo - 1, y1 = hi + h; tallest = Math.max(tallest, y1);
    const contour = p.map((q) => new THREE.Vector2(q[0], q[1]));
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { continue; }
    const id = info.length + 1, bcx = (mine + maxe) / 2, bcz = -(minn + maxn) / 2;
    info.push({ h, y0, y1, cx: (mine + maxe) / 2, cz: -(minn + maxn) / 2, u0: (mine + H) / (2 * H), u1: (maxe + H) / (2 * H), v0: (minn + H) / (2 * H), v1: (maxn + H) / (2 * H), area: Math.abs(polyArea(p)) });
    for (const t of tris) for (const k of [t[0], t[2], t[1]]) { P.push(p[k][0], y1, -p[k][1]); N.push(0, 1, 0); Wa.push(0, 99); BB.push(id, y0); BC.push(bcx, bcz); }
    let along = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length]; const de = b[0] - a[0], dn = b[1] - a[1], L = Math.hypot(de, dn); if (L < 0.01) continue;
      const nx = dn / L, nz = de / L, hh = y1 - y0;
      P.push(a[0], y0, -a[1], b[0], y0, -b[1], b[0], y1, -b[1], a[0], y0, -a[1], b[0], y1, -b[1], a[0], y1, -a[1]);
      for (let k = 0; k < 6; k++) { N.push(nx, 0, nz); BB.push(id, y0); BC.push(bcx, bcz); }
      Wa.push(along, 0, along + L, 0, along + L, hh, along, 0, along + L, hh, along, hh);
      along += L;
    }
  }
  const NB = info.length, BPs = Math.max(1, Math.ceil(Math.sqrt(NB)));
  const bdata = new Float32Array(BPs * BPs * 4);
  const bstate = new THREE.DataTexture(bdata, BPs, BPs, THREE.RGBAFormat, THREE.FloatType); bstate.needsUpdate = true;
  U.bstate.value = bstate; U.bP.value = BPs;
  let bld = null;
  if (P.length) {
    const bg2 = new THREE.BufferGeometry();
    bg2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg2.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    bg2.setAttribute('aw', new THREE.Float32BufferAttribute(Wa, 2)); bg2.setAttribute('bb', new THREE.Float32BufferAttribute(BB, 2)); bg2.setAttribute('bc', new THREE.Float32BufferAttribute(BC, 2));
    const bMat = satMat(true); bMat.uniforms.sat.value = satTex; bMat.uniforms.H.value = H; bMat.side = THREE.DoubleSide;
    bld = new THREE.Mesh(bg2, bMat); bld.visible = S.bld; bld.frustumCulled = false; group.add(bld);
  }
  const wallTop = gMax + S.wall;
  // glass tank
  const glass = new THREE.Group(); const gh = wallTop - baseY;
  const gbox = new THREE.BoxGeometry(2 * H + 0.6, gh, 2 * H + 0.6);
  const gm = new THREE.Mesh(gbox, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${SHARED_GLSL} varying vec3 vN; varying vec3 vP; void main(){ vec3 V=normalize(cameraPosition-vP); float f=pow(1.-abs(dot(normalize(vN),V)),3.);
      vec3 r=skyCol(reflect(-V,normalize(vN))); float streak=0.;
      gl_FragColor=vec4(mix(vec3(0.75,0.92,1.),r,0.6),0.04+f*0.45+streak);\n#include <colorspace_fragment>\n}`,
  }));
  gm.position.y = baseY + gh / 2; gm.renderOrder = 4; glass.add(gm);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(gbox), new THREE.LineBasicMaterial({ color: '#e4f8ff', transparent: true, opacity: 0.6 }));
  edges.position.copy(gm.position); glass.add(edges); glass.visible = S.glass; group.add(glass);
  // tap rig
  const rig = new THREE.Group(); const brass = new THREE.MeshStandardMaterial({ color: '#d9a640', metalness: 0.85, roughness: 0.28 });
  const beamY = wallTop + Math.max(10, H * 0.02), beamR = Math.max(2, H * 0.006);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(beamR, beamR, 2 * H + 4, 12), brass); beam.rotation.z = PI / 2; rig.add(beam);
  for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(beamR * 0.8, beamR * 0.8, beamY - wallTop + beamR, 10), brass); post.position.set(sx * (H + 2), -(beamY - wallTop) / 2, 0); rig.add(post); }
  const trolley = new THREE.Group();
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(beamR * 1.6, beamR * 2.4, beamR * 6, 16), brass); nozzle.position.y = -beamR * 3; trolley.add(nozzle);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(beamR * 2.4, beamR * 0.35, 8, 24), brass); lip.rotation.x = PI / 2; lip.position.y = -beamR * 6; trolley.add(lip);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(beamR * 2.5, beamR * 0.5, 8, 20), new THREE.MeshStandardMaterial({ color: '#c0392b', metalness: 0.4, roughness: 0.45 }));
  wheel.rotation.x = PI / 2; wheel.position.y = beamR * 2; trolley.add(wheel);
  rig.add(trolley); rig.position.y = beamY; group.add(rig);
  const sunL = new THREE.DirectionalLight('#ffffff', 2.4); sunL.position.copy(SUN).multiplyScalar(1000); group.add(sunL);
  const hemi = new THREE.HemisphereLight('#bcd8ff', '#3a3020', 1.0); group.add(hemi); group.userData.lights = { sunL, hemi };
  // falling stream
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, col: { value: new THREE.Color() } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${SHARED_GLSL} uniform vec3 col; varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ float s=noise(vec2(vUv.x*18.,vUv.y*30.+time*28.)); float s2=noise(vec2(vUv.x*40.,vUv.y*70.+time*40.));
      vec3 V=normalize(cameraPosition-vP); float edge=1.-abs(dot(normalize(vN),V)); vec3 c=mix(col,vec3(1.),0.2+0.5*s*s2+0.4*edge);
      gl_FragColor=vec4(c,0.55+0.35*s);\n#include <colorspace_fragment>\n}`,
  }));
  stream.visible = false; group.add(stream);
  // rain drops (GPU animated lines)
  const maxDrops = S.drops | 0; let rain = null;
  if (maxDrops > 0) {
    const sd = new Float32Array(maxDrops * 2 * 4), rp = new Float32Array(maxDrops * 2 * 3); const R = rng(3);
    for (let i = 0; i < maxDrops; i++) { const a = R(), b = R(), c = R(); for (let e = 0; e < 2; e++) sd.set([a, b, c, e], (i * 2 + e) * 4); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
    rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...U, H: { value: H }, top: { value: wallTop + H * 0.15 }, bot: { value: -2 }, wind: { value: new THREE.Vector2() } },
      vertexShader: `attribute vec4 sd; uniform float time,H,top,bot; uniform vec2 wind; varying float vA;
        void main(){ float span=top-bot; float sp=60.+sd.z*25.; float y=top-mod(sd.z*span+time*sp,span); float len=4.+sd.z*4.;
          vec3 p=vec3((sd.x*2.-1.)*H,y,(sd.y*2.-1.)*H); p.xz+=wind*(top-y)*0.25; p.y+=sd.w*len; p.xz+=sd.w*wind*len*0.25;
          vA=smoothstep(bot,bot+8.,y); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float storm,flash; varying float vA; void main(){ gl_FragColor=vec4(mix(vec3(0.75,0.85,0.95),vec3(0.6,0.65,0.72),storm)+flash,0.32*vA); }`,
    }));
    rain.frustumCulled = false; rain.visible = false; group.add(rain);
  }
  // lightning bolt
  const bolt = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0 }));
  bolt.frustumCulled = false; group.add(bolt);
  // debris / spray particles
  const PMAX = 6000, pp = new Float32Array(PMAX * 3), pc = new Float32Array(PMAX * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const parts = new THREE.Points(pg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, vertexColors: true, uniforms: { sz: { value: Math.max(1.5, H * 0.003) }, scale: { value: innerHeight } },
    vertexShader: 'varying vec3 vc; uniform float sz,scale; void main(){ vc=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(sz*scale/-mv.z,1.,24.); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vc; void main(){ vec2 d=gl_PointCoord-0.5; float r=dot(d,d); if(r>0.25) discard; gl_FragColor=vec4(vc,0.8*(1.-r*4.)); }',
  }));
  parts.frustumCulled = false; group.add(parts);
  const flo = makeFloaters(group);
  const sinkMesh = new THREE.Mesh(new THREE.CircleGeometry(H * 0.035, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float time; varying vec2 vU; void main(){ float r=length(vU); float a=atan(vU.y,vU.x); float sp=sin(a*3.+r*14.-time*6.); float k=smoothstep(1.,0.2,r); gl_FragColor=vec4(mix(vec3(0.02,0.05,0.08),vec3(0.6,0.85,1.),0.35*(sp*0.5+0.5)*r),k*0.85); }' }));
  sinkMesh.rotation.x = -PI / 2; sinkMesh.visible = false; sinkMesh.renderOrder = 3; group.add(sinkMesh);
  let tallId = -1, tallH = 0; info.forEach((b, i) => { if (b.h > tallH) { tallH = b.h; tallId = i; } });
  scene.add(group);
  world = {
    group, H, baseY, wallTop, gMax, tallest, terrain, bld, glass, rig, trolley, stream, satTex, beamY, beamR, elev, name: raw.name,
    tap: { x: 0, z: 0, on: false }, weather: 'clear', drain: false, poured: 0, rain, bolt, boltT: 0, nextBolt: 4, wave: null,
    parts: { pos: pp, col: pc, vel: new Float32Array(PMAX * 3), life: new Float32Array(PMAX), n: PMAX, head: 0, geo: pg },
    info, NB, BPs, bdata, bstate, dmg: new Float32Array(NB), down: 0, collapsing: new Set(), dirtyBake: false,
    flo, sinkMesh, tallId, tool: 'tap', sink: null, projs: [], quake: null, kaiju: null, byKind: {}, damage: 0, combo: 0, comboT: 0, bestCombo: 0, cometHits: 0, bestComet: 0, mDone: new Set(), ducks: 0, duckT: 2,
  };
  const d = H * 2.6; camera.near = Math.max(0.5, H / 400); camera.far = H * 80; camera.updateProjectionMatrix();
  skyMesh.scale.setScalar(H * 30);
  camera.position.set(d * 0.55, Math.max(d * 0.6, tallest * 1.5), d * 0.75); controls.target.set(0, gMax * 0.3, 0); controls.maxDistance = H * 12; controls.minDistance = H * 0.05; controls.update();
  LS.step('w', 'Building 3D model', 'ok'); LS.step('s', 'Filling the tank…'); LS.bar(0.95); await tick();
  try { sim = new Sim(S.res); } catch (e) { TL.err('sim ' + e.message); LS.step('s', 'Water simulation failed: ' + e.message, 'err'); return; }
  LS.step('s', 'Water ready', 'ok'); LS.bar(1);
  setLiquid(); moveTap(...startSpot()); setWeather('clear', true); setTap(false); setDrain(false);
  $('place').textContent = raw.name; setTool('tap'); $('hint').style.display = 'none'; drawMissions();
  if (bg) { attract = true; controls.autoRotate = true; setTap(true); setWeather('rain', true); return; }
  show('game'); $('gl').focus();
  toast(PHONE ? 'Tap the map to move the tap, then press Open tap. Drag to spin, pinch to zoom.' : 'Click the map to move the tap, then press Open tap (or Space).');
}

// ---------------------------------------------------------------- GPU shallow water (virtual pipes)
const VS_Q = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
class Sim {
  constructor(N) {
    const w = world; this.N = N; this.l = (2 * w.H) / N; this.A = this.l * this.l;
    this.dt = Math.min(0.5, (0.3 * this.l) / Math.sqrt(9.81 * clamp(w.wallTop - w.baseY, 5, 40)));
    const opt = { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
    this.G = new THREE.WebGLRenderTarget(N, N, { ...opt, depthBuffer: true });
    this.W = [new THREE.WebGLRenderTarget(N, N, opt), new THREE.WebGLRenderTarget(N, N, opt)];
    this.F = [new THREE.WebGLRenderTarget(N, N, opt), new THREE.WebGLRenderTarget(N, N, opt)];
    this.R = Math.min(64, N); this.B = Math.ceil(N / this.R); this.RT = new THREE.WebGLRenderTarget(this.R, this.R, opt); this.rbuf = new Float32Array(this.R * this.R * 4);
    this.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qscene = new THREE.Scene(); this.qscene.add(this.quad);
    // probe of water around each building
    const BP = w.BPs; this.PT = new THREE.WebGLRenderTarget(BP, BP, opt); this.pbuf = new Float32Array(BP * BP * 4);
    const bbx = new Float32Array(BP * BP * 4); w.info.forEach((b, i) => bbx.set([b.u0, b.v0, b.u1, b.v1], i * 4));
    this.bbTex = new THREE.DataTexture(bbx, BP, BP, THREE.RGBAFormat, THREE.FloatType); this.bbTex.needsUpdate = true;
    this.bakeSetup(); this.bake(true); this.clear();
    U.tG.value = this.G.texture; U.px.value.set(1 / N, 1 / N); U.hasW.value = 1;
    const px = U.px;
    this.flux = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, tF: { value: null }, tG: { value: this.G.texture }, px, dt: { value: this.dt }, c: { value: this.dt * 9.81 * this.l }, damp: { value: 0.999 }, A: { value: this.A } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW,tF,tG; uniform vec2 px; uniform float dt,c,damp,A; varying vec2 vUv;
        float Hh(vec2 uv){ return texture2D(tG,uv).r+texture2D(tW,uv).r; }
        void main(){ float b=texture2D(tG,vUv).r, d=texture2D(tW,vUv).r, h=b+d; vec4 f=texture2D(tF,vUv);
          vec4 hn=vec4(Hh(vUv-vec2(px.x,0.)),Hh(vUv+vec2(px.x,0.)),Hh(vUv+vec2(0.,px.y)),Hh(vUv-vec2(0.,px.y)));
          f=max(vec4(0.),f*damp+c*(h-hn));
          if(vUv.x<px.x) f.x=0.; if(vUv.x>1.-px.x) f.y=0.; if(vUv.y>1.-px.y) f.z=0.; if(vUv.y<px.y) f.w=0.;
          float s=f.x+f.y+f.z+f.w; float K=s>0.?min(1.,d*A/(s*dt)):0.; gl_FragColor=f*K; }`,
    });
    this.depth = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, tF: { value: null }, tG: { value: this.G.texture }, px, dt: { value: this.dt }, A: { value: this.A }, l: { value: this.l }, tap: { value: new THREE.Vector4() }, rain: { value: 0 }, drain: { value: 0 }, wallTop: { value: w.wallTop }, wave: { value: new THREE.Vector3() }, sink: { value: new THREE.Vector4() }, boom: { value: new THREE.Vector4() } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW,tF,tG; uniform vec2 px; uniform float dt,A,l,rain,drain,wallTop; uniform vec4 tap, sink, boom; uniform vec3 wave; varying vec2 vUv;
        void main(){ vec4 w=texture2D(tW,vUv), f=texture2D(tF,vUv);
          float fl = vUv.x<px.x?0.:texture2D(tF,vUv-vec2(px.x,0.)).y;
          float fr = vUv.x>1.-px.x?0.:texture2D(tF,vUv+vec2(px.x,0.)).x;
          float fu = vUv.y>1.-px.y?0.:texture2D(tF,vUv+vec2(0.,px.y)).w;
          float fd = vUv.y<px.y?0.:texture2D(tF,vUv-vec2(0.,px.y)).z;
          float d0=w.r;
          float d = d0 + dt*((fl+fr+fu+fd)-(f.x+f.y+f.z+f.w))/A;
          vec2 q=(vUv-tap.xy)/tap.z; d += dt*tap.w*exp(-0.5*dot(q,q));
          if(wave.y>0.){ float e = wave.x<0.5?1.-vUv.y : wave.x<1.5?vUv.x : wave.x<2.5?vUv.y : 1.-vUv.x; d += dt*wave.y*exp(-e/wave.z); }
          if(sink.w>0.){ vec2 q2=(vUv-sink.xy)/sink.z; d=max(0.,d-dt*sink.w*exp(-0.5*dot(q2,q2))); }
          if(boom.w>0.){ float r=length(vUv-boom.xy); d+=boom.w*exp(-pow((r-boom.z*0.6)/(boom.z*0.35),2.)); }
          d += dt*rain; d = max(0., d-dt*drain);
          float b=texture2D(tG,vUv).r;
          if(vUv.x<px.x||vUv.x>1.-px.x||vUv.y<px.y||vUv.y>1.-px.y) d=min(d,max(0.,wallTop-b));
          float dm=max(0.5*(d+d0),0.08)*l;
          gl_FragColor=vec4(d,(fl-f.x+f.y-fr)*0.5/dm,(fd-f.w+f.z-fu)*0.5/dm,1.); }`,
    });
    this.reduce = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, N: { value: N }, B: { value: this.B } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW; uniform float N; uniform int B; varying vec2 vUv;
        void main(){ ivec2 o=ivec2(gl_FragCoord.xy)*B; float s=0.,wet=0.,mx=0.; int n=int(N);
          for(int j=0;j<64;j++){ if(j>=B) break; for(int i=0;i<64;i++){ if(i>=B) break; ivec2 p=o+ivec2(i,j); if(p.x>=n||p.y>=n) continue; float d=texelFetch(tW,p,0).r; s+=d; wet+=step(0.1,d); mx=max(mx,d);} }
          gl_FragColor=vec4(s,wet,mx,1.); }`,
    });
    this.probe = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, tB: { value: this.bbTex }, px, NB: { value: w.NB }, BP: { value: BP } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW,tB; uniform vec2 px; uniform int NB,BP; varying vec2 vUv;
        void main(){ ivec2 c=ivec2(gl_FragCoord.xy); if(c.y*BP+c.x>=NB){ gl_FragColor=vec4(0.); return; }
          vec4 bb=texelFetch(tB,c,0); vec2 lo=bb.xy-px*1.6, hi=bb.zw+px*1.6, m=(lo+hi)*0.5; float md=0., ms=0.;
          vec2 pts[8]=vec2[8](lo,hi,vec2(lo.x,hi.y),vec2(hi.x,lo.y),vec2(m.x,lo.y),vec2(m.x,hi.y),vec2(lo.x,m.y),vec2(hi.x,m.y));
          for(int i=0;i<8;i++){ vec4 w=texture2D(tW,clamp(pts[i],0.,1.)); md=max(md,w.r); ms=max(ms,w.r*dot(w.gb,w.gb)*step(0.5,w.r)); }
          gl_FragColor=vec4(md,ms,0.,1.); }`,
    });
    this.floIn = new THREE.DataTexture(new Float32Array(256 * 4), 256, 1, THREE.RGBAFormat, THREE.FloatType); this.floIn.needsUpdate = true;
    this.FT = new THREE.WebGLRenderTarget(256, 1, opt); this.floOut = new Float32Array(256 * 4);
    this.fprobe = new THREE.ShaderMaterial({ uniforms: { tW: { value: null }, tG: { value: this.G.texture }, tI: { value: this.floIn } }, vertexShader: VS_Q,
      fragmentShader: 'uniform sampler2D tW,tG,tI; varying vec2 vUv; void main(){ vec2 uv=clamp(texelFetch(tI,ivec2(gl_FragCoord.xy),0).xy,0.,1.); vec4 w=texture2D(tW,uv); gl_FragColor=vec4(w.r,w.g,w.b,texture2D(tG,uv).r); }' });
    this.mkWater();
    this.stats = { vol: 0, wet: 0, max: 0 }; this.frame = 0; this.tapBuf = new Float32Array(4); this.simT = 0; this.probeT = 0;
  }
  bakeSetup() {
    const w = world, H = w.H;
    this.bcam = new THREE.OrthographicCamera(-H, H, H, -H, 1, 1e6); this.bcam.position.set(0, 5e5, 0); this.bcam.up.set(0, 0, -1); this.bcam.lookAt(0, 0, 0);
    this.bmat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U,
      vertexShader: `${COLLAPSE_GLSL} varying float vy; void main(){ vec4 p=modelMatrix*vec4(collapse(position),1.); vy=p.y; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: 'varying float vy; void main(){ gl_FragColor=vec4(vy,0.,0.,1.); }' });
    this.bscene = new THREE.Scene(); this.bscene.overrideMaterial = this.bmat;
    const t = w.terrain.clone(); t.visible = true; this.bscene.add(t);
    if (w.bld) { const b = w.bld.clone(); b.visible = true; this.bscene.add(b); }
  }
  bake(read) {
    const w = world;
    const prev = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha();
    renderer.setClearColor(new THREE.Color(w.baseY, 0, 0), 1);
    renderer.setRenderTarget(this.G); renderer.clear(); renderer.render(this.bscene, this.bcam); renderer.setRenderTarget(null);
    renderer.setClearColor(prev, pa);
    if (read) { this.ground = new Float32Array(this.N * this.N * 4); renderer.readRenderTargetPixels(this.G, 0, 0, this.N, this.N, this.ground); }
  }
  groundAt(u, v) { const N = this.N, i = clamp(Math.floor(u * N), 0, N - 1), j = clamp(Math.floor(v * N), 0, N - 1); return this.ground[(j * N + i) * 4]; }
  clear() { const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); for (const rt of [...this.W, ...this.F]) { renderer.setRenderTarget(rt); renderer.clear(); } renderer.setRenderTarget(null); renderer.setClearColor(c, a); world.poured = 0; }
  pass(mat, target) { this.quad.material = mat; renderer.setRenderTarget(target); renderer.render(this.qscene, this.qcam); }
  step(n) {
    const w = world, d = this.depth.uniforms, f = this.flux.uniforms;
    f.damp.value = 1 - (0.0004 + S.fric * S.fric * 0.06);
    const flow = flowM3(), sig = Math.max(S.tapR / 2, this.l * 0.8, Math.sqrt(flow) / 8);
    d.tap.value.set((w.tap.x + w.H) / (2 * w.H), 1 - (w.tap.z + w.H) / (2 * w.H), sig / (2 * w.H), w.tap.on ? flow / (2 * PI * sig * sig) : 0);
    const rainK = w.weather === 'storm' ? 3 : w.weather === 'rain' ? 1 : 0;
    d.rain.value = rainK * S.rain / 1000 / 60 * 2; // x2 game-time boost
    d.drain.value = w.drain ? S.drain / 60 * 5 : 0;
    d.sink.value.set(w.sink ? (w.sink.x + w.H) / (2 * w.H) : 0, w.sink ? 1 - (w.sink.z + w.H) / (2 * w.H) : 0, 0.012, w.sink ? (ARC() ? 40 : 15) : 0);
    for (let i = 0; i < n; i++) {
      if (this.boom && i === 0) { d.boom.value.set(this.boom.u, this.boom.v, this.boom.r, this.boom.amt); this.boom = null; } else if (i === 1 || n === 1) d.boom.value.w = 0;
      if (w.wave) { w.wave.t += this.dt; d.wave.value.set(w.wave.edge, w.wave.t < w.wave.dur ? 5 * S.wave * (ARC() ? 2.2 : 1) : 0, ARC() ? 0.03 : 0.02); if (w.wave.t > w.wave.dur) { w.wave = null; d.wave.value.set(0, 0, 0.02); } }
      f.tW.value = this.W[0].texture; f.tF.value = this.F[0].texture; this.pass(this.flux, this.F[1]); this.F.reverse();
      d.tW.value = this.W[0].texture; d.tF.value = this.F[0].texture; this.pass(this.depth, this.W[1]); this.W.reverse();
    }
    renderer.setRenderTarget(null);
    this.simT += this.dt * n; this.probeT += this.dt * n;
    if (w.tap.on) w.poured += flow * this.dt * n;
    U.tW.value = this.W[0].texture;
    this.frame++;
    if (this.frame % 20 === 0) this.readStats();
    if (this.frame % 6 === 0) this.readTap();
    if (this.frame % 12 === 3 && w.NB && S.collapse) this.readProbe();
  }
  readStats() {
    this.reduce.uniforms.tW.value = this.W[0].texture; this.pass(this.reduce, this.RT); renderer.setRenderTarget(null);
    renderer.readRenderTargetPixels(this.RT, 0, 0, this.R, this.R, this.rbuf);
    let s = 0, wet = 0, mx = 0; for (let i = 0; i < this.rbuf.length; i += 4) { s += this.rbuf[i]; wet += this.rbuf[i + 1]; mx = Math.max(mx, this.rbuf[i + 2]); }
    this.stats = { vol: s * this.A, wet: wet / (this.N * this.N), max: mx };
    TL.d.maxFlooded = Math.max(TL.d.maxFlooded, Math.round(this.stats.wet * 1000) / 10); TL.d.maxDepth = Math.max(TL.d.maxDepth, Math.round(mx));
  }
  readTap() {
    const w = world, N = this.N; const u = (w.tap.x + w.H) / (2 * w.H), v = 1 - (w.tap.z + w.H) / (2 * w.H);
    const i = clamp(Math.floor(u * N), 0, N - 1), j = clamp(Math.floor(v * N), 0, N - 1);
    renderer.readRenderTargetPixels(this.W[0], i, j, 1, 1, this.tapBuf); this.tapDepth = this.tapBuf[0] || 0;
  }
  readFloaters() { this.fprobe.uniforms.tW.value = this.W[0].texture; this.pass(this.fprobe, this.FT); renderer.setRenderTarget(null); renderer.readRenderTargetPixels(this.FT, 0, 0, 256, 1, this.floOut); }
  readProbe() {
    const w = world, BP = w.BPs, dt = this.probeT; this.probeT = 0;
    this.probe.uniforms.tW.value = this.W[0].texture; this.pass(this.probe, this.PT); renderer.setRenderTarget(null);
    renderer.readRenderTargetPixels(this.PT, 0, 0, BP, BP, this.pbuf);
    const str = S.bstr * (ARC() ? 0.4 : 1);
    for (let i = 0; i < w.NB; i++) {
      if (w.bdata[i * 4] > 0) continue;
      const md = this.pbuf[i * 4], ms = this.pbuf[i * 4 + 1]; if (md < 0.3) continue;
      const b = w.info[i]; const force = ms + (md > b.h * 0.8 ? md * 2 : 0);
      const res = 25 * str * (0.5 + Math.sqrt(b.h / 8));
      if (force > res) { w.dmg[i] += dt * (force / res - 1) * 0.5; if (w.dmg[i] >= 1) startCollapse(i); }
    }
  }
  mkWater() {
    const w = world, M = Math.min(this.N, 1024);
    const g = new THREE.PlaneGeometry(2 * w.H, 2 * w.H, M - 1, M - 1); g.rotateX(-PI / 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...U, l: { value: this.l }, glow: { value: 0 }, tapP: { value: new THREE.Vector3() }, rainAmt: { value: 0 } },
      vertexShader: `uniform sampler2D tW,tG; varying float vD; varying vec2 vV; varying vec3 vP; varying vec2 vUv;
        void main(){ vUv=uv; vec4 w=texture2D(tW,uv); float b=texture2D(tG,uv).r; vD=w.r; vV=w.gb; vec3 p=position; p.y= w.r>0.02? b+w.r : b-2.; vP=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `${SHARED_GLSL} uniform float l,glow,rainAmt; uniform vec3 tapP; varying float vD; varying vec2 vV; varying vec3 vP; varying vec2 vUv;
        float Sf(vec2 uv,float h){ float d=texture2D(tW,uv).r; return d>0.02? texture2D(tG,uv).r+d : h; }
        vec2 gradN(vec2 p){ float e=0.2; return vec2(noise(p+vec2(e,0.))-noise(p-vec2(e,0.)),noise(p+vec2(0.,e))-noise(p-vec2(0.,e)))/(2.*e); }
        void main(){ if(vD<0.05) discard; float h=vP.y;
          float hl=Sf(vUv-vec2(px.x,0.),h), hr=Sf(vUv+vec2(px.x,0.),h), hu=Sf(vUv+vec2(0.,px.y),h), hd=Sf(vUv-vec2(0.,px.y),h);
          vec3 n=normalize(vec3(clamp(hl-hr,-6.,6.),2.*l,clamp(hu-hd,-6.,6.)));
          vec2 vel=vec2(vV.x,-vV.y); float sp=length(vel);
          float ph0=fract(time*0.3), ph1=fract(time*0.3+0.5), wgt=abs(ph0-0.5)*2.;
          vec2 p0=vP.xz*0.16-vel*ph0*1.4, p1=vP.xz*0.16-vel*ph1*1.4+7.3;
          vec2 g=mix(gradN(p0),gradN(p1),wgt)+0.5*gradN(vP.xz*0.55+time*vec2(0.35,-0.25))+0.25*gradN(vP.xz*1.7-time*vec2(0.2,0.5));
          float fw=length(fwidth(vP.xz))*0.25; float far=1.-smoothstep(0.25,1.2,fw); g*=far; float amp=0.09+min(sp,6.)*0.025+storm*0.2;
          if(rainAmt>0.){ vec2 q=vP.xz*0.22; vec2 cl=floor(q); vec2 fr=fract(q)-0.5; float t=fract(time*1.4+hash(cl)); vec2 o=vec2(hash(cl+3.1),hash(cl+7.7))-0.5; vec2 dv=fr-o*0.5; float r=length(dv);
            float ring=sin((r-t*0.5)*45.)*exp(-pow((r-t*0.5)*12.,2.))*(1.-t); g+=dv/max(r,0.01)*ring*1.6*rainAmt; }
          n=normalize(n+vec3(g.x,0.,g.y)*amp);
          vec3 V=normalize(cameraPosition-vP); float ndv=max(dot(n,V),0.); float fres=0.02+0.98*pow(1.-ndv,5.);
          vec3 R=reflect(-V,n); R.y=abs(R.y); vec3 refl=skyCol(R);
          vec3 body=mix(cD,cS,exp(-vD*0.08*(0.3+murk)));
          float diff=(max(dot(n,sunDir),0.)*0.55+0.45)*(1.-0.72*night); vec3 col=body*diff*(1.-0.45*storm)*mix(vec3(1.),vec3(1.15,0.85,0.7),dusk);
          col+=cS*0.3*pow(max(dot(V,-sunDir)*0.5+0.5,0.),3.)*clamp(g.x+g.y,0.,1.);
          col=mix(col,refl,fres*(1.-glow));
          float spec=pow(max(dot(R,sunDir),0.),260.)*4.*(1.-glow)*(1.-storm*0.85);
          float fn=noise(p0*3.)*0.5+noise(p1*3.+3.)*0.5;
          fn=mix(0.5,fn,far); float foam=smoothstep(4.,11.,sp)*smoothstep(0.45,0.8,fn)*0.8+(1.-smoothstep(0.05,0.3,vD))*0.12*fn;
          float dt=length(vP.xz-tapP.xz); foam+=tapP.y*(exp(-dt*dt/(l*l*60.))*0.6*smoothstep(0.35,0.75,fn)+exp(-dt*dt/(l*l*10.))*0.6);
          foam=clamp(foam,0.,0.9);
          col=mix(col,vec3(0.9,0.95,1.)*(1.-0.45*storm)*(1.-0.65*night),foam*(1.-glow*0.7))+spec*(1.-0.6*night);
          col+=body*glow*(0.7+0.5*noise(vP.xz*0.08+time*0.3)); col=mix(col,vec3(0.08,0.03,0.02),glow*smoothstep(0.55,0.8,fn)*0.8);
          col+=flash*0.25;
          float a=1.-exp(-vD*(0.06+murk*0.45)); a=clamp(max(a,fres*0.85)+foam+spec,0.2,0.98);
          gl_FragColor=vec4(col,a);\n#include <colorspace_fragment>\n}`,
    });
    this.water = new THREE.Mesh(g, mat); this.water.renderOrder = 2; this.water.frustumCulled = false; w.group.add(this.water);
  }
  dispose() {
    for (const rt of [this.G, ...this.W, ...this.F, this.RT, this.PT]) rt.dispose();
    for (const m of [this.flux, this.depth, this.reduce, this.probe, this.bmat, this.fprobe]) m.dispose(); this.FT.dispose(); this.floIn.dispose();
    this.bbTex.dispose(); this.quad.geometry.dispose();
    if (this.water) { this.water.geometry.dispose(); this.water.material.dispose(); world && world.group.remove(this.water); }
  }
}
function setLiquid() {
  if (!sim) return; const L = LIQUIDS[S.liq] || LIQUIDS.clear;
  const lin = (a) => new THREE.Vector3(...a.map((c) => Math.pow(c, 2.2)));
  U.cS.value.copy(lin(L.sh)); U.cD.value.copy(lin(L.dp)); U.murk.value = L.murk * (0.3 + S.murk * 1.4); U.causOn.value = S.caus && !L.glow ? 1 : 0;
  sim.water.material.uniforms.glow.value = L.glow;
  world.stream.material.uniforms.col.value.setRGB(...L.sh, THREE.SRGBColorSpace);
}

// ---------------------------------------------------------------- destruction + particles
function startCollapse(i, why, dx, dz) {
  const w = world; if (w.bdata[i * 4] > 0) return;
  if (dx === undefined) { const a = Math.random() * PI * 2; dx = Math.cos(a); dz = Math.sin(a); }
  w.bdata[i * 4] = 0.001; w.bdata[i * 4 + 1] = dx; w.bdata[i * 4 + 2] = dz; onCollapse(i, why); w.collapsing.add(i); w.down++; TL.d.collapsed++;
  const b = w.info[i]; const r = Math.sqrt(b.area) * 0.5;
  for (let k = 0; k < Math.min(140, 20 + b.h * 2); k++) {
    const a = Math.random() * PI * 2, rr = Math.random() * r;
    const g = 0.45 + Math.random() * 0.25;
    spawn(b.cx + Math.cos(a) * rr, b.y0 + Math.random() * b.h, b.cz + Math.sin(a) * rr, Math.cos(a) * 6, 4 + Math.random() * 10, Math.sin(a) * 6, g, g * 0.95, g * 0.88, 2.5);
  }
}
function rebuildTown() {
  const w = world; if (!w || !sim) return;
  w.bdata.fill(0); w.dmg.fill(0); w.collapsing.clear(); w.down = 0; w.bstate.needsUpdate = true; sim.bake(false); TL.d.rebuilds++;
}
function spawn(x, y, z, vx, vy, vz, r, g, b, life) {
  const P = world.parts, i = P.head; P.head = (P.head + 1) % P.n;
  P.pos.set([x, y, z], i * 3); P.vel.set([vx, vy, vz], i * 3); P.col.set([r, g, b], i * 3); P.life[i] = life;
}
function updateParticles(dt) {
  const P = world.parts; let any = false;
  for (let i = 0; i < P.n; i++) {
    if (P.life[i] <= 0) continue; any = true; P.life[i] -= dt;
    const j = i * 3; P.vel[j + 1] -= 9.81 * dt; P.pos[j] += P.vel[j] * dt; P.pos[j + 1] += P.vel[j + 1] * dt; P.pos[j + 2] += P.vel[j + 2] * dt;
    if (P.life[i] <= 0) P.pos[j + 1] = -1e5;
  }
  if (any || P.was) { P.geo.attributes.position.needsUpdate = true; P.geo.attributes.color.needsUpdate = true; }
  P.was = any;
}
function updateCollapse(dt) {
  const w = world; if (!w.collapsing.size) return;
  for (const i of w.collapsing) { const c = Math.min(1, w.bdata[i * 4] + dt * 0.6); w.bdata[i * 4] = c; if (c >= 1) w.collapsing.delete(i); }
  w.bstate.needsUpdate = true; w.dirtyBake = true;
}

// ---------------------------------------------------------------- arcade: damage, combos, missions, comet, sinkhole, floaters, shake
const ARC = () => S.mode !== 'real';
const fmtMoney = (v) => v >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v / 1e3) + 'k';
let shake = 0;
function addShake(a) { if (ARC() && S.shake) shake = Math.min(1.5, shake + a); }
function popup(x, y, z, text, cls) {
  if (!ARC() || screen !== 'game') return;
  const v = new THREE.Vector3(x, y, z).project(camera); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return;
  if (cls === 'big') document.querySelectorAll('#pops .big').forEach((e) => e.remove());
  else { const t = performance.now(); if (t - (popup.last || 0) < 180) return; popup.last = t; }
  const el = document.createElement('div'); el.className = 'pop ' + (cls || ''); el.textContent = text;
  el.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
  $('pops').appendChild(el); setTimeout(() => el.remove(), 1600);
}
function onCollapse(i, why) {
  const w = world, b = w.info[i];
  const val = b.area * Math.max(1, b.h / 3.2) * 2600; w.damage += val;
  const now = performance.now();
  if (now - w.comboT < 1400) w.combo++; else w.combo = 1; w.comboT = now;
  popup(b.cx, b.y1, b.cz, '+' + fmtMoney(val));
  if (w.combo >= 3 && w.combo % 3 === 0) popup(b.cx, b.y1 + w.H * 0.05, b.cz, 'COMBO ×' + w.combo + '!', 'big');
  w.bestCombo = Math.max(w.bestCombo, w.combo);
  addShake(Math.min(0.35, 0.05 + b.h / 200));
  SND.crumble(Math.min(1, 0.3 + b.h / 60));
  if (ARC()) for (let k = 0; k < 2; k++) addFloater(b.cx + (Math.random() - 0.5) * 10, b.cz + (Math.random() - 0.5) * 10, 1);
  if (why === 'comet') w.cometHits++;
  w.byKind[why] = (w.byKind[why] || 0) + 1;
}
// missions
const MISSIONS = [
  { t: 'Knock down 10 buildings', ok: (w) => w.down >= 10 },
  { t: 'Flood a quarter of the town', ok: (w) => sim && sim.stats.wet >= 0.25 },
  { t: 'Topple the tallest building', ok: (w) => w.tallId >= 0 && w.bdata[w.tallId * 4] > 0 },
  { t: 'Cause $100M of damage', ok: (w) => w.damage >= 1e8 },
  { t: 'Get a 6× combo', ok: (w) => w.bestCombo >= 6 },
  { t: 'Flatten 5 buildings with one comet', ok: (w) => w.bestComet >= 5 },
  { t: 'Release 29 rubber ducks', ok: (w) => w.ducks >= 29 },
  { t: 'Knock down 100 buildings', ok: (w) => w.down >= 100 },
  { t: 'Flood half the town', ok: (w) => sim && sim.stats.wet >= 0.5 },
  { t: 'Cause $1 billion of damage', ok: (w) => w.damage >= 1e9 },
  { t: 'Shake down 15 buildings with earthquakes', ok: (w) => (w.byKind.quake || 0) >= 15 },
  { t: 'Hit 10 buildings with meteors', ok: (w) => (w.byKind.meteor || 0) >= 10 },
  { t: 'Flatten 5 buildings with water bombs', ok: (w) => (w.byKind.bomb || 0) >= 5 },
  { t: 'Let the giant duck stomp 15 buildings', ok: (w) => (w.byKind.duck || 0) >= 15 },
  { t: 'Wipe out half the buildings', ok: (w) => w.NB > 0 && w.down >= w.NB / 2 },
];
function drawMissions() {
  const w = world, el = $('missions'); if (!w || !ARC()) { el.style.display = 'none'; return; }
  el.style.display = '';
  const open = MISSIONS.map((m, i) => i).filter((i) => !w.mDone.has(i)).slice(0, 3);
  el.innerHTML = '<div class="mh">Missions <span>' + w.mDone.size + '/' + MISSIONS.length + '</span></div>' + open.map((i) => '<div class="m"><i></i>' + MISSIONS[i].t + '</div>').join('') + (open.length ? '' : '<div class="m done"><i></i>All done. Town destroyed!</div>');
  $('dmg').style.display = ''; $('dmg').innerHTML = 'Damage <b>' + fmtMoney(w.damage) + '</b>' + medalHTML();
}
function checkMissions() {
  const w = world; if (!w || !ARC()) return; let changed = false;
  MISSIONS.forEach((m, i) => { if (!w.mDone.has(i) && m.ok(w)) { w.mDone.add(i); changed = true; toast('Mission done: ' + m.t); SND.chime(); TL.d.missions = (TL.d.missions || 0) + 1; for (let k = 0; k < 60; k++) spawn(w.tap.x, w.wallTop, w.tap.z, (Math.random() - 0.5) * 40, 10 + Math.random() * 30, (Math.random() - 0.5) * 40, Math.random(), Math.random(), Math.random(), 2.5); } });
  if (changed || sim.frame % 30 === 0) drawMissions();
}
// tools
function setTool(t) { world.tool = t; for (const [id, k] of [['tTap', 'tap'], ['tComet', 'comet'], ['tSink', 'sink'], ['tBomb', 'bomb']]) $(id).classList.toggle('on', t === k); toast(t === 'tap' ? 'Click the map to move the tap.' : t === 'comet' ? 'Click anywhere to drop an ice comet.' : t === 'bomb' ? 'Click anywhere to drop a giant water bomb.' : 'Click to open a sinkhole that swallows water. Click it again to close.'); }
function toggleDis(on) { const d = $('dis'); on = on === undefined ? d.style.display === 'none' : on; d.style.display = on ? 'grid' : 'none'; $('disBtn').setAttribute('aria-expanded', on); }
// medals: earned by missions, best result kept per place
const MEDALS = [[3, 'Bronze', '#d08a4a'], [7, 'Silver', '#cfd8e0'], [11, 'Gold', '#ffcf4a'], [15, 'Platinum', '#9ff0ff']];
const medalOf = (n) => { let m = null; for (const x of MEDALS) if (n >= x[0]) m = x; return m; };
function loadBest() { try { return JSON.parse(localStorage.getItem('fytBest') || '{}'); } catch (e) { return {}; } }
function saveBest() {
  const w = world; if (!w || !ARC()) return; const all = loadBest(); const k = w.name || 'town', o = all[k] || { dmg: 0, m: 0 };
  if (w.damage > o.dmg || w.mDone.size > o.m) { all[k] = { dmg: Math.max(o.dmg, w.damage), m: Math.max(o.m, w.mDone.size) }; try { localStorage.setItem('fytBest', JSON.stringify(all)); } catch (e) {} }
}
function medalHTML() {
  const w = world, m = medalOf(w.mDone.size), best = loadBest()[w.name || 'town'];
  let h = m ? '<span id="medal"><i style="background:' + m[2] + '"></i>' + m[1] + '</span>' : '';
  if (best && best.dmg > w.damage) h += '<span id="medal">best ' + fmtMoney(best.dmg) + '</span>';
  return h;
}
// share card: a picture of the town with the damage report on it
async function shareCard() {
  const w = world; if (!w) return;
  closeModal(); toggleDis(false);
  renderer.render(scene, camera);
  const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const src = renderer.domElement, sr = src.width / src.height, tr = W / H;
  let sw = src.width, sh = src.height, sx = 0, sy = 0; if (sr > tr) { sw = sh * tr; sx = (src.width - sw) / 2; } else { sh = sw / tr; sy = (src.height - sh) / 2; }
  g.fillStyle = '#071019'; g.fillRect(0, 0, W, H); g.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W * 0.75, 0); gr.addColorStop(0, 'rgba(4,10,20,.92)'); gr.addColorStop(0.55, 'rgba(4,10,20,.55)'); gr.addColorStop(1, 'rgba(4,10,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  try { await document.fonts.load('800 40px Unbounded'); } catch (e) {}
  const hf = '"Unbounded", system-ui, sans-serif', bf = '"Inter", system-ui, sans-serif';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#7fe0ff'; g.font = '700 22px ' + hf; g.fillText('FLOOD YOUR TOWN', 56, 78);
  g.fillStyle = '#fff'; g.font = '800 46px ' + hf; let nm = w.name || 'My town'; while (g.measureText(nm).width > 640 && nm.length > 4) nm = nm.slice(0, -2); if (nm !== (w.name || 'My town')) nm += '…'; g.fillText(nm, 56, 140);
  g.fillStyle = '#a9bccc'; g.font = '600 22px ' + bf; g.fillText('Damage bill', 56, 222);
  g.fillStyle = '#ffd27a'; g.font = '800 88px ' + hf; g.fillText(fmtMoney(w.damage), 52, 312);
  g.fillStyle = '#e6f2fb'; g.font = '600 26px ' + bf;
  const wet = sim ? Math.round(sim.stats.wet * 100) : 0;
  g.fillText(w.down + ' of ' + w.NB + ' buildings down', 56, 372); g.fillText(wet + '% of the town under water', 56, 412); g.fillText(w.mDone.size + ' of ' + MISSIONS.length + ' missions · best combo ×' + w.bestCombo, 56, 452);
  const m = medalOf(w.mDone.size);
  if (m) { g.beginPath(); g.arc(84, 518, 28, 0, PI * 2); g.fillStyle = m[2]; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke(); g.fillStyle = '#fff'; g.font = '800 30px ' + hf; g.fillText(m[1] + ' medal', 128, 530); }
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 18px ' + bf; g.fillText('261207w.github.io/Claude-Games', 56, H - 30);
  const url = cv.toDataURL('image/jpeg', 0.9); $('shareImg').src = url; shareCard.url = url;
  cv.toBlob((b) => { shareCard.blob = b; }, 'image/jpeg', 0.9);
  $('shareGo').style.display = navigator.share ? '' : 'none';
  openModal('shareM'); TL.d.shares = (TL.d.shares || 0) + 1;
}
async function shareGo() {
  const b = shareCard.blob; const text = 'I did ' + fmtMoney(world.damage) + ' of flood damage to ' + (world.name || 'my town') + ' in Flood your town';
  try { const f = b && new File([b], 'flood-your-town.jpg', { type: 'image/jpeg' }); if (f && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text }); else await navigator.share({ text, url: 'https://261207w.github.io/Claude-Games/games/flood-your-town/' }); } catch (e) {}
}
function shareDl() { const a = document.createElement('a'); a.href = shareCard.url; a.download = 'flood-your-town.jpg'; document.body.appendChild(a); a.click(); a.remove(); }
function useTool(x, z) {
  const w = world;
  if (w.tool === 'tap') { moveTap(x, z); TL.d.tapMoves++; }
  else if (w.tool === 'comet') comet(x, z);
  else if (w.tool === 'bomb') waterBomb(x, z);
  else if (w.tool === 'sink') { if (w.sink && Math.hypot(w.sink.x - x, w.sink.z - z) < w.H * 0.06) { w.sink = null; w.sinkMesh.visible = false; } else { w.sink = { x, z }; w.sinkMesh.visible = true; w.sinkMesh.position.set(x, sim.groundAt((x + w.H) / (2 * w.H), 1 - (z + w.H) / (2 * w.H)) + 1, z); TL.d.sinks = (TL.d.sinks || 0) + 1; } }
}
// projectiles: ice comets, meteor showers, water bombs (several can fly at once)
const projGeo = new THREE.SphereGeometry(1, 20, 14);
const projMat = { comet: new THREE.MeshBasicMaterial({ color: '#e8fbff' }), meteor: new THREE.MeshBasicMaterial({ color: '#ffb36b' }), bomb: new THREE.MeshPhysicalMaterial({ color: '#4fc8ff', transparent: true, opacity: 0.85, roughness: 0.05, transmission: 0.3 }) };
function launch(kind, x, z, delay) {
  const w = world; if (!w || !sim) return;
  const g = sim.groundAt((x + w.H) / (2 * w.H), 1 - (z + w.H) / (2 * w.H));
  const size = kind === 'bomb' ? w.H * 0.05 : kind === 'meteor' ? Math.max(2, w.H * 0.008) : Math.max(3, w.H * 0.012);
  const m = new THREE.Mesh(projGeo, projMat[kind]); m.scale.setScalar(size); m.visible = false; w.group.add(m);
  const a = Math.random() * 0.6 - 0.3;
  const sx = x - w.H * (0.6 + a), sz = z - w.H * (0.4 - a);
  w.projs.push({ kind, x, z, g, t: -(delay || 0), sx, sy: w.wallTop + w.H * 1.2, sz, m, dur: kind === 'bomb' ? 1.3 : 0.9 });
  if (!delay) SND.whoosh();
}
function comet(x, z) { const w = world; if (w.projs.some((p) => p.kind === 'comet')) return; launch('comet', x, z); TL.d.comets = (TL.d.comets || 0) + 1; }
function meteorShower() {
  const w = world; if (!w || !sim) return;
  const n = ARC() ? 14 : 6;
  for (let i = 0; i < n; i++) launch('meteor', (Math.random() * 1.7 - 0.85) * w.H, (Math.random() * 1.7 - 0.85) * w.H, i * 0.28 + Math.random() * 0.2);
  SND.whoosh(); toast('Meteor shower!'); TL.d.meteors = (TL.d.meteors || 0) + 1;
}
function waterBomb(x, z) { launch('bomb', x, z); TL.d.bombs = (TL.d.bombs || 0) + 1; }
function updateComet(dt) {
  const w = world; if (!w || !w.projs.length) return;
  for (let j = w.projs.length - 1; j >= 0; j--) {
    const c = w.projs[j]; const was = c.t; c.t += dt / c.dur;
    if (c.t < 0) continue;
    if (was < 0 && c.kind === 'meteor' && Math.random() < 0.3) SND.whoosh();
    const k = Math.min(1, c.t); c.m.visible = true;
    c.m.position.set(c.sx + (c.x - c.sx) * k, c.sy + (c.g - c.sy) * k, c.sz + (c.z - c.sz) * k);
    const P = c.m.position, tr = c.kind === 'meteor' ? [1, 0.6, 0.25] : c.kind === 'bomb' ? [0.4, 0.8, 1] : [0.7, 0.9, 1];
    for (let i = 0; i < (c.kind === 'bomb' ? 2 : 4); i++) spawn(P.x, P.y, P.z, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, tr[0], tr[1], tr[2], 0.7);
    if (k < 1) continue;
    w.projs.splice(j, 1); w.group.remove(c.m); impact(c);
  }
}
function impact(c) {
  const w = world, u = (c.x + w.H) / (2 * w.H), v = 1 - (c.z + w.H) / (2 * w.H);
  const big = ARC();
  const R = c.kind === 'meteor' ? w.H * (big ? 0.05 : 0.025) : c.kind === 'bomb' ? w.H * (big ? 0.07 : 0.04) : w.H * (big ? 0.12 : 0.05);
  const amt = c.kind === 'bomb' ? (big ? 60 : 30) : c.kind === 'meteor' ? (big ? 5 : 2) : (big ? 14 : 6);
  // stack booms if two land in the same frame: keep the strongest
  if (!sim.boom || sim.boom.amt < amt) sim.boom = { u, v, r: R / (2 * w.H), amt };
  let hits = 0;
  w.info.forEach((b, i) => { const d = Math.hypot(b.cx - c.x, b.cz - c.z); if (d < R * 1.1 && w.bdata[i * 4] <= 0) { startCollapse(i, c.kind, (b.cx - c.x) / (d || 1), (b.cz - c.z) / (d || 1)); hits++; } });
  if (c.kind === 'comet') w.bestComet = Math.max(w.bestComet, hits);
  U.flash.value = Math.max(U.flash.value, c.kind === 'meteor' ? 0.25 : 0.6); addShake(c.kind === 'meteor' ? 0.4 : 1.2);
  if (c.kind === 'bomb') SND.splash(); else SND.boom(c.kind === 'meteor' ? 0.5 : 1);
  const n = c.kind === 'meteor' ? 90 : 260, col = c.kind === 'meteor' ? [1, 0.55, 0.2] : null;
  for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, sp = 10 + Math.random() * 50; const r = col || [0.85 + Math.random() * 0.15, 0.95, 1]; spawn(c.x, c.g + 2, c.z, Math.cos(a) * sp, 15 + Math.random() * 50, Math.sin(a) * sp, r[0], r[1], r[2], 2.2); }
  if (hits > 1 && c.kind !== 'meteor') popup(c.x, c.g + w.H * 0.08, c.z, hits + ' buildings!', 'big');
}
// earthquake: the tank shakes, tall and weak buildings fall in waves, water sloshes
function earthquake() {
  const w = world; if (!w || !sim || w.quake) return;
  w.quake = { t: 0, dur: ARC() ? 5 : 3.5 }; toast('Earthquake!'); SND.rumble(w.quake.dur); TL.d.quakes = (TL.d.quakes || 0) + 1;
}
// giant duck: wades in from one wall, stomps across town, leaves from the other side
function giantDuck() {
  const w = world; if (!w || !sim || w.kaiju) return;
  const F = w.flo; const m = new THREE.Mesh(F.ducks.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }));
  const sc = w.H * (ARC() ? 0.22 : 0.12); m.scale.setScalar(sc); w.group.add(m);
  const a = Math.random() * PI * 2, x0 = Math.cos(a) * w.H * 0.95, z0 = Math.sin(a) * w.H * 0.95;
  const b = a + PI + (Math.random() - 0.5) * 1.2, x1 = Math.cos(b) * w.H * 0.95, z1 = Math.sin(b) * w.H * 0.95;
  w.kaiju = { m, sc, x0, z0, x1, z1, t: 0, dur: ARC() ? 22 : 30, step: 0, foot: 0 };
  toast('A giant duck is coming!'); SND.quack(); TL.d.kaiju = (TL.d.kaiju || 0) + 1;
}
function updateKaiju(dt) {
  const w = world, K = w && w.kaiju; if (!K) return;
  K.t += dt; const k = Math.min(1, K.t / K.dur);
  const x = K.x0 + (K.x1 - K.x0) * k, z = K.z0 + (K.z1 - K.z0) * k;
  const u = (x + w.H) / (2 * w.H), v = 1 - (z + w.H) / (2 * w.H);
  const g = sim.groundAt(u, v), wd = sim.depthAt ? sim.depthAt(u, v) : 0;
  const ph = K.t * 3.2, swim = wd > K.sc * 0.4;
  const bob = swim ? Math.sin(ph) * K.sc * 0.03 : Math.abs(Math.sin(ph)) * K.sc * 0.12;
  K.m.position.set(x, (swim ? g + wd - K.sc * 0.25 : g) + bob, z);
  K.m.rotation.set(0, Math.atan2(K.x1 - K.x0, K.z1 - K.z0), swim ? 0 : Math.sin(ph) * 0.12);
  // each footfall: shake, splash, crush what's underfoot
  const st = Math.floor(ph / PI);
  if (st !== K.step) { K.step = st;
    const R = K.sc * 0.55; let hits = 0;
    w.info.forEach((bd, i) => { const d = Math.hypot(bd.cx - x, bd.cz - z); if (d < R && w.bdata[i * 4] <= 0) { startCollapse(i, 'duck', (bd.cx - x) / (d || 1), (bd.cz - z) / (d || 1)); hits++; } });
    addShake(swim ? 0.15 : 0.5); if (!swim) SND.boom(0.45);
    if (!sim.boom) sim.boom = { u, v, r: R / (2 * w.H), amt: swim ? 4 : 2 };
    if (Math.random() < 0.25) SND.quack();
    for (let i = 0; i < 40; i++) { const a = Math.random() * PI * 2, sp = 8 + Math.random() * 20; spawn(x, g + 2, z, Math.cos(a) * sp, 6 + Math.random() * 14, Math.sin(a) * sp, 0.55, 0.5, 0.42, 1.6); }
  }
  if (k >= 1) { w.group.remove(K.m); K.m.material.dispose(); w.kaiju = null; }
}
function updateQuake(dt) {
  const w = world, q = w && w.quake; if (!q) return;
  q.t += dt; const k = q.t / q.dur, env = Math.sin(Math.min(1, k) * PI);
  if (S.shake) shake = Math.max(shake, env * 1.3); else shake = 0;
  w.group.position.x = Math.sin(q.t * 37) * env * w.H * 0.004; w.group.position.z = Math.cos(q.t * 29) * env * w.H * 0.003;
  // buildings: each frame a few may fall, taller ones more likely
  const rate = (ARC() ? 0.06 : 0.012) * env * dt;
  for (let i = 0; i < w.info.length; i++) { if (w.bdata[i * 4] > 0) continue; const b = w.info[i]; if (Math.random() < rate * (0.3 + b.h / 25) * (2 - S.bstr)) startCollapse(i, 'quake'); }
  // slosh: random small booms
  if (Math.random() < dt * 6 * env && !sim.boom) sim.boom = { u: Math.random(), v: Math.random(), r: 0.06, amt: ARC() ? 3 : 1.5 };
  if (q.t >= q.dur) { w.quake = null; w.group.position.x = w.group.position.z = 0; }
}
// floaters: giant rubber ducks + crates that ride the current
function addFloater(x, z, kind) {
  const F = world.flo; const i = F.head; F.head = (F.head + 1) % F.n;
  F.x[i] = x; F.z[i] = z; F.vx[i] = 0; F.vz[i] = 0; F.y[i] = -1e5; F.kind[i] = kind; F.alive[i] = 1; F.yaw[i] = Math.random() * 6.28;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function updateFloaters(dt, simDt, t) {
  const w = world, F = w.flo; if (!sim) return;
  const show = ARC();
  F.ducks.visible = show; F.crates.visible = show; if (!show) return;
  const data = sim.floIn.image.data;
  for (let i = 0; i < F.n; i++) { data[i * 4] = (F.x[i] + w.H) / (2 * w.H); data[i * 4 + 1] = 1 - (F.z[i] + w.H) / (2 * w.H); }
  sim.floIn.needsUpdate = true;
  if (sim.frame % 2 === 0) sim.readFloaters();
  const o = sim.floOut; let nd = 0, nc = 0; const sc = Math.max(4, w.H * 0.008);
  for (let i = 0; i < F.n; i++) {
    if (!F.alive[i]) continue;
    const d = o[i * 4], vx = o[i * 4 + 1], vz = -o[i * 4 + 2], g = o[i * 4 + 3];
    if (d > 0.3) { const k = Math.min(1, dt * 2); F.vx[i] += (vx * 1.3 - F.vx[i]) * k; F.vz[i] += (vz * 1.3 - F.vz[i]) * k; }
    else { F.vx[i] *= 0.9; F.vz[i] *= 0.9; }
    F.x[i] = clamp(F.x[i] + F.vx[i] * simDt, -w.H + sc, w.H - sc); F.z[i] = clamp(F.z[i] + F.vz[i] * simDt, -w.H + sc, w.H - sc);
    const ty = g + Math.max(d, 0) + (F.kind[i] ? 0 : sc * 0.15);
    F.y[i] = F.y[i] < -1e4 ? ty : F.y[i] + (ty - F.y[i]) * Math.min(1, dt * 5);
    const sp = Math.hypot(F.vx[i], F.vz[i]); if (sp > 0.3) F.yaw[i] += (Math.atan2(F.vx[i], F.vz[i]) - F.yaw[i]) * Math.min(1, dt * 1.5);
    _e.set(Math.sin(t * 2 + i) * 0.12, F.yaw[i], Math.cos(t * 1.7 + i) * 0.12); _q.setFromEuler(_e);
    _m4.compose(_v.set(F.x[i], F.y[i], F.z[i]), _q, _s.setScalar(F.kind[i] ? sc * 0.8 : sc));
    if (F.kind[i]) F.crates.setMatrixAt(nc++, _m4); else F.ducks.setMatrixAt(nd++, _m4);
  }
  F.ducks.count = nd; F.crates.count = nc; F.ducks.instanceMatrix.needsUpdate = true; F.crates.instanceMatrix.needsUpdate = true;
}
function makeFloaters(group) {
  const n = 256;
  const body = new THREE.SphereGeometry(0.5, 14, 10); body.scale(1, 0.7, 1.3); body.translate(0, 0.3, 0);
  const head = new THREE.SphereGeometry(0.3, 12, 8); head.translate(0, 0.85, 0.45);
  const beak = new THREE.ConeGeometry(0.12, 0.3, 8); beak.rotateX(PI / 2); beak.translate(0, 0.8, 0.82);
  const col = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(c, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
  const parts = [col(body, [1, 0.85, 0.1]), col(head, [1, 0.85, 0.1]), col(beak, [1, 0.45, 0.05])].map((g) => g.index ? g.toNonIndexed() : g);
  const merged = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'color']) { const arrs = parts.map((g) => g.attributes[a].array); const tot = arrs.reduce((s, x) => s + x.length, 0); const out = new Float32Array(tot); let o = 0; for (const x of arrs) { out.set(x, o); o += x.length; } merged.setAttribute(a, new THREE.BufferAttribute(out, 3)); }
  const ducks = new THREE.InstancedMesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), n);
  const crates = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.6, 1.4), new THREE.MeshStandardMaterial({ color: '#9a6b3c', roughness: 0.8 }), n);
  ducks.count = 0; crates.count = 0; ducks.frustumCulled = false; crates.frustumCulled = false; group.add(ducks, crates);
  return { n, head: 0, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vz: new Float32Array(n), yaw: new Float32Array(n), kind: new Uint8Array(n), alive: new Uint8Array(n), ducks, crates };
}
// time of day: day, sunset or night (sun/moon direction, light colours, glowing windows)
const TOD = { day: [0.45, 0.8, 0.35, 0, 0], dusk: [0.85, 0.16, 0.3, 1, 0], night: [-0.4, 0.62, 0.3, 0, 1] };
const todTarget = { d: 0, n: 0 };
function setTod(t, instant) {
  S.tod = TOD[t] ? t : 'day'; saveSettings(); const a = TOD[S.tod];
  todTarget.d = a[3]; todTarget.n = a[4]; todTarget.dir = new THREE.Vector3(a[0], a[1], a[2]).normalize();
  if (instant) { U.dusk.value = todTarget.d; U.night.value = todTarget.n; SUN.copy(todTarget.dir); }
  const b = $('todBtn'); if (b) { b.querySelector('use').setAttribute('href', S.tod === 'night' ? '#i-moon' : S.tod === 'dusk' ? '#i-dusk' : '#i-sun'); b.setAttribute('aria-label', 'Time of day: ' + (S.tod === 'dusk' ? 'sunset' : S.tod)); }
}
function updateTod(dt) {
  if (!todTarget.dir) return; const k = Math.min(1, dt * 1.2);
  U.dusk.value += (todTarget.d - U.dusk.value) * k; U.night.value += (todTarget.n - U.night.value) * k; SUN.lerp(todTarget.dir, k).normalize();
  const L = world && world.group.userData.lights; if (L) {
    L.sunL.position.copy(SUN).multiplyScalar(1000); L.sunL.intensity = 2.4 * (1 - 0.85 * U.night.value) * (1 - 0.3 * U.dusk.value);
    L.sunL.color.setRGB(1, 1 - 0.25 * U.dusk.value - 0.1 * U.night.value, 1 - 0.4 * U.dusk.value + 0.1 * U.night.value);
    L.hemi.intensity = 1 - 0.7 * U.night.value;
  }
}
function setMode(m) {
  S.mode = m; saveSettings();
  for (const [id, k] of [['modeArc', 'arcade'], ['modeReal', 'real'], ['gArc', 'arcade'], ['gReal', 'real']]) { const e = $(id); if (e) e.classList.toggle('on', S.mode === k); }
  U.topple.value = ARC() ? 1 : 0;
  if (world) { drawMissions(); if (!ARC()) { $('dmg').style.display = 'none'; } }
}

// ---------------------------------------------------------------- sound (synthesised, starts after first input)
const SND = {
  ctx: null, out: null, nb: null, rush: null, rain: null,
  init() {
    if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.connect(c.destination); this.vol();
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = nb;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(); return { g, fl }; };
    this.rush = loop('bandpass', 500, 0.7); this.rain = loop('highpass', 2500, 0.5); this.deep = loop('lowpass', 160, 0.8);
  },
  vol() { if (this.out) this.out.gain.value = S.sound ? S.vol : 0; },
  set(node, v) { if (node) node.g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.3); },
  burst(f, dur, amp, type) { const c = this.ctx; if (!c || !S.sound) return; const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.value = f; const g = c.createGain(); const t = c.currentTime; g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur); },
  tone(f0, f1, dur, amp, type) { const c = this.ctx; if (!c || !S.sound) return; const o = c.createOscillator(); o.type = type || 'sine'; const g = c.createGain(); const t = c.currentTime; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur); },
  crumble(s) { this.burst(300 + Math.random() * 300, 0.5 + s, 0.25 * s); this.burst(1200, 0.2, 0.05 * s, 'bandpass'); },
  boom(k = 1) { this.tone(90 / Math.sqrt(k), 25, 1.6 * k, 0.6 * k); this.burst(500, 1.8 * k, 0.6 * k); },
  quack() { const c = this.ctx; if (!c || !S.sound) return; const t = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.35); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.4); o.connect(f); f.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.45); },
  splash() { this.burst(900, 1.4, 0.5); this.burst(3000, 0.8, 0.25, 'highpass'); this.tone(140, 40, 0.8, 0.3); },
  rumble(d) { this.burst(70, d, 0.7); this.burst(140, d * 0.8, 0.4); this.tone(45, 30, d, 0.4); },
  whoosh() { this.burst(2000, 0.9, 0.12, 'bandpass'); },
  thunder() { setTimeout(() => { this.burst(180, 3.2, 0.5); this.burst(90, 2.5, 0.4); }, 300 + Math.random() * 900); },
  squeak() { this.tone(1300, 1900, 0.12, 0.08, 'square'); setTimeout(() => this.tone(1500, 1100, 0.1, 0.06, 'square'), 120); },
  chime() { this.tone(880, 880, 0.5, 0.12); setTimeout(() => this.tone(1320, 1320, 0.6, 0.1), 110); },
  update() {
    if (!this.ctx || !world) return; const w = world;
    const fl = sim ? sim.stats.wet : 0, onTap = w.tap.on ? 0.12 + 0.18 * S.flow : 0;
    this.set(this.rush, (screen === 'game' ? 1 : 0.3) * (onTap + Math.min(0.15, fl * 0.4) + (w.wave ? 0.35 : 0)));
    this.set(this.rain, w.weather === 'storm' ? 0.22 : w.weather === 'rain' ? 0.1 : 0);
    this.set(this.deep, w.wave ? 0.5 : w.weather === 'storm' ? 0.12 : 0);
  },
};
['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => { SND.init(); if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); }, { once: false, passive: true }));

// ---------------------------------------------------------------- weather
function setWeather(kind, quiet) {
  const w = world; if (!w) return; w.weather = kind || 'clear';
  if (!quiet && kind !== 'clear') { if (kind === 'storm') TL.d.storms++; else TL.d.rain++; }
  for (const [id, k] of [['wClear', 'clear'], ['wRain', 'rain'], ['wStorm', 'storm']]) $(id).classList.toggle('on', w.weather === k);
  if (w.rain) { w.rain.visible = w.weather !== 'clear'; const tot = w.rain.geometry.attributes.position.count; w.rain.geometry.setDrawRange(0, w.weather === 'storm' ? tot : Math.floor(tot * 0.45) & ~1); }
}
function tsunami() {
  const w = world; if (!w || !sim || w.wave) return;
  // the wave starts at the far wall from the camera so it rolls towards you
  const v = camera.position.clone().sub(controls.target); let edge;
  if (Math.abs(v.x) > Math.abs(v.z)) edge = v.x > 0 ? 1 : 3; else edge = v.z > 0 ? 0 : 2;
  w.wave = { t: 0, dur: 5, edge }; TL.d.waves++; toast('Tsunami incoming!'); addShake(0.6); SND.boom();
}
function updateWeather(dt, t) {
  const w = world; const target = w.weather === 'storm' ? 1 : w.weather === 'rain' ? 0.45 : 0;
  U.storm.value += (target - U.storm.value) * Math.min(1, dt * 1.5); U.dark.value = U.storm.value;
  if (w.rain) { const wd = w.weather === 'storm' ? 1 : 0.15; w.rain.material.uniforms.wind.value.set(Math.sin(t * 0.3) * wd, Math.cos(t * 0.23) * wd * 0.6); }
  if (sim) sim.water.material.uniforms.rainAmt.value = w.weather === 'storm' ? 1 : w.weather === 'rain' ? 0.6 : 0;
  // lightning
  U.flash.value *= Math.exp(-dt * 7);
  if (w.weather === 'storm' && S.lightning) {
    w.nextBolt -= dt;
    if (w.nextBolt <= 0) {
      w.nextBolt = 2.5 + Math.random() * 6; U.flash.value = 1; w.boltT = 0.25; SND.thunder(); addShake(0.15);
      const H = w.H, pts = []; let x = (Math.random() * 2 - 1) * H * 0.9, z = (Math.random() * 2 - 1) * H * 0.9, y = w.wallTop + H * 0.6;
      const ground = sim ? sim.groundAt((x + H) / (2 * H), 1 - (z + H) / (2 * H)) : 0;
      while (y > ground) { const ny = y - H * 0.04, nx = x + (Math.random() - 0.5) * H * 0.05, nz = z + (Math.random() - 0.5) * H * 0.05; pts.push(x, y, z, nx, Math.max(ny, ground), nz); x = nx; y = ny; z = nz; }
      w.bolt.geometry.dispose(); w.bolt.geometry = new THREE.BufferGeometry(); w.bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      for (let k = 0; k < 40; k++) spawn(x, ground + 1, z, (Math.random() - 0.5) * 20, 5 + Math.random() * 15, (Math.random() - 0.5) * 20, 1, 0.9, 0.6, 0.8);
    }
  }
  if (w.boltT > 0) w.boltT -= dt;
  w.bolt.material.opacity = w.boltT > 0 ? Math.min(1, w.boltT * 6) : 0;
  $('flash').style.opacity = (U.flash.value * 0.22).toFixed(3);
}

// ---------------------------------------------------------------- tap + interaction
function startSpot() {
  const w = world; let best = [0, 0], bh = -Infinity;
  for (let j = 0; j < 30; j++) for (let i = 0; i < 30; i++) {
    const x = (i / 29 - 0.5) * 1.2 * w.H, z = (j / 29 - 0.5) * 1.2 * w.H;
    const g = sim.groundAt((x + w.H) / (2 * w.H), 1 - (z + w.H) / (2 * w.H)), e = w.elev(x, -z);
    if (g - e < 1 && e > bh) { bh = e; best = [x, z]; }
  }
  return best;
}
function moveTap(x, z) {
  const w = world; if (!w) return; const m = sim ? sim.l * 2 : 2;
  w.tap.x = clamp(x, -w.H + m, w.H - m); w.tap.z = clamp(z, -w.H + m, w.H - m);
  w.rig.position.z = w.tap.z; w.trolley.position.x = w.tap.x;
}
function setTap(on) {
  if (!world) return; world.tap.on = on; if (on && !attract) TL.d.tapOns++;
  const b = $('tapBtn'); b.lastElementChild.textContent = on ? 'Close tap' : 'Open tap'; b.classList.toggle('running', on); b.classList.toggle('pri', !on);
}
function setDrain(on) { if (!world) return; world.drain = on; if (on) TL.d.drains++; $('drainBtn').classList.toggle('on', on); }
function updFlow() { $('flowV').textContent = fmtNum(flowM3()) + ' m³/s'; }
$('tapBtn').onclick = () => setTap(!world.tap.on);
$('wClear').onclick = () => setWeather('clear'); $('wRain').onclick = () => setWeather('rain'); $('wStorm').onclick = () => setWeather('storm');
$('waveBtn').onclick = () => { tsunami(); toggleDis(false); };
$('drainBtn').onclick = () => setDrain(!world.drain);
$('clearBtn').onclick = () => { if (sim) { sim.clear(); TL.d.empties++; } };
$('fixBtn').onclick = () => rebuildTown();
$('flowR').oninput = (e) => { S.flow = +e.target.value; saveSettings(); updFlow(); };
$('menuBtn').onclick = () => openModal('menuM');
$('mResume').onclick = closeModal;
$('mNew').onclick = () => { closeModal(); show('pick'); };
$('mTitle').onclick = () => { closeModal(); show('title'); };
$('mRebuild').onclick = () => { closeModal(); rebuild(true); };
$('startBtn').onclick = () => show('pick');
function playDemo() {
  if (world && raw && raw.src === 'demo' && raw.key === 'demo' + S.area) { setTap(false); setWeather('clear', true); TL.d.loads.push({ src: 'demo', area: S.area, res: S.res, dev: S.dev, ok: true }); show('game'); $('gl').focus(); toast(PHONE ? 'Tap the map to move the tap, then press Open tap. Drag to spin, pinch to zoom.' : 'Click the map to move the tap, then press Open tap (or Space).'); }
  else startDemo();
}
$('demoBtn').onclick = () => playDemo();
async function rebuild() {
  if (!raw) return;
  const key = raw.src === 'demo' ? 'demo' + S.area : [raw.lat, raw.lon, S.area, S.img, S.terrZ].join();
  if (key !== raw.key) { if (raw.src === 'demo') return startDemo(); return loadPlace({ lat: raw.lat, lon: raw.lon, name: raw.name, src: raw.src }); }
  const ab = (loadAbort = { cancelled: false }); show('load'); LS.reset('Rebuilding ' + raw.name + '…'); await buildWorld(ab);
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
function initInput() {
  const cv = $('gl');
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; });
  cv.addEventListener('pointerup', (e) => {
    if (!down || !world || screen !== 'game') return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved < 6 && performance.now() - down.t < 500 && down.b === 0) {
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
      const objs = [world.terrain]; if (world.bld) objs.push(world.bld);
      const hit = ray.intersectObjects(objs, false)[0];
      toggleDis(false); if (hit) useTool(hit.point.x, hit.point.z);
    }
    down = null;
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (modalOpen) closeModal(); else if (screen === 'game') openModal('menuM'); else if (screen === 'pick') show('title'); return; }
    if (modalOpen || screen !== 'game' || (e.target.tagName === 'INPUT' && e.target.type !== 'range')) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); setTap(!world.tap.on); }
    else if (k === '1') setWeather('clear'); else if (k === '2' || k === 'r') setWeather(world.weather === 'rain' && k === 'r' ? 'clear' : 'rain'); else if (k === '3') setWeather('storm');
    else if (k === 't') tsunami(); else if (k === 'm') meteorShower(); else if (k === 'g') earthquake(); else if (k === 'n') setTool('bomb'); else if (k === 'k') giantDuck(); else if (k === 'y') setTod(S.tod === 'day' ? 'dusk' : S.tod === 'dusk' ? 'night' : 'day'); else if (k === 'z') setTool('tap'); else if (k === 'c') setTool('comet'); else if (k === 'v') setTool('sink'); else if (k === 'f') setDrain(!world.drain); else if (k === 'x') sim && sim.clear(); else if (k === 'b') rebuildTown();
    keys[k] = true; if (k.startsWith('arrow')) e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}
const keys = {};
function keyControls(dt) {
  const w = world; if (!w) return;
  const sp = w.H * 0.5 * dt; let mx = 0, mz = 0;
  if (keys.w) mz -= 1; if (keys.s) mz += 1; if (keys.a) mx -= 1; if (keys.d) mx += 1;
  if (mx || mz) { const az = controls.getAzimuthalAngle(); const c = Math.cos(az), s = Math.sin(az); moveTap(w.tap.x + (mx * c + mz * s) * sp, w.tap.z + (-mx * s + mz * c) * sp); }
  const off = camera.position.clone().sub(controls.target); const sph = new THREE.Spherical().setFromVector3(off); let ch = false;
  if (keys.arrowleft) { sph.theta -= 1.2 * dt; ch = true; } if (keys.arrowright) { sph.theta += 1.2 * dt; ch = true; }
  if (keys.arrowup) { sph.phi = Math.max(0.05, sph.phi - 0.8 * dt); ch = true; } if (keys.arrowdown) { sph.phi = Math.min(PI * 0.49, sph.phi + 0.8 * dt); ch = true; }
  if (keys.q) { sph.radius *= 1 - 1.2 * dt; ch = true; } if (keys.e) { sph.radius *= 1 + 1.2 * dt; ch = true; }
  if (ch) { sph.radius = clamp(sph.radius, controls.minDistance, controls.maxDistance); off.setFromSpherical(sph); camera.position.copy(controls.target).add(off); }
}

// ---------------------------------------------------------------- loop
let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 60;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!world || !(screen === 'game' || screen === 'title')) return;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (screen === 'game') TL.d.fps = Math.round(fps); }
  if (screen === 'game') keyControls(dt);
  controls.update(); skyMesh.position.copy(camera.position);
  const w = world, t = now / 1000; U.time.value = t;
  updateWeather(dt, t); updateCollapse(dt); updateParticles(dt); updateComet(dt); updateQuake(dt); updateKaiju(dt); updateTod(dt); SND.update();
  if (sim && !modalOpen) {
    sim.step(screen === 'title' ? Math.min(S.speed, 6) : S.speed);
    if (w.dirtyBake && sim.frame % 15 === 0) { sim.bake(false); w.dirtyBake = false; }
    updateFloaters(dt, sim.dt * (screen === 'title' ? Math.min(S.speed, 6) : S.speed), t);
    if (screen === 'game') checkMissions();
    if (ARC() && w.tap.on) { w.duckT -= dt; if (w.duckT <= 0) { w.duckT = 2.5; addFloater(w.tap.x, w.tap.z, 0); w.ducks++; if (screen === 'game') { SND.squeak(); if (w.ducks === 29) toast('29 ducks! In 1992 a ship lost 28,800 bath toys and they floated the oceans for years.'); } } }
  }
  if (sim) {
    const u = sim.water.material.uniforms;
    const gu = (w.tap.x + w.H) / (2 * w.H), gv = 1 - (w.tap.z + w.H) / (2 * w.H);
    const surf = sim.groundAt(gu, gv) + (sim.tapDepth || 0);
    u.tapP.value.set(w.tap.x, w.tap.on ? 1 : 0, w.tap.z);
    const st = w.stream; st.visible = w.tap.on;
    if (st.visible) {
      const top = w.beamY - w.beamR * 6, r = Math.max(0.6, S.tapR * 0.18) * (0.6 + 0.8 * S.flow);
      st.scale.set(r, Math.max(0.1, top - surf), r); st.position.set(w.tap.x, (top + surf) / 2, w.tap.z);
      if (Math.random() < 0.9) for (let k = 0; k < 3; k++) { const a = Math.random() * PI * 2, sp = 3 + Math.random() * 6 * (0.5 + S.flow); spawn(w.tap.x + Math.cos(a) * r, surf + 0.5, w.tap.z + Math.sin(a) * r, Math.cos(a) * sp, 4 + Math.random() * 8, Math.sin(a) * sp, 0.9, 0.96, 1, 1.2); }
    }
    if (screen === 'game' && S.stats && sim.frame % 20 === 1) {
      const s = sim.stats, pools = s.vol / 2500;
      $('stats').innerHTML = `Water <b>${fmtNum(s.vol)} m³</b> · ${fmtNum(pools)} pools<div class="bar"><i style="width:${Math.min(100, s.wet * 100).toFixed(1)}%"></i></div>Flooded <b>${(s.wet * 100).toFixed(1)}%</b> · deepest <b>${s.max.toFixed(1)} m</b><br>Buildings down <b>${w.down.toLocaleString()}</b> of ${w.NB.toLocaleString()}${S.dev ? `<br>${Math.round(fps)} fps · grid ${sim.N}² · ${sim.l.toFixed(2)} m cells` : ''}`;
      TL.d.poured = Math.round(w.poured);
    }
  }
  let off = null;
  if (shake > 0.001) { off = new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(shake * w.H * 0.012); camera.position.add(off); shake *= Math.exp(-dt * 5); }
  renderer.render(scene, camera);
  if (off) camera.position.sub(off);
}

// ---------------------------------------------------------------- boot
if (PHONE) {
  document.querySelector('#title .chip').textContent = 'LIVE WATER SIM';
  document.querySelector('#title .tbox .row .note').textContent = 'Phone mode: lighter water so it runs smoothly. Raise it in Settings.';
  document.querySelector('#menuM .note').textContent = 'Tap the map to move the tap. Drag to spin, two fingers to pan, pinch to zoom.';
  document.documentElement.classList.add('phone');
}
loadSettings();
$('flowR').value = S.flow; updFlow();
liveApply();
initPicker();
if (!initRenderer()) {
  $('title').querySelector('p').textContent = "Your browser can't run the water simulation (needs WebGL2 with float textures). Try Chrome, Edge or Firefox on a PC.";
  $('startBtn').disabled = true; $('demoBtn').disabled = true;
} else { initInput(); requestAnimationFrame(loop); setTimeout(() => startDemo(true), 50); }
TL.init();
for (const [id, t] of [['tTap', 'tap'], ['tComet', 'comet'], ['tSink', 'sink'], ['tBomb', 'bomb']]) $(id).onclick = () => { setTool(t); toggleDis(false); };
$('disBtn').onclick = () => toggleDis();
$('todBtn').onclick = () => setTod(S.tod === 'day' ? 'dusk' : S.tod === 'dusk' ? 'night' : 'day');
setTod(S.tod, true);
$('metBtn').onclick = () => { meteorShower(); toggleDis(false); };
$('quakeBtn').onclick = () => { earthquake(); toggleDis(false); };
$('duckBtn').onclick = () => { giantDuck(); toggleDis(false); };
$('mShare').onclick = () => shareCard();
$('shareGo').onclick = shareGo; $('shareDl').onclick = shareDl; $('shareX').onclick = () => closeModal();
setInterval(saveBest, 5000); addEventListener('pagehide', saveBest);
$('modeArc').onclick = () => setMode('arcade'); $('modeReal').onclick = () => setMode('real');
$('sndBtn').onclick = () => { S.sound = !S.sound; saveSettings(); SND.init(); SND.vol(); $('sndBtn').classList.toggle('off', !S.sound); };
$('sndBtn').classList.toggle('off', !S.sound);
setMode(S.mode);
window.__fyt = { giantDuck, setTod, meteorShower, earthquake, waterBomb, shareCard, toggleDis, S, get world() { return world; }, get sim() { return sim; }, startDemo, playDemo, loadPlace, setTap, moveTap, setWeather, tsunami, renderer, show, comet, setTool, setMode, get camera() { return camera; }, get controls() { return controls; } };
