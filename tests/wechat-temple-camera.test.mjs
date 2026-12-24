import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import * as ModernThree from "three";
import Economy from "../wechat/vendor/preview-economy.cjs";
import Roads from "../wechat/vendor/preview-roads.cjs";
import Village from "../wechat/vendor/shared-village.cjs";
import DamWorld from "../wechat/vendor/dam-world.cjs";
import Ruili from "../wechat/vendor/ruili-scene.cjs";

function runtime(legacy) {
  if (!legacy) return { THREE: ModernThree, DamWorld, Ruili };
  const vendor = new URL("../wechat/vendor/", import.meta.url);
  const context = vm.createContext({ exports: {}, console, require: name => name.includes("preview-roads") ? Roads : Economy });
  vm.runInContext(fs.readFileSync(new URL("threejs-miniprogram.cjs", vendor), "utf8"), context);
  vm.runInContext("class Canvas {}; this.THREE = exports.createScopedThreejs(new Canvas()); this.module = { exports: {} };", context);
  vm.runInContext(fs.readFileSync(new URL("dam-world.cjs", vendor), "utf8"), context);
  vm.runInContext("this.DamWorld = module.exports; this.module = { exports: {} };", context);
  context.require = () => Village;
  vm.runInContext(fs.readFileSync(new URL("ruili-scene.cjs", vendor), "utf8"), context);
  return { THREE: context.THREE, DamWorld: context.DamWorld, Ruili: context.module.exports };
}

function assertAvatarVisible(THREE, world, label, architecture) {
  world.scene.updateMatrixWorld(true);
  world.camera.updateMatrixWorld(true);
  const player = world.scene.getObjectByName("player"), camera = world.camera;
  const dx = camera.position.x - player.position.x, dz = camera.position.z - player.position.z;
  const length = Math.hypot(dx, dz) || 1;
  for (const [side, height] of [[0, 0.1], [0, 1.2], [0, 2.5], [-0.65, 1.2], [0.65, 1.2]]) {
    const target = new THREE.Vector3(player.position.x + dz / length * side, player.position.y + height, player.position.z - dx / length * side);
    const projected = target.clone().project(camera);
    assert.ok(Math.abs(projected.x) < 0.95 && Math.abs(projected.y) < 0.95 && projected.z > -1 && projected.z < 1,
      `${label}: avatar point ${side}/${height} stays in frame`);
    const ray = new THREE.Raycaster(camera.position, target.clone().sub(camera.position).normalize(), 0.1, camera.position.distanceTo(target) - 0.05);
    const blockers = ray.intersectObjects(architecture || world.scene.children, !architecture).filter(hit => {
      if (hit.object.material.transparent) return false;
      let object = hit.object;
      while (object) {
        if (!object.visible || object === player) return false;
        object = object.parent;
      }
      return true;
    });
    assert.equal(blockers.length, 0, `${label}: avatar point ${side}/${height} is not hidden by ${blockers[0]?.object.geometry.type}`);
  }
}

