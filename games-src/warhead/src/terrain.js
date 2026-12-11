// The island: heightmap mesh, land/photo shader, craters, brushes.
import * as THREE from 'three';
import { SEABED } from './heads.js';

export function noiseTexture(size = 256) {
  // tileable value noise, 4 channels at different base frequencies, 3 octaves each
  const data = new Uint8Array(size * size * 4);
  const freqs = [6, 12, 24, 48];
  for (let c = 0; c < 4; c++) {
    const oct = [0, 1, 2].map(o => { const f = freqs[c] << o, g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = Math.random(); return { f, g }; });
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let s = 0, a = 0.6, tot = 0;
      for (const { f, g } of oct) {
        const x = (i / size) * f, y = (j / size) * f, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
        const v = (X, Y) => g[(Y % f) * f + (X % f)];
        s += a * (v(xi, yi) * (1 - u) * (1 - w) + v(xi + 1, yi) * u * (1 - w) + v(xi, yi + 1) * (1 - u) * w + v(xi + 1, yi + 1) * u * w);
        tot += a; a *= 0.5;
      }
      data[(j * size + i) * 4 + c] = Math.round((s / tot) * 255);
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export class Terrain {
  constructor(scene, U, S = 120) {
    this.scene = scene; this.U = U; this.S = S; this.N = 0; this.mesh = null;
    this.photoTex = null;
  }
  build(H, N) {
    this.N = N; this.H = H; this.dx = this.S / (N - 1);
    this.paint = new Uint8Array(N * N * 4);
    if (this.mesh) { this.mesh.geometry.dispose(); this.scene.remove(this.mesh); }
    const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; pos[o * 3] = (i / (N - 1) - 0.5) * this.S; pos[o * 3 + 2] = (j / (N - 1) - 0.5) * this.S; }
    const idx = new Uint32Array((N - 1) * (N - 1) * 6); let k = 0;
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), this.S * 0.75);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-this.S / 2, SEABED - 6, -this.S / 2), new THREE.Vector3(this.S / 2, 40, this.S / 2));
    this.geo = g;
    if (!this.mat) this.mat = this.makeMaterial();
    this.paintTex = new THREE.DataTexture(this.paint, N, N, THREE.RGBAFormat); this.paintTex.magFilter = this.paintTex.minFilter = THREE.LinearFilter; this.paintTex.needsUpdate = true;
    this.half = new Uint16Array(N * N);
    this.hTex = new THREE.DataTexture(this.half, N, N, THREE.RedFormat, THREE.HalfFloatType); this.hTex.magFilter = this.hTex.minFilter = THREE.LinearFilter;
    this.U.uPaint.value = this.paintTex; this.U.uHeight.value = this.hTex;
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
    this.refresh();
    let mx = 0; for (let o = 0; o < N * N; o++) mx = Math.max(mx, H[o]);
    this.maxH = mx; this.U.uSnowLine.value = Math.max(9, mx * 0.78);
    this.land0 = this.landCount();
  }
  makeMaterial() {
    const U = this.U;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uNoise: U.uNoise, uPaint: U.uPaint, uPhoto: U.uPhoto, uS: U.uS, uPhotoMix: U.uPhotoMix, uSnowLine: U.uSnowLine, uTime: U.uTime, uSnowCover: U.uSnowCover, uStone: U.uStone, uSunI: U.uSunI });
      sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
      sh.fragmentShader = `varying vec3 vWP; varying vec3 vWN;
        uniform sampler2D uNoise, uPaint, uPhoto; uniform float uS, uPhotoMix, uSnowLine, uTime, uSnowCover, uStone, uSunI;
        vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 puv = vWP.xz / uS + 0.5;
        vec4 pt = texture2D(uPaint, puv);
        float h = vWP.y, slope = 1.0 - clamp(vWN.y, 0., 1.);
        float n1 = texture2D(uNoise, vWP.xz * 0.03).r, n2 = texture2D(uNoise, vWP.xz * 0.19).g, n3 = texture2D(uNoise, vWP.xz * 0.8).b;
        vec3 sand = mix(vec3(.88,.78,.56), vec3(.97,.9,.7), n2);
        vec3 wet = vec3(.62,.54,.40);
        vec3 bed = mix(vec3(.60,.58,.44), vec3(.30,.44,.40), smoothstep(-1., -7., h));
        vec3 grass = mix(vec3(.27,.52,.18), vec3(.50,.68,.26), n1); grass = mix(grass, vec3(.20,.40,.15), smoothstep(.45,.8,n2) * .6);
        vec3 rock = mix(vec3(.44,.40,.37), vec3(.64,.60,.54), n2 * .7 + n3 * .3);
        vec3 c = h < 0.25 ? mix(wet, bed, smoothstep(0.2, -2.0, h)) : sand;
        c = mix(c, grass, smoothstep(0.75, 1.5, h + (n1 - .5) * 1.4));
        c = mix(c, rock, smoothstep(.40, .62, slope + (n2 - .5) * .25) * smoothstep(-0.5, 1.2, h));
        float sl = mix(uSnowLine, 1.6, uSnowCover) + (n1 - .5) * 2.5;
        c = mix(c, vec3(.95,.97,1.), smoothstep(sl, sl + 1.2, h) * (1.0 - smoothstep(.55, .85, slope)));
        c = mix(c, rock * vec3(1.06, 1.0, .94), uStone * smoothstep(0.8, 1.8, h) * (1.0 - smoothstep(sl, sl + 1.2, h)));
        vec3 ph = texture2D(uPhoto, vec2(puv.x, 1.0 - puv.y)).rgb;
        c = mix(c, ph * (h < 0.0 ? .8 : 1.0), uPhotoMix * smoothstep(-3.0, 0.4, h));
        float spk = step(.70, texture2D(uNoise, vWP.xz * 2.1).a);
        vec3 flc = n3 < .38 ? vec3(1., .45, .7) : n3 < .62 ? vec3(1., .86, .25) : vec3(1.);
        c = mix(c, vec3(.26,.58,.2), pt.b * .75); c = mix(c, flc, pt.b * spk);
        vec3 pc = mix(vec3(.80,.72,.57), vec3(.62,.55,.44), step(.56, texture2D(uNoise, vWP.xz * 1.3).r));
        c = mix(c, pc, smoothstep(.25, .6, pt.g));
        c = mix(c, hue(n1 * 3.0 + vWP.x * .03) * .9 + .1, pt.a * .9);
        c = mix(c, vec3(.09,.075,.065) + n3 * .06, pt.r * .92);
        diffuseColor.rgb = c;
      `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float c1 = texture2D(uNoise, vWP.xz * .045 + vec2(uTime * .012, 0.)).r, c2 = texture2D(uNoise, vWP.xz * .055 - vec2(0., uTime * .015)).g;
          float cs = pow(clamp(1.0 - abs(c1 - c2) * 5.0, 0., 1.), 5.0);
          totalEmissiveRadiance += vec3(.55,.85,1.) * cs * .32 * smoothstep(0., -0.6, vWP.y) * exp(vWP.y * .22) * uSunI; }`);
    };
    return m;
  }
  refresh(i0 = 0, j0 = 0, i1 = this.N - 1, j1 = this.N - 1) {
    const N = this.N, H = this.H, pos = this.geo.attributes.position.array, nor = this.geo.attributes.normal.array, d2 = 2 * this.dx;
    i0 = Math.max(0, i0 - 1); j0 = Math.max(0, j0 - 1); i1 = Math.min(N - 1, i1 + 1); j1 = Math.min(N - 1, j1 + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = j * N + i;
      pos[o * 3 + 1] = H[o];
      const l = H[i > 0 ? o - 1 : o], r = H[i < N - 1 ? o + 1 : o], u = H[j > 0 ? o - N : o], d = H[j < N - 1 ? o + N : o];
      let nx = l - r, ny = d2, nz = u - d; const L = Math.hypot(nx, ny, nz); nor[o * 3] = nx / L; nor[o * 3 + 1] = ny / L; nor[o * 3 + 2] = nz / L;
      this.half[o] = THREE.DataUtils.toHalfFloat(H[o]);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    this.hTex.needsUpdate = true; this.paintTex.needsUpdate = true;
  }
  toCell(x, z) { return [(x / this.S + 0.5) * (this.N - 1), (z / this.S + 0.5) * (this.N - 1)]; }
  toWorld(i, j) { return [(i / (this.N - 1) - 0.5) * this.S, (j / (this.N - 1) - 0.5) * this.S]; }
  heightAt(x, z) {
    const N = this.N; let [fi, fj] = this.toCell(x, z);
    if (fi < 0 || fj < 0 || fi > N - 1 || fj > N - 1) return SEABED - 1;
    const i = Math.min(N - 2, Math.floor(fi)), j = Math.min(N - 2, Math.floor(fj)), u = fi - i, v = fj - j, H = this.H, o = j * N + i;
    return (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + N] * (1 - u) + H[o + N + 1] * u) * v;
  }
  slopeAt(x, z) { const e = 0.8; return Math.hypot(this.heightAt(x + e, z) - this.heightAt(x - e, z), this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e); }
  // visit cells within radius rr (world) of x,z; fn(o, d(world), i, j)
  each(x, z, rr, fn) {
    const N = this.N, [ci, cj] = this.toCell(x, z), rc = rr / this.dx;
    const i0 = Math.max(0, Math.floor(ci - rc)), i1 = Math.min(N - 1, Math.ceil(ci + rc)), j0 = Math.max(0, Math.floor(cj - rc)), j1 = Math.min(N - 1, Math.ceil(cj + rc));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i - ci, j - cj) * this.dx; if (d <= rr) fn(j * N + i, d, i, j); }
    return [i0, j0, i1, j1];
  }
  crater(x, z, r, depth, rim = 0.25, scorch = true) {
    const H = this.H, P = this.paint;
    const b = this.each(x, z, r * 1.6, (o, d) => {
      const t = d / r;
      if (t < 1) H[o] = Math.max(SEABED - 5, H[o] - depth * (1 - t * t) * (0.85 + 0.15 * Math.random()));
      H[o] += rim * depth * Math.exp(-(((t - 1.02) / 0.2) ** 2));
      if (t < 1) { P[o * 4 + 1] *= t; P[o * 4 + 2] *= t; }
      if (scorch) P[o * 4] = Math.max(P[o * 4], Math.min(255, 255 * (1.45 - t) * 1.1));
    });
    this.refresh(...b); return b;
  }
  shaft(x, z, r, depth) {
    const H = this.H, P = this.paint;
    const b = this.each(x, z, r * 1.8, (o, d) => {
      const t = d / r;
      if (t < 1) H[o] = Math.max(SEABED - 6, H[o] - depth * (1 - Math.pow(t, 6)));
      else H[o] -= depth * 0.15 * Math.exp(-(((t - 1) / 0.3) ** 2));
      P[o * 4] = Math.max(P[o * 4], Math.min(255, 255 * (1.8 - t)));
    });
    this.refresh(...b); return b;
  }
  raise(x, z, r, amt) {
    const H = this.H;
    const b = this.each(x, z, r, (o, d) => { const t = d / r; H[o] = Math.min(45, H[o] + amt * (1 - t * t) * (1 - t * t)); });
    this.refresh(...b); return b;
  }
  smoothAt(x, z, r, k = 0.5) {
    const H = this.H, N = this.N, C = H.slice();
    const b = this.each(x, z, r, (o, d, i, j) => {
      if (i < 1 || j < 1 || i > N - 2 || j > N - 2) return;
      const avg = (C[o - 1] + C[o + 1] + C[o - N] + C[o + N] + C[o] * 2) / 6;
      H[o] += (avg - H[o]) * k * (1 - d / r);
    });
    this.refresh(...b); return b;
  }
  flattenTo(x, z, r, target, k) {
    const H = this.H;
    const b = this.each(x, z, r, (o, d) => { const w = k * (1 - d / r); H[o] += (target - H[o]) * w; });
    this.refresh(...b); return b;
  }
  paintAt(x, z, r, ch, amt) {
    const P = this.paint;
    const b = this.each(x, z, r, (o, d) => { const t = 1 - d / r; P[o * 4 + ch] = Math.max(0, Math.min(255, P[o * 4 + ch] + amt * Math.min(1, t * 2))); });
    this.paintTex.needsUpdate = true; return b;
  }
  landCount() { let n = 0; for (let o = 0; o < this.H.length; o++) if (this.H[o] > 0.05) n++; return n; }
  snapshot() { return { H: this.H.slice(), P: this.paint.slice() }; }
  restore(s) { this.H.set(s.H); this.paint.set(s.P); this.refresh(); }
  setPhoto(canvas) {
    if (this.photoTex) this.photoTex.dispose();
    this.photoTex = new THREE.CanvasTexture(canvas); this.photoTex.colorSpace = THREE.SRGBColorSpace; this.photoTex.anisotropy = 4;
    this.U.uPhoto.value = this.photoTex;
  }
  // rough colour of the ground for debris
  colorAt(x, z, out) {
    const h = this.heightAt(x, z), s = this.slopeAt(x, z);
    if (h < 0.3) return out.setRGB(0.8, 0.7, 0.5);
    if (s > 0.9) return out.setRGB(0.5, 0.46, 0.42);
    if (h > this.U.uSnowLine.value) return out.setRGB(0.95, 0.96, 1);
    return h < 1.2 ? out.setRGB(0.9, 0.8, 0.58) : out.setRGB(0.33, 0.56, 0.22);
  }
}
