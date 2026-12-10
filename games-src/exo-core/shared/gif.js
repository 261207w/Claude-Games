// Tiny GIF writer (no libraries): fixed 6x7x6 colour palette, LZW compression. frames = [{ w, h, idx: Uint8Array }], delay in 1/100 s
(function (root) {
  const PAL = (() => { const p = new Uint8Array(768); let n = 0; for (let r = 0; r < 6; r++) for (let g = 0; g < 7; g++) for (let b = 0; b < 6; b++) { p[n * 3] = Math.round(r * 51); p[n * 3 + 1] = Math.round(g * 42.5); p[n * 3 + 2] = Math.round(b * 51); n++; } return p; })();
  // RGBA pixels -> palette indexes
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function quantize(rgba, w, h) { // ordered dithering hides the banding a small palette gives on smooth dark gradients
    const out = new Uint8Array(w * h), cl = (v, m) => (v < 0 ? 0 : v > m ? m : v);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) { const i = j * 4, d = BAY[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
      out[j] = cl(Math.round(rgba[i] / 51 + d), 5) * 42 + cl(Math.round(rgba[i + 1] / 42.5 + d), 6) * 6 + cl(Math.round(rgba[i + 2] / 51 + d), 5); }
    return out;
  }
  function lzw(idx) {
    const clear = 256, eoi = 257, out = []; let cur = 0, nb = 0, size = 9, next = 258, dict = new Map();
    const emit = (c) => { cur |= c << nb; nb += size; while (nb >= 8) { out.push(cur & 255); cur >>>= 8; nb -= 8; } };
    emit(clear); let prefix = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], key = (prefix << 8) | k, v = dict.get(key);
      if (v !== undefined) prefix = v;
      else { emit(prefix); if (next < 4096) { dict.set(key, next++); if (next - 1 === (1 << size) && size < 12) size++; } else { emit(clear); dict.clear(); size = 9; next = 258; } prefix = k; }
    }
    emit(prefix); emit(eoi); if (nb > 0) out.push(cur & 255); return out;
  }
  // ---- adaptive palette: frames are kept as dithered 5-bit-per-channel colours while recording, a 256-colour palette is fitted to all of them at the end (median cut)
  function pack(rgba, w, h, hist) {
    const out = new Uint16Array(w * h), cl = (v) => (v < 0 ? 0 : v > 31 ? 31 : v);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) { const i = j * 4, d = BAY[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
      const v = (cl(Math.round(rgba[i] / 8.226 + d * 0.9)) << 10) | (cl(Math.round(rgba[i + 1] / 8.226 + d * 0.9)) << 5) | cl(Math.round(rgba[i + 2] / 8.226 + d * 0.9)); out[j] = v; hist[v]++; }
    return out;
  }
  function fitPalette(hist) {
    const ids = []; for (let i = 0; i < 32768; i++) if (hist[i]) ids.push(i);
    const ch = (c, k) => (c >> (10 - 5 * k)) & 31; let boxes = [ids];
    while (boxes.length < 256) {
      let bi = -1, bs = 0, bk = 0;
      boxes.forEach((b, i) => { if (b.length < 2) return; for (let k = 0; k < 3; k++) { let lo = 31, hi = 0, pop = 0; for (const c of b) { const v = ch(c, k); if (v < lo) lo = v; if (v > hi) hi = v; pop += hist[c]; } const sc = (hi - lo) * Math.sqrt(pop); if (sc > bs) { bs = sc; bi = i; bk = k; } } });
      if (bi < 0) break; const b = boxes[bi]; b.sort((a, z) => ch(a, bk) - ch(z, bk)); let tot = 0; for (const c of b) tot += hist[c]; let acc = 0, cut = 1; for (let i = 0; i < b.length - 1; i++) { acc += hist[b[i]]; cut = i + 1; if (acc >= tot / 2) break; }
      boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
    }
    const pal = new Uint8Array(768); boxes.forEach((b, i) => { let r = 0, g = 0, bl = 0, n = 0; for (const c of b) { const hc = hist[c]; r += ch(c, 0) * hc; g += ch(c, 1) * hc; bl += ch(c, 2) * hc; n += hc; } n = n || 1; pal[i * 3] = Math.round((r / n) * 8.226); pal[i * 3 + 1] = Math.round((g / n) * 8.226); pal[i * 3 + 2] = Math.round((bl / n) * 8.226); });
    const lut = new Uint8Array(32768), np = boxes.length;
    for (let c = 0; c < 32768; c++) { const r = ((c >> 10) & 31) * 8.226, g = ((c >> 5) & 31) * 8.226, b = (c & 31) * 8.226; let best = 0, bd = 1e9; for (let i = 0; i < np; i++) { const dr = r - pal[i * 3], dg = g - pal[i * 3 + 1], db = b - pal[i * 3 + 2], d = dr * dr * 0.9 + dg * dg * 1.2 + db * db * 0.7; if (d < bd) { bd = d; best = i; } } lut[c] = best; }
    return { pal, lut };
  }
  function toIndexed(frames555, hist) { const { pal, lut } = fitPalette(hist); return { pal, frames: frames555.map((f) => { const idx = new Uint8Array(f.px.length); for (let i = 0; i < idx.length; i++) idx[i] = lut[f.px[i]]; return { w: f.w, h: f.h, idx }; }) }; }
  function encode(frames, delay, palette) { const PALL = palette || PAL;
    const w = frames[0].w, h = frames[0].h, b = []; const u16 = (n) => b.push(n & 255, (n >> 8) & 255);
    for (const c of "GIF89a") b.push(c.charCodeAt(0)); u16(w); u16(h); b.push(0xf7, 0, 0); for (let i = 0; i < 768; i++) b.push(PALL[i]);
    b.push(0x21, 0xff, 11); for (const c of "NETSCAPE2.0") b.push(c.charCodeAt(0)); b.push(3, 1, 0, 0, 0);
    for (const f of frames) { b.push(0x21, 0xf9, 4, 0, delay & 255, (delay >> 8) & 255, 0, 0); b.push(0x2c); u16(0); u16(0); u16(w); u16(h); b.push(0, 8); const d = lzw(f.idx); for (let i = 0; i < d.length; i += 255) { const n = Math.min(255, d.length - i); b.push(n); for (let j = 0; j < n; j++) b.push(d[i + j]); } b.push(0); }
    b.push(0x3b); return new Uint8Array(b);
  }
  const api = { encode, quantize, pack, toIndexed };
  if (typeof module !== "undefined") module.exports = api; else root.GyreGif = api;
})(typeof window !== "undefined" ? window : globalThis);
