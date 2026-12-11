import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PRESETS, randomPreset, buildPreset, presetPicture } from './heads.js';
import { Terrain, noiseTexture } from './terrain.js';
import { World } from './world.js';
import { FX } from './fx.js';
import { Garden, TOOLS } from './garden.js';
import * as SND from './audio.js';

export const VERSION = '0.1.0';
const $ = id => document.getElementById(id);
const LS = { get(k, d) { try { const v = localStorage.getItem('warhead:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('warhead:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem('warhead:' + k); } catch (e) {} } };
const coarse = matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------- settings
const DEF = { look: 'land', time: 'sunset', weather: 'clear', zap: true, height: 1, eyeLakes: true, quality: coarse ? 1 : 2, sfx: true, music: true, shake: true };
const S = Object.assign({}, DEF, LS.get('settings', {}));
const saveS = () => LS.set('settings', S);
SND.A.sfx = S.sfx; SND.A.music = S.music;

// ---------------------------------------------------------------- play data (Claude artifact db only, anonymous)
const sess = { sid: Math.random().toString(36).slice(2, 12), v: VERSION, t0: Date.now(), dur: 0, modes: {}, islands: {}, bombs: {}, garden: {}, challenges: [], scan: {}, undo: 0, input: { key: 0, touch: 0, mouse: 0 }, w: innerWidth, h: innerHeight, coarse };
const TL = {
  db: null,
  async init() { try { if (!window.claude || !window.claude.use) return; this.db = await window.claude.use('db'); } catch (e) {} },
  save() {
    sess.dur = Math.round((Date.now() - sess.t0) / 1000); sess.settings = { ...S };
    try { window.cgKit && cgKit.usage({ mode: Object.keys(sess.modes).join(','), bombs: Object.values(sess.bombs).reduce((a, b) => a + b, 0), garden: Object.values(sess.garden).reduce((a, b) => a + b, 0), challenges: sess.challenges.length }); } catch (e) {}
    if (!this.db || sess.dur < 5) return;
    try { this.db.collection('sessions').doc(sess.sid).set(JSON.parse(JSON.stringify(sess))).catch(() => {}); } catch (e) {}
  },
};
TL.init(); setInterval(() => TL.save(), 60000);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { TL.save(); saveSandbox(); } });
addEventListener('keydown', () => sess.input.key++, true);
addEventListener('pointerdown', e => { sess.input[e.pointerType === 'touch' ? 'touch' : 'mouse']++; SND.unlock(); }, true);
addEventListener('keydown', () => SND.unlock(), true);

// ---------------------------------------------------------------- renderer + scene
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.5, 2000);
camera.position.set(0, 62, 98);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 3, 4); controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 22; controls.maxDistance = 230; controls.maxPolarAngle = 1.47; controls.enablePan = true; controls.screenSpacePanning = false;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const U = { uTime: { value: 0 }, uNoise: { value: noiseTexture() }, uPaint: { value: null }, uPhoto: { value: null }, uHeight: { value: null }, uS: { value: 120 }, uPhotoMix: { value: 0 }, uSnowLine: { value: 12 }, uSnowCover: { value: 0 }, uStone: { value: 0 }, uSunI: { value: 1 }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4) } };
const world = new World(scene, U, S.quality);
const terrain = new Terrain(scene, U, 120);
const fx = new FX(scene);
const garden = new Garden(scene, terrain);
const blank = document.createElement('canvas'); blank.width = blank.height = 4; terrain.setPhoto(blank);

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, S.quality >= 2 ? 2 : S.quality === 1 ? 1.5 : 1);
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 62 : 48; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
function applyLook() {
  U.uPhotoMix.value = S.look === 'photo' ? 1 : S.look === 'mix' ? 0.5 : 0;
  world.setTime(S.time, S.weather); SND.setRain(world.rainOn ? (S.weather === 'storm' ? 1 : 0.6) : 0);
  world.sun.castShadow = S.quality > 0; renderer.shadowMap.enabled = S.quality > 0;
}

// ---------------------------------------------------------------- islands
const gridN = () => [150, 200, 256][S.quality] || 200;
let island = null; // {id, name, kind, preset?}
let faceData = LS.get('face', null); // {lms, img(dataURL)} rebuilt on demand
let faceImg = null;
function islandList() {
  const L = [];
  L.push({ id: 'face', name: faceData ? 'My face' : 'Scan my face', blurb: faceData ? 'Your own face, made on this device.' : 'Use your camera or a photo. Nothing leaves your phone.', icon: '🙂', kind: 'face' });
  for (const p of PRESETS) L.push({ id: p.id, name: p.name, blurb: p.blurb, icon: { bertie: '👃', chin: '🫡', gramps: '🧔', sue: '😁', giant: '🗿', mo: '🤘', curls: '🌀' }[p.id] || '🙂', kind: 'preset', p });
  L.push({ id: 'random', name: 'Random head', blurb: 'A brand new silly head each time.', icon: '🎲', kind: 'random' });
  return L;
}
async function loadFaceImg() {
  if (!faceData) return null; if (faceImg) return faceImg;
  faceImg = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = faceData.img; });
  return faceImg;
}
let faceMod = null; const getFace = () => faceMod || (faceMod = import('./face.js'));
async function buildIsland(it, keepSave) {
  const N = gridN(), opts = { height: S.height, eyeLakes: S.eyeLakes };
  let res, pic;
  if (it.kind === 'face') {
    const img = await loadFaceImg(); const F = await getFace();
    res = F.faceToIsland(faceData.lms, img, img.width, img.height, N, opts); pic = res.photo; U.uStone.value = 0;
  } else {
    const p = it.kind === 'random' ? (it.p || (it.p = randomPreset((Math.random() * 1e6) | 0))) : it.p;
    res = buildPreset(p, N, opts); pic = presetPicture(p); U.uStone.value = p.stone ? 1 : 0;
  }
  terrain.build(res.H, N); terrain.setPhoto(pic);
  garden.clear();
  for (const pl of res.plants || []) garden.add(pl.type, (pl.u - 0.5) * terrain.S, (pl.v - 0.5) * terrain.S);
  island = it; undo.length = 0; zapDirty = false;
  sess.islands[it.id] = (sess.islands[it.id] || 0) + 1;
  if (keepSave) loadSandbox();
  updatePark();
}

