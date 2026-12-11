// Polyhedral dice (d8, d12, d20): sharp-edged geometry with a number atlas, plus a matching
// cannon ConvexPolyhedron. Faces are found by grouping three's triangles by normal, and
// opposite faces get numbers that add up to N+1, like real dice.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const BUILD = { d8: () => new THREE.OctahedronGeometry(0.66, 0), d12: () => new THREE.DodecahedronGeometry(0.64, 0), d20: () => new THREE.IcosahedronGeometry(0.7, 0) };
const cache = {};

export function polyInfo(type) {
  if (cache[type]) return cache[type];
  const g0 = BUILD[type](), g = g0.index ? g0.toNonIndexed() : g0, pos = g.attributes.position, nTri = pos.count / 3;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const faces = []; // {n, tris:[i], verts:[Vector3]}
  for (let t = 0; t < nTri; t++) {
    A.fromBufferAttribute(pos, t * 3); B.fromBufferAttribute(pos, t * 3 + 1); C.fromBufferAttribute(pos, t * 3 + 2);
    const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).normalize();
    let f = faces.find(f => f.n.dot(n) > 0.999);
    if (!f) { f = { n, tris: [], verts: [] }; faces.push(f); }
    f.tris.push(t);
    for (const v of [A, B, C]) if (!f.verts.some(w => w.distanceToSquared(v) < 1e-8)) f.verts.push(v.clone());
  }
  const N = faces.length;
  // numbering: opposite pairs sum to N+1
  const val = new Array(N).fill(0); let k = 1;
  for (let i = 0; i < N; i++) {
    if (val[i]) continue;
    const j = faces.findIndex((f, jj) => !val[jj] && jj !== i && f.n.dot(faces[i].n) < -0.999);
    val[i] = k; if (j >= 0) val[j] = N + 1 - k; k++;
  }
  // UVs: each face gets its own atlas cell
  const cols = Math.ceil(Math.sqrt(N)), rows = Math.ceil(N / cols);
  const uv = new Float32Array(pos.count * 2);
  faces.forEach((f, fi) => {
    const c = f.verts.reduce((a, v) => a.add(v), new THREE.Vector3()).divideScalar(f.verts.length);
    const u = new THREE.Vector3().subVectors(f.verts[0], c).normalize(), w = new THREE.Vector3().crossVectors(f.n, u);
    // rotate so the "up" of the number points at a vertex for triangles (looks like real d20s)
    const R = f.verts[0].distanceTo(c), cell = val[fi] - 1, cx = cell % cols, cy = Math.floor(cell / cols);
    for (const t of f.tris) for (let q = 0; q < 3; q++) {
      const vi = t * 3 + q; A.fromBufferAttribute(pos, vi).sub(c);
      const lx = A.dot(w) / R, ly = A.dot(u) / R; // number "up" = towards verts[0]
      uv[vi * 2] = (cx + 0.5 + lx * 0.5) / cols; uv[vi * 2 + 1] = 1 - (cy + 0.5 - ly * 0.5) / rows;
    }
    f.c = c;
  });
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // physics shape
  const uniq = [];
  const idx = v => { let i = uniq.findIndex(w => w.distanceToSquared(v) < 1e-8); if (i < 0) { uniq.push(v); i = uniq.length - 1; } return i; };
  const pfaces = faces.map(f => {
    const u = new THREE.Vector3().subVectors(f.verts[0], f.c).normalize(), w = new THREE.Vector3().crossVectors(f.n, u);
    return f.verts.map(v => ({ v, a: Math.atan2(new THREE.Vector3().subVectors(v, f.c).dot(w), new THREE.Vector3().subVectors(v, f.c).dot(u)) }))
      .sort((p, q) => p.a - q.a).map(p => idx(p.v));
  });
  const shape = () => new CANNON.ConvexPolyhedron({ vertices: uniq.map(v => new CANNON.Vec3(v.x, v.y, v.z)), faces: pfaces });
  return (cache[type] = { geo: g, N, cols, rows, normals: faces.map(f => f.n), values: val, shape, sides: faces[0].verts.length });
}

// Number atlas painted over the skin's base pattern.
export function numberAtlas(type, paintBase, ink, size = 1024) {
  const info = polyInfo(type), { N, cols, rows, sides } = info;
  const c = document.createElement('canvas'); c.width = size; c.height = Math.round(size * rows / cols);
  const g = c.getContext('2d'), cw = size / cols, ch = c.height / rows;
  paintBase(g, c.width, c.height);
  const ink2 = document.createElement('canvas'); ink2.width = c.width; ink2.height = c.height; const m = ink2.getContext('2d');
  m.fillStyle = '#000'; m.fillRect(0, 0, c.width, c.height);
  const fs = cw * (sides === 3 ? (N === 20 ? 0.3 : 0.36) : 0.36);
  for (let v = 1; v <= N; v++) {
    const cx = ((v - 1) % cols + 0.5) * cw, cy = (Math.floor((v - 1) / cols) + 0.5) * ch + (sides === 3 ? cw * 0.07 : 0);
    for (const [ctx, col] of [[g, ink], [m, '#fff']]) {
      ctx.fillStyle = col; ctx.font = `800 ${fs}px -apple-system,"Segoe UI",Roboto,Arial,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(v), cx, cy);
      if (v === 6 || v === 9) ctx.fillRect(cx - fs * 0.22, cy + fs * 0.42, fs * 0.44, fs * 0.08);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const e = new THREE.CanvasTexture(ink2);
  return { map: t, inkMask: e };
}
