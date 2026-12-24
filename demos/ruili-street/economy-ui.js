/** UI adapter for the existing free preview economy. Rules stay in progress. */
export function createEconomyPanel({ root, progress, economy, onChange = () => {}, onLocateHome = () => {}, onChooseSpot = () => {}, initiallyExpanded }) {
  if (!root?.ownerDocument || !progress?.action || !progress?.settle || !economy?.HOME) throw new TypeError("Missing economy panel host.");
  const doc = root.ownerDocument, view = doc.defaultView, HOME = economy.HOME;
  let disposed = false, pending = false;
  let expanded = initiallyExpanded ?? !view?.matchMedia?.("(max-width: 640px)").matches;
  let message = "每次操作成功后自动保存到这台设备。", error = false;
  const style = doc.createElement("style");
  style.textContent = `
    .ruili-economy{position:fixed;z-index:30;left:14px;bottom:14px;width:310px;max-width:calc(100vw - 28px);color:#514536;font:12px/1.5 -apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;pointer-events:auto}
    .ruili-economy *{box-sizing:border-box}.ruili-economy button,.ruili-economy input{font:inherit}
    .ruili-economy button{cursor:pointer;border:1px solid #d6c8b2;border-radius:9px;background:#fffaf0;color:#5c4b37;padding:8px 9px;min-height:37px}
    .ruili-economy button:hover{background:#f2e7d3}.ruili-economy button:disabled{opacity:.5;cursor:default}
    .ruili-economy button:focus-visible,.ruili-economy input:focus-visible{outline:2px solid #b17d50;outline-offset:2px}
    .ruili-economy__head{display:flex!important;align-items:center;gap:9px;width:100%;text-align:left;background:rgba(255,250,239,.96)!important;border-radius:13px!important;box-shadow:0 5px 22px #46332220}
    .ruili-economy__title{font-weight:650;flex:1}.ruili-economy__coins{font-weight:700;color:#976329;font-variant-numeric:tabular-nums}.ruili-economy__chevron{font-size:10px;color:#95816b}
    .ruili-economy__body{margin-top:6px;background:rgba(255,251,242,.97);border:1px solid #d9cdb9;border-radius:13px;padding:12px;max-height:61vh;overflow:auto;overscroll-behavior:contain;box-shadow:0 7px 24px #4633221b}
    .ruili-economy__body[hidden]{display:none}.ruili-economy__intro{margin:0 0 9px;color:#84715a;font-size:11px}
    .ruili-economy__register{display:flex;gap:6px;margin-bottom:10px}.ruili-economy__register[hidden]{display:none}
    .ruili-economy input{width:0;flex:1;min-width:0;border:1px solid #d6c8b2;background:#fffdf7;border-radius:8px;color:#514536;padding:8px}
    .ruili-economy__name{font-weight:600;margin-bottom:7px}.ruili-economy__stats{padding:8px 9px;background:#f2eedf;border-radius:9px;margin:7px 0;color:#72624e;white-space:pre-line;font-variant-numeric:tabular-nums}
    .ruili-economy__section{font-size:11px;color:#948068;margin:11px 0 5px}.ruili-economy__grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ruili-economy__wide{grid-column:1/-1}
    .ruili-economy__help{font-size:10px;color:#94816a;margin:6px 0 0}.ruili-economy__status{font-size:11px;margin:10px 0 0;padding-top:8px;border-top:1px solid #e6ddce;white-space:pre-line}
    .ruili-economy__status[data-error="true"]{color:#a14537}.ruili-economy__save{font-size:10px;color:#94816a;margin-top:4px}
    @media(max-width:640px){.ruili-economy{left:10px;bottom:max(10px,env(safe-area-inset-bottom));width:calc(100vw - 144px);max-width:390px}.ruili-economy[data-expanded="true"]{width:calc(100vw - 20px)}.ruili-economy__body{max-height:51vh;padding:10px}.ruili-economy__head{min-height:44px!important}}
  `;
  (doc.head || root).append(style);
  const panel = doc.createElement("section");
  panel.className = "ruili-economy"; panel.setAttribute("aria-label", "安家与经营");
  const stop = event => event.stopPropagation();
  for (const type of ["pointerdown", "keydown", "keyup"]) panel.addEventListener(type, stop);
  function node(tag, className, text, parent = panel) {
    const el = doc.createElement(tag); if (className) el.className = className;
    if (text !== undefined) el.textContent = text; parent.append(el); return el;
  }
  const header = node("button", "ruili-economy__head"); header.type = "button";
  node("span", "ruili-economy__title", "安家与经营", header);
  const coins = node("span", "ruili-economy__coins", "", header), chevron = node("span", "ruili-economy__chevron", "", header);
  const body = node("div", "ruili-economy__body");
  node("p", "ruili-economy__intro", "免费试玩 · 安币仅用于游戏内经营", body);
  const nameLabel = node("div", "ruili-economy__name", "", body);
  const form = node("form", "ruili-economy__register", undefined, body);
  const nameInput = node("input", "", undefined, form);
  nameInput.type = "text"; nameInput.placeholder = "先给自己取个名字"; nameInput.autocomplete = "off";
  nameInput.setAttribute("aria-label", "玩家名字，1至12个字");
  const registerButton = node("button", "", "开始安家", form); registerButton.type = "submit";
  const stats = node("div", "ruili-economy__stats", "", body), buttons = [];
  const setMessage = (text, failed = false) => { message = String(text || ""); error = failed; };
  function result(value) {
    if (value?.ok === true) {
      setMessage(value.msg || "进度已保存。");
      try { onChange(value); } catch { setMessage("经营进度已保存，画面刷新遇到问题，请刷新页面查看。", true); }
    } else if (value?.ok === false) setMessage(value.error?.message || "这次操作没有完成，已有进度未改变。", true);
    refresh(); return value;
  }
  function perform(operation) {
    if (pending || disposed) return; pending = true;
    try {
      const value = operation();
      if (value?.then) {
        refresh();
        Promise.resolve(value).then(result, () => setMessage("这次操作没有完成，请稍后重试。", true))
          .finally(() => { pending = false; refresh(); });
        return;
      }
      result(value);
    } catch { setMessage("这次操作没有完成，请稍后重试。", true); }
    pending = false; refresh();
  }
  function section(title) { node("div", "ruili-economy__section", title, body); return node("div", "ruili-economy__grid", undefined, body); }
  function button(parent, label, operation, wide = false, isDisabled = () => false) {
    const el = node("button", wide ? "ruili-economy__wide" : "", label, parent); el.type = "button";
    el.addEventListener("click", () => perform(operation)); buttons.push({ el, isDisabled }); return el;
  }
  form.addEventListener("submit", event => { event.preventDefault(); perform(() => progress.register(nameInput.value)); });
  const homes = section("1 · 选址与房屋");
  button(homes, `羊圈旁安家 · ${HOME.CUSTOM_PLOT_PRICE}安币`, () => progress.settle({ x: -518, z: 48 }), true);
  button(homes, "地图上另选空地", () => { setMessage("请在地图上选择喜欢的空地；确认成功后才会扣除安币。"); return onChooseSpot(); });
  button(homes, "前往家园旁", () => {
    if (!progress.state.home) return { ok: false, error: { message: "先选一块空地安家吧。" } };
    onLocateHome(progress.state.home); setMessage("已回到家园旁。");
  });
  const hutButton = button(homes, "免费搭建房屋", () => progress.action("hut"));
  const fieldButton = button(homes, "免费开菜地", () => progress.action("field"));
  const upgradeButton = button(homes, `住宅升级 · ${HOME.BAMBOO_PRICE}安币`, () => progress.action("bamboo"), true);
  node("p", "ruili-economy__help", `首次安家${HOME.CUSTOM_PLOT_PRICE}安币；已有家园搬家免费，保留家当。`, body);
  const farm = section("2 · 种植与养殖");
  button(farm, `播种萝卜 · ${HOME.CARROT_SEED_PER_BED * HOME.BEDS}安币`, () => progress.action("plant"));
  button(farm, "收获萝卜", () => progress.action("harvest"));
  button(farm, `领养小羊 · ${HOME.ANIMAL_PRICE.sheep}安币`, () => progress.action("sheep"));
  button(farm, "收取羊毛", () => progress.action("collect"));
  node("p", "ruili-economy__help", `萝卜${HOME.CARROT_GROW_SEC}秒成熟；小羊每${HOME.PRODUCE_INTERVAL.sheep}秒产毛，最多积攒${HOME.PRODUCE_CAP}轮。`, body);
  const market = section("3 · 背篓与集市");
  const sellButton = button(market, "出售背篓收获", () => progress.action("sell"), true);
  node("p", "ruili-economy__help", `萝卜每根${HOME.CARROT_SELL}安币，羊毛每份${HOME.PRODUCE_SELL.wool}安币。`, body);
  const trial = section("试玩补给");
  const supplyButton = button(trial, `领取${economy.trialSupplyCoins}安币 · 免费一次`, () => progress.action("supply"), true, () => progress.state.supplyClaimed);
  const status = node("p", "ruili-economy__status", "", body);
  status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
  const saveLabel = node("div", "ruili-economy__save", "", body);
  function remaining(end) {
    const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000)); return seconds ? `${seconds}秒` : "可收获";
  }
  function refresh() {
    if (disposed) return;
    const state = progress.state, home = state.home;
    const blocked = Boolean(progress.error && ["SAVE_READ_FAILED", "SAVE_CORRUPT", "SAVE_UNSUPPORTED", "SAVE_TOO_LARGE", "SAVE_CONFLICT", "FUSION_MAP_MIGRATION_FAILED", "FUSION_MAP_HOME_BLOCKED", "FUSION_MAP_POSITION_BLOCKED", "FUSION_MAP_UNSUPPORTED_STATE", "FUSION_MAP_UNSUPPORTED_VERSION", "FUSION_MAP_INVALID_POSITION"].includes(progress.error.code));
    coins.textContent = `${state.coins.toLocaleString("zh-CN")} 安币`;
    panel.dataset.expanded=String(expanded);
    header.setAttribute("aria-expanded", String(expanded)); body.hidden = !expanded;
    chevron.textContent = expanded ? "收起 ▾" : "展开 ▴";
    form.hidden = Boolean(state.name); nameLabel.textContent = state.name ? `${state.name}的瑞丽生活` : "欢迎，先取名再安家";
    if (!home) stats.textContent = "家园：尚未选址\n羊圈旁已有一块预留空地，也可以在地图另选位置。";
    else {
      const value = home.basket.carrot * HOME.CARROT_SELL + home.basket.wool * HOME.PRODUCE_SELL.wool;
      const crop = home.crop ? `萝卜：${remaining(home.readyAt)}` : home.field ? "菜地：等待播种" : "菜地：尚未开垦";
      let wool = "羊毛：还没有小羊";
      if (home.animals) {
        const cycles = Math.min(HOME.PRODUCE_CAP, Math.max(0, Math.floor((Date.now() - home.produceAt) / (HOME.PRODUCE_INTERVAL.sheep * 1000))));
        wool = cycles ? `待收羊毛：${cycles * home.animals}份` : `下一轮羊毛：${remaining(home.produceAt + HOME.PRODUCE_INTERVAL.sheep * 1000)}`;
      }
      stats.textContent = `家园：(${Math.round(home.x)}, ${Math.round(home.z)}) · 小羊${home.animals}只\n${crop} · ${wool}\n背篓：萝卜${home.basket.carrot}根 / 羊毛${home.basket.wool}份 · 可售${value}安币`;
      sellButton.textContent = value ? `出售背篓收获 · +${value}安币` : "出售背篓收获";
    }
    hutButton.textContent = home?.hut ? "房屋已搭好" : "免费搭建房屋";
    fieldButton.textContent = home?.field ? "菜地已开好" : "免费开菜地";
    upgradeButton.textContent = home?.bamboo ? "住宅已升级" : `住宅升级 · ${HOME.BAMBOO_PRICE}安币`;
    supplyButton.textContent = state.supplyClaimed ? "免费试玩补给已领取" : `领取${economy.trialSupplyCoins}安币 · 免费一次`;
    status.textContent = progress.error?.message || message; status.dataset.error = String(Boolean(progress.error) || error);
    saveLabel.textContent = progress.error ? "保存遇到问题，原有进度已保留。" : pending ? "正在处理…" : progress.revision > 0 ? "本机存档已保存 · 刷新后可继续" : "首次成功操作后保存到本机";
    registerButton.disabled = pending || blocked;
    for (const item of buttons) item.el.disabled = pending || blocked || item.isDisabled();
  }
  header.addEventListener("click", () => { expanded = !expanded; refresh(); });
  root.append(panel);
  const interval = view?.setInterval(() => { if (expanded) refresh(); }, 1000);
  refresh();
  return { refresh, dispose() {
    if (disposed) return; disposed = true;
    if (interval !== undefined) view.clearInterval(interval);
    for (const type of ["pointerdown", "keydown", "keyup"]) panel.removeEventListener(type, stop);
    panel.remove(); style.remove();
  } };
}
