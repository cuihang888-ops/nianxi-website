import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

// This runs the exact generated WeChat bundle, with native Canvas drawing and
// a small wx platform shim. It does not replace official simulator/device QA.
const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const output = path.join(root, 'reports/wechat-village');
await mkdir(output, { recursive: true });
if (process.platform === 'win32') assert.match(await realpath(output), /^D:/i);
const profile = await mkdtemp(path.join(output, 'browser-'));
const bundlePath = process.env.ANHELI_STREET_BUNDLE ? path.resolve(process.env.ANHELI_STREET_BUNDLE) : path.join(root, 'dist/wechat-village/game.js');
if (process.platform === 'win32') assert.match(await realpath(bundlePath), /^D:/i);
const bundle = await readFile(bundlePath, 'utf8');
const harness = path.join(output, 'harness.html');
await writeFile(harness, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="file:///D:/CodexStorage/projects/nianxi-website/dist/wechat-village/"><title>Village</title><style>html,body{margin:0;overflow:hidden;background:#dce7c8}canvas#game{display:block;position:fixed;inset:0;width:100vw;height:100vh;touch-action:none}</style>');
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
    api() { return platform.__village; } };
  addEventListener('resize', () => fire('WindowResize', { size: info() }));
});

const snapshot=()=>page.evaluate(()=>__wxHarness.api().snapshot());
const state=async()=>(await snapshot()).state;
const controls=async()=>(await snapshot()).ui.hitboxes;
const check=label=>{results.checks.push(label);console.log('PASS '+label);};
async function boot(reload=false){
  if(reload)await page.reload();else await page.goto(pathToFileURL(harness).href);
  await page.evaluate(code=>{new Function('wx','window','document',code+'\n//# sourceURL=game.js')(wx,undefined,undefined);},bundle);
  await page.waitForFunction(()=>!!__wxHarness.api()?.snapshot?.().ui.hitboxes.length);
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>__wxHarness.runtimeErrors),[]);
}
async function tap(id){
  await page.waitForFunction(id=>__wxHarness.api().snapshot().ui.hitboxes.some(r=>r.id===id&&!r.disabled&&r.h>12),id);
  const r=(await controls()).find(r=>r.id===id&&!r.disabled&&r.h>12);
  assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=page.viewportSize().width+.01&&r.y+r.h<=page.viewportSize().height+.01,id+' fits');
  await page.touchscreen.tap(r.x+r.w/2,r.y+r.h/2);await page.waitForTimeout(140);
}
async function drag(x,y,dx,dy){
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:12});await page.mouse.up();await page.waitForTimeout(120);
}
async function nativeTouch(type,touches,changedTouches){
  await page.evaluate(({type,touches,changedTouches})=>{
    const toNative=p=>({identifier:p.id,clientX:p.x,clientY:p.y});
    __wxHarness.fire('Touch'+type,{touches:touches.map(toNative),changedTouches:changedTouches.map(toNative)});
  },{type,touches,changedTouches});
}
async function performanceSample(label){
  const {stats}=await snapshot();
  results.performance.push({label,fps:stats.fps,triangles:stats.triangles,source:'headless Canvas bundle; not iPhone performance'});
}
async function action(id){
  if((await snapshot()).ui.expanded)await tap('close');
  await tap('economy');
  for(let i=0;i<15;i++){
    if((await controls()).some(r=>r.id===id&&!r.disabled&&r.h>12)){await tap(id);return;}
    const {body}= (await snapshot()).ui;await drag(body.x+body.w*.5,body.y+body.h*.72,0,-Math.min(150,body.h*.55));
  }
  throw Error('No visible economic control: '+id);
}
async function closeSheet(){if((await snapshot()).ui.expanded)await tap('close');}
async function visual(label){
  await page.waitForTimeout(150);
  const stats=await page.evaluate(()=>{
    const cv=__wxHarness.canvases[0],small=document.createElement('canvas');small.width=100;small.height=80;
    const c=small.getContext('2d',{willReadFrequently:true});c.drawImage(cv,0,cv.height*.22,cv.width,cv.height*.5,0,0,100,80);
    const rgba=c.getImageData(0,0,100,80).data,colors=new Set();let opaque=0,bright=0;
    for(let i=0;i<rgba.length;i+=4){if(rgba[i+3]>240)opaque++;if(rgba[i]+rgba[i+1]+rgba[i+2]>45)bright++;colors.add([rgba[i]>>3,rgba[i+1]>>3,rgba[i+2]>>3].join(','));}
    const s=__wxHarness.api().snapshot(),all=[...s.ui.hitboxes,...(!s.ui.expanded?s.minimap.controls:[])];
    return{width:cv.width,height:cv.height,colors:colors.size,opaque,bright,badRects:all.filter(r=>r.x<-.01||r.y<-.01||r.x+r.w>innerWidth+.01||r.y+r.h>innerHeight+.01)};
  });
  assert.ok(stats.colors>12&&stats.opaque>7600&&stats.bright>6000,label+' Canvas not blank');assert.deepEqual(stats.badRects,[],label+' controls fit');
  const p=(await snapshot()).player;assert.ok(p.screen.x>0&&p.screen.x<page.viewportSize().width&&p.screen.y>50&&p.screen.y<page.viewportSize().height-30,label+' visible player');
  const filename=path.join(output,label+'.png');await page.screenshot({path:filename});results.screenshots.push({label,filename,stats});
}

try{await boot();await page.waitForFunction(()=>!__wxHarness.api().snapshot().model.loading);console.log(JSON.stringify(await snapshot()));await page.screenshot({path:path.join(output,"phone.png")});results.ok=results.errors.length===0;}catch(e){console.log(e.stack);console.log(JSON.stringify(results.errors));results.ok=false;}finally{await writeFile(path.join(output,"result.json"),JSON.stringify(results,null,2));await context.close();}