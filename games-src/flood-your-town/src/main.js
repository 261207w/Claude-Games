// Flood your town: real place -> glass tank diorama -> GPU shallow-water flood.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const VERSION = '0.1.0';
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
  { k: 'rain', lab: 'Rain strength', type: 'range', min: 1, max: 300, step: 1, def: 40, fmt: (v) => v + ' mm/min' },
  { k: 'drain', lab: 'Drain speed', sub: 'How fast water soaks away when Drain is on.', type: 'range', min: 0.1, max: 6, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) + ' m/min' },
  { k: 'fric', lab: 'Thickness', sub: 'Low = runny water, high = slow syrup.', type: 'range', min: 0, max: 1, step: 0.01, def: 0.15, fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'liq', lab: 'Liquid', type: 'select', opts: Object.entries(LIQUIDS).map(([k, v]) => [k, v.name]), def: 'clear' },
  { k: 'murk', lab: 'Murkiness', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5, fmt: (v) => Math.round(v * 100) + '%' },
  { g: 'Display' },
  { k: 'pr', lab: 'Render sharpness', type: 'select', opts: [[0.75, 'Fast'], [1, 'Normal'], [1.5, 'Sharp'], [2, 'Max']], def: 1.5 },
  { k: 'glass', lab: 'Show glass tank', type: 'check', def: true },
  { k: 'bld', lab: 'Show buildings', sub: 'Hidden buildings still block water.', type: 'check', def: true },
  { k: 'stats', lab: 'Show flood stats', type: 'check', def: true },
  { g: 'Developer' },
  { k: 'dev', lab: 'Developer mode', sub: 'Unlocks max map size (10 km), max satellite and terrain detail, water resolution up to 3072 and up to 60 sim steps. Can be very slow or run out of memory.', type: 'check', def: false },
];
const S = {};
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
  d: { v: VERSION, sid: Math.random().toString(36).slice(2, 12), t0: new Date().toISOString(), loads: [], secs: 0, tapOns: 0, tapMoves: 0, rain: 0, drains: 0, empties: 0, poured: 0, maxFlooded: 0, maxDepth: 0, fps: 0, input: { key: 0, mouse: 0, touch: 0 }, screen: innerWidth + 'x' + innerHeight, errors: [] },
  t0: performance.now(), last: 0,
  async init() {
    try { if (!window.claude || !window.claude.use) return; const db = await window.claude.use('db'); if (db) this.db = db; } catch (e) {}
  },
  save() {
    if (!this.db) return;
    const d = this.d; d.secs = Math.round((performance.now() - this.t0) / 1000);
    if (d.secs < 3) return;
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
let screen = 'title';
function show(id) {
  screen = id;
  for (const s of ['title', 'pick', 'load']) $(s).classList.toggle('on', s === id);
  $('game').style.display = id === 'game' ? 'block' : 'none';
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
  saveSettings();
  if (renderer) renderer.setPixelRatio(Math.min(devicePixelRatio || 1, S.pr));
  if (world) {
    if (world.glass) world.glass.visible = S.glass;
    if (world.bld) world.bld.visible = S.bld;
    setLiquid();
  }
  $('stats').style.display = S.stats ? 'block' : 'none';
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
  const db = document.createElement('button'); db.textContent = 'Demo town (offline)'; db.onclick = () => startDemo(); pr.appendChild(db);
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
  bar(f) { $('bar').firstElementChild.style.width = Math.round(clamp(f, 0, 1) * 100) + '%'; },
};
$('loadCancel').onclick = () => { if (loadAbort) loadAbort.cancelled = true; show(world ? 'game' : 'pick'); };
$('loadDemo').onclick = () => startDemo();

// ---------------------------------------------------------------- data fetching (real places)
let raw = null; // cached source data for rebuilds
async function fetchImagery(lat, lon, H, z, prog, ab) {
  const cx = lon2px(lon, z), cy = lat2px(lat, z), m = mpp(lat, z);
  const x0 = cx - H / m, x1 = cx + H / m, y0 = cy - H / m, y1 = cy + H / m;
  const maxT = renderer.capabilities.maxTextureSize;
  const size = Math.min(S.dev ? Math.min(maxT, 16384) : Math.min(maxT, 8192), Math.round(x1 - x0));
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
async function startDemo() {
  const ab = (loadAbort = { cancelled: false });
  show('load'); LS.reset('Building Demo town…');
  TL.d.loads.push({ src: 'demo', area: S.area, res: S.res, dev: S.dev, ok: true });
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
  await buildWorld(ab);
}

// ---------------------------------------------------------------- renderer + scene
let renderer, scene, camera, controls, world = null, sim = null;
const SUN = new THREE.Vector3(0.45, 0.8, 0.35).normalize();
const LIGHT_GLSL = `
uniform vec3 sunDir;
vec3 light(vec3 col, vec3 n){ float d=max(dot(n,sunDir),0.); float hemi=0.5+0.5*n.y; return col*(0.42*hemi+0.18+0.75*d); }`;
function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, S.pr));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#0b1220');
  camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 100000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = PI * 0.49; controls.screenSpacePanning = false;
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  const gl = renderer.getContext();
  if (!renderer.capabilities.isWebGL2 || !gl.getExtension('EXT_color_buffer_float')) return false;
  return true;
}

