// Assembles the diorama from layout.json and turns runtime events into visuals. Pure view.
import * as THREE from '../vendor/three/three.module.js';
import * as K from './kit.js';
import * as TX from './textures.js';
import { rnd } from './textures.js';
import { instance } from './models.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FLAG = { blue: '#2f6fb3', gold: '#d9a404', rust: '#b4532a' };
const FLAG_LABELS = { blue: 'maint.origin', gold: 'policy.origin', rust: 'deploy.origin' };
const EMBLEM = { blue: '●', gold: '◆', rust: '▲' };
const at = (x, z, ry = 0, s = 1, y = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s));

export function buildWorld(scene, mats, layout, models) {
  const anim = [];          // per-frame updaters
  const beds = new Map(), flags = new Map(), picks = [];
  const still = new K.Builder();
  const { halfW, back, front } = layout.island, ch = layout.channel;

  ground(scene, mats, still, halfW, back, front, ch);
  const contact = [];       // soft contact shadows [x, z, sx, sz]

  // beds
  const spots = layout.beds.map((b) => at(b.x, b.z));
  if (models['plot-bed']) instance(models['plot-bed'], spots, scene);
  layout.beds.forEach((def, i) => {
    if (!models['plot-bed']) { still.push(V(def.x, 0, def.z)); K.bed(still, i); still.pop(); }
    contact.push([def.x, def.z, 13, 8]);
    still.push(V(def.x, 0, def.z));
    still.add('wood', new THREE.BoxGeometry(0.12, 0.8, 0.1), { p: V(-3.4, 0.45, 2.85), c: '#8c6a4a' });
    still.add('paint', new THREE.BoxGeometry(1.1, 0.55, 0.09), { p: V(-3.4, 0.95, 2.87), r: [-0.2, 0, 0], c: '#6b4526' });
    still.add('paint', new THREE.SphereGeometry(0.13, 10, 8), { p: V(-2.86, 1.3, 2.87), c: FLAG[def.owner] });
    still.pop();
    label(scene, `Bed ${def.id}`, def.x - 3.4, 0.95, def.z + 2.93, 1.4, 0.47, -0.2);
    beds.set(def.id, makeBed(scene, mats, def, models, anim));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(K.BED.w, 2.6, K.BED.d), new THREE.MeshBasicMaterial());
    hit.position.set(def.x, 1.3, def.z); hit.userData.bed = def.id; hit.updateMatrixWorld(); picks.push(hit);
  });

  // props
  const make = {
    beehive: K.beehive, sprayer: K.sprayer, tree: (b) => K.tree(b, false), 'apple-tree': (b) => K.tree(b, true),
    scarecrow: K.scarecrow, wheelbarrow: K.wheelbarrow, 'watering-can': K.wateringCan,
    crate: (b, p) => K.crate(b, p.fill), barrel: K.barrel, lantern: K.lantern,
  };
  const overridden = {};
  for (const p of layout.props) {
    const name = p.asset === 'apple-tree' && models.tree ? 'tree' : p.asset;
    if (models[name]) (overridden[name] ||= []).push(at(p.x, p.z, p.ry, p.s));
    else if (make[p.asset]) { still.push(V(p.x, 0, p.z), p.ry || 0, p.s || 1); make[p.asset](still, p); still.pop(); }
    const big = name.includes('tree') ? 9 : name === 'lantern' ? 1.4 : 3;
    contact.push([p.x, p.z, big, big]);
  }
  for (const [n, list] of Object.entries(overridden)) instance(models[n], list, scene);

  K.fence(still, V(-halfW + 1, 0, back + 0.8), V(halfW - 1, 0, back + 0.8));
  K.fence(still, V(-halfW + 0.8, 0, back + 1.6), V(-halfW + 0.8, 0, -5));
  K.fence(still, V(halfW - 0.8, 0, back + 1.6), V(halfW - 0.8, 0, -5));

  const water = channel(scene, mats, still, ch, models, anim);
  const gate = makeGate(scene, mats, still, ch, models);
  contact.push([ch.gateX, ch.z, 6, 5]);
  scene.add(still.build(mats));
  contactShadows(scene, contact);

  for (const f of layout.flags) flags.set(f.color, makeFlag(scene, mats, f, models, anim));
  const hive = layout.props.find((p) => p.asset === 'beehive');
  const bees = makeBees(scene, V(hive.x, 2, hive.z), anim);
  const spray = makeSpray(scene, anim);
  butterflies(scene, anim);
  const conflict = makeConflict(scene, layout, gate, water, anim);
  const domeModel = models.dome;
  if (domeModel) for (const b of beds.values()) { b.dome.clear(); instance(domeModel, [new THREE.Matrix4()], b.dome); }

  const b2 = layout.beds.find((b) => b.id === 'B2');
  const marker = new THREE.Group();
  marker.visible = false;
  scene.add(marker);
  const markerPlane = (text) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.0),
      new THREE.MeshBasicMaterial({ map: TX.sign(text), transparent: true, depthWrite: false, toneMapped: false })
    );
    mesh.position.set(b2.x, 7.2, b2.z);
    return mesh;
  };
  const marker20 = markerPlane('20:00');
  const markerWed = markerPlane('Wed 20:00');
  marker.add(marker20, markerWed);
  const setMarker = (text, show) => {
    marker.visible = !!show;
    marker20.visible = !!show && text === '20:00';
    markerWed.visible = !!show && text !== '20:00';
  };

  return { beds, flags, picks, gate, water, bees, spray, conflict, anim, marker, setMarker };
}

