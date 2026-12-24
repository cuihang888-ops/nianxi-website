import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir,mkdtemp,realpath,writeFile} from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const root=await realpath(fileURLToPath(new URL('..',import.meta.url))),out=path.join(root,'reports/ruili-fusion');
await mkdir(out,{recursive:true});if(process.platform==='win32')assert.match(await realpath(out),/^D:/i);
const profile=await mkdtemp(path.join(out,'browser-'));
const browser=await chromium.launchPersistentContext(profile,{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,viewport:{width:390,height:844},hasTouch:true,downloadsPath:out});
const page=browser.pages()[0],errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>window.Fusion.getSnapshot());
async function shot(name){await page.screenshot({path:path.join(out,name+'.png')});}
function pass(message){checks.push(message);console.log('PASS '+message);}
async function visible(){const s=await snap();assert.ok(s.player.finite,'player finite');const b=s.player.screen,v=page.viewportSize();assert.ok(b.x>=0&&b.x<=v.width&&b.y>=90&&b.y<=v.height-100,'player stays on screen');}
try{
 await page.goto(pathToFileURL(path.join(root,'demos/ruili-fusion/index.html')).href);await page.waitForFunction(()=>window.Fusion);await page.waitForTimeout(500);
 await shot('mobile-welcome');assert.equal((await snap()).state.coins,1000);
 await page.locator('#playerName').fill('年禧大户');await page.locator('#startBtn').click();await visible();
 await shot('mobile-pasture');
 await page.locator('#landBtn').click();await page.locator('#placeConfirm').click();assert.equal((await snap()).state.coins,400);
 await page.locator('[data-action=hut]').click();await page.locator('[data-action=field]').click();await page.locator('[data-action=plant]').click();await page.locator('[data-action=sheep]').click();
 assert.equal((await snap()).state.coins,68);assert.equal((await snap()).state.home.animals,1);await page.locator('#farmClose').click();await page.locator('#viewPen').click();await page.waitForTimeout(500);await visible();await shot('mobile-home');
 pass('实际点击取名、安家、小屋、菜地、种菜、领养，价格与余额正确');
 const own=await page.evaluate(()=>{const s=Fusion.ownedSheep[0];return worldToScreen(s.x,s.z)});await page.mouse.click(own.x,own.y);await page.locator('#nameInput').fill('我的绵绵');await page.locator('#hatWrap .hat').nth(3).click();await page.locator('#doneBtn').click();assert.ok((await snap()).state.sheep.some(s=>s.id===11&&s.name==='我的绵绵'));pass('自家领养的小羊也能直接点击取名配饰');
 await page.waitForTimeout(400); // allow the wardrobe's slide-out transition to finish
 // Real canvas click walking: the character must move and remain visible.
 const start=(await snap()).player;const target=await page.evaluate(()=>worldToScreen(player.x+3,player.z+1));await page.mouse.click(target.x,target.y);await page.waitForTimeout(900);await visible();const moved=(await snap()).player;assert.ok(Math.hypot(moved.x-start.x,moved.z-start.z)>.5);pass('实际点地移动后人物仍在镜头内');
 await page.locator('#gotoPen').click();await page.waitForTimeout(200);await visible();
 await page.evaluate(()=>{const s=window.sheep[0];const p=window.worldToScreen(s.x,s.z);window.__sheepPoint=p;});
 const sheepPoint=await page.evaluate(()=>window.__sheepPoint);await page.mouse.click(sheepPoint.x,sheepPoint.y);await page.waitForTimeout(200);
 // Sheep foot hit may be just outside screen; use a visible one if needed.
 if(!await page.locator('#panel').evaluate(e=>e.classList.contains('open'))){const p=await page.evaluate(()=>{const s=window.sheep.find(s=>{const p=worldToScreen(s.x,s.z);return p.x>20&&p.x<view.w-20&&p.y>130&&p.y<view.h-120});return s?worldToScreen(s.x,s.z):null;});assert.ok(p);await page.mouse.click(p.x,p.y);}
 await page.locator('#nameInput').fill('绵绵');await page.locator('#swWrap .sw').nth(3).click();await page.locator('#hatWrap .hat').nth(3).click();await page.locator('#doneBtn').click();assert.ok((await snap()).state.sheep.some(s=>s.name==='绵绵'));pass('画面点羊可取名换色配饰并保存');
 await page.locator('#gotoTemple').click();await page.waitForTimeout(200);await visible();await page.locator('#enterBtn').click();await page.waitForTimeout(300);assert.equal((await snap()).mode,'temple');
 await page.locator('[data-act=sit]').click();await page.mouse.click(175,450);await page.waitForTimeout(600);await visible();
 await page.locator('[data-act=fish]').click();await page.locator('#fusionKnot').click();await page.waitForTimeout(900);assert.equal((await snap()).state.temple.knots,1);await shot('mobile-temple');
 const t=await page.evaluate(()=>({x:temple.tx,z:temple.tz,sitting:temple.sitting}));assert.ok(Number.isFinite(t.x)&&Number.isFinite(t.z));assert.equal(t.sitting,false);
 await page.locator('[data-act=exit]').click();await visible();assert.ok(Math.abs((await snap()).player.x+50)<.01);pass('寺院点击行走不丢人物，木鱼红结与原路返回正常');
 await page.locator('#viewPen').click();const before=await snap();await page.waitForTimeout(2600);await page.reload();await page.waitForFunction(()=>window.Fusion);await visible();const after=await snap();assert.deepEqual(after.state.home,before.state.home);assert.equal(after.state.name,'年禧大户');assert.equal(after.state.coins,68);assert.equal(after.state.temple.knots,1);pass('刷新保留家、余额、作物时钟、小羊与红结');
 for(const size of [{width:1280,height:800},{width:320,height:568},{width:844,height:390}]){await page.setViewportSize(size);await page.waitForTimeout(450);await visible();await shot('world-'+size.width);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 pass('桌面、窄屏和横屏人物可见且无页面溢出');
 const boxes=await page.evaluate(()=>({map:document.getElementById('fusion-minimap').getBoundingClientRect().toJSON(),dock:document.getElementById('dock').getBoundingClientRect().toJSON()}));assert.ok(boxes.map.bottom<=boxes.dock.top,'minimap tools above dock');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);
 await page.evaluate(()=>Fusion.routeTo(-110,-2));
 for(let i=0;i<12;i++){await page.waitForTimeout(400);await visible();}
 const arrived=(await snap()).player;assert.ok(Math.hypot(arrived.x+110,arrived.z+2)<2,'home to sheep pen route through gate');pass('同一人物从家走进羊圈，绕障且全程可见');
 const ready=(await snap()).state.home.plantedAt+75000;const remaining=ready-Date.now();if(remaining>0)await page.waitForTimeout(remaining+100);
 await page.locator('#farmBtn').click();await page.locator('[data-action=harvest]').click();await page.locator('[data-action=collect]').click();assert.equal((await snap()).state.home.basket.carrot,8);assert.ok((await snap()).state.home.basket.wool>=1);await page.locator('[data-action=sell]').click();assert.ok((await snap()).state.coins>68);await page.locator('#farmClose').click();pass('真实等待成熟，收萝卜和羊毛到背篓并出售');
 await page.locator('#viewPen').click();await page.waitForTimeout(2600);await shot('mobile-home');
 assert.deepEqual(errors,[]);await writeFile(path.join(out,'result.json'),JSON.stringify({ok:true,checks,errors},null,2));
}catch(e){await shot('failure');await writeFile(path.join(out,'result.json'),JSON.stringify({ok:false,checks,errors,failure:e.stack},null,2));throw e;}
finally{await browser.close();}
