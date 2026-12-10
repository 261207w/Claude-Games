import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as CANNON from 'cannon-es';

const VERSION = '0.1.0';
const $ = id => document.getElementById(id);
const DEV = /[?&]dev\b/.test(location.search);
const SHOT = (location.search.match(/[?&]shot=(\w+)/) || [])[1] || '';

// ---------- settings ----------
const COLORS = [
  { id: 'ivory', body: '#f4efe3', pip: '#1d2230', one: '#d8402b' },
  { id: 'coral', body: '#ff7a59', pip: '#fff7ee', one: '#fff7ee' },
  { id: 'ink', body: '#1f2433', pip: '#f4efe3', one: '#ff7a59' },
  { id: 'mint', body: '#9fe3c6', pip: '#14352b', one: '#14352b' },
];
const FLOORS = [
  { id: 'night', base: '#1a2236', line: '#26314c', wall: '#33405e' },
  { id: 'moss', base: '#1f3a2e', line: '#2a4c3d', wall: '#2f5544' },
  { id: 'sand', base: '#c9b48f', line: '#bba37b', wall: '#a8916b' },
];
const GRAVS = [{ id: 'Moon', g: 160 }, { id: 'Normal', g: 380 }, { id: 'Heavy', g: 700 }];
const S = Object.assign({ count: 2, color: 'ivory', floor: 'night', grav: 'Normal', sound: true, total: true },
  (() => { try { return JSON.parse(localStorage.getItem('rattle.settings')) || {}; } catch (e) { return {}; } })());
const saveS = () => { try { localStorage.setItem('rattle.settings', JSON.stringify(S)); } catch (e) {} };

// ---------- telemetry (anonymous, Claude artifact db only) ----------
const TL = (() => {
  const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), t0 = Date.now();
  const d = { rolls: 0, flicks: 0, shakes: 0, settles: 0, tiltKeys: 0, drags: 0, motion: 'off', motionEvents: 0, totals: {}, faces: [0, 0, 0, 0, 0, 0], settings: 0 };
  const inp = { touch: 0, mouse: 0, pen: 0, key: 0 };
  let started = false, sent = 0, dbp = null;
  const getDb = () => dbp || (dbp = (window.claude && claude.use ? claude.use('db') : Promise.resolve(null)).catch(() => null));
  const sec = () => Math.round((Date.now() - t0) / 1000);
  return {
    d, begin() { started = true; }, input(k) { inp[k] = (inp[k] || 0) + 1; },
    async send(final) {
      if (!started || sec() < 5 || Date.now() - sent < 3000) return; sent = Date.now();
      try {
        const db = await getDb(); if (!db) return;
        await db.collection(DEV ? 'sessions-dev' : 'sessions').doc(id).set({
          ver: VERSION, at: Date.now(), secs: sec(), final: !!final, ...d, inp,
          dice: S.count, color: S.color, floor: S.floor, grav: S.grav, sound: S.sound,
          w: innerWidth, h: innerHeight, coarse: matchMedia('(pointer: coarse)').matches, framed: window.top !== window });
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
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfff4e6, 0x30384f, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.radius = 4;
scene.add(sun, sun.target);

const DEPTH = 2.6, SHORT = 5.6; // in die widths
let W = 5.6, H = 10, aspect = 1;

// floor + walls
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMat); floor.receiveShadow = true; scene.add(floor);
const walls = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wallMat); m.receiveShadow = true; scene.add(m); return m; });
const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
scene.add(rim);

function paintFloor() {
  const f = FLOORS.find(x => x.id === S.floor) || FLOORS[0];
  if (floorMat.map) floorMat.map.dispose();
  const px = 64; // px per die
  floorMat.map = canvasTex(Math.round(W * px), Math.round(H * px), (g, w, h) => {
    g.fillStyle = f.base; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), a = img.data; // rubber grain
    for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 14; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
    g.putImageData(img, 0, 0);
    g.fillStyle = f.line; // tiny dot grid
    for (let y = px / 2; y < h; y += px / 2) for (let x = px / 2; x < w; x += px / 2) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
  });
  floorMat.needsUpdate = true;
  wallMat.color.set(f.wall);
  document.body.style.background = f.base;
}

