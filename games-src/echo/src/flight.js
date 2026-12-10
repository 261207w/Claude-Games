// Prototype 1: NIGHT FLIGHT. You are a bat flying blind down an endless cave. Wingbeats show the walls
// right around you; a click throws a cone of sound ahead and the cave answers, far walls a beat later.
// Between clicks you fly from memory. Moths only show when your click hits them, and eating one gives a click back.
import { $, clamp, rng, store, S, scene, camera, renderer, U, makePoints, killPoints, pulse, litAt, resetPulses, initAudio, tone, hiss, panner, setListener, A } from './core.js';

const cx = (s) => 4.2 * Math.sin(s * 0.029) + 2.4 * Math.sin(s * 0.071 + 1.3);
const cy = (s) => 2.6 * Math.sin(s * 0.041 + 2.1) + 1.1 * Math.sin(s * 0.113);
const rad = (s) => 4.6 + 1.6 * Math.sin(s * 0.047 + 0.5) + 0.9 * Math.sin(s * 0.13);
const CH = 40; // chunk length
let seed = 1, chunks = new Map(), obst = [], moths = [];
let s = 0, px = 0, py = 0, vx = 0, vy = 0, speed = 13, state = 'title', charges = 3, rech = 0, wingT = 0, eaten = 0, best = store.get('flightBest', 0);
let dead = 0;

