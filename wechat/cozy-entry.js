import threeModule from './vendor/threejs-miniprogram.cjs';
import {createThreeCanvas} from './platform/three-canvas.js';
import {createCozyTrial} from '../src/cozy-trial/scene.js';
import {createCozyUI} from './cozy-ui.js';

function disposeTree(root) {
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root?.traverse?.(item=>{if(item.geometry)geometries.add(item.geometry);for(const m of Array.isArray(item.material)?item.material:[item.material]){if(!m)continue;materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});
  textures.forEach(value=>value.dispose?.());geometries.forEach(value=>value.dispose?.());materials.forEach(value=>value.dispose?.());
}

export function createGame(context) {
  context.setStage?.('three-scope');
  const canvas=context.three?context.canvas:createThreeCanvas(context.canvas,context.createImage);
  const THREE=context.three||threeModule.createScopedThreejs(canvas);
  let renderer,ui,trial,overlay,texture,unsubscribe,disposed=false,paused=false,elapsed=0,lastDraw=-1;
  let renderStats={calls:0,triangles:0};
  let joyId=null,pinchDistance=0,orbitBlocked=false;
  const fingers=new Map();
  function stopInput(){fingers.clear();joyId=null;pinchDistance=0;orbitBlocked=false;trial?.setMove(0,0);ui?.setJoystick(0,0,false);}
  function resize(viewport){
    stopInput();renderer?.setPixelRatio(Math.min(2,viewport.pixelRatio||1));renderer?.setSize(viewport.width,viewport.height,false);
    trial?.resize(viewport.width,viewport.height);ui?.resize(viewport);lastDraw=-1;
  }
  function input(event){
    if(disposed||paused)return;
    if(event.type==='cancel'){stopInput();return;}
    const touches=event.touches||[],changed=event.changedTouches||[];
    if(event.type==='start'){
      for(const p of changed){
        const button=ui.hit(p.x,p.y);
        const finger={x:p.x,y:p.y,startX:p.x,startY:p.y,moved:false,button,kind:'orbit'};
        if(button)finger.kind='button';
        else if(joyId===null&&ui.isJoystick(p.x,p.y)){joyId=p.id;finger.kind='joy';const v=ui.joystickVector(p.x,p.y);trial.setMove(v.x,v.y);ui.setJoystick(v.x,v.y,true);}
        fingers.set(p.id,finger);
      }
    }
    if(event.type==='move'){
      const free=touches.filter(p=>fingers.get(p.id)?.kind==='orbit');
      if(free.length>=2){
        const distance=Math.hypot(free[0].x-free[1].x,free[0].y-free[1].y);
        if(pinchDistance>0&&distance>4)trial.zoom(pinchDistance/distance);
        pinchDistance=distance;orbitBlocked=true;
        for(const p of free){const f=fingers.get(p.id);f.x=p.x;f.y=p.y;f.moved=true;}
      }else pinchDistance=0;
      for(const p of changed){
        const f=fingers.get(p.id);if(!f)continue;
        if(Math.hypot(p.x-f.startX,p.y-f.startY)>10)f.moved=true;
        if(f.kind==='joy'){const v=ui.joystickVector(p.x,p.y);trial.setMove(v.x,v.y);ui.setJoystick(v.x,v.y,true);}
        else if(f.kind==='orbit'&&free.length===1&&!orbitBlocked){trial.orbit(-(p.x-f.x)*.006,(p.y-f.y)*.006);}
        f.x=p.x;f.y=p.y;
      }
    }
    if(event.type==='end'){
      for(const p of changed){
        const f=fingers.get(p.id);if(!f)continue;
        if(f.kind==='joy'){joyId=null;trial.setMove(0,0);ui.setJoystick(0,0,false);}
        else if(f.kind==='button'&&!f.moved&&ui.hit(p.x,p.y)===f.button)trial.action(f.button);
        else if(f.kind==='orbit'&&!f.moved&&!orbitBlocked)trial.tap(p.x,p.y);
        fingers.delete(p.id);
      }
      if(![...fingers.values()].some(f=>f.kind==='orbit')){orbitBlocked=false;pinchDistance=0;}
    }
    lastDraw=-1;
  }
  try{
    context.setStage?.('renderer');
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    renderer.autoClear=false;if('outputEncoding' in renderer)renderer.outputEncoding=THREE.sRGBEncoding;
    if(renderer.shadowMap){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;}
    context.setStage?.('ui-canvas');ui=createCozyUI(context.createOverlayCanvas());
    context.setStage?.('scene');
    trial=createCozyTrial(THREE,{createCanvas:()=>context.createOverlayCanvas(),storage:context.platform.storage,onNotice:value=>ui.toast(value)});
    overlay=new THREE.Scene();const overlayCamera=new THREE.OrthographicCamera(-1,1,1,-1,-1,1);
    texture=new THREE.CanvasTexture(ui.canvas);texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;
    overlay.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false})));
    unsubscribe=context.input.subscribe(input);resize(context.viewport);
    const game={
      resize,
      update(dt){if(disposed||paused)return;elapsed+=dt;trial.update(dt);},
      render(){if(disposed)return;if(lastDraw<0||elapsed-lastDraw>.12){ui.draw(trial.snapshot());texture.needsUpdate=true;lastDraw=elapsed;}renderer.clear();renderer.render(trial.scene,trial.camera);renderStats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};renderer.clearDepth();renderer.render(overlay,overlayCamera);},
      pause(){paused=true;stopInput();trial.pause?.();trial.save?.();},
      resume(){paused=false;stopInput();lastDraw=-1;},
      snapshot(){return {...trial.snapshot(),ui:ui.snapshot(),stats:{...renderStats}};},
      dispose(){if(disposed)return;disposed=true;stopInput();unsubscribe?.();trial.save?.();trial.dispose();disposeTree(overlay);renderer.dispose();},
    };
    const wxApi=context.wx||(typeof wx!=='undefined'?wx:null);
    if(wxApi?.__test)wxApi.__cozy=game;
    return game;
  }catch(error){unsubscribe?.();try{trial?.dispose();}catch{}disposeTree(overlay);renderer?.dispose();throw error;}
}