function label(scene, text, x, y, z, w, h, tilt = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: TX.sign(text), roughness: 0.9 }));
  m.position.set(x, y, z); m.rotation.x = tilt; scene.add(m);
}

// ---------- island, paths, tufts ----------
function ground(scene, mats, still, W, back, front, ch) {
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#f5f1e8' }));
  paper.position.y = -4.2; scene.add(paper);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.8, (front - back) * 1.7).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: TX.radial('rgba(90,66,40,0.42)', 'rgba(90,66,40,0)'), transparent: true, depthWrite: false }));
  shade.position.set(0, -4.15, (back + front) / 2); scene.add(shade);

  const shape = new THREE.Shape(), r = 4, x0 = -W, x1 = W, y0 = -front, y1 = -back;
  shape.moveTo(x0 + r, y0); shape.lineTo(x1 - r, y0); shape.quadraticCurveTo(x1, y0, x1, y0 + r);
  shape.lineTo(x1, y1 - r); shape.quadraticCurveTo(x1, y1, x1 - r, y1); shape.lineTo(x0 + r, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - r); shape.lineTo(x0, y0 + r); shape.quadraticCurveTo(x0, y0, x0 + r, y0);
  const top = new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2);
  const uv = top.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.09, uv.getY(i) * 0.09);
  still.add('grass', top);
  // soil cross-section skirt
  const pts = shape.getSpacedPoints(160), pos = [], uvs = [];
  let run = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], u0 = run * 0.08, u1 = (run += a.distanceTo(b)) * 0.08;
    const A = [a.x, 0, -a.y], B = [b.x, 0, -b.y], C = [b.x * 0.97, -4, -b.y * 0.97], D = [a.x * 0.97, -4, -a.y * 0.97];
    pos.push(...A, ...D, ...B, ...B, ...D, ...C);
    uvs.push(u0, 1, u0, 0, u1, 1, u1, 1, u0, 0, u1, 0);
  }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  skirt.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  skirt.computeVertexNormals();
  still.add('strata', skirt);

  const path = (w, d, x, z) => {
    const g = new THREE.PlaneGeometry(w, d, Math.ceil(w * 1.5), Math.ceil(d * 1.5)).rotateX(-Math.PI / 2);
    const p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) + x) * 0.18, (p.getZ(i) + z) * 0.18);
      if (Math.abs(p.getX(i)) > w / 2 - 0.1) p.setX(i, p.getX(i) + rnd(-0.18, 0.18));
      if (Math.abs(p.getZ(i)) > d / 2 - 0.1) p.setZ(i, p.getZ(i) + rnd(-0.18, 0.18));
    }
    still.add('gravel', g, { p: V(x, 0.02 + rnd(0, 0.008), z) });
  };
  path(47, 2.6, 0, -3.25);
  for (const x of [-11, 0, 11]) path(1.6, 17, x, -3);
  path(3, 6, 0, 13.8);
  for (let i = 0; i < 260; i++) {
    const onPath = i % 2, x = onPath ? rnd(-23, 23) : [-11, 0, 11][i % 3] + rnd(-1, 1);
    const z = onPath ? -3.25 + rnd(-1.5, 1.5) : rnd(-11, 5);
    still.add('stone', new THREE.DodecahedronGeometry(rnd(0.05, 0.15)), { p: V(x, 0.05, z), s: [1, 0.5, 1], r: [0, rnd(0, 3), 0] });
  }

  // grass tufts and meadow flowers, kept off beds, paths and water
  const free = (x, z) => !(Math.abs(z - ch.z) < 2 || Math.abs(z + 3.25) < 1.6 || (z > -11.5 && z < 4.6 && Math.abs(x) < 22.5));
  const spot = () => { for (let k = 0; k < 60; k++) { const x = rnd(-W + 1.5, W - 1.5), z = rnd(back + 1.5, front - 1.2); if (free(x, z)) return [x, z]; } return [W - 3, front - 3]; };
  const blade = [], uvb = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, ox = Math.cos(a) * 0.12, oz = Math.sin(a) * 0.12, h = 0.28 + (i % 3) * 0.1;
    blade.push(ox - 0.045, 0, oz, ox + 0.045, 0, oz, ox * 2.4, h, oz * 2.4);
    uvb.push(0, 0, 1, 0, 0.5, 1);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(blade, 3));
  tg.setAttribute('normal', new THREE.Float32BufferAttribute(Array(blade.length / 3).fill([0, 1, 0]).flat(), 3));
  const tufts = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 1 }), 700);
  const col = new THREE.Color();
  for (let i = 0; i < 700; i++) {
    const [x, z] = spot();
    tufts.setMatrixAt(i, at(x, z, rnd(0, 6), rnd(0.7, 1.5)));
    tufts.setColorAt(i, col.set(['#86a348', '#9bb552', '#6f9040'][i % 3]));
  }
  tufts.receiveShadow = true; scene.add(tufts);
  for (let i = 0; i < 80; i++) {
    const [x, z] = spot(), c = ['#fff4dd', '#ffd23f', '#e9798f', '#b79be8'][i % 4];
    for (let j = 0; j < 3; j++) K.flower(still, V(x + rnd(-0.4, 0.4), rnd(0.18, 0.34), z + rnd(-0.4, 0.4)), c, 0.13);
  }
  for (let i = 0; i < 46; i++) {
    const [x, z] = spot();
    still.add('stone', K.lumpy(new THREE.IcosahedronGeometry(rnd(0.15, 0.5), 1), 0.22), { p: V(x, 0.08, z), s: [1, 0.62, 1], r: [0, rnd(0, 3), 0] });
  }
}

