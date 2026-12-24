// Host placement only. Muse owns the map and Claude owns building geometry.
// Stable export: every host observes the same generated list after initialization.
export const STREET_HOUSES = [];
// Delivered Claude plinth dimensions, in the same world units as the actor.
export const HOUSE_FOOTPRINT = Object.freeze({
  cottage:Object.freeze({w:4.75,d:3.95}),
  twostorey:Object.freeze({w:4.60,d:4.20}),
  terrace:Object.freeze({w:7.30,d:3.70}),
  barn:Object.freeze({w:6.80,d:4.90}),
  shed:Object.freeze({w:2.70,d:2.30})
});
let streetSignature='';
function frontageRng(seed){
  let a=2166136261;
  for(let i=0;i<seed.length;i++){a^=seed.charCodeAt(i);a=Math.imul(a,16777619)>>>0;}
  return()=>{a=a+1831565813|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
}
function frontageAllowed(map,h,out){
  const polygon=housePolygon(h),b=map.bounds;
  if(polygonsTouch(polygon,rectPolygon(-480,70,1.5,1.5)))return false;
  if(b&&polygon.some(([x,z])=>x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ))return false;
  if((map.rivers||[]).some(r=>pathNearPolygon(r.points,polygon,r.width/2+.5)))return false;
  if((map.waterBodies||[]).some(w=>polygon.some(([x,z])=>((x-w.cx)/w.rx)**2+((z-w.cz)/w.rz)**2<1.03)))return false;
  if((map.roads||[]).some(r=>pathNearPolygon(r.points,polygon,getRoadWidth(r)/2+.12)))return false;
  for(const e of map.elements||[]){
    const box=e.bounds||e.precinct?.bounds;
    if(box&&polygonsTouch(polygon,rectPolygon((box.minX+box.maxX)/2,(box.minZ+box.maxZ)/2,(box.maxX-box.minX)/2+1,(box.maxZ-box.minZ)/2+1)))return false;
  }
  if(polygonsTouch(polygon,rectPolygon(-470,-35,20,15)))return false;
  return !out.some(other=>polygonsTouch(polygon,housePolygon(other)));
}
export function buildFrontage(road,side,R,out,map){
  const total=routeLength(road.points),half=getRoadWidth(road)/2;
  let s=1.5+R()*4,run=0,tall=false,index=0;
  while(s<total-4){
    if(run--<=0){tall=R()<.45;run=1+Math.floor(R()*3);}
    const roll=R(),kind=tall?(roll<.42?'terrace':'twostorey'):(roll<.22?'shed':roll<.40?'barn':'cottage'),fp=HOUSE_FOOTPRINT[kind];
    if(s+fp.w>total-2.5)break;
    const p=routeSample(road.points,s+fp.w/2),nx=-p.dz*side,nz=p.dx*side;
    const setback=.32+R()*R()*1.15,off=half+setback+fp.d/2;
    const h={id:`${road.id}-${side>0?'L':'R'}-${index++}`,seed:Math.floor(R()*2147483646)+1,
      roadId:road.id,side,kind,x:p.x+nx*off,z:p.z+nz*off,ry:Math.atan2(-nx,-nz),
      width:fp.w,depth:fp.d,frontageDistance:s+fp.w/2,setback};
    if(Math.hypot(h.x+460,h.z-56)<430&&(!map||frontageAllowed(map,h,out)))out.push(Object.freeze(h));
    s+=fp.w+(R()<.55?.9:2.6+R()*1.2);
  }
  return out;
}
export function ensureStreet(map){
  // A missing map must not permanently mark the collection initialized.
  if(!map||!Array.isArray(map.roads))return STREET_HOUSES;
  const roads=map.roads.filter(r=>['ruili-avenue','pasture-lane'].includes(r.id));
  const signature=JSON.stringify([roads,map.bounds,map.rivers,map.waterBodies,map.elements]);
  if(signature===streetSignature)return STREET_HOUSES;
  const out=[];
  for(const road of roads)for(const side of [1,-1])buildFrontage(road,side,frontageRng(`${road.id}-${side>0?'L':'R'}`),out,map);
  STREET_HOUSES.splice(0,STREET_HOUSES.length,...out);streetSignature=signature;
  return STREET_HOUSES;
}
export const getRoadWidth=road=>road.id==='pasture-lane'?7:road.level==='trunk'?7:4.4;
export function routeLength(points){let n=0;for(let i=1;i<points.length;i++)n+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);return n;}
export function routeSample(points,distance){
  let remaining=Math.max(0,Math.min(routeLength(points),distance));
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,L=Math.hypot(dx,dz);
    if(remaining<=L||i===points.length-1){const t=L?remaining/L:0;return{x:x+dx*t,z:z+dz*t,dx:L?dx/L:1,dz:L?dz/L:0};}remaining-=L;
  }
  return{x:points[0][0],z:points[0][1],dx:1,dz:0};
}
export function pointSegmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,t=L?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L)):0;return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
export function pathDistance(x,z,points){let d=Infinity;for(let i=1;i<points.length;i++)d=Math.min(d,pointSegmentDistance(x,z,points[i-1],points[i]));return d;}
export function pointInPolygon(x,z,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;}return inside;}
function orient(a,b,c){return(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function segmentsTouch(a,b,c,d){
  const eps=1e-9,o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
  if(((o1>eps&&o2< -eps)||(o1< -eps&&o2>eps))&&((o3>eps&&o4< -eps)||(o3< -eps&&o4>eps)))return true;
  return Math.min(pointSegmentDistance(...a,c,d),pointSegmentDistance(...b,c,d),pointSegmentDistance(...c,a,b),pointSegmentDistance(...d,a,b))<eps;
}
function rectPolygon(x,z,hx,hz){return[[x-hx,z-hz],[x+hx,z-hz],[x+hx,z+hz],[x-hx,z+hz]];}
function polygonsTouch(a,b){
  if(a.some(p=>pointInPolygon(...p,b))||b.some(p=>pointInPolygon(...p,a)))return true;
  return a.some((p,i)=>b.some((q,j)=>segmentsTouch(p,a[(i+1)%a.length],q,b[(j+1)%b.length])));
}
function pathNearPolygon(points,polygon,radius){
  return points.some(p=>pointInPolygon(...p,polygon))||points.slice(1).some((p,i)=>polygon.some((q,j)=>{
    const r=polygon[(j+1)%polygon.length],a=points[i];
    return segmentsTouch(a,p,q,r)||Math.min(pointSegmentDistance(...q,a,p),pointSegmentDistance(...r,a,p),pointSegmentDistance(...a,q,r),pointSegmentDistance(...p,q,r))<=radius;
  }));
}
export function housePolygon(h){const C=Math.cos(h.ry),S=Math.sin(h.ry);return rectPolygon(0,0,h.width/2,h.depth/2).map(([x,z])=>[h.x+x*C+z*S,h.z-x*S+z*C]);}
// Preserve an already-saved home/player when replacing decorative street houses.
// The player argument is the initial saved spawn, never the moving live actor.
export function streetHousesForHome(map,home,player){
  const list=ensureStreet(map),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const homePlot=finite(home)?rectPolygon(home.x,home.z,10,10):null;
  const spawn=finite(player)?rectPolygon(player.x,player.z,.75,.75):null;
  return list.filter(h=>{const p=housePolygon(h);return(!homePlot||!polygonsTouch(p,homePlot))&&(!spawn||!polygonsTouch(p,spawn));});
}
export function checkStreetPlacement(map,position){
  ensureStreet(map);
  if(!position||!Number.isFinite(position.x)||!Number.isFinite(position.z))return{ok:false,reason:'请选择一块草地。'};
  const {x,z}=position,p=rectPolygon(x,z,9,9),b=map.bounds;
  if(p.some(([px,pz])=>px<b.minX||px>b.maxX||pz<b.minZ||pz>b.maxZ))return{ok:false,reason:'家园需要完整落在瑞丽地图范围内。'};
  const plains=map.terrainZones.filter(a=>a.type==='坝子平原');
  if(!p.every(([px,pz])=>plains.some(a=>pointInPolygon(px,pz,a.points))))return{ok:false,reason:'先在坝区平地安家，避开山地与陡坡。'};
  if(map.rivers.some(r=>pathNearPolygon(r.points,p,r.width/2+1)))return{ok:false,reason:'这里靠近河道，请给河岸留一些空间。'};
  if(map.waterBodies.some(w=>{const qx=Math.max(x-9,Math.min(w.cx,x+9)),qz=Math.max(z-9,Math.min(w.cz,z+9));return((qx-w.cx)/w.rx)**2+((qz-w.cz)/w.rz)**2<=1.04;}))return{ok:false,reason:'这里碰到湖面了，请往草地里挪一点。'};
  if(map.roads.some(r=>pathNearPolygon(r.points,p,getRoadWidth(r)/2+1)))return{ok:false,reason:'请避开现有道路，路边空地可以安家。'};
  if(STREET_HOUSES.some(h=>polygonsTouch(p,housePolygon(h))))return{ok:false,reason:'这里已有街屋，换一块空地吧。'};
  for(const e of map.elements){
    if(e.id==='reserved-homestead')continue;
    const box=e.bounds||e.precinct?.bounds;
    if(box&&polygonsTouch(p,rectPolygon((box.minX+box.maxX)/2,(box.minZ+box.maxZ)/2,(box.maxX-box.minX)/2+1,(box.maxZ-box.minZ)/2+1)))return{ok:false,reason:'这里是公共场地，请留给大家使用。'};
  }
  if(polygonsTouch(p,rectPolygon(-470,-35,20,15)))return{ok:false,reason:'这里预留给瑞丽总佛寺，旁边的草地可以安家。'};
  return{ok:true};
}
