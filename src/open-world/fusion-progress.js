import Economy from "../../wechat/vendor/preview-economy.cjs";
import { createLocalSaveRepository } from "../../wechat/platform/save-repository.js";
import Houses from "./vendor/houses.cjs";
import Avatar from "./vendor/avatar.cjs";
import { FUSION_MAP_LAYOUT, FUSION_MAP_VERSION, migrateFusionMapState } from "./fusion-map-layout.js";

export const FUSION_SAVE_NAMESPACE = "anheli-ruili-fusion-v1";
export const FUSION_SAVE_KEY = `${FUSION_SAVE_NAMESPACE}:save`;
const HOME = Economy.HOME;
const MAP_BOUNDS = Object.freeze(FUSION_MAP_LAYOUT.map.bounds);
const HATS = new Set(["none", "straw", "knit", "flower", "party", "shell", "scarf", "bell"]);
const HOUSE_STYLE_IDS = new Set(Houses.STYLES.map(style => style.id));
const STATE_KEYS = ["version", "name", "coins", "supplyClaimed", "player", "home", "sheep", "temple"];
const OPTIONAL_STATE_KEYS = ["houseAppearance", "avatarAppearance", "mapVersion"];
const AVATAR_OPTIONS = Object.fromEntries(Object.entries(Avatar.catalog()).map(([key, options]) => [key, new Set(options.map(option => option.id))]));
const AVATAR_KEYS = Object.keys(AVATAR_OPTIONS);
const clone = value => JSON.parse(JSON.stringify(value));
const plain = value => value !== null && typeof value === "object" && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value, keys) => plain(value) && Reflect.ownKeys(value).length === keys.length
  && keys.every(key => Object.hasOwn(value, key));
const count = value => Number.isSafeInteger(value) && value >= 0;
const time = value => count(value);
const text = (value, length, required = false) => typeof value === "string"
  && Array.from(value).length <= length && (!required || value.trim().length > 0)
  && !/[\x00-\x1f\x7f]/.test(value);
const point = value => plain(value) && Number.isFinite(value.x) && Number.isFinite(value.z)
  && value.x >= MAP_BOUNDS.minX && value.x <= MAP_BOUNDS.maxX
  && value.z >= MAP_BOUNDS.minZ && value.z <= MAP_BOUNDS.maxZ;
const sheepId = value => (Number.isSafeInteger(value) && value >= 0 && value < 64)
  || (typeof value === "string" && /^sheep-\d{4}$/.test(value));
const failure = (code, message) => ({ ok: false, error: { code, message } });
const reject = message => failure("FUSION_ACTION_BLOCKED", message);