// ---------------------------------------------------------------- sandbox save (one slot)
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
let saveTimer = 0;
function saveSandbox() {
  if (mode !== 'sandbox' || !island) return;
  const N = terrain.N, q = new Int16Array(N * N); for (let o = 0; o < N * N; o++) q[o] = Math.round(terrain.H[o] * 100);
  LS.set('sandbox', { id: island.id, seed: island.p && island.p.seed, N, H: b64(new Uint8Array(q.buffer)), P: b64(terrain.paint), G: garden.save(), height: S.height, eye: S.eyeLakes });
}
function loadSandbox() {
  const s = LS.get('sandbox', null);
  if (!s || s.id !== island.id || s.N !== terrain.N || s.height !== S.height || s.eye !== S.eyeLakes) return false;
  if (island.kind === 'random' && island.p && s.seed !== island.p.seed) return false;
  try { const q = new Int16Array(unb64(s.H).buffer); for (let o = 0; o < q.length; o++) terrain.H[o] = q[o] / 100; terrain.paint.set(unb64(s.P)); terrain.refresh(); garden.load(s.G); return true; } catch (e) { return false; }
}
const dirty = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveSandbox, 1500); };

// ---------------------------------------------------------------- bombs
const BOMBS = [
  { id: 'popper', icon: '🧨', name: 'Popper', cost: 1, r: 3.2, d: 5 },
  { id: 'boomer', icon: '💣', name: 'Boomer', cost: 3, r: 6.5, d: 11 },
  { id: 'cluster', icon: '🎆', name: 'Cluster', cost: 5, r: 3.6, d: 7 },
  { id: 'drill', icon: '🔩', name: 'Driller', cost: 2, r: 2.4, d: 26 },
  { id: 'mega', icon: '💥', name: 'Mega', cost: 8, r: 13, d: 20 },
  { id: 'mound', icon: '⛰️', name: 'Mound', cost: 0, r: 9, d: 7, build: true },
  { id: 'paint', icon: '🎨', name: 'Paint', cost: 0, r: 7, d: 0, build: true },
  { id: 'seed', icon: '🌱', name: 'Seeds', cost: 0, r: 8, d: 0, build: true },
];
const bombMats = { body: new THREE.MeshStandardMaterial({ color: 0x1d2430, roughness: 0.35, metalness: 0.3 }), red: new THREE.MeshStandardMaterial({ color: 0xe8392c, roughness: 0.4 }), yel: new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.4 }), met: new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.8, roughness: 0.3 }), grn: new THREE.MeshStandardMaterial({ color: 0x5fbf4a }), pink: new THREE.MeshStandardMaterial({ color: 0xff6fb5 }), brn: new THREE.MeshStandardMaterial({ color: 0x8a5a33 }), spark: new THREE.MeshBasicMaterial({ color: 0xffe066 }) };
function bombMesh(id) {
  const g = new THREE.Group(), m = (geo, mat, y = 0, s = 1) => { const x = new THREE.Mesh(geo, mat); x.position.y = y; x.scale.setScalar(s); x.castShadow = true; g.add(x); return x; };
  if (id === 'popper' || id === 'cluster-sub') { m(new THREE.CylinderGeometry(0.5, 0.5, 2.2, 10), bombMats.red); m(new THREE.CylinderGeometry(0.52, 0.52, 0.3, 10), bombMats.yel, 0.6); }
  else if (id === 'drill') { const c = m(new THREE.ConeGeometry(0.9, 3.4, 10), bombMats.met); c.rotation.x = Math.PI; m(new THREE.CylinderGeometry(0.9, 0.9, 1.2, 10), bombMats.red, 2.2); }
  else if (id === 'cluster') { m(new THREE.SphereGeometry(1.5, 16, 12), bombMats.yel); m(new THREE.TorusGeometry(1.52, 0.18, 6, 20), bombMats.body).rotation.x = Math.PI / 2; }
  else if (id === 'mega') { m(new THREE.SphereGeometry(3, 20, 14), bombMats.body); m(new THREE.TorusGeometry(3.02, 0.35, 6, 24), bombMats.red).rotation.x = Math.PI / 2; m(new THREE.BoxGeometry(1.4, 1, 1.4), bombMats.met, 3.2); }
  else if (id === 'mound') { m(new THREE.CapsuleGeometry(0.9, 1.6, 4, 10), bombMats.grn); }
  else if (id === 'paint') { m(new THREE.SphereGeometry(1.3, 14, 10), bombMats.pink); }
  else if (id === 'seed') { m(new THREE.SphereGeometry(1.1, 10, 8), bombMats.brn); const l = m(new THREE.ConeGeometry(0.5, 1.4, 4), bombMats.grn, 1.4); l.rotation.z = 0.5; }
  else { m(new THREE.SphereGeometry(1.6, 16, 12), bombMats.body); m(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 8), bombMats.met, 1.6); }
  if (id !== 'mound' && id !== 'paint' && id !== 'seed') m(new THREE.SphereGeometry(0.35, 6, 4), bombMats.spark, id === 'mega' ? 4 : 2.1);
  return g;
}
const falling = [];
function drop(b, x, z, sub = false) {
  const g = bombMesh(sub ? 'cluster-sub' : b.id); scene.add(g);
  const fromY = sub ? 12 : 60, t = sub ? 0.55 : 1.0;
  const sx = sub ? x : x + (camera.position.x - x) * 0.08, sz = sub ? z : z + (camera.position.z - z) * 0.08;
  falling.push({ b, g, x, z, sx, sz, fromY, t: 0, T: t, sub });
  if (!sub) SND.whistle(t);
}
function impact(f) {
  const { b, x, z } = f, gy = terrain.heightAt(x, z), y = Math.max(gy, 0), pos = new THREE.Vector3(x, y, z);
  scene.remove(f.g);
  if (b.id === 'cluster' && !f.sub) {
    fx.explode(pos, 2.5, terrain); SND.boom(0.6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random() * 0.5, d = 5 + Math.random() * 5; drop({ ...b, id: 'popper', r: b.r, d: b.d }, x + Math.cos(a) * d, z + Math.sin(a) * d, true); }
    return;
  }
  if (b.id === 'mound') { terrain.raise(x, z, b.r, b.d); fx.explode(pos, 3, terrain, { seed: true }); SND.thud(); afterChange(x, z, b.r, false); return; }
  if (b.id === 'paint') { terrain.paintAt(x, z, b.r, 3, 255); terrain.paintTex.needsUpdate = true; fx.explode(pos, b.r, terrain, { paint: true }); SND.splash(); SND.pop(0.8); dirty(); return; }
  if (b.id === 'seed') {
    fx.explode(pos, b.r, terrain, { seed: true }); SND.chime();
    terrain.paintAt(x, z, b.r, 2, 200); terrain.paintAt(x, z, b.r * 0.9, 0, -255);
    const types = ['tree', 'tree', 'pine', 'bush', 'bush', 'palm'];
    for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, d = Math.random() * b.r; garden.add(types[(Math.random() * types.length) | 0], x + Math.cos(a) * d, z + Math.sin(a) * d); }
    updatePark(); dirty(); return;
  }
  const wet = gy < 0;
  if (b.id === 'drill') terrain.shaft(x, z, b.r, b.d); else terrain.crater(x, z, b.r, b.d, b.id === 'mega' ? 0.08 : 0.12);
  fx.explode(pos, b.r * (b.id === 'drill' ? 1.4 : 1), terrain, { mega: b.id === 'mega' });
  if (wet) { world.ripple(x, z, Math.min(2, b.r / 4)); SND.splash(); }
  SND.boom(b.r / 5);
  if (S.shake) shake = Math.min(1.6, shake + b.r / 9);
  if (world.hitBoat(x, z, b.r)) toast('You sank the boat! It will sail back.');
  afterChange(x, z, b.r * 1.5, true);
}
function afterChange(x, z, r, blast) {
  if (blast) {
    const hit = garden.near(x, z, r); garden.remove(hit);
    for (const it of hit) fx.puff(new THREE.Vector3(it.x, it.m.position.y + 2, it.z), new THREE.Vector3((it.x - x) * 1.5, 10, (it.z - z) * 1.5), 0.8, 0x4f9a3a, 0x000000, 1.2, 1.2);
  }
  garden.settle(); updatePark(); dirty();
  if (mode === 'sink') updateSink();
}