// ---------- dice ----------
const FACE_VAL = [3, 4, 1, 6, 2, 5]; // +x,-x,+y,-y,+z,-z (opposites sum to 7)
const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => new THREE.Vector3(...v));
const PIPS = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]],
  5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.27, .25], [.73, .25], [.27, .5], [.73, .5], [.27, .75], [.73, .75]] };
const dieGeo = new RoundedBoxGeometry(1, 1, 1, 4, 0.13);
let dieMats = [];
function makeDieMats() {
  const c = COLORS.find(x => x.id === S.color) || COLORS[0];
  dieMats.forEach(m => { m.map.dispose(); m.bumpMap.dispose(); m.dispose(); });
  dieMats = FACE_VAL.map(v => {
    const pts = PIPS[v], R = 256, pr = v === 1 ? 30 : 22;
    const map = canvasTex(R, R, (g) => {
      g.fillStyle = c.body; g.fillRect(0, 0, R, R);
      for (const [x, y] of pts) {
        const gr = g.createRadialGradient(x * R - 4, y * R - 5, 1, x * R, y * R, pr);
        const col = v === 1 ? c.one : c.pip;
        gr.addColorStop(0, col); gr.addColorStop(0.75, col); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
        g.fillStyle = gr; g.beginPath(); g.arc(x * R, y * R, pr, 0, 7); g.fill();
      }
    });
    const bump = canvasTex(R, R, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, R, R);
      for (const [x, y] of pts) { const gr = g.createRadialGradient(x * R, y * R, 0, x * R, y * R, pr + 2); gr.addColorStop(0, '#000'); gr.addColorStop(0.8, '#222'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.beginPath(); g.arc(x * R, y * R, pr + 2, 0, 7); g.fill(); }
    });
    bump.colorSpace = THREE.NoColorSpace;
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.5, roughness: c.id === 'ink' ? 0.35 : 0.42, metalness: 0 });
  });
  dice.forEach(d => d.mesh.material = dieMats);
}

// ---------- physics ----------
const world = new CANNON.World();
world.gravity.set(0, 0, -380);
world.solver.iterations = 14;
world.allowSleep = false;
const mDie = new CANNON.Material('die'), mWall = new CANNON.Material('wall'), mFloor = new CANNON.Material('floor');
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mWall, { friction: 0.2, restitution: 0.42 }));
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mFloor, { friction: 0.35, restitution: 0.3 }));
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mDie, { friction: 0.2, restitution: 0.45 }));
const planes = {};
for (const [k, n, m] of [['floor', [0, 0, 1], mFloor], ['ceil', [0, 0, -1], mWall], ['left', [1, 0, 0], mWall], ['right', [-1, 0, 0], mWall], ['bottom', [0, 1, 0], mWall], ['top', [0, -1, 0], mWall]]) {
  const b = new CANNON.Body({ mass: 0, material: m, shape: new CANNON.Plane() });
  b.quaternion.setFromVectors(new CANNON.Vec3(0, 0, 1), new CANNON.Vec3(...n));
  b.kind = k === 'floor' ? 'floor' : 'wall';
  world.addBody(b); planes[k] = b;
}
const dice = [];
const lastHit = new WeakMap();
function addDie(i) {
  const body = new CANNON.Body({ mass: 1, material: mDie, shape: new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)), linearDamping: 0.04, angularDamping: 0.06 });
  body.kind = 'die';
  const cols = Math.max(1, Math.floor(W / 1.6));
  body.position.set(-W / 2 + 1 + (i % cols) * 1.6 + Math.random() * 0.2, -0.8 + Math.floor(i / cols) * 1.6, 0.6 + i * 0.1);
  body.quaternion.setFromEuler(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  body.addEventListener('collide', e => {
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (v < 1.2) return;
    const other = e.body === body ? e.target : e.body, now = performance.now();
    if (now - (lastHit.get(body) || 0) < 35) return; lastHit.set(body, now);
    clack(other.kind || 'wall', v);
  });
  world.addBody(body);
  const mesh = new THREE.Mesh(dieGeo, dieMats); mesh.castShadow = true; scene.add(mesh);
  dice.push({ body, mesh });
}
function setCount(n) {
  while (dice.length > n) { const d = dice.pop(); world.removeBody(d.body); scene.remove(d.mesh); }
  while (dice.length < n) addDie(dice.length);
}

