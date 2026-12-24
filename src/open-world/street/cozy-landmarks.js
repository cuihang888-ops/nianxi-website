import {buildTemple,buildPagoda} from '../temple-architecture.js';

export function createCozyLandmarks({geometry,map,houseArt}) {
  const pasture = map.elements?.find(item=>item.id==='mianmian-pasture');
  const jiele = map.elements?.find(item=>item.id==='shansi-temple');
  const hall = buildTemple();
  const pagoda = buildPagoda();
  const colors = Object.fromEntries(Object.entries({
    turf:'#b6c487',wood:'#a27855',cap:'#cda57b',
    hay:'#d1b665',water:'#81aa98',court:'#d8c9a2',
  }).map(([name,value])=>[name,geometry.hexc(value)]));

  function ground(x,z,width,depth,color) {
    const first=geometry.triangles.length;
    const y=.026, x0=x-width/2, x1=x+width/2, z0=z-depth/2, z1=z+depth/2;
    geometry.quad({x:x0,y,z:z0},{x:x1,y,z:z0},{x:x1,y,z:z1},{x:x0,y,z:z1},color,null,true,true);
    for(const face of geometry.triangles.slice(first)) face.hostLayer=.45;
  }

  function rail(x0,z0,x1,z1) {
    const distance=Math.hypot(x1-x0,z1-z0);
    const length=Math.ceil(distance/1.8);
    const angle=Math.atan2(x1-x0,z1-z0);
    for(let i=0;i<=length;i++){
      const x=x0+(x1-x0)*i/length,z=z0+(z1-z0)*i/length;
      geometry.box(x,.46,z,.13,.92,.13,0,colors.wood);
      geometry.box(x,.92,z,.16,.06,.16,0,colors.cap);
    }
    for(const height of [.31,.63]) geometry.box((x0+x1)/2,height,(z0+z1)/2,.088,.09,distance,angle,colors.cap);
  }

  function fixture(point,width,color) {
    geometry.box(point.x,.16,point.z,width,.32,.66,0,colors.wood);
    geometry.box(point.x,.32,point.z,width-.12,.016,.48,0,color);
    for(const side of [-1,1]) geometry.box(point.x,.33,point.z+side*.29,width,.06,.09,0,colors.cap);
  }

  function drawPasture(time) {
    const {bounds,center,gate,inside}=pasture;
    const {minX,maxX,minZ,maxZ}=bounds;
    ground(center.x,center.z,maxX-minX,maxZ-minZ,colors.turf);
    rail(minX,minZ,maxX,minZ);
    rail(minX,maxZ,maxX,maxZ);
    rail(minX,minZ,minX,maxZ);
    rail(maxX,minZ,maxX,gate.z-1.2);
    rail(maxX,gate.z+1.2,maxX,maxZ);
    const shed=inside['羊棚'];
    houseArt.draw({x:shed.x,z:shed.z,width:shed.w,depth:shed.d,kind:'barn',seed:'mianmian-shelter',ry:0},{styleId:'thatch_bamboo',time});
    fixture(inside['水槽'],1.45,colors.water);
    fixture(inside['食槽'],1.75,colors.hay);
  }

  function drawArchitecture(asset, position, scaleX, scaleZ, scaleY, golden=false) {
    for(const face of asset.faces) {
      const rgb=face.c.match(/[\d.]+/g)?.map(Number);
      if(!rgb||rgb.length<3)continue;
      const color=rgb.slice(0,3).map(n=>n/255);
      if(golden) for(const [i,tint] of [.96,.70,.26].entries()) color[i]=color[i]*.38+tint*.62;
      const points=face.p.map(([x,y,z])=>({
        x:position.x+(x-asset.cx)*scaleX,y:y*scaleY,z:position.z+(z-asset.cz)*scaleZ,
      }));
      const first=geometry.triangles.length;
      if(points.length===4) geometry.quad(...points,color,null,true,true);
      else geometry.tri(...points,color,null,true,true);
      if(rgb.length===4) for(const part of geometry.triangles.slice(first)) part.hostAlpha=rgb[3];
    }
  }

  function drawTemple(position, withTower) {
    ground(position.x,position.z+5,30,19,colors.court);
    drawArchitecture(hall,position,1.56,1.58,1.34);
    if(withTower) drawArchitecture(pagoda,withTower,2.05,2.05,2.45,true);
  }

  return {
    draw(center,time) {
      const near=at=>at&&Math.hypot(center.x-at.x,center.z-at.z)<215;
      if(near(pasture?.center))drawPasture(time);
      if(near(jiele?.landmark))drawTemple(jiele.inside['大殿'],jiele.inside['金塔']);
      const ruiliTemple={x:-470,z:-35};
      if(near(ruiliTemple))drawTemple(ruiliTemple);
    },
  };
}
