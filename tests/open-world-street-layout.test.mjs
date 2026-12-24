import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetRenderer} from '../src/open-world/street/renderer.js';
import {ensureStreet,HOUSE_FOOTPRINT} from '../src/open-world/street/assembly-data.js';
import {createStreetMinimap} from '../wechat/street-minimap.js';

function straightMap(withStreet=true){
  return {bounds:{minX:-750,maxX:-150,minZ:-150,maxZ:250},
    roads:withStreet?[{id:'ruili-avenue',level:'trunk',points:[[-620,70],[-330,70]]}]:[],
    rivers:[],waterBodies:[],elements:[],terrainZones:[]};
}
function harness({map=straightMap(),player={x:-480,z:70},home=null}={}){
  let drawCalls=0,elapsed=0;
  const saved=[],gradient={addColorStop(){}},state={player:{...player},home};
  const ctx=new Proxy({measureText:s=>({width:String(s).length*7}),createLinearGradient:()=>gradient},
    {get:(t,k)=>k in t?t[k]:()=>{drawCalls++;},set:(t,k,v)=>(t[k]=v,true)});
  const canvas={width:0,height:0,getContext:type=>{assert.equal(type,'2d');return ctx;}};
  const renderer=createStreetRenderer({canvas,map,getState:()=>state,interactive:false,eventWindow:null,eventDocument:null,
    onMove:(position,heading)=>saved.push({position:{...position},heading})});
  renderer.resize(390,844,1);renderer.setCamera({yaw:0});
  return {renderer,map,state,ctx,saved,get elapsed(){return elapsed;},get drawCalls(){return drawCalls;},
    advance(seconds){for(let remaining=seconds;remaining>1e-9;){const dt=Math.min(.025,remaining);elapsed+=dt;renderer.update(dt,elapsed);remaining-=dt;}return {...renderer.player};},
    draw(){renderer.render(elapsed);},dispose(){renderer.dispose();}};
}
function frontPair(map){
  const list=ensureStreet(map).filter(h=>h.side===1).sort((a,b)=>a.x-b.x);
  for(let i=1;i<list.length;i++){
    const left=list[i-1],right=list[i],edgeA=left.x+left.width/2,edgeB=right.x-right.width/2,gap=edgeB-edgeA;
    const x=(edgeA+edgeB)/2;
    if(gap>=2.6&&gap<=3.81&&Math.min(Math.abs(x-left.x),Math.abs(x-right.x))<4.86)return {left,right,x,gap};
  }
  assert.fail('fixture must include a real alley that the previous oversized boxes would block');
}

test('a saved player inside newly proposed street housing stays visible and can walk out',t=>{
  const map=straightMap(),proposal=ensureStreet(map).find(h=>h.side===1&&h.kind==='cottage');
  assert.ok(proposal);
  const home=null,player={x:proposal.x,z:proposal.z},before=JSON.stringify({player,home});
  const h=harness({map,player,home});t.after(()=>h.dispose());
  assert.ok(!h.renderer.houses.some(item=>item.id===proposal.id),'replacement decoration gives way to saved spawn');
  h.renderer.moveInput(0,1);const after=h.advance(1.2);
  assert.ok(Math.hypot(after.x-player.x,after.z-player.z)>3.8,'player really moves out of the old overlap');
  assert.equal(JSON.stringify({player,home}),before,'loaded data is not reset or teleported');
  h.draw();assert.ok(h.drawCalls>100,'scene draws in a pure Canvas host');
  const screen=h.renderer.projectPoint(after.x,1,after.z);
  assert.ok(screen&&Number.isFinite(screen.x)&&screen.x>0&&screen.x<390&&screen.y>0&&screen.y<844);
});

