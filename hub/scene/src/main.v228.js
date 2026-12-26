import * as THREE from '../vendor/three/three.module.js';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import { makeMaterials, wind } from './kit.js';
import { buildWorld } from './world.js';
import { loadModels } from './models.js';
import { makeDirector } from './director.js?v=228';
import { makeMap } from './fallback.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#view'), loading = $('#loading'), rows = new Map();
function progress(name, v, note) {
  if (!rows.has(name)) { const li = document.createElement('li'); $('#assets').append(li); rows.set(name, li); }
  rows.get(name).textContent = `${name.padEnd(16, '·')} ${note || Math.round(v * 100) + '%'}`;
}
const frame = () => new Promise((r) => setTimeout(r, 0));

async function boot() {
  const layout = window.__LAYOUT || (await (await fetch('./layout.json')).json());
  const map = makeMap($('#map'), layout);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !/force3d/.test(location.search + location.hash);
  const force2d = /force2d/.test(location.search + location.hash);
  let gl3 = null, world = null, director = null;
  const log = [], listeners = new Set();
  const queued = [];
  let apply = (n, p) => queued.push([n, p]);

  // The runtime calls emit(). The scene only reads; it never changes application state.
  const api = window.CommonGround = {
    emit(name, payload = {}) { if (name !== 'week:replay') log.push([name, payload]); apply(name, payload); },
    onPick(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };

  const toFlat = (why) => {
    canvas.hidden = true; $('#map').hidden = false; world = null;
    console.warn('[scene] showing 2D map:', why);
  };

  if (!force2d) try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    gl3 = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f5f1e8');
    scene.fog = new THREE.Fog('#f5f1e8', 60, 140);
    const camera = new THREE.PerspectiveCamera(35, 1, 1, 600);
    const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

    const sun = new THREE.DirectionalLight('#ffe9c4', 2.5);
    sun.position.set(40, 55, 25); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 30, bottom: -30, near: 20, far: 130 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
    const rim = new THREE.DirectionalLight('#ffcf9a', 0.8); rim.position.set(-35, 22, -40);
    scene.add(sun, rim, new THREE.HemisphereLight('#fff6e5', '#c9bfa8', 0.45));

    progress('textures', 0); await frame();
    const mats = makeMaterials();
    progress('textures', 1); progress('farm kit', 0); await frame();
    const models = await loadModels(layout, renderer, progress);
    world = buildWorld(scene, mats, layout, models);
    scene.traverse((o) => { const m = o.material; if (m?.isMeshStandardMaterial && !m.envMap) { m.envMap = env; } });
    progress('farm kit', 1); progress('lighting', 0); await frame();

    director = makeDirector(camera, canvas, scene.fog, reduce);
    const size = () => {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    addEventListener('resize', size); size(); director.snap();

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let down = null;
    canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const r = canvas.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(world.picks)[0];
      if (!hit) return director.wide();
      const bed = world.beds.get(hit.object.userData.bed);
      director.focus(bed, 26);
      caption(`Bed ${bed.def.id} · ${bed.def.crop} · ${bed.def.owner} household`);
      listeners.forEach((fn) => fn({ bed: bed.def.id }));
    });

    const clock = new THREE.Timer();
    let time = 0, frames = 0, since = 0;
    const tick = (dt) => {
      time += dt; wind.uTime.value = time;
      world.anim.forEach((fn) => fn(dt, time));
      director.update(dt);
    };
    renderer.setAnimationLoop((stamp) => {
      clock.update(stamp);
      tick(Math.min(clock.getDelta(), 0.05));
      renderer.render(scene, camera);
      frames++; since ||= performance.now();
      if (!api.stats && performance.now() - since > 5000) report(renderer, frames / ((performance.now() - since) / 1000));
    });
    canvas.addEventListener('webglcontextlost', () => { renderer.setAnimationLoop(null); toFlat('context lost'); });
    renderer.render(scene, camera);
    api.debug = { renderer, scene, camera, world, director,
          step(seconds) { for (let i = 0; i < seconds * 30; i++) tick(1 / 30); renderer.render(scene, camera); return renderer.info.render; } };
    progress('lighting', 1);
  } catch (err) {
    gl3?.setAnimationLoop(null);
    toFlat(err);
  } else toFlat('forced 2D');

  function report(renderer, fps) {
    const bytes = performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation'))
      .reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0);
    api.stats = { fps: Math.round(fps), drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, payloadMB: +(bytes / 1048576).toFixed(2) };
    console.info('[scene]', JSON.stringify(api.stats));
    const el = $('#stats'); if (el) el.textContent = `${api.stats.fps} fps · ${api.stats.drawCalls} draw calls · ${api.stats.payloadMB} MB`;
  }

  // ---------- event handlers ----------
  const bedOf = (p) => (world ? world.beds.get(p.bed) : layout.beds.find((b) => b.id === p.bed));
  const flagOf = (p, bed) => p.flag || (bed?.def || bed)?.owner;
  const consentFlags = new Map();
  function setState(id, state) { map.bed(id, state); world?.beds.get(id)?.set(state); }
  function endConsent(id) {
    const color = consentFlags.get(id); consentFlags.delete(id);
    const bed = world?.beds.get(id); if (bed) bed.asking = false;
    if (color && ![...consentFlags.values()].includes(color)) { map.flag(color, false); const f = world?.flags.get(color); if (f) f.raised = false; }
  }
  const handlers = {
    'consent:requested'(p, quiet) {
      const bed = bedOf(p); if (!bed) return;
      const color = flagOf(p, bed); consentFlags.set(p.bed, color);
      map.bed(p.bed, 'asking'); map.flag(color, true);
      if (world) { bed.asking = true; const f = world.flags.get(color); if (f) f.raised = true; if (!quiet) director.focus(bed, 27); }
      caption(`Bed ${p.bed}: waiting for the ${color} household to say yes`);
    },
    'policy:blocked'(p, quiet) {
      const bed = bedOf(p); if (!bed) return;
      const color = flagOf(p, bed); endConsent(p.bed); setState(p.bed, 'blocked'); map.flag(color, true);
      if (reduce && world) { const b = world.beds.get(p.bed); if (b) b.rise = 1; }
      world?.setMarker('', false);
      world?.conflict.clear();
      const f = world?.flags.get(color); if (f) f.flash = 1;
      if (world && !quiet) director.focus(bed, 30);
      caption(`Bed ${p.bed}: blocked by the ${color} household's policy`);
    },
    'spray:moved'(p) {
      const bed = bedOf(p); if (!bed) return;
      endConsent(p.bed); setState(p.bed, 'blocked');
      world?.setMarker(p.time || '20:00', true);
      caption(`Bed ${p.bed}: spray moved to ${p.time || '20:00'}`);
    },
    'demo:reset'() {
      reset();
    },
    'spray:approved'(p, quiet) {
      const bed = bedOf(p); if (!bed) return;
      endConsent(p.bed); setState(p.bed, 'sprayed');
      if (world && !quiet) { world.spray.puff(bed.center); world.bees.scared = 1; director.focus(bed, 30); }
      caption(`Bed ${p.bed}: spray approved`);
    },
    'conflict:detected'({ a = 'blue', b = 'rust' }, quiet) {
      map.water(false); map.flag(a, true); map.flag(b, true);
      world?.conflict.detect(a, b);
      if (world && !quiet) director.focus(new THREE.Vector3(0, 0, 0), 66);
      caption(`${a} and ${b} both want the ${layout.channel.slot} water`);
    },
    'conflict:resolved'({ winner = 'blue' }, quiet) {
      map.water(true); Object.keys({ blue: 1, gold: 1, rust: 1 }).forEach((c) => map.flag(c, c === winner));
      world?.conflict.resolve(winner);
      if (world && !quiet) director.focus(world.gate, 25, 0.85);
      caption(`${winner} takes the ${layout.channel.slot} water; gate open`);
    },
    'crop:state'({ bed, state = 'healthy' }, quiet) {
      endConsent(bed); setState(bed, state);
      if (world && !quiet) director.focus(world.beds.get(bed), 27);
      caption(`Bed ${bed}: ${state}`);
    },
    'week:replay'({ t = 1, events }) {
      const list = events || log;
      reset();
      list.slice(0, Math.round(list.length * Math.max(0, Math.min(1, t)))).forEach(([n, p]) => handlers[n]?.(p, true));
      director?.replaySeek(t);
    },
  };
  function reset() {
    layout.beds.forEach((b) => { endConsent(b.id); setState(b.id, 'healthy'); });
    ['blue', 'gold', 'rust'].forEach((c) => map.flag(c, false));
    map.water(false); world?.setMarker('', false); world?.conflict.clear();
  }
  apply = (n, p) => handlers[n] ? handlers[n](p) : console.warn('[scene] unknown event', n);
  queued.forEach(([n, p]) => apply(n, p));

  loading.classList.add('done');
  window.__SCENE_READY = true;
  dispatchEvent(new CustomEvent('scene:ready'));
  if (window.__HARNESS || /[?&#]test(=1)?\b/.test(location.search + location.hash)) harness(api, director);
}

let capTimer;
function caption(text) {
  const el = $('#caption'); el.textContent = text; el.classList.add('show');
  clearTimeout(capTimer); capTimer = setTimeout(() => el.classList.remove('show'), 5000);
}

function harness(api, director) {
  const box = $('#harness');
  box.hidden = false;
  // Collapsed by default; ?test-open=1 is the explicit demo escape hatch.
  box.open = /[?&]test-open=1\b/.test(location.search + location.hash);
  const groups = {
    'Bed B2': [['Ask consent', 'consent:requested', { bed: 'B2' }], ['Policy block', 'policy:blocked', { bed: 'B2', flag: 'gold' }], ['Approve spray', 'spray:approved', { bed: 'B2' }]],
    'Crop states': [['Healthy', 'crop:state', { bed: 'A1', state: 'healthy' }], ['Warn', 'crop:state', { bed: 'A1', state: 'warn' }], ['Bloom', 'crop:state', { bed: 'A1', state: 'bloom' }], ['Sprayed', 'crop:state', { bed: 'A1', state: 'sprayed' }], ['Blocked', 'crop:state', { bed: 'A1', state: 'blocked' }]],
    '06:00 water': [['Conflict', 'conflict:detected', { a: 'blue', b: 'rust' }], ['Blue wins', 'conflict:resolved', { winner: 'blue' }], ['Rust wins', 'conflict:resolved', { winner: 'rust' }]],
    Week: [['Replay half', 'week:replay', { t: 0.5 }], ['Replay all', 'week:replay', { t: 1 }]],
  };
  const body = box.querySelector('.body');
  for (const [title, list] of Object.entries(groups)) {
    const h = document.createElement('h2'); h.textContent = title; body.append(h);
    const row = document.createElement('div'); body.append(row);
    for (const [label, name, payload] of list) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.onclick = () => api.emit(name, { ...payload }); row.append(b);
    }
  }
  const w = document.createElement('button'); w.type = 'button'; w.textContent = 'Wide view'; w.onclick = () => director?.wide(); body.append(w);
}

boot().catch((err) => { console.error(err); loading.querySelector('p').textContent = 'The farm could not load. Reload to try again.'; });
