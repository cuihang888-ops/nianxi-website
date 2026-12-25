import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {packWorld} from './render-batches.js';
import {host} from './browser-host.js';
import {rounded,oval} from './canvas-paths.js';

// 安和里比例样片: 1 world unit = 1 metre everywhere.
// Person 1.7m, door 2.1m, market shop 3.5m high, 1亩=666.67m²,
// 300亩 farm = 447×447m, 500亩 candidate = 577×577m, basin 2000×1500m.
const {canvas}=host;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.22;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog('#dfe9cf',420,2100);
const camera=new THREE.PerspectiveCamera(42,1,.5,4200);

// sky dome
const skyUniforms={top:{value:new THREE.Color('#79b4dd')},horizon:{value:new THREE.Color('#eef3d8')}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(2600,24,14),new THREE.ShaderMaterial({
  uniforms:skyUniforms,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 v;uniform vec3 top;uniform vec3 horizon;void main(){float h=clamp(v.y,0.,1.);gl_FragColor=vec4(mix(horizon,top,pow(h,.55)),1.);}',
}));
sky.frustumCulled=false;scene.add(sky);

scene.add(new THREE.HemisphereLight('#fff3d8','#7a8a66',1.75));
const sun=new THREE.DirectionalLight('#ffe4b4',2.6);
sun.position.set(-320,520,260);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-64,right:64,top:64,bottom:-64,far:1600});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-0.0002;sun.shadow.normalBias=.12;
scene.add(sun,sun.target);

const rand=(seed=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647;})(20261225);
// Reuse construction inputs too: thousands of identical face and shop parts
// would otherwise be allocated on the phone before the first frame.
const materials=new Map(),geometries=new Map();
function mat(color,rough=.95){
  const key=color+':'+rough;
  if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:rough}));
  return materials.get(key);
}
function geometry(Type,...args){
  let shapes=geometries.get(Type);
  if(!shapes){shapes=new Map();geometries.set(Type,shapes);}
  const key=args.join(':');
  if(!shapes.has(key))shapes.set(key,new Type(...args));
  return shapes.get(key);
}

function canvasTexture(draw,w=256,h=256,rx=1,ry=1){
  const c=host.createCanvas();c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(rx,ry);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
const roofTex=canvasTexture((g,w,h)=>{
  g.fillStyle='#5f8266';g.fillRect(0,0,w,h);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col*32+(row%2)*16-16,y=row*32;
    g.fillStyle=['#6d9474','#55755e','#7aa382','#628a6a'][(row+col)%4];
    rounded(g,x+2,y+2,28,30,7);g.fill();
    g.fillStyle='rgba(255,255,240,.16)';g.fillRect(x+5,y+4,22,5);
    g.fillStyle='rgba(30,50,36,.28)';g.fillRect(x+3,y+27,26,4);
  }
},256,256,3,2);
const wallTex=canvasTexture((g,w,h)=>{
  g.fillStyle='#f0e2c4';g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){
    g.fillStyle=`rgba(${170+rand()*60},${140+rand()*50},${90+rand()*40},.12)`;
    g.fillRect(rand()*w,rand()*h,3,3);
  }
  g.strokeStyle='rgba(150,120,80,.18)';
  for(let y=0;y<h;y+=42){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
},256,256,2,1);
const pathTex=canvasTexture((g,w,h)=>{
  g.fillStyle='#c9b48c';g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){
    const x=rand()*w,y=rand()*h,r=12+rand()*24;
    g.fillStyle=['#d8c49a','#e2d0aa','#bfa87e','#d0ba90'][i%4];
    oval(g,x,y,r,r*.62,rand()*3);g.fill();
    g.strokeStyle='rgba(120,96,60,.35)';g.stroke();
  }
},256,256,26,2);
const grassTex=canvasTexture((g,w,h)=>{
  g.fillStyle='#a8c48a';g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){
    g.strokeStyle=`rgba(${70+rand()*70},${130+rand()*70},${60+rand()*40},.5)`;
    const x=rand()*w,y=rand()*h;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(rand()-.5)*4,y-4-rand()*5);g.stroke();
  }
},256,256,140,105);
const roofMat=new THREE.MeshStandardMaterial({map:roofTex,roughness:.92});
const wallMat=new THREE.MeshStandardMaterial({map:wallTex,roughness:.96});
function box(x,y,z,w,h,d,color,parent=scene){
  const m=new THREE.Mesh(geometry(THREE.BoxGeometry,w,h,d),mat(color));
  m.position.set(x,y,z);m.castShadow=w>=5&&h>=1;m.receiveShadow=true;parent.add(m);return m;
}
const labels=[];
function label(text,x,y,z,scale=1,color='#fff6e3'){
  const c=host.createCanvas();c.width=512;c.height=96;
  const g=c.getContext('2d');g.font='700 44px "Microsoft YaHei",sans-serif';
  const w=Math.min(500,g.measureText(text).width+44);
  g.fillStyle='rgba(52,74,60,.88)';
  rounded(g,(512-w)/2,10,w,76,20);g.fill();
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,256,50,w-30);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(26*scale,4.9*scale,1);sp.position.set(x,y,z);sp.renderOrder=9;scene.add(sp);labels.push({sp,scale});
  return sp;
}

// terrain 2000x1500, gentle basin, rim mountains
const WORLD={w:2000,h:1500};
const walkSurfaces=[];
const riverZ=x=>640+Math.sin(x*.0022)*46;
const lakeRadius=(x,z)=>Math.hypot((x+620)/202.5,(z+430)/108);
const heightAt=(x,z)=>{
  const rim=Math.max(0,(Math.hypot(x/1050,z/800)-.82))*150;
  const roll=Math.sin(x*.004)*Math.cos(z*.005)*3+Math.sin(x*.013+z*.01)*1.2;
  if(Math.abs(z+60)<70&&Math.abs(x)<460)return 0;
  const farmFlat=(x>-560&&x<-60&&z>60&&z<560)?0:1;
  const eastFlat=(x>180&&x<820&&z>-420&&z<220)?0:1;
  const elevation=rim+roll*Math.min(farmFlat,eastFlat);
  // Clear an extra terrain cell at the shoreline so peaks between vertices
  // cannot break through the thin water surfaces at overview distance.
  const bank=Math.min((lakeRadius(x,z)-1)*108,Math.abs(z-riverZ(x))-32);
  return Math.min(elevation,Math.max(0,bank-21)*.65);
};
{
  const geo=new THREE.PlaneGeometry(WORLD.w,WORLD.h,140,105);
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=[];
  const cA=new THREE.Color('#8fb573'),cB=new THREE.Color('#b5c984'),
    cC=new THREE.Color('#6d9a5e'),cRock=new THREE.Color('#9a9584'),tmp=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=heightAt(x,z);
    pos.setY(i,y);
    const n=Math.sin(x*.021)*Math.cos(z*.017)*.5+.5;
    tmp.copy(cA).lerp(cB,n).lerp(cC,Math.max(0,Math.sin(x*.006+z*.009))*.35);
    if(y>42)tmp.lerp(cRock,Math.min(1,(y-42)/70));
    colors.push(tmp.r,tmp.g,tmp.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,map:grassTex,roughness:1}));
  ground.receiveShadow=true;ground.userData.keep=true;scene.add(ground);
  walkSurfaces.push(ground);
}
// far mountains
for(let i=0;i<42;i++){
  const a=i/42*Math.PI*2,r=1180+rand()*260;
  const cone=new THREE.Mesh(new THREE.ConeGeometry(190+rand()*170,240+rand()*220,6),
    mat(i%3?'#7d9b84':'#6d8f7c'));
  cone.position.set(Math.cos(a)*r,60,Math.sin(a)*r*.78);scene.add(cone);
}
// Ruili river along south + Nongmo lake NW
function ribbon(points,width,color,y,opacity=1){
  const verts=[],idx=[],uvs=[];
  points.forEach(([x,z],i)=>{
    const [nx,nz]=points[Math.min(i+1,points.length-1)],[px,pz]=points[Math.max(i-1,0)];
    let dx=nx-px,dz=nz-pz;const len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
    verts.push(x-dz*width/2,y,z+dx*width/2,x+dz*width/2,y,z-dx*width/2);
    uvs.push(i*7,0,i*7,2.2);
    if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,map:color==='#c9b48c'?pathTex:null,roughness:color==='#c9b48c'?.96:.18,metalness:.08,
    transparent:opacity<1,opacity,side:THREE.DoubleSide}));
  if(color==='#c9b48c')walkSurfaces.push(mesh);
  mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
const riverPts=[];for(let x=-1000;x<=1000;x+=80)riverPts.push([x,riverZ(x)]);
ribbon(riverPts,64,'#5fa8b8',1.2,.94);
label('瑞丽江',120,26,650,2.2);
{
  const lake=new THREE.Mesh(new THREE.CircleGeometry(150,40),
    new THREE.MeshStandardMaterial({color:'#6fb6c4',roughness:.15,metalness:.08,transparent:true,opacity:.95}));
  lake.rotation.x=-Math.PI/2;lake.scale.set(1.35,.72,1);lake.position.set(-620,1.4,-430);
  lake.receiveShadow=true;scene.add(lake);
  label('弄莫湖',-620,30,-430,2);
}
// avenue west-east through market, road south to farm
ribbon([[-980,-60],[-500,-52],[0,-60],[500,-48],[980,-70]],15,'#c9b48c',.55);
ribbon([[0,-60],[-60,160],[-140,330],[-180,470]],9,'#c9b48c',.55);
ribbon([[300,-55],[430,140],[520,330]],9,'#c9b48c',.55);
label('瑞丽大道',-330,20,-95,1.7);

// ---- market: low shops + stalls, person-scale ----
const MARKET={x:0,z:-60};
const FARM={x:-310,z:310,side:447};
const GATE={x:-122,z:155};
function footY(x,z){
  if(Math.abs(x-FARM.x)<FARM.side/2&&Math.abs(z-FARM.z)<FARM.side/2)return .7;
  const road=MARKET.z+(x<0?-x*.016:x*.024);
  return Math.abs(x)<460&&Math.abs(z-road)<7.5?.55:heightAt(x,z);
}
const shopColors=['#f2e4c8','#e8d5b0','#dfe8d2','#f0dcc4','#e6e0cc'];
for(let side=-1;side<=1;side+=2){
  for(let i=0;i<9;i++){
    const x=-150+i*36+(side>0?14:0),z=MARKET.z+side*24;
    const w=24+rand()*8,h=4.2+rand()*1.6,d=15;
    const shopBody=box(x,h/2,z,w,h,d,shopColors[i%shopColors.length]);shopBody.material=wallMat;
    const roof=box(x,h+.9,z,w+3,1.1,d+3,i%3?'#7d9b74':'#a86a4e');if(i%3)roof.material=roofMat;
    roof.rotation.z=0;
    // awning
    const awn=box(x,3.35,z-side*(d/2+1.7),w*.66,.16,3.6,i%2?'#c96f52':'#5e8f6e');
    awn.rotation.x=side*.32;
  }
  for(let i=0;i<12;i++){
    const x=-165+i*30,z=MARKET.z+side*11.5;
    box(x,.55,z,5.4,1.1,2.6,'#a9825c');
    for(const dx of[-2.4,2.4])box(x+dx,1.5,z,.16,3,.16,'#7a5c3e');
    const canopy=box(x,3.05,z,6,.16,3.6,['#d98c5f','#7fae7a','#e3c878','#c96f7a'][i%4]);
    canopy.rotation.x=side*.14;
    for(let f=0;f<4;f++)box(x-1.8+f*1.2,1.32,z,1,.45,1.6,['#e8a13c','#c94f3d','#7fae5a','#f2d06b'][(i+f)%4]);
  }
}
label('瑞丽集市',0,26,-60,2);