function contactShadows(scene, list) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: TX.radial('rgba(38,28,12,0.55)', 'rgba(38,28,12,0)'), transparent: true, depthWrite: false }), list.length);
  list.forEach(([x, z, sx, sz], i) => m.setMatrixAt(i, new THREE.Matrix4().makeScale(sx, 1, sz).setPosition(x, 0.045, z)));
  scene.add(m);
}

// ---------- one bed: crops + state visuals ----------
function makeBed(scene, mats, def, models, anim) {
  const root = new THREE.Group();
  root.position.set(def.x, 0, def.z); scene.add(root);
  const stages = {}, spots = K.cropSpots(def.crop);
  const model = (stage) => def.crop === 'tomato' ? models[`tomato-stage${stage}`] : def.crop !== 'carrot' ? models.brassica : null;
  const grow = (stage) => {
    if (stages[stage]) return stages[stage];
    const g = new THREE.Group();
    if (model(stage)) {
      instance(model(stage), spots.map((p) => at(p.x, p.z, rnd(0, 6), rnd(0.9, 1.1), p.y)), g);
      g.children.forEach((c) => { c.material = c.material.clone(); });
    } else {
      const b = new K.Builder();
      for (const p of spots) { b.push(p); K.CROPS[def.crop].grow(b, stage); b.pop(); }
      g.add(b.build(mats, { own: true }));
    }
    root.add(g);
    return (stages[stage] = g);
  };

  const overlay = (color) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(K.BED.w + 1.6, K.BED.d + 1.6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, alphaMap: TX.softRect(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    m.visible = false; root.add(m); return m;
  };
  const amber = overlay('#ffae1f'); amber.position.y = 1.25;
  const consent = overlay('#ff5a1f'); consent.position.y = 1.18;

  const motes = 70, mp = new Float32Array(motes * 3);
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const bloom = new THREE.Points(mg, new THREE.PointsMaterial({ map: TX.radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: '#ffe27a', size: 0.34, transparent: true, depthWrite: false, toneMapped: false }));
  const seeds = Array.from({ length: motes }, () => [rnd(-4, 4), rnd(-2, 2), rnd(0, 1)]);
  bloom.visible = false; bloom.frustumCulled = false; root.add(bloom);

  const dome = new THREE.Group(); dome.visible = false; root.add(dome);
  const hexTex = TX.hex(); hexTex.repeat.set(4, 2);
  const shell = new THREE.MeshStandardMaterial({ color: '#d9a404', emissive: '#d9a404', emissiveIntensity: 0.9, map: hexTex, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.7, side: THREE.DoubleSide });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), shell);
  cap.scale.set(5.7, 4.4, 3.7); dome.add(cap);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 8, 80), new THREE.MeshBasicMaterial({ color: '#f2c230' }));
  rim.rotation.x = Math.PI / 2; rim.scale.set(5.7, 3.7, 3); rim.position.y = 0.12; dome.add(rim);

  const bed = { def, root, dome, state: 'healthy', asking: false, rise: 0, stage: def.stage || 1,
    center: V(def.x, 1.4, def.z),
    set(state) {
      this.state = state;
      const shown = grow(state === 'bloom' && def.crop === 'tomato' ? 3 : this.stage);
      for (const s of Object.values(stages)) s.visible = s === shown;
      shown.traverse((o) => { if (o.isMesh) o.material.color.set(state === 'sprayed' ? '#b4d8ee' : state === 'warn' ? '#ffe0a0' : '#ffffff'); });
      amber.visible = state === 'warn';
      bloom.visible = state === 'bloom';
      if (state === 'blocked') dome.visible = true;
    } };
  bed.set('healthy');
  if (def.crop === 'tomato') grow(3).visible = bed.stage === 3;

  anim.push((dt, t) => {
    if (amber.visible) amber.material.opacity = 0.3 + 0.16 * Math.sin(t * 3);
    consent.visible = bed.asking;
    if (bed.asking) consent.material.opacity = 0.34 + 0.26 * Math.sin(t * 5);
    bed.rise = THREE.MathUtils.damp(bed.rise, bed.state === 'blocked' ? 1 : 0, 4, dt);
    dome.visible = bed.rise > 0.01;
    dome.scale.set(0.85 + 0.15 * bed.rise, Math.max(0.01, bed.rise), 0.85 + 0.15 * bed.rise);
    hexTex.offset.x = t * 0.025;
    if (bloom.visible) {
      seeds.forEach(([x, z, k], i) => { const u = (k + t * 0.12) % 1; mp.set([x + Math.sin(t + k * 9) * 0.25, 1.6 + u * 2.4, z], i * 3); });
      mg.attributes.position.needsUpdate = true;
    }
  });
  return bed;
}