function defaultState() {
  return { version: 1, name: "", coins: Economy.initialCoins, supplyClaimed: false,
    player: { x: -97, z: 20, heading: 0 }, home: null, sheep: [],
    temple: { bow: 0, beads: 0, fishCount: 0, knots: 0 }, houseAppearance: null, avatarAppearance: null };
}
function validAvatarAppearance(value) {
  return exact(value, AVATAR_KEYS) && AVATAR_KEYS.every(key => AVATAR_OPTIONS[key].has(value[key]));
}
function validHouseAppearance(value) {
  return exact(value, ["styleId", "tier", "seed"]) && HOUSE_STYLE_IDS.has(value.styleId)
    && Number.isInteger(value.tier) && value.tier >= 0 && value.tier <= 2
    && text(value.seed, 80) && !/\p{Cc}/u.test(value.seed);
}
function validSheep(value) {
  return exact(value, ["id", "name", "color", "hat", "mood", "story", "x", "z"])
    && sheepId(value.id) && text(value.name, 6, true) && text(value.story, 80)
    && Number.isInteger(value.color) && value.color >= 0 && value.color <= 6
    && HATS.has(value.hat) && Number.isInteger(value.mood) && value.mood >= 0 && value.mood <= 5
    && point(value);
}
function validTemple(value) {
  return exact(value, ["bow", "beads", "fishCount", "knots"])
    && Object.values(value).every(count);
}
function validHome(value) {
  return exact(value, ["x", "z", "hut", "bamboo", "field", "crop", "plantedAt", "readyAt", "animals", "produceAt", "basket"])
    && point(value) && typeof value.hut === "boolean" && typeof value.bamboo === "boolean"
    && typeof value.field === "boolean" && (!value.bamboo || value.hut) && (!value.field || value.hut)
    && [null, "carrot"].includes(value.crop) && time(value.plantedAt) && time(value.readyAt)
    && (value.crop === null ? value.plantedAt === 0 && value.readyAt === 0
      : value.field && value.readyAt - value.plantedAt === HOME.CARROT_GROW_SEC * 1000)
    && Number.isInteger(value.animals) && value.animals >= 0 && value.animals <= 16
    && (!value.animals || value.hut) && time(value.produceAt) && (!value.animals ? value.produceAt === 0 : true)
    && exact(value.basket, ["carrot", "wool"]) && count(value.basket.carrot) && count(value.basket.wool);
}
function validateState(value) {
  return plain(value) && exact(value, [...STATE_KEYS, ...OPTIONAL_STATE_KEYS.filter(key => Object.hasOwn(value, key))])
    && value.version === 1 && text(value.name, 12) && count(value.coins)
    && (!Object.hasOwn(value, "mapVersion") || value.mapVersion === FUSION_MAP_VERSION)
    && typeof value.supplyClaimed === "boolean"
    && exact(value.player, ["x", "z", "heading"]) && point(value.player) && Number.isFinite(value.player.heading)
    && (value.home === null || validHome(value.home))
    && Array.isArray(value.sheep) && value.sheep.length <= 64 && value.sheep.every(validSheep)
    && new Set(value.sheep.map(s => `${typeof s.id}:${s.id}`)).size === value.sheep.length
    && validTemple(value.temple)
    && (!Object.hasOwn(value, "houseAppearance") || value.houseAppearance === null
      || (value.home?.hut === true && validHouseAppearance(value.houseAppearance)))
    && (!Object.hasOwn(value, "avatarAppearance") || value.avatarAppearance === null
      || (text(value.name, 12, true) && validAvatarAppearance(value.avatarAppearance)));
}
function emptyHome(position) {
  return { x: position.x, z: position.z, hut: false, bamboo: false, field: false,
    crop: null, plantedAt: 0, readyAt: 0, animals: 0, produceAt: 0,
    basket: { carrot: 0, wool: 0 } };
}
function errorMessage(error) {
  const messages = { SAVE_READ_FAILED: "试玩存档无法读取，原数据已保留。", SAVE_WRITE_FAILED: "进度未能保存，本次操作已撤回，请重试。",
    SAVE_CORRUPT: "试玩存档已损坏，原数据已保留，当前禁止覆盖。", SAVE_UNSUPPORTED: "这个试玩存档来自其他版本，原数据已保留。",
    SAVE_CONFLICT: "其他页面已更新试玩进度，请刷新后再操作。", SAVE_INVALID_STATE: "进度校验未通过，本次操作已撤回。",
    SAVE_INVALID_TIME: "设备时间无效，本次操作未保存。" };
  return { ...error, message: messages[error.code] || error.message || "本次进度未保存。" };
}