// ---- people (1.7m) ----
function person(x,z,coat,trim='#f2e4c8',scale=1,style=0){
  const g=new THREE.Group();
  const skin=mat('#eebd94'),dark=mat('#2e2620');
  const add=(mesh,px,py,pz)=>{mesh.position.set(px,py,pz);g.add(mesh);return mesh;};
  // legs + shoes (total height 1.7m)
  const legMat=mat(style%2?trim:'#5a4a52');
  for(const sx of[-1,1]){
    add(new THREE.Mesh(geometry(THREE.CapsuleGeometry,.075,.75,4,8),legMat),sx*.11,.48,0);
    const shoe=add(new THREE.Mesh(geometry(THREE.BoxGeometry,.13,.07,.26),mat('#4a3828')),sx*.11,.035,.045);
  }
  // skirt / longyi for some, torso tapered
  if(style%3!==1){
    const skirt=add(new THREE.Mesh(geometry(THREE.CylinderGeometry,.19,.34,.78,14),mat(trim)),0,.72,0);
    const hem=add(new THREE.Mesh(geometry(THREE.TorusGeometry,.335,.025,6,20),mat(coat)),0,.36,0);
    hem.rotation.x=Math.PI/2;
  }
  const torso=add(new THREE.Mesh(geometry(THREE.CylinderGeometry,.17,.23,.62,14),mat(coat)),0,1.18,0);
  const sash=add(new THREE.Mesh(geometry(THREE.TorusGeometry,.215,.035,6,18),mat(trim)),0,.95,0);
  sash.rotation.x=Math.PI/2;
  const collar=add(new THREE.Mesh(geometry(THREE.TorusGeometry,.105,.03,6,16),mat(trim)),0,1.47,0);
  collar.rotation.x=Math.PI/2.3;
  // arms angled down, hands
  for(const sx of[-1,1]){
    const arm=add(new THREE.Mesh(geometry(THREE.CapsuleGeometry,.062,.42,4,8),mat(coat)),sx*.27,1.16,0);
    arm.rotation.z=sx*.38;
    add(new THREE.Mesh(geometry(THREE.SphereGeometry,.065,10,8),skin),sx*.37,.88,0);
  }
  // head, face, hair
  add(new THREE.Mesh(geometry(THREE.SphereGeometry,.205,22,18),skin),0,1.6,0);
  for(const sx of[-1,1]){
    add(new THREE.Mesh(geometry(THREE.SphereGeometry,.024,8,8),dark),sx*.072,1.62,.185);
    const cheek=add(new THREE.Mesh(geometry(THREE.SphereGeometry,.032,8,8),mat('#e89a7a',1)),sx*.095,1.575,.125);
    cheek.scale.z=.45;cheek.position.set(sx*.12,1.545,.16);
  }
  const mouth=add(new THREE.Mesh(geometry(THREE.TorusGeometry,.03,.008,6,12,Math.PI),mat('#a85a4a')),0,1.555,.15);
  mouth.rotation.z=Math.PI;
  const hair=add(new THREE.Mesh(geometry(THREE.SphereGeometry,.218,22,16,0,Math.PI*2,0,Math.PI*.58),mat('#33261e')),0,1.645,-.015);
  if(style%2===0){ // bun + flower
    add(new THREE.Mesh(geometry(THREE.SphereGeometry,.1,12,10),mat('#33261e')),0,1.85,-.06);
    add(new THREE.Mesh(geometry(THREE.SphereGeometry,.045,10,8),mat('#e87a9a')),.09,1.82,.02);
  }else{ // straw hat
    const brim=add(new THREE.Mesh(geometry(THREE.CylinderGeometry,.3,.32,.03,18),mat('#d9b96a')),0,1.76,0);
    add(new THREE.Mesh(geometry(THREE.ConeGeometry,.17,.14,16),mat('#c9a854')),0,1.83,0);
  }
  g.position.set(x,heightAt(x,z),z);g.scale.setScalar(scale);
  g.rotation.y=rand()*6.28;scene.add(g);return g;
}
const hero=person(9,-52,'#d96f4e','#7a4a6b',1,0);hero.rotation.y=2.6;
label('安和里村民',9,3.6,-52,.5);
const crowd=[];
for(let i=0;i<0;i++){
  const x=-170+rand()*340,z=MARKET.z+(rand()<.5?-1:1)*(7+rand()*6);
  crowd.push({g:person(x,z,['#c96f52','#5e8f6e','#4a6b8a','#b8547a','#d9a441'][i%5],['#7a4a6b','#3f6b5a','#8a5a3a','#5a6b8a','#a83f4a'][i%5],1,i),
    phase:rand()*6.28,baseX:x,baseZ:z});
}
// dense street life: vendors, shoppers, children, carriers
const streetLife=[];
{
  const coats=['#c96f52','#5e8f6e','#4a6b8a','#b8547a','#d9a441','#7a5a8a','#3f7a7a','#a83f4a'];
  const trims=['#7a4a6b','#3f6b5a','#8a5a3a','#5a6b8a','#a83f4a','#4a6b4a'];
  // vendors behind stalls
  for(let side=-1;side<=1;side+=2)for(let i=0;i<12;i++){
    const x=-165+i*30,z=MARKET.z+side*13.6;
    const v=person(x,z,coats[(i+side+12)%8],trims[i%6],1,i+side);
    v.rotation.y=side<0?0:Math.PI;
    streetLife.push({g:v,kind:'vendor',phase:rand()*6.28});
    // shopper in front of some stalls
    if(i%2===0){
      const sh=person(x+1.8,MARKET.z+side*8.6,coats[(i+3)%8],trims[(i+2)%6],1,i+1);
      sh.rotation.y=side<0?Math.PI:0;
      streetLife.push({g:sh,kind:'shopper',phase:rand()*6.28});
    }
  }
  // walking crowd both lanes
  for(let i=0;i<18;i++){
    const lane=i%2?2.8:-2.8;
    const x=-70+rand()*140,z=MARKET.z+lane+(rand()-.5)*2.4;
    const child=i%9===0;
    const w=person(x,z,coats[i%8],trims[i%6],child?.62:1,i);
    streetLife.push({g:w,kind:'walk',phase:rand()*6.28,dir:lane>0?1:-1,
      speed:.55+rand()*.5,baseZ:z});
  }
  // carriers with shoulder pole + baskets
  for(let i=0;i<6;i++){
    const x=-120+i*44,z=MARKET.z+(i%2?4.6:-4.6);
    const c=person(x,z,coats[(i+5)%8],trims[i%6],1,1);
    const pole=box(0,0,0,.07,.07,2.5,'#a9825c',c);
    pole.position.set(0,1.52,0);pole.rotation.x=Math.PI/2;
    for(const sz of[-1,1]){
      const basket=new THREE.Mesh(geometry(THREE.CylinderGeometry,.42,.3,.55,10),mat('#b08954'));
      basket.position.set(0,.95,sz*1.15);c.add(basket);
      for(let f=0;f<4;f++){
        const fruit=new THREE.Mesh(geometry(THREE.SphereGeometry,.15,8,8),mat(['#e8a13c','#c94f3d','#7fae5a'][f%3]));
        fruit.position.set((rand()-.5)*.4,1.28,sz*1.15+(rand()-.5)*.4);c.add(fruit);
      }
    }
    streetLife.push({g:c,kind:'walk',phase:rand()*6.28,dir:i%2?1:-1,speed:.5,baseZ:z});
  }
  // seated tea drinkers
  for(let i=0;i<8;i++){
    const x=-90+i*26,z=MARKET.z-17.5;
    box(x,.28,z,1.7,.12,.5,'#8a6a4a');
    box(x-.7,.14,z,.12,.28,.44,'#7a5c3e');box(x+.7,.14,z,.12,.28,.44,'#7a5c3e');
    const sitter=person(x,z-.1,coats[i%8],trims[i%6],1,i);
    sitter.position.y=-.42;sitter.rotation.y=0;
    streetLife.push({g:sitter,kind:'sit',phase:rand()*6.28});
    box(x+.55,.62,z+.55,.5,.5,.5,'#a9825c');
  }
}
function horse(x,z){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,1.05,4,10),mat('#8a5f3d'));
  body.rotation.z=Math.PI/2;body.position.y=1.18;g.add(body);
  const neck=box(.78,1.5,0,.34,.85,.3,'#8a5f3d',g);neck.rotation.z=-.6;
  box(1.12,1.82,0,.55,.26,.26,'#7a5233',g);
  for(const [lx,lz] of [[-.55,.2],[.55,.2],[-.55,-.2],[.55,-.2]])
    box(lx,.48,lz,.15,.96,.15,'#75502f',g);
  box(0,1.52,0,.62,.12,.52,'#b8544a',g);
  g.position.set(x,heightAt(x,z),z);g.rotation.y=-.7;scene.add(g);return g;
}
horse(16,-34);

