import map from '../../modules/ruili-map/data/ruili-map-data.json';
import economy from '../../wechat/vendor/preview-economy.cjs';
import {createStreetEconomy} from './economy-session.js';
import {createEconomyPanel} from './economy-ui.js';
import {createRuiliMinimap} from './minimap.js';
import {createStreetRenderer} from './renderer.js';
import {createSheepSpriteFactory} from '../../src/open-world/sheep-sprites.js';
import {STREET_HOUSES, routeLength, routeSample} from './assembly-data.js';
import {createHomeMapAssets} from './home-map-house.js';
import {approach, gate, homePath, homeMarker, connectHomeVisit} from './home-visit.js';

const $=id=>document.getElementById(id),canvas=$('world');
let renderer,panel,minimap,elapsed=0,last=0,stopped=false,toastTimer;
const avenue=map.roads.find(road=>road.id==='ruili-avenue');
const lakesideIndex=avenue.points.findIndex(([x])=>x>=-575);
const streetView=routeSample(avenue.points,routeLength(avenue.points.slice(0,lakesideIndex+2))+38);
function notice(message){$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',5500);}
const acceptance=new URLSearchParams(location.search).has('acceptance');
const hasHomeVisit=location.protocol==='http:'||location.protocol==='https:';
const keyPrefix=acceptance?'acceptance:':'';
const storage={getItem:key=>localStorage.getItem(keyPrefix+key),setItem:(key,value)=>localStorage.setItem(keyPrefix+key,value)};
const {progress,tracker}=createStreetEconomy(storage,{map});
// Fresh saves start near the pasture lane in the integrated preview.
if(progress.revision===0&&!progress.state.name&&!progress.state.home&&!progress.error)progress.saveLocation(hasHomeVisit?{x:approach.x,z:approach.z+7}:{x:-480,z:70},0);
const createCanvas = () => document.createElement('canvas');
const homeAssets = createHomeMapAssets(createCanvas);
const ownedSheepSprites = createSheepSpriteFactory(createCanvas);
function billboards(){
  const h=progress.state.home;
  if(!h?.hut)return [];
  return Array.from({length:h.animals},(_,i)=>({id:`own-sheep-${i}`,x:h.x+3.9+(i%4)*.8+Math.sin(elapsed*.3+i)*.25,
    z:h.z+1.5+Math.floor(i/4)*1.1+Math.cos(elapsed*.25+i)*.2,height:1.73,anchorY:.983,canvas:ownedSheepSprites.get({color:i%5,hat:i%3===0?'flower':'none',flip:Math.sin(elapsed*.3+i)<0,variant:i%3})}));
}
function refresh(){
  renderer?.refresh();panel?.refresh();
  $('balance').textContent=progress.state.coins.toLocaleString('zh-CN')+' 安币';
  $('identity').textContent=(progress.state.name?progress.state.name+' · ':'')+(acceptance?'独立验收档':'免费生活试玩 · 本机存档');
}
function result(value){if(value?.ok){refresh();if(value.msg)notice(value.msg);}else notice(value?.error?.message||'这次操作没有完成。');return value;}
function savePosition(position,heading){
  // Eight-second movement checkpoints and immediate stop/lifecycle flushes.
  const value=progress.saveLocation(position,heading);if(!value.ok)notice(value.error.message);
}
renderer=createStreetRenderer({canvas,map,extraPath:hasHomeVisit?homePath:undefined,landmark:hasHomeVisit?homeMarker:undefined,getState:()=>progress.state,getBillboards:billboards,
  getLandmarkFootprint:()=>hasHomeVisit?homeAssets.model(progress.state.home):null,getPlayerBillboard:homeAssets.playerBillboard,createCanvas,
  onSelectSpot:position=>{const settled=result(progress.settle(position));if(settled.ok)renderer.setPlacement(false);},onMove:savePosition,onNotice:notice});
panel=createEconomyPanel({initiallyExpanded:false,root:$('economy-root'),progress,economy,onChange:change=>{refresh();if(change.msg)notice(change.msg);},
  onChooseSpot:()=>{renderer.setPlacement(true);notice('点一块空草地安家；首次成功才扣600安币，再次选址为免费搬家。');},
  onLocateHome:home=>renderer.locate(home.x,home.z+10)});
minimap=createRuiliMinimap({root:$('map-root'),map,getPlayer:()=>renderer.player,getHome:()=>progress.state.home,
  getHouses:()=>renderer.houses,landmark:hasHomeVisit?homeMarker:undefined,onLocate:()=>renderer.focusPlayer?.()});
$('street-view').onclick=()=>{
  if(renderer.locate(streetView.x,streetView.z))renderer.setCamera({yaw:Math.atan2(-streetView.dx,-streetView.dz),pitch:.50,distance:23});
  else notice('沿瑞丽大道可以看到两侧的街屋。');
};
$('lake-view').onclick=()=>{
  const point=routeSample(avenue.points,routeLength(avenue.points.slice(0,lakesideIndex+1))+17);
  if(renderer.locate(point.x,point.z+2.3))renderer.setCamera({yaw:.44,pitch:.40,distance:32});
};
$('home-view').onclick=()=>{const h=progress.state.home;renderer.locate(h?.x??-539,(h?.z??66)+10);};
const times=[{key:'noon',next:'黄昏'},{key:'dusk',next:'夜景'},{key:'night',next:'白天'}];
let timeIndex=0;
$('day-night').onclick=()=>{
  timeIndex=(timeIndex+1)%times.length;
  const time=times[timeIndex];
  renderer.setTime(time.key);
  $('day-night').textContent=time.next;
};
const vector={up:[0,1],down:[0,-1],left:[-1,0],right:[1,0]},pressed=new Map();
function padInput(){const v=[0,0];for(const d of pressed.values()){v[0]+=d[0];v[1]+=d[1];}renderer.moveInput(...v);}
for(const button of $('walkpad').querySelectorAll('button')){
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);pressed.set(e.pointerId,vector[button.dataset.dir]);padInput();};
  const release=e=>{pressed.delete(e.pointerId);padInput();};button.onpointerup=release;button.onpointercancel=release;button.onlostpointercapture=release;
}
canvas.tabIndex = 0;
$('home-approach').hidden = !hasHomeVisit;
const homeVisit = hasHomeVisit ? connectHomeVisit({frame:$('home-scene'),mapScene:$('map-scene'),canvas,renderer,
  enterButton:$('home-enter'),approachButton:$('home-approach'),notice,
  onHouseStyle:style=>{homeAssets.setStyle(style);renderer.refresh();},
  pauseInput:()=>{pressed.clear();renderer.clearInput();}}) : null;