// ---------- water channel and sluice gate ----------
function channel(scene, mats, still, ch, models, anim) {
  const { x0, x1, z, gateX } = ch;
  still.add('soil', new THREE.PlaneGeometry(x1 - x0, 1.9, 40, 2).rotateX(-Math.PI / 2), { p: V((x0 + x1) / 2, 0.06, z), c: '#8a7460' });
  if (models.channel) instance(models.channel, [at((x0 + x1) / 2, z)], scene);
  else for (let x = x0; x <= x1; x += 0.82) for (const s of [-1, 1]) {
    if (Math.abs(x - gateX) < 1.6) continue;
    still.add('stone', K.lumpy(new THREE.IcosahedronGeometry(0.42, 1), 0.16), { p: V(x + rnd(-0.08, 0.08), 0.2, z + s * 1.12), s: [1.15, 0.75, 0.85], r: [0, rnd(-0.3, 0.3), 0] });
    if (rnd() < 0.25) for (let k = 0; k < 6; k++) still.add('stem', new THREE.ConeGeometry(0.025, rnd(0.5, 1), 4), { p: V(x + rnd(-0.3, 0.3), 0.4, z + s * rnd(1.45, 1.75)), r: [rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3)], c: '#7fa044' });
  }
  for (const x of [x0 - 0.4, x1 + 0.4]) still.add('stone', new THREE.BoxGeometry(0.7, 0.55, 2.9), { p: V(x, 0.27, z) });
  const normal = TX.ripples(); normal.repeat.set(10, 1);
  const water = new THREE.MeshStandardMaterial({ color: '#2b8298', normalMap: normal, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.9, envMapIntensity: 0.8 });
  const run = (from, to, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.75).rotateX(-Math.PI / 2).translate(0.5, 0, 0), water);
    m.position.set(from, y, z); m.scale.x = to - from; m.receiveShadow = true; scene.add(m); return m;
  };
  run(x0, gateX - 0.2, 0.3);
  const down = run(gateX + 0.2, x1, 0.28);
  const trickle = 0.001;
  const state = { flow: 0, target: 0, set(v) { this.target = v; } };
  down.scale.x = trickle;
  anim.push((dt) => {
    normal.offset.x -= dt * (0.05 + state.flow * 0.08);
    state.flow = THREE.MathUtils.damp(state.flow, state.target, 1.1, dt);
    down.visible = state.flow > 0.004;
    down.scale.x = Math.max(trickle, (x1 - gateX - 0.2) * state.flow);
  });
  return state;
}

