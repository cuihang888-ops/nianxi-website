import { createFusionProgress } from '../src/open-world/fusion-progress.js';
import { createSheepSpriteFactory } from '../src/open-world/sheep-sprites.js';
import { installFusionControls } from '../src/open-world/fusion-controls.js';
import { installFusionTemple } from '../src/open-world/fusion-temple.js';
import { installFusionHouses } from '../src/open-world/fusion-houses.js';
import { installFusionAvatar } from '../src/open-world/fusion-avatar.js';

const G = window, $ = id => document.getElementById(id);
const templePoint = { x: -50, z: -65 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const style = document.createElement('style');
style.textContent = `
 #hud{padding:calc(7px + env(safe-area-inset-top)) 10px 7px;gap:5px}
 #hud .ttl{font-size:17px}#hud small{font-size:11px;font-weight:400;letter-spacing:0}
 #wallet{font-size:13px;font-weight:700;color:#8a6539;white-space:nowrap}
 #zone{font-size:11px;padding:4px 7px;max-width:190px;overflow:hidden;text-overflow:ellipsis}
 #compass{width:34px;height:34px}.tbtn{min-height:34px;padding:5px 10px}
 #hint{top:94px;bottom:auto;left:50%;transform:translateX(-50%);max-width:96vw;white-space:normal;text-align:center;border-radius:12px;font-size:11px;padding:5px 10px}
 #saveNote{bottom:70px}#toast{white-space:normal;text-align:center;top:145px;bottom:auto;width:max-content;max-width:90vw;z-index:90}
 #dock{position:fixed;bottom:0;left:0;right:0;z-index:36;display:flex;gap:6px;padding:9px 10px calc(9px + env(safe-area-inset-bottom));justify-content:center;background:rgba(251,248,240,.94);border-top:1px solid #c8d7b0}
 #dock button{font:inherit;font-size:13px;padding:9px 13px;border:1px solid #c8d7b0;border-radius:13px;background:#fffdf5;color:#526d40;min-height:40px}
 #dock button.primary,.fusion-card button.primary{background:#718f58;color:#fff;border-color:#718f58}
 #dock button:disabled{opacity:.5}
 .fusion-shade{position:fixed;inset:0;background:#24312540;backdrop-filter:blur(4px);z-index:65;display:grid;place-items:center;padding:16px}.fusion-shade[hidden]{display:none}
 .fusion-card{background:#fcf8ec;border:1px solid #d7dbc1;border-radius:24px;padding:24px;box-shadow:0 18px 70px #25351b40;width:420px;max-width:100%;max-height:86dvh;overflow:auto;color:#4d5844}
 .fusion-card h1{font-size:27px;margin:0 0 8px;letter-spacing:2px}.fusion-card h2{font-size:20px;margin:0 0 10px}.fusion-card p{font-size:14px;line-height:1.7;margin:8px 0 16px}.fusion-card small{font-size:12px;line-height:1.6;color:#7e866e;display:block}
 .fusion-card input{font:inherit;width:100%;padding:12px;border-radius:12px;border:1px solid #c8d7b0;margin-bottom:12px;background:#fffdf6;color:#44533a}
 .fusion-card button{font:inherit;font-size:14px;padding:11px 13px;border:1px solid #c8d7b0;border-radius:12px;background:#fffdf6;color:#526d40;min-height:42px;cursor:pointer}.fusion-card button:disabled{opacity:.45;cursor:default}
 .fusion-row{display:flex;gap:8px;flex-wrap:wrap}.fusion-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.fusion-grid button{text-align:left}
 #welcomeError,#actionError{color:#9c4f3c;font-size:13px;min-height:17px}
 #placement{position:fixed;left:50%;top:115px;transform:translateX(-50%);z-index:38;background:#fcf8edee;border:1px solid #c8d7b0;border-radius:16px;padding:12px 16px;width:min(440px,94vw);box-shadow:0 8px 30px #36432722;text-align:center;font-size:13px}
 #placement[hidden]{display:none}#placement button{font:inherit;padding:9px 12px;margin:7px 3px 0;border:1px solid #c8d7b0;border-radius:10px;background:#fffdf6;color:#526d40}
 #templeBar{width:min(660px,calc(100vw - 20px));display:none;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;bottom:calc(10px + env(safe-area-inset-bottom));padding:8px;border-radius:15px}
 #templeBar.show{display:grid}#templeBar .act{font-size:12px;padding:9px 3px;white-space:normal;min-height:40px;letter-spacing:0}#templeBar .cnt{font-size:10px;display:block;margin:2px 0 0}
 #enterBtn{bottom:80px;padding:10px 24px;font-size:15px}
 #panel{top:110px;max-height:calc(100dvh - 180px)}
 @media(max-width:600px){#hud .ttl{font-size:15px}#hud .sp{display:none}#zone{max-width:155px;margin-left:auto}#compass{display:none}#wallet{margin-left:auto}#hud .tbtn{flex:1;font-size:11px;padding:5px 7px}#dock button{font-size:12px;padding:9px 10px;flex:1}#templeBar{grid-template-columns:repeat(3,minmax(0,1fr))}#placement{top:112px}.fusion-card{padding:21px}#hud{row-gap:3px}}
 @media(max-height:500px){#hud .ttl small,#zone{display:none}#hud{flex-wrap:nowrap}#placement{top:60px;max-width:380px;padding:7px}#hint{display:none}#templeBar{grid-template-columns:repeat(5,minmax(0,1fr));bottom:4px}#panel{top:58px;max-height:calc(100dvh - 66px)}}
`;
document.head.append(style);
document.body.insertAdjacentHTML('beforeend', `
 <div id="dock"><button id="landBtn" class="primary">安家选址</button><button id="farmBtn">种养与背篓</button><button id="supplyBtn">试玩补给</button><button id="playerBtn">找回人物</button></div>
 <div id="placement" hidden><div id="placeText"></div><button id="placeConfirm">在这里安家 · 600 安币</button><button id="placeRecommend">羊圈旁推荐地</button><button id="placeCancel">取消</button></div>
 <div id="welcome" class="fusion-shade" hidden><section class="fusion-card"><small>安和里 · 瑞丽湖畔</small><h1>在这里，慢慢生活</h1><p>先给自己取个名字。带着 1000 安币，在羊圈旁安个家，种一畦菜，去庭院静坐一会儿。</p><input id="playerName" maxlength="12" placeholder="你的名字（1–12个字）" aria-label="你的名字"><div id="welcomeError"></div><button id="startBtn" class="primary">开始湖畔生活</button><small style="margin-top:14px">免费单人试玩 · 进度保存在本机<br>总佛寺为独立庭院布局样板，尚未复刻实景建筑。</small></section></div>
 <div id="farmPanel" class="fusion-shade" hidden><section class="fusion-card"><h2 id="homeTitle">你的湖畔人家</h2><div id="homeStatus"></div><div class="fusion-grid" id="farmActions"></div><div id="actionError"></div><button id="farmClose">回到田野</button></section></div>
`);

// Sample the same quadratic paths as Muse's drawing, so land and river checks
// agree with what is on screen, including bends.
function sampleCurve(points) {
  const result = [points[0]]; let from = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const c = points[i], to = [(c[0] + points[i + 1][0]) / 2, (c[1] + points[i + 1][1]) / 2];
    for (let j = 1; j <= 16; j++) { const t = j / 16, a = 1 - t; result.push([a*a*from[0]+2*a*t*c[0]+t*t*to[0],a*a*from[1]+2*a*t*c[1]+t*t*to[1]]); }
    from = to;
  }
  result.push(points.at(-1)); return result;
}
const riverLines = G.MAP.rivers.map(r => ({ points: sampleCurve(r.points), width: Math.max(1.2, r.width * .92) }));
const roadLines = G.MAP.roads.map(r => ({ points: sampleCurve(r.points), width: r.level === 'trunk' ? 4.6 : 2.8 }));
function nearest(x,z,a,b) { const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return {x:a[0]+t*dx,z:a[1]+t*dz}; }
function distance(x,z,points) { let best=Infinity;for(let i=1;i<points.length;i++){const n=nearest(x,z,points[i-1],points[i]);best=Math.min(best,Math.hypot(x-n.x,z-n.z));}return best; }
const overlaps = (a,b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const footprint = p => ({minX:p.x-13,maxX:p.x+13,minZ:p.z-11,maxZ:p.z+11});
function checkPlacement(p) {
  if(!p || !Number.isFinite(p.x)||!Number.isFinite(p.z))return {ok:false,reason:'请选择一块空地'};
  const box=footprint(p),b=G.MAP.bounds;
  if(box.minX<b.minX||box.maxX>b.maxX||box.minZ<b.minZ||box.maxZ>b.maxZ)return {ok:false,reason:'家园需要完整落在地图内'};
  const closest={x:clamp(G.LAKE.cx,box.minX,box.maxX),z:clamp(G.LAKE.cz,box.minZ,box.maxZ)};
  if(((closest.x-G.LAKE.cx)/(G.LAKE.rx+2))**2+((closest.z-G.LAKE.cz)/(G.LAKE.rz+2))**2<=1)return {ok:false,reason:'请避开湖面和湖岸'};
  const templeArea={minX:templePoint.x-18,maxX:templePoint.x+18,minZ:templePoint.z-19,maxZ:templePoint.z+7};
  if([G.PEN,G.TERR,templeArea].some(r=>overlaps(box,r)))return {ok:false,reason:'这里是公共牧场或寺院，请留出空间'};
  // Sampling the complete footprint includes the edges and interior.
  for(let x=box.minX;x<=box.maxX+.01;x+=1)for(let z=box.minZ;z<=box.maxZ+.01;z+=1){
    if(riverLines.some(l=>distance(x,z,l.points)<l.width/2+1.3))return {ok:false,reason:'这块家园会碰到河道，请稍微挪开'};
    if(roadLines.some(l=>distance(x,z,l.points)<l.width/2+.6))return {ok:false,reason:'请给公共道路留出通行空间，无需紧挨道路'};
  }
  return {ok:true};
}
let storage;
try { storage=window.localStorage; } catch { storage={getItem(){throw new Error('storage unavailable')},setItem(){throw new Error('storage unavailable')}}; }
const progress=createFusionProgress(storage,{checkPlacement});
const baseToast=G.toast;G.toast=function(message){if(progress.state.home&&String(message).includes('这是给你留的宅地'))return;baseToast(message);};
const sprites=createSheepSpriteFactory(()=>document.createElement('canvas'));
G.makeSheepSpriteP=(color,hat,flip,variant)=>sprites.get({color,hat,flip,variant});
let placing=false, chosen={x:-76,z:-8}, placementLegal={ok:true}, lastSave='', saveAt=0, lastUI=0;
const stored=progress.state;
if(progress.revision>0){G.player.x=stored.player.x;G.player.z=stored.player.z;G.setHeading(stored.player.heading);}
else {G.player.x=-116;G.player.z=11;G.setHeading(0);}
G.cam.x=G.player.x;G.cam.z=G.player.z;
for(const saved of stored.sheep){const s=G.sheep.find(s=>s.id===saved.id);if(s){Object.assign(s,{name:saved.name,ci:saved.color,hat:saved.hat,mood:saved.mood,story:saved.story,x:saved.x,z:saved.z,tx:saved.x,tz:saved.z});}}
// Reserved visual IDs never create economy assets: home.animals alone controls
// which of these companions is owned and produces wool.
const ownedSheep=Array.from({length:16},(_,i)=>{const h=stored.home||{x:-76,z:-8},saved=stored.sheep.find(s=>s.id===11+i),x=h.x-8+(i%4)*2.3,z=h.z+2+Math.floor(i/4)*1.5;
 const sp={...G.makeSheep(i,G.SHEEP_SEED[i%11]),id:11+i,name:i?'团团'+(i+1):'绵绵',ci:i%2?1:0,hat:'none',x,z,tx:x,tz:z,t:1+i*.2,sc:.9};
 if(saved)Object.assign(sp,{name:saved.name,ci:saved.color,hat:saved.hat,mood:saved.mood,story:saved.story,x:saved.x,z:saved.z,tx:saved.x,tz:saved.z});return sp;});
function sheepData(){return [...G.sheep,...ownedSheep].map(s=>({id:s.id,name:s.name,color:s.ci,hat:s.hat,mood:s.mood,story:s.story,x:Math.round(s.x*10)/10,z:Math.round(s.z*10)/10}));}
const publicHit=G.hitSheep;G.hitSheep=function(x,z){const h=progress.state.home;if(h){let best=null,dist=1.9;for(const sp of ownedSheep.slice(0,h.animals)){const d=Math.hypot(sp.x-x,sp.z-z);if(d<dist){dist=d;best=sp;}}if(best)return best;}return publicHit(x,z);};
function moveOwnedSheep(sp,x,z){const h=progress.state.home;if(!h)return;sp.x=clamp(x,h.x-10,h.x+.5);sp.z=clamp(z,h.z+.8,h.z+8.5);sp.tx=sp.x;sp.tz=sp.z;sp.state='idle';sp.t=2;}
function updateOwnedSheep(dt){const h=progress.state.home;if(!h)return;for(const sp of ownedSheep.slice(0,h.animals)){sp.bob+=dt*2;sp.hopT=Math.max(0,sp.hopT-dt*1.4);if(G.dragSheep===sp)continue;sp.t-=dt;
 if(sp.t<=0){sp.tx=h.x-9+Math.random()*8;sp.tz=h.z+1.5+Math.random()*6;sp.t=4+Math.random()*4;}
 const dx=sp.tx-sp.x,dz=sp.tz-sp.z,d=Math.hypot(dx,dz);if(d>.15){const step=Math.min(d,dt*G.MOODS[sp.mood].speed*2.6);sp.x+=dx/d*step;sp.z+=dz/d*step;sp.dir=dx>0?1:-1;sp.grazeDip=Math.max(0,sp.grazeDip-dt);}else sp.grazeDip=Math.min(1,sp.grazeDip+dt*.5);
 sp.x=clamp(sp.x,h.x-10,h.x+.5);sp.z=clamp(sp.z,h.z+.8,h.z+8.5);}}
const publicUpdate=G.updateSheep;G.updateSheep=function(dt){publicUpdate(dt);updateOwnedSheep(dt);};
function showResult(result){if(!result.ok){G.toast(result.error?.message||'没有保存，请重试');return false;}refresh();return true;}
G.saveState=function(){const r=progress.saveSheep(sheepData());if(!showResult(r)){$('panelSaved').textContent='未保存，请重试';return false;}$('panelSaved').textContent='已经记住啦';$('saveNote').textContent='小羊的名字和样子已保存';$('saveNote').classList.add('show');setTimeout(()=>$('saveNote').classList.remove('show'),1800);return true;};

// Collision also covers riverbanks and the actual house footprint.
const baseCollide=G.collideMap;
function houseRect(home){return {minX:home.x-8.5,maxX:home.x+2.5,minZ:home.z-8,maxZ:home.z-2};}
function collides(x,z,r){let p=baseCollide(x,z,r);x=p[0];z=p[1];
  for(const line of riverLines){for(let i=1;i<line.points.length;i++){const n=nearest(x,z,line.points[i-1],line.points[i]);let dx=x-n.x,dz=z-n.z,d=Math.hypot(dx,dz),reach=line.width/2+r;if(d<reach){if(d<1e-6){dx=1;dz=0;d=1;}x=n.x+dx/d*reach;z=n.z+dz/d*reach;}}}
  const h=progress.state.home;if(h?.hut){p=G.pushRect(x,z,r,houseRect(h));x=p[0];z=p[1];}
  p=G.pushRect(x,z,r,{minX:templePoint.x-12,maxX:templePoint.x+12,minZ:templePoint.z-17,maxZ:templePoint.z-10});return p;
}
G.collideMap=collides;

// Local A* uses the same collision function as movement. It avoids the house,
// fences and riverbanks instead of leaving a walking avatar stuck at a wall.
function routeTo(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  const start={x:G.player.x,z:G.player.z};
  const end=collides(x,z,.9);if(Math.hypot(end[0]-x,end[1]-z)>.3){G.toast('这里有障碍，请点旁边的空地');return;}
  const len=Math.hypot(x-start.x,z-start.z);if(len>450){G.toast('太远了，先走近一些；也可用上方地点按钮快速看样板');return;}
  const step=2, minX=Math.max(G.MAP.bounds.minX,Math.min(start.x,x)-35),minZ=Math.max(G.MAP.bounds.minZ,Math.min(start.z,z)-35);
  const cols=Math.ceil((Math.abs(x-start.x)+70)/step)+1,rows=Math.ceil((Math.abs(z-start.z)+70)/step)+1;
  const node=(xx,zz)=>[Math.round((xx-minX)/step),Math.round((zz-minZ)/step)];const a=node(start.x,start.z),b=node(x,z),key=(i,j)=>i+','+j;
  const open=[{i:a[0],j:a[1],g:0,f:0}],all=new Map([[key(...a),open[0]]]),closed=new Set();let found=null;
  for(let count=0;open.length&&count<18000;count++){
    open.sort((a,b)=>a.f-b.f);const current=open.shift(),k=key(current.i,current.j);if(closed.has(k))continue;closed.add(k);
    if(current.i===b[0]&&current.j===b[1]){found=current;break;}
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const i=current.i+di,j=current.j+dj;if(i<0||j<0||i>=cols||j>=rows||closed.has(key(i,j)))continue;
      const xx=minX+i*step,zz=minZ+j*step,p=collides(xx,zz,1.05);if(Math.hypot(p[0]-xx,p[1]-zz)>.08)continue;
      const cx=minX+current.i*step,cz=minZ+current.j*step;let blocked=false;for(let t=.25;t<1;t+=.25){const sx=cx+(xx-cx)*t,sz=cz+(zz-cz)*t,pp=collides(sx,sz,1.05);if(Math.hypot(pp[0]-sx,pp[1]-sz)>.08){blocked=true;break;}}if(blocked)continue;
      const g=current.g+Math.hypot(di,dj),old=all.get(key(i,j));if(old&&old.g<=g)continue;const n={i,j,g,f:g+Math.hypot(i-b[0],j-b[1]),parent:current};all.set(key(i,j),n);open.push(n);
    }
  }
  if(!found){G.toast('这段路暂时绕不过去，请换一处落脚点');return;}
  const points=[];for(let n=found;n.parent;n=n.parent)points.push([minX+n.i*step,minZ+n.j*step]);points.reverse();
  G.clearTarget();G.player.tx=x;G.player.tz=z;G.player.wp=points;G.player.stuckT=0;G.player.lastX=start.x;G.player.lastZ=start.z;
}
G.setMoveTarget=routeTo;G.__game.setTarget=routeTo;