// ---------- layout ----------
function layout() {
  const w = innerWidth, h = innerHeight; aspect = w / h;
  if (aspect >= 1) { H = SHORT; W = SHORT * aspect; } else { W = SHORT; H = SHORT / aspect; }
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  const half = THREE.MathUtils.degToRad(camera.fov / 2);
  camera.position.set(0, 0, DEPTH + (H / 2) / Math.tan(half));
  camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  planes.ceil.position.set(0, 0, DEPTH); planes.left.position.set(-W / 2, 0, 0); planes.right.position.set(W / 2, 0, 0);
  planes.bottom.position.set(0, -H / 2, 0); planes.top.position.set(0, H / 2, 0);
  floor.scale.set(W, H, 1);
  const wd = [[0, -H / 2, W, Math.PI / 2, 0], [0, H / 2, W, -Math.PI / 2, 0], [-W / 2, 0, H, 0, Math.PI / 2], [W / 2, 0, H, 0, -Math.PI / 2]];
  walls.forEach((m, i) => { const [x, y, len, rx, ry] = wd[i]; m.position.set(x, y, DEPTH / 2); m.rotation.set(rx, ry, 0, 'XYZ'); m.scale.set(ry ? DEPTH : len, ry ? len : DEPTH, 1); });
  rim.scale.set(W, H, DEPTH); rim.position.set(0, 0, DEPTH / 2);
  sun.position.set(-W * 0.25, H * 0.35, 14); sun.target.position.set(0, 0, 0);
  const sc = sun.shadow.camera, m = Math.max(W, H) * 0.75; sc.left = -m; sc.right = m; sc.top = m; sc.bottom = -m; sc.near = 1; sc.far = 30; sc.updateProjectionMatrix();
  for (const d of dice) { // keep dice inside after a resize
    const p = d.body.position;
    p.x = THREE.MathUtils.clamp(p.x, -W / 2 + 0.6, W / 2 - 0.6); p.y = THREE.MathUtils.clamp(p.y, -H / 2 + 0.6, H / 2 - 0.6); p.z = THREE.MathUtils.clamp(p.z, 0.6, DEPTH - 0.6);
  }
  paintFloor();
}