function genChunk(k) {
  const R = rng(seed * 7919 + k * 104729);
  const pts = [], cols = [];
  const s0 = k * CH, dens = S.dens;
  const wall = [0.42, 0.58, 0.74];
  for (let ss = s0; ss < s0 + CH; ss += 0.55 / Math.sqrt(dens)) {
    const r = rad(ss), c0 = cx(ss), c1 = cy(ss);
    const n = Math.round((Math.PI * 2 * r) / (0.6 / Math.sqrt(dens)));
    for (let i = 0; i < n; i++) {
      const a = (i + R()) / n * Math.PI * 2;
      const rr = r * (1 + 0.07 * Math.sin(a * 5 + ss * 0.7) + 0.05 * (R() - 0.5));
      pts.push(c0 + Math.cos(a) * rr, c1 + Math.sin(a) * rr, -(ss + R() * 0.3));
      cols.push(...wall);
    }
  }
  const list = [];
  if (k > 0) {
    const d0 = s0;
    const gap = Math.max(5, 13 - d0 / 140);
    for (let ss = s0 + R() * gap; ss < s0 + CH; ss += gap * (0.7 + R() * 0.6)) {
      const roll = R();
      const r = rad(ss), c0 = cx(ss), c1 = cy(ss);
      if (d0 > 350 && roll < 0.12 && ss - s0 > 8) { // membrane wall with one hole
        const ha = R() * 6.283, hr = r * (0.2 + R() * 0.4), hx = c0 + Math.cos(ha) * hr, hy = c1 + Math.sin(ha) * hr, hole = 1.5;
        const o = { t: 'gate', s: ss, hx, hy, hole };
        for (let i = 0; i < 900 * dens; i++) {
          const a = R() * 6.283, q = Math.sqrt(R()) * r;
          const x = c0 + Math.cos(a) * q, y = c1 + Math.sin(a) * q;
          if (Math.hypot(x - hx, y - hy) < hole) continue;
          pts.push(x, y, -ss); cols.push(1, 0.38, 0.48);
        }
        list.push(o); ss += 6;
      } else if (d0 > 160 && roll < 0.35) { // pillar across the cave
        const a = R() * 6.283, off = (R() - 0.5) * r * 0.9;
        const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
        const L = Math.sqrt(Math.max(0.1, r * r - off * off));
        const ax = c0 + nx * off - dx * L, ay = c1 + ny * off - dy * L, bx = c0 + nx * off + dx * L, by = c1 + ny * off + dy * L;
        const o = { t: 'seg', s: ss, ax, ay, az: -ss, bx, by, bz: -ss, r0: 0.5, r1: 0.5 };
        segPts(o, pts, cols, [1, 0.62, 0.5], R, dens); list.push(o);
      } else { // stalactite / stalagmite spike from the wall
        const a = R() * 6.283, len = r * (0.45 + R() * 0.45), base = 0.7 + R() * 0.5;
        const wx = c0 + Math.cos(a) * r, wy = c1 + Math.sin(a) * r, tx = c0 + Math.cos(a) * (r - len), ty = c1 + Math.sin(a) * (r - len);
        const o = { t: 'seg', s: ss, ax: wx, ay: wy, az: -ss, bx: tx, by: ty, bz: -ss, r0: base, r1: 0.04 };
        segPts(o, pts, cols, [1, 0.62, 0.5], R, dens); list.push(o);
      }
    }
    // moth trails
    for (let ss = s0 + 6 + R() * 10; ss < s0 + CH - 4; ss += 14 + R() * 12) {
      const a = R() * 6.283, q = R() * rad(ss) * 0.6;
      for (let j = 0; j < 3; j++) {
        const s2 = ss + j * 2.2, x = cx(s2) + Math.cos(a + j * 0.3) * q, y = cy(s2) + Math.sin(a + j * 0.3) * q;
        moths.push(makeMoth(x, y, s2));
      }
    }
  }
  obst.push(...list);
  const p = makePoints(new Float32Array(pts), new Float32Array(cols));
  chunks.set(k, { p, list });
}
function segPts(o, pts, cols, col, R, dens) {
  const n = Math.round(Math.hypot(o.bx - o.ax, o.by - o.ay) * 26 * dens * (o.r0 + 0.3));
  for (let i = 0; i < n; i++) {
    const u = R(), r = o.r0 + (o.r1 - o.r0) * u, a = R() * 6.283;
    const x = o.ax + (o.bx - o.ax) * u, y = o.ay + (o.by - o.ay) * u;
    // circle around the axis, axis lies in the x/y plane: spread in z and the in-plane normal
    const dx = o.bx - o.ax, dy = o.by - o.ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    pts.push(x + nx * Math.cos(a) * r, y + ny * Math.cos(a) * r, o.az + Math.sin(a) * r);
    cols.push(...col);
  }
}
function makeMoth(x, y, ms) {
  const p = []; for (let i = 0; i < 6; i++) p.push((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.3);
  const obj = makePoints(new Float32Array(p), [1, 0.85, 0.35]);
  obj.position.set(x, y, -ms);
  return { x, y, s: ms, obj, ph: Math.random() * 6, lit: 0 };
}
function dropChunk(k) {
  const c = chunks.get(k); if (!c) return;
  killPoints(c.p); chunks.delete(k);
  obst = obst.filter((o) => !c.list.includes(o));
}
function resetWorld() {
  for (const k of [...chunks.keys()]) dropChunk(k);
  for (const m of moths) killPoints(m.obj); moths = []; obst = [];
  resetPulses();
}

// ---------- input ----------
const keys = {};
let stick = { x: 0, y: 0 }, drag = null;
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'Space') { e.preventDefault(); if (state === 'play') click(); else if (!e.repeat) start(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const cv = $('#gl');
const ptrs = new Map();
cv.addEventListener('pointerdown', (e) => {
  if (state !== 'play') return;
  ptrs.set(e.pointerId, { x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false });
  if (!drag) drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 12) p.moved = true;
  if (drag && drag.id === e.pointerId) {
    const k = 70 / S.sens;
    stick.x = clamp((e.clientX - drag.x0) / k, -1, 1); stick.y = clamp(-(e.clientY - drag.y0) / k, -1, 1);
  }
});
function endP(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (!p.moved && performance.now() - p.t < 350) click();
  if (drag && drag.id === e.pointerId) { drag = null; stick.x = 0; stick.y = 0; }
}
cv.addEventListener('pointerup', endP); cv.addEventListener('pointercancel', endP);

// ---------- actions ----------
function fwd() { const v = camera.getWorldDirection(new (camera.position.constructor)()); return [v.x, v.y, v.z]; }
function click() {
  if (state !== 'play') return;
  if (charges < 1) { tone(180, { vol: 0.05, dur: 0.08, type: 'square', wet: 0.1 }); return; }
  charges -= 1;
  pulse(px, py, -s, { range: 60, str: 1.35, speed: 75, fade: 0.95, col: [0.55, 0.95, 1], dir: fwd(), cone: 0.72 });
  tone(3400, { to: 2100, vol: 0.16, dur: 0.06, wet: 1.2 });
  setTimeout(() => tone(3000, { to: 1900, vol: 0.05, dur: 0.05, wet: 1.5 }), 260);
}
function wingbeat() {
  pulse(px, py, -s, { range: 6.5, str: 0.55, speed: 30, fade: 3.2, col: [0.4, 0.7, 1] });
  hiss(0.12, { f: 500, vol: 0.05, wet: 0.2 });
}
function crash() {
  state = 'dead'; dead = 0.0001;
  pulse(px, py, -s, { range: 18, str: 2.5, speed: 25, fade: 0.7, col: [1, 0.25, 0.3] });
  hiss(0.6, { f: 300, vol: 0.4, type: 'lowpass', wet: 0.8 }); tone(120, { to: 40, vol: 0.3, dur: 0.6, type: 'triangle' });
  const sc = score(); if (sc > best) { best = sc; store.set('flightBest', best); }
  setTimeout(() => over(sc), 900);
}
const score = () => Math.floor(s) + eaten * 25;

function start() {
  initAudio(); resetWorld();
  seed = (Math.random() * 1e9) | 0;
  s = 0; px = cx(0); py = cy(0); vx = vy = 0; speed = 13; charges = 3; rech = 0; eaten = 0; wingT = 0;
  state = 'play'; $('#ov').classList.add('off'); cv.focus();
}
function over(sc) {
  $('#ovT').textContent = 'CRASHED'; $('#ovP').textContent = `${Math.floor(s)} m flown · ${eaten} moths · score ${sc} · best ${best}`;
  $('#go').textContent = 'Fly again'; $('#ov').classList.remove('off');
}
$('#go').addEventListener('click', start);
$('#ovP').textContent = 'You are a bat in a black cave. Drag to steer (or arrow keys). Tap (or Space) to click: the cave answers ahead of you, far walls a beat later. Fly from memory between clicks. Moths only show when a click hits them, and each one gives a click back.';

// ---------- loop ----------
let last = performance.now(), T = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; U.uTime.value = T;
  if (state === 'play') step(dt);
  else if (state === 'dead') { dead += dt; }
  else idle(dt);
  // chunks around s
  const k0 = Math.floor(s / CH);
  for (let k = k0 - 1; k <= k0 + 3; k++) if (k >= 0 && !chunks.has(k)) genChunk(k);
  for (const k of [...chunks.keys()]) if (k < k0 - 1) dropChunk(k);
  for (let i = moths.length - 1; i >= 0; i--) if (moths[i].s < s - 10) { killPoints(moths[i].obj); moths.splice(i, 1); }
  for (const m of moths) {
    m.ph += dt * 9; m.obj.position.set(m.x + Math.sin(m.ph * 0.3) * 0.3, m.y + Math.sin(m.ph) * 0.12, -m.s);
    m.obj.material.uniforms.uBase.value = m.lit;
    m.lit = Math.max(m.lit - dt * 0.6, 0);
    const b = litAt(m.x, m.y, -m.s); if (b > 0.15) m.lit = Math.min(1.6, Math.max(m.lit, b * 1.4));
  }
  // camera
  const la = 8;
  const ox = px - cx(s), oy = py - cy(s);
  camera.position.set(px, py, -s);
  camera.up.set(Math.sin(-vx * 0.03), 1, 0);
  camera.lookAt(cx(s + la) + ox * 0.8, cy(s + la) + oy * 0.8, -(s + la));
  if (A.ctx) { const f = fwd(); setListener(px, py, -s, f[0], f[1], f[2]); }
  $('#hud').textContent = state === 'title' ? '' : `${Math.floor(s)} m   ·   moths ${eaten}   ·   clicks ${'●'.repeat(Math.floor(charges))}${'○'.repeat(3 - Math.floor(charges))}`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function step(dt) {
  let ix = stick.x, iy = stick.y;
  if (keys.ArrowLeft || keys.KeyA) ix = -1; if (keys.ArrowRight || keys.KeyD) ix = 1;
  if (keys.ArrowUp || keys.KeyW) iy = 1; if (keys.ArrowDown || keys.KeyS) iy = -1;
  const lat = 7;
  vx += (ix * lat - vx) * Math.min(1, dt * 6); vy += (iy * lat - vy) * Math.min(1, dt * 6);
  const ds = speed * dt; s += ds;
  // follow the path's drift so you are not dragged into walls by curves you cannot see
  px += vx * dt + (cx(s) - cx(s - ds)) * 0.85; py += vy * dt + (cy(s) - cy(s - ds)) * 0.85;
  speed = Math.min(32, 13 + s * 0.02);
  wingT -= dt; if (wingT <= 0) { wingT = 0.5; wingbeat(); }
  if (charges < 3) { rech += dt; if (rech > 1.6) { rech = 0; charges += 1; } }
  // collisions
  const dc = Math.hypot(px - cx(s), py - cy(s));
  if (dc > rad(s) * 0.9 - 0.25) return crash();
  for (const o of obst) {
    if (Math.abs(o.s - s) > 2) continue;
    if (o.t === 'gate') { if (o.s <= s && o.s > s - ds - 0.01 && Math.hypot(px - o.hx, py - o.hy) > o.hole - 0.3) return crash(); continue; }
    const dx = o.bx - o.ax, dy = o.by - o.ay, L2 = dx * dx + dy * dy;
    const u = clamp(((px - o.ax) * dx + (py - o.ay) * dy) / L2, 0, 1);
    const qx = o.ax + dx * u, qy = o.ay + dy * u, d = Math.hypot(px - qx, py - qy, -s - o.az);
    if (d < o.r0 + (o.r1 - o.r0) * u + 0.22) return crash();
  }
  for (const m of moths) {
    if (m.eaten) continue;
    if (Math.abs(m.s - s) < 1 && Math.hypot(px - m.x, py - m.y) < 1.1) {
      m.eaten = true; m.obj.visible = false; eaten++; charges = Math.min(3, charges + 1);
      tone(1320 + (eaten % 5) * 165, { vol: 0.12, dur: 0.25, wet: 0.8 });
    }
  }
}
function idle(dt) {
  s += 8 * dt; px = cx(s); py = cy(s);
  wingT -= dt; if (wingT <= 0) { wingT = 0.9; pulse(px, py, -s, { range: 50, str: 1.1, speed: 60, fade: 1, col: [0.55, 0.95, 1], dir: fwd(), cone: 0.7 }); }
}
requestAnimationFrame(frame);
window.FlightDebug = { get s() { return s; }, get state() { return state; }, start, click, crash, set stick(v) { stick = v; } };
