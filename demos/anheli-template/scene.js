import * as THREE from 'three';

// Muse 自创画质模板: 一条集市街角, 微缩模型质感
const canvas=document.getElementById('scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.18;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.background=new THREE.Color('#dceccb');
scene.fog=new THREE.Fog('#dceccb',55,120);
const camera=new THREE.PerspectiveCamera(38,1,.1,300);

scene.add(new THREE.HemisphereLight('#fff6e0','#7d9a6a',1.65));
const sun=new THREE.DirectionalLight('#ffe9c0',2.7);
sun.position.set(-18,30,16);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-26;sun.shadow.camera.right=26;
sun.shadow.camera.top=26;sun.shadow.camera.bottom=-26;
sun.shadow.camera.far=90;sun.shadow.bias=-0.0002;sun.shadow.normalBias=.03;
scene.add(sun);
const fill=new THREE.DirectionalLight('#cfe4ff',.5);
fill.position.set(20,12,-14);scene.add(fill);

const rand=(seed=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647;})(777);
const M=(color,rough=.92)=>new THREE.MeshStandardMaterial({color,roughness:rough});
function mesh(geo,mat,x=0,y=0,z=0,parent=scene){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);
  m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function box(w,h,d,color,x,y,z,parent=scene){
  return mesh(new THREE.BoxGeometry(w,h,d),M(color),x,y,z,parent);
}
function rounded(w,h,d,color,x,y,z,parent=scene){
  // capsule-ish rounded block via scaled sphere corners approximation: box + bevel look
  return box(w,h,d,color,x,y,z,parent);
}
function tex(draw,w=256,h=256,rx=1,ry=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
const woodTex=tex((g,w,h)=>{
  g.fillStyle='#a97c50';g.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){
    g.strokeStyle=`rgba(${90+rand()*50},${58+rand()*34},28,${.25+rand()*.3})`;
    g.lineWidth=1+rand()*2.4;g.beginPath();
    const y=rand()*h;g.moveTo(0,y);
    g.bezierCurveTo(w*.3,y+(rand()-.5)*9,w*.7,y+(rand()-.5)*9,w,y);g.stroke();
  }
  for(let x=0;x<w;x+=64){g.fillStyle='rgba(70,44,22,.5)';g.fillRect(x,0,3,h);}
},256,256,2,1);
const plasterTex=tex((g,w,h)=>{
  g.fillStyle='#f4e7c8';g.fillRect(0,0,w,h);
  for(let i=0;i<1500;i++){
    g.fillStyle=`rgba(${180+rand()*50},${150+rand()*40},${100+rand()*30},.13)`;
    g.fillRect(rand()*w,rand()*h,2.6,2.6);
  }
},256,256,2,1);
const grassTex=tex((g,w,h)=>{
  g.fillStyle='#9cc47c';g.fillRect(0,0,w,h);
  for(let i=0;i<3200;i++){
    g.strokeStyle=`rgba(${72+rand()*66},${138+rand()*66},${58+rand()*38},.55)`;
    const x=rand()*w,y=rand()*h;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(rand()-.5)*3.4,y-3.4-rand()*4.6);g.stroke();
  }
},256,256,16,16);
const woodMat=new THREE.MeshStandardMaterial({map:woodTex,roughness:.9});
const plasterMat=new THREE.MeshStandardMaterial({map:plasterTex,roughness:.97});

