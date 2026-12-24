import assert from 'node:assert/strict';
import test from 'node:test';
import { createPastureScene } from '../src/open-world/pasture-scene.js';
import WorldState from '../wechat/vendor/open-world-state.cjs';

function harness(options = {}) {
  const auxiliaries = [], writes = [], toasts = [], sounds = [];
  let count = options.count ?? 1, draws = 0, reject = false;
  function canvas() {
    const gradient = { addColorStop() {} };
    const context = new Proxy({}, {
      get(target, key) {
        if (key in target) return target[key];
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
        if (key === 'measureText') return value => ({ width: String(value).length * 10 });
        return () => { draws++; };
      },
      set(target, key, value) { target[key] = value; return true; },
    });
    return { width: 1, height: 1, getContext: () => context };
  }
  const main = canvas();
  const scene = createPastureScene({
    canvas: main,
    createCanvas() { const next = canvas(); auxiliaries.push(next); return next; },
    viewport: { width: 390, height: 844, pixelRatio: 3 },
    getAnimalCount: () => count,
    appearance: options.appearance || {},
    onAppearanceChange(value) {
      writes.push(structuredClone(value));
      if (reject) return { ok: false, error: { code: 'SAVE_WRITE_FAILED' } };
      assert.equal(WorldState.validateAppearance(value), true);
      return { ok: true };
    },
    requestName: async ({ title }) => title.includes('故事') ? '吃过草，就躺下看看云。' : '阿团',
    onToast: value => toasts.push(value), playTone: value => sounds.push(value),
  });
  const advance = seconds => { for (let time = 0; time < seconds; time += .05) scene.update(.05); };
  const touch = (type, points, touches = points) => scene.input({ type, changedTouches: points, touches });
  return { scene, main, auxiliaries, writes, toasts, sounds, advance, touch,
    draws: () => draws, setCount(value) { count = value; }, reject(value) { reject = value; } };
}

test('owned single sheep keeps a stable id and all wardrobe values save and reopen', async () => {
  const h = harness();
  assert.equal(h.scene.getSnapshot().animals.length, 1);
  assert.equal(h.scene.getSnapshot().animals[0].animalId, 'sheep-0001');
  assert.equal(h.scene.getSnapshot().publicPreview, false);
  await h.scene.activate('select');
  const controls = h.scene.getControls().map(control => control.id);
  for (const id of ['rename', 'color', 'hat', 'mood', 'story']) assert.ok(controls.includes(id));
  const colors = new Set(), moods = new Set(), hats = new Set();
  for (let i = 0; i < 7; i++) {
    assert.equal(await h.scene.activate('color'), true);
    colors.add(h.scene.getSnapshot().selected.color);
  }
  for (let i = 0; i < 6; i++) {
    assert.equal(await h.scene.activate('mood'), true);
    moods.add(h.scene.getSnapshot().selected.mood);
  }
  for (let i = 0; i < 8; i++) {
    assert.equal(await h.scene.activate('hat'), true);
    hats.add(h.scene.getSnapshot().selected.hat);
  }
  assert.deepEqual([...colors].sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...moods].sort(), [0, 1, 2, 3, 4, 5]);
  assert.equal(hats.size, 8);
  await h.scene.activate('rename'); await h.scene.activate('story');
  const saved = h.writes.at(-1);
  assert.equal(saved['sheep-0001'].name, '阿团');
  assert.equal(saved['sheep-0001'].story, '吃过草，就躺下看看云。');
  assert.equal(h.scene.getSnapshot().animals.length, 1);
  h.scene.dispose();
  const reopened = harness({ appearance: saved });
  assert.equal(reopened.scene.getSnapshot().animals[0].animalId, 'sheep-0001');
  assert.equal(reopened.scene.getSnapshot().animals[0].name, '阿团');
  reopened.scene.dispose();
});

test('rejected synchronous appearance writes roll back every edited field and allow retry', async () => {
  const h = harness(); await h.scene.activate('select');
  const before = h.scene.getSnapshot().selected;
  h.reject(true);
  for (const id of ['color', 'hat', 'mood', 'rename', 'story']) {
    assert.equal(await h.scene.activate(id), false);
    assert.deepEqual(h.scene.getSnapshot().selected, before);
  }
  assert.ok(h.toasts.some(message => message.includes('未能保存')));
  h.reject(false); assert.equal(await h.scene.activate('rename'), true);
  assert.equal(h.scene.getSnapshot().selected.name, '阿团');
  h.scene.dispose();
});

test('public preview never writes companion appearances or creates owned animal assets', async () => {
  const h = harness({ count: 0 });
  assert.equal(h.scene.getSnapshot().publicPreview, true);
  assert.match(h.scene.getSnapshot().label, /公共.*本地/);
  assert.ok(h.scene.getSnapshot().animals.every(animal => !animal.owned && animal.animalId.startsWith('public-')));
  await h.scene.activate('select');
  for (const id of ['rename', 'color', 'hat', 'mood', 'story']) assert.equal(await h.scene.activate(id), true);
  assert.equal(h.writes.length, 0);
  assert.equal(h.scene.getSnapshot().ownedCount, 0);
  h.setCount(1); h.scene.update(.05);
  assert.equal(h.scene.getSnapshot().animals.length, 1);
  assert.equal(h.scene.getSnapshot().animals[0].animalId, 'sheep-0001');
  assert.notEqual(h.scene.getSnapshot().animals[0].name, '阿团');
  assert.equal(h.writes.length, 0);
  h.scene.dispose();
});

test('host lifecycle clears pickup and pinch and releases auxiliary canvases', async () => {
  const h = harness();
  assert.equal(h.main.width, 780); assert.equal(h.main.height, 1688);
  const beforeDraws = h.draws(); h.scene.render(); assert.ok(h.draws() > beforeDraws + 100);
  const sheep = h.scene.getSnapshot().animals[0];
  h.touch('start', [{ id: 4, ...sheep.screen }]);
  assert.equal(h.scene.getSnapshot().animals[0].lifted, true);
  h.scene.pause(); const paused = h.scene.getSnapshot(); h.advance(5);
  h.touch('start', [{ id: 5, x: 200, y: 300 }]);
  assert.deepEqual(h.scene.getSnapshot(), paused);
  assert.equal(paused.animals[0].lifted, false);
  assert.deepEqual(paused.input, { pointers: 0, pinch: false, drag: false });
  h.scene.resume();
  const distance = h.scene.getSnapshot().camera.dist;
  const a = { id: 1, x: 100, y: 400 }, b = { id: 2, x: 220, y: 400 }, c = { id: 2, x: 300, y: 400 };
  h.touch('start', [a]); h.touch('start', [b], [a, b]); h.touch('move', [c], [a, c]);
  h.advance(2); assert.ok(h.scene.getSnapshot().camera.dist < distance);
  h.touch('cancel', []); assert.deepEqual(h.scene.getSnapshot().input, { pointers: 0, pinch: false, drag: false });
  h.scene.resize({ width: 844, height: 390, pixelRatio: 1 }); h.scene.render();
  assert.equal(h.main.width, 844); assert.equal(h.main.height, 390);
  h.scene.dispose(); assert.ok(h.auxiliaries.every(canvas => canvas.width === 0 && canvas.height === 0));
  assert.equal(await h.scene.activate('select'), false);
});
