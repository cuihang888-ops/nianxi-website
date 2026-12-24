import * as THREE from 'three';
import {createHouseModel} from './house-model.js';
import {houseChoices} from './houses.js';
import {createVillager,createLamb} from './figures.js';
import {createLivestockModel} from './livestock-models.js';
import {createFields} from './field-models.js';
import {createWoodland,groundHeight,surveySurfaceHeight} from './woodland.js';
import {marketCenter} from './ruili-street.js';
import {createVacantSign} from './ruili-street-model.js';
import {createYardNameplate} from './nameplates.js';
import {createBigMap} from './big-map-model.js';
import {villagers as basinVillagers,villagerDisplayName} from './villagers.js';

const entryYaw=.40;
const entryPitch=.54;
const worldDistance=37;
const ray=new THREE.Raycaster();
const cursor=new THREE.Vector2();
const point=new THREE.Vector3();
const target=new THREE.Vector3();
const colorSpace=THREE.SRGBColorSpace;
const fishingActive=cast=>cast?.phase==='waiting'||cast?.phase==='bite';

const skyStops=[
  [0,'#283c59','#8da6df','#a3b6ef',1.12,.58],
  [5,'#344665','#90abdf','#a8bbf1',1.16,.62],
  [7,'#edbd98','#ffe7c5','#ffc891',1.52,2.3],
  [10,'#cbd9ad','#eaf2e2','#ffe4b4',1.66,2.57],
  [16,'#cbd9ad','#eaf2e2','#ffe4b4',1.66,2.57],
  [18.7,'#e2a58d','#d9bed4','#ffae75',1.26,2.31],
  [20.7,'#364763','#90a9df','#a5b6ee',1.18,.62],
  [24,'#283c59','#8da6df','#a3b6ef',1.12,.58],
].map(([hour,sky,ambient,sun,fill,key])=>({hour,sky:new THREE.Color(sky),ambient:new THREE.Color(ambient),sun:new THREE.Color(sun),fill,key}));

function lighting(scene) {
  const ambient=new THREE.HemisphereLight('#eaf2e2','#626d60',1.66);
  scene.add(ambient);
  const sunlight=new THREE.DirectionalLight('#ffe4b4',2.57);
  sunlight.position.set(-13,22,10);
  sunlight.target.position.set(0,0,-2);
  sunlight.castShadow=true;
  sunlight.shadow.mapSize.set(2048,2048);
  sunlight.shadow.camera.left=-30;
  sunlight.shadow.camera.right=30;
  sunlight.shadow.camera.bottom=-30;
  sunlight.shadow.camera.top=30;
  sunlight.shadow.camera.near=1;
  sunlight.shadow.camera.far=95;
  sunlight.shadow.normalBias=.039;
  sunlight.shadow.bias=-.00014;
  sunlight.shadow.radius=4;
  scene.add(sunlight,sunlight.target);
  return {ambient,sunlight};
}

function createFishingVisual(scene) {
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.022,.035,1,7),
    new THREE.MeshStandardMaterial({color:'#ad7951',roughness:.88}));
  const float=new THREE.Group();
  float.add(new THREE.Mesh(new THREE.SphereGeometry(.1,10,8),
    new THREE.MeshStandardMaterial({color:'#eb805e',roughness:.56,emissive:'#bb4929',emissiveIntensity:.16})));
  const tip=new THREE.Mesh(new THREE.SphereGeometry(.069,8,6),
    new THREE.MeshStandardMaterial({color:'#f3df9f',roughness:.84,emissive:'#e5ad5b',emissiveIntensity:.1}));
  tip.position.y=.067;
  float.add(tip);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.79,1,30).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:'#ddf0cf',side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  const lineGeometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(9),3);
  lineGeometry.setAttribute('position',positions);
  const line=new THREE.Line(lineGeometry,new THREE.LineBasicMaterial({color:'#fff3d8',transparent:true,opacity:.7}));
  line.frustumCulled=false;
  const group=new THREE.Group();
  group.add(rod,float,line,ring);
  group.visible=false;
  scene.add(group);
  const handle=new THREE.Vector3(),rodTip=new THREE.Vector3(),axis=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  return (player,cast,time)=>{
    group.visible=fishingActive(cast);
    if(!group.visible)return;
    const {bobber}=cast.spot;
    const heading=player.heading;
    const dx=Math.sin(heading),dz=Math.cos(heading);
    const y=groundHeight(player.x,player.z);
    const bite=cast.phase==='bite';
    handle.set(player.x+dx*.20+dz*.18,y+.95,player.z+dz*.20-dx*.18);
    rodTip.set(handle.x+dx*1.22,y+1.83+Math.sin(time*2)*.028,handle.z+dz*1.22);
    axis.subVectors(rodTip,handle);
    rod.position.copy(handle).lerp(rodTip,.5);
    rod.scale.y=axis.length();
    rod.quaternion.setFromUnitVectors(up,axis.normalize());
    float.position.set(bobber.x,-.226+Math.sin(time*(bite?12:2))*(bite?.056:.012),bobber.z);
    positions.setXYZ(0,rodTip.x,rodTip.y,rodTip.z);
    positions.setXYZ(1,(rodTip.x+bobber.x)*.5,(rodTip.y+float.position.y)*.38,(rodTip.z+bobber.z)*.5);
    positions.setXYZ(2,bobber.x,float.position.y,bobber.z);
    positions.needsUpdate=true;
    const wave=(time*(bite?2:.63))%1;
    ring.position.set(bobber.x,-.265,bobber.z);
    ring.scale.setScalar(.1+wave*(bite?.68:.39));
    ring.material.opacity=(1-wave)*(bite?.9:.51);
  };
}