function disposeWorld() {
  if (!world) return;
  world.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  scene.remove(world.group); world.satTex.dispose();
  if (sim) sim.dispose(); sim = null; world = null;
}

function satMat(extra) {
  return new THREE.ShaderMaterial({
    uniforms: { sat: { value: null }, H: { value: 1 }, sunDir: { value: SUN } },
    vertexShader: `varying vec3 vP; varying vec3 vN; ${extra === 'bld' ? 'attribute vec2 aw; varying vec2 vW;' : ''}
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); ${extra === 'bld' ? 'vW=aw;' : ''} gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D sat; uniform float H; varying vec3 vP; varying vec3 vN; ${extra === 'bld' ? 'varying vec2 vW;' : ''} ${LIGHT_GLSL}
      void main(){ vec2 uv=vec2((vP.x+H)/(2.*H),(vP.z+H)/(2.*H)); vec3 s=texture2D(sat,uv).rgb; vec3 n=normalize(vN);
      ${extra === 'bld' ? `
        if(n.y<0.6){ vec3 wall=mix(s,vec3(0.66,0.64,0.6),0.6); float f=fract(vW.y/3.2); float c=fract(vW.x/3.4);
          float win=step(0.3,f)*step(f,0.78)*step(0.2,c)*step(c,0.8); wall=mix(wall,vec3(0.16,0.2,0.27),0.45*win*step(2.5,vW.y));
          wall*=0.55+0.45*smoothstep(0.,8.,vW.y); s=wall; } else { s*=1.08; }` : ''}
      gl_FragColor=vec4(light(s,n),1.);
#include <colorspace_fragment>

      }`,
  });
}

