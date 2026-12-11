// Garden things you can place: trees, bushes, rocks, benches, lamps, flags.
import * as THREE from 'three';

const M = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const mats = { trunk: M(0x7a5232), leaf: M(0x4f9a3a), leaf2: M(0x3f7f34), pine: M(0x2f6b3a), palm: M(0x6fae3a), bush: M(0x5aa845), rock: M(0x8a857c), wood: M(0xa8743f), iron: M(0x30343a), lampOn: new THREE.MeshLambertMaterial({ color: 0xfff2c0, emissive: 0xffc860, emissiveIntensity: 0 }), flag: M(0xff4d4d), pink: M(0xff8fc2) };
const geo = { trunk: new THREE.CylinderGeometry(0.25, 0.4, 3, 6), ball: new THREE.IcosahedronGeometry(1, 0), cone: new THREE.ConeGeometry(1, 2, 7), rock: new THREE.DodecahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1), post: new THREE.CylinderGeometry(0.1, 0.12, 1, 6), leaf: new THREE.ConeGeometry(0.5, 3, 4) };

export const TOOLS = [
  { id: 'look', icon: '✋', name: 'Look', brush: false },
  { id: 'tree', icon: '🌳', name: 'Tree' },
  { id: 'pine', icon: '🌲', name: 'Pine' },
  { id: 'palm', icon: '🌴', name: 'Palm' },
  { id: 'bush', icon: '🌿', name: 'Bush' },
  { id: 'flowers', icon: '🌷', name: 'Flowers', brush: true },
  { id: 'path', icon: '🟫', name: 'Path', brush: true },
  { id: 'bench', icon: '🪑', name: 'Bench' },
  { id: 'lamp', icon: '💡', name: 'Lamp' },
  { id: 'rock', icon: '🪨', name: 'Rock' },
  { id: 'flag', icon: '🚩', name: 'Flag' },
  { id: 'raise', icon: '⛰️', name: 'Raise', brush: true },
  { id: 'lower', icon: '🕳️', name: 'Dig', brush: true },
  { id: 'smooth', icon: '〰️', name: 'Smooth', brush: true },
  { id: 'remove', icon: '🧹', name: 'Clear', brush: true },
];

