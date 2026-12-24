const TITLE = '安和里 · 总佛寺庭院样板';
const finite = Number.isFinite;
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const safe = (callback, fallback) => { try { return callback(); } catch { return fallback; } };

/** Connect the Muse courtyard to the independent fusion demo, without changing its drawing style. */
export function installFusionTemple(G, progress, onChange = () => {}) {
  if (!G?.temple || !progress || typeof progress.saveTemple !== 'function') throw new TypeError('Temple scene and progress are required');
  const doc = G.document;
  const original = Object.fromEntries(['enterTemple', 'exitTemple', 'updateTemple', 'drawTemple', 'syncTempleUI',
    'doPray', 'doBow', 'doFish', 'doBeads', 'doSit', 'initAudio', 'startAmbience', 'updatePlayer', 'updateSheep'].map(key => [key, G[key]]));
  let disposed = false, hidden = !!doc?.hidden, dirty = false, saveTimer = null, autoBow = false;
  let returnPoint = null, lastErrorAt = -Infinity;
  const listeners = [];
  const saved = progress.state?.temple || {};
  let knots = count(saved.knots);
  G.temple.bow = count(saved.bow); G.temple.beads = count(saved.beads); G.temple.fishCount = count(saved.fishCount);
  G.FUSION_TEMPLE = Object.freeze({ x: -50, z: -65 });
  const el = id => doc?.getElementById(id);
  const time = () => G.performance?.now?.() ?? Date.now();
  const toast = message => G.toast?.(message);
  const notify = () => safe(() => onChange(), undefined);
  const counters = () => ({ bow: count(G.temple.bow), beads: count(G.temple.beads), fishCount: count(G.temple.fishCount), knots });
  const changed = (a, b) => ['bow', 'beads', 'fishCount', 'knots'].some(key => a[key] !== b[key]);
  let committed = { ...counters() };

  Object.defineProperties(G.temple, {
    x: { configurable: true, get() { return this.tx; }, set(value) { this.tx = value; } },
    z: { configurable: true, get() { return this.tz; }, set(value) { this.tz = value; } },
  });

  function clearTimer() {
    if (saveTimer !== null) { G.clearTimeout(saveTimer); saveTimer = null; }
  }
  function showSaveError(result) {
    if (time() - lastErrorAt < 3000) return;
    lastErrorAt = time(); toast(result?.error?.message || '这次寺院记录没有保存，请稍后重试');
  }
  function flush() {
    clearTimer();
    const next = counters();
    if (!dirty && !changed(next, committed)) return { ok: true };
    let result;
    try { result = progress.saveTemple(next); } catch { result = { ok: false }; }
    if (result?.ok) { committed = { ...next }; dirty = false; notify(); }
    else { dirty = true; showSaveError(result); }
    return result || { ok: false };
  }
  function scheduleSave() {
    dirty = true;
    if (saveTimer !== null || hidden || disposed) return;
    saveTimer = G.setTimeout(() => { saveTimer = null; flush(); }, 800);
  }
  function resetPointer() {
    G.keys = {};
    if (G.ptr) Object.assign(G.ptr, { down: false, moved: false, panning: false, downSheep: null });
    if (G.dragSheep) G.dragSheep.lift = 0;
    G.dragSheep = null;
  }
  function clearPose({ sit = false } = {}) {
    G.temple.prayAnim = 0; G.temple.bowAnim = 0; G.temple.fishAnim = 0;
    if (sit) G.temple.sitting = false;
  }
  function stopAutomatic() {
    autoBow = false; G.temple.autoFish = false;
    const fish = el('autoFishBtn');
    if (fish) { fish.classList.remove('on'); fish.textContent = '连敲 · 开'; }
    syncUI();
  }
  function syncUI() {
    original.syncTempleUI?.();
    const cycle = value => value === 0 ? 0 : (value - 1) % 108 + 1;
    if (el('bowCnt')) el('bowCnt').textContent = cycle(count(G.temple.bow)) + ' / 108';
    if (el('beadCnt')) el('beadCnt').textContent = cycle(count(G.temple.beads)) + ' / 108';
    const auto = el('fusionAutoBow');
    if (auto) { auto.textContent = autoBow ? '停止礼拜' : '自动礼拜'; auto.classList.toggle('on', autoBow); auto.setAttribute('aria-pressed', String(autoBow)); }
    if (el('fusionKnot')) el('fusionKnot').textContent = '挂红结 · ' + knots;
  }
  G.syncTempleUI = syncUI;

  function actionAllowed() { return !disposed && !hidden && G.mode === 'temple'; }
  G.doPray = function () {
    if (!actionAllowed()) return;
    stopAutomatic(); clearPose(); G.temple.mtx = null; G.temple.mtz = null;
    original.doPray?.(); syncUI();
  };
  G.doBow = function () {
    if (!actionAllowed() || G.temple.bowAnim > 0) return;
    G.temple.autoFish = false; clearPose({ sit: true }); G.temple.mtx = null; G.temple.mtz = null;
    original.doBow?.(); syncUI(); scheduleSave();
  };
  G.doFish = function () {
    if (!actionAllowed()) return;
    autoBow = false; G.temple.bowAnim = 0; G.temple.prayAnim = 0;
    original.doFish?.(); syncUI(); scheduleSave();
  };
  G.doBeads = function () {
    if (!actionAllowed()) return;
    stopAutomatic(); clearPose(); original.doBeads?.(); syncUI(); scheduleSave();
  };
  G.doSit = function () {
    if (!actionAllowed()) return;
    stopAutomatic(); clearPose(); G.temple.mtx = null; G.temple.mtz = null;
    original.doSit?.(); syncUI();
  };

  G.enterTemple = function () {
    if (disposed || hidden || G.mode === 'temple') return;
    returnPoint = {
      x: G.player.x, z: G.player.z, heading: G.player.heading, headingTarget: G.player.headingTarget,
      yaw: G.yaw, yawT: G.yawT,
    };
    resetPointer(); clearPose({ sit: true }); stopAutomatic();
    original.enterTemple?.();
    G.zoneName = TITLE;
    if (el('zone')) el('zone').textContent = TITLE;
    if (el('hint')) el('hint').textContent = '庭院设计样板 · 自主静坐、礼拜、木鱼与本机红结';
    toast('总佛寺庭院样板 · 在这里慢慢待一会儿');
    syncUI(); notify();
  };
  G.exitTemple = function () {
    if (disposed || G.mode !== 'temple') return;
    flush(); resetPointer(); stopAutomatic(); clearPose({ sit: true });
    original.exitTemple?.();
    if (returnPoint && finite(returnPoint.x) && finite(returnPoint.z)) {
      for (const key of ['x', 'z', 'heading', 'headingTarget']) if (finite(returnPoint[key])) G.player[key] = returnPoint[key];
      if (finite(returnPoint.yaw)) G.yaw = returnPoint.yaw;
      if (finite(returnPoint.yawT)) G.yawT = returnPoint.yawT;
      G.clearTarget?.();
      if (G.cam) { G.cam.x = G.player.x; G.cam.z = G.player.z; G.cam.follow = true; }
    }
    returnPoint = null;
    G.updateZone?.(); notify();
  };

  G.updateTemple = function (dt) {
    if (disposed || hidden) return;
    const t = G.temple;
    if (!finite(t.tx) || !finite(t.tz)) { t.tx = 0; t.tz = 7.2; t.mtx = null; t.mtz = null; }
    const targetMoving = finite(t.mtx) && finite(t.mtz) && Math.hypot(t.mtx - t.tx, t.mtz - t.tz) > .25;
    const keys = G.keys || {}, keyMoving = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].some(key => keys[key]);
    if (targetMoving || keyMoving) { clearPose({ sit: true }); stopAutomatic(); }
    const before = counters();
    original.updateTemple?.(Math.max(0, Math.min(.05, finite(dt) ? dt : 0)));
    if (autoBow && t.bowAnim <= 0) G.doBow();
    if (changed(before, counters())) { syncUI(); scheduleSave(); }
  };

  function knot() {
    if (!actionAllowed()) return;
    if (knots >= 9999) { toast('红结已经挂满了，心愿会好好留在这里'); return; }
    const next = { ...counters(), knots: knots + 1 };
    let result;
    try { result = progress.saveTemple(next); } catch { result = { ok: false }; }
    if (!result?.ok) { showSaveError(result); return; }
    knots = next.knots; committed = { ...next }; dirty = false; clearTimer(); syncUI(); notify();
    toast('红结挂好了 · 保存在这台设备，随时可以回来看看');
  }
  function addButton(id, label, callback) {
    if (!doc || !el('templeBar') || el(id)) return;
    const button = doc.createElement('button'); button.type = 'button'; button.id = id; button.className = 'act'; button.textContent = label;
    button.addEventListener('click', callback); el('templeBar').appendChild(button);
    listeners.push(() => { button.removeEventListener('click', callback); button.remove(); });
  }
  addButton('fusionAutoBow', '自动礼拜', () => {
    if (!actionAllowed()) return;
    G.temple.autoFish = false; G.temple.mtx = null; G.temple.mtz = null; clearPose({ sit: true });
    autoBow = !autoBow; if (autoBow) G.doBow(); syncUI();
  });
  addButton('fusionKnot', '挂红结 · ' + knots, knot);

  function drawKnotTree(ctx, width, height) {
    const scale = Math.max(.65, Math.min(1, width / 500)), x = width - 53 * scale, y = Math.min(height * .24, 168);
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.strokeStyle = '#806d53'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 64); ctx.quadraticCurveTo(-6, 20, 0, -30); ctx.moveTo(-1, 7); ctx.lineTo(-27, -5); ctx.moveTo(0, -11); ctx.lineTo(25, -28); ctx.stroke();
    ctx.fillStyle = 'rgba(90,117,80,.93)';
    for (const [cx, cy, rx, ry] of [[-24, -20, 23, 18], [0, -39, 27, 22], [22, -19, 24, 20], [-1, -4, 31, 20]]) {
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < Math.min(knots, 12); i++) {
      const kx = -22 + i % 5 * 11, ky = -8 + Math.floor(i / 5) * 13;
      ctx.strokeStyle = '#d38869'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(kx, ky - 5); ctx.lineTo(kx, ky + 6); ctx.stroke();
      ctx.fillStyle = '#c14f43'; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + 4, ky + 5); ctx.lineTo(kx, ky + 10); ctx.lineTo(kx - 4, ky + 5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d75d4d'; ctx.beginPath(); ctx.moveTo(kx - 1, ky + 9); ctx.lineTo(kx - 2, ky + 18); ctx.moveTo(kx + 1, ky + 9); ctx.lineTo(kx + 3, ky + 19); ctx.stroke();
    }
    ctx.font = '11px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4e5c5';
    ctx.fillText('本机心愿树', 0, 81); ctx.fillText(knots + ' 个红结', 0, 96); ctx.restore();
  }
  G.drawTemple = function () {
    if (disposed) return;
    if (!finite(G.temple.tx) || !finite(G.temple.tz)) { G.temple.tx = 0; G.temple.tz = 7.2; }
    original.drawTemple?.();
    const ctx = G.ctx, view = G.view;
    if (!ctx || !view) return;
    const scale = finite(G.tScale) && G.tScale > 0 ? G.tScale : 10;
    const px = view.w / 2 + G.temple.tx * scale, py = view.h / 2 + 10 + (G.temple.tz + 1) * scale;
    const name = typeof progress.state?.name === 'string' && progress.state.name.trim() ? progress.state.name.trim().slice(0, 12) : '我';
    ctx.save(); ctx.font = '12px "Microsoft YaHei",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const textWidth = Math.max(24, ctx.measureText(name).width + 16);
    ctx.fillStyle = 'rgba(255,249,231,.9)'; ctx.fillRect(px - textWidth / 2, py - scale * 4.35 - 21, textWidth, 20);
    ctx.fillStyle = '#54603f'; ctx.fillText(name, px, py - scale * 4.35 - 11); ctx.restore();
    drawKnotTree(ctx, view.w, view.h);
  };

  G.initAudio = function (...args) {
    if (hidden || disposed) return;
    const result = original.initAudio?.apply(G, args);
    if (G.mode === 'temple' && !G.temple.ambience) original.startAmbience?.();
    return result;
  };
  G.startAmbience = function (...args) {
    if (hidden || disposed) return;
    return original.startAmbience?.apply(G, args);
  };
  for (const key of ['updatePlayer', 'updateSheep']) if (typeof original[key] === 'function') G[key] = function (...args) {
    if (hidden || disposed) return; return original[key].apply(G, args);
  };
  function hide() {
    hidden = true; resetPointer(); stopAutomatic(); G.temple.mtx = null; G.temple.mtz = null;
    G.clearTarget?.(); G.stopAmbience?.(); flush();
    if (G.actx) { if (G.master) G.master.gain.value = 0; safe(() => G.actx.suspend?.()?.catch?.(() => {}), undefined); }
  }
  function show() {
    hidden = false; resetPointer(); G.lastT = G.performance?.now?.() ?? Date.now();
    // Audio is resumed only by a later deliberate user interaction.
    if (G.master) G.master.gain.value = G.soundOn ? .9 : 0;
  }
  function visibility() { if (doc.hidden) hide(); else show(); }
  for (const [target, event, handler] of [[doc, 'visibilitychange', visibility], [G, 'pagehide', hide], [G, 'pageshow', show], [G, 'blur', resetPointer]]) {
    target?.addEventListener?.(event, handler); listeners.push(() => target?.removeEventListener?.(event, handler));
  }
  const autoFishClick = event => {
    if (event.target?.closest?.('[data-act="autofish"]')) { autoBow = false; G.temple.bowAnim = 0; syncUI(); }
  };
  el('templeBar')?.addEventListener('click', autoFishClick, true);
  listeners.push(() => el('templeBar')?.removeEventListener('click', autoFishClick, true));
  if (G.__game) Object.assign(G.__game, { enterTemple: () => G.enterTemple(), exitTemple: () => G.exitTemple(),
    doBow: () => G.doBow(), doPray: () => G.doPray(), doBeads: () => G.doBeads(), doSit: () => G.doSit(), knockFish: () => G.doFish(),
    hangKnot: knot });
  syncUI();
  return {
    enter: () => G.enterTemple(), exit: () => G.exitTemple(), flush,
    getSnapshot: () => ({ ...counters(), autoBow, hidden, returnPoint: returnPoint ? { ...returnPoint } : null, title: TITLE }),
    dispose() {
      if (disposed) return; flush(); G.stopAmbience?.(); disposed = true; clearTimer();
      for (const remove of listeners.splice(0)) remove();
      for (const [key, value] of Object.entries(original)) if (typeof value === 'function') G[key] = value;
    },
  };
}
