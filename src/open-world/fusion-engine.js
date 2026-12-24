import { createFusionMapLayout } from './fusion-map-layout.js';
import NXFlora from './vendor/content-flora.cjs';

/** Canvas-only port of Muse's lake, pasture and courtyard renderer. */
export function createFusionEngine(options){
 const engine={fusion:null,nearTemple:false};
'use strict';
var TAU=Math.PI*2;
function clamp(v,a,b){return v<a?a:v>b?b:v}
function lerp(a,b,t){return a+(b-a)*t}
function hyp(x,z){return Math.sqrt(x*x+z*z)}
var _seed=20261116;
function srand(){_seed=(_seed*1664525+1013904223)>>>0;return _seed/4294967296}

var MAP = createFusionMapLayout().map;

/* ================= audited placements (from ruili-pure-map-data.json elements) ================= */
/* precomputed feature centres/radii for view culling */
MAP.terrainZones.forEach(function(z){
  if(z.shape==='polygon'){var sx=0,sz=0;z.points.forEach(function(p){sx+=p[0];sz+=p[1]});z._cx=sx/z.points.length;z._cz=sz/z.points.length;z._r=0;z.points.forEach(function(p){z._r=Math.max(z._r,hyp(p[0]-z._cx,p[1]-z._cz))});}
  else{z._cx=z.cx;z._cz=z.cz;z._r=Math.max(z.rx,z.rz)}
});
function featCR(pts){var sx=0,sz=0;pts.forEach(function(p){sx+=p[0];sz+=p[1]});var cx=sx/pts.length,cz=sz/pts.length,r=0;pts.forEach(function(p){r=Math.max(r,hyp(p[0]-cx,p[1]-cz))});return {cx:cx,cz:cz,r:r}}
MAP.roads.forEach(function(rd){var c=featCR(rd.points);rd._cx=c.cx;rd._cz=c.cz;rd._r=c.r});
MAP.rivers.forEach(function(rv){var c=featCR(rv.points);rv._cx=c.cx;rv._cz=c.cz;rv._r=c.r});
var curScale=9;
/* implant anchors — derived from MAP.elements so the pure-map JSON stays
   the single source of truth. Human scale is NOT scaled with geography. */
function mapEl(id){for(var i=0;i<MAP.elements.length;i++)if(MAP.elements[i].id===id)return MAP.elements[i];return null}
var _penE=mapEl('mianmian-pasture'),_houseE=mapEl('reserved-homestead'),_terrE=mapEl('shansi-temple');
var PEN={minX:_penE.bounds.minX,maxX:_penE.bounds.maxX,minZ:_penE.bounds.minZ,maxZ:_penE.bounds.maxZ,
  cx:_penE.center.x,cz:_penE.center.z,gateZ0:_penE.gate.z-4,gateZ1:_penE.gate.z+4};
var HOUSE={minX:_houseE.bounds.minX,maxX:_houseE.bounds.maxX,minZ:_houseE.bounds.minZ,maxZ:_houseE.bounds.maxZ,
  cx:_houseE.center.x,cz:_houseE.center.z};
var TERR={minX:_terrE.precinct.bounds.minX,maxX:_terrE.precinct.bounds.maxX,minZ:_terrE.precinct.bounds.minZ,maxZ:_terrE.precinct.bounds.maxZ,
  cx:_terrE.precinct.center.x,cz:_terrE.precinct.center.z};
var GATE={x:_terrE.gate.x,z:_terrE.gate.z};
var _hall=_terrE.inside['大殿'],_bell=_terrE.inside['钟亭'],_pag=_terrE.inside['金塔'],_shed=_penE.inside['羊棚'];
var HALL_R={minX:_hall.x-_hall.w/2,maxX:_hall.x+_hall.w/2,minZ:_hall.z-_hall.d/2,maxZ:_hall.z+_hall.d/2};
var BELL_R={minX:_bell.x-_bell.w/2,maxX:_bell.x+_bell.w/2,minZ:_bell.z-_bell.d/2,maxZ:_bell.z+_bell.d/2};
var SHED_R={minX:_shed.x-_shed.w/2,maxX:_shed.x+_shed.w/2,minZ:_shed.z-_shed.d/2,maxZ:_shed.z+_shed.d/2};
var LAKE={cx:MAP.waterBodies[0].cx,cz:MAP.waterBodies[0].cz,rx:MAP.waterBodies[0].rx,rz:MAP.waterBodies[0].rz};
var PAGODA={x:_pag.x,z:_pag.z,r:3.2};
var TROUGH_W={x:_penE.inside['水槽'].x,z:_penE.inside['水槽'].z,r:1.7},
    TROUGH_F={x:_penE.inside['食槽'].x,z:_penE.inside['食槽'].z,r:1.7},
    HAY={x:_penE.inside['草垛'].x,z:_penE.inside['草垛'].z,r:2.3};
var LANE_CX=(PEN.maxX+HOUSE.minX)/2;
/* spawn + trial teleports: on 瑞丽大道 at the 牧场路 junction (avenue
   centreline z≈122.9 at the lane x; audited dry of the lake ellipse) */
var SPAWN={x:LANE_CX,z:76};
var TP_PEN={x:LANE_CX,z:76};
var TP_TEMPLE={x:GATE.x,z:GATE.z+11};
var TERR_LANTERNS=[[TERR.cx-18,TERR.cz+13],[TERR.cx-4,TERR.cz+13],[TERR.cx+8,TERR.cz+13],[TERR.cx-18,TERR.cz+3],[TERR.cx+20,TERR.cz+3]];
var TERR_PINES=[[TERR.cx-18.5,TERR.cz-13.5],[TERR.cx+18.5,TERR.cz-13.5],[TERR.cx-18.5,TERR.cz-4]];

/* ================= sheep identity data — verbatim from mianmian-pasture ================= */
var COLORS=[
  {n:'奶油',base:'#F6EDDB',deep:'#8C7860'},{n:'燕麦',base:'#E6D5B8',deep:'#7E6A52'},
  {n:'雾蓝',base:'#CBD8DA',deep:'#5F7276'},{n:'浅粉',base:'#F4D1C9',deep:'#8E655E'},
  {n:'苔绿',base:'#CBD8B3',deep:'#68794F'},{n:'云白',base:'#FBF7EF',deep:'#7C6B58'},
  {n:'可可',base:'#B79C87',deep:'#4F3E32'}];
var HATS=[{key:'none',label:'无',ic:'✕'},{key:'straw',label:'草帽',ic:'👒'},
  {key:'knit',label:'针织帽',ic:'🧶'},{key:'flower',label:'小花冠',ic:'🌸'},
  {key:'party',label:'派对帽',ic:'🎉'},{key:'shell',label:'贝壳帽',ic:'🐚'},
  {key:'scarf',label:'围巾',ic:'🧣'},{key:'bell',label:'铃铛',ic:'🔔'}];
var MOODS=[{name:'好奇·喜欢到处走走',rad:3,speed:.62,idle:[.7,2]},
  {name:'安静·喜欢晒太阳',rad:.9,speed:.28,idle:[3,6.5]},
  {name:'胆小·总躲在树后',rad:1.5,speed:.46,idle:[2,4.5]},
  {name:'贪吃·惦记着花',rad:2.4,speed:.54,idle:[1,2.8]},
  {name:'爱睡·一整天打盹',rad:.6,speed:.2,idle:[5,10]},
  {name:'温柔·爱凑近朋友',rad:2,speed:.42,idle:[1.4,3.8]}];
var STORIES=['把花戴在头上，把春天带在身边。','喜欢在草坡上打滚，滚完装作什么都没发生。',
  '听见风声就抬头，好像有人在叫它。','每天走同一条小路，走到一半就忘了要去哪。',
  '把云看成一团棉花，可以看很久。','会轻轻顶你的手心，然后飞快跑开。',
  '雨停之后，它第一个跑到河边。','觉得每一朵花都值得停下来。',
  '白天发呆，晚上数星星。','藏了一颗小石子，当成宝贝。',
  '喜欢挨着别的小羊坐着，一句话也不说。','风把毛吹乱了，它也懒得理。',
  '在树荫里打盹，梦见自己在飞。','走路慢慢的，但从不迟到。',
  '把脸埋进草里，闻一闻今天。','看见好看的天，会轻轻咩一声。'];
var SHEEP_SEED=[['小满',3,'knit',0,2.4,5.4],['云生',5,'none',1,-.8,3.6],
  ['阿糯',0,'straw',4,3.7,1.4],['拾一',1,'none',0,5.4,3],['树里',4,'flower',2,-4.6,4.2],
  ['麦芽',1,'party',3,1.4,-2.6],['眠眠',2,'none',4,-2.4,-.4],['小野',6,'none',0,6.2,-.8],
  ['团子',5,'scarf',5,.4,7.2],['茶茶',0,'bell',1,-4,2],['慢慢',2,'shell',1,3.2,6.4]];
/* seed positions are pasture-local; map them into the pen (local span ~13.4 x 13 -> pen interior) */
function seedToPen(lx,lz){return {x:PEN.cx+lx*1.55, z:PEN.cz+lz*1.55}}

/* ================= state ================= */
var cv=options.canvas, ctx=options.ctx || cv.getContext('2d');
var view={w:1280,h:800,dpr:1};
var mode='map'; /* 'map' | 'temple' */
var cam={x:SPAWN.x,z:SPAWN.z,scale:9,follow:true};
var viewMode='follow'; /* map camera: 'follow' | 'overview' */
var fov={scale:11};    /* follow-view px per game unit */
var yaw=0,yawT=0;      /* camera yaw: 0 = facing north (-Z), forward=(sin,-cos) */
var player={x:SPAWN.x,z:SPAWN.z,dir:1,face:1,walkPh:0,moving:false,heading:0,headingTarget:0,
  tx:null,tz:null,wp:[],stuckT:0,lastX:SPAWN.x,lastZ:SPAWN.z};
var keys={};
var zoneName='瑞丽大道', houseToastArmed=true;
var selected=null, dragSheep=null;
var tNow=0;

/* temple state */
var temple={tx:0,tz:7.2,dir:-1,walkPh:0,moving:false,mtx:null,mtz:null,
  bow:0,beads:0,fishCount:0,ambience:false,sitting:false,autoFish:false,fishT:0,bowT:0,prayT:0,beadPh:0,fishAnim:0,bowAnim:0,prayAnim:0};
var MONKS=[{x:-4.2,z:1.8,ph:0},{x:3.6,z:4.2,ph:2.1},{x:-1.6,z:-3.4,ph:4.2}];
/* walking monks — ported from the Sansa demo's NPC walkers: slow
   back-and-forth loops on quiet courtyard paths, pausing at each
   end. They never block the player (no collision either way).
   face: 1 = toward viewer (+z), -1 = away, 2/-2 = east/west. */
var WMONKS=[
  {x:-5.6,z:5.5,axis:'z',a:-4.6,b:7.6,to:true,pause:0,speed:1.05,walkPh:0,face:1,moving:false,ph:1.3},
  {x:2.2,z:-4.2,axis:'z',a:-4.6,b:7.6,to:true,pause:1.2,speed:.9,walkPh:2,face:1,moving:false,ph:3.1},
  {x:-9,z:8.8,axis:'x',a:-12,b:12,to:true,pause:.6,speed:1.15,walkPh:4,face:2,moving:false,ph:5.2}
];

/* ================= sheep build + persistence ================= */
var STORE_KEY='ruili-assembly-v1';
var sheep=[];
function makeSheep(i,s){
  var p=seedToPen(s[4],s[5]);
  return {id:i,name:s[0],ci:s[1],hat:s[2],mood:s[3],
    story:STORIES[(i*5+2)%STORIES.length],
    x:p.x,z:p.z,tx:p.x,tz:p.z,dir:i%2?1:-1,sc:.95+((i*37)%23)/100,
    phase:i*1.37,bob:i*2.1,state:'idle',t:.6+(i%5)*.7,grazeDip:0,hopT:0,lift:0};
}
for(var si=0;si<SHEEP_SEED.length;si++) sheep.push(makeSheep(si,SHEEP_SEED[si]));
function saveState(){return engine.fusion?.saveState?.()}
function debounceSave(){return saveState()}
/* ================= collision ================= */
var FENCES=[
  [PEN.minX,PEN.minZ,PEN.maxX,PEN.minZ],[PEN.minX,PEN.maxZ,PEN.maxX,PEN.maxZ],
  [PEN.minX,PEN.minZ,PEN.minX,PEN.maxZ],
  [PEN.maxX,PEN.minZ,PEN.maxX,PEN.gateZ0],[PEN.maxX,PEN.gateZ1,PEN.maxX,PEN.maxZ]];
function pushSeg(x,z,r,s){
  var dx=s[2]-s[0],dz=s[3]-s[1],L2=dx*dx+dz*dz;
  var t=L2?clamp(((x-s[0])*dx+(z-s[1])*dz)/L2,0,1):0;
  var cx=s[0]+t*dx,cz=s[1]+t*dz,ox=x-cx,oz=z-cz,d=hyp(ox,oz);
  if(d<r){
    if(d<1e-4){ox=-dz;oz=dx;d=hyp(ox,oz)||1}
    x=cx+ox/d*r; z=cz+oz/d*r;
  }
  return [x,z];
}
function pushRect(x,z,r,R){
  var cx=clamp(x,R.minX,R.maxX),cz=clamp(z,R.minZ,R.maxZ);
  var ox=x-cx,oz=z-cz,d=hyp(ox,oz);
  if(d<r){
    if(d<1e-4){
      var dl=x-R.minX,dr=R.maxX-x,dt=z-R.minZ,db=R.maxZ-z,m=Math.min(dl,dr,dt,db);
      if(m===dl)x=R.minX-r;else if(m===dr)x=R.maxX+r;else if(m===dt)z=R.minZ-r;else z=R.maxZ+r;
    }else{x=cx+ox/d*r;z=cz+oz/d*r}
  }
  return [x,z];
}
function pushCircle(x,z,r,c){
  var ox=x-c.x,oz=z-c.z,d=hyp(ox,oz),rr=r+c.r;
  if(d<rr){if(d<1e-4){ox=1;oz=0;d=1}x=c.x+ox/d*rr;z=c.z+oz/d*rr}
  return [x,z];
}
function pushLake(x,z,r){
  var ex=(x-LAKE.cx)/(LAKE.rx+r),ez=(z-LAKE.cz)/(LAKE.rz+r),q=ex*ex+ez*ez;
  if(q<1){var s=1/Math.sqrt(q||1e-6);x=LAKE.cx+ex*s*(LAKE.rx+r);z=LAKE.cz+ez*s*(LAKE.rz+r)}
  return [x,z];
}
function collideMap(x,z,r){
  x=clamp(x,MAP.bounds.minX+r,MAP.bounds.maxX-r);
  z=clamp(z,MAP.bounds.minZ+r,MAP.bounds.maxZ-r);
  var p=pushLake(x,z,r);x=p[0];z=p[1];
  for(var i=0;i<FENCES.length;i++){p=pushSeg(x,z,r,FENCES[i]);x=p[0];z=p[1]}
  p=pushRect(x,z,r,SHED_R);x=p[0];z=p[1];
  p=pushRect(x,z,r,HALL_R);x=p[0];z=p[1];
  p=pushRect(x,z,r,BELL_R);x=p[0];z=p[1];
  p=pushCircle(x,z,r,PAGODA);x=p[0];z=p[1];
  p=pushCircle(x,z,r,TROUGH_W);x=p[0];z=p[1];
  p=pushCircle(x,z,r,TROUGH_F);x=p[0];z=p[1];
  p=pushCircle(x,z,r,HAY);x=p[0];z=p[1];
  return [x,z];
}
function inPen(x,z,m){
  m=m||0;
  return x>PEN.minX+m&&x<PEN.maxX-m&&z>PEN.minZ+m&&z<PEN.maxZ-m;
}
function pointInRect(x,z,R,m){m=m||0;return x>R.minX+m&&x<R.maxX-m&&z>R.minZ+m&&z<R.maxZ-m}

/* ================= sheep behaviour (mood drives it) ================= */
function sheepTargetOK(x,z){
  if(!inPen(x,z,1.7))return false;
  if(pointInRect(x,z,SHED_R,-1.4))return false;
  if(hyp(x-TROUGH_W.x,z-TROUGH_W.z)<3)return false;
  if(hyp(x-TROUGH_F.x,z-TROUGH_F.z)<3)return false;
  if(hyp(x-HAY.x,z-HAY.z)<3.4)return false;
  return true;
}
function startWander(sp){
  var m=MOODS[sp.mood],rad=m.rad*2.3;
  for(var a=0;a<12;a++){
    var ang=Math.random()*TAU,r=.4+Math.random()*rad;
    var nx=sp.x+Math.cos(ang)*r,nz=sp.z+Math.sin(ang)*r;
    if(!sheepTargetOK(nx,nz))continue;
    sp.tx=nx;sp.tz=nz;sp.state='walk';sp.t=8;return;
  }
  sp.state='idle';sp.t=1+Math.random()*1.6;
}
function updateSheep(dt){
  for(var i=0;i<sheep.length;i++){
    var sp=sheep[i];
    if(dragSheep===sp){sp.bob+=dt*2;continue}
    sp.t-=dt;
    if(sp.hopT>0)sp.hopT=Math.max(0,sp.hopT-dt*1.4);
    if(sp.state==='walk'){
      var dx=sp.tx-sp.x,dz=sp.tz-sp.z,d=hyp(dx,dz);
      var spd=MOODS[sp.mood].speed*2.6;
      if(d<.15||sp.t<=0){
        if(d<1.2&&Math.random()<.45){sp.state='graze';sp.t=1.4+Math.random()*1.8}
        else{sp.state='idle';var im=MOODS[sp.mood].idle;sp.t=im[0]+Math.random()*(im[1]-im[0])}
      }else{
        var step=Math.min(d,spd*dt);
        sp.x+=dx/d*step;sp.z+=dz/d*step;
        if(Math.abs(dx)>.05)sp.dir=dx>0?1:-1;
        sp.bob+=dt*6.5;
      }
    }else if(sp.state==='graze'){
      sp.grazeDip=Math.min(1,sp.grazeDip+dt*3);
      sp.bob+=dt*1.1;
      if(sp.t<=0){sp.state='idle';var im2=MOODS[sp.mood].idle;sp.t=(im2[0]+Math.random()*(im2[1]-im2[0]))*.7}
    }else{ /* idle */
      sp.grazeDip=Math.max(0,sp.grazeDip-dt*3);
      sp.bob+=dt*1.25;
      if(sp.t<=0)startWander(sp);
    }
    /* hard containment: fence is a wall for sheep too */
    var p=[sp.x,sp.z];
    for(var f=0;f<FENCES.length;f++)p=pushSeg(p[0],p[1],1.05,FENCES[f]);
    p=pushRect(p[0],p[1],1.05,SHED_R);
    p=pushCircle(p[0],p[1],1.0,TROUGH_W);
    p=pushCircle(p[0],p[1],1.0,TROUGH_F);
    p=pushCircle(p[0],p[1],1.0,HAY);
    sp.x=clamp(p[0],PEN.minX+1.05,PEN.maxX-1.05);
    sp.z=clamp(p[1],PEN.minZ+1.05,PEN.maxZ-1.05);
  }
  /* gentle separation so they don't stack */
  for(var a=0;a<sheep.length;a++)for(var b=a+1;b<sheep.length;b++){
    var A=sheep[a],B=sheep[b],ox=B.x-A.x,oz=B.z-A.z,d=hyp(ox,oz);
    if(d>0.01&&d<1.7){var push=(1.7-d)/2;A.x-=ox/d*push;A.z-=oz/d*push;B.x+=ox/d*push;B.z+=oz/d*push}
  }
  for(var k=0;k<sheep.length;k++){
    sheep[k].x=clamp(sheep[k].x,PEN.minX+1.05,PEN.maxX-1.05);
    sheep[k].z=clamp(sheep[k].z,PEN.minZ+1.05,PEN.maxZ-1.05);
  }
}

/* ================= player movement ================= */
function setMoveTarget(x,z){
  player.wp.length=0;
  var pin=inPen(player.x,player.z),tin=inPen(x,z);
  if(pin!==tin){
    if(pin){player.wp.push([PEN.maxX-3,PEN.cz])}
    player.wp.push([-100.2,-2]);
    if(!pin){player.wp.push([PEN.maxX-3,PEN.cz])}
  }
  player.tx=x;player.tz=z;player.stuckT=0;player.lastX=player.x;player.lastZ=player.z;
}
function clearTarget(){player.tx=null;player.tz=null;player.wp.length=0}
function moveToward(dt,px,pz,getPos,setPos,speed,radius,collideFn){
  var dx=px-getPos.x,dz=pz-getPos.z,d=hyp(dx,dz);
  if(d<.25)return true;
  var remain=speed*dt,guard=0;
  while(remain>0&&guard++<24){
    var step=Math.min(remain,d,.45);
    var nx=getPos.x+dx/d*step,nz=getPos.z+dz/d*step;
    var p=collideFn(nx,nz,radius);
    setPos(p[0],p[1]);
    remain-=step;
    dx=px-getPos.x;dz=pz-getPos.z;d=hyp(dx,dz);
    if(d<.25)return true;
  }
  return d<.25;
}
function angDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
function movePlayerBy(wx,wz,dt){
  var remain=14*dt,guard=0;
  while(remain>0&&guard++<24){
    var step=Math.min(remain,.45);
    var p=collideMap(player.x+wx*step,player.z+wz*step,.9);
    player.x=p[0];player.z=p[1];remain-=step;
  }
}
function updatePlayer(dt){
  var typing=isTyping(),ix=0,iz=0;
  if(!typing){
    if(keys.ArrowLeft||keys.KeyA)ix-=1;
    if(keys.ArrowRight||keys.KeyD)ix+=1;
    if(keys.ArrowUp||keys.KeyW)iz+=1;
    if(keys.ArrowDown||keys.KeyS)iz-=1;
  }
  player.moving=false;
  if(ix||iz){
    clearTarget();
    var wx,wz;
    if(viewMode==='follow'){wx=Math.cos(yaw)*ix+Math.sin(yaw)*iz;wz=Math.sin(yaw)*ix-Math.cos(yaw)*iz}
    else{wx=ix;wz=-iz}
    var L=hyp(wx,wz);wx/=L;wz/=L;
    movePlayerBy(wx,wz,dt);
    /* forward input turns the avatar (camera follows); pure back/strafe keeps facing (backpedal) */
    if(iz>0)player.headingTarget=Math.atan2(wx,-wz);
    player.moving=true;player.walkPh+=dt*9;
    if(Math.abs(wx)>.1)player.face=wx>0?1:-1;
  }else if(player.tx!==null){
    var goal=player.wp.length?player.wp[0]:[player.tx,player.tz];
    var arrived=moveToward(dt,goal[0],goal[1],player,function(x,z){player.x=x;player.z=z},14,.9,collideMap);
    player.moving=true;player.walkPh+=dt*9;
    var dxg=goal[0]-player.x,dzg=goal[1]-player.z;
    if(hyp(dxg,dzg)>.3){player.headingTarget=Math.atan2(dxg,-dzg);if(Math.abs(dxg)>.3)player.face=dxg>0?1:-1}
    if(arrived){
      if(player.wp.length){player.wp.shift();player.stuckT=0;player.lastX=player.x;player.lastZ=player.z}
      else clearTarget();
    }else{
      player.stuckT+=dt;
      if(player.stuckT>.55){
        if(hyp(player.x-player.lastX,player.z-player.lastZ)<.12){clearTarget()}
        else{player.lastX=player.x;player.lastZ=player.z;player.stuckT=0}
      }
    }
  }
  if(player.moving){
    player.heading+=angDiff(player.headingTarget,player.heading)*(1-Math.exp(-dt/0.09));
    yawT=player.heading;
  }
  updateZone();
}
function distToRoad(x,z,pts){
  var best=1e9;
  for(var i=0;i<pts.length-1;i++){
    var s=[pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]];
    var dx=s[2]-s[0],dz=s[3]-s[1],L2=dx*dx+dz*dz;
    var t=L2?clamp(((x-s[0])*dx+(z-s[1])*dz)/L2,0,1):0;
    best=Math.min(best,hyp(x-(s[0]+t*dx),z-(s[1]+t*dz)));
  }
  return best;
}
function roadById(id){for(var i=0;i<MAP.roads.length;i++)if(MAP.roads[i].id===id)return MAP.roads[i];return null}
function updateZone(){
  var x=player.x,z=player.z,nz;
  if(inPen(x,z))nz='弄莫湖北岸 · 绵绵牧场羊圈';
  else if(pointInRect(x,z,HOUSE))nz='预留宅地 · 等你建房';
  else if(pointInRect(x,z,TERR))nz='姐勒金塔山 · 山寺';
  else if(hyp((x-LAKE.cx)/LAKE.rx,(z-LAKE.cz)/LAKE.rz)<1.35)nz='弄莫湖畔';
  else if(distToRoad(x,z,roadById('ruili-avenue').points)<8.5)nz='瑞丽大道';
  else if(distToRoad(x,z,roadById('taxia-road').points)<6)nz='塔下路 · 去金塔山';
  else if(hyp(x-0,z-2)<46)nz='瑞丽（勐卯）';
  else nz='瑞丽坝 · 田野';
  if(nz!==zoneName){zoneName=nz;options.onZone?.(nz)}
  var onHouse=pointInRect(x,z,HOUSE);
  if(onHouse&&houseToastArmed){houseToastArmed=false;toast('这是给你留的宅地（30×32），房子你来建')}
  if(!onHouse)houseToastArmed=true;
  engine.nearTemple=pointInRect(x,z,TERR,-1);
}
function isTyping(){return false}
function toast(message){options.onToast?.(message)}

