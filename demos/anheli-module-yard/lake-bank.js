import * as THREE from 'three';

const TAU = Math.PI * 2;
const grasses = ['#78854d','#657c49','#a09b5c','#8e9258','#729059'];
const stoneColors = ['#8b9384','#acaa8f','#b8b5a0','#999e95','#7d8b81'];
const brown = ['#786044','#8a6f48','#715b44'];

function reedBlades() {
  const positions = [];
  // Leaf mesh starts at its base and tapers while curving away from the stem.
  const rows = [
    [0,0,.022], [.24,.54,.046], [.57,.83,.037], [.87,.99,.017], [1,1.02,0],
  ];
  for(let row=1;row<rows.length;row++){
    const [ax,ay,aw]=rows[row-1];
    const [bx,by,bw]=rows[row];
    const a=[ax,ay,-aw],b=[ax,ay,aw],c=[bx,by,-bw],d=[bx,by,bw];
    positions.push(...a,...b,...c,...c,...b,...d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  return geometry;
}

export function addLakeBank({group,random,standard,batches,groundHeight,shorePoint,pathGap,waterLevel}) {
  const leaves=[],stems=[],heads=[],rocks=[],bench=[],flowers=[],flowerCores=[],flowerStems=[],deck=[];
  const choose = palette => palette[Math.floor(random()*palette.length)];
  const gapClear = (x,z,radius=0) => pathGap(x,z)>=1+radius;

  const reedAngles = [-2.92,-2.67,-2.44,-2.05,-1.86,-1.48,-.95,-.75,-.46,-.18,.32,.80,1.71,2.23,2.54,2.73,2.99];
  for(const angle of reedAngles){
    const patch = shorePoint(angle + (random()-.5)*.12, .98+random()*.07);
    const size = .28+random()*.29;
    if(!gapClear(patch.x,patch.z,size)) continue;
    const stemsCount = 3+Math.floor(random()*4);
    for(let i=0;i<stemsCount;i++){
      const x=patch.x+(random()-.5)*size;
      const z=patch.z+(random()-.5)*size;
      const terrainY = groundHeight(x,z);
      if(terrainY<waterLevel-.14) continue;
      const root = Math.max(terrainY-.012,waterLevel-.055);
      const height = .58+random()*.64;
      const yaw = random()*TAU;
      stems.push([x,root+height*.5,z,.019,height,.019,yaw,choose(grasses)]);
      if(i%2===0){
        const topHeight = .12+random()*.065;
        heads.push([x,root+height-topHeight*.5+.015,z,.054,topHeight,.052,yaw,choose(brown)]);
      }
      for(const side of [0,Math.PI]) {
        const length = (.38+random()*.48)*height;
        leaves.push([x,root+height*(.10+random()*.28),z,.19+random()*.32,length,
          .45+random()*.23,yaw+side,choose(grasses)]);
      }
    }
  }

  const stoneAngles = [-3.02,-2.49,-2.22,-1.64,-1.13,-.69,-.30,.21,.56,1.18,1.37,1.89,2.07,2.46,2.75];
  for(const angle of stoneAngles){
    const shore = shorePoint(angle + (random()-.5)*.12,1.027+random()*.075);
    const count = 2+Math.floor(random()*3);
    for(let i=0;i<count;i++){
      const x=shore.x+(random()-.5)*.55;
      const z=shore.z+(random()-.5)*.44;
      const size=.11+random()*.34;
      if(!gapClear(x,z,size)) continue;
      const terrainY=groundHeight(x,z);
      if(terrainY<waterLevel-.065) continue;
      rocks.push([x,terrainY+size*.18-.04,z,size*(1.07+random()*.49),size*(.43+random()*.31),
        size*(.72+random()*.32),random()*TAU,choose(stoneColors),random()*.35,random()*.31]);
    }
  }

  const flowerAngles = [-2.78,-2.38,-1.98,-1.62,-1.18,-.72,-.34,.08,.48,.92,1.38,1.82,2.28,2.66,3.02];
  for(const angle of flowerAngles){
    const patch = shorePoint(angle + (random()-.5)*.1, 1.075+random()*.075);
    if(!gapClear(patch.x,patch.z,.34)) continue;
    const count = 9+Math.floor(random()*7);
    for(let i=0;i<count;i++){
      const x=patch.x+(random()-.5)*.72;
      const z=patch.z+(random()-.5)*.58;
      if(!gapClear(x,z,.08)) continue;
      const ground=groundHeight(x,z);
      if(ground<waterLevel+.015) continue;
      const height=.22+random()*.34;
      const yaw=random()*TAU;
      flowerStems.push([x,ground+height*.48,z,.018,height,.018,yaw,'#667f42',0,.12]);
      const size=.055+random()*.055;
      flowers.push([x,ground+height,z,size,size*.58,size,yaw,'#ffffff']);
      flowerCores.push([x,ground+height+size*.42,z,size*.42,size*.34,size*.42,yaw,'#e2bd69']);
    }
  }

  const seat = {x:-16.1,z:1.7};
  if([seat.x-.9,seat.x,seat.x+.9].every(x=>gapClear(x,seat.z,.27))){
    const ground=groundHeight(seat.x,seat.z);
    const lengths=['#a38a62','#ae9268','#9b815d'];
    for(const side of [-1,1]){
      const x=seat.x+side*.66;
      const bottom=groundHeight(x,seat.z);
      bench.push([x,(ground+.37+bottom)*.5,seat.z,.15,ground+.37-bottom,.44,0,'#796d50']);
      bench.push([x,ground+.55,seat.z+.19,.075,.49,.074,0,'#887959',.09,0]);
    }
    for(let i=0;i<3;i++) bench.push([seat.x,ground+.39,seat.z-.155+i*.163,1.73,.070,.145,0,lengths[i]]);
    for(let i=0;i<2;i++) bench.push([seat.x,ground+.65+i*.128,seat.z+.22+i*.013,1.71,.095,.060,0,lengths[i+1],.09,0]);
  }

  const deckCenter={x:-13.9,z:1.92};
  if([deckCenter.x-1.15,deckCenter.x,deckCenter.x+1.15].every(x=>gapClear(x,deckCenter.z,.22))){
    const ground=groundHeight(deckCenter.x,deckCenter.z);
    for(let i=0;i<6;i++){
      deck.push([deckCenter.x-1.08+i*.43,ground+.20,deckCenter.z,.38,.11,1.28,0,i%2?'#a98a63':'#b5966d']);
    }
    for(const dx of [-1.22,1.22])for(const dz of [-.56,.56]){
      const x=deckCenter.x+dx,z=deckCenter.z+dz;
      deck.push([x,(groundHeight(x,z)+ground+.18)*.5,z,.13,ground+.18-groundHeight(x,z),.13,0,'#7c684c']);
    }
    for(const dx of [-1.22,-.41,.41,1.22]){
      deck.push([deckCenter.x+dx,ground+.55,deckCenter.z-.62,.09,.72,.09,0,'#806a4e']);
    }
    deck.push([deckCenter.x,ground+.88,deckCenter.z-.62,2.62,.09,.09,0,'#927653']);
    deck.push([deckCenter.x,ground+.58,deckCenter.z-.62,2.62,.065,.065,0,'#a1845f']);
  }

  const dull = standard();
  const slender = new THREE.CylinderGeometry(.39,.57,1,5);
  const leavesMesh=batches(group,reedBlades(),standard({side:THREE.DoubleSide}),leaves);
  const stemsMesh=batches(group,slender,dull,stems);
  const headsMesh=batches(group,new THREE.CapsuleGeometry(.46,.15,2,6),dull,heads);
  batches(group,new THREE.DodecahedronGeometry(1,0),standard({flatShading:true}),rocks,{cast:true});
  batches(group,new THREE.BoxGeometry(),dull,[...bench,...deck],{cast:true});
  const flowerMaterial=standard({roughness:.76});
  const flowersMesh=batches(group,new THREE.IcosahedronGeometry(1,0),flowerMaterial,flowers);
  const coresMesh=batches(group,new THREE.IcosahedronGeometry(1,0),standard(),flowerCores);
  batches(group,slender,standard(),flowerStems);

  const seasonal={
    spring:{reed:['#7fa35d','#a9b96f'],flower:'#efaebc',flowerCount:1,leafScale:.92,headScale:.62},
    summer:{reed:['#5f8f4e','#86a95c'],flower:'#f2c6b8',flowerCount:.72,leafScale:1.14,headScale:.84},
    autumn:{reed:['#9a9458','#c0a45f'],flower:'#dfa15f',flowerCount:.58,leafScale:1.02,headScale:1.18},
    winter:{reed:['#8b9a7d','#b3b294'],flower:'#d8d8c8',flowerCount:.24,leafScale:.78,headScale:1.06},
  };
  const tinted=[leavesMesh,stemsMesh].filter(Boolean).map(mesh=>({
    mesh,original:mesh.instanceColor.array.slice(),
  }));
  const scaled=[{mesh:leavesMesh,kind:'leaf'},{mesh:headsMesh,kind:'head'}]
    .filter(entry=>entry.mesh).map(entry=>({...entry,base:entry.mesh.instanceMatrix.array.slice()}));
  let currentSeason='spring';
  function setSeason(season){
    const look=seasonal[season];
    if(!look)return false;
    currentSeason=season;
    const light=new THREE.Color(look.reed[1]);
    const shade=new THREE.Color(look.reed[0]);
    const tone=new THREE.Color();
    const variant=new THREE.Color();
    for(const {mesh,original} of tinted){
      for(let i=0;i<mesh.count;i++){
        const band=.5+.5*Math.sin(i*2.39996);
        variant.copy(shade).lerp(light,band);
        tone.fromArray(original,i*3).lerp(variant,.72);
        mesh.setColorAt(i,tone);
      }
      mesh.instanceColor.needsUpdate=true;
    }
    const matrix=new THREE.Matrix4();
    const scale=new THREE.Vector3();
    for(const {mesh,kind,base} of scaled){
      const amount=kind==='leaf'?look.leafScale:look.headScale;
      for(let i=0;i<mesh.count;i++){
        matrix.fromArray(base,i*16);
        scale.set(kind==='head'?amount:1,amount,kind==='head'?amount:1);
        matrix.scale(scale);
        mesh.setMatrixAt(i,matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    if(flowersMesh){
      flowersMesh.count=Math.floor(flowersMesh.instanceMatrix.count*look.flowerCount);
      flowerMaterial.color.set(look.flower);
    }
    if(coresMesh)coresMesh.count=flowersMesh?.count??0;
    return true;
  }
  function seasonState(){
    const look=seasonal[currentSeason];
    return {season:currentSeason,flowerCount:flowersMesh?.count??0,
      leafScale:look.leafScale,headScale:look.headScale};
  }
  setSeason(currentSeason);
  return {setSeason,seasonState};
}