// ---------------------------------------------------------------- modes, tools, HUD
let mode = 'title', tab = 'bomb', tool = 'boomer', gtool = 'look', coins = 0, sinkDone = false;
const SINK = { budget: 50, goal: 0.65 };
let undo = [];
function pushUndo() { undo.push({ ...terrain.snapshot(), G: garden.save(), coins }); if (undo.length > 12) undo.shift(); }
function doUndo() {
  const s = undo.pop(); if (!s) { toast('Nothing to undo'); return; }
  terrain.restore(s); garden.load(s.G); coins = s.coins; sess.undo++; updatePark(); if (mode === 'sink') updateSink(); dirty(); SND.click();
}
function buildTray() {
  const tr = $('tray'); tr.innerHTML = '';
  const list = tab === 'bomb' ? BOMBS.filter(b => mode !== 'sink' || !b.build) : TOOLS;
  list.forEach((t, i) => {
    const b = document.createElement('button'); b.className = 'tool'; b.dataset.id = t.id;
    b.innerHTML = `<span class="e">${t.icon}</span><span class="n">${t.name}</span>` + (mode === 'sink' && tab === 'bomb' ? `<span class="c">💰${t.cost}</span>` : '');
    b.title = `${t.name} (${i < 9 ? i + 1 : ''})`;
    b.onclick = () => { selectTool(t.id); SND.click(); };
    tr.appendChild(b);
  });
  markTray();
}
function markTray() {
  const cur = tab === 'bomb' ? tool : gtool;
  document.querySelectorAll('#tray .tool').forEach(b => {
    b.classList.toggle('on', b.dataset.id === cur);
    if (mode === 'sink') { const bb = BOMBS.find(x => x.id === b.dataset.id); b.disabled = !!bb && bb.cost > coins; }
  });
  const on = document.querySelector('#tray .tool.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const brush = tab === 'garden' && gtool !== 'look';
  controls.touches.ONE = brush ? null : THREE.TOUCH.ROTATE;
  controls.mouseButtons.LEFT = brush ? null : THREE.MOUSE.ROTATE;
  ring.visible = false;
}
function selectTool(id) {
  if (tab === 'bomb') tool = id; else gtool = id; markTray();
  const t = (tab === 'bomb' ? BOMBS : TOOLS).find(x => x.id === id);
  if (t && tab === 'garden') toast(id === 'look' ? 'Drag to look around. Pick a tool to build.' : TOOLS.find(x => x.id === id).brush ? `${t.name}: drag on the island to paint. Two fingers to turn.` : `${t.name}: tap the island to place one.`);
}
function setTab(t) {
  tab = t; $('tBomb').classList.toggle('on', t === 'bomb'); $('tGard').classList.toggle('on', t === 'garden');
  $('park').style.display = t === 'garden' ? 'flex' : 'none'; buildTray(); updatePark();
  if (t === 'garden') toast('Garden: plant trees, paint paths and flowers, add benches and lamps.');
  else toast('Tap the island to drop the bomb. Drag to look around.');
}
function updatePark() {
  if (!terrain.N || tab !== 'garden') return;
  let pc = 0, fc = 0; const P = terrain.paint; for (let o = 0; o < P.length; o += 4) { if (P[o + 1] > 90) pc++; if (P[o + 2] > 90) fc++; }
  const s = garden.score(pc, fc), c = garden.counts();
  $('park').innerHTML = `<b style="color:var(--sun)">${'★'.repeat(s.stars)}${'☆'.repeat(5 - s.stars)}</b><span>Park rating</span><span class="note">🌳 ${(c.tree || 0) + (c.pine || 0) + (c.palm || 0)} · 🪑 ${c.bench || 0} · 🚶 ${s.visitors} visitors</span>`;
}
function updateSink() {
  const left = terrain.landCount() / Math.max(1, terrain.land0);
  $('sLeft').textContent = `Land ${Math.round(left * 100)}%`; $('sBar').style.width = Math.round(left * 100) + '%'; $('sGoal').style.left = SINK.goal * 100 + '%';
  $('sCoins').textContent = `💰 ${coins}`; markTray();
  if (sinkDone) return;
  const cheapest = Math.min(...BOMBS.filter(b => !b.build).map(b => b.cost));
  if (left <= 0.08 || (coins < cheapest && !falling.length)) setTimeout(() => { if (!falling.length && !sinkDone) endSink(); }, 1800);
}
function endSink() {
  sinkDone = true; const left = terrain.landCount() / Math.max(1, terrain.land0), sunk = 1 - left;
  const stars = sunk >= 0.65 ? 3 : sunk >= 0.5 ? 2 : sunk >= 1 - SINK.goal ? 1 : 0;
  const key = 'best:' + island.id, best = Math.max(LS.get(key, 0), sunk); LS.set(key, best);
  $('rTitle').textContent = stars ? (stars === 3 ? 'Island obliterated!' : 'Island sunk!') : 'Still standing…';
  $('rStars').innerHTML = '★'.repeat(stars) + '<span style="opacity:.25">' + '★'.repeat(3 - stars) + '</span>'; $('rPct').textContent = Math.round(sunk * 100) + '% sunk';
  $('rNote').textContent = `Goal: sink ${Math.round((1 - SINK.goal) * 100)}%. Best on this island: ${Math.round(best * 100)}%.` + (stars < 3 ? ' Tip: Megas are the best value on flat land. Aim near the coast so craters fill with sea.' : '');
  sess.challenges.push({ island: island.id, sunk: Math.round(sunk * 100), stars, coins });
  if (stars) SND.chime(); open('mResult'); try { window.cgKit && cgKit.moment('sink-' + stars); } catch (e) {}
}

// ---------------------------------------------------------------- screens
const screens = ['title', 'pick', 'game', 'scan'];
function show(id) { screens.forEach(s => $(s).classList.toggle('on', s === id)); }
let modalStack = [];
function open(id) { $(id).classList.add('on'); modalStack.push(id); const f = $(id).querySelector('.pri,button'); f && f.focus({ preventScroll: true }); }
function close(id) { $(id).classList.remove('on'); modalStack = modalStack.filter(x => x !== id); }
let toastT = 0;
function toast(m, ms = 2600) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

let pickIdx = 1, attract = true;
function goTitle() { mode = 'title'; attract = true; show('title'); controls.autoRotate = true; controls.autoRotateSpeed = 0.6; }
function goPick() {
  mode = 'pick'; show('pick'); controls.autoRotate = true; controls.autoRotateSpeed = 0.8;
  const L = islandList(), st = $('strip'); st.innerHTML = '';
  L.forEach((it, i) => { const b = document.createElement('button'); b.className = 'isl'; b.innerHTML = `<span class="e">${it.icon}</span><span>${it.name}</span>`; b.onclick = () => pickIsland(i); st.appendChild(b); });
  pickIsland(island ? Math.max(0, L.findIndex(x => x.id === island.id)) : pickIdx, true);
}
async function pickIsland(i, quiet) {
  const L = islandList(), it = L[i]; pickIdx = i;
  document.querySelectorAll('#strip .isl').forEach((b, k) => b.classList.toggle('on', k === i));
  const el = document.querySelectorAll('#strip .isl')[i]; el && el.scrollIntoView && el.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('pkName').textContent = it.name; $('pkBlurb').textContent = it.blurb;
  if (it.kind === 'face' && !faceData) { if (!quiet) openScan(); return; }
  if (!quiet) SND.pop();
  if (!island || island.id !== it.id || it.kind === 'random') await buildIsland(it);
}
async function startGame(m) {
  const it = islandList()[pickIdx];
  if (it.kind === 'face' && !faceData) { openScan(); return; }
  mode = m === 'sink' ? 'sink' : 'sandbox'; sess.modes[mode] = (sess.modes[mode] || 0) + 1;
  attract = false; controls.autoRotate = false;
  await buildIsland(it, mode === 'sandbox');
  show('game'); $('tabs').style.display = mode === 'sink' ? 'none' : 'flex'; $('sink').style.display = mode === 'sink' ? 'flex' : 'none';
  if (mode === 'sink') { coins = SINK.budget; sinkDone = false; tool = 'boomer'; tab = 'bomb'; updateSink(); toast(`Sink it! Spend 💰${SINK.budget} on bombs and sink at least ${Math.round((1 - SINK.goal) * 100)}% of the island.`, 4200); }
  setTab(tab); if (mode === 'sink') toast(`Sink it! Spend 💰${SINK.budget} on bombs and sink at least ${Math.round((1 - SINK.goal) * 100)}% of the island.`, 4200);
  canvas.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- face scan screen
let stream = null, scanning = false, frames = [];
function openScan() {
  show('scan'); mode = 'scan'; $('camMsg').style.display = ''; $('camMsg').textContent = 'Look straight at the camera, chin level, in good light.';
  $('scSnap').style.display = 'none'; $('scCam').style.display = ''; $('oval').style.display = 'none';
  sess.scan.opened = (sess.scan.opened || 0) + 1;
}
function closeScan() { scanning = false; const F = faceMod; if (stream && F) F.then(f => f.stopCamera(stream)); stream = null; const v = $('vid'); v.srcObject = null; $('ov').getContext('2d').clearRect(0, 0, 9999, 9999); }
async function useCamera() {
  $('camMsg').textContent = 'Loading the face scanner…';
  try {
    const F = await getFace(); await F.loadLandmarker();
    stream = await F.startCamera($('vid'));
  } catch (e) {
    $('camMsg').textContent = e && e.name === 'NotAllowedError' ? 'Camera permission was turned down. You can pick a photo instead.' : "The camera isn't available here. Pick a photo instead.";
    sess.scan.camFail = (e && (e.name || e.message) || 'err').slice(0, 30); return;
  }
  $('camMsg').style.display = 'none'; $('oval').style.display = 'block'; $('scCam').style.display = 'none'; $('scSnap').style.display = ''; scanning = true; frames = [];
  scanLoop();
}
async function scanLoop() {
  const F = await getFace(), v = $('vid'), ov = $('ov'), g = ov.getContext('2d');
  let last = -1;
  const step = async () => {
    if (!scanning) return;
    if (v.readyState >= 2 && v.currentTime !== last) {
      last = v.currentTime;
      ov.width = v.videoWidth; ov.height = v.videoHeight;
      let lm = null; try { lm = await F.detectVideo(v, performance.now()); } catch (e) {}
      g.clearRect(0, 0, ov.width, ov.height);
      if (lm) { g.fillStyle = 'rgba(255,210,63,.85)'; for (let i = 0; i < lm.length; i += 2) { g.fillRect(lm[i].x * ov.width - 1.5, lm[i].y * ov.height - 1.5, 3, 3); } frames.push(lm); if (frames.length > 8) frames.shift(); }
      else frames = [];
      $('scSnap').disabled = frames.length < 4;
    }
    requestAnimationFrame(step);
  };
  step();
}
async function snap() {
  const F = await getFace(), v = $('vid');
  if (frames.length < 4) return;
  const lms = F.averageLandmarks(frames), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
  closeScan(); await saveFace(lms, c, c.width, c.height); sess.scan.cam = (sess.scan.cam || 0) + 1;
}
async function fromPhoto(file) {
  $('camMsg').style.display = ''; $('camMsg').textContent = 'Looking for a face…';
  try {
    const F = await getFace(); await F.loadLandmarker();
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }));
    const sc = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * sc | 0; c.height = img.height * sc | 0; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const lms = await F.detectImage(c);
    if (!lms) { $('camMsg').textContent = "Couldn't find a face in that picture. Try a clear, front-on photo."; sess.scan.noFace = (sess.scan.noFace || 0) + 1; return; }
    await saveFace(lms, c, c.width, c.height); sess.scan.photo = (sess.scan.photo || 0) + 1;
  } catch (e) { $('camMsg').textContent = "The face scanner couldn't start here. Try a cartoon head instead."; sess.scan.fail = String(e && e.message || e).slice(0, 40); }
}
async function saveFace(lms, src, W, H) {
  // keep only the face area, at modest size, on this device
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const p of lms) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const F = Math.max((x1 - x0) * W, (y1 - y0) * H), L = F / 0.6, cx = (x0 + x1) / 2 * W, cy = (y0 + y1) / 2 * H + F * 0.03, sx = cx - L / 2, sy = cy - L / 2, size = 640;
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = '#d9c39a'; g.fillRect(0, 0, size, size); g.drawImage(src, sx, sy, L, L, 0, 0, size, size);
  const nl = lms.map(p => ({ x: +((p.x * W - sx) / L).toFixed(4), y: +((p.y * H - sy) / L).toFixed(4), z: +(p.z * W / L).toFixed(4) }));
  faceData = { lms: nl, img: c.toDataURL('image/jpeg', 0.85) }; faceImg = null;
  if (!LS.set('face', faceData)) toast("Saved for now (your browser wouldn't keep it for next time).");
  LS.del('sandbox');
  island = null; pickIdx = 0; goPick(); toast('Your island is ready! It stays on this device.'); SND.chime();
}
window.cgKitPrivate = () => !!(island && island.kind === 'face');