function cloneButton(id,callback){const old=$(id),el=old.cloneNode(true);old.replaceWith(el);el.addEventListener('click',callback);return el;}
function travel(point,msg){if(G.mode==='temple')G.exitTemple();G.viewMode='follow';$('viewAll').classList.remove('on');G.closePanelFn();G.teleport(point.x,point.z);G.setHeading(0);G.toast(msg);saveLocation();}
cloneButton('gotoPen',()=>travel({x:-113,z:12},'到了绵绵羊圈，点小羊试试'));
cloneButton('gotoTemple',()=>travel({x:templePoint.x,z:templePoint.z+3},'总佛寺庭院样板 · 点“进寺”慢慢体验'));
cloneButton('viewPen',()=>{const h=progress.state.home;if(h)travel({x:h.x,z:h.z+7},'到家了');else startPlacement();});
const templeController=installFusionTemple(G,progress,refresh);
installFusionControls(G,{homePoint:()=>progress.state.home,templePoint});
const controlStyle=document.createElement('style');controlStyle.textContent=`
 #fusion-direction{bottom:calc(76px + env(safe-area-inset-bottom))}
 #fusion-look{bottom:calc(174px + env(safe-area-inset-bottom))}
 body.in-temple #fusion-controls{display:none}
 body.in-temple #hint{top:95px;font-size:10px;max-width:95vw;width:max-content}
 @media(max-height:500px){#fusion-direction{bottom:68px}#fusion-look{bottom:162px}}
`;document.head.append(controlStyle);
const avatar=installFusionAvatar(G,progress,{onChange:refresh});
G.drawVillager=function(x,z,face,pose={}){
 const action=pose.kneel?'bow':pose.pray?'pray':pose.sit?'sit':pose.walk?'walk':'idle';
 const mapFollow=G.mode==='map'&&G.viewMode==='follow';
 avatar.draw(G.ctx,{x,y:mapFollow?z+1.1:z,height:mapFollow?2.2:G.mode==='temple'?3.4:2.2,
  pose:action,frame:pose.walkPh||0,dir:face<0?'w':'s'});
};