// ---- 300亩 farm: 447×447m, courtyard at NE corner ----
{
  const half=FARM.side/2;
  const plotColors=['#a8c86a','#8fbc5e','#c9d977','#7fb8a8','#e3cf7a','#9cc46e'];
  const cols=9,rows=9,pw=FARM.side/cols,pd=FARM.side/rows;
  const meadow=canvasTexture((g,w,h)=>{
    // Keep ground detail independent of the world's placement sequence.
    let seed=317;
    const next=()=>((seed=seed*16807%2147483647)/2147483647);
    g.fillStyle='#f1fcde';g.fillRect(0,0,w,h);
    for(let i=0;i<400;i++){
      const x=w*next(),y=h*next(),r=3+next()*20;
      g.fillStyle=i%2?'rgba(78,145,54,.08)':'rgba(255,242,165,.20)';
      oval(g,x,y,r,r*.48,next()*2);g.fill();
    }
    for(let i=0;i<1400;i++){
      const x=w*next(),y=h*next();
      g.strokeStyle=i%2?'#d5e9bd':'#ffffe8';g.lineWidth=1.7;
      g.beginPath();g.moveTo(x-3,y-2);g.lineTo(x,y);g.lineTo(x+1,y-4);g.stroke();
    }
  },512,512,4,4);
  const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
    new THREE.MeshStandardMaterial({map:meadow,roughness:.9}),cols*rows);
  const m4=new THREE.Matrix4(),col=new THREE.Color();let n=0;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x=FARM.x-half+pw*(c+.5),z=FARM.z-half+pd*(r+.5);
    m4.makeScale(pw-2.4,.7,pd-2.4);m4.setPosition(x,.35,z);
    inst.setMatrixAt(n,m4);
    inst.setColorAt(n,col.set(plotColors[(r*3+c)%plotColors.length]));
    n++;
  }
  inst.receiveShadow=true;scene.add(inst);
  // bamboo fence perimeter with gate gap on east side
  const posts=[];
  for(let t=-half;t<=half;t+=6){
    posts.push([FARM.x+t,FARM.z-half],[FARM.x+t,FARM.z+half],[FARM.x-half,FARM.z+t]);
    if(Math.abs(t)>14)posts.push([FARM.x+half,FARM.z+t]);
  }
  const fence=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.11,1.5,6),mat('#b39a5e'),posts.length);
  posts.forEach(([x,z],i)=>{m4.identity();m4.setPosition(x,.75,z);fence.setMatrixAt(i,m4);});
  scene.add(fence);
  // dashed boundary line above fence
  const pts=[];
  for(let t=-half;t<half;t+=18){
    pts.push(FARM.x+t,3.2,FARM.z-half,FARM.x+Math.min(t+10,half),3.2,FARM.z-half);
    pts.push(FARM.x+t,3.2,FARM.z+half,FARM.x+Math.min(t+10,half),3.2,FARM.z+half);
    pts.push(FARM.x-half,3.2,FARM.z+t,FARM.x-half,3.2,FARM.z+Math.min(t+10,half));
    pts.push(FARM.x+half,3.2,FARM.z+t,FARM.x+half,3.2,FARM.z+Math.min(t+10,half));
  }
  const lg=new THREE.BufferGeometry();
  lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  scene.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#fff2b8'})));
  label('300亩农庄',FARM.x,34,FARM.z,1.7).userData.mapOnly=true;
}
// farm courtyard: house 14×10m, yard, sheep pen
const COURT={x:-118,z:128};
const flock=[];
{
  const courtBody=box(COURT.x,2.1,COURT.z,14,4.2,10,'#f2e4c8');courtBody.material=wallMat;
  const roof=new THREE.Mesh(new THREE.ConeGeometry(11.5,3.4,4),roofMat);
  roof.position.set(COURT.x,5.9,COURT.z);roof.rotation.y=Math.PI/4;
  roof.scale.set(1,1,.72);roof.castShadow=true;scene.add(roof);
  box(COURT.x,1.05,COURT.z+5.2,1.1,2.1,.24,'#6b4a2f'); // door 2.1m
  box(COURT.x+11,1.4,COURT.z+4,7,2.8,6,'#e8d5b0');
  label('安和里村民家',COURT.x,13,COURT.z,1.1);
  person(COURT.x+3,COURT.z+10,'#5e8f6e','#8a5a3a',1,1);
  horse(COURT.x+16,COURT.z+12);
  for(let i=0;i<14;i++){
    const x=COURT.x-26+(i%5)*4+rand()*1.5,z=COURT.z+18+Math.floor(i/5)*4+rand()*2;
    const group=new THREE.Group();group.position.set(x,footY(x,z),z);scene.add(group);
    const wool=i%3?'#fff5da':'#f8e5c5';
    function puff(color,x,y,z,w,h,d){
      const m=new THREE.Mesh(geometry(THREE.SphereGeometry,1,10,8),mat(color));
      m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m;
    }
    puff(wool,0,.62,0,.67,.48,.47);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      puff('#805539',sx*.32,.18,sz*.22,.09,.19,.09);
      puff(wool,sx*.23,.72,sz*.22,.35,.4,.3);
    }
    puff('#89573e',.62,.79,0,.31,.32,.34);
    puff(wool,.6,1.05,0,.3,.15,.34);
    puff(wool,-.61,.81,0,.18,.18,.17);
    for(const sz of [-1,1]){
      puff('#47332d',.882,.82,sz*.14,.037,.056,.04);
      puff('#bb7959',.565,.88,sz*.37,.095,.1,.19).rotation.x=sz*.45;
      puff('#e89978',.853,.736,sz*.185,.027,.039,.057);
    }
    puff('#4c3024',.93,.72,0,.039,.034,.061);
    if(i===0){
      group.scale.setScalar(.82);
      puff('#c84e39',.45,.6,0,.145,.12,.365);
      puff('#ffbe42',.65,.455,0,.093,.096,.085);
    }
    flock.push({group,x,phase:i*2.4});
  }
}
// 500亩 candidate east: 577×577 outline only
const CAND={x:500,z:-80,side:577};
{
  const half=CAND.side/2,pts=[];
  for(let t=-half;t<half;t+=26){
    pts.push(CAND.x+t,4,CAND.z-half,CAND.x+Math.min(t+15,half),4,CAND.z-half);
    pts.push(CAND.x+t,4,CAND.z+half,CAND.x+Math.min(t+15,half),4,CAND.z+half);
    pts.push(CAND.x-half,4,CAND.z+t,CAND.x-half,4,CAND.z+Math.min(t+15,half));
    pts.push(CAND.x+half,4,CAND.z+t,CAND.x+half,4,CAND.z+Math.min(t+15,half));
  }
  const lg=new THREE.BufferGeometry();
  lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  scene.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#ffffff'})));
  label('候选地 · 可容纳500亩',CAND.x,40,CAND.z,2.6);
}
// pagoda NE, banyan east, bamboo SW
{
  const px=640,pz=-520;
  box(px,3,pz,34,6,34,'#e8dcc0');
  for(let i=0;i<6;i++)box(px,9+i*7,pz,20-i*2.6,7,20-i*2.6,'#d9a441');
  const spire=new THREE.Mesh(new THREE.ConeGeometry(2.4,16,8),mat('#c9932f'));
  spire.position.set(px,58,pz);scene.add(spire);
  label('姐勒金塔',px,78,pz,2);
  const bx=820,bz=180;
  for(let i=0;i<7;i++){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.7,17,7),mat('#7a5c3e'));
    trunk.position.set(bx+(rand()-.5)*16,8.5,bz+(rand()-.5)*16);
    trunk.rotation.z=(rand()-.5)*.24;trunk.castShadow=true;scene.add(trunk);
  }
  const canopy=new THREE.Mesh(new THREE.SphereGeometry(30,16,12),mat('#5e9455'));
  canopy.scale.y=.42;canopy.position.set(bx,21,bz);canopy.castShadow=true;scene.add(canopy);
  label('独树成林',bx,44,bz,2);
}
// trees instanced, avoid farm/market/river/candidate centre
{
  const N=1700;
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.22,.34,3.4,6),mat('#7a5c3e'),N);
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5,1),
    new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),N);
  const m4=new THREE.Matrix4(),col=new THREE.Color();let n=0,guard=0;
  while(n<N&&guard++<30000){
    const x=(rand()-.5)*1960,z=(rand()-.5)*1460;
    if(Math.abs(x-FARM.x)<250&&Math.abs(z-FARM.z)<250)continue;
    if(Math.abs(z+60)<46&&Math.abs(x)<260)continue;
    if(z>585)continue;
    if(Math.hypot(x+620,z+430)<210)continue;
    const y=heightAt(x,z),s=.8+rand()*1.5;
    m4.makeScale(s,s,s);m4.setPosition(x,y+1.7*s,z);trunks.setMatrixAt(n,m4);
    m4.makeScale(s,s*(0.85+rand()*.5),s);m4.setPosition(x,y+(3.4+1.7)*s,z);
    crowns.setMatrixAt(n,m4);
    crowns.setColorAt(n,col.set(['#5e9455','#6fa85e','#87b96a','#d98c5f','#e8b8c8'][rand()<.9?Math.floor(rand()*3):3+Math.floor(rand()*2)]));
    n++;
  }
  trunks.count=crowns.count=n;
  crowns.castShadow=true;crowns.userData.canopy=true;
  scene.add(trunks,crowns);
}


// ---- detail pack: signs, windows, lanterns, goods, farm texture ----
function signBoard(g,text,index,x,y,z,ry){
  const col=index%3,row=Math.floor(index/3);
  g.save();g.translate(col*512,row*128);
  g.fillStyle='#5a4030';g.fillRect(0,0,512,128);
  g.strokeStyle='#d9b96a';g.lineWidth=8;g.strokeRect(10,10,492,108);
  g.fillStyle='#f7e8c0';g.font='700 62px "Microsoft YaHei",sans-serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,68);
  g.restore();
  const board=new THREE.BoxGeometry(7,1.75,.22);
  // Only the front uses the lettering; the other faces sample the wood edge.
  const uv=board.attributes.uv;
  for(let i=0;i<uv.count;i++){
    if(board.attributes.normal.getZ(i)===1)uv.setXY(i,(col+uv.getX(i))/3,(2-row+uv.getY(i))/3);
    else uv.setXY(i,0,0);
  }
  return board.rotateY(ry).translate(x,y,z);
}
{
  const atlas=host.createCanvas(),boards=[];atlas.width=1536;atlas.height=384;
  const names=['瑞丽茶庄','傣味小吃','翡翠玉器','热带水果','米线饵丝','竹编杂货','咖啡豆行','花卉种子','布匹成衣'];
  for(let side=-1;side<=1;side+=2){
    for(let i=0;i<9;i++){
      const x=-150+i*36+(side>0?14:0),z=MARKET.z+side*24;
      const front=z-side*7.9,ry=side<0?0:Math.PI;
      const index=(i+(side>0?4:0))%names.length;
      boards.push(signBoard(atlas.getContext('2d'),names[index],index,x,4.6,front,ry));
      for(const dx of[-7,7]){
        box(x+dx,2.3,front,2.6,2.2,.18,'#7a9ab0');       // window glass
        box(x+dx,2.3,front-side*.06,2.9,.18,.14,'#6b4a2f');
        box(x+dx,3.45,front-side*.06,2.9,.18,.14,'#6b4a2f');
        box(x+dx,1.15,front-side*.06,2.9,.18,.14,'#6b4a2f');
      }
      box(x,1.35,front,2.2,2.7,.2,'#5a3d28');             // door
      // crates & baskets by the door
      box(x-4.6,.45,front-side*1.6,1.1,.9,1.1,'#b08954');
      box(x-4.6,1.3,front-side*1.6,.95,.8,.95,'#c09a62');
      const basket=new THREE.Mesh(geometry(THREE.CylinderGeometry,.55,.4,.7,12),mat('#a9825c'));
      basket.position.set(x+4.8,.35,front-side*1.7);scene.add(basket);
      for(let f=0;f<5;f++){
        const fruit=new THREE.Mesh(geometry(THREE.SphereGeometry,.19,10,8),
          mat(['#e8a13c','#c94f3d','#f2d06b'][f%3]));
        fruit.position.set(x+4.8+(rand()-.5)*.6,.78,front-side*1.7+(rand()-.5)*.6);
        scene.add(fruit);
      }
    }
  }
  const signTexture=new THREE.CanvasTexture(atlas);signTexture.colorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.Mesh(mergeGeometries(boards),new THREE.MeshStandardMaterial({map:signTexture,roughness:.85})));
  // lantern strings across the avenue
  for(let sx=-140;sx<=140;sx+=40){
    for(const side of[-1,1])box(sx,3.4,MARKET.z+side*13,.22,6.8,.22,'#6b4a2f');
    for(let i=0;i<=10;i++){
      const t=i/10,z=MARKET.z-13+t*26,y=6.6-Math.sin(t*Math.PI)*1.1;
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),
        new THREE.MeshStandardMaterial({color:i%2?'#e86a4a':'#f2b04a',emissive:'#a83f1e',emissiveIntensity:.35,roughness:.6}));
      lamp.scale.y=.85;lamp.position.set(sx,y,z);scene.add(lamp);
    }
  }
  // shade trees along avenue
  for(let x=-153;x<=170;x+=34){
    for(const side of[-1,1]){
      const z=MARKET.z+side*15.5;
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.42,4.6,8),mat('#7a5c3e'));
      trunk.position.set(x,2.3,z);trunk.castShadow=true;scene.add(trunk);
      for(let b=0;b<3;b++){
        const blob=new THREE.Mesh(new THREE.IcosahedronGeometry(2.3-b*.45,1),
          new THREE.MeshStandardMaterial({color:['#5e9455','#6fa85e','#87b96a'][b],roughness:.95,flatShading:true}));
        blob.position.set(x+(b-1)*1.3,5.6+b*.9,z+(b%2)*.8);blob.castShadow=true;blob.userData.canopy=true;scene.add(blob);
      }
    }
  }
  // stall goods: fruit piles
  for(let side=-1;side<=1;side+=2)for(let i=0;i<12;i++){
    const x=-165+i*30,z=MARKET.z+side*11.5;
    for(let f=0;f<9;f++){
      const fruit=new THREE.Mesh(geometry(THREE.SphereGeometry,.2,10,8),
        mat(['#e8a13c','#c94f3d','#7fae5a','#f2d06b','#b8547a'][(i+f)%5]));
      fruit.position.set(x-1.9+(f%3)*.48,1.62+Math.floor(f/3)*.3,z+(rand()-.5)*.7);
      scene.add(fruit);
    }
  }
}
{
  // farm: rice tufts in rows, water channels, scarecrows
  const half=FARM.side/2;
  const tuftGeo=new THREE.ConeGeometry(.34,1.15,6);
  const tufts=new THREE.InstancedMesh(tuftGeo,
    new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),2600);
  const m4=new THREE.Matrix4(),col=new THREE.Color();let n=0;
  for(let r=0;r<52&&n<2600;r++)for(let c=0;c<50&&n<2600;c++){
    const x=FARM.x-half+8+c*8.6+(rand()-.5)*2,z=FARM.z-half+8+r*8.4+(rand()-.5)*2;
    if(x>COURT.x-34&&z<COURT.z+44)continue;
    const sc=.8+rand()*.7;
    m4.makeScale(sc,sc,sc);m4.setPosition(x,.95,z);
    tufts.setMatrixAt(n,m4);
    tufts.setColorAt(n,col.set(['#7fb85a','#93c96a','#c9d977','#a8c86a'][Math.floor(rand()*4)]));
    n++;
  }
  tufts.count=n;scene.add(tufts);
  for(let i=1;i<9;i++){
    const x=FARM.x-half+i*(FARM.side/9);
    const ch=box(x,.78,FARM.z,1.6,.18,FARM.side-8,'#7fc4d4');
    ch.material=mat('#7fc4d4',.15);
    const z=FARM.z-half+i*(FARM.side/9);
    box(FARM.x,.72,z,FARM.side-8,.14,1.3,'#c9b48c');
  }
  for(const [sx,sz] of [[FARM.x-120,FARM.z-60],[FARM.x+40,FARM.z+110],[FARM.x-40,FARM.z-170]]){
    box(sx,1.1,sz,.14,2.2,.14,'#7a5c3e');
    box(sx,1.75,sz,1.7,.12,.12,'#7a5c3e');
    const shirt=box(sx,1.45,sz,.62,.8,.3,'#c96f52');
    const head=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),mat('#e8d5a0'));
    head.position.set(sx,2.15,sz);scene.add(head);
    const hat=new THREE.Mesh(new THREE.ConeGeometry(.42,.26,12),mat('#d9b96a'));
    hat.position.set(sx,2.38,sz);scene.add(hat);
  }
  // courtyard: well, laundry line, fence, flower pots
  const well=new THREE.Mesh(new THREE.CylinderGeometry(.8,.9,1,14),mat('#9a9584'));
  well.position.set(COURT.x-10,.5,COURT.z+12);scene.add(well);
  box(COURT.x-14,1.5,COURT.z+18,.14,3,.14,'#7a5c3e');
  box(COURT.x-4,1.5,COURT.z+18,.14,3,.14,'#7a5c3e');
  for(let i=0;i<5;i++)
    box(COURT.x-13+i*2.2,2.45,COURT.z+18,1.5,1.1,.06,['#e87a9a','#7fb8d4','#f2e4c8','#a8d49a','#f2b04a'][i]);
  for(let i=0;i<8;i++){
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.34,.26,.55,10),mat('#b85c3d'));
    pot.position.set(COURT.x-6+i*1.8,.28,COURT.z+7.6);scene.add(pot);
    const flower=new THREE.Mesh(new THREE.IcosahedronGeometry(.4,1),
      new THREE.MeshStandardMaterial({color:['#e87a9a','#e86a4a','#f2d06b'][i%3],flatShading:true,roughness:.9}));
    flower.position.set(COURT.x-6+i*1.8,.85,COURT.z+7.6);scene.add(flower);
  }
}


