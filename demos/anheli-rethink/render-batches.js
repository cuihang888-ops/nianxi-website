import * as THREE from 'three';

// Keep the original models as the source of transforms, materials and colours.
// Bake rigid parts once; only the matrices of walking actors change each frame.
export function packWorld(scene,actors){
  const shapes=new Map(),batches=new Map(),cells=new Map(),moving=[];
  const scale=new THREE.Vector3(),instance=new THREE.Matrix4(),tint=new THREE.Color();
  const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),last=new THREE.Matrix4();
  const sphere=new THREE.Sphere();
  const sightline=new THREE.Line3(),closest=new THREE.Vector3();
  const CHUNK=128;
  let active=[],windowKey='',cx,cz,radius;
  let lastHeight=0;
  function inWindow(x,z){
    return Math.abs(Math.floor(x/CHUNK)-cx)<=radius&&Math.abs(Math.floor(z/CHUNK)-cz)<=radius;
  }
  function selectWindow({target,dist}){
    cx=Math.floor(target.x/CHUNK);cz=Math.floor(target.z/CHUNK);
    radius=dist>420?Infinity:dist>160?2:1;
    const key=radius===Infinity?'all':`${cx}:${cz}:${radius}`;
    if(windowKey===key)return;
    windowKey=key;
    active=Array.from(cells.values()).filter(c=>c.backdrop||inWindow(c.x,c.z));
  }

  function shapeFor(geo){
    const {type,parameters:p}=geo;
    scale.setScalar(1);
    let make,coarse,coarseKey,key=type;
    if(type==='ExtrudeGeometry')return {fine:geo};
    if(type==='BoxGeometry'){
      scale.set(p.width,p.height,p.depth);make=()=>new THREE.BoxGeometry();
    }else if(type==='SphereGeometry'){
      scale.setScalar(p.radius);
      const {widthSegments:w,heightSegments:h,thetaLength:a}=p;
      key+=`:${w}:${h}:${a}`;
      make=()=>new THREE.SphereGeometry(1,w,h,0,2*Math.PI,0,a);
      coarseKey=`distantSphere:${a}`;
      coarse=()=>new THREE.SphereGeometry(1,6,4,0,2*Math.PI,0,a);
    }else if(type==='IcosahedronGeometry'){
      scale.setScalar(p.radius);key+=`:${p.detail}`;
      make=()=>new THREE.IcosahedronGeometry(1,p.detail);
      coarse=()=>new THREE.IcosahedronGeometry(1,0);
    }else if(type==='CircleGeometry'){
      scale.set(p.radius,p.radius,p.radius);key+=`:${p.segments}`;
      make=()=>new THREE.CircleGeometry(1,p.segments);
    }else if(type==='CylinderGeometry'||type==='ConeGeometry'){
      const r=p.radiusBottom??p.radius,ratio=(p.radiusTop??0)/r;
      scale.set(r,p.height,r);
      key+=`:${ratio}:${p.radialSegments}:${p.thetaLength}`;
      make=()=>new THREE.CylinderGeometry(ratio,1,1,p.radialSegments,1,false,0,p.thetaLength);
      if(p.radialSegments>7)coarse=()=>new THREE.CylinderGeometry(ratio,1,1,6,1,false,0,p.thetaLength);
    }else if(type==='CapsuleGeometry'){
      key+=JSON.stringify(p);make=()=>geo;
      coarse=()=>new THREE.CapsuleGeometry(p.radius,p.height,2,5);
    }else if(type==='TorusGeometry'){
      key+=JSON.stringify(p);make=()=>geo;
      coarse=()=>new THREE.TorusGeometry(p.radius,p.tube,4,8,p.arc);
    }else return null;
    if(!shapes.has(key)){
      if(coarseKey&&!shapes.has(coarseKey))shapes.set(coarseKey,coarse());
      shapes.set(key,{fine:make(),coarse:coarseKey?shapes.get(coarseKey):coarse?.()});
    }
    return shapes.get(key);
  }

  function batch(geometry,mesh,dynamic){
    const m=mesh.material;
    // Black emissive is unlit regardless of the material's default intensity.
    // Preserve non-black lanterns while baking ordinary colours per instance.
    const glow=m.emissive.getHex();
    const key=[geometry.id,m.map?.id,m.roughness,m.metalness,m.flatShading,glow,
      glow?m.emissiveIntensity:0,mesh.castShadow,mesh.receiveShadow,dynamic].join(':');
    let group=batches.get(key);
    if(!group){
      const material=m.clone();material.color.set(0xffffff);
      group={geometry,material,dynamic,cast:mesh.castShadow,receive:mesh.receiveShadow,capacity:0,slots:[]};
      batches.set(key,group);
    }
    group.capacity++;
    return group;
  }

  function add(mesh,actor){
    const m=mesh.material;
    if(!mesh.isMesh||!m.isMeshStandardMaterial||m.transparent||m.vertexColors||m.side!==THREE.FrontSide||mesh.userData.keep)return;
    const form=shapeFor(mesh.geometry);
    if(!form)return;
    const dynamic=!!actor&&!actor.fixed;
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
      const matrix=(actor?mesh.matrix:mesh.matrixWorld).clone(),color=m.color.clone();
      if(mesh.isInstancedMesh){
        mesh.getMatrixAt(i,instance);matrix.multiply(instance);
        if(mesh.instanceColor){mesh.getColorAt(i,tint);color.multiply(tint);}
      }
      const bounds=mesh.geometry.boundingSphere.clone().applyMatrix4(matrix);
      matrix.scale(scale);
      const item={matrix,color,bounds,canopy:mesh.userData.canopy,minPixels:mesh.userData.minPixels??.8,fine:batch(form.fine,mesh,dynamic),
        coarse:form.coarse&&batch(form.coarse,mesh,dynamic)};
      if(actor){actor.parts.push(item);actor.bounds.union(bounds);}
      else{
        const {x,z}=bounds.center;
        const backdrop=bounds.radius>180;
        const key=backdrop?'mountains':`${Math.floor(x/CHUNK)}:${Math.floor(z/CHUNK)}`;
        if(!cells.has(key))cells.set(key,{x,z,backdrop,bounds:new THREE.Sphere(),parts:[]});
        const cell=cells.get(key);cell.bounds.union(bounds);cell.parts.push(item);
      }
    }
    mesh.removeFromParent();
  }

  scene.updateMatrixWorld(true);
  for(const root of [...scene.children]){
    if(!root.isGroup){add(root);continue;}
    const fixed=root.userData.placeable;
    const actor=actors.has(root)||fixed?{root,fixed,parts:[],bounds:new THREE.Sphere()}:null;
    for(const mesh of [...root.children])add(mesh,actor);
    if(actor)moving.push(actor);
    if(!root.children.length)root.removeFromParent();
  }
  function mount(b){
    const mesh=new THREE.InstancedMesh(b.geometry,b.material,b.capacity);
    mesh.castShadow=b.cast;mesh.receiveShadow=b.receive;
    // Instance sets are culled below, before both the colour and shadow passes.
    mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0;b.mesh=mesh;scene.add(mesh);
  }

  function put(part,pixels,transform){
    const b=pixels<12&&part.coarse?part.coarse:part.fine;
    if(!b.mesh)mount(b);
    const i=b.mesh.count++;
    if(transform){
      b.mesh.setMatrixAt(i,instance.multiplyMatrices(transform,part.matrix));
      if(!b.dynamic)b.dirty=true;
    }
    if(b.slots[i]!==part){
      if(!transform)b.mesh.setMatrixAt(i,part.matrix);
      b.mesh.setColorAt(i,part.color);b.slots[i]=part;b.dirty=true;
    }
  }

  // A small apron includes casters just outside the camera. Use projected size,
  // not distance to the origin: the farm and forest are instanced in world space.
  function inView(bounds,margin){
    sphere.copy(bounds);sphere.radius+=margin;
    return frustum.intersectsSphere(sphere);
  }
  return function update(camera,height,fogFar,placementChanged,rig){
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const changed=placementChanged||!last.equals(vp)||height!==lastHeight;
    const px=height*camera.projectionMatrix.elements[5]/2;
    for(const b of batches.values())if(b.mesh&&(changed||b.dynamic))b.mesh.count=0;
    if(changed){
      last.copy(vp);lastHeight=height;frustum.setFromProjectionMatrix(vp);
      selectWindow(rig);
      sightline.set(camera.position,rig.target);
      for(const cell of active){
        if(!inView(cell.bounds,16)||camera.position.distanceTo(cell.bounds.center)>fogFar+cell.bounds.radius)continue;
        for(const part of cell.parts){
          const {bounds}=part;
          if(!inView(bounds,part.fine.cast?Math.min(16,bounds.radius*2):0))continue;
          if(part.canopy&&rig.dist<90){
            sightline.closestPointToPoint(bounds.center,true,closest);
            if(closest.distanceTo(bounds.center)<bounds.radius+1.5)continue;
          }
          const d=camera.position.distanceTo(bounds.center);
          const pixels=px*bounds.radius/Math.max(.1,d);
          if(pixels>=part.minPixels&&d-bounds.radius<fogFar)put(part,pixels);
        }
      }
    }
    for(const {root,parts,bounds,fixed} of moving){
      if(!root.visible||(fixed&&!changed)||!inWindow(root.position.x,root.position.z))continue;
      root.updateMatrix();
      sphere.copy(bounds).applyMatrix4(root.matrix);
      sphere.radius+=1.6;
      if(!frustum.intersectsSphere(sphere))continue;
      const d=camera.position.distanceTo(sphere.center);
      if(d>fogFar)continue;
      const factor=px*root.scale.x/Math.max(d,.1);
      for(const part of parts){
        const pixels=factor*part.bounds.radius;
        if(pixels>=(fixed?part.minPixels:.5))put(part,pixels,root.matrix);
      }
    }
    for(const b of batches.values()){
      if(!b.mesh||(!b.dynamic&&!changed))continue;
      const mesh=b.mesh;mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      if(b.dirty||b.dynamic)mesh.instanceMatrix.needsUpdate=true;
      if(b.dirty){mesh.instanceColor.needsUpdate=true;b.dirty=false;}
    }
    return changed;
  };
}
