import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,realpath} from 'node:fs/promises';
import path from 'node:path';
import {trialSave} from '../demos/anheli-rethink/wechat-save.js';

const win=process.platform==='win32';
const root=await realpath('.');
const temp=await realpath(win?'D:/CodexStorage/temp':root);
const dir=path.join(root,'reports','ruili-perf');
if(win)for(const location of [root,temp])assert.match(location,/^D:/i);
await mkdir(dir,{recursive:true});assert.equal(await realpath(dir),dir);
const bundle=await realpath('dist/wechat-rethink-reset/game.js');
const legacy=['anheli-independent-yard-survival-v1','anheli-independent-yard-survival-v1-city-v1',
  'anheli-ruili-exploration-v1','anheli-villagers-v1'];
const key='anheli-template-trial-v1';
const stale=JSON.stringify({coins:1891,energy:35,education:2,land:{mu:12},house:{x:4,z:5}});
const seed=Object.fromEntries([...legacy,key].map(k=>[k,stale]));seed.preferences='keep';
for(const [envVersion,enabled] of [['release',true],['develop',false],[undefined,true]]){
  const save=trialSave({getAccountInfoSync:()=>({miniProgram:{envVersion}}),getStorageSync:k=>seed[k]},enabled);
  assert.equal(save.load(key).coins,1891);save.ready({coins:10000});
}