function makeGate(scene, mats, still, ch, models) {
  const { gateX: x, z, slot } = ch;
  const lift = new THREE.Group(), wheel = new THREE.Group();
  if (models.gate) {
    instance(models.gate, [at(0, 0, Math.PI / 2)], lift);
    lift.position.set(x, 0, z); scene.add(lift);
  } else {
    for (const s of [-1, 1]) {
      still.add('wood', new THREE.BoxGeometry(0.42, 3, 0.42), { p: V(x, 1.5, z + s * 1.15), c: '#c29a70' });
      still.add('stone', new THREE.BoxGeometry(1.3, 0.55, 0.7), { p: V(x, 0.27, z + s * 1.35) });
      still.add('metal', new THREE.BoxGeometry(0.5, 0.12, 0.5), { p: V(x, 2.6, z + s * 1.15) });
    }
    still.add('wood', new THREE.BoxGeometry(0.5, 0.35, 2.9), { p: V(x, 3.15, z), c: '#b08860' });
    const b = new K.Builder();
    for (let i = 0; i < 3; i++) b.add('wood', new THREE.BoxGeometry(0.22, 0.42, 1.86), { p: V(0, 0.28 + i * 0.44, 0), c: ['#d9b285', '#c59b6e', '#d2a97c'][i] });
    b.add('metal', new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), { p: V(0, 2.4, 0) });
    for (const y of [0.3, 1.15]) b.add('metal', new THREE.BoxGeometry(0.26, 0.09, 1.9), { p: V(0, y, 0) });
    lift.add(b.build(mats)); lift.position.set(x, 0, z); scene.add(lift);
    const w = new K.Builder();
    w.add('paint', new THREE.TorusGeometry(0.55, 0.07, 8, 28), { c: '#8e3b26' });
    for (let i = 0; i < 6; i++) w.add('paint', new THREE.BoxGeometry(1.05, 0.07, 0.07), { r: [0, 0, (i * Math.PI) / 6], c: '#8e3b26' });
    wheel.add(w.build(mats)); wheel.position.set(x, 3.95, z); wheel.rotation.y = Math.PI / 2; scene.add(wheel);
    still.add('metal', new THREE.CylinderGeometry(0.07, 0.07, 0.7, 8), { p: V(x, 3.6, z) });
  }
  still.add('wood', new THREE.BoxGeometry(0.16, 1.7, 0.16), { p: V(x + 2.4, 0.85, z + 2), c: '#8c6a4a' });
  still.add('wood', new THREE.BoxGeometry(1.9, 0.95, 0.12), { p: V(x + 2.4, 1.85, z + 2), c: '#d9b88c' });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.8), new THREE.MeshStandardMaterial({ map: TX.sign(slot), roughness: 0.9 }));
  face.position.set(x + 2.4, 1.85, z + 2.07); scene.add(face);
  const state = { open: 0, target: 0, pos: V(x, 1.8, z) };
  state.update = (dt) => {
    state.open = THREE.MathUtils.damp(state.open, state.target, 2, dt);
    lift.position.y = state.open * 1.35;
    wheel.rotation.z = state.open * Math.PI * 3;
  };
  return state;
}

