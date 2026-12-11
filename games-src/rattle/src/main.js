import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as CANNON from 'cannon-es';
import { Liquid } from './liquid.js';
import { Sound } from './sound.js';
import { polyInfo, numberAtlas } from './poly.js';
import { SKINS, STICKERS, todaysChallenges, dayKey } from './meta.js';
import { Glitter, GLITTERS } from './glitter.js';

export const VERSION = '0.7.0';
const $ = id => document.getElementById(id);
const DEV = /[?&]dev\b/.test(location.search);
const SHOT = (location.search.match(/[?&]shot=(\w+)/) || [])[1] || '';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;

// ---------- options ----------
const COLORS = [
  { id: 'custom', body: '#7fb6ff', pip: '#13213a', one: '#13213a' },
  { id: 'ivory', body: '#f4efe3', pip: '#1d2230', one: '#d8402b' },
  { id: 'coral', body: '#ff7a59', pip: '#fff7ee', one: '#fff7ee' },
  { id: 'ink', body: '#1f2433', pip: '#f4efe3', one: '#ff7a59' },
  { id: 'mint', body: '#9fe3c6', pip: '#14352b', one: '#14352b' },
];
const BGS = [
  { id: 'night', name: 'Night', base: '#1a2236', wall: '#33405e', soft: true },
  { id: 'moss', name: 'Felt', base: '#1f5a3e', wall: '#173f2d', soft: true },
  { id: 'oak', name: 'Oak', base: '#a8743f', wall: '#6e4523', soft: false },
  { id: 'marble', name: 'Marble', base: '#e9e6e0', wall: '#b9b3a8', soft: false },
  { id: 'neon', name: 'Neon', base: '#0b0a1a', wall: '#26124a', soft: false, glow: true },
  { id: 'space', name: 'Space', base: '#05060d', wall: '#141a33', soft: true, glow: true },
  { id: 'candy', name: 'Candy', base: '#ffc6d9', wall: '#f28fb3', soft: true },
  { id: 'sand', name: 'Sand', base: '#c9b48f', wall: '#a8916b', soft: true },
];
const GRAVS = [{ id: 'Moon', g: 160 }, { id: 'Normal', g: 380 }, { id: 'Heavy', g: 700 }];
const LIQS = [
  { id: 'water', name: 'Water', sh: [0.42, 0.78, 0.95], dp: [0.05, 0.25, 0.5] },
  { id: 'juice', name: 'Juice', sh: [1.0, 0.72, 0.25], dp: [0.85, 0.35, 0.05] },
  { id: 'slime', name: 'Slime', sh: [0.6, 1.0, 0.35], dp: [0.1, 0.5, 0.1] },
  { id: 'ink', name: 'Ink', sh: [0.35, 0.3, 0.6], dp: [0.04, 0.02, 0.12] },
];
// objects: r = rough radius (for buoyancy), b = float factor (>1 floats)
const TYPES = [
  { id: 'die', name: 'Dice (d6)', m: 1, r: 0.55, b: 0.85, f: 0.22, e: 0.5, snd: 'plastic', dot: ['#f4efe3'], dice: true },
  { id: 'd8', name: 'd8', m: 0.8, r: 0.5, b: 0.85, f: 0.22, e: 0.5, snd: 'plastic', dot: ['#9fc8ff'], dice: true },
  { id: 'd12', name: 'd12', m: 0.9, r: 0.55, b: 0.85, f: 0.22, e: 0.5, snd: 'plastic', dot: ['#c9a7ff'], dice: true },
  { id: 'd20', name: 'd20', m: 1, r: 0.6, b: 0.85, f: 0.22, e: 0.5, snd: 'plastic', dot: ['#ff9f8a'], dice: true },
  { id: 'marble', name: 'Marbles', m: 0.35, r: 0.22, b: 0.4, f: 0.25, e: 0.6, snd: 'glass', dot: ['#7fd0ff', '#ff8fb0'] },
  { id: 'bouncy', name: 'Bouncy balls', m: 0.5, r: 0.36, b: 1.4, f: 0.9, e: 0.95, snd: 'rubber', dot: ['#ff4f6d', '#ffd23f'] },
  { id: 'pong', name: 'Ping-pong balls', m: 0.06, r: 0.32, b: 10, f: 0.4, e: 0.9, snd: 'pong', dot: ['#ffffff', '#ff9a3c'] },
  { id: 'bearing', name: 'Ball bearings', m: 0.9, r: 0.18, b: 0.13, f: 0.2, e: 0.5, snd: 'steel', dot: ['#c9d2dc'] },
  { id: 'block', name: 'Wood blocks', m: 0.6, r: 0.45, b: 1.7, f: 0.6, e: 0.4, snd: 'wood', dot: ['#c98d52'] },
  { id: 'coin', name: 'Coins', m: 0.3, r: 0.4, b: 0.15, f: 0.4, e: 0.3, snd: 'coin', dot: ['#f2c14e'] },
  { id: 'duck', name: 'Rubber ducks', m: 0.3, r: 0.45, b: 2.5, f: 0.7, e: 0.5, snd: 'duck', dot: ['#ffd23f'] },
  // toy box pack: low-poly toys modelled right here in code (no downloads, no licences to worry about)
  { id: 'pawn', name: 'Chess pawns', m: 0.4, r: 0.35, b: 1.2, f: 0.5, e: 0.45, snd: 'wood', dot: ['#f1e4cc', '#2b2522'], toy: true },
  { id: 'car', name: 'Toy cars', m: 0.5, r: 0.4, b: 0.9, f: 0.35, e: 0.4, snd: 'plastic', dot: ['#ff4f6d', '#3fb6ff'], toy: true },
  { id: 'crayon', name: 'Crayons', m: 0.15, r: 0.3, b: 1.1, f: 0.5, e: 0.3, snd: 'wood', dot: ['#7ae06b', '#b27dff'], toy: true },
  { id: 'gummy', name: 'Gummy bears', m: 0.12, r: 0.25, b: 0.8, f: 0.9, e: 0.25, snd: 'rubber', dot: ['#ff6b6b', '#ffd23f'], toy: true },
  { id: 'domino', name: 'Dominoes', m: 0.3, r: 0.3, b: 0.7, f: 0.3, e: 0.35, snd: 'plastic', dot: ['#f4efe3'], toy: true },
  { id: 'brick', name: 'Toy bricks', m: 0.2, r: 0.35, b: 1.5, f: 0.5, e: 0.4, snd: 'plastic', dot: ['#ffd23f', '#3fb6ff'], toy: true },
];
const TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));
const PRESETS = [
  { id: 'classic', name: 'Two dice', sub: 'The classic', c: { die: 2 } },
  { id: 'marbles', name: 'Marble run', sub: 'Glass and steel', c: { marble: 14, bearing: 6 } },
  { id: 'pit', name: 'Ball pit', sub: 'Bouncy chaos', c: { bouncy: 10, pong: 8 } },
  { id: 'junk', name: 'Junk drawer', sub: 'A bit of everything', c: { die: 2, marble: 4, coin: 5, block: 3, bouncy: 2, bearing: 3, duck: 1 } },
  { id: 'adv', name: 'Adventurer', sub: 'd6, d8, d12 and d20', c: { die: 2, d8: 1, d12: 1, d20: 1 } },
  { id: 'pond', name: 'Duck pond', sub: 'Liquid on, ducks float', c: { duck: 4, pong: 3, coin: 4 }, liquid: true },
  { id: 'globe', name: 'Snow globe', sub: 'Shake the snow', c: { duck: 1, marble: 4, coin: 2 }, liquid: true, glitter: 'snow' },
  { id: 'toys', name: 'Toy box', sub: 'Pawns, cars, crayons', c: { pawn: 3, car: 2, crayon: 4, gummy: 4, domino: 3, brick: 3 } },
  { id: 'goblin', name: 'Dice goblin', sub: 'A hoard of dice', c: { die: 8, d8: 3, d12: 3, d20: 4 } },
];
const MAX_OBJ = 40;
const S = Object.assign({ contents: null, color: 'ivory', floor: 'night', grav: 'Normal', sound: true, total: true, depth: 2.6, liquid: false, liqAmt: 0.6, liqCol: 'water', preset: 'classic', skin: 'classic', pips: 0, owned: ['classic'], stickers: {}, chal: null, glitter: 'off', floorsTried: [], cnt: {}, parallax: true },
  (() => { try { return JSON.parse(localStorage.getItem('rattle.settings')) || {}; } catch (e) { return {}; } })());
if (!S.contents) S.contents = { die: S.count || 2 };
const saveS = () => { try { localStorage.setItem('rattle.settings', JSON.stringify(S)); } catch (e) {} };
const nObj = () => TYPES.reduce((a, t) => a + (S.contents[t.id] || 0), 0);
const nDice = () => TYPES.reduce((a, t) => a + (t.dice ? S.contents[t.id] || 0 : 0), 0);
function customColour() { const c = COLORS[0]; c.body = S.cBody || c.body; c.pip = S.cPip || c.pip; c.one = S.cPip || c.one; }
const skinOf = () => SKINS.find(k => k.id === S.skin) || SKINS[0];
const bump = (k, n = 1) => { S.cnt[k] = (S.cnt[k] || 0) + n; };

// ---------- telemetry (anonymous, Claude artifact db only) ----------
const TL = (() => {
  const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t0 = Date.now();
  const d = { rolls: 0, flicks: 0, shakes: 0, settles: 0, tiltKeys: 0, drags: 0, motion: 'off', motionEvents: 0, totals: {}, faces: [0, 0, 0, 0, 0, 0], settings: 0, presets: {}, liquidOn: 0 };
  const inp = { touch: 0, mouse: 0, pen: 0, key: 0 };
  let started = false, sent = 0, dbp = null;
  const getDb = () => dbp || (dbp = (window.claude && claude.use ? claude.use('db') : Promise.resolve(null)).catch(() => null));
  const sec = () => Math.round((Date.now() - t0) / 1000);
  return {
    d, begin() { started = true; }, input(k) { inp[k] = (inp[k] || 0) + 1; },
    async send(final) {
      if (!started || sec() < 5 || Date.now() - sent < 3000) return; sent = Date.now();
      try { if (window.cgKit && cgKit.usage) cgKit.usage({ rolls: d.rolls, settles: d.settles, motion: d.motion, objects: nObj(), liquid: S.liquid }); } catch (e) {}
      try {
        const db = await getDb(); if (!db) return;
        await db.collection(DEV ? 'sessions-dev' : 'sessions').doc(id).set({
          ver: VERSION, at: Date.now(), secs: sec(), final: !!final, ...d, inp, skin: S.skin, pips: S.pips, nStickers: Object.keys(S.stickers).length, glitter: S.glitter, contents: S.contents, depth: S.depth, liquid: S.liquid,
          color: S.color, floor: S.floor, grav: S.grav, sound: S.sound, w: innerWidth, h: innerHeight,
          coarse: matchMedia('(pointer: coarse)').matches, framed: window.top !== window });
      } catch (e) {}
    } };
})();
addEventListener('pointerdown', e => TL.input(e.pointerType || 'mouse'), true);
addEventListener('keydown', () => TL.input('key'), true);
setInterval(() => TL.send(), 120000);
addEventListener('visibilitychange', () => { if (document.hidden) TL.send(true); });
addEventListener('pagehide', () => TL.send(true));

// ---------- renderer / scene ----------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!SHOT });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 400);
scene.add(new THREE.HemisphereLight(0xfff4e6, 0x30384f, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.radius = 4;
scene.add(sun, sun.target);

const coarse = matchMedia('(pointer: coarse)').matches;
const SHORT = 5.6; // short screen side, in die widths
let W = 5.6, H = 10, DEPTH = S.depth;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMat); floor.receiveShadow = true; scene.add(floor);
const walls = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wallMat); m.receiveShadow = true; scene.add(m); return m; });
const rimMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 });
const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), rimMat);
scene.add(rim);

