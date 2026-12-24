import { createFusionEngine } from '../src/open-world/fusion-engine.js';
import { createFusionProgress } from '../src/open-world/fusion-progress.js';
import { createSheepSpriteFactory } from '../src/open-world/sheep-sprites.js';
import { createHouseSprites } from '../src/open-world/fusion-houses.js';
import Avatar from '../src/open-world/vendor/avatar.cjs';
import { createFusionUI } from './fusion-ui.js';
import { FUSION_MAP_LAYOUT } from '../src/open-world/fusion-map-layout.js';
import { createMapRoutes } from '../src/open-world/fusion-bridges.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const {home:homePoint,temple:templePoint,spawn:spawnPoint}=FUSION_MAP_LAYOUT.anchors;

/** The same lake trial on the native WeChat Canvas; no web page or DOM. */
export function createGame(context){
 const wxApi=context.wx || wx,canvas=context.canvas,ctx=canvas.getContext('2d');
 const createCanvas=()=>wxApi.createCanvas();
 let viewport=context.viewport,ui,paused=false,disposed=false,elapsed=0,saveAt=0;
 let placing=false,chosen={...homePoint},placementLegal={ok:true},lastSave='';
 const G=createFusionEngine({canvas,ctx,createCanvas,width:viewport.width,height:viewport.height,dpr:viewport.pixelRatio,
  createAudioContext:typeof wxApi.createWebAudioContext==='function'?()=>wxApi.createWebAudioContext():undefined,
  onToast:message=>ui?.toast(message)});
 G.toast=message=>ui?.toast(message);
 const routes=createMapRoutes(G.MAP);
 const {riverLines,roadLines}=routes;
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

 const progress=createFusionProgress(context.platform.storage,{checkPlacement,mapLayout:true});
 const stored=progress.state;
 G.player.x=stored.player.x;G.player.z=stored.player.z;
 G.setHeading(stored.player.heading||0);G.cam.x=G.player.x;G.cam.z=G.player.z;
 for(const saved of stored.sheep){const sp=G.sheep.find(s=>s.id===saved.id);if(sp)Object.assign(sp,{name:saved.name,ci:saved.color,hat:saved.hat,mood:saved.mood,story:saved.story,x:saved.x,z:saved.z,tx:saved.x,tz:saved.z});}
 const sprites=createSheepSpriteFactory(createCanvas);
 G.makeSheepSpriteP=(color,hat,flip,variant)=>sprites.get({color,hat,flip,variant});
 const ownedSheep=Array.from({length:16},(_,i)=>{const h=stored.home||homePoint,saved=stored.sheep.find(s=>s.id===11+i),x=h.x-8+(i%4)*2.3,z=h.z+2+Math.floor(i/4)*1.5;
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

 const baseCollide=G.collideMap;
function houseRect(home){return {minX:home.x-8.5,maxX:home.x+2.5,minZ:home.z-8,maxZ:home.z-2};}
function collides(x,z,r){let p=baseCollide(x,z,r);x=p[0];z=p[1];
  [x,z]=routes.collideRivers(x,z,r);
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
G.setMoveTarget=routeTo;


 const houseSprites=createHouseSprites(createCanvas);
 const houses={draw(c,scale,bamboo){const record=ui.houseAppearance||{styleId:bamboo?'dai_stilt':'thatch_bamboo',tier:0,seed:progress.state.name};const sp=houseSprites.get(record),f=scale*sp.scale/sp.pixels;c.drawImage(sp.canvas,-sp.anchorX*f,-sp.anchorY*f,sp.width*f,sp.height*f);}};
 G.drawVillager=function(x,z,face,pose={}){const follow=G.mode==='map'&&G.viewMode==='follow';
  Avatar.drawAvatar(ctx,ui.avatarAppearance,{x,y:follow?z+1.1:z,s:follow?2.2:G.mode==='temple'?3.4:2.2,
   pose:pose.kneel?'bow':pose.pray?'pray':pose.sit?'sit':pose.walk?'walk':'idle',frame:Math.floor(pose.walkPh||0)%4,dir:face<0?'w':'s'});};
 function ground(){const c=G.ctx,h=progress.state.home;c.save();for(const b of routes.bridges){c.save();c.translate(b.x,b.z);c.rotate(Math.atan2(b.uz,b.ux));c.fillStyle='#c6aa7b';c.fillRect(-b.halfLength,-b.halfWidth,b.halfLength*2,b.halfWidth*2);c.strokeStyle='#a58b64';c.lineWidth=.22;for(let a=-b.halfLength;a<b.halfLength;a+=1.1){c.beginPath();c.moveTo(a,-b.halfWidth);c.lineTo(a,b.halfWidth);c.stroke();}c.strokeStyle='#876d50';c.lineWidth=.4;c.strokeRect(-b.halfLength,-b.halfWidth,b.halfLength*2,b.halfWidth*2);c.restore();}if(h){
 c.save();c.beginPath();G.rrect(h.x-12,h.z-10,24,20,3);c.clip();c.drawImage(G.bakePenGround(),h.x-12,h.z-10,24,20);c.fillStyle='rgba(236,237,197,.3)';c.fillRect(h.x-12,h.z-10,24,20);c.restore();
 c.strokeStyle='rgba(186,166,118,.5)';c.lineWidth=.22;c.setLineDash([1.2,1.6]);G.rrect(h.x-12,h.z-10,24,20,3);c.stroke();c.setLineDash([]);
  if(h.field){for(let row=0;row<2;row++)for(let col=0;col<2;col++){const x=h.x+3+col*3.3,z=h.z+1+row*3.1;c.fillStyle='#a58c65';G.rrect(x,z,2.8,2.5,.35);c.fill();c.strokeStyle='#c6b089';c.lineWidth=.18;for(let k=0;k<3;k++){c.beginPath();c.moveTo(x+.3,z+.5+k*.7);c.lineTo(x+2.5,z+.5+k*.7);c.stroke();}}}
 }
 if(placing){const box=footprint(chosen),ok=placementLegal.ok;c.fillStyle=ok?'rgba(126,168,91,.20)':'rgba(199,98,77,.25)';c.strokeStyle=ok?'#6d9554':'#ba6656';c.lineWidth=2/G.curScale;c.setLineDash([1.5,1]);G.rrect(box.minX,box.minZ,26,22,1.5);c.fill();c.stroke();c.setLineDash([]);}
 c.fillStyle='#e5ddc5';G.rrect(templePoint.x-17,templePoint.z-18,34,25,2);c.fill();c.restore();}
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

 G.fusion={progress,items,drawItem,drawGround:ground,excludeScenery(x,z){const h=progress.state.home;return (h&&Math.abs(x-h.x)<15&&Math.abs(z-h.z)<13)||(Math.abs(x-templePoint.x)<20&&Math.abs(z-templePoint.z+5)<20);}};
 G.updateZone=function(){G.nearTemple=G.mode==='map'&&Math.hypot(G.player.x-templePoint.x,G.player.z-templePoint.z)<19;};
 const counters=()=>({bow:G.temple.bow,beads:G.temple.beads,fishCount:G.temple.fishCount,knots:knots});
 let knots=stored.temple.knots;
 Object.assign(G.temple,{bow:stored.temple.bow,beads:stored.temple.beads,fishCount:stored.temple.fishCount});
 function flushTemple(){const next=counters();if(JSON.stringify(next)===JSON.stringify(progress.state.temple))return {ok:true};return progress.saveTemple(next);}
 function result(r){if(r?.ok===false)ui.toast(r.error?.message||'这次没有保存，请重试');return r;}
 function saveLocation(){if(!progress.state.name||G.mode!=='map')return;const p=G.player;const signature=[p.x.toFixed(2),p.z.toFixed(2),p.heading.toFixed(2)].join(',');if(signature===lastSave)return;const r=progress.saveLocation({x:p.x,z:p.z},p.heading);if(r.ok)lastSave=signature;else result(r);}
 function saveSheep(){return result(progress.saveSheep(sheepData()));}
 function travel(point){if(G.mode==='temple'){flushTemple();G.exitTemple();}G.teleport(point.x,point.z);G.setHeading(0);saveLocation();}
 function startPlacement(){if(!progress.state.name){ui.open('welcome');return;}if(placing){refreshPlacement();return;}if(G.mode==='temple'){flushTemple();G.exitTemple();}placing=true;chosen=progress.state.home?{x:progress.state.home.x,z:progress.state.home.z}:{...homePoint};refreshPlacement();}
 function refreshPlacement(){placementLegal=checkPlacement(chosen);ui.setPlacement({...chosen,...placementLegal});}
 function action(id){const r=progress.action(id);if(r.ok&&id==='sheep')saveSheep();return r;}
 function settle(){if(!placing)startPlacement();const previous=progress.state.home&&{x:progress.state.home.x,z:progress.state.home.z};const r=progress.settle(chosen);if(r.ok){for(let i=0;i<ownedSheep.length;i++){const sp=ownedSheep[i];if(previous){sp.x+=chosen.x-previous.x;sp.z+=chosen.z-previous.z;}else{sp.x=chosen.x-8+(i%4)*2.3;sp.z=chosen.z+2+Math.floor(i/4)*1.5;}sp.tx=sp.x;sp.tz=sp.z;}placing=false;ui.setPlacement(null);saveSheep();G.teleport(chosen.x,chosen.z+7);setTimeout(()=>{if(!disposed)ui.open('farm');},0);}return r;}
 function stopPose(){G.temple.mtx=null;G.temple.mtz=null;G.temple.autoFish=false;G.temple.autoBow=false;G.temple.bowAnim=0;G.temple.prayAnim=0;}
 function templeAction(id){if(id==='exit'){const r=flushTemple();if(!r.ok)return r;G.exitTemple();return {ok:true};}
  if(id==='sound'){G.soundOn=!G.soundOn;if(G.master)G.master.gain.value=G.soundOn?.9:0;return {ok:true,msg:G.soundOn?'声音已开启':'声音已关闭'};}
  if(G.mode!=='temple')return {ok:false,error:{message:'先进入总佛寺庭院'}};
  if(id==='knot'){const next={...counters(),knots:knots+1};const r=progress.saveTemple(next);if(r.ok)knots=next.knots;return {...r,msg:r.ok?'红结已挂好，心愿留在这里':undefined};}
  if(id==='autoBow'){const next=!G.temple.autoBow;stopPose();G.temple.sitting=false;G.temple.autoBow=next;if(next)G.doBow();}
  else if(id==='autoFish'){const next=!G.temple.autoFish;stopPose();G.temple.autoFish=next;G.temple.fishT=0;}
  else {stopPose();if(id!=='sit')G.temple.sitting=false;({pray:G.doPray,bow:G.doBow,fish:G.doFish,beads:G.doBeads,sit:G.doSit})[id]?.();}
  return flushTemple();
 }
 ui=createFusionUI({ctx,canvas,wx:wxApi,getState:()=>progress.state,getMode:()=>G.mode,
  onOpen(panel){G.clearTarget();if(panel==='land')startPlacement();if(panel==='avatar'&&G.mode==='temple'){flushTemple();G.exitTemple();}if(panel==='house'){const h=progress.state.home;if(h)travel({x:h.x,z:h.z+7});}},
  onName:name=>progress.register(name),onAction:action,onSettle:settle,
  onChooseHouse:(style,tier,seed)=>progress.chooseHouse(style,tier,seed),onChooseAvatar:d=>progress.chooseAvatar(d),
  onTemple:templeAction,onTravel(id){
   if(id==='temple'){placing=false;ui.setPlacement(null);travel({x:templePoint.x,z:templePoint.z+3});G.enterTemple();return {ok:true};}
   if(id==='pen'){placing=false;ui.setPlacement(null);travel({...spawnPoint});return {ok:true};}
   if(id==='recommend'){startPlacement();chosen={...homePoint};travel({x:homePoint.x-13,z:homePoint.z+13});refreshPlacement();return {ok:true};}
   if(id==='home'){placing=false;ui.setPlacement(null);const h=progress.state.home;if(h)travel({x:h.x,z:h.z+7});else {startPlacement();ui.open('land');}return {ok:true};}
  },onView(id){if(id==='placement'){startPlacement();return {ok:true};}if(id==='overview'){G.viewMode=G.viewMode==='overview'?'follow':'overview';if(G.viewMode==='overview'){const b=G.MAP.bounds;G.cam.scale=Math.min((viewport.width-20)/(b.width+120),(viewport.height-200)/(b.height+120));G.cam.x=(b.minX+b.maxX)/2;G.cam.z=(b.minZ+b.maxZ)/2;G.cam.follow=false;}else G.cam.follow=true;G.clearTarget();return {ok:true};}if(id==='zoomIn'||id==='zoomOut'){if(G.viewMode==='overview')G.cam.scale=clamp(G.cam.scale*(id==='zoomIn'?1.4:1/1.4),.035,4);else G.fov.scale=clamp(G.fov.scale*(id==='zoomIn'?1.2:1/1.2),5,22);return {ok:true};}if(id==='follow'){G.viewMode='follow';G.clearTarget();return {ok:true};}}
 });
 ui.setSafeArea({top:viewport.safeTop,bottom:viewport.safeBottom});
 if(progress.error)ui.toast(progress.error.message);
 let touch=null,pinch=null,minimap={x:12,y:viewport.safeTop+160,w:120,h:94,local:true},mapMode=null;
 const copy=o=>JSON.parse(JSON.stringify(o));
 function snapshot(){const p=G.mode==='temple'?{x:G.view.w/2+G.temple.tx*G.tScale,y:G.view.h/2+10+(G.temple.tz+1)*G.tScale}:G.worldToScreen(G.player.x,G.player.z);return {state:copy(progress.state),mode:G.mode,view:G.viewMode,player:{x:G.player.x,z:G.player.z,screen:p,finite:Number.isFinite(p.x)&&Number.isFinite(p.y)},placing,chosen:copy(chosen),revision:progress.revision,map:{version:progress.state.mapVersion,bounds:{...G.MAP.bounds},places:G.MAP.places.length,bridges:routes.bridges.length,minimap:{...minimap},scenery:G.getScenerySummary?.()}};}
 function inMini(p){return G.mode==='map'&&!ui.state.panel&&p.x>=minimap.x&&p.x<=minimap.x+minimap.w&&p.y>=minimap.y&&p.y<=minimap.y+minimap.h;}
 function sceneTap(p){if(placing){chosen=G.screenToWorld(p.x,p.y);refreshPlacement();ui.open('land');return;}
  if(G.mode==='temple'){const scale=G.tScale;G.temple.mtx=(p.x-G.view.w/2)/scale;G.temple.mtz=(p.y-G.view.h/2-10)/scale-1;G.temple.sitting=false;G.temple.autoBow=false;G.temple.autoFish=false;return;}
  const pt=G.screenToWorld(p.x,p.y),sp=G.hitSheep(pt.x,pt.z);if(sp){editSheep(sp);return;}routeTo(pt.x,pt.z);
 }
 function editSheep(sp){G.clearTarget();const all=[...G.sheep,...ownedSheep];
  wxApi.showActionSheet?.({itemList:['给它取名','换一种毛色','换一顶配饰','抱起放到这里'],success(res){const index=res.tapIndex;
   if(index===0)wxApi.showModal?.({title:'小羊的名字',content:sp.name,editable:true,placeholderText:'1–6 个字',success(res){if(!res.confirm)return;const name=String(res.content||'').trim();if(!name||Array.from(name).length>6){ui.toast('名字请写1–6个字');return;}mutate(()=>{sp.name=name;});}});
   if(index===1)mutate(()=>{sp.ci=(sp.ci+1)%7;});
   if(index===2)mutate(()=>{const hats=['none','straw','knit','flower','party','shell','scarf','bell'];sp.hat=hats[(hats.indexOf(sp.hat)+1)%hats.length];});
   if(index===3)mutate(()=>{if(sp.id>=11)moveOwnedSheep(sp,G.player.x,G.player.z);else {const point=G.collideMap(G.player.x,G.player.z,.8);sp.x=clamp(point[0],G.PEN.minX+1,G.PEN.maxX-1);sp.z=clamp(point[1],G.PEN.minZ+1,G.PEN.maxZ-1);sp.tx=sp.x;sp.tz=sp.z;} });
  }});
  function mutate(fn){const before=all.map(s=>({...s}));fn();const r=saveSheep();if(!r.ok)all.forEach((s,i)=>Object.assign(s,before[i]));else ui.toast('小羊的样子已经记住啦');}
 }
 const unsubscribe=context.input.subscribe(event=>{
  if(paused||disposed)return;const p=event.changedTouches[0]||event.touches[0];
  if(event.type==='cancel'){touch=null;pinch=null;mapMode=null;G.clearTarget();return;}
  if(event.type==='start'&&event.touches.length>=2){if(ui.state.panel)return;const a=event.touches[0],b=event.touches[1];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),scale:G.viewMode==='overview'?G.cam.scale:G.fov.scale};touch=null;return;}
  if(event.type==='move'&&pinch&&event.touches.length>=2){const a=event.touches[0],b=event.touches[1];const scale=pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.distance);if(G.viewMode==='overview')G.cam.scale=clamp(scale,.035,4);else G.fov.scale=clamp(scale,5,22);return;}
  if(!p)return;
  if(event.type==='start'){G.initAudio();touch={...p,sx:p.x,sy:p.y,lastX:p.x,lastY:p.y,moved:false,ui:ui.blocksPoint(p.x,p.y)};if(inMini(p)){touch.ui=false;mapMode={...minimap,resize:p.x>minimap.x+minimap.w-20&&p.y>minimap.y+minimap.h-20};}return;}
  if(event.type==='move'&&touch){const dx=p.x-touch.lastX,dy=p.y-touch.lastY;touch.moved ||= Math.hypot(p.x-touch.sx,p.y-touch.sy)>7;
   if(mapMode){if(mapMode.resize){minimap.w=clamp(mapMode.w+p.x-touch.sx,90,Math.min(220,viewport.width-20));minimap.h=minimap.w*.78;}else{minimap.x=clamp(mapMode.x+p.x-touch.sx,4,viewport.width-minimap.w-4);minimap.y=clamp(mapMode.y+p.y-touch.sy,viewport.safeTop+155,viewport.height-minimap.h-70);}}
   else if(!touch.ui&&!placing&&G.mode==='map'){G.clearTarget();if(G.viewMode==='overview'){G.cam.follow=false;G.cam.x-=dx/G.cam.scale;G.cam.z-=dy/G.cam.scale;}else G.setHeading(G.player.heading-dx*.006);}
   touch.lastX=p.x;touch.lastY=p.y;return;}
  if(event.type==='end'){if(pinch){pinch=null;touch=null;return;}const prior=touch;touch=null;if(mapMode){if(prior&&!prior.moved&&p.y<minimap.y+21)minimap.local=!minimap.local;mapMode=null;return;}if(!prior)return;if(!prior.moved){if(ui.tap(p.x,p.y))return;sceneTap(p);}}
 });
 function drawMini(){if(G.mode!=='map'||ui.state.panel)return;const m=minimap,b=m.local?{minX:G.player.x-100,maxX:G.player.x+100,minZ:G.player.z-72,maxZ:G.player.z+72}:G.MAP.bounds,c=ctx;const scale=Math.min((m.w-12)/(b.maxX-b.minX),(m.h-22)/(b.maxZ-b.minZ));
  const project=(x,z)=>({x:m.x+m.w/2+(x-(b.minX+b.maxX)/2)*scale,y:m.y+15+m.h/2-8+(z-(b.minZ+b.maxZ)/2)*scale});
  c.save();c.fillStyle='rgba(255,251,239,.92)';c.strokeStyle='#bdcba7';c.lineWidth=1;c.fillRect(m.x,m.y,m.w,m.h);c.strokeRect(m.x,m.y,m.w,m.h);c.fillStyle='#657752';c.font='10px sans-serif';c.textAlign='left';c.fillText(m.local?'附近 · 点标题看全域':'全域 · 点标题看附近',m.x+6,m.y+12);c.save();c.beginPath();c.rect(m.x+2,m.y+20,m.w-4,m.h-22);c.clip();
  const lake=G.LAKE,lp=project(lake.cx,lake.cz);c.fillStyle='#b3d7e4';c.beginPath();c.ellipse(lp.x,lp.y,lake.rx*scale,lake.rz*scale,0,0,Math.PI*2);c.fill();
  for(const river of G.MAP.rivers){c.beginPath();river.points.forEach(([x,z],i)=>{const p=project(x,z);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);});c.strokeStyle='#91b8c2';c.lineWidth=2;c.stroke();}
  for(const road of G.MAP.roads){c.beginPath();road.points.forEach(([x,z],i)=>{const p=project(x,z);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);});c.strokeStyle='#bfb18c';c.lineWidth=1;c.stroke();}
  for(const [point,color]of[[FUSION_MAP_LAYOUT.anchors.pen,'#a58c68'],[templePoint,'#bc8d52'],[progress.state.home,'#b17c61'],[G.player,'#73974e']])if(point){const p=project(point.x,point.z);c.fillStyle=color;c.beginPath();c.arc(p.x,p.y,point===G.player?3.5:2.5,0,Math.PI*2);c.fill();}
  c.restore();c.strokeStyle='#9aaa83';c.beginPath();c.moveTo(m.x+m.w-13,m.y+m.h-3);c.lineTo(m.x+m.w-3,m.y+m.h-13);c.stroke();c.restore();
 }
 function drawKnotTree(){if(G.mode!=='temple')return;const x=viewport.width-38,y=viewport.safeTop+145;ctx.save();ctx.strokeStyle='#9b855c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y+42);ctx.lineTo(x,y-14);ctx.stroke();ctx.fillStyle='#789765';for(const [dx,dy]of[[-13,0],[13,0],[0,-15]]){ctx.beginPath();ctx.arc(x+dx,y+dy,20,0,Math.PI*2);ctx.fill();}for(let i=0;i<Math.min(knots,10);i++){ctx.fillStyle='#c75c55';ctx.fillRect(x-16+(i%4)*10,y-9+Math.floor(i/4)*14,4,12);}ctx.fillStyle='#f7e7c4';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText('本机心愿树',x,y+57);ctx.restore();}
 const game={
  update(dt){if(paused||disposed)return;elapsed+=dt;G.update(dt);if(elapsed>saveAt){saveAt=elapsed+2.5;saveLocation();flushTemple();}},
  render(){if(disposed)return;const panel=ui.getPanelBounds(),portrait=viewport.width<viewport.height;G.setAnchorY(.58,panel&&portrait&&G.mode==='map'?Math.max(viewport.safeTop+175,Math.min(viewport.height*.58,panel.y-32)):null);G.draw();if(G.mode==='map'){const p=G.worldToScreen(G.player.x,G.player.z);G.txt(progress.state.name||'你',p.x,p.y+21,12,'#4d6541','center','700');}drawMini();drawKnotTree();ui.draw(viewport.width,viewport.height,Date.now());},
  resize(v){viewport=v;G.resize(v.width,v.height,v.pixelRatio);ui.setSafeArea({top:v.safeTop,bottom:v.safeBottom});minimap.x=clamp(minimap.x,4,v.width-minimap.w-4);minimap.y=clamp(minimap.y,v.safeTop+160,v.height-minimap.h-70);},
  pause(){paused=true;touch=null;pinch=null;mapMode=null;saveLocation();saveSheep();flushTemple();G.hide();},resume(){paused=false;G.show();},
  dispose(){if(disposed)return;game.pause();disposed=true;unsubscribe();ui.dispose();sprites.dispose();houseSprites.dispose();G.dispose();if(wxApi.__fusion?.getSnapshot===snapshot)delete wxApi.__fusion;},
  getSnapshot:snapshot,debug:{getSnapshot:snapshot,ui,engine:G,progress}
 };
 if(wxApi.__test)wxApi.__fusion={getSnapshot:snapshot,ui};
 return game;
}