// ---------------------------------------------------------------- pointer + keyboard
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(cx, cy) {
  const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction;
  if (!terrain.N) return null;
  let t = 0; const p = new THREE.Vector3();
  for (let k = 0; k < 900; k++) {
    p.copy(o).addScaledVector(d, t);
    const h = Math.max(0, terrain.heightAt(p.x, p.z));
    if (p.y <= h) { // refine
      let a = Math.max(0, t - 0.6), b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; p.copy(o).addScaledVector(d, m); if (p.y <= Math.max(0, terrain.heightAt(p.x, p.z))) b = m; else a = m; }
      p.copy(o).addScaledVector(d, b); return Math.abs(p.x) < 400 && Math.abs(p.z) < 400 ? p.clone() : null;
    }
    t += Math.max(0.3, (p.y - h) * 0.5);
    if (t > 900) break;
  }
  return null;
}
const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.renderOrder = 10; ring.visible = false; scene.add(ring);
const aim = new THREE.Vector3(0, 0, 4); let aimKey = false;
function showRing(p, r) { ring.position.set(p.x, Math.max(0, terrain.heightAt(p.x, p.z)) + 0.4, p.z); ring.scale.setScalar(r); ring.visible = true; }
function curRadius() { if (tab === 'bomb') { const b = BOMBS.find(x => x.id === tool); return b.id === 'cluster' ? 10 : b.r; } return { flowers: 4, path: 2.2, raise: 6, lower: 6, smooth: 6, remove: 4 }[gtool] || 1.5; }