const bgOf = () => BGS.find(x => x.id === S.floor) || BGS[0];
function paintFloor() {
  const f = bgOf(), px = 64, w = Math.round(W * px), h = Math.round(H * px);
  if (floorMat.map) floorMat.map.dispose();
  if (floorMat.emissiveMap) { floorMat.emissiveMap.dispose(); floorMat.emissiveMap = null; }
  const grain = (g, amt) => { const img = g.getImageData(0, 0, w, h), a = img.data; for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; } g.putImageData(img, 0, 0); };
  floorMat.map = canvasTex(w, h, (g) => {
    g.fillStyle = f.base; g.fillRect(0, 0, w, h);
    if (f.id === 'night' || f.id === 'sand') { grain(g, 14); g.fillStyle = f.id === 'night' ? '#26314c' : '#bba37b'; for (let y = px / 2; y < h; y += px / 2) for (let x = px / 2; x < w; x += px / 2) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } }
    if (f.id === 'moss') { grain(g, 22); g.globalAlpha = 0.07; g.strokeStyle = '#000'; for (let i = -h; i < w; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } g.globalAlpha = 1; }
    if (f.id === 'oak') {
      const pw = px * 1.4;
      for (let x = 0; x < w; x += pw) {
        g.fillStyle = `hsl(28,${45 + Math.random() * 10}%,${36 + Math.random() * 8}%)`; g.fillRect(x, 0, pw, h);
        g.globalAlpha = 0.18; g.strokeStyle = '#3d2310';
        for (let k = 0; k < 9; k++) { g.lineWidth = rnd(0.6, 2); g.beginPath(); const x0 = x + rnd(4, pw - 4), ph = rnd(0, 9); for (let y = 0; y <= h; y += 8) g.lineTo(x0 + Math.sin(y / rnd(40, 90) + ph) * 4, y); g.stroke(); }
        g.globalAlpha = 0.5; g.fillStyle = '#2a170a'; g.fillRect(x, 0, 2, h); g.globalAlpha = 1;
      }
      grain(g, 10);
    }
    if (f.id === 'marble') {
      grain(g, 8); g.strokeStyle = '#9d978d';
      for (let k = 0; k < 14; k++) { g.globalAlpha = rnd(0.12, 0.35); g.lineWidth = rnd(0.6, 2.4); g.beginPath(); let x = rnd(0, w), y = 0; g.moveTo(x, y); while (y < h) { x += rnd(-22, 26); y += rnd(10, 30); g.lineTo(x, y); } g.stroke(); }
      g.globalAlpha = 1;
    }
    if (f.id === 'candy') { for (let i = -h; i < w; i += 48) { g.fillStyle = '#ffdbe8'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 24, 0); g.lineTo(i + 24 + h, h); g.lineTo(i + h, h); g.fill(); } grain(g, 6); }
    if (f.id === 'space') { grain(g, 6); for (let i = 0; i < w * h / 900; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.2, 1)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(0.6, 2), rnd(0.6, 2)); } }
  });
  if (f.glow) {
    floorMat.emissiveMap = canvasTex(w, h, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      if (f.id === 'neon') { g.strokeStyle = '#2de2ff'; g.lineWidth = 2; g.shadowColor = '#2de2ff'; g.shadowBlur = 8; for (let x = 0; x <= w; x += px) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.strokeStyle = '#ff3fd0'; g.shadowColor = '#ff3fd0'; for (let y = 0; y <= h; y += px) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
      else { for (let i = 0; i < 4; i++) { const gr = g.createRadialGradient(rnd(0, w), rnd(0, h), 0, w / 2, h / 2, Math.max(w, h) * 0.5); gr.addColorStop(0, ['rgba(120,80,255,.35)', 'rgba(255,90,160,.25)', 'rgba(60,180,255,.3)', 'rgba(255,170,80,.2)'][i]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } for (let i = 0; i < w * h / 2500; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(0.5, 1.6), 0, 7); g.fill(); } }
    });
    floorMat.emissive.set(0xffffff); floorMat.emissiveIntensity = f.id === 'neon' ? 1.4 : 1;
  } else floorMat.emissive.set(0x000000);
  floorMat.roughness = f.id === 'marble' ? 0.35 : f.id === 'oak' ? 0.6 : 0.92;
  floorMat.needsUpdate = true;
  wallMat.color.set(f.wall);
  rimMat.color.set(f.id === 'neon' ? 0x2de2ff : 0xffffff); rimMat.opacity = f.id === 'neon' ? 0.5 : 0.12;
  document.body.style.background = f.base;
}

// ---------- object looks ----------
const FACE_VAL = [3, 4, 1, 6, 2, 5]; // +x,-x,+y,-y,+z,-z
const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => new THREE.Vector3(...v));
const PIPS = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]],
  5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.27, .25], [.73, .25], [.27, .5], [.73, .5], [.27, .75], [.73, .75]] };
const GEO = {
  die: new RoundedBoxGeometry(1, 1, 1, 4, 0.13),
  ball: new THREE.SphereGeometry(1, 28, 20),
  block: new RoundedBoxGeometry(0.9, 0.44, 0.3, 2, 0.04),
  coin: new THREE.CylinderGeometry(0.4, 0.4, 0.08, 40),
  pawn: new THREE.LatheGeometry([[0, -0.34], [0.3, -0.34], [0.3, -0.27], [0.22, -0.22], [0.15, -0.12], [0.11, 0.06], [0.17, 0.09], [0.1, 0.12], [0.17, 0.18], [0.18, 0.25], [0.15, 0.32], [0.08, 0.36], [0, 0.37]].map(([x, y]) => new THREE.Vector2(x, y)), 14),
  carBody: new RoundedBoxGeometry(0.8, 0.2, 0.42, 1, 0.05),
  carCab: new RoundedBoxGeometry(0.42, 0.16, 0.36, 1, 0.05),
  wheel: new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10),
  crayon: new THREE.CylinderGeometry(0.09, 0.09, 0.66, 6),
  crayonTip: new THREE.ConeGeometry(0.09, 0.12, 6),
  crayonBand: new THREE.CylinderGeometry(0.094, 0.094, 0.36, 6),
  lowBall: new THREE.IcosahedronGeometry(1, 1),
  domino: new THREE.BoxGeometry(0.28, 0.54, 0.1),
  brick: new RoundedBoxGeometry(0.62, 0.24, 0.42, 1, 0.02),
  stud: new THREE.CylinderGeometry(0.065, 0.065, 0.07, 12),
};
let dieMats = [], polyMats = {};
const objs = [];
function skinLook(c) { // base painter + ink colour + material settings for the current style
  const k = S.skin;
  const speck = (g, w, h, n, col, rmax) => { for (let i = 0; i < n; i++) { g.fillStyle = col(); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * rmax, 0, 7); g.fill(); } };
  if (k === 'glass') return { paint: (g, w, h) => { g.globalAlpha = 0.42; g.fillStyle = c.body; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }, ink: c.id === 'ivory' ? '#1d2230' : c.pip, one: c.one, mat: { transparent: true, roughness: 0.05, metalness: 0, envMapIntensity: 1.6, depthWrite: false } };
  if (k === 'wood') return { paint: (g, w, h) => { g.fillStyle = '#c48a4e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,48,18,.35)'; for (let i = 0; i < 40; i++) { g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y0 = Math.random() * h; for (let x = 0; x <= w; x += 12) g.lineTo(x, y0 + Math.sin(x / 50 + i) * 6); g.stroke(); } }, ink: '#3a1f0c', one: '#3a1f0c', mat: { roughness: 0.75 } };
  if (k === 'glow') return { paint: (g, w, h) => { g.fillStyle = '#151824'; g.fillRect(0, 0, w, h); }, ink: '#7dffb6', one: '#7dffb6', glow: true, mat: { roughness: 0.5 } };
  if (k === 'metal') return { paint: (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d9dee4'); gr.addColorStop(0.5, '#9aa3ad'); gr.addColorStop(1, '#e6eaee'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = 0.12; for (let y = 0; y < h; y += 2) { g.fillStyle = Math.random() < 0.5 ? '#fff' : '#000'; g.fillRect(0, y, w, 1); } g.globalAlpha = 1; }, ink: '#15171c', one: '#b3261e', mat: { metalness: 0.9, roughness: 0.28, envMapIntensity: 1.5 } };
  if (k === 'gold') return { paint: (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(0.5, '#d4a02c'); gr.addColorStop(1, '#ffe6a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, ink: '#4a2c00', one: '#4a2c00', mat: { metalness: 1, roughness: 0.22, envMapIntensity: 1.8 } };
  if (k === 'galaxy') return { paint: (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1b0f3a'); gr.addColorStop(0.5, '#3a1462'); gr.addColorStop(1, '#0d2a5c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const r = g.createRadialGradient(Math.random() * w, Math.random() * h, 0, Math.random() * w, Math.random() * h, w * 0.4); r.addColorStop(0, ['rgba(255,80,200,.35)', 'rgba(80,200,255,.3)'][i % 2]); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); } speck(g, w, h, w * h / 600, () => `rgba(255,255,255,${Math.random()})`, 1.6); }, ink: '#ffd36b', one: '#ffd36b', mat: { roughness: 0.25, envMapIntensity: 1.2 } };
  return { paint: (g, w, h) => { g.fillStyle = c.body; g.fillRect(0, 0, w, h); }, ink: c.pip, one: c.one, mat: { roughness: c.id === 'ink' ? 0.35 : 0.42, envMapIntensity: 0.5 } };
}
function makeDieMats() {
  customColour();
  const c = COLORS.find(x => x.id === S.color) || COLORS[0], L = skinLook(c);
  dieMats.forEach(m => { m.map.dispose(); m.bumpMap && m.bumpMap.dispose(); m.emissiveMap && m.emissiveMap.dispose(); m.dispose(); });
  Object.values(polyMats).forEach(m => { m.map.dispose(); m.emissiveMap && m.emissiveMap.dispose(); m.dispose(); });
  dieMats = FACE_VAL.map(v => {
    const pts = PIPS[v], R = 256, pr = v === 1 ? 30 : 22;
    const pip = (g, col, glow) => { for (const [x, y] of pts) {
      if (glow) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x * R, y * R, pr, 0, 7); g.fill(); continue; }
      const gr = g.createRadialGradient(x * R - 4, y * R - 5, 1, x * R, y * R, pr); gr.addColorStop(0, col); gr.addColorStop(0.75, col); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
      g.fillStyle = gr; g.beginPath(); g.arc(x * R, y * R, pr, 0, 7); g.fill(); } };
    const map = canvasTex(R, R, (g) => { L.paint(g, R, R); pip(g, v === 1 ? L.one : L.ink); });
    const bump = canvasTex(R, R, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, R, R);
      for (const [x, y] of pts) { const gr = g.createRadialGradient(x * R, y * R, 0, x * R, y * R, pr + 2); gr.addColorStop(0, '#000'); gr.addColorStop(0.8, '#222'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.beginPath(); g.arc(x * R, y * R, pr + 2, 0, 7); g.fill(); }
    });
    bump.colorSpace = THREE.NoColorSpace;
    const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.5, metalness: 0, ...L.mat });
    if (L.glow) { const e = canvasTex(R, R, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, R, R); pip(g, 0, true); }); e.colorSpace = THREE.NoColorSpace; m.emissiveMap = e; m.emissive.set(L.ink); m.emissiveIntensity = 1.6; }
    return m;
  });
  for (const t of ['d8', 'd12', 'd20']) {
    const { map, inkMask } = numberAtlas(t, L.paint, L.ink);
    const m = new THREE.MeshStandardMaterial({ map, metalness: 0, flatShading: true, ...L.mat });
    if (L.glow) { m.emissiveMap = inkMask; m.emissive.set(L.ink); m.emissiveIntensity = 1.6; }
    polyMats[t] = m;
  }
  const sk = skinOf();
  objs.forEach(o => {
    if (o.type === 'die') o.mesh.children[0].material = dieMats;
    else if (polyMats[o.type]) o.mesh.children[0].material = polyMats[o.type];
    if (o.t.dice) { o.body.mass = o.t.m * (sk.mass || 1); o.body.updateMassProperties(); }
  });
}
const woodTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#c98d52'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,50,20,.35)'; for (let k = 0; k < 18; k++) { g.lineWidth = rnd(0.5, 2); g.beginPath(); const y0 = rnd(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x / 30 + k) * 3); g.stroke(); } });
const stripeTex = (a, b) => canvasTex(128, 64, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(0, h * 0.38, w, h * 0.24); });
const MAT = {
  steel: new THREE.MeshStandardMaterial({ color: 0xd6dde6, metalness: 1, roughness: 0.18, envMapIntensity: 1.6 }),
  coin: new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.3, envMapIntensity: 1.4 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 }),
  pongW: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
  pongO: new THREE.MeshStandardMaterial({ color: 0xff9a3c, roughness: 0.6 }),
  duck: new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.45 }),
  beak: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 }),
  eye: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 }),
  glassy: new THREE.MeshStandardMaterial({ color: 0x9fd6ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.7, flatShading: true }),
  tyre: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.8, flatShading: true }),
  paper: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.9, flatShading: true }),
};
// domino faces: two random halves (0-6 pips each); sides plain ivory
function dominoMats() {
  const halfPips = { 0: [], 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]], 5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: PIPS[6] };
  const a = Math.floor(Math.random() * 7), b = Math.floor(Math.random() * 7);
  const face = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#f4efe3'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3f4b'; g.fillRect(14, h / 2 - 2, w - 28, 4);
    g.fillStyle = '#1b1d24'; [[a, 0], [b, h / 2]].forEach(([n, oy]) => halfPips[n].forEach(([x, y]) => { g.beginPath(); g.arc(x * w, oy + y * h / 2, 11, 0, 7); g.fill(); }));
  });
  const fm = new THREE.MeshStandardMaterial({ map: face, roughness: 0.35 }), side = new THREE.MeshStandardMaterial({ color: 0xece5d6, roughness: 0.4 });
  return [side, side, side, side, fm, fm];
}
const HUES = ['#ff4f6d', '#ffd23f', '#3fb6ff', '#7ae06b', '#b27dff', '#ff8a3d'];
const pick = a => a[Math.floor(Math.random() * a.length)];
function makeMesh(type) {
  const g = new THREE.Group();
  const add = (geo, mat, s = 1, pos) => { const k = new THREE.Mesh(geo, mat); k.scale.setScalar(s); if (pos) k.position.set(...pos); k.castShadow = true; g.add(k); return k; };
  if (type === 'die') add(GEO.die, dieMats);
  if (polyMats[type]) add(polyInfo(type).geo, polyMats[type]);
  if (type === 'marble') {
    add(GEO.ball, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.1, envMapIntensity: 2.2, depthWrite: false }), 0.22);
    const core = add(GEO.ball, new THREE.MeshStandardMaterial({ map: stripeTex('rgba(255,255,255,0)', pick(HUES)), transparent: true, roughness: 0.3 }), 0.17);
    core.castShadow = false; core.rotation.set(rnd(0, 3), rnd(0, 3), 0);
  }
  if (type === 'bouncy') add(GEO.ball, new THREE.MeshStandardMaterial({ map: stripeTex(pick(HUES), pick(HUES)), roughness: 0.35, envMapIntensity: 0.8 }), 0.36);
  if (type === 'pong') add(GEO.ball, Math.random() < 0.5 ? MAT.pongW : MAT.pongO, 0.32);
  if (type === 'bearing') add(GEO.ball, MAT.steel, 0.18);
  if (type === 'block') add(GEO.block, MAT.wood);
  if (type === 'coin') add(GEO.coin, MAT.coin);
  if (type === 'duck') {
    add(GEO.ball, MAT.duck).scale.set(0.42, 0.34, 0.32);
    add(GEO.ball, MAT.duck, 0.22, [0.24, 0, 0.26]);
    const beak = add(new THREE.ConeGeometry(0.08, 0.18, 12), MAT.beak, 1, [0.47, 0, 0.24]); beak.rotation.z = -Math.PI / 2;
    add(GEO.ball, MAT.eye, 0.035, [0.36, 0.12, 0.33]); add(GEO.ball, MAT.eye, 0.035, [0.36, -0.12, 0.33]);
    add(GEO.ball, MAT.duck, 0.12, [-0.38, 0, 0.12]);
  }
  if (type === 'pawn') {
    const dark = Math.random() < 0.5, m = new THREE.MeshStandardMaterial({ color: dark ? 0x2b2522 : 0xf1e4cc, roughness: 0.35, flatShading: true });
    add(GEO.pawn, m);
  }
  if (type === 'car') {
    const paint = new THREE.MeshStandardMaterial({ color: pick(HUES), roughness: 0.25, metalness: 0.2, flatShading: true });
    add(GEO.carBody, paint, 1, [0, -0.02, 0]); add(GEO.carCab, MAT.glassy, 1, [-0.03, 0.15, 0]);
    for (const [x, z] of [[0.25, 0.2], [0.25, -0.2], [-0.25, 0.2], [-0.25, -0.2]]) { const w = add(GEO.wheel, MAT.tyre, 1, [x, -0.1, z]); w.rotation.x = Math.PI / 2; }
  }
  if (type === 'crayon') {
    const c = pick(HUES), wax = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true });
    const band = new THREE.MeshStandardMaterial({ map: stripeTex(new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.35).getStyle(), new THREE.Color(c).multiplyScalar(0.45).getStyle()), roughness: 0.85, flatShading: true });
    add(GEO.crayon, wax); add(GEO.crayonTip, wax, 1, [0, 0.39, 0]); add(GEO.crayonBand, band, 1, [0, -0.04, 0]);
  }
  if (type === 'gummy') {
    const col = new THREE.Color(pick(['#ff4f4f', '#ff9a2e', '#ffd84a', '#6fe06b', '#ffeccc', '#ff6fae'])), m = new THREE.MeshStandardMaterial({ color: col, emissive: col.clone().multiplyScalar(0.35), roughness: 0.18, transparent: true, opacity: 0.88, flatShading: true });
    add(GEO.lowBall, m).scale.set(0.2, 0.25, 0.16); add(GEO.lowBall, m, 0.15, [0, 0.33, 0]);
    for (const [x, y, s] of [[0.11, 0.45, 0.06], [-0.11, 0.45, 0.06], [0.19, 0.08, 0.08], [-0.19, 0.08, 0.08], [0.11, -0.22, 0.09], [-0.11, -0.22, 0.09]]) add(GEO.lowBall, m, s, [x, y, 0.02]);
  }
  if (type === 'domino') add(GEO.domino, dominoMats());
  if (type === 'brick') {
    const m = new THREE.MeshStandardMaterial({ color: pick(HUES), roughness: 0.3 });
    add(GEO.brick, m);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add(GEO.stud, m, 1, [(i - 1) * 0.2, 0.15, (j - 0.5) * 0.2]);
  }
  scene.add(g); return g;
}

