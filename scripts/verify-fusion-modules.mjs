import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir,mkdtemp,realpath,writeFile} from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const root=await realpath(fileURLToPath(new URL('..',import.meta.url))),out=path.join(root,'reports/fusion-modules');
await mkdir(out,{recursive:true});if(process.platform==='win32')assert.match(await realpath(out),/^D:/i);
const profile=await mkdtemp(path.join(out,'browser-'));
const browser=await chromium.launchPersistentContext(profile,{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,viewport:{width:390,height:844},hasTouch:true,downloadsPath:out});
const page=browser.pages()[0],errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));
const snap=()=>page.evaluate(()=>Fusion.getSnapshot());
const shot=name=>page.screenshot({path:path.join(out,name+'.png')});
function pass(s){checks.push(s);console.log('PASS '+s);}
try{
 await page.goto(pathToFileURL(path.join(root,'demos/ruili-fusion/index.html')).href);await page.waitForFunction(()=>window.Fusion);
 await page.locator('#playerName').fill('瑞丽第一户');await page.locator('#startBtn').click();
 await page.locator('#landBtn').click();await page.locator('#placeConfirm').click();await page.locator('[data-action=hut]').click();
 const before=(await snap()).state;
 await page.locator('#house-open').click();await page.locator('[data-house=dai_compound]').click();await page.locator('[data-tier="2"]').click();await shot('mobile-house-selection');
 await page.locator('#house-apply').click();let state=(await snap()).state;assert.equal(state.coins,before.coins);assert.deepEqual(state.home,before.home);assert.equal(state.houseAppearance.styleId,'dai_compound');assert.equal(state.houseAppearance.tier,2);await shot('mobile-house');
 await page.reload();await page.waitForFunction(()=>window.Fusion);assert.deepEqual((await snap()).state.houseAppearance,state.houseAppearance);pass('免费选择大院精式，刷新保留且安币和家当不变');
 await page.locator('#avatar-open').click();await page.locator('#avatar-field-topColor').selectOption('6');await page.locator('#avatar-field-head').selectOption('5');await page.locator('#avatar-field-age').selectOption('2');
 const desc=await page.evaluate(()=>Fusion.avatar.current);await shot('mobile-avatar-selection');await page.locator('#avatar-save').click();
 state=(await snap()).state;assert.deepEqual(state.avatarAppearance,desc);assert.equal(state.coins,before.coins);pass('人物换装存17个目录字段，不扣安币');
 await page.locator('#avatar-open').click();await page.locator('#avatar-field-topColor').selectOption('0');await page.locator('#avatar-cancel').click();assert.deepEqual(await page.evaluate(()=>Fusion.avatar.current),desc);pass('取消试穿恢复已保存的人物');
 await page.reload();await page.waitForFunction(()=>window.Fusion);assert.deepEqual((await snap()).state.avatarAppearance,desc);await page.locator('#gotoTemple').click();await page.locator('#enterBtn').click();assert.deepEqual(await page.evaluate(()=>Fusion.avatar.current),desc);await shot('mobile-temple-avatar');await page.locator('[data-act=exit]').click();pass('刷新和寺院往返沿用同一人物外观');
 await page.setViewportSize({width:1280,height:800});await page.locator('#viewPen').click();await page.waitForTimeout(250);await shot('desktop-house-avatar');
 const sheet=await page.evaluate(()=>{const ids=['thatch_bamboo','tin_stilt','lumber_cabin','veranda_wood','dai_stilt','brick_dai','myanmar_villa','border_shophouse','dai_compound'];
  const cv=document.createElement('canvas');cv.id='house-test-sheet';cv.width=1080;cv.height=930;cv.style='position:fixed;inset:0;z-index:9999;width:1080px;height:930px';document.body.append(cv);const c=cv.getContext('2d');c.fillStyle='#f6f3e8';c.fillRect(0,0,1080,930);const results=[];
  ids.forEach((id,i)=>{for(let t=0;t<3;t++){const p=Fusion.houses.sprites.get({styleId:id,tier:t,seed:'qa'}),x=t*360,y=i*100,s=Math.min(310/p.width,75/p.height);c.drawImage(p.canvas,x+(360-p.width*s)/2,y+3,p.width*s,p.height*s);c.font='13px sans-serif';c.fillStyle='#4d6042';c.fillText(id+' / '+t,x+14,y+94);results.push({id,t,width:p.width,height:p.height,unclipped:p.sourceUnclipped});}});return results;});
 assert.equal(sheet.length,27);assert.ok(sheet.every(s=>s.unclipped&&s.width>20&&s.height>20));await page.locator('#house-test-sheet').screenshot({path:path.join(out,'houses-27.png')});await page.locator('#house-test-sheet').evaluate(e=>e.remove());pass('27种房型均有完整非空绘制，厢房植物金尖未裁剪');
 for(const v of [{width:320,height:568},{width:844,height:390}]){await page.setViewportSize(v);await page.waitForTimeout(150);await page.locator('#avatar-open').click();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot('avatar-'+v.width);await page.locator('#avatar-cancel').click();}
 assert.deepEqual(errors,[]);await writeFile(path.join(out,'result.json'),JSON.stringify({ok:true,checks,errors},null,2));
}catch(e){await shot('failure');await writeFile(path.join(out,'result.json'),JSON.stringify({ok:false,checks,errors,failure:e.stack},null,2));throw e;}
finally{await browser.close();}
