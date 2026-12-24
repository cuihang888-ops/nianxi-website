import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

// This runs the exact generated WeChat bundle, with native Canvas drawing and
// a small wx platform shim. It does not replace official simulator/device QA.
const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const output = path.join(root, 'reports/wechat-street');
await mkdir(output, { recursive: true });
if (process.platform === 'win32') assert.match(await realpath(output), /^D:/i);
const profile = await mkdtemp(path.join(output, 'browser-'));
const bundlePath = process.env.ANHELI_STREET_BUNDLE ? path.resolve(process.env.ANHELI_STREET_BUNDLE) : path.join(root, 'dist/wechat-street/game.js');
if (process.platform === 'win32') assert.match(await realpath(bundlePath), /^D:/i);
const bundle = await readFile(bundlePath, 'utf8');
const harness = path.join(output, 'harness.html');
await writeFile(harness, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WeChat street bundle acceptance</title><style>html,body{margin:0;overflow:hidden;background:#dce7c8}canvas#game{display:block;position:fixed;inset:0;width:100vw;height:100vh;touch-action:none}</style>');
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
    api() { return platform.__street; } };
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

try{
  await boot();assert.equal((await state()).coins,1000);await visual('390-welcome');
  await action('name');assert.equal((await state()).name,'瑞丽第一家');
  for(const id of ['settle','hut','field','plant','sheep'])await action(id);
  const initial=await state();assert.equal(initial.coins,68);assert.equal(initial.home.animals,1);assert.equal(initial.home.crop,'carrot');
  const ready=initial.home.produceAt+76000;
  check('真实触控取名、安家、建房、开田、播种、买羊，1000→68安币');await closeSheet();await visual('390-home');
  const before=(await snapshot()).player,stick=(await snapshot()).ui.joystick;
  assert.ok(stick&&stick.radius>=40,'phone joystick provides a usable thumb area');
  await page.mouse.move(stick.x,stick.y);await page.mouse.down();
  await page.mouse.move(stick.x+stick.radius*1.5,stick.y,{steps:6});await page.waitForTimeout(500);
  const rightSnapshot=await snapshot(),right=rightSnapshot.ui.joystick.input;
  assert.ok(right.x>.95&&Math.abs(right.z)<.05,'full right tilt outputs a continuous right vector');
  assert.ok(Math.hypot(rightSnapshot.player.x-before.x,rightSnapshot.player.z-before.z)>.15,'joystick moves the visible avatar');
  await page.mouse.move(stick.x,stick.y-stick.radius*1.5,{steps:8});await page.waitForTimeout(400);
  const upSnapshot=await snapshot(),up=upSnapshot.ui.joystick.input;
  assert.ok(up.z>.95&&Math.abs(up.x)<.05,'held thumb turns upward without lifting');
  assert.ok(Math.hypot(upSnapshot.player.x-rightSnapshot.player.x,upSnapshot.player.z-rightSnapshot.player.z)>.1,'continuous turn continues walking');
  await page.mouse.move(stick.x+stick.radius,stick.y-stick.radius,{steps:6});
  const diagonal=(await snapshot()).ui.joystick.input;
  assert.ok(diagonal.x>.5&&diagonal.z>.5,'diagonal thumb movement is supported');
  assert.ok(Math.hypot(diagonal.x,diagonal.z)<=1.001,'diagonal input cannot exceed maximum speed');
  await performanceSample('continuous joystick turn');
  await page.evaluate(()=>__wxHarness.fire('TouchCancel',{touches:[],changedTouches:[]}));await page.mouse.up();await page.waitForTimeout(150);
  const stopped=(await snapshot()).player;await page.waitForTimeout(400);const after=(await snapshot()).player;
  assert.equal(after.x,stopped.x);assert.equal(after.z,stopped.z);assert.equal((await snapshot()).ui.joystick.active,false);
  check('实际拖动摇杆连续右转、上转与斜走，取消后停止');

  const pad=(await snapshot()).ui.joystick,leftStart={id:101,x:pad.x,y:pad.y},leftHeld={id:101,x:pad.x+pad.radius*1.3,y:pad.y};
  const cameraStart={id:201,x:255,y:430},cameraMoved={id:201,x:295,y:446};
  await nativeTouch('Start',[leftStart],[leftStart]);await nativeTouch('Move',[leftHeld],[leftHeld]);
  const cameraBefore=(await snapshot()).camera;
  await nativeTouch('Start',[leftHeld,cameraStart],[cameraStart]);
  await nativeTouch('Move',[leftHeld,cameraMoved],[cameraMoved]);await page.waitForTimeout(250);
  const concurrent=await snapshot();
  assert.ok(Math.abs(concurrent.camera.yaw-cameraBefore.yaw)>.05,'second finger orbits while joystick is held');
  assert.equal(concurrent.camera.distance,cameraBefore.distance,'joystick is excluded from camera pinch');
  assert.equal(concurrent.ui.joystick.active,true);assert.ok(concurrent.ui.joystick.input.x>.95);
  await nativeTouch('End',[leftHeld],[cameraMoved]);
  const cameraReleased=await snapshot();await page.waitForTimeout(250);const stillWalking=await snapshot();
  assert.equal(stillWalking.ui.joystick.active,true,'lifting camera finger keeps movement finger captured');
  assert.ok(Math.hypot(stillWalking.player.x-cameraReleased.player.x,stillWalking.player.z-cameraReleased.player.z)>.1,'movement continues after camera finger lifts');

  const a={id:201,x:255,y:430},b={id:202,x:340,y:430},bWide={id:202,x:375,y:470};
  await nativeTouch('Start',[leftHeld,a],[a]);await nativeTouch('Start',[leftHeld,a,b],[b]);
  const beforePinch=(await snapshot()).camera;
  await nativeTouch('Move',[leftHeld,a,bWide],[bWide]);
  assert.ok((await snapshot()).camera.distance<beforePinch.distance-.5,'two camera fingers pinch without counting the joystick');
  await nativeTouch('Move',[leftHeld,a,b],[b]);
  assert.ok(Math.abs((await snapshot()).camera.distance-beforePinch.distance)<.001,'pinch returns to the original zoom');
  await nativeTouch('End',[leftHeld],[a,b]);assert.equal((await snapshot()).ui.joystick.active,true);
  await nativeTouch('End',[],[leftHeld]);
  const released=await snapshot();await page.waitForTimeout(250);const stable=await snapshot();
  assert.equal(stable.ui.joystick.active,false);assert.equal(stable.player.x,released.player.x);assert.equal(stable.player.z,released.player.z);
  await performanceSample('joystick and camera multitouch');
  check('左手摇杆与右手镜头独立，多指缩放排除摇杆，分开松手无误停或卡住');
  let mm=(await snapshot()).minimap;await drag(mm.header.x+mm.header.w*.5,mm.header.y+10,-55,35);
  const movedMap=(await snapshot()).minimap;assert.ok(Math.hypot(movedMap.rect.x-mm.rect.x,movedMap.rect.y-mm.rect.y)>10,'minimap moves');
  mm=movedMap;await drag(mm.resize.x+mm.resize.w/2,mm.resize.y+mm.resize.h/2,35,45);
  const grown=(await snapshot()).minimap;assert.ok(grown.rect.w>mm.rect.w+10||grown.rect.h>mm.rect.h+10,'minimap resizes');
  const originalHome=(await state()).home;const full=grown.controls.find(r=>r.id==='minimap-full');await page.touchscreen.tap(full.x+full.w/2,full.y+full.h/2);await page.waitForTimeout(120);
  assert.equal((await snapshot()).minimap.full,true);assert.deepEqual((await state()).home,originalHome);check('小地图拖动、调整大小与全图切换保留家园');
  for(const size of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){
    await page.setViewportSize(size);await page.waitForTimeout(200);await visual(size.width+'-world');await tap('economy');await visual(size.width+'-economy');await closeSheet();
  }
  check('320/390竖屏与844横屏画面非空，人物可见，热区未越界');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);
  let remaining=ready-Date.now();
  while(remaining>0){console.log('Waiting for actual production clock: '+Math.ceil(remaining/1000)+'s');await page.waitForTimeout(Math.min(35000,remaining));remaining=ready-Date.now();}
  await action('harvest');await action('collect');const basket=(await state()).home.basket;
  assert.deepEqual(basket,{carrot:8,wool:1});await action('sell');assert.equal((await state()).coins,220);
  await action('supply');assert.equal((await state()).coins,3220);assert.equal((await state()).supplyClaimed,true);
  check('真实75秒生产后收8萝卜和1羊毛，出售到220，再领取一次补给到3220');
  await visual('390-economy-earned');await closeSheet();await visual('390-earned-home');
  const saved=await state();await boot(true);const loaded=await state();assert.equal(loaded.name,saved.name);assert.equal(loaded.coins,3220);assert.deepEqual(loaded.home,saved.home);assert.equal(loaded.supplyClaimed,true);
  await tap('economy');for(let i=0;i<15&&!(await controls()).some(r=>r.id==='supply');i++){const b=(await snapshot()).ui.body;await drag(b.x+b.w/2,b.y+b.h*.72,0,-Math.min(150,b.h*.55));}
  assert.equal((await controls()).find(r=>r.id==='supply')?.disabled,true);check('重新载入恢复家园、余额、生产时钟和一次补给标记');
  await closeSheet();await visual('390-reloaded-home');assert.deepEqual(await page.evaluate(()=>__wxHarness.runtimeErrors),[]);assert.deepEqual(results.errors,[]);results.ok=true;
}catch(error){
  results.ok=false;results.failure=error.stack;try{results.lastSnapshot=await snapshot();results.runtimeErrors=await page.evaluate(()=>__wxHarness.runtimeErrors);results.dialogs=await page.evaluate(()=>__wxHarness.dialogs);await page.screenshot({path:path.join(output,'failure.png')});}catch{}
  throw error;
}finally{
  await writeFile(path.join(output,'result.json'),JSON.stringify(results,null,2)+'\n');await context.close();
}