/* ================= audio — WebAudio synthesis, ported from sansa-temple ================= */
var actx=null,master=null,windGain=null,soundOn=true,audioNodes=[];
function initAudio(){
  if(actx){try{actx.resume?.()?.catch?.(()=>{})}catch{}return}
  if(typeof options.createAudioContext!=='function')return;
  try{actx=options.createAudioContext();if(!actx||typeof actx.createGain!=='function'){actx=null;return}
  master=actx.createGain();master.gain.value=soundOn?.9:0;master.connect(actx.destination);}catch(e){actx=null;master=null;return}
  try{
    var sr=actx.sampleRate;
    var buf=actx.createBuffer(1,sr*5,sr),d=buf.getChannelData(0),last=0;
    for(var i=0;i<d.length;i++){var wv=Math.random()*2-1;last=last*.988+wv*.012;d[i]=last*3.2}
    var src=actx.createBufferSource();src.buffer=buf;src.loop=true;
    var lp=actx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=540;lp.Q.value=.35;
    var hp=actx.createBiquadFilter();hp.type='highpass';hp.frequency.value=60;
    windGain=actx.createGain();windGain.gain.value=.05;
    src.connect(lp);lp.connect(hp);hp.connect(windGain);windGain.connect(master);src.start();audioNodes.push(src);
    var lfo=actx.createOscillator();lfo.frequency.value=.045;
    var lg=actx.createGain();lg.gain.value=.02;lfo.connect(lg);lg.connect(windGain.gain);lfo.start();audioNodes.push(lfo);
  }catch(e){}
}
function bellTone(mul){
  if(!actx||!soundOn)return;
  var now=actx.currentTime;
  var parts=[[1,.14],[2.02,.075],[2.76,.05],[4.07,.03],[5.43,.018]];
  for(var i=0;i<parts.length;i++){
    var o=actx.createOscillator(),g=actx.createGain();
    o.type='sine';o.frequency.setValueAtTime(132*parts[i][0],now);
    g.gain.setValueAtTime(.0001,now);
    g.gain.exponentialRampToValueAtTime(parts[i][1]*(mul||1),now+.02);
    g.gain.exponentialRampToValueAtTime(.0001,now+7/(1+i*.5));
    o.connect(g);g.connect(master);o.start(now);o.stop(now+8);
  }
}
function woodFish(){
  if(!actx||!soundOn)return;
  var now=actx.currentTime;
  var o=actx.createOscillator(),g=actx.createGain(),bp=actx.createBiquadFilter();
  o.type='sine';
  o.frequency.setValueAtTime(340,now);
  o.frequency.exponentialRampToValueAtTime(180,now+.10);
  bp.type='bandpass';bp.frequency.value=420;bp.Q.value=1.2;
  g.gain.setValueAtTime(.0001,now);
  g.gain.exponentialRampToValueAtTime(.13,now+.005);
  g.gain.exponentialRampToValueAtTime(.0001,now+.22);
  o.connect(bp);bp.connect(g);g.connect(master);
  o.start(now);o.stop(now+.26);
  var sb=actx.createBuffer(1,600,actx.sampleRate),sd=sb.getChannelData(0);
  for(var i=0;i<sd.length;i++)sd[i]=(Math.random()*2-1)*Math.pow(1-i/sd.length,6);
  var ns=actx.createBufferSource();ns.buffer=sb;
  var ng=actx.createGain();ng.gain.value=.10;
  ns.connect(ng);ng.connect(master);ns.start(now);
}
function beadClick(){
  if(!actx||!soundOn)return;
  var now=actx.currentTime;
  var o=actx.createOscillator(),g=actx.createGain();
  o.type='triangle';o.frequency.value=1550+Math.random()*260;
  g.gain.setValueAtTime(.0001,now);
  g.gain.exponentialRampToValueAtTime(.030,now+.004);
  g.gain.exponentialRampToValueAtTime(.0001,now+.075);
  o.connect(g);g.connect(master);o.start(now);o.stop(now+.09);
}
function prayTone(){
  if(!actx||!soundOn)return;
  var now=actx.currentTime;
  var o=actx.createOscillator(),g=actx.createGain();
  o.type='sine';o.frequency.setValueAtTime(523.25,now);
  g.gain.setValueAtTime(.0001,now);
  g.gain.exponentialRampToValueAtTime(.040,now+.09);
  g.gain.exponentialRampToValueAtTime(.0001,now+1.6);
  o.connect(g);g.connect(master);o.start(now);o.stop(now+1.7);
}
/* chime + birdCall — ported verbatim from the Sansa demo; they are
   the temple's ambient layers (the wind loop already runs globally,
   as in the original). Scheduled only while inside the temple and
   stopped cleanly on exit. */
function chime(){
  if(!actx||!soundOn)return;
  var scale=[587.33,659.25,783.99,880,987.77,1174.66];
  var f=scale[(Math.random()*scale.length)|0];
  var now=actx.currentTime;
  var o=actx.createOscillator(),g=actx.createGain();
  o.type='triangle';o.frequency.value=f;
  g.gain.setValueAtTime(.0001,now);
  g.gain.exponentialRampToValueAtTime(.026,now+.008);
  g.gain.exponentialRampToValueAtTime(.0001,now+1.9);
  o.connect(g);g.connect(master);o.start(now);o.stop(now+2);
}
function birdCall(){
  if(!actx||!soundOn)return;
  var now=actx.currentTime;
  var n=2+((Math.random()*3)|0);
  for(var i=0;i<n;i++){
    var t=now+i*(.12+Math.random()*.09);
    var o=actx.createOscillator(),g=actx.createGain();
    o.type='sine';
    var base=2100+Math.random()*1100;
    o.frequency.setValueAtTime(base,t);
    o.frequency.exponentialRampToValueAtTime(base*1.3,t+.05);
    o.frequency.exponentialRampToValueAtTime(base*.82,t+.13);
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(.020,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+.19);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+.24);
  }
}
var ambTimers=[];
function startAmbience(){
  stopAmbience();
  temple.ambience=true;
  ambTimers.push(setTimeout(function(){if(mode==='temple')chime()},700));
  ambTimers.push(setInterval(function(){if(mode==='temple'&&soundOn&&Math.random()<.45)chime()},7000));
  ambTimers.push(setInterval(function(){if(mode==='temple'&&soundOn)birdCall()},11000+Math.random()*7000));
}
function stopAmbience(){
  temple.ambience=false;
  for(var i=0;i<ambTimers.length;i++){clearInterval(ambTimers[i]);clearTimeout(ambTimers[i])}
  ambTimers=[];
}

/* ================= temple mode ================= */
var TCOLL={minX:-15.6,maxX:15.6,minZ:-12.2,maxZ:10.6};
var THALL={minX:-11,maxX:11,minZ:-13,maxZ:-6};
var TFISH={minX:5.9,maxX:9.6,minZ:-3.6,maxZ:-.4};
var TBEAD={minX:11.6,maxX:14.4,minZ:1.6,maxZ:4.4};
function collideTemple(x,z,r){
  x=clamp(x,TCOLL.minX+r,TCOLL.maxX-r);
  z=clamp(z,TCOLL.minZ+r,TCOLL.maxZ-r);
  var p=pushRect(x,z,r,THALL);x=p[0];z=p[1];
  p=pushCircle(x,z,r,{x:-8.5,z:0,r:2.3});x=p[0];z=p[1];
  p=pushRect(x,z,r,TFISH);x=p[0];z=p[1];
  p=pushRect(x,z,r,TBEAD);x=p[0];z=p[1];
  return [x,z];
}
var returnPoint=null;
function enterTemple(){
 if(mode==='temple')return;
 returnPoint={x:player.x,z:player.z,heading:player.heading};clearTarget();
 initAudio();mode='temple';startAmbience();
 temple.tx=0;temple.tz=7.2;temple.mtx=null;temple.mtz=null;temple.sitting=false;
 zoneName='安和里 · 总佛寺庭院样板';options.onZone?.(zoneName);toast('在这里慢慢待一会儿');
}
function exitTemple(){
 if(mode!=='temple')return;
 mode='map';temple.autoFish=false;temple.autoBow=false;temple.mtx=null;temple.mtz=null;temple.sitting=false;
 stopAmbience();
 if(returnPoint){player.x=returnPoint.x;player.z=returnPoint.z;setHeading(returnPoint.heading)}
 clearTarget();viewMode='follow';cam.x=player.x;cam.z=player.z;cam.follow=true;updateZone();
}
function syncTempleUI(){options.onTempleState?.(temple)}
function doPray(){
  initAudio();if(mode!=='temple')return;
  temple.prayAnim=1;prayTone();toast('合掌 · 心里安静一下');
}
function doBow(){
  initAudio();if(mode!=='temple')return;
  if(temple.sitting){temple.sitting=false;syncTempleUI()}
  temple.bowAnim=1;temple.bow++;beadClick();syncTempleUI();
  if(temple.bow%108===0){bellTone(1.1);toast('一零八拜 · 圆满')}
}
function doFish(){
  initAudio();if(mode!=='temple')return;
  temple.fishAnim=1;temple.fishCount++;woodFish();
}
function doBeads(){
  initAudio();if(mode!=='temple')return;
  temple.beads++;temple.beadPh+=TAU/12;beadClick();syncTempleUI();
  if(temple.beads%108===0){bellTone(.7);toast('一百零八颗 · 放下')}
}
function doSit(){
  initAudio();if(mode!=='temple')return;
  temple.sitting=!temple.sitting;syncTempleUI();
  if(temple.sitting){toast('静坐 · 想坐多久坐多久');chime()}
}
function updateTemple(dt){
  if(temple.fishAnim>0)temple.fishAnim=Math.max(0,temple.fishAnim-dt*3.4);
  if(temple.bowAnim>0)temple.bowAnim=Math.max(0,temple.bowAnim-dt*.62);
  if(temple.prayAnim>0)temple.prayAnim=Math.max(0,temple.prayAnim-dt*.7);
  if(temple.autoFish){
    temple.fishT-=dt;
    if(temple.fishT<=0){temple.fishT=.48;temple.fishAnim=1;temple.fishCount++;woodFish()}
  }
  var vx=0,vz=0;
  if(!isTyping()){
    if(keys.ArrowLeft||keys.KeyA)vx-=1;
    if(keys.ArrowRight||keys.KeyD)vx+=1;
    if(keys.ArrowUp||keys.KeyW)vz-=1;
    if(keys.ArrowDown||keys.KeyS)vz+=1;
  }
  temple.moving=false;
  if(vx||vz){
    temple.mtx=null;
    if(temple.sitting){temple.sitting=false;syncTempleUI()}
    var L=hyp(vx,vz);vx/=L;vz/=L;
    var remain=8.5*dt,guard=0;
    while(remain>0&&guard++<20){
      var step=Math.min(remain,.4);
      var p=collideTemple(temple.tx+vx*step,temple.tz+vz*step,.8);
      temple.tx=p[0];temple.tz=p[1];remain-=step;
    }
    temple.moving=true;temple.walkPh+=dt*8;
    if(Math.abs(vx)>.1)temple.dir=vx>0?1:-1;
  }else if(temple.mtx!==null&&temple.mtx!==undefined){
    var arrived=moveToward(dt,temple.mtx,temple.mtz,{get x(){return temple.tx},get z(){return temple.tz}},function(x,z){temple.tx=x;temple.tz=z},8.5,.8,collideTemple);
    temple.moving=true;temple.walkPh+=dt*8;
    var dxg=temple.mtx-temple.tx;if(Math.abs(dxg)>.3)temple.dir=dxg>0?1:-1;
    if(arrived)temple.mtx=null;
  }
  for(var wi=0;wi<WMONKS.length;wi++){
    var wm=WMONKS[wi];
    if(wm.pause>0){wm.pause-=dt;wm.moving=false;continue}
    var tgt=wm.to?wm.b:wm.a;
    var cur=wm.axis==='z'?wm.z:wm.x,d=tgt-cur;
    if(Math.abs(d)<.12){wm.to=!wm.to;wm.pause=1.6+(wi%3)*.9;wm.moving=false}
    else{
      var stp=(d>0?1:-1)*wm.speed*dt;
      if(wm.axis==='z'){wm.z+=stp;wm.face=stp>0?1:-1}
      else{wm.x+=stp;wm.face=stp>0?2:-2}
      wm.walkPh+=dt*6.5*wm.speed;wm.moving=true;
    }
  }
}

/* ================= drawing helpers ================= */
function w2sX(x){return (x-cam.x)*cam.scale+view.w/2}
function w2sY(z){return (z-cam.z)*cam.scale+view.h/2}
function s2wX(px){return (px-view.w/2)/cam.scale+cam.x}
function s2wY(py){return (py-view.h/2)/cam.scale+cam.z}
function anchorX(){return view.w/2}
function anchorY(){return Number.isFinite(engine.anchorPixel)?engine.anchorPixel:view.h*(Number.isFinite(engine.anchorRatio)?engine.anchorRatio:.58)}
function worldToScreen(x,z){
  if(viewMode==='follow'){
    var dx=x-player.x,dz=z-player.z,cY=Math.cos(yaw),sY=Math.sin(yaw);
    var vx=dx*cY+dz*sY,vf=dx*sY-dz*cY;
    return {x:anchorX()+vx*fov.scale,y:anchorY()-vf*fov.scale,vf:vf};
  }
  return {x:w2sX(x),y:w2sY(z),vf:0};
}
function screenToWorld(px,py){
  if(viewMode==='follow'){
    var vx=(px-anchorX())/fov.scale,vf=(anchorY()-py)/fov.scale,cY=Math.cos(yaw),sY=Math.sin(yaw);
    return {x:player.x+vx*cY+vf*sY, z:player.z+vx*sY-vf*cY};
  }
  return {x:s2wX(px),z:s2wY(py)};
}
function smoothPath(pts){
  ctx.beginPath();
  ctx.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length-1;i++){
    var mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;
    ctx.quadraticCurveTo(pts[i][0],pts[i][1],mx,my);
  }
  ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
}
function ell(x,z,rx,rz){ctx.beginPath();ctx.ellipse(x,z,rx,rz,0,0,TAU)}
function circ(x,z,r){ctx.beginPath();ctx.arc(x,z,r,0,TAU)}
function rrect(x,z,w,d,r){
  ctx.beginPath();
  ctx.moveTo(x+r,z);ctx.lineTo(x+w-r,z);ctx.quadraticCurveTo(x+w,z,x+w,z+r);
  ctx.lineTo(x+w,z+d-r);ctx.quadraticCurveTo(x+w,z+d,x+w-r,z+d);
  ctx.lineTo(x+r,z+d);ctx.quadraticCurveTo(x,z+d,x,z+d-r);
  ctx.lineTo(x,z+r);ctx.quadraticCurveTo(x,z,x+r,z);ctx.closePath();
}
/* villager: cute round body, hair bun, hemp tunic. pose: {walk,sit,kneel,pray,breath,face} */
function drawVillager(x,z,face,pose){
  var bob=pose.walk?Math.abs(Math.sin(pose.walkPh))*.16:0;
  var lift=pose.sit?.34:(pose.kneel?.3:0);
  ctx.save();ctx.translate(x,z-bob*.3);
  /* shadow */
  var shv=makeShadowSpriteP();
  ctx.globalAlpha=.9;ctx.drawImage(shv,-.95,.52,1.9,.8);ctx.globalAlpha=1;
  ctx.translate(0,lift*.35);
  var bs=pose.sit?1+Math.sin(tNow*1.7)*.028:1; /* breathing while sitting */
  /* legs */
  if(pose.sit){
    ctx.fillStyle='#6E5B43';ell(0,.78,.52,.2);ctx.fill();
  }else if(!pose.kneel){
    ctx.fillStyle='#6E5B43';
    var sw=pose.walk?Math.sin(pose.walkPh)*.16:0;
    rrect(-.3+sw*.4,.5,.2,.45,.07);ctx.fill();
    rrect(.1-sw*.4,.5,.2,.45,.07);ctx.fill();
  }
  ctx.save();ctx.scale(bs,1);
  /* tunic body */
  ctx.fillStyle='#B7A06A';
  ctx.beginPath();
  ctx.moveTo(-.52,.62);ctx.lineTo(.52,.62);ctx.lineTo(.36,-.28);ctx.lineTo(-.36,-.28);ctx.closePath();ctx.fill();
  ctx.fillStyle='#A68F58';ctx.fillRect(-.42,.18,.84,.09); /* belt */
  ctx.fillStyle='#8A6D3B';ctx.fillRect(-.06,.14,.12,.17);
  /* arms */
  ctx.fillStyle='#F2C9A4';
  if(pose.pray){
    circ(-.1,-.02,.11);ctx.fill();circ(.1,-.02,.11);ctx.fill();
  }else{
    var asw=pose.walk?Math.sin(pose.walkPh)*.14:0;
    circ(-.58,.08+asw,.115);ctx.fill();circ(.58,.08-asw,.115);ctx.fill();
  }
  ctx.restore();
  /* head */
  var hy=-.62-(pose.kneel?.1:0)+(pose.pray?.07:0);
  ctx.fillStyle='#F2C9A4';circ(0,hy,.335);ctx.fill();
  ctx.fillStyle='#3A3230';
  ctx.beginPath();ctx.arc(0,hy-.03,.335,Math.PI*1.08,Math.PI*1.92);ctx.fill(); /* hair cap */
  circ(0,hy-.42,.14);ctx.fill(); /* bun */
  ctx.fillStyle='#3A3230';
  circ(-.11*1,hy+.02,.032);ctx.fill();circ(.11,hy+.02,.032);ctx.fill(); /* eyes */
  ctx.fillStyle='rgba(240,140,130,.5)';
  circ(-.19,hy+.11,.055);ctx.fill();circ(.19,hy+.11,.055);ctx.fill();
  ctx.restore();
}
/* sheep: drawn from the ported pre-rendered sprites (cached per
   wool colour × accessory × facing × variant). The sprite itself is
   static, so bob / hop / graze are done by placement: a gentle
   breathing bob, the hop arc lifts it, grazing tips it forward a
   touch around the feet, being carried lifts it and shrinks its
   soft shadow. Ground shadow is the reference's shadow sprite. */
