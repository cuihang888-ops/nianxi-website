import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir, realpath, mkdtemp } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const root=await realpath(fileURLToPath(new URL('..',import.meta.url))),out=path.join(root,'reports','world-core');
await mkdir(out,{recursive:true});
if(process.platform==='win32')assert.match(await realpath(out),/^D:/i);
const source=await readFile(path.join(root,'demos/world-core/index.html'),'utf8');
const debug=`window.__world={snapshot:function(){return {
camera:Object.assign({},cam),time:Clock.minutes,need:Object.keys(neededChunks()),chunks:Object.keys(chunks),
bytes:Object.values(chunks).reduce(function(total,ch){return total+ch.canvas.width*ch.canvas.height*4},0),
qualityReady:Object.values(chunks).every(function(ch){return ch.scale===chunkScale(Object.keys(neededChunks()).length)}),
entities:entities.map(function(e){return {id:e.id,kind:e.kind,x:e.x,z:e.z}}),
input:{drag:!!drag,pinch:!!pinch,pointers:pointers.size,keys:Object.assign({},keys)},
coverage:[[-VW/2,-VH/2],[VW/2,-VH/2],[VW/2,VH/2],[-VW/2,VH/2],[0,0]].map(function(p){
 var x=cam.x+p[0]/cam.zoom/TW+p[1]/cam.zoom/TH,z=cam.z+p[1]/cam.zoom/TH-p[0]/cam.zoom/TW;
 for(var i=0;i<8;i++){var h=terrainH(x,z);x=cam.x+p[0]/cam.zoom/TW+(p[1]/cam.zoom+h*EH)/TH;z=cam.z+(p[1]/cam.zoom+h*EH)/TH-p[0]/cam.zoom/TW}
 var ch=chunkOf(x,z);return !!chunks[chunkKey(ch.i,ch.j)]})
}},clock:function(hour){Clock.minutes=hour*60},jump:function(x,z){cam.x=cam.gx=x;cam.z=cam.gz=z},
hash:function(key){var ch=chunks[key];if(!ch)return null;var data=ch.canvas.getContext('2d').getImageData(0,0,ch.canvas.width,ch.canvas.height).data;
var hash=2166136261;for(var i=0;i<data.length;i++)hash=Math.imul(hash^data[i],16777619);return hash>>>0},
hold:function(){window.__heldChunk=Object.values(chunks)[0].canvas},released:function(){return window.__heldChunk.width===0&&window.__heldChunk.height===0},
hidden:function(value){Object.defineProperty(document,'hidden',{configurable:true,get:function(){return value}});document.dispatchEvent(new Event('visibilitychange'))}};\n`;
assert.equal(source.split('function boot(){').length,2);
const testFile=path.join(out,'acceptance.html');await writeFile(testFile,source.replace('function boot(){',debug+'function boot(){'));
const profile=await mkdtemp(path.join(out,'browser-'));
const context=await chromium.launchPersistentContext(profile,{
 executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 headless:true,viewport:{width:1280,height:800},downloadsPath:out,locale:'zh-CN',hasTouch:true,
});
const page=context.pages()[0],result={checks:[],errors:[],memory:[]};
page.on('pageerror',e=>result.errors.push(e.message));
const state=()=>page.evaluate(()=>window.__world.snapshot());
const check=message=>{result.checks.push(message);console.log('PASS',message)};
async function settled(){
 await page.waitForFunction(()=>{
  const s=window.__world.snapshot();return Math.abs(s.camera.zoom-s.camera.gzoom)<.001&&s.qualityReady&&s.need.every(k=>s.chunks.includes(k));
 },null,{timeout:30000});
 await page.waitForTimeout(160);
 const s=await state();assert.ok(s.coverage.every(Boolean),'Terrain covers all four screen corners and center');
 assert.ok(s.chunks.length<=s.need.length+2);assert.ok(s.bytes<=48*1024*1024,'Chunk pixel storage under 48 MiB');
 result.memory.push({width:page.viewportSize().width,height:page.viewportSize().height,zoom:s.camera.zoom,chunks:s.chunks.length,bytes:s.bytes});
}
async function pixels(){
 const colors=await page.evaluate(()=>{
  const c=document.getElementById('c'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
  for(let i=0;i<d.length;i+=128)colors.add([d[i]>>3,d[i+1]>>3,d[i+2]>>3].join(','));return colors.size;
 });assert.ok(colors>20,'Map canvas is nonblank');
}
try{
 await page.goto(pathToFileURL(testFile).href);await settled();await pixels();
 await page.locator('#goPasture').click();await settled();
 assert.equal((await state()).camera.x,-16);
 const animals=(await state()).entities.filter(e=>e.kind==='sheep');await page.waitForTimeout(3500);
 assert.ok((await state()).entities.filter(e=>e.kind==='sheep').some((e,i)=>Math.hypot(e.x-animals[i].x,e.z-animals[i].z)>.01));
 await page.screenshot({path:path.join(out,'desktop-pasture.png')});
 await page.locator('#goTemple').click();await settled();assert.equal((await state()).camera.x,22);
 await page.screenshot({path:path.join(out,'desktop-temple.png')});
 check('Place navigation works; sheep move in a visible rendered world');
 await page.mouse.move(650,400);await page.mouse.down();await page.mouse.move(800,470,{steps:10});await page.mouse.up();await settled();
 assert.notEqual((await state()).camera.x,22);
 await page.keyboard.down('d');await page.waitForTimeout(150);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 const stopped=(await state()).camera.gx;await page.waitForTimeout(150);assert.equal((await state()).camera.gx,stopped);await page.keyboard.up('d');
 await page.evaluate(()=>window.__world.hidden(true));const hidden=await state();await page.waitForTimeout(200);
 assert.equal((await state()).time,hidden.time);await page.evaluate(()=>window.__world.hidden(false));
 check('Drag pans, blur releases keys and background pauses time');
 await page.locator('#goOverview').click();await settled();
 const original=await state(),key=original.chunks.find(k=>k==='0,-1')||original.chunks[0],hash=await page.evaluate(k=>window.__world.hash(k),key);
 await page.evaluate(()=>{window.__world.hold();window.__world.jump(1000,-1000)});await settled();
 assert.ok(await page.evaluate(()=>window.__world.released()));assert.ok(!(await state()).chunks.includes(key));
 await page.locator('#goOverview').click();await settled();assert.equal(await page.evaluate(k=>window.__world.hash(k),key),hash);
 check('Far travel releases old canvases and regenerates identical terrain on return');
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1920,height:1080},{width:3840,height:2160}]){
  await page.setViewportSize(viewport);await page.locator('#goOverview').click();await settled();
  await page.mouse.move(viewport.width/2,viewport.height/2);await page.mouse.wheel(0,5000);await settled();await pixels();
  for(const button of await page.locator('button').all()){
   const b=await button.boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+.1&&b.y+b.height<=viewport.height+.1);
  }
  await page.screenshot({path:path.join(out,`map-${viewport.width}-wide.png`)});
  await page.locator('#goTemple').click();await settled();await page.evaluate(()=>window.__world.clock(22));
  await page.waitForTimeout(100);await pixels();await page.screenshot({path:path.join(out,`map-${viewport.width}-night.png`)});
  await page.evaluate(()=>window.__world.clock(12));check(`${viewport.width}x${viewport.height}: zoomed-out terrain, night rendering and controls pass`);
 }
 await page.setViewportSize({width:390,height:844});await page.locator('#goPasture').click();await settled();
 const cdp=await context.newCDPSession(page),zoom=(await state()).camera.gzoom;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:100,y:350,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:100,y:350,id:1},{x:220,y:350,id:2}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:70,y:350,id:1},{x:270,y:350,id:2}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await settled();assert.ok((await state()).camera.gzoom>zoom);
 const input=(await state()).input;assert.equal(input.drag,false);assert.equal(input.pinch,false);assert.equal(input.pointers,0);
 check('Mobile pinch zoom works and releases all touches');
 assert.deepEqual(result.errors,[]);result.ok=true;
}catch(error){result.ok=false;result.failure=error.stack;await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw error}
finally{await writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2));await context.close()}