// ---- template quality pack (approved 2026-12-25) ----
const woodTexT=canvasTexture((g,w,h)=>{
  g.fillStyle='#a97c50';g.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){
    g.strokeStyle=`rgba(${90+rand()*50},${58+rand()*34},28,${.25+rand()*.3})`;
    g.lineWidth=1+rand()*2.4;g.beginPath();
    const y=rand()*h;g.moveTo(0,y);
    g.bezierCurveTo(w*.3,y+(rand()-.5)*9,w*.7,y+(rand()-.5)*9,w,y);g.stroke();
  }
  for(let x=0;x<w;x+=64){g.fillStyle='rgba(70,44,22,.5)';g.fillRect(x,0,3,h);}
},256,256,2,1);
const woodMat=new THREE.MeshStandardMaterial({map:woodTexT,roughness:.9});
const plasterMat=wallMat;
function mesh(geo,mat,x=0,y=0,z=0,parent=scene){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);
  m.castShadow=false;m.receiveShadow=true;parent.add(m);return m;
}
function tbox(w,h,d,color,x,y,z,parent=scene){
  return mesh(geometry(THREE.BoxGeometry,w,h,d),mat(color),x,y,z,parent);
}
const gableShape=new THREE.Shape();
gableShape.moveTo(-2.8,0);gableShape.lineTo(2.8,0);gableShape.lineTo(0,2.15);gableShape.closePath();
const gableGeometry=new THREE.ExtrudeGeometry(gableShape,{depth:.18,bevelEnabled:false});
function templateHouse(x,z,ry,roofColor='#5f8266',s=1.35){
  const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);g.rotation.y=ry;g.scale.setScalar(s);scene.add(g);
  const body=mesh(geometry(THREE.BoxGeometry,7.6,3.9,5.6),plasterMat,0,1.95,0,g);
  body.castShadow=true;
  // timber posts + beams
  for(const px of[-3.65,-1.25,1.25,3.65])tbox(.34,3.9,.34,'#7a5636',px,1.95,2.82,g);
  tbox(7.9,.36,.4,'#7a5636',0,3.85,2.82,g);
  tbox(7.9,.3,.4,'#8a6540',0,.32,2.82,g);
  // door with planks + knob + step
  const door=mesh(geometry(THREE.BoxGeometry,1.35,2.5,.16),woodMat,0,1.45,2.88,g);
  mesh(geometry(THREE.SphereGeometry,.09,10,8),mat('#c9a13c',.4),.48,1.45,3.02,g);
  tbox(2.1,.24,1,'#cbb488',0,.12,3.35,g);
  // windows with lattice + flower boxes
  for(const px of[-2.45,2.45]){
    tbox(1.7,1.5,.14,'#6b4a2f',px,2.35,2.86,g);
    tbox(1.44,1.24,.08,'#a8ccd8',px,2.35,2.94,g);
    tbox(.09,1.24,.06,'#6b4a2f',px,2.35,2.99,g);
    tbox(1.44,.09,.06,'#6b4a2f',px,2.35,2.99,g);
    tbox(1.9,.34,.5,'#8a6540',px,1.42,3.05,g);
    for(let f=0;f<6;f++){
      const fl=mesh(geometry(THREE.IcosahedronGeometry,.17,1),
        new THREE.MeshStandardMaterial({color:['#e87a9a','#e86a4a','#f2d06b'][f%3],flatShading:true,roughness:.9}),
        px-.75+f*.3,1.72,3.08,g);
      mesh(geometry(THREE.IcosahedronGeometry,.2,1),
        new THREE.MeshStandardMaterial({color:'#6fa85e',flatShading:true,roughness:.95}),
        px-.6+f*.28,1.6,3.02,g);
    }
  }
  // pitched roof: two slabs + instanced tile rows + ridge + gable
  for(const side of[-1,1]){
    const slab=tbox(8.9,.24,4.1,roofColor,0,5.05,side*1.72,g);
    slab.rotation.x=side*.62;slab.castShadow=true;
    const tiles=new THREE.InstancedMesh(geometry(THREE.CylinderGeometry,.21,.21,.95,8,1,false,0,Math.PI),
      mat(roofColor),9*11);
    const m4=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion(),
      v=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),col=new THREE.Color();
    let n=0;
    for(let row=0;row<9;row++)for(let colI=0;colI<11;colI++){
      const tx=-4.05+colI*.81,tz=side*(.35+row*.42),ty=6.06-row*.27;
      e.set(side>0?Math.PI/2+.62:-Math.PI/2-.62,0,Math.PI/2);
      // orient half-pipe along slope
      e.set(0,0,Math.PI/2);q.setFromEuler(e);
      const m=new THREE.Matrix4().compose(v.set(tx,ty,tz),q,sc);
      const rot=new THREE.Matrix4().makeRotationX(side*.62);
      m.premultiply(new THREE.Matrix4().makeTranslation(0,5.05,side*1.72)
        .multiply(rot).multiply(new THREE.Matrix4().makeTranslation(0,-5.05,-side*1.72)));
      tiles.setMatrixAt(n,m);
      tiles.setColorAt(n,col.set(['#6d9474','#55755e','#7aa382','#628a6a'][(row+colI)%4]));
      n++;
    }
    // The roof slabs already cover the silhouette at street-block distance.
    tiles.userData.minPixels=6;g.add(tiles);
  }
  const ridge=mesh(geometry(THREE.CylinderGeometry,.3,.3,9.1,10),mat('#4f7057'),0,6.28,0,g);
  ridge.rotation.z=Math.PI/2;
  for(const px of[-4.35,4.35]){
    const cap=mesh(geometry(THREE.SphereGeometry,.42,12,10),mat('#c96f52'),px,6.34,0,g);
    cap.scale.y=.75;
  }
  // gable triangles
  for(const px of[-3.79,3.79]){
    const gable=mesh(gableGeometry,plasterMat,px,3.9,0,g);
    gable.rotation.y=Math.PI/2;
  }
  // lanterns by door
  for(const px of[-1.25,1.25]){
    tbox(.07,.7,.07,'#5a4030',px,3.35,3.05,g);
    const lamp=mesh(geometry(THREE.SphereGeometry,.34,14,12),
      new THREE.MeshStandardMaterial({color:'#f08a4a',emissive:'#b85a1e',emissiveIntensity:.5,roughness:.55}),
      px,2.82,3.05,g);
    lamp.scale.y=.86;
    tbox(.3,.1,.3,'#a83f2a',px,3.14,3.05,g);
    tbox(.06,.42,.06,'#c94f3d',px,2.32,3.05,g);
  }
  return g;
}
function templateStall(x,z,ry,canopyA,canopyB,s=1.15){
  const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);g.rotation.y=ry;g.scale.setScalar(s);scene.add(g);
  const counter=mesh(geometry(THREE.BoxGeometry,4.6,1.15,1.9),woodMat,0,.72,0,g);
  tbox(4.9,.16,2.2,'#8a6540',0,1.36,0,g);
  for(const px of[-2.15,2.15])for(const pz of[-.95,.95])
    mesh(geometry(THREE.CylinderGeometry,.09,.11,3.1,8),mat('#7a5636'),px,1.55,pz,g);
  // striped canopy: alternating slats
  for(let i=0;i<9;i++){
    const slat=tbox(.62,.09,3.1,i%2?canopyA:canopyB,-2.5+i*.625,3.28,0,g);
    slat.rotation.x=.16;
  }
  tbox(5.6,.14,.14,'#7a5636',0,3.05,1.55,g);
  // goods: fruit piles in baskets
  for(let b=0;b<4;b++){
    const bx=-1.7+b*1.13;
    mesh(geometry(THREE.CylinderGeometry,.5,.36,.42,12),mat('#b08954'),bx,1.62,.35,g);
    for(let f=0;f<7;f++){
      mesh(geometry(THREE.SphereGeometry,.17,12,10),
        mat(['#e8a13c','#c94f3d','#7fae5a','#f2d06b'][(b+f)%4],.55),
        bx+(rand()-.5)*.55,1.9+Math.floor(f/4)*.24,.35+(rand()-.5)*.5,g);
    }
  }
  for(let b=0;b<3;b++){
    const crate=mesh(geometry(THREE.BoxGeometry,.95,.7,.95),woodMat,-1.9+b*1.05,.35,1.65,g);
    crate.rotation.y=rand()*.5;
    for(let f=0;f<4;f++)
      mesh(geometry(THREE.SphereGeometry,.19,12,10),mat(['#a8d49a','#e87a9a','#f2b04a'][f%3],.55),
        -1.9+b*1.05+(rand()-.5)*.5,.82,1.65+(rand()-.5)*.5,g);
  }
  return g;
}
function templateTree(x,z,s=1,blossom=false){
  const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);g.scale.setScalar(s);scene.add(g);
  const trunk=mesh(geometry(THREE.CylinderGeometry,.3,.55,3.6,9),mat('#7a5636'),0,1.8,0,g);
  trunk.rotation.z=.06;trunk.castShadow=true;
  for(let b=0;b<4;b++){
    const branch=mesh(geometry(THREE.CylinderGeometry,.1,.2,2.1,7),mat('#7a5636'),
      Math.cos(b*1.7)*.8,3.9,Math.sin(b*1.7)*.8,g);
    branch.rotation.z=Math.cos(b*1.7)*.75;
    branch.rotation.x=-Math.sin(b*1.7)*.75;
  }
  const greens=blossom?['#e8a8bc','#f0bcc8','#d98aa8']:['#5e9455','#6fa85e','#87b96a','#4f8550'];
  const blobs=[[0,5.6,0,2.5],[-1.7,4.8,.6,1.8],[1.7,5,.4,1.9],[.4,6.8,-.5,1.9],[-.9,6.2,1.1,1.5],[1.1,4.4,-1.2,1.5]];
  for(const [bx,by,bz,br] of blobs){
    const blob=mesh(geometry(THREE.IcosahedronGeometry,br,1),
      new THREE.MeshStandardMaterial({color:greens[Math.floor(rand()*greens.length)],
        flatShading:true,roughness:.95}),bx,by,bz,g);
    blob.scale.y=.82;blob.castShadow=true;blob.userData.canopy=true;
  }
  // fallen petals / shade ring
  for(let i=0;i<14;i++){
    const a=rand()*6.28,r=1.6+rand()*1.8;
    const petal=mesh(geometry(THREE.CircleGeometry,1,8),
      mat(blossom?'#f0bcc8':'#7fae5a'),Math.cos(a)*r,.04,Math.sin(a)*r,g);
    petal.scale.setScalar(.16+rand()*.14);
    petal.rotation.x=-Math.PI/2;petal.castShadow=false;
  }
  return g;
}
function templatePerson(x,z,coat,trim,ry=0,style=0,scale=.6){
  const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);g.rotation.y=ry;g.scale.setScalar(scale);
  scene.add(g);
  const skin=mat('#f0c298',.75);
  for(const sx of[-1,1]){
    mesh(geometry(THREE.CapsuleGeometry,.11,.9,4,10),mat(trim),sx*.17,.69,0,g);
    const shoe=mesh(geometry(THREE.SphereGeometry,.16,12,9),mat('#5a4030'),sx*.17,.09,.07,g);
    shoe.scale.set(.85,.5,1.35);
  }
  if(style%3!==1){
    const skirt=mesh(geometry(THREE.CylinderGeometry,.3,.52,.95,16),mat(trim),0,.92,0,g);
    const hem=mesh(geometry(THREE.TorusGeometry,.51,.045,8,22),mat(coat),0,.48,0,g);
    hem.rotation.x=Math.PI/2;
  }
  mesh(geometry(THREE.CylinderGeometry,.27,.37,.78,16),mat(coat),0,1.52,0,g);
  const sash=mesh(geometry(THREE.TorusGeometry,.345,.06,8,20),mat(trim),0,1.22,0,g);
  sash.rotation.x=Math.PI/2;
  const collar=mesh(geometry(THREE.TorusGeometry,.17,.05,8,18),mat('#fff6e3'),0,1.88,0,g);
  collar.rotation.x=Math.PI/2.25;
  for(const sx of[-1,1]){
    const arm=mesh(geometry(THREE.CapsuleGeometry,.1,.44,4,10),mat(coat),sx*.42,1.48,0,g);
    arm.rotation.z=sx*.42;
    mesh(geometry(THREE.SphereGeometry,.1,12,10),skin,sx*.58,1.12,0,g);
  }
  mesh(geometry(THREE.SphereGeometry,.34,24,20),skin,0,2.24,0,g);
  for(const sx of[-1,1]){
    mesh(geometry(THREE.SphereGeometry,.038,10,8),mat('#2e2620',.4),sx*.12,2.28,.31,g);
    const cheek=mesh(geometry(THREE.SphereGeometry,.065,10,8),mat('#ee9a7a',.9),sx*.2,2.14,.27,g);
    cheek.scale.z=.4;
    const ear=mesh(geometry(THREE.SphereGeometry,.075,10,8),skin,sx*.335,2.22,0,g);
    ear.scale.x=.45;
  }
  const mouth=mesh(geometry(THREE.TorusGeometry,.055,.014,6,14,Math.PI),mat('#a85a4a'),0,2.12,.325,g);
  mouth.rotation.z=Math.PI;
  mesh(geometry(THREE.SphereGeometry,.035,8,8),mat('#e0a878'),0,2.19,.34,g);
  mesh(geometry(THREE.SphereGeometry,.365,24,18,0,Math.PI*2,0,Math.PI*.48),mat('#382a20'),0,2.3,-.03,g);
  if(style%2===0){
    mesh(geometry(THREE.SphereGeometry,.16,14,12),mat('#382a20'),0,2.66,-.1,g);
    mesh(geometry(THREE.SphereGeometry,.085,12,10),mat('#e87a9a'),.15,2.64,.02,g);
    mesh(geometry(THREE.SphereGeometry,.05,10,8),mat('#f2d06b'),.15,2.64,.1,g);
  }else{
    mesh(geometry(THREE.CylinderGeometry,.52,.56,.05,20),mat('#dcbc72'),0,2.52,0,g);
    mesh(geometry(THREE.ConeGeometry,.3,.26,18),mat('#cda856'),0,2.66,0,g);
  }
  return g;
}

