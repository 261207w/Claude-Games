// Prism Lab physics engine: 2D ray optics with dispersion.
// Light is modelled as three channels (red 650nm, green 532nm, blue 450nm).
// White = all three. Glass refractive index follows Cauchy's equation n = A + B/λ²,
// exaggerated so the colours fan out enough to see on a phone screen.
const PL = (() => {
  const W = 1000, H = 700;
  const CAUCHY_A = 1.3803, CAUCHY_B = 0.05056; // λ in micrometres
  const CH = [
    { bit: 1, name: "Red", nm: 650 },
    { bit: 2, name: "Green", nm: 532 },
    { bit: 4, name: "Blue", nm: 450 },
  ];
  CH.forEach(c => { const l = c.nm / 1000; c.n = CAUCHY_A + CAUCHY_B / (l * l); });
  const N_OF = { 1: CH[0].n, 2: CH[1].n, 4: CH[2].n };
  const nOfNm = nm => { const l = nm / 1000; return CAUCHY_A + CAUCHY_B / (l * l); };
  // Visible-spectrum colour for a wavelength (approximation), used only for drawing.
  function nmToRgb(nm) {
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
    else r = 1;
    const f = nm < 420 ? 0.4 + 0.6 * (nm - 380) / 40 : nm > 680 ? 0.4 + 0.6 * (750 - nm) / 70 : 1;
    return [r, g, b].map(v => Math.round(255 * Math.pow(v * f, 0.8)));
  }
  // Extra wavelengths drawn between and around the 3 primaries so prisms show a smooth rainbow.
  // They don't count for targets: gameplay still uses red, green and blue only.
  const BANDS = [];
  for (let k = 0; k < 24; k++) {
    const nm = 690 - k * (690 - 420) / 23;
    BANDS.push({ nm, bit: nm >= 590 ? 1 : nm >= 490 ? 2 : 4, rgb: nmToRgb(nm) });
  }
  const MASK = { R: 1, G: 2, B: 4, Y: 3, M: 5, C: 6, W: 7 };
  const MASK_NAME = { 1: "Red", 2: "Green", 4: "Blue", 3: "Yellow", 5: "Magenta", 6: "Cyan", 7: "White" };
  const MASK_RGB = {
    1: [255, 45, 45], 2: [40, 255, 80], 4: [60, 110, 255],
    3: [255, 235, 60], 5: [255, 60, 230], 6: [60, 240, 255], 7: [255, 255, 255],
  };
  const PRISM_SIDE = 110, MIRROR_LEN = 110, FILTER_LEN = 96, TARGET_R = 26, SPLIT_LEN = 100, LENS_LEN = 104, LENS_F = 160;

  // Geometry of a piece: list of segments.
  function pieceSegs(p, pid) {
    const out = [];
    if (p.type === "prism") {
      const r = PRISM_SIDE / Math.sqrt(3), v = [];
      for (let k = 0; k < 3; k++) {
        const a = p.a - Math.PI / 2 + k * 2 * Math.PI / 3;
        v.push([p.x + r * Math.cos(a), p.y + r * Math.sin(a)]);
      }
      for (let k = 0; k < 3; k++) {
        const A = v[k], B = v[(k + 1) % 3];
        // outward normal: points away from centroid
        let nx = B[1] - A[1], ny = -(B[0] - A[0]);
        const l = Math.hypot(nx, ny); nx /= l; ny /= l;
        const mx = (A[0] + B[0]) / 2 - p.x, my = (A[1] + B[1]) / 2 - p.y;
        if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
        out.push({ ax: A[0], ay: A[1], bx: B[0], by: B[1], kind: "glass", pid, nx, ny });
      }
    } else if (p.type === "mirror" || p.type === "filter" || p.type === "splitter" || p.type === "lens") {
      const L = { mirror: MIRROR_LEN, filter: FILTER_LEN, splitter: SPLIT_LEN, lens: LENS_LEN }[p.type] / 2;
      const c = Math.cos(p.a), s = Math.sin(p.a);
      out.push({ ax: p.x - c * L, ay: p.y - s * L, bx: p.x + c * L, by: p.y + s * L, kind: p.type, pid, mask: MASK[p.color || "W"],
        cx: p.x, cy: p.y, tx: c, ty: s, f: p.type === "lens" ? (p.concave ? -LENS_F : LENS_F) : 0 });
    }
    return out;
  }

  function wallSegs(w) {
    const x1 = w.x, y1 = w.y, x2 = w.x + w.w, y2 = w.y + w.h;
    return [[x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]]
      .map(([ax, ay, bx, by]) => ({ ax, ay, bx, by, kind: "wall" }));
  }

  function raySeg(r, s) {
    const ex = s.bx - s.ax, ey = s.by - s.ay;
    const den = r.dx * ey - r.dy * ex;
    if (Math.abs(den) < 1e-12) return Infinity;
    const qx = s.ax - r.x, qy = s.ay - r.y;
    const t = (qx * ey - qy * ex) / den;
    const u = (qx * r.dy - qy * r.dx) / den;
    if (u < -1e-9 || u > 1 + 1e-9 || t < 1e-4) return Infinity;
    return t;
  }

  function rayCircle(r, cx, cy, rad) {
    const fx = r.x - cx, fy = r.y - cy;
    const b = fx * r.dx + fy * r.dy, c = fx * fx + fy * fy - rad * rad;
    const disc = b * b - c;
    if (disc < 0) return Infinity;
    const sq = Math.sqrt(disc);
    let t = -b - sq;
    if (t < 1e-4) t = -b + sq;
    return t < 1e-4 ? Infinity : t;
  }

  function sourceDir(s) { return [Math.cos(s.a), Math.sin(s.a)]; }

  function buildSegs(level, pieces) {
    const segs = [];
    segs.push(...wallSegs({ x: 0, y: 0, w: W, h: H }));
    (level.walls || []).forEach(w => segs.push(...wallSegs(w)));
    pieces.forEach((p, i) => { if (!p.off) segs.push(...pieceSegs(p, i)); });
    return segs;
  }

  // Trace all light. Returns beam segments and what colour reached each target.
  function trace(level, pieces, visual) {
    const segs = buildSegs(level, pieces);
    const tlist = level.targets.concat(pieces.filter(p => p.type === "target" && !p.off));
    const targets = tlist.map(t => ({ x: t.x, y: t.y, need: MASK[t.need], got: 0 }));
    const beams = [];
    const stack = [];
    for (const s of level.sources.concat(pieces.filter(p => p.type === "source" && !p.off))) {
      const [dx, dy] = sourceDir(s);
      const m = MASK[s.color || "W"];
      const one = CH.find(c => c.bit === m);
      stack.push({ x: s.x + dx * 26, y: s.y + dy * 26, dx, dy, mask: m, nm: one ? one.nm : 0, vb: 0, fan: 0, seq: 0, inside: -1, depth: 0, splits: 0, last: null });
    }
    let budget = visual ? 6000 : 800, fans = 0;
    while (stack.length && budget-- > 0) {
      const r = stack.pop();
      let best = Infinity, hit = null, hitT = -1;
      for (const s of segs) {
        if (s === r.last) continue;
        const t = raySeg(r, s);
        if (t < best) { best = t; hit = s; hitT = -1; }
      }
      if (r.inside < 0) {
        for (let i = 0; i < targets.length; i++) {
          const t = rayCircle(r, targets[i].x, targets[i].y, TARGET_R);
          if (t < best) { best = t; hit = null; hitT = i; }
        }
      }
      if (best === Infinity) continue;
      const ex = r.x + r.dx * best, ey = r.y + r.dy * best;
      beams.push({ x1: r.x, y1: r.y, x2: ex, y2: ey, mask: r.mask, inside: r.inside >= 0, band: r.vb ? r.nm : 0, half: !!r.half, fan: r.fan, seq: r.seq, s0: r.last, s1: hit || hitT });
      if (hitT >= 0) { targets[hitT].got |= r.mask; continue; }
      if (!hit || r.depth > 60) continue;
      const nd = r.depth + 1;
      if (hit.kind === "mirror") {
        let nx = -(hit.by - hit.ay), ny = hit.bx - hit.ax;
        const l = Math.hypot(nx, ny); nx /= l; ny /= l;
        const d = r.dx * nx + r.dy * ny;
        stack.push({ ...r, x: ex, y: ey, dx: r.dx - 2 * d * nx, dy: r.dy - 2 * d * ny, depth: nd, seq: r.seq + 1, last: hit });
      } else if (hit.kind === "splitter") { // half-silvered mirror: light goes both ways
        let nx = -(hit.by - hit.ay), ny = hit.bx - hit.ax;
        const l = Math.hypot(nx, ny); nx /= l; ny /= l;
        const d = r.dx * nx + r.dy * ny;
        stack.push({ ...r, x: ex, y: ey, depth: nd, seq: r.seq + 1, last: hit, splits: r.splits + 1, half: true });
        if (r.splits < 6) stack.push({ ...r, x: ex, y: ey, dx: r.dx - 2 * d * nx, dy: r.dy - 2 * d * ny, depth: nd, seq: r.seq + 1, last: hit, splits: r.splits + 1, half: true, fan: r.fan ? r.fan + 0.5 : 0 });
      } else if (hit.kind === "lens") { // thin lens: bend by -h/f, h = distance from the lens centre
        let nx = -hit.ty, ny = hit.tx;
        let dn = r.dx * nx + r.dy * ny;
        if (dn < 0) { nx = -nx; ny = -ny; dn = -dn; }
        const dt = r.dx * hit.tx + r.dy * hit.ty, h = (ex - hit.cx) * hit.tx + (ey - hit.cy) * hit.ty;
        const sl = dt / Math.max(dn, 1e-6) - h / hit.f;
        let qx = nx + hit.tx * sl, qy = ny + hit.ty * sl;
        const ql = Math.hypot(qx, qy); qx /= ql; qy /= ql;
        stack.push({ ...r, x: ex, y: ey, dx: qx, dy: qy, depth: nd, seq: r.seq + 1, last: hit });
      } else if (hit.kind === "filter") {
        if (r.vb) { if (r.vb & hit.mask) stack.push({ ...r, x: ex, y: ey, depth: nd, seq: r.seq + 1, last: hit }); }
        else {
          const m = r.mask & hit.mask;
          const one = CH.find(c => c.bit === m);
          if (m) stack.push({ ...r, x: ex, y: ey, mask: m, nm: one ? one.nm : 0, depth: nd, seq: r.seq + 1, last: hit });
        }
      } else if (hit.kind === "glass") {
        const entering = r.inside !== hit.pid;
        let kids;
        if (r.nm) kids = [{ mask: r.mask, nm: r.nm, vb: r.vb, fan: r.fan, seq: r.seq + 1 }];
        else {
          kids = CH.filter(c => r.mask & c.bit).map(c => ({ mask: c.bit, nm: c.nm, vb: 0, fan: 0, seq: 0 }));
          const fid = ++fans;
          const vstep = visual === true ? 1 : visual | 0; // draw every nth extra wavelength (graphics quality)
          if (vstep) BANDS.forEach((b, k) => { if ((k % vstep === 0 || k === BANDS.length - 1) && (b.bit & r.mask)) kids.push({ mask: 0, nm: b.nm, vb: b.bit, fan: fid, seq: 0 }); });
        }
        for (const c of kids) {
          const n = nOfNm(c.nm);
          const n1 = entering ? 1 : n, n2 = entering ? n : 1;
          let nx = hit.nx, ny = hit.ny;
          if (r.dx * nx + r.dy * ny > 0) { nx = -nx; ny = -ny; } // normal against the ray
          const eta = n1 / n2, cosi = -(r.dx * nx + r.dy * ny);
          const k = 1 - eta * eta * (1 - cosi * cosi);
          if (k < 0) { // total internal reflection
            stack.push({ x: ex, y: ey, dx: r.dx + 2 * cosi * nx, dy: r.dy + 2 * cosi * ny, mask: c.mask, nm: c.nm, vb: c.vb, fan: c.fan, seq: c.seq, splits: r.splits, half: r.half, inside: r.inside, depth: nd, last: hit });
          } else {
            const f = eta * cosi - Math.sqrt(k);
            let tx = eta * r.dx + f * nx, ty = eta * r.dy + f * ny;
            const l = Math.hypot(tx, ty); tx /= l; ty /= l;
            stack.push({ x: ex, y: ey, dx: tx, dy: ty, mask: c.mask, nm: c.nm, vb: c.vb, fan: c.fan, seq: c.seq, splits: r.splits, half: r.half, inside: entering ? hit.pid : -1, depth: nd, last: hit });
          }
        }
      }
    }
    // merge same-mask beams that a white ray would draw separately is unnecessary; return
    targets.forEach(t => { t.ok = t.got === t.need; });
    return { beams, targets };
  }

  function clampPiece(p) {
    p.x = Math.max(45, Math.min(W - 45, p.x));
    p.y = Math.max(45, Math.min(H - 45, p.y));
  }

  // Is this position allowed for piece i?
  function validPos(level, pieces, i, x, y) {
    if (x < 45 || x > W - 45 || y < 45 || y > H - 45) return false;
    for (const w of level.walls || []) {
      if (x > w.x - 38 && x < w.x + w.w + 38 && y > w.y - 38 && y < w.y + w.h + 38) return false;
    }
    for (const t of level.targets) if (Math.hypot(x - t.x, y - t.y) < 62) return false;
    for (const s of level.sources) if (Math.hypot(x - s.x, y - s.y) < 62) return false;
    for (let j = 0; j < pieces.length; j++) {
      if (j !== i && !pieces[j].off && Math.hypot(x - pieces[j].x, y - pieces[j].y) < 64) return false;
    }
    return true;
  }

  return { W, H, CH, BANDS, nmToRgb, SPLIT_LEN, LENS_LEN, LENS_F, MASK, MASK_NAME, MASK_RGB, PRISM_SIDE, MIRROR_LEN, FILTER_LEN, TARGET_R, pieceSegs, trace, validPos, clampPiece, CAUCHY_A, CAUCHY_B };
})();
if (typeof module !== "undefined") module.exports = PL;
