import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

// This runs the exact generated WeChat bundle, with native Canvas drawing and
// a small wx platform shim. It does not replace official simulator/device QA.
const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const output = path.join(root, 'reports/wechat-cozy');
await mkdir(output, { recursive: true });
if (process.platform === 'win32') assert.match(await realpath(output), /^D:/i);
const profile = await mkdtemp(path.join(output, 'browser-'));
const bundlePath = process.env.ANHELI_STREET_BUNDLE ? path.resolve(process.env.ANHELI_STREET_BUNDLE) : path.join(root, 'dist/wechat-cozy/game.js');
if (process.platform === 'win32') assert.match(await realpath(bundlePath), /^D:/i);
const bundle = await readFile(bundlePath, 'utf8');
const harness = path.join(output, 'harness.html');
await writeFile(harness, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="file:///D:/CodexStorage/projects/nianxi-website/dist/wechat-cozy/"><title>Village</title><style>html,body{margin:0;overflow:hidden;background:#dce7c8}canvas#game{display:block;position:fixed;inset:0;width:100vw;height:100vh;touch-action:none}</style>');
const results = { startedAt: new Date().toISOString(), target: path.relative(root, bundlePath), checks: [], screenshots: [], errors: [], performance: [] };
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
    api() { return platform.__cozy; } };
  addEventListener('resize', () => fire('WindowResize', { size: info() }));
});

const snapshot=()=>page.evaluate(()=>__wxHarness.api()?.snapshot());
const check=label=>{results.checks.push(label);console.log('PASS '+label);};
async function boot(){await page.goto(pathToFileURL(harness).href);await page.evaluate(code=>{new Function('wx','window','document',code+'\n//# sourceURL=game.js')(wx,undefined,undefined);},bundle);await page.waitForFunction(()=>!!__wxHarness.api()?.snapshot().ui.hitboxes.length);await page.waitForTimeout(350);assert.deepEqual(await page.evaluate(()=>__wxHarness.runtimeErrors),[]);}
async function tap(id){const s=await snapshot(),r=s.ui.hitboxes.find(v=>v.id===id);assert.ok(r);await page.touchscreen.tap(r.x+r.w/2,r.y+r.h/2);await page.waitForTimeout(150);}
async function shot(name){const outputFile=path.join(output,name+'.png');await page.screenshot({path:outputFile});results.screenshots.push(outputFile);const s=await snapshot();for(const [key,p] of Object.entries(s.targets)){assert.ok(p.visible&&p.x>=0&&p.x<=page.viewportSize().width&&p.y>=60&&p.y<page.viewportSize().height-110,key+' visible '+JSON.stringify(p));}assert.ok(s.stats.triangles>1000);}
try{
 await boot();check('Exact native Three r108 bundle starts without DOM or runtime errors');
 await shot('phone-initial');check('Villager, sheep and cottage doorway all fit phone portrait');
 const start=await snapshot(),joy=start.ui.joystick;
 await page.mouse.move(joy.x,joy.y);await page.mouse.down();await page.mouse.move(joy.x+46,joy.y,{steps:4});await page.waitForTimeout(350);await page.mouse.up();
 const moved=await snapshot();assert.ok(Math.hypot(moved.player.x-start.player.x,moved.player.z-start.player.z)>.3);check('Real pointer joystick moves visible player and releases');
 // Return toward the animal if it wandered beyond interaction radius.
 await tap('feed');await page.waitForTimeout(900);await tap('feed');assert.equal((await snapshot()).fed,true);check('Feed action reaches real state through native UI');
 await tap('pet');assert.ok((await snapshot()).petCount>0);await tap('follow');assert.equal((await snapshot()).sheep.following,true);check('Pet and follow interaction commit');
 const before=await snapshot();
 await page.mouse.move(180,480);await page.mouse.down();await page.mouse.move(240,490,{steps:7});await page.mouse.up();assert.ok(Math.abs((await snapshot()).view.yaw-before.view.yaw)>.1);check('World drag changes camera without moving joystick');
 await page.evaluate(()=>__wxHarness.fire('Hide'));await page.waitForTimeout(100);const paused=await snapshot();await page.waitForTimeout(180);assert.deepEqual((await snapshot()).player,paused.player);await page.evaluate(()=>__wxHarness.fire('Show'));check('Background pause clears movement');
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(350);const landscape=await snapshot();for(const r of landscape.ui.hitboxes)assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=844&&r.y+r.h<=390);await page.screenshot({path:path.join(output,'landscape.png')});results.screenshots.push(path.join(output,'landscape.png'));check('Landscape controls remain within safe screen');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(220);await page.screenshot({path:path.join(output,'phone-interaction.png')});results.screenshots.push(path.join(output,'phone-interaction.png'));
 results.last=await snapshot();assert.deepEqual(results.errors,[]);results.ok=true;
}catch(error){results.ok=false;results.failure=error.stack;console.error(error.stack);process.exitCode=1;try{await page.screenshot({path:path.join(output,'failure.png')});}catch{}}
finally{await writeFile(path.join(output,'result.json'),JSON.stringify(results,null,2));await context.close();}
