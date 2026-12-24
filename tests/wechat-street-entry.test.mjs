import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../wechat/street-entry.js';

const flush=()=>new Promise(resolve=>setImmediate(resolve));

function harness(store=new Map(),size={width:390,height:844}){
  let listener=null,drawCalls=0,modalCount=0;
  const canvases=[],writes=[];
  const gradient={addColorStop(){}};
  const drawing=new Proxy({
    measureText(value){return {width:[...String(value)].length*7};},
    createLinearGradient(){return gradient;},createRadialGradient(){return gradient;},
  },{get:(target,key)=>key in target?target[key]:()=>{drawCalls++;},set:(target,key,value)=>(target[key]=value,true)});
  const createCanvas=()=>{const canvas={width:0,height:0,getContext(type){assert.equal(type,'2d');return drawing;}};canvases.push(canvas);return canvas;};
  const wx={__test:true,createCanvas,showModal(options){
    modalCount++;assert.equal(options.editable,true);options.success({confirm:true,content:'微信小满'});
  }};
  const viewport={...size,pixelRatio:2,safeTop:58,safeBottom:12,safeLeft:0,safeRight:0};
  const canvas=createCanvas();
  const game=createGame({wx,canvas,viewport,platform:{storage:{
    getItem:key=>store.get(key)??null,
    setItem(key,value){writes.push(key);store.set(key,value);},
  }},input:{subscribe(callback){assert.equal(listener,null);listener=callback;return()=>{listener=null;};}}});
  game.resize(viewport);game.resume();game.update(.016);game.render();
  const snap=()=>wx.__street.snapshot();
  const emitMulti=(type,touches=[],changedTouches=[])=>{
    assert.ok(listener,'native input remains subscribed');
    listener({type,touches,changedTouches});
  };
  const emit=(type,point={x:0,y:0,id:1})=>{
    emitMulti(type,type==='end'||type==='cancel'?[]:[point],[point]);
  };
  const render=()=>game.render();
  function hit(id){return snap().ui.hitboxes.find(item=>item.id===id&&!item.disabled&&item.h>=12);}
  async function tap(id){
    render();const box=hit(id);assert.ok(box,`visible enabled native button: ${id}`);
    const point={id:1,x:box.x+box.w/2,y:box.y+box.h/2};emit('start',point);emit('end',point);await flush();render();
  }
  async function swipeBody(delta=155){
    const body=snap().ui.body;assert.ok(body,'economic sheet has a scroll body');
    const start={id:7,x:body.x+body.w/2,y:body.y+body.h/2};
    const end={...start,y:start.y-delta};emit('start',start);emit('move',end);emit('end',end);await flush();render();
  }
  async function action(id){
    if(!snap().ui.expanded)await tap('economy');
    // Reopen at the top, then use actual native swipe events to reach each row.
    else {await tap('close');await tap('economy');}
    for(let attempt=0;attempt<12&&!hit(id);attempt++)await swipeBody();
    await tap(id);
  }
  if(snap().scene==='home') {
    const exit=snap().home.buttons.find(item=>item.id==='exit');
    const point={id:21,x:exit.x+exit.width/2,y:exit.y+exit.height/2};
    emit('start',point);emit('end',point);render();
    assert.equal(snap().scene,'map');
  }
  return {game,wx,canvas,canvases,store,writes,snap,emit,emitMulti,render,tap,action,swipeBody,hit,
    counts:()=>({drawCalls,modalCount,subscribed:!!listener}),
    resize(width,height){game.resize({...viewport,width,height});render();},
    stop(){game.dispose();},
  };
}

