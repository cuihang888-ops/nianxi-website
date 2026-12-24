import assert from 'node:assert/strict';
import test from 'node:test';
import Daily from '../wechat/vendor/daily-state.cjs';
import { createWorldProgress, homePoint } from '../src/open-world/progress.js';

const saveKey = 'anheli-minigame-v2:save';
function storage(legacy) {
  const entries = new Map(legacy === undefined ? [] : [['anheli-minigame-v1', legacy]]);
  let rejectWrites = false;
  return {
    entries, getItem: key => entries.get(key) ?? null,
    setItem(key, value) { if (rejectWrites) throw new Error('quota'); entries.set(key, value); },
    failWrites(value) { rejectWrites = value; },
  };
}
const appearance = {
  'sheep-0001': { name: '绵绵', color: 2, hat: 'flower', mood: 1, story: '今天住到了羊圈边。' },
};
function oldHome(dam = 'mangshi') {
  const state = Daily.defaultState();
  state.coins = 799.5;
  state.home = Daily.createHome(-1, -1, '原来的家', dam);
  state.home.custom = { x: -120, z: -35 };
  Object.assign(state.home, {
    hut: true, house: 2, field: true, beds: { crop: 'carrot', readyAt: 5000 }, harvests: 7,
    animals: { chicken: 1, rabbit: 1, sheep: 1 }, produce: { egg: 2, wool: 1, fur: 3 },
    basket: { carrot: 16, egg: 7, wool: 2, fur: 4 }, produceNext: { chicken: 5001, rabbit: 5002, sheep: 5003 },
  });
  return state;
}
const assets = home => {
  const { site, plot, dam, custom, label, ...rest } = home;
  return rest;
};

test('new world settles by pasture and preserves building, crops, sheep and proceeds on reopen', () => {
  let at = Date.UTC(2026, 10, 16, 4), store = storage();
  const options = { now: () => at, checkPlacement: () => ({ ok: true }) };
  let game = createWorldProgress(store, options);
  assert.equal(game.error, null); assert.equal(game.state.coins, 1000);
  assert.equal(game.register('第一户人家').ok, true);
  assert.equal(game.settle({ x: -14, z: 10 }).ok, true);
  assert.equal(game.state.coins, 1000 - Daily.HOME.CUSTOM_PLOT_PRICE);
  for (const id of ['hut', 'field', 'plant', 'sheep']) assert.equal(game.action(id).ok, true, id);
  assert.equal(game.saveAppearance(appearance).ok, true);
  assert.equal(game.saveLocation({ x: -5, z: 2 }, 'pasture').ok, true);
  const before = structuredClone(game.state);
  game = createWorldProgress(store, options);
  assert.deepEqual(game.state, before);
  assert.equal(game.state.openWorld.scene, 'pasture');
  assert.equal(game.state.openWorld.name, '第一户人家');
  assert.deepEqual(game.state.openWorld.appearance, appearance);
  assert.equal(game.action('harvest').ok, false);
  at += (Math.max(Daily.HOME.CARROT_GROW_SEC, Daily.HOME.PRODUCE_INTERVAL.sheep) + 1) * 1000;
  assert.equal(game.action('harvest').ok, true);
  assert.equal(game.action('collect').ok, true);
  const total = Daily.basketValue(game.state), coins = game.state.coins;
  assert.ok(total > 0); assert.equal(game.action('sell').ok, true);
  assert.equal(game.state.coins, coins + total);
  assert.equal(Daily.basketValue(game.state), 0);
  assert.equal(game.state.home.animals.sheep, 1);
  assert.equal(game.state.home.beds.crop, null);
  const finalState = structuredClone(game.state);
  assert.deepEqual(createWorldProgress(store, options).state, finalState);
});

test('existing farm gains optional world metadata without resetting balance, assets or legacy source', () => {
  for (const dam of ['mangshi', 'ruili']) {
    const original = oldHome(dam), raw = JSON.stringify(original), store = storage(raw);
    let game = createWorldProgress(store, { now: () => 100000 });
    assert.equal(game.error, null); assert.equal(game.state.coins, 799.5);
    assert.deepEqual(game.state.home, original.home);
    assert.deepEqual(game.state.openWorld.appearance, {});
    if (dam === 'ruili') assert.deepEqual(game.state.openWorld.player, { x: -120, z: -29 });
    assert.equal(store.entries.get('anheli-minigame-v1'), raw);
    assert.equal(game.saveAppearance(appearance).ok, true);
    const oldAssets = assets(game.state.home), oldCoins = game.state.coins;
    assert.equal(game.settle({ x: -14, z: 10 }).ok, true);
    assert.equal(game.state.coins, oldCoins, 'existing home moves free');
    assert.deepEqual(assets(game.state.home), oldAssets);
    assert.deepEqual(game.state.openWorld.appearance, appearance);
    assert.deepEqual(homePoint(game.state.home), { x: -14, z: 10 });
    game = createWorldProgress(store, { now: () => 100001 });
    assert.deepEqual(assets(game.state.home), oldAssets);
    assert.deepEqual(game.state.openWorld.appearance, appearance);
    assert.equal(game.action('supply').ok, true, 'old players may explicitly claim once');
    const once = game.state.coins;
    assert.equal(game.action('supply').ok, false); assert.equal(game.state.coins, once);
  }
});

