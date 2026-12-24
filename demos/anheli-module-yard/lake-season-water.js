import * as THREE from 'three';

const circle=Math.PI*2;
const waterColors={
  spring:{deep:'#397c80',shallow:'#9cbca3',reflection:'#4e7766',glint:'#ffefd0',leaf:'#8bad67',blossom:'#efb0bc',
    ripple:.82,reflectionStrength:.78,foam:.72,glintStrength:.82,padScale:.82,blossomScale:.9,floatColor:'#f3c6cf',floatCount:118,floatOpacity:.72},
  summer:{deep:'#2d6e73',shallow:'#8db99a',reflection:'#3a6865',glint:'#e8f3c6',leaf:'#7f9f57',blossom:'#f0c3bc',
    ripple:1.18,reflectionStrength:.92,foam:.58,glintStrength:1.18,padScale:1.18,blossomScale:1.16,floatColor:'#f7d9c8',floatCount:42,floatOpacity:.48},
  autumn:{deep:'#496f74',shallow:'#afbda3',reflection:'#776b54',glint:'#ffe3a8',leaf:'#8d955c',blossom:'#d7aa87',
    ripple:.94,reflectionStrength:1.05,foam:.82,glintStrength:.96,padScale:.94,blossomScale:.58,floatColor:'#d99a55',floatCount:154,floatOpacity:.82},
  winter:{deep:'#547c89',shallow:'#b5c5b7',reflection:'#5b7376',glint:'#edf2e1',leaf:'#7e9581',blossom:'#bfc8ba',
    ripple:.58,reflectionStrength:.66,foam:1.05,glintStrength:.62,padScale:.68,blossomScale:.28,floatColor:'#d8ded2',floatCount:34,floatOpacity:.42},
};