// A separate public courtyard near the home district; Jiele remains its own
// geographic landmark at the east of the map.
G.FUSION_TEMPLE=templePoint;
const oldZone=G.updateZone;
G.updateZone=function(){oldZone();const near=Math.hypot(G.player.x-templePoint.x,G.player.z-templePoint.z)<19;
  $('enterBtn').classList.toggle('show',near&&G.mode==='map');
  if(near&&G.mode==='map'){$('zone').textContent='安和里 · 总佛寺庭院样板';}
  else if(progress.state.home&&Math.hypot(G.player.x-progress.state.home.x,G.player.z-progress.state.home.z)<18)$('zone').textContent=(progress.state.name||'我')+'的湖畔人家';
};

function saveLocation(){const p=G.player;if(!Number.isFinite(p.x)||!Number.isFinite(p.z))return;const str=p.x.toFixed(2)+','+p.z.toFixed(2)+','+G.player.heading.toFixed(2);if(lastSave===str)return;const r=progress.saveLocation({x:p.x,z:p.z},G.player.heading);if(r.ok)lastSave=str;else G.toast(r.error.message);}
function begin(){const r=progress.register($('playerName').value);if(!r.ok){$('welcomeError').textContent=r.error.message;return;}$('welcome').hidden=true;G.toast('欢迎来到湖畔，'+progress.state.name+'。先去羊圈旁看看吧');refresh();}
$('startBtn').onclick=begin;$('playerName').onkeydown=e=>{if(e.key==='Enter')begin();};
$('welcome').hidden=!!progress.state.name;
if(progress.error){$('welcomeError').textContent=progress.error.message;$('welcome').hidden=false;}
function startPlacement(){if(!progress.state.name){$('welcome').hidden=false;return;}if(G.mode==='temple')G.exitTemple();placing=true;chosen=progress.state.home?{x:progress.state.home.x,z:progress.state.home.z}:{x:-76,z:-8};$('placement').hidden=false;G.closePanelFn();refreshPlacement();if(!progress.state.home)travel({x:-89,z:5},'羊圈就在左边，这片是推荐空地；也可以点别处选址');}
function refreshPlacement(){const legal=placementLegal=checkPlacement(chosen);$('placeText').textContent=legal.ok?`这片空地可以安家 · 坐标 ${Math.round(chosen.x)}, ${Math.round(chosen.z)}`:legal.reason;$('placeConfirm').disabled=!legal.ok;$('placeConfirm').textContent=progress.state.home?'免费搬到这里，保留家当':'在这里安家 · 600 安币';}
$('landBtn').onclick=startPlacement;
$('placeRecommend').onclick=()=>{chosen={x:-76,z:-8};travel({x:-89,z:5},'推荐位置在羊圈东边');refreshPlacement();};
$('placeCancel').onclick=()=>{placing=false;$('placement').hidden=true;};
$('placeConfirm').onclick=()=>{const previous=progress.state.home&&{x:progress.state.home.x,z:progress.state.home.z};const r=progress.settle(chosen);if(!showResult(r))return;
 if(previous){for(const sp of ownedSheep){sp.x+=chosen.x-previous.x;sp.z+=chosen.z-previous.z;sp.tx=sp.x;sp.tz=sp.z;}G.saveState();}
 placing=false;$('placement').hidden=true;G.toast('这片地方是你的家了，先搭个小屋吧');refresh();openFarm();};