window.__ruiliMapHome = Object.freeze({
  snapshot:()=>({scene:homeVisit?.active?'home':'map',player:{...renderer.player},
    gate:{...gate},camera:renderer.getCamera(),ready:!!homeVisit?.ready}),
});
function resize(){renderer.resize(innerWidth,innerHeight,devicePixelRatio||1);}
addEventListener('resize',resize);addEventListener('blur',()=>{pressed.clear();padInput();});
document.addEventListener('visibilitychange',()=>{tracker.pulse(progress.state.coins,!document.hidden);if(document.hidden){pressed.clear();padInput();}});
tracker.startSession(progress.state.coins,!document.hidden);const pulse=setInterval(()=>tracker.pulse(progress.state.coins,!document.hidden),25000);
function frame(ts){if(stopped)return;const dt=last?Math.min(.05,(ts-last)/1000):0;last=ts;if(!document.hidden&&!homeVisit?.active){
    elapsed+=dt;
    homeVisit?.beforeUpdate();
    renderer.update(dt,elapsed);
    homeVisit?.update();
    renderer.render(elapsed);
    minimap.draw();
  }
  const s=renderer.stats||{};$('scene-state').textContent=`瑞丽大道 · ${s.housesCount??STREET_HOUSES.length}栋街屋 · 行人为NPC`;
  requestAnimationFrame(frame);
}
addEventListener('pagehide',()=>{stopped=true;clearInterval(pulse);tracker.pulse(progress.state.coins,false);homeVisit?.dispose();panel.dispose();minimap.dispose();renderer.dispose();ownedSheepSprites.dispose();homeAssets.dispose();},{once:true});
resize();refresh();$('loading').hidden=true;requestAnimationFrame(frame);
if(progress.error)notice(progress.error.message);else if(homeVisit)notice('湖畔小院在绵绵牧场东侧。点“到小院路口”，沿路走到西门。');