const ptrs = new Map(); let down = null, stroke = null;
canvas.addEventListener('pointerdown', e => {
  ptrs.set(e.pointerId, e); canvas.focus({ preventScroll: true });
  down = ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId } : null;
  if (ptrs.size > 1) { stroke = null; return; }
  if ((mode === 'sandbox') && tab === 'garden' && gtool !== 'look' && TOOLS.find(x => x.id === gtool).brush) {
    const p = pick(e.clientX, e.clientY); if (p) { pushUndo(); stroke = { last: null }; brushAt(p); }
  }
});
canvas.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, e);
  if (stroke && ptrs.size === 1) { const p = pick(e.clientX, e.clientY); if (p) brushAt(p); return; }
  if (e.pointerType === 'mouse' && (mode === 'sandbox' || mode === 'sink') && !ptrs.size) { const p = pick(e.clientX, e.clientY); if (p) { showRing(p, curRadius()); aim.copy(p); } else ring.visible = false; }
});
const endPtr = e => {
  const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId);
  if (stroke) { stroke = null; garden.settle(); updatePark(); dirty(); return; }
  if (!was || !down || down.id !== e.pointerId) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (moved > 10 || dt > 600 || e.type === 'pointercancel') return;
  const p = pick(e.clientX, e.clientY); if (!p) return;
  aim.copy(p); act(p);
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);

