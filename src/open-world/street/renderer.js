import { createClaudeGeometry } from './vendor-claude.js';
import {createStreetLandscape} from './landscape.js';
import {createCozyBuildings, styleForOwnedHouse} from './cozy-buildings.js';
import {createCozyPlanting} from './cozy-planting.js';
import {createCozyLandmarks} from './cozy-landmarks.js';
import { streetHousesForHome, HOUSE_FOOTPRINT, getRoadWidth, routeSample, routeLength } from './assembly-data.js';

// Host assembly only: Muse coordinates and Claude's delivered, unscaled geometry.
export function createStreetRenderer({ canvas, map, getState, onSelectSpot, onMove, onNotice, getBillboards = () => [],
  extraPath, landmark, getLandmarkFootprint, getPlayerBillboard, createCanvas,
  eventWindow = typeof window === 'undefined' ? null : window,
  eventDocument = typeof document === 'undefined' ? null : document,
  interactive = true, mobile = false } = {}) {
  const ctx = canvas.getContext('2d');
  const geometry = createClaudeGeometry();
  const cozy = typeof createCanvas === 'function';
  const landscape = cozy ? createStreetLandscape({map,getRoadWidth,extraPath,mobile}) : null;
  const houseArt = cozy ? createCozyBuildings({geometry}) : null;
  const plants = cozy ? createCozyPlanting({map,createCanvas}) : null;
  const landmarks = cozy ? createCozyLandmarks({geometry,map,houseArt}) : null;
  const defaultPitch = cozy ? .40 : .57;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cross = (a, b) => ({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
  const normal = a => { const n=Math.hypot(a.x,a.y,a.z)||1; return {x:a.x/n,y:a.y/n,z:a.z/n}; };
  const initial = getState().player || {x:-539,z:76,heading:0};
  const player = {x:initial.x,z:initial.z,heading:initial.heading || 0};
  let width=1,height=1,dpr=1,yaw=.55,pitch=defaultPitch,dist=27,time='noon',disposed=false;
  let triangles=[],meshGroups=[],actors=[],playerActor=null,projection=null,placement=false,dragged=false;
  let center={x:NaN,z:NaN},lastSave=0,lastElapsed=0,frameCount=0,frameTime=0,fps=0;
  let input={x:0,z:0},dirty=true,sceneState=[],lastNotice=0,wasMoving=false;
  const meshCellSize=mobile ? 54 : 36;
  let fogColors=new WeakMap();
  const keys=new Set(),pointers=new Map(),listeners=[];
  let gesture=null, playerSpeed=0;
  // Reserve the loaded player's position for this session, not a moving hole.
  const savedPlayer={x:player.x,z:player.z};
  let streetHouses=streetHousesForHome(map,getState().home,savedPlayer);
  const avenue=map.roads.find(r=>r.id==='ruili-avenue');
  const walkingRoute=[[-503,72.6],[-400,50],[-345,42.96]];
  const walkingLength=routeLength(walkingRoute);
  const stats={housesCount:streetHouses.length,npcCount:6,fps:0,triangles:0,animals:0};
  const hasPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);

  function listen(target,name,fn,options) {
    if(!target?.addEventListener)return;
    target.addEventListener(name,fn,options);listeners.push(()=>target.removeEventListener?.(name,fn,options));
  }
  function distanceToLine(x,z,points) {
    let best=Infinity;
    for(let i=0;i<points.length-1;i++){
      const [ax,az]=points[i],[bx,bz]=points[i+1],dx=bx-ax,dz=bz-az;
      const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
      best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz));
    }
    return best;
  }
  function inPolygon(x,z,points) {
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  }
  function isWater(x,z,pad=.34) {
    if((map.waterBodies||[]).some(w=>Math.pow((x-w.cx)/(w.rx+pad),2)+Math.pow((z-w.cz)/(w.rz+pad),2)<1))return true;
    return map.rivers.some(r=>distanceToLine(x,z,r.points)<r.width/2+pad);
  }
  function inHouse(x,z,h,pad=.36) {
    const C=Math.cos(h.ry || 0),S=Math.sin(h.ry || 0),dx=x-h.x,dz=z-h.z;
    const lx=dx*C-dz*S,lz=dx*S+dz*C;
    return Math.abs(lx)<(h.width||5)/2+pad && Math.abs(lz)<(h.depth||4)/2+pad;
  }
  function canWalk(x,z) {
    const b=map.bounds;
    if(x<b.minX+.5||x>b.maxX-.5||z<b.minZ+.5||z>b.maxZ-.5||isWater(x,z))return false;
    const landmarkHouse=getLandmarkFootprint?.();
    if((landmarkHouse&&inHouse(x,z,landmarkHouse))||streetHouses.some(h=>inHouse(x,z,h)))return false;
    const home=getState().home;
    const fp=HOUSE_FOOTPRINT[home?.bamboo?'twostorey':'cottage'];
    return !(home?.hut && inHouse(x,z,{x:home.x,z:home.z-3,ry:0,width:fp.w,depth:fp.d}));
  }
  function clippedSegment(a,b,minX,minZ,maxX,maxZ) {
    const dx=b[0]-a[0],dz=b[1]-a[1]; let t0=0,t1=1;
    for(const [p,q] of [[-dx,a[0]-minX],[dx,maxX-a[0]],[-dz,a[1]-minZ],[dz,maxZ-a[1]]]){
      if(Math.abs(p)<1e-9){if(q<0)return null;continue;}
      const t=q/p;
      if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);
      if(t0>t1)return null;
    }
    return [[a[0]+dx*t0,a[1]+dz*t0],[a[0]+dx*t1,a[1]+dz*t1]];
  }
  function markLayer(from,layer) {
    const list=geometry.triangles;
    for(let i=from;i<list.length;i++)list[i].hostLayer=layer;
  }
  function clipBuildingGround(T) {
    // Crop the host's visible foundation at ground level without editing source modules.
    const input=[{x:T.ax,y:T.ay,z:T.az},{x:T.bx,y:T.by,z:T.bz},{x:T.cx,y:T.cy,z:T.cz}],out=[];
    for(let i=0;i<input.length;i++){
      const a=input[i],b=input[(i+1)%input.length],insideA=a.y>=-1e-7,insideB=b.y>=-1e-7;
      if(insideA)out.push(a);
      if(insideA!==insideB){const t=-a.y/(b.y-a.y);out.push({x:a.x+(b.x-a.x)*t,y:0,z:a.z+(b.z-a.z)*t});}
    }
    if(out.length<3)return [];
    const result=[];
    for(let i=1;i<out.length-1;i++){
      const a=out[0],b=out[i],c=out[i+1];
      result.push({...T,ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,cx:c.x,cy:c.y,cz:c.z,
        X:(a.x+b.x+c.x)/3,Y:(a.y+b.y+c.y)/3,Z:(a.z+b.z+c.z)/3});
    }
    return result;
  }
  function surface(points,lineWidth,y,color,layer=2) {
    const from=geometry.triangles.length;
    const r=155,minX=center.x-r,minZ=center.z-r,maxX=center.x+r,maxZ=center.z+r;
    for(let i=0;i<points.length-1;i++){
      const clipped=clippedSegment(points[i],points[i+1],minX,minZ,maxX,maxZ);
      if(!clipped)continue;
      const [a,b]=clipped,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
      const nx=-dz/len*lineWidth/2,nz=dx/len*lineWidth/2;
      const count=Math.ceil(len/5);
      for(let j=0;j<count;j++){
        const t0=j/count,t1=(j+1)/count;
        const x0=a[0]+dx*t0,z0=a[1]+dz*t0,x1=a[0]+dx*t1,z1=a[1]+dz*t1;
        geometry.quad({x:x0+nx,y,z:z0+nz},{x:x1+nx,y,z:z1+nz},
          {x:x1-nx,y,z:z1-nz},{x:x0-nx,y,z:z0-nz},color,{x:x0,y:-2,z:z0},1,1);
      }
    }
    markLayer(from,layer);
  }
  function foundationAO(h){
    // Thin transparent rings follow the real footprint. No large ground-tile
    // darkening or subdivision: both make this Canvas renderer expensive.
    const C=Math.cos(h.ry),S=Math.sin(h.ry);
    const corner=(x,z)=>({x:h.x+x*C+z*S,y:.005,z:h.z-x*S+z*C});
    const ring=pad=>[corner(-h.width/2-pad,-h.depth/2-pad),corner(h.width/2+pad,-h.depth/2-pad),
      corner(h.width/2+pad,h.depth/2+pad),corner(-h.width/2-pad,h.depth/2+pad)];
    const bands=cozy?2:6;
    for(let i=0;i<bands;i++){
      const outer=ring((i+1)*3.2/bands),inner=ring(i*3.2/bands),from=geometry.triangles.length;
      for(let j=0;j<4;j++)geometry.quad(inner[j],inner[(j+1)%4],outer[(j+1)%4],outer[j],[.40,.45,.38],{x:h.x,y:-2,z:h.z},1,1);
      for(let j=from;j<geometry.triangles.length;j++){
        geometry.triangles[j].hostLayer=.5;
        geometry.triangles[j].hostAlpha=(cozy?.22:.46)*(1-(i+.5)/bands);
      }
    }
  }
  function setCozyScene(nearHouses, home) {
    const homestead = getLandmarkFootprint?.();
    landscape.rebuild(center);
    plants.rebuild({center,houses:nearHouses,home,extraPath,landmarkFootprint:homestead});
    for (const house of nearHouses) {
      const options = house.owned ? {styleId:styleForOwnedHouse(home),tier:home.bamboo?1:0} : {};
      houseArt.draw(house,{...options,time,detail:(mobile && house.owned) || Math.hypot(house.x-center.x-meshCellSize/2,house.z-center.z-meshCellSize/2)<(mobile?28:33)});
    }
    if (homestead && Math.hypot(homestead.x-center.x,homestead.z-center.z)<180) {
      foundationAO({...homestead,ry:0});
      houseArt.draw(homestead,{styleId:homestead.styleId,tier:1,time});
    }
    landmarks.draw(center,time);
  }
  function rebuild() {
    dirty=false;geometry.clear();actors=[];geometry.setTime(time);
    streetHouses=streetHousesForHome(map,getState().home,savedPlayer);
    stats.housesCount=streetHouses.length;
    center={x:Math.floor(player.x/meshCellSize)*meshCellSize,z:Math.floor(player.z/meshCellSize)*meshCellSize};
    const nearHouses=streetHouses.filter(h=>Math.hypot(h.x-center.x,h.z-center.z)<190);
    const home=getState().home;
    if(home?.hut){const kind=home.bamboo?'twostorey':'cottage',fp=HOUSE_FOOTPRINT[kind];nearHouses.push({x:home.x,z:home.z-3,ry:0,width:fp.w,depth:fp.d,kind,seed:7201,owned:true});}
    const P=geometry.palette,SE=geometry.season;
    if (cozy) {
      setCozyScene(nearHouses,home);
      for (const house of nearHouses) foundationAO(house);
    } else {
      const R=geometry.rng(20261117),step=6,r=156;
      const gA=geometry.hexc(SE.g[0]),gB=geometry.hexc(SE.g[1]);
      const zones=(map.terrainZones||[]).filter(z=>z.type!=='坝子平原');
      for(let x=center.x-r;x<center.x+r;x+=step)for(let z=center.z-r;z<center.z+r;z+=step){
        let color=geometry.mix(gA,gB,R()*.65);
        const zone=zones.find(zone=>zone.points&&inPolygon(x+3,z+3,zone.points));
        if(zone)color=geometry.mix(color,geometry.hexc(zone.type.includes('山')?'#8fae91':'#78a779'),.32);
        geometry.quad({x,y:0,z},{x:x+step,y:0,z},{x:x+step,y:0,z:z+step},{x,y:0,z:z+step},color,{x,y:-2,z},1,1);
      }
      markLayer(0,0);
      for(const h of nearHouses)foundationAO(h);
      for(const river of map.rivers)surface(river.points,river.width,.018,P.water,1);
      for(const lake of map.waterBodies||[]){
        if(Math.hypot(lake.cx-center.x,lake.cz-center.z)>r+Math.max(lake.rx,lake.rz))continue;
        const from=geometry.triangles.length;
        for(let i=0;i<64;i++){
          const a=i/64*TAU,b=(i+1)/64*TAU;
          geometry.tri({x:lake.cx,y:.023,z:lake.cz},{x:lake.cx+Math.cos(a)*lake.rx,y:.023,z:lake.cz+Math.sin(a)*lake.rz},
            {x:lake.cx+Math.cos(b)*lake.rx,y:.023,z:lake.cz+Math.sin(b)*lake.rz},P.water,{x:lake.cx,y:-2,z:lake.cz},1,1);
        }
        markLayer(from,1);
      }
      for(const road of map.roads)surface(road.points,getRoadWidth(road),.04,P.path);
      if(extraPath)surface(extraPath,1.65,.045,P.path);
      // Trees use Claude's delivered tree module, placed deterministically on Muse land.
      for(let x=Math.floor((center.x-r)/15)*15;x<center.x+r;x+=15)for(let z=Math.floor((center.z-r)/15)*15;z<center.z+r;z+=15){
        const seed=Math.imul(Math.round(x),73856093)^Math.imul(Math.round(z),19349663);
        const rand=geometry.rng(seed),px=x+rand()*10,pz=z+rand()*10;
        if(rand()>.25||isWater(px,pz,2)||map.roads.some(road=>distanceToLine(px,pz,road.points)<getRoadWidth(road)/2+3))continue;
        if(streetHouses.some(h=>inHouse(px,pz,h,2)))continue;
        const h=getState().home;if(h&&Math.hypot(px-h.x,pz-h.z)<15)continue;
        const protectedArea=(map.elements||[]).some(e=>e.bounds&&px>e.bounds.minX-2&&px<e.bounds.maxX+2&&pz>e.bounds.minZ-2&&pz<e.bounds.maxZ+2);
        if(protectedArea)continue;
        geometry.tree(seed,px,pz,.85+rand()*.55);
      }
      for(const h of streetHouses){
        if(Math.hypot(h.x-center.x,h.z-center.z)<r+20)geometry.house(h.kind,h.seed||1,h.x,h.z,h.ry);
      }
      if(home?.hut)geometry.house(home.bamboo?'twostorey':'cottage',7201,home.x,home.z-3,0);
    }
    if(home?.field){
      // Four copies of the delivered garden's low bed geometry, matching HOME.BEDS.
      for(let i=0;i<4;i++){
        const x=home.x-4.5+(i%2)*3.2,z=home.z+2.6+Math.floor(i/2)*1.6;
        geometry.box(x,.20,z,2.5,.34,.58,0,cozy?geometry.hexc(home.crop?'#956d4c':'#ae8c65'):geometry.mix(P.g2,P.wood,home.crop?.2:.48));
      }
    }
    for(let i=0;i<6;i++){
      const actor=cozy&&getPlayerBillboard ? {index:i} : geometry.person(800+i,['villager','traveler','merchant','child','villager','shepherd'][i],i);
      actor.pathPhase=i*walkingLength/6;actor.pathSpeed=.7+(i%3)*.12;actors.push(actor);
    }
    playerActor=getPlayerBillboard ? null : geometry.person(9128,'traveler',1);
    triangles=cozy?geometry.triangles:geometry.triangles.flatMap(T=>T.hostLayer===undefined&&!T.ac?clipBuildingGround(T):[T]);

    if (mobile && cozy) {
      meshGroups=groupStaticMesh(triangles);
      fogColors=new WeakMap();
    }
    sceneState=sceneDetails(home);
    stats.animals=home?.animals||0;stats.triangles=triangles.length;
  }
  function sceneDetails(home) {
    return [home?.x,home?.z,home?.hut,home?.bamboo,home?.field,home?.crop,home?.plantedAt,home?.readyAt];
  }
  function groupStaticMesh(faces) {
    // Bound each cell by actual vertices to keep long fences and roofs visible.
    const cells=new Map(), dynamic={faces:[],dynamic:true};
    for(const face of faces) {
      if(face.ac){dynamic.faces.push(face);continue;}
      const key=Math.floor(face.X/16)+','+Math.floor(face.Z/16);
      let cell=cells.get(key);
      if(!cell){
        cell={faces:[],minX:Infinity,minY:Infinity,minZ:Infinity,maxX:-Infinity,maxY:-Infinity,maxZ:-Infinity};
        cells.set(key,cell);
      }
      cell.faces.push(face);
      cell.minX=Math.min(cell.minX,face.ax,face.bx,face.cx);
      cell.minY=Math.min(cell.minY,face.ay,face.by,face.cy);
      cell.minZ=Math.min(cell.minZ,face.az,face.bz,face.cz);
      cell.maxX=Math.max(cell.maxX,face.ax,face.bx,face.cx);
      cell.maxY=Math.max(cell.maxY,face.ay,face.by,face.cy);
      cell.maxZ=Math.max(cell.maxZ,face.az,face.bz,face.cz);
    }
    const groups=[];
    for(const cell of cells.values()) {
      const x=(cell.minX+cell.maxX)/2,y=(cell.minY+cell.maxY)/2,z=(cell.minZ+cell.maxZ)/2;
      groups.push({x,y,z,radius:Math.hypot(cell.maxX-x,cell.maxY-y,cell.maxZ-z),faces:cell.faces});
    }
    if(dynamic.faces.length)groups.push(dynamic);
    return groups;
  }
  function visibleTriangles(view) {
    const horizontal=view.width/2/view.focal, vertical=view.height/2/view.focal;
    const horizontalMargin=Math.hypot(1,horizontal),verticalMargin=Math.hypot(1,vertical);
    const faces=[];
    for(const group of meshGroups) {
      if(!group.dynamic) {
        const x=group.x-view.cam.x,y=group.y-view.cam.y,z=group.z-view.cam.z;
        const depth=x*view.fwd.x+y*view.fwd.y+z*view.fwd.z;
        const radius=group.radius;
        if(depth+radius<.4||depth-radius>150)continue;
        const offsetX=x*view.right.x+y*view.right.y+z*view.right.z;
        const offsetY=x*view.upv.x+y*view.upv.y+z*view.upv.z;
        if(Math.abs(offsetX)>depth*horizontal+radius*horizontalMargin||
           Math.abs(offsetY)>depth*vertical+radius*verticalMargin)continue;
      }
      faces.push(...group.faces);
    }
    return faces;
  }
  function pose(actor,x,z,heading,elapsed,speed=0,phase=0) {
    actor.x=x;actor.z=z;actor.y=.02;
    actor.ry=heading;actor.ryC=Math.cos(heading);actor.ryS=Math.sin(heading);
    const lp=elapsed*6.2*Math.max(.7,speed)+phase,amp=speed>.01?.44:0;
    for(let i=0;i<2;i++){
      const angle=Math.sin(lp)*amp*(i===0?1:-1);
      actor.b[i].co=Math.cos(angle);actor.b[i].si=Math.sin(angle);
    }
    actor.b[2].co=1;actor.b[2].si=0;
    if(speed>.01)actor.y+=Math.abs(Math.sin(lp))*.02;
  }
  function update(dt,elapsed) {
    if(disposed)return;
    const frameDt=lastElapsed>0?Math.max(0,elapsed-lastElapsed):dt;
    lastElapsed=elapsed;dt=clamp(dt,0,.05);
    let x=input.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
    let z=input.z+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
    const length=Math.hypot(x,z);let speed=0;
    if(length>.05){
      x/=Math.max(1,length);z/=Math.max(1,length);
      const dx=(x*Math.cos(yaw)-z*Math.sin(yaw))*3.3*dt,dz=(-x*Math.sin(yaw)-z*Math.cos(yaw))*3.3*dt;
      const oldX=player.x,oldZ=player.z;
      if(canWalk(player.x+dx,player.z))player.x+=dx;
      if(canWalk(player.x,player.z+dz))player.z+=dz;
      speed=dt>0?Math.hypot(player.x-oldX,player.z-oldZ)/dt:0;
      if(speed>.01)player.heading=Math.atan2(player.x-oldX,player.z-oldZ);
      else if(elapsed-lastNotice>4){onNotice?.('前面是水面或建筑，请沿空地行走。');lastNotice=elapsed;}
      if(speed>.01&&elapsed-lastSave>=8){onMove?.({x:player.x,z:player.z},player.heading);lastSave=elapsed;}
    }
    if(wasMoving&&length<=.05){onMove?.({x:player.x,z:player.z},player.heading);lastSave=elapsed;}
    wasMoving=length>.05;
    const h=getState().home;
    if(!dirty && sceneDetails(h).some((value,index)=>value!==sceneState[index]))dirty=true;
    const rebuildMargin=mobile ? meshCellSize+8 : meshCellSize;
    if(Math.abs(player.x-center.x)>rebuildMargin||Math.abs(player.z-center.z)>rebuildMargin)dirty=true;
    if(dirty)rebuild();
    playerSpeed=speed;
    if(playerActor)pose(playerActor,player.x,player.z,player.heading,elapsed,speed);
    for(const actor of actors){
      const q=(actor.pathPhase+elapsed*actor.pathSpeed)%(walkingLength*2),dir=q<=walkingLength?1:-1;
      const p=routeSample(walkingRoute,q<=walkingLength?q:walkingLength*2-q);
      const norm=Math.hypot(p.dx,p.dz)||1,side=actors.indexOf(actor)%2?-.9:.9;
      const x=p.x-p.dz/norm*side,z=p.z+p.dx/norm*side,heading=Math.atan2(p.dx*dir,p.dz*dir);
      if (cozy&&getPlayerBillboard) Object.assign(actor,{x,z,heading});
      else pose(actor,x,z,heading,elapsed,actor.pathSpeed,actor.pathPhase);
    }
    stats.animals=h?.animals||0;
    frameCount++;frameTime+=frameDt;if(frameTime>.7){fps=Math.round(frameCount/frameTime);frameCount=0;frameTime=0;stats.fps=fps;}
  }
  function camera() {
    const tgt={x:player.x,y:1.1,z:player.z};
    const cam={x:tgt.x+Math.sin(yaw)*Math.cos(pitch)*dist,y:tgt.y+Math.sin(pitch)*dist,z:tgt.z+Math.cos(yaw)*Math.cos(pitch)*dist};
    const fwd=normal({x:tgt.x-cam.x,y:tgt.y-cam.y,z:tgt.z-cam.z});
    const right=normal(cross(fwd,{x:0,y:1,z:0})),upv=cross(right,fwd),focal=Math.min(width*1.15,height*.95);
    return {cam,fwd,right,upv,focal,width,height,yaw,pitch};
  }
  function projectCoordinates(x,y,z,view) {
    const dx=x-view.cam.x,dy=y-view.cam.y,dz=z-view.cam.z;
    const depth=dx*view.fwd.x+dy*view.fwd.y+dz*view.fwd.z;
    if(depth<.4)return null;
    const scale=view.focal/depth;
    return {
      x:width/2+scale*(dx*view.right.x+dy*view.right.y+dz*view.right.z),
      y:height/2-scale*(dx*view.upv.x+dy*view.upv.y+dz*view.upv.z),
      depth,scale,
    };
  }
  function projectWith(p,view) { return projectCoordinates(p.x,p.y,p.z,view); }
  function projectPoint(x,y,z) { return projectWith(typeof x==='object'?x:{x,y,z},projection||camera()); }
  function render(elapsed) {
    if(disposed)return;
    projection=camera();const v=projection,TH=geometry.theme,fog=geometry.hexc(TH.fog);
    if (landscape) landscape.draw(ctx,v,time,elapsed);
    else {
      const sky=ctx.createLinearGradient(0,0,0,height);
      sky.addColorStop(0,TH.sky[0]);sky.addColorStop(.55,TH.sky[1]);sky.addColorStop(1,TH.sky[2]);
      ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    }
    const visible=[],a=[0,0,0],b=[0,0,0],c=[0,0,0];
    const fogColor=cozy?[.75,.80,.68]:fog;
    const fogStrength=cozy?.0049:.007+(time==='night'?.003:0)+(TH.fogX||0)*.011;
    const localFogColors=new Map();
    const faceCandidates=mobile&&cozy ? visibleTriangles(v) : triangles;
    for(const T of faceCandidates){
      if(cozy && (Math.abs(T.X-player.x)>125||Math.abs(T.Z-player.z)>125))continue;
      let pa,pb,pc;
      if(T.ac){
        const bone=T.ac.b[T.bo];
        geometry.toWorld(T.ax,T.ay,T.az,T.ac,bone,a);geometry.toWorld(T.bx,T.by,T.bz,T.ac,bone,b);geometry.toWorld(T.cx,T.cy,T.cz,T.ac,bone,c);
        pa=projectCoordinates(a[0],a[1],a[2],v);
        pb=projectCoordinates(b[0],b[1],b[2],v);
        pc=projectCoordinates(c[0],c[1],c[2],v);
      }else{
        if(!T.dbl&&T.nx*(v.cam.x-T.X)+T.ny*(v.cam.y-T.Y)+T.nz*(v.cam.z-T.Z)<=0)continue;
        pa=projectCoordinates(T.ax,T.ay,T.az,v);
        pb=projectCoordinates(T.bx,T.by,T.bz,v);
        pc=projectCoordinates(T.cx,T.cy,T.cz,v);
      }
      if(!pa||!pb||!pc)continue;
      if(Math.max(pa.x,pb.x,pc.x)<0||Math.min(pa.x,pb.x,pc.x)>width||Math.max(pa.y,pb.y,pc.y)<0||Math.min(pa.y,pb.y,pc.y)>height)continue;
      const depth=(pa.depth+pb.depth+pc.depth)/3;
      if(cozy&&depth>150)continue;
      const distance=cozy?Math.round(depth/6)*6:depth;
      if(mobile&&cozy&&depth>54) {
        const diagonalX=Math.max(pa.x,pb.x,pc.x)-Math.min(pa.x,pb.x,pc.x);
        const diagonalY=Math.max(pa.y,pb.y,pc.y)-Math.min(pa.y,pb.y,pc.y);
        if(Math.max(diagonalX,diagonalY)<.8)continue;
      }
      let blend=localFogColors.get(distance);
      if(blend===undefined){blend=1-Math.exp(-Math.pow(distance*fogStrength,2.15));localFogColors.set(distance,blend);}
      if(blend>.995)continue;
      let byDistance,color;
      if(mobile&&cozy) {
        byDistance=fogColors.get(T.c);
        if(!byDistance){byDistance=[];fogColors.set(T.c,byDistance);}
        color=byDistance[distance/6];
      }
      if(color===undefined){
        const channels=T.c.map((channel,i)=>clamp(Math.round((channel*(1-blend)+fogColor[i]*blend)*255),0,255));
        color='rgb('+channels.join(',')+')';
        if(byDistance)byDistance[distance/6]=color;
      }
      visible.push({pa,pb,pc,depth:depth+(T.off||0)*.08-(T.roofBias||0),color,layer:T.hostLayer??3,alpha:T.hostAlpha??1});
    }
    const sprites=[...(getBillboards() || []),...(plants?.billboards(elapsed) || [])];
    if(cozy&&getPlayerBillboard) for(const actor of actors) {
      if(Number.isFinite(actor.x))sprites.push(getPlayerBillboard({player:actor,yaw,elapsed:elapsed+actor.index*.3,walking:true,npc:actor.index}));
    }
    const actorSprite=getPlayerBillboard?.({player,yaw,elapsed,walking:playerSpeed>.01});
    if(actorSprite)sprites.push(actorSprite);
    for(const sprite of sprites){
      if(!sprite.canvas||!Number.isFinite(sprite.x)||!Number.isFinite(sprite.z))continue;
      const foot=projectWith({x:sprite.x,y:sprite.y??.04,z:sprite.z},v);
      if(!foot || cozy&&foot.depth>140)continue;
      const h=Math.max(.01,Number(sprite.height)||1.2)*foot.scale,w=h*sprite.canvas.width/sprite.canvas.height;
      const x=foot.x-w*(sprite.anchorX??.5),y=foot.y-h*(sprite.anchorY??1);
      if(x+w<0||x>width||y+h<0||y>height)continue;
      const alpha = cozy ? Math.max(.12,1-Math.max(0,foot.depth-36)*.008)*(time==='night'?.78:1) : 1;
      visible.push({sprite,x,y,w,h,depth:foot.depth,layer:3,alpha});
    }
    visible.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
    if(mobile) {
      stats.candidateTriangles=faceCandidates.length;
      stats.drawnTriangles=visible.length-visible.filter(item=>item.sprite).length;
    }
    ctx.lineJoin='round';ctx.lineWidth=.55;
    for(const t of visible){
      ctx.globalAlpha=t.alpha??1;
      if(t.sprite){ctx.drawImage(t.sprite.canvas,t.x,t.y,t.w,t.h);continue;}
      if(mobile&&t.alpha===1) {
              const centerX=(t.pa.x+t.pb.x+t.pc.x)/3, centerY=(t.pa.y+t.pb.y+t.pc.y)/3;
              const ax=t.pa.x+(t.pa.x<centerX?-.24:.24), ay=t.pa.y+(t.pa.y<centerY?-.24:.24);
              const bx=t.pb.x+(t.pb.x<centerX?-.24:.24), by=t.pb.y+(t.pb.y<centerY?-.24:.24);
              const cx=t.pc.x+(t.pc.x<centerX?-.24:.24), cy=t.pc.y+(t.pc.y<centerY?-.24:.24);
              ctx.fillStyle=t.color;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(cx,cy);ctx.closePath();ctx.fill();
            } else {
              ctx.fillStyle=ctx.strokeStyle=t.color;ctx.beginPath();ctx.moveTo(t.pa.x,t.pa.y);ctx.lineTo(t.pb.x,t.pb.y);ctx.lineTo(t.pc.x,t.pc.y);ctx.closePath();ctx.fill();if(ctx.globalAlpha===1)ctx.stroke();
            }
    }
    ctx.globalAlpha=1;
    if(cozy && time==='night') {ctx.fillStyle='rgba(36,46,71,.14)';ctx.fillRect(0,0,width,height);}
    const labels=[{x:-463,y:.18,z:64,name:'瑞丽大道'}];
    if(landmark)labels.push({...landmark,y:1.5});
    const home=getState().home;
    if(home?.hut)labels.push({x:home.x,y:home.bamboo?7.6:5.2,z:home.z-3,name:'我的家'});
    ctx.save();ctx.font='600 12px sans-serif';ctx.textAlign='center';
    for(const label of labels){
      const p=projectWith(label,v);if(!p||p.x<40||p.x>width-40||p.y<20||p.y>height-20)continue;
      const w=ctx.measureText(label.name).width+16;ctx.fillStyle='rgba(249,247,234,.86)';ctx.fillRect(p.x-w/2,p.y-16,w,22);
      ctx.fillStyle='#655944';ctx.fillText(label.name,p.x,p.y);
    }
    ctx.restore();
    if(placement){
      ctx.fillStyle='rgba(49,75,60,.78)';ctx.fillRect(width/2-105,14,210,30);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='13px sans-serif';ctx.fillText('点击地面选择安家位置',width/2,34);
    }
  }
  function pickGround(sx,sy) {
    if(!Number.isFinite(sx)||!Number.isFinite(sy))return null;
    const v=projection||camera(),px=(sx-width/2)/v.focal,py=(height/2-sy)/v.focal;
    const dir={x:v.fwd.x+v.right.x*px+v.upv.x*py,y:v.fwd.y+v.right.y*px+v.upv.y*py,z:v.fwd.z+v.right.z*px+v.upv.z*py};
    if(dir.y>=-.0001)return null;
    const t=-v.cam.y/dir.y;return {x:v.cam.x+dir.x*t,z:v.cam.z+dir.z*t};
  }
  function groundPoint(clientX,clientY) {
    const rect=canvas.getBoundingClientRect?.() || {left:0,top:0,width,height};
    return pickGround((clientX-rect.left)*width/rect.width,(clientY-rect.top)*height/rect.height);
  }
  function orbit(dx,dy) {
    if(!Number.isFinite(dx)||!Number.isFinite(dy))return false;
    yaw-=dx*.0068;pitch=clamp(pitch+dy*.0045,.25,1.18);projection=null;return true;
  }
  function zoom(factor) {
    if(!Number.isFinite(factor)||factor<=0)return false;
    dist=clamp(dist*factor,14,65);projection=null;return true;
  }
  function pointerDown(e) {
    if(e.button!==undefined&&e.button!==0)return;
    e.preventDefault();canvas.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1){gesture={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};dragged=false;}
    else{const p=[...pointers.values()];gesture={distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};dragged=true;}
  }
  function pointerMove(e) {
    if(!pointers.has(e.pointerId))return;e.preventDefault();
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>1){const p=[...pointers.values()],distance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(gesture?.distance)zoom(gesture.distance/Math.max(10,distance));gesture={distance};dragged=true;}
    else if(gesture&&Number.isFinite(gesture.x)){
      if(Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)>5)dragged=true;
      orbit(e.clientX-gesture.x,e.clientY-gesture.y);gesture.x=e.clientX;gesture.y=e.clientY;
    }
  }
  function pointerUp(e) {
    if(!pointers.has(e.pointerId))return;e.preventDefault();
    if(placement&&!dragged&&pointers.size===1){const p=groundPoint(e.clientX,e.clientY);if(p)onSelectSpot?.(p);}
    pointers.delete(e.pointerId);gesture=null;canvas.releasePointerCapture?.(e.pointerId);
  }
  const clearInput=()=>{if(wasMoving){onMove?.({x:player.x,z:player.z},player.heading);wasMoving=false;}keys.clear();input={x:0,z:0};pointers.clear();gesture=null;};
  if(interactive){
    listen(canvas,'pointerdown',pointerDown);listen(canvas,'pointermove',pointerMove);listen(canvas,'pointerup',pointerUp);
    listen(canvas,'pointercancel',()=>{pointers.clear();gesture=null;dragged=true;});
    listen(canvas,'wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.09:.92);},{passive:false});
    listen(eventWindow,'keydown',e=>{if(e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault();}});
    listen(eventWindow,'keyup',e=>keys.delete(e.key.toLowerCase()));listen(eventWindow,'blur',clearInput);
    listen(eventDocument,'visibilitychange',()=>{if(eventDocument.hidden)clearInput();});
    if(canvas.style)canvas.style.touchAction='none';
  }
  rebuild();
  return {
    resize(w,h,ratio=1){width=Math.max(1,w);height=Math.max(1,h);dpr=clamp(ratio,1,mobile?1.35:2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);if(canvas.style){canvas.style.width=width+'px';canvas.style.height=height+'px';}ctx.setTransform(dpr,0,0,dpr,0,0);projection=null;},
    update,render,refresh(){dirty=true;},
    focusPlayer(){yaw=.55;pitch=defaultPitch;dist=27;projection=null;return true;},
    setCamera(value={}){if(Number.isFinite(value.yaw))yaw=value.yaw;if(Number.isFinite(value.pitch))pitch=clamp(value.pitch,.25,1.18);if(Number.isFinite(value.distance))dist=clamp(value.distance,14,65);projection=null;return true;},
    locate(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return false;if(!canWalk(x,z))return false;player.x=x;player.z=z;dirty=true;projection=null;onMove?.({x,z},player.heading);return true;},
    setTime(key){if(!geometry.setTime(key))return false;time=key;dirty=true;return true;},
    dispose(){disposed=true;listeners.forEach(remove=>remove());clearInput();plants?.dispose();triangles=[];meshGroups=[];actors=[];},
    setPlacement(enabled){placement=!!enabled;},
    moveInput(x,z){input={x:clamp(Number(x)||0,-1,1),z:clamp(Number(z)||0,-1,1)};},
    clearInput,pickGround,orbit,zoom,projectPoint,getCamera(){return{yaw,pitch,distance:dist};},getProjection(){return projection||camera();},
    get player(){return player;},get stats(){return stats;},get houses(){return streetHouses;},
  };
}

