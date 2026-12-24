import {createVillageRuntime} from '../src/open-world/village/muse-runtime.js';
import {createVillageUI} from './village-ui.js';

export function createGame(context){
 const wxApi=context.wx||(typeof wx!=='undefined'?wx:null),canvas=context.canvas,ctx=canvas.getContext('2d');
 let viewport=context.viewport,paused=true,disposed=false,ui,pinch=0;
 const runtime=createVillageRuntime({canvas,createCanvas:()=>wxApi.createCanvas(),createImage:()=>wxApi.createImage(),
  storage:context.platform.storage,onNotice:()=>{}});
 const world=new Map(),owners=new Map();
 ui=createVillageUI({ctx,getModel:()=>runtime.snapshot(),onMove:(x,z)=>runtime.move(x,-z),onAction:(id,arg)=>runtime.action(id,arg)});
 function reset(){ui.release();runtime.move(0,0);world.clear();owners.clear();pinch=0;}
 function input(event){
  if(disposed)return;const type=event.type,changed=event.changedTouches?.length?event.changedTouches:event.touches||[];
  if(type==='cancel'){reset();runtime.save();return;}
  if(type==='start')for(const p of changed){
   if(ui.handleTouch(type,{touches:[p],changedTouches:[p]}))owners.set(p.id,'ui');
   else {owners.set(p.id,'world');world.set(p.id,{...p,sx:p.x,sy:p.y,moved:false});}
  }
  if(type==='move')for(const p of event.touches||changed){
   if(owners.get(p.id)==='ui')ui.handleTouch(type,{touches:[p],changedTouches:[p]});
   else if(world.has(p.id)){const old=world.get(p.id);world.set(p.id,{...old,...p,moved:old.moved||Math.hypot(p.x-old.sx,p.y-old.sy)>8});}
  }
  if(world.size>=2){const[a,b]=[...world.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(type==='move'&&pinch)runtime.zoom(d/Math.max(1,pinch));pinch=d;for(const p of world.values())p.moved=true;}else pinch=0;
  if(type==='end')for(const p of changed){
   if(owners.get(p.id)==='ui')ui.handleTouch(type,{touches:[],changedTouches:[p]});
   else {const w=world.get(p.id);if(w&&!w.moved)runtime.placeScreen(p.x,p.y);}
   world.delete(p.id);owners.delete(p.id);
  }
  if(type==='end')runtime.save();
 }
 const unsubscribe=context.input.subscribe(input);
 const snapshot=()=>({model:runtime.snapshot(),ui:ui.snapshot()});
 const game={
  resize(v){viewport=v;reset();runtime.resize(v.width,v.height,v.pixelRatio);ui.resize(v);},
  update(dt){if(!paused&&!disposed)runtime.update(dt);},
  render(){if(!disposed){runtime.render();ui.render();}},
  pause(){if(disposed)return;paused=true;reset();runtime.save();},resume(){paused=false;},
  dispose(){if(disposed)return;game.pause();disposed=true;unsubscribe();ui.dispose();runtime.dispose();if(wxApi.__village?.snapshot===snapshot)delete wxApi.__village;}
 };
 if(wxApi.__test)wxApi.__village={snapshot};
 return game;
}