// ---------- physics ----------
const world = new CANNON.World();
world.broadphase = new CANNON.SAPBroadphase(world);
world.solver.iterations = 12;
world.allowSleep = false;
world.defaultContactMaterial.friction = 0.4; world.defaultContactMaterial.restitution = 0.4;
const mWall = new CANNON.Material({ friction: 0.6, restitution: 0.85 }), mFloor = new CANNON.Material({ friction: 0.6, restitution: 0.7 });
const TMAT = Object.fromEntries(TYPES.map(t => [t.id, new CANNON.Material({ friction: t.f, restitution: t.e })]));
const planes = {};
for (const [k, n, m] of [['floor', [0, 0, 1], mFloor], ['ceil', [0, 0, -1], mWall], ['left', [1, 0, 0], mWall], ['right', [-1, 0, 0], mWall], ['bottom', [0, 1, 0], mWall], ['top', [0, -1, 0], mWall]]) {
  const b = new CANNON.Body({ mass: 0, material: m, shape: new CANNON.Plane() });
  b.quaternion.setFromVectors(new CANNON.Vec3(0, 0, 1), new CANNON.Vec3(...n));
  b.kind = k === 'floor' ? 'floor' : 'wall';
  world.addBody(b); planes[k] = b;
}
function makeBody(type) {
  const t = TYPE[type], b = new CANNON.Body({ mass: t.m * (t.dice ? skinOf().mass || 1 : 1), material: TMAT[type], linearDamping: 0.01, angularDamping: type === 'die' || type === 'block' ? 0.03 : type === 'gummy' ? 0.3 : 0.08 });
  const V = (x, y, z) => new CANNON.Vec3(x, y, z);
  if (type === 'die') b.addShape(new CANNON.Box(V(0.5, 0.5, 0.5)));
  else if (type === 'block') b.addShape(new CANNON.Box(V(0.45, 0.22, 0.15)));
  else if (t.dice) b.addShape(polyInfo(type).shape());
  else if (type === 'coin') b.addShape(new CANNON.Cylinder(0.4, 0.4, 0.08, 14));
  else if (type === 'duck') { b.addShape(new CANNON.Sphere(0.33), V(0, 0, 0)); b.addShape(new CANNON.Sphere(0.22), V(0.24, 0, 0.26)); }
  else if (type === 'pawn') { b.addShape(new CANNON.Cylinder(0.3, 0.3, 0.12, 10), V(0, -0.28, 0)); b.addShape(new CANNON.Cylinder(0.12, 0.2, 0.3, 8), V(0, -0.07, 0)); b.addShape(new CANNON.Sphere(0.17), V(0, 0.22, 0)); }
  else if (type === 'car') { b.addShape(new CANNON.Box(V(0.4, 0.1, 0.21)), V(0, -0.02, 0)); b.addShape(new CANNON.Box(V(0.21, 0.08, 0.18)), V(-0.03, 0.15, 0)); for (const [x, z] of [[0.25, 0.2], [0.25, -0.2], [-0.25, 0.2], [-0.25, -0.2]]) b.addShape(new CANNON.Sphere(0.11), V(x, -0.1, z)); }
  else if (type === 'crayon') b.addShape(new CANNON.Cylinder(0.09, 0.09, 0.8, 6), V(0, 0.04, 0));
  else if (type === 'gummy') { b.addShape(new CANNON.Sphere(0.2), V(0, 0, 0)); b.addShape(new CANNON.Sphere(0.15), V(0, 0.33, 0)); }
  else if (type === 'domino') b.addShape(new CANNON.Box(V(0.14, 0.27, 0.05)));
  else if (type === 'brick') { b.addShape(new CANNON.Box(V(0.31, 0.12, 0.21))); b.addShape(new CANNON.Box(V(0.27, 0.035, 0.17)), V(0, 0.15, 0)); }
  else b.addShape(new CANNON.Sphere({ marble: 0.22, bouncy: 0.36, pong: 0.32, bearing: 0.18 }[type]));
  b.kind = type;
  return b;
}
const lastHit = new WeakMap();
function addObj(type) {
  const body = makeBody(type), t = TYPE[type];
  body.position.set(rnd(-W / 2 + 0.7, W / 2 - 0.7), rnd(-H / 2 + 0.7, H / 2 - 0.7), rnd(0.6, Math.max(0.7, DEPTH - 0.6)));
  body.quaternion.setFromEuler(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  body.addEventListener('collide', e => {
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (v < 1.2) return;
    const other = e.body === body ? e.target : e.body, now = performance.now();
    if (now - (lastHit.get(body) || 0) < 40) return; lastHit.set(body, now);
    const surf = other.kind === 'floor' ? 'floor' : other.kind === 'wall' ? 'wall' : TYPE[other.kind] ? TYPE[other.kind].snd : 'wall';
    snd.hit(t.dice ? (skinOf().snd || 'plastic') : t.snd, surf, v, clamp(body.position.x / (W / 2), -1, 1), (body.obj && body.obj.sub > 0.5), bgOf().soft);
  });
  world.addBody(body);
  const o = { type, body, mesh: makeMesh(type), t, sub: 0 }; body.obj = o;
  objs.push(o); return o;
}
function syncContents() {
  for (const t of TYPES) {
    const want = clamp(S.contents[t.id] || 0, 0, MAX_OBJ), have = objs.filter(o => o.type === t.id);
    for (let i = have.length; i > want; i--) { const o = have[i - 1]; world.removeBody(o.body); scene.remove(o.mesh); objs.splice(objs.indexOf(o), 1); }
    for (let i = have.length; i < want; i++) addObj(t.id);
  }
}

// ---------- sound + liquid ----------
const snd = new Sound();
let liquid = null, glitter = null;
function syncGlitter() {
  if (!glitter) glitter = new Glitter(scene);
  glitter.set(liquid && S.glitter !== 'off' ? S.glitter : 'off', W, H, S.liqAmt);
}

// ---------- layout ----------
function layout() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  DEPTH = S.depth;
  if (aspect >= 1) { H = SHORT; W = SHORT * aspect; } else { W = SHORT; H = SHORT / aspect; }
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  camera.position.set(0, 0, DEPTH + (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  planes.ceil.position.set(0, 0, DEPTH); planes.left.position.set(-W / 2, 0, 0); planes.right.position.set(W / 2, 0, 0);
  planes.bottom.position.set(0, -H / 2, 0); planes.top.position.set(0, H / 2, 0);
  floor.scale.set(W, H, 1);
  const wd = [[0, -H / 2, W, Math.PI / 2, 0], [0, H / 2, W, -Math.PI / 2, 0], [-W / 2, 0, H, 0, Math.PI / 2], [W / 2, 0, H, 0, -Math.PI / 2]];
  walls.forEach((m, i) => { const [x, y, len, rx, ry] = wd[i]; m.position.set(x, y, DEPTH / 2); m.rotation.set(rx, ry, 0, 'XYZ'); m.scale.set(ry ? DEPTH : len, ry ? len : DEPTH, 1); });
  rim.scale.set(W, H, DEPTH); rim.position.set(0, 0, DEPTH / 2);
  sun.position.set(-W * 0.25, H * 0.35, DEPTH + 12); sun.target.position.set(0, 0, 0);
  const sc = sun.shadow.camera, m = Math.max(W, H) * 0.75; sc.left = -m; sc.right = m; sc.top = m; sc.bottom = -m; sc.near = 1; sc.far = DEPTH + 30; sc.updateProjectionMatrix();
  for (const o of objs) {
    const p = o.body.position;
    p.x = clamp(p.x, -W / 2 + 0.6, W / 2 - 0.6); p.y = clamp(p.y, -H / 2 + 0.6, H / 2 - 0.6); p.z = clamp(p.z, 0.6, Math.max(0.6, DEPTH - 0.6));
  }
  paintFloor();
  if (liquid) liquid.resize(W, H, DEPTH);
  if (glitter && glitter.kind !== 'off') syncGlitter();
}
function setLiquid(on) {
  if (on && !liquid) {
    try { liquid = new Liquid(renderer, scene, W, H, DEPTH); liquid.setLook(LIQS.find(l => l.id === S.liqCol) || LIQS[0]); liquid.fill(S.liqAmt); TL.d.liquidOn++; }
    catch (e) { liquid = null; S.liquid = false; toast("Liquid didn't start on this device: " + e.message, 5000); }
  } else if (!on && liquid) { liquid.dispose(); liquid = null; }
  syncGlitter();
}

// ---------- gravity: accelerometer (with gyro backup) or manual tilt ----------
// Primary source: devicemotion accelerationIncludingGravity, so tilt AND shakes come straight from the
// accelerometer. Its sign differs between browsers (iOS reports it flipped), so we calibrate it against
// deviceorientation when both arrive. Shake = fast part of the signal, boosted so it feels punchy.
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
const isIOS = typeof (window.DeviceMotionEvent || {}).requestPermission === 'function';
const sens = { on: false, g: new THREE.Vector3(0, 0, -1), ori: new THREE.Vector3(), slow: new THREE.Vector3(0, 0, -1), raw: new THREE.Vector3(), shake: new THREE.Vector3(),
  sign: isIOS ? 1 : -1, cal: 0, events: 0, mEvents: 0, oEvents: 0, last: 0 };
function screenAngle() { return (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0); }
function toScreen(x, y, z, out) {
  const a = THREE.MathUtils.degToRad(screenAngle()), c = Math.cos(a), s = Math.sin(a);
  return out.set(x * c - y * s, x * s + y * c, z);
}
function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  const b = THREE.MathUtils.degToRad(e.beta), g = THREE.MathUtils.degToRad(e.gamma);
  toScreen(Math.cos(b) * Math.sin(g), -Math.sin(b), -Math.cos(b) * Math.cos(g), sens.ori);
  sens.oEvents++; sens.events++; TL.d.motionEvents++;
  if (!sens.mEvents || performance.now() - sens.last > 500) sens.g.copy(sens.ori); // gyro only if no accelerometer
}
let shakeCool = 0;
const tmpA = new THREE.Vector3();
function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  sens.mEvents++; sens.events++; sens.last = performance.now(); TL.d.motionEvents++;
  toScreen(a.x, a.y, a.z, sens.raw).multiplyScalar(sens.sign / 9.81);
  if (sens.oEvents > 5 && sens.cal < 30) { // calibrate sign against the gyro once it's steady
    sens.cal++; const d = sens.raw.dot(sens.ori); if (Math.abs(d) > 0.5 && d < 0) { sens.sign *= -1; sens.raw.negate(); sens.slow.negate(); }
  }
  sens.slow.lerp(sens.raw, 0.12);
  sens.shake.copy(sens.raw).sub(sens.slow);
  sens.g.copy(sens.slow).addScaledVector(sens.shake, 2.6);
  const m = tmpA.copy(sens.shake).length();
  if (m > 1.2 && performance.now() > shakeCool) { TL.d.shakes++; bump('shakes'); award('shake'); if (glitter) glitter.stir(m * 2.5); shakeCool = performance.now() + 600; armSettle(); }
}
let motionState = 'off';
function setMotion(st) { motionState = st; TL.d.motion = st; updateMotUI(); $('motPill').hidden = st !== 'needtap'; }
function enableMotion() { // must be called straight from a tap: the iOS prompt needs the gesture
  const DOE = window.DeviceOrientationEvent, DME = window.DeviceMotionEvent;
  if (!DOE && !DME) { setMotion('unavailable'); return Promise.resolve(); }
  if (motionState === 'on' || motionState === 'asking') return Promise.resolve();
  setMotion('asking');
  const ask = [];
  try {
    if (DME && typeof DME.requestPermission === 'function') ask.push(DME.requestPermission());
    if (DOE && typeof DOE.requestPermission === 'function') ask.push(DOE.requestPermission());
  } catch (e) { setMotion('needtap'); return Promise.resolve(); }
  return Promise.all(ask.map(p => p.catch(err => 'err:' + (err && err.name)))).then(res => {
    if (res.some(r => r === 'denied')) { setMotion('denied'); return; }
    if (res.length && !res.some(r => r === 'granted')) { setMotion('needtap'); return; }
    if (!sens.on) { addEventListener('devicemotion', onMotion); addEventListener('deviceorientation', onOrient); }
    sens.on = true; setMotion('on');
    setTimeout(() => { if (sens.events === 0) { setMotion('nodata'); } }, 1500);
  });
}
const Gnow = () => (GRAVS.find(x => x.id === S.grav) || GRAVS[1]).g;
function gravityVec(out) {
  const G = Gnow();
  if (sens.on && sens.events > 0) {
    out.copy(sens.g).multiplyScalar(G);
    out.x += tilt.x * G * 0.8; out.y += tilt.y * G * 0.8;
    return out;
  }
  const gx = Math.sin(tilt.x), gy = Math.sin(tilt.y), gz = -Math.sqrt(Math.max(0, 1 - gx * gx - gy * gy));
  return out.set(gx, gy, gz).multiplyScalar(G);
}