// ground diorama disc
{
  const ground=mesh(new THREE.CylinderGeometry(30,32,2.2,56),
    new THREE.MeshStandardMaterial({map:grassTex,roughness:1}),0,-1.1,0);
  ground.castShadow=false;
  const rim=mesh(new THREE.TorusGeometry(30,.55,10,64),M('#8a6a4a'),0,.02,0);
  rim.rotation.x=Math.PI/2;
}
// stone path: individual rounded stones
{
  for(let i=0;i<46;i++){
    const t=i/45,z=13-t*25,x=Math.sin(t*4.2)*1.7+(rand()-.5)*.7;
    const stone=mesh(new THREE.SphereGeometry(.85+rand()*.4,12,9),
      M(['#ddd0ac','#d2c096','#e6daba'][i%3]),x,.06,z);
    stone.scale.set(1.25,.22,1);
    const side=mesh(new THREE.SphereGeometry(.5+rand()*.25,10,8),M('#d8c8a2'),
      x+(i%2?1.55:-1.55),.05,z+.4);
    side.scale.set(1.2,.2,1);
  }
}
// house with tiled roof (instanced tile rows), timber frame, windows, door, lanterns
function house(x,z,ry,wall='#f4e7c8',roofColor='#5f8266'){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  const body=mesh(new THREE.BoxGeometry(7.6,3.9,5.6),plasterMat,0,1.95,0,g);
  // timber posts + beams
  for(const px of[-3.65,-1.25,1.25,3.65])box(.34,3.9,.34,'#7a5636',px,1.95,2.82,g);
  box(7.9,.36,.4,'#7a5636',0,3.85,2.82,g);
  box(7.9,.3,.4,'#8a6540',0,.32,2.82,g);
  // door with planks + knob + step
  const door=mesh(new THREE.BoxGeometry(1.35,2.5,.16),woodMat,0,1.45,2.88,g);
  mesh(new THREE.SphereGeometry(.09,10,8),M('#c9a13c',.4),.48,1.45,3.02,g);
  box(2.1,.24,1,'#cbb488',0,.12,3.35,g);
  // windows with lattice + flower boxes
  for(const px of[-2.45,2.45]){
    box(1.7,1.5,.14,'#6b4a2f',px,2.35,2.86,g);
    box(1.44,1.24,.08,'#a8ccd8',px,2.35,2.94,g);
    box(.09,1.24,.06,'#6b4a2f',px,2.35,2.99,g);
    box(1.44,.09,.06,'#6b4a2f',px,2.35,2.99,g);
    box(1.9,.34,.5,'#8a6540',px,1.42,3.05,g);
    for(let f=0;f<6;f++){
      const fl=mesh(new THREE.IcosahedronGeometry(.17,1),
        new THREE.MeshStandardMaterial({color:['#e87a9a','#e86a4a','#f2d06b'][f%3],flatShading:true,roughness:.9}),
        px-.75+f*.3,1.72,3.08,g);
      mesh(new THREE.IcosahedronGeometry(.2,1),
        new THREE.MeshStandardMaterial({color:'#6fa85e',flatShading:true,roughness:.95}),
        px-.6+f*.28,1.6,3.02,g);
    }
  }
  // pitched roof: two slabs + instanced tile rows + ridge + gable
  for(const side of[-1,1]){
    const slab=box(8.9,.24,4.1,roofColor,0,5.05,side*1.72,g);
    slab.rotation.x=side*.62;
    const tiles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.21,.21,.95,8,1,false,0,Math.PI),
      M(roofColor),9*11);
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
    tiles.castShadow=true;g.add(tiles);
  }
  const ridge=mesh(new THREE.CylinderGeometry(.3,.3,9.1,10),M('#4f7057'),0,6.28,0,g);
  ridge.rotation.z=Math.PI/2;
  for(const px of[-4.35,4.35]){
    const cap=mesh(new THREE.SphereGeometry(.42,12,10),M('#c96f52'),px,6.34,0,g);
    cap.scale.y=.75;
  }
  // gable triangles
  for(const px of[-3.79,3.79]){
    const shape=new THREE.Shape();
    shape.moveTo(-2.8,0);shape.lineTo(2.8,0);shape.lineTo(0,2.15);shape.closePath();
    const gable=mesh(new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false}),
      plasterMat,px,3.9,0,g);
    gable.rotation.y=Math.PI/2;
  }
  // lanterns by door
  for(const px of[-1.25,1.25]){
    box(.07,.7,.07,'#5a4030',px,3.35,3.05,g);
    const lamp=mesh(new THREE.SphereGeometry(.34,14,12),
      new THREE.MeshStandardMaterial({color:'#f08a4a',emissive:'#b85a1e',emissiveIntensity:.5,roughness:.55}),
      px,2.82,3.05,g);
    lamp.scale.y=.86;
    box(.3,.1,.3,'#a83f2a',px,3.14,3.05,g);
    box(.06,.42,.06,'#c94f3d',px,2.32,3.05,g);
  }
  return g;
}
house(-6.5,-7.5,.32);
house(7.5,-9,-.28,'#f0dfbc','#a86a4e');
house(-13.5,-2.5,1.05,'#eef0d8','#5f8266');
house(14.5,-11.5,-.5,'#f4e7c8','#7a6a9a');
house(-15.5,-11,.55,'#f0dfbc','#a86a4e');
house(16.5,1.5,-1.25,'#eef0d8','#5f8266');