function drawSheepSprite(sp){
  var sc=sp.sc||1;
  var img=makeSheepSpriteP(sp.ci,sp.hat,sp.dir<0,sp.id%3);
  var D=3.3*sc;
  var hop=sp.hopT>0?Math.sin(sp.hopT*Math.PI)*1.0:0;
  var liftY=(sp.lift||0)*1.6+hop;
  var bobY=Math.sin(sp.bob)*0.045;
  var sh=makeShadowSpriteP();
  ctx.save();
  ctx.globalAlpha=0.85-0.35*(sp.lift||0);
  var sw2=2.7*sc*(1-0.18*(sp.lift||0)),sh2=1.05*sc*(1-0.18*(sp.lift||0));
  ctx.drawImage(sh,-sw2/2,0.52-sh2/2,sw2,sh2);
  ctx.restore();
  ctx.save();
  ctx.translate(0,0.55-liftY+bobY);
  if(sp.grazeDip>0.02)ctx.rotate(sp.dir*sp.grazeDip*0.13);
  if((sp.lift||0)>0.05)ctx.rotate(Math.sin(tNow*9+sp.id)*0.035);
  ctx.drawImage(img,-D/2,-D,D,D);
  ctx.restore();
}
function drawSheep(sp){
  ctx.save();ctx.translate(sp.x,sp.z);
  drawSheepSprite(sp);
  ctx.restore();
  if(selected===sp){
    ctx.save();ctx.strokeStyle='rgba(95,132,66,.9)';ctx.lineWidth=3.5/curScale;
    ctx.setLineDash([9/curScale,7/curScale]);
    circ(sp.x,sp.z+.05,1.6);ctx.stroke();ctx.restore();
  }
}
/* ================================================================
   PORTED RENDERING — 绵绵牧场 (user-supplied reference file).
   The sprite makers, noise helpers and terrain colour logic below are
   ported from mianmian-pasture-reference.html (helpers rnd/hash2/
   noise2/fbm, makeSheepSprite with its clustered-wool + gradient
   shading, drawHat, makeTreeSprite, makeBushSprite, makeFlowerSprite,
   makeShadowSprite, terrainColor). Names are P-prefixed only to avoid
   colliding with this file's own helpers; the drawing code itself is
   the reference's, adapted at the call sites to this game's
   coordinates (pen rectangle in game units instead of the island).
   ================================================================ */
function pRnd(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function pSmooth(t){return t*t*(3-2*t)}
function pHash2(x,y){var h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)}
function pNoise2(x,y){
  var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  var a=pHash2(xi,yi),b=pHash2(xi+1,yi),c=pHash2(xi,yi+1),d=pHash2(xi+1,yi+1);
  var u=pSmooth(xf),v=pSmooth(yf);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function pFbm(x,y){
  return pNoise2(x,y)*0.55+pNoise2(x*2.13+7.3,y*2.13+3.1)*0.28+pNoise2(x*4.31+13.7,y*4.31+9.2)*0.17;
}
function pRR(g,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  g.beginPath();
  g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);
  g.closePath();
}
var PSPR={};
function pDrawHat(g,hat,cx,cy,s){
  g.save();g.translate(cx,cy);g.scale(s,s);
  if(hat==='straw'){
    g.fillStyle='#CBA96F';g.beginPath();g.ellipse(0,4,30,9,0,0,TAU);g.fill();
    g.fillStyle='#E4C98F';g.beginPath();g.ellipse(0,2,30,8.6,0,0,TAU);g.fill();
    g.fillStyle='#D7B474';g.beginPath();g.ellipse(0,-2,17,11,0,Math.PI,TAU);g.fill();
    g.fillStyle='#C4A261';g.fillRect(-17,-3.5,34,3);
  }else if(hat==='knit'){
    g.fillStyle='#C98E8E';
    g.beginPath();g.ellipse(0,1,19,13.5,0,Math.PI,TAU);g.closePath();g.fill();
    g.strokeStyle='rgba(150,90,90,0.45)';g.lineWidth=1.6;
    for(var i=-2;i<=2;i++){g.beginPath();g.moveTo(i*7,-11);g.lineTo(i*7,0);g.stroke()}
    g.fillStyle='#E8B4B4';g.fillRect(-19.5,-2,39,5);
    g.fillStyle='#F2D5D5';g.beginPath();g.arc(0,-14,6,0,TAU);g.fill();
  }else if(hat==='flower'){
    g.strokeStyle='#7FA05C';g.lineWidth=2.4;
    g.beginPath();g.ellipse(0,1,20,8,0,0,TAU);g.stroke();
    var cols=['#F6C6D8','#F9E08A','#FFFFFF','#F2A9C4','#FBD9A0'];
    for(var f=0;f<5;f++){
      var a=-.4+f*(Math.PI*2/5),fx=Math.cos(a)*17,fy=Math.sin(a)*7-1;
      g.fillStyle=cols[f];
      for(var p=0;p<5;p++){
        var pa=p*(Math.PI*2/5);
        g.beginPath();g.ellipse(fx+Math.cos(pa)*4,fy+Math.sin(pa)*4,4.4,3,pa,0,TAU);g.fill();
      }
      g.fillStyle='#F0B84C';g.beginPath();g.arc(fx,fy,2.4,0,TAU);g.fill();
    }
  }else if(hat==='party'){
    g.fillStyle='#E88CA0';
    g.beginPath();g.moveTo(-13,3);g.lineTo(0,-26);g.lineTo(13,3);g.closePath();g.fill();
    g.fillStyle='#F6D365';
    g.beginPath();g.moveTo(-8,-9);g.lineTo(9,-14);g.lineTo(11,-5);g.lineTo(-6,-1);g.closePath();g.fill();
    g.fillStyle='#FFF3F6';g.beginPath();g.arc(0,-27,5.4,0,TAU);g.fill();
    g.fillStyle='#D96B86';g.fillRect(-13.5,2,27,3.4);
  }else if(hat==='shell'){
    g.fillStyle='#F3E3CE';
    g.beginPath();g.moveTo(0,6);
    g.quadraticCurveTo(-24,-2,-19,-15);
    g.quadraticCurveTo(-8,-24,0,-24);
    g.quadraticCurveTo(8,-24,19,-15);
    g.quadraticCurveTo(24,-2,0,6);g.fill();
    g.strokeStyle='rgba(196,158,110,0.65)';g.lineWidth=1.6;
    for(var s2=-3;s2<=3;s2++){
      g.beginPath();g.moveTo(0,4);g.lineTo(s2*6,-19+Math.abs(s2)*2.4);g.stroke();
    }
    g.fillStyle='#EBCB9E';g.beginPath();g.ellipse(0,4,8,4,0,0,TAU);g.fill();
  }else if(hat==='scarf'){
    g.fillStyle='#C7D3B0';g.beginPath();g.ellipse(0,2,20,7.6,.12,0,TAU);g.fill();
    g.fillStyle='#B3C294';
    g.beginPath();g.moveTo(9,5);g.quadraticCurveTo(17,12,14,24);
    g.quadraticCurveTo(8,25,6,13);g.closePath();g.fill();
    g.strokeStyle='rgba(140,160,110,0.6)';g.lineWidth=1.4;
    g.beginPath();g.moveTo(-16,0);g.lineTo(17,-3);g.stroke();
  }else if(hat==='bell'){
    g.strokeStyle='#A9814E';g.lineWidth=3;
    g.beginPath();g.ellipse(0,0,19,6.6,.1,0,TAU);g.stroke();
    g.fillStyle='#E9B64F';
    g.beginPath();g.moveTo(-7,10);
    g.quadraticCurveTo(-8,20,-3,22);g.lineTo(5,22);
    g.quadraticCurveTo(9,20,7,10);g.closePath();g.fill();
    g.fillStyle='#C98F2E';g.fillRect(-7.5,9,15,3);
    g.fillStyle='#8A5E1E';g.beginPath();g.arc(1,18.6,2.2,0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,0.55)';g.beginPath();g.arc(-3.4,13,2,0,TAU);g.fill();
  }
  g.restore();
}
function makeSheepSpriteP(ci,hat,flip,variant){
  var key=ci+'|'+hat+'|'+(flip?1:0)+'|'+variant;
  if(PSPR[key])return PSPR[key];
  var col=COLORS[ci],cv=options.createCanvas();cv.width=cv.height=320;
  var g=cv.getContext('2d');
  var R=pRnd(900+ci*131+variant*17);
  var bx=172,by=198;
  g.fillStyle=col.deep;g.globalAlpha=.92;
  var legXs=[bx-64,bx-26,bx+28,bx+62];
  for(var li=0;li<4;li++)pRR(g,legXs[li]-7,242+(li%2)*5,14,74,6),g.fill();
  g.globalAlpha=1;
  g.fillStyle=col.base;
  var blobs=[];
  for(var i=0;i<12;i++){
    var a=i/12*TAU,rr2=58+((i*29+variant*7)%13);
    blobs.push([bx+Math.cos(a)*rr2*.96,by+Math.sin(a)*rr2*.62,42]);
  }
  for(var j=0;j<7;j++)blobs.push([bx-44+j*15,by-24+((j*23)%17),36]);
  blobs.push([bx,by-6,64]);
  for(var b=0;b<blobs.length;b++){
    g.beginPath();g.arc(blobs[b][0],blobs[b][1],blobs[b][2],0,TAU);g.fill();
  }
  g.save();
  g.globalCompositeOperation='source-atop';
  var lg=g.createLinearGradient(bx-70,by-90,bx+40,by+95);
  lg.addColorStop(0,'rgba(255,255,255,0.75)');
  lg.addColorStop(.34,'rgba(255,255,255,0)');
  lg.addColorStop(.72,'rgba(120,95,70,0.06)');
  lg.addColorStop(1,'rgba(105,82,60,0.26)');
  g.fillStyle=lg;g.fillRect(0,0,320,320);
  var hg=g.createRadialGradient(bx-40,by-46,6,bx-40,by-46,78);
  hg.addColorStop(0,'rgba(255,255,255,0.30)');hg.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=hg;g.fillRect(0,0,320,320);
  g.fillStyle='rgba(120,98,74,0.10)';
  for(var s3=0;s3<5;s3++){
    g.beginPath();
    g.ellipse(bx-52+R()*110,by+18+R()*44,17+R()*13,10+R()*7,R()*3,0,TAU);
    g.fill();
  }
  g.restore();
  var hx=268,hy=172;
  g.fillStyle=col.deep;
  g.beginPath();g.ellipse(hx-16,hy-13,13,7.5,-.7,0,TAU);g.fill();
  g.beginPath();g.ellipse(hx,hy,31,27,.12,0,TAU);g.fill();
  g.fillStyle='#F3E6D8';
  g.beginPath();g.ellipse(hx+16,hy+8,15.5,11,.25,0,TAU);g.fill();
  g.fillStyle='rgba(90,60,45,0.75)';
  g.beginPath();g.ellipse(hx+22,hy+6,2.1,1.5,.4,0,TAU);g.fill();
  g.fillStyle='#2E2018';
  g.beginPath();g.ellipse(hx+7,hy-5,3.1,4.3,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(hx+21,hy-6,2.7,3.8,0,0,TAU);g.fill();
  g.fillStyle='rgba(255,255,255,0.9)';
  g.beginPath();g.arc(hx+6,hy-7,1.2,0,TAU);g.fill();
  g.beginPath();g.arc(hx+20.2,hy-8,1,0,TAU);g.fill();
  g.fillStyle='rgba(226,148,136,0.30)';
  g.beginPath();g.ellipse(hx+2,hy+9,6.4,4,0,0,TAU);g.fill();
  var hatKey=(typeof hat==='string')?hat:(HATS[hat]?HATS[hat].key:'none');
  if(hatKey==='scarf'||hatKey==='bell')pDrawHat(g,hatKey,hx-6,hy-4,1);
  else if(hatKey!=='none')pDrawHat(g,hatKey,hx+2,hy-26,1);
  if(flip){
    var fc=options.createCanvas();fc.width=fc.height=320;
    var fg=fc.getContext('2d');fg.translate(320,0);fg.scale(-1,1);fg.drawImage(cv,0,0);
    cv=fc;
  }
  PSPR[key]=cv;
  return cv;
}
function makeTreeSpriteP(seed){
  var key='tree'+seed;
  if(PSPR[key])return PSPR[key];
  var cv=options.createCanvas();cv.width=300;cv.height=340;
  var g=cv.getContext('2d'),R=pRnd(seed*991+7);
  g.fillStyle='#A97C4E';
  g.beginPath();
  g.moveTo(140,338);g.quadraticCurveTo(146,268,138,224);
  g.lineTo(162,224);g.quadraticCurveTo(154,272,160,338);
  g.closePath();g.fill();
  g.fillStyle='rgba(120,80,40,0.35)';
  g.beginPath();
  g.moveTo(150,338);g.quadraticCurveTo(153,272,148,226);
  g.lineTo(158,226);g.quadraticCurveTo(155,276,160,338);
  g.closePath();g.fill();
  var blobs=[[150,128,86],[92,164,58],[208,164,58],[118,96,56],[186,100,54],[150,176,62],[104,128,46]];
  var i2;
  g.fillStyle='#6FA24E';
  for(i2=0;i2<blobs.length;i2++){g.beginPath();g.arc(blobs[i2][0],blobs[i2][1],blobs[i2][2],0,TAU);g.fill()}
  for(i2=0;i2<7;i2++){
    g.beginPath();
    g.arc(78+R()*150,84+R()*104,30+R()*22,0,TAU);
    g.fill();
  }
  g.fillStyle='#8DBF63';
  for(i2=0;i2<blobs.length;i2++){
    g.beginPath();g.arc(blobs[i2][0]-14,blobs[i2][1]-16,blobs[i2][2]*.68,0,TAU);g.fill();
  }
  g.fillStyle='rgba(58,96,50,0.28)';
  for(i2=0;i2<5;i2++){
    g.beginPath();g.arc(92+R()*120,168+R()*36,22+R()*16,0,TAU);g.fill();
  }
  var rg=g.createRadialGradient(112,96,8,112,96,120);
  rg.addColorStop(0,'rgba(214,240,160,0.55)');rg.addColorStop(1,'rgba(214,240,160,0)');
  g.fillStyle=rg;g.fillRect(0,0,300,300);
  PSPR[key]=cv;
  return cv;
}
function makeBushSpriteP(seed){
  var key='bush'+seed;
  if(PSPR[key])return PSPR[key];
  var cv=options.createCanvas();cv.width=cv.height=160;
  var g=cv.getContext('2d'),R=pRnd(seed*331+3);
  var blobs=[[80,96,44],[48,106,30],[112,106,30],[64,78,30],[98,80,28]];
  g.fillStyle='#77A955';
  for(var i=0;i<blobs.length;i++){g.beginPath();g.arc(blobs[i][0],blobs[i][1],blobs[i][2],0,TAU);g.fill()}
  g.fillStyle='#8DC066';
  for(var j=0;j<blobs.length;j++){
    g.beginPath();g.arc(blobs[j][0]-8,blobs[j][1]-10,blobs[j][2]*.62,0,TAU);g.fill();
  }
  g.fillStyle='rgba(70,110,55,0.25)';
  for(var k=0;k<4;k++){
    g.beginPath();g.arc(44+R()*72,104+R()*22,11+R()*8,0,TAU);g.fill();
  }
  PSPR[key]=cv;
  return cv;
}
var PFLOWER_COLS=[['#FFFDF4','#F0CE73'],['#F8D2D2','#EEB85C'],['#D6D2F0','#F2DE8E'],['#F7E4A8','#E7B45C'],['#FBF7EC','#E5C88A']];
function makeFlowerSpriteP(kind){
  var key='fl'+kind;
  if(PSPR[key])return PSPR[key];
  var cv=options.createCanvas();cv.width=cv.height=32;
  var g=cv.getContext('2d'),cols=PFLOWER_COLS[kind%PFLOWER_COLS.length];
  g.fillStyle=cols[0];
  for(var p=0;p<5;p++){
    var a=p*(TAU/5)-Math.PI/2;
    g.beginPath();g.ellipse(16+Math.cos(a)*6.4,16+Math.sin(a)*6.4,5.2,3.8,a,0,TAU);g.fill();
  }
  g.fillStyle=cols[1];g.beginPath();g.arc(16,16,3.6,0,TAU);g.fill();
  PSPR[key]=cv;
  return cv;
}
function makeShadowSpriteP(){
  if(PSPR.shadow)return PSPR.shadow;
  var cv=options.createCanvas();cv.width=cv.height=128;
  var g=cv.getContext('2d');
  var rg=g.createRadialGradient(64,64,4,64,64,62);
  rg.addColorStop(0,'rgba(92,104,66,0.34)');
  rg.addColorStop(.55,'rgba(92,104,66,0.16)');
  rg.addColorStop(1,'rgba(92,104,66,0)');
  g.fillStyle=rg;g.fillRect(0,0,128,128);
  PSPR.shadow=cv;
  return cv;
}
/* terrain colour — ported from the pasture's terrainColor (same fbm
   scales and warm-patch recipe), with the river term replaced by the
   pen's dirt-path distance (dp) darkening. */
function pTerrainColor(x,z,dp){
  var n=pFbm(x*.40+5.5,z*.40-2.2);
  var r=lerp(124,166,n),gc=lerp(178,205,n),b=lerp(84,112,n);
  var warm=Math.max(0,pFbm(x*.30-9,z*.30+4)-.54)*2.4;
  r+=warm*30;gc+=warm*16;b-=warm*12;
  if(dp<1.9){var dk=(1.9-dp)/1.9*.16;r-=30*dk;gc-=18*dk;b-=6*dk}
  var sh=.84+.26*pFbm(x*.13-4,z*.13+7);
  r*=sh;gc*=sh;b*=sh;
  return 'rgb('+(r|0)+','+(gc|0)+','+(b|0)+')';
}
function penPathPts(){
  return [[PEN.maxX,PEN.cz],[PEN.cx+4,PEN.cz-2.5],[PEN.cx-5,PEN.cz-7.5],
    [(SHED_R.minX+SHED_R.maxX)/2,(SHED_R.minZ+SHED_R.maxZ)/2]];
}
function pDistToPath(x,z){
  var pts=penPathPts();
  var best=1e9;
  for(var i=0;i<pts.length-1;i++){
    var ax=pts[i][0],az=pts[i][1],bx=pts[i+1][0],bz=pts[i+1][1];
    var dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;
    var t=L2?((x-ax)*dx+(z-az)*dz)/L2:0;t=clamp(t,0,1);
    var px=ax+dx*t,pz=az+dz*t;
    best=Math.min(best,hyp(x-px,z-pz));
  }
  return best;
}
/* baked pen ground: noise-varied grass in the reference's palette,
   the worn dirt path gate→shed, flower/tuft scatter at the
   reference's density (its island fits ~520 flowers in a 22.6 span;
   scaled to this 30×32 pen), soft darker edge inside the fence. */
var penBake=null;
function bakePenGround(){
  if(penBake)return penBake;
  var PX=22,cv=options.createCanvas();
  cv.width=(PEN.maxX-PEN.minX)*PX;cv.height=(PEN.maxZ-PEN.minZ)*PX;
  var g=cv.getContext('2d');
  var cell=.55;
  for(var wz=PEN.minZ;wz<PEN.maxZ;wz+=cell){
    for(var wx=PEN.minX;wx<PEN.maxX;wx+=cell){
      g.fillStyle=pTerrainColor(wx+cell/2,wz+cell/2,pDistToPath(wx+cell/2,wz+cell/2));
      g.fillRect((wx-PEN.minX)*PX,(wz-PEN.minZ)*PX,cell*PX+1.5,cell*PX+1.5);
    }
  }
  /* dirt path ribbon, drawn like the reference's trail */
  var pts=penPathPts();
  function pathStroke(wd,style){
    g.strokeStyle=style;g.lineWidth=wd*PX;g.lineCap='round';g.lineJoin='round';
    g.beginPath();
    for(var i=0;i<pts.length;i++){
      var X=(pts[i][0]-PEN.minX)*PX,Y=(pts[i][1]-PEN.minZ)*PX;
      if(i===0)g.moveTo(X,Y);else g.lineTo(X,Y);
    }
    g.stroke();
  }
  pathStroke(2.5,'rgba(178,148,94,0.55)');
  pathStroke(1.8,'#DCC292');
  pathStroke(1.0,'#E4CEA3');
  var R=pRnd(4477);
  g.fillStyle='rgba(150,124,84,0.5)';
  for(var p=0;p<46;p++){
    var t=R(),seg=Math.min(2,(t*3)|0),ft=t*3-seg;
    var ax=pts[seg][0],az=pts[seg][1];
    var px2=ax+(pts[seg+1][0]-ax)*ft+(R()-.5)*1.7;
    var pz2=az+(pts[seg+1][1]-az)*ft+(R()-.5)*1.7;
    g.beginPath();g.ellipse((px2-PEN.minX)*PX,(pz2-PEN.minZ)*PX,(1.2+R()*2.2),(0.8+R()*1.4),R()*3,0,TAU);g.fill();
  }
  /* flower + tuft scatter, kept off the path / shed / troughs / hay */
  function clearOf(x,z){
    if(pDistToPath(x,z)<1.15)return false;
    if(x>SHED_R.minX-1&&x<SHED_R.maxX+1&&z>SHED_R.minZ-1&&z<SHED_R.maxZ+1)return false;
    if(hyp(x-TROUGH_W.x,z-TROUGH_W.z)<2.4)return false;
    if(hyp(x-TROUGH_F.x,z-TROUGH_F.z)<2.2)return false;
    if(hyp(x-HAY.x,z-HAY.z)<3)return false;
    return true;
  }
  for(var f=0;f<460;f++){
    var fx=PEN.minX+.8+R()*(PEN.maxX-PEN.minX-1.6);
    var fz=PEN.minZ+.8+R()*(PEN.maxZ-PEN.minZ-1.6);
    if(!clearOf(fx,fz))continue;
    var fs=.5*PX;
    g.drawImage(makeFlowerSpriteP(f%5),(fx-PEN.minX)*PX-fs/2,(fz-PEN.minZ)*PX-fs/2,fs,fs);
  }
  for(var tf=0;tf<190;tf++){
    var tx2=PEN.minX+.6+R()*(PEN.maxX-PEN.minX-1.2);
    var tz2=PEN.minZ+.6+R()*(PEN.maxZ-PEN.minZ-1.2);
    if(!clearOf(tx2,tz2))continue;
    var X2=(tx2-PEN.minX)*PX,Y2=(tz2-PEN.minZ)*PX,s2=.42*PX;
    g.strokeStyle='rgba(96,140,70,0.55)';g.lineWidth=1.6;g.lineCap='round';
    g.beginPath();
    g.moveTo(X2,Y2);g.lineTo(X2-2,Y2-s2);
    g.moveTo(X2+2.4,Y2);g.lineTo(X2+3.4,Y2-s2*.9);
    g.moveTo(X2-2.2,Y2);g.lineTo(X2-4.4,Y2-s2*.72);
    g.stroke();
  }
  /* soft darker edge inside the fence */
  function edgeGrad(x0,y0,x1,y1,horiz){
    var gr=g.createLinearGradient(x0,y0,x1,y1);
    gr.addColorStop(0,'rgba(80,96,48,0.30)');gr.addColorStop(1,'rgba(80,96,48,0)');
    g.fillStyle=gr;
    if(horiz)g.fillRect(0,y0,cv.width,(y1-y0));else g.fillRect(x0,0,(x1-x0),cv.height);
  }
  var ED=1.7*PX;
  edgeGrad(0,0,0,ED,true);edgeGrad(0,cv.height,0,cv.height-ED,true);
  edgeGrad(0,0,ED,0,false);edgeGrad(cv.width,0,cv.width-ED,0,false);
  penBake=cv;
  return cv;
}

/* ================= map rendering ================= */
var forestDots=[];
(function(){
  for(var j=0;j<MAP.terrainZones.length;j++){
    var zn=MAP.terrainZones[j];
    if(zn.type!=='林地')continue;
    for(var k=0;k<1500;k++){
      var a=srand()*TAU,r=Math.sqrt(srand());
      var dx=Math.cos(a)*r*zn.rx*.96,dz=Math.sin(a)*r*zn.rz*.96;
      forestDots.push({x:zn.cx+dx,z:zn.cz+dz,c:k%3});
    }
  }
})();
var ZONE_FILL={'坝子平原':'#E7F3C7','丘陵':'#CDE3A8','山地':'#A9CE92','林地':'rgba(110,165,90,0.30)'};
function drawWorldRect(Rv){
  ctx.fillStyle='#EAF5CD';
  ctx.fillRect(MAP.bounds.minX,MAP.bounds.minZ,MAP.bounds.width,MAP.bounds.height);
  for(var i=0;i<MAP.terrainZones.length;i++){
    var z=MAP.terrainZones[i];
    if(Rv!==undefined&&hyp(z._cx-player.x,z._cz-player.z)>Rv+z._r)continue;
    ctx.fillStyle=ZONE_FILL[z.type]||'#DFECC4';
    if(z.shape==='polygon'){
      ctx.beginPath();
      z.points.forEach(function(p,j){j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])});
      ctx.closePath();ctx.fill();
    }else{
      ell(z.cx,z.cz,z.rx,z.rz);ctx.fill();
      if(z.type==='山地'||z.type==='丘陵'){
        ctx.strokeStyle='rgba(88,118,66,0.35)';ctx.lineWidth=Math.min(3.2/curScale,2.4);
        ell(z.cx,z.cz,z.rx*.7,z.rz*.7);ctx.stroke();
        ell(z.cx,z.cz,z.rx*.45,z.rz*.45);ctx.stroke();
      }
    }
  }
  var fc=['rgba(70,130,70,0.5)','rgba(90,150,85,0.45)','rgba(60,115,60,0.5)'];
  var dotR=Rv===undefined?3.4:Math.min(2.6,15/curScale);
  for(var d=0;d<forestDots.length;d++){
    if(Rv!==undefined&&hyp(forestDots[d].x-player.x,forestDots[d].z-player.z)>Rv)continue;
    ctx.fillStyle=fc[forestDots[d].c];
    circ(forestDots[d].x,forestDots[d].z,dotR);ctx.fill();
  }
}
function drawWater(Rv){
  if(Rv===undefined||hyp(LAKE.cx-player.x,LAKE.cz-player.z)<Rv+LAKE.rx){
    ctx.fillStyle='rgba(127,178,217,.16)';
    ell(LAKE.cx,LAKE.cz,LAKE.rx+10,LAKE.rz+8);ctx.fill();
    ctx.fillStyle='rgba(127,178,217,.22)';
    ell(LAKE.cx,LAKE.cz,LAKE.rx+5,LAKE.rz+4);ctx.fill();
    var lkg=ctx.createRadialGradient(LAKE.cx-40,LAKE.cz-24,10,LAKE.cx,LAKE.cz,LAKE.rx);
    lkg.addColorStop(0,'#C4E2F4');lkg.addColorStop(.6,'#A9D0EA');lkg.addColorStop(1,'#93C2E2');
    ell(LAKE.cx,LAKE.cz,LAKE.rx,LAKE.rz);
    ctx.fillStyle=lkg;ctx.fill();
    ctx.strokeStyle='rgba(127,178,217,.5)';ctx.lineWidth=Math.min(2.4/curScale,2.2);ctx.stroke();
  }
  for(var i=0;i<MAP.rivers.length;i++){
    var r=MAP.rivers[i];
    if(Rv!==undefined&&hyp(r._cx-player.x,r._cz-player.z)>Rv+r._r)continue;
    smoothPath(r.points);
    ctx.strokeStyle='#7FB2D9';ctx.lineWidth=Math.max(1.2,r.width*.92);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
    smoothPath(r.points);
    ctx.strokeStyle='#AED6F0';ctx.lineWidth=Math.max(.7,r.width*.6);ctx.stroke();
  }
}
function drawRoads(Rv){
  for(var i=0;i<MAP.roads.length;i++){
    var rd=MAP.roads[i],main=rd.level==='trunk';
    if(Rv!==undefined&&hyp(rd._cx-player.x,rd._cz-player.z)>Rv+rd._r)continue;
    smoothPath(rd.points);
    ctx.strokeStyle='#C2A15C';ctx.lineWidth=main?7:4.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
    smoothPath(rd.points);
    ctx.strokeStyle='#EED9A0';ctx.lineWidth=main?5.2:2.8;ctx.stroke();
  }
}

