// Echo: see by sound. Single-page three.js game for the Claude Games hub.
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial,
  AdditiveBlending, Vector3, Vector4, Color, CanvasTexture, LinearFilter, DynamicDrawUsage,
} from 'three';
import { SKINS, buildAtlas, drawPreview, COLS } from './skins.js';

const VERSION = '0.7.1';
const PROTO = !!window.ECHO_PROTO; // prototype page: lets you pick mode A or B
const DEBUG = /[?&]debug/.test(location.search);

// ---------- modes ----------
// hunt  = prototype A (tension: Listeners, silent crystals)
// calm  = prototype B (resonance: humming crystals, memory glow, no enemies)
// echo  = the combined game
const MODES = {
  hunt: { listeners: true, hum: false, memory: false, ping: false, steps: false, xray: false, music: false },
  calm: { listeners: false, hum: true, memory: true, ping: false, steps: false, xray: true, music: true },
  echo: { listeners: true, hum: true, memory: false, ping: false, steps: true, walkSight: true, xray: true, music: true, tones: false, env: true },
};
let MODE = 'echo';
let M = MODES.echo;

// ---------- settings ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('echo.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('echo.' + k, JSON.stringify(v)); } catch {} },
};
const S = { vol: store.get('vol', 0.8), sens: store.get('sens', 1), calm: store.get('calm', false), touchUI: store.get('touchUI', false), dev: store.get('dev', false), dens: store.get('dens', 1), psize: store.get('psize', 1) };

// ---------- helpers ----------
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- renderer ----------
const canvas = $('#gl');
const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.setClearColor(0x000000, 1);
const scene = new Scene();
const camera = new PerspectiveCamera(72, 1, 0.05, 80);
camera.rotation.order = 'YXZ';

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 88 : 70;
  camera.updateProjectionMatrix();
  pointScale = h * pixelRatio * 0.044 * S.psize / Math.pow(S.dens, 0.25);
  for (const m of mats) m.uniforms.uScale.value = pointScale;
}
let pointScale = 30;
const mats = [];

// ---------- world ----------
const TS = 2;      // tile size (m)
const WH = 2.6;    // wall height
const NP = 16;     // pulse slots: 0-3 footsteps, 4-15 calls, bells, drips, echoes, listeners
let W = 0, H = 0, grid = null;
const solid = (x, y) => x < 0 || y < 0 || x >= W || y >= H || grid[y * W + x] === 1;
const walkable = (x, y) => !solid(x, y) && grid[y * W + x] !== 2; // 2 = chasm, 3 = water

function makeMaze(cw, ch, R, braid, rooms) {
  W = cw * 2 + 1; H = ch * 2 + 1;
  grid = new Uint8Array(W * H).fill(1);
  const seen = new Uint8Array(cw * ch);
  const stack = [[0, 0]]; seen[0] = 1; grid[W + 1] = 0;
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const n = D.filter(([dx, dy]) => { const a = x + dx, b = y + dy; return a >= 0 && b >= 0 && a < cw && b < ch && !seen[b * cw + a]; });
    if (!n.length) { stack.pop(); continue; }
    const [dx, dy] = n[Math.floor(R() * n.length)];
    const a = x + dx, b = y + dy; seen[b * cw + a] = 1;
    grid[(2 * y + 1 + dy) * W + 2 * x + 1 + dx] = 0; grid[(2 * b + 1) * W + 2 * a + 1] = 0;
    stack.push([a, b]);
  }
  // braid: open extra walls so there are loops to escape through
  for (let i = 0; i < braid; i++) {
    const x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2));
    if (grid[y * W + x] && ((x % 2 === 0 && y % 2 === 1) || (x % 2 === 1 && y % 2 === 0))) grid[y * W + x] = 0;
  }
  // rooms with a pillar: these look great when pulsed
  for (let i = 0; i < rooms; i++) {
    const rx = 1 + 2 * Math.floor(R() * (cw - 2)), ry = 1 + 2 * Math.floor(R() * (ch - 2));
    for (let y = ry; y < ry + 3; y++) for (let x = rx; x < rx + 3; x++) grid[y * W + x] = 0;
    if (R() < 0.7) grid[(ry + 1) * W + rx + 1] = 1;
  }
}

// line of sight on the tile grid (world coords)
function los(ax, az, bx, bz) {
  let x = ax / TS, y = az / TS; const ex = bx / TS, ey = bz / TS;
  let ix = Math.floor(x), iy = Math.floor(y); const tx = Math.floor(ex), ty = Math.floor(ey);
  const dx = ex - x, dy = ey - y, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : 1e9, tdy = dy !== 0 ? Math.abs(1 / dy) : 1e9;
  let tmx = dx !== 0 ? (sx > 0 ? ix + 1 - x : x - ix) * tdx : 1e9;
  let tmy = dy !== 0 ? (sy > 0 ? iy + 1 - y : y - iy) * tdy : 1e9;
  let n = Math.abs(tx - ix) + Math.abs(ty - iy);
  while (n-- > 0) {
    if (tmx < tmy) { ix += sx; tmx += tdx; } else { iy += sy; tmy += tdy; }
    if (solid(ix, iy)) return false;
  }
  return true;
}