// market stall with striped canopy, goods, crates
function stall(x,z,ry,canopyA,canopyB){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  const counter=mesh(new THREE.BoxGeometry(4.6,1.15,1.9),woodMat,0,.72,0,g);
  box(4.9,.16,2.2,'#8a6540',0,1.36,0,g);
  for(const px of[-2.15,2.15])for(const pz of[-.95,.95])
    mesh(new THREE.CylinderGeometry(.09,.11,3.1,8),M('#7a5636'),px,1.55,pz,g);
  // striped canopy: alternating slats
  for(let i=0;i<9;i++){
    const slat=box(.62,.09,3.1,i%2?canopyA:canopyB,-2.5+i*.625,3.28,0,g);
    slat.rotation.x=.16;
  }
  box(5.6,.14,.14,'#7a5636',0,3.05,1.55,g);
  // goods: fruit piles in baskets
  for(let b=0;b<4;b++){
    const bx=-1.7+b*1.13;
    mesh(new THREE.CylinderGeometry(.5,.36,.42,12),M('#b08954'),bx,1.62,.35,g);
    for(let f=0;f<7;f++){
      mesh(new THREE.SphereGeometry(.17,12,10),
        M(['#e8a13c','#c94f3d','#7fae5a','#f2d06b'][(b+f)%4],.55),
        bx+(rand()-.5)*.55,1.9+Math.floor(f/4)*.24,.35+(rand()-.5)*.5,g);
    }
  }
  for(let b=0;b<3;b++){
    const crate=mesh(new THREE.BoxGeometry(.95,.7,.95),woodMat,-1.9+b*1.05,.35,1.65,g);
    crate.rotation.y=rand()*.5;
    for(let f=0;f<4;f++)
      mesh(new THREE.SphereGeometry(.19,12,10),M(['#a8d49a','#e87a9a','#f2b04a'][f%3],.55),
        -1.9+b*1.05+(rand()-.5)*.5,.82,1.65+(rand()-.5)*.5,g);
  }
  return g;
}
stall(4.6,2.5,-.5,'#d96f52','#f7e8c0');
stall(-5.2,3.8,.55,'#5e8f6e','#f7e8c0');
stall(9.5,-2.5,-1.15,'#e3b84a','#c96f7a');
stall(-10.5,7.5,.9,'#c96f7a','#f7e8c0');
stall(11.5,8.5,-.85,'#4a7a9a','#f7e8c0');
stall(-2.5,-5.5,.12,'#d96f52','#f7e8c0');

// trees: tapered trunk, branches, layered faceted canopy blobs
function tree(x,z,s=1,blossom=false){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);
  const trunk=mesh(new THREE.CylinderGeometry(.3,.55,3.6,9),M('#7a5636'),0,1.8,0,g);
  trunk.rotation.z=.06;
  for(let b=0;b<4;b++){
    const branch=mesh(new THREE.CylinderGeometry(.1,.2,2.1,7),M('#7a5636'),
      Math.cos(b*1.7)*.8,3.9,Math.sin(b*1.7)*.8,g);
    branch.rotation.z=Math.cos(b*1.7)*.75;
    branch.rotation.x=-Math.sin(b*1.7)*.75;
  }
  const greens=blossom?['#e8a8bc','#f0bcc8','#d98aa8']:['#5e9455','#6fa85e','#87b96a','#4f8550'];
  const blobs=[[0,5.6,0,2.5],[-1.7,4.8,.6,1.8],[1.7,5,.4,1.9],[.4,6.8,-.5,1.9],[-.9,6.2,1.1,1.5],[1.1,4.4,-1.2,1.5]];
  for(const [bx,by,bz,br] of blobs){
    const blob=mesh(new THREE.IcosahedronGeometry(br,1),
      new THREE.MeshStandardMaterial({color:greens[Math.floor(rand()*greens.length)],
        flatShading:true,roughness:.95}),bx,by,bz,g);
    blob.scale.y=.82;
  }
  // fallen petals / shade ring
  for(let i=0;i<14;i++){
    const a=rand()*6.28,r=1.6+rand()*1.8;
    const petal=mesh(new THREE.CircleGeometry(.16+rand()*.14,8),
      M(blossom?'#f0bcc8':'#7fae5a'),Math.cos(a)*r,.04,Math.sin(a)*r,g);
    petal.rotation.x=-Math.PI/2;petal.castShadow=false;
  }
  return g;
}
tree(-11.5,-9.5,1.15,true);
tree(12.5,-6,1.05);
tree(-3,-13.5,1.25);
tree(13.5,4.5,.95,true);
tree(-14,6.5,1);

