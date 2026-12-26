// Asset kit: geometry helpers, shared materials, and every model in the diorama.
import * as THREE from '../vendor/three/three.module.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/three/addons/geometries/RoundedBoxGeometry.js';
import * as TX from './textures.js';
import { rnd } from './textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const wind = { uTime: { value: 0 } };

export function makeMaterials() {
  const std = (p) => new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true, envMapIntensity: 0.5, ...p });
  const sway = (m, amp) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = wind.uTime;
      s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float bend = clamp((position.y - 0.9) * 0.35, 0.0, 1.0) * ${amp.toFixed(3)};
        transformed.x += sin(uTime * 1.6 + position.x * 0.9 + position.z * 0.7) * bend;
        transformed.z += cos(uTime * 1.3 + position.x * 0.5) * bend * 0.6;`);
    };
    m.customProgramCacheKey = () => 'sway' + amp;
    return m;
  };
  const leafMat = (b, v, e, amp = 0.09) => sway(std({ ...TX.leaf(b, v, e), side: THREE.DoubleSide, roughness: 0.72, envMapIntensity: 0.45 }), amp);
  return {
    wood: std({ ...TX.wood(), envMapIntensity: 0.4 }),
    soil: std({ ...TX.soil(), roughness: 1 }),
    grass: std({ ...TX.grass(), roughness: 1, envMapIntensity: 0.4 }),
    gravel: std({ ...TX.gravel(), roughness: 1 }),
    strata: std({ ...TX.strata(), roughness: 1 }),
    stone: std({ ...TX.speckle('#a9a294', ['#c4bdae', '#857e72', '#98917f']), roughness: 0.9 }),
    bark: std({ ...TX.speckle('#6d4a30', ['#4a2f1d', '#8a6543'], 900), roughness: 1 }),
    metal: std({ ...TX.speckle('#8f9a9c', ['#b6c0c1', '#6d777a']), roughness: 0.7, metalness: 0.45, envMapIntensity: 0.7 }),
    paint: std({ roughness: 0.72, envMapIntensity: 0.55 }),            // tinted by vertex colour
    straw: std({ ...TX.straw(), roughness: 0.95 }),
    tomatoLeaf: leafMat('#4f8a34', '#a7cc6a', '#2f6424'),
    cabbageLeaf: leafMat('#8fbf6a', '#e6f2c8', '#5f9a48', 0.02),
    redLeaf: leafMat('#8b4f86', '#e3c3dd', '#57305c', 0.02),
    kaleLeaf: leafMat('#3f7458', '#bcd9bd', '#264f40', 0.05),
    foliage: leafMat('#7ca63f', '#cfe08a', '#4f7c2b', 0.12),
    carrotLeaf: leafMat('#5d9a37', '#a9d06a', '#41782a', 0.11),
    stem: sway(std({ color: '#ffffff', roughness: 0.85 }), 0.09),
    fruit: std({ ...TX.speckle('#ffffff', ['#f1e4dc', '#ffffff'], 250), roughness: 0.7, envMapIntensity: 0.7 }),
    flower: sway(std({ side: THREE.DoubleSide, emissive: '#3a2a00', roughness: 0.8 }), 0.09),
  };
}

// Collects transformed, tinted primitives and merges them into one mesh per material.
export class Builder {
  constructor() { this.parts = new Map(); this.stack = [new THREE.Matrix4()]; }
  push(pos = V(), rotY = 0, s = 1) {
    const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rotY), V(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m));
  }
  pop() { this.stack.pop(); }
  add(mat, geo, { p = V(), r, q, s, c = '#ffffff' } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    const quat = q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0])));
    const scale = s === undefined ? V(1, 1, 1) : typeof s === 'number' ? V(s, s, s) : V(...s);
    g.applyMatrix4(new THREE.Matrix4().compose(p, quat, scale));
    g.applyMatrix4(this.stack.at(-1));
    const col = new THREE.Color(c), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(arr, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
  }
  build(mats, { own = false, cast = true } = {}) {
    const group = new THREE.Group();
    for (const [key, list] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), own ? cloneMat(mats[key]) : mats[key]);
      mesh.castShadow = cast && !['grass', 'gravel', 'soil'].includes(key);
      mesh.receiveShadow = true;
      group.add(mesh);
      list.forEach((g) => g.dispose());
    }
    return group;
  }
}
function cloneMat(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}

// ---------- primitives ----------
const rbox = (w, h, d, r = 0.06) => {
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
  g.userData = {};
  const uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {                      // world-scaled UVs so grain never stretches
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = pos.getZ(i); v = pos.getY(i); }
    else if (ay >= az) { u = pos.getX(i); v = pos.getZ(i); }
    else { u = pos.getX(i); v = pos.getY(i); }
    if (h > w && h > d && ay < 0.5) [u, v] = [v, u];
    uv.setXY(i, u * 0.28 + w, v * 0.28 + d);
  }
  return g;
};
const cyl = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const tube = (pts, r, seg = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 4, false);
export function lumpy(geo, amt) {
  const p = geo.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 7.1 + v.y * 3.3) * Math.sin(v.y * 5.7 + v.z * 4.9) * Math.sin(v.z * 6.3 + v.x * 2.1);
    v.multiplyScalar(1 + n * amt);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
// A blade that grows along +Z from the origin, cupped across and arched along its length.
function leafGeo(len, wid, { cup = 0.25, arch = 0.3, ruffle = 0, seg = 7, point = 0.8 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, 2, seg);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i) * 2 - 1, v = uv.getY(i);
    const w = wid * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.98, v * 0.9 + 0.06)), point);
    const r = ruffle * Math.sin(v * 19 + u * 3) * Math.abs(u) * wid;
    p.setXYZ(i, u * w, cup * wid * u * u + arch * len * Math.sin(v * Math.PI * 0.85) + r, v * len);
  }
  g.computeVertexNormals();
  return g;
}
const petals = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i <= 50; i++) {
    const a = (i / 50) * Math.PI * 2, r = 0.55 + 0.45 * Math.abs(Math.cos(a * 2.5));
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0);
  }
  return new THREE.ShapeGeometry(s, 1).rotateX(-Math.PI / 2);
})();
export function flower(b, p, color, size = 0.13) {
  b.add('flower', petals, { p, s: size, c: color, r: [rnd(-0.4, 0.4), rnd(0, 3), rnd(-0.4, 0.4)] });
  b.add('flower', sph(0.35, 6, 4), { p: p.clone().add(V(0, size * 0.15, 0)), s: size, c: '#c9780f' });
}
const tint = () => new THREE.Color().setHSL(0.25, 0.1, rnd(0.82, 1)).offsetHSL(rnd(-0.04, 0.04), 0, 0);

// ---------- crops (origin = soil surface) ----------
function tomato(b, stage) {
  const H = [0.8, 1.7, 2.3][stage - 1] * rnd(0.9, 1.1);
  const top = V(rnd(-0.15, 0.15), H, rnd(-0.15, 0.15));
  const stem = [V(), V(rnd(-0.12, 0.12), H * 0.5, rnd(-0.12, 0.12)), top];
  b.add('stem', tube(stem, 0.05), { c: '#5c8a32' });
  if (stage > 1) {
    b.add('wood', rbox(0.11, H + 0.35, 0.11, 0.03), { p: V(0.17, (H + 0.35) / 2, 0.05), c: '#e8c9a0' });
    b.add('paint', new THREE.TorusGeometry(0.15, 0.022, 5, 12), { p: V(0.09, H * 0.6, 0.03), r: [Math.PI / 2, 0, 0], c: '#d9c393' });
  }
  const curve = new THREE.CatmullRomCurve3(stem);
  const branches = [5, 10, 13][stage - 1];
  for (let i = 0; i < branches; i++) {
    const t = 0.15 + 0.85 * (i / branches), a = i * 2.4 + rnd(-0.3, 0.3);
    const o = curve.getPoint(t), len = (stage === 1 ? 0.3 : 0.62) * (1.15 - t * 0.5);
    const dir = V(Math.sin(a), 0, Math.cos(a));
    const tip = o.clone().addScaledVector(dir, len).add(V(0, len * 0.25, 0));
    b.add('stem', tube([o, o.clone().lerp(tip, 0.5).add(V(0, 0.07, 0)), tip], 0.022, 4), { c: '#6f9b3a' });
    for (let k = 0; k < 5; k++) {                             // compound leaf
      const f = k === 4 ? 1 : 0.4 + Math.floor(k / 2) * 0.4;
      const side = k === 4 ? 0 : k % 2 ? 1 : -1;
      b.add('tomatoLeaf', leafGeo(len * 0.62, len * 0.38, { cup: 0.2, arch: 0.15, ruffle: 0.08, seg: 5 }), {
        p: o.clone().lerp(tip, f), r: [rnd(-0.15, 0.3), a + side * 1.05, rnd(-0.25, 0.25)], c: tint(),
      });
    }
    if (stage === 3 && i % 2 === 0 && i < 11) truss(b, o.clone().addScaledVector(dir, 0.3).add(V(0, -0.08, 0)), t);
    if (stage >= 2 && i % 3 === 1) for (let f = 0; f < 3; f++)
      flower(b, tip.clone().add(V(rnd(-0.14, 0.14), rnd(0.03, 0.16), rnd(-0.14, 0.14))), '#ffd83a', 0.09);
  }
}
function truss(b, at, t) {
  for (let j = 0; j < 4; j++) {
    const p = at.clone().add(V(rnd(-0.16, 0.16), -j * 0.09 + rnd(-0.04, 0.04), rnd(-0.16, 0.16)));
    const ripe = t < 0.55 ? '#d8311f' : j < 2 ? '#ea6a22' : '#8fae3c';
    const r = rnd(0.1, 0.145);
    b.add('fruit', sph(r), { p, s: [1, 0.9, 1], c: ripe });
    b.add('flower', petals, { p: p.clone().add(V(0, r * 0.92, 0)), s: r * 0.7, c: '#4b7a2a' });
  }
}
function cabbage(b, red) {
  const k = red ? 'redLeaf' : 'cabbageLeaf', s = rnd(0.88, 1.1);
  b.push(V(), rnd(0, 6), s);
  b.add(k, lumpy(sph(0.46, 14, 10), 0.06), { p: V(0, 0.44, 0), s: [1, 0.9, 1] });
  for (const [n, len, lift, arch] of [[5, 0.62, -1.05, 0.38], [6, 0.74, -0.62, 0.3], [7, 0.86, -0.18, 0.2]])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + len * 7 + rnd(-0.2, 0.2);
      b.add(k, leafGeo(len * rnd(0.9, 1.1), len * 0.9, { cup: 0.28, arch, ruffle: 0.05, point: 0.35 }), {
        p: V(Math.sin(a) * 0.08, 0.06, Math.cos(a) * 0.08),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(lift, a, 0, 'YXZ')), c: tint(),
      });
    }
  b.pop();
}
function kale(b) {
  b.push(V(), rnd(0, 6), rnd(0.85, 1.1));
  b.add('stem', cyl(0.06, 0.09, 0.45), { p: V(0, 0.22, 0), c: '#8fae74' });
  for (let i = 0; i < 17; i++) {
    const t = i / 17, a = i * 2.4;
    b.add('kaleLeaf', leafGeo(1.05 - t * 0.4, 0.46, { cup: 0.15, arch: 0.22, ruffle: 0.2, seg: 11 }), {
      p: V(0, 0.15 + t * 0.4, 0),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35 - t * 0.85, a, 0, 'YXZ')), c: tint(),
    });
  }
  b.pop();
}
function carrot(b) {
  b.add('fruit', cyl(0.13, 0.07, 0.24, 10), { p: V(0, 0.07, 0), c: '#ef7d1c' });
  b.add('fruit', sph(0.13, 10, 6), { p: V(0, 0.18, 0), s: [1, 0.45, 1], c: '#f28a25' });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + rnd(0, 0.5), h = rnd(0.5, 0.85);
    const tip = V(Math.sin(a) * h * 0.45, h, Math.cos(a) * h * 0.45), mid = V(tip.x * 0.3, h * 0.65, tip.z * 0.3);
    const c = new THREE.QuadraticBezierCurve3(V(0, 0.18, 0), mid, tip);
    b.add('stem', tube(c.getPoints(4), 0.015, 4), { c: '#78a945' });
    for (let k = 2; k <= 7; k++) for (const s of [-1, 1])
      b.add('carrotLeaf', leafGeo(0.2 - k * 0.012, 0.07, { seg: 3 }), { p: c.getPoint(k / 7), r: [-0.5, a + s * 0.95, 0], c: tint() });
  }
}
export const BED = { w: 9, d: 5, soil: 0.92 };
export const CROPS = {
  tomato: { cols: 5, rows: 2, grow: (b, stage) => tomato(b, stage) },
  cabbage: { cols: 5, rows: 3, grow: (b) => cabbage(b, false) },
  redcabbage: { cols: 5, rows: 3, grow: (b) => cabbage(b, true) },
  kale: { cols: 5, rows: 3, grow: (b) => kale(b) },
  carrot: { cols: 9, rows: 4, grow: (b) => carrot(b) },
};
export function cropSpots(type) {
  const { cols, rows } = CROPS[type], out = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push(V(
    -BED.w / 2 + 0.95 + (i * (BED.w - 1.9)) / (cols - 1) + rnd(-0.08, 0.08), BED.soil + 0.08,
    -BED.d / 2 + 1 + (j * (BED.d - 2)) / (rows - 1) + rnd(-0.08, 0.08)));
  return out;
}

// ---------- structures ----------
export function bed(b, variant = 0) {
  const { w, d } = BED;
  for (let row = 0; row < 3; row++) {
    const y = 0.18 + row * 0.34, c = ['#d8b48c', '#f3d3a8', '#e6c094'][(row + variant) % 3];
    for (const s of [-1, 1]) {
      const split = rnd(-1.6, 1.6);
      for (const [x0, x1] of [[-w / 2, split], [split, w / 2]])
        b.add('wood', rbox(x1 - x0 - 0.04, 0.31, 0.26), { p: V((x0 + x1) / 2, y, s * (d / 2)), c });
      b.add('wood', rbox(0.26, 0.31, d - 0.28), { p: V(s * (w / 2 - 0.13), y, 0), c });
    }
  }
  for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) {
    b.add('wood', rbox(0.38, 1.3, 0.38, 0.08), { p: V(x, 0.65, z), c: '#b98f66' });
    b.add('metal', sph(0.055, 6, 4), { p: V(x, 0.85, z + Math.sign(z) * 0.2) });
    b.add('metal', sph(0.055, 6, 4), { p: V(x, 0.4, z + Math.sign(z) * 0.2) });
  }
  const soil = new THREE.PlaneGeometry(w - 0.3, d - 0.3, 36, 30).rotateX(-Math.PI / 2);
  const p = soil.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, Math.sin(p.getZ(i) * 4.2) * 0.07 + Math.sin(p.getX(i) * 9 + p.getZ(i) * 7) * 0.025 + rnd(-0.02, 0.02));
  soil.computeVertexNormals();
  b.add('soil', soil, { p: V(0, BED.soil, 0) });
  for (let i = 0; i < 46; i++)
    b.add('soil', new THREE.DodecahedronGeometry(rnd(0.05, 0.12)), { p: V(rnd(-w / 2 + 0.4, w / 2 - 0.4), BED.soil + 0.05, rnd(-d / 2 + 0.4, d / 2 - 0.4)), r: [rnd(0, 3), rnd(0, 3), 0], c: '#d5c0ad' });
}

export function tree(b, apple) {
  b.add('bark', tube([V(), V(0.15, 1.6, 0), V(-0.05, 3.2, 0.1)], 0.42, 8), {});
  for (let i = 0; i < 6; i++) b.add('bark', cyl(0.05, 0.2, 1.1, 6), { p: V(Math.sin(i) * 0.5, 0.15, Math.cos(i) * 0.5), r: [Math.cos(i) * 1.2, 0, -Math.sin(i) * 1.2] });
  const clumps = [[0, 4.7, 0, 1.9], [-1.5, 3.9, 0.4, 1.3], [1.5, 4.1, -0.3, 1.4], [0.2, 4, 1.4, 1.2], [-0.3, 4.2, -1.4, 1.2], [0.4, 5.9, 0.2, 1.1]];
  for (const [x, y, z, r] of clumps) {
    b.add('bark', tube([V(0, 2.6, 0), V(x * 0.5, (y + 2.6) / 2, z * 0.5), V(x, y, z)], 0.13, 6), {});
    b.add('foliage', lumpy(sph(r * 0.7, 14, 10), 0.18), { p: V(x, y, z), c: '#8aa878' });
    for (let i = 0; i < 55 * r; i++) {
      const u = rnd(-1, 1), a = rnd(0, 6.28), s = Math.sqrt(1 - u * u);
      const n = V(s * Math.cos(a), u, s * Math.sin(a));
      b.add('foliage', leafGeo(rnd(0.35, 0.55), 0.3, { seg: 3 }), { p: V(x, y, z).addScaledVector(n, r * rnd(0.68, 0.92)), r: [rnd(-0.7, 0.7), rnd(0, 6.28), rnd(-0.5, 0.5)], c: tint() });
    }
    if (apple) for (let i = 0; i < 6; i++) {
      const a = rnd(0, 6.28);
      b.add('fruit', sph(0.17), { p: V(x + Math.cos(a) * r * 0.92, y + rnd(-0.6, 0.3), z + Math.sin(a) * r * 0.92), c: '#d94a2b' });
    }
  }
}

export function fence(b, from, to) {
  const d = to.clone().sub(from), n = Math.round(d.length() / 1.1), yaw = -Math.atan2(d.z, d.x);
  for (let i = 0; i <= n; i++) {
    const p = from.clone().addScaledVector(d, i / n), h = i % 4 === 0 ? 1.7 : 1.35;
    b.add('wood', rbox(0.24, h, 0.14), { p: p.clone().setY(h / 2), r: [0, yaw, rnd(-0.04, 0.04)], c: '#f0d8b4' });
    b.add('wood', new THREE.ConeGeometry(0.17, 0.22, 4), { p: p.clone().setY(h + 0.09), r: [0, yaw + Math.PI / 4, 0], c: '#dfc199' });
  }
  for (const y of [0.45, 1.0]) b.add('wood', rbox(d.length(), 0.14, 0.09), { p: from.clone().addScaledVector(d, 0.5).setY(y), r: [0, yaw, 0], c: '#d9b88c' });
}

export function beehive(b) {
  for (const x of [-0.7, 0.7]) for (const z of [-0.55, 0.55]) b.add('wood', rbox(0.16, 0.6, 0.16), { p: V(x, 0.3, z), c: '#a98560' });
  b.add('wood', rbox(1.9, 0.14, 1.6), { p: V(0, 0.65, 0) });
  [['#f2e3bd', 1.05], ['#e9c46a', 1.67], ['#f2e3bd', 2.29]].forEach(([c, y]) => {
    b.add('paint', rbox(1.6, 0.58, 1.3, 0.05), { p: V(0, y, 0), c });
    b.add('paint', rbox(0.4, 0.09, 0.05), { p: V(0, y + 0.08, 0.66), c: '#7a5a35' });
  });
  b.add('paint', rbox(0.62, 0.1, 0.05), { p: V(0, 0.85, 0.66), c: '#2c1d10' });
  b.add('wood', rbox(0.8, 0.06, 0.3), { p: V(0, 0.76, 0.78) });
  for (const s of [-1, 1]) b.add('paint', rbox(1.15, 0.13, 1.6, 0.05), { p: V(s * 0.45, 2.82, 0), r: [0, 0, -s * 0.45], c: '#a8502f' });
  b.add('paint', rbox(1.55, 0.3, 1.3), { p: V(0, 2.66, 0), c: '#e2d0a6' });
}

export function sprayer(b) {
  b.add('paint', cyl(0.42, 0.42, 1.1, 18), { p: V(0, 0.75, 0), c: '#3f8f8a' });
  b.add('paint', sph(0.42, 18, 10), { p: V(0, 1.3, 0), s: [1, 0.45, 1], c: '#3f8f8a' });
  for (const y of [0.3, 1.2]) b.add('metal', new THREE.TorusGeometry(0.43, 0.035, 6, 22), { p: V(0, y, 0), r: [Math.PI / 2, 0, 0] });
  b.add('metal', cyl(0.07, 0.07, 0.4), { p: V(0, 1.65, 0) });
  b.add('metal', rbox(0.45, 0.08, 0.08), { p: V(0, 1.86, 0) });
  b.add('paint', tube([V(0.35, 0.4, 0), V(1, 0.2, 0.3), V(1.1, 0.9, 0.1), V(1.25, 1.4, 0)], 0.045, 14), { c: '#2d2a26' });
  b.add('metal', cyl(0.035, 0.035, 0.9), { p: V(1.55, 1.6, 0), r: [0, 0, -0.95] });
  b.add('metal', new THREE.ConeGeometry(0.13, 0.22, 10), { p: V(1.94, 1.88, 0), r: [0, 0, 2.2] });
}

export function wheelbarrow(b) {
  const tray = cyl(1, 0.65, 0.65, 4).rotateY(Math.PI / 4);
  b.add('paint', tray, { p: V(0, 0.95, 0), s: [1.35, 1, 0.9], c: '#b4553a' });
  b.add('soil', lumpy(sph(0.78, 16, 10), 0.14), { p: V(0, 1.24, 0), s: [1.15, 0.38, 0.75] });
  b.add('paint', new THREE.TorusGeometry(0.38, 0.14, 8, 18), { p: V(1.15, 0.5, 0), c: '#2f2b27' });
  b.add('metal', cyl(0.14, 0.14, 0.34), { p: V(1.15, 0.5, 0), r: [Math.PI / 2, 0, 0] });
  for (const z of [-0.48, 0.48]) {
    b.add('wood', rbox(2.6, 0.11, 0.11), { p: V(-0.3, 0.68, z), r: [0, 0, -0.1] });
    b.add('metal', cyl(0.05, 0.05, 0.62), { p: V(-0.65, 0.31, z) });
  }
}

export function wateringCan(b) {
  b.add('metal', cyl(0.42, 0.46, 0.75, 18), { p: V(0, 0.4, 0) });
  b.add('metal', cyl(0.06, 0.1, 0.95), { p: V(0.67, 0.65, 0), r: [0, 0, -0.95] });
  b.add('metal', cyl(0.18, 0.08, 0.16), { p: V(1.08, 0.94, 0), r: [0, 0, -0.95] });
  b.add('metal', new THREE.TorusGeometry(0.34, 0.045, 6, 18, Math.PI), { p: V(-0.08, 0.77, 0) });
}

export function crate(b, fill) {
  b.add('wood', rbox(1.5, 0.1, 1.1), { p: V(0, 0.08, 0) });
  for (const y of [0.3, 0.58]) {
    for (const s of [-1, 1]) {
      b.add('wood', rbox(1.5, 0.2, 0.07), { p: V(0, y, s * 0.55) });
      b.add('wood', rbox(0.07, 0.2, 1.05), { p: V(s * 0.72, y, 0) });
    }
  }
  for (let i = 0; i < 26; i++) b.add('fruit', sph(rnd(0.14, 0.18)), { p: V(rnd(-0.55, 0.55), rnd(0.35, 0.62), rnd(-0.35, 0.35)), c: fill });
}

export function barrel(b) {
  const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => new THREE.Vector2(0.6 + Math.sin(t * Math.PI) * 0.16, t * 1.6));
  b.add('wood', new THREE.LatheGeometry(pts, 20), { c: '#c99a6c' });
  for (const [y, r] of [[0.18, 0.67], [0.8, 0.77], [1.42, 0.67]]) b.add('metal', new THREE.TorusGeometry(r, 0.04, 5, 26), { p: V(0, y, 0), r: [Math.PI / 2, 0, 0] });
  b.add('paint', new THREE.CircleGeometry(0.58, 20), { p: V(0, 1.5, 0), r: [-Math.PI / 2, 0, 0], c: '#4f93a8' });
}

export function scarecrow(b) {
  b.add('wood', rbox(0.18, 3, 0.18), { p: V(0, 1.5, 0) });
  b.add('wood', rbox(2.3, 0.14, 0.14), { p: V(0, 2.2, 0) });
  b.add('paint', cyl(0.34, 0.55, 1.15, 10), { p: V(0, 1.85, 0), c: '#4a6fa5' });
  b.add('paint', rbox(0.3, 0.3, 0.05), { p: V(0.14, 1.7, 0.47), r: [-0.18, 0, 0.2], c: '#c4603a' });
  for (const s of [-1, 1]) {
    b.add('paint', cyl(0.16, 0.2, 0.85, 8), { p: V(s * 0.7, 2.2, 0), r: [0, 0, Math.PI / 2], c: '#4a6fa5' });
    for (let i = 0; i < 9; i++) b.add('straw', cyl(0.012, 0.02, 0.4, 4), { p: V(s * 1.2, 2.18 + rnd(-0.1, 0.1), rnd(-0.1, 0.1)), r: [rnd(-0.4, 0.4), 0, Math.PI / 2 + rnd(-0.4, 0.4)] });
  }
  b.add('straw', sph(0.38, 14, 10), { p: V(0, 2.8, 0) });
  for (const x of [-0.13, 0.13]) b.add('paint', sph(0.05, 6, 4), { p: V(x, 2.86, 0.36), c: '#2a1c10' });
  b.add('straw', cyl(0.72, 0.72, 0.07, 18), { p: V(0, 3.08, 0), r: [0.08, 0, 0.08] });
  b.add('straw', cyl(0.3, 0.38, 0.42, 14), { p: V(0, 3.3, 0) });
  b.add('paint', cyl(0.39, 0.39, 0.1, 14), { p: V(0, 3.18, 0), c: '#b4553a' });
}

export function lantern(b) {
  b.add('wood', rbox(0.16, 2.2, 0.16), { p: V(0, 1.1, 0), c: '#8c6a4a' });
  b.add('metal', rbox(0.5, 0.08, 0.5), { p: V(0, 2.22, 0) });
  b.add('flower', rbox(0.32, 0.4, 0.32), { p: V(0, 2.46, 0), c: '#ffd58a' });
  b.add('metal', new THREE.ConeGeometry(0.38, 0.28, 4), { p: V(0, 2.8, 0), r: [0, Math.PI / 4, 0] });
}
