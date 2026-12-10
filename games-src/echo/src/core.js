// Shared tech for the v0.8 Echo games: wave-pulse point renderer, settings store, audio helpers.
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial,
  AdditiveBlending, Vector3, Vector4, CanvasTexture, LinearFilter, Color,
} from 'three';
import { buildAtlas } from './skins.js';

export const $ = (s) => document.querySelector(s);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const store = {
  get(k, d) { try { const v = localStorage.getItem('echo.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('echo.' + k, JSON.stringify(v)); } catch {} },
};
export const S = { vol: store.get('vol', 0.8), sens: store.get('sens', 1), calm: store.get('calm', false), dev: store.get('dev', false), dens: store.get('dens', 1), psize: store.get('psize', 1), skin: store.get('skin', 0) };

// ---------- renderer ----------
export const NP = 16;
export const canvas = $('#gl');
export const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
export let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.setClearColor(0x000000, 1);
export const scene = new Scene();
export const camera = new PerspectiveCamera(75, 1, 0.05, 120);
const mats = [];
let pointScale = 10;

// Each pulse: uP = origin xyz + start time; uQ = max range, strength, wave speed, fade rate;
// uC = colour; uD = cone direction xyz + cos(half angle) (-2 = all directions).
const VERT = `
attribute vec3 color; attribute float aSeed;
uniform float uTime; uniform float uScale; uniform float uBase;
uniform vec4 uP[${NP}]; uniform vec4 uQ[${NP}]; uniform vec3 uC[${NP}]; uniform vec4 uD[${NP}];
varying vec3 vCol; varying float vB;
void main(){
  vec4 wp = modelMatrix*vec4(position,1.);
  vec4 mv = viewMatrix*wp;
  vec3 col = color*uBase; float tot = uBase; float fr = 0.;
  for(int i=0;i<${NP};i++){
    vec3 dv = wp.xyz - uP[i].xyz;
    float d = length(dv);
    if(d > uQ[i].x) continue;
    if(uD[i].w > -1.5 && dot(dv, uD[i].xyz) < uD[i].w*d) continue;
    float age = uTime - uP[i].w - d/uQ[i].z;
    if(age < 0.) continue;
    float fall = pow(1. - d/uQ[i].x, .6);
    float glow = uQ[i].y*fall*exp(-age*uQ[i].w);
    float front = uQ[i].y*fall*exp(-age*10.);
    col += mix(color, uC[i], .5)*glow + uC[i]*front*1.3;
    tot += glow + front; fr += front;
  }
  float fog = exp(-max(-mv.z-6.,0.)*.03);
  vCol = col*fog; vB = tot*fog;
  gl_PointSize = clamp(uScale*(.75+aSeed*.6)/max(-mv.z,.1)*(1.+fr*.7), 1., uScale*.25);
  gl_Position = projectionMatrix*mv;
}`;
const FRAG = `
uniform sampler2D uAtlas; uniform vec2 uCell;
varying vec3 vCol; varying float vB;
void main(){
  if(vB < .004) discard;
  vec2 pc = gl_PointCoord;
  vec2 uv = (vec2(uCell.x, 3.0 - uCell.y) + vec2(pc.x, 1.0 - pc.y)) / vec2(8.0, 4.0);
  float a = texture2D(uAtlas, uv).a;
  if(a < .04) discard;
  gl_FragColor = vec4(vCol*a, a);
}`;
const atlasTex = new CanvasTexture(buildAtlas()); atlasTex.minFilter = LinearFilter; atlasTex.generateMipmaps = false;
export const atlasU = { value: atlasTex }, cellU = { value: { x: 0, y: 0 } };
export const U = {
  uTime: { value: 0 }, uScale: { value: 10 }, uAtlas: atlasU, uCell: cellU,
  uP: { value: Array.from({ length: NP }, () => new Vector4(0, -999, 0, -99)) },
  uQ: { value: Array.from({ length: NP }, () => new Vector4(0.001, 0, 10, 1)) },
  uC: { value: Array.from({ length: NP }, () => new Vector3(1, 1, 1)) },
  uD: { value: Array.from({ length: NP }, () => new Vector4(0, 0, -1, -2)) },
};
export function makeMat(base = 0) {
  const u = Object.assign({}, U, { uBase: { value: base } });
  const m = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending });
  mats.push(m); return m;
}
export function dropMat(m) { const i = mats.indexOf(m); if (i >= 0) mats.splice(i, 1); m.dispose(); }
// pts: flat xyz array, cols: flat rgb array (or one [r,g,b])
export function makePoints(pts, cols, base = 0) {
  const n = pts.length / 3, g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pts instanceof Float32Array ? pts : new Float32Array(pts), 3));
  let c = cols;
  if (cols.length === 3 && n > 1) { c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(cols, i * 3); }
  g.setAttribute('color', new BufferAttribute(c instanceof Float32Array ? c : new Float32Array(c), 3));
  const sd = new Float32Array(n); for (let i = 0; i < n; i++) sd[i] = Math.random();
  g.setAttribute('aSeed', new BufferAttribute(sd, 1));
  const p = new Points(g, makeMat(base)); p.frustumCulled = false; scene.add(p); return p;
}
export function killPoints(p) { scene.remove(p); p.geometry.dispose(); dropMat(p.material); }