// people: chibi, face, hair, clothes, arms, legs
function person(x,z,coat,trim,ry=0,style=0,scale=1){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(scale);
  scene.add(g);
  const skin=M('#f0c298',.75);
  for(const sx of[-1,1]){
    mesh(new THREE.CapsuleGeometry(.11,.34,4,10),M(trim),sx*.17,.42,0,g);
    const shoe=mesh(new THREE.SphereGeometry(.16,12,9),M('#5a4030'),sx*.17,.09,.07,g);
    shoe.scale.set(.85,.5,1.35);
  }
  if(style%3!==1){
    const skirt=mesh(new THREE.CylinderGeometry(.3,.52,.95,16),M(trim),0,.92,0,g);
    const hem=mesh(new THREE.TorusGeometry(.51,.045,8,22),M(coat),0,.48,0,g);
    hem.rotation.x=Math.PI/2;
  }
  mesh(new THREE.CylinderGeometry(.27,.37,.78,16),M(coat),0,1.52,0,g);
  const sash=mesh(new THREE.TorusGeometry(.345,.06,8,20),M(trim),0,1.22,0,g);
  sash.rotation.x=Math.PI/2;
  const collar=mesh(new THREE.TorusGeometry(.17,.05,8,18),M('#fff6e3'),0,1.88,0,g);
  collar.rotation.x=Math.PI/2.25;
  for(const sx of[-1,1]){
    const arm=mesh(new THREE.CapsuleGeometry(.1,.44,4,10),M(coat),sx*.42,1.48,0,g);
    arm.rotation.z=sx*.42;
    mesh(new THREE.SphereGeometry(.1,12,10),skin,sx*.58,1.12,0,g);
  }
  mesh(new THREE.SphereGeometry(.34,24,20),skin,0,2.24,0,g);
  for(const sx of[-1,1]){
    mesh(new THREE.SphereGeometry(.038,10,8),M('#2e2620',.4),sx*.12,2.28,.31,g);
    const cheek=mesh(new THREE.SphereGeometry(.065,10,8),M('#ee9a7a',.9),sx*.2,2.14,.27,g);
    cheek.scale.z=.4;
    const ear=mesh(new THREE.SphereGeometry(.075,10,8),skin,sx*.335,2.22,0,g);
    ear.scale.x=.45;
  }
  const mouth=mesh(new THREE.TorusGeometry(.055,.014,6,14,Math.PI),M('#a85a4a'),0,2.12,.325,g);
  mouth.rotation.z=Math.PI;
  mesh(new THREE.SphereGeometry(.035,8,8),M('#e0a878'),0,2.19,.34,g);
  const hair=mesh(new THREE.SphereGeometry(.365,24,18,0,Math.PI*2,0,Math.PI*.6),M('#382a20'),0,2.3,-.03,g);
  if(style%2===0){
    mesh(new THREE.SphereGeometry(.16,14,12),M('#382a20'),0,2.66,-.1,g);
    mesh(new THREE.SphereGeometry(.085,12,10),M('#e87a9a'),.15,2.64,.02,g);
    mesh(new THREE.SphereGeometry(.05,10,8),M('#f2d06b'),.15,2.64,.1,g);
  }else{
    mesh(new THREE.CylinderGeometry(.52,.56,.05,20),M('#dcbc72'),0,2.52,0,g);
    mesh(new THREE.ConeGeometry(.3,.26,18),M('#cda856'),0,2.66,0,g);
  }
  return g;
}
const people=[];
people.push(person(.6,4.6,'#d96f4e','#7a4a6b',2.7,0));
people.push(person(3.2,4.9,'#5e8f6e','#8a5a3a',-.7,1));
people.push(person(-3.4,6.2,'#b8547a','#3f6b5a',.9,2));
people.push(person(6.8,.6,'#4a6b8a','#a83f4a',-2.2,3));
people.push(person(-7.6,1.2,'#d9a441','#5a6b8a',1.6,1));
people.push(person(1.8,-1.8,'#7a5a8a','#4a6b4a',.2,4));
people.push(person(-1.6,8.6,'#c96f52','#7a4a6b',3.4,0,.62));
people.push(person(8.6,6.4,'#3f7a7a','#8a5a3a',-1.1,5));
people.push(person(-9.8,8.8,'#a83f4a','#3f6b5a',.6,2));