test('native RuiLi street touch flow buys a home, farms, saves and restores without browser globals',async t=>{
  assert.equal(typeof document,'undefined');assert.equal(typeof window,'undefined');
  const oldKeys=['anheli-ruili-fusion-v1:save','anheli-minigame-v2:save','anheli-farm-v1'];
  const store=new Map(oldKeys.map(key=>[key,`old:${key}`]));
  const first=harness(store);t.after(()=>first.stop());
  assert.equal(first.canvas.width,Math.round(390*1.35));assert.equal(first.canvas.height,Math.round(844*1.35));
  assert.ok(first.counts().drawCalls>100,'scene and native UI actually draw');
  assert.ok(first.snap().stats.housesCount>9);assert.equal(first.snap().state.coins,1000);
  await first.action('name');assert.equal(first.counts().modalCount,1);assert.equal(first.snap().state.name,'微信小满');
  await first.action('settle');assert.equal(first.snap().state.coins,400);
  assert.equal(first.snap().state.home.x,-518);assert.equal(first.snap().state.home.z,48);
  await first.action('hut');await first.action('field');
  assert.equal(first.snap().state.home.hut,true);assert.equal(first.snap().state.home.field,true);
  await first.action('plant');await first.action('sheep');
  assert.equal(first.snap().state.coins,68);assert.equal(first.snap().state.home.animals,1);
  assert.ok(first.snap().state.home.readyAt>Date.now());
  assert.ok(first.canvases.length>1,'owned sheep uses an injected auxiliary Canvas');
  await first.action('supply');assert.equal(first.snap().state.coins,3068);assert.equal(first.snap().state.supplyClaimed,true);
  assert.ok(first.snap().ui.scroll>0,'lower economic controls were reached by swiping');
  const saved=first.snap().state;first.stop();assert.equal(first.counts().subscribed,false);assert.equal(first.wx.__street,undefined);
  for(const auxiliary of first.canvases.slice(1))assert.equal(auxiliary.width,0,'sprite cache releases auxiliary canvases');
  const reopened=harness(store);t.after(()=>reopened.stop());
  assert.deepEqual(reopened.snap().state,saved);assert.equal(reopened.snap().error,null);
  await reopened.tap('economy');
  for(let attempt=0;attempt<12&&!reopened.snap().ui.hitboxes.some(item=>item.id==='supply');attempt++)await reopened.swipeBody();
  assert.equal(reopened.snap().ui.hitboxes.find(item=>item.id==='supply')?.disabled,true,'one-time supply remains consumed after restart');
  assert.equal(reopened.snap().state.coins,3068);
  for(const key of oldKeys){assert.equal(store.get(key),`old:${key}`);assert.ok(!first.writes.includes(key));assert.ok(!reopened.writes.includes(key));}
});

function advance(h,seconds=.4){
  for(let remaining=seconds;remaining>1e-6;remaining-=.025)h.game.update(Math.min(.025,remaining));
  h.render();return h.snap().player;
}

function stickPoint(h,x=0,z=0,id=4){
  const stick=h.snap().ui.joystick;
  assert.ok(stick?.radius>30,'native movement exposes a usable circular joystick');
  return{id,x:stick.x+x*stick.radius,y:stick.y-z*stick.radius};
}

function startStick(h,x=1,z=0,id=4){
  h.emit('start',stickPoint(h,0,0,id));
  const p=stickPoint(h,x,z,id);h.emit('move',p);h.render();return p;
}

test('native joystick turns continuously without lifting and stops on release or cancellation',async t=>{
  const h=harness();t.after(()=>h.stop());
  const start=h.snap().player;startStick(h,1.5,0);
  const right=advance(h,.4);
  assert.ok(Math.hypot(right.x-start.x,right.z-start.z)>.7,'held joystick moves the avatar');
  const upPoint=stickPoint(h,0,1.5);h.emit('move',upPoint);h.render();
  assert.ok(h.snap().ui.joystick.input.z>.9,'same finger slides to a new heading');
  assert.ok(Math.abs(h.snap().ui.joystick.input.x)<.01);
  const up=advance(h,.4),a={x:right.x-start.x,z:right.z-start.z},b={x:up.x-right.x,z:up.z-right.z};
  assert.ok(Math.abs(a.x*b.x+a.z*b.z)<Math.hypot(a.x,a.z)*Math.hypot(b.x,b.z)*.2,'world travel follows the new joystick direction');
  assert.ok(Number.isFinite(up.screen.x)&&Number.isFinite(up.screen.y));
  h.emit('end',upPoint);const stopped=advance(h,.3);
  assert.equal(stopped.x,up.x);assert.equal(stopped.z,up.z);
  assert.equal(h.snap().state.player.x,stopped.x,'released movement is persisted');
  const point=startStick(h,-1.5,0);const moving=advance(h,.2);
  h.emit('cancel',point);const cancelled=advance(h,.3);
  assert.equal(cancelled.x,moving.x);assert.equal(cancelled.z,moving.z);
  assert.equal(h.snap().state.player.z,cancelled.z,'cancelled movement is persisted');
  assert.equal(h.snap().ui.joystick.active,false);
  h.game.pause();h.game.update(60);assert.equal(h.snap().player.x,cancelled.x);
});

test('native joystick supports gentle movement and diagonal travel without a speed bonus',t=>{
  function distance(x,z){
    const h=harness();t.after(()=>h.stop());
    const start=h.snap().player;startStick(h,x,z);const end=advance(h,.4);
    return Math.hypot(end.x-start.x,end.z-start.z);
  }
  const full=distance(1.5,0),diagonal=distance(1.5,1.5),gentle=distance(.4,0),deadZone=distance(.03,0);
  assert.ok(full>.7);
  assert.ok(Math.abs(diagonal-full)<.03,'diagonal is normalized to the same walking speed');
  assert.ok(gentle>0&&gentle<full*.65,'small tilts move more slowly');
  assert.equal(deadZone,0,'resting-thumb jitter does not move the player');
});