// ---------- input: grab an object, or drag empty space to tilt, flick to throw ----------
let drag = null, grab = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitP = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
function rayFrom(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); }
canvas.addEventListener('pointerdown', e => {
  e.preventDefault(); canvas.focus({ preventScroll: true }); snd.init(S.sound);
  if (motionState === 'needtap') enableMotion();
  canvas.setPointerCapture(e.pointerId); hideHint();
  rayFrom(e);
  const hits = ray.intersectObjects(objs.map(o => o.mesh), true);
  if (hits.length) { // pick up the object under the finger
    let m = hits[0].object; while (m.parent && m.parent !== scene) m = m.parent;
    const o = objs.find(x => x.mesh === m);
    if (o && yz.on && o.type === 'die') { if (!yz.rolling && yz.rolls > 0 && yz.rolls < 3) { yzHold(o, !o.held); snd.tick(o.held ? 1.4 : 0.9); } return; }
    if (o) {
      const z = clamp(Math.max(hits[0].point.z, o.t.r + 0.25), 0.3, Math.max(0.4, DEPTH - o.t.r - 0.05));
      grab = { id: e.pointerId, o, z, target: new THREE.Vector3().copy(o.body.position), hist: [] };
      grab.target.z = z; TL.d.grabs = (TL.d.grabs || 0) + 1; bump('grabs'); award('grab'); armSettle(); snd.tick(1.3); return;
    }
  }
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, hist: [[e.clientX, e.clientY, performance.now()]] };
  TL.d.drags++;
});
canvas.addEventListener('pointermove', e => {
  if (grab && e.pointerId === grab.id) {
    rayFrom(e); plane.constant = -grab.z;
    if (ray.ray.intersectPlane(plane, hitP)) {
      const r = grab.o.t.r;
      grab.target.set(clamp(hitP.x, -W / 2 + r, W / 2 - r), clamp(hitP.y, -H / 2 + r, H / 2 - r), grab.z);
    }
    return;
  }
  if (!drag || e.pointerId !== drag.id) return;
  const k = 2.2 / Math.min(innerWidth, innerHeight);
  tilt.tx = clamp((e.clientX - drag.x0) * k, -1, 1); tilt.ty = clamp(-(e.clientY - drag.y0) * k, -1, 1);
  drag.hist.push([e.clientX, e.clientY, performance.now()]); if (drag.hist.length > 6) drag.hist.shift();
});
function endDrag(e) {
  if (grab && e.pointerId === grab.id) { grab = null; return; } // the object keeps its speed, so a quick swipe throws it
  if (!drag || e.pointerId !== drag.id) return;
  const h = drag.hist, a = h[0], b = h[h.length - 1], dt = (b[2] - a[2]) / 1000;
  if (dt > 0 && performance.now() - b[2] < 80) {
    const vx = (b[0] - a[0]) / dt, vy = -(b[1] - a[1]) / dt, sp = Math.hypot(vx, vy);
    if (sp > 900) {
      const k = Math.min(sp, 4000) / Math.min(innerWidth, innerHeight) * 1.6;
      for (const o of objs) { const v = o.body.velocity; v.x += vx / sp * k * rnd(0.8, 1.2); v.y += vy / sp * k * rnd(0.8, 1.2); v.z += 3; spin(o.body, 14); }
      if (liquid) liquid.kick(vx / sp, vy / sp, k);
      TL.d.flicks++; bump('shakes'); award('shake'); if (glitter) glitter.stir(k * 0.25); armSettle();
    }
  }
  drag = null; tilt.tx = 0; tilt.ty = 0;
}
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
function holdGrab(dt) { // spring the held object towards the finger
  if (!grab) return;
  const b = grab.o.body, p = b.position, t = grab.target;
  const vx = (t.x - p.x) * 22, vy = (t.y - p.y) * 22, vz = (t.z - p.z) * 22, m = Math.hypot(vx, vy, vz), cap = 45;
  const k = m > cap ? cap / m : 1;
  b.velocity.set(vx * k, vy * k, vz * k - world.gravity.z * dt);
  b.angularVelocity.scale(Math.exp(-dt * 4), b.angularVelocity);
}

const keys = new Set();
const KEYMAP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1], A: [-1, 0], D: [1, 0], W: [0, 1], S: [0, -1] };
function keyTilt() { let x = 0, y = 0; keys.forEach(k => { const m = KEYMAP[k]; if (m) { x += m[0]; y += m[1]; } }); if (!drag) { tilt.tx = clamp(x, -1, 1) * 0.85; tilt.ty = clamp(y, -1, 1) * 0.85; } }
const anyPanel = () => !$('changes').hidden || !$('settings').hidden || !$('tray').hidden || !$('coll').hidden;
addEventListener('keydown', e => {
  snd.init(S.sound);
  if (e.key === 'Escape' && !$('yzSheet').hidden) { $('yzSheet').hidden = true; return; }
  if (e.key === 'Escape') { if (!$('changes').hidden) closeChanges(); else if (!$('tray').hidden) closePanel('tray'); else if (!$('coll').hidden) closePanel('coll'); else if (!$('settings').hidden) closePanel('settings'); else if ($('title').hidden) openPanel('settings'); return; }
  if (anyPanel()) return;
  const ae = document.activeElement, onBtn = ae && ae.matches('button,a,input');
  if (!$('title').hidden) { if ((e.key === ' ' || e.key === 'Enter') && !onBtn) { e.preventDefault(); start(); } return; }
  if (lr.on && !$('lrReveal').hidden && !onBtn && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lrNext(); return; }
  if (lr.on && lr.phase === 'bid') {
    if (/^[2-6]$/.test(e.key)) { lrFace(+e.key); return; }
    if (e.key === '+' || e.key === '=') { lrStep(1); return; } if (e.key === '-') { lrStep(-1); return; }
    if (e.key === 'Enter' && !onBtn && lr.turn === 0) { lrBid(lr.q, lr.f); return; }
    if ((e.key === 'l' || e.key === 'L') && lr.turn === 0) { lrCall(); return; }
  }
  if (yz.on && /^[1-5]$/.test(e.key)) { const d = yzDice()[+e.key - 1]; if (d && !yz.rolling && yz.rolls > 0 && yz.rolls < 3) { yzHold(d, !d.held); snd.tick(); } return; }
  if (yz.on && (e.key === 's' || e.key === 'S')) { openSheet(); return; }
  if (KEYMAP[e.key]) { e.preventDefault(); if (!keys.has(e.key)) TL.d.tiltKeys++; keys.add(e.key); keyTilt(); hideHint(); return; }
  if ((e.key === ' ' && !onBtn) || e.key === 'r' || e.key === 'R') { e.preventDefault(); if (!e.repeat) { if (yz.on) yzRoll(); else if (lr.on) lrRoll(); else if (!pig.on) roll(); else if (pig.turn === 'you' && !pig.busy) pigRoll(); } }
  if (pig.on && (e.key === 'h' || e.key === 'H')) pigHold();
  if (e.key === 't' || e.key === 'T') openPanel('tray');
  if (e.key === 'c' || e.key === 'C') openPanel('coll');
});
addEventListener('keyup', e => { if (keys.delete(e.key)) keyTilt(); });
addEventListener('blur', () => { keys.clear(); keyTilt(); });