test('failed writes roll back settlement, crops, gifts, appearance and location and allow retry', () => {
  const store = storage(), game = createWorldProgress(store, { now: () => 100000 });
  const checkFailure = operation => {
    const before = structuredClone(game.state), raw = store.entries.get(saveKey);
    store.failWrites(true);
    const result = operation();
    assert.equal(result.ok, false); assert.equal(result.error.code, 'SAVE_WRITE_FAILED');
    assert.deepEqual(game.state, before); assert.equal(store.entries.get(saveKey), raw);
    store.failWrites(false);
  };
  checkFailure(() => game.settle({ x: -14, z: 10 }));
  assert.equal(game.settle({ x: -14, z: 10 }).ok, true);
  assert.equal(game.action('hut').ok, true); assert.equal(game.action('field').ok, true);
  checkFailure(() => game.action('plant'));
  checkFailure(() => game.action('supply'));
  checkFailure(() => game.saveAppearance(appearance));
  checkFailure(() => game.saveLocation({ x: -5, z: 2 }, 'temple'));
  assert.equal(game.action('plant').ok, true);
  assert.equal(game.saveAppearance(appearance).ok, true);
  assert.equal(game.saveLocation({ x: -5, z: 2 }, 'temple').ok, true);
  const original = structuredClone(game.state);
  assert.deepEqual(createWorldProgress(store, { now: () => 100001 }).state, original);
});

test('corrupt, unsupported or invalid appearance saves never overwrite the original', () => {
  for (const raw of ['broken JSON', JSON.stringify({ formatVersion: 1, schemaVersion: 99 }),
    JSON.stringify({ formatVersion: 1, schemaVersion: 1, revision: 1, savedAt: 100, state: { forged: true } })]) {
    const store = storage(); store.entries.set(saveKey, raw);
    const game = createWorldProgress(store, { now: () => 100000 });
    assert.ok(game.error);
    for (const operation of [() => game.register('不覆盖'), () => game.settle({ x: -14, z: 10 }),
      () => game.action('supply'), () => game.saveAppearance(appearance), () => game.saveLocation({ x: 0, z: 0 }, 'map')]) {
      assert.equal(operation().ok, false); assert.equal(store.entries.get(saveKey), raw);
    }
  }
  const store = storage(), game = createWorldProgress(store, { now: () => 100000 });
  assert.equal(game.saveAppearance(appearance).ok, true);
  const before = structuredClone(game.state), raw = store.entries.get(saveKey);
  assert.equal(game.saveAppearance({ 'sheep-0001': { ...appearance['sheep-0001'], hat: 'unknown' } }).ok, false);
  assert.equal(game.saveLocation({ x: 9999, z: 0 }, 'map').ok, false);
  assert.equal(game.register('名字超过十二个字就不能再写了').ok, false);
  assert.deepEqual(game.state, before); assert.equal(store.entries.get(saveKey), raw);
});

test('edge homes keep player positions inside the dam and initialization write errors surface', () => {
  const edge = { x: 0, z: 201 };
  let store = storage(), game = createWorldProgress(store, { now: () => 100000 });
  assert.equal(game.settle(edge).ok, true);
  assert.deepEqual(game.state.openWorld.player, edge, 'unsafe six-unit exit falls back to the legal home anchor');
  const existing = oldHome('ruili'); existing.home.custom = edge;
  store = storage(JSON.stringify(existing));
  game = createWorldProgress(store, { now: () => 100000 });
  assert.equal(game.error, null); assert.deepEqual(game.state.openWorld.player, edge);
  store = storage(); store.failWrites(true);
  game = createWorldProgress(store, { now: () => 100000 });
  assert.equal(game.error.code, 'SAVE_WRITE_FAILED');
  assert.equal(Object.hasOwn(game.state, 'openWorld'), false);
  assert.equal(store.entries.has(saveKey), false);
});