function act(p) {
  if (mode === 'title') { if (falling.length < 3) drop(BOMBS[Math.random() < 0.7 ? 0 : 1], p.x, p.z); return; }
  if (mode === 'pick') return;
  if (tab === 'bomb' || mode === 'sink') {
    const b = BOMBS.find(x => x.id === tool);
    if (mode === 'sink') { if (sinkDone) return; if (b.cost > coins) { toast('Not enough coins for that one'); return; } coins -= b.cost; }
    pushUndo(); drop(b, p.x, p.z); sess.bombs[b.id] = (sess.bombs[b.id] || 0) + 1; if (mode === 'sink') updateSink();
    showRing(p, curRadius());
    return;
  }
  const t = TOOLS.find(x => x.id === gtool);
  if (gtool === 'look') return;
  if (t.brush) { pushUndo(); brushAt(p); garden.settle(); updatePark(); dirty(); return; }
  if (terrain.heightAt(p.x, p.z) < 0.15) { toast("That's water. Build on land."); return; }
  pushUndo();
  const rot = gtool === 'bench' ? Math.atan2(camera.position.x - p.x, camera.position.z - p.z) : undefined;
  if (garden.add(gtool, p.x, p.z, rot)) { SND.pop(1 + Math.random() * 0.3); sess.garden[gtool] = (sess.garden[gtool] || 0) + 1; fx.splash(p.x, p.z, 0.3); }
  updatePark(); dirty();
}
function brushAt(p) {
  const r = curRadius(), id = gtool;
  if (stroke && stroke.last && stroke.last.distanceTo(p) < r * 0.3) return;
  if (stroke) stroke.last = p.clone();
  if (id === 'flowers') terrain.paintAt(p.x, p.z, r, 2, 60);
  else if (id === 'path') { const h = terrain.heightAt(p.x, p.z); if (h > 0.2) { terrain.paintAt(p.x, p.z, r, 1, 110); terrain.paintAt(p.x, p.z, r, 2, -120); terrain.flattenTo(p.x, p.z, r * 1.2, h, 0.35); } }
  else if (id === 'raise') terrain.raise(p.x, p.z, r, 0.8);
  else if (id === 'lower') terrain.raise(p.x, p.z, r, -0.8);
  else if (id === 'smooth') terrain.smoothAt(p.x, p.z, r, 0.6);
  else if (id === 'remove') { garden.remove(garden.near(p.x, p.z, r)); terrain.paintAt(p.x, p.z, r, 1, -80); terrain.paintAt(p.x, p.z, r, 2, -80); terrain.paintAt(p.x, p.z, r, 3, -80); terrain.paintAt(p.x, p.z, r, 0, -80); }
  terrain.paintTex.needsUpdate = true;
  sess.garden[id] = (sess.garden[id] || 0) + 1;
  if (Math.random() < 0.3) SND.pop(0.7);
}

