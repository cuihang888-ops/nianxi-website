import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir, realpath, mkdtemp } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root=await realpath(fileURLToPath(new URL('..',import.meta.url)));
const out=path.join(root,'reports','temple-demo');
await mkdir(out,{recursive:true});
if(process.platform==='win32')assert.match(await realpath(out),/^D:/i);
const source=await readFile(path.join(root,'demos/shansi-temple/index.html'),'utf8');
const debug=`window.__temple={snapshot:function(){return {
  started:started,player:JSON.parse(JSON.stringify(player)),camera:JSON.parse(JSON.stringify(camGoal)),
  counters:Object.assign({},counters),npcs:JSON.parse(JSON.stringify(npcs)),
  audio:actx?{state:actx.state,gain:master.gain.value}:null,
  inputs:{keys:Object.assign({},keys),stick:!!stick,drag:!!drag,pinch:!!pinch},
  projection:project(player.x,0,player.z),roof:project(0,6.25,-11.5)
}},advance:function(seconds){for(var elapsed=0;elapsed<seconds;elapsed+=.05){tNow+=.05;update(.05)}},
setHidden:function(hidden){Object.defineProperty(document,'hidden',{configurable:true,get:function(){return hidden}});document.dispatchEvent(new Event('visibilitychange'))},
measureAudio:function(){if(!actx)return Promise.resolve(0);var analyser=actx.createAnalyser();analyser.fftSize=2048;master.connect(analyser);
return new Promise(function(resolve){setTimeout(function(){var samples=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(samples);
master.disconnect(analyser);resolve(Math.max.apply(null,Array.from(samples).map(Math.abs)))},60)})}};\n`;
assert.equal(source.split('function boot(){').length,2);
const testFile=path.join(out,'acceptance.html');
await writeFile(testFile,source.replace('function boot(){',debug+'function boot(){'));
const profile=await mkdtemp(path.join(out,'browser-'));
const context=await chromium.launchPersistentContext(profile,{
 executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 headless:true,viewport:{width:1280,height:800},downloadsPath:out,locale:'zh-CN',hasTouch:true,
});
const page=context.pages()[0],result={checks:[],errors:[]};
page.on('pageerror',e=>result.errors.push(e.message));
const state=()=>page.evaluate(()=>window.__temple.snapshot());
const action=name=>page.locator(`[data-act="${name}"]`).click();
const advance=seconds=>page.evaluate(s=>window.__temple.advance(s),seconds);
const check=message=>{result.checks.push(message);console.log('PASS',message)};
async function canvasPixels(){
 const stats=await page.evaluate(()=>{
  const c=document.getElementById('c'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
  let light=0;
  for(let i=0;i<d.length;i+=64){colors.add([d[i]>>4,d[i+1]>>4,d[i+2]>>4].join(','));if(d[i]+d[i+1]+d[i+2]>200)light++}
  return {colors:colors.size,light:light/(d.length/64)};
 });
 assert.ok(stats.colors>35&&stats.light>.2,'Visible varied temple canvas');
}
try{
 await page.goto(pathToFileURL(testFile).href);
 await page.waitForFunction(()=>!!window.__temple);
 await page.keyboard.press('2');assert.equal((await state()).counters.bow,0);
 await page.locator('#enterBtn').click();await page.waitForTimeout(1700);
 await canvasPixels();
 const start=await state();
 await page.keyboard.down('w');await page.waitForTimeout(350);await page.keyboard.up('w');
 assert.ok((await state()).player.z<start.player.z);assert.equal((await state()).player.face,'back');
 await page.keyboard.down('s');await page.waitForTimeout(250);await page.keyboard.up('s');
 assert.equal((await state()).player.face,'front');
 check('Enter temple, visible canvas and correct walking direction');
 await action('pray');assert.ok((await state()).player.pray>.5);
 await action('sit');await advance(120);
 assert.ok((await state()).player.sit>.99);assert.equal((await state()).player.sitGoal,1);
 await page.screenshot({path:path.join(out,'desktop-sitting.png')});
 await action('bow');const bowed=await state();
 assert.equal(bowed.player.sitGoal,0);assert.equal(bowed.player.sit,0);assert.ok(bowed.player.bowT>0);
 await page.screenshot({path:path.join(out,'desktop-bow.png')});
 await advance(1);assert.equal((await state()).player.bowT,0);
 check('Prayer and indefinite sitting work; bowing exits sitting cleanly');
 await action('beads');const beadBefore=await state();await page.waitForTimeout(180);
 const beadAfter=await state();assert.ok(beadAfter.player.beadPhase>beadBefore.player.beadPhase);
 assert.ok(beadAfter.player.beads>.5);
 await page.screenshot({path:path.join(out,'desktop-beads.png')});
 for(let i=1;i<108;i++)await action('beads');
 assert.equal(await page.locator('#countNum').textContent(),'108');
 await action('beads');assert.equal(await page.locator('#countNum').textContent(),'1');
 for(let i=1;i<109;i++){await advance(.6);await action('bow')}
 assert.equal((await state()).counters.bow,109);
 assert.equal(await page.locator('#countNum').textContent(),'1');
 check('Visible bead animation and both 108-count cycles wrap to 1');
 await action('fish');assert.ok((await state()).player.fishAnim>0);
 assert.ok(await page.evaluate(()=>window.__temple.measureAudio())>.001,'Wooden-fish output has samples');
 await page.screenshot({path:path.join(out,'desktop-wooden-fish.png')});
 await page.locator('#soundBtn').click();await page.waitForTimeout(120);
 assert.equal((await state()).audio.gain,0);assert.equal((await state()).audio.state,'suspended');
 await action('fish');assert.equal((await state()).audio.state,'suspended');
 await page.locator('#soundBtn').click();await page.waitForTimeout(100);
 assert.equal((await state()).audio.state,'running');
 check('Wooden-fish audio has output; mute stays silent through actions and resumes');
 await page.keyboard.down('w');await page.waitForTimeout(100);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 const stopped=(await state()).player.z;await page.waitForTimeout(200);
 assert.equal((await state()).player.z,stopped);await page.keyboard.up('w');
 await page.evaluate(()=>window.__temple.setHidden(true));await page.waitForTimeout(100);
 assert.equal((await state()).audio.state,'suspended');
 const hidden=await state();await page.waitForTimeout(250);assert.deepEqual((await state()).player,hidden.player);
  await page.keyboard.press('4');assert.equal((await state()).counters.beads,hidden.counters.beads);
 await page.evaluate(()=>window.__temple.setHidden(false));await page.waitForTimeout(100);
 assert.equal((await state()).audio.state,'running');
 const target=(await state()).npcs.find(n=>n.kind==='walk').tz;
 let reversed=false;
 for(let i=0;i<60;i++){await advance(1);if((await state()).npcs.find(n=>n.kind==='walk').tz!==target){reversed=true;break}}
 assert.ok(reversed);check('Blur clears movement, background pauses audio and simulation, NPCs turn around');
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.waitForTimeout(250);await canvasPixels();
  const buttons=await page.locator('.act').all();
  for(const button of buttons){const b=await button.boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+.1&&b.y+b.height<=viewport.height+.1)}
  const p=(await state()).projection;assert.ok(p.x>0&&p.x<viewport.width&&p.y>0&&p.y<viewport.height);
  assert.ok((await state()).roof.y>0,'Temple roof remains inside viewport');
  await action('sit');await advance(2);
  await page.screenshot({path:path.join(out,`mobile-${viewport.width}.png`)});
  await action('sit');check(`${viewport.width}x${viewport.height}: player and all actions fit`);
 }
 await page.setViewportSize({width:390,height:844});
 const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:65,y:580,id:1}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:65,y:520,id:1}]});
 const moving=await state();await page.waitForTimeout(220);assert.ok((await state()).player.z<moving.player.z);
 const zoom=(await state()).camera.dist;
 const one={x:65,y:520,id:1},two={x:275,y:520,id:2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[one,two]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[one,{...two,x:180}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.ok((await state()).camera.dist>zoom);
 const inputs=(await state()).inputs;
 assert.ok(Object.values(inputs.keys).every(value=>!value));
 assert.equal(inputs.stick,false);assert.equal(inputs.drag,false);assert.equal(inputs.pinch,false);
 check('Mobile joystick moves; two-finger zoom clears gesture state');
 assert.deepEqual(result.errors,[]);result.ok=true;
}catch(error){result.ok=false;result.failure=error.stack;await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw error}
finally{await writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2));await context.close()}