const walkers=[];
{
  const coats=['#c96f52','#5e8f6e','#4a6b8a','#b8547a','#d9a441','#7a5a8a','#3f7a7a','#a83f4a'];
  const trims=['#7a4a6b','#3f6b5a','#8a5a3a','#5a6b8a','#a83f4a','#4a6b4a'];
  for(let i=0;i<42;i++){
    const lane=i%2?1.9:-1.9;
    const z=13-rand()*26,x=Math.sin((13-z)/25*4.2)*1.7+lane+(rand()-.5)*1.2;
    const w=person(x,z,coats[i%8],trims[i%6],0,i,i%10===0?.62:1);
    walkers.push({g:w,dir:lane>0?-1:1,speed:.5+rand()*.55,phase:rand()*6.28,lane});
  }
}
// sheep, fence, flowers, grass tufts, lantern string
function sheep(x,z,ry){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  for(let i=0;i<9;i++){
    mesh(new THREE.IcosahedronGeometry(.34+rand()*.16,1),
      new THREE.MeshStandardMaterial({color:'#f6f1e2',flatShading:true,roughness:1}),
      (rand()-.5)*.85,.78+rand()*.3,(rand()-.5)*.6,g);
  }
  const head=mesh(new THREE.SphereGeometry(.27,14,12),M('#5a4a3a'),.78,.82,0,g);
  head.scale.set(1.15,.9,.85);
  for(const sx of[-1,1]){
    const ear=mesh(new THREE.SphereGeometry(.13,10,8),M('#5a4a3a'),.68,.98,sx*.26,g);
    ear.scale.set(.6,.45,1.1);
    mesh(new THREE.SphereGeometry(.035,8,8),M('#221a14'),.98,.9,sx*.13,g);
  }
  for(const [lx,lz] of [[-.42,.24],[.42,.24],[-.42,-.24],[.42,-.24]])
    mesh(new THREE.CylinderGeometry(.07,.08,.55,8),M('#6b5540'),lx,.28,lz,g);
  return g;
}
sheep(10.5,9.5,-.7);sheep(12.3,7.8,.5);sheep(-12.5,11,1.2);
{
  for(let i=0;i<11;i++){
    const x=7.5+i*1.15;
    box(.16,1.05,.16,'#a9825c',x,.52,11.6);
    if(i<10){const rail=box(1.2,.13,.1,'#b89368',x+.57,.82,11.6);rail.rotation.z=(i%2?.04:-.04);
      box(1.2,.12,.1,'#b89368',x+.57,.42,11.6);}
  }
  const tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.17,.62,6),
    new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),700);
  const flowers=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13,1),
    new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),220);
  const m4=new THREE.Matrix4(),col=new THREE.Color();let n=0,f=0;
  while(n<700){
    const a=rand()*6.28,r=Math.sqrt(rand())*27;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.abs(x-Math.sin((13-z)/25*4.2)*1.7)<1.7)continue;
    const sc=.7+rand()*1.1;
    m4.makeScale(sc,sc,sc);m4.setPosition(x,.3*sc,z);
    tufts.setMatrixAt(n,m4);
    tufts.setColorAt(n,col.set(['#6fa85e','#87b96a','#5e9455','#a8c86a'][n%4]));n++;
    if(f<220&&rand()<.32){
      m4.identity();m4.setPosition(x,.52,z);flowers.setMatrixAt(f,m4);
      flowers.setColorAt(f,col.set(['#e87a9a','#f2d06b','#ffffff','#e86a4a','#b88ad4'][f%5]));f++;
    }
  }
  flowers.count=f;scene.add(tufts,flowers);
  // lantern string between two poles
  for(const px of[-8.5,8.5])mesh(new THREE.CylinderGeometry(.11,.14,5.6,8),M('#7a5636'),px,2.8,7.5);
  for(let i=0;i<=14;i++){
    const t=i/14,x=-8.5+t*17,y=5.5-Math.sin(t*Math.PI)*1.15;
    const lamp=mesh(new THREE.SphereGeometry(.3,14,12),
      new THREE.MeshStandardMaterial({color:i%2?'#f08a4a':'#e86a6a',
        emissive:'#a84a1e',emissiveIntensity:.45,roughness:.55}),x,y,7.5);
    lamp.scale.y=.86;
    box(.05,.34,.05,'#c94f3d',x,y-.48,7.5);
  }
}

