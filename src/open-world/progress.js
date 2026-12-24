import Daily from "../../wechat/vendor/daily-state.cjs";
import WorldState from "../../wechat/vendor/open-world-state.cjs";
import Village from "../../wechat/vendor/shared-village.cjs";
import { createPreviewSave } from "../../wechat/platform/preview-save.js";

const fail = message => ({ ok: false, error: { code: "WORLD_ACTION_BLOCKED", message } });
function playerNearHome(point) {
  const nearby = { x: point.x, z: point.z + 6 };
  return WorldState.validPoint(nearby) ? nearby : { x: point.x, z: point.z };
}
export function homePoint(home) {
  if (!home || (home.dam || "mangshi") !== "ruili") return null;
  if (home.custom) return { ...home.custom };
  if (home.site === 0) {
    const plot = Village.ALL_PLOTS[home.plot];
    return plot ? Village.toDamCoords(plot) : null;
  }
  const angle = home.plot / 8 * Math.PI * 2;
  return { x: 66 + Math.cos(angle) * 11.5, z: -52 + Math.sin(angle) * 11.5 };
}

export function createWorldProgress(storage, { now = Date.now, checkPlacement = () => ({ ok: true }) } = {}) {
  const session = createPreviewSave(storage, now);
  let initialError = !session.ok ? session.error : null;
  function transact(mutator) {
    const result = session.transact(state => {
      if (!state.openWorld) state.openWorld = WorldState.createOpenWorldState();
      return mutator(state);
    });
    return result.ok ? { ok: true, ...result.result } : result;
  }
  if (session.ok && !session.state.openWorld) {
    const initialized = transact(state => {
    const home = homePoint(state.home);
    if (home) state.openWorld.player = playerNearHome(home);
    return { ok: true };
    });
    if (!initialized.ok) initialError = initialized.error;
  }
  return {
    state: session.state, error: initialError,
    transact,
    register(name) {
      if (typeof name !== "string" || !name.trim() || name.trim().length > 12 || /[\x00-\x1f\x7f]/.test(name)) return fail("名字请填写 1–12 个字");
      return transact(state => { state.openWorld.name = name.trim(); return { ok: true, msg: "欢迎来到安和里，" + name.trim() }; });
    },
    settle(point) {
      const legal = checkPlacement(point);
      if (!legal?.ok) return fail(legal?.reason || "这片空地暂时不能安家");
      return transact(state => {
        const result = state.home
          ? Daily.relocateHome(state, { dam: "ruili", site: -1, plot: -1, custom: { x: point.x, z: point.z } })
          : Daily.claimCustomHome(state, point.x, point.z, "ruili");
        if (!result.ok) return result;
        state.openWorld.player = playerNearHome(point);
        return result;
      });
    },
    action(id) {
      return transact(state => {
        const time = Math.floor(now() / 1000), today = Daily.todayShanghai(now());
        if (id === "supply") return Daily.claimTrialSupply(state);
        if (id === "signin") return Daily.doSignin(state, today);
        if (id === "meditate") return Daily.doJingxin(state, today);
        if (!state.home) return fail("先在喜欢的空地安家吧");
        if ((state.home.dam || "mangshi") !== "ruili") return fail("原家园已保留；可先免费搬到瑞丽再经营");
        const actions = {
          hut: () => Daily.buildHomeHut(state), field: () => Daily.openHomeField(state),
          plant: () => Daily.plantCarrots(state, time), harvest: () => Daily.harvestCarrots(state, time, today),
          sheep: () => Daily.buyHomeAnimal(state, "sheep", time), rabbit: () => Daily.buyHomeAnimal(state, "rabbit", time),
          chicken: () => Daily.buyHomeAnimal(state, "chicken", time), collect: () => Daily.collectHomeProduce(state, time),
          sell: () => Daily.sellBasket(state), bamboo: () => Daily.upgradeHomeBamboo(state),
        };
        return actions[id] ? actions[id]() : fail("暂不支持这项操作");
      });
    },
    saveAppearance(appearance) {
      if (!WorldState.validateAppearance(appearance)) return fail("小羊资料未通过保存校验");
      return transact(state => { state.openWorld.appearance = JSON.parse(JSON.stringify(appearance)); return { ok: true }; });
    },
    saveLocation(player, scene) {
      if (!WorldState.validPoint(player) || !["map", "pasture", "temple"].includes(scene)) return fail("位置尚未保存");
      return transact(state => { state.openWorld.player = { ...player }; state.openWorld.scene = scene; return { ok: true }; });
    },
  };
}
