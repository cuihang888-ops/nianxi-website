import test from "node:test";
import assert from "node:assert/strict";
import Economy from "../wechat/vendor/preview-economy.cjs";
import Houses from "../src/open-world/vendor/houses.cjs";
import Avatar from "../src/open-world/vendor/avatar.cjs";
import { createFusionProgress, FUSION_SAVE_KEY } from "../src/open-world/fusion-progress.js";
import { FUSION_MAP_VERSION } from "../src/open-world/fusion-map-layout.js";

function storage(entries = []) {
  const data = new Map(entries), reads = [], writes = [];
  let failed = false;
  return { data, reads, writes, getItem(key) { reads.push(key); return data.get(key) ?? null; },
    setItem(key, value) { writes.push(key); if (failed) throw Error("quota"); data.set(key, value); },
    failWrites(value) { failed = value; } };
}
function registered(options = {}) {
  const store = options.store || storage();
  const game = createFusionProgress(store, { now: options.now || (() => 100000), checkPlacement: options.checkPlacement });
  assert.equal(game.register("第一户人家").ok, true);
  assert.equal(game.settle({ x: -76, z: -8 }).ok, true);
  return { game, store };
}
const sampleSheep = () => [{ id: 0, name: "绵绵", color: 3, hat: "flower", mood: 1, story: "住在弄莫湖边。", x: -118, z: -2 }];
const sampleAvatar = () => Object.fromEntries(Object.entries(Avatar.catalog()).map(([key, options]) => [key, options[0].id]));

test("new-map host migrates the old home and sheep once, commits only with a successful save", () => {
  const { game, store } = registered();
  for (const id of ["hut", "field", "plant", "sheep", "supply"]) assert.equal(game.action(id).ok, true);
  assert.equal(game.saveSheep([...sampleSheep(), { ...sampleSheep()[0], id: 11, x: -82, z: -2 }]).ok, true);
  const original = structuredClone(game.state), raw = store.data.get(FUSION_SAVE_KEY), writes = store.writes.length;
  const migrated = createFusionProgress(store, { now: () => 100001, mapLayout: true });
  assert.equal(migrated.error, null); assert.equal(migrated.state.mapVersion, FUSION_MAP_VERSION);
  assert.deepEqual(migrated.state.home, { ...original.home, x: -518, z: 48 });
  assert.deepEqual(migrated.state.sheep.map(s => [s.id, s.x, s.z]), [[0, -560, 48], [11, -524, 54]]);
  assert.equal(migrated.state.coins, original.coins); assert.equal(store.writes.length, writes);
  store.failWrites(true);
  assert.equal(migrated.saveLocation({ x: -518, z: 55 }, 0).ok, false);
  assert.equal(store.data.get(FUSION_SAVE_KEY), raw);
  store.failWrites(false);
  assert.equal(migrated.saveLocation({ x: -518, z: 55 }, 0).ok, true);
  assert.deepEqual(createFusionProgress(store, { now: () => 100002, mapLayout: true }).state, migrated.state);
  assert.equal(migrated.saveLocation({ x: 3840, z: 160 }, 0).ok, true, "far eastern Muse map is saveable");
  assert.equal(migrated.saveLocation({ x: 4051, z: 160 }, 0).ok, false);
});

test("unsafe map migration protects the legacy envelope and blocks mutations", () => {
  const { store } = registered(), raw = store.data.get(FUSION_SAVE_KEY), writes = store.writes.length;
  const game = createFusionProgress(store, { mapLayout: true, checkPlacement: () => ({ ok: false }) });
  assert.equal(game.error.code, "FUSION_MAP_HOME_BLOCKED");
  assert.equal(game.action("supply").ok, false);
  assert.equal(store.data.get(FUSION_SAVE_KEY), raw); assert.equal(store.writes.length, writes);
});

