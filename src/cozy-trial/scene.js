import {createClaudeCottage,createClaudeVillager} from './claude-three-adapter.js';
import {createFarmSheep} from './farm-sheep-adapter.js';
import {createClaudeGeometry} from '../open-world/street/vendor-claude.js';

export const COZY_SAVE_KEY='anheli-cozy-3d-trial-v1';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(n,f)=>Number.isFinite(n)?n:f;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const HOUSE={x:0,z:-3.6,width:4.2,depth:3.4};
export function cozyBlocked(x,z,r=.23){
  return Math.abs(x)>8.4-r||z>9.4-r||z< -10+r||x< -5.35+r||
    (Math.abs(x-HOUSE.x)<HOUSE.width/2+r&&Math.abs(z-HOUSE.z)<HOUSE.depth/2+r);
}

export function createCozyTrial(THREE,{createCanvas,storage,onNotice=()=>{}}={}){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xdcead9);
  scene.fog=new THREE.Fog(0xdcead9,28,64);
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);
  const legacy=Number(THREE.REVISION)<150;const hemi=new THREE.HemisphereLight(0xfff8e9,0x839772,legacy?.6:1.6);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffebcc,legacy?.45:1.3);sun.position.set(-6,13,8);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-13,right:13,top:15,bottom:-14,near:1,far:40});
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun);
  const root=new THREE.Group();scene.add(root);
  const resources=new Set(),materials=new Map();
  function mat(color,extra={}){const key=String(color)+JSON.stringify(extra);if(!materials.has(key)){const m=new THREE.MeshLambertMaterial({color,...extra});materials.set(key,m);resources.add(m);}return materials.get(key);}
  function mesh(geo,material,x,y,z,parent=root){resources.add(geo);const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function box(w,h,d,c,x,y,z){return mesh(new THREE.BoxGeometry(w,h,d),mat(c),x,y,z);}
  function disc(radius,color,x,z,y=.008,sy=1){const m=mesh(new THREE.CircleGeometry(radius,40),mat(color),x,y,z);m.rotation.x=-Math.PI/2;m.scale.y=sy;m.castShadow=false;return m;}
  const ground=disc(80,0xb4c99b,0,0, -.025);
  // The original delivered cottage and villager keep their exact shared units.
  const house=createClaudeCottage(THREE);house.group.position.set(HOUSE.x,0,HOUSE.z);root.add(house.group);
  house.group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  const playerVisual=createClaudeVillager(THREE),sheepVisual=createFarmSheep(THREE);
  root.add(playerVisual.group,sheepVisual.group);
  let state={version:1,player:{x:-.55,z:2.2},sheep:{x:1.7,z:2.1,following:false},fed:false,petCount:0};
  let saveBlocked=false,saveError='',dirty=false,idleSave=0;
  try{const raw=storage?.getItem(COZY_SAVE_KEY);if(raw){const v=JSON.parse(raw);
    if(v.version!==1||!v.player||!v.sheep||!Number.isFinite(v.player.x)||!Number.isFinite(v.player.z)||!Number.isFinite(v.sheep.x)||!Number.isFinite(v.sheep.z)||!Number.isSafeInteger(v.petCount)||v.petCount<0||typeof v.fed!=='boolean'||typeof v.sheep.following!=='boolean')throw new Error('Invalid preview save');
    if(!cozyBlocked(v.player.x,v.player.z)&&!cozyBlocked(v.sheep.x,v.sheep.z,.49))state={version:1,player:{x:v.player.x,z:v.player.z},sheep:{x:v.sheep.x,z:v.sheep.z,following:v.sheep.following},fed:v.fed,petCount:v.petCount};
    else throw new Error('Invalid preview positions');
  }}catch{saveBlocked=true;saveError='这份试玩存档未能读取，已保护原数据；本次可以临时游玩';}
  const player=state.player,sheep=state.sheep;
  let move={x:0,y:0},width=390,height=844,time=0,response=0,grazing=false,notice='',noticeUntil=0;
  let yaw=.14,pitch=.63,distance=15.5,target=null,disposed=false;
  const focus=new THREE.Vector3(player.x,.9,player.z-1.3),desiredFocus=focus.clone();
  const ray=new THREE.Raycaster(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
  function say(text){notice=text;noticeUntil=time+4.8;onNotice(text);}
  function save(){if(!dirty||saveBlocked||!storage)return !saveBlocked;try{storage.setItem(COZY_SAVE_KEY,JSON.stringify(state));dirty=false;saveError='';return true;}catch{saveError='本机保存失败，请保留当前页面后重试';return false;}}
  function changed(resetIdle=true){dirty=true;if(resetIdle)idleSave=0;}
  function transaction(fn){
    if(saveBlocked){say('原试玩存档已保护，这次互动暂不保存');fn();return true;}
    const prior=JSON.parse(JSON.stringify(state));fn();changed();if(save())return true;
    Object.assign(player,prior.player);Object.assign(sheep,prior.sheep);state.fed=prior.fed;state.petCount=prior.petCount;say(saveError);return false;
  }

  // A quiet, bounded asset yard, not a replacement for Muse's world map.
  disc(3.1,0xa9c589,2.2,2,.005,.86);
  for(let i=0;i<17;i++){
    const t=i/16,z=-1.65+t*11,x=-.1+Math.sin(t*4)*.42;
    const o=disc(.67,0xdcccaa,x,z,.012,.77);o.rotation.z=i*.17;
  }
  // Stream along the edge, with a visible bank that agrees with the boundary.
  box(2.05,.035,25,0xced8b2,-6.45,-.005,-.5);
  box(1.5,.026,25,0x89bfc3,-6.55,.014,-.5);
  const ripples=[];
  for(let i=0;i<17;i++){const o=box(.25+(i%3)*.16,.006,.025,0xc3e0d4,-6.8+(i%3)*.25,.034,-10+i*1.25);o.castShadow=false;ripples.push(o);}
  const source=createClaudeGeometry({groundHeight:()=>0});
  for(const [i,p] of [[0,[-4.1,-6.5,1.6]],[1,[4.8,-6.4,1.8]],[2,[6.5,-1.5,1.45]],[3,[-4.3,6.8,1.65]],[4,[5.8,7.6,1.3]]])source.tree(120+i,...p);
  for(let i=0;i<55;i++){const x=-4.6+(i*1.618%11.8),z=-8.7+(i*2.117%17.5);if(!cozyBlocked(x,z,.5)&&Math.abs(x)>.8)source.tuft(200+i,x,z,.15+(i%3)*.04);}
  const pos=[],col=[];for(const t of source.triangles){pos.push(t.ax,t.ay,t.az,t.bx,t.by,t.bz,t.cx,t.cy,t.cz);col.push(...t.c,...t.c,...t.c);}
  const natureGeo=new THREE.BufferGeometry(),attr=natureGeo.setAttribute||natureGeo.addAttribute;
  attr.call(natureGeo,'position',new THREE.Float32BufferAttribute(pos,3));attr.call(natureGeo,'color',new THREE.Float32BufferAttribute(col,3));natureGeo.computeVertexNormals();
  const natureMat=new THREE.MeshBasicMaterial({vertexColors:THREE.VertexColors===undefined?true:THREE.VertexColors,side:THREE.DoubleSide});resources.add(natureMat);
  const nature=mesh(natureGeo,natureMat,0,0,0);
  // Contact shadows work for the source meshes' unlit painted materials too.
  const shadowTex=(()=>{if(!createCanvas)return null;const cv=createCanvas();cv.width=64;cv.height=64;const g=cv.getContext('2d'),grad=g.createRadialGradient(32,32,2,32,32,32);grad.addColorStop(0,'rgba(56,75,42,.28)');grad.addColorStop(1,'rgba(56,75,42,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(cv);resources.add(tex);return tex;})();
  function shadow(w,d){if(!shadowTex)return new THREE.Group();const m=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});resources.add(m);const o=mesh(new THREE.PlaneGeometry(w,d),m,0,.025,0);o.rotation.x=-Math.PI/2;o.castShadow=false;return o;}
  const playerShadow=shadow(1.2,.8),sheepShadow=shadow(1.7,1.1),homeShadow=shadow(7,5);homeShadow.position.set(0,.02,HOUSE.z);root.add(playerShadow,sheepShadow,homeShadow);
  const flowerMats=[mat(0xf9e6a8),mat(0xf2c7c1),mat(0xfff8e8)];
  const flowerGeo=new THREE.SphereGeometry(.065,5,4);resources.add(flowerGeo);
  for(let i=0;i<47;i++){
    const x=-4.8+(Math.sin(i*7.13)*.5+.5)*11.8,z=-8.3+(Math.sin(i*4.73)*.5+.5)*17;
    if(cozyBlocked(x,z,.5)||Math.abs(x)<1||Math.hypot(x-1.7,z-2.1)<1.3)continue;
    const blossom=new THREE.Group();blossom.position.set(x,0,z);root.add(blossom);
    const stem=mesh(new THREE.CylinderGeometry(.012,.016,.2,3),mat(0x6c9354),0,.1,0,blossom);
    for(let j=0;j<5;j++){const o=new THREE.Mesh(flowerGeo,flowerMats[i%3]);o.position.set(Math.sin(j*1.257)*.067,.23,Math.cos(j*1.257)*.067);o.scale.y=.5;blossom.add(o);}
    const center=new THREE.Mesh(flowerGeo,mat(0xe0b459));center.position.y=.24;center.scale.set(.55,.4,.55);blossom.add(center);
  }
  const marker=mesh(new THREE.RingGeometry(.2,.26,24),mat(0xfff3be,{side:THREE.DoubleSide,transparent:true,opacity:.8}),0,.04,0);marker.rotation.x=-Math.PI/2;marker.visible=false;marker.castShadow=false;
  const heartShape=new THREE.Shape();heartShape.moveTo(0,-.17);heartShape.bezierCurveTo(-.48,.12,-.18,.44,0,.23);heartShape.bezierCurveTo(.18,.44,.48,.12,0,-.17);
  const heart=mesh(new THREE.ShapeGeometry(heartShape),mat(0xeaa29e,{side:THREE.DoubleSide}),0,2,0);heart.visible=false;heart.castShadow=false;
  function moveBody(body,dx,dz,r){
    const nx=body.x+dx,nz=body.z+dz;
    if(!cozyBlocked(nx,nz,r)){body.x=nx;body.z=nz;return true;}
    let moved=false;if(!cozyBlocked(nx,body.z,r)){body.x=nx;moved=true;}if(!cozyBlocked(body.x,nz,r)){body.z=nz;moved=true;}return moved;
  }
  function advance(body,tx,tz,speed,dt,r){const dx=tx-body.x,dz=tz-body.z,l=Math.hypot(dx,dz);if(l<.08)return false;const s=Math.min(speed*dt,l);return moveBody(body,dx/l*s,dz/l*s,r);}
  function syncCamera(dt=1){
    desiredFocus.set(player.x+.5,.9,player.z-1.25);focus.lerp(desiredFocus,dt>=1?1:1-Math.exp(-dt*7));
    const d=distance*(width/height<.8?1.7:1);
    camera.position.set(focus.x+Math.sin(yaw)*Math.cos(pitch)*d,focus.y+Math.sin(pitch)*d,focus.z+Math.cos(yaw)*Math.cos(pitch)*d);
    camera.lookAt(focus);camera.updateMatrixWorld();
  }
  function project(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return{x:(v.x*.5+.5)*width,y:(.5-v.y*.5)*height,visible:v.z>=-1&&v.z<=1};}
  function action(id){
    if(id==='home'){target={x:0,z:HOUSE.z+house.door.approach.z};say('沿小径走回家门口');return true;}
    const near=Math.hypot(player.x-sheep.x,player.z-sheep.z)<=2.25;
    if(id==='follow'){
      if(!near&&!sheep.following){target={x:sheep.x-1,z:sheep.z+.7};say('先走近绵绵，再邀请它跟随');return false;}
      const result=transaction(()=>{sheep.following=!sheep.following;});if(result){response=2;say(sheep.following?'绵绵会慢慢跟在你身边':'绵绵在院子里自由散步');}return result;
    }
    if(id==='pet'||id==='feed'){
      if(!near){target={x:sheep.x-.8,z:sheep.z+.7};say('走近绵绵，再'+(id==='pet'?'摸摸它':'喂它青草'));return false;}
      const result=transaction(()=>{if(id==='pet')state.petCount++;else state.fed=true;});if(result){response=3.2;grazing=id==='feed';say(id==='pet'?'绵绵轻轻蹭了蹭你的手':'绵绵低下头，嚼起了青草');}return result;
    }return false;
  }
  function update(dt){
    if(disposed)return;dt=clamp(finite(dt,0),0,.05);time+=dt;response=Math.max(0,response-dt);
    let dx=0,dz=0;const intensity=Math.hypot(move.x,move.y);
    if(intensity>.08){target=null;dx=Math.cos(yaw)*move.x+Math.sin(yaw)*move.y;dz=-Math.sin(yaw)*move.x+Math.cos(yaw)*move.y;}
    else if(target){dx=target.x-player.x;dz=target.z-player.z;const l=Math.hypot(dx,dz);if(l<.15){target=null;dx=0;dz=0;}else{dx/=l;dz/=l;}}
    const l=Math.hypot(dx,dz),before={...player};let walking=false;
    if(l>.01){walking=moveBody(player,dx/l*2.55*dt*Math.min(1,Math.max(intensity,target?1:0)),dz/l*2.55*dt*Math.min(1,Math.max(intensity,target?1:0)),.23);const facing=Math.atan2(dx,dz);playerVisual.group.rotation.y+=angle(playerVisual.group.rotation.y,facing)*(1-Math.exp(-dt*14));}
    if(walking){changed();marker.visible=!!target;}else{idleSave+=dt;if(idleSave>1.5){save();idleSave=0;}if(target&&l>.01){target=null;marker.visible=false;say('前方是房屋或溪岸，换条小路走走');}}
    const range=Math.hypot(player.x-sheep.x,player.z-sheep.z),priorSheep={x:sheep.x,z:sheep.z};let sheepWalking=false;
    if(response<=0){
      if(sheep.following&&range>1.6)sheepWalking=advance(sheep,player.x,player.z,2.1,dt,.49);
      else if(!sheep.following&&Math.sin(time*.28)>-.5)sheepWalking=advance(sheep,2.1+Math.sin(time*.19)*1.5,2.6+Math.cos(time*.23)*1.15,.38,dt,.49);
      grazing=!sheepWalking;
    }
    const facing=sheepWalking?Math.atan2(sheep.x-priorSheep.x,sheep.z-priorSheep.z):Math.atan2(player.x-sheep.x,player.z-sheep.z);if(sheepWalking||response>0)sheepVisual.group.rotation.y+=angle(sheepVisual.group.rotation.y,facing)*(1-Math.exp(-dt*5));
    playerVisual.group.position.set(player.x,0,player.z);sheepVisual.group.position.set(sheep.x,0,sheep.z);
    playerShadow.position.set(player.x,.025,player.z);sheepShadow.position.set(sheep.x,.026,sheep.z);
    playerVisual.update(dt,walking);sheepVisual.update(dt,{moving:sheepWalking,grazing,responding:response>0&&!grazing});
    if(sheepWalking)changed(false);
    if(target){marker.visible=true;marker.position.set(target.x,.04,target.z);}else marker.visible=false;
    heart.visible=response>0;heart.position.set(sheep.x,sheepVisual.height+.35+Math.sin((3.2-response)*2)*.12,sheep.z);heart.quaternion.copy(camera.quaternion);heart.scale.setScalar(.6+Math.sin(time*4)*.035);
    ripples.forEach((o,i)=>{o.position.x=-6.8+(i%3)*.25+Math.sin(time*.8+i)*.08;});syncCamera(dt);
  }
  function snapshot(){return{version:1,player:{...player},sheep:{...sheep},fed:state.fed,petCount:state.petCount,view:{yaw,pitch,distance},notice:saveError||(time<noticeUntil?notice:''),interaction:Math.hypot(player.x-sheep.x,player.z-sheep.z)<2.25?'绵绵就在身边，摸摸它或喂点青草':'左手走路 · 右手环视 · 双指远近',targets:{sheep:project(sheep.x,.6,sheep.z),door:project(0,1,HOUSE.z+1.72),player:project(player.x,.8,player.z)},assets:{houseWidth:house.footprint.width,doorHeight:house.door.height,playerHeight:playerVisual.height,sheepHeight:sheepVisual.height,houseEnterable:false},save:{blocked:saveBlocked,error:saveError}};}
  function tap(x,y){
    const p=project(sheep.x,.55,sheep.z);if(Math.hypot(x-p.x,y-p.y)<44)return action('pet');
    ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera);const p3=ray.ray.intersectPlane(groundPlane,hit);
    if(!p3||cozyBlocked(p3.x,p3.z,.23)){say('点一块草地散散步，房屋和溪岸会避让');return false;}
    target={x:p3.x,z:p3.z};marker.visible=true;return true;
  }
  syncCamera();update(0);
  return{scene,camera,update,snapshot,tap,action,save,
    resize(w,h){width=Math.max(1,w);height=Math.max(1,h);camera.aspect=width/height;camera.updateProjectionMatrix();syncCamera();},
    setMove(x,y){const l=Math.max(1,Math.hypot(x,y));move={x:finite(x,0)/l,y:finite(y,0)/l};},
    orbit(dx,dy){yaw+=finite(dx,0);pitch=clamp(pitch+finite(dy,0),.25,1.12);syncCamera();},
    zoom(factor){distance=clamp(distance*finite(factor,1),6,22);syncCamera();},
    pause(){move={x:0,y:0};target=null;save();},
    dispose(){if(disposed)return;save();disposed=true;playerVisual.dispose();sheepVisual.dispose();house.dispose();resources.forEach(o=>o.dispose());},
  };
}