const keys = new Set();
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  if (e.key === 'Escape') { if (modalStack.length) { const m = modalStack[modalStack.length - 1]; close(m); if (m === 'mLog' || m === 'mSettings') {} return; } if (mode === 'sandbox' || mode === 'sink') { open('mMenu'); return; } if (mode === 'scan') { closeScan(); goPick(); return; } if (mode === 'pick') { goTitle(); return; } }
  if (modalStack.length || !(mode === 'sandbox' || mode === 'sink' || mode === 'title')) return;
  const inGame = mode !== 'title';
  if (inGame && /^[1-9]$/.test(e.key)) { const list = [...document.querySelectorAll('#tray .tool')]; const b = list[+e.key - 1]; if (b && !b.disabled) b.click(); return; }
  if (inGame && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) { doUndo(); return; }
  if (inGame && mode === 'sandbox' && (e.key === 'b' || e.key === 'B')) { setTab('bomb'); return; }
  if (inGame && mode === 'sandbox' && (e.key === 'g' || e.key === 'G')) { setTab('garden'); return; }
  if (inGame && (e.key === ' ' || e.key === 'Enter') && document.activeElement === canvas) { e.preventDefault(); act(aim.clone()); if (!stroke && tab === 'garden') {} return; }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', '+', '-', '=', 'q', 'e', 'Q', 'E'].includes(e.key)) { if (document.activeElement === canvas || document.activeElement === document.body) e.preventDefault(); keys.add(e.key.toLowerCase()); aimKey = true; }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function keyStep(dt) {
  if (!keys.size) return;
  const off = camera.position.clone().sub(controls.target); const sph = new THREE.Spherical().setFromVector3(off);
  if (keys.has('arrowleft') || keys.has('q')) sph.theta -= dt * 1.4; if (keys.has('arrowright') || keys.has('e')) sph.theta += dt * 1.4;
  if (keys.has('arrowup')) sph.phi = Math.max(0.2, sph.phi - dt); if (keys.has('arrowdown')) sph.phi = Math.min(controls.maxPolarAngle, sph.phi + dt);
  if (keys.has('+') || keys.has('=')) sph.radius = Math.max(controls.minDistance, sph.radius * (1 - dt)); if (keys.has('-')) sph.radius = Math.min(controls.maxDistance, sph.radius * (1 + dt));
  off.setFromSpherical(sph); camera.position.copy(controls.target).add(off);
  // move aim with WASD relative to the view
  const fwd = new THREE.Vector3(-off.x, 0, -off.z).normalize(), right = new THREE.Vector3(-fwd.z, 0, fwd.x), sp = 30 * dt;
  if (keys.has('w')) aim.addScaledVector(fwd, sp); if (keys.has('s')) aim.addScaledVector(fwd, -sp); if (keys.has('d')) aim.addScaledVector(right, sp); if (keys.has('a')) aim.addScaledVector(right, -sp);
  aim.x = Math.max(-70, Math.min(70, aim.x)); aim.z = Math.max(-70, Math.min(70, aim.z));
  if (mode !== 'title') showRing(aim, curRadius());
  if (stroke === null && tab === 'garden' && keys.has(' ')) {}
}

// ---------------------------------------------------------------- UI wiring
$('bPlay').onclick = () => { SND.click(); goPick(); };
$('bScan').onclick = () => { SND.click(); faceData ? (goPick(), pickIsland(0)) : openScan(); };
$('bSet').onclick = () => openSettings();
$('pkBack').onclick = () => goTitle();
$('goSand').onclick = () => startGame('sandbox');
$('goSink').onclick = () => startGame('sink');
$('tBomb').onclick = () => setTab('bomb'); $('tGard').onclick = () => setTab('garden');
$('gMenu').onclick = () => open('mMenu'); $('gUndo').onclick = () => doUndo();
$('mResume').onclick = () => close('mMenu');
$('mIsland').onclick = () => { close('mMenu'); saveSandbox(); goPick(); };
$('mReset').onclick = async () => { close('mMenu'); LS.del('sandbox'); const it = island; island = null; await buildIsland(it); if (mode === 'sink') { coins = SINK.budget; sinkDone = false; updateSink(); } toast('Fresh island!'); };
$('mSet').onclick = () => { close('mMenu'); openSettings(); };
$('mKit').onclick = () => { close('mMenu'); if (window.cgKit) cgKit.open(); };
$('mTitle').onclick = () => { close('mMenu'); saveSandbox(); goTitle(); };
$('scBack').onclick = () => { closeScan(); goPick(); };
$('scCam').onclick = () => useCamera(); $('scSnap').onclick = () => snap();
$('scPhoto').onclick = () => $('file').click();
$('file').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) { closeScan(); fromPhoto(f); } e.target.value = ''; };
$('rAgain').onclick = async () => { close('mResult'); island = null; await startGame('sink'); };
$('rNext').onclick = async () => { close('mResult'); const L = islandList(); pickIdx = pickIdx % (L.length - 1) + 1; island = null; await startGame('sink'); };
$('rSand').onclick = () => { close('mResult'); mode = 'sandbox'; $('tabs').style.display = 'flex'; $('sink').style.display = 'none'; setTab('bomb'); };
$('verT').onclick = $('verS').onclick = () => open('mLog');
$('logDone').onclick = () => close('mLog');
$('setDone').onclick = () => close('mSettings');
document.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m && m.id !== 'mResult') close(m.id); }));
// changelog
(function () {
  const md = window.WH_CHANGELOG || '', out = []; let inList = false;
  for (const line of md.split('\n')) {
    const esc = line.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    if (/^## /.test(line)) { if (inList) { out.push('</ul>'); inList = false; } out.push('<h3>' + esc.slice(3) + '</h3>'); }
    else if (/^- /.test(line)) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + esc.slice(2) + '</li>'); }
  }
  if (inList) out.push('</ul>'); $('logBody').innerHTML = out.join('');
})();
// artifact copy: hub links go to the live site
if (window.WH_ARTIFACT) document.querySelectorAll('a[href="../../"]').forEach(a => { a.href = 'https://261207w.github.io/Claude-Games/'; a.target = '_top'; });

