// Prototype 2: RICOCHET. You stand in a pitch-black room with a handful of sound balls. Every bounce rings
// and lights the room around it. Hidden glass crystals hum softly; hit them to shatter them. Clear the room with few balls.
import { Vector3 } from 'three';
import { $, clamp, rng, store, S, scene, camera, renderer, U, makePoints, killPoints, pulse, litAt, resetPulses, initAudio, tone, hiss, panner, setListener, A } from './core.js';

const RW = 11, RD = 11, RH = 7; // half width, half depth, height
let boxes = [], world = null, crystals = [], ball = null, balls = 8, room = 1, found = 0, state = 'title', yaw = 0, pitch = 0.05, T = 0;
const P = new Vector3(0, 1.6, 9);

function surf(pts, cols, x0, y0, z0, ax, ay, az, bx, by, bz, la, lb, col, sp, R) {
  const na = Math.max(1, Math.round(la / sp)), nb = Math.max(1, Math.round(lb / sp));
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
    const u = (i + R()) / na * la, v = (j + R()) / nb * lb;
    pts.push(x0 + ax * u + bx * v, y0 + ay * u + by * v, z0 + az * u + bz * v); cols.push(...col);
  }
}
function boxPts(pts, cols, b, col, sp, R) {
  const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, w = x1 - x0, h = y1 - y0, d = z1 - z0;
  surf(pts, cols, x0, y1, z0, 1, 0, 0, 0, 0, 1, w, d, col, sp, R);
  surf(pts, cols, x0, y0, z0, 1, 0, 0, 0, 1, 0, w, h, col, sp, R);
  surf(pts, cols, x0, y0, z1, 1, 0, 0, 0, 1, 0, w, h, col, sp, R);
  surf(pts, cols, x0, y0, z0, 0, 0, 1, 0, 1, 0, d, h, col, sp, R);
  surf(pts, cols, x1, y0, z0, 0, 0, 1, 0, 1, 0, d, h, col, sp, R);
}
function buildRoom() {
  if (world) killPoints(world); for (const c of crystals) { killPoints(c.obj); if (c.osc) c.osc.stop(); } crystals = [];
  resetPulses();
  const R = rng(room * 7717 + 3);
  boxes = [];
  const n = 5 + Math.min(room, 6);
  for (let i = 0; i < n; i++) {
    const w = 1 + R() * 3, d = 1 + R() * 3, h = 0.8 + R() * (R() < 0.3 ? 5 : 2.2);
    const x = (R() * 2 - 1) * (RW - w - 1), z = (R() * 2 - 1) * (RD - d - 1) - 2;
    if (Math.abs(x) < 2.5 && z + d > 5) continue;
    boxes.push({ min: [x - w / 2, 0, z - d / 2], max: [x + w / 2, h, z + d / 2] });
  }
  const pts = [], cols = [], sp = 0.42 / Math.sqrt(S.dens);
  surf(pts, cols, -RW, 0, -RD, 1, 0, 0, 0, 0, 1, RW * 2, RD * 2, [0.4, 0.55, 0.7], sp, R); // floor
  surf(pts, cols, -RW, RH, -RD, 1, 0, 0, 0, 0, 1, RW * 2, RD * 2, [0.3, 0.38, 0.55], sp * 1.3, R); // ceiling
  surf(pts, cols, -RW, 0, -RD, 1, 0, 0, 0, 1, 0, RW * 2, RH, [0.45, 0.55, 0.75], sp, R);
  surf(pts, cols, -RW, 0, RD, 1, 0, 0, 0, 1, 0, RW * 2, RH, [0.45, 0.55, 0.75], sp, R);
  surf(pts, cols, -RW, 0, -RD, 0, 0, 1, 0, 1, 0, RD * 2, RH, [0.45, 0.55, 0.75], sp, R);
  surf(pts, cols, RW, 0, -RD, 0, 0, 1, 0, 1, 0, RD * 2, RH, [0.45, 0.55, 0.75], sp, R);
  for (const b of boxes) boxPts(pts, cols, b, [0.85, 0.75, 0.65], sp, R);
  world = makePoints(new Float32Array(pts), new Float32Array(cols));
  // crystals: on top of boxes, behind boxes, in corners
  for (let i = 0; i < 4 + Math.min(room, 3); i++) {
    let x, y, z;
    if (boxes.length && R() < 0.4) { const b = boxes[Math.floor(R() * boxes.length)]; x = (b.min[0] + b.max[0]) / 2; z = (b.min[2] + b.max[2]) / 2; y = b.max[1] + 0.35; }
    else { for (let k = 0; k < 30; k++) { x = (R() * 2 - 1) * (RW - 1); z = (R() * 2 - 1) * (RD - 1) - 1; y = 0.35; if (!inBox(x, y, z, 0.4) && z < 5) break; } }
    const p = []; for (let j = 0; j < 40; j++) { const a = Math.random() * 6.28, h = Math.random(); p.push(Math.cos(a) * 0.22 * (1 - h), (h - 0.5) * 0.7, Math.sin(a) * 0.22 * (1 - h)); }
    const obj = makePoints(new Float32Array(p), [1, 0.85, 0.35]); obj.position.set(x, y, z);
    crystals.push({ x, y, z, obj, lit: 0 });
  }
  if (A.ctx) for (const c of crystals) hum(c);
  balls = 8; found = 0; ball = null;
}
function hum(c) {
  const AC = A.ctx, o = AC.createOscillator(), g = AC.createGain(), pn = panner(c.x, c.y, c.z);
  o.frequency.value = 520 + crystals.indexOf(c) * 65; g.gain.value = 0.025;
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.3 + Math.random() * 0.4; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(g.gain); lfo.start();
  o.connect(g); g.connect(pn); pn.connect(A.master); o.start(); c.osc = { stop() { o.stop(); lfo.stop(); } };
}
function inBox(x, y, z, r) { for (const b of boxes) if (x > b.min[0] - r && x < b.max[0] + r && y > b.min[1] - r && y < b.max[1] + r && z > b.min[2] - r && z < b.max[2] + r) return b; return null; }