function spin(b, s) { b.angularVelocity.set(rnd(-s, s), rnd(-s, s), rnd(-s, s)); }
function roll(filter) {
  snd.init(S.sound); hideHint();
  const gv = gravityVec(new THREE.Vector3()).normalize();
  for (const o of objs) {
    if (filter && !filter(o)) continue;
    const b = o.body, k = Math.min(1.4, 1 / Math.sqrt(Math.max(0.3, o.t.m)));
    const hop = Math.sqrt(2 * Gnow() * Math.max(0.4, DEPTH - 1) * rnd(0.55, 0.95));
    b.velocity.set(rnd(-14, 14) * k, rnd(-14, 14) * k, 0);
    b.velocity.x -= gv.x * hop; b.velocity.y -= gv.y * hop; b.velocity.z -= gv.z * hop;
    spin(b, 30);
  }
  if (liquid) liquid.kick(rnd(-1, 1), rnd(-1, 1), 6);
  snd.whoosh();
  TL.d.rolls++; bump('rolls'); award('roll'); if (glitter) glitter.stir(2.5); armSettle();
}

// ---------- settle + total (dice only) ----------
let settleArmed = false, calmT = 0;
function armSettle() { settleArmed = true; calmT = 0; $('total').classList.remove('on'); }
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function topFace(b, upv) {
  const q = b.quaternion; tmpQ.set(q.x, q.y, q.z, q.w);
  let best = -2, val = 1;
  FACE_N.forEach((n, i) => { const dot = tmpV.copy(n).applyQuaternion(tmpQ).dot(upv); if (dot > best) { best = dot; val = FACE_VAL[i]; } });
  return val;
}
function dieValue(o, upv) {
  if (o.type === 'die') return topFace(o.body, upv);
  const info = polyInfo(o.type), q = o.body.quaternion; tmpQ.set(q.x, q.y, q.z, q.w);
  let best = -2, val = 1;
  info.normals.forEach((n, i) => { const d = tmpV.copy(n).applyQuaternion(tmpQ).dot(upv); if (d > best) { best = d; val = info.values[i]; } });
  return val;
}
function checkSettle(dt) {
  const dice = objs.filter(o => o.t.dice);
  if (!dice.length) { $('total').classList.remove('on'); return; }
  let maxV = 0;
  for (const o of dice) if (!grab || grab.o !== o) maxV = Math.max(maxV, o.body.velocity.length(), o.body.angularVelocity.length() * 0.5);
  if (maxV > 3 && !settleArmed) armSettle();
  if (!settleArmed || grab) return;
  if (maxV < (liquid ? 0.35 : 0.15)) calmT += dt; else calmT = 0;
  if (calmT > 0.35) {
    settleArmed = false;
    const upv = gravityVec(new THREE.Vector3()).normalize().negate();
    const r = { d6: [], d8: [], d12: [], d20: [], all: [] };
    for (const o of dice) { const v = dieValue(o, upv); r[o.type === 'die' ? 'd6' : o.type].push(v); r.all.push([o.type, v, o]); }
    const sum = r.all.reduce((a, x) => a + x[1], 0);
    TL.d.settles++; TL.d.totals[sum] = (TL.d.totals[sum] || 0) + 1; r.d6.forEach(v => TL.d.faces[v - 1]++);
    if (S.total && $('title').hidden && !pig.on && !yz.on && !lr.on) {
      $('totN').textContent = sum;
      const parts = [...r.d6.map(String), ...r.d8.map(v => 'd8:' + v), ...r.d12.map(v => 'd12:' + v), ...r.d20.map(v => 'd20:' + v)];
      $('totF').textContent = r.all.length === 1 ? (r.d6.length ? 'one die' : parts[0].replace(':', ' ')) : parts.length > 6 ? parts.length + ' dice' : parts.join(' + ').replace(/:/g, ' ');
      $('total').classList.add('on'); snd.tick(1.6);
    }
    if ($('title').hidden && !SHOT) onResult(r); // the home screen's demo rolls don't count
  }
}

// ---------- collection: pips, stickers, daily challenges ----------
function ctx() {
  return { ...S.cnt, rolls: S.cnt.rolls || 0, shakes: S.cnt.shakes || 0, grabs: S.cnt.grabs || 0, splashes: S.cnt.splashes || 0, bought: S.cnt.bought || 0,
    dice: nDice(), objects: nObj(), glitter: S.glitter !== 'off', liquid: S.liquid, floorsTried: S.floorsTried.length, depth: S.depth, grav: S.grav,
    ducksFloating: objs.filter(o => o.type === 'duck' && o.sub > 0.2).length, dailyDone: chalState().done.length };
}
function addPips(n) { S.pips += n; $('pipN').textContent = S.pips; const c = $('pipChip'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
function award(ev, r) {
  if (!$('title').hidden && ev !== 'tray') return;
  const c = ctx(); let got = 0;
  for (const st of STICKERS) {
    if (S.stickers[st.id]) continue;
    if (r ? st.ev : st.ev !== ev) continue;
    let ok = false; try { ok = st.t(c, r || {}); } catch (e) {}
    if (ok) { S.stickers[st.id] = Date.now(); addPips(st.pips); got++; celebrate(`Sticker: ${st.name}`, `+${st.pips} pips`, 'sticker'); TL.d.stickers = (TL.d.stickers || 0) + 1; }
  }
  if (got) saveS();
}
function chalState() { const k = dayKey(); if (!S.chal || S.chal.day !== k) S.chal = { day: k, done: [] }; return S.chal; }
function onResult(r) {
  addPips(r.all.length);
  if (pig.on) pigResult(r);
  if (yz.on) yzResult(r);
  if (lr.on) lrResult(r);
  // crits
  if (r.d20.includes(20)) { celebrate('Natural 20!', 'Critical hit', 'crit'); snd.fanfare(); }
  else if (r.d20.includes(1)) { celebrate('Critical fail', 'Rolled a 1', 'fail'); snd.womp(); }
  else if (r.d6.length >= 2 && r.d6.every(v => v === r.d6[0])) { celebrate(r.d6.length === 2 ? 'Doubles!' : r.d6.length + ' of a kind!', '', 'small'); snd.sparkle(); }
  const cs = chalState();
  for (const ch of todaysChallenges()) if (!cs.done.includes(ch.id) && ch.t(r)) { cs.done.push(ch.id); addPips(ch.pips); celebrate(`Challenge done: ${ch.name}`, `+${ch.pips} pips`, 'sticker'); award('chal'); }
  award('result', r); saveS();
}

// ---------- Pig: push-your-luck against the Goblin, played with the real dice ----------
// Roll as often as you like, adding each roll to this turn's pot. Roll a 1 and the pot is lost.
// Hold to bank it. First to 50 wins. The Goblin rolls the same physics die and holds at about 18.
const pig = { on: false, you: 0, bot: 0, pot: 0, turn: 'you', target: 50, saved: null, busy: false };
function pigUI() {
  document.body.classList.toggle('pig', pig.on);
  if (!pig.on) return;
  $('pgYou').textContent = pig.you; $('pgBot').textContent = pig.bot; $('pgPot').textContent = pig.pot;
  $('pgYouW').classList.toggle('turn', pig.turn === 'you'); $('pgBotW').classList.toggle('turn', pig.turn === 'bot');
  $('pgMsg').textContent = pig.turn === 'you' ? (pig.pot ? 'Roll again or hold?' : 'Your turn: roll!') : 'The Goblin is rolling…';
  $('hold').disabled = pig.turn !== 'you' || !pig.pot || pig.busy; $('roll').disabled = pig.turn !== 'you' || pig.busy;
}
function pigStart() {
  pig.saved = { contents: S.contents, preset: S.preset }; S.contents = { die: 1 }; syncContents();
  Object.assign(pig, { on: true, you: 0, bot: 0, pot: 0, turn: 'you', busy: false });
  $('total').classList.remove('on'); pigUI(); toast('Pig: roll to build a pot, hold to bank it. A 1 loses the pot. First to 50.', 5000);
}
function pigQuit() { pig.on = false; S.contents = pig.saved ? pig.saved.contents : S.contents; S.preset = pig.saved ? pig.saved.preset : ''; syncContents(); pigUI(); $('roll').disabled = false; }
function pigResult(r) {
  const v = r.d6[0]; if (v == null) return; pig.busy = false;
  if (v === 1) { celebrate(pig.turn === 'you' ? 'Pigged out!' : 'Goblin rolled a 1', pig.pot ? `Lost ${pig.pot}` : '', 'fail'); snd.womp(); pig.pot = 0; pigNext(); return; }
  pig.pot += v; pigUI();
  if (pig.turn === 'bot') {
    const need = pig.target - pig.bot, behind = pig.you - pig.bot;
    const stop = pig.pot >= need || pig.pot >= (behind > 15 ? 25 : pig.you >= 40 ? 30 : 18);
    setTimeout(() => stop ? pigHold() : pigRoll(), 900);
  }
}
function pigRoll() { if (!pig.on) return; pig.busy = true; pigUI(); roll(); }
function pigHold() {
  if (!pig.on || !pig.pot) return;
  if (pig.turn === 'you') { S.cnt.pigBest = Math.max(S.cnt.pigBest || 0, pig.pot); award('pig'); }
  pig[pig.turn] += pig.pot; snd.sparkle(); const who = pig.turn; pig.pot = 0;
  if (pig[who] >= pig.target) {
    if (who === 'you') { bump('pigWins'); addPips(60); celebrate('You beat the Goblin!', '+60 pips', 'crit'); snd.fanfare(); award('pig'); }
    else { celebrate('The Goblin wins', `${pig.bot} to ${pig.you}`, 'fail'); snd.womp(); }
    saveS(); setTimeout(() => { if (pig.on) { Object.assign(pig, { you: 0, bot: 0, pot: 0, turn: 'you' }); pigUI(); toast('New game. Your turn.'); } }, 3000); pigUI(); return;
  }
  pigNext();
}
function pigNext() { pig.turn = pig.turn === 'you' ? 'bot' : 'you'; pigUI(); if (pig.turn === 'bot') setTimeout(pigRoll, 1200); }

// ---------- Yatzy: five dice, three rolls a turn, tap dice to hold them, fill the score card ----------
const CATS = [
  ['ones', 'Ones', d => d.filter(v => v === 1).length * 1], ['twos', 'Twos', d => d.filter(v => v === 2).length * 2], ['threes', 'Threes', d => d.filter(v => v === 3).length * 3],
  ['fours', 'Fours', d => d.filter(v => v === 4).length * 4], ['fives', 'Fives', d => d.filter(v => v === 5).length * 5], ['sixes', 'Sixes', d => d.filter(v => v === 6).length * 6],
  ['k3', 'Three of a kind', d => counts(d).some(n => n >= 3) ? sum(d) : 0], ['k4', 'Four of a kind', d => counts(d).some(n => n >= 4) ? sum(d) : 0],
  ['fh', 'Full house', d => { const c = counts(d).filter(n => n).sort(); return c.length === 2 && c[0] === 2 ? 25 : 0; }],
  ['ss', 'Small straight', d => { const u = new Set(d); return [[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]].some(r => r.every(v => u.has(v))) ? 30 : 0; }],
  ['ls', 'Large straight', d => { const u = [...new Set(d)].sort().join(''); return u === '12345' || u === '23456' ? 40 : 0; }],
  ['yz', 'Yatzy', d => counts(d).some(n => n === 5) ? 50 : 0], ['ch', 'Chance', d => sum(d)],
];
const sum = d => d.reduce((a, b) => a + b, 0), counts = d => [1, 2, 3, 4, 5, 6].map(v => d.filter(x => x === v).length);
const yz = { on: false, card: {}, rolls: 0, vals: null, saved: null, rolling: false };
const yzUpper = () => CATS.slice(0, 6).reduce((a, c) => a + (yz.card[c[0]] || 0), 0);
const yzTotal = () => Object.values(yz.card).reduce((a, b) => a + b, 0) + (yzUpper() >= 63 ? 35 : 0);
function yzStart() {
  if (pig.on) pigQuit();
  yz.saved = { contents: S.contents, preset: S.preset }; S.contents = { die: 5 }; syncContents();
  Object.assign(yz, { on: true, card: {}, rolls: 0, vals: null, rolling: false }); yzUI();
  toast('Yatzy: up to three rolls a turn. Tap dice to hold them, then pick a box on the score card.', 5500);
}
function yzQuit() { yzRelease(); yz.on = false; if (yz.saved) { S.contents = yz.saved.contents; S.preset = yz.saved.preset; } syncContents(); yzUI(); $('yzSheet').hidden = true; }
function yzDice() { return objs.filter(o => o.type === 'die'); }
function yzHold(o, on) {
  o.held = on; const b = o.body;
  if (on) { b.type = CANNON.Body.STATIC; b.mass = 0; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); }
  else { b.type = CANNON.Body.DYNAMIC; b.mass = o.t.m * (skinOf().mass || 1); }
  b.updateMassProperties(); b.wakeUp && b.wakeUp();
  if (!o.ring) { o.ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 1.12, 1.12)), new THREE.LineBasicMaterial({ color: 0xff7a59 })); o.mesh.add(o.ring); }
  o.ring.visible = on;
}
function yzRelease() { yzDice().forEach(o => { if (o.held) yzHold(o, false); }); }
function yzRoll() {
  if (!yz.on || yz.rolling || yz.rolls >= 3) return;
  if (yzDice().every(o => o.held)) { toast('All five dice are held. Tap one to free it, or pick a box.'); return; }
  yz.rolling = true; yz.rolls++; yz.vals = null; yzUI(); $('yzSheet').hidden = true;
  roll(o => !o.held); setTimeout(() => { if (yz.rolling && !settleArmed) armSettle(); }, 1500);
}
function yzResult(r) {
  if (!yz.rolling) return;
  yz.rolling = false; yz.vals = r.d6.slice(); yzUI();
  if (yz.rolls >= 3) openSheet();
}
function yzPick(id) {
  if (!yz.vals || yz.card[id] != null) return;
  const c = CATS.find(x => x[0] === id); yz.card[id] = c[2](yz.vals);
  if (id === 'yz' && yz.card[id]) { celebrate('YATZY!', '+50', 'crit'); snd.fanfare(); } else snd.sparkle();
  yzRelease(); yz.rolls = 0; yz.vals = null; $('yzSheet').hidden = true;
  if (CATS.every(c => yz.card[c[0]] != null)) {
    const t = yzTotal(), best = S.cnt.yzBest || 0; S.cnt.yzBest = Math.max(best, t); bump('yzGames'); addPips(Math.round(t / 5));
    celebrate(t > best ? `New best: ${t}!` : `Game over: ${t}`, `+${Math.round(t / 5)} pips`, t > best ? 'crit' : 'sticker'); award('yatzy'); saveS();
    setTimeout(() => { if (yz.on) { yz.card = {}; yzUI(); toast('New game. Roll!'); } }, 3500);
  }
  yzUI(); canvas.focus({ preventScroll: true });
}
function openSheet() { buildSheet(); $('yzSheet').hidden = false; const f = $('yzSheet').querySelector('button:not([disabled])'); if (f) f.focus(); }
function buildSheet() {
  const box = $('yzRows'); box.innerHTML = '';
  CATS.forEach(([id, name, f], i) => {
    if (i === 6) { const u = document.createElement('div'); u.className = 'yzup'; u.textContent = `Upper total ${yzUpper()} / 63 for +35 bonus`; box.appendChild(u); }
    const done = yz.card[id] != null, val = done ? yz.card[id] : yz.vals ? f(yz.vals) : '';
    const b = document.createElement('button'); b.className = 'yzrow' + (done ? ' done' : '') + (!done && val ? ' good' : '');
    b.innerHTML = '<span></span><b></b>'; b.firstChild.textContent = name; b.lastChild.textContent = val === '' ? '–' : val;
    b.disabled = done || !yz.vals; b.onclick = () => yzPick(id); box.appendChild(b);
  });
  $('yzTot').textContent = yzTotal(); $('yzBest').textContent = S.cnt.yzBest || 0;
}
function yzUI() {
  document.body.classList.toggle('yz', yz.on);
  if (!yz.on) return;
  $('yzInfo').textContent = yz.rolling ? 'Rolling…' : yz.rolls === 0 ? 'Roll to start your turn' : yz.rolls < 3 ? `Roll ${yz.rolls} of 3 · tap dice to hold` : 'Pick a box on the score card';
  $('yzScore').textContent = yzTotal();
  $('roll').disabled = yz.rolling || yz.rolls >= 3; $('roll').textContent = yz.rolls ? 'Roll again' : 'Roll';
  $('yzCard').disabled = !yz.vals && yz.rolls === 0 ? false : yz.rolling;
}

