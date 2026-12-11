// Sky, sea, light, clouds, weather, gulls and a little boat.
import * as THREE from 'three';
import { SEABED } from './heads.js';

const C = h => new THREE.Color(h);
export const TIMES = {
  day: { sun: [0.45, 0.8, 0.4], sunCol: '#fff4e0', sunI: 2.7, hemiS: '#bcd8ff', hemiG: '#8a7a5a', hemiI: 1.0, top: '#3a8ae0', hor: '#c4e6ff', deep: '#0a4f7c', shallow: '#36d0c8', stars: 0 },
  sunset: { sun: [-0.75, 0.2, -0.45], sunCol: '#ffa060', sunI: 2.4, hemiS: '#9aa6e0', hemiG: '#7a5040', hemiI: 0.8, top: '#34479a', hor: '#ffae78', deep: '#16355f', shallow: '#3aa3a6', stars: 0.15 },
  night: { sun: [0.35, 0.65, -0.45], sunCol: '#9fb6ff', sunI: 0.9, hemiS: '#4a5a8e', hemiG: '#1c2234', hemiI: 0.75, top: '#040a1c', hor: '#17284e', deep: '#031428', shallow: '#0c4656', stars: 1 },
};
export const WEATHERS = ['clear', 'cloudy', 'rain', 'storm', 'snow'];