test('a saved home removes intersecting street houses from the renderer and minimap source',t=>{
  const map=straightMap(),proposed=[...ensureStreet(map)],at=proposed.find(item=>item.side===1);
  const home={x:at.x,z:at.z,hut:true,bamboo:false},player={x:at.x,z:70};
  const before=JSON.stringify(home),h=harness({map,home,player});t.after(()=>h.dispose());
  const visible=h.renderer.houses;
  assert.ok(visible.length<proposed.length);assert.equal(h.renderer.stats.housesCount,visible.length);
  assert.ok(!visible.some(item=>item.id===at.id));
  for(const item of visible)assert.ok(Math.abs(item.x-home.x)>=10+item.width/2||Math.abs(item.z-home.z)>=10+item.depth/2,
    'all decorative footprints clear the saved 18m home plot and its buffer');
  let minimapSource=null;
  const minimap=createStreetMinimap({ctx:h.ctx,map,getPlayer:()=>h.renderer.player,getHome:()=>home,
    getHouses:()=>{minimapSource=h.renderer.houses;return minimapSource;}});
  t.after(()=>minimap.dispose());minimap.resize({width:390,height:844,safeTop:58});minimap.render();
  assert.equal(minimapSource,visible,'map consumes the same filtered assembly used for rendering/collision');
  assert.equal(h.renderer.locate(home.x+7,home.z+3),true,'saved home yard remains usable');
  assert.equal(JSON.stringify(home),before);
});

test('a visible wide alley remains traversable through the entire house row',t=>{
  const map=straightMap(),pair=frontPair(map),h=harness({map,player:{x:pair.x,z:70}});t.after(()=>h.dispose());
  assert.ok(h.renderer.houses.some(item=>item.id===pair.left.id));assert.ok(h.renderer.houses.some(item=>item.id===pair.right.id));
  h.renderer.moveInput(0,-1);const result=h.advance(5);
  assert.ok(result.z>85,'walking crosses the row instead of hitting an invisible wall');
  assert.ok(Math.abs(result.x-pair.x)<1e-8);
});

test('walking blocks at a delivered footprint while adjacent visible grass stays accessible',t=>{
  const map=straightMap(),house=ensureStreet(map).find(item=>item.side===1&&item.kind==='cottage'&&item.x>-580);
  assert.ok(house);const h=harness({map,player:{x:house.x,z:70}});t.after(()=>h.dispose());
  h.renderer.moveInput(0,-1);const result=h.advance(5),boundary=house.z-house.depth/2-.36;
  assert.ok(result.z<=boundary+1e-7&&result.z>=boundary-.18,'collision matches plinth plus person radius');
  assert.equal(h.renderer.locate(house.x,house.z),false,'actual building remains solid');
  assert.equal(h.renderer.locate(house.x,house.z-house.depth/2-.45),true,'visible grass immediately outside the real footprint is reachable');
  assert.equal(house.width,HOUSE_FOOTPRINT.cottage.w);assert.equal(house.depth,HOUSE_FOOTPRINT.cottage.d);
});

test('owned bamboo housing uses its own depth and width rather than the cottage box',t=>{
  const map=straightMap(),home={x:-680,z:-45,hut:true,bamboo:true};
  const bamboo=harness({map,home,player:{x:-680,z:-35}});t.after(()=>bamboo.dispose());
  assert.equal(bamboo.renderer.locate(home.x,home.z-.60),false,'bamboo deeper front blocks this point');
  assert.equal(bamboo.renderer.locate(home.x+2.72,home.z-3),true,'bamboo narrower side leaves real grass usable');
  const cottage=harness({map,home:{...home,bamboo:false},player:{x:-680,z:-35}});t.after(()=>cottage.dispose());
  assert.equal(cottage.renderer.locate(home.x,home.z-.60),true,'same point clears shallower cottage');
  assert.equal(cottage.renderer.locate(home.x+2.72,home.z-3),false,'same side point intersects wider cottage');
});

test('continuous movement checkpoints every eight seconds and stop/cancel flush once',t=>{
  const h=harness({map:straightMap(false)});t.after(()=>h.dispose());
  h.renderer.moveInput(1,0);h.advance(7.9);assert.equal(h.saved.length,0,'walking does not write every frame or every second');
  h.advance(.2);assert.equal(h.saved.length,1);h.advance(8.1);assert.equal(h.saved.length,2);
  h.renderer.moveInput(0,0);h.advance(.025);assert.equal(h.saved.length,3,'release flushes latest location immediately');
  assert.deepEqual(h.saved.at(-1).position,{x:h.renderer.player.x,z:h.renderer.player.z});
  h.advance(1);assert.equal(h.saved.length,3,'standing still produces no extra writes');
  h.renderer.moveInput(1,0);h.advance(.5);h.renderer.clearInput();assert.equal(h.saved.length,4,'pause/cancel flushes in-flight movement');
  h.renderer.clearInput();h.advance(.2);assert.equal(h.saved.length,4,'repeated cancellation is idempotent');
});