async function buildWorld(ab) {
  LS.step('w', 'Building 3D model…'); await tick();
  disposeWorld();
  const { H, el, blds } = raw; const ex = S.exag;
  const group = new THREE.Group();
  // elevation sampler (relative)
  let mn = Infinity, mxG = -Infinity; for (const v of el.data) { mn = Math.min(mn, v); mxG = Math.max(mxG, v); }
  const en = el.n;
  const elev = (e, nn) => { const fx = ((e + H) / (2 * H)) * (en - 1), fy = ((H - nn) / (2 * H)) * (en - 1); const x = clamp(Math.floor(fx), 0, en - 2), y = clamp(Math.floor(fy), 0, en - 2); const ax = clamp(fx - x, 0, 1), ay = clamp(fy - y, 0, 1); const d = el.data; return ((d[y * en + x] * (1 - ax) + d[y * en + x + 1] * ax) * (1 - ay) + (d[(y + 1) * en + x] * (1 - ax) + d[(y + 1) * en + x + 1] * ax) * ay - mn) * ex; };
  const gMax = (mxG - mn) * ex, baseY = -Math.max(12, H * 0.02);
  // satellite texture
  const satTex = new THREE.CanvasTexture(raw.img); satTex.colorSpace = THREE.SRGBColorSpace; satTex.flipY = false;
  satTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); satTex.generateMipmaps = true; satTex.minFilter = THREE.LinearMipmapLinearFilter;
  // terrain
  const tg = new THREE.PlaneGeometry(2 * H, 2 * H, Math.min(en - 1, 511), Math.min(en - 1, 511)); tg.rotateX(-PI / 2);
  const pos = tg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, elev(pos.getX(i), -pos.getZ(i)));
  tg.computeVertexNormals();
  const tMat = satMat(); tMat.uniforms.sat.value = satTex; tMat.uniforms.H.value = H;
  const terrain = new THREE.Mesh(tg, tMat); group.add(terrain);
  // soil skirt
  const sk = [], skN = 128;
  const sides = [[(t) => [-H + t * 2 * H, H]], [(t) => [H, H - t * 2 * H]], [(t) => [H - t * 2 * H, -H]], [(t) => [-H, -H + t * 2 * H]]];
  for (const [f] of sides) for (let i = 0; i < skN; i++) {
    const [e0, n0] = f(i / skN), [e1, n1] = f((i + 1) / skN); const h0 = elev(e0, n0), h1 = elev(e1, n1);
    sk.push(e0, h0, -n0, e0, baseY, -n0, e1, h1, -n1, e1, h1, -n1, e0, baseY, -n0, e1, baseY, -n1);
  }
  const skg = new THREE.BufferGeometry(); skg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3));
  const skMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vy; void main(){ vy=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float vy; void main(){ float s=0.5+0.5*sin(vy*0.9)+0.3*sin(vy*3.1); vec3 c=mix(vec3(0.24,0.17,0.11),vec3(0.36,0.27,0.18),s*0.5); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
  group.add(new THREE.Mesh(skg, skMat));
  // plinth
  const pl = new THREE.Mesh(new THREE.BoxGeometry(2 * H * 1.06, H * 0.05, 2 * H * 1.06), new THREE.MeshBasicMaterial({ color: '#1a1f2b' }));
  pl.position.y = baseY - H * 0.025; group.add(pl);
  // buildings
  LS.step('w', `Building 3D model: ${blds.length.toLocaleString()} buildings…`); await tick();
  const P = [], N = [], W = [];
  let t0 = performance.now(), tallest = 0;
  for (let bi = 0; bi < blds.length; bi++) {
    if (performance.now() - t0 > 40) { await tick(); if (ab.cancelled) return; LS.bar(0.75 + 0.15 * (bi / blds.length)); t0 = performance.now(); }
    let p = blds[bi].pts; if (polyArea(p) < 0) p = p.slice().reverse();
    let lo = Infinity, hi = -Infinity; for (const q of p) { const g = elev(q[0], q[1]); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    const y0 = lo - 1, y1 = hi + blds[bi].h * S.bscale; tallest = Math.max(tallest, y1);
    const contour = p.map((q) => new THREE.Vector2(q[0], q[1]));
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { continue; }
    for (const t of tris) for (const k of [t[0], t[2], t[1]]) { P.push(p[k][0], y1, -p[k][1]); N.push(0, 1, 0); W.push(0, 99); }
    let along = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length]; const de = b[0] - a[0], dn = b[1] - a[1], L = Math.hypot(de, dn); if (L < 0.01) continue;
      const nx = dn / L, nz = de / L, hh = y1 - y0;
      P.push(a[0], y0, -a[1], b[0], y0, -b[1], b[0], y1, -b[1], a[0], y0, -a[1], b[0], y1, -b[1], a[0], y1, -a[1]);
      for (let k = 0; k < 6; k++) N.push(nx, 0, nz);
      W.push(along, 0, along + L, 0, along + L, hh, along, 0, along + L, hh, along, hh);
      along += L;
    }
  }
  let bld = null;
  if (P.length) {
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bg.setAttribute('aw', new THREE.Float32BufferAttribute(W, 2));
    const bMat = satMat('bld'); bMat.uniforms.sat.value = satTex; bMat.uniforms.H.value = H; bMat.side = THREE.DoubleSide;
    bld = new THREE.Mesh(bg, bMat); bld.visible = S.bld; group.add(bld);
  }
  const wallTop = gMax + S.wall;
  // glass tank
  const glass = new THREE.Group();
  const gh = wallTop - baseY;
  const gbox = new THREE.BoxGeometry(2 * H + 0.6, gh, 2 * H + 0.6);
  const gm = new THREE.Mesh(gbox, new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }));
  gm.position.y = baseY + gh / 2; gm.renderOrder = 3; glass.add(gm);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(gbox), new THREE.LineBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.55 }));
  edges.position.copy(gm.position); glass.add(edges); glass.visible = S.glass; group.add(glass);
  // tap rig
  const rig = new THREE.Group(); const brass = new THREE.MeshStandardMaterial({ color: '#d9a640', metalness: 0.8, roughness: 0.3 });
  const beamY = wallTop + Math.max(10, H * 0.02), beamR = Math.max(2, H * 0.006);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(beamR, beamR, 2 * H + 4, 12), brass); beam.rotation.z = PI / 2; rig.add(beam);
  const trolley = new THREE.Group();
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(beamR * 1.6, beamR * 2.2, beamR * 6, 16), brass); nozzle.position.y = -beamR * 3; trolley.add(nozzle);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(beamR * 2.5, beamR * 0.5, 8, 20), new THREE.MeshStandardMaterial({ color: '#c0392b', metalness: 0.4, roughness: 0.5 }));
  wheel.rotation.x = PI / 2; wheel.position.y = beamR * 2; trolley.add(wheel);
  rig.add(trolley); rig.position.y = beamY; group.add(rig);
  const sunL = new THREE.DirectionalLight('#ffffff', 2.2); sunL.position.copy(SUN).multiplyScalar(1000); group.add(sunL); group.add(new THREE.HemisphereLight('#bcd8ff', '#3a3020', 1.0));
  // stream
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, col: { value: new THREE.Color() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float time; uniform vec3 col; varying vec2 vUv; void main(){ float s=0.5+0.5*sin(vUv.y*80.+time*30.+sin(vUv.x*25.)*2.); float e=sin(vUv.x*6.2831*3.)*0.5+0.5; gl_FragColor=vec4(mix(col,vec3(1.),0.25*s+0.15*e),0.75); }',
  }));
  stream.visible = false; group.add(stream);
  scene.add(group);
  world = { group, H, baseY, wallTop, gMax, tallest, terrain, bld, glass, rig, trolley, stream, satTex, beamY, beamR, elev, name: raw.name, tap: { x: 0, z: 0, on: false }, rain: false, drain: false, poured: 0 };
  // place tap at the lowest-ish interesting point: centre
  // camera
  const d = H * 2.6; camera.near = Math.max(0.5, H / 400); camera.far = H * 40; camera.updateProjectionMatrix();
  camera.position.set(d * 0.55, Math.max(d * 0.6, tallest * 1.5), d * 0.75); controls.target.set(0, gMax * 0.3, 0); controls.maxDistance = H * 12; controls.minDistance = H * 0.05; controls.update();
  LS.step('w', 'Building 3D model', 'ok'); LS.step('s', 'Filling the tank…'); LS.bar(0.95); await tick();
  try { sim = new Sim(S.res); } catch (e) { TL.err('sim ' + e.message); LS.step('s', 'Water simulation failed: ' + e.message, 'err'); return; }
  LS.step('s', 'Water ready', 'ok'); LS.bar(1);
  setLiquid(); moveTap(...startSpot());
  $('place').textContent = raw.name; show('game'); $('gl').focus();
  toast('Click the map to move the tap. Space turns it on.');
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
    this.bake(); this.clear();
    const px = { value: new THREE.Vector2(1 / N, 1 / N) };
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
      uniforms: { tW: { value: null }, tF: { value: null }, tG: { value: this.G.texture }, px, dt: { value: this.dt }, A: { value: this.A }, l: { value: this.l }, tap: { value: new THREE.Vector4() }, rain: { value: 0 }, drain: { value: 0 }, wallTop: { value: w.wallTop } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW,tF,tG; uniform vec2 px; uniform float dt,A,l,rain,drain,wallTop; uniform vec4 tap; varying vec2 vUv;
        void main(){ vec4 w=texture2D(tW,vUv), f=texture2D(tF,vUv);
          float fl = vUv.x<px.x?0.:texture2D(tF,vUv-vec2(px.x,0.)).y;
          float fr = vUv.x>1.-px.x?0.:texture2D(tF,vUv+vec2(px.x,0.)).x;
          float fu = vUv.y>1.-px.y?0.:texture2D(tF,vUv+vec2(0.,px.y)).w;
          float fd = vUv.y<px.y?0.:texture2D(tF,vUv-vec2(0.,px.y)).z;
          float d = w.r + dt*((fl+fr+fu+fd)-(f.x+f.y+f.z+f.w))/A;
          vec2 q=(vUv-tap.xy)/tap.z; d += dt*tap.w*exp(-0.5*dot(q,q));
          d += dt*rain; d = max(0., d-dt*drain);
          float b=texture2D(tG,vUv).r;
          if(vUv.x<px.x||vUv.x>1.-px.x||vUv.y<px.y||vUv.y>1.-px.y) d=min(d,max(0.,wallTop-b));
          float vx=(fl-f.x+f.y-fr)*0.5, vy=(fd-f.w+f.z-fu)*0.5; float sp=length(vec2(vx,vy))/(max(d,0.1)*l);
          gl_FragColor=vec4(d,sp,0.,1.); }`,
    });
    this.reduce = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, N: { value: N }, B: { value: this.B } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW; uniform float N; uniform int B; varying vec2 vUv;
        void main(){ ivec2 o=ivec2(gl_FragCoord.xy)*B; float s=0.,wet=0.,mx=0.; int n=int(N);
          for(int j=0;j<64;j++){ if(j>=B) break; for(int i=0;i<64;i++){ if(i>=B) break; ivec2 p=o+ivec2(i,j); if(p.x>=n||p.y>=n) continue; float d=texelFetch(tW,p,0).r; s+=d; wet+=step(0.1,d); mx=max(mx,d);} }
          gl_FragColor=vec4(s,wet,mx,1.); }`,
    });
    this.mkWater();
    this.stats = { vol: 0, wet: 0, max: 0 }; this.frame = 0; this.tapBuf = new Float32Array(4);
  }
  bake() {
    const w = world, H = w.H;
    const cam = new THREE.OrthographicCamera(-H, H, H, -H, 1, 1e6); cam.position.set(0, 5e5, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vy; void main(){ vec4 p=modelMatrix*vec4(position,1.); vy=p.y; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying float vy; void main(){ gl_FragColor=vec4(vy,0.,0.,1.); }' });
    const bs = new THREE.Scene(); bs.overrideMaterial = mat;
    const t = w.terrain.clone(); bs.add(t); if (w.bld) bs.add(w.bld.clone());
    for (const o of bs.children) o.visible = true;
    const prev = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha();
    renderer.setClearColor(new THREE.Color(w.baseY, 0, 0), 1);
    renderer.setRenderTarget(this.G); renderer.clear(); renderer.render(bs, cam); renderer.setRenderTarget(null);
    renderer.setClearColor(prev, pa); mat.dispose();
    this.ground = new Float32Array(this.N * this.N * 4); renderer.readRenderTargetPixels(this.G, 0, 0, this.N, this.N, this.ground);
  }
  groundAt(u, v) { const N = this.N, i = clamp(Math.floor(u * N), 0, N - 1), j = clamp(Math.floor(v * N), 0, N - 1); return this.ground[(j * N + i) * 4]; }
  clear() { const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); for (const rt of [...this.W, ...this.F]) { renderer.setRenderTarget(rt); renderer.clear(); } renderer.setRenderTarget(null); renderer.setClearColor(c, a); world.poured = 0; }
  pass(mat, target) { this.quad.material = mat; renderer.setRenderTarget(target); renderer.render(this.qscene, this.qcam); }
  step(n) {
    const w = world, d = this.depth.uniforms, f = this.flux.uniforms;
    f.damp.value = 1 - (0.0004 + S.fric * S.fric * 0.06);
    const flow = flowM3(), sig = Math.max(S.tapR / 2, this.l * 0.8, Math.sqrt(flow) / 8);
    d.tap.value.set((w.tap.x + w.H) / (2 * w.H), 1 - (w.tap.z + w.H) / (2 * w.H), sig / (2 * w.H), w.tap.on ? flow / (2 * PI * sig * sig) : 0);
    d.rain.value = w.rain ? S.rain / 1000 / 60 * 20 : 0; // x20 game-time boost
    d.drain.value = w.drain ? S.drain / 60 * 5 : 0;
    for (let i = 0; i < n; i++) {
      f.tW.value = this.W[0].texture; f.tF.value = this.F[0].texture; this.pass(this.flux, this.F[1]); this.F.reverse();
      d.tW.value = this.W[0].texture; d.tF.value = this.F[0].texture; this.pass(this.depth, this.W[1]); this.W.reverse();
    }
    renderer.setRenderTarget(null);
    if (w.tap.on) w.poured += flow * this.dt * n;
    this.water.material.uniforms.tW.value = this.W[0].texture;
    this.frame++;
    if (this.frame % 20 === 0) this.readStats();
    if (this.frame % 6 === 0) this.readTap();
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
  mkWater() {
    const w = world, M = Math.min(this.N, 1024);
    const g = new THREE.PlaneGeometry(2 * w.H, 2 * w.H, M - 1, M - 1); g.rotateX(-PI / 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { tW: { value: this.W[0].texture }, tG: { value: this.G.texture }, px: { value: new THREE.Vector2(1 / this.N, 1 / this.N) }, l: { value: this.l }, sunDir: { value: SUN }, cS: { value: new THREE.Vector3() }, cD: { value: new THREE.Vector3() }, murk: { value: 0.5 }, glow: { value: 0 }, time: { value: 0 }, tapP: { value: new THREE.Vector3() } },
      vertexShader: `uniform sampler2D tW,tG; varying float vD; varying float vS; varying vec3 vP; varying vec2 vUv;
        void main(){ vUv=uv; vec4 w=texture2D(tW,uv); float b=texture2D(tG,uv).r; vD=w.r; vS=w.g; vec3 p=position; p.y= w.r>0.02? b+w.r : b-2.; vP=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D tW,tG; uniform vec2 px; uniform float l,murk,glow,time; uniform vec3 sunDir,cS,cD,tapP; varying float vD; varying float vS; varying vec3 vP; varying vec2 vUv;
        float Sf(vec2 uv,float h){ float d=texture2D(tW,uv).r; return d>0.02? texture2D(tG,uv).r+d : h; }
        void main(){ if(vD<0.03) discard; float h=vP.y;
          float hl=Sf(vUv-vec2(px.x,0.),h), hr=Sf(vUv+vec2(px.x,0.),h), hu=Sf(vUv+vec2(0.,px.y),h), hd=Sf(vUv-vec2(0.,px.y),h);
          vec3 n=normalize(vec3(clamp(hl-hr,-6.,6.), 2.*l, clamp(hu-hd,-6.,6.)));
          n=normalize(n+0.06*vec3(sin(vP.x*0.35+time*1.7)+sin(vP.z*0.27-time*1.3),0.,cos(vP.z*0.31+time*1.5)+cos(vP.x*0.22-time)));
          vec3 V=normalize(cameraPosition-vP); float fres=0.03+0.97*pow(1.-max(dot(n,V),0.),5.);
          vec3 base=mix(cS,cD,1.-exp(-vD*0.12*(0.3+murk)));
          float diff=max(dot(n,sunDir),0.); vec3 col=base*(0.5+0.6*diff);
          col=mix(col,vec3(0.62,0.76,0.92),fres*0.55*(1.-glow));
          float spec=pow(max(dot(reflect(-sunDir,n),V),0.),140.)*1.6*(1.-glow);
          float dt=length(vP.xz-tapP.xz); float foam=smoothstep(1.5,5.,vS)*0.5+(1.-smoothstep(0.03,0.25,vD))*0.25+tapP.y*exp(-dt*dt/(l*l*30.))*0.6;
          col=mix(col,vec3(0.95),clamp(foam,0.,0.8))+spec; col+=base*glow*(0.6+0.4*sin(time*2.+vP.x*0.05+vP.z*0.04));
          float a=1.-exp(-vD*(0.04+murk*0.5)); a=clamp(max(a,fres*0.6)+foam+spec,0.22,0.97);
          gl_FragColor=vec4(col,a);
#include <colorspace_fragment>

        }`,
    });
    this.water = new THREE.Mesh(g, mat); this.water.renderOrder = 2; this.water.frustumCulled = false; w.group.add(this.water);
  }
  dispose() { for (const rt of [this.G, ...this.W, ...this.F, this.RT]) rt.dispose(); for (const m of [this.flux, this.depth, this.reduce]) m.dispose(); this.quad.geometry.dispose(); if (this.water) { this.water.geometry.dispose(); this.water.material.dispose(); world && world.group.remove(this.water); } }
}
function setLiquid() {
  if (!sim) return; const L = LIQUIDS[S.liq] || LIQUIDS.clear; const u = sim.water.material.uniforms;
  const lin = (a) => new THREE.Vector3(...a.map((c) => Math.pow(c, 2.2)));
  u.cS.value.copy(lin(L.sh)); u.cD.value.copy(lin(L.dp)); u.murk.value = L.murk * (0.3 + S.murk * 1.4); u.glow.value = L.glow;
  world.stream.material.uniforms.col.value.setRGB(...L.sh, THREE.SRGBColorSpace);
}