test("fusion uses only its own key and persists initial grant, one-time supply and named player", () => {
  const old = "old private save", store = storage([["anheli-minigame-v2:save", old], ["ruili-assembly-v1", "old sheep"]]);
  let game = createFusionProgress(store, { now: () => 100000 });
  assert.equal(game.state.coins, Economy.initialCoins); assert.equal(game.error, null);
  assert.equal(game.register("瑞丽第一家").ok, true);
  assert.equal(game.action("supply").ok, true); assert.equal(game.state.coins, 4000);
  assert.equal(game.saveLocation({ x: 648, z: 58 }, Math.PI / 2).ok, true, "full-map coordinate is supported");
  const expected = structuredClone(game.state);
  game = createFusionProgress(store, { now: () => 100001 });
  assert.deepEqual(game.state, expected); assert.equal(game.action("supply").ok, false);
  assert.equal(store.data.get("anheli-minigame-v2:save"), old);
  assert.ok(store.reads.every(key => key === FUSION_SAVE_KEY)); assert.ok(store.writes.every(key => key === FUSION_SAVE_KEY));
});

test("free relocation preserves crops, animals, production clock and basket; invalid placement is rejected", () => {
  const { game } = registered({ checkPlacement: p => ({ ok: p.x < 0, reason: "公共空间" }) });
  for (const id of ["hut", "field", "plant", "sheep", "supply", "bamboo"]) assert.equal(game.action(id).ok, true, id);
  const assets = structuredClone(game.state.home), coins = game.state.coins;
  assert.equal(game.settle({ x: -66, z: -18 }).ok, true);
  assert.equal(game.state.coins, coins); assert.deepEqual(game.state.home, { ...assets, x: -66, z: -18 });
  const before = structuredClone(game.state);
  assert.equal(game.settle({ x: 152, z: -118 }).ok, false); assert.deepEqual(game.state, before);
});

test("crops and wool use real milliseconds, cap unattended output, and never pay twice", () => {
  let at = 100000; const { game, store } = registered({ now: () => at });
  for (const id of ["hut", "field", "plant", "sheep"]) assert.equal(game.action(id).ok, true);
  assert.equal(game.state.coins, 68); assert.equal(game.state.home.readyAt, at + 60000);
  at += 59999; assert.equal(game.action("harvest").ok, false); assert.equal(game.action("collect").ok, false);
  at += 1; assert.equal(game.action("harvest").ok, true); assert.equal(game.state.home.basket.carrot, 8);
  at += 15000; assert.equal(game.action("collect").ok, true); assert.equal(game.state.home.basket.wool, 1);
  assert.equal(game.action("collect").ok, false);
  const reopened = createFusionProgress(store, { now: () => at }); assert.deepEqual(reopened.state, game.state);
  at += 86400000; assert.equal(reopened.action("collect").ok, true); assert.equal(reopened.state.home.basket.wool, 4);
  assert.equal(reopened.action("collect").ok, false);
  const before = reopened.state.coins, expected = 8 * Economy.HOME.CARROT_SELL + 4 * Economy.HOME.PRODUCE_SELL.wool;
  assert.equal(reopened.action("sell").ok, true); assert.equal(reopened.state.coins, before + expected);
  assert.equal(reopened.action("sell").ok, false);
});

test("failed storage writes leave the same state object unchanged and allow exact retry", () => {
  const { game, store } = registered();
  for (const id of ["hut", "field"]) assert.equal(game.action(id).ok, true);
  const operations = [() => game.action("supply"), () => game.action("plant"), () => game.settle({ x: -66, z: -8 }),
    () => game.saveLocation({ x: -100, z: 20 }, 1), () => game.saveSheep(sampleSheep()),
    () => game.saveTemple({ bow: 3, beads: 4, fishCount: 5, knots: 1 })];
  for (const operation of operations) {
    const reference = game.state, before = structuredClone(game.state), raw = store.data.get(FUSION_SAVE_KEY);
    store.failWrites(true); const result = operation(); assert.equal(result.ok, false); assert.equal(result.error.code, "SAVE_WRITE_FAILED");
    assert.equal(game.state, reference); assert.deepEqual(game.state, before); assert.equal(store.data.get(FUSION_SAVE_KEY), raw);
    assert.equal(game.error.code, "SAVE_WRITE_FAILED");
    store.failWrites(false); assert.equal(operation().ok, true); assert.equal(game.error, null);
  }
});