// place template quality across the full map
{
  const roofs=['#5f8266','#a86a4e','#7a6a9a','#5f8266','#a86a4e','#5f8266'];
  for(let i=0;i<6;i++){
    templateHouse(-75+i*30,MARKET.z-27,0,roofs[i]);
    templateHouse(-60+i*30,MARKET.z+27,Math.PI,roofs[(i+3)%6]);
  }
  const canopies=[['#d96f52','#f7e8c0'],['#5e8f6e','#f7e8c0'],['#e3b84a','#c96f7a'],['#4a7a9a','#f7e8c0']];
  for(let i=0;i<10;i++){
    const [a,b]=canopies[i%4];
    templateStall(-54+i*12,MARKET.z-11,0,a,b);
    templateStall(-48+i*12,MARKET.z+11,Math.PI,canopies[(i+2)%4][0],canopies[(i+2)%4][1]);
  }
  for(let i=0;i<16;i++){
    templateTree(-105+i*14,MARKET.z-19,1.5,i%5===0);
    templateTree(-98+i*14,MARKET.z+19,1.5,i%7===0);
  }
  const coats=['#c96f52','#5e8f6e','#4a6b8a','#b8547a','#d9a441','#7a5a8a','#3f7a7a','#a83f4a'];
  const trims=['#7a4a6b','#3f6b5a','#8a5a3a','#5a6b8a','#a83f4a','#4a6b4a'];
  for(let i=0;i<36;i++){
    const lane=i%2?3:-3;
    const x=-72+rand()*144,z=MARKET.z+lane+(rand()-.5)*2.6;
    const p=templatePerson(x,z,coats[i%8],trims[i%6],lane>0?-Math.PI/2:Math.PI/2,i,i%10===0?.4:.6);
    streetLife.push({g:p,kind:'walk',phase:rand()*6.28,dir:lane>0?-1:1,speed:.55+rand()*.5,baseZ:z});
  }
  // farm courtyard + village sites in template quality
  templateHouse(COURT.x,COURT.z,Math.PI, '#5f8266',1.5);
  templateTree(COURT.x-16,COURT.z+14,1.7,true);
  templateTree(COURT.x+18,COURT.z-8,1.6);
  templateStall(COURT.x+14,COURT.z+16,-.6,'#d96f52','#f7e8c0');
  for(const [x,z,s,pink] of [[-114,147,1.18,true],[-130,144,1,false],[-146,162,1.2,true],[-103,173,1.5,false],[-137,175,1,true]]){
    templateTree(x,z,s,pink).position.y=footY(x,z);
  }
  // Small meadow clusters around the gate leave the house footprint clear.
  for(const [x,z] of [[-125,158],[-119,156],[-126,151],[-118,152],[-122,149],[-129,155],[-120,159]]){
    for(let i=0;i<16;i++){
      const px=x+Math.sin(i*5.4)*i*.093,pz=z+Math.cos(i*5.4)*i*.069;
      const y=footY(px,pz),h=.16+.075*Math.sin(i*4);
      for(const side of [-1,1]){
        const leaf=mesh(geometry(THREE.ConeGeometry,.075,h*1.5,4),mat(i%3?'#679b46':'#99be52'),px+side*.05,y+h*.41,pz);
        leaf.rotation.z=-side*.46;
      }
      if(i%2)continue;
      const bloom=mesh(geometry(THREE.IcosahedronGeometry,.082,0),mat(['#fff4ca','#feb23e','#ff9388'][i%3]),px,y+h,pz);
      bloom.scale.y=.68;
    }
  }
  for(const [vx,vz] of [[8,52],[106,50],[-97,44],[34,84],[72,42]]){
    templateHouse(vx*4.2,vz*4.2,rand()*6.28,'#5f8266',1.35);
    templateTree(vx*4.2+16,vz*4.2+8,1.6,vx>50);
    templateStall(vx*4.2-14,vz*4.2+12,rand()*6.28,'#5e8f6e','#f7e8c0');
  }
  // lakeside + pagoda + banyan dressing
  for(let i=0;i<10;i++)templateTree(-760+i*34,-330+Math.sin(i)*26,1.8,i%4===0);
  templateHouse(600,-470,.4,'#a86a4e',1.5);
  templateTree(790,150,2.1,true);
}


