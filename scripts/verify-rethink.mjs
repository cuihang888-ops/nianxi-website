import { chromium } from '@playwright/test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const baseline = process.argv.includes('--baseline');
const dir = path.resolve('reports/ruili-perf');
await mkdir(dir, {recursive:true});
const output = await realpath(dir);
const win = process.platform === 'win32';
const temp = await realpath(win ? 'D:/CodexStorage/temp' : dir);
if (win) for (const location of [output,temp]) assert.match(location, /^D:/i);
const bundle = 'demos/anheli-rethink/play.html';
const source = baseline ? path.join(output,'4675344.html') : await realpath(bundle);
if (baseline) await writeFile(source,execFileSync('git',['show',`4675344ddbf8ceed71f4d72e47063adb53353411:${bundle}`],{maxBuffer:4000000}));
const url = pathToFileURL(source).href;
const results = [];
const failures=[];
function checkPeak(width,view,peak){
  const budget=width<1000?{calls:150,triangles:300000,geometries:200,textures:40}:{calls:300,triangles:750000};
  for(const [key,limit] of Object.entries(budget)){
    if(peak[key]>limit)failures.push(`${width} ${view} ${key}: ${peak[key]} > ${limit}`);
  }
  const row={width,view,...peak};results.push(row);console.log(row);
}