// ---------- Liar's Dice: you against two goblins. Your dice are the real ones in the tray; theirs stay hidden. ----------
// Ones are wild. Bid "at least N dice show face F" across everyone's dice, or call Liar on the last bid.
// Whoever is wrong loses a die. Last one with dice wins.
const FACE_W = ['', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
const lr = { on: false, p: [], turn: 0, bid: null, phase: 'roll', rolling: false, q: 1, f: 2, saved: null, starter: 0, timer: 0 };
function dieSVG(v, cls = '') {
  const P = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6], [17, 6], [7, 12], [17, 12], [7, 18], [17, 18]] }[v] || [];
  return `<svg class="mdie ${cls}" viewBox="0 0 24 24" aria-label="${v}"><rect x="1.5" y="1.5" width="21" height="21" rx="5"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3"/>`).join('')}</svg>`;
}
const lrAlive = () => lr.p.filter(x => x.n > 0);
const lrTotal = () => lrAlive().reduce((a, x) => a + x.n, 0);
const lrCount = f => lr.p.reduce((a, x) => a + x.dice.filter(v => v === f || v === 1).length, 0);
const lrLegal = (q, f) => !lr.bid || q > lr.bid.q || (q === lr.bid.q && f > lr.bid.f);
function lrNextSeat(i) { for (let k = 1; k <= lr.p.length; k++) { const j = (i + k) % lr.p.length; if (lr.p[j].n > 0) return j; } return i; }
function lrStart() {
  if (pig.on) pigQuit(); if (yz.on) yzQuit();
  lr.saved = { contents: S.contents, preset: S.preset };
  lr.p = [{ name: 'You', n: 5, dice: [] }, { name: 'Snag', n: 5, dice: [], bold: 0.9 }, { name: 'Mudge', n: 5, dice: [], bold: 0.35 }];
  Object.assign(lr, { on: true, bid: null, phase: 'roll', rolling: false, starter: 0, turn: 0 });
  S.contents = { die: 5 }; syncContents(); lrUI();
  toast("Liar's Dice: roll, then bid on how many of a face are on the table, counting everyone's hidden dice. Ones are wild.", 6500);
}
function lrQuit() { clearTimeout(lr.timer); lr.on = false; if (lr.saved) { S.contents = lr.saved.contents; S.preset = lr.saved.preset; } syncContents(); $('lrReveal').hidden = true; lrUI(); $('roll').disabled = false; }
function lrRoll() {
  if (!lr.on || lr.phase !== 'roll' || lr.rolling) return;
  lr.rolling = true; lrUI(); roll();
  setTimeout(() => { if (lr.rolling && !settleArmed) armSettle(); }, 1500);
}
function lrResult(r) {
  if (!lr.rolling) return;
  lr.rolling = false; lr.p[0].dice = r.d6.slice(0, lr.p[0].n);
  for (const g of lr.p.slice(1)) g.dice = Array.from({ length: g.n }, () => 1 + Math.floor(Math.random() * 6));
  lr.bid = null; lr.phase = 'bid'; lr.turn = lr.p[lr.starter].n ? lr.starter : lrNextSeat(lr.starter);
  const best = [2, 3, 4, 5, 6].sort((a, b) => lr.p[0].dice.filter(v => v === b || v === 1).length - lr.p[0].dice.filter(v => v === a || v === 1).length)[0];
  lr.q = 1; lr.f = best; lrUI(); lrGoblinMaybe();
}
function lrBid(q, f) {
  if (!lrLegal(q, f)) return;
  lr.bid = { q, f, by: lr.turn }; snd.tick(1.2);
  lr.turn = lrNextSeat(lr.turn); lrUI(); lrGoblinMaybe();
}
function lrGoblinMaybe() {
  if (lr.phase !== 'bid' || lr.turn === 0) return;
  clearTimeout(lr.timer); lr.timer = setTimeout(lrGoblin, 1100 + Math.random() * 700);
}
// Goblin brain: knows its own dice, guesses everyone else's at 1 in 3 (ones are wild), and bluffs a bit.
function lrGoblin() {
  if (!lr.on || lr.phase !== 'bid' || lr.turn === 0) return;
  const g = lr.p[lr.turn], unknown = lrTotal() - g.n;
  const own = f => g.dice.filter(v => v === f || v === 1).length, expect = f => own(f) + unknown / 3;
  if (lr.bid) {
    const doubt = lr.bid.q - expect(lr.bid.f);
    if (lr.bid.q > lrTotal() || doubt > 1.2 + g.bold * Math.random() * 1.5) return lrCall();
  }
  let best = null;
  for (let f = 2; f <= 6; f++) {
    let q = lr.bid ? (f > lr.bid.f ? lr.bid.q : lr.bid.q + 1) : Math.max(1, Math.round(expect(f) * 0.7));
    const score = expect(f) - q + Math.random() * (0.6 + g.bold) + own(f) * 0.15;
    if (!best || score > best.s) best = { q, f, s: score };
  }
  if (lr.bid && best.s < -1.4) return lrCall();
  lrBid(best.q, best.f);
}
function lrCall() {
  if (lr.phase !== 'bid' || !lr.bid) return;
  const caller = lr.turn, bidder = lr.bid.by, have = lrCount(lr.bid.f), ok = have >= lr.bid.q;
  const loser = ok ? caller : bidder; lr.p[loser].n--; lr.phase = 'reveal'; lr.starter = loser;
  if (caller === 0) { bump('lrCalls'); if (!ok) { bump('lrGoodCalls'); award('liar'); } }
  const who = i => i === 0 ? 'You' : lr.p[i].name;
  $('lrRvT').textContent = (caller === 0 ? 'You call' : lr.p[caller].name + ' calls') + ' Liar!';
  $('lrRvS').innerHTML = `${who(bidder)} bid ${lr.bid.q} × ${FACE_W[lr.bid.f]}. There ${have === 1 ? 'was' : 'were'} <b>${have}</b>. <b>${who(loser)}</b> ${loser === 0 ? 'lose' : 'loses'} a die.`;
  $('lrRvRows').innerHTML = lr.p.map((x, i) => `<div class="lrrv${i === loser ? ' lost' : ''}"><span>${x.name}</span><div>${x.dice.map(v => dieSVG(v, v === lr.bid.f || v === 1 ? 'hit' : '')).join('')}</div></div>`).join('');
  if (loser === 0) { snd.womp(); } else snd.sparkle();
  if (loser === 0 && lr.p[0].n > 0) { S.contents = { die: lr.p[0].n }; }
  const out = lr.p[0].n === 0, won = lr.p.slice(1).every(x => x.n === 0);
  $('lrNext').textContent = out || won ? 'New game' : 'Next round';
  if (won) { bump('lrWins'); addPips(80); celebrate('You out-lied the goblins!', '+80 pips', 'crit'); snd.fanfare(); award('liar'); saveS(); }
  else if (out) { celebrate('Out of dice', 'The goblins cackle', 'fail'); }
  $('lrReveal').hidden = false; lrUI(); $('lrNext').focus({ preventScroll: true });
}
function lrNext() {
  $('lrReveal').hidden = true;
  if (lr.p[0].n === 0 || lr.p.slice(1).every(x => x.n === 0)) { const s = lr.saved; lrStart(); lr.saved = s; return; }
  syncContents(); lr.phase = 'roll'; lr.bid = null; lr.p.forEach(x => x.dice = []); lrUI(); canvas.focus({ preventScroll: true });
}
function lrUI() {
  document.body.classList.toggle('lr', lr.on);
  if (!lr.on) return;
  $('lrSeats').innerHTML = lr.p.map((x, i) => `<div class="pgs${lr.phase === 'bid' && lr.turn === i ? ' turn' : ''}${x.n ? '' : ' out'}"><small>${x.name}</small><b>${x.n}</b></div>`).join('');
  const b = lr.bid, who = b ? (b.by === 0 ? 'You' : lr.p[b.by].name) : '';
  $('lrMsg').innerHTML = lr.phase === 'roll' ? (lr.rolling ? 'Rolling…' : 'Tap Roll to shake your cup') : lr.phase === 'reveal' ? 'Reveal!' :
    b ? `${who}: <b>${b.q} × ${dieSVG(b.f)}</b>` : (lr.turn === 0 ? 'You open the bidding' : `${lr.p[lr.turn].name} is thinking…`);
  const myTurn = lr.on && lr.phase === 'bid' && lr.turn === 0;
  $('roll').disabled = lr.phase !== 'roll' || lr.rolling;
  $('lrPanel').hidden = lr.phase !== 'bid';
  if (lr.phase === 'bid') {
    if (!lrLegal(lr.q, lr.f)) { lr.q = lr.bid ? (lr.f > lr.bid.f ? lr.bid.q : lr.bid.q + 1) : 1; }
    $('lrMine').innerHTML = '<small>Your dice</small>' + lr.p[0].dice.map(v => dieSVG(v, v === lr.f || v === 1 ? 'hit' : '')).join('');
    $('lrQ').textContent = lr.q;
    [...$('lrFaces').children].forEach(el => el.setAttribute('aria-pressed', String(+el.dataset.f === lr.f)));
    $('lrBidB').innerHTML = `Bid ${lr.q} × ${FACE_W[lr.f]}`; $('lrBidB').disabled = !myTurn || !lrLegal(lr.q, lr.f);
    $('lrCallB').disabled = !myTurn || !lr.bid; $('lrMinus').disabled = !myTurn; $('lrPlus').disabled = !myTurn || lr.q >= lrTotal();
    $('lrPanel').classList.toggle('wait', !myTurn);
    $('lrHint').textContent = myTurn ? `${lrTotal()} dice on the table. Ones are wild.` : 'Wait for your turn…';
  }
}
function lrStep(d) { if (lr.phase !== 'bid' || lr.turn !== 0) return; lr.q = clamp(lr.q + d, 1, lrTotal()); snd.tick(1 + d * 0.1); lrUI(); }
function lrFace(f) { if (lr.phase !== 'bid') return; lr.f = f; if (!lrLegal(lr.q, f) && lr.bid) lr.q = f > lr.bid.f ? lr.bid.q : lr.bid.q + 1; snd.tick(); lrUI(); }

// confetti + banner (DOM, cheap)
function celebrate(title, sub, kind) {
  const el = $('cele'); el.querySelector('b').textContent = title; el.querySelector('small').textContent = sub;
  el.className = 'on ' + kind; clearTimeout(celebrate.t); celebrate.t = setTimeout(() => el.className = '', 2600);
  if (kind === 'small' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = kind === 'fail' ? ['#7a8396', '#4a5263'] : kind === 'crit' ? ['#ffd36b', '#ff7a59', '#fff3c4', '#ff4f6d'] : ['#ff7a59', '#7fd0ff', '#ffd23f', '#9fe3c6', '#c9a7ff'];
  const box = $('confetti');
  for (let i = 0; i < (kind === 'crit' ? 70 : 36); i++) {
    const d = document.createElement('i'); d.style.background = cols[i % cols.length];
    d.style.left = (50 + (Math.random() - 0.5) * 30) + '%'; d.style.setProperty('--dx', (Math.random() - 0.5) * 120 + 'vw'); d.style.setProperty('--dy', (40 + Math.random() * 70) + 'vh');
    d.style.setProperty('--r', (Math.random() * 1440 - 720) + 'deg'); d.style.animationDuration = (1.4 + Math.random()) + 's';
    if (kind === 'fail') { d.style.setProperty('--dx', (Math.random() - 0.5) * 30 + 'vw'); }
    box.appendChild(d); setTimeout(() => d.remove(), 2600);
  }
}

// ---------- UI ----------
let hintT = 0, hintShownAt = -1e9;
function toast(msg, ms = 3500) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => el.classList.remove('on'), ms); hintShownAt = performance.now(); }
function hideHint() { if (performance.now() > hintShownAt + 1500) $('toast').classList.remove('on'); }
function seg(el, items, cur, onPick) {
  el.innerHTML = '';
  for (const it of items) {
    const b = document.createElement('button');
    if (it.swatch) { b.className = 'sw'; b.style.background = it.swatch; b.setAttribute('aria-label', it.label); b.title = it.label; }
    else b.textContent = it.label;
    b.setAttribute('aria-pressed', String(it.value === cur));
    b.onclick = () => { onPick(it.value); TL.d.settings++; saveS(); snd.tick(); buildSettings(); const nb = el.children[items.indexOf(it)]; if (nb) nb.focus(); };
    el.appendChild(b);
  }
}
function slider(el, min, max, step, val, fmt, onInput) {
  el.innerHTML = `<input type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output></output>`;
  const i = el.firstChild, o = el.lastChild; o.textContent = fmt(+i.value);
  i.oninput = () => { o.textContent = fmt(+i.value); onInput(+i.value); };
  i.onchange = () => { TL.d.settings++; saveS(); };
}
function buildSettings() {
  seg($('sColor'), COLORS.filter(c => c.id !== 'custom').map(c => ({ swatch: c.body, label: c.id, value: c.id })), S.color, v => { S.color = v; makeDieMats(); });
  const cb = $('cBody'), cp = $('cPip'); customColour(); cb.value = COLORS[0].body; cp.value = COLORS[0].pip;
  cb.oninput = cp.oninput = () => { S.cBody = cb.value; S.cPip = cp.value; S.color = 'custom'; clearTimeout(cb.t); cb.t = setTimeout(() => { makeDieMats(); saveS(); }, 120); [...$('sColor').children].forEach(b => b.setAttribute('aria-pressed', 'false')); };
  seg($('sFloor'), BGS.map(f => ({ swatch: f.base, label: f.name, value: f.id })), S.floor, v => { S.floor = v; if (!S.floorsTried.includes(v)) S.floorsTried.push(v); paintFloor(); award('set'); });
  $('floorName').textContent = bgOf().name;
  slider($('sDepth'), 1.2, 6, 0.1, S.depth, v => v.toFixed(1) + ' dice', v => { S.depth = v; layout(); award('set'); });
  seg($('sGrav'), GRAVS.map(g => ({ label: g.id, value: g.id })), S.grav, v => { S.grav = v; });
  seg($('sSound'), [{ label: 'On', value: true }, { label: 'Off', value: false }], S.sound, v => { S.sound = v; snd.setOn(v); });
  seg($('sTotal'), [{ label: 'On', value: true }, { label: 'Off', value: false }], S.total, v => { S.total = v; if (!v) $('total').classList.remove('on'); });
  seg($('sLiq'), [{ label: 'On', value: true }, { label: 'Off', value: false }], S.liquid, v => { S.liquid = v; setLiquid(v); });
  $('liqRows').hidden = !S.liquid;
  slider($('sLiqAmt'), 0.15, 1.6, 0.05, S.liqAmt, v => v.toFixed(2) + ' dice deep', v => { S.liqAmt = v; if (liquid) liquid.fill(v); if (glitter && glitter.kind !== 'off') syncGlitter(); });
  seg($('sLiqCol'), LIQS.map(l => ({ label: l.name, value: l.id })), S.liqCol, v => { S.liqCol = v; if (liquid) liquid.setLook(LIQS.find(l => l.id === v)); });
  seg($('sGlit'), GLITTERS.map(g => ({ label: g.name, value: g.id })), S.glitter, v => { S.glitter = v; syncGlitter(); if (v !== 'off') award('shake'); });
  seg($('sSkin'), SKINS.filter(k => S.owned.includes(k.id)).map(k => ({ label: k.name, value: k.id })), S.skin, v => { S.skin = v; makeDieMats(); });
  seg($('sPar'), [{ label: 'On', value: true }, { label: 'Off', value: false }], S.parallax, v => { S.parallax = v; });
  updateMotUI();
}
const MOT_NOTE = {
  off: 'Tilt and shake your phone to move things. Needs a tap to switch on.',
  asking: 'Asking for permission…',
  on: 'On. Tilt or shake to move things.',
  denied: 'Permission was refused. On iPhone, close and reopen the page, then tap Turn on again.',
  unavailable: 'This device has no tilt sensor. Drag, flick or use the arrow keys instead.',
  needtap: 'Tap Turn on to allow motion (iPhone asks once).',
  nodata: 'No sensor data here. The Claude app preview blocks motion, so tilt only works on the website. Drag, flick or use the arrow keys instead.',
};
function updateMotUI() {
  const b = $('motBtn'); if (!b) return;
  b.textContent = motionState === 'on' ? 'On' : motionState === 'asking' ? '…' : 'Turn on';
  b.disabled = motionState === 'on' || motionState === 'asking';
  $('motNote').textContent = (MOT_NOTE[motionState] || '') + (sens.events ? ` Readings: ${sens.mEvents} accelerometer, ${sens.oEvents} gyro.` : '');
}
$('motBtn').onclick = () => enableMotion();
$('motPill').onclick = () => enableMotion().then(() => { if (motionState === 'on') toast('Tilt is on. Tilt or shake your phone.'); });

// tray contents panel
function buildTray(focusIdx, focusBtn) {
  const list = $('trayList'); list.innerHTML = '';
  TYPES.forEach((t, idx) => {
    const n = S.contents[t.id] || 0, row = document.createElement('div'); row.className = 'trow';
    row.innerHTML = `<span class="ico ico-${t.id}"></span><span class="tname"></span><div class="step"><button aria-label="Fewer">−</button><b></b><button aria-label="More">+</button></div>`;
    row.querySelector('.tname').textContent = t.name; row.querySelector('b').textContent = n;
    row.querySelector('.ico').style.background = t.dot[0];
    const [minus, plus] = row.querySelectorAll('button');
    minus.disabled = n <= 0; plus.disabled = nObj() >= MAX_OBJ || n >= 20;
    minus.onclick = () => { S.contents[t.id] = Math.max(0, n - 1); afterTray(idx, 0); };
    plus.onclick = () => { S.contents[t.id] = n + 1; afterTray(idx, 1); };
    list.appendChild(row);
  });
  $('trayCount').textContent = nObj() + ' of ' + MAX_OBJ + ' things';
  buildPresets($('trayPresets'));
  if (focusIdx != null) { const b = list.children[focusIdx].querySelectorAll('button')[focusBtn]; (b.disabled ? list.children[focusIdx].querySelectorAll('button')[1 - focusBtn] : b).focus(); }
}
function afterTray(idx, btn) { S.preset = ''; syncContents(); award('tray'); saveS(); TL.d.settings++; snd.tick(); buildTray(idx, btn); armSettle(); }
function applyPreset(p) {
  S.preset = p.id; S.contents = Object.assign({}, p.c);
  if (p.glitter) S.glitter = p.glitter;
  if (p.liquid && !S.liquid) { S.liquid = true; setLiquid(true); } else syncGlitter();
  TL.d.presets[p.id] = (TL.d.presets[p.id] || 0) + 1;
  syncContents(); saveS(); snd.tick(); armSettle(); award('tray');
}
function buildPresets(el) {
  el.innerHTML = '';
  PRESETS.forEach((p, idx) => {
    const b = document.createElement('button'); b.className = 'preset'; b.setAttribute('aria-pressed', String(S.preset === p.id));
    b.innerHTML = '<span class="pdots"></span><span class="pn"></span><span class="ps"></span>';
    b.querySelector('.pn').textContent = p.name; b.querySelector('.ps').textContent = p.sub;
    const pd = b.querySelector('.pdots'); let k = 0;
    for (const [id, n] of Object.entries(p.c)) for (let i = 0; i < Math.min(n, 3) && k < 9; i++, k++) { const s = document.createElement('i'); s.className = 'pd pd-' + id; s.style.background = TYPE[id].dot[i % TYPE[id].dot.length]; pd.appendChild(s); }
    if (p.liquid) pd.classList.add('wet');
    b.onclick = () => { applyPreset(p); if (el.id === 'trayPresets') buildTray(); else buildPresets(el); el.children[idx].focus(); };
    el.appendChild(b);
  });
}

let panelReturn = null;
function openPanel(id) { panelReturn = document.activeElement; if (id === 'coll') buildColl(); if (id === 'settings') buildSettings(); if (id === 'tray') buildTray(); $(id).hidden = false; $(id).querySelector('.close').focus(); snd.tick(); }
function closePanel(id) { $(id).hidden = true; snd.tick(0.8); if (panelReturn && panelReturn.focus && !panelReturn.closest('[hidden]')) panelReturn.focus(); else canvas.focus({ preventScroll: true }); if (id === 'tray' && $('title').hidden === false) buildPresets($('homePresets')); }
for (const id of ['settings', 'tray', 'coll']) {
  $(id).querySelector('.close').onclick = () => closePanel(id);
  $(id).addEventListener('pointerdown', e => { if (e.target === $(id)) closePanel(id); });
}
$('pipChip').onclick = () => openPanel('coll'); $('collBtnT').onclick = () => openPanel('coll');
let collTab = 'chal';
function buildColl() {
  $('collPips').textContent = S.pips;
  document.querySelectorAll('#collTabs button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.t === collTab)); b.onclick = () => { collTab = b.dataset.t; snd.tick(); buildColl(); $('collTabs').querySelector(`[data-t=${collTab}]`).focus(); }; });
  const box = $('collBody'); box.innerHTML = '';
  const row = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; box.appendChild(d); return d; };
  if (collTab === 'chal') {
    const cs = chalState();
    row('cnote', '');
    box.lastChild.textContent = `Today's challenges. New ones every day. ${cs.done.length} of 3 done.`;
    for (const ch of todaysChallenges()) {
      const done = cs.done.includes(ch.id), d = row('citem' + (done ? ' done' : ''), '<span class="cico"></span><div class="ctxt"><b></b><small></small></div><button class="btn"></button>');
      d.querySelector('b').textContent = ch.name; d.querySelector('small').textContent = ch.desc + ` · +${ch.pips} pips`;
      const b = d.querySelector('button'); b.textContent = done ? 'Done' : 'Try it'; b.disabled = done;
      b.onclick = () => { S.contents = Object.assign({}, ch.tray); S.preset = ''; syncContents(); saveS(); closePanel('coll'); if (!$('title').hidden) start(); else setTimeout(roll, 200); };
    }
  } else if (collTab === 'stick') {
    const n = Object.keys(S.stickers).length; row('cnote', ''); box.lastChild.textContent = `${n} of ${STICKERS.length} stickers.`;
    const grid = row('sgrid', '');
    STICKERS.forEach((st, i) => {
      const got = !!S.stickers[st.id], d = document.createElement('div'); d.className = 'stk' + (got ? ' got' : '');
      d.innerHTML = '<span class="badge"></span><b></b><small></small>'; d.style.setProperty('--h', (i * 47) % 360);
      d.querySelector('.badge').textContent = got ? '★' : '?'; d.querySelector('b').textContent = got ? st.name : '???'; d.querySelector('small').textContent = st.desc;
      grid.appendChild(d);
    });
  } else {
    row('cnote', ''); box.lastChild.textContent = 'Dice styles change every die in the tray. Earn pips by rolling, stickers and challenges.';
    for (const k of SKINS) {
      const own = S.owned.includes(k.id), d = row('citem', '<span class="cico skin"></span><div class="ctxt"><b></b><small></small></div><button class="btn"></button>');
      d.querySelector('.skin').classList.add('sk-' + k.id);
      d.querySelector('b').textContent = k.name; d.querySelector('small').textContent = k.sub;
      const b = d.querySelector('button');
      if (S.skin === k.id) { b.textContent = 'Using'; b.disabled = true; }
      else if (own) b.textContent = 'Use';
      else { b.textContent = k.price + ' pips'; b.disabled = S.pips < k.price; b.classList.add('buy'); }
      b.onclick = () => {
        if (!own) { if (S.pips < k.price) return; S.pips -= k.price; S.owned.push(k.id); bump('bought'); $('pipN').textContent = S.pips; snd.fanfare(); award('buy'); }
        S.skin = k.id; makeDieMats(); saveS(); buildColl(); roll();
      };
    }
  }
}
$('setBtn').onclick = () => openPanel('settings'); $('setBtnT').onclick = () => openPanel('settings');
$('trayBtn').onclick = () => openPanel('tray'); $('trayBtnT').onclick = () => openPanel('tray');