// settings modal
let rebuildNeeded = false;
function openSettings() {
  document.querySelectorAll('#mSettings .seg').forEach(seg => seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(S[seg.dataset.k]) === b.dataset.v)));
  document.querySelectorAll('#mSettings .sw').forEach(b => b.classList.toggle('on', !!S[b.dataset.sw]));
  $('sHeight').value = S.height; $('forget').disabled = !faceData; rebuildNeeded = false;
  open('mSettings');
}
document.querySelectorAll('#mSettings .seg').forEach(seg => seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = seg.dataset.k; let v = b.dataset.v; if (k === 'quality') v = +v;
  S[k] = v; saveS(); seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); SND.click();
  if (k === 'quality') { resize(); rebuildNeeded = true; }
  applyLook();
}));
document.querySelectorAll('#mSettings .sw').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.sw; S[k] = !S[k]; b.classList.toggle('on', S[k]); saveS(); SND.A.sfx = S.sfx; SND.A.music = S.music; SND.apply(); SND.click();
  if (k === 'eyeLakes') rebuildNeeded = true;
}));
$('sHeight').addEventListener('change', e => { S.height = +e.target.value; saveS(); rebuildNeeded = true; });
$('forget').onclick = () => { LS.del('face'); LS.del('sandbox'); faceData = null; faceImg = null; $('forget').disabled = true; toast('Your face has been forgotten.'); if (island && island.kind === 'face') { island = null; buildIsland(islandList()[1]); } };
const closeSet = close; window.__closeSettingsHook = true;
const _close = close;
$('mSettings').addEventListener('transitionend', () => {});
// rebuild after closing settings if needed
const setObs = new MutationObserver(() => { if (!$('mSettings').classList.contains('on') && rebuildNeeded && island) { rebuildNeeded = false; const it = island; island = null; buildIsland(it).then(() => { if (mode === 'sink') { coins = SINK.budget; sinkDone = false; updateSink(); } }); } });
setObs.observe($('mSettings'), { attributes: true, attributeFilter: ['class'] });

// lightning strikes
world.boltCb = (x, z, gy, onIsland) => {
  SND.thunder(0.2 + Math.random() * 0.6);
  if (onIsland && S.zap && terrain.N && gy > 0.2 && mode !== 'sink') { terrain.crater(x, z, 1.8, 1.2, 0.2); fx.explode(new THREE.Vector3(x, gy, z), 1.6, terrain); const hit = garden.near(x, z, 3); garden.remove(hit); garden.settle(); dirty(); }
};

// ---------------------------------------------------------------- loop
let shake = 0, last = performance.now(), attractT = 4, attractN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; U.uTime.value += dt; const t = U.uTime.value;
  keyStep(dt);
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i]; f.t += dt; const k = Math.min(1, f.t / f.T), e = k * k;
    const gy = Math.max(0, terrain.heightAt(f.x, f.z));
    f.g.position.set(f.sx + (f.x - f.sx) * k, f.fromY + gy + (gy - (f.fromY + gy)) * e, f.sz + (f.z - f.sz) * k);
    f.g.rotation.set(Math.sin(t * 9) * 0.15, t * 3, Math.cos(t * 7) * 0.15);
    if (k >= 1) { falling.splice(i, 1); impact(f); }
  }
  fx.update(dt, terrain, (x, z) => { if (Math.random() < 0.5) world.ripple(x, z, 0.3); });
  world.update(dt, t, controls.target, terrain.N ? terrain : null);
  garden.update(t, world.lampGlow || 0);
  SND.musicTick(dt);
  if (attract && mode === 'title' && terrain.N) {
    attractT -= dt;
    if (attractT < 0) { attractT = 3.5 + Math.random() * 3; attractN++; if (attractN > 7) { attractN = 0; const it = island; island = null; buildIsland(it); } else { const a = Math.random() * 6.28, r = Math.random() * 28; drop(BOMBS[[0, 0, 1, 1, 3, 6][(Math.random() * 6) | 0]], Math.cos(a) * r, Math.sin(a) * r + 4); } }
  }
  controls.update();
  if (shake > 0) { shake = Math.max(0, shake - dt * 2.5); camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
  const sd = U.uSunDir.value; world.sun.position.set(sd.x * 150, sd.y * 150, sd.z * 150); world.sun.target.position.set(0, 0, 0);
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------- boot
(async function boot() {
  applyLook();
  await buildIsland(islandList()[1]);
  goTitle();
  requestAnimationFrame(frame);
  setTimeout(() => $('loading').classList.add('off'), 300);
  window.__wh = { S, terrain, garden, world, camera, controls, BOMBS, drop, startGame, setTab, act, goPick, buildIsland, islandList, sess, applyLook, endSink, get mode() { return mode; } };
})();
