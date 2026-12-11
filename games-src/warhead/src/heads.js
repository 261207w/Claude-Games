// Island makers: cartoon heads built from shapes, plus the scanned-face pipeline's shared finish.
import { clamp, smooth, makeNoise, blur, distField, pushPull, rng } from './util.js';

export const SEABED = -9;
const G = (x, y) => Math.exp(-(x * x + y * y));

export const PRESETS = [
  { id: 'bertie', name: 'Big Nose Bertie', blurb: 'A nose so big it has its own snow.', skin: '#f2c29b', hair: '#6b4a2b', style: 'short', noseH: 15, noseW: 0.13, smile: 0.25, cheekH: 2.2, browH: 1.6, lipH: 1.3, chinH: 2, eyeD: 2.6 },
  { id: 'chin', name: 'Captain Chin', blurb: 'The jaw is a mountain range.', skin: '#e9b38c', hair: '#2b2622', style: 'flat', noseH: 7, noseW: 0.1, smile: 0.05, cheekH: 1.4, browH: 3, lipH: 1.2, chinH: 8, chinW: 0.32, jaw: 3.2, eyeD: 2.4 },
  { id: 'gramps', name: 'Grandpa Forest', blurb: 'His beard is a pine forest. His brows are hedges.', skin: '#f0c7a8', hair: '#e8e8ec', style: 'beard', noseH: 9, noseW: 0.12, smile: 0.15, cheekH: 2.4, browH: 3.2, lipH: 0.8, chinH: 2, eyeD: 2.8, headH: 8.5 },
  { id: 'sue', name: 'Smiley Sue', blurb: 'Huge grin, and a hair bun hill.', skin: '#c98d65', hair: '#3a2416', style: 'bun', noseH: 5.5, noseW: 0.09, smile: 0.75, cheekH: 3.6, browH: 1.2, lipH: 2.0, chinH: 1.6, eyeD: 2.4 },
  { id: 'giant', name: 'The Stone Giant', blurb: 'Long face, heavy brow, ancient and grumpy.', skin: '#a8a094', hair: '#5d564d', style: 'none', a: 0.24, b: 0.43, noseH: 11, noseW: 0.16, smile: -0.35, cheekH: 1.0, browH: 5, lipH: 2.6, chinH: 3, eyeD: 3.4, stone: true },
  { id: 'mo', name: 'Mohawk Mo', blurb: 'A spiky ridge of hair to climb.', skin: '#e0a57c', hair: '#ff3d7f', style: 'mohawk', noseH: 7.5, noseW: 0.11, smile: 0.35, cheekH: 2, browH: 2, lipH: 1.4, chinH: 2.4, eyeD: 2.6 },
  { id: 'curls', name: 'Curly Kai', blurb: 'Big curly hair, now a rainforest.', skin: '#8d5a3b', hair: '#1e1410', style: 'afro', noseH: 7, noseW: 0.13, smile: 0.4, cheekH: 2.6, browH: 1.5, lipH: 2.2, chinH: 2, eyeD: 2.5 },
];

export function randomPreset(seed) {
  const r = rng(seed), pick = a => a[(r() * a.length) | 0];
  const skins = ['#f2c29b', '#e9b38c', '#c98d65', '#8d5a3b', '#f0c7a8', '#e0a57c', '#6e4630'];
  const hairs = ['#2b2622', '#6b4a2b', '#e8e8ec', '#d9a441', '#ff3d7f', '#3a7bff', '#1e1410', '#b33a1e'];
  return {
    id: 'random', seed, name: 'Random head #' + (seed % 1000), blurb: 'A brand new island every time.',
    skin: pick(skins), hair: pick(hairs), style: pick(['short', 'flat', 'bun', 'mohawk', 'afro', 'beard', 'none']),
    a: 0.26 + r() * 0.07, b: 0.34 + r() * 0.08, noseH: 4 + r() * 12, noseW: 0.08 + r() * 0.08, smile: r() * 1.1 - 0.35,
    cheekH: 0.8 + r() * 3, browH: 0.8 + r() * 3.5, lipH: 0.8 + r() * 1.8, chinH: 1 + r() * 6, chinW: 0.18 + r() * 0.16, jaw: r() * 3, eyeD: 2 + r() * 1.5, headH: 6 + r() * 3,
  };
}