function mdToHtml(md) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let out = '', inList = false;
  for (const line of md.split('\n')) {
    if (/^## /.test(line)) { if (inList) { out += '</ul>'; inList = false; } out += '<h3>' + esc(line.slice(3)) + '</h3>'; }
    else if (/^- /.test(line)) { if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + esc(line.slice(2)) + '</li>'; }
    else if (line.trim()) { if (inList) { out += '</ul>'; inList = false; } out += '<p>' + esc(line) + '</p>'; }
  }
  return out + (inList ? '</ul>' : '');
}
let chReturn = null;
function openChanges() { chReturn = document.activeElement; $('clog').innerHTML = mdToHtml(window.RATTLE_CHANGELOG || ''); $('changes').hidden = false; $('chClose').focus(); snd.tick(); }
function closeChanges() { $('changes').hidden = true; if (chReturn && chReturn.focus) chReturn.focus(); }
$('verT').onclick = openChanges; $('verS').onclick = openChanges; $('chClose').onclick = closeChanges;
$('changes').addEventListener('pointerdown', e => { if (e.target === $('changes')) closeChanges(); });
$('verT').firstElementChild.textContent = 'v' + VERSION; $('verS').firstElementChild.textContent = 'v' + VERSION;
$('roll').onclick = () => pig.on ? pigRoll() : yz.on ? yzRoll() : lr.on ? lrRoll() : roll();
$('yzCard').onclick = () => openSheet(); $('yzQuit').onclick = () => yzQuit(); $('yzClose').onclick = () => { $('yzSheet').hidden = true; };
$('yzBtnT').onclick = () => { start(); if (lr.on) lrQuit(); yzStart(); };
$('hold').onclick = () => pigHold();
$('pgQuit').onclick = () => pigQuit();
$('pigBtnT').onclick = () => { start(); if (yz.on) yzQuit(); if (lr.on) lrQuit(); pigStart(); };
$('lrBtnT').onclick = () => { start(); lrStart(); };
$('lrQuit').onclick = () => lrQuit(); $('lrNext').onclick = () => lrNext();
$('lrMinus').onclick = () => lrStep(-1); $('lrPlus').onclick = () => lrStep(1);
$('lrFaces').innerHTML = [2, 3, 4, 5, 6].map(f => `<button class="btn lrf" data-f="${f}" aria-label="${FACE_W[f]}">${dieSVG(f)}</button>`).join('');
[...$('lrFaces').children].forEach(b => b.onclick = () => lrFace(+b.dataset.f));
$('lrBidB').onclick = () => { if (lr.turn === 0) lrBid(lr.q, lr.f); }; $('lrCallB').onclick = () => { if (lr.turn === 0) lrCall(); };

