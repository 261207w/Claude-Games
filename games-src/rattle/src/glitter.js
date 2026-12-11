// Snow-globe glitter: flakes that hang in the liquid, swirl when you shake, flick or move things
// through them, then drift slowly to the floor (like a calm-down jar). Each flake twinkles as it turns.
import * as THREE from 'three';

const N = 900;
export const GLITTERS = [
  { id: 'off', name: 'Off' },
  { id: 'silver', name: 'Silver', c: [[0.85, 0.9, 1], [1, 1, 1]] },
  { id: 'gold', name: 'Gold', c: [[1, 0.78, 0.3], [1, 0.9, 0.55]] },
  { id: 'rainbow', name: 'Rainbow', rainbow: true },
  { id: 'snow', name: 'Snow', c: [[1, 1, 1], [0.92, 0.96, 1]], snow: true },
];

export class Glitter {
  constructor(scene) {
    this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.p, 3); this.pa.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pa);
    this.col = new Float32Array(N * 3); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const ph = new Float32Array(N); for (let i = 0; i < N; i++) ph[i] = Math.random() * 100; g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, size: { value: 30 }, snow: { value: 0 } },
      vertexShader: `attribute float phase; attribute vec3 color; uniform float time,size; varying vec3 vC; varying float vT;
        void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          float tw=pow(abs(sin(phase+time*(2.+fract(phase)*3.)+position.x*2.)),12.);
          vT=tw; gl_PointSize=size*(0.35+0.9*tw)/(-mv.z)*10.; }`,
      fragmentShader: `uniform float snow; varying vec3 vC; varying float vT;
        void main(){ vec2 q=gl_PointCoord-.5; float d=length(q);
          float star=max(0.,1.-d*2.4)+vT*max(0.,1.-abs(q.x)*14.)*max(0.,1.-abs(q.y)*2.2)+vT*max(0.,1.-abs(q.y)*14.)*max(0.,1.-abs(q.x)*2.2);
          float a = snow>0.5 ? smoothstep(.5,.2,d)*0.85 : star*(0.25+0.9*vT);
          if(a<0.01) discard; gl_FragColor=vec4(vC*a, a); }`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 3; this.pts.visible = false;
    scene.add(this.pts); this.kind = 'off';
  }
  set(kind, W, H, top) {
    this.kind = kind; const G = GLITTERS.find(x => x.id === kind) || GLITTERS[0];
    this.pts.visible = kind !== 'off'; if (!this.pts.visible) return;
    this.mat.uniforms.snow.value = G.snow ? 1 : 0; this.mat.blending = G.snow ? THREE.NormalBlending : THREE.AdditiveBlending; this.mat.needsUpdate = true;
    for (let i = 0; i < N; i++) {
      const c = G.rainbow ? new THREE.Color().setHSL(Math.random(), 0.9, 0.65) : new THREE.Color().setRGB(...G.c[i % 2]);
      this.col.set([c.r, c.g, c.b], i * 3);
      this.p.set([(Math.random() - 0.5) * W, (Math.random() - 0.5) * H, Math.random() * top], i * 3);
      this.v.fill(0);
    }
    this.pts.geometry.attributes.color.needsUpdate = true; this.pa.needsUpdate = true;
  }
  stir(k) { for (let i = 0; i < N * 3; i++) this.v[i] += (Math.random() - 0.5) * k; }
  step(dt, t, W, H, top, g, gLen, push, objs) {
    if (!this.pts.visible) return;
    this.mat.uniforms.time.value = t;
    const p = this.p, v = this.v, sink = this.kind === 'snow' ? 0.0006 : 0.0009, drag = Math.exp(-dt * 1.6);
    const gx = g.x / gLen * gLen * sink, gy = g.y / gLen * gLen * sink, gz = g.z * sink;
    const hw = W / 2 - 0.03, hh = H / 2 - 0.03, zt = Math.max(0.05, top - 0.03);
    const movers = objs.filter(o => o.sub > 0.2 && o.body.velocity.lengthSquared() > 1);
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      v[j] = v[j] * drag + (gx + push.x) * dt; v[j + 1] = v[j + 1] * drag + (gy + push.y) * dt; v[j + 2] = v[j + 2] * drag + gz * dt;
      for (const o of movers) { // objects drag glitter along in their wake
        const q = o.body.position, dx = p[j] - q.x, dy = p[j + 1] - q.y, dz = p[j + 2] - q.z, r = o.t.r * 2.2, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < r * r) { const k = (1 - d2 / (r * r)) * dt * 3; const w = o.body.velocity; v[j] += w.x * k; v[j + 1] += w.y * k; v[j + 2] += w.z * k * 0.5 + 0.4 * k; }
      }
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      if (p[j] < -hw) { p[j] = -hw; v[j] *= -0.3; } else if (p[j] > hw) { p[j] = hw; v[j] *= -0.3; }
      if (p[j + 1] < -hh) { p[j + 1] = -hh; v[j + 1] *= -0.3; } else if (p[j + 1] > hh) { p[j + 1] = hh; v[j + 1] *= -0.3; }
      if (p[j + 2] < 0.02) { p[j + 2] = 0.02; v[j + 2] = 0; v[j] *= 0.9; v[j + 1] *= 0.9; } else if (p[j + 2] > zt) { p[j + 2] = zt; v[j + 2] *= -0.2; }
    }
    this.pa.needsUpdate = true;
  }
}
