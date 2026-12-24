import assert from 'node:assert/strict';
import test from 'node:test';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildWechat } from '../scripts/build-wechat.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtureRoot = path.join(root, 'reports', 'open-world-bundle-tests');
const saveKey = 'anheli-minigame-v2:save';
const settle = () => new Promise(resolve => setImmediate(resolve));

async function realBundle(t) {
  await fs.mkdir(fixtureRoot, { recursive: true });
  const fixture = await fs.mkdtemp(path.join(fixtureRoot, 'runtime-'));
  t.after(async () => {
    assert.equal(path.dirname(fixture), fixtureRoot);
    if (process.platform === 'win32') assert.match(await fs.realpath(fixture), /^D:/i);
    await fs.rm(fixture, { recursive: true, force: true });
  });
  const filter = async filename => {
    const stat = await fs.lstat(filename);
    if (stat.isSymbolicLink()) throw new Error('No linked source in runtime fixture');
    if (stat.isDirectory()) return true;
    const name = path.basename(filename);
    return name !== 'project.private.config.json' && !name.startsWith('.')
      && ['.js', '.mjs', '.cjs', '.ts', '.json', '.LICENSE'].includes(path.extname(name));
  };
  await fs.cp(path.join(root, 'wechat'), path.join(fixture, 'wechat'), { recursive: true, filter });
  await fs.cp(path.join(root, 'src', 'open-world'), path.join(fixture, 'src', 'open-world'), { recursive: true, filter });
  // Keep validating the earlier standalone game without changing the new trial entry.
  const bootstrap = await fs.readFile(path.join(fixture, 'wechat', 'game.js'), 'utf8');
  await fs.writeFile(path.join(fixture, 'wechat', 'game.js'), bootstrap.replace('./fusion-entry.js', './open-world-entry.js'));
  const report = await buildWechat({ projectRoot: fixture });
  assert.ok(report.modules.includes('wechat/open-world-entry.js'));
  assert.ok(report.modules.includes('src/open-world/game.js'));
  assert.ok(report.totalBytes < report.maxPackageBytes);
  return fs.readFile(path.join(fixture, 'dist', 'wechat', 'game.js'), 'utf8');
}

function runtime(bundle, store) {
  const frames = new Map(), events = new Map(), errors = [], canvases = [];
  let sequence = 0, time = 0, draws = [], keyboard = null, stopped = false;
  function canvas() {
    const gradient = { addColorStop() {} };
    const target = { font: '13px sans-serif', textAlign: 'left' };
    let result;
    const ctx = new Proxy(target, {
      get(object, key) {
        if (key === 'measureText') return value => ({ width: [...String(value)].length * (parseFloat(object.font) || 13) * .8 });
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
        if (key === 'fillText') return (value, x, y) => { if (result === canvases[0]) draws.push({ text: String(value), x, y }); };
        if (key in object) return object[key];
        return () => {};
      },
      set(object, key, value) { object[key] = value; return true; },
    });
    result = { width: 1, height: 1, getContext(type) { assert.equal(type, '2d'); return ctx; } };
    canvases.push(result); return result;
  }
  const wx = {
    createCanvas: canvas,
    getWindowInfo: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 2, statusBarHeight: 44, safeArea: { top: 44, left: 0, right: 390, bottom: 824 } }),
    getMenuButtonBoundingClientRect: () => ({ bottom: 76 }),
    getStorageSync: key => store.get(key) ?? '',
    setStorageSync: (key, value) => store.set(key, value), removeStorageSync: key => store.delete(key),
    showKeyboard(value) { keyboard = value; }, hideKeyboard() { keyboard = null; },
    showToast() {}, showModal() {},
    request() { throw new Error('Unconfigured game must remain offline'); },
    login() { throw new Error('Unconfigured game must not call login'); },
  };
  for (const name of ['Show', 'Hide', 'Error', 'WindowResize', 'TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel', 'KeyboardConfirm', 'KeyboardComplete']) {
    wx['on' + name] = handler => { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(handler); };
    wx['off' + name] = handler => events.get(name)?.delete(handler);
  }
  const context = vm.createContext({ wx,
    console: { error: value => errors.push(String(value)) },
    requestAnimationFrame(callback) { const id = ++sequence; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
  });
  assert.equal(vm.runInContext('[typeof window,typeof document,typeof require,typeof module,typeof process,typeof Buffer].join()' , context), 'undefined,undefined,undefined,undefined,undefined,undefined');
  vm.runInContext(bundle, context, { timeout: 5000, filename: 'game.js' });
  const emit = (name, event = {}) => [...events.get(name) || []].forEach(handler => handler(event));
  function tick(delta = 50) {
    time += delta; draws = [];
    const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(time));
  }
  return {
    errors, frames, canvases, emit, tick,
    text: () => draws.map(draw => draw.text).join('\n'),
    saved: () => JSON.parse(store.get(saveKey)).state,
    async open() { await settle(); tick(); assert.deepEqual(errors, []); assert.equal(frames.size, 1); assert.ok(canvases.length > 1); },
    async click(label) {
      const rendered = [...draws].reverse().find(draw => label instanceof RegExp ? label.test(draw.text) : draw.text === label);
      assert.ok(rendered, 'Rendered control exists: ' + label + '\n' + draws.map(draw => draw.text).join('|'));
      const point = { identifier: 1, clientX: rendered.x, clientY: rendered.y };
      emit('TouchStart', { touches: [point], changedTouches: [point] });
      emit('TouchEnd', { touches: [], changedTouches: [point] });
      await settle(); tick(); assert.deepEqual(errors, []);
    },
    async name(value) { assert.ok(keyboard, 'Native WeChat keyboard opened'); emit('KeyboardConfirm', { value }); await settle(); tick(); },
    async advance(seconds) { for (let i = 0; i < seconds * 20; i++) tick(); await settle(); tick(); assert.deepEqual(errors, []); },
    stop() { if (stopped) return; stopped = true; emit('Error', { message: 'test teardown' }); assert.equal(frames.size, 0); },
  };
}

