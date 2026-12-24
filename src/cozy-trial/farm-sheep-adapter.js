// Existing src/farm-scene.js animalGeometry('sheep') shapes, colours and local
// placement, split into pivots for motion. The complete animal uses one uniform
// .65 world-unit conversion; no part of its silhouette is resized separately.
export function createFarmSheep(THREE) {
  const group = new THREE.Group();
  group.name = 'existing-farm-sheep';
  group.scale.setScalar(0.65);
  const body = new THREE.Group();
  group.add(body);
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0.4);
  body.add(head);
  const materials = new Map(), geometries = [];
  const material = colour => {
    if (!materials.has(colour)) materials.set(colour, new THREE.MeshLambertMaterial({ color: colour }));
    return materials.get(colour);
  };
  function part(geometry, at, size, colour, parent = body, offset = [0, 0, 0]) {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material(colour));
    mesh.position.set(at[0] - offset[0], at[1] - offset[1], at[2] - offset[2]);
    mesh.scale.set(...size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const headOffset = [0, 0.6, 0.4];
  const ball = (at, size, colour, isHead = false) => part(
    new THREE.IcosahedronGeometry(1, 1), at, size, colour,
    isHead ? head : body, isHead ? headOffset : [0, 0, 0],
  );
  const cream = 0xf1ead7, dark = 0x4b4a42;
  ball([0, 0.88, 0], [0.68, 0.56, 0.9], cream);
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.3], [0.4, 0.3]]) {
    ball([x, 1.03, z], [0.35, 0.34, 0.4], 0xfff8e9);
  }
  const legs = [];
  for (const x of [-0.37, 0.37]) for (const z of [-0.46, 0.46]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.58, z);
    body.add(pivot);
    part(new THREE.BoxGeometry(1, 1, 1), [x, 0.3, z], [0.18, 0.56, 0.19], dark, pivot, [x, 0.58, z]);
    legs.push({ pivot, sign: Math.sign(x * z) });
  }
  ball([0, 1.02, 0.86], [0.34, 0.37, 0.38], dark, true);
  ball([0, 1.25, 0.75], [0.36, 0.23, 0.31], cream, true);
  for (const x of [-0.38, 0.38]) ball([x, 1.12, 0.8], [0.25, 0.1, 0.13], dark, true);
  ball([0, 0.94, -0.94], [0.2, 0.18, 0.23], cream);
  for (const x of [-0.38, 0.38]) ball([x, 1.13, 0.84], [0.16, 0.05, 0.08], 0xdc9c9d, true);
  ball([0, 0.98, 1.21], [0.08, 0.06, 0.045], 0xdc9c9d, true);
  for (const x of [-0.14, 0.14]) ball([x, 1.11, 1.19], [0.045, 0.05, 0.035], 0xfefdf5, true);
  part(new THREE.BoxGeometry(1, 1, 1), [0, 0.7, 0.7], [0.5, 0.15, 0.08], 0xd2a45b);

  let phase = 0, stride = 0, headAngle = 0, disposed = false;
  return {
    group,
    height: 1.48 * 0.65,
    update(dt, { moving = false, grazing = false, responding = false } = {}) {
      if (disposed) return;
      const delta = Number.isFinite(dt) ? Math.max(0, Math.min(0.1, dt)) : 0;
      phase += delta * (moving ? 8 : 1.8);
      const blend = 1 - Math.exp(-delta * 10);
      stride += ((moving ? 1 : 0) - stride) * blend;
      for (const leg of legs) leg.pivot.rotation.x = Math.sin(phase) * 0.42 * leg.sign * stride;
      const targetAngle = responding ? -0.18 + Math.sin(phase * 1.8) * 0.08 : grazing ? 0.72 + Math.sin(phase * 1.2) * 0.06 : 0;
      headAngle += (targetAngle - headAngle) * blend;
      head.rotation.x = headAngle;
      body.position.y = Math.abs(Math.sin(phase)) * 0.025 * stride;
      body.scale.y = 1 + Math.sin(phase * 0.75) * 0.006 * (1 - stride);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      geometries.forEach(geometry => geometry.dispose());
      for (const value of materials.values()) value.dispose();
    },
  };
}
