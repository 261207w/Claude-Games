// Cartoon explosions: flash, puffs, debris, shock rings, splashes. All pooled.
import * as THREE from 'three';

export class FX {
  constructor(scene) {
    this.scene = scene; this.items = [];
    this.puffGeo = new THREE.IcosahedronGeometry(1, 1);
    this.puffs = []; for (let i = 0; i < 160; i++) { const m = new THREE.Mesh(this.puffGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x000000, flatShading: true, transparent: true })); m.visible = false; scene.add(m); this.puffs.push({ m, life: 0 }); }
    this.deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), 500);
    this.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.deb.castShadow = true; this.deb.frustumCulled = false; scene.add(this.deb);
    this.dd = []; for (let i = 0; i < 500; i++) this.dd.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 0, life: 0 });
    this.di = 0; this.col = new THREE.Color(); this.mtx = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.sv = new THREE.Vector3();
    for (let i = 0; i < 500; i++) { this.deb.setColorAt(i, this.col.set(0x888888)); this.mtx.makeScale(0, 0, 0); this.deb.setMatrixAt(i, this.mtx); }
    this.rings = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); this.rings.push({ m, life: 0 }); }
    this.light = new THREE.PointLight(0xffb060, 0, 80, 1.6); scene.add(this.light); this.lightT = 0;
  }
  puff(pos, vel, size, col, emi, life, grow = 2.2, rise = 0) {
    const p = this.puffs.find(p => p.life <= 0) || this.puffs[(Math.random() * this.puffs.length) | 0];
    p.life = p.max = life; p.size = size; p.grow = grow; p.v = vel.clone(); p.rise = rise; p.c0 = new THREE.Color(col); p.e0 = new THREE.Color(emi);
    p.m.position.copy(pos); p.m.visible = true; p.m.scale.setScalar(size * 0.3); p.m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
  }
  explode(pos, r, terrain, opt = {}) {
    const wet = pos.y < 0.3, n = Math.min(26, 8 + r * 1.3) | 0, V = THREE.Vector3;
    if (opt.paint) {
      for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, s = 4 + Math.random() * 8; this.puff(pos, new V(Math.cos(a) * s, 6 + Math.random() * 8, Math.sin(a) * s), 0.8 + Math.random(), new THREE.Color().setHSL(Math.random(), 0.85, 0.6), 0x222222, 1.2, 1.2); }
      this.ring(pos, r * 1.4, 0xff80c0); return;
    }
    if (opt.seed) {
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 5; this.puff(pos, new V(Math.cos(a) * s, 4 + Math.random() * 5, Math.sin(a) * s), 0.6 + Math.random() * 0.6, i % 2 ? 0x7fd35a : 0xffe680, 0x113300, 1.1, 1.4); }
      this.ring(pos, r * 1.2, 0xb6ff8a); return;
    }
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = r * (0.4 + Math.random() * 0.8), up = r * (0.5 + Math.random() * 1.1);
      this.puff(pos.clone().add(new V(0, 0.5, 0)), new V(Math.cos(a) * s, up, Math.sin(a) * s), r * (0.22 + Math.random() * 0.2), 0xffd27a, i % 3 ? 0xff6a00 : 0xffc400, 0.7 + Math.random() * 0.4, 2.4);
    }
    for (let i = 0; i < n * 0.8; i++) {
      const a = Math.random() * 6.28, s = r * 0.25 * Math.random();
      this.puff(pos.clone().add(new V(Math.cos(a) * r * 0.4, 1 + Math.random() * r * 0.5, Math.sin(a) * r * 0.4)), new V(Math.cos(a) * s, r * 0.35 + Math.random() * 2, Math.sin(a) * s), r * (0.25 + Math.random() * 0.2), wet ? 0xeef6ff : 0x7a7470, 0x000000, 2.2 + Math.random() * 1.5, 2.0, 1.5);
    }
    if (opt.mega) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; this.puff(pos.clone().add(new V(0, r * 1.4, 0)), new V(Math.cos(a) * r * 0.5, r * 0.6, Math.sin(a) * r * 0.5), r * 0.35, 0xffb05a, 0xff4400, 2.6, 2.6, 2); }
    // debris
    const cnt = Math.min(60, 10 + r * 4) | 0;
    for (let i = 0; i < cnt; i++) {
      const d = this.dd[this.di = (this.di + 1) % 500], a = Math.random() * 6.28, s = r * (0.6 + Math.random() * 1.4);
      d.p.copy(pos).add(new V(Math.cos(a) * r * 0.3, 0.5, Math.sin(a) * r * 0.3)); d.v.set(Math.cos(a) * s, r * (1.2 + Math.random() * 1.6), Math.sin(a) * s);
      d.r.set(Math.random() * 8, Math.random() * 8, 0); d.s = 0.25 + Math.random() * r * 0.09; d.life = 4 + Math.random() * 2; d.rest = false;
      if (wet) this.col.set(0xdff4ff); else terrain.colorAt(d.p.x, d.p.z, this.col);
      this.deb.setColorAt(this.di, this.col);
    }
    this.deb.instanceColor.needsUpdate = true;
    this.ring(pos, r * 2.2, wet ? 0xffffff : 0xfff1c0);
    if (wet) for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, s = Math.random() * r * 0.4; this.puff(new V(pos.x, 0.2, pos.z), new V(Math.cos(a) * s, r * (1.5 + Math.random() * 1.5), Math.sin(a) * s), r * 0.15, 0xffffff, 0x223344, 1.4, 1.6); }
    this.light.position.copy(pos).add(new V(0, 3, 0)); this.light.intensity = 600 * Math.min(4, r / 3); this.lightT = 0.35;
  }
  ring(pos, r, col) { const g = this.rings.find(g => g.life <= 0) || this.rings[0]; g.life = 0.6; g.r = r; g.m.material.color.set(col); g.m.position.set(pos.x, Math.max(pos.y, 0.05) + 0.3, pos.z); g.m.visible = true; }
  splash(x, z, s = 1) { for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; this.puff(new THREE.Vector3(x, 0.1, z), new THREE.Vector3(Math.cos(a) * s, 3 + Math.random() * 3 * s, Math.sin(a) * s), 0.35 * s, 0xffffff, 0x223344, 0.8, 1.4); } }
  update(dt, terrain, onSplash) {
    const g = -28;
    for (const p of this.puffs) {
      if (p.life <= 0) continue; p.life -= dt; const k = 1 - p.life / p.max;
      if (p.life <= 0) { p.m.visible = false; continue; }
      p.v.multiplyScalar(Math.pow(0.12, dt)); p.v.y += p.rise * dt; p.m.position.addScaledVector(p.v, dt);
      p.m.scale.setScalar(p.size * (0.3 + p.grow * Math.pow(k, 0.45)));
      p.m.material.opacity = Math.min(1, (1 - k) * 1.6);
      p.m.material.emissive.copy(p.e0).multiplyScalar(Math.max(0, 1 - k * 2.2));
      p.m.material.color.copy(p.c0).lerp(new THREE.Color(0x605a58), Math.min(1, k * 1.6) * (p.e0.r > 0.5 ? 1 : 0));
    }
    let any = false;
    for (let i = 0; i < 500; i++) {
      const d = this.dd[i]; if (d.life <= 0) continue; any = true; d.life -= dt;
      if (!d.rest) {
        d.v.y += g * dt; d.p.addScaledVector(d.v, dt); d.r.x += dt * 6; d.r.y += dt * 5;
        const gh = terrain.heightAt(d.p.x, d.p.z);
        if (d.p.y < Math.max(gh, 0) + d.s * 0.4) {
          if (gh < 0 && d.p.y < 0.2) { if (onSplash && Math.random() < 0.3) onSplash(d.p.x, d.p.z); d.life = Math.min(d.life, 0.3); d.v.multiplyScalar(0.1); d.rest = true; }
          else { d.p.y = gh + d.s * 0.4; if (Math.abs(d.v.y) > 4) { d.v.y *= -0.3; d.v.x *= 0.5; d.v.z *= 0.5; } else d.rest = true; }
        }
      } else if (d.p.y < 0.2) d.p.y -= dt * 0.8;
      const s = d.s * Math.min(1, d.life * 0.8);
      this.q.setFromEuler(this.e.set(d.r.x, d.r.y, 0)); this.mtx.compose(d.p, this.q, this.sv.set(s, s, s));
      this.deb.setMatrixAt(i, this.mtx);
      if (d.life <= 0) { this.mtx.makeScale(0, 0, 0); this.deb.setMatrixAt(i, this.mtx); }
    }
    if (any || this.debAny) this.deb.instanceMatrix.needsUpdate = true; this.debAny = any;
    for (const r of this.rings) { if (r.life <= 0) continue; r.life -= dt; const k = 1 - r.life / 0.6; r.m.scale.setScalar(r.r * (0.2 + k)); r.m.material.opacity = (1 - k) * 0.8; if (r.life <= 0) r.m.visible = false; }
    if (this.lightT > 0) { this.lightT -= dt; this.light.intensity *= Math.pow(0.002, dt); if (this.lightT <= 0) this.light.intensity = 0; }
  }
}