// Height (world units) of a cartoon head at island coords u,v (0..1). Also returns plants to auto-place.
export function buildPreset(p, N, opts = {}) {
  const H = new Float32Array(N * N), noise = makeNoise((p.seed || 7) * 13 + 5);
  const a = p.a || 0.29, b = p.b || 0.37, headH = (p.headH || 7) * (opts.height || 1), k = opts.height || 1;
  const cx = 0.5, cy = 0.53, plants = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / (N - 1), v = j / (N - 1);
    const wob = noise.fbm(u * 6, v * 6, 3) * 0.07;
    const px = (u - cx) / a, py = (v - cy) / b;
    const ax = Math.abs(px), r2 = px * px + py * py, e = Math.sqrt(r2) + wob;
    let h = e < 1 ? 1.3 + headH * Math.pow(Math.max(0, 1 - e * e), 0.55) : 1.3 - (e - 1) * 30;
    const m = smooth(1.08, 0.82, e);
    if (m > 0) {
      let f = 0;
      f += p.browH * G(px / 0.48, (py + 0.24) / 0.075);
      f -= p.eyeD * (G((ax - 0.32) / 0.15, (py + 0.06) / 0.1));
      const nW = p.noseW / 0.9;
      const ridge = smooth(-0.22, 0.24, py) * (py < 0.24 ? 1 : Math.exp(-(((py - 0.24) / 0.05) ** 2)));
      f += p.noseH * ridge * Math.exp(-((px / nW) ** 2)) * 0.85;
      f += p.noseH * 0.3 * G(px / (nW * 1.4), (py - 0.21) / 0.07);
      f -= p.noseH * 0.12 * G((ax - nW * 0.95) / 0.045, (py - 0.27) / 0.035);
      f += p.cheekH * G((ax - 0.42) / 0.2, (py - 0.18) / 0.17);
      const ym = 0.48 - p.smile * px * px * 1.6;
      const mouthW = 0.24 + Math.max(0, p.smile) * 0.08;
      f += p.lipH * G(px / mouthW, (py - (ym - 0.04)) / 0.035);
      f += p.lipH * 1.1 * G(px / (mouthW * 0.9), (py - (ym + 0.045)) / 0.04);
      f -= p.lipH * 1.2 * G(px / (mouthW * 1.05), (py - ym) / 0.016);
      f += p.chinH * G(px / (p.chinW || 0.22), (py - 0.8) / 0.14);
      if (p.jaw) f += p.jaw * G((ax - 0.62) / 0.16, (py - 0.58) / 0.25);
      h += f * m * k;
    }
    // ears and hair (can sit outside the head)
    { const ge = G((ax - 1.02) / 0.075, (py + 0.02) / 0.17); h = Math.max(h, (1.3 + 3.2 * k) * ge + SEABED * (1 - ge)); }
    const st = p.style;
    if (st === 'mohawk' && py < -0.15 && e < 1.02) {
      const ridge = Math.max(0, 1 - ax / 0.16), spikes = 0.65 + 0.35 * Math.abs(Math.sin(py * 26));
      h += 9 * k * ridge * spikes * smooth(-0.15, -0.35, py);
    } else if (st === 'bun') {
      h = Math.max(h, 1.3 + 8 * k * Math.pow(Math.max(0, 1 - ((px / 0.55) ** 2 + ((py + 1.12) / 0.32) ** 2)), 0.6));
    } else if (st === 'afro') {
      const ea = Math.sqrt((px / 1.45) ** 2 + ((py + 0.25) / 1.1) ** 2);
      if (py < 0.0 && ea < 1) h = Math.max(h, 1.3 + (headH + 2.5) * Math.pow(1 - ea * ea, 0.5) + noise.fbm(u * 30, v * 30, 2) * 1.6 * k);
    } else if (st === 'beard') {
      const be = smooth(0.25, 0.5, py) * smooth(1.0, 0.85, e);
      h += be * (1.8 + noise.fbm(u * 26, v * 26, 3) * 1.4) * k;
    } else if (st === 'flat') {
      if (py < -0.45 && e < 1) h += 1.4 * k * smooth(-0.45, -0.6, py);
    }
    H[j * N + i] = Math.max(SEABED, h);
  }
  // auto plants
  const pr = rng((p.seed || 3) * 7 + 1);
  const at = (u, v) => ({ u, v });
  if (p.style === 'beard') {
    for (let t = 0; t < 140; t++) {
      const px = (pr() * 2 - 1) * 0.85, py = 0.35 + pr() * 0.6;
      if (px * px + py * py > 0.95) continue;
      if (Math.abs(px) < 0.3 && py > 0.38 && py < 0.58) continue; // keep the mouth clear
      plants.push({ type: 'pine', ...at(cx + px * a, cy + py * b) });
    }
  }
  if (p.style === 'afro') {
    for (let t = 0; t < 120; t++) {
      const px = (pr() * 2 - 1) * 1.4, py = -0.25 - pr() * 1.05;
      if ((px / 1.45) ** 2 + ((py + 0.25) / 1.1) ** 2 > 0.9 || (px * px + py * py < 0.85 && py > -0.6)) continue;
      plants.push({ type: pr() < 0.5 ? 'tree' : 'palm', ...at(cx + px * a, cy + py * b) });
    }
  }
  if (p.browH > 2.8) {
    for (const s of [-1, 1]) for (let t = 0; t < 7; t++) {
      const px = s * (0.15 + t * 0.06), py = -0.24 - Math.sin(t / 6 * Math.PI) * 0.03;
      plants.push({ type: 'bush', ...at(cx + px * a, cy + py * b) });
    }
  }
  const eyes = [[cx - 0.32 * a, cy - 0.06 * b], [cx + 0.32 * a, cy - 0.06 * b]];
  finish(H, N, (p.seed || 1) + 11, opts, eyes, 0.11 * a / 0.29);
  return { H, plants, eyes };
}