let placeStart=null;
G.cv.addEventListener('pointerdown',e=>{if(!placing)return;e.stopImmediatePropagation();placeStart={id:e.pointerId,x:e.clientX,y:e.clientY};},{capture:true});
G.cv.addEventListener('pointermove',e=>{if(placing)e.stopImmediatePropagation();},{capture:true});
G.cv.addEventListener('pointerup',e=>{if(!placing)return;e.stopImmediatePropagation();if(placeStart?.id===e.pointerId&&Math.hypot(e.clientX-placeStart.x,e.clientY-placeStart.y)<10){const r=G.cv.getBoundingClientRect();chosen=G.screenToWorld(e.clientX-r.left,e.clientY-r.top);refreshPlacement();}placeStart=null;},{capture:true});
$('supplyBtn').onclick=()=>{const r=progress.action('supply');if(showResult(r))G.toast('已领取一次 3000 安币测试补给，放心体验');};
$('playerBtn').onclick=()=>{if(G.mode==='map'){G.viewMode='follow';$('viewAll').classList.remove('on');G.clearTarget();G.toast('镜头已回到你身边');}else G.toast('你就在庭院里，可以点地面走动');};
const actions=[['hut','搭建小屋 · 免费'],['field','开四畦菜地 · 免费'],['plant','种胡萝卜 · 72安币'],['harvest','收菜到背篓'],['sheep','领养小羊 · 260安币'],['collect','收集羊毛'],['sell','背篓出售'],['bamboo','升级竹楼 · 500安币']];
function openFarm(){if(!progress.state.home){startPlacement();return;}G.clearTarget();$('farmPanel').hidden=false;refreshFarm();}
$('farmBtn').onclick=openFarm;$('farmClose').onclick=()=>{$('farmPanel').hidden=true;};
for(const [id,label] of actions){const b=document.createElement('button');b.dataset.action=id;b.textContent=label;b.onclick=()=>{const r=progress.action(id);if(!r.ok){$('actionError').textContent=r.error.message;return;}$('actionError').textContent='';refresh();refreshFarm();G.toast(r.msg||'已经记在你的家园里');};$('farmActions').append(b);}
function refreshFarm(){const h=progress.state.home;if(!h)return;$('homeTitle').textContent=(progress.state.name||'我')+'的湖畔人家';const sec=h.crop?Math.max(0,Math.ceil((h.readyAt-Date.now())/1000)):0;
 $('homeStatus').textContent=`${progress.state.coins} 安币 · ${h.bamboo?'竹楼':h.hut?'小屋':'空地'} · 小羊 ${h.animals} 只 · 背篓：萝卜 ${h.basket.carrot} / 羊毛 ${h.basket.wool}${h.crop?' · '+(sec?'萝卜还需 '+sec+' 秒':'萝卜可以收了'):''}`;
 const disabled={hut:h.hut,field:!h.hut||h.field,plant:!h.field||!!h.crop||progress.state.coins<72,harvest:!h.crop||sec>0,sheep:!h.hut||progress.state.coins<260,collect:!h.animals,sell:!h.basket.carrot&&!h.basket.wool,bamboo:!h.hut||h.bamboo||progress.state.coins<500};
 for(const b of $('farmActions').children)b.disabled=!!disabled[b.dataset.action];
}
function refresh(){if(!$('wallet'))return;$('wallet').textContent=progress.state.coins+' 安币';$('supplyBtn').disabled=progress.state.supplyClaimed;$('supplyBtn').textContent=progress.state.supplyClaimed?'补给已领':'试玩补给 +3000';$('landBtn').textContent=progress.state.home?'自由搬家':'安家选址';if(!$('farmPanel').hidden)refreshFarm();}

