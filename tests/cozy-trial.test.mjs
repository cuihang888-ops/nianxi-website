import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createCozyTrial,cozyBlocked,COZY_SAVE_KEY} from '../src/cozy-trial/scene.js';
import {createClaudeCottage,createClaudeVillager} from '../src/cozy-trial/claude-three-adapter.js';

function harness(initial = null) {
  const store = new Map(initial === null ? [] : [[COZY_SAVE_KEY, initial]]);
  store.set('anheli-minigame-v2:save', 'existing save must remain');
  let fail = false;
  const writes = [];
  const storage = {
    getItem: key => store.get(key) ?? null,
    setItem(key, value) {
      if (fail) throw new Error('storage full');
      writes.push(key); store.set(key, value);
    },
  };
  const trial = createCozyTrial(THREE, {storage});
  trial.resize(390, 844);
  return {trial, store, writes, fail(value) {fail = value;}};
}
function advance(trial, seconds) {
  for (let remaining = seconds; remaining > 1e-8; remaining -= 0.025) {
    trial.update(Math.min(0.025, remaining));
  }
}
function nearSheep(trial) {
  trial.setMove(1, 0); advance(trial, 0.15); trial.setMove(0, 0);
}

test('the same world units keep a full-height villager smaller than the cottage doorway', () => {
  const cottage = createClaudeCottage(THREE), villager = createClaudeVillager(THREE);
  try {
    const bounds = new THREE.Box3().setFromObject(villager.group);
    assert.ok(Math.abs(bounds.min.y) < 1e-6, 'feet meet the ground anchor');
    assert.equal(cottage.group.scale.x, 1); assert.equal(villager.group.scale.x, 1);
    assert.equal(cottage.footprint.width, 4.2); assert.equal(cottage.footprint.depth, 3.4);
    assert.ok(villager.height < cottage.door.height);
    assert.ok(bounds.max.x - bounds.min.x < cottage.door.width);
    assert.equal(cottage.door.enterable, false, 'the source delivered an exterior only');
  } finally {cottage.dispose(); villager.dispose();}
});

test('cottage walls and the visible stream bank block walking but the front approach is reachable', () => {
  assert.equal(cozyBlocked(0, -3.6), true);
  assert.equal(cozyBlocked(0, -0.95), false);
  assert.equal(cozyBlocked(-5.2, 2), true);
  assert.equal(cozyBlocked(-4.5, 2), false);
  assert.equal(cozyBlocked(8.3, 2), true);
});

test('corrupt or geometrically invalid trial saves are protected from every save path', () => {
  const invalidPosition = JSON.stringify({version:1,player:{x:0,z:-3.6},sheep:{x:2,z:2,following:false},fed:false,petCount:0});
  for (const raw of ['{broken', invalidPosition, 'null']) {
    const h = harness(raw);
    assert.equal(h.trial.snapshot().save.blocked, true);
    nearSheep(h.trial); h.trial.action('pet'); advance(h.trial, 5);
    assert.equal(h.trial.save(), false); h.trial.pause(); h.trial.dispose();
    assert.equal(h.store.get(COZY_SAVE_KEY), raw);
    assert.deepEqual(h.writes, []);
    assert.equal(h.store.get('anheli-minigame-v2:save'), 'existing save must remain');
  }
});

test('failed writes roll back feeding, petting and follow state before a successful retry', t => {
  const h = harness(); t.after(() => h.trial.dispose()); nearSheep(h.trial);
  assert.equal(h.trial.save(), true);
  const raw = h.store.get(COZY_SAVE_KEY), before = h.trial.snapshot(); h.fail(true);
  for (const action of ['feed', 'pet', 'follow']) {
    assert.equal(h.trial.action(action), false);
    const after = h.trial.snapshot();
    assert.equal(after.fed, before.fed); assert.equal(after.petCount, before.petCount);
    assert.equal(after.sheep.following, before.sheep.following);
    assert.equal(h.store.get(COZY_SAVE_KEY), raw);
  }
  h.fail(false); assert.equal(h.trial.action('feed'), true);
  assert.equal(h.trial.snapshot().fed, true);
  const reopened = harness(h.store.get(COZY_SAVE_KEY)); t.after(() => reopened.trial.dispose());
  assert.equal(reopened.trial.snapshot().fed, true);
  assert.deepEqual(new Set(h.writes), new Set([COZY_SAVE_KEY]));
});