/* ================= world fill (2026-11-17, geography x4) =================
   Zone-textured ground baked into lazy tiles for the follow view, plus a
   seeded scatter layer (trees / rocks / tufts / reeds) and a small scenery
   hint at every named place, so the countryside reads as a place. */
function pointInPoly(x,z,pts){
  var inside=false;
  for(var i=0,j=pts.length-1;i<pts.length;j=i++){
    var xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];
    if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))inside=!inside;
  }
  return inside;
}
function zoneTypeAt(x,z){ /* last containing zone wins, matching paint order */
  var t=null;
  for(var i=0;i<MAP.terrainZones.length;i++){
    var zn=MAP.terrainZones[i];
    if(zn.shape==='polygon'){if(pointInPoly(x,z,zn.points))t=zn.type}
    else{var dx=(x-zn.cx)/zn.rx,dz=(z-zn.cz)/zn.rz;if(dx*dx+dz*dz<1)t=zn.type}
  }
  return t;
}
function riverDist(x,z){ /* signed: centreline distance minus half width */
  var best=1e9;
  for(var i=0;i<MAP.rivers.length;i++){
    var d=distToRoad(x,z,MAP.rivers[i].points)-MAP.rivers[i].width/2;
    if(d<best)best=d;
  }
  return best;
}
function lakeDist(x,z){
  var dx=(x-LAKE.cx)/LAKE.rx,dz=(z-LAKE.cz)/LAKE.rz;
  return (Math.sqrt(dx*dx+dz*dz)-1)*130;
}
function waterDist(x,z){return Math.min(riverDist(x,z),lakeDist(x,z))}

var TILE=128,TILEPX=2,tileCache={},tileOrder=[];
function groundColor(x,z){
  var t=zoneTypeAt(x,z),n=pFbm(x*.05+5.5,z*.05-2.2)*.78+pFbm(x*.17-3.1,z*.17+6.7)*.22,r,gc,b;
  if(t==='林地'){r=lerp(88,118,n);gc=lerp(128,158,n);b=lerp(62,84,n)}
  else if(t==='山地'){
    var e=pFbm(x*.012+31,z*.012-17),band=.92+.16*Math.abs(Math.sin(e*22));
    r=lerp(126,158,n)*band;gc=lerp(140,168,n)*band;b=lerp(96,118,n)*band;
  }else if(t==='丘陵'){
    r=lerp(160,190,n);gc=lerp(186,212,n);b=lerp(110,134,n);
    var w2=Math.max(0,pFbm(x*.02-3,z*.02+9)-.55)*1.8;r+=w2*22;gc+=w2*10;
  }else{
    r=lerp(140,180,n);gc=lerp(190,216,n);b=lerp(98,126,n);
    if(pFbm(x*.008-21,z*.008+13)>.58){r-=14;gc-=6;b+=4}
    var warm=Math.max(0,pFbm(x*.06-9,z*.06+4)-.54)*2.4;
    r+=warm*30;gc+=warm*16;b-=warm*12;
    var sh=.9+.18*pFbm(x*.05-4,z*.05+7);r*=sh;gc*=sh;b*=sh;
  }
  var wd=waterDist(x,z);
  if(wd<9){
    var sm=clamp((9-wd)/9,0,1)*.75;
    r=lerp(r,216,sm);gc=lerp(gc,199,sm);b=lerp(b,154,sm);
    if(wd<2){r=lerp(r,196,.35);gc=lerp(gc,178,.35);b=lerp(b,132,.35)}
  }
  return 'rgb('+(r|0)+','+(gc|0)+','+(b|0)+')';
}
function groundTile(tx,tz){
  var key=tx+','+tz;
  if(tileCache[key])return tileCache[key];
  var c2=options.createCanvas();c2.width=TILE*TILEPX;c2.height=TILE*TILEPX;
  var g=c2.getContext('2d'),cell=TILE/48,steps=48;
  var x0=MAP.bounds.minX+tx*TILE,z0=MAP.bounds.minZ+tz*TILE;
  for(var j=0;j<steps;j++)for(var i=0;i<steps;i++){
    var wx=x0+i*cell+cell/2,wz=z0+j*cell+cell/2;
    g.fillStyle=groundColor(wx,wz);
    g.fillRect(i*cell*TILEPX,j*cell*TILEPX,cell*TILEPX+1.2,cell*TILEPX+1.2);
  }
  /* storybook sprinkle: tiny flowers on meadow cells, grass ticks elsewhere */
  var FCOL=['#F6C6D9','#FFFFFF','#F9E08A','#CDBCE8','#F5A8B8'];
  for(var j2=0;j2<steps;j2++)for(var i2=0;i2<steps;i2++){
    var cx2=x0+i2*cell+cell/2,cz2=z0+j2*cell+cell/2;
    if(waterDist(cx2,cz2)<1.5)continue;
    var hh=Math.sin(cx2*127.1+cz2*311.7)*43758.5453;hh-=Math.floor(hh);
    var zt=zoneTypeAt(cx2,cz2),meadow=(zt===null||zt==='坝子平原'||zt==='丘陵');
    if(meadow&&hh<.42){
      var nf=hh<.14?2:1;
      for(var f=0;f<nf;f++){
        var fh=Math.sin((cx2+f*7.3)*311.7+(cz2-f*3.1)*127.1)*43758.5453;fh-=Math.floor(fh);
        g.fillStyle=FCOL[Math.floor(fh*FCOL.length)%FCOL.length];
        g.beginPath();g.arc((i2*cell+fh*cell)*TILEPX,(j2*cell+((fh*7)%1)*cell)*TILEPX,.34*TILEPX,0,TAU);g.fill();
      }
    }else if(hh>.82){
      g.strokeStyle='rgba(84,128,58,0.5)';g.lineWidth=1;
      var gx=(i2*cell+cell*.3)*TILEPX,gy=(j2*cell+cell*.75)*TILEPX;
      g.beginPath();g.moveTo(gx,gy);g.lineTo(gx-1.4,gy-3.4);g.moveTo(gx+1.6,gy);g.lineTo(gx+2.6,gy-3);g.stroke();
    }
  }
  tileCache[key]=c2;tileOrder.push(key);
  if(tileOrder.length>16){delete tileCache[tileOrder.shift()]}
  return c2;
}
function drawGroundTiles(Rv){
  ctx.fillStyle='#E3EFC9';
  ctx.fillRect(MAP.bounds.minX,MAP.bounds.minZ,MAP.bounds.width,MAP.bounds.height);
  var tx0=Math.floor((player.x-Rv-MAP.bounds.minX)/TILE),tx1=Math.floor((player.x+Rv-MAP.bounds.minX)/TILE);
  var tz0=Math.floor((player.z-Rv-MAP.bounds.minZ)/TILE),tz1=Math.floor((player.z+Rv-MAP.bounds.minZ)/TILE);
  for(var tz=tz0;tz<=tz1;tz++)for(var tx=tx0;tx<=tx1;tx++){
    var gx=MAP.bounds.minX+tx*TILE,gz=MAP.bounds.minZ+tz*TILE;
    if(gx>MAP.bounds.maxX||gz>MAP.bounds.maxZ||gx+TILE<MAP.bounds.minX||gz+TILE<MAP.bounds.minZ)continue;
    ctx.drawImage(groundTile(tx,tz),gx,gz,TILE,TILE);
  }
}

/* ---- seeded scatter: deterministic, kept off water / roads / implants ---- */
var SC={trees:[],rocks:[],tufts:[],reeds:[],falls:[],pools:[],planks:[]};
(function buildScatter(){
  var R=pRnd(20261117);
  function ok(x,z,roadGap,waterGap){
    if(x<MAP.bounds.minX+12||x>MAP.bounds.maxX-12||z<MAP.bounds.minZ+12||z>MAP.bounds.maxZ-12)return false;
    var qx=(x-LAKE.cx)/LAKE.rx,qz=(z-LAKE.cz)/LAKE.rz;
    if(qx*qx+qz*qz<1.04)return false;
    if(riverDist(x,z)<waterGap)return false;
    for(var i=0;i<MAP.roads.length;i++)if(distToRoad(x,z,MAP.roads[i].points)<roadGap)return false;
    if(pointInRect(x,z,PEN,-3)||pointInRect(x,z,HOUSE,-3)||pointInRect(x,z,TERR,-3))return false;
    return true;
  }
  function bbox(pts){
    var xs=pts.map(function(p){return p[0]}),zs=pts.map(function(p){return p[1]});
    return [Math.min.apply(null,xs),Math.max.apply(null,xs),Math.min.apply(null,zs),Math.max.apply(null,zs)];
  }
  MAP.terrainZones.forEach(function(zn){
    var n=0,tries=0,a,rr,x,z;
    if(zn.type==='林地'){
      while(n<650&&tries++<4200){
        a=R()*TAU;rr=Math.sqrt(R())*.97;
        x=zn.cx+Math.cos(a)*rr*zn.rx;z=zn.cz+Math.sin(a)*rr*zn.rz;
        if(ok(x,z,6,3)){SC.trees.push({x:x,z:z,seed:1+((R()*8)|0),s:.8+R()*.5});n++}
      }
    }else if(zn.type==='山地'||zn.type==='丘陵'){
      var want=zn.type==='山地'?230:80,bb=zn.shape==='polygon'?bbox(zn.points):null;
      while(n<want&&tries++<4200){
        if(zn.shape==='ellipse'){
          a=R()*TAU;rr=Math.sqrt(R())*.97;
          x=zn.cx+Math.cos(a)*rr*zn.rx;z=zn.cz+Math.sin(a)*rr*zn.rz;
        }else{
          x=bb[0]+R()*(bb[1]-bb[0]);z=bb[2]+R()*(bb[3]-bb[2]);
          if(!pointInPoly(x,z,zn.points))continue;
        }
        if(ok(x,z,5,2)){SC.rocks.push({x:x,z:z,s:.7+R()*1.1,v:(R()*3)|0});n++}
      }
      if(zn.type==='丘陵'){
        var m=0,t2=0;
        while(m<55&&t2++<1000){
          a=R()*TAU;rr=Math.sqrt(R())*.95;
          x=zn.cx+Math.cos(a)*rr*zn.rx;z=zn.cz+Math.sin(a)*rr*zn.rz;
          if(ok(x,z,6,3)){SC.trees.push({x:x,z:z,seed:1+((R()*8)|0),s:.75+R()*.45});m++}
        }
      }
    }
  });
  var basin=MAP.terrainZones[0],bbb= bbox(basin.points),bn=0,bt=0,bx,bz;
  while(bn<200&&bt++<6000){
    bx=bbb[0]+R()*(bbb[1]-bbb[0]);bz=bbb[2]+R()*(bbb[3]-bbb[2]);
    if(!pointInPoly(bx,bz,basin.points))continue;
    if(ok(bx,bz,7,4)){SC.trees.push({x:bx,z:bz,seed:1+((R()*8)|0),s:.8+R()*.5});bn++}
  }
  var tn=0,tt=0;
  while(tn<850&&tt++<8000){
    bx=bbb[0]+R()*(bbb[1]-bbb[0]);bz=bbb[2]+R()*(bbb[3]-bbb[2]);
    if(!pointInPoly(bx,bz,basin.points))continue;
    if(ok(bx,bz,3.4,1.5)){SC.tufts.push({x:bx,z:bz,v:(R()*3)|0});tn++}
  }
  for(var la=0;la<170;la++){
    var ang=la/170*TAU+(R()-.5)*.03,rf=1.012+R()*.045;
    var lx=LAKE.cx+Math.cos(ang)*LAKE.rx*rf,lz=LAKE.cz+Math.sin(ang)*LAKE.rz*rf;
    if(riverDist(lx,lz)<1)continue;
    SC.reeds.push({x:lx,z:lz,v:(R()*3)|0});
  }
  MAP.rivers.forEach(function(rv){
    var pts=rv.points;
    for(var i=0;i<pts.length-1;i++){
      var ax=pts[i][0],az=pts[i][1],ex=pts[i+1][0],ez=pts[i+1][1];
      var segL=hyp(ex-ax,ez-az),steps=Math.max(1,Math.floor(segL/26));
      for(var s2=0;s2<steps;s2++){
        var t=(s2+R()*.6)/steps,cxp=ax+(ex-ax)*t,czp=az+(ez-az)*t;
        var nx=-(ez-az)/segL,nz=(ex-ax)/segL,side=R()<.5?-1:1,off=rv.width/2+2+R()*2.5;
        var rx2=cxp+nx*off*side,rz2=czp+nz*off*side;
        var qx=(rx2-LAKE.cx)/LAKE.rx,qz=(rz2-LAKE.cz)/LAKE.rz;
        if(qx*qx+qz*qz<1.02)continue;
        SC.reeds.push({x:rx2,z:rz2,v:(R()*3)|0});
        if(R()<.55)SC.reeds.push({x:cxp-nx*off*side+(R()-.5)*2,z:czp-nz*off*side+(R()-.5)*2,v:(R()*3)|0});
      }
    }
  });
  MAP.places.forEach(function(p){
    if(p.name==='弄莫湖')return;
    if(p.name==='独树成林')SC.trees.push({x:p.x,z:p.z,seed:4,s:2.3,big:true});
    if(p.name==='莫里瀑布'||p.name==='雨林瀑布'){SC.falls.push({x:p.x,z:p.z});return}
    if(p.name==='莫里温泉'){SC.pools.push({x:p.x,z:p.z});return}
    if(p.name==='姐告桥 · 古渡')SC.planks.push({x:p.x,z:p.z});
    var cnt=p.tier==='主要'?6:4;
    for(var c2=0;c2<cnt;c2++){
      var a4=R()*TAU,rd2=8+R()*13,px3=p.x+Math.cos(a4)*rd2,pz3=p.z+Math.sin(a4)*rd2;
      if(ok(px3,pz3,6,3))SC.trees.push({x:px3,z:pz3,seed:1+((R()*8)|0),s:.85+R()*.5});
    }
  });
})();

/* ===== NXFlora-driven vegetation (data layer): species by biome, 2-3 per biome, first pass =====
   biomes: plain->坝区, hills/mountains->山地, banks->水边, roadsides->路边, places->寨内, temple->寺院 */
