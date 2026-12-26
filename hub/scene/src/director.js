// Owns the camera. Frame-rate independent smoothing: k = 1 - exp(-dt * 2.5).
import * as THREE from '../vendor/three/three.module.js';
import { OrbitControls } from '../vendor/three/addons/controls/OrbitControls.js';

export function makeDirector(camera, dom, fog, reduced = false) {
  const controls = new OrbitControls(camera, dom);
  Object.assign(controls, { enablePan: false, enableDamping: true, minDistance: 14, maxDistance: 240, minPolarAngle: 0.25, maxPolarAngle: 1.36 });
  const goal = { target: new THREE.Vector3(0, -1, 0), dist: 66.5, height: 35, azim: 0.16, drift: !reduced };
  const portrait = () => camera.aspect < 0.8;          // turn the farm lengthways on phones
  const fit = () => (portrait() ? Math.max(1, 1.08 / camera.aspect) : Math.max(1, 1.55 / camera.aspect));
  let idle = 0, held = false, t = 0, holdFor = 0;
  controls.addEventListener('start', () => { held = true; });
  controls.addEventListener('end', () => { held = false; idle = 7; });

  const place = (out) => {
    const d = goal.dist * (goal.drift ? fit() : Math.sqrt(fit()));
    const h = goal.height / Math.hypot(48, 35) , y = d * h, r = d * Math.sqrt(1 - h * h);
    const az = goal.azim + (goal.drift ? (portrait() ? 1.25 : 0) + Math.sin(t * 0.09) * (portrait() ? 0.1 : 0.28) : 0);
    return out.set(goal.target.x + Math.sin(az) * r, goal.target.y + y, goal.target.z + Math.cos(az) * r);
  };
  const want = new THREE.Vector3();
  const api = {
    focus(obj, dist = 26, azim) {
      const p = obj.center || obj.pos || obj.position || obj;
      goal.target.set(p.x, 1, p.z); goal.dist = dist; goal.height = 33; goal.azim = azim ?? p.x * -0.008; goal.drift = false;
      idle = 0; holdFor = 9;
    },
    wide() { goal.target.set(0, -1, 0); goal.dist = 66.5; goal.height = 35; goal.azim = 0.16; goal.drift = !reduced; idle = 0; holdFor = 0; },
    replaySeek(u) { api.wide(); goal.drift = false; goal.azim = -0.55 + 1.1 * THREE.MathUtils.clamp(u, 0, 1); holdFor = 6; },
    snap() { camera.position.copy(place(want)); controls.target.copy(goal.target); controls.update(); },
    setReduced(value) { reduced = value; goal.drift = !value; if (!value) api.wide(); },
    update(dt) {
      t += dt;
      if (holdFor > 0 && (holdFor -= dt) <= 0) api.wide();
      if (!held && (idle -= dt) <= 0) {
        const k = 1 - Math.exp(-dt * 2.5);
        camera.position.lerp(place(want), k);
        controls.target.lerp(goal.target, k);
      }
      controls.update();
      const far = camera.position.distanceTo(controls.target);
      fog.near = far + 4; fog.far = far + 90;
    },
  };
  return api;
}