// Cover expensive intermediate frames too, not just the settled presets.
function monitor(){
  const peak=window.framePeak={calls:0,triangles:0,geometries:0,textures:0,frames:0};
  function sample(){
    if(peak!==window.framePeak)return;
    const {render,memory}=__rethink.renderer.info;
    peak.calls=Math.max(peak.calls,render.calls);peak.triangles=Math.max(peak.triangles,render.triangles);
    peak.geometries=Math.max(peak.geometries,memory.geometries);peak.textures=Math.max(peak.textures,memory.textures);
    peak.frames++;requestAnimationFrame(sample);
  }
  sample();
}
async function sweep(){
  const {rig}=__rethink;
  const test=async(d,y,p,x,z)=>{
    rig.dist=rig.goalDist=d;rig.yaw=rig.goalYaw=y;rig.pitch=rig.goalPitch=p;
    rig.goalTarget.set(x,1.6,z);rig.target.copy(rig.goalTarget);
    await new Promise(requestAnimationFrame);
  };
  for(const d of [15,35,65,110,210,300,430,600,900,1900]){
    for(const y of [0,.55,1.57,3.14,4.71])for(const p of [.34,1.05])await test(d,y,p,0,-57);
  }
  for(let i=0;i<25;i++)await test(15+625*i/24,.55,.34+.58*i/24,-300*i/24,-57+357*i/24);
  for(const [x,z] of [[-118,128],[-620,-430],[640,-520],[-90,-60],[90,-60],[310,100]]){
    for(const d of [15,60,150,300,600])for(const y of [0,1.57,4.71])await test(d,y,.33,x,z);
  }
  for(const d of [159,161,419,421,159])for(const x of [-129,-127,0,127,129])await test(d,1.57,.46,x,-57);
  return window.framePeak;
}
for (const [width,height,deviceScaleFactor] of [[390,844,3],[1366,768,1]]) {
  const prefix = path.join(output,`${baseline?'before':'after'}-${width}`);
  const context = await chromium.launchPersistentContext(await mkdtemp(path.join(temp,'rethink-')),{
    executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (win?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),
    headless:true,viewport:{width,height},deviceScaleFactor,hasTouch:true,downloadsPath:output,
    args:win?['--use-angle=d3d11','--disable-software-rasterizer','--disable-background-timer-throttling']:[],
  });
  const page=context.pages()[0];
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  try {
    await page.goto(url);
    await page.waitForFunction(()=>!!window.__rethink);
    if(!baseline)await page.evaluate(monitor);
    for (const view of ['market','farm','overview']) {
      if (view!=='market') await page.locator(`[data-view=${view}]`).tap();
      await page.waitForFunction(()=>Math.abs(__rethink.rig.dist-__rethink.rig.goalDist)<.25);
      await page.waitForTimeout(700);
      const stats=await page.evaluate(async()=>{
        const {renderer,scene}=__rethink;
        const times=[],calls=[],tris=[];
        const next=()=>new Promise(requestAnimationFrame);
        const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
        let last=await next();
        for(let i=0;i<48;i++){
          const now=await next();times.push(now-last);last=now;
          calls.push(renderer.info.render.calls);tris.push(renderer.info.render.triangles);
        }
        const median=(list,p=.5)=>list.sort((a,b)=>a-b)[Math.floor(list.length*p)];
        const pixels=document.createElement('canvas').getContext('2d');
        pixels.drawImage(renderer.domElement,0,0,120,80);
        const colors=new Set(new Uint32Array(pixels.getImageData(0,0,120,80).data.buffer)).size;
        return {calls:median(calls),triangles:median(tris),fps:+(48000/times.reduce((a,b)=>a+b,0)).toFixed(1),
          p95ms:+median(times,.95).toFixed(1),colors,objects:scene.children.length,geometries:renderer.info.memory.geometries,
          textures:renderer.info.memory.textures,dpr:renderer.getPixelRatio(),gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
      });
      const row={width,view,...stats};results.push(row);console.log(row);
      await page.screenshot({path:`${prefix}-${view}.png`,scale:'css'});
      assert.ok(stats.colors>20 && stats.calls>0);
    }
    await page.locator('[data-view=market]').tap();
    await page.waitForFunction(()=>__rethink.rig.dist<15.1);
    const start=await page.evaluate(()=>__rethink.rig.goalYaw);
    await page.mouse.move(width*.25,height*.48);await page.mouse.down();
    await page.evaluate(()=>{
      const samples=window.dragSamples=[];
      function tick(now){samples.push(now);if(window.dragSamples)requestAnimationFrame(tick);}
      requestAnimationFrame(tick);
    });
    await page.mouse.move(width*.7,height*.51,{steps:55});await page.mouse.up();
    const drag=await page.evaluate(()=>{
      const frames=window.dragSamples;window.dragSamples=null;
      const delta=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
      return {fps:+(1000*delta.length/(frames.at(-1)-frames[0])).toFixed(1),p95ms:+delta[Math.floor(delta.length*.95)].toFixed(1)};
    });
    console.log('drag',width,drag);results.push({width,view:'drag',...drag});
    await page.mouse.wheel(0,280*deviceScaleFactor);
    await page.waitForFunction(yaw=>__rethink.rig.goalYaw!==yaw&&__rethink.rig.goalDist>17,start);
    if (!baseline) {
      const movement=await page.evaluate(async()=>{
        const {flock,streetLife}=__rethink;
        const x=flock[0].group.position.x,walker=streetLife.find(p=>p.kind==='walk').g;
        const origin=walker.position.x;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return [flock.length,streetLife.length,flock[0].group.position.x!==x,walker.position.x!==origin];
      });
      assert.deepEqual(movement,[14,104,true,true]);
      await page.locator('[data-view=market]').tap();
      await page.waitForFunction(()=>__rethink.rig.dist<15.1);
      const pos=await page.evaluate(()=>__trial.player.position.toArray());
      if(width===390){
        const cdp=await context.newCDPSession(page);
        const gesture=(type,r)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:r?
          [{id:0,x:195-r,y:410},{id:1,x:195+r,y:410}]:[]});
        await gesture('touchStart',90);
        await gesture('touchMove',72);await gesture('touchMove',36);await gesture('touchEnd');
        await page.waitForFunction(()=>__rethink.rig.dist>18);
        assert.deepEqual(await page.evaluate(()=>__trial.player.position.toArray()),pos);
        await page.locator('[data-view=market]').tap();
        await page.waitForFunction(()=>__rethink.rig.dist<15.1);
      }
      await page.touchscreen.tap(Math.round(width*.37),Math.round(height*.43));
      await page.waitForFunction(p=>__trial.player.position.distanceToSquared({x:p[0],y:p[1],z:p[2]})>1,pos);
      const action=async name=>page.locator(`[data-act=${name}]`).tap();
      const state=()=>page.evaluate(()=>__trial.state());
      await action('draw');await action('cancel');assert.equal((await state()).coins,10000);
      await action('draw');
      // Point the survey camera at the open eastern plain. All plot actions
      // below, including walking into the polygon, are actual touch events.
      await page.evaluate(()=>{
        const {rig}=__rethink;rig.target.set(310,1,100);rig.goalTarget.copy(rig.target);
        rig.dist=rig.goalDist=135;rig.pitch=rig.goalPitch=1.16;rig.yaw=rig.goalYaw=0;
      });
      const tap=(x,z)=>page.touchscreen.tap(width/2+x,height/2+z);
      await tap(-138,-120);await tap(138,-120);await tap(138,120);await action('undo');
      await tap(138,120);await tap(-138,120);
      const price=await page.locator('#cost').textContent();
      await page.locator('#fence').uncheck();assert.notEqual(await page.locator('#cost').textContent(),price);
      await page.locator('#fence').check();
      await page.screenshot({path:`${prefix}-quote.png`,scale:'css'});
      await action('finish');
      const {land,treasury}=await state();
      assert.equal(land.pts.length,4);assert.equal(land.fenced,true);
      assert.equal((await state()).coins,10000-treasury);
      assert.equal(treasury,await page.evaluate(()=>__trial.quote(__trial.state().land.pts).total));
      await tap(0,0);
      await page.waitForFunction(()=>Math.hypot(__trial.player.position.x-310,__trial.player.position.z-100)<2);
      await action('zone-plant');await action('zone-stock');await action('zone-house');
      assert.equal((await state()).zones.length,2);assert.ok((await state()).house);
      await action('plant');
      const cash=+(10000-treasury-2600-land.mu*18).toFixed(2);
      assert.equal((await state()).coins,cash);
      await page.waitForTimeout(900);
      await page.screenshot({path:`${prefix}-house.png`,scale:'css'});
      checkPeak(width,'presets+drag',await page.evaluate(()=>window.framePeak));
      await page.reload();await page.waitForFunction(()=>!!window.__trial);
      await page.evaluate(monitor);
      assert.equal((await state()).crops,land.mu);assert.deepEqual((await state()).land,land);
      assert.ok((await state()).house);assert.equal((await state()).zones.length,2);
      await action('home');await page.waitForFunction(()=>Math.abs(__rethink.rig.dist-__rethink.rig.goalDist)<.1);
      await action('harvest');assert.equal((await state()).inventory,0);
      await page.clock.setFixedTime(new Date((await state()).readyAt+500));
      await action('harvest');assert.equal((await state()).inventory,+(land.mu*3).toFixed(2));
      await action('sell');await action('study');await action('job');await action('rest');
      assert.equal((await state()).coins,+(cash+land.mu*66-200+66).toFixed(2));assert.equal((await state()).energy,100);
      assert.equal((await state()).treasury,treasury+100);
      checkPeak(width,'reload+economy',await page.evaluate(()=>window.framePeak));
      for(const [w,h] of width===390?[[390,844],[844,390],[430,932],[932,430]]:[[width,height]]){
        await page.setViewportSize({width:w,height:h});
        await page.evaluate(monitor);
        const peak=await page.evaluate(sweep);
        assert.ok(peak.frames>=240);
        checkPeak(w,'sweep',peak);
        await page.locator('[data-view=market]').tap();
        await page.waitForFunction(()=>__rethink.rig.dist<15.1);
        if(w===844)await page.screenshot({path:path.join(output,'after-844-market.png'),scale:'css'});
      }
      for(const [w,h] of [[width,height],[320,568],[844,390]]){
        await page.setViewportSize({width:w,height:h});
        const overlaps=await page.evaluate(()=>{
          const boxes=Array.from(document.querySelectorAll('.hud,#minimap,#scale-readout,button'),el=>el.getBoundingClientRect());
          return boxes.some((a,i)=>a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight||boxes.slice(i+1).some(b=>
            a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top));
        });
        assert.equal(overlaps,false,`HUD overlapped at ${w}x${h}`);
      }
      await action('sellhouse');assert.equal((await state()).house,null);
      assert.deepEqual(errors,[]);
      console.log('PASS walk, draw, undo, fence, buy, zone, build, plant, reload, harvest, sell, study, work, rest, sellhouse');
    }
  } finally {await context.close();}
}
await writeFile(path.join(output,baseline?'before.json':'after.json'),JSON.stringify(results,null,2)+'\n');
assert.deepEqual(failures,[],'Frame budget exceeded: '+failures.join(', '));