let slot = 0;
export function pulse(x, y, z, { range = 10, str = 1, speed = 40, fade = 1.2, col = [0.5, 0.9, 1], dir = null, cone = 0.5 } = {}) {
  const i = slot; slot = (slot + 1) % NP;
  U.uP.value[i].set(x, y, z, U.uTime.value);
  U.uQ.value[i].set(range, str * (S.calm ? 0.7 : 1), speed, fade);
  U.uC.value[i].set(col[0], col[1], col[2]);
  if (dir) U.uD.value[i].set(dir[0], dir[1], dir[2], cone); else U.uD.value[i].set(0, 0, -1, -2);
  return i;
}
// How bright pulses currently make a world point (CPU mirror of the shader, for game logic).
export function litAt(x, y, z) {
  let b = 0; const t = U.uTime.value;
  for (let i = 0; i < NP; i++) {
    const P = U.uP.value[i], Q = U.uQ.value[i], D = U.uD.value[i];
    const dx = x - P.x, dy = y - P.y, dz = z - P.z, d = Math.hypot(dx, dy, dz);
    if (d > Q.x) continue;
    if (D.w > -1.5 && dx * D.x + dy * D.y + dz * D.z < D.w * d) continue;
    const age = t - P.w - d / Q.z; if (age < 0) continue;
    b += Q.y * Math.pow(1 - d / Q.x, 0.6) * Math.exp(-age * Q.w);
  }
  return b;
}
export function resetPulses() { for (let i = 0; i < NP; i++) { U.uP.value[i].set(0, -999, 0, -99); U.uQ.value[i].set(0.001, 0, 10, 1); } }

export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 92 : 75;
  camera.updateProjectionMatrix();
  pointScale = h * pixelRatio * 0.05 * S.psize / Math.pow(S.dens, 0.25);
  U.uScale.value = pointScale;
}
window.addEventListener('resize', resize);
resize();
export function setSkin(i) { cellU.value = { x: i % 8, y: Math.floor(i / 8) }; }

// ---------- audio ----------
export const A = { ctx: null, master: null, verb: null };
export function initAudio() {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const AC = new (window.AudioContext || window.webkitAudioContext)();
    A.ctx = AC;
    A.master = AC.createGain(); A.master.gain.value = S.vol; A.master.connect(AC.destination);
    const cv = AC.createConvolver();
    const len = Math.floor(AC.sampleRate * 2.6), b = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    cv.buffer = b;
    A.verb = AC.createGain(); A.verb.gain.value = 0.5; A.verb.connect(cv); cv.connect(A.master);
  } catch { A.ctx = null; }
}
export function setVol(v) { S.vol = v; if (A.master) A.master.gain.value = v; }
export function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
export function out(node, wet = 0.6) { node.connect(A.master); const w = A.ctx.createGain(); w.gain.value = wet; node.connect(w); w.connect(A.verb); }
export function panner(x, y, z) {
  const p = A.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 1.2; p.maxDistance = 80;
  setPos(p, x, y, z); return p;
}
export function setPos(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
export function setListener(x, y, z, fx, fy, fz) {
  const L = A.ctx && A.ctx.listener; if (!L) return;
  if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(x, y, z); L.setOrientation(fx, fy, fz, 0, 1, 0); }
}
let noiseBuf = null;
export function noise(sec) {
  const AC = A.ctx;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const st = s.start.bind(s); s.start = (t = AC.currentTime) => { st(t, Math.random() * 1.5); s.stop(t + sec); };
  return s;
}
export function tone(freq, { type = 'sine', at = 0.004, vol = 0.2, dur = 0.3, to = 0, wet = 0.6, pan = null } = {}) {
  if (!A.ctx) return; const AC = A.ctx, t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, at, vol, dur); o.connect(g);
  if (pan) { g.connect(pan); out(pan, wet); } else out(g, wet);
  o.start(t); o.stop(t + at + dur + 0.05);
}
export function hiss(sec, { f = 1200, q = 0.8, vol = 0.1, type = 'bandpass', to = 0, wet = 0.5, at = 0.01 } = {}) {
  if (!A.ctx) return; const AC = A.ctx, t = AC.currentTime, n = noise(sec + 0.1), fl = AC.createBiquadFilter(), g = AC.createGain();
  fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + sec); fl.Q.value = q;
  env(g, t, at, vol, sec); n.connect(fl); fl.connect(g); out(g, wet); n.start(t);
}