const houses=installFusionHouses(G,progress,{onChange:refresh,goHome(){
 const h=progress.state.home;if(h)travel({x:h.x,z:h.z+7},'挑一座喜欢的房子，先免费试住看看');
}});

// Hand-painted house, garden and soft animals share the world's depth queue.
function ground(){const c=G.ctx,h=progress.state.home;c.save();if(h){
 c.save();c.beginPath();G.rrect(h.x-12,h.z-10,24,20,3);c.clip();c.drawImage(G.bakePenGround(),h.x-12,h.z-10,24,20);c.fillStyle='rgba(236,237,197,.3)';c.fillRect(h.x-12,h.z-10,24,20);c.restore();
 c.strokeStyle='rgba(186,166,118,.5)';c.lineWidth=.22;c.setLineDash([1.2,1.6]);G.rrect(h.x-12,h.z-10,24,20,3);c.stroke();c.setLineDash([]);
  if(h.field){for(let row=0;row<2;row++)for(let col=0;col<2;col++){const x=h.x+3+col*3.3,z=h.z+1+row*3.1;c.fillStyle='#a58c65';G.rrect(x,z,2.8,2.5,.35);c.fill();c.strokeStyle='#c6b089';c.lineWidth=.18;for(let k=0;k<3;k++){c.beginPath();c.moveTo(x+.3,z+.5+k*.7);c.lineTo(x+2.5,z+.5+k*.7);c.stroke();}}}
 }
 if(placing){const box=footprint(chosen),ok=placementLegal.ok;c.fillStyle=ok?'rgba(126,168,91,.20)':'rgba(199,98,77,.25)';c.strokeStyle=ok?'#6d9554':'#ba6656';c.lineWidth=2/G.curScale;c.setLineDash([1.5,1]);G.rrect(box.minX,box.minZ,26,22,1.5);c.fill();c.stroke();c.setLineDash([]);}
 c.fillStyle='#e5ddc5';G.rrect(templePoint.x-17,templePoint.z-18,34,25,2);c.fill();c.restore();}