test("corrupt saves are protected and sheep identity, appearance and temple counters are validated", () => {
  const store = storage([[FUSION_SAVE_KEY, "broken save"]]), game = createFusionProgress(store, { now: () => 100000 });
  assert.equal(game.error.code, "SAVE_CORRUPT"); assert.equal(game.register("不能覆盖").ok, false);
  assert.equal(game.action("supply").ok, false); assert.equal(store.data.get(FUSION_SAVE_KEY), "broken save"); assert.equal(store.writes.length, 0);
  const fresh = createFusionProgress(storage(), { now: () => 100000 });
  assert.equal(fresh.saveSheep(sampleSheep()).ok, true);
  const before = structuredClone(fresh.state);
  assert.equal(fresh.saveSheep([{ ...sampleSheep()[0], id: 1 }]).ok, false);
  assert.equal(fresh.saveSheep([{ ...sampleSheep()[0], color: 7 }]).ok, false);
  assert.equal(fresh.saveSheep([{ ...sampleSheep()[0], x: Infinity }]).ok, false);
  assert.equal(fresh.saveTemple({ bow: -1, beads: 0, fishCount: 0, knots: 0 }).ok, false);
  assert.deepEqual(fresh.state, before);
  assert.equal(fresh.saveTemple({ bow: 108, beads: 108, fishCount: 5, knots: 1 }).ok, true);
});

test("new sheep cannot retroactively multiply old wool and stable IDs survive draw-order changes", () => {
  let at = 100000; const { game } = registered({ now: () => at });
  for (const id of ["hut", "sheep", "supply"]) assert.equal(game.action(id).ok, true);
  at += Economy.HOME.PRODUCE_INTERVAL.sheep * 2000;
  assert.equal(game.action("sheep").ok, true);
  assert.equal(game.state.home.animals, 2); assert.equal(game.state.home.basket.wool, 2, "new sheep receives no past production");
  assert.equal(game.action("collect").ok, false);
  at += Economy.HOME.PRODUCE_INTERVAL.sheep * 1000;
  assert.equal(game.action("collect").ok, true); assert.equal(game.state.home.basket.wool, 4);
  const a = sampleSheep()[0], b = { ...a, id: 1, name: "朵朵" };
  assert.equal(game.saveSheep([a, b]).ok, true);
  assert.equal(game.saveSheep([b, a]).ok, true);
  assert.deepEqual(game.state.sheep.map(s => s.id), [1, 0]);
  assert.equal(game.saveSheep([a, a]).ok, false);
});

test("existing sheep can gain reserved personal visual slots without losing original identities or granting animals", () => {
  const { game, store } = registered();
  const original = Array.from({ length: 11 }, (_, id) => ({ ...sampleSheep()[0], id, name: id === 0 ? "老朋友" : "小羊" }));
  assert.equal(game.saveSheep(original).ok, true);
  const slots = Array.from({ length: 16 }, (_, i) => ({ ...sampleSheep()[0], id: i + 11, name: "自家羊" }));
  const balance = game.state.coins, assets = game.state.home.animals;
  assert.equal(game.saveSheep([...original, ...slots]).ok, true);
  assert.deepEqual(game.state.sheep.slice(0, 11), original);
  assert.equal(game.state.home.animals, assets); assert.equal(game.state.coins, balance);
  const saved = structuredClone(game.state);
  assert.deepEqual(createFusionProgress(store, { now: () => 100001 }).state, saved);
  assert.equal(game.saveSheep([...original, ...slots.slice(1)]).ok, false, "reserved identities cannot be deleted later");
  assert.equal(game.saveSheep([...original.slice(1), ...slots, { ...original[0], id: 27 }]).ok, false, "old identity cannot be replaced");
  assert.deepEqual(game.state, saved);
  const partial = createFusionProgress(storage(), { now: () => 100000 });
  assert.equal(partial.saveSheep([original[0]]).ok, true);
  assert.equal(partial.saveSheep([original[0], original[1]]).ok, false, "missing public IDs cannot be appended to an established group");
  assert.equal(partial.saveSheep([original[0], slots[0]]).ok, true);
  assert.equal(partial.saveSheep([{ ...original[0], id: 1 }, slots[0]]).ok, false);
  assert.equal(partial.state.sheep[0].name, "老朋友");
});