function make(type, rnd) {
  const g = new THREE.Group(), add = (gm, mt, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(gm, mt); m.position.set(x, y, z); m.scale.set(sx, sy ?? sx, sz ?? sx); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  if (type === 'tree') { add(geo.trunk, mats.trunk, 0, 1.5, 0, 1); add(geo.ball, rnd < 0.5 ? mats.leaf : mats.leaf2, 0, 3.8, 0, 1.9, 1.7, 1.9); add(geo.ball, mats.leaf, 0.7, 4.6, 0.3, 1.2); }
  else if (type === 'pine') { add(geo.trunk, mats.trunk, 0, 1, 0, 0.8, 0.7, 0.8); add(geo.cone, mats.pine, 0, 3, 0, 1.6, 1.4, 1.6); add(geo.cone, mats.pine, 0, 4.4, 0, 1.15, 1.2, 1.15); add(geo.cone, mats.pine, 0, 5.6, 0, 0.7, 0.9, 0.7); }
  else if (type === 'palm') { const t = add(geo.trunk, mats.trunk, 0, 2.5, 0, 0.6, 1.7, 0.6); t.rotation.z = 0.15; for (let i = 0; i < 6; i++) { const l = add(geo.leaf, mats.palm, 0.7, 5, 0, 1, 1, 0.35); l.rotation.set(0, i / 6 * 6.28, 1.9); l.position.set(0.7 + Math.cos(i / 6 * 6.28) * 1.2, 4.9, Math.sin(i / 6 * 6.28) * 1.2); } }
  else if (type === 'bush') { add(geo.ball, mats.bush, 0, 0.6, 0, 1.1, 0.9, 1.1); add(geo.ball, mats.leaf2, 0.8, 0.5, 0.3, 0.75); add(geo.ball, mats.bush, -0.6, 0.45, -0.4, 0.7); if (rnd < 0.4) add(geo.ball, mats.pink, 0.2, 1.3, 0.2, 0.25); }
  else if (type === 'rock') { add(geo.rock, mats.rock, 0, 0.5, 0, 1.4, 1.0, 1.2); add(geo.rock, mats.rock, 1.1, 0.3, 0.4, 0.6); }
  else if (type === 'bench') { add(geo.box, mats.wood, 0, 0.9, 0, 3, 0.18, 0.9); add(geo.box, mats.wood, 0, 1.6, -0.42, 3, 0.7, 0.14); for (const x of [-1.3, 1.3]) for (const z of [-0.35, 0.35]) add(geo.box, mats.iron, x, 0.45, z, 0.14, 0.9, 0.14); }
  else if (type === 'lamp') { add(geo.post, mats.iron, 0, 2, 0, 1, 4, 1); add(geo.box, mats.iron, 0, 4.15, 0, 0.7, 0.15, 0.7); g.userData.bulb = add(geo.ball, mats.lampOn, 0, 3.75, 0, 0.42); }
  else if (type === 'flag') { add(geo.post, mats.iron, 0, 2.5, 0, 0.8, 5, 0.8); const f = add(geo.box, mats.flag, 0.8, 4.4, 0, 1.6, 1, 0.06); g.userData.flag = f; }
  return g;
}

export class Garden {
  constructor(scene, terrain) { this.scene = scene; this.t = terrain; this.items = []; this.group = new THREE.Group(); scene.add(this.group); }
  add(type, x, z, rot = Math.random() * 6.28, s = 0.8 + Math.random() * 0.45, rnd = Math.random()) {
    const h = this.t.heightAt(x, z); if (h < 0.15) return null;
    const m = make(type, rnd); m.position.set(x, h - 0.1, z); m.rotation.y = rot; m.scale.setScalar(type === 'bench' || type === 'lamp' || type === 'flag' ? 1 : s);
    const it = { type, x, z, rot, s, rnd, m }; this.group.add(m); this.items.push(it); return it;
  }
  near(x, z, r) { return this.items.filter(i => Math.hypot(i.x - x, i.z - z) < r); }
  remove(list) { for (const it of list) { this.group.remove(it.m); const k = this.items.indexOf(it); if (k >= 0) this.items.splice(k, 1); } }
  clear() { this.remove(this.items.slice()); }
  // after terrain changes: settle items, drop ones that ended underwater
  settle() { const gone = []; for (const it of this.items) { const h = this.t.heightAt(it.x, it.z); if (h < 0.05) gone.push(it); else it.m.position.y = h - 0.1; } this.remove(gone); return gone.length; }
  counts() { const c = {}; for (const it of this.items) c[it.type] = (c[it.type] || 0) + 1; return c; }
  save() { return this.items.map(i => [i.type, +i.x.toFixed(2), +i.z.toFixed(2), +i.rot.toFixed(2), +i.s.toFixed(2), +i.rnd.toFixed(2)]); }
  load(a) { this.clear(); for (const [t, x, z, r, s, rn] of a || []) this.add(t, x, z, r, s, rn); }
  update(t, glow) {
    mats.lampOn.emissiveIntensity = 0.3 + glow * 2.2;
    for (const it of this.items) if (it.m.userData.flag) it.m.userData.flag.rotation.y = Math.sin(t * 3 + it.x) * 0.25;
  }
  score(pathCells, flowerCells) {
    const c = this.counts(), kinds = Object.keys(c).length, plants = (c.tree || 0) + (c.pine || 0) + (c.palm || 0) + (c.bush || 0);
    const pts = Math.min(30, plants) + Math.min(15, (c.bench || 0) * 5) + Math.min(10, (c.lamp || 0) * 2.5) + Math.min(20, pathCells / 40) + Math.min(15, flowerCells / 60) + kinds * 2;
    return { stars: Math.min(5, Math.floor(pts / 20)), pts: Math.round(pts), visitors: Math.round(pts * 0.6 * Math.min(1, (c.bench || 0) + pathCells / 200)) };
  }
}