// ---------- gravity: sensors or manual tilt ----------
const tilt = { x: 0, y: 0, tx: 0, ty: 0, held: false };
const sens = { on: false, g: new THREE.Vector3(0, 0, -1), a: new THREE.Vector3(), last: 0, events: 0 };
function screenAngle() { return (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0); }
function toScreen(x, y, z, out) { // device frame -> screen frame
  const a = THREE.MathUtils.degToRad(screenAngle()), c = Math.cos(a), s = Math.sin(a);
  return out.set(x * c - y * s, x * s + y * c, z);
}
function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  const b = THREE.MathUtils.degToRad(e.beta), g = THREE.MathUtils.degToRad(e.gamma);
  toScreen(Math.cos(b) * Math.sin(g), -Math.sin(b), -Math.cos(b) * Math.cos(g), sens.g);
  sens.last = performance.now(); sens.events++; TL.d.motionEvents++;
}
let shakeCool = 0;
function onMotion(e) {
  const a = e.acceleration;
  if (!a || a.x == null) return;
  const v = toScreen(a.x, a.y, a.z, new THREE.Vector3());
  sens.a.lerp(v, 0.6);
  if (v.length() > 15 && performance.now() > shakeCool) { TL.d.shakes++; shakeCool = performance.now() + 600; }
}
let motionState = 'off'; // off | asking | on | denied | unavailable | nodata
function setMotion(st) { motionState = st; TL.d.motion = st; updateMotUI(); }
async function enableMotion() {
  const DOE = window.DeviceOrientationEvent, DME = window.DeviceMotionEvent;
  if (!DOE) { setMotion('unavailable'); return; }
  setMotion('asking');
  try {
    if (typeof DOE.requestPermission === 'function') {
      const r = await DOE.requestPermission();
      if (r !== 'granted') { setMotion('denied'); return; }
      if (DME && typeof DME.requestPermission === 'function') { try { await DME.requestPermission(); } catch (e) {} }
    }
  } catch (e) { setMotion('denied'); return; }
  addEventListener('deviceorientation', onOrient); addEventListener('devicemotion', onMotion);
  sens.on = true; setMotion('on');
  setTimeout(() => { if (sens.events === 0) { sens.on = false; setMotion('nodata'); } }, 1500);
}
function gravityVec(out) {
  const G = (GRAVS.find(x => x.id === S.grav) || GRAVS[1]).g;
  if (sens.on && sens.events > 0) {
    out.copy(sens.g).multiplyScalar(G).addScaledVector(sens.a, -G / 9.81);
    out.x += tilt.x * G * 0.8; out.y += tilt.y * G * 0.8;
    return out;
  }
  const max = 1.0; // ~57 degrees
  const gx = Math.sin(tilt.x * max), gy = Math.sin(tilt.y * max), gz = -Math.sqrt(Math.max(0, 1 - gx * gx - gy * gy));
  return out.set(gx, gy, gz).multiplyScalar(G);
}

// ---------- input: drag to tilt, flick to throw, keys ----------
let drag = null;
canvas.addEventListener('pointerdown', e => {
  e.preventDefault(); canvas.focus({ preventScroll: true }); audioInit();
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, hist: [[e.clientX, e.clientY, performance.now()]] };
  canvas.setPointerCapture(e.pointerId); TL.d.drags++; hideHint();
});
canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const k = 2.2 / Math.min(innerWidth, innerHeight);
  tilt.tx = THREE.MathUtils.clamp((e.clientX - drag.x0) * k, -1, 1);
  tilt.ty = THREE.MathUtils.clamp(-(e.clientY - drag.y0) * k, -1, 1);
  drag.hist.push([e.clientX, e.clientY, performance.now()]); if (drag.hist.length > 6) drag.hist.shift();
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const h = drag.hist, a = h[0], b = h[h.length - 1], dt = (b[2] - a[2]) / 1000;
  if (dt > 0 && performance.now() - b[2] < 80) {
    const vx = (b[0] - a[0]) / dt, vy = -(b[1] - a[1]) / dt, sp = Math.hypot(vx, vy);
    if (sp > 900) { // flick
      const k = Math.min(sp, 4000) / Math.min(innerWidth, innerHeight) * 1.6;
      for (const d of dice) { d.body.velocity.x += vx / sp * k * (0.8 + Math.random() * 0.4); d.body.velocity.y += vy / sp * k * (0.8 + Math.random() * 0.4); d.body.velocity.z += 3; spin(d.body, 14); }
      TL.d.flicks++; armSettle();
    }
  }
  drag = null; tilt.tx = 0; tilt.ty = 0;
}
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

