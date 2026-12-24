import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIG_MAP_BOUNDS,bigMapBlocks,bigMapFieldBlock,bigMapPathDistance,bigMapRegionName,
  chunkVisibility,explorationPoints,nextExplorationPoint,onBridge,riverCenterZ,
  sanitizeDiscovered,villageSites,
} from '../demos/anheli-module-yard/big-map.js';
import {bounds} from '../demos/anheli-module-yard/yard.js';
import {routeThroughYard,openSegment} from '../demos/anheli-module-yard/yard-navigation.js';
import {groundHeight,lakeArrival,pondBlocks} from '../demos/anheli-module-yard/woodland.js';

const blocked=(x,z)=>{
  if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)return true;
  if(x<-38||x>60||z<-38||z>28)return bigMapBlocks(x,z);
  return pondBlocks(x,z);
};

test('the sample expands the Ruili territory to a 240 by 180 walkable basin',()=>{
  assert.deepEqual(bounds,BIG_MAP_BOUNDS);
  assert.equal(bounds.maxX-bounds.minX,240);
  assert.equal(bounds.maxZ-bounds.minZ,180);
  const names=explorationPoints.map(point=>point.name).join(' ');
  for(const name of ['瑞丽江','一寨两国','弄岛','姐告','户育','勐卯','姐勒金塔','勐秀','独树成林','莫里瀑布','畹町']){
    assert.match(names,new RegExp(name));
  }
  assert.ok(riverCenterZ(0)>60,'瑞丽江 stays along the southern edge');
  assert.equal(bigMapRegionName(34,84),'姐告古渡');
  assert.ok(villageSites.length>=5);
});

test('every Ruili exploration point is dry, reachable by a path and not inside a landmark',()=>{
  for(const point of explorationPoints){
    assert.equal(blocked(point.x,point.z),false,point.name);
    assert.ok(bigMapPathDistance(point.x,point.z)<.2,point.name);
    assert.ok(Number.isFinite(groundHeight(point.x,point.z)),point.name);
  }
});

test('long routes cross the basin and the Ruili River only at bridges',()=>{
  const destinations=[
    explorationPoints.find(point=>point.id==='nongdao'),
    explorationPoints.find(point=>point.id==='jiegao'),
    explorationPoints.find(point=>point.id==='waterfall'),
    explorationPoints.find(point=>point.id==='wanding'),
  ];
  for(const destination of destinations){
    const route=routeThroughYard(lakeArrival,destination,bounds,blocked);
    assert.ok(route.length>=1,destination.name);
    let anchor=lakeArrival;
    for(const waypoint of route){
      assert.ok(openSegment(anchor,waypoint,blocked),destination.name+' segment');
      anchor=waypoint;
    }
    assert.deepEqual(route.at(-1),destination);
  }
  assert.equal(bigMapBlocks(34,68),false);
  assert.equal(onBridge(34,68),true);
  assert.equal(bigMapBlocks(18,68),true,'river away from the bridge remains water');
});

test('chunk visibility keeps detail local while far Ruili landmarks remain in the world',()=>{
  const chunks=chunkVisibility(0,0);
  assert.equal(chunks.length,48);
  assert.ok(chunks.filter(chunk=>chunk.detail).length<chunks.length);
  assert.ok(chunks.filter(chunk=>chunk.mid).length>chunks.filter(chunk=>chunk.detail).length);
  assert.ok(chunks.some(chunk=>!chunk.mid));
});

test('exploration discovery ignores corrupt and unknown saved ids',()=>{
  assert.deepEqual([...sanitizeDiscovered({discovered:['pagoda','pagoda','unknown',42]})],['pagoda']);
  assert.deepEqual([...sanitizeDiscovered('broken')],[]);
  const next=nextExplorationPoint(0,0,new Set(explorationPoints.map(point=>point.id)));
  assert.ok(next,'a completed journal still offers somewhere to revisit');
});

test('outer fields stay open on meadow but avoid river, paths and village sites',()=>{
  assert.match(bigMapFieldBlock(18,68),/瑞丽江/);
  assert.match(bigMapFieldBlock(8,52),/村落基址|探索小路/);
  assert.equal(bigMapFieldBlock(-46,42),'');
});

test('the 3D big-map model builds chunked vegetation and updates visibility',async()=>{
  const {createBigMap}=await import('../demos/anheli-module-yard/big-map-model.js');
  const fakeCanvas=()=>({
    width:0,height:0,
    getContext:()=>({
      clearRect(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},
      fill(){},stroke(){},fillText(){},fillRect(){},measureText:text=>({width:text.length*20}),
    }),
  });
  const map=createBigMap({groundHeight,createCanvas:fakeCanvas});
  map.setDiscovered(new Set(['pagoda']));
  map.update({x:0,z:0},1,0);
  const stats=map.stats();
  assert.equal(stats.totalChunks,48);
  assert.ok(stats.trees>500);
  assert.ok(stats.detailChunks<stats.totalChunks);
  assert.ok(stats.visibleChunks<=stats.totalChunks);
  map.setSeason('autumn');
  map.dispose();
});