test("older version-1 saves gain null house appearance in memory without reset or an automatic write", () => {
  const { game, store } = registered();
  for (const id of ["hut", "field", "plant", "sheep", "supply", "bamboo"]) assert.equal(game.action(id).ok, true);
  assert.equal(game.saveSheep(sampleSheep()).ok, true);
  const envelope = JSON.parse(store.data.get(FUSION_SAVE_KEY));
  delete envelope.state.houseAppearance;
  const oldState = structuredClone(envelope.state), raw = JSON.stringify(envelope), writes = store.writes.length;
  store.data.set(FUSION_SAVE_KEY, raw);
  const reopened = createFusionProgress(store, { now: () => 100001 });
  assert.equal(reopened.error, null); assert.equal(reopened.revision, envelope.revision);
  assert.deepEqual(reopened.state, { ...oldState, houseAppearance: null });
  assert.equal(store.data.get(FUSION_SAVE_KEY), raw); assert.equal(store.writes.length, writes);
  assert.equal(reopened.saveLocation({ x: -90, z: 18 }, 1).ok, true);
  const saved = JSON.parse(store.data.get(FUSION_SAVE_KEY));
  assert.equal(saved.schemaVersion, 1); assert.equal(saved.state.version, 1);
  assert.equal(saved.state.houseAppearance, null);
  assert.equal(saved.state.coins, oldState.coins); assert.deepEqual(saved.state.home, oldState.home);
  assert.deepEqual(saved.state.sheep, oldState.sheep); assert.equal(saved.state.supplyClaimed, oldState.supplyClaimed);
});

test("all catalog houses are free visual choices that survive refresh and relocation without changing assets", () => {
  const { game, store } = registered();
  for (const id of ["hut", "field", "plant", "sheep", "supply", "bamboo"]) assert.equal(game.action(id).ok, true);
  const before = structuredClone(game.state);
  assert.equal(Houses.STYLES.length, 9);
  for (const { id } of Houses.STYLES) {
    for (const tier of [0, 1, 2]) {
      assert.equal(game.chooseHouse(id, tier).ok, true);
      assert.deepEqual(game.state, { ...before, houseAppearance: { styleId: id, tier, seed: before.name } });
    }
  }
  assert.equal(game.chooseHouse("dai_compound", 2, "湖边第一户").ok, true);
  const appearance = { styleId: "dai_compound", tier: 2, seed: "湖边第一户" };
  const reopened = createFusionProgress(store, { now: () => 100001 });
  assert.deepEqual(reopened.state.houseAppearance, appearance);
  assert.equal(reopened.settle({ x: -68, z: -6 }).ok, true);
  assert.deepEqual(reopened.state.houseAppearance, appearance);
  assert.deepEqual(reopened.state.home, { ...before.home, x: -68, z: -6 });
  assert.equal(reopened.state.coins, before.coins);
  assert.deepEqual(createFusionProgress(store, { now: () => 100002 }).state, reopened.state);
});

test("house customization rolls back failed writes while preserving the saved visual and economic state", () => {
  const { game, store } = registered(); assert.equal(game.action("hut").ok, true);
  assert.equal(game.chooseHouse("thatch_bamboo", 0).ok, true);
  const before = structuredClone(game.state), reference = game.state, raw = store.data.get(FUSION_SAVE_KEY), revision = game.revision;
  store.failWrites(true);
  const failed = game.chooseHouse("dai_stilt", 2, "新房型");
  assert.equal(failed.ok, false); assert.equal(failed.error.code, "SAVE_WRITE_FAILED");
  assert.equal(game.state, reference); assert.deepEqual(game.state, before); assert.equal(game.revision, revision);
  assert.equal(store.data.get(FUSION_SAVE_KEY), raw);
  store.failWrites(false); assert.equal(game.chooseHouse("dai_stilt", 2, "新房型").ok, true);
  assert.equal(game.error, null);
  assert.deepEqual(game.state, { ...before, houseAppearance: { styleId: "dai_stilt", tier: 2, seed: "新房型" } });
});