const keys = new Set();
const KEYMAP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1], A: [-1, 0], D: [1, 0], W: [0, 1], S: [0, -1] };
function keyTilt() { let x = 0, y = 0; keys.forEach(k => { const m = KEYMAP[k]; if (m) { x += m[0]; y += m[1]; } }); if (!drag) { tilt.tx = THREE.MathUtils.clamp(x, -1, 1) * 0.85; tilt.ty = THREE.MathUtils.clamp(y, -1, 1) * 0.85; } }
addEventListener('keydown', e => {
  audioInit();
  if (e.key === 'Escape') { if (!$('changes').hidden) closeChanges(); else if (!$('settings').hidden) closeSettings(); else if ($('title').hidden) openSettings(); return; }
  if (!$('changes').hidden || !$('settings').hidden) return;
  if (!$('title').hidden) { if ((e.key === ' ' || e.key === 'Enter') && !(document.activeElement && document.activeElement.matches('button,a'))) { e.preventDefault(); start(); } return; }
  const onBtn = document.activeElement && document.activeElement.matches('button,a');
  if (KEYMAP[e.key]) { e.preventDefault(); if (!keys.has(e.key)) TL.d.tiltKeys++; keys.add(e.key); keyTilt(); hideHint(); return; }
  if ((e.key === ' ' && !onBtn) || e.key === 'r' || e.key === 'R') { e.preventDefault(); if (!e.repeat) roll(); }
});
addEventListener('keyup', e => { if (keys.delete(e.key)) keyTilt(); });
addEventListener('blur', () => { keys.clear(); keyTilt(); });

function spin(b, s) { b.angularVelocity.set((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2); }
function roll() {
  audioInit(); hideHint();
  const gv = gravityVec(new THREE.Vector3()).normalize();
  for (const d of dice) {
    const b = d.body;
    b.velocity.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22, 0);
    b.velocity.x -= gv.x * 14; b.velocity.y -= gv.y * 14; b.velocity.z += -gv.z * 14;
    spin(b, 22);
  }
  TL.d.rolls++; armSettle();
}

// ---------- settle + total ----------
let settleArmed = false, calmT = 0;
function armSettle() { settleArmed = true; calmT = 0; $('total').classList.remove('on'); }
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function topFace(d, up) {
  const q = d.body.quaternion; tmpQ.set(q.x, q.y, q.z, q.w);
  let best = -2, val = 1;
  FACE_N.forEach((n, i) => { const dot = tmpV.copy(n).applyQuaternion(tmpQ).dot(up); if (dot > best) { best = dot; val = FACE_VAL[i]; } });
  return val;
}
function checkSettle(dt) {
  let maxV = 0;
  for (const d of dice) maxV = Math.max(maxV, d.body.velocity.length(), d.body.angularVelocity.length() * 0.5);
  if (maxV > 3) settleArmed = true;
  if (!settleArmed) return;
  if (maxV < 0.15) calmT += dt; else calmT = 0;
  if (calmT > 0.35) {
    settleArmed = false;
    const up = gravityVec(new THREE.Vector3()).normalize().negate();
    const vals = dice.map(d => topFace(d, up));
    const sum = vals.reduce((a, b) => a + b, 0);
    TL.d.settles++; TL.d.totals[sum] = (TL.d.totals[sum] || 0) + 1; vals.forEach(v => TL.d.faces[v - 1]++);
    if (S.total && $('title').hidden) { $('totN').textContent = sum; $('totF').textContent = vals.length > 1 ? vals.join(' + ') : 'one die'; $('total').classList.add('on'); }
  }
}