var FLORA_CACHE=null;
(function buildFlora(){
  SC.flora=[];
  if(typeof NXFlora==='undefined'||!NXFlora.createFloraCache)return;
  FLORA_CACHE=NXFlora.createFloraCache({max:128,size:12,createCanvas:options.createCanvas});
  var R=pRnd(20261118);
  function okF(x,z,roadGap,waterGap){
    if(x<MAP.bounds.minX+12||x>MAP.bounds.maxX-12||z<MAP.bounds.minZ+12||z>MAP.bounds.maxZ-12)return false;
    var qx=(x-LAKE.cx)/LAKE.rx,qz=(z-LAKE.cz)/LAKE.rz;
    if(qx*qx+qz*qz<1.04)return false;
    if(riverDist(x,z)<waterGap)return false;
    for(var i=0;i<MAP.roads.length;i++)if(distToRoad(x,z,MAP.roads[i].points)<roadGap)return false;
    if(pointInRect(x,z,PEN,-3)||pointInRect(x,z,HOUSE,-3)||pointInRect(x,z,TERR,-3))return false;
    return true;
  }
  MAP.terrainZones.forEach(function(zn){
    var sp=null,want=0;
    if(zn.type==='坝子平原'){sp=['mango','sugarcane','kapok'];want=360;}
    else if(zn.type==='山地'){sp=['teak','rubber','fern'];want=170;}
    else if(zn.type==='丘陵'){sp=['teak','fern','rubber'];want=150;}
    else return;
    var n=0,t=0;
    while(n<want&&t++<3200){
      var x=zn.cx+(R()*2-1)*zn.rx*.95,z=zn.cz+(R()*2-1)*zn.rz*.95;
      if(!pointInPoly(x,z,zn.points))continue;
      if(!okF(x,z,6,3))continue;
      SC.flora.push({x:x,z:z,id:sp[(R()*3)|0],seed:(R()*97)|0});n++;
    }
  });
  /* 水边: lotus on the lake surface near shore */
  for(var li=0;li<44;li++){
    var a=R()*TAU,q=.90+R()*.08;
    SC.flora.push({x:LAKE.cx+Math.cos(a)*LAKE.rx*q,z:LAKE.cz+Math.sin(a)*LAKE.rz*q,id:'lotus',seed:(R()*97)|0,water:true});
  }
  /* 水边: bamboo/fern on the lake bank */
  for(var bi=0;bi<160;bi++){
    var a2=R()*TAU,q2=1.04+R()*.10;
    var bx=LAKE.cx+Math.cos(a2)*LAKE.rx*q2,bz=LAKE.cz+Math.sin(a2)*LAKE.rz*q2;
    if(okF(bx,bz,4,1))SC.flora.push({x:bx,z:bz,id:R()<.6?'bamboo':'fern',seed:(R()*97)|0});
  }
  /* 水边: bamboo/fern along riverbanks */
  MAP.rivers.forEach(function(rv){
    var pts=rv.points;
    for(var gi=0;gi<pts.length-1;gi++){
      var ax=pts[gi][0],az=pts[gi][1],bx2=pts[gi+1][0],bz2=pts[gi+1][1];
      var L=hyp(bx2-ax,bz2-az),steps=Math.floor(L/46);
      for(var sj=0;sj<steps;sj++){
        if(R()<.45)continue;
        var tt=(sj+R())/steps,side=R()<.5?-1:1;
        var nx=-(bz2-az)/L,nz=(bx2-ax)/L,off=rv.width/2+2.5+R()*4;
        var px=ax+(bx2-ax)*tt+nx*off*side,pz=az+(bz2-az)*tt+nz*off*side;
        if(okF(px,pz,4,1))SC.flora.push({x:px,z:pz,id:R()<.65?'bamboo':'fern',seed:(R()*97)|0});
      }
    }
  });
  /* 路边: bougainvillea/bamboo/kapok along roads */
  MAP.roads.forEach(function(rd){
    var pts=rd.points;
    for(var gi2=0;gi2<pts.length-1;gi2++){
      var ax2=pts[gi2][0],az2=pts[gi2][1],bx3=pts[gi2+1][0],bz3=pts[gi2+1][1];
      var L2=hyp(bx3-ax2,bz3-az2),steps2=Math.floor(L2/18);
      for(var sj2=0;sj2<steps2;sj2++){
        if(R()<.3)continue;
        var tt2=(sj2+R())/steps2,side2=R()<.5?-1:1;
        var nx2=-(bz3-az2)/L2,nz2=(bx3-ax2)/L2,off2=6.5+R()*4;
        var px2=ax2+(bx3-ax2)*tt2+nx2*off2*side2,pz2=az2+(bz3-az2)*tt2+nz2*off2*side2;
        if(okF(px2,pz2,2,2))SC.flora.push({x:px2,z:pz2,id:['bougain','bamboo','kapok'][(R()*3)|0],seed:(R()*97)|0});
      }
    }
  });
  /* 寨内: banyan/banana/bougainvillea around named places */
  MAP.places.forEach(function(pl){
    if(pl.name==='弄莫湖')return;
    var n3=3+((R()*3)|0);
    for(var k=0;k<n3;k++){
      var a3=R()*TAU,rr=10+R()*15;
      var px3=pl.x+Math.cos(a3)*rr,pz3=pl.z+Math.sin(a3)*rr;
      if(okF(px3,pz3,5,3))SC.flora.push({x:px3,z:pz3,id:['banyan','banana','bougain'][(R()*3)|0],seed:(R()*97)|0});
    }
  });
  /* road corridor: backdrop trees + grass tufts hugging every road */
  MAP.roads.forEach(function(rd){
    var pts=rd.points;
    for(var ci=0;ci<pts.length-1;ci++){
      var ax3=pts[ci][0],az3=pts[ci][1],bx4=pts[ci+1][0],bz4=pts[ci+1][1];
      var L3=hyp(bx4-ax3,bz4-az3),steps3=Math.floor(L3/16);
      for(var cj=0;cj<steps3;cj++){
        var tt3=(cj+R())/steps3,side3=R()<.5?-1:1;
        var nx3=-(bz4-az3)/L3,nz3=(bx4-ax3)/L3;
        if(R()<.55){
          var tx3=ax3+(bx4-ax3)*tt3+nx3*(9+R()*8)*side3,tz3=az3+(bz4-az3)*tt3+nz3*(9+R()*8)*side3;
          if(okF(tx3,tz3,2,2))SC.trees.push({x:tx3,z:tz3,seed:1+((R()*8)|0),s:.8+R()*.55});
        }
        if(R()<.75){
          var ux3=ax3+(bx4-ax3)*tt3+nx3*(5+R()*7)*side3,uz3=az3+(bz4-az3)*tt3+nz3*(5+R()*7)*side3;
          if(okF(ux3,uz3,1,1))SC.tufts.push({x:ux3,z:uz3,s:.7+R()*.8,seed:(R()*89)|0});
        }
      }
    }
  });
  /* overview flower field: storybook meadow sprinkles (plain zones + near downtown/lake) */
  SC.flowers=[];
  MAP.terrainZones.forEach(function(zn){
    if(zn.type!=='坝子平原')return;
    var n5=0,t5=0;
    while(n5<650&&t5++<6000){
      var x5=zn.cx+(R()*2-1)*zn.rx*.97,z5=zn.cz+(R()*2-1)*zn.rz*.97;
      if(!pointInPoly(x5,z5,zn.points))continue;
      if(!okF(x5,z5,2,2))continue;
      SC.flowers.push({x:x5,z:z5,c:(R()*5)|0});n5++;
    }
  });
  for(var f9=0;f9<260;f9++){
    var a9=R()*TAU,rr9=60+R()*380;
    var x9=LAKE.cx+Math.cos(a9)*rr9*.9,z9=LAKE.cz+Math.sin(a9)*rr9*.55;
    if(okF(x9,z9,2,2))SC.flowers.push({x:x9,z:z9,c:(R()*5)|0});
  }
  /* 寺院: bodhi + talipot just outside the terrace corners */
  [[TERR.minX-9,TERR.cz-6,'bodhi'],[TERR.maxX+9,TERR.cz-6,'talipot'],[TERR.minX-8,TERR.maxZ+9,'talipot'],[TERR.maxX+8,TERR.maxZ+9,'bodhi']].forEach(function(pt,i){
    SC.flora.push({x:pt[0],z:pt[1],id:pt[2],seed:11+i*7});
  });
})();

function drawScatterGround(Rv,overview){
  if(!overview&&SC.flora&&FLORA_CACHE){
    for(var wi=0;wi<SC.flora.length;wi++){
      var wf=SC.flora[wi];
      if(!wf.water)continue;
      if(hyp(wf.x-player.x,wf.z-player.z)>Rv+6)continue;
      var fc2=FLORA_CACHE.get('lotus',wf.seed,0);
      if(fc2){var lw=1/12;ctx.drawImage(fc2.canvas,wf.x-fc2.ox*lw,wf.z-fc2.oy*lw,fc2.canvas.width*lw,fc2.canvas.height*lw);}
    }
  }
  var i,x,z;
  for(i=0;i<SC.pools.length;i++){x=SC.pools[i].x;z=SC.pools[i].z;
    if(Rv!==undefined&&hyp(x-player.x,z-player.z)>Rv+12)continue;
    ctx.fillStyle='rgba(120,110,90,.35)';ell(x,z,7.5,5.6);ctx.fill();
    var pg=ctx.createRadialGradient(x-1,z-1,1,x,z,6.4);
    pg.addColorStop(0,'#DFF2EE');pg.addColorStop(1,'#A8CFC4');
    ctx.fillStyle=pg;ell(x,z,6.4,4.8);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.5)';
    circ(x-1.6,z-1.2,1.1);ctx.fill();circ(x+1.8,z+.6,.8);ctx.fill();circ(x+.4,z-2.2,.65);ctx.fill();
  }
  for(i=0;i<SC.falls.length;i++){x=SC.falls[i].x;z=SC.falls[i].z;
    if(Rv!==undefined&&hyp(x-player.x,z-player.z)>Rv+16)continue;
    ctx.fillStyle='rgba(146,148,140,.55)';ell(x,z,8.5,6);ctx.fill();
    ctx.fillStyle='rgba(168,170,162,.6)';ell(x-2,z-1.5,5,3.6);ctx.fill();
    ctx.strokeStyle='rgba(240,248,252,.85)';ctx.lineWidth=overview?.8:1.4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x-1,z-4);ctx.quadraticCurveTo(x+.8,z+2,x-.4,z+9);ctx.stroke();
    ctx.strokeStyle='rgba(240,248,252,.45)';ctx.lineWidth=overview?.5:.8;
    ctx.beginPath();ctx.moveTo(x+2.2,z-3);ctx.quadraticCurveTo(x+3,z+2,x+2,z+7.5);ctx.stroke();
    ctx.fillStyle='rgba(220,238,248,.5)';ell(x,z+10.5,3.6,1.5);ctx.fill();
  }
  for(i=0;i<SC.planks.length;i++){x=SC.planks[i].x;z=SC.planks[i].z;
    if(Rv!==undefined&&hyp(x-player.x,z-player.z)>Rv+12)continue;
    ctx.save();ctx.translate(x,z);ctx.rotate(.5);
    ctx.fillStyle='#A8845A';ctx.fillRect(-5,-1.1,10,2.2);
    ctx.fillStyle='#8A6D3B';ctx.fillRect(-5.6,-1.7,1.1,3.4);ctx.fillRect(4.5,-1.7,1.1,3.4);
    ctx.restore();
  }
  if(overview)return;
  for(i=0;i<SC.rocks.length;i++){var rk=SC.rocks[i];
    if(sceneryExcluded(rk.x,rk.z,'rock'))continue;
    if(hyp(rk.x-player.x,rk.z-player.z)>Rv)continue;
    ctx.fillStyle=rk.v?'#A8A89E':'#8F8F86';
    ctx.beginPath();
    ctx.moveTo(rk.x-1.3*rk.s,rk.z+.5*rk.s);ctx.lineTo(rk.x-.4*rk.s,rk.z-.8*rk.s);
    ctx.lineTo(rk.x+.7*rk.s,rk.z-.5*rk.s);ctx.lineTo(rk.x+1.3*rk.s,rk.z+.55*rk.s);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.18)';
    ctx.beginPath();ctx.moveTo(rk.x-.4*rk.s,rk.z-.8*rk.s);ctx.lineTo(rk.x+.7*rk.s,rk.z-.5*rk.s);
    ctx.lineTo(rk.x+.2*rk.s,rk.z+.1*rk.s);ctx.closePath();ctx.fill();
  }
  ctx.strokeStyle='rgba(96,140,70,0.6)';ctx.lineWidth=.14;ctx.lineCap='round';
  ctx.beginPath();
  for(i=0;i<SC.tufts.length;i++){var tf=SC.tufts[i];
    if(sceneryExcluded(tf.x,tf.z,'grass'))continue;
    if(hyp(tf.x-player.x,tf.z-player.z)>Rv)continue;
    ctx.moveTo(tf.x,tf.z);ctx.lineTo(tf.x-.35,tf.z-.95);
    ctx.moveTo(tf.x+.3,tf.z);ctx.lineTo(tf.x+.55,tf.z-.8);
    ctx.moveTo(tf.x-.05,tf.z);ctx.lineTo(tf.x-.7,tf.z-.6);
  }
  ctx.stroke();
  ctx.strokeStyle='rgba(110,150,80,0.75)';ctx.lineWidth=.16;
  ctx.beginPath();
  for(i=0;i<SC.reeds.length;i++){var rd3=SC.reeds[i];
    if(sceneryExcluded(rd3.x,rd3.z,'reed'))continue;
    if(hyp(rd3.x-player.x,rd3.z-player.z)>Rv)continue;
    ctx.moveTo(rd3.x,rd3.z);ctx.lineTo(rd3.x-.3,rd3.z-1.7);
    ctx.moveTo(rd3.x+.35,rd3.z);ctx.lineTo(rd3.x+.6,rd3.z-1.4);
  }
  ctx.stroke();
}
function drawScatterOverview(){
  if(SC.flowers){
    var FC2=['#F2A9C4','#FFF6E8','#F7D774','#C3B2E8','#F28BA8'];
    for(var f8=0;f8<SC.flowers.length;f8++){
      ctx.fillStyle=FC2[SC.flowers[f8].c];
      ctx.beginPath();ctx.arc(SC.flowers[f8].x,SC.flowers[f8].z,Math.max(1.7,.8/cam.scale),0,TAU);ctx.fill();
    }
  }
  if(SC.flora&&typeof NXFlora!=='undefined'){
    for(var fi4=0;fi4<SC.flora.length;fi4++){
      var sf2=SC.flora[fi4];
      if(sceneryExcluded(sf2.x,sf2.z,'flora'))continue;
      if(sf2.water)continue;
      var spm=NXFlora.MAP[sf2.id];
      ctx.fillStyle=spm?spm.c:'#3E5B34';
      ctx.beginPath();ctx.arc(sf2.x,sf2.z,Math.max(2.4,1/cam.scale),0,TAU);ctx.fill();
      ctx.fillStyle=spm?spm.c2:'#557545';
      ctx.beginPath();ctx.arc(sf2.x-.7,sf2.z-.7,Math.max(1.4,.6/cam.scale),0,TAU);ctx.fill();
    }
  }
  for(var i=0;i<SC.trees.length;i++){var t=SC.trees[i];
    if(sceneryExcluded(t.x,t.z,'tree'))continue;
    ctx.fillStyle=t.big?'rgba(58,105,50,0.85)':(i%3?'rgba(70,130,70,0.5)':'rgba(90,150,85,0.45)');
    circ(t.x,t.z,t.big?7:3.1*t.s);ctx.fill();
  }
  ctx.fillStyle='rgba(140,140,132,0.7)';
  for(var j=0;j<SC.rocks.length;j++){circ(SC.rocks[j].x,SC.rocks[j].z,1.1*SC.rocks[j].s);ctx.fill()}
  drawScatterGround(undefined,true);
}