// ---------- point cloud ----------
const VERT = `
attribute vec3 color; attribute vec4 aHitA; attribute vec4 aHitB; attribute vec4 aHitC; attribute vec4 aHitD; attribute float aSeed; attribute float aMem;
uniform float uTime; uniform float uScale; uniform float uMem; uniform float uFlash;
uniform vec4 uP[${NP}]; uniform vec4 uQ[${NP}]; uniform vec3 uC[${NP}];
varying vec3 vCol; varying float vB;
void main(){
  vec4 mv = modelViewMatrix*vec4(position,1.);
  vec3 col = vec3(0.); float tot = 0.; float fr = 0.;
  for(int i=0;i<${NP};i++){
    float h = i<4 ? aHitA[i] : (i<8 ? aHitB[i-4] : (i<12 ? aHitC[i-8] : aHitD[i-12]));
    if(h<.5) continue;
    float d = distance(position, uP[i].xyz);
    if(d > uQ[i].x) continue;
    float age = uTime - uP[i].w - d/uQ[i].z;
    if(age < 0.) continue;
    float fall = pow(1. - d/uQ[i].x, .7);
    float glow = uQ[i].y*fall*exp(-age*uQ[i].w);
    float front = uQ[i].y*fall*exp(-age*9.)*uFlash;
    col += mix(color, uC[i], .55)*glow + uC[i]*front*1.4;
    tot += glow + front; fr += front;
  }
  float mem = aMem*uMem;
  col += color*mem; tot += mem;
  float fog = exp(-max(-mv.z-4.,0.)*.035);
  vCol = col*fog; vB = tot*fog;
  gl_PointSize = clamp(uScale*(.75+aSeed*.6)/max(-mv.z,.1)*(1.+fr*.8), 1., uScale*.22);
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

function pulseUniforms() {
  return {
    uTime: { value: 0 }, uScale: { value: pointScale }, uMem: { value: 0 }, uFlash: { value: 1 }, uAtlas: atlasU, uCell: cellU,
    uP: { value: Array.from({ length: NP }, () => new Vector4(0, -99, 0, -99)) },
    uQ: { value: Array.from({ length: NP }, () => new Vector4(0.001, 0, 10, 1)) },
    uC: { value: Array.from({ length: NP }, () => new Vector3(1, 1, 1)) },
  };
}
const atlasTex = new CanvasTexture(buildAtlas()); atlasTex.minFilter = LinearFilter; atlasTex.generateMipmaps = false;
const atlasU = { value: atlasTex }, cellU = { value: { x: 0, y: 0 } };
const sharedU = pulseUniforms();
function makeMat() {
  const m = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: sharedU,
    transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending,
  });
  mats.push(m);
  return m;
}
const worldMat = makeMat();

let world = null; // {geo, pts, pos, chk, hitA, hitB, mem, tileStart, tileEnd}
function buildPoints(R) {
  const P = [], C = [], K = [], SEED = [];
  const tileStart = new Int32Array(W * H), tileEnd = new Int32Array(W * H);
  const sq = Math.sqrt(S.dens), FG = Math.max(2, Math.round(3 * sq)), CEIL = Math.max(1, Math.round(2 * S.dens)), NA = Math.max(4, Math.round(7 * sq)), NH = Math.max(5, Math.round(9 * sq)), ED = Math.max(6, Math.round(10 * sq));
  const wallC = [0.62, 0.78, 0.9], floorC = [0.35, 0.42, 0.5], ceilC = [0.22, 0.26, 0.33];
  const add = (x, y, z, c, kx, kz, j = 0.08) => {
    P.push(x, y, z);
    const v = 1 - j + R() * j * 2; C.push(c[0] * v, c[1] * v, c[2] * v);
    K.push(kx, kz); SEED.push(R());
  };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const i = ty * W + tx; tileStart[i] = P.length / 3;
    if (!solid(tx, ty)) {
      const x0 = tx * TS, z0 = ty * TS, cx = x0 + TS / 2, cz = z0 + TS / 2;
      const kind = grid[i];
      if (kind === 2) {
        // chasm: no floor. A bright rim where it meets solid ground, and a few dots falling away below
        for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          if (!walkable(tx + dx, ty + dz)) continue;
          for (let a = 0; a < ED; a++) {
            const u = (a + 0.5) / ED; let x, z;
            if (dz !== 0) { x = x0 + u * TS; z = dz < 0 ? z0 : z0 + TS; } else { z = z0 + u * TS; x = dx < 0 ? x0 : x0 + TS; }
            add(x, 0, z, [1, 0.95, 0.85], x, z, 0.02);
            add(x, -0.5 - R() * 2.5, z, [0.25, 0.25, 0.32], x, z, 0.2);
          }
        }
      } else {
        // floor: jittered grid (water is bluer and denser)
        const fg = kind === 3 ? FG + 1 : FG, fc = kind === 3 ? [0.28, 0.5, 1] : floorC;
        for (let a = 0; a < fg; a++) for (let b = 0; b < fg; b++) {
          const x = x0 + (a + 0.2 + R() * 0.6) * TS / fg, z = z0 + (b + 0.2 + R() * 0.6) * TS / fg;
          add(x, kind === 3 ? 0.04 : 0, z, fc, x, z);
        }
      }
      for (let k = 0; k < CEIL; k++) { const x = x0 + R() * TS, z = z0 + R() * TS; add(x, WH, z, ceilC, x, z); }
      // walls facing this tile
      const faces = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      for (const [dx, dz] of faces) {
        if (!solid(tx + dx, ty + dz)) continue;
        const nA = NA, nH = NH;
        for (let a = 0; a < nA; a++) for (let h = 0; h < nH; h++) {
          const u = (a + 0.15 + R() * 0.7) / nA, y = (h + 0.15 + R() * 0.7) / nH * WH;
          let x, z;
          if (dz !== 0) { x = x0 + u * TS; z = dz < 0 ? z0 : z0 + TS; }
          else { z = z0 + u * TS; x = dx < 0 ? x0 : x0 + TS; }
          add(x, y, z, wallC, x - dx * 0.06, z - dz * 0.06);
        }
        // crisp base and top edge lines give the space structure
        for (let a = 0; a < ED; a++) {
          const u = (a + 0.5) / ED;
          for (const y of [0.02, WH - 0.02]) {
            let x, z;
            if (dz !== 0) { x = x0 + u * TS; z = dz < 0 ? z0 : z0 + TS; }
            else { z = z0 + u * TS; x = dx < 0 ? x0 : x0 + TS; }
            add(x, y, z, [0.75, 0.9, 1], x - dx * 0.06, z - dz * 0.06, 0.02);
          }
        }
      }
      void cx; void cz;
    }
    tileEnd[i] = P.length / 3;
  }
  const n = P.length / 3;
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  geo.setAttribute('aSeed', new BufferAttribute(new Float32Array(SEED), 1));
  const hitA = new BufferAttribute(new Float32Array(n * 4), 4);
  const hitB = new BufferAttribute(new Float32Array(n * 4), 4);
  const hitC = new BufferAttribute(new Float32Array(n * 4), 4);
  const hitD = new BufferAttribute(new Float32Array(n * 4), 4);
  const mem = new BufferAttribute(new Float32Array(n), 1);
  for (const a of [hitA, hitB, hitC, hitD]) a.setUsage(DynamicDrawUsage);
  geo.setAttribute('aHitA', hitA); geo.setAttribute('aHitB', hitB); geo.setAttribute('aHitC', hitC); geo.setAttribute('aHitD', hitD); geo.setAttribute('aMem', mem);
  geo.computeBoundingSphere();
  const pts = new Points(geo, worldMat);
  pts.frustumCulled = false;
  return { geo, pts, pos: geo.attributes.position.array, chk: new Float32Array(K), hitA, hitB, hitC, hitD, mem, tileStart, tileEnd, n, slotRange: new Array(NP).fill(null) };
}

// ---------- tones ----------
const TONES = [
  { name: 'Low', col: [0.74, 0.52, 1], hex: '#bd8cff', f: 0.55 },
  { name: 'Mid', col: [0.5, 0.9, 1], hex: '#7fe6ff', f: 1 },
  { name: 'High', col: [0.5, 1, 0.68], hex: '#7dffad', f: 1.8 },
];
let tone = 1;
function setTone(t) {
  if (!M.tones) t = 1;
  tone = (t + 3) % 3;
  const b = null; if (b) { b.style.setProperty('--tc', TONES[tone].hex); b.querySelector('span').textContent = TONES[tone].name; }
}

// ---------- pulses ----------
const pulses = []; // live pulses for entity reveal: {x,y,z,t0,r,speed,str,decay,col,slot}
let slotBig = 4;
function emitPulse(x, z, opts) {
  const { r, str, speed = 14, decay = 0.45, col = [0.5, 0.9, 1], kind = 'big', y = 1.4, tn = -1 } = opts;
  let slot;
  if (kind === 'step') { slot = stepFlip; stepFlip = (stepFlip + 1) % 4; }
  else { slot = slotBig; slotBig = slotBig >= NP - 1 ? 4 : slotBig + 1; }
  const t0 = now;
  sharedU.uP.value[slot].set(x, y, z, t0);
  sharedU.uQ.value[slot].set(r, str, speed, decay);
  sharedU.uC.value[slot].set(col[0], col[1], col[2]);
  // occlusion: which points this pulse can reach
  const hitAttr = [world.hitA, world.hitB, world.hitC, world.hitD][slot >> 2], arr = hitAttr.array, off = slot & 3;
  // only clear and re-upload the slice of points this slot touched (points are stored tile by tile)
  const prev = world.slotRange[slot];
  if (prev) { for (let i = prev[0] * 4 + off; i <= prev[1] * 4 + off; i += 4) arr[i] = 0; hitAttr.addUpdateRange(prev[0] * 4, (prev[1] - prev[0] + 1) * 4); }
  const tr = Math.ceil(r / TS) + 1, cx = Math.floor(x / TS), cz = Math.floor(z / TS);
  let lo = Infinity, hi = -1;
  const memArr = world.mem.array, setMem = M.memory && kind !== 'listener';
  for (let ty = Math.max(0, cz - tr); ty <= Math.min(H - 1, cz + tr); ty++)
    for (let tx = Math.max(0, cx - tr); tx <= Math.min(W - 1, cx + tr); tx++) {
      const ti = ty * W + tx; const s = world.tileStart[ti], e = world.tileEnd[ti];
      if (s === e) continue;
      for (let p = s; p < e; p++) {
        const kx = world.chk[p * 2], kz = world.chk[p * 2 + 1];
        const ddx = kx - x, ddz = kz - z;
        if (ddx * ddx + ddz * ddz > r * r) continue;
        if (los(x, z, kx, kz)) { arr[p * 4 + off] = 1; if (p < lo) lo = p; if (p > hi) hi = p; if (setMem) memArr[p] = 1; }
      }
    }
  world.slotRange[slot] = hi >= 0 ? [lo, hi] : null;
  if (hi >= 0) hitAttr.addUpdateRange(lo * 4, (hi - lo + 1) * 4);
  hitAttr.needsUpdate = true;
  if (setMem) world.mem.needsUpdate = true;
  const pu = { x, y, z, t0, r, speed, str, decay, col, kind, slot, tone: tn };
  pulses.push(pu);
  if (pulses.length > 16) pulses.shift();
  return pu;
}
let stepFlip = 0;

// brightness an entity at (x,z) gets from all player pulses right now
function litBy(x, z, through, tFade = 0.6, tn = -1) {
  let b = 0;
  for (const p of pulses) {
    if (p.kind === 'listener') continue;
    if (p.kind === 'step' && !M.walkSight) continue;
    if (M.tones && tn >= 0 && p.tone >= 0) {
      // tuned objects: their own tone reaches them through walls and lingers; other tones barely touch them
      const d = Math.hypot(x - p.x, z - p.z); if (d > p.r) continue;
      const age = now - p.t0 - d / p.speed; if (age < 0) continue;
      const clear = los(p.x, p.z, x, z);
      if (p.tone === tn && (clear || p.kind === 'big')) b += p.str * Math.pow(1 - d / p.r, 0.4) * Math.exp(-age * tFade * 0.6) * (clear ? 1.2 : 0.8);
      else if (clear) b += p.str * 0.3 * Math.pow(1 - d / p.r, 0.5) * Math.exp(-age * tFade * 1.5);
      continue;
    }
    const d = Math.hypot(x - p.x, z - p.z);
    if (d > p.r) continue;
    const age = now - p.t0 - d / p.speed;
    if (age < 0) continue;
    if (!through && !los(p.x, p.z, x, z)) continue;
    const xr = through && !los(p.x, p.z, x, z) ? 0.45 : 1;
    if (through && xr < 1 && p.kind !== 'big') continue;
    b += p.str * Math.pow(1 - d / p.r, 0.5) * Math.exp(-age * tFade) * xr;
  }
  return b;
}

// ---------- entity point shapes ----------
const ENT_VERT = `
attribute float aSeed; uniform float uTime; uniform float uScale; uniform float uB; uniform vec3 uCol; uniform float uWob;
varying vec3 vCol; varying float vB;
void main(){
  vec3 p = position;
  p.x += sin(uTime*3.+aSeed*40.)*uWob; p.z += cos(uTime*2.6+aSeed*31.)*uWob;
  p.y += sin(uTime*1.7+aSeed*17.)*uWob*.5;
  vec4 mv = modelViewMatrix*vec4(p,1.);
  vB = uB; vCol = uCol*uB;
  gl_PointSize = clamp(uScale*(.9+aSeed*.6)/max(-mv.z,.1), 1., 26.);
  gl_Position = projectionMatrix*mv;
}`;
function entity(points, col, wob = 0.02) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geo.setAttribute('aSeed', new BufferAttribute(new Float32Array(points.length / 3).map(Math.random), 1));
  const m = new ShaderMaterial({
    vertexShader: ENT_VERT, fragmentShader: FRAG,
    uniforms: { uTime: sharedU.uTime, uAtlas: atlasU, uCell: cellU, uScale: { value: pointScale }, uB: { value: 0 }, uCol: { value: new Color(...col) }, uWob: { value: wob } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  mats.push(m);
  const o = new Points(geo, m); o.frustumCulled = false;
  return o;
}
function crystalShape(R) {
  const p = [];
  for (let i = 0; i < 70; i++) {
    // points on an octahedron surface
    let a = R() * 2 - 1, b = R() * 2 - 1, c = R() * 2 - 1; const s = Math.abs(a) + Math.abs(b) + Math.abs(c) || 1;
    p.push(a / s * 0.22, c / s * 0.42, b / s * 0.22);
  }
  return p;
}
function listenerShape(R) {
  const p = [];
  for (let i = 0; i < 260; i++) {
    const t = R();
    if (t < 0.15) { // head
      const u = R() * Math.PI * 2, v = Math.acos(R() * 2 - 1), r = 0.2;
      p.push(Math.sin(v) * Math.cos(u) * r, 1.85 + Math.cos(v) * r * 1.2, Math.sin(v) * Math.sin(u) * r);
    } else if (t < 0.6) { // tall thin body
      const y = 0.3 + R() * 1.4, u = R() * Math.PI * 2, r = 0.12 + 0.1 * Math.sin((y - 0.3) / 1.4 * Math.PI);
      p.push(Math.cos(u) * r, y, Math.sin(u) * r);
    } else { // long arms and legs
      const side = R() < 0.5 ? -1 : 1, leg = R() < 0.45, s = R();
      if (leg) p.push(side * (0.08 + s * 0.12), 0.3 - s * 0.3, (R() - 0.5) * 0.05);
      else p.push(side * (0.15 + s * 0.35), 1.55 - s * 0.95, (R() - 0.5) * 0.08 + s * 0.15);
    }
  }
  return p;
}
function doorShape() {
  const p = [];
  for (let i = 0; i < 90; i++) {
    const t = i / 90;
    if (t < 0.36) p.push(-0.6, t / 0.36 * 2.1, 0);
    else if (t < 0.72) p.push(0.6, (t - 0.36) / 0.36 * 2.1, 0);
    else p.push(-0.6 + (t - 0.72) / 0.28 * 1.2, 2.1, 0);
  }
  for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * 0.55; p.push(Math.cos(a) * r, 0.02, Math.sin(a) * r); }
  return p;
}

// ---------- audio ----------
let AC = null, master = null, verbIn = null, musicBus = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = S.vol; master.connect(AC.destination);
    const verb = AC.createConvolver();
    const len = Math.floor(AC.sampleRate * 3), b = AC.createBuffer(2, len, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = b;
    verbIn = AC.createGain(); verbIn.gain.value = 0.55; verbIn.connect(verb); verb.connect(master);
    musicBus = AC.createGain(); musicBus.gain.value = 0.0; musicBus.connect(master); musicBus.connect(verbIn);
  } catch { AC = null; }
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function out(node, wet = 0.6) { node.connect(master); const w = AC.createGain(); w.gain.value = wet; node.connect(w); w.connect(verbIn); }
function panner(x, z) {
  const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.5; p.rolloffFactor = 1.3; p.maxDistance = 60;
  setPos(p, x, z); return p;
}
function setPos(p, x, z, y = 1.2) {
  if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
}
function sndPulse(big, charge = 1) {
  if (!AC) return; const t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  const tf = M.tones ? TONES[tone].f : 1;
  o.frequency.setValueAtTime((big ? 900 : 1700) * tf, t); o.frequency.exponentialRampToValueAtTime((big ? 140 : 900) * tf, t + (big ? 0.5 : 0.12));
  env(g, t, 0.005, big ? 0.5 * (0.6 + charge * 0.4) : 0.22, big ? 0.7 : 0.16);
  o.connect(g); out(g, big ? 1.2 : 0.7); o.start(t); o.stop(t + 1.2);
  if (big) { // airy whoosh
    const n = noise(0.9), f = AC.createBiquadFilter(), g2 = AC.createGain();
    f.type = 'bandpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.8); f.Q.value = 0.8;
    env(g2, t, 0.02, 0.25, 0.8); n.connect(f); f.connect(g2); out(g2, 1); n.start(t);
  }
}
let noiseBuf = null;
function noise(sec) {
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const st = s.start.bind(s); s.start = (t = AC.currentTime) => { st(t, Math.random() * 1.5); s.stop(t + sec); };
  return s;
}
function sndStep(soft) {
  if (!AC) return; const t = AC.currentTime, n = noise(0.08), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'lowpass'; f.frequency.value = (soft ? 300 : 500) + Math.random() * 200; env(g, t, 0.004, soft ? 0.03 : 0.08, 0.07);
  if (M.tones && !soft) { const o = AC.createOscillator(), og = AC.createGain(); o.frequency.value = 330 * TONES[tone].f * (Math.random() < 0.5 ? 1 : 1.5); env(og, t, 0.005, 0.025, 0.25); o.connect(og); out(og, 0.6); o.start(t); o.stop(t + 0.35); }
  n.connect(f); f.connect(g); out(g, 0.3); n.start(t);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const note = (i, base = 220) => base * Math.pow(2, SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length] / 12 + Math.floor(i / SCALE.length));
function sndChime(freq, x, z, vol = 0.18) {
  if (!AC) return; const t = AC.currentTime;
  const p = x == null ? null : panner(x, z);
  for (const [m, v] of [[1, 1], [2.01, 0.35], [3.98, 0.12]]) {
    const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = freq * m; env(g, t, 0.004, vol * v, 1.6);
    o.connect(g); if (p) g.connect(p); else out(g, 0.8); o.start(t); o.stop(t + 1.8);
  }
  if (p) out(p, 0.8);
}
function sndClick(x, z, hunting, tn = 1) {
  if (!AC) return; const t = AC.currentTime, p = panner(x, z);
  for (let k = 0; k < (hunting ? 3 : 2); k++) {
    const n = noise(0.03), f = AC.createBiquadFilter(), g = AC.createGain();
    f.type = 'bandpass'; f.frequency.value = [1500, 3000, 5600][tn < 0 ? 1 : tn] * (0.95 + Math.random() * 0.1); f.Q.value = 6;
    env(g, t + k * 0.07, 0.002, 0.7, 0.025); n.connect(f); f.connect(g); g.connect(p); n.start(t + k * 0.07);
  }
  out(p, 0.9);
}
function sndCaught() {
  if (!AC) return; const t = AC.currentTime, n = noise(1.2), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(100, t + 1.1);
  env(g, t, 0.01, 0.6, 1.1); n.connect(f); f.connect(g); out(g, 1); n.start(t);
  const o = AC.createOscillator(), g2 = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 1);
  env(g2, t, 0.01, 0.2, 1); o.connect(g2); out(g2, 0.5); o.start(t); o.stop(t + 1.2);
}
function makeHum(x, z, freq) {
  if (!AC) return null;
  const p = panner(x, z); p.refDistance = 1.2; p.rolloffFactor = 1.6;
  const g = AC.createGain(); g.gain.value = 0;
  const o1 = AC.createOscillator(), o2 = AC.createOscillator(); o1.frequency.value = freq; o2.frequency.value = freq * 1.503; o2.detune.value = 6;
  const g2 = AC.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(g); o1.connect(g);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.3 + Math.random() * 0.3; lg.gain.value = 0.03;
  lfo.connect(lg); lg.connect(g.gain);
  g.connect(p); out(p, 0.5);
  o1.start(); o2.start(); lfo.start();
  g.gain.setTargetAtTime(0.06, AC.currentTime, 0.5);
  return { stop() { const t = AC.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.1); lg.disconnect(); setTimeout(() => { try { o1.stop(); o2.stop(); lfo.stop(); } catch {} }, 600); } };
}
let musicVoices = [];
function musicLayer(i) {
  if (!AC || !M.music) return;
  const freqs = [110, 164.81, 220, 277.18, 329.63, 440];
  const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = freqs[i % freqs.length]; f.type = 'lowpass'; f.frequency.value = 900;
  g.gain.value = 0; o.connect(f); f.connect(g); g.connect(musicBus); o.start();
  g.gain.setTargetAtTime(0.05, AC.currentTime, 1.5);
  musicVoices.push({ o, g });
  musicBus.gain.setTargetAtTime(0.8, AC.currentTime, 1);
}
function stopMusic() {
  if (!AC) return;
  for (const v of musicVoices) { v.g.gain.setTargetAtTime(0, AC.currentTime, 0.4); const o = v.o; setTimeout(() => { try { o.stop(); } catch {} }, 2000); }
  musicVoices = [];
}
function updateListenerAudio() {
  if (!AC) return;
  const L = AC.listener, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  if (L.positionX) {
    L.positionX.value = player.x; L.positionY.value = 1.5; L.positionZ.value = player.z;
    L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
  } else { L.setPosition(player.x, 1.5, player.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
}

// ---------- game state ----------
let now = 0;
let state = 'title'; // title | play | pause | over | win
const player = { x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, stepAcc: 0 };
let crystals = [], listeners = [], door = null, level = 1, got = 0, need = 0, levelT = 0, doorOpen = false;
let lastPing = -9, lastBig = -9;

// one twist per depth from depth 3
const MODS = [
  { id: 'hungry', name: 'Hungry dark', desc: 'Listeners move faster. Shards are worth double.' },
  { id: 'still', name: 'Still air', desc: 'Your footsteps light up much further.' },
  { id: 'flooded', name: 'Flooded', desc: 'Lots of water. Shards are worth double.' },
  { id: 'bells', name: 'Bell tower', desc: 'Bells everywhere, and you carry extra stones.' },
  { id: 'storm', name: 'Shard storm', desc: 'Twice as many shards.' },
  { id: 'restless', name: 'Restless', desc: 'Listeners click more often. Shards are worth double.' },
  { id: 'crumbling', name: 'Crumbling', desc: 'More chasms. Shards are worth double.' },
];
let mod = null;
const modIs = (id) => mod && mod.id === id;
const shardValue = () => (mod && ['hungry', 'flooded', 'restless', 'crumbling'].includes(mod.id) ? 2 : 1);
function pickMod(n) { if (!M.env || n < 3) return null; return MODS[Math.floor(rng(n * 977 + seedSalt * 13 + 5)() * MODS.length)]; }
function levelCfg(n) {
  if (MODE === 'hunt') return { cw: 7, ch: 7, gems: 3, lis: 1, spd: 1 };
  if (MODE === 'calm') return { cw: 7, ch: 7, gems: 5, lis: 0, spd: 1 };
  const t = [
    { cw: 5, ch: 5, gems: 2, lis: 0, spd: 1, rooms: 1, water: 0, pits: 0, bells: 0, drips: 3, motes: 8 },
    { cw: 6, ch: 6, gems: 3, lis: 1, spd: 0.6, rooms: 2, water: 1, pits: 0, bells: 1, drips: 4, motes: 10 },
    { cw: 7, ch: 7, gems: 3, lis: 1, spd: 0.9, rooms: 3, water: 1, pits: 2, bells: 1, drips: 4, motes: 12 },
    { cw: 8, ch: 8, gems: 3, lis: 1, spd: 1, rooms: 3, water: 1, pits: 3, bells: 2, drips: 5, motes: 14 },
    { cw: 8, ch: 8, gems: 4, lis: 2, spd: 1, rooms: 4, water: 2, pits: 3, bells: 2, drips: 5, motes: 14 },
  ];
  const k = Math.max(0, n - 6);
  return t[n - 1] || { cw: Math.min(9 + Math.floor(k / 2), 12), ch: Math.min(9 + Math.floor(k / 2), 12), gems: 4 + (n > 8 ? 1 : 0), lis: Math.min(2 + Math.floor(k / 3), 4), spd: Math.min(1.03 + k * 0.03, 1.3), rooms: 4 + Math.floor(k / 2), water: 2, pits: 3 + Math.floor(k / 2), bells: 3, drips: 6, motes: 16 };
}

function tileCenter(tx, ty) { return [tx * TS + TS / 2, ty * TS + TS / 2]; }
function bfs(sx, sy) {
  const dist = new Int16Array(W * H).fill(-1); const q = [sy * W + sx]; dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (walkable(a, b) && dist[b * W + a] < 0) { dist[b * W + a] = dist[c] + 1; q.push(b * W + a); } }
  }
  return dist;
}

function clearLevel() {
  if (world) { scene.remove(world.pts); world.geo.dispose(); }
  for (const c of crystals) { scene.remove(c.obj); c.hum && c.hum.stop(); }
  for (const l of listeners) scene.remove(l.obj);
  if (door) scene.remove(door.obj);
  for (const g of gates) scene.remove(g.obj);
  for (const l of listeners) l.core && scene.remove(l.core);
  gates = []; gateMap = null; clearFeatures();
  crystals = []; listeners = []; door = null; pulses.length = 0;
  for (let i = 0; i < NP; i++) { sharedU.uP.value[i].set(0, -99, 0, -99); sharedU.uQ.value[i].set(0.001, 0, 10, 1); }
  stopMusic();
}

function startLevel(n) {
  clearLevel();
  level = n; const cfg = Object.assign({}, levelCfg(n));
  mod = pickMod(n);
  if (modIs('hungry')) cfg.spd *= 1.2;
  if (modIs('flooded')) cfg.water += 3;
  if (modIs('bells')) cfg.bells += 3;
  if (modIs('storm')) cfg.motes *= 2;
  if (modIs('crumbling')) cfg.pits += 3;
  stones = M.env ? 2 + (modIs('bells') ? 2 : 0) : 0; renderStones();
  const R = rng(n * 7919 + (MODE === 'echo' ? 0 : MODE === 'hunt' ? 101 : 202) + seedSalt);
  makeMaze(cfg.cw, cfg.ch, R, Math.floor(cfg.cw * cfg.ch * 0.18), cfg.cw >= 6 ? 2 : 1);
  if (M.env) decorate(cfg, R);
  world = buildPoints(R); scene.add(world.pts);
  sharedU.uMem.value = M.memory ? 0.07 : 0;
  // start top-left, door at the farthest tile
  const dist = bfs(1, 1);
  let far = 0, fi = W + 1; for (let i = 0; i < dist.length; i++) if (dist[i] > far) { far = dist[i]; fi = i; }
  [player.x, player.z] = tileCenter(1, 1);
  // face the open direction
  player.yaw = !solid(2, 1) ? -Math.PI / 2 : Math.PI;
  player.pitch = 0;
  const [dx, dz] = tileCenter(fi % W, (fi / W) | 0);
  door = { x: dx, z: dz, obj: entity(doorShape(), [1, 0.82, 0.45], 0.01) };
  door.obj.position.set(dx, 0, dz); scene.add(door.obj);
  // crystals: spread out, mid-to-far from start
  const open = []; for (let i = 0; i < dist.length; i++) if (dist[i] > 6 && i !== fi) open.push(i);
  need = cfg.gems; got = 0; doorOpen = false;
  const used = [];
  for (let k = 0; k < need && open.length; k++) {
    let best = null, bs = -1;
    for (let t = 0; t < 24; t++) {
      const c = open[Math.floor(R() * open.length)];
      const cx = c % W, cy = (c / W) | 0;
      const md = Math.min(99, ...used.map((u) => Math.abs(u % W - cx) + Math.abs(((u / W) | 0) - cy)), Math.abs(cx - (fi % W)) + Math.abs(cy - ((fi / W) | 0)));
      if (md > bs) { bs = md; best = c; }
    }
    used.push(best);
    const [x, z] = tileCenter(best % W, (best / W) | 0);
    const ct = M.tones ? (k + n) % 3 : -1;
    const hue = ct >= 0 ? new Color(...TONES[ct].col) : new Color().setHSL((0.45 + k * 0.17) % 1, 0.9, 0.62);
    const obj = entity(crystalShape(R), [hue.r, hue.g, hue.b], 0.008);
    obj.position.set(x, 1.1, z); scene.add(obj);
    const freq = ct >= 0 ? 220 * TONES[ct].f * (k > 2 ? 1.5 : 1) : note(k * 2, 220);
    crystals.push({ x, z, obj, got: false, freq, hue, tone: ct, glow: 0, hum: M.hum ? makeHum(x, z, freq / 2) : null, lastRing: -9 });
  }
  // listeners: far from the player
  if (M.listeners) {
    const far2 = []; for (let i = 0; i < dist.length; i++) if (dist[i] > Math.max(10, far * 0.45)) far2.push(i);
    for (let k = 0; k < cfg.lis && far2.length; k++) {
      const c = far2[Math.floor(R() * far2.length)];
      const [x, z] = tileCenter(c % W, (c / W) | 0);
      const obj = entity(listenerShape(R), [1, 0.25, 0.32], 0.025); obj.position.set(x, 0, z); scene.add(obj);
      const lt = M.tones ? Math.floor(R() * 3) : -1;
      let core = null;
      if (lt >= 0) { const cp = []; for (let i = 0; i < 40; i++) { const u = R() * 6.283, v = Math.acos(R() * 2 - 1), r = 0.09; cp.push(Math.sin(v) * Math.cos(u) * r, 1.86 + Math.cos(v) * r, Math.sin(v) * Math.sin(u) * r); } core = entity(cp, TONES[lt].col, 0.01); scene.add(core); }
      listeners.push({ x, z, obj, core, tone: lt, stun: 0, lastHit: -9, path: [], mode: 'wander', target: null, nextClick: 2 + R() * 3, huntT: 0, spd: cfg.spd, glow: 0, face: 0 });
    }
  }
  placeGates(0, R, fi);
  if (M.env) placeFeatures(cfg, R, dist, fi);
  renderGems();
  $('#lvl').textContent = MODE === 'echo' ? 'Depth ' + n + ' · ' + depthName(rng(n * 131 + 17)) + (mod ? ' · ' + mod.name : '') : (MODE === 'hunt' ? 'Prototype A · Hunted' : 'Prototype B · Resonance');
  levelT = 0; lastPing = lastBig = -9;
  heardThisDepth = false;
  say(n === 1 && MODE === 'echo' ? (showTouchUI() ? 'Walk to see. Push the stick gently to sneak.' : 'Walk to see. Hold Shift to sneak.') : n === 2 && M.env && !store.get('seenHints', {}).stones ? stoneHint() : mod ? mod.name + ': ' + mod.desc : featureHint() || need + ' crystals hum somewhere in the dark', 4.5);
  if (M.music) musicLayer(0);
  startAmbient();
}
let seedSalt = 0;

function renderGems() {
  const g = $('#gems'); g.innerHTML = '';
  crystals.forEach((c) => { const i = document.createElement('i'); i.style.color = '#' + c.hue.getHexString(); if (c.got) { i.className = 'got'; i.style.background = i.style.color; } g.appendChild(i); });
}
let msgT = 0;
function say(t, dur = 2.5) { const m = $('#msg'); m.textContent = t; m.classList.add('on'); msgT = dur; }

// ---------- input ----------
const keys = new Set();
const input = { mx: 0, mz: 0, turn: 0 };
let charging = false, chargeStart = 0, chargeSrc = null;
const isTouchDevice = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
function showTouchUI() { return isTouchDevice || S.touchUI; }

function startCharge(src) { if (state !== 'play' || charging) return; charging = true; chargeStart = performance.now(); chargeSrc = src; }
function releaseCharge(src, cancel = false) {
  if (!charging || chargeSrc !== src) return;
  charging = false; setRing(0);
  if (cancel) return;
  const held = (performance.now() - chargeStart) / 1000;
  if (!M.ping || held > 0.28) doBig(M.ping ? clamp((held - 0.28) / 0.5, 0, 1) : 1); else doPing();
}
function doPing() {
  if (now - lastPing < 0.3) return; lastPing = now;
  emitPulse(player.x, player.z, { r: 7, str: 1, speed: 16, decay: 0.9, col: TONES[tone].col, kind: 'ping', tn: tone });
  sndPulse(false); alert(player.x, player.z, 8, 'ping');
}
function doBig(charge) {
  if (now - lastBig < (M.ping ? 1.6 : M.walkSight ? 1.8 : 1.2)) { if (M.ping) doPing(); return; }
  lastBig = now; if (depthRec) depthRec.calls++;
  const r = M.ping ? 12 + charge * 12 : M.walkSight ? 22 : 20;
  emitPulse(player.x, player.z, { r, str: 1.25, speed: 13, decay: M.memory ? 0.3 : 0.42, col: TONES[tone].col, kind: 'big', tn: tone });
  sndPulse(true, charge); alert(player.x, player.z, r + 4, 'big');
}
function setRing(f) { const r = $('#chargeRing'); if (r) r.style.strokeDashoffset = String(289 * (1 - f)); }

const ptrs = new Map(); // id -> {kind, x0,y0,x,y,t0,moved}
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'play') return;
  canvas.focus({ preventScroll: true }); initAudio();
  const w = window.innerWidth;
  const touch = e.pointerType !== 'mouse';
  const kind = touch && e.clientX < w * 0.45 ? 'joy' : 'look';
  ptrs.set(e.pointerId, { kind, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false });
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (kind === 'joy') { $('#joyRest').classList.remove('on'); const j = $('#joy'); j.style.display = 'block'; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstChild.style.transform = ''; }
  else startCharge('ptr' + e.pointerId);
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (p.kind === 'look') {
    if (!p.moved && Math.hypot(p.x - p.x0, p.y - p.y0) > 9) { p.moved = true; releaseCharge('ptr' + e.pointerId, true); }
    if (p.moved) { const k = 0.0055 * S.sens; player.yaw -= dx * k; player.pitch = clamp(player.pitch - dy * k * 0.7, -0.6, 0.6); }
  } else {
    let jx = p.x - p.x0, jy = p.y - p.y0; const l = Math.hypot(jx, jy), mx = 55;
    if (l > mx) { jx *= mx / l; jy *= mx / l; }
    input.mx = jx / mx; input.mz = -jy / mx;
    $('#joy').firstChild.style.transform = `translate(${jx}px,${jy}px)`;
  }
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (p.kind === 'joy') { input.mx = input.mz = 0; $('#joy').style.display = 'none'; $('#joyRest').classList.toggle('on', showTouchUI()); }
  else releaseCharge('ptr' + e.pointerId, p.moved);
}
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', (e) => { const p = ptrs.get(e.pointerId); if (p) p.moved = true; endPtr(e); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('wheel', (e) => { if (state !== 'play') return; e.preventDefault(); if (!wheelLock) { setTone(tone + (e.deltaY > 0 ? 1 : -1)); wheelLock = true; setTimeout(() => (wheelLock = false), 180); } }, { passive: false });
let wheelLock = false;
const tb = $('#throwBtn');
tb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); initAudio(); throwStone(); });
tb.addEventListener('click', (e) => e.preventDefault());
const pb = $('#pulseBtn');
pb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); initAudio(); try { pb.setPointerCapture(e.pointerId); } catch {} startCharge('btn'); });
pb.addEventListener('pointerup', (e) => { e.preventDefault(); releaseCharge('btn'); });
pb.addEventListener('pointercancel', () => releaseCharge('btn', true));
pb.addEventListener('click', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (state === 'play') {
    if (k === ' ' || k === 'spacebar') { e.preventDefault(); if (!e.repeat) { initAudio(); startCharge('key'); } return; }
    if (k === 'escape' || k === 'p') { e.preventDefault(); pause(); return; }
    if (k === '1' || k === '2' || k === '3') { setTone(+k - 1); return; }
    if (k === 'f') { throwStone(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    keys.add(k);
  } else if (k === 'escape') {
    if (state === 'pause' && !$('#pause').classList.contains('on')) { show('pause'); return; }
    if (state === 'pause') { resume(); return; }
    if (state === 'title' && !$('#title').classList.contains('on')) { show('title'); return; }
    if (state === 'title') location.href = hubHref;
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase(); keys.delete(k);
  if (k === ' ' || k === 'spacebar') releaseCharge('key');
});
window.addEventListener('blur', () => { keys.clear(); if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.screen')) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- listeners (enemies) ----------
function alert(x, z, range, kind) {
  for (const l of listeners) {
    const d = Math.hypot(l.x - x, l.z - z);
    if (d > range) continue;
    if (l.stun > 0) continue;
    if (M.tones && kind === 'big' && l.tone === tone) continue;
    if (kind === 'step' && M.tones && l.tone === tone) continue;
    l.mode = l.mode === 'hunt' ? 'hunt' : 'seek';
    l.target = [x, z]; l.path = pathTo(l, x, z);
    l.nextClick = Math.min(l.nextClick, 0.6);
  }
}
function pathTo(l, x, z) {
  const sx = Math.floor(l.x / TS), sy = Math.floor(l.z / TS), tx = Math.floor(x / TS), ty = Math.floor(z / TS);
  const dist = bfs(tx, ty); if (dist[sy * W + sx] < 0) return [];
  const path = []; let cx = sx, cy = sy, guard = 400;
  while ((cx !== tx || cy !== ty) && guard--) {
    let best = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = cx + dx, b = cy + dy; if (walkable(a, b) && dist[b * W + a] === dist[cy * W + cx] - 1) { best = [a, b]; break; } }
    if (!best) break; cx = best[0]; cy = best[1]; path.push(tileCenter(cx, cy));
  }
  if (path.length) path[path.length - 1] = [x, z];
  return path;
}
function wanderTarget(l) {
  const sx = Math.floor(l.x / TS), sy = Math.floor(l.z / TS);
  const dist = bfs(sx, sy); const c = [];
  for (let i = 0; i < dist.length; i++) if (dist[i] > 3 && dist[i] < 12) c.push(i);
  if (!c.length) return [];
  const t = c[Math.floor(Math.random() * c.length)];
  const [x, z] = tileCenter(t % W, (t / W) | 0); return pathTo(l, x, z);
}
function updateListeners(dt) {
  for (const l of listeners) {
    // a big pulse in its own tone stuns it
    if (M.tones && l.tone >= 0) for (const p of pulses) {
      if (p.kind !== 'big' || p.tone < 0 || p.t0 <= l.lastHit) continue;
      const d = Math.hypot(l.x - p.x, l.z - p.z);
      if (d > p.r || now - p.t0 < d / p.speed) continue;
      l.lastHit = p.t0;
      if (p.tone !== l.tone) { if (los(p.x, p.z, l.x, l.z)) { if (l.mode !== 'hunt') say('Wrong note. It\'s coming!', 2); l.mode = 'hunt'; l.huntT = 3; l.path = pathTo(l, player.x, player.z); } continue; }
      if (l.immune > 0) continue;
      if (los(p.x, p.z, l.x, l.z) || d < p.r * 0.5) { l.stun = 5; l.mode = 'wander'; l.path = []; sndShatter(l.x, l.z, l.tone); if (!stunTold) { stunTold = true; say('Same note: it\'s stunned for a few seconds!', 2.5); } }
    }
    l.immune = Math.max(0, (l.immune || 0) - dt);
    if (l.stun > 0) {
      l.stun -= dt;
      l.obj.material.uniforms.uCol.value.setRGB(0.85, 0.85, 0.95);
      l.obj.material.uniforms.uB.value = 0.25 + 0.15 * Math.sin(now * 12);
      l.obj.position.set(l.x, 0, l.z);
      if (l.core) { l.core.position.set(l.x, 0, l.z); l.core.material.uniforms.uB.value = 1.2; }
      if (l.stun <= 0) {
        // it wakes up retuned: read its new colour before trying again
        l.obj.material.uniforms.uCol.value.setRGB(1, 0.25, 0.32); l.nextClick = 1; l.immune = 6;
        l.tone = (l.tone + 1 + Math.floor(Math.random() * 2)) % 3; l.core.material.uniforms.uCol.value.setRGB(...TONES[l.tone].col);
      }
      continue;
    }
    const base = l.mode === 'alert' ? 0 : l.mode === 'wander' ? 1.05 : l.mode === 'seek' ? 2.2 : 2.55;
    // never faster than you walk, so a chase is always escapable
    const spd = Math.min(base * l.spd, l.mode === 'wander' ? 9 : 2.45) * (levelT < 3 ? 0 : 1);
    if (!l.path.length) {
      if (l.mode !== 'wander' && l.mode !== 'hunt') l.mode = 'wander';
      if (l.mode === 'wander') l.path = wanderTarget(l);
    }
    if (l.path.length) {
      const [tx, tz] = l.path[0]; const dx = tx - l.x, dz = tz - l.z, d = Math.hypot(dx, dz);
      if (d < 0.1) l.path.shift();
      else { const s = Math.min(d, spd * dt); l.x += dx / d * s; l.z += dz / d * s; l.face = Math.atan2(dx, dz); }
    }
    // clicking: the Listener's own echolocation
    l.nextClick -= dt;
    if (l.nextClick <= 0 && levelT > 2) {
      const hunting = l.mode === 'hunt';
      l.nextClick = (hunting ? 0.75 : l.mode === 'seek' ? 1.2 : 2.6 + Math.random() * 1.8) * (modIs('restless') ? 0.65 : 1);
      const cr = M.env ? 4.8 + Math.min(level, 7) * 0.25 : 6.5;
      const lc = l.tone >= 0 ? TONES[l.tone].col : [1, 0.2, 0.28];
      emitPulse(l.x, l.z, { r: cr, str: S.calm ? 0.45 : 0.7, speed: 12, decay: 1.6, col: [1 * 0.65 + lc[0] * 0.35, 0.2 * 0.65 + lc[1] * 0.35, 0.28 * 0.65 + lc[2] * 0.35], kind: 'listener' });
      sndClick(l.x, l.z, hunting, l.tone); l.glow = 1;
      const pd = Math.hypot(player.x - l.x, player.z - l.z);
      if (pd < cr && (l.calmUntil || 0) < now && los(l.x, l.z, player.x, player.z)) {
        heardThisDepth = true; if (depthRec) depthRec.heard++;
        if (l.mode === 'hunt') { l.huntT = 3.5; l.path = pathTo(l, player.x, player.z); }
        else if (M.env && l.mode !== 'alert') {
          // telegraph: it freezes and chitters before it comes for you
          l.mode = 'alert'; l.alertT = level <= 2 ? 1.5 : level <= 4 ? 1.1 : 0.8; l.path = []; l.glow = 1;
          say('It noticed you. Move!', 1.6); sndChitter(l.x, l.z);
        } else if (!M.env) { say('It heard you. Break its line of sight!', 2); l.mode = 'hunt'; l.huntT = 3.5; l.path = pathTo(l, player.x, player.z); }
      }
    }
    if (l.mode === 'alert') {
      l.alertT -= dt; l.glow = Math.max(l.glow, 0.6);
      if (l.alertT <= 0) {
        const pd2 = Math.hypot(player.x - l.x, player.z - l.z);
        if (pd2 < 8 && los(l.x, l.z, player.x, player.z)) { l.mode = 'hunt'; l.huntT = level <= 2 ? 2.5 : 3.5; l.path = pathTo(l, player.x, player.z); }
        else { l.mode = 'seek'; l.path = pathTo(l, player.x, player.z); }
      }
    }
    if (l.mode === 'hunt') {
      l.huntT -= dt;
      if (l.huntT <= 0) { l.mode = 'seek'; l.calmUntil = now + 4; stats.escapes++; saveStats(); checkUnlocks(); }
      else if (Math.random() < dt * 3) l.path = pathTo(l, player.x, player.z);
    }
    l.glow = Math.max(0, l.glow - dt * 1.5);
    const seen = litBy(l.x, l.z, false, 0.9) * 1.4;
    l.obj.position.set(l.x, 0, l.z); l.obj.rotation.y = l.face;
    l.obj.material.uniforms.uB.value = Math.min(1.6, seen + l.glow * 0.8);
    if (l.core) { l.core.position.set(l.x, 0, l.z); l.core.material.uniforms.uB.value = Math.min(1.8, seen * 1.3 + l.glow * 1.2); }
    const pd = Math.hypot(player.x - l.x, player.z - l.z);
    if (pd < 0.75) caught();
  }
  // red vignette when something is close
  let near = 99; for (const l of listeners) near = Math.min(near, Math.hypot(player.x - l.x, player.z - l.z));
  const v = clamp(1 - (near - 1) / 6, 0, 1);
  $('#vign').style.boxShadow = `inset 0 0 160px 40px rgba(255,30,50,${(v * 0.45).toFixed(3)})`;
}

// ---------- tuned gates ----------
let gates = [], gateMap = null, stunTold = false, gateTold = false, toneTold = false;
function gateAt(x, y) { if (!gateMap || x < 0 || y < 0 || x >= W || y >= H) return null; const g = gateMap[y * W + x]; return g && !g.open ? g : null; }
function placeGates(count, R, doorIdx) {
  gateMap = new Array(W * H).fill(null);
  if (!M.tones || !count) return;
  // corridor tiles on the route from the start to the exit
  const dist = bfs(doorIdx % W, (doorIdx / W) | 0);
  const route = []; let cx = 1, cy = 1, guard = 999;
  while (dist[cy * W + cx] > 0 && guard--) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = cx + dx, b = cy + dy; if (walkable(a, b) && dist[b * W + a] === dist[cy * W + cx] - 1) { cx = a; cy = b; break; } }
    route.push([cx, cy]);
  }
  const cand = route.filter(([x, y], i) => i > 3 && i < route.length - 2 && ((solid(x - 1, y) && solid(x + 1, y) && !solid(x, y - 1) && !solid(x, y + 1)) || (solid(x, y - 1) && solid(x, y + 1) && !solid(x - 1, y) && !solid(x + 1, y))));
  const step = Math.max(1, Math.floor(cand.length / count));
  for (let k = 0; k < count && k * step < cand.length; k++) {
    const [x, y] = cand[Math.min(cand.length - 1, k * step + Math.floor(R() * step))];
    if (gateMap[y * W + x] || crystals.some((c) => Math.abs(Math.floor(c.x / TS) - x) + Math.abs(Math.floor(c.z / TS) - y) < 2)) continue;
    const tn = Math.floor(R() * 3), [wx, wz] = tileCenter(x, y);
    const alongX = solid(x, y - 1); // corridor runs along x, so gate spans z
    const pts = [];
    for (let i = 0; i < 150; i++) { const u = (R() - 0.5) * TS, h = R() * WH; pts.push(alongX ? 0 : u, h, alongX ? u : 0); }
    for (let i = 0; i < 24; i++) { const u = (i / 23 - 0.5) * TS; pts.push(alongX ? 0 : u, WH * 0.5 + Math.sin(i) * 0.05, alongX ? u : 0); }
    const obj = entity(pts, TONES[tn].col, 0.015); obj.position.set(wx, 0, wz); scene.add(obj);
    const g = { tx: x, ty: y, x: wx, z: wz, tone: tn, obj, open: false, lastHit: -9 };
    gates.push(g); gateMap[y * W + x] = g;
  }
}
function updateGates() {
  for (const g of gates) {
    if (g.open) continue;
    const lit = litBy(g.x, g.z, false, 0.5);
    g.obj.material.uniforms.uB.value = 0.1 + 0.04 * Math.sin(now * 2 + g.tx) + lit * 1.2;
    for (const p of pulses) {
      if (p.tone !== g.tone || p.kind === 'listener' || p.kind === 'step' || p.t0 <= g.lastHit) continue;
      const d = Math.hypot(g.x - p.x, g.z - p.z);
      if (d > p.r || now - p.t0 < d / p.speed || !los(p.x, p.z, g.x, g.z)) continue;
      g.lastHit = p.t0; g.open = true; scene.remove(g.obj);
      sndShatter(g.x, g.z, g.tone);
      emitPulse(g.x, g.z, { r: 4, str: 0.8, speed: 9, decay: 0.9, col: TONES[g.tone].col, kind: 'ping', tn: g.tone });
    }
    if (!g.open && !gateTold && Math.hypot(player.x - g.x, player.z - g.z) < 2.6) {
      gateTold = true; say('A tuned wall. Pulse it in its own colour to break it.', 3.5);
    }
  }
}
function sndShatter(x, z, tn) {
  if (!AC) return; const t = AC.currentTime, p = panner(x, z), f0 = 440 * TONES[tn].f;
  for (let i = 0; i < 6; i++) {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f0 * (1 + i * 0.37 + Math.random() * 0.05);
    env(g, t + i * 0.03, 0.003, 0.09, 0.9); o.connect(g); g.connect(p); o.start(t + i * 0.03); o.stop(t + 1.2);
  }
  out(p, 0.9);
}

// ---------- environment ----------
let bells = [], drips = [], motes = [], features = { water: 0, pits: 0, bells: 0 }, lastDrip = 0, heardThisDepth = false, motesGot = 0, motesAll = 0;
function floorCount() { let c = 0; for (let i = 0; i < grid.length; i++) if (grid[i] === 0 || grid[i] === 3) c++; return c; }
function connected() { const d = bfs(1, 1); let c = 0; for (let i = 0; i < grid.length; i++) if ((grid[i] === 0 || grid[i] === 3) && d[i] >= 0) c++; return c === floorCount(); }
function decorate(cfg, R) {
  features = { water: 0, pits: 0, bells: 0 };
  // big 5x5 caverns, some with pillars
  for (let i = 0; i < Math.floor(cfg.rooms / 2); i++) {
    const rx = 1 + 2 * Math.floor(R() * Math.max(1, (W - 7) / 2)), ry = 1 + 2 * Math.floor(R() * Math.max(1, (H - 7) / 2));
    for (let y = ry; y < Math.min(H - 1, ry + 5); y++) for (let x = rx; x < Math.min(W - 1, rx + 5); x++) grid[y * W + x] = 0;
    if (R() < 0.5) { grid[(ry + 1) * W + rx + 1] = 1; grid[(ry + 3) * W + rx + 3] = 1; }
  }
  const nearStart = (x, y) => x + y < 6;
  const roomy = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !solid(x + dx, y + dy)).length >= 3;
  // chasms: grow small clusters in open areas, but never cut the level in two
  for (let k = 0; k < cfg.pits; k++) {
    for (let tries = 0; tries < 30; tries++) {
      const x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2));
      if (grid[y * W + x] !== 0 || nearStart(x, y) || !roomy(x, y)) continue;
      const cl = [[x, y]]; grid[y * W + x] = 2;
      if (!connected()) { grid[y * W + x] = 0; continue; }
      const want = 1 + Math.floor(R() * 4);
      for (let g = 0; g < want * 4 && cl.length < want; g++) {
        const [cx, cy] = cl[Math.floor(R() * cl.length)]; const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)];
        const nx = cx + dx, ny = cy + dy;
        if (grid[ny * W + nx] !== 0 || nearStart(nx, ny)) continue;
        grid[ny * W + nx] = 2; if (connected()) cl.push([nx, ny]); else grid[ny * W + nx] = 0;
      }
      features.pits++; break;
    }
  }
  // shallow water: loud to walk through
  for (let k = 0; k < cfg.water; k++) {
    for (let tries = 0; tries < 20; tries++) {
      const x = 1 + Math.floor(R() * (W - 2)), y = 1 + Math.floor(R() * (H - 2));
      if (grid[y * W + x] !== 0 || nearStart(x, y)) continue;
      const q = [[x, y]], want = 6 + Math.floor(R() * 8); let c = 0;
      while (q.length && c < want) { const [cx, cy] = q.splice(Math.floor(R() * q.length), 1)[0]; if (grid[cy * W + cx] !== 0 || nearStart(cx, cy)) continue; grid[cy * W + cx] = 3; c++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([cx + dx, cy + dy]); }
      features.water++; break;
    }
  }
}
function bellShape() {
  const p = [];
  for (let i = 0; i < 110; i++) { const t = Math.random(), a = Math.random() * 6.283, r = 0.08 + 0.28 * t * t; p.push(Math.cos(a) * r, 2.25 - t * 0.6, Math.sin(a) * r); }
  for (let i = 0; i < 14; i++) p.push(0, 2.6 - i * 0.025, 0);
  for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283; p.push(Math.cos(a) * 0.05, 1.6, Math.sin(a) * 0.05); }
  return p;
}
function moteShape() { const p = []; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, r = Math.random() * 0.07; p.push(Math.cos(a) * r, (Math.random() - 0.5) * 0.1, Math.sin(a) * r); } return p; }
function placeFeatures(cfg, R, dist, fi) {
  const free = []; for (let i = 0; i < grid.length; i++) if ((grid[i] === 0 || grid[i] === 3) && dist[i] > 3 && i !== fi) free.push(i);
  const taken = new Set(crystals.map((c) => Math.floor(c.z / TS) * W + Math.floor(c.x / TS)));
  const pick = () => { for (let t = 0; t < 40; t++) { const i = free[Math.floor(R() * free.length)]; if (!taken.has(i)) { taken.add(i); return i; } } return null; };
  // bells prefer dead ends: pulses make them ring, and a ring lights everything and lures Listeners
  const ends = free.filter((i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => walkable(i % W + dx, ((i / W) | 0) + dy)).length === 1 && !taken.has(i));
  for (let k = 0; k < cfg.bells; k++) {
    const i = ends.length ? ends.splice(Math.floor(R() * ends.length), 1)[0] : pick(); if (i == null) break; taken.add(i);
    const [x, z] = tileCenter(i % W, (i / W) | 0); const obj = entity(bellShape(), [1, 0.86, 0.55], 0.004); obj.position.set(x, 0, z); scene.add(obj);
    bells.push({ x, z, obj, last: -9, lastP: -9, glow: 0 }); features.bells++;
  }
  for (let k = 0; k < cfg.drips; k++) { const i = pick(); if (i == null) break; const [x, z] = tileCenter(i % W, (i / W) | 0); drips.push({ x: x + (R() - 0.5), z: z + (R() - 0.5), next: 1 + R() * 4, every: 2.5 + R() * 3 }); }
  motesGot = 0; motesAll = 0;
  for (let k = 0; k < cfg.motes; k++) {
    const i = pick(); if (i == null) break; const [x, z] = tileCenter(i % W, (i / W) | 0);
    const obj = entity(moteShape(), [1, 0.95, 0.7], 0.02); const y = 0.6 + R() * 0.8; obj.position.set(x + (R() - 0.5) * 0.8, y, z + (R() - 0.5) * 0.8); scene.add(obj);
    motes.push({ x: obj.position.x, z: obj.position.z, y, obj, got: false, ph: R() * 6 }); motesAll++;
  }
}
function clearFeatures() {
  for (const b of bells) scene.remove(b.obj); for (const m of motes) scene.remove(m.obj);
  bells = []; drips = []; motes = [];
  for (const f of flying) scene.remove(f.obj); flying = [];
}
const NAMES_A = ['Quiet', 'Hollow', 'Drowned', 'Ringing', 'Deep', 'Forgotten', 'Weeping', 'Broken'];
const NAMES_B = ['Halls', 'Wells', 'Vaults', 'Tunnels', 'Galleries', 'Hollows', 'Cisterns', 'Steps'];
function depthName(R) {
  const a = features.water ? (R() < 0.5 ? 'Drowned' : 'Weeping') : features.pits > 1 ? (R() < 0.5 ? 'Hollow' : 'Broken') : features.bells > 1 ? 'Ringing' : NAMES_A[Math.floor(R() * NAMES_A.length)];
  return 'The ' + a + ' ' + NAMES_B[Math.floor(R() * NAMES_B.length)];
}
function featureHint() {
  const seen = store.get('seenHints', {});
  const tell = (k, t) => { if (seen[k]) return null; seen[k] = 1; store.set('seenHints', seen); return t; };
  if (features.pits) { const h = tell('pits', 'Chasms ahead. Where the floor dots stop, the floor stops.'); if (h) return h; }
  if (features.water) { const h = tell('water', 'Water here. It lights up wide, but every splash is loud.'); if (h) return h; }
  if (features.bells) { const h = tell('bells', 'Bells hang in dead ends. Ring one with your call to light the area and lure Listeners to it.'); if (h) return h; }
  return null;
}
function updateFeatures(dt) {
  // bells
  for (const b of bells) {
    const lit = litBy(b.x, b.z, false, 0.6);
    b.glow = Math.max(0, b.glow - dt * 0.8);
    b.obj.material.uniforms.uB.value = 0.06 + lit * 1.2 + b.glow;
    b.obj.rotation.z = Math.sin(now * 6) * 0.08 * b.glow;
    if (now - b.last < 5) continue;
    for (const p of pulses) {
      if (p.t0 <= b.lastP || (p.kind !== 'big' && p.kind !== 'step')) continue;
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (d > (p.kind === 'step' ? Math.min(p.r, 2.4) : p.r) || now - p.t0 < d / p.speed) continue;
      b.lastP = p.t0;
      if (!los(p.x, p.z, b.x, b.z)) continue;
      b.last = now; b.glow = 1; ringBell(b); break;
    }
  }
  // drips: little ambient lights near you
  for (const d of drips) {
    d.next -= dt;
    if (d.next <= 0) {
      d.next = d.every;
      if (now - lastDrip < 0.8 || Math.hypot(d.x - player.x, d.z - player.z) > 15) continue;
      lastDrip = now;
      emitPulse(d.x, d.z, { r: 3, str: 0.75, speed: 6, decay: 1.1, col: [0.5, 0.72, 1], kind: 'drip', y: 0.05 });
      sndDrip(d.x, d.z);
    }
  }
  // light shards
  for (const m of motes) {
    if (m.got) continue;
    const lit = litBy(m.x, m.z, false, 0.5);
    m.obj.material.uniforms.uB.value = 0.07 + 0.05 * Math.sin(now * 3 + m.ph) + lit * 1.5;
    m.obj.position.y = m.y + Math.sin(now * 1.5 + m.ph) * 0.08;
    if (Math.hypot(player.x - m.x, player.z - m.z) < 0.75) {
      m.got = true; scene.remove(m.obj); motesGot++; runLight += shardValue();
      stats.light += shardValue(); saveStats(); sndMote();
      $('#light').textContent = runLight + ' light';
      if (motesGot === motesAll) { stats.allMotes++; saveStats(); say('Every shard on this depth!', 1.8); }
      checkUnlocks();
    }
  }
}
function ringBell(b) {
  emitPulse(b.x, b.z, { r: 12, str: 1.15, speed: 10, decay: 0.45, col: [1, 0.85, 0.55], kind: 'bell', y: 2 });
  sndBell(b.x, b.z); stats.bells++; saveStats(); checkUnlocks();
  alertAt(b.x, b.z, 18);
}
function alertAt(x, z, range) {
  for (const l of listeners) { if (Math.hypot(l.x - x, l.z - z) > range || l.mode === 'hunt') continue; l.mode = 'seek'; l.target = [x, z]; l.path = pathTo(l, x, z); }
}
function sndChitter(x, z) {
  if (!AC) return; const t = AC.currentTime, p = panner(x, z);
  for (let k = 0; k < 7; k++) { const n = noise(0.03), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 2200 + k * 350; f.Q.value = 8; env(g, t + k * 0.09, 0.002, 0.5, 0.03); n.connect(f); f.connect(g); g.connect(p); n.start(t + k * 0.09); }
  out(p, 0.8);
}
function sndBell(x, z) {
  if (!AC) return; const t = AC.currentTime, p = panner(x, z);
  for (const [m, v] of [[1, 1], [2.4, 0.5], [3.01, 0.3], [4.2, 0.2], [5.4, 0.12]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 196 * m; env(g, t, 0.003, 0.25 * v, 3.5 / m + 0.6); o.connect(g); g.connect(p); o.start(t); o.stop(t + 4.5); }
  out(p, 1.1);
}
function sndDrip(x, z) {
  if (!AC) return; const t = AC.currentTime, p = panner(x, z), o = AC.createOscillator(), g = AC.createGain();
  o.frequency.setValueAtTime(1400 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.08); env(g, t, 0.002, 0.12, 0.1);
  o.connect(g); g.connect(p); out(p, 1); o.start(t); o.stop(t + 0.2);
}
function sndMote() { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 1320 + (runLight % 5) * 110; env(g, t, 0.003, 0.08, 0.25); o.connect(g); out(g, 0.6); o.start(t); o.stop(t + 0.3); }
function sndSplash() {
  if (!AC) return; const t = AC.currentTime, n = noise(0.3), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.25); f.Q.value = 1.2; env(g, t, 0.005, 0.22, 0.25);
  n.connect(f); f.connect(g); out(g, 0.9); n.start(t);
}
function sndFall() {
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(600, t); o.frequency.exponentialRampToValueAtTime(60, t + 1.2); env(g, t, 0.01, 0.3, 1.2); o.connect(g); out(g, 1); o.start(t); o.stop(t + 1.4);
}

// ---------- atmosphere ----------
let amb = null;
function startAmbient() {
  stopAmbient(); if (!AC || MODE !== 'echo') return;
  const t = AC.currentTime, bus = AC.createGain(); bus.gain.value = 0; bus.connect(master);
  const wet = AC.createGain(); wet.gain.value = 0.4; bus.connect(wet); wet.connect(verbIn);
  const nodes = [];
  const src = (o) => { nodes.push(o); return o; };
  // the cave itself: a low rumble of air and a deep tone that slowly breathes
  const n = src(noise(9999)), lp = AC.createBiquadFilter(), ng = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 170; ng.gain.value = 0.09; n.connect(lp); lp.connect(ng); ng.connect(bus); n.start();
  const o = src(AC.createOscillator()), og = AC.createGain(); o.frequency.value = 55; og.gain.value = 0.025; o.connect(og); og.connect(bus); o.start();
  const lfo = src(AC.createOscillator()), lg = AC.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.012; lfo.connect(lg); lg.connect(og.gain); lfo.start();
  const id = mod ? mod.id : '';
  if (id === 'hungry') { const s2 = src(AC.createOscillator()), f = AC.createBiquadFilter(), g = AC.createGain(), tr = src(AC.createOscillator()), tg = AC.createGain(); s2.type = 'sawtooth'; s2.frequency.value = 41; f.type = 'lowpass'; f.frequency.value = 130; g.gain.value = 0.03; tr.frequency.value = 0.9; tg.gain.value = 0.025; tr.connect(tg); tg.connect(g.gain); s2.connect(f); f.connect(g); g.connect(bus); s2.start(); tr.start(); }
  if (id === 'flooded') { const w = src(noise(9999)), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.7; g.gain.value = 0.03; w.connect(f); f.connect(g); g.connect(bus); w.start(); }
  if (id === 'still') for (const fr of [220, 329.6]) { const p = src(AC.createOscillator()), g = AC.createGain(); p.frequency.value = fr; g.gain.value = 0.006; p.connect(g); g.connect(bus); p.start(); }
  if (id === 'storm') for (const fr of [1760, 2637]) { const p = src(AC.createOscillator()), g = AC.createGain(), l2 = src(AC.createOscillator()), l2g = AC.createGain(); p.frequency.value = fr; g.gain.value = 0.003; l2.frequency.value = 0.2 + Math.random() * 0.3; l2g.gain.value = 0.003; l2.connect(l2g); l2g.connect(g.gain); p.connect(g); g.connect(bus); p.start(); l2.start(); }
  bus.gain.setTargetAtTime(1, t, 1.5);
  amb = { bus, nodes, id, next: 3 + Math.random() * 4, heart: 0, breath: new Map() };
}
function stopAmbient() {
  if (!amb || !AC) { amb = null; return; }
  const a = amb; amb = null; a.bus.gain.setTargetAtTime(0, AC.currentTime, 0.3);
  for (const b of a.breath.values()) b.g.gain.setTargetAtTime(0, AC.currentTime, 0.2);
  setTimeout(() => { for (const nd of a.nodes) { try { nd.stop(); } catch {} } for (const b of a.breath.values()) { try { b.src.stop(); } catch {} } }, 1500);
}
function updateAmbient(dt) {
  if (!amb || !AC) return;
  // one-off sounds for some twists
  amb.next -= dt;
  if (amb.next <= 0) {
    amb.next = 4 + Math.random() * 6;
    const a = Math.random() * 6.283, fx = player.x + Math.cos(a) * 18, fz = player.z + Math.sin(a) * 18;
    if (amb.id === 'restless') sndClick(fx, fz, false);
    else if (amb.id === 'bells') { const t = AC.currentTime, p = panner(fx, fz); for (const m of [1, 2.4, 3.01]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 174.6 * m; env(g, t, 0.003, 0.05 / m, 3); o.connect(g); g.connect(p); o.start(t); o.stop(t + 3.2); } out(p, 1.2); }
    else if (amb.id === 'crumbling') { const t = AC.currentTime, nz = noise(1.4), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 110; env(g, t, 0.05, 0.35, 1.2); nz.connect(f); f.connect(g); out(g, 0.6); nz.start(t); shake = 0.6; }
  }
  // Listener breathing: always there, louder and faster when it is closer or hunting you
  let near = 99;
  for (const l of listeners) {
    let b = amb.breath.get(l);
    if (!b) {
      const src = noise(99999), f = AC.createBiquadFilter(), g = AC.createGain(), p = panner(l.x, l.z);
      f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1.4; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(p); out(p, 0.5); src.start();
      b = { src, f, g, p, ph: Math.random() * 6 }; amb.breath.set(l, b);
    }
    setPos(b.p, l.x, l.z, 1.8);
    const rate = l.stun > 0 ? 0.2 : l.mode === 'alert' ? 2.6 : l.mode === 'hunt' ? 1.7 : l.mode === 'seek' ? 0.9 : 0.35;
    const amp = l.stun > 0 ? 0.02 : l.mode === 'hunt' || l.mode === 'alert' ? 0.22 : l.mode === 'seek' ? 0.14 : 0.08;
    b.ph += dt * rate * 6.283;
    b.g.gain.setTargetAtTime(amp * Math.pow(Math.max(0, Math.sin(b.ph)), 2), AC.currentTime, 0.05);
    b.f.frequency.setTargetAtTime(l.mode === 'hunt' ? 760 : 520, AC.currentTime, 0.3);
    near = Math.min(near, Math.hypot(l.x - player.x, l.z - player.z));
  }
  // your heartbeat when one is close
  if (near < 7.5) {
    amb.heart -= dt;
    if (amb.heart <= 0) {
      const bpm = 70 + (1 - near / 7.5) * 90; amb.heart = 60 / bpm;
      const t = AC.currentTime;
      for (const [d, v] of [[0, 1], [0.16, 0.6]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(70, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + 0.12); env(g, t + d, 0.005, 0.22 * v * (1.2 - near / 7.5), 0.14); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + 0.25); }
    }
  }
}
let shake = 0;

// ---------- decoy stones ----------
let stones = 0, flying = [];
function stoneHint() { const seen = store.get('seenHints', {}); seen.stones = 1; store.set('seenHints', seen); return 'You carry stones. Throw one (' + (showTouchUI() ? 'the STONE button' : 'F') + ') to light a far spot and pull Listeners to it.'; }
function renderStones() { const b = $('#throwBtn'); if (!b) return; b.querySelector('span').textContent = String(stones); b.classList.toggle('empty', stones <= 0); }
function throwStone() {
  if (state !== 'play' || !M.env || stones <= 0) return;
  stones--; renderStones(); if (depthRec) depthRec.stones = (depthRec.stones || 0) + 1;
  // fly forward until a wall, at most 9m
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  let d = 0.5; while (d < 9 && !solid(Math.floor((player.x + fx * (d + 0.4)) / TS), Math.floor((player.z + fz * (d + 0.4)) / TS))) d += 0.25;
  const obj = entity(moteShape(), [0.85, 0.9, 1], 0.0); obj.position.set(player.x, 1.3, player.z); scene.add(obj);
  flying.push({ sx: player.x, sz: player.z, ex: player.x + fx * d, ez: player.z + fz * d, t: 0, dur: 0.25 + d * 0.06, obj });
  sndToss();
}
function updateStones(dt) {
  for (const f of flying) {
    f.t += dt; const k = Math.min(1, f.t / f.dur);
    f.obj.position.set(f.sx + (f.ex - f.sx) * k, 1.3 + Math.sin(k * Math.PI) * 1 - k * 1.25, f.sz + (f.ez - f.sz) * k);
    f.obj.material.uniforms.uB.value = 0.6;
    if (k >= 1) {
      f.done = true; scene.remove(f.obj);
      emitPulse(f.ex, f.ez, { r: 6.5, str: 1.15, speed: 10, decay: 0.55, col: [0.85, 0.9, 1], kind: 'stone', y: 0.1 });
      sndClack(f.ex, f.ez); alertAt(f.ex, f.ez, 15);
    }
  }
  flying = flying.filter((f) => !f.done);
}
function sndToss() { if (!AC) return; const t = AC.currentTime, n = noise(0.15), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'highpass'; f.frequency.value = 2500; env(g, t, 0.01, 0.05, 0.12); n.connect(f); f.connect(g); out(g, 0.3); n.start(t); }
function sndClack(x, z) {
  if (!AC) return; const t = AC.currentTime, p = panner(x, z);
  for (let k = 0; k < 3; k++) { const n = noise(0.05), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 1400 - k * 250; f.Q.value = 5; env(g, t + k * 0.11, 0.002, 0.6 / (k + 1), 0.05); n.connect(f); f.connect(g); g.connect(p); n.start(t + k * 0.11); }
  out(p, 1);
}

// ---------- progress, stats and unlocks ----------
const stats = Object.assign({ best: 0, light: 0, bells: 0, falls: 0, escapes: 0, splashes: 0, silent: 0, allMotes: 0, runs: 0 }, store.get('stats', {}));
stats.best = Math.max(stats.best, store.get('best', 0));
function saveStats() { store.set('stats', stats); }
let runLight = 0, runStart = 0, newUnlocks = [];
const devMode = () => !!S.dev;
function isUnlocked(i) { return devMode() || SKINS[i].cond(stats); }
const knownUnlocks = new Set(store.get('unlocked', ['dot']));
function checkUnlocks() {
  SKINS.forEach((sk, i) => {
    if (!knownUnlocks.has(sk.id) && sk.cond(stats)) { knownUnlocks.add(sk.id); newUnlocks.push(sk.name); say('New dots unlocked: ' + sk.name, 2.5); }
  });
  store.set('unlocked', [...knownUnlocks]);
}
let skin = Math.max(0, SKINS.findIndex((k) => k.id === store.get('skin', 'dot')));
function applySkin() {
  if (!isUnlocked(skin)) skin = 0;
  cellU.value = { x: skin % COLS, y: Math.floor(skin / COLS) };
}

// ---------- anonymous gameplay data (kept on this device only) ----------
// One record per run: version, depths reached with time per depth, how the run ended. No names, no network.
let run = null, depthRec = null, botMode = false;
const DATA_KEY = 'data';
function dataLoad() { const d = store.get(DATA_KEY, []); return Array.isArray(d) ? d : []; }
function dataStartRun() { run = { v: VERSION, at: new Date().toISOString().slice(0, 10), depths: [], end: null, light: 0 }; }
function dataStartDepth(n) { depthRec = { mod: mod ? mod.id : null, stones: 0, d: n, t: 0, heard: 0, calls: 0, sneak: 0, walk: 0, shards: 0, shardsAll: 0 }; }
function dataEndDepth(cause) {
  if (!run || !depthRec) return;
  depthRec.t = Math.round(levelT * 10) / 10; depthRec.shards = motesGot; depthRec.shardsAll = motesAll;
  depthRec.sneak = Math.round(depthRec.sneak); depthRec.walk = Math.round(depthRec.walk);
  depthRec.end = cause; run.depths.push(depthRec); depthRec = null;
}
function dataEndRun(cause) {
  if (!run) return;
  if (depthRec) dataEndDepth(cause);
  run.end = cause; run.light = runLight;
  if (!botMode) { const d = dataLoad(); d.push(run); while (d.length > 150) d.shift(); store.set(DATA_KEY, d); }
  lastRun = run; run = null;
}
let lastRun = null;
function dataSummary(list) {
  const runs = list.length; if (!runs) return null;
  const causes = {}; const perDepth = {};
  let deep = 0, sum = 0;
  for (const r of list) {
    causes[r.end] = (causes[r.end] || 0) + 1;
    const last = r.depths.length ? r.depths[r.depths.length - 1].d : 1; deep = Math.max(deep, last); sum += last;
    for (const d of r.depths) { const k = d.d; (perDepth[k] = perDepth[k] || { n: 0, t: 0, died: 0, heard: 0 }); perDepth[k].n++; perDepth[k].t += d.t; if (d.end !== 'cleared') perDepth[k].died++; perDepth[k].heard += d.heard ? 1 : 0; }
  }
  return { runs, deep, avg: sum / runs, causes, perDepth };
}

// ---------- player ----------
function collide() {
  const r = 0.3, tx = Math.floor(player.x / TS), tz = Math.floor(player.z / TS);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const x = tx + dx, z = tz + dz; if (!solid(x, z) && !gateAt(x, z)) continue;
    const nx = clamp(player.x, x * TS, x * TS + TS), nz = clamp(player.z, z * TS, z * TS + TS);
    const ddx = player.x - nx, ddz = player.z - nz, d2 = ddx * ddx + ddz * ddz;
    if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-4; player.x += ddx / d * (r - d); player.z += ddz / d * (r - d); }
  }
}
function updatePlayer(dt) {
  let mz = input.mz, mx = input.mx, turn = 0;
  if (keys.has('w') || keys.has('arrowup')) mz += 1;
  if (keys.has('s') || keys.has('arrowdown')) mz -= 1;
  if (keys.has('a')) mx -= 1;
  if (keys.has('d')) mx += 1;
  if (keys.has('arrowleft') || keys.has('q')) turn += 1;
  if (keys.has('arrowright') || keys.has('e')) turn -= 1;
  player.yaw += turn * dt * 2.2 * S.sens;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const sneak = M.walkSight && (keys.has('shift') || (l > 0.05 && l < 0.62 && (input.mx || input.mz)));
  player.sneak = sneak;
  const spd = sneak ? 1.35 : 2.7, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  const vx = (fx * mz + -fz * mx) * spd, vz = (fz * mz + fx * mx) * spd;
  const ox = player.x, oz = player.z;
  const steps = 3;
  for (let i = 0; i < steps; i++) { player.x += vx * dt / steps; player.z += vz * dt / steps; collide(); }
  const moved = Math.hypot(player.x - ox, player.z - oz);
  if (M.env && checkFall()) return;
  const onWater = M.env && grid[Math.floor(player.z / TS) * W + Math.floor(player.x / TS)] === 3;
  player.bob += moved * 3.2;
  if (depthRec) { if (sneak) depthRec.sneak += moved; else depthRec.walk += moved; }
  player.stepAcc += moved;
  if (player.stepAcc > (sneak ? 0.85 : 1.15)) {
    player.stepAcc = 0; sndStep(sneak);
    if (onWater) {
      // water: a wide, bright ripple, and loud
      emitPulse(player.x, player.z, { r: sneak ? 5 : 8.5, str: 1.3, speed: 10, decay: 0.6, col: [0.42, 0.72, 1], kind: 'step', y: 0.1 });
      sndSplash(); alert(player.x, player.z, sneak ? 5 : 9.5, 'step'); stats.splashes++; if (stats.splashes % 10 === 0) { saveStats(); checkUnlocks(); }
    } else if (M.walkSight) {
      // every footstep is a small pulse in your current note: walking is how you see
      emitPulse(player.x, player.z, { r: (sneak ? 2.8 : 5.5) * (modIs('still') ? 1.45 : 1), str: sneak ? 0.85 : 1.2, speed: 11, decay: sneak ? 0.9 : 0.7, col: TONES[tone].col, kind: 'step', y: 0.5, tn: tone });
      alert(player.x, player.z, sneak ? 1.5 : 4.5, 'step');
    } else {
      if (M.steps) emitPulse(player.x, player.z, { r: 2.6, str: 0.55, speed: 9, decay: 1.4, col: [0.8, 0.9, 1], kind: 'step', y: 0.2 });
      alert(player.x, player.z, 2.6, 'step');
    }
  }
  camera.position.set(player.x, 1.5 + Math.sin(player.bob) * 0.03, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
}

function checkFall() {
  const tx = Math.floor(player.x / TS), tz = Math.floor(player.z / TS);
  if (grid[tz * W + tx] !== 2) return false;
  const fx = player.x - tx * TS, fz = player.z - tz * TS, m = 0.28;
  if ((walkable(tx - 1, tz) && fx < m) || (walkable(tx + 1, tz) && fx > TS - m) || (walkable(tx, tz - 1) && fz < m) || (walkable(tx, tz + 1) && fz > TS - m)) return false;
  fell(); return true;
}
let falling = 0;
function fell() {
  if (state !== 'play') return;
  state = 'over'; falling = 1; dataEndRun('fell'); sndFall(); stats.falls++; saveStats(); checkUnlocks(); stopHums();
  setTimeout(() => runOver('You fell', 'The floor ended where the dots did.'), 1100);
}
function updateCrystals(dt) {
  for (const c of crystals) {
    if (c.got) continue;
    const lit = litBy(c.x, c.z, M.xray, M.memory ? 0.25 : 0.4, c.tone);
    c.glow = Math.max(c.glow - dt * 0.4, Math.min(1.6, lit * 1.6));
    // ring when a pulse front reaches it
    for (const p of pulses) {
      if (p.kind === 'listener' || p.kind === 'echo' || p.t0 <= c.lastRing) continue;
      if (p.kind === 'step' && M.tones && p.tone !== c.tone) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > p.r) continue;
      if (now - p.t0 >= d / p.speed) {
        c.lastRing = p.t0;
        if (M.tones && c.tone >= 0) {
          if (p.tone === c.tone) {
            const clear = los(p.x, p.z, c.x, c.z);
            if (p.kind === 'step') { if (clear) sndChime(c.freq * 2, c.x, c.z, 0.07); }
            else sndChime(c.freq * 2, c.x, c.z, clear ? 0.2 : 0.11);
            // it sings back: a pulse of light from the crystal itself shows the way around it
            if ((p.kind === 'big' || clear) && now - (c.lastEcho || -9) > 3) { c.lastEcho = now; emitPulse(c.x, c.z, { r: 6, str: 0.9, speed: 8, decay: 0.55, col: TONES[c.tone].col, kind: 'echo', y: 1.1, tn: c.tone }); }
          }
        }
        else if (M.hum || M.xray) {
          if (p.kind === 'step' || p.kind === 'drip' || p.kind === 'bell') continue;
          const clear = los(p.x, p.z, c.x, c.z); if (clear || p.kind === 'big') sndChime(c.freq * 2, c.x, c.z, clear ? 0.16 : 0.07);
          if (M.env && p.kind === 'big' && now - (c.lastEcho || -9) > 3) { c.lastEcho = now; emitPulse(c.x, c.z, { r: 6, str: 0.9, speed: 8, decay: 0.55, col: [c.hue.r, c.hue.g, c.hue.b], kind: 'echo', y: 1.1 }); }
        }
      }
    }
    const tw = M.hum ? 0.04 + 0.03 * Math.sin(now * 2 + c.freq) : 0;
    c.obj.material.uniforms.uB.value = c.glow + tw;
    c.obj.rotation.y += dt * 0.8;
    c.obj.position.y = 1.1 + Math.sin(now * 1.3 + c.freq) * 0.06;
    if (Math.hypot(player.x - c.x, player.z - c.z) < 0.8) collect(c);
  }
  // door
  const lit = litBy(door.x, door.z, doorOpen && M.xray, 0.5);
  door.obj.material.uniforms.uB.value = doorOpen ? 0.55 + 0.25 * Math.sin(now * 3) + lit : lit * 0.8;
  if (doorOpen && Math.hypot(player.x - door.x, player.z - door.z) < 0.9) win();
}
function collect(c) {
  c.got = true; got++; scene.remove(c.obj); c.hum && c.hum.stop();
  for (let i = 0; i < 4; i++) setTimeout(() => sndChime(note(i * 2 + got, 330), null, null, 0.13), i * 90);
  emitPulse(c.x, c.z, { r: 5, str: 0.9, speed: 10, decay: 0.8, col: [c.hue.r, c.hue.g, c.hue.b], kind: 'ping' });
  musicLayer(got);
  renderGems();
  if (got >= need) {
    doorOpen = true; say(MODE === 'calm' ? 'All crystals found. The way out is glowing.' : 'The exit is open. Find the gold light.', 3);
    if (AC) { const p = panner(door.x, door.z); door.hum = makeHum(door.x, door.z, 82.4); void p; }
  } else say(got + ' of ' + need, 1.4);
}
function caught() {
  if (state !== 'play') return;
  state = 'over'; sndCaught(); setFlash(0.7);
  stopHums();
  if (MODE === 'echo') { dataEndRun('caught'); setTimeout(() => runOver('Caught', 'A Listener found you.'), 700); return; }
  $('#overTitle').textContent = 'Caught';
  $('#overText').textContent = 'It found you.';
  $('#retryBtn').textContent = 'Try again';
  setTimeout(() => show('over'), 700);
}
function runOver(title, why) {
  stats.runs++; saveStats();
  $('#overTitle').textContent = title;
  const nu = newUnlocks.length ? ' New dots: ' + newUnlocks.join(', ') + '.' : '';
  $('#overText').textContent = why + ' You reached depth ' + level + ' and gathered ' + runLight + ' light (' + stats.light + ' total).' + nu;
  $('#retryBtn').textContent = 'New run'; nextLevel = 1; newUnlocks = [];
  show('over');
}
function win() {
  if (state !== 'play') return;
  state = 'over'; stopHums();
  for (let i = 0; i < 6; i++) setTimeout(() => sndChime(note(i * 2, 262), null, null, 0.12), i * 110);
  if (MODE === 'echo') {
    const best = Math.max(store.get('best', 0), level); store.set('best', best);
    const rec = level > stats.best; stats.best = Math.max(stats.best, level);
    if (!heardThisDepth && listeners.length) stats.silent++;
    dataEndDepth('cleared');
    saveStats(); checkUnlocks();
    $('#overTitle').textContent = 'Depth ' + level + ' cleared';
    const nu = newUnlocks.length ? ' New dots: ' + newUnlocks.join(', ') + '.' : '';
    $('#overText').textContent = (rec ? 'New deepest! ' : '') + runLight + ' light this run. ' + (!heardThisDepth && listeners.length ? 'Nothing heard you. ' : '') + 'Deeper is bigger and stranger.' + nu;
    newUnlocks = [];
    $('#retryBtn').textContent = 'Go deeper';
    nextLevel = level + 1;
  } else {
    $('#overTitle').textContent = 'You got out';
    $('#overText').textContent = 'That was prototype ' + (MODE === 'hunt' ? 'A' : 'B') + '. Try the other one too.';
    $('#retryBtn').textContent = 'Play again'; nextLevel = 1; seedSalt++;
  }
  setTimeout(() => show('over'), 400);
}
function stopHums() { stopAmbient(); for (const c of crystals) if (c.hum) { c.hum.stop(); c.hum = null; } if (door && door.hum) { door.hum.stop(); door.hum = null; } stopMusic(); }
let nextLevel = 1;
function setFlash(o) { const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = S.calm ? o * 0.4 : o; requestAnimationFrame(() => { f.style.transition = 'opacity .8s'; f.style.opacity = 0; }); }

// ---------- screens ----------
let prevScreen = 'title';
function show(id) {
  $('#hud').classList.remove('on'); $('#msg').classList.remove('on'); msgT = 0;
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  const first = $('#' + id + ' .btn.big') || $('#' + id + ' .btn');
  if (first && !isTouchDevice) setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function hideScreens() { document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on')); }
function begin(n) {
  demoBuilt = false; initAudio();
  state = 'play'; hideScreens(); $('#hud').classList.add('on');
  pb.classList.toggle('on', showTouchUI());
  $('#joyRest').classList.toggle('on', showTouchUI());
  tb.classList.toggle('on', !!MODES[MODE].env); tb.classList.toggle('desk', !showTouchUI());
  stunTold = false; gateTold = false; toneTold = false;
  $('#hint').textContent = showTouchUI() ? 'Left thumb: walk (push gently to sneak) · Right thumb: look · PULSE: call · STONE: throw' : 'WASD / arrows walk · Shift sneak · drag or Q/E look · Space or click: call · F: throw a stone';
  $('#hint').style.opacity = 1; setTimeout(() => ($('#hint').style.opacity = 0), 7000);
  M = MODES[MODE]; setTone(1); falling = 0;
  if (n === 1) { runLight = 0; newUnlocks = []; if (run) dataEndRun('quit'); dataStartRun(); }
  else if (!run) dataStartRun();
  applySkin(); $('#light').textContent = MODE === 'echo' ? runLight + ' light' : '';
  startLevel(n);
  dataStartDepth(n);
  canvas.focus({ preventScroll: true });
}
function pause() {
  if (state !== 'play') return; state = 'pause'; charging = false; setRing(0); keys.clear(); input.mx = input.mz = 0; ptrs.clear(); $('#joy').style.display = 'none';
  if (AC) AC.suspend(); show('pause');
}
function resume() { state = 'play'; hideScreens(); $('#hud').classList.add('on'); if (AC) AC.resume(); canvas.focus({ preventScroll: true }); last = performance.now(); }
function toTitle() { if (run && MODE === 'echo') dataEndRun('quit'); demoBuilt = false; clearLevel(); stopHums(); state = 'title'; $('#hud').classList.remove('on'); $('#vign').style.boxShadow = 'none'; show('title'); updateBest(); if (AC) AC.resume(); }
function updateBest() { const b = stats.best; $('#best').textContent = !PROTO && b ? 'Deepest: ' + b + ' · Light gathered: ' + stats.light : ''; }

// hub link: relative on the site, absolute elsewhere (e.g. the Claude test artifact)
const onSite = /netlify\.app$/.test(location.hostname) || location.hostname === 'localhost' || location.protocol === 'file:';
const hubHref = onSite ? '../../' : 'https://exo-core-tidal.netlify.app/';
document.querySelectorAll('.hubLink').forEach((a) => (a.href = hubHref));
document.querySelectorAll('.verNum').forEach((s) => (s.textContent = 'v' + VERSION));
// in-game changelog (CHANGELOG.md is embedded at build time)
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
let prevSettings = 'title', settingsFrom = 'title';
// dots collection
function renderDots() {
  const g = $('#dotsGrid'); g.innerHTML = '';
  const n = SKINS.filter((_, i) => isUnlocked(i)).length;
  $('#dotsInfo').textContent = n + ' of ' + SKINS.length + ' unlocked' + (devMode() ? ' (dev mode is on)' : '') + '. Tap one to use it.';
  SKINS.forEach((sk, i) => {
    const b = document.createElement('button'); b.className = 'dotBtn' + (i === skin ? ' on' : '') + (isUnlocked(i) ? '' : ' locked');
    const cv = document.createElement('canvas'); cv.width = cv.height = 96; drawPreview(cv, i, isUnlocked(i) ? '#7fe6ff' : '#55707c');
    const nm = document.createElement('span'); nm.textContent = sk.name;
    const rq = document.createElement('small'); rq.textContent = isUnlocked(i) ? (i === skin ? 'In use' : 'Unlocked') : sk.req;
    b.append(cv, nm, rq);
    b.setAttribute('aria-label', sk.name + (isUnlocked(i) ? '' : ', locked: ' + sk.req));
    b.onclick = () => { if (!isUnlocked(i)) return; skin = i; store.set('skin', sk.id); applySkin(); renderDots(); };
    g.appendChild(b);
  });
}
$('#dotsBtn').onclick = () => { prevScreen = 'title'; renderDots(); show('dots'); };
const sDev = $('#sDev'); sDev.checked = !!S.dev;
sDev.onchange = () => { S.dev = sDev.checked; store.set('dev', S.dev); applySkin(); };
applySkin();
function renderData() {
  const list = dataLoad(), sm = dataSummary(list), body = $('#dataBody');
  if (!sm) { body.innerHTML = '<p>No runs recorded yet. Play a run and come back.</p>'; return; }
  const c = Object.entries(sm.causes).map(([k, v]) => v + ' ' + k).join(', ');
  let h = '<p><b>' + sm.runs + '</b> runs · deepest <b>' + sm.deep + '</b> · average depth reached <b>' + sm.avg.toFixed(1) + '</b><br>Run endings: ' + c + '</p>';
  h += '<table class="dt"><thead><tr><th>Depth</th><th>Plays</th><th>Avg time</th><th>Lost here</th><th>Heard</th></tr></thead><tbody>';
  for (const [d, v] of Object.entries(sm.perDepth)) h += '<tr><td>' + (+d) + '</td><td>' + v.n + '</td><td>' + Math.round(v.t / v.n) + 's</td><td>' + Math.round((v.died / v.n) * 100) + '%</td><td>' + Math.round((v.heard / v.n) * 100) + '%</td></tr>';
  body.innerHTML = h + '</tbody></table>';
}
$('#dataBtn').onclick = () => { renderData(); $('#dataMsg').textContent = ''; dataFrom = prevScreen; prevScreen = 'settings'; show('pdata'); };
let dataFrom = 'title';
$('#dataCopy').onclick = async () => {
  const txt = JSON.stringify({ game: 'echo', version: VERSION, runs: dataLoad() });
  try { await navigator.clipboard.writeText(txt); $('#dataMsg').textContent = 'Copied ' + dataLoad().length + ' runs.'; }
  catch { $('#dataMsg').textContent = 'Copy was blocked here. Try again on the website.'; }
};
$('#dataClear').onclick = () => { if ($('#dataClear').dataset.sure) { store.set(DATA_KEY, []); renderData(); $('#dataClear').textContent = 'Clear'; delete $('#dataClear').dataset.sure; $('#dataMsg').textContent = 'Cleared.'; } else { $('#dataClear').dataset.sure = '1'; $('#dataClear').textContent = 'Tap again to clear'; } };

$('#playBtn').onclick = () => begin(1);
$('#howBtn').onclick = () => { prevScreen = 'title'; show('how'); };
$('#setBtn').onclick = () => { prevScreen = 'title'; settingsFrom = 'title'; show('settings'); };
$('#pHowBtn').onclick = () => { prevScreen = 'pause'; show('how'); };
$('#pSetBtn').onclick = () => { prevScreen = 'pause'; settingsFrom = 'pause'; show('settings'); };
document.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => { if ($('#pdata').classList.contains('on')) { show('settings'); prevScreen = dataFrom; return; } if ($('#changelog').classList.contains('on') && prevScreen === 'settings') { show('settings'); prevScreen = prevSettings; return; } show(prevScreen); }));
$('#pauseBtn').onclick = (e) => { e.stopPropagation(); pause(); };
$('#resumeBtn').onclick = resume;
$('#restartBtn').onclick = () => begin(level);
$('#quitBtn').onclick = toTitle;
$('#retryBtn').onclick = () => begin($('#retryBtn').textContent === 'Go deeper' ? nextLevel : 1);
$('#overQuit').onclick = toTitle;
const sDens = $('#sDens'), sSize = $('#sSize');
sDens.value = S.dens; sSize.value = S.psize;
sDens.oninput = () => { S.dens = +sDens.value; store.set('dens', S.dens); resize(); if (state === 'title') demoBuilt = false; };
sSize.oninput = () => { S.psize = +sSize.value; store.set('psize', S.psize); resize(); };
const sVol = $('#sVol'), sSens = $('#sSens'), sCalm = $('#sCalm'), sTouch = $('#sTouch');
sVol.value = S.vol; sSens.value = S.sens; sCalm.checked = S.calm; sTouch.checked = S.touchUI;
sVol.oninput = () => { S.vol = +sVol.value; store.set('vol', S.vol); if (master) master.gain.value = S.vol; };
sSens.oninput = () => { S.sens = +sSens.value; store.set('sens', S.sens); };
sCalm.onchange = () => { S.calm = sCalm.checked; store.set('calm', S.calm); sharedU.uFlash.value = S.calm ? 0.35 : 1; };
sTouch.onchange = () => { S.touchUI = sTouch.checked; store.set('touchUI', S.touchUI); };
sharedU.uFlash.value = S.calm ? 0.35 : 1;
if (isTouchDevice) sTouch.closest('label').style.display = 'none';

if (PROTO) {
  const box = $('#proto'); box.style.display = 'flex'; $('#mainBtns').style.display = 'none';
  $('#title .sub').textContent = 'Two prototype directions for Echo. Try both.';
  const opts = [
    ['hunt', 'A · Hunted', 'Tension. A blind Listener stalks the maze and comes to your pulses. Crystals are silent.'],
    ['calm', 'B · Resonance', 'Calm. Crystals hum and sing when your pulse touches them. The dark remembers what you saw. Music builds.'],
    ['echo', 'Combined (the real game)', 'The best of both, with quiet pings and loud pulses, and levels that go deeper.'],
  ];
  for (const [m, t, d] of opts) {
    const b = document.createElement('button'); b.className = 'btn'; b.innerHTML = `<span>${t}</span><small>${d}</small>`;
    b.onclick = () => { MODE = m; M = MODES[m]; seedSalt = 0; begin(1); };
    box.appendChild(b);
  }
}
updateBest();

// ---------- loop ----------
let slowTold = false;
let last = performance.now(), slowFrames = 0, fpsT = 0, frames = 0;
function frame(t) {
  requestAnimationFrame(frame);
  let dt = (t - last) / 1000;
  if (dt < 1 / 75) return; // cap ~60fps on 120Hz screens
  last = t; dt = Math.min(dt, 0.05);
  // adaptive quality
  frames++; fpsT += dt;
  if (fpsT > 2) { const fps = frames / fpsT; if (fps < 42 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.5); renderer.setPixelRatio(pixelRatio); resize(); }
    else if (fps < 38 && state === 'play' && !slowTold && S.dens > 1) { slowTold = true; say('Running slowly. A lower particle amount in Settings will help.', 4); } frames = 0; fpsT = 0; void slowFrames; }
  if (state === 'play') {
    now += dt; levelT += dt;
    updatePlayer(dt); if (state === 'play') { updateCrystals(dt); updateFeatures(dt); updateStones(dt); updateListeners(dt); updateAmbient(dt); } updateListenerAudio();
    if (shake > 0) { shake = Math.max(0, shake - dt); if (!S.calm) { camera.position.x += (Math.random() - 0.5) * shake * 0.05; camera.position.y += (Math.random() - 0.5) * shake * 0.05; } }
    if (charging) {
      const f = clamp(((performance.now() - chargeStart) / 1000 - 0.28) / 0.5, 0, 1); setRing(M.ping ? f : 1);
    }
    if (M.tones && level === 1 && !toneTold && levelT > 6) { toneTold = true; say('Match a crystal\'s colour and it sings back. Change note with ' + (showTouchUI() ? 'the NOTE button.' : '1, 2, 3 or R.'), 4.5); }
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#msg').classList.remove('on'); }
  } else if (state === 'over' && falling > 0) {
    now += dt; falling += dt; camera.position.y -= dt * falling * 6; camera.rotation.x -= dt * 0.6;
  } else if (state === 'title' || state === 'over') {
    now += dt; idleDemo(dt);
  }
  sharedU.uTime.value = now;
  renderer.render(scene, camera);
}

// title backdrop: a slow drift through a demo maze with pulses
let demoT = 0, demoBuilt = false;
function idleDemo(dt) {
  if (state === 'title' && !demoBuilt) {
    clearLevel(); const R = rng(4242); makeMaze(6, 6, R, 8, 2); world = buildPoints(R); scene.add(world.pts);
    [player.x, player.z] = tileCenter(5, 5); player.yaw = 0.6; player.pitch = -0.05; demoBuilt = true; demoT = 0;
  }
  if (state !== 'title') return;
  demoT += dt; player.yaw += dt * 0.08;
  camera.position.set(player.x, 1.5, player.z); camera.rotation.set(player.pitch, player.yaw, 0);
  if (demoT > 2.4) { demoT = 0; emitPulse(player.x, player.z, { r: 16, str: 1.1, speed: 9, decay: 0.5, col: [0.45, 0.85, 1], kind: 'big' }); }
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();
requestAnimationFrame(frame);

// Test bot. It knows the map (crystals, exit), but only knows where a Listener is when it can see it
// (lit by light), hear it (a click), or it is very close. With dodge on it sneaks near them, routes around
// them and backs away when hunted.
function botPlay(maxT, { callEvery = 99, dodge = false, useStones = true } = {}) {
  let t = 0, nextCall = 2, nextStone = 0;
  const mem = new Map(); // listener -> {x,z,t}
  const dt = 1 / 30;
  while (state === 'play' && t < maxT) {
    for (const l of listeners) {
      const d = Math.hypot(l.x - player.x, l.z - player.z);
      if (l.obj.material.uniforms.uB.value > 0.12 || l.glow > 0.3 || d < 3) mem.set(l, { x: l.x, z: l.z, t: now, hunt: l.mode === 'hunt' });
    }
    const known = [...mem.values()].filter((k) => now - k.t < 3);
    const ptx = Math.floor(player.x / TS), ptz = Math.floor(player.z / TS);
    const targets = crystals.filter((c) => !c.got).map((c) => [c.x, c.z]); if (doorOpen) targets.push([door.x, door.z]);
    const danger = new Set();
    if (dodge) for (const k of known) { const kx = Math.floor(k.x / TS), kz = Math.floor(k.z / TS); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) danger.add((kz + dy) * W + kx + dx); }
    danger.delete(ptz * W + ptx);
    const bfsAvoid = (sx, sy) => {
      const dist = new Int16Array(W * H).fill(-1); const q = [sy * W + sx]; dist[q[0]] = 0;
      for (let h = 0; h < q.length; h++) { const c = q[h], x = c % W, y = (c / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b2 = y + dy, i = b2 * W + a; if (walkable(a, b2) && dist[i] < 0 && !danger.has(i)) { dist[i] = dist[c] + 1; q.push(i); } } }
      return dist;
    };
    let goal = null, gd = 1e9, gdist = null;
    for (const [x, z] of targets) { const dist = bfsAvoid(Math.floor(x / TS), Math.floor(z / TS)); const d = dist[ptz * W + ptx]; if (d >= 0 && d < gd) { gd = d; goal = [x, z]; gdist = dist; } }
    const nearest = known.reduce((m, k) => Math.min(m, Math.hypot(k.x - player.x, k.z - player.z)), 99);
    const hunted = known.some((k) => k.hunt && Math.hypot(k.x - player.x, k.z - player.z) < 8);
    let nx = null, nz = null;
    if (dodge && (hunted || (!goal && nearest < 6))) {
      // back away: step to the neighbour farthest (by path) from the closest known Listener
      const k = known.reduce((m, q) => (Math.hypot(q.x - player.x, q.z - player.z) < Math.hypot(m.x - player.x, m.z - player.z) ? q : m));
      const ld = bfs(Math.floor(k.x / TS), Math.floor(k.z / TS)); let bestv = ld[ptz * W + ptx];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = ptx + dx, b2 = ptz + dy; if (walkable(a, b2) && ld[b2 * W + a] > bestv) { bestv = ld[b2 * W + a]; [nx, nz] = tileCenter(a, b2); } }
    } else if (goal) {
      nx = goal[0]; nz = goal[1];
      if (gd > 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = ptx + dx, b2 = ptz + dy; if (walkable(a, b2) && gdist[b2 * W + a] === gd - 1) { [nx, nz] = tileCenter(a, b2); break; } }
    }
    if (nx != null) { player.yaw = Math.atan2(-(nx - player.x), -(nz - player.z)); input.mx = 0; input.mz = dodge && nearest < 9 && !hunted ? 0.5 : 1; }
    else { input.mz = 0; }
    if (dodge && useStones && stones > 0 && t > nextStone && (hunted || nearest < 7)) {
      // lure it away: throw the stone the opposite way to where we are heading
      nextStone = t + 3; const y0 = player.yaw; player.yaw += Math.PI; throwStone(); player.yaw = y0;
    }
    if (t > nextCall && (!dodge || nearest > 12)) { nextCall = t + callEvery; lastBig = -9; doBig(1); }
    now += dt; levelT += dt; t += dt;
    updatePlayer(dt); if (state === 'play') { updateCrystals(dt); updateFeatures(dt); updateStones(dt); updateListeners(dt); }
  }
  input.mz = 0;
  return { state, got, need, t: Math.round(t), won: $('#overTitle').textContent };
}

if (DEBUG) {
  window.EchoDebug = {
    get state() { return state; }, player, get listeners() { return listeners; }, get crystals() { return crystals; },
    get door() { return door; }, get gates() { return gates; }, get pulses() { return pulses; }, get stats() { return stats; }, get falling() { return falling; }, get world() { return world; }, emit: (o) => emitPulse(player.x, player.z, o), emitAt: (x, z, o) => emitPulse(x, z, o), get U() { return sharedU; }, get grid() { return { W, H, grid }; },
    ping: () => doPing(), big: (c = 1) => doBig(c), begin: (n, m) => { if (m) { MODE = m; M = MODES[m]; } begin(n); },
    step: (s) => { for (let i = 0; i < s * 60; i++) { now += 1 / 60; levelT += 1 / 60; updatePlayer(1 / 60); if (state === 'play') { updateCrystals(1 / 60); updateFeatures(1 / 60); updateListeners(1 / 60); } } },
    points: () => world && world.n,
    autoplay(maxT = 240, callEvery = 99, big = true, dodge = false) { return botPlay(maxT, { callEvery, dodge }); },
    // play whole runs with the bot; returns one summary per run (bot runs are not saved as player data)
    runs(n = 10, dodge = true, maxDepth = 12, useStones = true) {
      const out = []; botMode = true;
      for (let r = 0; r < n; r++) {
        seedSalt = 1000 + r; begin(1);
        for (let guard = 0; guard < maxDepth; guard++) {
          botPlay(400, { dodge, callEvery: 8, useStones });
          if (state === 'play') { dataEndRun('timeout'); break; }
          if (!lastRun || lastRun.end) { if (run === null) break; }
          if (run && level < maxDepth) begin(level + 1); else { if (run) dataEndRun('maxdepth'); break; }
        }
        out.push(lastRun);
      }
      botMode = false; seedSalt = 0;
      return out;
    },
    summary: (list) => dataSummary(list || dataLoad()),
  };
}
