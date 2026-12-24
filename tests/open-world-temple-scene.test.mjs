import assert from 'node:assert/strict';
import test from 'node:test';
import { createTempleScene } from '../src/open-world/temple-scene.js';

function harness() {
  const auxiliaries = [], sounds = [], toasts = [];
  let draws = 0;
  function canvas() {
    const gradient = { addColorStop() {} };
    const context = new Proxy({}, {
      get(target, key) {
        if (key in target) return target[key];
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
        return () => { draws++; };
      },
      set(target, key, value) { target[key] = value; return true; },
    });
    return { width: 1, height: 1, getContext: () => context };
  }
  const main = canvas();
  const scene = createTempleScene({
    canvas: main,
    createCanvas() { const next = canvas(); auxiliaries.push(next); return next; },
    viewport: { width: 390, height: 844, pixelRatio: 3 },
    playTone: sound => sounds.push(sound), onToast: message => toasts.push(message),
  });
  const advance = seconds => { for (let at = 0; at < seconds; at += .05) scene.update(.05); };
  return { scene, main, auxiliaries, sounds, toasts, advance, draws: () => draws };
}

test('temple keeps indefinite sitting and walking intentionally stands up', () => {
  const { scene, advance } = harness();
  scene.activate('sit'); advance(130);
  assert.equal(scene.getSnapshot().player.sitGoal, 1);
  assert.ok(scene.getSnapshot().player.sit > .99);
  const before = scene.getSnapshot().player.z;
  scene.input({ type: 'start', touches: [{ id: 7, x: 50, y: 400 }], changedTouches: [{ id: 7, x: 50, y: 400 }] });
  scene.input({ type: 'move', touches: [{ id: 7, x: 50, y: 330 }], changedTouches: [{ id: 7, x: 50, y: 330 }] });
  advance(.5);
  assert.equal(scene.getSnapshot().player.sitGoal, 0);
  assert.notEqual(scene.getSnapshot().player.z, before);
  scene.input({ type: 'end', touches: [], changedTouches: [{ id: 7, x: 50, y: 330 }] });
  const stopped = scene.getSnapshot().player.z;
  advance(.5); assert.equal(scene.getSnapshot().player.z, stopped);
  scene.dispose();
});

test('temple actions emit host audio, count full rounds, and pause without hidden progress', () => {
  const { scene, advance, sounds } = harness();
  for (let i = 0; i < 108; i++) { scene.activate('bow'); advance(.6); }
  assert.equal(scene.getSnapshot().counters.bow, 108);
  assert.equal(scene.getSnapshot().counter.value, 108);
  assert.ok(sounds.some(sound => sound.kind === 'bell'));
  scene.activate('fish'); assert.equal(sounds.at(-1).kind, 'woodfish');
  scene.activate('beads'); assert.equal(sounds.at(-1).kind, 'bead');
  const count = sounds.length;
  scene.activate('sound'); scene.activate('fish'); assert.equal(sounds.length, count);
  scene.activate('auto-bow'); advance(2);
  assert.ok(scene.getSnapshot().counters.bow > 108);
  scene.pause(); const paused = scene.getSnapshot(); advance(10);
  assert.deepEqual(scene.getSnapshot(), paused);
  scene.resume(); scene.activate('sit'); advance(2);
  assert.equal(scene.getSnapshot().autoBow, false);
  assert.equal(scene.getSnapshot().player.sitGoal, 1);
  scene.dispose();
});

test('temple host input pinches, cancels, renders, resizes and releases auxiliary canvases', () => {
  const { scene, main, auxiliaries, draws } = harness();
  assert.equal(main.width, 780); assert.equal(main.height, 1688);
  const before = scene.getSnapshot().camera.dist;
  scene.input({ type: 'start', touches: [{ id: 1, x: 100, y: 400 }], changedTouches: [{ id: 1, x: 100, y: 400 }] });
  scene.input({ type: 'start', touches: [{ id: 1, x: 100, y: 400 }, { id: 2, x: 220, y: 400 }], changedTouches: [{ id: 2, x: 220, y: 400 }] });
  scene.input({ type: 'move', touches: [{ id: 1, x: 70, y: 400 }, { id: 2, x: 270, y: 400 }], changedTouches: [{ id: 2, x: 270, y: 400 }] });
  for (let i = 0; i < 50; i++) scene.update(.05);
  assert.ok(scene.getSnapshot().camera.dist < before);
  scene.input({ type: 'cancel' });
  assert.deepEqual(scene.getSnapshot().input, { pointers: 0, drag: false, stick: false, pinch: false });
  const count = draws(); scene.render(); assert.ok(draws() > count + 100);
  const oldVignette = auxiliaries.at(-1);
  scene.resize({ width: 844, height: 390, pixelRatio: 1 });
  assert.equal(oldVignette.width, 0); assert.equal(oldVignette.height, 0);
  scene.render(); assert.equal(main.width, 844);
  scene.dispose(); assert.ok(auxiliaries.every(canvas => canvas.width === 0 && canvas.height === 0));
  assert.equal(scene.activate('fish'), false);
});