function assertTempleFraming(THREE, world, label, structures) {
  world.scene.updateMatrixWorld(true);
  world.camera.updateMatrixWorld(true);
  for (const [x, y] of [[600, 0.5], [600, 5], [598.7, 2.5], [601.3, 2.5]]) {
    const projected = new THREE.Vector3(x, y, -6.8).project(world.camera);
    assert.ok(Math.abs(projected.x) < 0.9 && Math.abs(projected.y) < 0.75 && projected.z > -1 && projected.z < 1,
      `${label}: Buddha point ${x}/${y} stays in frame`);
  }
  const head = new THREE.Vector3(600, 4.8, -6.8);
  const ray = new THREE.Raycaster(world.camera.position, head.clone().sub(world.camera.position).normalize(), 0.1, world.camera.position.distanceTo(head) - 0.3);
  const blockers = ray.intersectObjects(world.scene.children, true).filter(hit => {
    let object = hit.object;
    while (object) {
      if (!object.visible) return false;
      object = object.parent;
    }
    return !hit.object.material.transparent;
  });
  assert.equal(blockers.length, 0, `${label}: Buddha head is not hidden by architecture`);
  for (let y = 0.5; y <= 5; y += 0.5) {
    const target = new THREE.Vector3(600, y, -6.8);
    const bodyRay = new THREE.Raycaster(world.camera.position, target.clone().sub(world.camera.position).normalize(), 0.1, world.camera.position.distanceTo(target) - 0.05);
    const bodyBlockers = bodyRay.intersectObjects(structures, false).filter(hit => {
      let object = hit.object;
      while (object) {
        if (!object.visible) return false;
        object = object.parent;
      }
      return true;
    });
    assert.equal(bodyBlockers.length, 0, `${label}: Buddha body at height ${y} is not hidden by architecture`);
  }
  const statue = [];
  world.scene.traverse(mesh => {
    if (mesh.isMesh && mesh.position.x === 600 && mesh.position.z === -6.8 && mesh.position.y > 1 && mesh.position.y < 5
      && /^(Cylinder|Sphere|Cone)/.test(mesh.geometry.type)) statue.push(mesh);
  });
  assert.equal(statue.length, 4, "the Buddha has a base, body, head and tip");
  assert.ok(statue.every(mesh => mesh.visible), `${label}: all Buddha meshes remain visible`);
}

for (const legacy of [false, true]) {
  const label = legacy ? "WeChat r108" : "modern Three";
  test(`${label}: temple camera reveals the avatar at entry and every ritual station, then restores the architecture`, () => {
    const { THREE, DamWorld, Ruili } = runtime(legacy);
    const world = Ruili.createRuiliScene(THREE, DamWorld);
    const structures = [];
    world.scene.traverse(mesh => {
      if (mesh.isMesh && mesh.position.x > 580 && mesh.position.y >= 3 && /^(Box|Cylinder)/.test(mesh.geometry.type)) structures.push(mesh);
    });
    world.debugSetPlayer(105, -31);
    world.handleDrag(-80, 30);
    world.handlePinch(1.1);
    const player = world.scene.getObjectByName("player");
    const outsideOffset = world.camera.position.clone().sub(player.position);
    const outsideRotation = world.camera.quaternion.clone();
    const outsideFacing = player.rotation.y;
    world.enterInterior();
    assert.ok(structures.some(mesh => !mesh.visible), "entry lintel is temporarily hidden");
    for (const [width, height] of [[390, 844], [844, 390]]) {
      world.resize(width, height);
      world.teleportPlayerTo(world.getInterior().entry.x, world.getInterior().entry.z);
      assertTempleFraming(THREE, world, `${label}/${width}/entry`, structures);
      for (const [name, anchor] of [["entry", world.getInterior().entry], ...Object.entries(world.getInterior().anchors)]) {
        world.teleportPlayerTo(anchor.x, anchor.z);
        assertAvatarVisible(THREE, world, `${label}/${width}/${name}`);
      }
    }
    world.teleportPlayerTo(600, 0);
    const beforeDrag = world.camera.position.clone();
    for (let turn = 0; turn < 8; turn++) {
      world.handleDrag(Math.PI / 4 / 0.0052, 0);
      if (turn === 0) assert.ok(world.camera.position.distanceTo(beforeDrag) > 0.1, "drag changes the interior camera");
      const beforePinch = world.camera.position.clone();
      world.handlePinch(turn % 2 ? 0.2 : 5);
      assert.ok(world.camera.position.distanceTo(beforePinch) > 0.1, "pinch changes the interior camera");
      // Furniture may naturally occlude the avatar when viewed from behind the altar.
      assertAvatarVisible(THREE, world, `${label}/orbit/${turn}`, structures);
    }
    world.exitInterior();
    assert.ok(structures.every(mesh => mesh.visible), "exit restores the walls, beams and pillars");
    assert.ok(world.camera.position.clone().sub(player.position).distanceTo(outsideOffset) < 1e-9, "exit restores the outdoor camera offset");
    assert.ok(1 - Math.abs(world.camera.quaternion.dot(outsideRotation)) < 1e-9, "exit restores the outdoor camera direction");
    assert.equal(player.rotation.y, outsideFacing, "exit restores the outdoor facing");
  });
}