// ---- playable trial: walk, buy land, farm, sell, work, study ----
const SAVE_KEY='anheli-template-trial-v1';
let G={coins:10000,energy:100,education:0,land:null,crops:0,readyAt:0,inventory:0,treasury:0};
const saved=host.load(SAVE_KEY);
if(saved&&saved.coins!=null)G={...G,...saved};
const eduNames=['未入学','小学','初中','高中','大学'];
const eduCost=[0,200,500,1000,2500];
const eduRate=[1,1.2,1.5,1.9,2.5];
let currentView=host.travel?'farm':'market';
function save(){host.save(SAVE_KEY,G);}
function toast(msg){host.toast(msg);}
function renderStats(){
  const actions=drawing?['undo','cancel','finish']:host.travel&&currentView!=='market'?['rest']:['job','study','rest'];
  if(!drawing){
    if(G.land)actions.push('home',G.crops?'harvest':'plant');
    else{
      actions.push('draw');
      if(host.travel&&currentView==='farm')actions.push('starter');
    }
    if(G.land?.pts)actions.push('zone-plant','zone-stock',G.house?'sellhouse':'zone-house');
    if(G.inventory)actions.push('sell');
  }
  host.stats(actions,[
    '安币 '+G.coins+' · 体力 '+G.energy+'/100',
    '学历 '+eduNames[G.education]+'（工钱×'+eduRate[G.education]+'）',
    G.land?'土地 '+G.land.mu+'亩 · 作物 '+G.crops+' · 库存 '+G.inventory:host.travel&&currentView==='farm'?'羊圈旁 · 1.18亩宅地待售':'还没有土地，去圈一块吧',
    '系统总账 '+G.treasury,
  ],drawing);
}
const player=templatePerson(0,MARKET.z+3,'#d96f4e','#7a4a6b',.55,0,.62);
player.position.y=footY(player.position.x,player.position.z);
const playerLabel=label('我',0,2.2,MARKET.z+3,.5);
const residence=templateHouse(0,0,0);
residence.userData.placeable=true;
let placementChanged=true;
function placeHouse(){
  residence.visible=!!G.house;
  if(G.house){
    const {x,z,ry=0}=G.house;
    residence.position.set(x,footY(x,z),z);residence.rotation.y=ry;
  }
  placementChanged=true;
}
placeHouse();
// Pack the direction posts with the shops, leaving just the labels as sprites.
for(const [sx,sz,text] of [[430,MARKET.z+14,'畹町 · 待开放'],[-430,MARKET.z+14,'陇川 · 待开放'],[0,MARKET.z-120,'瑞丽集市']]){
  mesh(geometry(THREE.CylinderGeometry,.18,.22,4.6,8),mat('#7a5636'),sx,heightAt(sx,sz)+2.3,sz);
  tbox(5.6,1.5,.22,'#8a6540',sx,heightAt(sx,sz)+4.1,sz);
  label(text,sx,heightAt(sx,sz)+5.6,sz,.62).userData.direction=true;
}
const updateWorld=packWorld(scene,new Set([player,hero,...streetLife.map(c=>c.g),...flock.map(s=>s.group)]));
materials.clear();geometries.clear();
// A single soft contact layer grounds the crowd without a shadow pass per part.
const feet=[player,hero,...streetLife.map(c=>c.g),...flock.map(s=>s.group)];
const contactTexture=canvasTexture(g=>{
  const fade=g.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'rgba(63,36,22,.55)');fade.addColorStop(1,'rgba(63,36,22,0)');
  g.fillStyle=fade;g.fillRect(0,0,64,64);
},64,64);
const contacts=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.05,.79).rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,toneMapped:false}),feet.length);
contacts.frustumCulled=false;contacts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(contacts);
const footMatrix=new THREE.Matrix4();
function updateContacts(){
  contacts.visible=rig.dist<140;
  if(!contacts.visible)return;
  contacts.count=0;
  for(const actor of feet){
    const {x,z}=actor.position;
    if(Math.abs(x-rig.target.x)>100||Math.abs(z-rig.target.z)>100)continue;
    contacts.setMatrixAt(contacts.count++,footMatrix.makeTranslation(x,footY(x,z)+.016,z));
  }
  contacts.instanceMatrix.needsUpdate=true;
}
let moveTarget=null;
const raycaster=new THREE.Raycaster();
let downAt=0,downX=0,downY=0;
canvas.addEventListener('pointerdown',e=>{downAt=e.isPrimary?host.now():-Infinity;downX=e.clientX;downY=e.clientY;});
canvas.addEventListener('pointerup',e=>{
  if(!e.isPrimary||host.now()-downAt>650||Math.hypot(e.clientX-downX,e.clientY-downY)>13)return;
  const ndc=new THREE.Vector2((e.clientX/viewport.width)*2-1,-(e.clientY/viewport.height)*2+1);
  raycaster.setFromCamera(ndc,camera);
  const [hit]=raycaster.intersectObjects(walkSurfaces,false);
  if(hit&&drawing){
    const x=Math.round(hit.point.x),z=Math.round(hit.point.z);
    if(drawPts.some(p=>p.x===x&&p.z===z))return;
    drawPts.push({x,z});
    redrawDraft();
    return;
  }
  if(hit){
    moveTarget=new THREE.Vector3(
      THREE.MathUtils.clamp(hit.point.x,-960,960),0,
      THREE.MathUtils.clamp(hit.point.z,-710,710));
  }
});
host.onKey(e=>{
  const step=26,cur=moveTarget?moveTarget.clone():player.position.clone();
  if(e.key==='w'||e.key==='ArrowUp')cur.z-=step;
  else if(e.key==='s'||e.key==='ArrowDown')cur.z+=step;
  else if(e.key==='a'||e.key==='ArrowLeft')cur.x-=step;
  else if(e.key==='d'||e.key==='ArrowRight')cur.x+=step;
  else return;
  moveTarget=cur;
});
function dashedRect(cx,cz,side,color='#fff2b8'){
  const half=side/2,pts=[];
  for(let t=-half;t<half;t+=Math.max(6,side/24)){
    const seg=Math.min(t+side/36,half);
    pts.push(cx+t,2.4,cz-half,cx+seg,2.4,cz-half);
    pts.push(cx+t,2.4,cz+half,cx+seg,2.4,cz+half);
    pts.push(cx-half,2.4,cz+t,cx-half,2.4,cz+seg);
    pts.push(cx+half,2.4,cz+t,cx+half,2.4,cz+seg);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  const line=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color}));
  scene.add(line);return line;
}
if(G.land&&!G.land.pts)dashedRect(G.land.x,G.land.z,G.land.side);
let cropMesh=null,cropStage=-1;
function growthStage(){return Date.now()>=G.readyAt?2:Date.now()>=G.readyAt-24000?1:0;}
function drawCrops(){
  if(cropMesh){
    cropMesh.removeFromParent();cropMesh.dispose();cropMesh.geometry.dispose();cropMesh.material.dispose();
    cropMesh=null;
  }
  if(!G.land||!G.crops)return;
  cropStage=growthStage();
  const {land,house}=G;
  const count=20,spacing=Math.min(1.35,(land.side-2)/count);
  const green=['#86bd49','#568c32','#9da03d'][cropStage];
  const size=[.46,.85,1.12][cropStage];
  cropMesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),count*count*4);
  const transform=new THREE.Matrix4(),scale=new THREE.Vector3(),tint=new THREE.Color();
  cropMesh.count=0;
  function blade(x,y,z,angle,w,h,color){
    transform.makeRotationZ(angle).scale(scale.set(w,h,w)).setPosition(x,y,z);
    cropMesh.setMatrixAt(cropMesh.count,transform);cropMesh.setColorAt(cropMesh.count++,tint.set(color));
  }
  for(let r=0;r<count;r++)for(let c=0;c<count;c++){
    const x=land.x+(c-9.5)*spacing,z=land.z+(r-9.5)*spacing;
    if(land.pts&&!pointInPolygon(x,z,land.pts))continue;
    if(house&&Math.hypot(x-house.x,z-house.z)<7.4)continue;
    const y=footY(x,z),s=size*(1+.12*Math.sin(c*43+r*25));
    for(const side of [-1,0,1])blade(x+side*.23*s,y+.45*s,z,-side*.47,.115*s,.55*s,side?green:'#afcd54');
    if(cropStage===2)blade(x+.13,y+s,z,-.65,.12,.34,(c+r)%2?'#f4bb31':'#ffdb63');
  }
  cropMesh.receiveShadow=true;scene.add(cropMesh);
}
function act(name){
  const now=Date.now();
  if(name==='home'&&G.land){
    if(host.travel){visitLand();return;}
    moveTarget=null;
    rig.goalTarget.set(G.land.x,heightAt(G.land.x,G.land.z)+1,G.land.z);
    rig.goalDist=Math.max(65,G.land.side*1.8/Math.min(1,camera.aspect));rig.goalPitch=1.15;
    return;
  }else if(name==='starter'){
    if(G.land||drawing||!host.travel)return;
    moveTarget=null;drawing=true;
    drawPts=[{x:-134,z:150},{x:-106,z:150},{x:-106,z:178},{x:-134,z:178}];
    rig.goalTarget.set(-120,.7,164);rig.goalYaw=0;rig.goalPitch=1.19;rig.goalDist=48/Math.min(1,camera.aspect);
    redrawDraft();return;
  }else if(name==='draw'){
    if(G.land)return toast('已有土地');
    moveTarget=null;drawing=true;drawPts=[];redrawDraft();
    rig.goalDist=THREE.MathUtils.clamp(rig.goalDist,105,300);rig.goalPitch=1.15;
    return;
  }else if(name==='cancel'){
    clearDraft();
    if(host.travel)focusPlayer();
    return;
  }else if(name==='undo'){
    drawPts.pop();redrawDraft();return;
  }else if(name==='finish'){
    if(!drawing||G.land)return;
    if(drawPts.length<3)return toast('至少点3个点才能成一块地');
    const q=quotePolygon(drawPts,host.fenced());
    if(q.mu<0.5)return toast('这块地太小了（'+q.mu+'亩），圈大一点');
    if(G.coins<q.total)return toast(q.mu+'亩需 '+q.total+' 安币（地价'+q.landCost+'+篱笆'+q.fenceCost+'），余额不够');
    G.coins-=q.total;G.treasury+=q.total;
    G.land={x:q.cx,z:q.cz,side:Math.round(Math.sqrt(q.area)),mu:q.mu,pts:drawPts,perimeter:q.perimeter,fenced:host.fenced()};
    drawLand();
    clearDraft();
    if(host.travel)visitLand();
    toast('买下 '+q.mu+' 亩 · 支出 '+q.total+' 安币 · 维护 '+q.upkeep+'/天');
  }else if(name.startsWith('zone-')||name==='sellhouse'){
    if(name==='sellhouse'){
      if(!G.house)return toast('还没建房');
      const v=houseValue();G.coins+=v;G.house=null;placeHouse();drawCrops();
      toast('房子卖出 '+v+' 安币（造价'+HOUSE_BUILD_COST+'，位置决定售价）');
    }else{
      if(!G.land||!G.land.pts)return toast('先自由圈地买地');
      const px=player.position.x,pz=player.position.z;
      if(!pointInPolygon(px,pz,G.land.pts))return toast('走到你的地里面再划区域');
      const kind=name==='zone-plant'?'种植区':name==='zone-stock'?'养殖区':'建房区';
      if(name==='zone-house'){
        if(G.house)return toast('已经有房了，先卖房');
        if(G.coins<HOUSE_BUILD_COST)return toast('建房造价 '+HOUSE_BUILD_COST+' 安币（哪里都一样）');
        G.coins-=HOUSE_BUILD_COST;G.house={x:Math.round(px),z:Math.round(pz),ry:player.rotation.y};
        placeHouse();drawCrops();
        rig.goalYaw=player.rotation.y+.28;rig.goalPitch=.46;
        rig.goalDist=Math.max(25,19/camera.aspect);
        moveTarget=new THREE.Vector3(px+Math.sin(player.rotation.y)*7,0,pz+Math.cos(player.rotation.y)*7);
        toast('房子建好，造价'+HOUSE_BUILD_COST+'，当前位置估值 '+houseValue()+' 安币');
      }else{
        G.zones.push({kind,x:Math.round(px),z:Math.round(pz)});
        drawZones();
        toast(kind+'划好了（半径16米），可以种地/养殖了');
      }
    }
  }else if(name==='plant'){
    if(!G.land)return toast('先圈地买地');
    if(G.crops)return toast('地里已经种上了，等成熟收获');
    const cost=G.land.mu*18;
    if(G.coins<cost)return toast('种苗需要 '+cost+' 安币');
    if(G.energy<15)return toast('体力不够，先回家休息');
    G.coins-=cost;G.energy-=15;G.crops=G.land.mu;G.readyAt=now+45000;
    drawCrops();toast('种下 '+G.crops+' 亩水稻，45 秒后成熟');
  }else if(name==='harvest'){
    if(!G.crops)return toast('地里没作物');
    if(now<G.readyAt)return toast('还没熟，再等 '+Math.ceil((G.readyAt-now)/1000)+' 秒');
    G.inventory=+(G.inventory+G.crops*3).toFixed(2);G.crops=0;drawCrops();
    toast('收获完成，库存 '+G.inventory+' 份，去集市卖货');
  }else if(name==='sell'){
    if(!G.inventory)return toast('没库存，先种地收获');
    const earn=+(G.inventory*22).toFixed(2);G.coins+=earn;G.inventory=0;
    toast('集市卖货实收 '+earn+' 安币');
    goView('market');
  }else if(name==='job'){
    if(G.energy<10)return toast('体力不够，先回家休息');
    const wage=Math.round(55*eduRate[G.education]);
    G.energy-=10;G.coins+=wage;
    toast('打工一班，工钱 '+wage+' 安币（学历×'+eduRate[G.education]+'）');
  }else if(name==='study'){
    const next=G.education+1;
    if(next>4)return toast('已经大学毕业了');
    if(G.coins<eduCost[next])return toast('读'+eduNames[next]+'学费 '+eduCost[next]+' 安币');
    G.coins-=eduCost[next];G.treasury+=Math.floor(eduCost[next]/2);G.education=next;
    toast(eduNames[next]+'毕业！工钱×'+eduRate[next]);
  }else if(name==='rest'){
    G.energy=100;toast('回家休息，体力恢复');
  }
  G.coins=+G.coins.toFixed(2);save();renderStats();
}

