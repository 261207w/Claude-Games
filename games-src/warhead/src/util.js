// Small helpers: random numbers, noise, maths.
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 2D value noise with smooth interpolation, tileable-free; seedable.
export function makeNoise(seed = 1) {
  const r = rng(seed), P = new Uint8Array(512), G = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; G[i] = r() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = P[i]; P[i] = P[j]; P[j] = t; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const v = (x, y) => G[P[P[x & 255] + (y & 255)]];
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  function fbm(x, y, oct = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
  return { n2, fbm };
}

// Box blur in place on an N x N float grid (separable, radius r), `passes` times.
export function blur(H, N, r, passes = 1, mask) {
  const T = new Float32Array(N * N);
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < N; j++) {
      let s = 0, c = 0; const row = j * N;
      for (let i = -r; i <= r; i++) { const k = clamp(i, 0, N - 1); s += H[row + k]; c++; }
      for (let i = 0; i < N; i++) {
        T[row + i] = s / c;
        const a = clamp(i - r, 0, N - 1), b = clamp(i + r + 1, 0, N - 1);
        s += H[row + b] - H[row + a];
      }
    }
    for (let i = 0; i < N; i++) {
      let s = 0, c = 0;
      for (let j = -r; j <= r; j++) { const k = clamp(j, 0, N - 1); s += T[k * N + i]; c++; }
      for (let j = 0; j < N; j++) {
        const o = j * N + i;
        const val = s / c;
        H[o] = mask ? H[o] + (val - H[o]) * mask[o] : val;
        const a = clamp(j - r, 0, N - 1), b = clamp(j + r + 1, 0, N - 1);
        s += T[b * N + i] - T[a * N + i];
      }
    }
  }
  return H;
}

// Chamfer distance (in cells) from cells where inside[o] is true.
export function distField(inside, N) {
  const D = new Float32Array(N * N), BIG = 1e9, d2 = 1.4142;
  for (let o = 0; o < N * N; o++) D[o] = inside[o] ? 0 : BIG;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i; let v = D[o];
    if (i > 0) v = Math.min(v, D[o - 1] + 1);
    if (j > 0) { v = Math.min(v, D[o - N] + 1); if (i > 0) v = Math.min(v, D[o - N - 1] + d2); if (i < N - 1) v = Math.min(v, D[o - N + 1] + d2); }
    D[o] = v;
  }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) {
    const o = j * N + i; let v = D[o];
    if (i < N - 1) v = Math.min(v, D[o + 1] + 1);
    if (j < N - 1) { v = Math.min(v, D[o + N] + 1); if (i < N - 1) v = Math.min(v, D[o + N + 1] + d2); if (i > 0) v = Math.min(v, D[o + N - 1] + d2); }
    D[o] = v;
  }
  return D;
}

// Push-pull fill: values where mask=1 are kept, holes get a smooth extrapolation.
export function pushPull(V, M, N) {
  if (N <= 2) { let s = 0, c = 0; for (let o = 0; o < N * N; o++) if (M[o] > 0) { s += V[o] * M[o]; c += M[o]; } const a = c ? s / c : 0; const R = new Float32Array(N * N); for (let o = 0; o < N * N; o++) R[o] = M[o] > 0 ? V[o] : a; return R; }
  const n = Math.ceil(N / 2), v2 = new Float32Array(n * n), m2 = new Float32Array(n * n);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, p = (j >> 1) * n + (i >> 1);
    v2[p] += V[o] * M[o]; m2[p] += M[o];
  }
  for (let p = 0; p < n * n; p++) { if (m2[p] > 0) { v2[p] /= m2[p]; m2[p] = Math.min(1, m2[p]); } }
  const f = pushPull(v2, m2, n), R = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i;
    // bilinear upsample
    const x = Math.min(n - 1, Math.max(0, (i - 0.5) / 2)), y = Math.min(n - 1, Math.max(0, (j - 0.5) / 2));
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(n - 1, x0 + 1), y1 = Math.min(n - 1, y0 + 1), fx = x - x0, fy = y - y0;
    const up = (f[y0 * n + x0] * (1 - fx) + f[y0 * n + x1] * fx) * (1 - fy) + (f[y1 * n + x0] * (1 - fx) + f[y1 * n + x1] * fx) * fy;
    R[o] = M[o] >= 1 ? V[o] : up * (1 - M[o]) + V[o] * M[o];
  }
  return R;
}
