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
  const MASK = { R: 1, G: 2, B: 4, Y: 3, M: 5, C: 6, W: 7 };
  const MASK_NAME = { 1: "Red", 2: "Green", 4: "Blue", 3: "Yellow", 5: "Magenta", 6: "Cyan", 7: "White" };
  const MASK_RGB = {
    1: [255, 45, 45], 2: [40, 255, 80], 4: [60, 110, 255],
    3: [255, 235, 60], 5: [255, 60, 230], 6: [60, 240, 255], 7: [255, 255, 255],
  };
  const PRISM_SIDE = 110, MIRROR_LEN = 110, FILTER_LEN = 96, TARGET_R = 26;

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
    } else if (p.type === "mirror" || p.type === "filter") {
      const L = (p.type === "mirror" ? MIRROR_LEN : FILTER_LEN) / 2;
      const c = Math.cos(p.a), s = Math.sin(p.a);
      out.push({ ax: p.x - c * L, ay: p.y - s * L, bx: p.x + c * L, by: p.y + s * L, kind: p.type, pid, mask: MASK[p.color || "W"] });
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
    pieces.forEach((p, i) => segs.push(...pieceSegs(p, i)));
    return segs;
  }

  // Trace all light. Returns beam segments and what colour reached each target.
  function trace(level, pieces) {
    const segs = buildSegs(level, pieces);
    const targets = level.targets.map(t => ({ x: t.x, y: t.y, need: MASK[t.need], got: 0 }));
    const beams = [];
    const stack = [];
    for (const s of level.sources) {
      const [dx, dy] = sourceDir(s);
      stack.push({ x: s.x + dx * 22, y: s.y + dy * 22, dx, dy, mask: MASK[s.color || "W"], inside: -1, depth: 0, last: null });
    }
    let budget = 800;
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
      beams.push({ x1: r.x, y1: r.y, x2: ex, y2: ey, mask: r.mask, inside: r.inside >= 0 });
      if (hitT >= 0) { targets[hitT].got |= r.mask; continue; }
      if (!hit || r.depth > 60) continue;
      const nd = r.depth + 1;
      if (hit.kind === "mirror") {
        let nx = -(hit.by - hit.ay), ny = hit.bx - hit.ax;
        const l = Math.hypot(nx, ny); nx /= l; ny /= l;
        const d = r.dx * nx + r.dy * ny;
        stack.push({ x: ex, y: ey, dx: r.dx - 2 * d * nx, dy: r.dy - 2 * d * ny, mask: r.mask, inside: r.inside, depth: nd, last: hit });
      } else if (hit.kind === "filter") {
        const m = r.mask & hit.mask;
        if (m) stack.push({ x: ex, y: ey, dx: r.dx, dy: r.dy, mask: m, inside: r.inside, depth: nd, last: hit });
      } else if (hit.kind === "glass") {
        const entering = r.inside !== hit.pid;
        for (const c of CH) {
          if (!(r.mask & c.bit)) continue;
          const n = N_OF[c.bit];
          const n1 = entering ? 1 : n, n2 = entering ? n : 1;
          let nx = hit.nx, ny = hit.ny;
          if (r.dx * nx + r.dy * ny > 0) { nx = -nx; ny = -ny; } // normal against the ray
          const eta = n1 / n2, cosi = -(r.dx * nx + r.dy * ny);
          const k = 1 - eta * eta * (1 - cosi * cosi);
          if (k < 0) { // total internal reflection
            stack.push({ x: ex, y: ey, dx: r.dx + 2 * cosi * nx, dy: r.dy + 2 * cosi * ny, mask: c.bit, inside: r.inside, depth: nd, last: hit });
          } else {
            const f = eta * cosi - Math.sqrt(k);
            let tx = eta * r.dx + f * nx, ty = eta * r.dy + f * ny;
            const l = Math.hypot(tx, ty); tx /= l; ty /= l;
            stack.push({ x: ex, y: ey, dx: tx, dy: ty, mask: c.bit, inside: entering ? hit.pid : -1, depth: nd, last: hit });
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
      if (j !== i && Math.hypot(x - pieces[j].x, y - pieces[j].y) < 64) return false;
    }
    return true;
  }

  return { W, H, CH, MASK, MASK_NAME, MASK_RGB, PRISM_SIDE, MIRROR_LEN, FILTER_LEN, TARGET_R, pieceSegs, trace, validPos, clampPiece, CAUCHY_A, CAUCHY_B };
})();
if (typeof module !== "undefined") module.exports = PL;