test("house selection requires a hut and rejects invalid appearance instead of silently using a fallback", () => {
  const store = storage(), game = createFusionProgress(store, { now: () => 100000 });
  assert.equal(game.state.houseAppearance, null);
  assert.equal(game.chooseHouse("thatch_bamboo", 0).ok, false); assert.equal(store.writes.length, 0);
  assert.equal(game.register("第一户").ok, true); assert.equal(game.settle({ x: -76, z: -8 }).ok, true);
  assert.equal(game.chooseHouse("thatch_bamboo", 0).ok, false);
  assert.equal(game.action("hut").ok, true);
  const before = structuredClone(game.state), writes = store.writes.length;
  const invalid = [
    ["unknown", 0, ""], ["__proto__", 0, ""], ["toString", 0, ""],
    ["thatch_bamboo", -1, ""], ["thatch_bamboo", 3, ""], ["thatch_bamboo", 1.5, ""], ["thatch_bamboo", "1", ""],
    ["thatch_bamboo", 0, "a".repeat(81)], ["thatch_bamboo", 0, null], ["thatch_bamboo", 0, "a\n"],
    ["thatch_bamboo", 0, "a\u007f"], ["thatch_bamboo", 0, "a\u0085"],
  ];
  for (const args of invalid) assert.equal(game.chooseHouse(...args).ok, false, JSON.stringify(args));
  assert.deepEqual(game.state, before); assert.equal(store.writes.length, writes);
  const raw = store.data.get(FUSION_SAVE_KEY);
  const invalidSaved = [
    { styleId: "unknown", tier: 0, seed: "" }, { styleId: "thatch_bamboo", tier: 3, seed: "" },
    { styleId: "thatch_bamboo", tier: 0, seed: "bad\nseed" },
    { styleId: "thatch_bamboo", tier: 0, seed: "", cost: 800 },
  ];
  for (const appearance of invalidSaved) {
    const envelope = JSON.parse(raw); envelope.state.houseAppearance = appearance;
    const damaged = JSON.stringify(envelope), damagedStore = storage([[FUSION_SAVE_KEY, damaged]]);
    const reopened = createFusionProgress(damagedStore, { now: () => 100001 });
    assert.equal(reopened.error.code, "SAVE_CORRUPT"); assert.equal(reopened.chooseHouse("thatch_bamboo", 0).ok, false);
    assert.equal(damagedStore.data.get(FUSION_SAVE_KEY), damaged); assert.equal(damagedStore.writes.length, 0);
  }
});

test("version-1 saves accept either optional appearance field independently and normalize missing fields without writing", () => {
  const { game, store } = registered();
  for (const id of ["hut", "field", "plant", "sheep", "supply", "bamboo"]) assert.equal(game.action(id).ok, true);
  assert.equal(game.saveSheep(sampleSheep()).ok, true);
  assert.equal(game.chooseHouse("dai_compound", 2, "第一户").ok, true);
  assert.equal(game.chooseAvatar(sampleAvatar()).ok, true);
  const original = JSON.parse(store.data.get(FUSION_SAVE_KEY));
  for (const present of [[], ["houseAppearance"], ["avatarAppearance"], ["houseAppearance", "avatarAppearance"]]) {
    const envelope = structuredClone(original);
    for (const key of ["houseAppearance", "avatarAppearance"]) if (!present.includes(key)) delete envelope.state[key];
    const raw = JSON.stringify(envelope), synthetic = storage([[FUSION_SAVE_KEY, raw]]);
    const reopened = createFusionProgress(synthetic, { now: () => 100001 });
    const expected = { ...original.state,
      houseAppearance: present.includes("houseAppearance") ? original.state.houseAppearance : null,
      avatarAppearance: present.includes("avatarAppearance") ? original.state.avatarAppearance : null };
    assert.equal(reopened.error, null); assert.deepEqual(reopened.state, expected);
    assert.equal(reopened.revision, original.revision); assert.equal(synthetic.writes.length, 0);
    assert.equal(synthetic.data.get(FUSION_SAVE_KEY), raw);
    assert.equal(reopened.saveLocation({ x: -85, z: 18 }, 1).ok, true);
    const saved = JSON.parse(synthetic.data.get(FUSION_SAVE_KEY));
    assert.equal(saved.schemaVersion, 1); assert.equal(saved.state.version, 1);
    assert.deepEqual(saved.state, { ...expected, player: { x: -85, z: 18, heading: 1 } });
  }
});

