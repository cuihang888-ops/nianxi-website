import test from 'node:test';
import assert from 'node:assert/strict';
import {createVillageRuntime} from '../src/open-world/village/muse-runtime.js';

const KEY='anheli-ruili-village-wechat-v1';
function harness(store=new Map(),{failWrites=false}={}){
  const canvases=[],images=[],writes=[],notices=[];
  let drawingCalls=0,imageCalls=0,fail=failWrites;
  const gradient={addColorStop(){}};
  const context=new Proxy({
    measureText(value){return{width:[...String(value)].length*7};},
    createLinearGradient(){return gradient;},createRadialGradient(){return gradient;},
    drawImage(){drawingCalls++;imageCalls++;},
  },{get:(target,key)=>key in target?target[key]:()=>{drawingCalls++;},set:(target,key,value)=>(target[key]=value,true)});
  const createCanvas=()=>{const canvas={width:0,height:0,getContext:()=>context};canvases.push(canvas);return canvas;};
  const createImage=()=>{
    const image={width:128,height:128};
    Object.defineProperty(image,'src',{set(value){this.source=value;this.onload?.();}});
    images.push(image);return image;
  };
  const runtime=createVillageRuntime({canvas:createCanvas(),createCanvas,createImage,
    storage:{getItem:key=>store.get(key)??null,setItem(key,value){if(fail)throw Error('storage full');writes.push(key);store.set(key,value);}},
    onNotice:message=>notices.push(message)});
  runtime.resize(390,844,2);
  return{runtime,store,canvases,images,writes,notices,fail(value){fail=value;},
    counts:()=>({drawingCalls,imageCalls})};
}
function advance(runtime,seconds){for(let left=seconds;left>1e-6;left-=.025)runtime.update(Math.min(.025,left));}
function approachMarket(runtime){runtime.move(0,-1);advance(runtime,1);runtime.move(0,0);assert.equal(runtime.snapshot().nearMarket,true);}

test('Muse village runs on native Canvas with width-only images and isolated storage',t=>{
  const oldKeys=['ruili-village-v1','anheli-ruili-street-v1:anheli-ruili-fusion-v1:save','anheli-minigame-v2:save'];
  const store=new Map(oldKeys.map(key=>[key,`preserve:${key}`]));
  const h=harness(store);t.after(()=>h.runtime.dispose());
  assert.equal(typeof document,'undefined');assert.equal(typeof window,'undefined');
  assert.equal(h.runtime.snapshot().money,1000);assert.equal(h.runtime.snapshot().loading,false);
  assert.equal(h.images.length,5);assert.ok(h.images.every(im=>im.naturalWidth===undefined));
  h.runtime.render();assert.ok(h.counts().drawingCalls>100);assert.ok(h.counts().imageCalls>0);
  const start=h.runtime.snapshot().player;h.runtime.move(1,0);advance(h.runtime,1);h.runtime.move(0,0);
  const end=h.runtime.snapshot().player;assert.ok(Math.hypot(end.x-start.x,end.z-start.z)>7.5,'one second walking covers eight world units');
  assert.equal(h.runtime.save(),true);assert.deepEqual(new Set(h.writes),new Set([KEY]));
  for(const key of oldKeys)assert.equal(store.get(key),`preserve:${key}`);
  const reopened=harness(store);t.after(()=>reopened.runtime.dispose());
  assert.deepEqual(reopened.runtime.snapshot().owned,h.runtime.snapshot().owned);
  assert.equal('test' in h.runtime,false);assert.equal('teleport' in h.runtime,false);assert.equal('give' in h.runtime,false);
});

test('preview test funds persist once and horse purchase conserves the balance',t=>{
  const h=harness();t.after(()=>h.runtime.dispose());
  assert.equal(h.runtime.action('grant').ok,false,'market transactions need proximity');
  assert.equal(h.runtime.snapshot().money,1000);
  approachMarket(h.runtime);
  assert.equal(h.runtime.action('grant').ok,true);assert.equal(h.runtime.snapshot().money,101000);
  assert.equal(h.runtime.snapshot().owned.testClaimed,true);
  h.runtime.action('grant');assert.equal(h.runtime.snapshot().money,101000,'repeat claim gives no funds');
  assert.equal(h.runtime.action('buyHorse').ok,true);assert.equal(h.runtime.snapshot().money,99800);assert.equal(h.runtime.snapshot().horse.owned,true);
  h.runtime.action('buyHorse');assert.equal(h.runtime.snapshot().money,99800,'repeat purchase spends no funds');
  const reopened=harness(h.store);t.after(()=>reopened.runtime.dispose());
  assert.equal(reopened.runtime.snapshot().money,99800);assert.equal(reopened.runtime.snapshot().owned.testClaimed,true);assert.equal(reopened.runtime.snapshot().horse.owned,true);
});

test('failed storage rolls back an economic action and allows a safe retry',t=>{
  const h=harness();t.after(()=>h.runtime.dispose());approachMarket(h.runtime);assert.equal(h.runtime.save(),true);
  const before=h.runtime.snapshot().owned,raw=h.store.get(KEY);h.fail(true);
  const result=h.runtime.action('grant');assert.equal(result.ok,false);
  assert.deepEqual(h.runtime.snapshot().owned,before);assert.equal(h.store.get(KEY),raw);assert.ok(h.runtime.snapshot().error);
  h.fail(false);assert.equal(h.runtime.action('grant').ok,true);assert.equal(h.runtime.snapshot().money,101000);
});

test('native placement and market resale use the delivered building prices',t=>{
  const h=harness();t.after(()=>h.runtime.dispose());approachMarket(h.runtime);
  h.runtime.select(2); // Delivered shed, 180 coins.
  let built=false;
  for(let y=150;y<730&&!built;y+=30)for(let x=30;x<370&&!built;x+=30)built=h.runtime.placeScreen(x,y).ok;
  assert.equal(built,true,'a legal visible patch accepts a building through screen coordinates');
  assert.equal(h.runtime.snapshot().money,820);assert.equal(h.runtime.snapshot().owned.houses.length,1);
  const before=h.runtime.snapshot().owned;h.fail(true);
  assert.equal(h.runtime.action('sellBuilding','0').ok,false);assert.deepEqual(h.runtime.snapshot().owned,before);
  h.fail(false);assert.equal(h.runtime.action('sellBuilding','0').ok,true);
  assert.equal(h.runtime.snapshot().money,1000);assert.equal(h.runtime.snapshot().owned.houses.length,0);
});

test('corrupt or unsupported village saves are preserved and cannot be overwritten',t=>{
  for(const raw of ['{broken',JSON.stringify({v:2,money:999999})]){
    const h=harness(new Map([[KEY,raw]]));t.after(()=>h.runtime.dispose());
    assert.ok(h.runtime.snapshot().error);assert.equal(h.runtime.save(),false);assert.equal(h.runtime.action('grant').ok,false);
    h.runtime.move(1,0);advance(h.runtime,1);assert.equal(h.store.get(KEY),raw);assert.equal(h.writes.length,0);
  }
});

test('native village disposes its auxiliary Canvas cache',()=>{
  const h=harness();h.runtime.render();assert.ok(h.canvases.length>2);
  h.runtime.dispose();for(const canvas of h.canvases.slice(1)){assert.equal(canvas.width,0);assert.equal(canvas.height,0);}
});