test('native movement and camera use separate fingers without swallowing orbit or releasing the joystick',t=>{
  const h=harness();t.after(()=>h.stop());
  const stick=startStick(h,1.5,0),cameraBefore=h.snap().camera;
  const cameraStart={id:9,x:270,y:390},cameraEnd={id:9,x:310,y:405};
  h.emitMulti('start',[stick,cameraStart],[cameraStart]);
  h.emitMulti('move',[stick,cameraEnd],[cameraEnd]);h.render();
  const turned=h.snap().camera;
  assert.ok(Math.abs(turned.yaw-cameraBefore.yaw)>.05,'right-hand drag rotates while the left joystick is held');
  assert.equal(turned.distance,cameraBefore.distance,'joystick finger is not mistaken for a pinch finger');
  assert.equal(h.snap().ui.joystick.active,true);
  h.emitMulti('end',[stick],[cameraEnd]);
  const before=h.snap().player,after=advance(h,.4);
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>.7,'releasing camera finger keeps walking');
  assert.deepEqual(h.snap().camera,turned,'camera remains still after its finger is released');
  h.emit('end',stick);const stopped=advance(h,.2);
  assert.equal(stopped.x,after.x);assert.equal(stopped.z,after.z);
});

test('native pinch zoom excludes joystick touches and leaves continuous walking intact',t=>{
  const h=harness();t.after(()=>h.stop());
  const stick=startStick(h,1.5,0),first={id:8,x:235,y:380},second={id:9,x:295,y:380},wider={...second,x:335};
  h.emitMulti('start',[stick,first],[first]);
  h.emitMulti('start',[stick,first,second],[second]);
  const before=h.snap().camera;
  h.emitMulti('move',[stick,first,wider],[wider]);h.render();
  const zoomed=h.snap().camera;
  assert.ok(zoomed.distance<before.distance-1,'two free camera fingers zoom independently of joystick');
  assert.equal(zoomed.yaw,before.yaw);
  assert.equal(h.snap().ui.joystick.active,true);
  h.emitMulti('end',[stick,first],[wider]);
  h.emitMulti('end',[stick],[first]);
  const start=h.snap().player,end=advance(h,.3);
  assert.ok(Math.hypot(end.x-start.x,end.z-start.z)>.5,'ending pinch does not stop the movement finger');
  h.emit('end',stick);advance(h,.1);
  assert.equal(h.snap().ui.joystick.active,false);
});

test('opening the economic sheet, resizing and pausing all release held native movement',async t=>{
  const h=harness();t.after(()=>h.stop());
  const stick=startStick(h,1.5,0);advance(h,.15);
  const box=h.hit('economy'),button={id:12,x:box.x+box.w/2,y:box.y+box.h/2};
  h.emitMulti('start',[stick,button],[button]);h.emitMulti('end',[stick],[button]);await flush();h.render();
  assert.equal(h.snap().ui.expanded,true);assert.equal(h.snap().ui.joystick.active,false);
  const opened=h.snap().player,still=advance(h,.3);assert.equal(still.x,opened.x);assert.equal(still.z,opened.z);
  await h.tap('close');startStick(h,1.5,0);advance(h,.1);h.resize(320,568);
  const resized=h.snap().player;advance(h,.2);assert.equal(h.snap().player.x,resized.x);assert.equal(h.snap().ui.joystick.active,false);
  startStick(h,1.5,0);advance(h,.1);h.game.pause();h.game.resume();
  const resumed=h.snap().player;advance(h,.2);assert.equal(h.snap().player.x,resumed.x);assert.equal(h.snap().player.z,resumed.z);
});

test('native street UI keeps actionable hitboxes in narrow, phone and landscape viewports',async t=>{
  const h=harness();t.after(()=>h.stop());
  for(const [width,height]of [[320,568],[390,844],[844,390]]){
    h.resize(width,height);
    for(const expanded of [false,true]){
      if(h.snap().ui.expanded!==expanded)await h.tap('economy');
      h.render();const ui=h.snap().ui;
      assert.ok(ui.hitboxes.length>0);
      for(const box of ui.hitboxes){
        assert.ok(box.x>=0&&box.y>=0,`${width} ${box.id} begins within screen`);
        assert.ok(box.w>0&&box.h>0,`${width} ${box.id} has positive area`);
        assert.ok(box.x+box.w<=width+.01,`${width} ${box.id} fits horizontally`);
        assert.ok(box.y+box.h<=height-12+.01,`${width} ${box.id} avoids bottom safe area`);
      }
      if(expanded){await h.swipeBody();assert.ok(h.snap().ui.scroll>0,'economic controls can scroll');}
    }
  }
});