// ---- open-world economy: freeform land, location pricing, upkeep ----
const MARKET_POS={x:0,z:MARKET.z};
function distToMarket(x,z){return Math.hypot(x-MARKET_POS.x,z-MARKET_POS.z);}
function landPricePerMu(d){ // market centre expensive, outward cheaper
  return Math.round(120+880*Math.exp(-d/420));
}
function locationFactor(d){return 0.55+1.65*Math.exp(-d/420);} // house resale multiplier
function upkeepPerDay(d,mu,hasHouse){
  const base=mu*(0.35+2.4*Math.exp(-d/420));
  return Math.round(base+(hasHouse?6+26*Math.exp(-d/420):0));
}
function polygonArea(pts){
  let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p.x*q.z-q.x*p.z;}
  return Math.abs(a/2);
}
function polygonPerimeter(pts){
  let p=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];p+=Math.hypot(b.x-a.x,b.z-a.z);}
  return p;
}
function pointInPolygon(x,z,pts){
  let inside=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const a=pts[i],b=pts[j];
    if(((a.z>z)!==(b.z>z))&&(x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x))inside=!inside;
  }
  return inside;
}
function quotePolygon(pts,withFence=true){
  const area=polygonArea(pts),mu=area/666.67,per=polygonPerimeter(pts);
  const cx=pts.reduce((s,p)=>s+p.x,0)/pts.length,cz=pts.reduce((s,p)=>s+p.z,0)/pts.length;
  const d=distToMarket(cx,cz),perMu=landPricePerMu(d);
  const landCost=Math.round(mu*perMu),fenceCost=withFence?Math.round(per*3):0;
  return {area:Math.round(area),mu:+mu.toFixed(2),perimeter:Math.round(per),cx:Math.round(cx),cz:Math.round(cz),
    distMarket:Math.round(d),pricePerMu:perMu,landCost,fenceCost,total:landCost+fenceCost,
    upkeep:upkeepPerDay(d,mu,false)};
}
let drawing=false,drawPts=[],drawLine=null,drawMarkers=null,zoneMesh=null;
function showQuote(){
  const q=drawPts.length>=3?quotePolygon(drawPts,host.fenced()):null;
  const text=q?
    `${q.mu}亩 · 地价 ${q.landCost} + 篱笆 ${q.fenceCost} = ${q.total} 安币`+
      (q.mu<.5?' · 不足半亩':q.total>G.coins?' · 余额不足':` · 维护 ${q.upkeep}/天`):
    `已选 ${drawPts.length} 点 · 至少 3 点，起购半亩`;
  host.quote(text,!!q&&q.mu>=.5&&q.total<=G.coins,drawPts.length>0);
}
function disposeDrawing(m){
  if(!m)return;
  m.removeFromParent();m.dispose?.();m.geometry.dispose();m.material.dispose();
}
function redrawDraft(){
  disposeDrawing(drawLine);disposeDrawing(drawMarkers);drawLine=drawMarkers=null;
  renderStats();showQuote();
  if(!drawPts.length)return;
  drawMarkers=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.1,0),new THREE.MeshBasicMaterial({color:'#e86a4a'}),drawPts.length);
  const matrix=new THREE.Matrix4();
  drawPts.forEach(({x,z},i)=>drawMarkers.setMatrixAt(i,matrix.makeTranslation(x,heightAt(x,z)+1.6,z)));
  scene.add(drawMarkers);
  if(drawPts.length>1){
    const pts=[...drawPts,drawPts[0]];
    const geo=new THREE.BufferGeometry().setFromPoints(
      pts.map(p=>new THREE.Vector3(p.x,heightAt(p.x,p.z)+1.6,p.z)));
    drawLine=new THREE.Line(geo,new THREE.LineBasicMaterial({color:'#e86a4a'}));
    scene.add(drawLine);
  }
}
function clearDraft(){drawing=false;drawPts=[];redrawDraft();}
function drawLand(){
  if(!G.land?.pts)return;
  const {pts,fenced=true}=G.land;
  drawPolygonFill(pts,'#ffe9a8',.25);
  const posts=[];
  pts.forEach((a,i)=>{
    const b=pts[(i+1)%pts.length],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3);
    for(let j=0;j<n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
      posts.push(new THREE.Vector3(x,footY(x,z)+1.3,z));
    }
  });
  scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(posts),new THREE.LineBasicMaterial({color:'#fff2b8'})));
  if(!fenced)return;
  const bamboo=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.11,1.35,7),mat('#c1964e'),posts.length);
  const matrix=new THREE.Matrix4();
  const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.115,.11),mat('#be8c45'),posts.length*2);
  rails.count=0;
  posts.forEach(({x,y,z},i)=>{
    bamboo.setMatrixAt(i,matrix.makeTranslation(x,y-.63,z));
    const next=posts[(i+1)%posts.length];
    if(i===Math.floor(posts.length*.625))return;
    const dx=next.x-x,dz=next.z-z;
    matrix.makeRotationY(-Math.atan2(dz,dx)).scale(new THREE.Vector3(Math.hypot(dx,dz),1,1));
    for(const offset of [.27,.8])rails.setMatrixAt(rails.count++,matrix.setPosition(x+dx/2,(y+next.y)/2-offset,z+dz/2));
  });
  scene.add(bamboo,rails);
}
function drawZones(){
  if(!G.zones.length)return;
  disposeDrawing(zoneMesh);
  zoneMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(16,24).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.45,depthWrite:false}),G.zones.length);
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  G.zones.forEach(({kind,x,z},i)=>{
    zoneMesh.setMatrixAt(i,matrix.makeTranslation(x,footY(x,z)+.04,z));
    zoneMesh.setColorAt(i,color.set(kind==='种植区'?'#7fb85a':'#e3b84a'));
  });
  scene.add(zoneMesh);
}
function drawPolygonFill(pts,color,opacity=.22){
  const shape=new THREE.Shape(pts.map(p=>new THREE.Vector2(p.x,-p.z)));
  const geo=new THREE.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
  const positions=geo.attributes.position;
  for(let i=0;i<positions.count;i++)positions.setY(i,footY(positions.getX(i),positions.getZ(i))+.02);
  scene.add(m);return m;
}
G.zones=G.zones||[];G.house=G.house||null;G.lastUpkeep=G.lastUpkeep||Date.now();
drawLand();drawZones();drawCrops();renderStats();
const HOUSE_BUILD_COST=2600; // same house, same build cost everywhere
function houseValue(){
  if(!G.house)return 0;
  return Math.round(HOUSE_BUILD_COST*locationFactor(distToMarket(G.house.x,G.house.z)));
}
// upkeep tick: 1 game day = 3 real minutes in trial
setInterval(()=>{
  if(!G.land)return;
  const d=distToMarket(G.land.x,G.land.z);
  const cost=upkeepPerDay(d,G.land.mu,!!G.house);
  if(G.coins>=cost){G.coins-=cost;G.treasury+=cost;toast('维护费 -'+cost+' 安币（离集市'+Math.round(d)+'米，越近越贵）');}
  else toast('维护费 '+cost+' 安币余额不足，先打工/卖货');
  save();renderStats();
},180000);

host.bind(act,goView,showQuote);

// ---- camera rig: continuous zoom street -> overview ----
const rig={target:new THREE.Vector3(0,1.6,-57),dist:15,yaw:.55,pitch:.34,goalTarget:new THREE.Vector3(0,1.6,-57),goalDist:15,goalYaw:.55,goalPitch:.34};
const views={
  market:{target:[0,1.6,-57],dist:15,yaw:.55,pitch:.34},
  farm:{target:[-300,2,300],dist:640,yaw:.55,pitch:.92},
  overview:{target:[0,0,40],dist:1950,yaw:0,pitch:1.16},
};
function focusPlayer(){
  const {x,z}=player.position;
  moveTarget=null;
  rig.goalTarget.set(x,footY(x,z)+1.05,z);rig.goalDist=15;rig.goalPitch=.34;
}
function arrive(x,z,yaw){
  player.position.set(x,footY(x,z),z);player.rotation.y=yaw;
  focusPlayer();rig.goalYaw=yaw;
  // Travel buttons move the avatar as well as the viewpoint, including on rejoin.
  rig.target.copy(rig.goalTarget);rig.dist=rig.goalDist;rig.pitch=rig.goalPitch;rig.yaw=yaw;
}
function visitLand(){
  const land=G.land;
  let {x,z}=land;
  if(G.house){
    const {x:hx,z:hz,ry=0}=G.house;
    x=hx+Math.sin(ry)*7;z=hz+Math.cos(ry)*7;
  }
  // The average of a concave polygon's vertices can be outside the land.
  if(land.pts&&!pointInPolygon(x,z,land.pts)){
    const pts=land.pts;
    const depths=[...new Set(pts.map(p=>p.z))].sort((a,b)=>a-b);
    for(let i=1;i<depths.length;i++){
      const scan=(depths[i-1]+depths[i])/2,edges=[];
      pts.forEach((a,j)=>{
        const b=pts[(j+1)%pts.length];
        if((a.z>scan)!==(b.z>scan))edges.push(a.x+(scan-a.z)*(b.x-a.x)/(b.z-a.z));
      });
      edges.sort((a,b)=>a-b);
      if(edges.length>=2){x=(edges[0]+edges[1])/2;z=scan;break;}
    }
  }
  currentView='home';host.select('home');arrive(x,z,G.house?.ry||0);
  rig.goalDist=G.house?28:20;rig.goalPitch=.52;renderStats();
}
function goView(name){
  const v=views[name];if(!v)return;
  moveTarget=null;
  currentView=name;
  if(host.travel&&!drawing&&name==='farm')arrive(GATE.x,GATE.z,.36);
  else if(host.travel&&!drawing&&name==='market')arrive(0,MARKET.z+3,v.yaw);
  else{
    rig.goalTarget.set(...v.target);rig.goalDist=viewDistance(name);rig.goalYaw=v.yaw;rig.goalPitch=v.pitch;
  }
  host.select(name);
  if(host.travel)renderStats();
}

