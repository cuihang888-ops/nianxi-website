import assert from 'node:assert/strict';
import test from 'node:test';
import {bounds} from '../demos/anheli-module-yard/yard.js';
import {homeSites} from '../demos/anheli-module-yard/yard-home-sites.js';
import {routeThroughYard} from '../demos/anheli-module-yard/yard-navigation.js';
import {fieldTerrainBlock,groundHeight,lakeArrival,pondBlocks,shoreApproach,shoreFishingSpot} from '../demos/anheli-module-yard/woodland.js';

const terrainBlocked=(x,z)=>x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ||pondBlocks(x,z);

test('casting is available along separate dry banks and places the float in the lake',()=>{
  const banks=[lakeArrival,{x:-19.4,z:-.1},{x:-25.3,z:-5.9},{x:-31.2,z:-14},{x:-15.5,z:-20},{x:-4.2,z:-13}];
  for(const bank of banks){
    const spot=shoreFishingSpot(bank.x,bank.z);
    assert.ok(spot,JSON.stringify(bank));
    assert.deepEqual({x:spot.x,z:spot.z},bank);
    assert.ok(!terrainBlocked(bank.x,bank.z));
    assert.ok(pondBlocks(spot.bobber.x,spot.bobber.z));
    assert.ok(routeThroughYard(lakeArrival,bank,bounds,terrainBlocked).length);
  }
  assert.equal(shoreFishingSpot(-15.5,-5.9),null);
  assert.equal(shoreFishingSpot(-1.8,4),null);
});

test('a shallow-water tap can guide the player to dry bank but deep and obstructed targets are rejected',()=>{
  const {bobber}=shoreFishingSpot(lakeArrival.x,lakeArrival.z);
  const bank=shoreApproach(bobber.x,bobber.z,terrainBlocked);
  assert.ok(bank);
  assert.ok(shoreFishingSpot(bank.x,bank.z));
  assert.equal(shoreApproach(bobber.x,bobber.z,()=>true),null);
  assert.equal(shoreApproach(-15.5,-5.9,terrainBlocked),null);
});

test('roadside home sites are flat, outside water, and reachable from the existing yard',()=>{
  for(const site of homeSites.filter(home=>home.width)){
    assert.ok(!terrainBlocked(site.front.x,site.front.z));
    assert.ok(routeThroughYard(lakeArrival,site.front,bounds,terrainBlocked).length);
    for(const dx of [-1,1])for(const dz of [-1,1]){
      const x=site.x+dx*site.width/2,z=site.z+dz*site.depth/2;
      assert.ok(!terrainBlocked(x,z));
      assert.equal(groundHeight(x,z),groundHeight(site.x,site.z));
      assert.ok(fieldTerrainBlock(x,z));
    }
  }
});

test('lake water and bank change as distinct seasons without moving the shoreline',async()=>{
  const THREE=await import('three');
  const {addSeasonalWater}=await import('../demos/anheli-module-yard/lake-season-water.js');
  const {addLakeBank}=await import('../demos/anheli-module-yard/lake-bank.js');
  const standard=(options={})=>new THREE.MeshStandardMaterial({roughness:.92,...options});
  function batches(parent,geometry,material,items,{cast=false,receive=true}={}){
    if(!items.length)return undefined;
    const mesh=new THREE.InstancedMesh(geometry,material,items.length);
    const node=new THREE.Object3D();
    const tint=new THREE.Color();
    items.forEach(([x,y,z,sx,sy,sz,yaw,color,pitch=0,roll=0],index)=>{
      node.position.set(x,y,z);
      node.scale.set(sx,sy,sz);
      node.rotation.set(pitch,yaw,roll);
      node.updateMatrix();
      mesh.setMatrixAt(index,node.matrix);
      mesh.setColorAt(index,tint.set(color));
    });
    mesh.castShadow=cast;
    mesh.receiveShadow=receive;
    parent.add(mesh);
    return mesh;
  }
  let seed=4513;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const shorePoint=(angle,radius=1)=>({x:-15.5+Math.cos(angle)*7.4*radius,z:-5.9+Math.sin(angle)*4.75*radius});
  const lakeRadius=(x,z)=>Math.hypot((x+15.5)/7.4,(z+5.9)/4.75);
  const water=addSeasonalWater(new THREE.Group(),{
    level:-.28,shorePoint,waterEdge:1.033,segments:72,lakeRadius,random,batches,standard,
  });
  const states={};
  for(const season of ['spring','summer','autumn','winter']){
    assert.equal(water.setSeason(season),true);
    states[season]=water.seasonState();
  }
  assert.equal(water.setSeason('monsoon'),false);
  assert.ok(states.summer.ripple>states.spring.ripple);
  assert.ok(states.winter.ripple<states.autumn.ripple);
  assert.ok(states.autumn.floatingCount>states.spring.floatingCount);
  assert.ok(states.summer.padScale>states.winter.padScale);
  assert.ok(states.winter.foam>states.summer.foam);

  const bank=addLakeBank({
    group:new THREE.Group(),random,standard,batches,groundHeight,shorePoint,
    pathGap:()=>2,waterLevel:-.28,
  });
  const bankStates={};
  for(const season of ['spring','summer','autumn','winter']){
    assert.equal(bank.setSeason(season),true);
    bankStates[season]=bank.seasonState();
  }
  assert.ok(bankStates.spring.flowerCount>bankStates.winter.flowerCount);
  assert.ok(bankStates.summer.leafScale>bankStates.winter.leafScale);
  assert.ok(bankStates.autumn.headScale>bankStates.spring.headScale);
});
