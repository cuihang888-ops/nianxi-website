import test from 'node:test';
import assert from 'node:assert/strict';
import {HOME_COMPONENT_LAYOUT,createHomeEnvironmentModel} from '../src/ruili-home/layout.js';
import {FUSION_MAP_LAYOUT} from '../src/open-world/fusion-map-layout.js';

test('home environment uses the reserved RuiLi parcel and relocates every component without changing local geometry',()=>{
  const mapBefore=JSON.stringify(FUSION_MAP_LAYOUT),base=createHomeEnvironmentModel(),moved=createHomeEnvironmentModel({origin:{x:120,z:-80}});
  assert.deepEqual(base.origin,{x:-518,z:48});
  assert.deepEqual(base.bounds,{minX:-533,maxX:-503,minZ:32,maxZ:64});
  assert.deepEqual(HOME_COMPONENT_LAYOUT.house.footprint,{w:7,d:4.6,width:7,depth:4.6});
  assert.equal(base.beds.length,4);assert.equal(base.house.styleId,'dai_stilt');assert.equal(base.house.tier,1);assert.equal(base.house.enterable,false);
  const ids=new Set(base.components.map(value=>value.id));assert.equal(ids.size,base.components.length);
  assert.deepEqual(base.components.map(value=>value.id),moved.components.map(value=>value.id));
  const samePoint=(a,b)=>{assert.ok(Math.abs(a.x-b.x)<1e-9);assert.ok(Math.abs(a.z-b.z)<1e-9);};
  const inside=point=>point.x>=base.bounds.minX&&point.x<=base.bounds.maxX&&point.z>=base.bounds.minZ&&point.z<=base.bounds.maxZ;
  for(let i=0;i<base.components.length;i++){
    const a=base.components[i],b=moved.components[i];assert.deepEqual(a.local,b.local);
    if(a.points){for(let k=0;k<a.points.length;k++){assert.ok(inside(a.points[k]));samePoint(base.worldToLocal(a.points[k]),moved.worldToLocal(b.points[k]));}}
    else {assert.ok(inside(a));if(a.width&&a.depth){assert.ok(inside({x:a.x-a.width/2,z:a.z-a.depth/2}));assert.ok(inside({x:a.x+a.width/2,z:a.z+a.depth/2}));}assert.ok(Math.abs(b.x-a.x-638)<1e-9);assert.ok(Math.abs(b.z-a.z+128)<1e-9);samePoint(base.worldToLocal(a.world),{x:a.local.x,z:a.local.z});}
  }
  for(const p of [{x:0,z:0},{x:-15,z:-16},{x:15,z:16},{x:1.25,z:-7.5,y:2}])assert.deepEqual(base.worldToLocal(base.localToWorld(p)),p);
  assert.deepEqual(base.house.drawing,moved.house.drawing);
  assert.equal(base.animalZone.gate.x-base.origin.x,4);assert.equal(moved.animalZone.gate.x-moved.origin.x,4);
  assert.equal(base.entrance.x,base.bounds.minX);
  assert.equal(JSON.stringify(FUSION_MAP_LAYOUT),mapBefore,'source map remains untouched');
  assert.throws(()=>createHomeEnvironmentModel({origin:{x:NaN,z:0}}),TypeError);
});
