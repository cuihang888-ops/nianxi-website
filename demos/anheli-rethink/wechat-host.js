import {makeHud} from './wechat-hud.js';
import {trialSave} from './wechat-save.js';

// The first canvas is the display. Textures and the 2D overlay must come later.
const screen=wx.createCanvas();
const createCanvas=()=>wx.createCanvas();
const minimap=createCanvas();minimap.width=132;minimap.height=99;
const hud=makeHud(createCanvas(),minimap);
const storage=trialSave(wx,__RESET_RUILI_PREVIEW__);
const listeners=new Map();
const canvas={
  get width(){return screen.width;},set width(w){if(w!==screen.width)screen.width=w;},
  get height(){return screen.height;},set height(h){if(h!==screen.height)screen.height=h;},
  getContext:(kind,options)=>screen.getContext(kind,options),
  addEventListener(name,fn){
    if(name.startsWith('webgl'))return screen.addEventListener?.(name,fn);
    if(!listeners.has(name))listeners.set(name,new Set());
    listeners.get(name).add(fn);
  },
  removeEventListener(name,fn){
    if(name.startsWith('webgl'))screen.removeEventListener?.(name,fn);
    listeners.get(name)?.delete(fn);
  },
  setPointerCapture(){},
};
function emit(name,event){listeners.get(name)?.forEach(fn=>fn(event));}
function viewport(){
  const info=wx.getWindowInfo?.()||wx.getSystemInfoSync();
  const {windowWidth:width,windowHeight:height,pixelRatio:dpr,screenTop=0}=info;
  let menu;
  try{menu=wx.getMenuButtonBoundingClientRect?.();}catch{}
  const top=Math.max(0,Math.max(menu?.bottom||0,info.safeArea?.top||0,info.statusBarHeight||0)-screenTop)+8;
  const bottom=Math.max(10,height+screenTop-(info.safeArea?.bottom||height));
  const size={width,height,top,bottom,dpr:dpr||1};hud.resize(size);return size;
}

let hidden=false,stopped=false,pending=false,next,gesture=null,renderer;
function stop(error){
  if(stopped)return;
  stopped=true;console.error(error);
  wx.showModal({title:'安和里运行中断',content:'瑞丽试玩 · '+String(error.message||error).slice(0,120),showCancel:false});
}
function pointer(t){return {pointerId:t.identifier,isPrimary:true,clientX:t.clientX,clientY:t.clientY};}
function cancel(){gesture=null;emit('pointercancel',{});emit('touchend',{});}
function touch(type,event){
  if(hidden||stopped)return;
  const touches=event.touches||[],point=event.changedTouches?.[0]||touches[0];
  if(type==='cancel')return cancel();
  if(touches.length>1||gesture?.pinch){
    if(!gesture?.pinch){cancel();gesture={pinch:true};}
    if(touches.length===2)emit('touchmove',{touches});
    else emit('touchend',{});
    if(!touches.length)gesture=null;
    return;
  }
  if(!point)return cancel();
  const {clientX:x,clientY:y}=point;
  if(type==='start'){
    gesture={id:point.identifier,button:hud.hit(x,y),x,y};
    if(!gesture.button)emit('pointerdown',pointer(point));
  }else if(gesture&&gesture.id===point.identifier){
    if(type==='move'){
      if(!gesture.button)emit('pointermove',pointer(point));
      if(Math.hypot(x-gesture.x,y-gesture.y)>10)gesture.moved=true;
    }else{
      const {button,moved}=gesture;gesture=null;
      if(!button)emit(moved?'pointercancel':'pointerup',pointer(point));
      else if(!moved&&button===hud.hit(x,y))hud.click(button);
    }
  }
}
function schedule(){
  if(pending||!next||stopped||hidden)return;
  pending=true;
  const tick=()=>{
    pending=false;
    if(hidden||stopped)return;
    try{renderer.info.reset();next();}catch(error){stop(error);}
  };
  if(screen.requestAnimationFrame)screen.requestAnimationFrame(tick);
  else requestAnimationFrame(tick);
}
export const host={
  ...hud,canvas,minimap,createCanvas,viewport,now:()=>Date.now(),onKey(){},
  onResize(fn){wx.onWindowResize?.(()=>{cancel();fn();});},
  load:storage.load,
  save(key,state){
    try{storage.save(key,state);}catch{hud.toast('微信本机存档失败，请检查剩余空间');}
  },
  nextFrame(fn){next=fn;if(renderer)schedule();},
  ready(trial,world){
    renderer=world.renderer;renderer.info.autoReset=false;
    storage.ready(trial.state());
    for(const name of ['Start','Move','End','Cancel'])wx['onTouch'+name](event=>{
      try{touch(name.toLowerCase(),event);}catch(error){stop(error);}
    });
    wx.onHide(()=>{hidden=true;cancel();});
    wx.onShow(()=>{hidden=false;schedule();});
    if(wx.__test)wx.__ruili={trial,world,hud:hud.snapshot};
    schedule();
  },
};
