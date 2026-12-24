import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir, realpath, mkdtemp } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const out = path.join(root, 'reports', 'pasture');
await mkdir(out, { recursive: true });
if (process.platform === 'win32') assert.match(await realpath(out), /^D:/i);
const source = await readFile(path.join(root, 'demos/mianmian-pasture/index.html'), 'utf8');
const inspect = `window.__pastureSnapshot=function(){return {
  sheep:sheep.map(function(s){return {id:s.id,name:s.name,ci:s.ci,hat:s.hat,mood:s.mood,story:s.story,x:s.x,z:s.z,lift:s.lift.on}}),
  hits:hitList.map(function(h){return {id:h.sp.id,x:h.x,y:h.y,r:h.r}}),
  camera:JSON.parse(JSON.stringify(camGoal)),paused:paused,
  audio:actx?{state:actx.state,gain:masterGain.gain.value}:null,
  cache:sheepSpriteKeys.length, selected:selected?selected.id:null
}};\n`;
assert.equal(source.split('function boot(){').length, 2);
const instrumented = path.join(out, 'acceptance.html');
await writeFile(instrumented, source.replace('function boot(){', inspect + 'function boot(){'));
const url = pathToFileURL(instrumented).href;
const profile = await mkdtemp(path.join(out, 'browser-'));
const context = await chromium.launchPersistentContext(profile, {
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true, viewport: { width: 1280, height: 800 }, downloadsPath: out,
  locale: 'zh-CN', timezoneId: 'Asia/Shanghai', hasTouch: true,
});
const result = { checks: [], errors: [] };
const page = context.pages()[0];
page.on('pageerror', e => result.errors.push(e.message));
const state = () => page.evaluate(() => window.__pastureSnapshot());
const check = message => { result.checks.push(message); console.log('PASS', message); };
async function pick(id) {
  const s = await state();
  const hit = id === undefined ? s.hits.find(h => h.x > 80 && h.x < 750 && h.y > 150 && h.y < 650) : s.hits.find(h => h.id === id);
  assert.ok(hit, 'sheep target available');
  await page.mouse.click(hit.x, hit.y);
  await page.waitForSelector('#panel.open');
  return (await state()).selected;
}
async function pixels() {
  const value = await page.evaluate(() => {
    const canvas = document.getElementById('c'), data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let green = 0;
    for (let i = 0; i < data.length; i += 16) if (data[i + 1] > data[i] * 1.07 && data[i + 1] > data[i + 2] * 1.3) green++;
    return green / (data.length / 16);
  });
  assert.ok(value > .035, 'Visible green pasture canvas');
}
try {
  await page.goto(url);
  await page.waitForFunction(() => window.__pastureSnapshot?.().hits.length === 11);
  await pixels();
  const before = await state();
  await page.waitForTimeout(3000);
  assert.ok((await state()).sheep.some((s, i) => Math.hypot(s.x - before.sheep[i].x, s.z - before.sheep[i].z) > .01));
  check('Canvas renders and sheep actually move');
  await page.locator('#pauseBtn').click();
  const still = (await state()).sheep;
  await page.waitForTimeout(250);
  assert.deepEqual((await state()).sheep, still);
  const id = await pick();
  await page.locator('#nameInput').fill('年禧');
  await page.locator('#storyInput').fill('草地');
  const camera = (await state()).camera;
  await page.locator('#storyInput').press('Space');
  await page.locator('#storyInput').press('ArrowLeft');
  assert.equal(await page.locator('#storyInput').inputValue(), '草地 ');
  assert.equal((await state()).paused, true);
  assert.deepEqual((await state()).camera, camera);
  await page.locator('.sw[data-ci="3"]').click();
  await page.locator('.hat[data-hat="flower"]').click();
  await page.locator('#moodSelect').selectOption('5');
  await page.locator('#doneBtn').click();
  await page.reload();
  await page.waitForFunction(() => window.__pastureSnapshot?.().hits.length === 11);
  const saved = (await state()).sheep[id];
  assert.equal(saved.name, '年禧'); assert.equal(saved.ci, 3); assert.equal(saved.hat, 'flower');
  assert.equal(saved.mood, 5); assert.equal(saved.story, '草地 ');
  check('Rename, outfit, temperament and story survive reload; text keys do not control the game');
  await page.locator('#pauseBtn').click();
  await pick(id);
  await page.locator('#storyInput').fill('立即离开也保存');
  await page.reload();
  await page.waitForFunction(() => window.__pastureSnapshot?.().hits.length === 11);
  assert.equal((await state()).sheep[id].story, '立即离开也保存');
  check('Immediate reload flushes pending save');
  await page.locator('#soundBtn').click();
  await page.waitForTimeout(100);
  assert.equal((await state()).audio.gain, 0); assert.equal((await state()).audio.state, 'suspended');
  await page.locator('#soundBtn').click();
  await page.waitForTimeout(100);
  assert.equal((await state()).audio.gain, 1); assert.equal((await state()).audio.state, 'running');
  check('Mute fully stops audio and unmute resumes');
  await page.locator('#pauseBtn').click();
  await pick(id);
  for (let color = 0; color < 7; color++) {
    await page.locator(`.sw[data-ci="${color}"]`).click();
    for (const hat of ['none', 'straw', 'knit', 'flower', 'party', 'shell', 'scarf', 'bell']) {
      await page.locator(`.hat[data-hat="${hat}"]`).click();
      await page.waitForTimeout(18);
    }
  }
  assert.ok((await state()).cache <= 48); check('Clothing texture cache stays bounded');
  await page.locator('#doneBtn').click();
  await page.screenshot({ path: path.join(out, 'desktop.png') });
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await page.locator('#vWide').click(); await page.waitForTimeout(1400);
    await pixels();
    const s = await state();
    assert.ok(s.hits.every(h => h.x > 0 && h.x < viewport.width && h.y > 0 && h.y < viewport.height));
    await page.screenshot({ path: path.join(out, `mobile-${viewport.width}-wide.png`) });
    await page.locator('#vClose').click(); await page.waitForTimeout(1400);
    const close = await state();
    assert.ok(close.hits.some(h => h.x > 0 && h.x < viewport.width && h.y > 100 && h.y < viewport.height - 30 && h.r > 20));
    const target = close.hits.find(h => h.x > 20 && h.x < viewport.width - 20 && h.y > 120 && h.y < viewport.height - 30);
    await page.touchscreen.tap(target.x, target.y);
    await page.waitForSelector('#panel.open');
    await page.waitForTimeout(400);
    const bounds = await page.locator('#panel').boundingBox();
    assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= viewport.width && bounds.y + bounds.height <= viewport.height);
    await page.screenshot({ path: path.join(out, `mobile-${viewport.width}-wardrobe.png`) });
    await page.locator('#closePanel').click();
    await page.locator('#vWide').click(); await page.waitForTimeout(1400);
    check(`${viewport.width}x${viewport.height}: wide view, close view and wardrobe fit`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#vClose').click(); await page.waitForTimeout(1400);
  const cdp = await context.newCDPSession(page);
  const hit = (await state()).hits.find(h => h.x > 30 && h.x < 350 && h.y > 130 && h.y < 760);
  const distanceBefore = (await state()).camera.dist;
  const one = { x: hit.x, y: hit.y, id: 1 };
  const two = { x: hit.x + 35, y: hit.y + 30, id: 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one, two] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [one, { ...two, x: one.x + 15, y: one.y + 15 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok((await state()).camera.dist > distanceBefore);
  assert.ok((await state()).sheep.every(s => !s.lift));
  check('Two-finger zoom releases held sheep without leaving a stuck gesture');
  assert.deepEqual(result.errors, []); result.ok = true;
} catch (error) {
  result.ok = false; result.failure = error.stack;
  await page.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  await writeFile(path.join(out, 'result.json'), JSON.stringify(result, null, 2));
  await context.close();
}