// camera rig
const rig={target:new THREE.Vector3(0,1.6,-1),dist:36,yaw:.5,pitch:.58,
  goalTarget:new THREE.Vector3(0,1.6,-1),goalDist:36,goalYaw:.5,goalPitch:.58};
let dragging=false,lastX=0,lastY=0,pinch=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
  if(!dragging)return;
  rig.goalYaw-=(e.clientX-lastX)*.005;
  rig.goalPitch=THREE.MathUtils.clamp(rig.goalPitch+(e.clientY-lastY)*.004,.2,1.2);
  lastX=e.clientX;lastY=e.clientY;
});
canvas.addEventListener('pointerup',()=>dragging=false);
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  rig.goalDist=THREE.MathUtils.clamp(rig.goalDist*Math.exp(e.deltaY*.0012),11,60);
},{passive:false});
canvas.addEventListener('touchmove',e=>{
  if(e.touches.length===2){
    const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,
      e.touches[0].clientY-e.touches[1].clientY);
    if(pinch)rig.goalDist=THREE.MathUtils.clamp(rig.goalDist*pinch/d,11,60);
    pinch=d;
  }
},{passive:true});
canvas.addEventListener('touchend',()=>pinch=0);
function resize(){
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?2:2));
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
const clock=new THREE.Clock();
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  const k=1-Math.exp(-dt*4);
  rig.target.lerp(rig.goalTarget,k);
  rig.dist+=(rig.goalDist-rig.dist)*k;
  rig.yaw+=(rig.goalYaw-rig.yaw)*k;
  rig.pitch+=(rig.goalPitch-rig.pitch)*k;
  camera.position.set(
    rig.target.x+Math.sin(rig.yaw)*Math.cos(rig.pitch)*rig.dist,
    rig.target.y+Math.sin(rig.pitch)*rig.dist,
    rig.target.z+Math.cos(rig.yaw)*Math.cos(rig.pitch)*rig.dist);
  camera.lookAt(rig.target);
  for(const w of walkers){
    w.g.position.z+=w.dir*w.speed*dt;
    if(w.g.position.z>14.5)w.g.position.z=-13.5;
    if(w.g.position.z<-14.5)w.g.position.z=13.5;
    const z=w.g.position.z;
    w.g.position.x=Math.sin((13-z)/25*4.2)*1.7+w.lane;
    w.g.position.y=Math.abs(Math.sin(t*5.4+w.phase))*.06;
    w.g.rotation.y=w.dir>0?0:Math.PI;
    w.g.rotation.z=Math.sin(t*5.4+w.phase)*.03;
  }
  people.forEach((p,i)=>{
    p.position.y=Math.abs(Math.sin(t*2.4+i*1.3))*.045;
    p.rotation.z=Math.sin(t*2.4+i*1.3)*.02;
  });
  renderer.render(scene,camera);
}
frame();
window.__template={rig};