// ---------- input ----------
const keys = {}; const cv = $('#gl'); const ptrs = new Map();
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'Space') { e.preventDefault(); if (state === 'play') throwBall(); else if (!e.repeat) start(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
cv.addEventListener('pointerdown', (e) => { if (state !== 'play') return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false }); });
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 10) p.moved = true;
  yaw -= dx * 0.005 * S.sens; pitch = clamp(pitch - dy * 0.005 * S.sens, -1.2, 1.2);
});
function endP(e) { const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); if (!p.moved && performance.now() - p.t < 350) throwBall(); }
cv.addEventListener('pointerup', endP); cv.addEventListener('pointercancel', endP);

function aim() { return new Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); }
function throwBall() {
  if (ball || balls <= 0) return;
  balls--;
  const d = aim();
  const p = []; for (let i = 0; i < 14; i++) p.push((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15);
  const obj = makePoints(new Float32Array(p), [0.7, 1, 1], 1.4);
  ball = { p: P.clone().addScaledVector(d, 0.5), v: d.multiplyScalar(15), obj, life: 0, trail: 0 };
  hiss(0.2, { f: 2500, vol: 0.06, type: 'highpass', wet: 0.3 });
}
function bounce(v) {
  const sp = Math.abs(v); if (sp < 0.8) return;
  pulse(ball.p.x, ball.p.y, ball.p.z, { range: 3 + sp * 0.75, str: Math.min(1.6, 0.25 + sp * 0.1), speed: 22, fade: 1.1, col: [0.55, 0.95, 1] });
  if (A.ctx) { const pn = panner(ball.p.x, ball.p.y, ball.p.z); tone(700 + Math.random() * 200, { to: 300, vol: Math.min(0.3, sp * 0.025), dur: 0.15, type: 'triangle', pan: pn, wet: 1 }); }
}
function stepBall(dt) {
  const b = ball, r = 0.12; b.life += dt;
  const sub = 4;
  for (let k = 0; k < sub; k++) {
    const h = dt / sub;
    b.v.y -= 9.8 * h; b.p.addScaledVector(b.v, h);
    if (b.p.y < r) { b.p.y = r; bounce(b.v.y); b.v.y = -b.v.y * 0.72; b.v.x *= 0.92; b.v.z *= 0.92; }
    if (b.p.y > RH - r) { b.p.y = RH - r; bounce(b.v.y); b.v.y = -b.v.y * 0.72; }
    if (b.p.x < -RW + r) { b.p.x = -RW + r; bounce(b.v.x); b.v.x = -b.v.x * 0.75; }
    if (b.p.x > RW - r) { b.p.x = RW - r; bounce(b.v.x); b.v.x = -b.v.x * 0.75; }
    if (b.p.z < -RD + r) { b.p.z = -RD + r; bounce(b.v.z); b.v.z = -b.v.z * 0.75; }
    if (b.p.z > RD - r) { b.p.z = RD - r; bounce(b.v.z); b.v.z = -b.v.z * 0.75; }
    const bx = inBox(b.p.x, b.p.y, b.p.z, r);
    if (bx) {
      const pen = [b.p.x - (bx.min[0] - r), bx.max[0] + r - b.p.x, b.p.y - (bx.min[1] - r), bx.max[1] + r - b.p.y, b.p.z - (bx.min[2] - r), bx.max[2] + r - b.p.z];
      let m = 0; for (let i = 1; i < 6; i++) if (pen[i] < pen[m]) m = i;
      const ax = m >> 1, sg = m & 1 ? 1 : -1, key = ['x', 'y', 'z'][ax];
      b.p[key] += sg * pen[m]; bounce(b.v[key]); b.v[key] = -b.v[key] * (ax === 1 ? 0.72 : 0.75);
    }
    for (const c of crystals) if (!c.gone && b.p.distanceTo(new Vector3(c.x, c.y, c.z)) < 0.55) shatter(c);
  }
  b.trail -= dt; if (b.trail <= 0) { b.trail = 0.12; pulse(b.p.x, b.p.y, b.p.z, { range: 2.2, str: 0.35, speed: 30, fade: 2.5, col: [0.5, 0.8, 1] }); }
  b.obj.position.copy(b.p);
  if (b.life > 7 || (b.v.length() < 0.4 && b.p.y < 0.2)) { killPoints(b.obj); ball = null; if (balls <= 0 && found < crystals.length) setTimeout(() => end(false), 800); }
}
function shatter(c) {
  c.gone = true; c.obj.visible = false; found++; if (c.osc) c.osc.stop();
  pulse(c.x, c.y, c.z, { range: 16, str: 1.8, speed: 20, fade: 0.6, col: [1, 0.82, 0.4] });
  for (let i = 0; i < 4; i++) setTimeout(() => tone(1400 + i * 330 + Math.random() * 200, { vol: 0.1, dur: 0.5, wet: 1.2 }), i * 40);
  if (found >= crystals.length) setTimeout(() => end(true), 1200);
}
function end(win) {
  state = 'over';
  const stars = win ? (balls >= 3 ? 3 : balls >= 1 ? 2 : 1) : 0;
  $('#ovT').textContent = win ? 'ROOM CLEAR' : 'OUT OF BALLS';
  $('#ovP').textContent = win ? `Room ${room} · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${balls} balls left` : `Room ${room} · found ${found} of ${crystals.length}`;
  if (win) room++;
  $('#go').textContent = win ? 'Next room' : 'Try again'; $('#ov').classList.remove('off');
}
function start() { initAudio(); buildRoom(); state = 'play'; yaw = 0; pitch = 0.05; $('#ov').classList.add('off'); cv.focus(); }
$('#go').addEventListener('click', start);
$('#ovP').textContent = 'A black room. Drag to look around (or arrow keys). Tap (or Space) to throw a sound ball: every bounce lights the room. Glass crystals hum somewhere in the dark. Shatter them all before you run out of balls.';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; U.uTime.value = T;
  if (state === 'play') {
    if (keys.ArrowLeft || keys.KeyA) yaw += dt * 1.6; if (keys.ArrowRight || keys.KeyD) yaw -= dt * 1.6;
    if (keys.ArrowUp || keys.KeyW) pitch = clamp(pitch + dt * 1.2, -1.2, 1.2); if (keys.ArrowDown || keys.KeyS) pitch = clamp(pitch - dt * 1.2, -1.2, 1.2);
    if (ball) stepBall(dt);
  } else if (state === 'title') { yaw += dt * 0.15; if (!world) buildRoom(); if (Math.random() < dt * 1.2) pulse((Math.random() * 2 - 1) * 8, 0.2, (Math.random() * 2 - 1) * 8, { range: 9, str: 1, speed: 20, fade: 1 }); }
  for (const c of crystals) {
    const b = litAt(c.x, c.y, c.z); c.lit = Math.max(c.lit - dt * 0.5, b > 0.1 ? Math.min(1.6, b * 1.5) : 0);
    c.obj.material.uniforms.uBase.value = c.lit; c.obj.rotation.y += dt;
  }
  camera.position.copy(P); const d = aim(); camera.lookAt(P.x + d.x, P.y + d.y, P.z + d.z);
  if (A.ctx) setListener(P.x, P.y, P.z, d.x, d.y, d.z);
  $('#hud').textContent = state === 'play' ? `Room ${room}   ·   crystals ${found}/${crystals.length}   ·   balls ${'●'.repeat(balls)}` : '';
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.RicDebug = { start, throwBall, get state() { return state; }, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, get crystals() { return crystals; } };