// Shared last steps: eye lakes, small detail noise, clamp.
export function finish(H, N, seed, opts, eyes, eyeR) {
  const noise = makeNoise(seed);
  if (opts.eyeLakes !== false && eyes) {
    for (const [eu, ev] of eyes) {
      const r = eyeR * (N - 1), ci = eu * (N - 1), cj = ev * (N - 1);
      for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(N - 1, Math.ceil(cj + r)); j++)
        for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(N - 1, Math.ceil(ci + r)); i++) {
          const d = Math.hypot(i - ci, j - cj) / r; if (d >= 1) continue;
          const o = j * N + i, target = -2.2 + d * d * 2;
          const w = smooth(1, 0.55, d);
          H[o] = H[o] * (1 - w) + Math.min(H[o], target) * w;
        }
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, u = i / N, v = j / N;
    const land = smooth(-3, 2, H[o]);
    H[o] += (noise.fbm(u * 22, v * 22, 4) * 0.55 + noise.n2(u * 90, v * 90) * 0.12) * land;
    if (H[o] < SEABED) H[o] = SEABED;
  }
}

// From a rasterised face (depth grid D 0..1 + mask M) to an island.
export function islandFromFace(D, M, N, opts, eyes, eyeR, box) {
  const k = opts.height || 1, top = 17 * k;
  const V = new Float32Array(N * N);
  for (let o = 0; o < N * N; o++) V[o] = D[o] * top;
  const fill = pushPull(V, M, N);
  const inside = new Uint8Array(N * N); for (let o = 0; o < N * N; o++) inside[o] = M[o] > 0.5 ? 1 : 0;
  const dist = distField(inside, N);
  const outside = new Uint8Array(N * N); for (let o = 0; o < N * N; o++) outside[o] = 1 - inside[o];
  const din = distField(outside, N);
  const noise = makeNoise(77);
  const { cx, cy, ax, ay } = box; // face box in island uv
  const H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, u = i / (N - 1), v = j / (N - 1);
    const wob = noise.fbm(u * 6, v * 6, 3) * 0.08;
    const ex = (u - cx) / (ax * 1.22), ey = (v - (cy - ay * 0.1)) / (ay * 1.22);
    const e = Math.sqrt(ex * ex + ey * ey) + wob;
    const dome = e < 1 ? 1.3 + 5.5 * k * Math.pow(1 - e * e, 0.5) : 1.3 - (e - 1) * 26;
    if (inside[o]) { const w = smooth(0, N * 0.07, din[o]); H[o] = Math.max(dome, dome * (1 - w) + (fill[o] + dome * 0.6) * w); continue; }
    const t = dist[o] / (N * 0.03);
    let h = Math.max(dome - t * t * 2.2, dome);
    H[o] = Math.max(SEABED, h);
  }
  // soften triangle facets everywhere, a bit more along the seam
  const seam = new Float32Array(N * N); for (let o = 0; o < N * N; o++) seam[o] = smooth(8, 0, Math.abs(dist[o] - 1)) * 0.9;
  blur(H, N, 2, 1, seam);
  blur(H, N, 1, 2);
  finish(H, N, 123, opts, eyes, eyeR);
  return { H, plants: [], eyes };
}