/** A deliberately separate preview save; never reads or migrates existing game keys. */
export function createFusionProgress(storage, { now = Date.now, checkPlacement = () => ({ ok: true }), mapLayout = false } = {}) {
  const repository = createLocalSaveRepository(storage, { namespace: FUSION_SAVE_NAMESPACE, validate: validateState, now });
  const loaded = repository.load();
  let state = loaded.ok && loaded.state !== null ? clone(loaded.state) : defaultState();
  // Optional appearances extend version 1 without rewriting or resetting an older save on load.
  for (const key of ["houseAppearance", "avatarAppearance"]) if (!Object.hasOwn(state, key)) state[key] = null;
  let revision = loaded.ok ? loaded.revision : 0;
  let blocked = loaded.ok ? null : errorMessage(loaded.error);
  // Loading is read-only: migrated coordinates are committed with the next
  // successful transaction, so a failed write leaves the old envelope intact.
  if (mapLayout && !blocked) {
    try {
      if (loaded.state) state = migrateFusionMapState(state, { checkPlacement });
      else { state.mapVersion = FUSION_MAP_VERSION; state.player = { ...FUSION_MAP_LAYOUT.anchors.spawn, heading: 0 }; }
    } catch (error) {
      blocked = { code: error.code || "FUSION_MAP_MIGRATION_FAILED", message: "旧家园在新地图中需要重新核对位置，原存档已保留，暂不覆盖。" };
    }
  }
  let lastError = blocked, busy = false;
  function transact(mutator) {
    if (blocked) return { ok: false, error: blocked };
    if (busy) return failure("FUSION_BUSY", "上一项进度正在保存，请稍后再试。");
    busy = true;
    const next = clone(state);
    try {
      const result = mutator(next);
      if (result?.ok === false) return result;
      if (result?.then) return failure("FUSION_ASYNC_MUTATION", "试玩进度操作必须同步完成。");
      const saved = repository.save(next, { expectedRevision: revision });
      if (!saved.ok) { lastError = errorMessage(saved.error); return { ok: false, error: lastError }; }
      // Keep the top-level object stable for the renderer, but commit only after storage succeeds.
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, clone(saved.state)); revision = saved.revision; lastError = null;
      return { ok: true, ...result };
    } catch {
      lastError = { code: "FUSION_UPDATE_FAILED", message: "本次进度未保存，已有进度没有改变。" };
      return { ok: false, error: lastError };
    } finally { busy = false; }
  }
  function readNow() {
    const value = now();
    if (!time(value)) throw new TypeError("Invalid game clock");
    return value;
  }
  function collectWool(home, at) {
    if (!home.animals) return 0;
    const interval = HOME.PRODUCE_INTERVAL.sheep * 1000;
    const cycles = Math.max(0, Math.floor((at - home.produceAt) / interval));
    const wool = Math.min(cycles, HOME.PRODUCE_CAP) * home.animals;
    if (wool) {
      home.basket.wool += wool;
      // When the pen is full, further unattended production is not banked.
      home.produceAt = cycles >= HOME.PRODUCE_CAP ? at : home.produceAt + cycles * interval;
    }
    return wool;
  }
  return {
    get state() { return state; },
    get error() { return lastError; },
    get revision() { return revision; },
    register(name) {
      if (typeof name !== "string" || !text(name.trim(), 12, true)) return reject("名字请填写 1–12 个字。");
      return transact(next => { next.name = name.trim(); return { msg: "欢迎来到安和里，" + next.name }; });
    },
    settle(position) {
      if (!exact(position, ["x", "z"]) || !point(position)) return reject("请选择瑞丽地图范围内的空地。");
      let legal;
      try { legal = checkPlacement({ x: position.x, z: position.z }); } catch { return reject("这块地暂时无法确认，请重新选址。"); }
      if (legal?.ok !== true) return reject(legal?.reason || "这里暂时不能安家。");
      return transact(next => {
        if (!next.name) return reject("先给自己取个名字，再安家吧。");
        const moving = next.home !== null;
        if (!moving && next.coins < HOME.CUSTOM_PLOT_PRICE) return reject("安币不够，首次安家需要 " + HOME.CUSTOM_PLOT_PRICE + " 安币。");
        if (moving) { next.home.x = position.x; next.home.z = position.z; }
        else { next.coins -= HOME.CUSTOM_PLOT_PRICE; next.home = emptyHome(position); }
        return { msg: moving ? "家搬好了，家当都在。" : "这片草地，今后就是你的家了。" };
      });
    },
    chooseHouse(styleId, tier, seed = state.name) {
      const appearance = { styleId, tier, seed };
      if (!validHouseAppearance(appearance)) return reject("房型、层级或外观种子没有通过校验。");
      return transact(next => {
        if (next.home?.hut !== true) return reject("先安家并搭好草棚，再试装房型吧。");
        next.houseAppearance = appearance;
        return { msg: "房型已换好，本次免费试装。" };
      });
    },
    chooseAvatar(desc) {
      if (!validAvatarAppearance(desc)) return reject("人物外观字段或选项没有通过校验。");
      return transact(next => {
        if (!text(next.name, 12, true)) return reject("先给自己取个名字，再选择人物外观吧。");
        next.avatarAppearance = clone(desc);
        return { msg: "人物外观已换好，本次免费试装。" };
      });
    },
    action(id) {
      return transact(next => {
        if (id === "supply") {
          if (next.supplyClaimed) return reject("这份试玩补给已经领过了。");
          next.coins += Economy.trialSupplyCoins; next.supplyClaimed = true;
          return { msg: "已领取一次免费试玩补给，+" + Economy.trialSupplyCoins + " 安币。" };
        }
        const home = next.home;
        if (!home) return reject("先在喜欢的空地安家吧。");
        if (id === "hut") {
          if (home.hut) return reject("草棚已经搭好了。");
          home.hut = true; return { msg: "草棚搭好了，今晚有了落脚处。" };
        }
        if (!home.hut) return reject("先免费搭一座草棚吧。");
        if (id === "field") {
          if (home.field) return reject("菜地已经开好了。");
          home.field = true; return { msg: "四畦菜地开好了。" };
        }
        if (id === "plant") {
          if (!home.field) return reject("先开好菜地再播种。");
          if (home.crop) return reject("地里的萝卜还在，先收获这一季吧。");
          const price = HOME.CARROT_SEED_PER_BED * HOME.BEDS;
          if (next.coins < price) return reject("种子需要 " + price + " 安币。");
          const at = readNow(); next.coins -= price; home.crop = "carrot"; home.plantedAt = at; home.readyAt = at + HOME.CARROT_GROW_SEC * 1000;
          return { msg: "种下萝卜，" + HOME.CARROT_GROW_SEC + " 秒后回来看看。" };
        }
        if (id === "harvest") {
          if (!home.crop) return reject("地里还没有成熟的作物。");
          if (readNow() < home.readyAt) return reject("萝卜还在长，慢慢来。");
          const amount = HOME.BEDS * HOME.CARROT_YIELD_PER_BED;
          home.basket.carrot += amount; home.crop = null; home.plantedAt = 0; home.readyAt = 0;
          return { msg: "收好了 " + amount + " 根萝卜。" };
        }
        if (id === "sheep") {
          if (home.animals >= 16) return reject("院子里的小羊已经很多了，先陪陪它们吧。");
          if (next.coins < HOME.ANIMAL_PRICE.sheep) return reject("领养小羊需要 " + HOME.ANIMAL_PRICE.sheep + " 安币。");
          const at = readNow();
          // Settle existing production before extending the flock so new sheep never produce retroactively.
          collectWool(home, at); home.animals += 1; home.produceAt = at; next.coins -= HOME.ANIMAL_PRICE.sheep;
          return { msg: "小羊来家里了，记得常来陪它。" };
        }
        if (id === "collect") {
          const amount = collectWool(home, readNow());
          return amount ? { msg: "把 " + amount + " 份羊毛收进了背篓。" } : reject("还没有新羊毛，慢慢等一会儿。" );
        }
        if (id === "sell") {
          const amount = home.basket.carrot * HOME.CARROT_SELL + home.basket.wool * HOME.PRODUCE_SELL.wool;
          if (!amount) return reject("背篓还是空的，先去收获吧。");
          next.coins += amount; home.basket.carrot = 0; home.basket.wool = 0;
          return { msg: "卖出了背篓里的收获，+" + amount + " 安币。", earned: amount };
        }
        if (id === "bamboo") {
          if (home.bamboo) return reject("竹楼已经建好了。");
          if (next.coins < HOME.BAMBOO_PRICE) return reject("竹楼需要 " + HOME.BAMBOO_PRICE + " 安币。");
          next.coins -= HOME.BAMBOO_PRICE; home.bamboo = true; return { msg: "竹楼建好了，慢慢把它住成家。" };
        }
        return reject("暂时没有这项操作。");
      });
    },
    saveLocation(position, heading = state.player.heading) {
      if (!exact(position, ["x", "z"]) || !point(position) || !Number.isFinite(heading)) return reject("人物位置没有通过校验。");
      return transact(next => { next.player = { x: position.x, z: position.z, heading }; return {}; });
    },
    saveSheep(array) {
      if (!Array.isArray(array) || array.length > 64) return reject("小羊资料没有通过校验。");
      const normalized = array.map(s => plain(s) ? { id: s.id, name: s.name, color: s.color ?? s.ci, hat: s.hat, mood: s.mood, story: s.story, x: s.x, z: s.z } : null);
      if (!normalized.every(validSheep) || new Set(normalized.map(s => `${typeof s.id}:${s.id}`)).size !== normalized.length) return reject("小羊名字、外观或位置没有通过校验。");
      const identities = new Set(normalized.map(s => `${typeof s.id}:${s.id}`));
      if (state.sheep.length) {
        const previous = new Set(state.sheep.map(s => `${typeof s.id}:${s.id}`));
        if (state.sheep.some(s => !identities.has(`${typeof s.id}:${s.id}`))) return reject("已有小羊身份不能在保存时删除或替换。");
        const added = normalized.filter(s => !previous.has(`${typeof s.id}:${s.id}`));
        // Existing previews may predate the sixteen reserved personal visual slots.
        // Adding a slot never purchases an animal; home.animals remains the asset count.
        if (added.some(s => !Number.isInteger(s.id) || s.id < 11 || s.id > 26)) return reject("只能补入预留的自家小羊资料位。");
      }
      return transact(next => { next.sheep = clone(normalized); return {}; });
    },
    saveTemple(value) {
      if (!validTemple(value)) return reject("寺院记录没有通过校验。");
      return transact(next => { next.temple = clone(value); return {}; });
    },
  };
}