// ---------- sound (WebAudio, no files) ----------
let gestured = false; addEventListener('pointerdown', () => gestured = true, true);
let ac = null, noiseBuf = null, master = null;
function audioInit() {
  if (ac || !S.sound) { if (ac && ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
  } catch (e) { ac = null; }
}
let voices = 0;
function clack(kind, v) {
  if (navigator.vibrate && gestured && v > 14) { try { navigator.vibrate(6); } catch (e) {} }
  if (!ac || !S.sound || voices > 10) return;
  const t = ac.currentTime, amp = Math.min(1, Math.pow(v / 26, 1.3)) * 0.9;
  const P = kind === 'die' ? [3200, 9, 0.035, 2600] : kind === 'floor' ? [900, 3, 0.07, 0] : [1700, 5, 0.06, 3900];
  const src = ac.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.9 + Math.random() * 0.3;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = P[0] * (0.9 + Math.random() * 0.2); bp.Q.value = P[1];
  const g = ac.createGain(); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0008, t + P[2]);
  src.connect(bp); bp.connect(g); g.connect(master); src.start(t); src.stop(t + P[2] + 0.02);
  voices++; src.onended = () => voices--;
  if (P[3]) { // tiny ring for die-die and glass
    const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = P[3] * (0.95 + Math.random() * 0.1);
    og.gain.setValueAtTime(amp * (kind === 'die' ? 0.12 : 0.05), t); og.gain.exponentialRampToValueAtTime(0.0005, t + (kind === 'die' ? 0.05 : 0.14));
    o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.16);
  }
}

// ---------- UI ----------
let hintT = 0;
function toast(msg, ms = 3500) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => el.classList.remove('on'), ms); }
function hideHint() { if (performance.now() > hintShownAt + 1200) $('toast').classList.remove('on'); }
let hintShownAt = -1e9;
function seg(el, items, cur, onPick) {
  el.innerHTML = '';
  for (const it of items) {
    const b = document.createElement('button');
    if (it.swatch) { b.className = 'sw'; b.style.background = it.swatch; b.setAttribute('aria-label', it.label); }
    else b.textContent = it.label;
    b.setAttribute('aria-pressed', String(it.value === cur));
    b.onclick = () => { onPick(it.value); TL.d.settings++; saveS(); buildSettings(); };
    el.appendChild(b);
  }
}
function buildSettings() {
  seg($('sCount'), [1, 2, 3, 4, 5, 6].map(n => ({ label: String(n), value: n })), S.count, v => { S.count = v; setCount(v); });
  seg($('sColor'), COLORS.map(c => ({ swatch: c.body, label: c.id, value: c.id })), S.color, v => { S.color = v; makeDieMats(); });
  seg($('sFloor'), FLOORS.map(f => ({ swatch: f.base, label: f.id, value: f.id })), S.floor, v => { S.floor = v; paintFloor(); });
  seg($('sGrav'), GRAVS.map(g => ({ label: g.id, value: g.id })), S.grav, v => { S.grav = v; });
  seg($('sSound'), [{ label: 'On', value: true }, { label: 'Off', value: false }], S.sound, v => { S.sound = v; if (v) audioInit(); });
  seg($('sTotal'), [{ label: 'On', value: true }, { label: 'Off', value: false }], S.total, v => { S.total = v; if (!v) $('total').classList.remove('on'); });
  updateMotUI();
}
const MOT_NOTE = {
  off: 'Tilt and shake your phone to move the dice. Needs a tap to switch on.',
  asking: 'Asking for permission…',
  on: 'On. Tilt or shake to move the dice.',
  denied: 'Permission was refused. On iPhone, close and reopen the page, then tap Turn on again.',
  unavailable: 'This device has no tilt sensor. Drag, flick or use the arrow keys instead.',
  nodata: 'No sensor data here. Inside the Claude app preview, motion is blocked, so it only works on the live website. Drag, flick or use the arrow keys instead.',
};
function updateMotUI() {
  const b = $('motBtn'); if (!b) return;
  b.textContent = motionState === 'on' ? 'On' : motionState === 'asking' ? '…' : 'Turn on';
  b.disabled = motionState === 'on' || motionState === 'asking';
  $('motNote').textContent = MOT_NOTE[motionState] || '';
}
$('motBtn').onclick = () => enableMotion();
function openSettings() { buildSettings(); $('settings').hidden = false; $('setClose').focus(); }
function closeSettings() { $('settings').hidden = true; canvas.focus({ preventScroll: true }); }
$('setBtn').onclick = openSettings; $('setClose').onclick = closeSettings;
$('settings').addEventListener('pointerdown', e => { if (e.target === $('settings')) closeSettings(); });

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
function openChanges() { chReturn = document.activeElement; $('clog').innerHTML = mdToHtml(window.RATTLE_CHANGELOG || ''); $('changes').hidden = false; $('chClose').focus(); }
function closeChanges() { $('changes').hidden = true; if (chReturn && chReturn.focus) chReturn.focus(); }
$('verT').onclick = openChanges; $('verS').onclick = openChanges; $('chClose').onclick = closeChanges;
$('verT').firstElementChild.textContent = 'v' + VERSION; $('verS').firstElementChild.textContent = 'v' + VERSION;
$('roll').onclick = () => roll();