// Cartoon face picture for preset heads (used by the "photo" look), drawn in island uv space.
export function presetPicture(p, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), S = size, a = (p.a || 0.29) * S, b = (p.b || 0.37) * S, cx = 0.5 * S, cy = 0.53 * S;
  g.fillStyle = '#e7d3a6'; g.fillRect(0, 0, S, S);
  const hair = p.hair, skin = p.skin;
  const ell = (x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), rot, 0, Math.PI * 2); g.fill(); };
  if (p.style === 'bun') ell(cx, cy - b * 1.12, a * 0.55, b * 0.32, hair);
  if (p.style === 'afro') ell(cx, cy - b * 0.25, a * 1.45, b * 1.1, hair);
  ell(cx - a * 1.02, cy, a * 0.1, b * 0.18, skin); ell(cx + a * 1.02, cy, a * 0.1, b * 0.18, skin);
  const gr = g.createRadialGradient(cx - a * 0.2, cy - b * 0.3, a * 0.1, cx, cy, a * 1.1);
  gr.addColorStop(0, skin); gr.addColorStop(1, shade(skin, -0.18));
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2); g.fill();
  if (p.style === 'short' || p.style === 'flat' || p.style === 'beard' && false) {
    g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy, a * 1.01, b * 1.01, 0, Math.PI * 1.02, Math.PI * 1.98); g.fill();
    ell(cx, cy - b * 0.6, a * 0.95, b * 0.28, hair);
  }
  if (p.style === 'mohawk') { g.fillStyle = hair; g.fillRect(cx - a * 0.15, cy - b * 1.02, a * 0.3, b * 0.8); }
  if (p.style === 'beard') {
    g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy + b * 0.35, a * 0.98, b * 0.62, 0, 0, Math.PI); g.fill();
    ell(cx, cy - b * 0.02, a * 0.0, 0, hair);
  }
  if (p.style === 'afro') { g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy, a * 1.01, b * 1.01, 0, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
  ell(cx - a * 0.42, cy + b * 0.18, a * 0.17, b * 0.1, 'rgba(255,90,90,.35)'); ell(cx + a * 0.42, cy + b * 0.18, a * 0.17, b * 0.1, 'rgba(255,90,90,.35)');
  for (const s of [-1, 1]) {
    ell(cx + s * a * 0.32, cy - b * 0.06, a * 0.15, b * 0.075, '#fff');
    ell(cx + s * a * 0.32, cy - b * 0.055, a * 0.07, b * 0.06, '#3b6e8f');
    ell(cx + s * a * 0.32, cy - b * 0.055, a * 0.035, b * 0.03, '#111');
    g.strokeStyle = p.style === 'beard' ? hair : shade(hair, -0.1); g.lineWidth = S * 0.012 * (p.browH / 2 + 0.5); g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx + s * a * 0.16, cy - b * 0.22); g.quadraticCurveTo(cx + s * a * 0.32, cy - b * 0.3, cx + s * a * 0.5, cy - b * 0.21); g.stroke();
  }
  g.fillStyle = shade(skin, -0.12); g.beginPath(); g.ellipse(cx, cy + b * 0.12, a * p.noseW * 1.2, b * 0.16, 0, 0, Math.PI * 2); g.fill();
  ell(cx - a * p.noseW * 0.9, cy + b * 0.27, a * 0.03, b * 0.02, shade(skin, -0.4)); ell(cx + a * p.noseW * 0.9, cy + b * 0.27, a * 0.03, b * 0.02, shade(skin, -0.4));
  g.strokeStyle = '#b5404a'; g.lineWidth = S * 0.02; g.beginPath();
  for (let t = -1; t <= 1.001; t += 0.1) { const px = t * (0.24 + Math.max(0, p.smile) * 0.08); const y = cy + b * (0.48 - p.smile * px * px * 1.6); const x = cx + px * a; t === -1 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  if (p.stone) { g.globalAlpha = 0.25; for (let t = 0; t < 400; t++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * S, Math.random() * S, 3, 3); } g.globalAlpha = 1; }
  return c;
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = x => Math.round(clamp(f < 0 ? x * (1 + f) : x + (255 - x) * f, 0, 255));
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
