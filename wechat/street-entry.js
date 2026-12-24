import Economy from './vendor/preview-economy.cjs';
import map from '../src/open-world/vendor/ruili-map-data.cjs';
import {createStreetRenderer} from '../src/open-world/street/renderer.js';
import {createStreetEconomy} from '../src/open-world/street/economy-session.js';
import {createSheepSpriteFactory} from '../src/open-world/sheep-sprites.js';
import {routeLength,routeSample} from '../src/open-world/street/assembly-data.js';
import {createHomeMapAssets} from '../src/ruili-home/map-assets.js';
import {gate,approach,homePath,homeMarker} from '../src/ruili-home/map-entry.js';
import {HOME_COMPONENT_LAYOUT} from '../src/ruili-home/layout.js';
import {createRuiliWechatHome} from './ruili-home.js';
import {createStreetUI} from './street-ui.js';
import {createStreetMinimap} from './street-minimap.js';

/** Native host for the exact RuiLi street assembly; no browser DOM or WebView. */
export function createGame(context){
  const wxApi=context.wx||(typeof wx!=='undefined'?wx:null),canvas=context.canvas,ctx=canvas.getContext('2d');
  let viewport=context.viewport,elapsed=0,pulseAt=0,paused=true,disposed=false,placing=false,ui,minimap,renderer,gesture=null,sessionStarted=false;
  const {progress,tracker}=createStreetEconomy(context.platform.storage,{map});
  const createCanvas=()=>wxApi.createCanvas();
  const sprites=createSheepSpriteFactory(createCanvas);
  const homeAssets=createHomeMapAssets(createCanvas);
  let scene='map';
  const avenue=map.roads.find(road=>road.id==='ruili-avenue');
  const lakesideIndex=avenue.points.findIndex(([x])=>x>=-575);
  const streetView=routeSample(avenue.points,routeLength(avenue.points.slice(0,lakesideIndex+2))+38);
  const lakeView=routeSample(avenue.points,routeLength(avenue.points.slice(0,lakesideIndex+1))+17);
  let returnPosition={x:gate.x-1.35,z:gate.z};
  let selectedStyle='dai_stilt';
  const firstVisit=progress.revision===0&&!progress.error&&!progress.state.name&&!progress.state.home;
  let welcomePending=firstVisit;
  if(firstVisit)progress.saveLocation({x:approach.x,z:approach.z+7},0);
  const notice=message=>ui?.toast(message);
  function saved(result){
    if(result?.ok){renderer?.refresh();if(result.msg)notice(result.msg);}
    else if(result?.ok===false)notice(result.error?.message||'本次操作没有保存。');
    return result;
  }
  function saveLocation(position=renderer.player,heading=renderer.player.heading){
    const result=progress.saveLocation({x:position.x,z:position.z},heading);if(!result.ok)notice(result.error.message);return result;
  }
  function sheep(){const h=progress.state.home;if(!h?.hut)return[];
    return Array.from({length:h.animals},(_,i)=>({id:`owned-${i}`,x:h.x+3.9+(i%4)*.8+Math.sin(elapsed*.3+i)*.25,
      z:h.z+1.5+Math.floor(i/4)*1.1+Math.cos(elapsed*.25+i)*.2,height:1.73,anchorY:.983,canvas:sprites.get({color:i%5,hat:i%3===0?'flower':'none',flip:Math.sin(elapsed*.3+i)<0,variant:i%3})}));
  }
  renderer=createStreetRenderer({canvas,map,createCanvas,mobile:true,extraPath:homePath,landmark:homeMarker,
    getLandmarkFootprint:()=>homeAssets.model(progress.state.home),getPlayerBillboard:homeAssets.playerBillboard,getState:()=>progress.state,getBillboards:sheep,interactive:false,eventWindow:null,eventDocument:null,onMove:saveLocation,onNotice:notice});
  const nearbyGate=()=>Math.hypot(renderer.player.x-gate.x,renderer.player.z-gate.z)<=2.6;
  const yard=createRuiliWechatHome({canvas,createCanvas,onExit({position,styleId,goal}){
    selectedStyle=styleId;
    homeAssets.setStyle(styleId);
    const target=position||returnPosition;
    renderer.locate(target.x,target.z)||renderer.locate(approach.x,approach.z);
    renderer.refresh();
    renderer.resize(viewport.width,viewport.height,viewport.pixelRatio);
    scene='map';
    resetTouches();
    if(goal==='settle')ui.open();
  }});
  function enterYard(position=renderer.player,welcome=false){
    if(scene!=='map'||placing||ui.snapshot().expanded)return {ok:false};
    ui.handleTouch('cancel',{});
    minimap.handleTouch('cancel',{});
    renderer.clearInput();
    resetTouches();
    const half=HOME_COMPONENT_LAYOUT.entrance.width/2;
    const z=Math.min(gate.z+half,Math.max(gate.z-half,position.z));
    returnPosition={x:gate.x-1.35,z};
    yard.enter({x:gate.x,z},selectedStyle,{welcome});
    scene='home';
    return {ok:true};
  }
  function farmAction(){
    const home=progress.state.home;
    if(!home?.hut)return null;
    const player=renderer.player;
    const now=Date.now();
    if(home.field&&Math.hypot(player.x-home.x+3,player.z-home.z-3)<=5){
      if(!home.crop)return {id:'plant',label:'播种萝卜'};
      if(now>=home.readyAt)return {id:'harvest',label:'收获萝卜'};
    }
    if(home.animals&&now-home.produceAt>=Economy.HOME.PRODUCE_INTERVAL.sheep*1000&&Math.hypot(player.x-home.x-5,player.z-home.z-3)<=4){
      return {id:'collect',label:'收取羊毛'};
    }
    return null;
  }
  function settle(point){const result=saved(progress.settle(point));if(result.ok){placing=false;renderer.setPlacement(false);renderer.locate(point.x,point.z+10);}return result;}
  ui=createStreetUI({ctx,wx:wxApi,getState:()=>progress.state,onName:name=>saved(progress.register(name)),
    onAction:id=>saved(progress.action(id)),onSettle:settle,onMoveInput:(x,z)=>renderer.moveInput(x,z),
    onChooseSpot:()=>{placing=true;renderer.setPlacement(true);return{ok:true,msg:'点空草地安家；成功后才扣600安币。'};},
    getCanEnterYard:()=>!placing&&nearbyGate(),onEnterYard:()=>nearbyGate()?enterYard():{ok:false},
    onVisitYard:()=>enterYard(gate,true),
    getFarmAction:()=>placing?null:farmAction(),
    onFarmAction:id=>farmAction()?.id===id?saved(progress.action(id)):{ok:false,error:{message:'走近菜地或羊群再试。'}},
    onTravel:id=>{
      const h=progress.state.home;
      const point=id==='street'?streetView:id==='lake'?{x:lakeView.x,z:lakeView.z+2.3}:id==='approach'?approach:{x:h?.x??approach.x,z:(h?.z??66)+10};
      const ok=renderer.locate(point.x,point.z);
      if(!ok)return{ok:false,error:{message:'这里暂时无法落脚。'}};
      if(id==='approach')renderer.setCamera({yaw:0,distance:36});
      if(id==='street')renderer.setCamera({yaw:Math.atan2(-streetView.dx,-streetView.dz),pitch:.5,distance:23});
      if(id==='lake')renderer.setCamera({yaw:.44,pitch:.4,distance:32});
      return id==='approach'?{ok:true,msg:'沿土路向右走到小院西门。'}:{ok:true};
    },
    onTime:key=>({ok:renderer.setTime(key)}),onCamera:id=>{if(id==='focus')renderer.focusPlayer();else renderer.zoom(id==='zoomIn'?.8:1.25);return{ok:true};}});
  minimap=createStreetMinimap({ctx,map,getPlayer:()=>renderer.player,getHome:()=>progress.state.home,getHouses:()=>renderer.houses,landmark:homeMarker,onFocus:()=>renderer.focusPlayer()});
  // Capture each finger independently: a held joystick must not consume a
  // second finger's camera gesture or be included in the camera pinch pair.
  const touchOwners=new Map(),worldTouches=new Map();
  const pointId=p=>p.id??p.identifier??0;
  const onePoint=p=>({touches:[p],changedTouches:[p]});
  function resetTouches(){touchOwners.clear();worldTouches.clear();gesture=null;}
  function rebaseCamera(){
    const points=[...worldTouches.values()];
    if(points.length>1){const[a,b]=points;gesture={kind:'pinch',ids:[pointId(a),pointId(b)],distance:Math.hypot(a.x-b.x,a.y-b.y),moved:true};}
    else if(points.length){const p=points[0];gesture={kind:'orbit',id:pointId(p),x:p.x,y:p.y,sx:p.x,sy:p.y,moved:false};}
    else gesture=null;
  }
  function input(event){
    if(disposed||paused)return;
    if(scene==='home'){yard.input(event);return;}
    const phase=event.type;
    if(phase==='cancel'){ui.handleTouch(phase,event);minimap.handleTouch(phase,event);renderer.clearInput();resetTouches();return;}
    const changed=event.changedTouches?.length?event.changedTouches:event.touches||[];
    if(phase==='start'){
      for(const p of changed){const id=pointId(p);if(touchOwners.has(id))continue;
        if(ui.handleTouch('start',onePoint(p))){touchOwners.set(id,'ui');continue;}
        if(ui.snapshot().expanded){touchOwners.set(id,'blocked');continue;}
        const mm=minimap.snapshot(),r=mm.rect,inMap=p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
        if(inMap){if(!mm.captured)minimap.handleTouch('start',onePoint(p));touchOwners.set(id,mm.captured?'blocked':'minimap');continue;}
        touchOwners.set(id,'world');worldTouches.set(id,p);
      }
      rebaseCamera();return;
    }
    // UI gets only its captured points, even when both fingers are present in
    // the platform's touches array. Crossing a button never changes ownership.
    const points=phase==='move'?event.touches||changed:changed;
    for(const p of points){const id=pointId(p),owner=touchOwners.get(id);
      if(owner==='ui')ui.handleTouch(phase,{touches:phase==='end'?[]:[p],changedTouches:[p]});
      else if(owner==='minimap')minimap.handleTouch(phase,{touches:phase==='end'?[]:[p],changedTouches:[p]});
      else if(owner==='world')worldTouches.set(id,p);
    }
    if(ui.snapshot().expanded){
      for(const[id,owner]of touchOwners)if(owner==='world'){touchOwners.set(id,'blocked');worldTouches.delete(id);}
      gesture=null;
    }
    if(scene==='home')return;
    if(phase==='move'&&worldTouches.size){
      const world=[...worldTouches.values()];
      if(world.length>1){const[a,b]=world,distance=Math.hypot(a.x-b.x,a.y-b.y);
        if(gesture?.kind==='pinch')renderer.zoom(gesture.distance/Math.max(10,distance));
        gesture={kind:'pinch',distance,moved:true};
      }else{const p=world[0];
        if(gesture?.kind!=='orbit'||gesture.id!==pointId(p))rebaseCamera();
        gesture.moved ||= Math.hypot(p.x-gesture.sx,p.y-gesture.sy)>5;
        if(gesture.moved)renderer.orbit(p.x-gesture.x,p.y-gesture.y);gesture.x=p.x;gesture.y=p.y;
      }
    }else if(phase==='end'){
      for(const p of changed){const id=pointId(p);
        if(touchOwners.get(id)==='world'&&placing&&gesture?.kind==='orbit'&&!gesture.moved&&gesture.id===id){const ground=renderer.pickGround(p.x,p.y);if(ground)settle(ground);}
        touchOwners.delete(id);worldTouches.delete(id);
      }
      rebaseCamera();
    }
  }
  const unsubscribe=context.input.subscribe(input);
  const snapshot=()=>({scene,home:yard.snapshot(),state:JSON.parse(JSON.stringify(progress.state)),placing,player:{...renderer.player,screen:renderer.projectPoint(renderer.player.x,0,renderer.player.z)},
    stats:{...renderer.stats},camera:renderer.getCamera(),ui:ui.snapshot(),minimap:minimap.snapshot(),error:progress.error,saveRevision:progress.revision});
  const game={
    resize(value){viewport=value;renderer.clearInput();renderer.resize(value.width,value.height,value.pixelRatio);ui.resize(value);minimap.resize(value);yard.resize(value);resetTouches();},
    update(dt){
      if(paused||disposed)return;
      elapsed+=dt;
      if(scene==='home')yard.update(dt);
      else {
        const previous={...renderer.player};
        renderer.update(dt,elapsed);
        const {x,z}=renderer.player;
        if(previous.x<gate.x&&x>=gate.x){
          const crossingZ=previous.z+(z-previous.z)*(gate.x-previous.x)/(x-previous.x);
          if(Math.abs(crossingZ-gate.z)<=HOME_COMPONENT_LAYOUT.entrance.width/2)enterYard({x:gate.x,z:crossingZ});
        }
      }
      if(elapsed-pulseAt>=25){tracker.pulse(progress.state.coins,true);pulseAt=elapsed;}
    },
    render(){if(disposed)return;if(scene==='home'){yard.render();return;}renderer.render(elapsed);if(!ui.snapshot().expanded)minimap.render();ui.render(elapsed);},
    pause(){if(disposed)return;paused=true;yard.pause();renderer.clearInput();ui.handleTouch('cancel',{});minimap.handleTouch('cancel',{});resetTouches();tracker.pulse(progress.state.coins,false);},
    resume(){
      if(disposed)return;
      paused=false;
      if(!sessionStarted){tracker.startSession(progress.state.coins,true);sessionStarted=true;}
      else tracker.pulse(progress.state.coins,true);
      if(welcomePending){welcomePending=false;enterYard(gate,true);}
    },
    dispose(){if(disposed)return;game.pause();disposed=true;unsubscribe();renderer.dispose();ui.dispose();minimap.dispose();yard.dispose();homeAssets.dispose();sprites.dispose();if(wxApi.__street?.snapshot===snapshot)delete wxApi.__street;},
  };
  if(wxApi.__test)wxApi.__street={snapshot,ui,minimap};
  if(progress.error)notice(progress.error.message);else notice('点“小院路口”去湖畔小院，或到瑞丽大道看新街景。');
  return game;
}
