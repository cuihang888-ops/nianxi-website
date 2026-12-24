import { createClaudeGeometry } from '../open-world/street/vendor-claude.js';

// Source triangle colours are already lit. Keep source geometry and units;
// BasicMaterial preserves its appearance without applying lighting twice.
function triangleMesh(THREE, triangles) {
  const positions = new Float32Array(triangles.length * 9);
  const colours = new Float32Array(triangles.length * 9);
  triangles.forEach((triangle, index) => {
    const offset = index * 9;
    positions.set([
      triangle.ax, triangle.ay, triangle.az,
      triangle.bx, triangle.by, triangle.bz,
      triangle.cx, triangle.cy, triangle.cz,
    ], offset);
    for (let vertex = 0; vertex < 3; vertex++) colours.set(triangle.c, offset + vertex * 3);
  });
  const geometry = new THREE.BufferGeometry();
  const setAttribute = geometry.setAttribute || geometry.addAttribute;
  setAttribute.call(geometry, 'position', new THREE.BufferAttribute(positions, 3));
  setAttribute.call(geometry, 'color', new THREE.BufferAttribute(colours, 3));
  geometry.computeBoundingSphere();
  const material = new THREE.MeshBasicMaterial({
    vertexColors: THREE.VertexColors === undefined ? true : THREE.VertexColors,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, dispose() { geometry.dispose(); material.dispose(); } };
}

export function createClaudeCottage(THREE) {
  const source = createClaudeGeometry({ groundHeight: () => 0 });
  source.house('cottage', 20261119, 0, 0, 0);
  const visual = triangleMesh(THREE, source.triangles);
  const group = new THREE.Group();
  group.name = 'claude-cottage';
  group.add(visual.mesh);
  return {
    group,
    footprint: { width: 4.2, depth: 3.4 },
    // Source front is local +Z. No enterable interior was supplied.
    door: {
      x: 0, y: 0.36, z: 1.72, width: 0.78, height: 1.72,
      facing: { x: 0, z: 1 }, approach: { x: 0, z: 2.65 }, enterable: false,
    },
    dispose: visual.dispose,
  };
}

export function createClaudeVillager(THREE) {
  const source = createClaudeGeometry({ groundHeight: () => 0 });
  const actor = source.person(20261119, 'villager', 2);
  const group = new THREE.Group();
  group.name = 'claude-villager';
  const visuals = [], bones = [];
  let minY = Infinity, maxY = -Infinity;
  actor.b.forEach((bone, boneIndex) => {
    const triangles = source.triangles.filter(triangle => triangle.bo === boneIndex);
    const visual = triangleMesh(THREE, triangles);
    const pivot = new THREE.Group();
    pivot.name = ['right-leg', 'left-leg', 'torso'][boneIndex];
    pivot.position.set(...bone.p);
    pivot.add(visual.mesh);
    group.add(pivot);
    visuals.push(visual); bones.push(pivot);
    for (const triangle of triangles) {
      for (const y of [triangle.ay, triangle.by, triangle.cy]) {
        minY = Math.min(minY, y + bone.p[1]);
        maxY = Math.max(maxY, y + bone.p[1]);
      }
    }
  });
  // Shoes extend slightly below zero. Translate the whole unchanged model onto
  // its foot anchor; never resize the character independently of the cottage.
  const footOffset = -minY;
  const body = new THREE.Group();
  body.name = 'foot-anchored-body';
  while (group.children.length) body.add(group.children[0]);
  body.position.y = footOffset;
  group.add(body);
  let phase = 0, stride = 0, disposed = false;
  return {
    group,
    height: maxY - minY,
    footOffset,
    update(dt, moving) {
      if (disposed) return;
      const delta = Number.isFinite(dt) ? Math.max(0, Math.min(0.1, dt)) : 0;
      stride += ((moving ? 1 : 0) - stride) * (1 - Math.exp(-delta * 14));
      if (moving || stride > 0.001) phase += delta * 7.5;
      const swing = Math.sin(phase) * 0.44 * stride;
      bones[0].rotation.x = swing;
      bones[1].rotation.x = -swing;
      bones[2].position.y = Math.abs(Math.sin(phase)) * 0.02 * stride;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      visuals.forEach(visual => visual.dispose());
    },
  };
}
