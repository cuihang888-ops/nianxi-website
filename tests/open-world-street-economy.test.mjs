import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createStreetEconomy,STREET_SAVE_PREFIX} from '../demos/ruili-street/economy-session.js';
import {STREET_HOUSES,HOUSE_FOOTPRINT,ensureStreet,streetHousesForHome,housePolygon,pathDistance,getRoadWidth,checkStreetPlacement,routeSample,routeLength} from '../demos/ruili-street/assembly-data.js';
const map=JSON.parse(readFileSync(new URL('../modules/ruili-map/data/ruili-map-data.json',import.meta.url),'utf8'));
function memory(){const data=new Map();return{data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};}
test('RuiLi street economy keeps old saves isolated and commits a complete free home/farming/market cycle',()=>{
  const storage=memory(),old='anheli-ruili-fusion-v1:save',sentinel='untouched original';storage.data.set(old,sentinel);
  let clock=2000000;let {progress,tracker}=createStreetEconomy(storage,{map,now:()=>clock});
  assert.equal(progress.state.coins,1000);assert.equal(progress.register('第一家大户').ok,true);
  assert.equal(progress.settle({x:-518,z:48}).ok,true);assert.equal(progress.state.coins,400);
  assert.equal(progress.action('hut').ok,true);assert.equal(progress.action('field').ok,true);
  assert.equal(progress.action('plant').ok,true);assert.equal(progress.state.coins,328);
  assert.equal(progress.action('sheep').ok,true);assert.equal(progress.state.coins,68);
  const early=JSON.stringify(progress.state);assert.equal(progress.action('harvest').ok,false);assert.equal(JSON.stringify(progress.state),early);
  clock+=75000;assert.equal(progress.action('harvest').ok,true);assert.equal(progress.action('collect').ok,true);
  assert.deepEqual(progress.state.home.basket,{carrot:8,wool:1});assert.equal(progress.action('sell').ok,true);assert.equal(progress.state.coins,220);
  assert.equal(progress.action('supply').ok,true);assert.equal(progress.state.coins,3220);assert.equal(progress.action('supply').ok,false);
  const saved=JSON.stringify(progress.state);({progress}=createStreetEconomy(storage,{map,now:()=>clock}));assert.equal(JSON.stringify(progress.state),saved);
  assert.equal(storage.data.get(old),sentinel);assert.ok([...storage.data.keys()].some(k=>k.startsWith(STREET_SAVE_PREFIX+':')));
  const day=Object.values(tracker.read().days)[0];assert.equal(day.sinks.land,600);assert.equal(day.sinks.animal,260);assert.equal(day.sinks.seed,72);assert.equal(day.faucets.business,152);assert.equal(day.faucets.activity,3000);
});
test('street placement checks entire homes against water, roads, existing houses and public reserves',()=>{
  assert.equal(checkStreetPlacement(map,{x:-518,z:48}).ok,true);
  for(const position of [{x:-560,z:120},{x:-560,z:48},{x:-470,z:-35},{x:-450,z:61},STREET_HOUSES[3],{x:map.bounds.minX,z:0},{x:NaN,z:0}])assert.equal(checkStreetPlacement(map,position).ok,false,JSON.stringify(position));
  assert.ok(STREET_HOUSES.length>9);assert.equal(new Set(STREET_HOUSES.map(h=>h.id)).size,STREET_HOUSES.length);
  const points=[[-500,72],[-400,50]],length=routeLength(points),p=routeSample(points,length);
  assert.ok(Math.abs(p.x+400)<1e-8&&Math.abs(p.z-50)<1e-8);
});
test('failed persistence never shows bought assets and a corrupt independent save is preserved',()=>{
  const storage=memory();let fail=false;const adapter={getItem:storage.getItem,setItem:(k,v)=>{if(fail)throw Error('full');storage.setItem(k,v);}};
  const {progress}=createStreetEconomy(adapter,{map});assert.equal(progress.register('小满').ok,true);
  const prior=JSON.stringify(progress.state);fail=true;assert.equal(progress.settle({x:-518,z:48}).ok,false);assert.equal(JSON.stringify(progress.state),prior);
  const key=`${STREET_SAVE_PREFIX}:anheli-ruili-fusion-v1:save`;storage.data.set(key,'{broken');
  const blocked=createStreetEconomy(storage,{map}).progress;assert.equal(blocked.action('supply').ok,false);assert.equal(storage.data.get(key),'{broken');
});


test('generated street is deterministic, hugs both road fronts and uses real delivered footprints',()=>{
  const original=JSON.stringify(ensureStreet(map));
  ensureStreet(null);assert.equal(JSON.stringify(STREET_HOUSES),original);
  ensureStreet({roads:[],bounds:map.bounds});assert.equal(STREET_HOUSES.length,0);
  const list=ensureStreet(structuredClone(map));assert.equal(JSON.stringify(list),original);
  assert.ok(new Set(list.map(h=>h.side)).size===2);
  for(const h of list){
    assert.equal(h.width,HOUSE_FOOTPRINT[h.kind].w);assert.equal(h.depth,HOUSE_FOOTPRINT[h.kind].d);
    const road=map.roads.find(r=>r.id===h.roadId),p=routeSample(road.points,h.frontageDistance);
    const front={x:h.x+Math.sin(h.ry)*h.depth/2,z:h.z+Math.cos(h.ry)*h.depth/2};
    assert.ok(Math.abs(Math.hypot(front.x-p.x,front.z-p.z)-(getRoadWidth(road)/2+h.setback))<1e-7);
    assert.ok(h.setback>=.32&&h.setback<=1.47);
    assert.ok(Math.hypot(h.x+460,h.z-56)<430);
    const polygon=housePolygon(h);
    assert.ok(polygon.every(([x,z])=>map.roads.every(r=>pathDistance(x,z,r.points)>getRoadWidth(r)/2)));
  }
  assert.equal(checkStreetPlacement(map,{x:-518,z:48}).ok,true);
});


test('street replacement preserves previously saved homes and spawn without modifying them',()=>{
  const houses=ensureStreet(map),at=houses[Math.floor(houses.length/2)];
  const home={x:at.x,z:at.z,hut:true},player={x:houses[0].x,z:houses[0].z};
  const before=JSON.stringify({home,player}),all=JSON.stringify(houses);
  const visible=streetHousesForHome(map,home,player);
  assert.ok(visible.length<houses.length);
  assert.ok(!visible.some(h=>h.id===at.id||h.id===houses[0].id));
  assert.equal(JSON.stringify({home,player}),before);assert.equal(JSON.stringify(STREET_HOUSES),all);
  assert.equal(streetHousesForHome(map,null,null).length,houses.length);
});