test("avatar catalog IDs are free choices stored as a description and preserved through refresh and relocation", () => {
  const store = storage(), game = createFusionProgress(store, { now: () => 100000 }), desc = sampleAvatar();
  assert.equal(game.state.avatarAppearance, null); assert.equal(game.chooseAvatar(desc).ok, false);
  assert.equal(store.writes.length, 0);
  assert.equal(game.register("瑞丽第一户").ok, true);
  const registeredState = structuredClone(game.state);
  assert.equal(Object.keys(Avatar.catalog()).length, 17);
  for (const [key, options] of Object.entries(Avatar.catalog())) {
    for (const option of options) {
      desc[key] = option.id;
      assert.equal(game.chooseAvatar(desc).ok, true, `${key}:${option.id}`);
      assert.deepEqual(game.state, { ...registeredState, avatarAppearance: desc });
    }
  }
  const selected = structuredClone(desc);
  desc.gender = "invalid";
  assert.deepEqual(game.state.avatarAppearance, selected, "caller mutations do not alter the saved selection");
  assert.equal(game.settle({ x: -76, z: -8 }).ok, true); assert.equal(game.action("hut").ok, true);
  assert.equal(game.chooseHouse("veranda_wood", 1).ok, true);
  const reopened = createFusionProgress(store, { now: () => 100001 }), before = structuredClone(reopened.state);
  assert.deepEqual(before.avatarAppearance, selected);
  assert.equal(reopened.settle({ x: -68, z: -6 }).ok, true);
  assert.deepEqual(reopened.state, { ...before, home: { ...before.home, x: -68, z: -6 } });
  assert.deepEqual(createFusionProgress(store, { now: () => 100002 }).state, reopened.state);
  const saved = JSON.parse(store.data.get(FUSION_SAVE_KEY));
  assert.deepEqual(saved.state.avatarAppearance, selected); assert.equal(typeof saved.state.avatarAppearance, "object");
});

test("avatar write failure rolls back visual and economic state and allows a clean retry", () => {
  const { game, store } = registered(); assert.equal(game.action("hut").ok, true);
  const first = sampleAvatar(); assert.equal(game.chooseAvatar(first).ok, true);
  const changed = { ...first, gender: "m", age: "elder", height: 4 };
  const reference = game.state, before = structuredClone(game.state), raw = store.data.get(FUSION_SAVE_KEY), revision = game.revision;
  store.failWrites(true); const failed = game.chooseAvatar(changed);
  assert.equal(failed.ok, false); assert.equal(failed.error.code, "SAVE_WRITE_FAILED");
  assert.equal(game.state, reference); assert.deepEqual(game.state, before);
  assert.equal(game.revision, revision); assert.equal(store.data.get(FUSION_SAVE_KEY), raw);
  store.failWrites(false); assert.equal(game.chooseAvatar(changed).ok, true); assert.equal(game.error, null);
  assert.deepEqual(game.state, { ...before, avatarAppearance: changed });
});

test("avatar input and persisted descriptions strictly reject unknown fields and wrong IDs without fallback or overwrites", () => {
  const { game, store } = registered(), valid = sampleAvatar();
  assert.equal(game.chooseAvatar(valid).ok, true);
  const before = structuredClone(game.state), writes = store.writes.length, raw = store.data.get(FUSION_SAVE_KEY);
  const missing = { ...valid }; delete missing.gender;
  const invalid = [null, [], "code-instead-of-desc", {}, missing, { ...valid, extra: 0 },
    ...Object.keys(valid).map(key => ({ ...valid, [key]: "unknown" })),
    { ...valid, build: "0" }, { ...valid, gender: 0 }, { ...valid, height: 0.5 },
    { ...valid, skin: Infinity }, { ...valid, hair: "__proto__" }, { ...valid, top: "toString" }];
  for (const desc of invalid) {
    assert.equal(game.chooseAvatar(desc).ok, false, JSON.stringify(desc));
    assert.deepEqual(game.state, before); assert.equal(store.writes.length, writes);
    const envelope = JSON.parse(raw); envelope.state.avatarAppearance = desc;
    // null deliberately means no appearance and is valid on disk; all other invalid shapes must be protected.
    if (desc === null) continue;
    const damaged = JSON.stringify(envelope), synthetic = storage([[FUSION_SAVE_KEY, damaged]]);
    const reopened = createFusionProgress(synthetic, { now: () => 100001 });
    assert.equal(reopened.error.code, "SAVE_CORRUPT", JSON.stringify(desc));
    assert.equal(reopened.chooseAvatar(valid).ok, false);
    assert.equal(synthetic.data.get(FUSION_SAVE_KEY), damaged); assert.equal(synthetic.writes.length, 0);
  }
  const unknownTopField = JSON.parse(raw); unknownTopField.state.avatarCode = "not-a-save-field";
  const synthetic = storage([[FUSION_SAVE_KEY, JSON.stringify(unknownTopField)]]);
  assert.equal(createFusionProgress(synthetic, { now: () => 100001 }).error.code, "SAVE_CORRUPT");
  assert.equal(synthetic.writes.length, 0);
});
