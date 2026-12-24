import Daily from "../../wechat/vendor/daily-state.cjs";
import { createWorldProgress, homePoint } from "./progress.js";
import { createMapScene, MAP_PLACES } from "./map-scene.js";
import { createPastureScene } from "./pasture-scene.js";
import { createTempleScene } from "./temple-scene.js";
import { createWorldAudio } from "./audio.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const copy = value => JSON.parse(JSON.stringify(value));
export function createOpenWorldGame(context) {
  const canvas = context.canvas, ctx = canvas.getContext("2d"), now = context.now || Date.now;
  let viewport = context.viewport, scene = null, sceneId = "map", disposed = false, paused = false;
  let toast = "", toastUntil = 0, modal = null, modalScroll = 0, buttons = [], pendingDestination = null;
  let placement = { active: false, point: { ...MAP_PLACES.homeSuggestion }, ok: true, reason: "" };
  let uiTouch = null, elapsed = 0, saveTimer = 0, lastSavedPosition = "", inputBusy = false;
  let minimap = { x: -1, y: -1, width: 136, height: 112, scale: 1.1 };
  const audio = createWorldAudio(context.createAudioContext);
  const factory = () => context.createOverlayCanvas();
  const showToast = message => { if (message) { toast = String(message); toastUntil = now() + 3800; } };
  const progress = createWorldProgress(context.platform.storage, { now, checkPlacement: point => {
    if (sceneId !== "map" || !scene) return { ok: false, reason: "请先回到地图选址" };
    return scene.checkPlacement(point);
  } });
  const state = progress.state;
  if (progress.error) showToast("原存档已保留：" + progress.error.message);
  const world = () => state.openWorld || { name: "", player: MAP_PLACES.homeSuggestion, scene: "map", appearance: {} };
  const home = () => { const point = homePoint(state.home); return point ? { ...state.home, ...point, label: world().name ? world().name + "的家" : state.home.label } : null; };
  const environment = () => ({ canvas, createCanvas: factory, viewport, now, onToast: showToast,
    playTone: options => audio.playTone(typeof options === "number" ? { frequency: options } : options), requestName: requestText });

  function notify(result) {
    showToast(result.ok ? result.msg || "已保存" : result.error?.message || result.msg || "这次操作未完成");
    return result;
  }
  async function requestText(options) {
    if (inputBusy || typeof context.requestName !== "function") { showToast("请稍后再试文字输入"); return null; }
    inputBusy = true; scene?.input({ type: "cancel", touches: [], changedTouches: [] });
    try { return await context.requestName(options); } finally { inputBusy = false; }
  }
  function saveLocation() {
    if (progress.error || !state.openWorld) return;
    const player = sceneId === "map" ? scene.getSnapshot().player : world().player;
    const point = { x: player.x, z: player.z }, signature = JSON.stringify([point, sceneId]);
    if (signature === lastSavedPosition) return;
    const result = progress.saveLocation(point, sceneId);
    if (result.ok) lastSavedPosition = signature; else notify(result);
  }
  function switchScene(id, { restore = false } = {}) {
    if (disposed || !["map", "pasture", "temple"].includes(id)) return;
    if (scene) { saveLocation(); scene.dispose(); }
    sceneId = id; pendingDestination = null; uiTouch = null; modal = null;
    if (id === "map") {
      scene = createMapScene({ ...environment(), getPlayer: () => world().player, getHome: home,
        getAppearance: () => world().appearance,
        getCrops: () => state.home?.beds, getAnimals: () => state.home?.animals,
        getPlacement: () => placement, onWalk(point) {
          if (placement.active) { placement.point = point; Object.assign(placement, scene.checkPlacement(point)); }
          else { pendingDestination = null; scene.setPlayerTarget(point); }
        }, onEnter: enterScene });
      scene.focus({ ...(homePoint(state.home) || world().player), zoom: viewport.width < 600 ? 0.78 : 1.15 });
    } else if (id === "pasture") {
      scene = createPastureScene({ ...environment(), appearance: () => world().appearance,
        getAnimalCount: () => home()?.animals?.sheep || 0,
        onAppearanceChange: appearance => { const result = progress.saveAppearance(appearance); if (!result.ok) notify(result); return result; } });
      if (home()?.animals?.sheep) scene.activate("close-view");
    } else scene = createTempleScene(environment());
    scene.resize(viewport); if (paused) scene.pause();
    if (!restore) saveLocation();
  }
  function enterScene(id) {
    if (sceneId !== "map" || placement.active) return;
    const player = scene.getSnapshot().player, entry = MAP_PLACES[id]?.entry;
    if (!entry) return;
    if (Math.hypot(player.x - entry.x, player.z - entry.z) > 3) {
      pendingDestination = id; scene.setPlayerTarget(entry); scene.focus({ ...entry, zoom: 0.95 });
      showToast(id === "pasture" ? "沿着草地走到羊圈门口…" : "正在走向寺院…");
    } else switchScene(id);
  }
  function goTo(id) {
    if (sceneId !== "map") switchScene("map");
    placement.active = false;
    if (id === "home") {
      const point = homePoint(state.home);
      if (!point) { showToast(state.home ? "原家园保留着，可免费搬到瑞丽" : "先在羊圈旁挑一片喜欢的空地吧"); return; }
      scene.focus({ ...point, zoom: 1.25 }); scene.setPlayerTarget({ x: point.x, z: point.z + 5 });
      return;
    }
    enterScene(id);
  }
  function startPlacement() {
    if (sceneId !== "map") switchScene("map");
    pendingDestination = null;
    scene.setPlayerTarget(scene.getSnapshot().player);
    placement.active = true; placement.point = homePoint(state.home) || { ...MAP_PLACES.homeSuggestion };
    Object.assign(placement, scene.checkPlacement(placement.point));
    scene.focus({ ...placement.point, zoom: viewport.width < 600 ? 0.85 : 1.2 });
    showToast("点空地移动选址框，绿色即可安家；不要求先通路");
  }
  function settle() {
    Object.assign(placement, scene.checkPlacement(placement.point));
    if (!placement.ok) { showToast(placement.reason); return; }
    const result = notify(progress.settle(placement.point));
    if (result.ok) {
      placement.active = false; scene.dispose(); scene = null; switchScene("map");
      modal = "home"; modalScroll = 0;
    }
  }
  function homeControls() {
    const h = state.home, time = Math.floor(now() / 1000);
    if (!h || (h.dam || "mangshi") !== "ruili") return [{ id: "place", label: h ? "搬到瑞丽 · 家当全带走" : "羊圈旁选址安家 · 600 安币" }];
    const controls = [];
    if (!h.hut) controls.push({ id: "act:hut", label: "搭建草棚 · 免费" });
    else {
      if (!h.field) controls.push({ id: "act:field", label: "开四畦菜地 · 免费" });
      else if (!h.beds.crop) controls.push({ id: "act:plant", label: "种下萝卜 · 72 安币" });
      else controls.push({ id: "act:harvest", label: time >= h.beds.readyAt ? "萝卜熟了 · 收进背篓" : "萝卜生长中 · " + (h.beds.readyAt - time) + " 秒", disabled: time < h.beds.readyAt });
      for (const [kind, label] of [["sheep", "小羊"], ["rabbit", "兔子"], ["chicken", "小鸡"]]) {
        if (!h.animals[kind]) controls.push({ id: "act:" + kind, label: "领养" + label + " · " + Daily.HOME.ANIMAL_PRICE[kind] + " 安币" });
      }
      controls.push({ id: "act:collect", label: "收好羊毛、鸡蛋与兔绒" });
      controls.push({ id: "act:sell", label: "摆摊卖出背篓 · 可得 " + Daily.basketValue(state) + " 安币" });
      if (h.house < 2) controls.push({ id: "act:bamboo", label: "升级竹楼 · 500 安币" });
    }
    controls.push({ id: "place", label: "换一处喜欢的地方 · 免费搬家" });
    return controls;
  }
  function modalControls() {
    if (modal === "welcome") return [{ id: "name", label: "给自己取名 · 开始安家" }];
    if (modal === "home") return homeControls();
    if (modal === "wardrobe") return scene.getControls().filter(c => !["close-view", "wide-view", "select", "close-panel"].includes(c.id)).map(c => ({ ...c, id: "scene:" + c.id }));
    const controls = [{ id: "name", label: "修改村民名字" }, { id: "home-menu", label: "我的家园 · 建房与种养" },
      { id: "act:signin", label: "今天来过 · 签到 +5" }];
    if (!state.trialSupplyClaimed) controls.push({ id: "act:supply", label: "领取一次试玩补给 · +3000 安币" });
    controls.push(...scene.getControls().map(c => ({ ...c, id: "scene:" + c.id })));
    controls.push({ id: "sound", label: audio.enabled ? "关闭声音" : "开启声音" });
    return controls;
  }
  async function activate(id) {
    if (inputBusy || disposed) return;
    if (id === "name") {
      const value = await requestText({ title: "给村民取个名字", value: world().name, maxLength: 12 });
      if (value !== null && value !== undefined && notify(progress.register(value)).ok) modal = null;
    } else if (id === "place") { modal = null; startPlacement(); }
    else if (id === "settle") settle();
    else if (id === "cancel-place") placement.active = false;
    else if (id === "pasture" || id === "temple" || id === "home") goTo(id);
    else if (id === "back") switchScene("map");
    else if (id === "home-menu") { modal = "home"; modalScroll = 0; }
    else if (id === "more") { modal = sceneId === "pasture" && scene.getSnapshot().selected ? "wardrobe" : "more"; modalScroll = 0; }
    else if (id === "close") modal = null;
    else if (id === "sound") { audio.toggle(); showToast(audio.enabled ? "声音已开启" : "声音已关闭"); }
    else if (id === "map-in") minimap.scale = clamp(minimap.scale * 1.3, 0.2, 6);
    else if (id === "map-out") minimap.scale = clamp(minimap.scale / 1.3, 0.2, 6);
    else if (id === "scroll-up") modalScroll = Math.max(0, modalScroll - 3);
    else if (id === "scroll-down") modalScroll += 3;
    else if (id.startsWith("act:")) notify(progress.action(id.slice(4)));
    else if (id.startsWith("scene:")) {
      await scene.activate(id.slice(6));
      if (sceneId === "temple" && ["sit", "pray"].includes(id.slice(6))) progress.action("meditate");
    }
  }
  function roundRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function text(value, x, y, size = 13, color = "#3c5545", align = "left") {
    ctx.font = `${size}px "PingFang SC","Microsoft YaHei",sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(String(value), x, y);
  }
  function button(control, x, y, width, height = 42) {
    const { id, label, disabled } = control;
    roundRect(x, y, width, height, 11, disabled ? "#e9e9df" : control.active ? "#597958" : "rgba(255,253,241,.97)", "#d5d9c5");
    text(label, x + width / 2, y + height / 2, Math.min(13, (width - 12) / Math.max(2, String(label).length)), disabled ? "#94988b" : control.active ? "#fffcef" : "#3c5545", "center");
    buttons.push({ ...control, x, y, width, height });
  }
  function drawMinimap() {
    if (sceneId !== "map") return;
    const m = minimap, p = scene.getSnapshot().player;
    if (m.x < 0) { m.x = viewport.width - m.width - 12; m.y = (viewport.safeTop || 0) + 76; }
    m.x = clamp(m.x, 4, viewport.width - m.width - 4); m.y = clamp(m.y, (viewport.safeTop || 0) + 64, viewport.height - m.height - 130);
    roundRect(m.x, m.y, m.width, m.height, 12, "rgba(250,251,233,.94)", "#c8d4ba");
    text("瑞丽 · 拖动小地图", m.x + 9, m.y + 14, 10);
    const center = { x: m.x + m.width / 2, y: m.y + 28 + (m.height - 28) / 2 };
    ctx.save(); ctx.beginPath(); ctx.rect(m.x + 4, m.y + 28, m.width - 8, m.height - 32); ctx.clip();
    const point = value => ({ x: center.x + (value.x - p.x) * m.scale, y: center.y + (value.z - p.z) * m.scale });
    ctx.strokeStyle = "#cfdbc1"; ctx.lineWidth = 1;
    for (let i = -300; i < 300; i += 10) {
      const a = point({ x: i, z: -205 }), b = point({ x: i, z: 205 }); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = point({ x: -250, z: i }), d = point({ x: 250, z: i }); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }
    for (const [place, label, color] of [[MAP_PLACES.pasture, "羊圈", "#82985b"], [MAP_PLACES.temple, "寺院", "#ad855c"], [homePoint(state.home), "家", "#b6755f"]]) {
      if (!place) continue; const q = point(place); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, Math.PI * 2); ctx.fill(); text(label, q.x + 6, q.y, 10);
    }
    ctx.fillStyle = "#467c83"; ctx.beginPath(); ctx.arc(center.x, center.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    text("N ↑", m.x + m.width - 31, m.y + 14, 10);
    button({ id: "map-out", label: "−" }, m.x + 4, m.y + m.height - 25, 26, 22);
    button({ id: "map-in", label: "+" }, m.x + 32, m.y + m.height - 25, 26, 22);
    text("↘", m.x + m.width - 10, m.y + m.height - 8, 14);
    buttons.push({ id: "mini-resize", x: m.x + m.width - 22, y: m.y + m.height - 22, width: 22, height: 22 });
  }
  function bottomControls() {
    if (placement.active) return [{ id: "settle", label: state.home ? "在此搬家 · 免费" : "在此安家 · 600" }, { id: "cancel-place", label: "取消选址" }];
    if (sceneId === "map") return [{ id: "pasture", label: "去羊圈" }, { id: "temple", label: "去寺院" },
      { id: state.home ? "home-menu" : "place", label: state.home ? "建房种养" : "选址安家" }, { id: "home", label: "我的家" }, { id: "more", label: "更多" }];
    const controls = scene.getControls().filter(c => !c.secondary);
    if (sceneId === "pasture") {
      const selected = scene.getSnapshot().selected;
      return [{ id: "back", label: "回到地图" }, ...controls.slice(0, 3).map(c => ({ ...c, id: "scene:" + c.id })),
        { id: "more", label: selected ? "小羊衣橱" : "更多" }, { id: "home-menu", label: "我的种养" }];
    }
    return [...controls.map(c => ({ ...c, id: "scene:" + c.id })), { id: "back", label: "回地图" }, { id: "more", label: "更多" }];
  }
  function renderUI() {
    const w = viewport.width, h = viewport.height, dpr = Math.min(viewport.pixelRatio || 1, 2), safeTop = viewport.safeTop || 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; buttons = [];
    roundRect(12, safeTop + 10, Math.min(w - 24, 290), 56, 13, "rgba(255,253,241,.94)", "#d5d9c5");
    const title = sceneId === "map" ? "安和里 · 瑞丽" : sceneId === "pasture" ? "绵绵牧场" : "瑞丽 · 寺院庭院";
    text(title + (world().name ? " · " + world().name : ""), 24, safeTop + 28, 15);
    text(`${state.coins} 安币  ·  本机试玩`, 24, safeTop + 50, 12, "#7a826a");
    drawMinimap();
    const controls = bottomControls(), cols = Math.min(controls.length, sceneId === "temple" ? 5 : w < 500 ? 3 : 6);
    const rows = Math.ceil(controls.length / cols), bw = Math.min(150, (w - 24 - (cols - 1) * 6) / cols), total = cols * bw + (cols - 1) * 6;
    const bottom = h - (viewport.safeBottom || 0) - 12, top = bottom - rows * 44 - (rows - 1) * 5;
    controls.forEach((c, i) => button(c, (w - total) / 2 + (i % cols) * (bw + 6), top + Math.floor(i / cols) * 49, bw, 44));
    let hint = sceneId === "map" ? placement.active ? placement.ok ? "绿色空地可安家 · 点击其他空地可换位置" : placement.reason : "点地面行走 · 拖动看地图 · 双指缩放" : sceneId === "pasture" ? scene.getSnapshot().label : "左侧拖动行走 · 右侧环视 · 动作随时停下";
    const selected = sceneId === "pasture" ? scene.getSnapshot().selected : null;
    if (selected) hint = selected.name + " · " + (selected.story || "每一只小羊都有自己的小故事");
    if (toast && now() < toastUntil) hint = toast;
    const hintY = top - 22, clipped = String(hint || "").slice(0, Math.floor((w - 38) / 11));
    roundRect(12, hintY - 13, w - 24, 26, 10, "rgba(250,251,234,.92)"); text(clipped, w / 2, hintY, 11, "#556347", "center");
    if (!modal) return;
    ctx.fillStyle = "rgba(30,46,34,.3)"; ctx.fillRect(0, 0, w, h);
    buttons = [];
    const mw = Math.min(420, w - 28), mx = (w - mw) / 2, mt = Math.max(safeTop + 24, h * 0.14), mh = Math.min(h - mt - 24, 550);
    roundRect(mx, mt, mw, mh, 20, "#faf9ed", "#cbd6bd");
    const modalTitle = modal === "welcome" ? "在安和里，慢慢安家" : modal === "home" ? "家门口的日子" : modal === "wardrobe" ? "小羊的衣橱" : "随心做一点事";
    text(modalTitle, mx + 20, mt + 30, 19);
    text(modal === "welcome" ? "1000 安币已备好，羊圈旁有一片空地。" : modal === "home" ? "房子、菜地与小动物，都会留在这里。" : "免费试玩进度保存在当前设备。", mx + 20, mt + 60, Math.min(12, (mw - 40) / 26), "#7b856c");
    if (modal !== "welcome") button({ id: "close", label: "×" }, mx + mw - 49, mt + 12, 34, 34);
    const available = Math.max(1, Math.floor((mh - 145) / 47)), modalItems = modalControls();
    modalScroll = clamp(modalScroll, 0, Math.max(0, modalItems.length - available));
    modalItems.slice(modalScroll, modalScroll + available).forEach((c, i) => button(c, mx + 16, mt + 88 + i * 47, mw - 32, 41));
    if (modalItems.length > available) {
      button({ id: "scroll-up", label: "上一页", disabled: modalScroll === 0 }, mx + 16, mt + mh - 46, (mw - 38) / 2, 32);
      button({ id: "scroll-down", label: "下一页", disabled: modalScroll + available >= modalItems.length }, mx + mw / 2 + 3, mt + mh - 46, (mw - 38) / 2, 32);
    }
  }
  function hit(point) { return [...buttons].reverse().find(b => point.x >= b.x && point.x <= b.x + b.width && point.y >= b.y && point.y <= b.y + b.height); }
  function input(event) {
    if (paused || disposed || inputBusy) return;
    if (event.type === "cancel") { uiTouch = null; scene.input(event); return; }
    const point = event.changedTouches?.[0] || event.touches?.[0];
    if (event.type === "wheel") { scene.input(event); return; }
    if (event.type === "start" && point) {
      const control = hit(point), m = minimap;
      if (control || modal || (sceneId === "map" && point.x >= m.x && point.x <= m.x + m.width && point.y >= m.y && point.y <= m.y + m.height)) {
        scene.input({ type: "cancel", touches: [], changedTouches: [] });
        uiTouch = { id: point.id, control, x: point.x, y: point.y, startX: point.x, startY: point.y, moved: false,
          map: !control && !modal && sceneId === "map", resize: control?.id === "mini-resize", original: { ...m } }; return;
      }
    }
    if (uiTouch) {
      const p = event.changedTouches?.find(p => p.id === uiTouch.id) || (event.type === "move" ? event.touches?.find(p => p.id === uiTouch.id) : null);
      if (!p) return;
      const dx = p.x - uiTouch.startX, dy = p.y - uiTouch.startY;
      if (Math.hypot(dx, dy) > 7) uiTouch.moved = true;
      if (event.type === "move") {
        if (uiTouch.resize) { minimap.width = clamp(uiTouch.original.width + dx, 100, Math.min(280, viewport.width - 16)); minimap.height = clamp(uiTouch.original.height + dy, 90, 220); }
        else if (uiTouch.map) { minimap.x = uiTouch.original.x + dx; minimap.y = uiTouch.original.y + dy; }
      } else if (event.type === "end") {
        const interaction = uiTouch; uiTouch = null;
        if (!interaction.moved && !interaction.control?.disabled && interaction.control && interaction.control.id !== "mini-resize") void activate(interaction.control.id);
        else if (!interaction.moved && interaction.map) {
          const m = minimap, player = scene.getSnapshot().player;
          scene.focus({ x: player.x + (p.x - m.x - m.width / 2) / m.scale, z: player.z + (p.y - m.y - 28 - (m.height - 28) / 2) / m.scale, zoom: 1 });
        }
      }
      return;
    }
    if (!modal) scene.input(event);
  }
  const unsubscribe = context.input.subscribe(input);
  switchScene(world().scene || "map", { restore: true });
  if (!world().name && !progress.error) modal = "welcome";
  function pause() { paused = true; uiTouch = null; saveLocation(); scene.pause(); audio.pause(); }
  function resume() { paused = false; scene.resume(); audio.resume(); }
  return {
    update(dt) {
      if (disposed || paused || inputBusy) return;
      elapsed += dt; saveTimer += dt; if (!modal) scene.update(dt);
      if (sceneId === "map" && pendingDestination) {
        const p = scene.getSnapshot().player, entry = MAP_PLACES[pendingDestination].entry;
        if (Math.hypot(p.x - entry.x, p.z - entry.z) <= 1.5) switchScene(pendingDestination);
      }
      if (saveTimer >= 3) { saveTimer = 0; saveLocation(); }
    },
    render() { if (!disposed) { scene.render(); renderUI(); } },
    resize(value) { viewport = value; uiTouch = null; scene.input({ type: "cancel", touches: [], changedTouches: [] }); scene.resize(value); },
    pause, resume,
    dispose() { if (disposed) return; pause(); disposed = true; unsubscribe(); scene.dispose(); audio.dispose(); },
    getSnapshot() { return { scene: sceneId, progress: copy(state), detail: scene.getSnapshot(), placement: copy(placement), modal, minimap: { ...minimap }, buttons: buttons.map(b => ({ ...b })) }; },
    activate, input,
  };
}