function mount({data,top,bottom}){
  document.body.style.margin='0';
  const wx=window.wx={__test:true,storage:data,errors:[],events:{},
    getAccountInfoSync:()=>({miniProgram:{envVersion:'develop'}}),
    getStorageSync:k=>data[k]??'',setStorageSync:(k,v)=>data[k]=v,removeStorageSync:k=>delete data[k],
    getWindowInfo:()=>({windowWidth:innerWidth,windowHeight:innerHeight,pixelRatio:devicePixelRatio,safeArea:{top,bottom:innerHeight-bottom}}),
    getMenuButtonBoundingClientRect:()=>({bottom:top+36}),
    showModal:args=>wx.errors.push(args),
    createCanvas(){
      const c=document.createElement('canvas');
      if(!wx.screen){
        wx.screen=c;document.body.append(c);c.style.cssText='width:100vw;height:100vh;display:block;touch-action:none';
      }
      return c;
    },
  };
  // Exercise fallback paths used by older game canvases.
  for(const name of ['roundRect','ellipse','setLineDash'])CanvasRenderingContext2D.prototype[name]=undefined;
  for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize']){
    wx['on'+name]=fn=>{
      wx.events[name]=fn;
      if(name.startsWith('Touch'))document.addEventListener(name.toLowerCase(),fn);
    };
  }
}
const context=await chromium.launchPersistentContext(await mkdtemp(path.join(temp,'ruili-wx-')),{
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(win?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),
  headless:true,viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,downloadsPath:dir,
  args:win?['--use-angle=d3d11','--disable-software-rasterizer']:[],
});
const errors=[];
try{
  const page=context.pages()[0];page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const state=()=>page.evaluate(()=>wx.__ruili.trial.state());
  const shot=name=>page.screenshot({path:path.join(dir,'wx-'+name+'.png'),scale:'css'});
  async function start(data,width=390,height=844){
    await page.goto('about:blank');await page.setViewportSize({width,height});
    await page.evaluate(mount,{data,top:width===320?20:54,bottom:width===320?0:34});
    await page.addScriptTag({path:bundle});await frame();
    assert.deepEqual(await page.evaluate(()=>wx.errors),[]);assert.deepEqual(errors,[]);
    await page.waitForFunction(()=>wx.__ruili?.world.renderer.info.render.frame>5);
    const check=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      const ctx=document.createElement('canvas').getContext('2d');
      ctx.drawImage(wx.screen,0,wx.screen.height*.3,wx.screen.width,wx.screen.height*.38,0,0,120,80);
      const colors=new Set(new Uint32Array(ctx.getImageData(0,0,120,80).data.buffer)).size;
      const {calls,triangles}=wx.__ruili.world.renderer.info.render;
      resolve({colors,calls,triangles});
    })));
    console.log(width,check);assert.ok(check.colors>60&&check.calls>5&&check.calls<=150&&check.triangles<=300000);
  }
  const tap=async id=>{
    const boxes=await page.evaluate(()=>wx.__ruili.hud().boxes);
    const b=boxes.find(b=>b.id===id);assert.ok(b&&!b.disabled,'Missing or disabled: '+id);
    assert.ok(boxes.every(b=>b.x>=0&&b.y>=0&&b.x+b.w<=page.viewportSize().width&&b.y+b.h<=page.viewportSize().height));
    await page.touchscreen.tap(b.x+b.w/2,b.y+b.h/2);await frame();
  };
  await start(seed);
  const opening=await state();assert.equal(opening.coins,10000);assert.equal(opening.house,null);
  assert.equal(opening.land,null);assert.equal(opening.energy,100);assert.equal(opening.education,0);
  const cleared=await page.evaluate(()=>wx.storage);
  assert.equal(cleared.preferences,'keep');for(const k of legacy)assert.equal(cleared[k],undefined);
  assert.equal(JSON.parse(cleared[key]).coins,10000);await shot('market');
  const cdp=await context.newCDPSession(page);
  const pinch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{id:0,x:195-d,y:400},{id:1,x:195+d,y:400}]:[]});
  await pinch('touchStart',100);await pinch('touchMove',60);await pinch('touchMove',42);await pinch('touchEnd');
  await page.waitForFunction(()=>wx.__ruili.world.rig.goalDist>21);
  await tap('overview');await page.waitForFunction(()=>wx.__ruili.world.rig.dist>1900);
  await tap('farm');await page.waitForFunction(()=>{
    const {rig}=wx.__ruili.world;return wx.__ruili.hud().selected==='farm'&&Math.abs(rig.dist-rig.goalDist)<.2;
  });
  await tap('market');await page.waitForFunction(()=>wx.__ruili.world.rig.dist<15.1);
  const x=await page.evaluate(()=>wx.__ruili.trial.player.position.x);
  await page.touchscreen.tap(135,370);await page.waitForFunction(x=>Math.abs(wx.__ruili.trial.player.position.x-x)>.15,x);
  await tap('study');await tap('job');assert.equal((await state()).coins,9866);
  await tap('draw');await tap('cancel');await tap('farm');await tap('draw');
  await page.waitForFunction(()=>Math.abs(wx.__ruili.world.rig.dist-300)<.1);
  for(const [px,py] of [[114,340],[276,340],[276,504],[114,504]])await page.touchscreen.tap(px,py);
  await frame();await tap('undo');await page.touchscreen.tap(114,504);await frame();
  const price=await page.evaluate(()=>wx.__ruili.hud().price);console.log(price);
  await tap('fence');assert.notEqual(await page.evaluate(()=>wx.__ruili.hud().price),price);
  await tap('fence');await shot('buy');await tap('finish');
  const bought=await state();assert.equal(bought.land.pts.length,4);assert.equal(bought.land.fenced,true);
  assert.equal(bought.coins,9866-(bought.treasury-100));
  await page.evaluate(()=>wx.events.Hide());
  await frame();const n=await page.evaluate(()=>wx.__ruili.world.renderer.info.render.frame);
  await frame();assert.equal(await page.evaluate(()=>wx.__ruili.world.renderer.info.render.frame),n);
  await page.evaluate(()=>wx.events.Show());await frame();assert.ok(await page.evaluate(()=>wx.__ruili.world.renderer.info.render.frame)>n);
  const continued=await page.evaluate(()=>wx.storage);
  await start(continued,320,568);assert.deepEqual(await state(),bought);
  await tap('home');await tap('plant');assert.equal((await state()).crops,bought.land.mu);
  await shot('rejoin');assert.deepEqual(await page.evaluate(()=>wx.errors),[]);assert.deepEqual(errors,[]);
  console.log('PASS: old 1891 -> 10000 once, unrelated keys intact, controls, pinch, walk, study, work, land & fence, pause, rejoin at',bought.coins,'and plant');
}finally{await context.close();}