function lakeSurface(level,shorePoint,waterEdge,segments) {
  const rings=24;
  const center=shorePoint(0,0);
  const positions=[center.x,level,center.z];
  const uv=[0,0];
  const indices=[];
  for(let ring=1;ring<=rings;ring++){
    const radius=ring/rings*waterEdge;
    for(let segment=0;segment<segments;segment++){
      const angle=segment/segments*circle;
      const {x,z}=shorePoint(angle,radius);
      const first=1+(ring-1)*segments;
      const current=first+segment;
      const next=first+(segment+1)%segments;
      positions.push(x,level,z);
      uv.push(radius,Math.max(0,-Math.sin(angle)));
      if(ring===1){
        indices.push(0,next,current);
      }else{
        indices.push(current-segments,next-segments,current,current,next-segments,next);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function waterMaterial() {
  const uniforms={
    lakeTime:{value:0},
    lakeDeep:{value:new THREE.Color()},
    lakeShallow:{value:new THREE.Color()},
    lakeReflection:{value:new THREE.Color()},
    lakeGlint:{value:new THREE.Color()},
    lakeRipple:{value:1},
    lakeReflectionStrength:{value:1},
    lakeFoam:{value:1},
    lakeGlintStrength:{value:1},
  };
  const material=new THREE.MeshStandardMaterial({roughness:.49,metalness:.07});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      varying vec2 vLakePosition;
      varying vec2 vLakeDepth;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vLakePosition=position.xz;
      vLakeDepth=uv;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      varying vec2 vLakePosition;
      varying vec2 vLakeDepth;
      uniform float lakeTime;
      uniform vec3 lakeDeep;
      uniform vec3 lakeShallow;
      uniform vec3 lakeReflection;
      uniform vec3 lakeGlint;
      uniform float lakeRipple;
      uniform float lakeReflectionStrength;
      uniform float lakeFoam;
      uniform float lakeGlintStrength;
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=vLakePosition.x;
      float z=vLakePosition.y;
      float edge=vLakeDepth.x;
      float wave=sin(z*6.0*lakeRipple+x*0.46+sin(x*0.65+lakeTime*0.71*lakeRipple)*0.78-lakeTime*1.24*lakeRipple);
      float longWave=sin(z*1.9-x*0.35+sin(x*0.73)*0.64+lakeTime*0.76*lakeRipple);
      vec3 water=mix(lakeDeep,lakeShallow,smoothstep(0.13,1.05,edge));
      float firShape=abs(sin(x*1.58+0.21*sin(x*0.88)))*0.18;
      float reflection=smoothstep(0.37+firShape,0.92,edge+wave*0.017);
      float treeStreak=smoothstep(0.72,0.98,sin(x*2.35+sin(z*1.7+lakeTime*0.22)*0.7)*0.5+0.5);
      water=mix(water,lakeReflection,reflection*vLakeDepth.y*0.83*lakeReflectionStrength);
      water=mix(water,lakeReflection*0.82,treeStreak*reflection*vLakeDepth.y*0.16*lakeReflectionStrength);
      float shallowBands=smoothstep(0.72,0.98,sin(edge*34.0-wave*1.4)*0.5+0.5)*smoothstep(0.68,0.98,edge);
      water+=lakeGlint*shallowBands*0.025*lakeFoam;
      float waveBreak=sin(x*1.42+z*1.03+cos(x*0.58-z*1.42))*0.5+0.5;
      float shimmer=smoothstep(0.83,0.996,wave)*smoothstep(0.46,0.93,waveBreak)*smoothstep(0.14,0.82,longWave);
      float sunDistance=x+18.2-(z+9.3)*0.39;
      float sun=exp(-0.011*sunDistance*sunDistance);
      float foamNoise=sin(x*5.1+z*3.7+lakeTime*0.55)*0.5+0.5;
      float shoreline=smoothstep(0.945,0.988,edge)*(1.0-smoothstep(1.002,1.034,edge))*(0.55+foamNoise*0.45);
      diffuseColor.rgb=water*(0.97+longWave*0.036)+lakeGlint*(shimmer*sun*0.18*lakeGlintStrength+shoreline*0.095*lakeFoam);
    `);
  };
  return {material,uniforms};
}

function addLilies(group,{level,shorePoint,random,batches,standard}) {
  const pads=[],petals=[],centers=[];
  const groups=[[-2.49,.86,5],[-1.62,.89,5],[-.27,.83,6],[.31,.84,7],[1.25,.85,7],[2.49,.79,6]];
  for(const [angle,radius,count] of groups){
    for(let index=0;index<count;index++){
      const {x,z}=shorePoint(angle+(random()-.5)*.27,radius+(random()-.55)*.17);
      const size=.13+random()*.17;
      pads.push([x,level+.013,z,size,.014,size*.87,random()*circle,index%2?'#8ca75d':'#607f51']);
      if(index%3!==0)continue;
      for(let petal=0;petal<6;petal++){
        const a=petal*circle/6;
        petals.push([x+Math.cos(a)*.053,level+.058,z+Math.sin(a)*.053,.079,.027,.045,-a,'#fce3db',0,.35]);
      }
      centers.push([x,level+.075,z,.047,.037,.047,0,'#dfb773']);
    }
  }
  const padsMaterial=standard({roughness:.44});
  const petalsMaterial=standard({roughness:.78});
  const discs=new THREE.CylinderGeometry(1,1,1,12,1,false,.31,circle-.38);
  const padsMesh=batches(group,discs,padsMaterial,pads);
  const shape=new THREE.IcosahedronGeometry(1,0);
  const petalsMesh=batches(group,shape,petalsMaterial,petals);
  const centersMesh=batches(group,shape,standard(),centers);
  const scaled=[{mesh:padsMesh,kind:'pad'},{mesh:petalsMesh,kind:'blossom'},{mesh:centersMesh,kind:'blossom'}]
    .filter(entry=>entry.mesh).map(entry=>({...entry,base:entry.mesh.instanceMatrix.array.slice()}));
  function setScale(padScale,blossomScale){
    const matrix=new THREE.Matrix4();
    const scale=new THREE.Vector3();
    for(const {mesh,kind,base} of scaled){
      const amount=kind==='pad'?padScale:blossomScale;
      for(let index=0;index<mesh.count;index++){
        matrix.fromArray(base,index*16);
        scale.set(amount,1,amount);
        matrix.scale(scale);
        mesh.setMatrixAt(index,matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {padsMaterial,petalsMaterial,setScale};
}

function addSunRipples(group,{level,shorePoint,lakeRadius,random}) {
  const vertices=[],triangles=[];
  for(let index=0;index<92;index++){
    const {x,z}=shorePoint(random()*circle,.12+random()*.85);
    const length=.10+random()**1.8*.58;
    const thickness=.010+random()*.026;
    const tilt=(random()-.5)*.34;
    if(lakeRadius(x-length,z)>.97||lakeRadius(x+length,z)>.97)continue;
    const first=vertices.length/3;
    vertices.push(x-length,level+.014,z-length*tilt,x,level+.014,z+thickness,x+length,level+.014,z+length*tilt+.012,x,level+.014,z-thickness);
    triangles.push(first,first+1,first+2,first,first+2,first+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(triangles);
  const shimmer=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({transparent:true,opacity:.15,depthWrite:false}));
  group.add(shimmer);
  return shimmer;
}

function addFloatingSeasonals(group,{level,shorePoint,random,batches,standard}) {
  const items=[];
  for(let index=0;index<170;index++){
    const angle=random()*circle;
    const radius=.58+random()*.39;
    const {x,z}=shorePoint(angle,radius);
    const size=.045+random()*.085;
    items.push([x,level+.018+random()*.012,z,size,.012,size*.62,random()*circle,'#ffffff']);
  }
  const material=standard({roughness:.72,transparent:true,opacity:.7,depthWrite:false});
  const mesh=batches(group,new THREE.IcosahedronGeometry(1,0),material,items,{receive:false});
  return {mesh,material};
}

export function addSeasonalWater(group,options) {
  const {level,shorePoint,waterEdge,segments}=options;
  const {material,uniforms}=waterMaterial();
  const surface=new THREE.Mesh(lakeSurface(level,shorePoint,waterEdge,segments),material);
  surface.receiveShadow=true;
  group.add(surface);
  const floatingGroup=new THREE.Group();
  group.add(floatingGroup);
  const lilies=addLilies(floatingGroup,options);
  const floating=addFloatingSeasonals(floatingGroup,options);
  const shimmer=addSunRipples(group,options);
  let currentSeason='spring';
  let glintStrength=1;
  function setSeason(season){
    const colors=waterColors[season];
    if(!colors)return false;
    currentSeason=season;
    glintStrength=colors.glintStrength;
    uniforms.lakeDeep.value.set(colors.deep);
    uniforms.lakeShallow.value.set(colors.shallow);
    uniforms.lakeReflection.value.set(colors.reflection);
    uniforms.lakeGlint.value.set(colors.glint);
    uniforms.lakeRipple.value=colors.ripple;
    uniforms.lakeReflectionStrength.value=colors.reflectionStrength;
    uniforms.lakeFoam.value=colors.foam;
    uniforms.lakeGlintStrength.value=colors.glintStrength;
    shimmer.material.color.set(colors.glint);
    lilies.padsMaterial.color.set(colors.leaf).lerp(white,.64);
    lilies.petalsMaterial.color.set(colors.blossom);
    lilies.setScale(colors.padScale,colors.blossomScale);
    floating.mesh.count=Math.min(colors.floatCount,floating.mesh.instanceMatrix.count);
    floating.material.color.set(colors.floatColor);
    floating.material.opacity=colors.floatOpacity;
    return true;
  }
  function animate(time,daylight=1){
    uniforms.lakeTime.value=time;
    shimmer.position.x=Math.sin(time*.44)*.13;
    shimmer.material.opacity=(.13+Math.sin(time*.56)*.045)*(.35+daylight*.65)*glintStrength;
    floatingGroup.position.y=Math.sin(time*.72)*.008;
    floatingGroup.position.x=Math.sin(time*.11)*.035;
  }
  function seasonState(){
    const colors=waterColors[currentSeason];
    return {season:currentSeason,ripple:colors.ripple,reflectionStrength:colors.reflectionStrength,
      foam:colors.foam,padScale:colors.padScale,blossomScale:colors.blossomScale,
      floatingCount:floating.mesh.count};
  }
  setSeason(currentSeason);
  return {surface,setSeason,animate,seasonState};
}

const white=new THREE.Color('#ffffff');