function start() {
  snd.init(S.sound); snd.start(); TL.begin();
  $('title').hidden = true; document.body.classList.remove('intro'); canvas.focus({ preventScroll: true });
  const canAsk = (window.DeviceMotionEvent || window.DeviceOrientationEvent) && (coarse || isIOS);
  if (canAsk) enableMotion().then(() => setTimeout(() => {
    if (motionState === 'on') toast('Tilt or shake your phone. Tap Roll to throw.');
    else if (motionState === 'nodata' && coarse) toast('Tilt is blocked in this preview (works on the website). Drag to tilt, flick to throw.', 5000);
    else toast('Drag to tilt, flick to throw, or tap Roll.');
  }, 1600));
  else toast(coarse ? 'Drag to tilt, flick to throw, or tap Roll.' : 'Drag or arrow keys to tilt. Flick to throw. Space rolls, T opens the tray.', 5000);
  setTimeout(roll, 150);
}
$('start').onclick = start;

// ---------- tilt parallax: the camera leans with gravity, but the lid stays glued to the screen ----------
const par = { x: 0, y: 0 };
function parallax(dt) {
  const G = Gnow(), on = S.parallax && !SHOT;
  const tx = on ? clamp(-gTmp.x / G, -0.8, 0.8) * H * 0.07 : 0, ty = on ? clamp(-gTmp.y / G, -0.8, 0.8) * H * 0.07 : 0;
  const k = 1 - Math.exp(-dt * 5); par.x += (tx - par.x) * k; par.y += (ty - par.y) * k;
  const Z = DEPTH + (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), d = Z - DEPTH, n = camera.near;
  camera.position.set(par.x, par.y, Z); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld();
  camera.projectionMatrix.makePerspective((-W / 2 - par.x) * n / d, (W / 2 - par.x) * n / d, (H / 2 - par.y) * n / d, (-H / 2 - par.y) * n / d, n, camera.far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

// ---------- loop ----------
const gTmp = new THREE.Vector3(), upw = new THREE.Vector3(), fv = new CANNON.Vec3();
let lastT = performance.now(), demoT = 0, fps = 60, lowQ = false;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  fps += ((1 / Math.max(dt, 0.001)) - fps) * 0.05;
  if (!lowQ && fps < 38 && now > 8000) { lowQ = true; renderer.setPixelRatio(1); layout(); }
  const ease = 1 - Math.exp(-dt * (drag ? 18 : 6));
  tilt.x += (tilt.tx - tilt.x) * ease; tilt.y += (tilt.ty - tilt.y) * ease;
  if (!$('title').hidden && !SHOT) { demoT += dt; tilt.x = Math.sin(demoT * 0.7) * 0.4; tilt.y = Math.cos(demoT * 0.5) * 0.35; }
  gravityVec(gTmp); world.gravity.set(gTmp.x, gTmp.y, gTmp.z);
  if (liquid) { // buoyancy + drag from the liquid depth under each object
    upw.copy(gTmp).negate();
    objs.forEach((o, idx) => {
      const p = o.body.position, d = liquid.depthOf(idx), r = o.t.r;
      const sub = clamp((d - (p.z - r)) / (2 * r), 0, 1);
      if (sub > 0.3 && o.sub <= 0.3 && o.body.velocity.length() > 4) { bump('splashes'); award('splash'); snd.splash(clamp(p.x / (W / 2), -1, 1), Math.min(1, o.body.velocity.length() / 25)); }
      o.sub = sub;
      if (sub > 0) {
        const f = o.t.m * Math.min(o.t.b * sub, 4);
        const a = f / o.t.m * dt; o.body.velocity.x += upw.x * a; o.body.velocity.y += upw.y * a; o.body.velocity.z += upw.z * a; // forces get cleared each physics substep, so push the velocity instead
        const k = Math.exp(-dt * sub * (o.t.m < 0.1 ? 3 : 2.2)), ka = Math.exp(-dt * sub * 3);
        o.body.velocity.scale(k, o.body.velocity); o.body.angularVelocity.scale(ka, o.body.angularVelocity);
      }
    });
  }
  holdGrab(dt);
  world.step(1 / 180, dt, 10);
  for (const o of objs) {
    const b = o.body, v = b.velocity, sp = v.length(); if (sp > 70) v.scale(70 / sp, v);
    const p = b.position;
    if (Math.abs(p.x) > W / 2 + 0.5 || Math.abs(p.y) > H / 2 + 0.5 || p.z < -0.5 || p.z > DEPTH + 0.5) { p.set(rnd(-1, 1), rnd(-1, 1), Math.min(1, DEPTH / 2)); v.set(0, 0, 0); }
    o.mesh.position.copy(p); o.mesh.quaternion.copy(b.quaternion);
  }
  if (liquid) liquid.step(dt, gTmp, objs);
  if (glitter && glitter.kind !== 'off') { const G = gTmp.length() || 1; const push = { x: (sens.shake.x || 0) * 60, y: (sens.shake.y || 0) * 60 }; if (liquid) { push.x += liquid.kickV.x * 0.05; push.y += liquid.kickV.y * 0.05; } glitter.step(dt, now / 1000, W, H, Math.min(DEPTH, S.liqAmt * 1.15), gTmp, G, push, objs); }
  parallax(dt);
  checkSettle(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------- boot ----------
layout();
makeDieMats();
syncContents();
if (S.liquid) setLiquid(true);
buildPresets($('homePresets'));
$('pipN').textContent = S.pips;
syncGlitter();
addEventListener('resize', layout);
if (screen.orientation) screen.orientation.addEventListener('change', () => setTimeout(layout, 100));
if (SHOT) {
  $('title').hidden = true; document.body.classList.remove('intro'); const st = document.createElement('style'); st.textContent = 'body>*:not(canvas){display:none!important}'; document.head.appendChild(st);
}
window.RATTLE = { world, objs, layout, roll, S, syncContents, makeDieMats, paintFloor, tilt, setLiquid, applyPreset, PRESETS, get liquid() { return liquid; }, start };
requestAnimationFrame(t => { lastT = t; frame(t); });