function drawPenGround(){
  /* baked reference-style ground (noise grass, dirt path, flowers) */
  ctx.drawImage(bakePenGround(),PEN.minX,PEN.minZ,PEN.maxX-PEN.minX,PEN.maxZ-PEN.minZ);
  /* water trough — soft radial water, wooden rim */
  ctx.save();
  ctx.fillStyle='rgba(92,104,66,.20)';ell(TROUGH_W.x,TROUGH_W.z+.34,1.85,.62);ctx.fill();
  var wg=ctx.createRadialGradient(TROUGH_W.x-.5,TROUGH_W.z-.35,.2,TROUGH_W.x,TROUGH_W.z,1.85);
  wg.addColorStop(0,'#D8EEF9');wg.addColorStop(.55,'#A9D0EA');wg.addColorStop(1,'#7FB2D9');
  ctx.fillStyle=wg;ell(TROUGH_W.x,TROUGH_W.z,1.85,.95);ctx.fill();
  ctx.strokeStyle='#8A6D3B';ctx.lineWidth=.3;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=.09;
  ctx.beginPath();ctx.ellipse(TROUGH_W.x-.35,TROUGH_W.z-.18,1.05,.42,-.15,Math.PI*1.15,Math.PI*1.7);ctx.stroke();
  ctx.restore();
  /* feed trough — shaded wood box with feed */
  ctx.save();
  ctx.fillStyle='rgba(92,104,66,.18)';rrect(TROUGH_F.x-1.75,TROUGH_F.z-.35,3.9,1.5,.3);ctx.fill();
  var fg2=ctx.createLinearGradient(0,TROUGH_F.z-.75,0,TROUGH_F.z+.75);
  fg2.addColorStop(0,'#B98F57');fg2.addColorStop(1,'#8A6D3B');
  ctx.fillStyle=fg2;rrect(TROUGH_F.x-1.9,TROUGH_F.z-.75,3.8,1.5,.3);ctx.fill();ctx.strokeStyle='#75582E';ctx.lineWidth=.1;ctx.stroke();
  var fdg=ctx.createLinearGradient(0,TROUGH_F.z-.45,0,TROUGH_F.z+.45);
  fdg.addColorStop(0,'#E3CD8F');fdg.addColorStop(1,'#C9A86A');
  ctx.fillStyle=fdg;rrect(TROUGH_F.x-1.55,TROUGH_F.z-.42,3.1,.84,.24);ctx.fill();
  ctx.restore();
  /* haystack — layered shaded ellipses */
  ctx.save();
  ctx.fillStyle='rgba(92,104,66,.20)';ell(HAY.x,HAY.z+.5,2.5,.8);ctx.fill();
  var tiers=[[2.3,1.25,-.1,'#C2A14E'],[1.95,1.05,-.75,'#D9B95F'],[1.5,.85,-1.35,'#EACD78'],[1.0,.6,-1.9,'#F0D488']];
  for(var ti=0;ti<tiers.length;ti++){
    var tg=ctx.createRadialGradient(HAY.x-.6,HAY.z+tiers[ti][2]-.3,.2,HAY.x,HAY.z+tiers[ti][2],tiers[ti][0]);
    tg.addColorStop(0,'#F4DE96');tg.addColorStop(1,tiers[ti][3]);
    ctx.fillStyle=tg;ell(HAY.x,HAY.z+tiers[ti][2],tiers[ti][0],tiers[ti][1]);ctx.fill();
  }
  ctx.strokeStyle='rgba(160,128,60,.45)';ctx.lineWidth=.07;
  for(var ha=-1;ha<=1;ha++){ctx.beginPath();ctx.ellipse(HAY.x,HAY.z-.75,1.85,.95,ha*.22,Math.PI*.15,Math.PI*.85);ctx.stroke()}
  ctx.restore();
  /* fence — soft ground shadow, two rails, varied wooden posts.
     Collision is unchanged (FENCES); this is only how it looks. */
  var segs=[
    {x1:PEN.minX,z1:PEN.minZ,x2:PEN.maxX,z2:PEN.minZ,horiz:true},
    {x1:PEN.minX,z1:PEN.maxZ,x2:PEN.maxX,z2:PEN.maxZ,horiz:true},
    {x1:PEN.minX,z1:PEN.minZ,x2:PEN.minX,z2:PEN.maxZ,horiz:false},
    {x1:PEN.maxX,z1:PEN.minZ,x2:PEN.maxX,z2:PEN.gateZ0,horiz:false},
    {x1:PEN.maxX,z1:PEN.gateZ1,x2:PEN.maxX,z2:PEN.maxZ,horiz:false}
  ];
  ctx.save();
  ctx.lineCap='round';
  ctx.strokeStyle='rgba(88,96,52,.20)';ctx.lineWidth=.62;
  for(var si=0;si<segs.length;si++){var sg=segs[si];
    ctx.beginPath();ctx.moveTo(sg.x1+.4,sg.z1+.55);ctx.lineTo(sg.x2+.4,sg.z2+.55);ctx.stroke();}
  for(var ri=0;ri<2;ri++){
    var off=ri===0?-.3:.3;
    ctx.strokeStyle=ri===0?'#C9AE86':'#DCC5A0';ctx.lineWidth=.26;
    for(var sj=0;sj<segs.length;sj++){var sg2=segs[sj];
      ctx.beginPath();
      if(sg2.horiz){ctx.moveTo(sg2.x1,sg2.z1+off);ctx.lineTo(sg2.x2,sg2.z2+off)}
      else{ctx.moveTo(sg2.x1+off,sg2.z1);ctx.lineTo(sg2.x2+off,sg2.z2)}
      ctx.stroke();}
  }
  var postR=pRnd(777);
  function post(x,z,big){
    var s=big?.62:.4;
    ctx.fillStyle='rgba(88,96,52,.22)';ell(x+.16,z+.22,s*.62,s*.3);ctx.fill();
    var pg=ctx.createLinearGradient(x-s/2,0,x+s/2,0);
    var tone=.9+postR()*.25;
    pg.addColorStop(0,'rgb('+(196*tone|0)+','+(168*tone|0)+','+(128*tone|0)+')');
    pg.addColorStop(1,'rgb('+(164*tone|0)+','+(136*tone|0)+','+(98*tone|0)+')');
    ctx.fillStyle=pg;rrect(x-s/2,z-s/2,s,s,s*.28);ctx.fill();
    ctx.fillStyle='rgba(255,246,220,.5)';ell(x-s*.14,z-s*.16,s*.2,s*.12);ctx.fill();
  }
  for(var px3=PEN.minX;px3<=PEN.maxX+.01;px3+=2.5){post(px3,PEN.minZ,false);post(px3,PEN.maxZ,false)}
  for(var pz3=PEN.minZ+2.5;pz3<PEN.gateZ0;pz3+=2.5)post(PEN.maxX,pz3,false);
  for(var pz4=PEN.gateZ1+2.5;pz4<PEN.maxZ;pz4+=2.5)post(PEN.maxX,pz4,false);
  for(var pz5=PEN.minZ+2.5;pz5<PEN.maxZ;pz5+=2.5)post(PEN.minX,pz5,false);
  post(PEN.maxX,PEN.gateZ0,true);post(PEN.maxX,PEN.gateZ1,true);
  ctx.restore();
  /* reserved homestead plot (empty) */
  ctx.fillStyle='rgba(244,238,200,.55)';
  ctx.fillRect(HOUSE.minX,HOUSE.minZ,HOUSE.maxX-HOUSE.minX,HOUSE.maxZ-HOUSE.minZ);
  ctx.strokeStyle='rgba(150,124,84,.75)';ctx.lineWidth=.28;ctx.setLineDash([2.2,1.6]);
  ctx.strokeRect(HOUSE.minX,HOUSE.minZ,HOUSE.maxX-HOUSE.minX,HOUSE.maxZ-HOUSE.minZ);
  ctx.setLineDash([]);
  /* lakeshore path: pen south-west corner down to the lake shore */
  ctx.strokeStyle='#DCC292';ctx.lineWidth=2.2;ctx.lineCap='round';
  ctx.setLineDash([2.6,2]);
  ctx.beginPath();
  mapEl('lakeshore-path').points.forEach(function(p,j){j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])});
  ctx.stroke();
  ctx.setLineDash([]);
}
function drawPenAndPlot(){drawPenGround();drawPenTop()}
function drawPenTop(){
  /* shed: shaded walls, overhanging roof, soft shadow */
  ctx.save();
  ctx.fillStyle='rgba(92,104,66,.20)';
  rrect(SHED_R.minX-.3,SHED_R.minZ+1.1,SHED_R.maxX-SHED_R.minX+.9,SHED_R.maxZ-SHED_R.minZ-.4,.4);ctx.fill();
  var sw3=ctx.createLinearGradient(0,SHED_R.minZ,0,SHED_R.maxZ);
  sw3.addColorStop(0,'#C49A63');sw3.addColorStop(1,'#A87F4C');
  ctx.fillStyle=sw3;
  ctx.fillRect(SHED_R.minX,SHED_R.minZ,SHED_R.maxX-SHED_R.minX,SHED_R.maxZ-SHED_R.minZ);
  ctx.strokeStyle='#75582E';ctx.lineWidth=.14;ctx.strokeRect(SHED_R.minX,SHED_R.minZ,SHED_R.maxX-SHED_R.minX,SHED_R.maxZ-SHED_R.minZ);
  var rg3=ctx.createLinearGradient(0,SHED_R.minZ-1.1,0,SHED_R.maxZ);
  rg3.addColorStop(0,'#96733F');rg3.addColorStop(.5,'#856438');rg3.addColorStop(1,'#6F5636');
  ctx.fillStyle=rg3;
  ctx.fillRect(SHED_R.minX-.7,SHED_R.minZ-1.1,SHED_R.maxX-SHED_R.minX+1.4,2.1);
  ctx.strokeStyle='rgba(70,52,26,.6)';ctx.lineWidth=.1;
  ctx.strokeRect(SHED_R.minX-.7,SHED_R.minZ-1.1,SHED_R.maxX-SHED_R.minX+1.4,2.1);
  ctx.strokeStyle='rgba(255,240,200,.25)';ctx.lineWidth=.16;
  ctx.beginPath();ctx.moveTo(SHED_R.minX-.7,SHED_R.minZ+.35);ctx.lineTo(SHED_R.maxX+.7,SHED_R.minZ+.35);ctx.stroke();
  ctx.restore();
  /* pen-corner trees + bush, drawn with the ported sprites */
  var tr1=makeTreeSpriteP(3);
  ctx.drawImage(tr1,(PEN.cx-12)-3.6,(PEN.cz+13)-7.4,7.2,7.2*340/300);
  var tr2=makeTreeSpriteP(5);
  ctx.drawImage(tr2,(PEN.cx+12)-3.2,(PEN.cz-13)-6.6,6.4,6.4*340/300);
  var bs=makeBushSpriteP(2);
  ctx.drawImage(bs,(PEN.cx+12.4)-1.5,(PEN.cz+14.4)-2.4,3,3);
  /* wooden sign plaques at the gate and the house plot (as before,
     just shaded to sit with the new ground) */
  ctx.fillStyle='rgba(92,104,66,.18)';rrect(PEN.maxX-.7,PEN.gateZ0-3.3,3.4,1.9,.3);ctx.fill();
  var sg9=ctx.createLinearGradient(0,PEN.gateZ0-3.6,0,PEN.gateZ0-1.7);
  sg9.addColorStop(0,'#B8935C');sg9.addColorStop(1,'#96733F');
  ctx.fillStyle=sg9;rrect(PEN.maxX-.9,PEN.gateZ0-3.6,3.4,1.9,.3);ctx.fill();
  ctx.fillStyle='rgba(92,104,66,.16)';rrect(HOUSE.cx-3.2,HOUSE.cz-2.3,6.8,2.2,.3);ctx.fill();
  ctx.fillStyle=sg9;rrect(HOUSE.cx-3.4,HOUSE.cz-2.6,6.8,2.2,.3);ctx.fill();
}
function drawTerraceGround(){
  ctx.fillStyle='#EAE2C9';ctx.fillRect(TERR.minX,TERR.minZ,44,34);
  ctx.fillStyle='#F2ECD8';ctx.fillRect(TERR.minX,TERR.cz,44,17);
  ctx.strokeStyle='#A08C5A';ctx.lineWidth=.4;ctx.strokeRect(TERR.minX,TERR.minZ,44,34);
  ctx.strokeStyle='rgba(160,140,90,0.35)';ctx.lineWidth=.18;
  for(var sx=TERR.minX+4;sx<TERR.maxX-2;sx+=5.5){
    ctx.beginPath();ctx.moveTo(sx,TERR.cz+1);ctx.lineTo(sx,TERR.maxZ-1.5);ctx.stroke();
  }
  ctx.strokeStyle='#A08C5A';ctx.lineWidth=.35;
  for(var s2=0;s2<3;s2++){
    ctx.beginPath();ctx.moveTo(GATE.x-5,TERR.maxZ+1.4+s2*1.7);ctx.lineTo(GATE.x+5,TERR.maxZ+1.4+s2*1.7);ctx.stroke();
  }
}
function drawTerraceTop(){
  ctx.fillStyle='#4F4438';ctx.fillRect(HALL_R.minX,HALL_R.minZ,24,11);
  ctx.fillStyle='#3C342A';ctx.fillRect(HALL_R.minX-1,HALL_R.minZ-1,26,1.8);
  ctx.strokeStyle='#D9A441';ctx.lineWidth=.35;
  ctx.beginPath();ctx.moveTo(HALL_R.minX,HALL_R.minZ+5.5);ctx.lineTo(HALL_R.maxX,HALL_R.minZ+5.5);ctx.stroke();
  ctx.fillStyle='#A03D31';ctx.fillRect(HALL_R.minX,HALL_R.maxZ-1.1,24,1.1);
  ctx.fillStyle='#5D5040';ctx.fillRect(BELL_R.minX,BELL_R.minZ,6,6);
  ctx.fillStyle='#3C342A';ctx.fillRect(BELL_R.minX-.6,BELL_R.minZ-.6,7.2,1.4);
  ctx.fillStyle='#D9A441';ctx.strokeStyle='#9A742A';ctx.lineWidth=.22;
  var tiers=[[4.6,0],[3.4,-2.2],[2.3,-4.4]];
  for(var i=0;i<tiers.length;i++){
    ctx.fillRect(PAGODA.x-tiers[i][0]/2,PAGODA.z+1.6+tiers[i][1],tiers[i][0],1.9);
    ctx.strokeRect(PAGODA.x-tiers[i][0]/2,PAGODA.z+1.6+tiers[i][1],tiers[i][0],1.9);
  }
  ctx.beginPath();ctx.moveTo(PAGODA.x,PAGODA.z-5.6);ctx.lineTo(PAGODA.x-.8,PAGODA.z-3.4);ctx.lineTo(PAGODA.x+.8,PAGODA.z-3.4);ctx.closePath();ctx.fill();
  TERR_LANTERNS.forEach(function(L){
    var gr=ctx.createRadialGradient(L[0],L[1],0,L[0],L[1],3.4);
    gr.addColorStop(0,'rgba(255,205,110,0.55)');gr.addColorStop(1,'rgba(255,205,110,0)');
    ctx.fillStyle=gr;circ(L[0],L[1],3.4);ctx.fill();
    ctx.fillStyle='#CBBD93';circ(L[0],L[1],.62);ctx.fill();
    ctx.fillStyle='#FFD98A';circ(L[0],L[1],.3);ctx.fill();
  });
  TERR_PINES.forEach(function(T){
    ctx.fillStyle='rgba(70,120,66,0.92)';circ(T[0],T[1],2.1);ctx.fill();
    ctx.fillStyle='rgba(96,150,85,0.9)';circ(T[0]-.7,T[1]-.7,1.3);ctx.fill();
  });
}
function drawTerrace(){drawTerraceGround();drawTerraceTop()}
function drawOverview(){
  curScale=cam.scale;
  ctx.fillStyle='#F6F0DC';ctx.fillRect(0,0,view.w,view.h);
  ctx.save();
  ctx.translate(view.w/2,view.h/2);ctx.scale(cam.scale,cam.scale);ctx.translate(-cam.x,-cam.z);
  ctx.beginPath();ctx.rect(MAP.bounds.minX,MAP.bounds.minZ,MAP.bounds.width,MAP.bounds.height);ctx.clip();
  drawWorldRect();
  drawScatterOverview();
  drawWater();
  drawRoads();
  engine.fusion?.drawGround?.();
  drawPenAndPlot();
  drawTerrace();
  /* facing wedge under the player marker */
  var Fx=Math.sin(player.heading),Fz=-Math.cos(player.heading),
      Rx=Math.cos(player.heading),Rz=Math.sin(player.heading);
  ctx.fillStyle='rgba(176,138,78,.85)';
  ctx.beginPath();
  ctx.moveTo(player.x+Fx*2.7,player.z+Fz*2.7);
  ctx.lineTo(player.x+Rx*1.05-Fx*.5,player.z+Rz*1.05-Fz*.5);
  ctx.lineTo(player.x-Rx*1.05-Fx*.5,player.z-Rz*1.05-Fz*.5);
  ctx.closePath();ctx.fill();
  var actors=sheep.map(function(s){return {z:s.z,f:function(){drawSheep(s)}}});
  var worldItems=[];engine.fusion?.items?.(worldItems);
  worldItems.filter(function(it){return it.fusion}).forEach(function(it){actors.push({z:it.z,f:function(){
    ctx.save();ctx.translate(it.x,it.z);engine.fusion?.drawItem?.(it,1);ctx.restore();
  }})});
  actors.push({z:player.z,f:function(){
    drawVillager(player.x,player.z,player.face,
      {walk:player.moving,walkPh:player.walkPh,sit:false,kneel:false,pray:false});
  }});
  actors.sort(function(a,b){return a.z-b.z});
  actors.forEach(function(a){a.f()});
  ctx.restore();
  drawMapLabels();
  if(cam.scale<1){
    var pins=[];engine.fusion?.items?.(pins);
    pins.filter(function(it){return it.k==='home'||it.k==='temple'}).forEach(function(it){
      var px=w2sX(it.x),py=w2sY(it.z);ctx.fillStyle=it.k==='home'?'#c58865':'#a98443';
      circ(px,py,4);ctx.fill();
    });
    var pp=worldToScreen(player.x,player.z);ctx.fillStyle='#b96c58';circ(pp.x,pp.y,4.5);ctx.fill();
    ctx.strokeStyle='#fff9e8';ctx.lineWidth=2;ctx.stroke();
  }
}
function txt(str,x,y,size,color,align,weight){
  ctx.font=(weight||'500')+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';
  ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='rgba(246,240,220,0.9)';
  ctx.strokeText(str,x,y);ctx.fillStyle=color||'#4A4232';ctx.fillText(str,x,y);
}
function rrectScreen(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function sceneryExcluded(x,z,kind){return engine.fusion?.excludeScenery?.(x,z,kind)===true}
function drawMapLabels(){
  var s=cam.scale,placed=[];
  function label(name,x,z,size,color,important){
    var px=w2sX(x),py=w2sY(z);
    if(px<-30||px>view.w+30||py<-12||py>view.h+18)return;
    ctx.font='600 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
    var width=ctx.measureText(name).width;
    var offsets=important?[[-width/2,-13],[-width/2,23],[8,-5],[-width-8,-5]]:[[7,-5],[-width-7,-5]];
    for(var i=0;i<offsets.length;i++){
      var lx=px+offsets[i][0],ly=py+offsets[i][1],box={x:lx-3,y:ly-size-2,w:width+6,h:size+6};
      if(box.x<3||box.x+box.w>view.w-3||box.y<3||box.y+box.h>view.h-3)continue;
      if(placed.some(function(r){return box.x<r.x+r.w&&box.x+box.w>r.x&&box.y<r.y+r.h&&box.y+box.h>r.y}))continue;
      placed.push(box);txt(name,lx,ly,size,color,'left',important?'700':'500');return;
    }
  }
  var ownPins=[];engine.fusion?.items?.(ownPins);
  ownPins.filter(function(it){return it.k==='home'||it.k==='temple'}).forEach(function(it){label(it.k==='home'?'我的家':'瑞丽总佛寺',it.x,it.z,11.5,'#8c6548',true)});
  var majors=MAP.places.filter(function(p){return p.tier==='主要'});
  majors.sort(function(a,b){var rank={'瑞丽（勐卯）':0,'弄莫湖':1,'莫里瀑布':2,'畹町':3,'弄岛':4,'姐告':5,'姐勒金塔':6,'独树成林':7};return (rank[a.name]??9)-(rank[b.name]??9)});
  for(var i=0;i<majors.length;i++){
    var m=majors[i],px=w2sX(m.x),py=w2sY(m.z);
    if(px<0||px>view.w||py<0||py>view.h)continue;
    ctx.fillStyle=m.name==='弄莫湖'?'#6d9db7':'#a38a56';circ(px,py,s>1?3.5:2.8);ctx.fill();
    ctx.strokeStyle='#fff8e4';ctx.lineWidth=1.4;ctx.stroke();
    label(m.name,m.x,m.z,s>1?14:11.5,m.name==='弄莫湖'?'#3b789b':'#65573c',true);
  }
  if(s>.16)for(var j=0;j<MAP.places.length;j++){
    var p=MAP.places[j];if(p.tier==='主要')continue;
    label(p.name,p.x,p.z,10.5,'#746748',false);
  }
  if(s>.35)for(var k=0;k<MAP.roads.length;k++){
    var r=MAP.roads[k],mid=r.points[Math.floor(r.points.length/2)];
    label(r.name,mid[0],mid[1],10.5,'#957b46',false);
  }
  if(s>.9){
    label('绵绵牧场',PEN.cx,PEN.minZ-2,12,'#52713b',true);
    if(!engine.fusion?.progress.state.home)label('安家空地',HOUSE.cx,HOUSE.cz,12,'#937c4d',true);
    label('姐勒金塔 · 山寺',TERR.cx,TERR.minZ-2,12,'#79633c',true);
  }
  if(s>.3){label('瑞丽江',-1200,330,13,'#3b789b',false);label('瑞丽江',2100,300,13,'#3b789b',false)}
}


/* ================= follow view (character-follow camera) ================= */
function nearC(cx,cz,Rv,r){return hyp(cx-player.x,cz-player.z)<Rv+(r||0)}
function drawHutB(s){
  var w=9.6*s,h=3.3*s;
  var shh=makeShadowSpriteP();
  ctx.globalAlpha=.85;ctx.drawImage(shh,-w*.62,.1,w*1.24,s*.85);ctx.globalAlpha=1;
  var hwg=ctx.createLinearGradient(0,-h,0,0);
  hwg.addColorStop(0,'#C09A66');hwg.addColorStop(1,'#96733F');
  ctx.fillStyle=hwg;ctx.fillRect(-w/2,-h,w,h);
  var hrg=ctx.createLinearGradient(0,-h-1.15*s,0,-h);
  hrg.addColorStop(0,'#9A7A42');hrg.addColorStop(1,'#75582E');
  ctx.fillStyle=hrg;
  ctx.beginPath();ctx.moveTo(-w*.58,-h);ctx.lineTo(w*.58,-h);ctx.lineTo(w*.4,-h-1.15*s);ctx.lineTo(-w*.4,-h-1.15*s);ctx.closePath();ctx.fill();
  ctx.fillStyle='#6B4E2E';ctx.fillRect(-.85*s,-2.1*s,1.7*s,2.1*s);
  ctx.strokeStyle='#7C5C33';ctx.lineWidth=Math.max(1.5,.07*s);
  ctx.beginPath();ctx.moveTo(-w/2,-h);ctx.lineTo(-w/2,0);ctx.moveTo(w/2,-h);ctx.lineTo(w/2,0);ctx.stroke();
}
function drawHallB(s){
  var W=25*s,wallH=3.6*s,roofH=2.7*s,base=wallH+.5*s;
  ctx.fillStyle='rgba(70,60,45,.20)';ell(0,1,W*.52,s*.34);ctx.fill();
  ctx.fillStyle='#9C8F78';ctx.fillRect(-W/2,-.5*s,W,.5*s);
  ctx.fillStyle='#5D4A38';ctx.fillRect(-W/2,-base,W,wallH);
  ctx.fillStyle='#FFE9B0';
  [-7.5,-2.5,2.5,7.5].forEach(function(wx){ctx.fillRect(wx*s-.95*s,-base+.75*s,1.9*s,2.3*s)});
  ctx.strokeStyle='rgba(90,60,30,.5)';ctx.lineWidth=Math.max(1,.05*s);
  [-7.5,-2.5,2.5,7.5].forEach(function(wx){
    ctx.strokeRect(wx*s-.95*s,-base+.75*s,1.9*s,2.3*s);
    ctx.beginPath();ctx.moveTo(wx*s,-base+.75*s);ctx.lineTo(wx*s,-base+3.05*s);
    ctx.moveTo(wx*s-.95*s,-base+1.9*s);ctx.lineTo(wx*s+.95*s,-base+1.9*s);ctx.stroke();
  });
  ctx.fillStyle='#7E2D22';
  for(var px=-10;px<=10;px+=4)ctx.fillRect(px*s-.32*s,-base,.64*s,wallH);
  ctx.fillStyle='#3C342A';
  ctx.beginPath();ctx.moveTo(-W*.56,-base);ctx.lineTo(W*.56,-base);ctx.lineTo(W*.44,-base-roofH);ctx.lineTo(-W*.44,-base-roofH);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#D9A441';ctx.lineWidth=Math.max(1.5,.09*s);
  ctx.beginPath();ctx.moveTo(-W*.44,-base-roofH);ctx.lineTo(W*.44,-base-roofH);ctx.stroke();
  ctx.fillStyle='#2E2822';ctx.fillRect(-2.4*s,-base-roofH+.55*s,4.8*s,1.55*s);
  ctx.strokeStyle='#D9A441';ctx.lineWidth=1.2;ctx.strokeRect(-2.4*s,-base-roofH+.55*s,4.8*s,1.55*s);
  ctx.font='700 '+(1.05*s)+'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#E9D9AE';ctx.fillText('山 寺',0,-base-roofH+1.36*s);
}
function drawPagodaB(s){
  ctx.fillStyle='rgba(70,60,45,.20)';ell(0,1,2.9*s,s*.3);ctx.fill();
  var tw=[4.8,3.95,3.2,2.5,1.85],th=1.08*s;
  for(var i=0;i<5;i++){
    var w=tw[i]*s,y0=-i*th;
    ctx.fillStyle=i%2?'#C9A44A':'#D9A441';
    ctx.fillRect(-w/2,y0-th,w,th*.82);
    ctx.fillStyle='#B08A3E';ctx.fillRect(-w/2-.3*s,y0-th,w+.6*s,th*.2);
    ctx.strokeStyle='#9A742A';ctx.lineWidth=1.2;ctx.strokeRect(-w/2,y0-th,w,th*.82);
  }
  ctx.fillStyle='#D9A441';
  ctx.beginPath();ctx.moveTo(0,-5*th-1.5*s);ctx.lineTo(-.5*s,-5*th);ctx.lineTo(.5*s,-5*th);ctx.closePath();ctx.fill();
  circ(0,-5*th-1.7*s,.22*s);ctx.fill();
}
function drawBellB(s){
  var W=6.6*s,H=4.3*s;
  ctx.fillStyle='rgba(70,60,45,.18)';ell(0,1,W*.5,s*.26);ctx.fill();
  ctx.fillStyle='#7C5C33';
  ctx.fillRect(-W/2,-H+1.1*s,.42*s,H-1.1*s);ctx.fillRect(W/2-.42*s,-H+1.1*s,.42*s,H-1.1*s);
  ctx.fillStyle='#3C342A';
  ctx.beginPath();ctx.moveTo(-W*.62,-H+1.1*s);ctx.lineTo(W*.62,-H+1.1*s);ctx.lineTo(W*.42,-H);ctx.lineTo(-W*.42,-H);ctx.closePath();ctx.fill();
  ctx.fillStyle='#8A6D3B';
  ctx.beginPath();ctx.arc(0,-H+2.2*s,.95*s,0,Math.PI);ctx.fill();
  ctx.fillRect(-.95*s,-H+2.2*s,1.9*s,.5*s);
  ctx.fillStyle='#6F5636';circ(0,-H+2.85*s,.3*s);ctx.fill();
}
function drawLanternB(s){
  var gr=ctx.createRadialGradient(0,-1.5*s,0,0,-1.5*s,2.7*s);
  gr.addColorStop(0,'rgba(255,205,110,0.42)');gr.addColorStop(1,'rgba(255,205,110,0)');
  ctx.fillStyle=gr;circ(0,-1.5*s,2.7*s);ctx.fill();
  ctx.fillStyle='#8A8172';ctx.fillRect(-.17*s,-1.6*s,.34*s,1.6*s);
  ctx.fillStyle='#9A917F';ctx.fillRect(-.55*s,-2.45*s,1.1*s,.85*s);
  ctx.fillStyle='#FFD98A';ctx.fillRect(-.34*s,-2.28*s,.68*s,.52*s);
  ctx.fillStyle='#776E5E';
  ctx.beginPath();ctx.moveTo(-.75*s,-2.45*s);ctx.lineTo(.75*s,-2.45*s);ctx.lineTo(0,-3.05*s);ctx.closePath();ctx.fill();
}
function drawPineB(s,it){
  var seed=it?((Math.abs(it.x*3+it.z)|0)%5)+1:7;
  var img=makeTreeSpriteP(seed),tw=6.4*s;
  ctx.drawImage(img,-tw/2,-tw*340/300+.5*s,tw,tw*340/300);
}
function drawSignB(s,t1,t2){
  ctx.fillStyle='#8A6D3B';ctx.fillRect(-.15*s,-2*s,.3*s,2*s);
  var bw=5.8*s,bh=(t2?2.3:1.4)*s,by=-2*s-bh;
  ctx.fillStyle='#FBF7EC';rrectScreen(-bw/2,by,bw,bh,.28*s);ctx.fill();
  ctx.strokeStyle='#A5874F';ctx.lineWidth=Math.max(1.5,.07*s);rrectScreen(-bw/2,by,bw,bh,.28*s);ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#476B2F';ctx.font='700 '+(1*s)+'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(t1,0,by+(t2?.72:bh/2)*s+ (t2?0:0));
  if(t2){ctx.fillStyle='#8A6D3B';ctx.font='500 '+(.78*s)+'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(t2,0,by+1.62*s)}
}
function drawBillboards(Rv){
  var s=fov.scale,items=[];
  function vfOf(x,z){return (x-player.x)*Math.sin(yaw)-(z-player.z)*Math.cos(yaw)}
  if(nearC(PEN.cx,PEN.cz,Rv,28)){
    items.push({x:(SHED_R.minX+SHED_R.maxX)/2,z:SHED_R.maxZ,k:'hut'});
    items.push({x:PEN.cx-12,z:PEN.cz+13,k:'tree',seed:3});
    items.push({x:PEN.cx+12,z:PEN.cz-13,k:'tree',seed:5});
    items.push({x:PEN.cx+12.4,z:PEN.cz+14.4,k:'bush',seed:2});
    items.push({x:PEN.maxX+1.4,z:PEN.cz,k:'sign',t1:'绵绵牧场',t2:'羊圈'});
    for(var i=0;i<sheep.length;i++)items.push({x:sheep[i].x,z:sheep[i].z,k:'sheep',sp:sheep[i]});
  }
  if(nearC(HOUSE.cx,HOUSE.cz,Rv,26)&&!engine.fusion?.progress.state.home)
    items.push({x:HOUSE.cx,z:HOUSE.cz+3.2,k:'sign',t1:'预留宅地',t2:'等你建房'});
  for(var ti2=0;ti2<SC.trees.length;ti2++){
    var st=SC.trees[ti2];
    if(sceneryExcluded(st.x,st.z,'tree'))continue;
    if(hyp(st.x-player.x,st.z-player.z)>Rv+10)continue;
    items.push({x:st.x,z:st.z,k:'tree',seed:st.seed,ts:st.s});
  }
  for(var fi3=0;fi3<SC.flora.length;fi3++){
    var sf=SC.flora[fi3];
    if(sceneryExcluded(sf.x,sf.z,'flora'))continue;
    if(sf.water)continue;
    if(hyp(sf.x-player.x,sf.z-player.z)>Rv+10)continue;
    items.push({x:sf.x,z:sf.z,k:'flora',id:sf.id,seed:sf.seed});
  }
  for(var pi2=0;pi2<MAP.places.length;pi2++){
    var pl=MAP.places[pi2];
    if(pl.name==='弄莫湖')continue;
    if(hyp(pl.x-player.x,pl.z-player.z)>Rv+16)continue;
    items.push({x:pl.x,z:pl.z,k:'sign',t1:pl.name});
  }
  if(nearC(TERR.cx,TERR.cz,Rv,36)){
    items.push({x:(HALL_R.minX+HALL_R.maxX)/2,z:HALL_R.maxZ,k:'hall'});
    items.push({x:PAGODA.x,z:PAGODA.z,k:'pagoda'});
    items.push({x:(BELL_R.minX+BELL_R.maxX)/2,z:BELL_R.maxZ,k:'bell'});
    TERR_LANTERNS.forEach(function(L){items.push({x:L[0],z:L[1],k:'lantern'})});
    TERR_PINES.forEach(function(T){items.push({x:T[0],z:T[1],k:'pine'})});
  }
  engine.fusion?.items?.(items,Rv);
  items.push({x:player.x,z:player.z,k:'player'});
  for(var j=0;j<items.length;j++)items[j].vf=vfOf(items[j].x,items[j].z);
  items.sort(function(a,b){return b.vf-a.vf});
  for(var n=0;n<items.length;n++){
    var it=items[n];
    if(!it.fusion&&['tree','flora','bush','sign'].includes(it.k)&&sceneryExcluded(it.x,it.z,it.k))continue;
    var p=worldToScreen(it.x,it.z);
    if(p.x<-160||p.x>view.w+160||p.y<-260||p.y>view.h+90)continue;
    ctx.save();ctx.translate(p.x,p.y);
    if((it.k==='tree'||it.k==='flora'||it.k==='bush')&&Math.abs(p.x-anchorX())<s*4&&p.y>anchorY()-12&&p.y<anchorY()+s*10)ctx.globalAlpha=.32;
    if(it.k==='sheep'){
      ctx.scale(s,s);drawSheepSprite(it.sp);
      if(selected===it.sp){
        ctx.strokeStyle='rgba(95,132,66,.9)';ctx.lineWidth=2.6/s;
        ctx.setLineDash([9/s,7/s]);circ(0,.05,1.6);ctx.stroke();
      }
    }
    else if(it.k==='player'){
      var ps=Math.min(38,Math.max(25,s*1.65));ctx.scale(ps,ps);
      drawVillager(0,-1.1,player.face,{walk:player.moving,walkPh:player.walkPh});
    }
    else if(it.fusion)engine.fusion?.drawItem?.(it,s);
    else if(it.k==='hut')drawHutB(s);
    else if(it.k==='hall')drawHallB(s);
    else if(it.k==='pagoda')drawPagodaB(s);
    else if(it.k==='bell')drawBellB(s);
    else if(it.k==='lantern')drawLanternB(s);
    else if(it.k==='pine')drawPineB(s,it);
    else if(it.k==='flora'){
      var fc=FLORA_CACHE?FLORA_CACHE.get(it.id,it.seed||0,0):null;
      if(fc){var ff=s/12;ctx.drawImage(fc.canvas,-fc.ox*ff,-fc.oy*ff,fc.canvas.width*ff,fc.canvas.height*ff);}
    }
    else if(it.k==='tree'){
      var timg=makeTreeSpriteP(it.seed||3),tw=7*(it.ts||1)*s;
      ctx.drawImage(timg,-tw/2,-tw*340/300+.5*s,tw,tw*340/300);
    }
    else if(it.k==='bush'){
      var bimg=makeBushSpriteP(it.seed||2);
      ctx.drawImage(bimg,-1.7*s,-2.6*s,3.4*s,3.4*s);
    }
    else if(it.k==='sign')drawSignB(s,it.t1,it.t2);
    ctx.restore();
  }
}
/* the villager from behind: big, lower-centre, always facing up-screen */
function drawVillagerBack(cx,gy,H){
  var u=H/2.2;
  var bob=player.moving?Math.abs(Math.sin(player.walkPh))*.055*u:0;
  var asw=player.moving?Math.sin(player.walkPh)*.16*u:0;
  ctx.save();ctx.translate(cx,gy);
  var shb=makeShadowSpriteP();
  ctx.globalAlpha=.9;ctx.drawImage(shb,-1.05*u,-.4*u,2.1*u,.85*u);ctx.globalAlpha=1;
  ctx.translate(0,-bob);
  ctx.fillStyle='#6E5B43';
  rrect(-.3*u+asw*.5,-.95*u,.2*u,.95*u,.07*u);ctx.fill();
  rrect(.1*u-asw*.5,-.95*u,.2*u,.95*u,.07*u);ctx.fill();
  var tg9=ctx.createLinearGradient(0,-1.62*u,0,-.92*u);
  tg9.addColorStop(0,'#C6B183');tg9.addColorStop(.6,'#B7A06A');tg9.addColorStop(1,'#9C8A5E');
  ctx.fillStyle=tg9;
  ctx.beginPath();ctx.moveTo(-.52*u,-.92*u);ctx.lineTo(.52*u,-.92*u);ctx.lineTo(.36*u,-1.62*u);ctx.lineTo(-.36*u,-1.62*u);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,250,230,.18)';
  ctx.beginPath();ctx.moveTo(-.4*u,-1.58*u);ctx.lineTo(-.16*u,-1.58*u);ctx.lineTo(-.24*u,-.96*u);ctx.lineTo(-.44*u,-.96*u);ctx.closePath();ctx.fill();
  ctx.fillStyle='#A68F58';ctx.fillRect(-.44*u,-1.26*u,.88*u,.1*u);
  ctx.fillStyle='#8A6D3B';ctx.fillRect(-.06*u,-1.3*u,.12*u,.16*u);
  ctx.fillStyle='#B7A06A';
  rrect(-.68*u,-1.58*u+asw,.18*u,.6*u,.08*u);ctx.fill();
  rrect(.5*u,-1.58*u-asw,.18*u,.6*u,.08*u);ctx.fill();
  ctx.fillStyle='#F2C9A4';
  circ(-.59*u,-.94*u+asw,.11*u);ctx.fill();circ(.59*u,-.94*u-asw,.11*u);ctx.fill();
  var hy=-1.88*u;
  ctx.fillStyle='#F2C9A4';circ(0,hy,.335*u);ctx.fill();
  ctx.fillStyle='#3A3230';circ(0,hy-.02*u,.348*u);ctx.fill();
  ctx.fillStyle='#4A4038';circ(-.12*u,hy-.16*u,.16*u);ctx.fill();
  ctx.fillStyle='#3A3230';circ(0,hy-.46*u,.15*u);ctx.fill();
  ctx.fillStyle='#C25E4E';circ(0,hy-.46*u,.06*u);ctx.fill();
  ctx.restore();
}
function drawFollowLabels(){
  var p=worldToScreen(LAKE.cx,LAKE.cz);
  if(p.x>-90&&p.x<view.w+90&&p.y>-40&&p.y<view.h+40)
    txt('弄 莫 湖',p.x,p.y+8,25,'#2F6DA3','center','700');
  if(nearC(TERR.cx,TERR.cz,500,0)){
    var q=worldToScreen(TERR.cx+2,TERR.cz-7);
    if(q.x>-60&&q.x<view.w+60&&q.y>-40&&q.y<view.h+40)
      txt('姐勒金塔 · 山寺',q.x,q.y-9.6*fov.scale,21,'#6D5A2E','center','700');
  }
  if(selected){
    var cap=selected.name+' · '+MOODS[selected.mood].name.split('·')[0];
    var sp2=worldToScreen(selected.x,selected.z);
    var cxp=sp2.x,cyp=sp2.y-2.5*fov.scale-12;
    ctx.font='600 13.5px "PingFang SC","Microsoft YaHei",sans-serif';
    var wdt=ctx.measureText(cap).width+22;
    ctx.fillStyle='rgba(251,248,240,.95)';
    rrectScreen(cxp-wdt/2,cyp-19,wdt,25,12);ctx.fill();
    ctx.strokeStyle='#C8D7B0';ctx.lineWidth=1.2;
    rrectScreen(cxp-wdt/2,cyp-19,wdt,25,12);ctx.stroke();
    ctx.fillStyle='#44543A';ctx.textAlign='center';ctx.fillText(cap,cxp,cyp);
  }
}
function drawFollow(){
  curScale=fov.scale;
  var ax=anchorX(),ay=anchorY(),s=fov.scale;
  var g0=ctx.createLinearGradient(0,0,0,view.h);
  g0.addColorStop(0,'#C7D8AE');g0.addColorStop(.42,'#E2EEC9');g0.addColorStop(1,'#DCE9BE');
  ctx.fillStyle=g0;ctx.fillRect(0,0,view.w,view.h);
  var Rv=Math.hypot(Math.max(ax,view.w-ax),Math.max(ay,view.h-ay))/s+8;
  var cY=Math.cos(yaw),sY=Math.sin(yaw);
  ctx.save();
  ctx.translate(ax,ay);ctx.scale(s,s);ctx.transform(cY,-sY,sY,cY,0,0);ctx.translate(-player.x,-player.z);
  ctx.beginPath();ctx.rect(MAP.bounds.minX,MAP.bounds.minZ,MAP.bounds.width,MAP.bounds.height);ctx.clip();
  drawGroundTiles(Rv);
  drawWater(Rv);
  drawScatterGround(Rv,false);
  drawRoads(Rv);
  engine.fusion?.drawGround?.();
  if(nearC(PEN.cx,PEN.cz,Rv,28))drawPenGround();
  if(nearC(TERR.cx,TERR.cz,Rv,34))drawTerraceGround();
  ctx.restore();
  drawBillboards(Rv);
  var vg=ctx.createRadialGradient(ax,ay,Math.min(view.w,view.h)*.34,ax,ay,Math.max(view.w,view.h)*.78);
  vg.addColorStop(0,'rgba(70,82,48,0)');vg.addColorStop(1,'rgba(70,82,48,.16)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,view.w,view.h);
  drawFollowLabels();
}
/* ================= temple scene rendering ================= */
var tScale=30;
function drawMonk(m){
  /* seated monk seen from behind, as in the Sansa courtyard: pale
     robe with soft gradient shading, a sash knot at the back, bald
     head with a warm radial highlight; the breathing scale is the
     only motion. Palette ported from the demo's PAL. */
  ctx.save();ctx.translate(m.x,m.z);
  var shm=makeShadowSpriteP();
  ctx.globalAlpha=.7;ctx.drawImage(shm,-1.25,.35,2.5,.95);ctx.globalAlpha=1;
  var br=1+Math.sin(tNow*1.7+m.ph)*.022;
  ctx.save();ctx.translate(0,.88);ctx.scale(br,br);ctx.translate(0,-.88);
  var rg=ctx.createLinearGradient(0,-.55,0,.95);
  rg.addColorStop(0,'#F4F1E6');rg.addColorStop(.6,'#E3DFD0');rg.addColorStop(1,'#C6C1B2');
  ctx.fillStyle=rg;
  ctx.beginPath();
  ctx.moveTo(-1.02,.88);
  ctx.quadraticCurveTo(-1.08,.1,-.52,-.42);
  ctx.quadraticCurveTo(0,-.58,.52,-.42);
  ctx.quadraticCurveTo(1.08,.1,1.02,.88);
  ctx.quadraticCurveTo(0,1.04,-1.02,.88);
  ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(140,132,116,.4)';ctx.lineWidth=.05;
  ctx.beginPath();ctx.moveTo(0,-.4);ctx.quadraticCurveTo(.05,.2,0,.78);ctx.stroke();
  ctx.fillStyle='#8F8674';ell(0,.32,.3,.13);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.22)';ell(-.52,-.08,.28,.48);ctx.fill();
  ctx.restore();
  var hg2=ctx.createRadialGradient(-.14,-1.22,.06,0,-1.02,.5);
  hg2.addColorStop(0,'#FBE7C8');hg2.addColorStop(.6,'#F7D8B8');hg2.addColorStop(1,'#E3B992');
  ctx.fillStyle=hg2;circ(0,-1.02,.46);ctx.fill();
  ctx.fillStyle='#E3B992';
  ctx.beginPath();ctx.ellipse(-.47,-.98,.09,.14,0,0,TAU);ctx.fill();
  ctx.beginPath();ctx.ellipse(.47,-.98,.09,.14,0,0,TAU);ctx.fill();
  ctx.fillStyle='rgba(200,150,110,.22)';
  ctx.beginPath();ctx.ellipse(0,-.76,.3,.13,0,0,TAU);ctx.fill();
  ctx.restore();
}
function drawMonkWalk(w){
  /* walking monk, same figure language as the seated ones: pale
     robe, sash, bald head; face shown when walking toward the
     viewer, the back of the head when walking away. */
  ctx.save();ctx.translate(w.x,w.z);
  var shw=makeShadowSpriteP();
  ctx.globalAlpha=.7;ctx.drawImage(shw,-1.05,.55,2.1,.8);ctx.globalAlpha=1;
  var bobW=w.moving?Math.abs(Math.sin(w.walkPh))*.07:0;
  var swayW=w.moving?Math.sin(w.walkPh)*.05:Math.sin(tNow*1.3+w.ph)*.015;
  ctx.translate(swayW,-bobW);
  var lp=w.moving?Math.sin(w.walkPh)*.2:0;
  ctx.fillStyle='#6F695D';
  ell(-.26,.92-lp*.35,.17,.09);ctx.fill();
  ell(.26,.92+lp*.35,.17,.09);ctx.fill();
  var rgw=ctx.createLinearGradient(0,-1.15,0,.95);
  rgw.addColorStop(0,'#F4F1E6');rgw.addColorStop(.65,'#E0DACB');rgw.addColorStop(1,'#C6C1B2');
  ctx.fillStyle=rgw;
  ctx.beginPath();
  ctx.moveTo(-.42,-1.12);
  ctx.quadraticCurveTo(-.62,.2,-.78,.92);
  ctx.quadraticCurveTo(0,1.04,.78,.92);
  ctx.quadraticCurveTo(.62,.2,.42,-1.12);
  ctx.quadraticCurveTo(0,-1.24,-.42,-1.12);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#8F8674';ctx.fillRect(-.47,-.52,.94,.17);
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(-.47,-.55,.94,.05);
  var asw=w.moving?Math.sin(w.walkPh)*.12:0;
  ctx.fillStyle='#E3DFD0';
  circ(-.58,-.3+asw,.13);ctx.fill();circ(.58,-.3-asw,.13);ctx.fill();
  ctx.fillStyle='#F7D8B8';
  circ(-.58,-.13+asw,.095);ctx.fill();circ(.58,-.13-asw,.095);ctx.fill();
  var hgw=ctx.createRadialGradient(-.13,-1.86,.05,0,-1.68,.44);
  hgw.addColorStop(0,'#FBE7C8');hgw.addColorStop(.6,'#F7D8B8');hgw.addColorStop(1,'#E3B992');
  ctx.fillStyle=hgw;circ(0,-1.68,.43);ctx.fill();
  ctx.fillStyle='#E3B992';
  ctx.beginPath();ctx.ellipse(-.44,-1.64,.08,.13,0,0,TAU);ctx.fill();
  ctx.beginPath();ctx.ellipse(.44,-1.64,.08,.13,0,0,TAU);ctx.fill();
  if(w.face===1){
    ctx.strokeStyle='rgba(90,70,55,.75)';ctx.lineWidth=.045;ctx.lineCap='round';
    ctx.beginPath();ctx.arc(-.15,-1.7,.07,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
    ctx.beginPath();ctx.arc(.15,-1.7,.07,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
    ctx.beginPath();ctx.arc(0,-1.62,.07,.15*Math.PI,.85*Math.PI);ctx.stroke();
    ctx.fillStyle='rgba(226,148,136,.35)';
    ctx.beginPath();ctx.ellipse(-.26,-1.57,.09,.055,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.ellipse(.26,-1.57,.09,.055,0,0,TAU);ctx.fill();
  }else if(w.face===-1){
    ctx.fillStyle='rgba(200,150,110,.22)';
    ctx.beginPath();ctx.ellipse(0,-1.46,.27,.11,0,0,TAU);ctx.fill();
  }else{
    var sd=w.face===2?1:-1;
    ctx.fillStyle='#3A2F26';circ(sd*.17,-1.7,.045);ctx.fill();
    ctx.fillStyle='rgba(226,148,136,.3)';
    ctx.beginPath();ctx.ellipse(sd*.24,-1.58,.07,.045,0,0,TAU);ctx.fill();
  }
  ctx.restore();
}
function drawTemple(){
  var g=ctx.createLinearGradient(0,0,0,view.h);
  g.addColorStop(0,'#2E2A3E');g.addColorStop(.42,'#54453C');g.addColorStop(.75,'#77614C');g.addColorStop(1,'#8A7263');
  ctx.fillStyle=g;ctx.fillRect(0,0,view.w,view.h);
  for(var st=0;st<42;st++){
    ctx.globalAlpha=.2+.55*pHash2(st,11);
    ctx.fillStyle='rgba(255,246,220,1)';
    ctx.fillRect(pHash2(st,7)*view.w,pHash2(3,st)*view.h*.22,1.6,1.6);
  }
  ctx.globalAlpha=1;
  var mg=ctx.createRadialGradient(view.w*.82,view.h*.1,2,view.w*.82,view.h*.1,view.h*.17);
  mg.addColorStop(0,'rgba(255,240,200,.45)');mg.addColorStop(.3,'rgba(255,240,200,.14)');mg.addColorStop(1,'rgba(255,240,200,0)');
  ctx.fillStyle=mg;ctx.fillRect(0,0,view.w,view.h*.5);
  ctx.fillStyle='#F6EBC8';circ(view.w*.82,view.h*.1,Math.max(9,view.h*.026));ctx.fill();
  tScale=Math.min(view.w/37,view.h/27.5);
  ctx.save();
  ctx.translate(view.w/2,view.h/2+10);ctx.scale(tScale,tScale);ctx.translate(0,1);
  /* dark pine silhouettes framing the courtyard (the ported tree
     sprite, dimmed into the dusk; the hall and ground draw over) */
  ctx.save();
  ctx.filter='brightness(.48) saturate(.7)';
  var sil1=makeTreeSpriteP(4);
  ctx.drawImage(sil1,-24.5,-24.5,13,13*340/300);
  ctx.drawImage(sil1,11.5,-25.5,14.5,14.5*340/300);
  var sil2=makeTreeSpriteP(8);
  ctx.drawImage(sil2,-26.5,-4,11,11*340/300);
  ctx.drawImage(sil2,15.8,-2,10,10*340/300);
  ctx.restore();
  /* courtyard ground */
  ctx.fillStyle='#B7A586';ctx.fillRect(-17,-13.5,34,25.5);
  for(var sx3=-17;sx3<17;sx3+=2.7){
    for(var sz3=-13.5;sz3<12;sz3+=2.7){
      var jt=(pHash2(sx3*.7,sz3*.7)-.5)*14;
      ctx.fillStyle='rgb('+(199+jt|0)+','+(185+jt|0)+','+(158+jt*.8|0)+')';
      ctx.fillRect(sx3+.05,sz3+.05,2.6,2.6);
    }
  }
  ctx.fillStyle='#A08C6C';ctx.fillRect(-17,10.8,34,1.2);
  var eg1=ctx.createLinearGradient(-17,0,-13.5,0);
  eg1.addColorStop(0,'rgba(35,28,38,.4)');eg1.addColorStop(1,'rgba(35,28,38,0)');
  ctx.fillStyle=eg1;ctx.fillRect(-17,-13.5,3.5,25.5);
  var eg2=ctx.createLinearGradient(17,0,13.5,0);
  eg2.addColorStop(0,'rgba(35,28,38,.4)');eg2.addColorStop(1,'rgba(35,28,38,0)');
  ctx.fillStyle=eg2;ctx.fillRect(13.5,-13.5,3.5,25.5);
  var eg3=ctx.createLinearGradient(0,12,0,8.5);
  eg3.addColorStop(0,'rgba(35,28,38,.35)');eg3.addColorStop(1,'rgba(35,28,38,0)');
  ctx.fillStyle=eg3;ctx.fillRect(-17,8.5,34,3.5);
  ctx.strokeStyle='rgba(120,100,75,.35)';ctx.lineWidth=.07;
  for(var gx=-16;gx<17;gx+=2.7){ctx.beginPath();ctx.moveTo(gx,-6);ctx.lineTo(gx,11);ctx.stroke()}
  for(var gz=-4;gz<11;gz+=2.7){ctx.beginPath();ctx.moveTo(-17,gz);ctx.lineTo(17,gz);ctx.stroke()}
  /* warm glow pools from lanterns */
  [[-13.5,-5],[13.5,-5],[-13.5,5.5],[13.5,5.5]].forEach(function(L,li){
    var fl=.36+.07*Math.sin(tNow*6.3+li*1.9)+.03*Math.sin(tNow*13.7+li*3.4);
    var gr=ctx.createRadialGradient(L[0],L[1],0,L[0],L[1],4.6);
    gr.addColorStop(0,'rgba(255,205,110,'+fl.toFixed(3)+')');gr.addColorStop(1,'rgba(255,205,110,0)');
    ctx.fillStyle=gr;circ(L[0],L[1],4.6);ctx.fill();
  });
  /* hall */
  ctx.fillStyle='#9C8F78';ctx.fillRect(-11.6,-6.6,23.2,1); /* platform */
  var hwg2=ctx.createLinearGradient(0,-10.6,0,-6.4);
  hwg2.addColorStop(0,'#6B4E38');hwg2.addColorStop(1,'#473322');
  ctx.fillStyle=hwg2;ctx.fillRect(-11,-10.6,22,4.2); /* back wall */
  [-7.5,-2.5,2.5,7.5].forEach(function(wx){
    var wgl=ctx.createRadialGradient(wx,-8.6,.2,wx,-8.6,2.7);
    wgl.addColorStop(0,'rgba(255,214,130,.38)');wgl.addColorStop(1,'rgba(255,214,130,0)');
    ctx.fillStyle=wgl;circ(wx,-8.6,2.7);ctx.fill();
    var wgr=ctx.createLinearGradient(0,-9.9,0,-7.3);
    wgr.addColorStop(0,'#FFF0BE');wgr.addColorStop(1,'#F0C677');
    ctx.fillStyle=wgr;ctx.fillRect(wx-.9,-9.9,1.8,2.6);
    ctx.strokeStyle='rgba(74,54,38,.65)';ctx.lineWidth=.07;
    ctx.strokeRect(wx-.9,-9.9,1.8,2.6);
    ctx.beginPath();
    ctx.moveTo(wx-.3,-9.9);ctx.lineTo(wx-.3,-7.3);
    ctx.moveTo(wx+.3,-9.9);ctx.lineTo(wx+.3,-7.3);
    ctx.moveTo(wx-.9,-8.6);ctx.lineTo(wx+.9,-8.6);
    ctx.stroke();
  });
  for(var px=-10;px<=10;px+=4){
    var pg2=ctx.createLinearGradient(px-.32,0,px+.32,0);
    pg2.addColorStop(0,'#8E3527');pg2.addColorStop(.5,'#B0402F');pg2.addColorStop(1,'#7E2D22');
    ctx.fillStyle=pg2;ctx.fillRect(px-.32,-10.6,.64,4.2);
    ctx.fillStyle='rgba(60,25,18,.5)';ctx.fillRect(px-.32,-6.78,.64,.38);
  }
  ctx.fillStyle='#3C342A'; /* roof */
  ctx.beginPath();
  ctx.moveTo(-13.4,-10.4);ctx.lineTo(13.4,-10.4);ctx.lineTo(10.6,-13.1);ctx.lineTo(-10.6,-13.1);ctx.closePath();ctx.fill();
  var rfg=ctx.createLinearGradient(0,-13.1,0,-10.4);
  rfg.addColorStop(0,'rgba(96,86,72,.55)');rfg.addColorStop(1,'rgba(30,26,20,.35)');
  ctx.fillStyle=rfg;
  ctx.beginPath();
  ctx.moveTo(-13.4,-10.4);ctx.lineTo(13.4,-10.4);ctx.lineTo(10.6,-13.1);ctx.lineTo(-10.6,-13.1);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,235,200,.08)';ctx.lineWidth=.06;
  for(var tx3=-12;tx3<=12;tx3+=1.5){ctx.beginPath();ctx.moveTo(tx3,-10.45);ctx.lineTo(tx3*.82,-13.05);ctx.stroke()}
  ctx.fillStyle='#54483A';
  ctx.beginPath();ctx.moveTo(-13.4,-10.4);ctx.lineTo(13.4,-10.4);ctx.lineTo(12.2,-11.15);ctx.lineTo(-12.2,-11.15);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#D9A441';ctx.lineWidth=.16;
  ctx.beginPath();ctx.moveTo(-10.6,-13.1);ctx.lineTo(10.6,-13.1);ctx.stroke();
  /* hall plaque */
  ctx.fillStyle='#2E2822';ctx.fillRect(-2.3,-12.35,4.6,1.5);
  ctx.strokeStyle='#D9A441';ctx.lineWidth=.07;ctx.strokeRect(-2.3,-12.35,4.6,1.5);
  ctx.font='700 1.02px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillStyle='#E9D9AE';ctx.fillText('安 和 里',0,-11.28);
  /* stone pagoda (5 tiers) */
  ctx.save();ctx.translate(-8.5,1.8);
  ctx.fillStyle='rgba(60,50,40,.2)';ell(0,.4,2.5,.6);ctx.fill();
  var tw=[3.9,3.15,2.45,1.8,1.2];
  for(var ti=0;ti<5;ti++){
    var tgr=ctx.createLinearGradient(-tw[ti]/2,0,tw[ti]/2,0);
    tgr.addColorStop(0,'#CFC6B4');tgr.addColorStop(.55,'#B0A893');tgr.addColorStop(1,'#8B8271');
    ctx.fillStyle=tgr;
    ctx.fillRect(-tw[ti]/2,-1.1-ti*1.12,tw[ti],1.02);
    ctx.fillStyle='#766D5E';ctx.fillRect(-tw[ti]/2-.28,-1.22-ti*1.12,tw[ti]+.56,.24);
    ctx.fillStyle='rgba(50,42,32,.22)';ctx.fillRect(-tw[ti]/2,-.24-ti*1.12,tw[ti],.16);
  }
  ctx.fillStyle='#8A8172';ctx.beginPath();ctx.moveTo(0,-7.3);ctx.lineTo(-.42,-5.45);ctx.lineTo(.42,-5.45);ctx.closePath();ctx.fill();
  ctx.restore();
  /* wooden fish table */
  ctx.save();ctx.translate(7.75,0);
  ctx.fillStyle='rgba(60,50,40,.2)';ell(0,1.9,2.3,.5);ctx.fill();
  ctx.fillStyle='#7C5C33';ctx.fillRect(-1.9,.4,3.8,1.15);
  ctx.fillStyle='#654A28';ctx.fillRect(-1.7,1.5,.3,.6);ctx.fillRect(1.4,1.5,.3,.6);
  var fp=temple.fishAnim>0?Math.sin(temple.fishAnim*Math.PI):0;
  var fgr=ctx.createRadialGradient(-.5,-.95,.2,0,-.4,1.7);
  fgr.addColorStop(0,'#C08A4E');fgr.addColorStop(.6,'#9A683A');fgr.addColorStop(1,'#744A26');
  ctx.fillStyle=fgr;ell(0,-.4,1.55,1.25);ctx.fill();
  ctx.fillStyle='rgba(230,180,110,.3)';ell(-.35,-.78,.8,.48);ctx.fill();
  ctx.strokeStyle='#5D3D20';ctx.lineWidth=.14;
  ctx.beginPath();ctx.arc(.1,-.55,.62,.3,Math.PI-.3);ctx.stroke();
  ctx.save();ctx.translate(1.15,-1.5);ctx.rotate(-.5-fp*.75);
  ctx.fillStyle='#C9A86A';ctx.fillRect(-.11,0,.22,1.9);
  ctx.fillStyle='#8A5A34';circ(0,0,.26);ctx.fill();
  ctx.restore();
  if(fp>0){
    ctx.strokeStyle='rgba(255,230,170,'+(0.65*fp)+')';ctx.lineWidth=.1;
    circ(0,-.5,1.9+(1-fp)*1.1);ctx.stroke();
  }
  ctx.restore();
  /* bead stand: string of 12 beads, one advances per click */
  ctx.save();ctx.translate(13,3);
  ctx.fillStyle='#7C5C33';ctx.fillRect(-1.15,-1.7,.24,3.6);ctx.fillRect(1.15,-1.7,.24,3.6);
  ctx.fillRect(-1.3,-1.85,2.85,.26);
  for(var bi=0;bi<12;bi++){
    var ba=temple.beadPh+bi*(TAU/12);
    var bx=Math.cos(ba)*1.05,by=Math.sin(ba)*1.3-.1;
    ctx.fillStyle=bi===0?'#C99A44':'#8A5A34';
    circ(bx,by,.27);ctx.fill();
    ctx.fillStyle='rgba(255,240,210,.35)';circ(bx-.08,by-.08,.09);ctx.fill();
  }
  ctx.restore();
  /* stone lanterns */
  [[-13.5,-5],[13.5,-5],[-13.5,5.5],[13.5,5.5]].forEach(function(L){
    ctx.save();ctx.translate(L[0],L[1]);
    ctx.fillStyle='#8A8172';ctx.fillRect(-.28,.1,.56,1.5);
    ctx.fillStyle='#9A917F';ctx.fillRect(-.55,-.75,1.1,.85);
    ctx.fillStyle='#FFD98A';ctx.fillRect(-.34,-.58,.68,.52);
    ctx.fillStyle='#776E5E';ctx.beginPath();ctx.moveTo(-.75,-.75);ctx.lineTo(.75,-.75);ctx.lineTo(0,-1.35);ctx.closePath();ctx.fill();
    ctx.restore();
  });
  /* pines — the ported tree sprite, dimmed for dusk */
  [[-15.8,-9.5,4],[15.8,-9.5,6],[15.8,8.6,2]].forEach(function(T){
    ctx.save();
    ctx.filter='brightness(.78) saturate(.9)';
    var timg2=makeTreeSpriteP(T[2]),tw2=6.2;
    ctx.drawImage(timg2,T[0]-tw2/2,T[1]-tw2*340/300+2.6,tw2,tw2*340/300);
    ctx.restore();
  });
  /* actors */
  var tActors=MONKS.map(function(m){return {z:m.z,f:function(){drawMonk(m)}}});
  WMONKS.forEach(function(w){tActors.push({z:w.z,f:function(){drawMonkWalk(w)}})});
  tActors.push({z:temple.tz,f:function(){
    var kneelA=temple.bowAnim>0?Math.sin((1-temple.bowAnim)*Math.PI):0;
    drawVillager(temple.tx,temple.tz,temple.dir,
      {walk:temple.moving,walkPh:temple.walkPh,sit:temple.sitting,kneel:kneelA>.25,pray:temple.prayAnim>0});
  }});
  tActors.sort(function(a,b){return a.z-b.z});
  tActors.forEach(function(a){a.f()});
  /* sitting breath light */
  if(temple.sitting){
    var bp=(Math.sin(tNow*1.7)+1)/2;
    var gr2=ctx.createRadialGradient(temple.tx,temple.tz-.4,0,temple.tx,temple.tz-.4,2.6+bp*1.2);
    gr2.addColorStop(0,'rgba(255,220,150,'+(0.10+bp*.13)+')');gr2.addColorStop(1,'rgba(255,220,150,0)');
    ctx.fillStyle=gr2;circ(temple.tx,temple.tz-.4,3.8);ctx.fill();
  }
  /* drifting warm dust motes in the courtyard air */
  for(var mi=0;mi<22;mi++){
    var mbx=(pHash2(mi,3)-.5)*30,mbz=-8+pHash2(mi,5)*18;
    var mx2=mbx+Math.sin(tNow*.3+mi)*.6,mz2=mbz+Math.cos(tNow*.22+mi*1.3)*.4;
    ctx.fillStyle='rgba(255,224,160,'+(0.07+0.1*(0.5+0.5*Math.sin(tNow*.8+mi*2))).toFixed(3)+')';
    circ(mx2,mz2,.05+.05*pHash2(mi,17));ctx.fill();
  }
  ctx.restore();
  
}
function txt3(str,x,y,size,color,align,weight){
  ctx.font=(weight||'500')+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';
  ctx.fillStyle=color;ctx.fillText(str,x,y);
}



function setHeading(h){if(!Number.isFinite(h))return;player.heading=h;player.headingTarget=h;yaw=h;yawT=h}
function teleport(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return;if(mode==='temple')exitTemple();viewMode='follow';player.x=x;player.z=z;clearTarget();cam.x=x;cam.z=z;cam.follow=true;updateZone()}
function hitSheep(x,z){let best=null,dist=1.9;for(const sp of sheep){const d=hyp(sp.x-x,sp.z-z);if(d<dist){dist=d;best=sp}}return best}
function resize(width,height,dpr=1){view.w=Math.max(1,width);view.h=Math.max(1,height);view.dpr=Math.max(1,Math.min(2,dpr));cv.width=Math.round(view.w*view.dpr);cv.height=Math.round(view.h*view.dpr)}
function setAnchorY(ratio=.58,pixel=null){engine.anchorRatio=Number.isFinite(ratio)?clamp(ratio,.15,.9):.58;engine.anchorPixel=Number.isFinite(pixel)?clamp(pixel,0,view.h):null}
var hidden=false,disposed=false;
function update(dt){if(disposed||hidden)return;dt=Math.min(.05,Math.max(0,dt||0));tNow+=dt;
 if(mode==='map'){updatePlayer(dt);updateSheep(dt);if(viewMode==='follow'){yaw+=angDiff(yawT,yaw)*(1-Math.exp(-dt/.38));cam.x=player.x;cam.z=player.z}else if(cam.follow){cam.x=lerp(cam.x,player.x,1-Math.pow(.0015,dt));cam.z=lerp(cam.z,player.z,1-Math.pow(.0015,dt))}}
 else{if(!Number.isFinite(temple.tx)||!Number.isFinite(temple.tz)){temple.tx=0;temple.tz=7.2;temple.mtx=null;temple.mtz=null}updateTemple(dt);if(temple.autoBow&&temple.bowAnim<=0)doBow()}
}
function draw(){if(disposed)return;ctx.setTransform(view.dpr,0,0,view.dpr,0,0);ctx.globalAlpha=1;if(mode==='temple')drawTemple();else if(viewMode==='follow')drawFollow();else drawOverview();engine.fusion?.afterFrame?.()}
function hide(){hidden=true;keys={};clearTarget();temple.mtx=null;temple.mtz=null;temple.autoFish=false;temple.autoBow=false;stopAmbience();if(master)master.gain.value=0;try{actx?.suspend?.()?.catch?.(()=>{})}catch{}}
function show(){hidden=false;if(master)master.gain.value=soundOn?.9:0}
function dispose(){if(disposed)return;hide();disposed=true;for(const n of audioNodes){try{n.stop()}catch{}}audioNodes=[];try{actx?.close?.()?.catch?.(()=>{})}catch{}PSPR={};penBake=null;tileCache={};tileOrder=[];FLORA_CACHE?.clear?.()}
Object.assign(engine,{SPAWN,GATE,TP_PEN,TP_TEMPLE,resize,update,draw,hide,show,dispose,setHeading,setAnchorY,teleport,hitSheep,worldToScreen,screenToWorld,seedToPen,makeSheep,pushRect,pushSeg,pushCircle,pushLake,pointInRect,inPen,distToRoad,roadById,moveToward,movePlayerBy,angDiff,nearC,txt,rrectScreen,rrect,anchorX,anchorY,drawHutB,drawHallB,drawSignB,drawMonk,drawMonkWalk,makeTreeSpriteP,makeBushSpriteP,makeFlowerSpriteP,makeShadowSpriteP,woodFish,beadClick,chime});
Object.defineProperty(engine,'drawSheepSprite',{enumerable:true,get(){return drawSheepSprite},set(value){drawSheepSprite=value}});
Object.defineProperty(engine,'bakePenGround',{enumerable:true,get(){return bakePenGround},set(value){bakePenGround=value}});
Object.defineProperty(engine,'drawRoads',{enumerable:true,get(){return drawRoads},set(value){drawRoads=value}});
Object.defineProperty(engine,'MAP',{enumerable:true,get(){return MAP},set(value){MAP=value}});
Object.defineProperty(engine,'PEN',{enumerable:true,get(){return PEN},set(value){PEN=value}});
Object.defineProperty(engine,'HOUSE',{enumerable:true,get(){return HOUSE},set(value){HOUSE=value}});
Object.defineProperty(engine,'TERR',{enumerable:true,get(){return TERR},set(value){TERR=value}});
Object.defineProperty(engine,'LAKE',{enumerable:true,get(){return LAKE},set(value){LAKE=value}});
Object.defineProperty(engine,'HALL_R',{enumerable:true,get(){return HALL_R},set(value){HALL_R=value}});
Object.defineProperty(engine,'BELL_R',{enumerable:true,get(){return BELL_R},set(value){BELL_R=value}});
Object.defineProperty(engine,'SHED_R',{enumerable:true,get(){return SHED_R},set(value){SHED_R=value}});
Object.defineProperty(engine,'PAGODA',{enumerable:true,get(){return PAGODA},set(value){PAGODA=value}});
Object.defineProperty(engine,'TROUGH_W',{enumerable:true,get(){return TROUGH_W},set(value){TROUGH_W=value}});
Object.defineProperty(engine,'TROUGH_F',{enumerable:true,get(){return TROUGH_F},set(value){TROUGH_F=value}});
Object.defineProperty(engine,'HAY',{enumerable:true,get(){return HAY},set(value){HAY=value}});
Object.defineProperty(engine,'FENCES',{enumerable:true,get(){return FENCES},set(value){FENCES=value}});
Object.defineProperty(engine,'TCOLL',{enumerable:true,get(){return TCOLL},set(value){TCOLL=value}});
Object.defineProperty(engine,'THALL',{enumerable:true,get(){return THALL},set(value){THALL=value}});
Object.defineProperty(engine,'TFISH',{enumerable:true,get(){return TFISH},set(value){TFISH=value}});
Object.defineProperty(engine,'TBEAD',{enumerable:true,get(){return TBEAD},set(value){TBEAD=value}});
Object.defineProperty(engine,'COLORS',{enumerable:true,get(){return COLORS},set(value){COLORS=value}});
Object.defineProperty(engine,'HATS',{enumerable:true,get(){return HATS},set(value){HATS=value}});
Object.defineProperty(engine,'MOODS',{enumerable:true,get(){return MOODS},set(value){MOODS=value}});
Object.defineProperty(engine,'STORIES',{enumerable:true,get(){return STORIES},set(value){STORIES=value}});
Object.defineProperty(engine,'SHEEP_SEED',{enumerable:true,get(){return SHEEP_SEED},set(value){SHEEP_SEED=value}});
Object.defineProperty(engine,'MONKS',{enumerable:true,get(){return MONKS},set(value){MONKS=value}});
Object.defineProperty(engine,'WMONKS',{enumerable:true,get(){return WMONKS},set(value){WMONKS=value}});
Object.defineProperty(engine,'cv',{enumerable:true,get(){return cv},set(value){cv=value}});
Object.defineProperty(engine,'ctx',{enumerable:true,get(){return ctx},set(value){ctx=value}});
Object.defineProperty(engine,'view',{enumerable:true,get(){return view},set(value){view=value}});
Object.defineProperty(engine,'mode',{enumerable:true,get(){return mode},set(value){mode=value}});
Object.defineProperty(engine,'cam',{enumerable:true,get(){return cam},set(value){cam=value}});
Object.defineProperty(engine,'viewMode',{enumerable:true,get(){return viewMode},set(value){viewMode=value}});
Object.defineProperty(engine,'fov',{enumerable:true,get(){return fov},set(value){fov=value}});
Object.defineProperty(engine,'yaw',{enumerable:true,get(){return yaw},set(value){yaw=value}});
Object.defineProperty(engine,'yawT',{enumerable:true,get(){return yawT},set(value){yawT=value}});
Object.defineProperty(engine,'player',{enumerable:true,get(){return player},set(value){player=value}});
Object.defineProperty(engine,'keys',{enumerable:true,get(){return keys},set(value){keys=value}});
Object.defineProperty(engine,'zoneName',{enumerable:true,get(){return zoneName},set(value){zoneName=value}});
Object.defineProperty(engine,'selected',{enumerable:true,get(){return selected},set(value){selected=value}});
Object.defineProperty(engine,'dragSheep',{enumerable:true,get(){return dragSheep},set(value){dragSheep=value}});
Object.defineProperty(engine,'tNow',{enumerable:true,get(){return tNow},set(value){tNow=value}});
Object.defineProperty(engine,'temple',{enumerable:true,get(){return temple},set(value){temple=value}});
Object.defineProperty(engine,'sheep',{enumerable:true,get(){return sheep},set(value){sheep=value}});
Object.defineProperty(engine,'curScale',{enumerable:true,get(){return curScale},set(value){curScale=value}});
Object.defineProperty(engine,'tScale',{enumerable:true,get(){return tScale},set(value){tScale=value}});
Object.defineProperty(engine,'actx',{enumerable:true,get(){return actx},set(value){actx=value}});
Object.defineProperty(engine,'master',{enumerable:true,get(){return master},set(value){master=value}});
Object.defineProperty(engine,'soundOn',{enumerable:true,get(){return soundOn},set(value){soundOn=value}});
Object.defineProperty(engine,'setMoveTarget',{enumerable:true,get(){return setMoveTarget},set(value){setMoveTarget=value}});
Object.defineProperty(engine,'clearTarget',{enumerable:true,get(){return clearTarget},set(value){clearTarget=value}});
Object.defineProperty(engine,'collideMap',{enumerable:true,get(){return collideMap},set(value){collideMap=value}});
Object.defineProperty(engine,'collideTemple',{enumerable:true,get(){return collideTemple},set(value){collideTemple=value}});
Object.defineProperty(engine,'updatePlayer',{enumerable:true,get(){return updatePlayer},set(value){updatePlayer=value}});
Object.defineProperty(engine,'updateSheep',{enumerable:true,get(){return updateSheep},set(value){updateSheep=value}});
Object.defineProperty(engine,'updateTemple',{enumerable:true,get(){return updateTemple},set(value){updateTemple=value}});
Object.defineProperty(engine,'updateZone',{enumerable:true,get(){return updateZone},set(value){updateZone=value}});
Object.defineProperty(engine,'drawVillager',{enumerable:true,get(){return drawVillager},set(value){drawVillager=value}});
Object.defineProperty(engine,'makeSheepSpriteP',{enumerable:true,get(){return makeSheepSpriteP},set(value){makeSheepSpriteP=value}});
Object.defineProperty(engine,'drawTemple',{enumerable:true,get(){return drawTemple},set(value){drawTemple=value}});
Object.defineProperty(engine,'drawFollow',{enumerable:true,get(){return drawFollow},set(value){drawFollow=value}});
Object.defineProperty(engine,'drawOverview',{enumerable:true,get(){return drawOverview},set(value){drawOverview=value}});
Object.defineProperty(engine,'enterTemple',{enumerable:true,get(){return enterTemple},set(value){enterTemple=value}});
Object.defineProperty(engine,'exitTemple',{enumerable:true,get(){return exitTemple},set(value){exitTemple=value}});
Object.defineProperty(engine,'syncTempleUI',{enumerable:true,get(){return syncTempleUI},set(value){syncTempleUI=value}});
Object.defineProperty(engine,'doPray',{enumerable:true,get(){return doPray},set(value){doPray=value}});
Object.defineProperty(engine,'doBow',{enumerable:true,get(){return doBow},set(value){doBow=value}});
Object.defineProperty(engine,'doFish',{enumerable:true,get(){return doFish},set(value){doFish=value}});
Object.defineProperty(engine,'doBeads',{enumerable:true,get(){return doBeads},set(value){doBeads=value}});
Object.defineProperty(engine,'doSit',{enumerable:true,get(){return doSit},set(value){doSit=value}});
Object.defineProperty(engine,'initAudio',{enumerable:true,get(){return initAudio},set(value){initAudio=value}});
Object.defineProperty(engine,'startAmbience',{enumerable:true,get(){return startAmbience},set(value){startAmbience=value}});
Object.defineProperty(engine,'stopAmbience',{enumerable:true,get(){return stopAmbience},set(value){stopAmbience=value}});
engine.getScenerySummary=()=>({trees:SC.trees.length,flora:SC.flora.length,rocks:SC.rocks.length,flowers:SC.flowers.length,tiles:tileOrder.length});
resize(options.width||390,options.height||844,options.dpr||1);updateZone();return engine;
}
