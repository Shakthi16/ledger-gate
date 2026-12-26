// Optional GLB overrides. Name a file in layout.json "models" and it replaces the built-in model.
import * as THREE from '../vendor/three/three.module.js';

export async function loadModels(layout, renderer, progress) {
  const names = Object.keys(layout.models || {}), out = {};
  if (!names.length) return out;
  const [{ GLTFLoader }, { DRACOLoader }, { KTX2Loader }] = await Promise.all([
    import('../vendor/three/addons/loaders/GLTFLoader.js'),
    import('../vendor/three/addons/loaders/DRACOLoader.js'),
    import('../vendor/three/addons/loaders/KTX2Loader.js'),
  ]);
  const loader = new GLTFLoader()
    .setDRACOLoader(new DRACOLoader().setDecoderPath('./vendor/draco/'))
    .setKTX2Loader(new KTX2Loader().setTranscoderPath('./vendor/basis/').detectSupport(renderer));
  await Promise.all(names.map(async (name) => {
    try {
      const gltf = await loader.loadAsync(layout.models[name], (e) => progress(name, e.total ? e.loaded / e.total : 0.5));
      out[name] = normalise(gltf.scene, layout.modelSize?.[name]);
      progress(name, 1);
    } catch (err) {
      console.warn(`[scene] ${name} failed to load, using built-in model`, err);
      progress(name, 1, 'built-in');
    }
  }));
  return out;
}

// Generators export at arbitrary scale and origin: fit to the slot and stand it on the ground.
function normalise(root, size) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const dim = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const k = size ? size / Math.max(dim.x, dim.z) : 1;
  const fit = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z));
  const meshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material.envMapIntensity = 0.55;
    o.material.roughness = Math.max(o.material.roughness ?? 1, 0.7);
    meshes.push({ geometry: o.geometry.clone().applyMatrix4(fit.clone().multiply(o.matrixWorld)), material: o.material });
  });
  return meshes;
}

export function instance(model, matrices, parent) {
  return model.map(({ geometry, material }) => {
    const m = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  });
}