const oldRoads=G.drawRoads;G.drawRoads=function(rv){oldRoads(rv);ground();};
function items(list,rv){const h=progress.state.home;if(h){if(h.hut)list.push({x:h.x-3,z:h.z-5,k:'home',fusion:true,bamboo:h.bamboo});
 if(h.crop){for(let i=0;i<12;i++){const row=Math.floor(i/6),col=i%6;list.push({x:h.x+3.5+(col%3)*.75+Math.floor(col/3)*3.3,z:h.z+1.4+row*3.1,k:'crop',fusion:true,ready:Date.now()>=h.readyAt});}}
 for(const sp of ownedSheep.slice(0,h.animals)){list.push({x:sp.x,z:sp.z,k:'owned',fusion:true,sp});}
 list.push({x:h.x,z:h.z-10,k:'homelabel',fusion:true});
 list.push({x:h.x-10,z:h.z-7,k:'tree',seed:7});list.push({x:h.x+10,z:h.z-8,k:'tree',seed:4});list.push({x:h.x-10,z:h.z+7,k:'bush',seed:3});}
 list.push({x:templePoint.x,z:templePoint.z-10,k:'temple',fusion:true});
 list.push({x:templePoint.x-13,z:templePoint.z+2,k:'tree',seed:5});
}
function drawItem(it,s){const c=G.ctx;if(it.k==='home'){houses.draw(c,s,it.bamboo);}
 else if(it.k==='crop'){const a=it.ready?1:.35+.65*clamp((Date.now()-progress.state.home.plantedAt)/60000,0,1);c.fillStyle=it.ready?'#d59058':'#9aab66';c.beginPath();c.ellipse(0,0,.25*s*a,.4*s*a,0,0,Math.PI*2);c.fill();c.strokeStyle='#6f9a58';c.lineWidth=Math.max(1,s*.12);for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(0,-.1*s);c.quadraticCurveTo(j*.45*s,-.65*s*a,j*.35*s,-1*s*a);c.stroke();}}
 else if(it.k==='owned'){c.scale(s,s);G.drawSheepSprite(it.sp);}
 else if(it.k==='homelabel'){G.txt((progress.state.name||'我')+'的家',0,0,13,'#5c7447','center','700');}
 else if(it.k==='temple'){c.save();c.scale(.8,.8);G.drawHallB(s);c.restore();G.txt('总佛寺 · 庭院样板',0,-9*s,13,'#776441','center','700');}
}
let hadTemple=false;
function afterFrame(){const temple=G.mode==='temple';if(temple!==hadTemple){$('dock').style.display=temple?'none':'flex';document.body.classList.toggle('in-temple',temple);hadTemple=temple;}
 if(!temple)$('hint').textContent=placing?'点空地选址 · 不要求临路，可随时免费搬家':'点地走路 · 点羊陪伴 · 拖动转身 · 双指缩放';
 if(!temple){G.updateZone();const p=G.worldToScreen(G.player.x,G.player.z);G.txt(progress.state.name||'你',p.x,p.y+21,12,'#4d6541','center','700');
  const h=progress.state.home;if(h&&G.viewMode==='overview'){const q=G.worldToScreen(h.x,h.z);G.ctx.fillStyle='#ab7658';G.ctx.beginPath();G.ctx.arc(q.x,q.y,5,0,Math.PI*2);G.ctx.fill();G.txt((progress.state.name||'我')+'的家',q.x+9,q.y,12,'#6b5d3d');}
 }
 if(performance.now()-lastUI>500){lastUI=performance.now();if(!$('farmPanel').hidden)refreshFarm();}
 if(performance.now()>saveAt&&!temple&&!placing&&progress.state.name){saveAt=performance.now()+2500;saveLocation();}
}
G.Fusion={progress,items,drawItem,ground,afterFrame,checkPlacement,routeTo,ownedSheep,moveOwnedSheep,houses,avatar,
 getSnapshot(){const p=G.mode==='temple'?{x:G.view.w/2+G.temple.tx*G.tScale,y:G.view.h/2+10+(G.temple.tz+1)*G.tScale}:G.worldToScreen(G.player.x,G.player.z);return {state:structuredClone(progress.state),mode:G.mode,view:G.viewMode,player:{x:G.player.x,z:G.player.z,screen:p,finite:Number.isFinite(p.x)&&Number.isFinite(p.y)},placing,chosen,revision:progress.revision,temple:templeController.getSnapshot()};}};
window.addEventListener('pagehide',()=>{clearTimeout(G.saveTimer);saveLocation();G.saveState();templeController.flush();});
refresh();G.updateZone();