// ---------------------------------------------------------------- tap + interaction
function startSpot() { // highest open ground (not a roof) in the middle of the map, so water runs downhill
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
  if (!world) return; world.tap.on = on; if (on) TL.d.tapOns++;
  const b = $('tapBtn'); b.textContent = on ? 'Turn tap off' : 'Turn tap on'; b.classList.toggle('on', !on); b.classList.toggle('pri', !on);
  b.style.background = on ? '#3a2430' : ''; b.style.color = on ? '#ffd2d2' : '';
}
function setRain(on) { if (!world) return; world.rain = on; if (on) TL.d.rain++; $('rainBtn').classList.toggle('on', on); }
function setDrain(on) { if (!world) return; world.drain = on; if (on) TL.d.drains++; $('drainBtn').classList.toggle('on', on); }
$('tapBtn').onclick = () => setTap(!world.tap.on);
$('rainBtn').onclick = () => setRain(!world.rain);
$('drainBtn').onclick = () => setDrain(!world.drain);
$('clearBtn').onclick = () => { if (sim) { sim.clear(); TL.d.empties++; } };
$('flowR').oninput = (e) => { S.flow = +e.target.value; saveSettings(); };
$('menuBtn').onclick = () => openModal('menuM');
$('mResume').onclick = closeModal;
$('mNew').onclick = () => { closeModal(); show('pick'); };
$('mTitle').onclick = () => { closeModal(); show('title'); };
$('mRebuild').onclick = () => { closeModal(); rebuild(true); };
$('startBtn').onclick = () => show('pick');
$('demoBtn').onclick = () => startDemo();
async function rebuild(maybeFetch) {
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
      if (hit) { moveTap(hit.point.x, hit.point.z); TL.d.tapMoves++; }
    }
    down = null;
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (modalOpen) closeModal(); else if (screen === 'game') openModal('menuM'); return; }
    if (modalOpen || screen !== 'game' || e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); setTap(!world.tap.on); }
    else if (k === 'r') setRain(!world.rain); else if (k === 'f') setDrain(!world.drain); else if (k === 'x') sim && sim.clear();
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
  if (screen !== 'game' || !world) return;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; TL.d.fps = Math.round(fps); }
  keyControls(dt); controls.update();
  const w = world, t = now / 1000;
  if (sim && !modalOpen) sim.step(S.speed);
  if (sim) {
    const u = sim.water.material.uniforms; u.time.value = t;
    const gu = (w.tap.x + w.H) / (2 * w.H), gv = 1 - (w.tap.z + w.H) / (2 * w.H);
    const surf = sim.groundAt(gu, gv) + (sim.tapDepth || 0);
    u.tapP.value.set(w.tap.x, w.tap.on ? 1 : 0, w.tap.z);
    const st = w.stream; st.visible = w.tap.on;
    if (st.visible) {
      const top = w.beamY - w.beamR * 6, r = Math.max(0.6, S.tapR * 0.18) * (0.6 + 0.6 * S.flow);
      st.scale.set(r, Math.max(0.1, top - surf), r); st.position.set(w.tap.x, (top + surf) / 2, w.tap.z); st.material.uniforms.time.value = t;
    }
    if (S.stats && sim.frame % 20 === 1) {
      const s = sim.stats, pools = s.vol / 2500;
      $('stats').innerHTML = `Water: <b>${fmtNum(s.vol)} m³</b> (${fmtNum(pools)} Olympic pools)<br>Flooded: <b>${(s.wet * 100).toFixed(1)}%</b> · deepest <b>${s.max.toFixed(1)} m</b><br>Tap: <b>${fmtNum(flowM3())} m³/s</b>${S.dev ? ` · ${Math.round(fps)} fps · grid ${sim.N}² · ${sim.l.toFixed(2)} m cells` : ''}`;
      TL.d.poured = Math.round(w.poured);
    }
  }
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------- boot
loadSettings();
$('flowR').value = S.flow;
liveApply();
initPicker();
if (!initRenderer()) {
  $('title').querySelector('p').textContent = "Your browser can't run the water simulation (needs WebGL2 with float textures). Try Chrome, Edge or Firefox on a PC.";
  $('startBtn').disabled = true; $('demoBtn').disabled = true;
} else { initInput(); requestAnimationFrame(loop); }
TL.init();
window.__fyt = { S, get world() { return world; }, get sim() { return sim; }, startDemo, loadPlace, setTap, moveTap, renderer };