// ---------- flags, bees, butterflies, spray ----------
function makeFlag(scene, mats, f, models, anim) {
  const root = new THREE.Group(); root.position.set(f.x, 0, f.z); scene.add(root);
  const b = new K.Builder();
  b.add('wood', new THREE.CylinderGeometry(0.09, 0.14, 5.6, 8), { p: V(0, 2.8, 0), c: '#d0a878' });
  b.add('paint', new THREE.SphereGeometry(0.2, 12, 8), { p: V(0, 5.7, 0), c: '#d9a404' });
  b.add('stone', new THREE.CylinderGeometry(0.45, 0.6, 0.35, 9), { p: V(0, 0.17, 0) });
  const model = models[`flags-${f.color}`];
  const holder = new THREE.Group(); root.add(holder);
  let cloth = null, base;
  if (model) instance(model, [new THREE.Matrix4()], holder);
  else {
    root.add(b.build(mats));
    const g = new THREE.PlaneGeometry(2.6, 1.6, 18, 6).translate(1.34, 0, 0);
    if (f.x > 0) { g.translate(-2.68, 0, 0); }
    base = g.attributes.position.array.slice();
    cloth = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: TX.cloth(FLAG[f.color], EMBLEM[f.color]), side: THREE.DoubleSide, roughness: 0.9, emissive: '#d9a404', emissiveIntensity: 0 }));
    cloth.castShadow = true; holder.add(cloth);
  }
  const flag = { raised: false, flash: 0, h: 0, pos: V(f.x, 5, f.z) };
  const name = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.sign(FLAG_LABELS[f.color] || f.color), transparent: true, depthWrite: false }));
  name.scale.set(3.2, 1.6, 1);
  name.position.set(0, 6.9, 0);
  root.add(name);
  anim.push((dt, t) => {
    flag.h = THREE.MathUtils.damp(flag.h, flag.raised ? 1 : 0, 3, dt);
    flag.flash = Math.max(0, flag.flash - dt * 0.45);
    if (!cloth) { holder.position.y = flag.h * 1.2; return; }
    holder.position.y = 3.6 + flag.h * 1.1;
    const p = cloth.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], k = Math.abs(x) / 2.7;
      p.setZ(i, Math.sin(x * 2.4 - t * 3.4) * 0.22 * k);
      p.setY(i, base[i * 3 + 1] + Math.sin(x * 1.7 - t * 2.6) * 0.07 * k);
    }
    p.needsUpdate = true; cloth.geometry.computeVertexNormals();
    cloth.material.emissiveIntensity = flag.flash * (0.55 + 0.45 * Math.sin(t * 16));
  });
  return flag;
}

function makeBees(scene, home, anim) {
  const n = 22;
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1.5, 1, 1), new THREE.MeshStandardMaterial({ color: '#f2b81d', roughness: 0.8 }), n);
  const wings = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }), n * 2);
  body.frustumCulled = wings.frustumCulled = false; scene.add(body, wings);
  const s = Array.from({ length: n }, () => ({ r: rnd(0.8, 2.6), a: rnd(0, 6.28), v: rnd(0.8, 2) * (rnd() < 0.5 ? -1 : 1), y: rnd(-0.6, 1.4) }));
  const state = { scared: 0 }, d = new THREE.Object3D();
  anim.push((dt, t) => {
    state.scared = Math.max(0, state.scared - dt * 0.25);
    const spread = 1 + Math.sin(Math.min(1, state.scared) * Math.PI) * 4;
    s.forEach((b, i) => {
      b.a += b.v * dt * (1 + state.scared * 2);
      d.position.set(home.x + Math.cos(b.a) * b.r * spread, home.y + b.y + Math.sin(t * 5 + i) * 0.15 + (spread - 1) * 0.35, home.z + Math.sin(b.a) * b.r * spread * 0.7);
      d.rotation.set(0, -b.a - (Math.PI / 2) * Math.sign(b.v), 0); d.scale.setScalar(1); d.updateMatrix(); body.setMatrixAt(i, d.matrix);
      for (const k of [0, 1]) {
        d.position.y += k ? 0 : 0.09; d.scale.set(1, 1, 0.5 + Math.abs(Math.sin(t * 40 + i)));
        d.rotation.x = k ? 0.5 : -0.5; d.updateMatrix(); wings.setMatrixAt(i * 2 + k, d.matrix);
      }
    });
    body.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  });
  return state;
}

