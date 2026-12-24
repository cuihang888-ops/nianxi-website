import test from 'node:test';
import assert from 'node:assert/strict';
import source from '../src/open-world/vendor/ruili-map-data.cjs';
import { FUSION_MAP_VERSION, FUSION_MAP_LAYOUT, createFusionMapLayout, mapLegacyFusionPoint, migrateFusionMapState } from '../src/open-world/fusion-map-layout.js';

function oldSave(){return {version:1,name:'湖边第一家',coins:2174,supplyClaimed:true,
  player:{x:-70,z:-1,heading:1.2},home:{x:-76,z:-8,hut:true,bamboo:true,field:true,crop:'carrot',plantedAt:100000,readyAt:160000,animals:2,produceAt:120000,basket:{carrot:8,wool:3}},
  sheep:[{id:0,name:'绵绵',x:-117,z:0,color:3,hat:'flower',mood:1,story:'湖边的朋友'},{id:11,name:'团团',x:-81,z:-3,color:0,hat:'none',mood:1,story:'家里的羊'}],
  temple:{bow:10,beads:11,fishCount:12,knots:2},houseAppearance:{styleId:'dai_stilt',tier:1,seed:'我的家'},avatarAppearance:{hair:2}};}

test('latest Muse map retains full geography and host IDs without mutating source',()=>{
  const before=structuredClone(source),layout=createFusionMapLayout();
  assert.deepEqual(source,before);assert.equal(layout.id,FUSION_MAP_VERSION);
  assert.deepEqual(layout.map.bounds,{height:2700,maxX:4050,maxZ:750,minX:-2650,minZ:-1950,width:6700});
  assert.equal(layout.map.places.length,25);assert.equal(layout.map.roads.length,12);
  for(const list of [layout.map.places,layout.map.roads,layout.map.rivers,layout.map.terrainZones,layout.map.waterBodies]){
    assert.ok(list.every(item=>typeof item.id==='string'&&item.id.length));assert.equal(new Set(list.map(item=>item.id)).size,list.length);
  }
  assert.ok(layout.map.roads.some(road=>road.id==='east-trail'&&road.sourceId==='east-road'));
  assert.ok(layout.map.rivers.some(river=>river.id==='ruili-river'&&river.width===55));
  assert.deepEqual(layout.map.waterBodies[0],{...source.waterBodies[0],id:'nongmo-lake',shape:'ellipse'});
  assert.ok(layout.map.roads.every(road=>road.ends.every(end=>Array.isArray(end.at)&&typeof end.label==='string')));
});

test('anchors keep RuiLi temple distinct from Jiele and recommended house next to sheep pen',()=>{
  const {anchors}=FUSION_MAP_LAYOUT;
  assert.deepEqual(anchors.pen,{x:-560,z:48});assert.deepEqual(anchors.home,{x:-518,z:48});
  assert.deepEqual(anchors.spawn,{x:-539,z:76});assert.deepEqual(anchors.temple,{x:-470,z:-35});
  assert.deepEqual(anchors.jiele,{x:280,z:-320});assert.notDeepEqual(anchors.jiele,anchors.temple);
});

test('map migration preserves every asset and exact local offsets, and does not mutate old save',()=>{
  const old=oldSave(),before=structuredClone(old),next=migrateFusionMapState(old);
  assert.deepEqual(old,before);assert.equal(next.mapVersion,FUSION_MAP_VERSION);
  assert.deepEqual(next.home,{...old.home,x:-518,z:48});
  assert.deepEqual(next.player,{...old.player,x:-512,z:55});
  assert.deepEqual(next.sheep[0],{...old.sheep[0],x:-559,z:50});
  assert.deepEqual(next.sheep[1],{...old.sheep[1],x:-523,z:53});
  for(const key of ['name','coins','supplyClaimed','temple','houseAppearance','avatarAppearance']) assert.deepEqual(next[key],old[key]);
  assert.deepEqual(migrateFusionMapState(next),next,'reload cannot apply a second translation');
});

test('legacy landmarks map to their corresponding new places and remain finite between anchors',()=>{
  for(const [from,to] of [[{x:152,z:-118},{x:280,z:-320}],[{x:-50,z:-65},{x:-470,z:-35}],[{x:648,z:58},{x:3840,z:160}],[{x:430,z:-260},{x:1700,z:-1500}]]) assert.deepEqual(mapLegacyFusionPoint(from),to);
  const middle=mapLegacyFusionPoint({x:350,z:-130});assert.ok(Number.isFinite(middle.x)&&Number.isFinite(middle.z));
  assert.throws(()=>mapLegacyFusionPoint({x:NaN,z:0}),TypeError);
});

test('player near public sheep pen and Jiele keeps local offset without a home',()=>{
  const old=oldSave();old.home=null;old.player={x:-116,z:11,heading:.5};
  assert.deepEqual(migrateFusionMapState(old).player,{x:-558,z:61,heading:.5});
  old.player={x:155,z:-110,heading:0};assert.deepEqual(migrateFusionMapState(old).player,{x:283,z:-312,heading:0});
});

test('off-centre legacy homestead preserves the chosen local location and owned sheep offsets',()=>{
  const old=oldSave();old.home.x=-66;old.home.z=-18;old.player={x:-61,z:-11,heading:0};
  old.sheep[1].x=-73;old.sheep[1].z=-13;
  const next=migrateFusionMapState(old);
  assert.equal(next.home.x,-508);assert.equal(next.home.z,38);
  assert.deepEqual(next.player,{x:-503,z:45,heading:0});
  assert.equal(next.sheep[1].x-next.home.x,-7);assert.equal(next.sheep[1].z-next.home.z,5);
});

test('unsafe migration rejects rather than resetting possessions or overwriting old state',()=>{
  const old=oldSave(),before=structuredClone(old);
  assert.throws(()=>migrateFusionMapState(old,{checkPlacement:()=>({ok:false})}),{code:'FUSION_MAP_HOME_BLOCKED'});
  assert.throws(()=>migrateFusionMapState(old,{isSafePoint:()=>false}),{code:'FUSION_MAP_POSITION_BLOCKED'});
  assert.deepEqual(old,before);
  assert.throws(()=>migrateFusionMapState({...old,mapVersion:'future-map'}),{code:'FUSION_MAP_UNSUPPORTED_VERSION'});
});