test('real WeChat bundle runs offline without DOM, names a villager, builds a farm and restores scene travel', async t => {
  const bundle = await realBundle(t), store = new Map();
  const first = runtime(bundle, store); t.after(() => first.stop()); await first.open();
  assert.match(first.text(), /在安和里，慢慢安家/);
  await first.click('给自己取名 · 开始安家'); await first.name('第一户');
  assert.equal(first.saved().openWorld.name, '第一户'); assert.equal(first.saved().coins, 1000);
  await first.click('选址安家'); await first.click('在此安家 · 600');
  assert.equal(first.saved().home.dam, 'ruili'); assert.equal(first.saved().coins, 400);
  await first.click('搭建草棚 · 免费'); await first.click('开四畦菜地 · 免费');
  await first.click('种下萝卜 · 72 安币'); await first.click(/领养小羊/);
  assert.equal(first.saved().home.animals.sheep, 1); assert.equal(first.saved().home.beds.crop, 'carrot');
  await first.click('×'); await first.click('去羊圈'); await first.advance(8);
  assert.match(first.text(), /绵绵牧场/); assert.equal(first.saved().openWorld.scene, 'pasture');
  await first.click('回到地图'); await first.click('去寺院'); await first.advance(10);
  assert.match(first.text(), /寺院庭院/); assert.equal(first.saved().openWorld.scene, 'temple');
  await first.click('木鱼'); await first.click('静坐');
  first.emit('Hide'); const hiddenSave = store.get(saveKey); assert.equal(first.frames.size, 0);
  first.tick(3_600_000); assert.equal(store.get(saveKey), hiddenSave);
  first.emit('Show'); first.tick(); assert.equal(first.frames.size, 1); assert.deepEqual(first.errors, []);
  first.stop();
  const reopened = runtime(bundle, store); t.after(() => reopened.stop()); await reopened.open();
  assert.match(reopened.text(), /寺院庭院/);
  assert.equal(reopened.saved().home.animals.sheep, 1); assert.equal(reopened.saved().home.beds.crop, 'carrot');
  assert.equal(reopened.saved().openWorld.name, '第一户');
  await reopened.click('回地图'); assert.match(reopened.text(), /安和里 · 瑞丽/);
  assert.deepEqual(reopened.errors, []);
});