function butterflies(scene, anim) {
  const wing = new THREE.CircleGeometry(0.22, 10).scale(1, 0.75, 1).translate(0.2, 0, 0).rotateX(-Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: ['#f39c3d', '#fff1c9', '#8fb8ee', '#f07f96'][i], side: THREE.DoubleSide, roughness: 0.8 });
    const l = new THREE.Mesh(wing, m), r = new THREE.Mesh(wing, m); r.scale.x = -1; g.add(l, r); scene.add(g);
    const c = [V(-18, 3, 13), V(14, 3.4, -13), V(-8, 3.2, -13), V(19, 2.8, 8)][i];
    anim.push((dt, t) => {
      const a = t * 0.5 + i * 2;
      g.position.set(c.x + Math.sin(a) * 4, c.y + Math.sin(a * 2.3) * 0.6, c.z + Math.sin(a * 1.7) * 2);
      g.rotation.y = a + 1.5;
      l.rotation.z = Math.sin(t * 13 + i) * 0.9; r.rotation.z = -l.rotation.z;
    });
  }
}

function makeSpray(scene, anim) {
  const n = 260, pos = new Float32Array(n * 3), vel = [];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: TX.radial('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)'), color: '#cdeeff', size: 0.55, transparent: true, depthWrite: false, opacity: 0 });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  let life = 0;
  anim.push((dt) => {
    if (life <= 0) { pts.visible = false; return; }
    life -= dt; m.opacity = Math.min(1, life);
    vel.forEach((v, i) => {
      v.y -= dt * 2.6;
      pos[i * 3] += v.x * dt; pos[i * 3 + 1] = Math.max(1, pos[i * 3 + 1] + v.y * dt); pos[i * 3 + 2] += v.z * dt;
    });
    g.attributes.position.needsUpdate = true;
  });
  return { puff(at) {
    for (let i = 0; i < n; i++) {
      pos.set([at.x - 4 + rnd(-0.5, 0.5), 3, at.z + rnd(-2, 2)], i * 3);
      vel[i] = V(rnd(1, 5), rnd(-0.6, 1.6), rnd(-0.7, 0.7));
    }
    life = 2.2; pts.visible = true;
  } };
}

// ---------- conflict beams ----------
function makeConflict(scene, layout, gate, water, anim) {
  let live = null;
  const beams = {};
  for (const f of layout.flags) {
    const from = V(f.x, 5.6, f.z), mid = from.clone().lerp(gate.pos, 0.5).setY(13);
    const curve = new THREE.QuadraticBezierCurve3(from, mid, gate.pos.clone().setY(4.2));
    const map = TX.streak(); map.repeat.set(5, 1);
    const color = new THREE.Color(FLAG[f.color]);
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.1, 8), new THREE.MeshBasicMaterial({ color, map, transparent: true, toneMapped: false }));
    const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.3, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
    const g = new THREE.Group(); g.add(core, halo); g.visible = false; scene.add(g);
    beams[f.color] = { g, core, halo, map, grow: 0 };
  }
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: '#ff5a1f', transparent: true, depthWrite: false, toneMapped: false }));
  orb.position.copy(gate.pos).setY(4.3); orb.visible = false; scene.add(orb);
  anim.push((dt, t) => {
    gate.update(dt);
    orb.visible = !!live && !live.winner;
    orb.scale.setScalar(4 + Math.sin(t * 7) * 1.1);
    for (const [name, b] of Object.entries(beams)) {
      const on = live && (live.winner ? name === live.winner : name === live.a || name === live.b);
      b.grow = THREE.MathUtils.damp(b.grow, on ? 1 : 0, 3.5, dt);
      b.g.visible = b.grow > 0.02;
      if (!b.g.visible) continue;
      const count = b.core.geometry.index.count;
      for (const m of [b.core, b.halo]) m.geometry.setDrawRange(0, Math.floor((count * Math.min(1, b.grow)) / 48) * 48);
      const solid = !!live?.winner;
      b.core.material.map = solid ? null : b.map;
      b.core.material.needsUpdate = b.wasSolid !== solid; b.wasSolid = solid;
      b.map.offset.x -= dt * 0.9;
      b.halo.material.opacity = solid ? 0.3 : 0.14 + 0.14 * Math.sin(t * 7);
    }
  });
  return {
    detect(a, b) { live = { a, b }; gate.target = 0; water.set(0); },
    resolve(winner) { live = { ...(live || {}), winner }; gate.target = 1; water.set(1); },
    clear() { live = null; gate.target = 0; water.set(0); },
    get live() { return live; },
  };
}