export class World {
  constructor(scene, U, quality) {
    this.scene = scene; this.U = U; this.q = quality;
    this.cur = null; this.weather = 'clear'; this.flash = 0; this.nextBolt = 5; this.boltCb = null;
    // lights
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = quality > 0;
    const sz = quality > 1 ? 2048 : 1024;
    this.sun.shadow.mapSize.set(sz, sz);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -75; sc.right = sc.top = 75; sc.near = 10; sc.far = 400;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.4;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.hemi);
    // sky
    this.skyU = { uTop: { value: C('#3a8ae0') }, uHor: { value: C('#c4e6ff') }, uSunDir: U.uSunDir, uSunCol: { value: C('#fff') }, uStars: { value: 0 }, uTime: U.uTime };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop, uHor, uSunDir, uSunCol; uniform float uStars, uTime;
        float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
        void main(){ vec3 d = normalize(vD); float t = max(d.y, 0.);
          vec3 c = mix(uHor, uTop, pow(t, .55)); c = mix(c, uHor * .7, smoothstep(0., -.25, d.y));
          float s = max(dot(d, normalize(uSunDir)), 0.);
          c += uSunCol * (pow(s, 900.) * 6. + pow(s, 12.) * .35 + pow(s, 3.) * .08);
          vec3 q = floor(d * 260.); float st = step(.9965, hash(q)) * smoothstep(.0, .25, d.y);
          c += st * uStars * (.6 + .4 * sin(uTime * 3. + hash(q + 1.) * 40.));
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    sky.renderOrder = -10; scene.add(sky); this.sky = sky;
    scene.fog = new THREE.Fog(0xc4e6ff, 170, 700);
    // sea floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshLambertMaterial({ color: 0x4d7a70 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = SEABED - 0.6; scene.add(floor);
    // water
    this.rip = []; for (let i = 0; i < 8; i++) this.rip.push(new THREE.Vector4(0, 0, -99, 0));
    this.ripI = 0;
    this.wU = { uTime: U.uTime, uHeight: U.uHeight, uS: U.uS, uNoise: U.uNoise, uSunDir: U.uSunDir, uSunCol: this.skyU.uSunCol, uTop: this.skyU.uTop, uHor: this.skyU.uHor,
      uDeep: { value: C('#0a4f7c') }, uShallow: { value: C('#36d0c8') }, uFogCol: { value: C('#c4e6ff') }, uFog: { value: new THREE.Vector2(170, 700) }, uRip: { value: this.rip }, uRain: { value: 0 }, uFlash: { value: 0 } };
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.ShaderMaterial({
      uniforms: this.wU, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; uniform float uTime, uS, uRain, uFlash; uniform sampler2D uHeight, uNoise; uniform vec3 uSunDir, uSunCol, uTop, uHor, uDeep, uShallow, uFogCol; uniform vec2 uFog; uniform vec4 uRip[8];
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 p = vW.xz; vec2 huv = p / uS + .5;
          float h = (huv.x > 0. && huv.y > 0. && huv.x < 1. && huv.y < 1.) ? texture2D(uHeight, huv).r : -9.;
          float depth = max(-h, 0.);
          vec2 n = (texture2D(uNoise, p * .018 + vec2(uTime * .006, uTime * .004)).rg - .5) * 1.2
                 + (texture2D(uNoise, p * .061 - vec2(uTime * .011, -uTime * .007)).ba - .5) * .8
                 + (texture2D(uNoise, p * .19 + vec2(uTime * .02, uTime * .013)).rg - .5) * .35;
          for (int i = 0; i < 8; i++) { vec4 r = uRip[i]; float age = uTime - r.z; if (age < 0. || age > 4.) continue;
            vec2 dv = p - r.xy; float d = length(dv) + .001; float x = d - age * 13.;
            float ring = cos(x * 1.3) * exp(-abs(x) * .35) * exp(-age * .9) * r.w; n += dv / d * ring * 1.6; }
          if (uRain > 0.) { vec2 q = p * .9; vec2 cell = floor(q); vec2 f = fract(q) - .5; float hs = hash(cell);
            float ph = fract(uTime * 1.4 + hs); float rr = length(f - (vec2(hash(cell + 3.), hash(cell + 7.)) - .5) * .4);
            n += normalize(f + .001) * sin((rr - ph * .45) * 40.) * smoothstep(.08, 0., abs(rr - ph * .45)) * (1. - ph) * uRain * 1.4; }
          vec3 N = normalize(vec3(n.x * .22, 1., n.y * .22));
          vec3 V = normalize(cameraPosition - vW);
          float fr = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          vec3 sky = mix(uHor, uTop, pow(R.y, .55));
          float spec = pow(max(dot(R, normalize(uSunDir)), 0.), 380.) * 3.5 + pow(max(dot(R, normalize(uSunDir)), 0.), 40.) * .15;
          vec3 wc = mix(uShallow, uDeep, 1. - exp(-depth * .22));
          float sun = max(dot(N, normalize(uSunDir)), 0.) * .25 + .75;
          vec3 col = mix(wc * sun, sky, fr * .85) + uSunCol * spec;
          float fn = texture2D(uNoise, p * .25 + vec2(uTime * .03, 0.)).g;
          float shore = 1. - smoothstep(0., .7 + fn * .5, depth);
          float lines = smoothstep(.75, 1., sin(depth * 5. - uTime * 1.8 + fn * 6.)) * (1. - smoothstep(.4, 2.2, depth)) * step(.01, depth);
          float foam = clamp(shore * .9 + lines * .55, 0., 1.) * step(-11., h);
          col = mix(col, vec3(.96, .98, 1.), foam * .85);
          col += uFlash * .6;
          float a = clamp(.5 + depth * .3 + fr * .4, .5, .97); a = max(a, foam);
          float fd = length(vW - cameraPosition); col = mix(col, uFogCol, smoothstep(uFog.x, uFog.y, fd));
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
    }));
    water.rotation.x = -Math.PI / 2; water.renderOrder = 2; scene.add(water); this.water = water;
    this.makeClouds(); this.makeRain(); this.makeGulls(); this.makeBoat();
  }
  ripple(x, z, s = 1) { const r = this.rip[this.ripI++ % 8]; r.set(x, z, this.U.uTime.value, s); }
  setTime(name, weather) {
    const t = TIMES[name] || TIMES.day; this.cur = name; this.weather = weather;
    const gloom = { clear: 0, cloudy: 0.35, rain: 0.6, storm: 0.85, snow: 0.45 }[weather] || 0;
    const grey = C('#8a95a5').lerp(C('#1a2030'), name === 'night' ? 0.8 : 0);
    const top = C(t.top).lerp(grey, gloom), hor = C(t.hor).lerp(grey.clone().multiplyScalar(1.3), gloom);
    this.skyU.uTop.value.copy(top); this.skyU.uHor.value.copy(hor);
    this.skyU.uSunCol.value.set(t.sunCol).multiplyScalar(1 - gloom * 0.85);
    this.skyU.uStars.value = t.stars * (1 - gloom);
    this.U.uSunDir.value.set(...t.sun).normalize();
    this.sun.color.set(t.sunCol); this.sunI = t.sunI * (1 - gloom * 0.7); this.sun.intensity = this.sunI;
    this.hemi.color.set(t.hemiS); this.hemi.groundColor.set(t.hemiG); this.hemiI = t.hemiI * (1 - gloom * 0.25); this.hemi.intensity = this.hemiI;
    this.wU.uDeep.value.set(t.deep).lerp(grey.clone().multiplyScalar(0.5), gloom * 0.5); this.wU.uShallow.value.set(t.shallow).lerp(grey, gloom * 0.4);
    this.scene.fog.color.copy(hor); this.wU.uFogCol.value.copy(hor);
    const far = 700 - gloom * 380; this.scene.fog.near = 170 - gloom * 120; this.scene.fog.far = far; this.wU.uFog.value.set(this.scene.fog.near, far);
    this.U.uSunI.value = name === 'night' ? 0.25 : 1 - gloom * 0.6;
    this.U.uSnowCover.value = weather === 'snow' ? 1 : 0;
    const nc = { clear: 4, cloudy: 18, rain: 22, storm: 26, snow: 20 }[weather];
    this.clouds.forEach((c, i) => { c.visible = i < nc; c.children.forEach(m => m.material = gloom > 0.5 ? this.cloudDark : this.cloudMat); });
    this.cloudMat.color.set(name === 'night' ? '#4a5470' : name === 'sunset' ? '#ffd2b8' : '#ffffff');
    this.rainOn = weather === 'rain' || weather === 'storm'; this.snowOn = weather === 'snow';
    this.rain.visible = this.rainOn; this.snow.visible = this.snowOn;
    this.wU.uRain.value = this.rainOn ? (weather === 'storm' ? 1 : 0.7) : 0;
    this.lampGlow = name === 'night' ? 1 : name === 'sunset' ? 0.4 : 0;
  }
  makeClouds() {
    this.cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    this.cloudDark = new THREE.MeshLambertMaterial({ color: 0x6b7385, flatShading: true });
    const geo = new THREE.IcosahedronGeometry(1, 1);
    this.clouds = [];
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group(), n = 4 + (Math.random() * 5 | 0);
      for (let k = 0; k < n; k++) { const m = new THREE.Mesh(geo, this.cloudMat); const s = 5 + Math.random() * 7; m.scale.set(s * 1.3, s * 0.75, s); m.position.set((k - n / 2) * 7 + Math.random() * 4, Math.random() * 3, Math.random() * 8 - 4); g.add(m); }
      const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 280;
      g.position.set(Math.cos(a) * r, 55 + Math.random() * 30, Math.sin(a) * r); g.userData.v = 1.5 + Math.random() * 2;
      this.scene.add(g); this.clouds.push(g);
    }
  }
  makeRain() {
    const n = this.q > 1 ? 4000 : 2000; this.rn = n;
    const p = new Float32Array(n * 6); this.rp = p;
    for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 200, y = Math.random() * 90, z = (Math.random() - .5) * 200; p.set([x, y, z, x, y - 1.6, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xbcd4ff, transparent: true, opacity: 0.45 })); this.rain.frustumCulled = false; this.rain.visible = false; this.scene.add(this.rain);
    const sp = new Float32Array(n * 3); for (let i = 0; i < n; i++) sp.set([(Math.random() - .5) * 200, Math.random() * 90, (Math.random() - .5) * 200], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); this.sp = sp;
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d'); const gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.9, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); this.snow.frustumCulled = false; this.snow.visible = false; this.scene.add(this.snow);
    // lightning bolt
    this.bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(14).fill(0).map(() => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0xeef4ff, transparent: true }));
    this.bolt.visible = false; this.bolt.frustumCulled = false; this.scene.add(this.bolt);
  }
  makeGulls() {
    this.gulls = [];
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.35, 0, 0, 0.35, 2.2, 0.25, 0]), 3)); wing.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ color: 0xf4f4f0, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group(), l = new THREE.Mesh(wing, mat), r = new THREE.Mesh(wing, mat); r.scale.x = -1;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.6, 5), mat); body.rotation.z = Math.PI / 2; body.rotation.y = Math.PI / 2;
      g.add(l, r, body); g.userData = { l, r, a: Math.random() * 6.3, rad: 40 + Math.random() * 40, y: 22 + Math.random() * 18, sp: 0.15 + Math.random() * 0.12, ph: Math.random() * 6 };
      this.scene.add(g); this.gulls.push(g);
    }
  }
  makeBoat() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 5.5), new THREE.MeshLambertMaterial({ color: 0xd8432f })); hull.position.y = 0.2;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 5.2), new THREE.MeshLambertMaterial({ color: 0xc9a06a })); deck.position.y = 0.8;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7), new THREE.MeshLambertMaterial({ color: 0x6b4a2b })); mast.position.y = 4.2;
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1.2, -0.2, 0, 7.4, -0.2, 0, 1.2, -2.6]), 3)); sg.computeVertexNormals();
    const sail = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: 0xfaf6ea, side: THREE.DoubleSide }));
    g.add(hull, deck, mast, sail); g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    g.userData = { a: 1, sunk: 0 }; this.scene.add(g); this.boat = g;
  }
  hitBoat(x, z, r) {
    const b = this.boat; if (b.userData.sunk) return false;
    if (Math.hypot(b.position.x - x, b.position.z - z) < r + 3) { b.userData.sunk = 0.001; return true; }
    return false;
  }
  update(dt, t, camTarget, terrain) {
    for (const c of this.clouds) { if (!c.visible) continue; c.position.x += c.userData.v * dt * (this.weather === 'storm' ? 3 : 1); if (c.position.x > 340) c.position.x = -340; }
    if (this.rainOn) {
      const p = this.rp, n = this.rn, storm = this.weather === 'storm', wind = storm ? 0.5 : 0.12, sp = storm ? 75 : 55;
      const cx = camTarget.x, cz = camTarget.z;
      for (let i = 0; i < n; i++) {
        const o = i * 6; let y = p[o + 1] - sp * dt;
        if (y < -1) { y = 80 + Math.random() * 10; p[o] = cx + (Math.random() - .5) * 200; p[o + 2] = cz + (Math.random() - .5) * 200; }
        p[o] += wind * sp * dt * 0.3; p[o + 1] = y; p[o + 3] = p[o] - wind * 1.6; p[o + 4] = y - 1.8; p[o + 5] = p[o + 2];
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (this.snowOn) {
      const p = this.sp;
      for (let i = 0; i < p.length; i += 3) { p[i + 1] -= 4 * dt; p[i] += Math.sin(t + i) * dt * 0.8; if (p[i + 1] < -1) { p[i + 1] = 85; p[i] = camTarget.x + (Math.random() - .5) * 200; p[i + 2] = camTarget.z + (Math.random() - .5) * 200; } }
      this.snow.geometry.attributes.position.needsUpdate = true;
    }
    // lightning
    if (this.weather === 'storm') {
      this.nextBolt -= dt;
      if (this.nextBolt < 0) {
        this.nextBolt = 4 + Math.random() * 8; this.flash = 1;
        const a = Math.random() * 6.28, r = Math.random() < 0.45 ? Math.random() * 35 : 40 + Math.random() * 120;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, gy = Math.max(0, terrain ? terrain.heightAt(x, z) : 0);
        const pos = this.bolt.geometry.attributes.position; let bx = x + (Math.random() - .5) * 30, bz = z + (Math.random() - .5) * 30;
        for (let i = 0; i < 14; i++) { const k = i / 13; pos.setXYZ(i, bx + (x - bx) * k + (Math.random() - .5) * 4 * (1 - k * 0.5), 90 - (90 - gy) * k, bz + (z - bz) * k + (Math.random() - .5) * 4 * (1 - k * 0.5)); }
        pos.needsUpdate = true; this.bolt.visible = true;
        if (this.boltCb) this.boltCb(x, z, gy, r < 35);
      }
    }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3.5); }
    this.bolt.visible = this.flash > 0.45; this.bolt.material.opacity = this.flash;
    this.hemi.intensity = this.hemiI + this.flash * 2.5; this.wU.uFlash.value = this.flash * 0.3;
    // gulls
    for (const g of this.gulls) {
      const u = g.userData; u.a += u.sp * dt;
      g.position.set(Math.cos(u.a) * u.rad, u.y + Math.sin(t * 0.7 + u.ph) * 2, Math.sin(u.a) * u.rad);
      g.rotation.y = -u.a; g.rotation.z = 0.25;
      const f = Math.sin(t * 7 + u.ph) * 0.5; u.l.rotation.z = f; u.r.rotation.z = -f;
    }
    // boat
    const b = this.boat, bu = b.userData;
    if (bu.sunk) {
      bu.sunk += dt; b.rotation.z = Math.min(1.6, bu.sunk * 1.2); b.position.y = -bu.sunk * 1.2;
      if (bu.sunk > 12) { bu.sunk = 0; bu.a += 2.5; }
    } else {
      bu.a += dt * 0.05; const R = 78;
      b.position.set(Math.cos(bu.a) * R, Math.sin(t * 1.3) * 0.15, Math.sin(bu.a) * R);
      b.rotation.set(Math.sin(t * 1.1) * 0.05, -bu.a, Math.sin(t * 0.9) * 0.06);
    }
  }
}