const coarse = matchMedia('(pointer: coarse)').matches;
function start() {
  audioInit(); TL.begin();
  $('title').hidden = true; document.body.classList.remove('intro'); canvas.focus({ preventScroll: true });
  const canAsk = window.DeviceOrientationEvent && (coarse || typeof DeviceOrientationEvent.requestPermission === 'function');
  if (canAsk) enableMotion().then(() => {
    setTimeout(() => {
      if (motionState === 'on') toast('Tilt or shake your phone. Tap Roll to throw.');
      else if (motionState === 'nodata' && coarse) toast('Tilt is blocked in this preview (works on the live site). Drag to tilt, flick to throw.', 5000);
      else toast('Drag to tilt, flick to throw, or tap Roll.');
      hintShownAt = performance.now();
    }, 1600);
  });
  else { toast(coarse ? 'Drag to tilt, flick to throw, or tap Roll.' : 'Drag or use arrow keys to tilt. Flick to throw. Space to roll.', 5000); hintShownAt = performance.now(); }
  setTimeout(roll, 150);
}
$('start').onclick = start;

// ---------- loop ----------
const gTmp = new THREE.Vector3();
let lastT = performance.now(), demoT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const ease = 1 - Math.exp(-dt * (drag ? 18 : 6));
  tilt.x += (tilt.tx - tilt.x) * ease; tilt.y += (tilt.ty - tilt.y) * ease;
  if (!$('title').hidden && !SHOT) { demoT += dt; tilt.x = Math.sin(demoT * 0.7) * 0.35; tilt.y = Math.cos(demoT * 0.5) * 0.3; }
  if (sens.on) sens.a.multiplyScalar(Math.exp(-dt * 10));
  gravityVec(gTmp); world.gravity.set(gTmp.x, gTmp.y, gTmp.z);
  world.step(1 / 180, dt, 10);
  for (const d of dice) { // safety: clamp speed and keep inside
    const b = d.body, v = b.velocity, sp = v.length(); if (sp > 70) v.scale(70 / sp, v);
    const p = b.position;
    if (Math.abs(p.x) > W / 2 || Math.abs(p.y) > H / 2 || p.z < 0 || p.z > DEPTH) { p.set(0, 0, 1); v.set(0, 0, 0); }
    d.mesh.position.copy(p); d.mesh.quaternion.copy(b.quaternion);
  }
  checkSettle(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------- boot ----------
layout();
makeDieMats();
setCount(S.count);
addEventListener('resize', layout);
if (screen.orientation) screen.orientation.addEventListener('change', () => setTimeout(layout, 100));
if (SHOT) { // for cover/banner renders
  $('title').hidden = true; document.querySelectorAll('.hud,#glass,#toast').forEach(e => e.style.display = 'none');
  window.RATTLE = { world, dice, layout, roll, S, setCount, makeDieMats, paintFloor, tilt };
}
requestAnimationFrame(t => { lastT = t; frame(t); });
