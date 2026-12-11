// Face scan: MediaPipe Face Landmarker runs on this device (files in ./mp/). Nothing is uploaded.
import { FaceLandmarker } from '@mediapipe/tasks-vision';
import { islandFromFace } from './heads.js';

let LM = null, loading = null, mode = '';
let TRIS = null;

function tris() {
  if (TRIS) return TRIS;
  const adj = new Map(), add = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const c of FaceLandmarker.FACE_LANDMARKS_TESSELATION) { add(c.start, c.end); add(c.end, c.start); }
  const out = [];
  for (const [a, sa] of adj) for (const b of sa) if (b > a) for (const c of sa) if (c > b && adj.get(b).has(c)) out.push(a, b, c);
  return (TRIS = out);
}

export async function loadLandmarker(base = 'mp/') {
  if (LM) return LM;
  if (loading) return loading;
  const fileset = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
  const make = delegate => FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: base + 'face_landmarker.task', delegate },
    runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: false,
  });
  loading = make('GPU').catch(() => make('CPU')).then(l => { LM = l; mode = 'IMAGE'; return l; });
  loading.catch(() => { loading = null; });
  return loading;
}

async function setMode(m) { if (mode !== m) { await LM.setOptions({ runningMode: m }); mode = m; } }

export async function detectImage(img) {
  await loadLandmarker(); await setMode('IMAGE');
  const r = LM.detect(img);
  return r.faceLandmarks && r.faceLandmarks[0] || null;
}
export async function detectVideo(video, t) {
  await setMode('VIDEO');
  const r = LM.detectForVideo(video, t);
  return r.faceLandmarks && r.faceLandmarks[0] || null;
}

export async function startCamera(video) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
  video.srcObject = s; video.muted = true; video.playsInline = true; video.setAttribute('playsinline', '');
  await video.play();
  return s;
}
export function stopCamera(stream) { if (stream) stream.getTracks().forEach(t => t.stop()); }

// Average several landmark frames (smoother scan).
export function averageLandmarks(frames) {
  const n = frames.length, out = frames[0].map(() => ({ x: 0, y: 0, z: 0 }));
  for (const f of frames) f.forEach((p, i) => { out[i].x += p.x / n; out[i].y += p.y / n; out[i].z += p.z / n; });
  return out;
}

// Landmarks (normalised to the source picture) + the picture -> island.
export function faceToIsland(lms, src, W, H, N, opts) {
  const P = lms.map(p => [p.x * W, p.y * H, p.z * W]);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [x, y, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const F = Math.max(x1 - x0, y1 - y0), L = F / 0.6;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + F * 0.03;
  const sx = cx - L / 2, sy = cy - L / 2;
  const G = P.map(([x, y, z]) => [(x - sx) / L * (N - 1), (y - sy) / L * (N - 1), (z1 - z) / (z1 - z0 || 1)]);
  const D = new Float32Array(N * N), M = new Float32Array(N * N);
  const T = tris();
  for (let t = 0; t < T.length; t += 3) {
    const A = G[T[t]], B = G[T[t + 1]], C = G[T[t + 2]];
    if (!A || !B || !C) continue;
    const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), maxX = Math.min(N - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
    const minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), maxY = Math.min(N - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(den) < 1e-6) continue;
    for (let j = minY; j <= maxY; j++) for (let i = minX; i <= maxX; i++) {
      const w1 = ((B[1] - C[1]) * (i - C[0]) + (C[0] - B[0]) * (j - C[1])) / den;
      const w2 = ((C[1] - A[1]) * (i - C[0]) + (A[0] - C[0]) * (j - C[1])) / den;
      const w3 = 1 - w1 - w2;
      if (w1 < -0.02 || w2 < -0.02 || w3 < -0.02) continue;
      const o = j * N + i, val = w1 * A[2] + w2 * B[2] + w3 * C[2];
      if (!M[o] || val > D[o]) D[o] = val;
      M[o] = 1;
    }
  }
  const box = { cx: ((x0 + x1) / 2 - sx) / L, cy: ((y0 + y1) / 2 - sy) / L, ax: (x1 - x0) / 2 / L, ay: (y1 - y0) / 2 / L };
  const eyes = P.length > 473 ? [P[468], P[473]].map(([x, y]) => [(x - sx) / L, (y - sy) / L]) : null;
  const eyeR = P.length > 133 ? Math.hypot(P[33][0] - P[133][0], P[33][1] - P[133][1]) / L * 0.62 : 0.03;
  const isl = islandFromFace(D, M, N, opts, eyes, eyeR, box);
  // the picture, cropped to the island square
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'); g.fillStyle = '#d9c39a'; g.fillRect(0, 0, 1024, 1024);
  g.drawImage(src, sx, sy, L, L, 0, 0, 1024, 1024);
  return { ...isl, photo: c, crop: [sx, sy, L] };
}

export { tris as faceTris };