test('up and right controls track the camera yaw and movement stops when paused', t => {
  const h = harness(); t.after(() => h.trial.dispose());
  for (const yawChange of [0, Math.PI / 2]) {
    h.trial.orbit(yawChange, 0);
    let before = h.trial.snapshot(); h.trial.setMove(0, -1); advance(h.trial, 0.15); h.trial.setMove(0, 0);
    let after = h.trial.snapshot(), dx = after.player.x - before.player.x, dz = after.player.z - before.player.z;
    assert.ok(dx * -Math.sin(after.view.yaw) + dz * -Math.cos(after.view.yaw) > 0.3);
    before = after; h.trial.setMove(1, 0); advance(h.trial, 0.15); h.trial.pause();
    after = h.trial.snapshot(); dx = after.player.x - before.player.x; dz = after.player.z - before.player.z;
    assert.ok(dx * Math.cos(after.view.yaw) + dz * -Math.sin(after.view.yaw) > 0.3);
    const stopped = after.player; advance(h.trial, 0.4);
    assert.deepEqual(h.trial.snapshot().player, stopped);
  }
});

test('a nearby sheep follows the player and persists the invitation under an isolated save key', t => {
  const h = harness(); t.after(() => h.trial.dispose()); nearSheep(h.trial);
  assert.equal(h.trial.action('follow'), true);
  h.trial.setMove(-1, 0); advance(h.trial, 0.9); h.trial.setMove(0, 0);
  const distant = h.trial.snapshot(); advance(h.trial, 5);
  const close = h.trial.snapshot();
  assert.ok(Math.hypot(close.player.x-close.sheep.x, close.player.z-close.sheep.z) < Math.hypot(distant.player.x-distant.sheep.x, distant.player.z-distant.sheep.z));
  assert.equal(close.sheep.following, true); h.trial.pause();
  const reopened = harness(h.store.get(COZY_SAVE_KEY)); t.after(() => reopened.trial.dispose());
  assert.equal(reopened.trial.snapshot().sheep.following, true);
  assert.deepEqual(reopened.trial.snapshot().player, close.player);
  assert.equal(reopened.store.get('anheli-minigame-v2:save'), 'existing save must remain');
});

test('scene disposal releases every owned geometry and material at most once', () => {
  const h = harness(), geometries = new Set(), materials = new Set(), counts = new Map();
  h.trial.scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material));
  });
  for (const resource of [...geometries, ...materials]) {
    counts.set(resource, 0); resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource)+1));
  }
  h.trial.dispose(); h.trial.dispose();
  for (const count of counts.values()) assert.equal(count, 1);
});

test('a walking sheep does not postpone saving a player who has stopped', t => {
  const h = harness(); t.after(() => h.trial.dispose()); nearSheep(h.trial);
  advance(h.trial, 2);
  assert.ok(h.writes.length > 0, 'player movement is saved after idle even while the sheep wanders');
  assert.deepEqual(JSON.parse(h.store.get(COZY_SAVE_KEY)).player, h.trial.snapshot().player);
});

test('sheep positions reachable with the movement collision radius reload without rejection', t => {
  const raw = JSON.stringify({version:1,player:{x:7.8,z:0},sheep:{x:7.905,z:2,following:true},fed:false,petCount:0});
  const h = harness(raw); t.after(() => h.trial.dispose());
  assert.equal(h.trial.snapshot().save.blocked, false);
  assert.equal(h.trial.snapshot().sheep.x, 7.905);
});

test('a wandering sheep saves periodically without writing every idle frame', t => {
  const h = harness(); t.after(() => h.trial.dispose()); nearSheep(h.trial);
  const before = h.trial.snapshot(), priorWrites = h.writes.length;
  advance(h.trial, 10);
  const after = h.trial.snapshot(), writes = h.writes.length - priorWrites;
  assert.deepEqual(after.player, before.player, 'the player stays idle');
  assert.ok(Math.hypot(after.sheep.x-before.sheep.x, after.sheep.z-before.sheep.z) > 0.2, 'the sheep keeps wandering');
  assert.ok(writes > 0, 'changed positions are saved during idle');
  assert.ok(writes <= 8, `ten idle seconds wrote ${writes} times instead of at most eight`);
});
