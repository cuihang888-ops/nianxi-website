import * as THREE from 'three';
import {
  BIG_MAP_BOUNDS,bigMapPathDistance,bigMapRoutes,chunkCenter,chunkFor,
  explorationPoints,nanwanCenterX,riverCenterZ,riverDistance,villageSites,
} from './big-map.js';
import {createYardNameplate} from './nameplates.js';

const TAU=Math.PI*2;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const standard=(options={})=>new THREE.MeshStandardMaterial({roughness:.92,...options});

function randomSource(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function batches(parent,geometry,material,items,{cast=false,receive=true}={}){
  if(!items.length)return null;
  const mesh=new THREE.InstancedMesh(geometry,material,items.length);
  const node=new THREE.Object3D();
  const tint=new THREE.Color();
  items.forEach(([x,y,z,sx,sy,sz,yaw,color,pitch=0,roll=0],index)=>{
    node.position.set(x,y,z);
    node.scale.set(sx,sy,sz);
    node.rotation.set(pitch,yaw,roll);
    node.updateMatrix();
    mesh.setMatrixAt(index,node.matrix);
    mesh.setColorAt(index,tint.set(color));
  });
  mesh.castShadow=cast;
  mesh.receiveShadow=receive;
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  parent.add(mesh);
  return mesh;
}

function ribbon(points,width,heightAt,colorA,colorB,random){
  const positions=[],colors=[],indices=[];
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const samples=Math.max(24,Math.ceil(curve.getLength()*1.6));
  const a=new THREE.Color(colorA),b=new THREE.Color(colorB),tint=new THREE.Color();
  for(let i=0;i<=samples;i++){
    const point=curve.getPointAt(i/samples);
    const tangent=curve.getTangentAt(i/samples);
    for(const side of [-1,0,1]){
      const x=point.x+tangent.z*side*width/2;
      const z=point.z-tangent.x*side*width/2;
      positions.push(x,heightAt(x,z),z);
      tint.copy(a).lerp(b,Math.abs(side)*.55+random()*.18);
      colors.push(tint.r,tint.g,tint.b);
    }
    if(i){
      const base=(i-1)*3;
      indices.push(base,base+3,base+1,base+1,base+3,base+4,base+1,base+4,base+2,base+2,base+4,base+5);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,standard({vertexColors:true,side:THREE.DoubleSide}));
  mesh.receiveShadow=true;
  return mesh;
}

export function createBigMap({groundHeight,createCanvas=()=>document.createElement('canvas')}={}){
  const group=new THREE.Group();
  const random=randomSource(20261224);
  const labels=[];
  const markerMeshes=new Map();
  let discovered=new Set();
  let lastChunkKey='';
  let visibleChunks=0,detailChunks=0;

  // --- Outer terrain -------------------------------------------------------
  const terrainGeometry=new THREE.PlaneGeometry(240,180,120,90).rotateX(-Math.PI/2);
  const positions=terrainGeometry.attributes.position;
  const terrainColors=new Float32Array(positions.count*3);
  const low=new THREE.Color('#91aa68'),meadow=new THREE.Color('#b7ba78');
  const forest=new THREE.Color('#5f8560'),mountain=new THREE.Color('#7d9582');
  const rock=new THREE.Color('#9a9a86'),sand=new THREE.Color('#cbb98d');
  const riceWater=new THREE.Color('#9fc6b2'),riceGreen=new THREE.Color('#a9bd6d');
  const tint=new THREE.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    const y=groundHeight(x,z);
    positions.setY(i,y-.075);
    const noise=.5+.5*Math.sin(x*.31+z*.17+Math.sin(z*.23)*1.7);
    tint.copy(low).lerp(meadow,noise*.72);
    if(y>2.4)tint.lerp(forest,clamp((y-2.4)/4,0,.72));
    if(y>6.5)tint.lerp(mountain,clamp((y-6.5)/5,0,.8));
    if(y>10)tint.lerp(rock,clamp((y-10)/5,0,.65));
    if(z>43&&x>-38&&x<58&&y<1.8){
      const cell=Math.abs(Math.floor((x+38)/7)+Math.floor((z-43)/6))%3;
      tint.lerp(cell===0?riceWater:riceGreen,.58);
    }
    if(riverDistance(x,z)<8.5)tint.lerp(sand,clamp(1-riverDistance(x,z)/8.5,0,1)*.72);
    if(bigMapPathDistance(x,z)<1.7)tint.lerp(sand,.34);
    tint.toArray(terrainColors,i*3);
  }
  terrainGeometry.setAttribute('color',new THREE.BufferAttribute(terrainColors,3));
  terrainGeometry.computeVertexNormals();
  const terrainMaterial=standard({vertexColors:true});
  const terrain=new THREE.Mesh(terrainGeometry,terrainMaterial);
  terrain.receiveShadow=true;
  group.add(terrain);

  // --- River, bridge and paths ---------------------------------------------
  const riverPoints=[];
  for(let x=-122;x<=122;x+=4)riverPoints.push([x,riverCenterZ(x)]);
  const riverMaterial=standard({color:'#69aaa8',roughness:.18,transparent:true,opacity:.9});
  const river=ribbon(riverPoints,10.6,()=>-.24,'#5f9f9d','#8fc3b8',random);
  river.material=riverMaterial;
  group.add(river);
  const nanwanPoints=[];
  for(let z=-92;z<=70;z+=4)nanwanPoints.push([nanwanCenterX(z),z]);
  const nanwan=ribbon(nanwanPoints,6.8,()=>-.18,'#6da9a2','#9ac8ba',random);
  nanwan.material=riverMaterial;
  group.add(nanwan);

  const glints=[];
  for(let i=0;i<130;i++){
    if(i<92){
      const x=-118+random()*236;
      const z=riverCenterZ(x)+(random()-.5)*7.4;
      glints.push([x,-.17,z,.7+random()*1.7,.025,.08+random()*.12,random()*.5-.25,'#e8f4dc']);
    }else{
      const z=-88+random()*154;
      const x=nanwanCenterX(z)+(random()-.5)*4.6;
      glints.push([x,-.11,z,.08+random()*.12,.025,.7+random()*1.5,random()*.5-.25,'#e8f4dc']);
    }
  }
  const glintMaterial=new THREE.MeshBasicMaterial({transparent:true,opacity:.42,depthWrite:false,toneMapped:false});
  const glintMesh=batches(group,new THREE.BoxGeometry(1,1,1),glintMaterial,glints,{receive:false});
  if(glintMesh)glintMesh.renderOrder=2;

  for(const route of bigMapRoutes){
    group.add(ribbon(route,2.25,(x,z)=>groundHeight(x,z)+.045,'#c9b98f','#a99a76',random));
  }

  const wood=standard({color:'#8a6849'});
  const darkWood=standard({color:'#654b3d'});
  const stone=standard({color:'#a9a087'});
  const bridge=new THREE.Group();
  const planks=[],posts=[],rails=[];
  // 姐告桥：南北跨瑞丽江。
  for(let z=59;z<=83;z+=1.05){
    planks.push([34,.66,z,4.15,.14,.92,0,Math.round(z)%2?'#a67f54':'#96714d']);
  }
  for(let z=60;z<=82;z+=3){
    for(const side of [-1,1])posts.push([34+side*1.92,1.18,z,.16,1.15,.16,0,'#654b3d']);
  }
  for(const side of [-1,1])rails.push([34+side*1.92,1.72,71,.15,.13,24.5,0,'#7a5a40']);
  // 南宛河上的三座小桥。
  for(const bridgeZ of [-38,34,44]){
    for(let x=86;x<=104;x+=1.05)planks.push([x,.78,bridgeZ,.92,.13,3.5,0,Math.round(x)%2?'#a67f54':'#96714d']);
    for(const side of [-1,1])rails.push([95,1.72,bridgeZ+side*1.62,19,.12,.14,0,'#7a5a40']);
  }
  batches(bridge,new THREE.BoxGeometry(1,1,1),standard(),planks,{cast:true});
  batches(bridge,new THREE.BoxGeometry(1,1,1),standard(),posts,{cast:true});
  batches(bridge,new THREE.BoxGeometry(1,1,1),standard(),rails,{cast:true});
  for(const z of [64,71,78]){
    const pier=new THREE.Mesh(new THREE.CylinderGeometry(.42,.58,1.7,9),stone);
    pier.position.set(34,-.05,z);
    pier.castShadow=true;
    bridge.add(pier);
  }
  group.add(bridge);

  // --- Chunked vegetation ---------------------------------------------------
  const chunkGroups=new Map();
  const chunkData=new Map();
  const columns=8,rows=6;
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
    const key=column+','+row;
    const chunk=new THREE.Group();
    const detail=new THREE.Group();
    chunk.add(detail);
    group.add(chunk);
    chunkGroups.set(key,{chunk,detail,...chunkCenter(column,row)});
    chunkData.set(key,{trunks:[],canopy:[],bamboo:[],shrubs:[],rocks:[]});
  }
  const dataFor=(x,z)=>{
    const {column,row}=chunkFor(x,z);
    return chunkData.get(clamp(column,0,7)+','+clamp(row,0,5));
  };
  const inCore=(x,z)=>x>-41&&x<63&&z>-41&&z<31;
  const clearOf=(x,z,padding=0)=>{
    if(inCore(x,z))return false;
    if(riverDistance(x,z)<7.2+padding)return false;
    if(bigMapPathDistance(x,z)<3.0+padding)return false;
    if(villageSites.some(site=>Math.hypot(x-site.x,z-site.z)<site.radius*.72+padding))return false;
    if(explorationPoints.some(point=>Math.hypot(x-point.x,z-point.z)<7.2+padding))return false;
    if(Math.hypot(x-68,z+38)<9||Math.hypot(x-88,z-18)<10||Math.hypot(x-104,z+56)<9)return false;
    return groundHeight(x,z)<9.2;
  };

  const greens=['#527e5f','#678b6a','#7e9c68','#93ae77','#446d5c','#a6b77b'];
  const autumn=['#b98a52','#c49a58','#8d9a5e','#a87d4e'];
  let trees=0;
  for(let attempt=0;attempt<9000&&trees<1050;attempt++){
    const x=BIG_MAP_BOUNDS.minX+random()*240;
    const z=BIG_MAP_BOUNDS.minZ+random()*180;
    if(!clearOf(x,z))continue;
    const y=groundHeight(x,z);
    const forestBias=.28+.5*clamp((y-1)/5,0,1)+(x<-48||z<-38||x>58?.22:0);
    if(random()>forestBias)continue;
    const data=dataFor(x,z);
    const flowering=random();
    const flowerColors=flowering<.055?['#d96a4a','#e07f52','#c9553e'] // 凤凰木
      :flowering<.11?['#f2e3c2','#eec9c4','#f6ecd4'] // 鸡蛋花
      :null;
    const height=4.6+random()*4.8;
    const size=height*.30;
    data.trunks.push([x,y+height*.28,z,height*.075,height*.58,height*.075,random()*TAU,'#8a6a4d']);
    const blobs=2+Math.floor(random()*3);
    for(let i=0;i<blobs;i++){
      const angle=random()*TAU,radius=i?size*(.28+random()*.38):0;
      const color=flowerColors?flowerColors[Math.floor(random()*flowerColors.length)]
        :random()<.12?autumn[Math.floor(random()*autumn.length)]:greens[Math.floor(random()*greens.length)];
      data.canopy.push([
        x+Math.cos(angle)*radius,y+height*(.72+random()*.24),z+Math.sin(angle)*radius,
        size*(.72+random()*.42),size*(.58+random()*.34),size*(.72+random()*.42),
        angle,color,
      ]);
    }
    trees++;
  }

  // Bamboo is concentrated in the west/south-west so regions feel different.
  let bamboo=0;
  for(let attempt=0;attempt<5000&&bamboo<850;attempt++){
    const cx=random()<.72?-72:random()<.5?-88:-52;
    const cz=random()<.72?52:random()<.5?42:58;
    const x=cx+(random()-.5)*34,z=cz+(random()-.5)*28;
    if(!clearOf(x,z,-.7))continue;
    const y=groundHeight(x,z),height=4.2+random()*3.8;
    dataFor(x,z).bamboo.push([x,y+height/2,z,.075,height,.075,random()*TAU,random()<.5?'#6f9a5e':'#87aa67']);
    if(random()<.55)dataFor(x,z).shrubs.push([x,y+height*.92,z,.55+random()*.5,.34,.55+random()*.5,random()*TAU,'#7fa463']);
    bamboo++;
  }

  let detailItems=0;
  for(let attempt=0;attempt<10000&&detailItems<3000;attempt++){
    const x=BIG_MAP_BOUNDS.minX+random()*240;
    const z=BIG_MAP_BOUNDS.minZ+random()*180;
    if(!clearOf(x,z,-1.1))continue;
    const y=groundHeight(x,z),data=dataFor(x,z);
    if(random()<.78){
      const flower=random()<.12;
      data.shrubs.push([x,y+.22+random()*.25,z,.28+random()*.55,.26+random()*.42,.28+random()*.55,
        random()*TAU,flower?['#e7a7ad','#f2d492','#c9b4dd','#efb38e'][Math.floor(random()*4)]:greens[Math.floor(random()*greens.length)]]);
    }else{
      const size=.14+random()*.42;
      data.rocks.push([x,y+size*.22,z,size*1.35,size*.62,size,random()*TAU,'#aaa087',random()*.3,random()*.3]);
    }
    detailItems++;
  }

  const trunkGeometry=new THREE.CylinderGeometry(.58,1.05,1,7);
  const canopyGeometry=new THREE.IcosahedronGeometry(1,0);
  const bambooGeometry=new THREE.CylinderGeometry(.72,1,1,6);
  const shrubGeometry=new THREE.IcosahedronGeometry(1,0);
  const rockGeometry=new THREE.DodecahedronGeometry(1,0);
  const canopyMaterial=standard();
  for(const [key,data] of chunkData){
    const {chunk,detail}=chunkGroups.get(key);
    batches(chunk,trunkGeometry,standard(),data.trunks,{cast:true});
    batches(chunk,canopyGeometry,canopyMaterial,data.canopy,{cast:true});
    batches(chunk,bambooGeometry,standard(),data.bamboo,{cast:true});
    batches(detail,shrubGeometry,standard(),data.shrubs,{cast:false});
    batches(detail,rockGeometry,standard({flatShading:true}),data.rocks,{cast:true});
  }

  // --- Rice terraces --------------------------------------------------------
  const terraces=[];
  for(let z=47;z<=79;z+=4.2)for(let x=-34;x<=54;x+=7.2){
    const cx=x+(Math.floor(z/4.2)%2)*2.4;
    if(bigMapPathDistance(cx,z)<3.4||villageSites.some(site=>Math.hypot(cx-site.x,z-site.z)<site.radius*.72))continue;
    if(inCore(cx,z))continue;
    terraces.push([cx,groundHeight(cx,z)+.055,z,6.35,.11,3.45,0,
      ['#9fc6b2','#a9bd6d','#c8c47c','#8fb98f'][Math.floor(random()*4)]]);
  }
  const terraceMaterial=standard();
  batches(group,new THREE.BoxGeometry(1,1,1),terraceMaterial,terraces);

  // --- Far mountains --------------------------------------------------------
  const mountains=[];
  for(let i=0;i<34;i++){
    const angle=i/34*TAU;
    const x=Math.cos(angle)*(134+random()*14);
    const z=Math.sin(angle)*(104+random()*12);
    const height=12+random()*15;
    mountains.push([x,height*.34,z,13+random()*12,height,11+random()*11,angle,
      ['#6f9078','#7d9a82','#5f826d','#8aa48b'][i%4]]);
  }
  const mountainMesh=batches(group,new THREE.ConeGeometry(1,1,7),standard({flatShading:true}),mountains,{receive:false});
  if(mountainMesh)mountainMesh.renderOrder=-1;

  // --- Landmarks ------------------------------------------------------------
  function label(text,x,y,z,height=1.05){
    const plate=createYardNameplate(createCanvas,{wood:true});
    plate.setText(text);
    plate.resize(height);
    plate.sprite.position.set(x,y,z);
    group.add(plate.sprite);
    labels.push({plate,x,z});
    return plate;
  }
  function box(parent,x,y,z,sx,sy,sz,material,yaw=0){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),material);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    mesh.rotation.y=yaw;
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function cylinder(parent,x,y,z,radiusTop,radiusBottom,height,material,segments=14){
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radiusTop,radiusBottom,height,segments),material);
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  // 姐勒金塔
  {
    const x=68,z=-38,y=groundHeight(x,z);
    const pagoda=new THREE.Group();
    const gold=standard({color:'#d8a84e',roughness:.48,metalness:.08});
    const paleGold=standard({color:'#e9c978',roughness:.55});
    cylinder(pagoda,x,y+.45,z,4.5,5.1,.9,stone,24);
    cylinder(pagoda,x,y+1.25,z,3.15,3.8,.85,standard({color:'#f2e4c4'}),24);
    let radius=2.75,levelY=y+1.65;
    for(let tier=0;tier<6;tier++){
      const height=1.15-tier*.09;
      cylinder(pagoda,x,levelY+height/2,z,radius*.72,radius,height,tier%2?paleGold:gold,20);
      cylinder(pagoda,x,levelY+height+.09,z,radius*.82,radius*.92,.18,gold,20);
      radius*=.76;
      levelY+=height+.16;
    }
    cylinder(pagoda,x,levelY+1.15,z,.08,.34,2.5,gold,10);
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10),gold);
    orb.position.set(x,levelY+2.55,z);
    pagoda.add(orb);
    group.add(pagoda);
    label('姐勒金塔',x,y+11.6,z,1.15);
  }

  // 独树成林
  {
    const x=88,z=18,y=groundHeight(x,z);
    const banyan=new THREE.Group();
    const bark=standard({color:'#7a5c43'});
    for(let i=0;i<9;i++){
      const angle=i/9*TAU;
      const trunk=cylinder(banyan,x+Math.cos(angle)*1.15,y+2.6,z+Math.sin(angle)*1.15,.34,.58,5.4,bark,8);
      trunk.rotation.z=Math.cos(angle)*.16;
      trunk.rotation.x=-Math.sin(angle)*.16;
    }
    const canopy=[];
    for(let i=0;i<18;i++){
      const angle=random()*TAU,radius=random()*4.1;
      canopy.push([x+Math.cos(angle)*radius,y+6.8+random()*2.2,z+Math.sin(angle)*radius,
        2.1+random()*1.7,1.3+random()*.9,2.1+random()*1.7,angle,greens[i%greens.length]]);
    }
    batches(banyan,canopyGeometry,canopyMaterial,canopy,{cast:true});
    const roots=[];
    for(let i=0;i<42;i++){
      const angle=random()*TAU,radius=2.2+random()*4.6;
      roots.push([x+Math.cos(angle)*radius,y+2.15,z+Math.sin(angle)*radius,.055,4.3,.055,angle,'#8a6a4d']);
    }
    batches(banyan,new THREE.CylinderGeometry(.7,1,1,5),standard(),roots);
    group.add(banyan);
    label('独树成林',x,y+10.2,z,1.1);
  }

  // 莫里瀑布
  const waterfallTexture=(()=>{
    const canvas=createCanvas();
    canvas.width=128;canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='rgba(205,238,238,.72)';
    ctx.fillRect(0,0,128,256);
    for(let i=0;i<70;i++){
      ctx.fillStyle=i%3?'rgba(255,255,255,.72)':'rgba(126,190,196,.55)';
      const x=random()*128;
      ctx.fillRect(x,random()*40,1+random()*3,150+random()*106);
    }
    const texture=new THREE.CanvasTexture(canvas);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  })();
  {
    const cliffMaterial=standard({color:'#7f8b76',flatShading:true});
    const rocks=[];
    for(let i=0;i<22;i++){
      const x=108+random()*8,z=-66+random()*17,size=1.7+random()*3.2;
      rocks.push([x,groundHeight(x,z)+size*.35,z,size,size*1.25,size*.9,random()*TAU,'#7f8b76',random()*.25,random()*.25]);
    }
    batches(group,new THREE.DodecahedronGeometry(1,0),cliffMaterial,rocks,{cast:true});
    const fallsMaterial=new THREE.MeshBasicMaterial({map:waterfallTexture,transparent:true,opacity:.82,
      side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
    const falls=new THREE.Mesh(new THREE.PlaneGeometry(7.0,10.5,1,8),fallsMaterial);
    falls.position.set(102,6.9,-58);
    falls.rotation.y=-.72;
    group.add(falls);
    const pool=new THREE.Mesh(new THREE.CircleGeometry(4.2,28).rotateX(-Math.PI/2),
      standard({color:'#7db8b2',roughness:.2,transparent:true,opacity:.88}));
    pool.position.set(97.5,1.92,-54);
    group.add(pool);
    const mist=[];
    for(let i=0;i<26;i++)mist.push([98+(random()-.5)*7,2.4+random()*2.2,-52+(random()-.5)*7,
      .8+random()*1.5,.38+random()*.6,.8+random()*1.5,random()*TAU,'#eef5e9']);
    batches(group,new THREE.SphereGeometry(1,10,7),
      new THREE.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false}),mist,{receive:false});
    label('莫里瀑布',103,14.6,-56,1.1);
  }

  // Viewing decks and village-site signs.
  function deck(x,z,yaw,labelText){
    const y=groundHeight(x,z);
    const deckGroup=new THREE.Group();
    box(deckGroup,x,y+.28,z,5.2,.28,3.6,wood,yaw);
    for(const dx of [-2.35,2.35])for(const dz of [-1.55,1.55]){
      const cos=Math.cos(yaw),sin=Math.sin(yaw);
      box(deckGroup,x+dx*cos-dz*sin,y+.85,z+dx*sin+dz*cos,.16,1.15,.16,darkWood,yaw);
    }
    box(deckGroup,x-Math.sin(yaw)*1.62,y+1.35,z+Math.cos(yaw)*1.62,5.0,.13,.15,darkWood,yaw);
    group.add(deckGroup);
    if(labelText)label(labelText,x,y+3.1,z,.92);
  }
  deck(18,58,0,'瑞丽江观景台');
  deck(76,-18,-.35,'勐秀观景台');

  for(const site of villageSites){
    const y=groundHeight(site.x,site.z);
    const stones=[];
    for(let i=0;i<28;i++){
      const angle=i/28*TAU;
      const x=site.x+Math.cos(angle)*site.radius*.72;
      const z=site.z+Math.sin(angle)*site.radius*.72;
      stones.push([x,groundHeight(x,z)+.18,z,.42,.36,.34,angle,'#b7ad94']);
    }
    batches(group,new THREE.DodecahedronGeometry(1,0),standard({flatShading:true}),stones);
    box(group,site.x+3.4,y+.75,site.z+3.2,.18,1.5,.18,darkWood);
    label(site.name,site.x,y+2.45,site.z,.95);
  }
  // Stone lanterns along the walking routes and a rest pavilion at each
  // village site: environment modules that make the open map feel inhabited
  // without pretending settlements are already built.
  const lanternPosts=[],lanternHeads=[],lanternGlow=[];
  for(const route of bigMapRoutes){
    let travelled=7;
    for(let i=1;i<route.length;i++){
      const [ax,az]=route[i-1],[bx,bz]=route[i];
      const length=Math.hypot(bx-ax,bz-az);
      for(let d=travelled;d<length;d+=15){
        const t=d/length;
        const side=(Math.floor(d/15)%2)?1:-1;
        const px=ax+(bx-ax)*t+(-(bz-az)/length)*2.1*side;
        const pz=az+(bz-az)*t+((bx-ax)/length)*2.1*side;
        if(inCore(px,pz))continue;
        const py=groundHeight(px,pz);
        lanternPosts.push([px,py+.55,pz,.2,1.1,.2,0,'#9a917e']);
        lanternHeads.push([px,py+1.28,pz,.52,.16,.52,0,'#7d7666']);
        lanternGlow.push([px,py+1.02,pz,.3,.34,.3,0,'#ffe9b0']);
      }
      travelled=(travelled-length)%15; if(travelled<0)travelled+=15;
    }
  }
  batches(group,new THREE.BoxGeometry(1,1,1),standard(),lanternPosts);
  batches(group,new THREE.ConeGeometry(1,1,4),standard({flatShading:true}),lanternHeads);
  batches(group,new THREE.BoxGeometry(1,1,1),
    new THREE.MeshBasicMaterial({toneMapped:false}),lanternGlow);
  for(const site of villageSites){
    const px=site.x-site.radius*.42,pz=site.z+site.radius*.34;
    const py=groundHeight(px,pz);
    for(const [dx,dz] of [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]])
      box(group,px+dx,py+1.05,pz+dz,.16,2.1,.16,darkWood);
    const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(2.15,1.05,4),standard({color:'#7d9a72',flatShading:true}));
    roofMesh.position.set(px,py+2.62,pz);roofMesh.rotation.y=Math.PI/4;
    roofMesh.castShadow=true;group.add(roofMesh);
    box(group,px,py+.48,pz,2.1,.14,.55,wood);
    box(group,px,py+.24,pz-.75,2.1,.48,.14,wood);
  }
  // Empty south-market stall frames: a place waiting for neighbours, not a
  // pretend busy market.
  for(let i=0;i<4;i++){
    const x=98+i*5.2,z=59,y=groundHeight(x,z);
    box(group,x,y+.55,z,3.4,.18,1.7,wood);
    for(const dx of [-1.45,1.45])box(group,x+dx,y+1.15,z,.15,2.3,.15,darkWood);
    box(group,x,y+2.38,z,3.9,.16,2.25,standard({color:['#c9b98f','#a9bd9a','#d6b49a','#b7c5bd'][i]}));
  }

  // Exploration markers.
  const markerGeometry=new THREE.RingGeometry(.72,.92,36).rotateX(-Math.PI/2);
  const crystalGeometry=new THREE.OctahedronGeometry(.24,0);
  for(const point of explorationPoints){
    const y=groundHeight(point.x,point.z);
    const material=new THREE.MeshBasicMaterial({color:'#fff0b8',transparent:true,opacity:.72,
      side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
    const ring=new THREE.Mesh(markerGeometry,material);
    ring.position.set(point.x,y+.09,point.z);
    ring.renderOrder=3;
    const crystal=new THREE.Mesh(crystalGeometry,new THREE.MeshStandardMaterial({
      color:'#bfe3c8',emissive:'#6fae7d',emissiveIntensity:.45,roughness:.35}));
    crystal.position.set(point.x,y+.72,point.z);
    group.add(ring,crystal);
    markerMeshes.set(point.id,{ring,crystal,material,baseY:y+.72});
  }

  // Clouds, birds and fireflies give the larger sky depth without a heavy
  // post-processing pass.
  const clouds=new THREE.Group();
  const cloudMaterial=new THREE.MeshBasicMaterial({color:'#fffaf0',transparent:true,opacity:.58,depthWrite:false});
  for(let i=0;i<20;i++){
    const cloud=new THREE.Group();
    const puffs=3+Math.floor(random()*3);
    for(let j=0;j<puffs;j++){
      const puff=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),cloudMaterial);
      puff.position.set(j*1.7-puffs*.8,random()*.5,random()*1.2);
      puff.scale.set(2.2+random()*2.4,.62+random()*.5,1.25+random()*1.1);
      cloud.add(puff);
    }
    cloud.position.set(-125+random()*250,25+random()*13,-95+random()*190);
    clouds.add(cloud);
  }
  group.add(clouds);

  const birds=new THREE.Group();
  const birdMaterial=new THREE.MeshBasicMaterial({color:'#49665a',side:THREE.DoubleSide});
  const birdList=[];
  for(let i=0;i<14;i++){
    const bird=new THREE.Group();
    for(const side of [-1,1]){
      const wing=new THREE.Mesh(new THREE.PlaneGeometry(.72,.2),birdMaterial);
      wing.position.x=side*.34;
      wing.rotation.z=side*.38;
      bird.add(wing);
    }
    bird.userData={radius:18+random()*38,height:15+random()*10,speed:.035+random()*.035,phase:random()*TAU,
      centerX:-45+random()*90,centerZ:-45+random()*90};
    birds.add(bird);
    birdList.push(bird);
  }
  group.add(birds);

  const fireflyPositions=[];
  for(let i=0;i<220;i++){
    const point=explorationPoints[Math.floor(random()*explorationPoints.length)];
    const x=point.x+(random()-.5)*22,z=point.z+(random()-.5)*22;
    fireflyPositions.push(x,groundHeight(x,z)+.7+random()*1.8,z);
  }
  const fireflyGeometry=new THREE.BufferGeometry();
  fireflyGeometry.setAttribute('position',new THREE.Float32BufferAttribute(fireflyPositions,3));
  const fireflyMaterial=new THREE.PointsMaterial({color:'#ffe9a3',size:.17,transparent:true,opacity:0,depthWrite:false});
  const fireflies=new THREE.Points(fireflyGeometry,fireflyMaterial);
  group.add(fireflies);

  function setDiscovered(next){
    discovered=new Set(next??[]);
    for(const [id,marker] of markerMeshes){
      const done=discovered.has(id);
      marker.material.color.set(done?'#e8bd62':'#fff0b8');
      marker.crystal.material.color.set(done?'#f0cf7a':'#bfe3c8');
      marker.crystal.material.emissive.set(done?'#b9822e':'#6fae7d');
    }
  }
  setDiscovered(discovered);

  function update(player,time,lanternLevel=0){
    const {column,row}=chunkFor(player.x,player.z);
    const key=column+','+row;
    if(key!==lastChunkKey){
      lastChunkKey=key;
      visibleChunks=0;detailChunks=0;
      for(const chunk of chunkGroups.values()){
        const distance=Math.hypot(player.x-chunk.x,player.z-chunk.z);
        chunk.chunk.visible=distance<=74;
        chunk.detail.visible=distance<=48;
        if(chunk.chunk.visible)visibleChunks++;
        if(chunk.detail.visible)detailChunks++;
      }
    }
    riverMaterial.color.setHSL(.47,.34,.48+.035*Math.sin(time*.7));
    glintMaterial.opacity=.30+.18*(.5+.5*Math.sin(time*1.7));
    waterfallTexture.offset.y=-(time*.16%1);
    for(const cloud of clouds.children){
      cloud.position.x+=.0035;
      if(cloud.position.x>138)cloud.position.x=-138;
    }
    for(const bird of birdList){
      const data=bird.userData;
      const angle=data.phase+time*data.speed;
      bird.position.set(data.centerX+Math.cos(angle)*data.radius,
        data.height+Math.sin(time*.8+data.phase)*.8,
        data.centerZ+Math.sin(angle)*data.radius);
      bird.rotation.y=-angle;
      bird.rotation.z=Math.sin(time*7+data.phase)*.18;
    }
    fireflyMaterial.opacity=lanternLevel*.9;
    fireflies.visible=lanternLevel>.03;
    for(const [id,marker] of markerMeshes){
      const pulse=1+.10*Math.sin(time*2.2+id.length);
      marker.ring.scale.setScalar(pulse);
      marker.material.opacity=discovered.has(id)?.48:.66+.18*Math.sin(time*2.2+id.length);
      marker.crystal.position.y=marker.baseY+.10*Math.sin(time*1.8+id.length);
      marker.crystal.rotation.y=time*.8+id.length;
    }
    for(const entry of labels){
      entry.plate.sprite.visible=Math.hypot(player.x-entry.x,player.z-entry.z)<=66;
    }
  }

  function setSeason(season){
    const looks={
      spring:{terrain:'#ffffff',canopy:'#ffffff',river:'#69aaa8',terrace:'#ffffff'},
      summer:{terrain:'#eef7dc',canopy:'#e4f2cf',river:'#5da8a4',terrace:'#eef3cf'},
      autumn:{terrain:'#f7e3bd',canopy:'#f2cf9d',river:'#72aaa0',terrace:'#f4d98f'},
      winter:{terrain:'#e2e8df',canopy:'#d5dfd8',river:'#82b8b4',terrace:'#e4e8d8'},
    };
    const look=looks[season]??looks.spring;
    terrainMaterial.color.set(look.terrain);
    canopyMaterial.color.set(look.canopy);
    riverMaterial.color.set(look.river);
    terraceMaterial.color.set(look.terrace);
  }
  setSeason('spring');

  return {
    group,
    groundSurface:terrain,
    update,
    setSeason,
    setDiscovered,
    stats:()=>({visibleChunks,detailChunks,totalChunks:chunkGroups.size,trees,bamboo,detailItems}),
    dispose(){
      for(const {plate} of labels)plate.dispose();
      waterfallTexture.dispose();
      group.traverse(object=>{
        object.geometry?.dispose?.();
        const materials=Array.isArray(object.material)?object.material:[object.material];
        for(const material of materials)material?.dispose?.();
      });
    },
  };
}