function makeContactShadow(radius,createCanvas) {
  const paper=createCanvas();
  paper.width=paper.height=64;
  const ctx=paper.getContext('2d');
  const shade=ctx.createRadialGradient(32,32,4,32,32,32);
  shade.addColorStop(0,'#20372b69');
  shade.addColorStop(.47,'#20372b44');
  shade.addColorStop(1,'#20372b00');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,64,64);
  const tex=new THREE.CanvasTexture(paper);
  tex.colorSpace=colorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(radius,radius),new THREE.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
  }));
  mesh.rotation.x=-Math.PI/2;
  return mesh;
}

function makeHeart() {
  const shape=new THREE.Shape();
  shape.moveTo(0,-.11);
  shape.bezierCurveTo(-.045,-.07,-.19,.015,-.16,.093);
  shape.bezierCurveTo(-.138,.161,-.05,.155,0,.087);
  shape.bezierCurveTo(.05,.155,.138,.161,.16,.093);
  shape.bezierCurveTo(.19,.015,.045,-.07,0,-.11);
  return new THREE.Mesh(new THREE.ShapeGeometry(shape,12),
    new THREE.MeshBasicMaterial({color:'#ec917f',side:THREE.DoubleSide,transparent:true,depthWrite:false}));
}

export function createYardView(canvas,{garden,houseSite,animalIds,createCanvas=()=>document.createElement('canvas'),survival=false,pixelRatio=()=>1,overlay}) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  let renderStats={calls:0,triangles:0};
  renderer.outputColorSpace=colorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.16;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#cbd9ad');
  scene.fog=new THREE.Fog('#cbd9ad',58,190);
  const lights=lighting(scene);
  // Gradient sky dome + sun glow, colours follow the time of day.
  const skyUniforms={
    topColor:{value:new THREE.Color('#8fc3e8')},
    horizonColor:{value:new THREE.Color('#eef3d8')},
    sunDirection:{value:new THREE.Vector3(-.45,.62,.34).normalize()},
    sunColor:{value:new THREE.Color('#ffe9b8')},
    sunStrength:{value:1},
  };
  const skyDome=new THREE.Mesh(
    new THREE.SphereGeometry(420,24,14),
    new THREE.ShaderMaterial({
      uniforms:skyUniforms,side:THREE.BackSide,depthWrite:false,fog:false,
      vertexShader:'varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader:`varying vec3 vDir;
        uniform vec3 topColor; uniform vec3 horizonColor;
        uniform vec3 sunDirection; uniform vec3 sunColor; uniform float sunStrength;
        void main(){
          float h=clamp(vDir.y,0.0,1.0);
          vec3 color=mix(horizonColor,topColor,pow(h,0.55));
          float sunAmount=max(dot(normalize(vDir),normalize(sunDirection)),0.0);
          color+=sunColor*(pow(sunAmount,220.0)*1.4+pow(sunAmount,10.0)*0.28)*sunStrength;
          gl_FragColor=vec4(color,1.0);
        }`,
    }));
  skyDome.renderOrder=-10;
  skyDome.frustumCulled=false;
  scene.add(skyDome);
  const renderFishing=createFishingVisual(scene);
  const destinationRing=new THREE.Mesh(new THREE.RingGeometry(.77,1,32).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:'#fff4c1',transparent:true,depthWrite:false,toneMapped:false}));
  destinationRing.visible=false;
  destinationRing.renderOrder=5;
  scene.add(destinationRing);
  let destinationMarkedAt=0;

  function markDestination({x,z}) {
    destinationRing.position.set(x,groundHeight(x,z)+.11,z);
    destinationMarkedAt=Date.now();
  }

  const woodland=createWoodland(garden,{createCanvas,survival});
  scene.add(woodland.group);
  const bigMap=createBigMap({groundHeight,createCanvas});
  scene.add(bigMap.group);
  const fields=createFields(scene,groundHeight,surveySurfaceHeight);
  const lanternBox=new THREE.BoxGeometry();
  const lanternFrame=new THREE.MeshStandardMaterial({color:'#674d3a',roughness:.92});
  const lanternGlass=new THREE.MeshStandardMaterial({color:'#efce98',emissive:'#ffbd70',emissiveIntensity:0});
  const homeLanterns=Array.from({length:2},()=>{
    const lantern=new THREE.Group();
    lantern.visible=false;
    for(const [y,span,height,material] of [[-.19,.34,.10,lanternFrame],[.19,.34,.10,lanternFrame],[0,.25,.28,lanternGlass]]){
      const mesh=new THREE.Mesh(lanternBox,material);
      mesh.position.y=y;
      mesh.scale.set(span,height,span);
      lantern.add(mesh);
    }
    const light=new THREE.PointLight('#ffb561',0,7,2);
    light.visible=false;
    light.position.set(0,.14,.58);
    lantern.add(light);
    scene.add(lantern);
    return {lantern,light};
  });
  let visibleSeason,lanternLevel=0;
  function updateSky(day) {
    if(day.season!==visibleSeason){
      woodland.setSeason(day.season);
      bigMap.setSeason(day.season);
      visibleSeason=day.season;
    }
    const index=skyStops.findIndex(stop=>stop.hour>day.hour);
    const before=skyStops[index-1],after=skyStops[index];
    const blend=THREE.MathUtils.smoothstep(day.hour,before.hour,after.hour);
    scene.background.copy(before.sky).lerp(after.sky,blend);
    scene.fog.color.copy(scene.background);
    skyUniforms.horizonColor.value.copy(scene.background);
    skyUniforms.topColor.value.copy(scene.background).lerp(new THREE.Color('#5f9fd6'),
      THREE.MathUtils.smoothstep(lights.sunlight.intensity,.7,2.4)*.75);
    skyUniforms.sunColor.value.copy(before.sun).lerp(after.sun,blend);
    skyUniforms.sunStrength.value=THREE.MathUtils.smoothstep(lights.sunlight.intensity,.55,2.2);
    lights.ambient.color.copy(before.ambient).lerp(after.ambient,blend);
    lights.sunlight.color.copy(before.sun).lerp(after.sun,blend);
    lights.ambient.intensity=THREE.MathUtils.lerp(before.fill,after.fill,blend);
    lights.sunlight.intensity=THREE.MathUtils.lerp(before.key,after.key,blend);
    lanternLevel=1-THREE.MathUtils.smoothstep(lights.sunlight.intensity,.70,1.92);
    woodland.setLanternLevel(lanternLevel);
    lanternGlass.emissiveIntensity=1.65*lanternLevel;
    for(const {light} of homeLanterns){
      light.visible=lanternLevel>.01;
      light.intensity=20*lanternLevel;
    }
  }
  const orthoCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,320);
  const perspectiveCamera=new THREE.PerspectiveCamera(38,1,.1,340);
  let cameraMode='perspective';
  let camera=perspectiveCamera;
  let viewVertical=16;
  let shadowCell='';
  let yaw=entryYaw,pitch=entryPitch,width=1,height=1,zoom=false,survey=false;
  const houses=new Map();
  const villagers=new Map();
  const stock=new Map();
  const lambs=animalIds.map((id,i)=>{
    const model=createLamb(i);
    const heart=makeHeart();
    const shadow=makeContactShadow(1.7,createCanvas);
    heart.visible=false;
    scene.add(model.root,heart,shadow);
    return {id,...model,heart,shadow};
  });
  const playerShadow=makeContactShadow(1.14,createCanvas);
  const playerNameplate=createYardNameplate(createCanvas,{depthTest:false});
  const homeNameplate=createYardNameplate(createCanvas,{wood:true,depthTest:false});
  const otherNameplate=createYardNameplate(createCanvas,{wood:true,depthTest:false});
  const cameraUp=new THREE.Vector3();
  const cameraBack=new THREE.Vector3();
  const houseSignAnchor=new THREE.Vector3();
  const otherSignAnchor=new THREE.Vector3();
  const headScreen=new THREE.Vector3();
  const houseSignScreen=new THREE.Vector3();
  scene.add(playerShadow,playerNameplate.sprite,homeNameplate.sprite,otherNameplate.sprite);
  // Basin villagers: strangers are labelled by place, friends by real name.
  const npcModels=basinVillagers.map((person,index)=>{
    const model=createVillager(person.avatar);
    const plate=createYardNameplate(createCanvas,{depthTest:false});
    plate.setText(villagerDisplayName(person,null));
    scene.add(model.root,plate.sprite);
    return {person,model,plate,phase:index*1.37};
  });
  // City amenities funded by the system treasury appear near the market.
  const amenityGroup=new THREE.Group();
  scene.add(amenityGroup);
  let amenityKey='';
  function setAmenities(amenities){
    const key=JSON.stringify(amenities);
    if(key===amenityKey)return;
    amenityKey=key;
    amenityGroup.clear();
    const box=(x,z,w,h,d,color,y=0)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
        new THREE.MeshStandardMaterial({color,roughness:.9}));
      mesh.position.set(x,groundHeight(x,z)+h/2+y,z);
      mesh.castShadow=true;mesh.receiveShadow=true;
      amenityGroup.add(mesh);
      return mesh;
    };
    const sign=(x,z,text)=>{
      const plate=createYardNameplate(createCanvas,{wood:true,depthTest:false});
      plate.setText(text);
      plate.resize(.62);
      plate.sprite.position.set(x,groundHeight(x,z)+3.4,z);
      amenityGroup.add(plate.sprite);
    };
    if(amenities.hospital>0){
      box(34,2,5,2.6,4,'#f4f1e6');
      box(34,2,5.6,.5,4.6,'#b8544a',2.6);
      box(34,4.05,.5,1.1,.12,'#c0392b',1.2);
      box(34,4.05,1.1,.5,.12,'#c0392b',1.2);
      sign(34,2,'医院');
    }
    if(amenities.security>0){
      box(28,18,2.6,2.2,2.6,'#e8dcc0');
      const roof=new THREE.Mesh(new THREE.ConeGeometry(2.4,1.1,4),
        new THREE.MeshStandardMaterial({color:'#4a6b8a',roughness:.9}));
      roof.position.set(28,groundHeight(28,18)+2.75,18);
      roof.rotation.y=Math.PI/4;roof.castShadow=true;
      amenityGroup.add(roof);
      sign(28,18,'安保亭');
    }
    for(let i=0;i<Math.min(6,amenities.beauty*2);i++){
      const x=20+i*3.2,z=12.5;
      box(x,z,2.2,.35,1.2,'#7fae5a');
      for(let f=0;f<5;f++)box(x-.8+f*.4,z+(f%2?.25:-.25),.22,.3,.22,
        ['#e88ca0','#f2d06b','#ffffff'][f%3],.35);
    }
    for(let i=0;i<Math.min(8,amenities.road*3);i++){
      const x=14+i*5,z=8.6;
      box(x,z,.18,1.7,.18,'#6b543a');
      box(x,z,.42,.42,.42,'#ffd98a',1.7);
    }
  }
  function setKnownVillagers(known){
    for(const npc of npcModels)npc.plate.setText(villagerDisplayName(npc.person,known));
  }
  let house=null,houseBounds=null,activeVillager=null,visualHeading=.35,lastWetIndex=-1,lastWetAt=null;
  let otherHouse=null,vacancySign,vacancySite=null;
  function setNames(playerName,homeSignName,otherName) {
    playerNameplate.setText(playerName);
    homeNameplate.setText(house?homeSignName:'');
    otherNameplate.setText(otherHouse?otherName:'');
  }
  function setEstateVacant(site) {
    if(site&&(!vacancySite||site.x!==vacancySite.x||site.z!==vacancySite.z)){
      if(!vacancySign){
        vacancySign=createVacantSign(site,groundHeight,createCanvas);
        scene.add(vacancySign);
      }
      const x=site.x+1.72,z=site.z+5.56;
      vacancySign.position.set(x,groundHeight(x,z),z);
      vacancySite={x:site.x,z:site.z};
    }
    if(vacancySign)vacancySign.visible=Boolean(site);
  }
  const construction=new THREE.Group();
  const plank=new THREE.BoxGeometry(1,1,1);
  const wood=new THREE.MeshStandardMaterial({color:'#a67f54',roughness:.96});
  const stone=new THREE.MeshStandardMaterial({color:'#aaa087',roughness:1});
  const soil=new THREE.MeshStandardMaterial({color:'#a18b67',roughness:1,polygonOffset:true,polygonOffsetFactor:-1});
  scene.add(construction);

  function setConstruction(projects) {
    construction.clear();
    renderer.shadowMap.needsUpdate=true;
    function piece(material,x,y,z,span,height,length){
      const mesh=new THREE.Mesh(plank,material);
      mesh.position.set(x,y,z);
      mesh.scale.set(span,height,length);
      mesh.castShadow=material!==soil;
      mesh.receiveShadow=true;
      construction.add(mesh);
    }
    for(const {site,width,depth} of projects){
      const y=groundHeight(site.x,site.z);
      const x=width*.48,z=depth*.48;
      piece(soil,site.x,y+.036,site.z,x*2,.07,z*2);
      for(const side of [-1,1]){
        piece(stone,site.x,y+.10,site.z+z*side,x*2,.15,.19);
        piece(stone,site.x+x*side,y+.10,site.z,.19,.15,z*2);
        for(const end of [-1,1])piece(wood,site.x+x*side,y+.31,site.z+z*end,.16,.60,.16);
      }
      for(let layer=0;layer<3;layer++){
        piece(wood,site.x-x*.57,y+.15+layer*.13,site.z+z*.55,Math.min(width*.37,1.65),.115,.28);
      }
    }
  }

  function houseModel(id) {
    if(!houses.has(id)) houses.set(id,createHouseModel(id));
    return houses.get(id);
  }
  function villager(id) {
    if(!villagers.has(id)) villagers.set(id,createVillager(id));
    return villagers.get(id);
  }
  function setHouse(id,site) {
    if(house) scene.remove(house);
    placeHomeLantern(homeLanterns[0].lantern,id,site);
    if(id===null){
      house=null;
      houseBounds=null;
      renderer.shadowMap.needsUpdate=true;
      return [];
    }
    house=houseModel(id).clone();
    houseBounds=placeHouse(house,site,houseSignAnchor);
    renderer.shadowMap.needsUpdate=true;
    return house.userData.collision;
  }
  function setOtherHouse(id,site){
    if(otherHouse)scene.remove(otherHouse);
    placeHomeLantern(homeLanterns[1].lantern,id,site);
    otherHouse=id?houseModel(id).clone():null;
    if(otherHouse)placeHouse(otherHouse,site,otherSignAnchor);
    renderer.shadowMap.needsUpdate=true;
    return otherHouse?.userData.collision??[];
  }
  function placeHomeLantern(lantern,id,site){
    lantern.visible=Boolean(id&&site.id?.startsWith('lake-'));
    if(!lantern.visible)return;
    const {door}=houseChoices.find(choice=>choice.id===id);
    lantern.position.set(site.x+door.x+door.width/2+.32,
      groundHeight(site.x,site.z)+door.y+door.height*.84,site.z+door.z+.15);
  }
  function placeHouse(model,site,sign){
    model.position.set(site.x,groundHeight(site.x,site.z),site.z);
    scene.add(model);
    model.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(model);
    const x=Math.min(box.max.x-.25,site.x+1.55),z=box.max.z+.58;
    sign.set(x,groundHeight(x,z)+2.08,z);
    return box;
  }

  function updateCamera(player,cast) {
    const aspect=width/height;
    const compact=aspect<1.1;
    let vertical=(compact?Math.max(17.6,20.3/aspect):15.65)*(zoom?.645:1);
    const byLake=THREE.MathUtils.smoothstep(-player.x,6,15);
    target.set(THREE.MathUtils.lerp(compact?.5:-1.3,-17.3,byLake),2.05,
      THREE.MathUtils.lerp(.88,-4.3,byLake));
    if (zoom) {
      const anchor=house?.position??houseSite;
      target.x=THREE.MathUtils.lerp(anchor.x,player.x,.68+.32*byLake);
      target.z=THREE.MathUtils.lerp(anchor.z,player.z,.77+.23*byLake);
      target.y=2.00;
    }
    else if(byLake>.3) {
      target.x+=Math.min(0,player.x+17)*.58;
    }
    const farBank=Math.max(THREE.MathUtils.smoothstep(-player.x,23,30),
      THREE.MathUtils.smoothstep(-player.z,7,13));
    const byNorthernRoad=THREE.MathUtils.smoothstep(-player.z,15,20)*(1-THREE.MathUtils.smoothstep(player.x,1,7));
    target.x=THREE.MathUtils.lerp(target.x,player.x,farBank);
    target.z=THREE.MathUtils.lerp(target.z,player.z-.9*byNorthernRoad,farBank);
    target.y+=byNorthernRoad*.34;
    const byAvenue=THREE.MathUtils.smoothstep(player.z,6.8,11.8);
    const byStable=THREE.MathUtils.smoothstep(player.x,8.8,14.5);
    const byStreet=THREE.MathUtils.smoothstep(player.x,17,28);
    target.x=THREE.MathUtils.lerp(target.x,player.x-1,byStable);
    target.z=THREE.MathUtils.lerp(target.z,player.z-1.1,byStable);
    target.x=THREE.MathUtils.lerp(target.x,player.x,byAvenue*.95);
    target.z=THREE.MathUtils.lerp(target.z,player.z-1.9,byAvenue);
    const squareFocus=(1-THREE.MathUtils.smoothstep(Math.abs(player.x-marketCenter.x),5,11))*byStreet;
    target.x=THREE.MathUtils.lerp(target.x,player.x+.55,byStreet);
    target.z=THREE.MathUtils.lerp(target.z,player.z-2.35,byStreet);
    target.z=THREE.MathUtils.lerp(target.z,marketCenter.z-.8,squareFocus*.52);
    target.y+=byStreet*.45;
    if(!zoom)vertical=Math.max(vertical,18.2*byStreet);
    // The shadow camera follows in snapped cells, so the whole basin can use
    // one detailed shadow map instead of a few hard-coded regions.
    const shadowX=Math.round(player.x/6)*6,shadowZ=Math.round(player.z/6)*6;
    const nextShadowCell=shadowX+','+shadowZ;
    if(shadowCell!==nextShadowCell){
      shadowCell=nextShadowCell;
      lights.sunlight.position.set(shadowX-18,31,shadowZ+14);
      lights.sunlight.target.position.set(shadowX,0,shadowZ);
      lights.sunlight.target.updateMatrixWorld();
      renderer.shadowMap.needsUpdate=true;
    }
    const framingCast=fishingActive(cast)&&cast.spot?.bobber;
    if(survey){
      vertical=Math.max(vertical,14.8,22/aspect);
      target.set(player.x,1.9,player.z);
    }else if(framingCast){
      vertical=Math.max(7.9,9.4/aspect);
      target.set((player.x+framingCast.x)/2,.65,(player.z+framingCast.z)/2);
    }
    if(!survey&&!framingCast){
      const outsideX=Math.max(-36-player.x,0,player.x-58);
      const outsideZ=Math.max(-36-player.z,0,player.z-26);
      const outer=THREE.MathUtils.smoothstep(Math.hypot(outsideX,outsideZ),0,18);
      if(outer>0){
        target.x=THREE.MathUtils.lerp(target.x,player.x,outer);
        target.y=THREE.MathUtils.lerp(target.y,groundHeight(player.x,player.z)+1.75,outer);
        target.z=THREE.MathUtils.lerp(target.z,player.z,outer);
        vertical=THREE.MathUtils.lerp(vertical,compact?25:23.5,outer);
      }
    }
    const outsideX2=Math.max(-36-player.x,0,player.x-58);
    const outsideZ2=Math.max(-36-player.z,0,player.z-26);
    const outerPitch=THREE.MathUtils.smoothstep(Math.hypot(outsideX2,outsideZ2),0,18)*.13;
    const basePitch=(cameraMode==='perspective'?Math.max(.36,pitch-.05):pitch)+outerPitch;
    const streetPitch=framingCast?1.17:survey?Math.max(.95,basePitch):Math.min(1.18,basePitch+byStreet*.18+farBank*.15);
    // Look from the open water during a cast so the bank's foreground crowns stay behind the angler.
    const cameraYaw=framingCast?Math.atan2(framingCast.x-player.x,framingCast.z-player.z)-.37+
      THREE.MathUtils.clamp(yaw-entryYaw,-.4,.4):yaw;
    const perspectiveFov=compact?48:38;
    const effectiveVertical=cameraMode==='perspective'?Math.min(vertical,compact?25:22):vertical;
    const cameraDistance=cameraMode==='perspective'
      ?effectiveVertical/(2*Math.tan(THREE.MathUtils.degToRad(perspectiveFov)/2))
      :worldDistance;
    camera.position.set(
      target.x+Math.sin(cameraYaw)*Math.cos(streetPitch)*cameraDistance,
      target.y+Math.sin(streetPitch)*cameraDistance,
      target.z+Math.cos(cameraYaw)*Math.cos(streetPitch)*cameraDistance
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    let centerX=0,centerY=0;
    if(cameraMode==='orthographic'&&houseBounds&&!survey&&!zoom&&byLake===0&&byAvenue===0&&byStable===0&&farBank===0&&houseBounds.max.x-houseBounds.min.x>7.6){
      const cameraBounds=new THREE.Box3();
      const corners=new THREE.Vector3();
      for(const x of [houseBounds.min.x,houseBounds.max.x]){
        for(const y of [houseBounds.min.y,houseBounds.max.y]){
          for(const z of [houseBounds.min.z,houseBounds.max.z]){
            cameraBounds.expandByPoint(corners.set(x,y,z).applyMatrix4(camera.matrixWorldInverse));
          }
        }
      }
      const margin=.55;
      const {min,max}=cameraBounds;
      vertical=Math.max(vertical,max.y-min.y+margin*2,(max.x-min.x+margin*2)/aspect);
      const horizontal=vertical*aspect;
      centerX=THREE.MathUtils.clamp(0,max.x+margin-horizontal/2,min.x-margin+horizontal/2);
      centerY=THREE.MathUtils.clamp(0,max.y+margin-vertical/2,min.y-margin+vertical/2);
    }
    viewVertical=effectiveVertical;
    if(cameraMode==='perspective'){
      camera.aspect=aspect;
      camera.fov=perspectiveFov;
    }else{
      camera.left=centerX-vertical*aspect/2;
      camera.right=centerX+vertical*aspect/2;
      camera.bottom=centerY-vertical/2;
      camera.top=centerY+vertical/2;
    }
    camera.updateProjectionMatrix();
  }

  function resize(w,h,player,ratio=pixelRatio()) {
    width=w;
    height=h;
    renderer.setDrawingBufferSize(w,h,ratio);
    updateCamera(player);
  }

  function project(x,z,y=0) {
    const ndc=point.set(x,groundHeight(x,z)+y,z).project(camera);
    return {x:(1+ndc.x)*width*.5,y:(1-ndc.y)*height*.5};
  }

  function pickGround(x,y) {
    cursor.set(x/width*2-1,1-y/height*2);
    ray.setFromCamera(cursor,camera);
    const [hit]=ray.intersectObjects([...woodland.groundSurfaces,bigMap.groundSurface],false);
    return hit?{x:hit.point.x,z:hit.point.z}:null;
  }

  function hitSheep(x,y,width) {
    let picked=null;
    let nearest=Infinity;
    for(const lamb of lambs){
      const pos=lamb.root.position;
      const p=project(pos.x,pos.z,.56);
      const feet=project(pos.x,pos.z);
      const distance=Math.hypot(x-p.x,y-p.y);
      const radius=Math.max(width<560?16:15,Math.abs(feet.y-p.y)*1.63);
      if(distance<radius&&distance<nearest){nearest=distance;picked=lamb.id;}
    }
    return picked;
  }

  function updateStock(records,player,time,now) {
    const ids=new Set(records.map(record=>record.id));
    for(const [id,model] of stock){
      if(ids.has(id))continue;
      scene.remove(model.root,model.shadow);
      stock.delete(id);
    }
    for(const record of records){
      let model=stock.get(record.id);
      if(!model){
        const variant=record.slot??0;
        model=record.species==='sheep'?createLamb(variant%3):createLivestockModel(record.species,variant);
        model.shadow=makeContactShadow(record.species==='horse'||record.species==='cattle'?2.25:1.0,createCanvas);
        scene.add(model.root,model.shadow);
        stock.set(record.id,model);
      }
      const mounted=record.id===player.mountedId;
      const {x,z}=mounted?player:record;
      const ground=groundHeight(x,z);
      model.root.position.set(x,ground+.016,z);
      model.shadow.position.set(x,ground+.013,z);
      model.root.rotation.y=mounted?visualHeading:record.heading??0;
      const fedElapsed=record.fedAt>0?now-record.fedAt:Infinity;
      const feeding=!mounted&&fedElapsed>=0&&fedElapsed<1100;
      model.animate(time,mounted?player.walking:record.moving&&!feeding,0,feeding?fedElapsed/1100:0);
    }
  }

  function hitHorse(x,y) {
    for(const [id,model] of stock){
      if(!model.riderHeight)continue;
      const position=model.root.position;
      const center=project(position.x,position.z,.9);
      const foot=project(position.x,position.z);
      const radius=Math.max(15,Math.abs(foot.y-center.y)*1.34);
      if(Math.hypot(x-center.x,y-center.y)<radius)return id;
    }
    return null;
  }

  function placeNameplates(){
    const worldPerPixel=viewVertical/Math.max(1,height);
    otherNameplate.resize(worldPerPixel*30);
    otherNameplate.sprite.position.copy(otherSignAnchor);
    const headHeight=26,signHeight=30;
    playerNameplate.resize(worldPerPixel*headHeight);
    playerNameplate.sprite.position.copy(activeVillager.root.position);
    playerNameplate.sprite.position.y+=1.68;
    cameraUp.setFromMatrixColumn(camera.matrixWorld,1);
    playerNameplate.sprite.position.addScaledVector(cameraUp,worldPerPixel*16);
    if(!homeNameplate.sprite.visible)return;
    homeNameplate.resize(worldPerPixel*signHeight);
    homeNameplate.sprite.position.copy(houseSignAnchor);
    // Keep the billboard lettering in front of the overhanging eaves.
    cameraBack.setFromMatrixColumn(camera.matrixWorld,2);
    homeNameplate.sprite.position.addScaledVector(cameraBack,1.45);
    headScreen.copy(playerNameplate.sprite.position).project(camera);
    houseSignScreen.copy(houseSignAnchor).project(camera);
    const horizontalGap=Math.abs(headScreen.x-houseSignScreen.x)*width/2;
    const desiredGap=(headHeight+signHeight)/2+3;
    const verticalGap=(houseSignScreen.y-headScreen.y)*height/2;
    const minimumHorizontalGap=(playerNameplate.aspect*headHeight+homeNameplate.aspect*signHeight)/2+4;
    if(horizontalGap<minimumHorizontalGap&&Math.abs(verticalGap)<desiredGap){
      const shift=desiredGap-verticalGap;
      homeNameplate.sprite.position.addScaledVector(cameraUp,worldPerPixel*shift);
    }
  }

  function frame(player,flock,records,time,wateredIndex,wateredAt,dt,plots,now,day,cast,paddocks) {
    updateCamera(player,cast);
    updateSky(day);
    woodland.animateLake(time,THREE.MathUtils.smoothstep(lights.sunlight.intensity,.55,2.57));
    bigMap.update(player,time,lanternLevel);
    skyDome.position.set(player.x,0,player.z);
    if(woodland.setMeadowPlots(plots))renderer.shadowMap.needsUpdate=true;
    if(paddocks&&fields.updatePaddocks(paddocks))renderer.shadowMap.needsUpdate=true;
    fields.update(plots,now);
    if (activeVillager?.root !== villager(player.avatar).root){
      if (activeVillager) scene.remove(activeVillager.root);
      activeVillager=villager(player.avatar);
      scene.add(activeVillager.root);
    }
    const angleDelta=THREE.MathUtils.euclideanModulo(player.heading-visualHeading+Math.PI,Math.PI*2)-Math.PI;
    visualHeading+=angleDelta*Math.min(1,dt*16);
    updateStock(records,player,time,now);
    const saddle=stock.get(player.mountedId)?.riderHeight;
    activeVillager.root.position.set(player.x,groundHeight(player.x,player.z)+(saddle?saddle-.49:.018),player.z);
    activeVillager.root.rotation.y=visualHeading;
    activeVillager.animate(time,player.walking,Boolean(saddle),fishingActive(cast));
    for(const npc of npcModels){
      const wanderX=npc.person.x+Math.sin(time*.11+npc.phase)*1.6;
      const wanderZ=npc.person.z+Math.cos(time*.09+npc.phase)*1.6;
      const near=Math.hypot(wanderX-player.x,wanderZ-player.z)<62;
      npc.model.root.visible=near;
      npc.plate.sprite.visible=near;
      if(!near)continue;
      const ground=groundHeight(wanderX,wanderZ);
      npc.model.root.position.set(wanderX,ground+.018,wanderZ);
      npc.model.root.rotation.y=Math.atan2(Math.cos(time*.11+npc.phase),-Math.sin(time*.09+npc.phase));
      npc.model.animate(time,true);
      const worldPerPixel=viewVertical/Math.max(1,height);
      npc.plate.resize(worldPerPixel*24);
      npc.plate.sprite.position.set(wanderX,ground+1.95,wanderZ);
    }
    placeNameplates();
    renderFishing(player,cast,time);
    const destinationAge=(now-destinationMarkedAt)/620;
    destinationRing.visible=destinationAge>=0&&destinationAge<1;
    if(destinationRing.visible){
      destinationRing.scale.setScalar(.23+.58*destinationAge);
      destinationRing.material.opacity=.85*(1-destinationAge);
    }
    playerShadow.visible=!saddle;
    playerShadow.position.set(player.x,groundHeight(player.x,player.z)+.011,player.z);
    flock.forEach((sheep,index)=>{
      const lamb=lambs[index];
      const dx=sheep.x-lamb.root.position.x;
      const dz=sheep.z-lamb.root.position.z;
      const passed=sheep.petAt===null?Infinity:time-sheep.petAt;
      const resting=passed<1.55;
      const facing=resting?Math.atan2(player.x-sheep.x,player.z-sheep.z):Math.atan2(dx,dz);
      if(resting||Math.hypot(dx,dz)>.0001){
        const delta=THREE.MathUtils.euclideanModulo(facing-lamb.root.rotation.y+Math.PI,Math.PI*2)-Math.PI;
        lamb.root.rotation.y+=delta*Math.min(1,dt*8);
      }
      const ground=groundHeight(sheep.x,sheep.z);
      lamb.root.position.set(sheep.x,ground+.02,sheep.z);
      lamb.animate(time+index*.35,!resting,resting?passed/1.55:0);
      lamb.shadow.position.set(sheep.x,ground+.012,sheep.z);
      lamb.heart.visible=resting;
      if(resting){
        lamb.heart.position.set(sheep.x,ground+1.37+passed*.35,sheep.z);
        lamb.heart.quaternion.copy(camera.quaternion);
        lamb.heart.material.opacity=Math.min(1,(1.55-passed)*2.8);
      }
    });
    if(wateredIndex>=0&&(wateredIndex!==lastWetIndex||wateredAt!==lastWetAt||time-wateredAt<.75)){
      woodland.water(wateredIndex,time,wateredAt);
      if(time-wateredAt>=.7){lastWetIndex=wateredIndex;lastWetAt=wateredAt;}
    }
    renderer.render(scene,camera);
    const {calls,triangles}=renderer.info.render;
    renderStats={calls,triangles};
    overlay?.render(renderer);
  }

  const thumbnailScene=new THREE.Scene();
  thumbnailScene.background=new THREE.Color('#d6d9bd');
  thumbnailScene.add(new THREE.HemisphereLight('#fff8df','#718371',2.6));
  const thumbnailSun=new THREE.DirectionalLight('#ffddb3',2.5);
  thumbnailSun.position.set(-3,7,7);
  thumbnailScene.add(thumbnailSun);
  const thumbCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,55);
  const faceCamera=new THREE.PerspectiveCamera(32,1,.1,25);

  function fillCard(destination,preview,cameraToUse) {
    const viewport=renderer.getSize(new THREE.Vector2());
    const ratio=renderer.getPixelRatio();
    renderer.setPixelRatio(1);
    renderer.setSize(destination.width,destination.height,false);
    thumbnailScene.add(preview);
    renderer.render(thumbnailScene,cameraToUse);
    destination.getContext('2d').drawImage(canvas,0,0);
    thumbnailScene.remove(preview);
    renderer.setPixelRatio(ratio);
    renderer.setSize(viewport.x,viewport.y,false);
  }
  function houseCard(destination,id) {
    const preview=houseModel(id).clone();
    preview.position.set(0,0,0);
    const box=new THREE.Box3().setFromObject(preview,true);
    const center=box.getCenter(new THREE.Vector3());
    const size=box.getSize(new THREE.Vector3());
    const span=Math.max(size.x*.89,size.y,size.z*.95)*1.28;
    thumbCamera.left=-span*destination.width/destination.height/2;
    thumbCamera.right=-thumbCamera.left;
    thumbCamera.bottom=-span/2;
    thumbCamera.top=-thumbCamera.bottom;
    thumbCamera.position.copy(center).add(new THREE.Vector3(8,6,11));
    thumbCamera.lookAt(center);
    thumbCamera.updateProjectionMatrix();
    fillCard(destination,preview,thumbCamera);
  }
  function portrait(destination,id) {
    const preview=villager(id).root.clone();
    faceCamera.position.set(.39,1.48,1.92);
    faceCamera.lookAt(0,1.24,0);
    fillCard(destination,preview,faceCamera);
  }

  return {
    resize,frame,project,pickGround,hitSheep,hitHorse,setHouse,setOtherHouse,setConstruction,setEstateVacant,setNames,setKnownVillagers,setAmenities,houseCard,portrait,fields,markDestination,
    dispose(){
      playerNameplate.dispose();homeNameplate.dispose();otherNameplate.dispose();
      for(const npc of npcModels)npc.plate.dispose();
      lanternBox.dispose();lanternFrame.dispose();lanternGlass.dispose();
      woodland.disposeLakeside();bigMap.dispose();renderer.dispose();
    },
    setClaimedHomeSites:woodland.setClaimedHomeSites,
    setSurvey(value){survey=value;},
    getHouseBounds(){return houseBounds&&{min:houseBounds.min.toArray(),max:houseBounds.max.toArray()};},
    setZoom(value){zoom=value;},
    orbit(dx,dy){yaw-=dx*.007;pitch=THREE.MathUtils.clamp(pitch+dy*.004,.32,1.15);},
    setCameraMode(mode){cameraMode=mode==='orthographic'?'orthographic':'perspective';camera=cameraMode==='perspective'?perspectiveCamera:orthoCamera;return cameraMode;},
    setExploration(discovered){bigMap.setDiscovered(discovered);},
    getCamera(){return {yaw,pitch,zoom,mode:cameraMode};},
    getStats(){return {...renderStats,pixelRatio:renderer.getPixelRatio(),bufferWidth:canvas.width,bufferHeight:canvas.height,bigMap:bigMap.stats()};},
  };
}