let dragging=false,lastX=0,lastY=0,pinchDist=0;
canvas.addEventListener('pointerdown',e=>{dragging=e.isPrimary;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
  if(!dragging)return;
  if(lastX===downX&&lastY===downY&&Math.hypot(e.clientX-downX,e.clientY-downY)<=13)return;
  rig.goalYaw-=(e.clientX-lastX)*.005;
  rig.goalPitch=THREE.MathUtils.clamp(rig.goalPitch+(e.clientY-lastY)*.004,.18,1.25);
  lastX=e.clientX;lastY=e.clientY;
});
canvas.addEventListener('pointerup',()=>dragging=false);
canvas.addEventListener('pointercancel',()=>{dragging=false;pinchDist=0;});
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  rig.goalDist=THREE.MathUtils.clamp(rig.goalDist*Math.exp(e.deltaY*.0012),12,Math.max(2100,viewDistance('overview')));
},{passive:false});
canvas.addEventListener('touchmove',e=>{
  if(e.touches.length===2){
    const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,
      e.touches[0].clientY-e.touches[1].clientY);
    if(pinchDist)rig.goalDist=THREE.MathUtils.clamp(rig.goalDist*pinchDist/d,12,Math.max(2100,viewDistance('overview')));
    pinchDist=d;
  }
},{passive:true});
canvas.addEventListener('touchend',()=>pinchDist=0);

// minimap
const mini=host.minimap.getContext('2d');
function drawMinimap(){
  const W=132,H=99,sx=W/WORLD.w,sz=H/WORLD.h;
  const px=x=>(x+WORLD.w/2)*sx,pz=z=>(z+WORLD.h/2)*sz;
  mini.clearRect(0,0,W,H);
  mini.fillStyle='#a8c48a';mini.fillRect(0,0,W,H);
  mini.fillStyle='#6fb6c4';
  oval(mini,px(-620),pz(-430),150*sx*1.35,150*sz*.72,0);mini.fill();
  mini.fillRect(0,pz(612),W,64*sz);
  mini.strokeStyle='#c9b48c';mini.lineWidth=3;
  mini.beginPath();mini.moveTo(0,pz(-60));mini.lineTo(W,pz(-60));mini.stroke();
  mini.setLineDash?.([4,3]);mini.lineWidth=1.6;
  mini.strokeStyle='#fff2b8';
  mini.strokeRect(px(FARM.x-223),pz(FARM.z-223),447*sx,447*sz);
  mini.strokeStyle='#ffffff';
  mini.strokeRect(px(CAND.x-288),pz(CAND.z-288),577*sx,577*sz);
  mini.setLineDash?.([]);
  mini.fillStyle='#c0392b';
  mini.beginPath();mini.arc(px(0),pz(-60),3.4,0,7);mini.fill();
  mini.fillStyle='#334a40';mini.font='700 9px sans-serif';
  mini.fillText('集市',px(0)-22,pz(-60)-4);
  mini.fillText('300亩',px(FARM.x)-12,pz(FARM.z)+3);
  mini.fillText('500亩候选',px(CAND.x)-22,pz(CAND.z)+3);
  mini.fillText('弄莫湖',px(-620)-14,pz(-430)+3);
  // scale bar 200m
  mini.fillStyle='#334a40';mini.fillRect(8,H-12,200*sx,3);
  mini.fillText('200米',8,H-16);
}

function viewDistance(name){
  const d=views[name].dist;
  if(name==='market')return d;
  const span=name==='farm'?FARM.side*1.42:WORLD.w;
  return Math.max(d,span*.55/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));
}
let viewport;
function resize(){
  viewport=host.viewport();
  const {width:w,height:h,dpr}=viewport;
  const resetView=!!views[currentView]&&rig.goalDist===viewDistance(currentView);
  renderer.setSize(w,h,false);
  renderer.setPixelRatio(Math.min(dpr||1,w<700?1.25:1.5));
  camera.aspect=w/h;
  camera.far=Math.max(4200,viewDistance('overview')+2000);
  if(resetView)rig.goalDist=viewDistance(currentView);
  camera.updateProjectionMatrix();
}
host.onResize(resize);resize();
if(host.travel){
  if(G.land)visitLand();else goView('farm');
}

drawMinimap();
let lastDistance=0,previous=host.now(),elapsed=0;
function walk(dt,t){
  const stick=host.stick;
  const pos=player.position;
  let dx,dz;
  if(stick?.held&&!drawing){
    // Project the stick onto the camera's horizontal right and back axes.
    moveTarget=null;
    const c=Math.cos(rig.yaw),s=Math.sin(rig.yaw);
    dx=(c*stick.x+s*stick.y)*dt*8;
    dz=(c*stick.y-s*stick.x)*dt*8;
  }else if(moveTarget){
    dx=moveTarget.x-pos.x;dz=moveTarget.z-pos.z;
    const distance=Math.hypot(dx,dz);
    if(distance<.06){moveTarget=null;return;}
    const stride=Math.min(1,THREE.MathUtils.clamp(distance*2,6,34)*dt/distance);
    dx*=stride;dz*=stride;
  }else return;
  dx=THREE.MathUtils.clamp(pos.x+dx,-960,960)-pos.x;
  dz=THREE.MathUtils.clamp(pos.z+dz,-710,710)-pos.z;
  if(!dx&&!dz)return;
  pos.x+=dx;pos.z+=dz;
  player.rotation.y=Math.atan2(dx,dz);
  const ground=footY(pos.x,pos.z);
  pos.y=ground+Math.abs(Math.sin(t*9))*.085;
  // Track displacement immediately so a quick lateral run stays in frame.
  rig.target.x+=dx;rig.target.z+=dz;
  rig.goalTarget.set(pos.x,ground+1.1,pos.z);
  if(rig.goalDist>90){rig.goalDist=stick?.held?19:42;rig.goalPitch=.52;}
}
function frame(){
  const now=host.now(),dt=Math.min((now-previous)/1000,.12),t=elapsed+=dt;
  previous=now;
  walk(dt,t);
  const k=1-Math.exp(-dt*4.2);
  rig.target.lerp(rig.goalTarget,k);
  rig.dist+=(rig.goalDist-rig.dist)*k;
  rig.yaw+=(rig.goalYaw-rig.yaw)*k;
  rig.pitch+=(rig.goalPitch-rig.pitch)*k;
  // Stop invalidating static batches once the camera has settled.
  if(rig.target.distanceToSquared(rig.goalTarget)<1e-7)rig.target.copy(rig.goalTarget);
  if(Math.abs(rig.goalDist-rig.dist)<.0005)rig.dist=rig.goalDist;
  if(Math.abs(rig.goalPitch-rig.pitch)<1e-6)rig.pitch=rig.goalPitch;
  if(Math.abs(rig.goalYaw-rig.yaw)<1e-6)rig.yaw=rig.goalYaw;
  const cp=Math.cos(rig.pitch),sp=Math.sin(rig.pitch);
  camera.position.set(
    rig.target.x+Math.sin(rig.yaw)*cp*rig.dist,
    rig.target.y+sp*rig.dist,
    rig.target.z+Math.cos(rig.yaw)*cp*rig.dist);
  camera.lookAt(rig.target);
  const near=Math.max(.5,rig.dist*.015);
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix();}
  sky.position.copy(camera.position);
  sky.scale.setScalar((camera.far-1)/2600);
  sun.target.position.copy(rig.target);
  sun.position.set(rig.target.x-320,520,rig.target.z+260);
  // crowd stroll
  for(const c of crowd){
    c.g.position.x=c.baseX+Math.sin(t*.14+c.phase)*9;
    c.g.position.y=heightAt(c.g.position.x,c.baseZ)+Math.abs(Math.sin(t*4+c.phase))*.05;
    c.g.rotation.y=Math.cos(t*.14+c.phase)>0?Math.PI/2:-Math.PI/2;
  }
  for(const c of streetLife){
    if(c.kind==='walk'){
      c.g.position.x+=c.dir*c.speed*dt;
      if(c.g.position.x>78)c.g.position.x=-78;
      if(c.g.position.x<-78)c.g.position.x=78;
      c.g.position.y=footY(c.g.position.x,c.g.position.z)+Math.abs(Math.sin(t*5.2+c.phase))*.055;
      c.g.rotation.y=c.dir>0?Math.PI/2:-Math.PI/2;
      c.g.rotation.z=Math.sin(t*5.2+c.phase)*.035;
    }else if(c.kind==='vendor'||c.kind==='shopper'){
      c.g.rotation.y+=Math.sin(t*.7+c.phase)*.0009;
      c.g.position.y=Math.abs(Math.sin(t*2.2+c.phase))*.02;
    }
  }
  for(const sheep of flock){
    const {group,x,phase}=sheep;
    if(host.travel&&sheep===flock[0]){
      const p=group.position;
      if(!sheep.started){p.set(GATE.x-2.1,.7,GATE.z-.4);sheep.started=true;}
      const near=Math.hypot(player.position.x-GATE.x,player.position.z-GATE.z)<42;
      const dx=(near?player.position.x:GATE.x)-p.x,dz=(near?player.position.z:GATE.z)-p.z;
      const distance=Math.hypot(dx,dz),step=Math.min(dt*5,Math.max(0,distance-1.65));
      if(distance>.05){p.x+=dx*step/distance;p.z+=dz*step/distance;group.rotation.y=Math.atan2(-dz,dx);}
      p.y=footY(p.x,p.z)+Math.abs(Math.sin(t*(step>0?10:2)))*(step>0?.16:.03);
    }else{
      group.position.x=x+Math.sin(t*.45+phase)*.65;
      group.rotation.y=Math.sin(t*.63+phase)*.5;
    }
  }
  hero.position.y=heightAt(hero.position.x,hero.position.z)+Math.sin(t*2)*.02;
  if(lastDistance!==Math.round(rig.dist)){
    lastDistance=Math.round(rig.dist);
    host.distance('镜头距离 '+lastDistance+' 米');
  }
  playerLabel.position.copy(player.position);playerLabel.position.y+=1.92;
  if(cropMesh&&growthStage()!==cropStage)drawCrops();
  if(G.crops)host.countdown?.(Math.ceil((G.readyAt-Date.now())/1000));
  for(const {sp,scale} of labels){
    const d=camera.position.distanceTo(sp.position);
    if(sp.userData.mapOnly&&(drawing||rig.dist<350)){sp.visible=false;continue;}
    if(sp===playerLabel){
      const h=30*d*2/(camera.projectionMatrix.elements[5]*viewport.height);
      sp.scale.set(h*512/96,h,1);
      sp.position.y+=h*.6/Math.max(.35,cp);
      sp.visible=!drawing&&d<110;
      continue;
    }
    if(sp.userData.direction){
      const width=132*d*2/(camera.projectionMatrix.elements[5]*viewport.height);
      sp.scale.set(width,width*96/512,1);
      sp.visible=d<130||(currentView==='overview'&&rig.dist>1200&&sp.position.x!==0);
      continue;
    }
    const s=scale*THREE.MathUtils.clamp(d/260,.16,1.6);
    sp.scale.set(26*s,4.9*s,1);
    sp.visible=d>26;
  }
  scene.fog.near=Math.max(90,rig.dist*1.15);scene.fog.far=Math.max(520,rig.dist*3.4);
  updateContacts();
  renderer.shadowMap.needsUpdate=updateWorld(camera,canvas.height,scene.fog.far,placementChanged,rig);
  placementChanged=false;
  renderer.render(scene,camera);
  host.overlay?.(renderer);
  host.nextFrame(frame);
}
frame();
host.ready({act,state:()=>G,player,quote:quotePolygon},{goView,rig,views,scene,renderer,flock,streetLife});
