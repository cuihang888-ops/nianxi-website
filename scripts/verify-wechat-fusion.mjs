import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

// This runs the exact generated WeChat bundle, with native Canvas drawing and
// a small wx platform shim. It does not replace official simulator/device QA.
const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const output = path.join(root, 'reports/wechat-fusion');
await mkdir(output, { recursive: true });
if (process.platform === 'win32') assert.match(await realpath(output), /^D:/i);
const profile = await mkdtemp(path.join(output, 'browser-'));
const bundlePath = process.env.ANHELI_FUSION_BUNDLE ? path.resolve(process.env.ANHELI_FUSION_BUNDLE) : path.join(root, 'dist/wechat/game.js');
if (process.platform === 'win32') assert.match(await realpath(bundlePath), /^D:/i);
const bundle = await readFile(bundlePath, 'utf8');
const harness = path.join(output, 'harness.html');
await writeFile(harness, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WeChat fusion bundle acceptance</title><style>html,body{margin:0;overflow:hidden;background:#dce7c8}canvas#game{display:block;position:fixed;inset:0;width:100vw;height:100vh;touch-action:none}</style>');
const results = { startedAt: new Date().toISOString(), target: path.relative(root, bundlePath), checks: [], screenshots: [], errors: [] };
const context = await chromium.launchPersistentContext(profile, {
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true, viewport: { width: 390, height: 844 }, hasTouch: true,
  locale: 'zh-CN', timezoneId: 'Asia/Shanghai', downloadsPath: output,
  args: ['--disable-background-timer-throttling'],
});
const page = context.pages()[0];
page.setDefaultTimeout(12_000);
page.on('pageerror', error => results.errors.push({ type: 'pageerror', message: error.message }));
page.on('console', message => { if (message.type() === 'error') results.errors.push({ type: 'console', message: message.text() }); });

await page.addInitScript(() => {
  const dom = document, events = new Map(), canvases = [], dialogs = [];
  const names = ['TouchStart','TouchMove','TouchEnd','TouchCancel','WindowResize','Show','Hide','Error','KeyboardConfirm','KeyboardComplete','KeyboardInput'];
  const fire = (name, value = {}) => [...(events.get(name) || [])].forEach(callback => callback(value));
  const info = () => ({ windowWidth: innerWidth, windowHeight: innerHeight, screenWidth: innerWidth, screenHeight: innerHeight,
    pixelRatio: 1, platform: 'ios', system: 'iOS 18', brand: 'iPhone', model: 'Canvas acceptance', SDKVersion: '3.18.0',
    screenTop: 0, statusBarHeight: 24, safeArea: { left: 0, right: innerWidth, top: 24, bottom: innerHeight - 12, width: innerWidth, height: innerHeight - 36 } });
  const platform = {
    __test: true,
    createCanvas() {
      const cv = dom.createElement('canvas'); cv.width = innerWidth; cv.height = innerHeight;
      cv.requestAnimationFrame = callback => requestAnimationFrame(callback);
      cv.cancelAnimationFrame = id => cancelAnimationFrame(id);
      canvases.push(cv);
      if (canvases.length === 1) {
        cv.id = 'game'; dom.body.append(cv); const points = new Map();
        const point = event => ({ identifier: event.pointerId, clientX: event.clientX, clientY: event.clientY, pageX: event.clientX, pageY: event.clientY });
        cv.addEventListener('pointerdown', event => { event.preventDefault(); cv.setPointerCapture(event.pointerId); const p = point(event); points.set(event.pointerId, p); fire('TouchStart', { touches: [...points.values()], changedTouches: [p], timeStamp: event.timeStamp }); });
        cv.addEventListener('pointermove', event => { if (!points.has(event.pointerId)) return; const p = point(event); points.set(event.pointerId, p); fire('TouchMove', { touches: [...points.values()], changedTouches: [p], timeStamp: event.timeStamp }); });
        for (const [eventName, wxName] of [['pointerup','TouchEnd'],['pointercancel','TouchCancel']]) cv.addEventListener(eventName, event => { const p = point(event); points.delete(event.pointerId); fire(wxName, { touches: [...points.values()], changedTouches: [p], timeStamp: event.timeStamp }); });
      }
      return cv;
    },
    createOffscreenCanvas({ width = 1, height = 1 } = {}) { const cv = dom.createElement('canvas'); cv.width = width; cv.height = height; return cv; },
    createImage() { return new Image(); },
    getWindowInfo: info, getSystemInfoSync: info,
    getMenuButtonBoundingClientRect: () => ({ left: innerWidth - 93, right: innerWidth - 7, top: 26, bottom: 58, width: 86, height: 32 }),
    getAccountInfoSync: () => ({ miniProgram: { appId: 'wx24c1d8b3a00f962e', envVersion: 'develop', version: '' } }),
    getStorageSync(key) { const raw = localStorage.getItem(key); if (raw === null) return ''; try { return JSON.parse(raw); } catch { return raw; } },
    setStorageSync(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
    removeStorageSync(key) { localStorage.removeItem(key); },
    getStorageInfoSync() { return { keys: Object.keys(localStorage), currentSize: 1, limitSize: 10240 }; },
    showModal(options) { dialogs.push({ type: 'modal', title: options.title, content: options.content }); if (String(options.title).includes('暂时未能运行')) { window.__wxHarness.runtimeErrors.push(options.content); return; } queueMicrotask(() => options.success?.({ confirm: true, cancel: false, content: options.editable ? window.__wxHarness.nextInput : options.content })); },
    showActionSheet(options) { dialogs.push({ type: 'actionSheet', items: options.itemList }); queueMicrotask(() => options.success?.({ tapIndex: window.__wxHarness.nextChoice })); },
    showKeyboard(options = {}) { queueMicrotask(() => fire('KeyboardConfirm', { value: window.__wxHarness.nextInput || options.defaultValue || '' })); options.success?.({}); },
    hideKeyboard(options = {}) { options.success?.({}); },
    showToast(options) { dialogs.push({ type: 'toast', title: options.title }); options.success?.({}); },
    setKeepScreenOn(options = {}) { options.success?.({}); }, vibrateShort(options = {}) { options.success?.({}); },
    onMemoryWarning() {}, offMemoryWarning() {},
    createWebAudioContext() { const Audio = window.AudioContext || window.webkitAudioContext; return new Audio(); },
    request() { throw new Error('Network access is outside this single-player bundle acceptance'); },
  };
  for (const name of names) {
    events.set(name, new Set());
    platform['on' + name] = callback => events.get(name).add(callback);
    platform['off' + name] = callback => events.get(name).delete(callback);
  }
  window.wx = platform;
  window.__wxHarness = { canvases, dialogs, runtimeErrors: [], nextInput: '瑞丽第一家', nextChoice: 0, fire,
    api() { return platform.__fusion || window.__fusion || window.Fusion || window.GameGlobal?.__fusion; } };
  addEventListener('resize', () => fire('WindowResize', { size: info() }));
});

const snapshot = () => page.evaluate(() => { const api = __wxHarness.api(); return api.getSnapshot ? api.getSnapshot() : api.snapshot?.() || api.getState?.(); });
const currentState = async () => { const value = await snapshot(); return value.state || value; };
const controls = () => page.evaluate(() => __wxHarness.api().ui.getHitRects());
const check = label => { results.checks.push(label); console.log('PASS ' + label); };

async function boot(reload = false) {
  if (reload) await page.reload(); else await page.goto(pathToFileURL(harness).href);
  await page.evaluate(code => { new Function('wx','window','document',code + '\n//# sourceURL=game.js')(wx, undefined, undefined); }, bundle);
  await page.waitForFunction(() => !!__wxHarness.api()?.ui?.getHitRects);
  await page.waitForTimeout(350);
  assert.deepEqual(await page.evaluate(() => __wxHarness.runtimeErrors), [], 'bundle starts without host runtime error');
}

async function tap(id) {
  await page.waitForFunction(value => __wxHarness.api()?.ui?.getHitRects?.().some(r => r.id === value && r.enabled !== false), id);
  const rect = (await controls()).find(r => r.id === id);
  assert.ok(rect && rect.w > 2 && rect.h > 2, `${id} is tappable`);
  assert.ok(rect.x >= -1 && rect.y >= -1 && rect.x + rect.w <= page.viewportSize().width + 1 && rect.y + rect.h <= page.viewportSize().height + 1, `${id} fits screen`);
  await page.touchscreen.tap(rect.x + rect.w / 2, rect.y + rect.h / 2);
  await page.waitForTimeout(120);
}

async function visual(label, { player = true } = {}) {
  await page.waitForTimeout(180);
  const stats = await page.evaluate(() => {
    const cv = __wxHarness.canvases[0], small = document.createElement('canvas'); small.width = 100; small.height = 80;
    const c = small.getContext('2d', { willReadFrequently: true });
    c.drawImage(cv, cv.width * .04, cv.height * .2, cv.width * .92, cv.height * .48, 0, 0, 100, 80);
    const rgba = c.getImageData(0, 0, 100, 80).data, colors = new Set(); let opaque = 0, bright = 0;
    for (let i = 0; i < rgba.length; i += 4) { if (rgba[i + 3] > 240) opaque++; if (rgba[i] + rgba[i + 1] + rgba[i + 2] > 45) bright++; colors.add([rgba[i] >> 3, rgba[i + 1] >> 3, rgba[i + 2] >> 3].join(',')); }
    return { width: cv.width, height: cv.height, colors: colors.size, opaque, bright, badRects: __wxHarness.api().ui.getHitRects().filter(r => r.x < -.5 || r.y < -.5 || r.x + r.w > innerWidth + .5 || r.y + r.h > innerHeight + .5) };
  });
  assert.ok(stats.colors > 12 && stats.opaque > 7600 && stats.bright > 6000, `${label} world is not black/blank`);
  assert.deepEqual(stats.badRects, [], `${label} controls do not overflow`);
  if (player) {
    const value = await snapshot(), p = value.player;
    assert.ok(p && Number.isFinite(p.x) && Number.isFinite(p.z), `${label} player world coordinates remain finite`);
    if (p.screen) { assert.ok(p.screen.x > 0 && p.screen.x < page.viewportSize().width && p.screen.y > 90 && p.screen.y < page.viewportSize().height - 40, `${label} player remains in view`); }
  }
  const filename = path.join(output, label + '.png'); await page.screenshot({ path: filename }); results.screenshots.push({ label, filename, stats });
}

try {
  await boot();
  assert.equal((await currentState()).coins, 1000);
  await visual('390-welcome', { player: false });
  await tap('name'); assert.equal((await currentState()).name, '瑞丽第一家');
  await tap('dock-land'); await tap('landRecommend'); await tap('landConfirm');
  assert.equal((await currentState()).coins, 400); assert.ok((await currentState()).home);
  if (!(await controls()).some(r => r.id === 'action-hut')) await tap('dock-farm');
  for (const id of ['hut','field','plant','sheep']) await tap('action-' + id);
  const farm = await currentState(); assert.equal(farm.coins, 68); assert.equal(farm.home.animals, 1); assert.equal(farm.home.crop, 'carrot');
  check('真实触摸取名、安家、搭屋、种菜和领羊，1000→68 安币');
  await visual('390-farm');
  await tap('house-open'); await tap('house-next'); await tap('house-dai_stilt'); await tap('tier-2'); await visual('390-house-selection'); await tap('house-save');
  assert.equal((await currentState()).houseAppearance.styleId, 'dai_stilt'); assert.equal((await currentState()).houseAppearance.tier, 2); assert.equal((await currentState()).coins, 68);
  check('房型精式免费保存，不改变经济资产');
  if ((await controls()).some(r => r.id === 'close')) await tap('close');
  await tap('hud-avatar'); await tap('avatar-preset'); await visual('390-avatar-selection'); await tap('avatar-save');
  const appearance = (await currentState()).avatarAppearance; assert.ok(appearance && Object.keys(appearance).length === 17); assert.equal((await currentState()).coins, 68);
  check('人物外观在 Canvas 内免费选择并事务保存');
  await tap('hud-home'); await visual('390-home');
  const beforeMove = await snapshot();
  await page.touchscreen.tap(page.viewportSize().width * .67, page.viewportSize().height * .51); await page.waitForTimeout(1000);
  const afterMove = await snapshot();
  assert.ok(Math.hypot(afterMove.player.x - beforeMove.player.x, afterMove.player.z - beforeMove.player.z) > .1, 'real ground tap moves avatar');
  await visual('390-walking'); check('点地移动后人物位置有限且仍在镜头内');
  const world = await snapshot();
  assert.equal(world.map.bounds.width, 6700); assert.equal(world.map.bounds.height, 2700);
  assert.equal(world.map.places, 25); assert.ok(world.map.bridges >= 2);
  assert.ok(world.map.scenery.flora > 1000, 'the delivered species layer is populated');
  await tap('view-overview');
  assert.equal((await snapshot()).view, 'overview');
  await visual('390-full-map');
  const mini = (await snapshot()).map.minimap;
  await page.touchscreen.tap(mini.x + mini.w / 2, mini.y + 10);
  assert.equal((await snapshot()).map.minimap.local, false, 'minimap title switches to full region');
  await page.touchscreen.tap(mini.x + mini.w / 2, mini.y + 10);
  assert.equal((await snapshot()).map.minimap.local, true, 'nearby map can be restored');
  await tap('view-overview');
  assert.equal((await snapshot()).view, 'follow');
  assert.deepEqual((await currentState()).home, world.state.home, 'full map never replaces the live homestead');
  check('Muse 全图、植被与桥梁已装配，小地图附近/全域可切换，返回仍保留家园');
  await tap('hud-temple');
  if (!(await controls()).some(r => r.id === 'temple-pray')) {
    const entry = (await controls()).find(r => /enter|入寺|进寺/i.test(r.id + ' ' + r.label));
    assert.ok(entry, 'temple entry is available near entrance'); await tap(entry.id);
  }
  for (const id of ['temple-pray','temple-bow','temple-fish','temple-beads','temple-sit','temple-knot']) await tap(id);
  await visual('390-temple'); assert.equal((await currentState()).temple.knots, 1); await tap('temple-exit');
  check('寺院动作、木鱼、念珠、静坐和本机红结，退出仍有角色');
  const saved = await currentState(); await boot(true);
  const loaded = await currentState();
  assert.equal(loaded.name, saved.name); assert.equal(loaded.coins, saved.coins); assert.deepEqual(loaded.home, saved.home); assert.deepEqual(loaded.houseAppearance, saved.houseAppearance); assert.deepEqual(loaded.avatarAppearance, saved.avatarAppearance); assert.equal(loaded.temple.knots, 1);
  check('关闭重载保留家园、余额、生产时钟和两类外观');
  for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size); await visual(size.width + '-world');
    await tap('hud-avatar'); await visual(size.width + '-avatar'); await tap('close');
    await tap('dock-farm'); await visual(size.width + '-farm'); await tap('house-open'); await visual(size.width + '-house'); await tap('close');
    await tap('hud-temple');
    if (!(await controls()).some(r => r.id === 'temple-exit')) { const r = (await controls()).find(r => /enter|入寺|进寺/i.test(r.id + ' ' + r.label)); if (r) await tap(r.id); }
    await visual(size.width + '-temple'); if ((await controls()).some(r => r.id === 'temple-exit')) await tap('temple-exit');
  }
  check('320 竖屏与 844 横屏 Canvas 人物、菜单、房型和寺院均非空且无热区溢出');
  assert.deepEqual(await page.evaluate(() => __wxHarness.runtimeErrors), []);
  assert.deepEqual(results.errors, []);
  results.ok = true;
} catch (error) {
  results.ok = false; results.failure = error.stack;
  try { results.lastSnapshot = await snapshot(); results.lastControls = await controls(); } catch {}
  try { results.runtimeErrors = await page.evaluate(() => __wxHarness.runtimeErrors); results.dialogs = await page.evaluate(() => __wxHarness.dialogs); await page.screenshot({ path: path.join(output, 'failure.png') }); } catch {}
  throw error;
} finally {
  await writeFile(path.join(output, 'result.json'), JSON.stringify(results, null, 2) + '\n');
  await context.close();
}
