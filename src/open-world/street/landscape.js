const TAU = Math.PI * 2;
const NEAR = .62;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const lerp = (a,b,t) => a+(b-a)*t;

const DAY = {
  sky:['#9dbec4','#d8ded0','#f4e6be'],
  hills:['#a3b6a8','#8ea991','#769981'],
  field:['#a6b79b','#a7ba83','#c0c888','#a5b577'],
  shade:'#526f46', sun:'#f6e5ba', lightGrass:'#d8dc9e',
  soil:['#8a935f','#b9a477','#dfbf93','#e9cca0'],
  bank:['#99a573','#d2cb97'],
  water:['#9ab69b','#8eb19e','#7ba69c'],
  ripples:'#e8ead0',
  cloud:'#fff4dc',
  stems:['#677f4d','#829050','#5d7950'],
  flowers:['#fff2c5','#e7b892','#ddabae','#e8dbc1'],
};
const DUSK = {
  sky:['#8b92aa','#d5b8aa','#ffdb9f'],
  hills:['#b7aea0','#9eaa8e','#889b81'],
  field:['#b4ae90','#a7ad7e','#c2b780','#9da675'],
  shade:'#67644d', sun:'#ffc387', lightGrass:'#e3ca87',
  soil:['#8e8f59','#ad8e68','#d4aa7e','#e8c58e'],
  bank:['#9ba270','#d8c095'],
  water:['#9eaf92','#92ab9a','#829f97'],
  ripples:'#f4d5af',
  cloud:'#fee9cb',
  stems:['#777d51','#8b8a58','#627d58'],
  flowers:['#f8e5b5','#eebd96','#e2aca9','#e2d0bd'],
};
const NIGHT = {
  sky:['#26374e','#4f6774','#84958f'],
  hills:['#75858b','#687e80','#5f7777'],
  field:['#647875','#698471','#82957c','#687e69'],
  shade:'#3f5c54', sun:'#d7d5b3', lightGrass:'#a0aa88',
  soil:['#576c5f','#7f856e','#a19a7b','#b5ae89'],
  bank:['#728777','#a3a38b'],
  water:['#799893','#70928f','#65868b'],
  ripples:'#bdd3c5',
  cloud:'#c5c8b9',
  stems:['#4e6755','#637b5c','#526d5a'],
  flowers:['#dcd4aa','#bb9e87','#b59b9e','#c8c1ad'],
};

function hash(x,z,seed=0) {
  let n = Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(seed,83492791);
  n = Math.imul(n^(n>>>16),0x45d9f3b);
  n = Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function smoothNoise(x,z,seed) {
  const ix=Math.floor(x), iz=Math.floor(z);
  const dx=x-ix, dz=z-iz;
  const a=dx*dx*(3-2*dx), b=dz*dz*(3-2*dz);
  return lerp(lerp(hash(ix,iz,seed),hash(ix+1,iz,seed),a),
    lerp(hash(ix,iz+1,seed),hash(ix+1,iz+1,seed),a),b);
}

function cameraDepth(view,x,z) {
  return (x-view.cam.x)*view.fwd.x-view.cam.y*view.fwd.y+(z-view.cam.z)*view.fwd.z;
}
function project(view,x,z,depth=cameraDepth(view,x,z)) {
  if (depth<NEAR) return null;
  const dx=x-view.cam.x, dz=z-view.cam.z, dy=-view.cam.y;
  const scale=view.focal/depth;
  return {
    x:view.width/2+(dx*view.right.x+dy*view.right.y+dz*view.right.z)*scale,
    y:view.height/2-(dx*view.upv.x+dy*view.upv.y+dz*view.upv.z)*scale,
    scale,depth,
  };
}

function nearCrossing(a,b,aDepth,bDepth) {
  const t=(NEAR-aDepth)/(bDepth-aDepth);
  return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
}

function worldPolygon(ctx,view,points) {
  let previous=points.at(-1), previousDepth=cameraDepth(view,...previous);
  let started=false;
  ctx.beginPath();
  for (const point of points) {
    const depth=cameraDepth(view,...point);
    if ((depth>=NEAR)!==(previousDepth>=NEAR)) {
      const crossing=project(view,...nearCrossing(previous,point,previousDepth,depth),NEAR);
      if (started) ctx.lineTo(crossing.x,crossing.y);
      else {ctx.moveTo(crossing.x,crossing.y);started=true;}
    }
    if (depth>=NEAR) {
      const p=project(view,...point,depth);
      if (started) ctx.lineTo(p.x,p.y);
      else {ctx.moveTo(p.x,p.y);started=true;}
    }
    previous=point;
    previousDepth=depth;
  }
  if (started) ctx.closePath();
  return started;
}

function ellipse(cx,cz,rx,rz,scale=1,count=72) {
  return Array.from({length:count},(_,i)=>{
    const angle=i*TAU/count;
    const rim=1+.007*Math.sin(angle*11+.7)+.009*Math.sin(angle*7);
    return [cx+rx*Math.cos(angle)*scale*rim,cz+rz*Math.sin(angle)*scale*rim];
  });
}

function normalize(x,z) {
  const magnitude=Math.hypot(x,z)||1;
  return [x/magnitude,z/magnitude];
}

function ribbon(points,width) {
  const edge = side => points.map(([x,z],i)=>{
    const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
    const before=i===0 ? normalize(b[0]-x,b[1]-z) : normalize(x-a[0],z-a[1]);
    const after=i===points.length-1 ? before : normalize(b[0]-x,b[1]-z);
    const normal=normalize(-before[1]-after[1],before[0]+after[0]);
    const length=width*side/2/Math.max(.55,normal[0]*-before[1]+normal[1]*before[0]);
    return [x+normal[0]*length,z+normal[1]*length];
  });
  return [...edge(1),...edge(-1).reverse()];
}

function minDistanceSq(points,x,z) {
  let best=Infinity;
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1], [bx,bz]=points[i];
    const dx=bx-ax,dz=bz-az;
    const amount=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
    best=Math.min(best,(ax+dx*amount-x)**2+(az+dz*amount-z)**2);
  }
  return best;
}

function routeLayers(points,width,kind) {
  const expansion=kind==='road' ? [.78,.15,-.26,-width*.55] : [3.6,1.7,.75,0];
  return expansion.map(extra=>ribbon(points,width+extra));
}

function routeTexture(points,width,center,mobile) {
  const spacing=mobile ? 1.8 : 1.15;
  const flecks=[];
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1], [bx,bz]=points[i];
    const dx=bx-x, dz=bz-z;
    const magnitude=Math.hypot(dx,dz)||1;
    // Segments on the Muse map are long. Skip distant sections before sampling.
    const cut=clamp(((center.x-x)*dx+(center.z-z)*dz)/(magnitude*magnitude),0,1);
    if (Math.hypot(x+dx*cut-center.x,z+dz*cut-center.z)>155) continue;
    const limit=145/magnitude;
    const first=Math.ceil(Math.max(0,cut-limit)*magnitude/spacing);
    const end=Math.floor(Math.min(1,cut+limit)*magnitude/spacing);
    for (let j=first;j<=end;j++) {
      const a=(j+hash(i,j,38)*.6)*spacing/magnitude;
      const lateral=(hash(i,j,17)-.5)*width*.86;
      flecks.push({
        x:x+dx*a-dz/magnitude*lateral,
        z:z+dz*a+dx/magnitude*lateral,
        shade:hash(i,j,107)>.44, length:.045+hash(i,j,61)*.16,
      });
    }
  }
  return flecks;
}

function drawBackdrop(ctx,view,palette,time,elapsed,groundY) {
  const {width,height}=view;
  const sky=ctx.createLinearGradient(0,0,0,groundY);
  palette.sky.forEach((color,i)=>sky.addColorStop(i/2,color));
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,groundY+2);

  const rotation=Math.atan2(view.fwd.x,view.fwd.z);
  const focus=(.43+.22*Math.sin(rotation-.6))*width;
  const moon=time==='night';
  const diskRadius=Math.min(width,height)*(moon?.044:.055);
  const diskY=groundY-Math.min(groundY*.64,height*.15);
  if(diskY>-diskRadius*2) {
    const halo=ctx.createRadialGradient(focus,diskY,diskRadius*.5,focus,diskY,diskRadius*3.25);
    halo.addColorStop(0,palette.sun+'9b');
    halo.addColorStop(1,palette.sun+'00');
    ctx.fillStyle=halo;
    ctx.fillRect(focus-diskRadius*3.3,diskY-diskRadius*3.3,diskRadius*6.6,diskRadius*6.6);
    ctx.beginPath();
    ctx.arc(focus,diskY,diskRadius,0,TAU);
    ctx.fillStyle=palette.sun;
    ctx.fill();
  }

  // The mountains follow camera bearing, so orbiting reveals the next ridge.
  for (let layer=0;layer<3;layer++) {
    const base=groundY+(layer-2)*height*.025;
    const amplitude=height*(.12-layer*.021);
    const step=Math.max(20,width/24);
    const ridges=[];
    for (let x=-step;x<=width+step*2;x+=step) {
      const angle=rotation+x/width*2.1;
      const crest=.22+.47*smoothNoise(Math.cos(angle)*(3+layer),Math.sin(angle)*(3+layer),27+layer)
        +.23*Math.sin(2.9*angle+layer*3)**2;
      ridges.push([x,base-amplitude*crest]);
    }
    ctx.beginPath();
    ctx.moveTo(ridges[0][0],base+1);
    ctx.lineTo(...ridges[0]);
    for(let i=1;i<ridges.length-1;i++) {
      const a=ridges[i], b=ridges[i+1];
      ctx.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2);
    }
    ctx.lineTo(width+step*2,base+1);
    ctx.closePath();
    ctx.fillStyle=palette.hills[layer];
    ctx.fill();
  }

  ctx.fillStyle=palette.cloud+'63';
  for (let i=0;i<5;i++) {
    const offset=(i*.224+.104+rotation*.013+elapsed*.00035)%1;
    const x=(offset<0?offset+1:offset)*width;
    const y=groundY*(.21+(i%3)*.16)-height*.04;
    if (y<0) continue;
    const length=Math.min(width*.1,height*.19)*(1+(i%2)*.3);
    ctx.beginPath();
    ctx.ellipse(x,y,length,height*.0055,0,0,TAU);
    ctx.ellipse(x-length*.16,y-height*.0035,length*.63,height*.007,0,0,TAU);
    ctx.fill();
  }
}

function drawField(ctx,view,palette,groundY) {
  const ground=ctx.createLinearGradient(0,groundY,view.width*.18,view.height);
  palette.field.forEach((color,i)=>ground.addColorStop(i/3,color));
  ctx.fillStyle=ground;
  ctx.fillRect(0,groundY,view.width,view.height-groundY+1);
  const wash=ctx.createRadialGradient(view.width*.32,groundY+(view.height-groundY)*.49,
    0,view.width*.32,groundY+(view.height-groundY)*.49,Math.max(view.width,view.height)*.61);
  wash.addColorStop(0,palette.lightGrass+'53');
  wash.addColorStop(.54,palette.lightGrass+'17');
  wash.addColorStop(1,palette.shade+'20');
  ctx.fillStyle=wash;
  ctx.fillRect(0,groundY,view.width,view.height-groundY);
}

function drawPatch(ctx,view,palette,point) {
  const p=project(view,point.x,point.z);
  if(!p || p.depth>180 || p.y<0 || p.y>view.height+100) return;
  const w=point.radius*p.scale;
  const h=w*clamp(view.cam.y/p.depth,.13,.75)*point.stretch;
  if (p.x<-w || p.x>view.width+w || p.y+h<0 || p.y-h>view.height) return;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(w,h);
  const tint=point.light?palette.lightGrass:palette.shade;
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,tint+(point.light?'55':'30'));
  gradient.addColorStop(.48,tint+(point.light?'31':'19'));
  gradient.addColorStop(1,tint+'00');
  ctx.fillStyle=gradient;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

function drawTuft(ctx,view,palette,plant,elapsed) {
  const p=project(view,plant.x,plant.z);
  if(!p || p.depth>83 || p.x<-10 || p.x>view.width+10 || p.y<0 || p.y>view.height+12) return;
  const s=plant.size*p.scale;
  if (s<1) return;
  const sway=Math.sin(elapsed*1.45+plant.phase)*s*.18;
  ctx.beginPath();
  ctx.moveTo(p.x,p.y);
  ctx.quadraticCurveTo(p.x+s*.35,p.y-s*.76,p.x+s*.9+sway,p.y-s*.84);
  ctx.moveTo(p.x-1,p.y-.25);
  ctx.quadraticCurveTo(p.x-s*.24,p.y-s*.55,p.x-s*.61+sway,p.y-s*.66);
  ctx.moveTo(p.x,p.y);
  ctx.quadraticCurveTo(p.x-s*.08,p.y-s*.54,p.x+s*.12+sway,p.y-s*1.14);
  ctx.strokeStyle=palette.stems[plant.color];
  ctx.lineWidth=clamp(s*.12,.55,1.8);
  ctx.lineCap='round';
  ctx.stroke();
  if(plant.flower && s>1.6) {
    const r=clamp(s*.22,.7,2.4);
    const fx=p.x+s*.12+sway, fy=p.y-s*1.14;
    ctx.beginPath();
    for(let i=0;i<4;i++) {
      const angle=i*TAU/4;
      const x=fx+Math.cos(angle)*r*.77, y=fy+Math.sin(angle)*r*.77;
      ctx.moveTo(x+r*.68,y);
      ctx.arc(x,y,r*.68,0,TAU);
    }
    ctx.fillStyle=palette.flowers[plant.petal];
    ctx.fill();
    ctx.beginPath();
    ctx.arc(fx,fy,r*.43,0,TAU);
    ctx.fillStyle='#f2c777';
    ctx.fill();
  }
}

export function createStreetLandscape({map,getRoadWidth,extraPath,mobile=false}={}) {
  const roads=(map.roads||[]).map(road=>({
    points:road.points,width:getRoadWidth(road),
    layers:routeLayers(road.points,getRoadWidth(road),'road'),
  }));
  const shorePath=map.elements?.find(item=>item.id==='lakeshore-path')?.points;
  if(shorePath?.length>1) roads.push({points:shorePath,width:1.2,layers:routeLayers(shorePath,1.2,'road')});
  if(extraPath?.length>1) roads.push({points:extraPath,width:1.65,layers:routeLayers(extraPath,1.65,'road')});
  const rivers=(map.rivers||[]).map(river=>({
    ...river,layers:routeLayers(river.points,river.width,'river'),
  }));
  const lakes=(map.waterBodies||[]).map(lake=>{
    const {cx,cz,rx,rz}=lake;
    const ripples=Array.from({length:mobile?64:126},(_,i)=>{
      const angle=hash(i,71,17)*TAU, distance=Math.sqrt(hash(i,71,19))*.95;
      return {x:cx+rx*distance*Math.cos(angle),z:cz+rz*distance*Math.sin(angle),
        length:.3+hash(i,9,20)*1.55, phase:hash(i,9,25)*TAU};
    });
    return {...lake,ripples,edges:[1.075,1.035,1,.93,.76].map(scale=>ellipse(cx,cz,rx,rz,scale))};
  });
  const terrain=(map.terrainZones||[]).filter(zone=>zone.points?.length && zone.type!=='坝子平原');
  let patches=[],plants=[],reeds=[],flecks=[],activeLakes=[],activeRoads=[],activeRivers=[];

  function rebuild(center) {
    patches=[];
    plants=[];
    reeds=[];
    const near=(route,radius)=>minDistanceSq(route.points,center.x,center.z)<(radius+route.width/2)**2;
    activeLakes=lakes.filter(lake=>Math.hypot(lake.cx-center.x,lake.cz-center.z)<Math.max(lake.rx,lake.rz)+186);
    activeRoads=roads.filter(road=>near(road,184));
    activeRivers=rivers.filter(river=>near(river,184));
    flecks=activeRoads.flatMap(road=>routeTexture(road.points,road.width,center,mobile));
    const dry=(x,z)=>!activeLakes.some(lake=>((x-lake.cx)/lake.rx)**2+((z-lake.cz)/lake.rz)**2<1.06)
      && !activeRivers.some(river=>minDistanceSq(river.points,x,z)<(river.width/2+.9)**2);
    const verge=(x,z)=>activeRoads.every(road=>minDistanceSq(road.points,x,z)>(road.width/2+.32)**2);
    const zone=(grid,extent,callback)=>{
      const minX=Math.floor((center.x-extent)/grid),maxX=Math.ceil((center.x+extent)/grid);
      const minZ=Math.floor((center.z-extent)/grid),maxZ=Math.ceil((center.z+extent)/grid);
      for(let i=minX;i<=maxX;i++) for(let j=minZ;j<=maxZ;j++) {
        const x=(i+.10+hash(i,j,89)*.8)*grid, z=(j+.10+hash(i,j,90)*.8)*grid;
        callback(i,j,x,z);
      }
    };
    zone(mobile?16:12,125,(i,j,x,z)=>{
      if(hash(i,j,3)>.74 || !dry(x,z)) return;
      patches.push({x,z,radius:3+hash(i,j,67)*9,stretch:.7+hash(i,j,21)*.4,light:hash(i,j,54)>.44});
    });
    for(const [lakeIndex,lake] of activeLakes.entries()) {
      for(let i=0;i<126;i++) {
        const angle=(i+hash(i,lakeIndex,44)*.7)*TAU/126;
        if(hash(i,lakeIndex,13)>.2+.57*Math.sin(angle*6+.6)**4) continue;
        for(let j=0;j<(mobile?2:4);j++) {
          const offset=angle+(hash(i,j,85)-.5)*.025;
          const shore=1.008+hash(i,j,24)*.045;
          const x=lake.cx+Math.cos(offset)*lake.rx*shore,z=lake.cz+Math.sin(offset)*lake.rz*shore;
          if(!verge(x,z)) continue;
          reeds.push({x,z,size:.27+hash(i,j,55)*.33,phase:hash(i,j,54)*TAU,color:2,flower:false});
        }
      }
    }
    zone(mobile?3.6:2.3,mobile?64:77,(i,j,x,z)=>{
      const density=.27+smoothNoise(i*.13,j*.13,61)*.32;
      if(hash(i,j,2)>density || !dry(x,z) || !verge(x,z)) return;
      plants.push({x,z,size:.12+hash(i,j,32)*.27,phase:hash(i,j,77)*TAU,color:Math.floor(hash(i,j,44)*3),
        flower:hash(i,j,36)>.73,petal:Math.floor(hash(i,j,75)*4)});
    });
  }

  function draw(ctx,view,time,elapsed=0) {
    const palette=time==='night'?NIGHT:time==='dusk'||time==='dawn'?DUSK:DAY;
    const horizon=view.height/2+view.focal*view.fwd.y/Math.hypot(view.fwd.x,view.fwd.z);
    const groundY=clamp(horizon+view.height*.107,0,view.height*.53);
    ctx.save();
    if (groundY>1) drawBackdrop(ctx,view,palette,time,elapsed,groundY);
    drawField(ctx,view,palette,groundY);
    if(groundY>1) {
      const mist=ctx.createLinearGradient(0,groundY-15,0,groundY+20);
      mist.addColorStop(0,palette.field[0]+'00');
      mist.addColorStop(.44,palette.field[0]+'83');
      mist.addColorStop(1,palette.field[0]+'00');
      ctx.fillStyle=mist;
      ctx.fillRect(0,groundY-15,view.width,35);
    }
    ctx.beginPath();
    ctx.rect(0,groundY,view.width,view.height-groundY);
    ctx.clip();
    for(const zone of terrain) if(worldPolygon(ctx,view,zone.points)) {
      ctx.fillStyle=palette.shade+(zone.type.includes('山')?'1e':'13');
      ctx.fill();
    }
    for(const patch of patches) drawPatch(ctx,view,palette,patch);

    const paint=(points,color)=>{
      if (!worldPolygon(ctx,view,points)) return false;
      ctx.fillStyle=color;
      ctx.fill();
      return true;
    };
    const waterColors=[...palette.bank,...palette.water];
    for(const river of activeRivers) river.layers.forEach((points,i)=>paint(points,waterColors[i]));
    for(const lake of activeLakes) {
      lake.edges.forEach((points,i)=>paint(points,waterColors[i]));
      if(!worldPolygon(ctx,view,lake.edges[2])) continue;
      ctx.save();
      ctx.clip();
      for(const ripple of lake.ripples) {
        const beat=Math.sin(elapsed*.75+ripple.phase);
        const p=project(view,ripple.x+beat*.25,ripple.z);
        if(!p || p.depth>125 || p.x<-70 || p.x>view.width+70 || p.y<groundY || p.y>view.height) continue;
        const length=ripple.length*p.scale;
        ctx.globalAlpha=.21+.16*beat;
        ctx.fillStyle=palette.ripples;
        ctx.beginPath();
        ctx.ellipse(p.x,p.y,length,clamp(length*.036,.32,1.2),-.025,0,TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Paint road junctions shoulder-first so their shared dirt edges stay continuous.
    palette.soil.forEach((color,i)=>{
      for(const road of activeRoads) paint(road.layers[i],i===3?color+'9a':color);
    });
    for(const fleck of flecks) {
      const p=project(view,fleck.x,fleck.z);
      if(!p || p.depth>70 || p.x<-10 || p.x>view.width+10 || p.y<groundY || p.y>view.height) continue;
      const s=clamp(p.scale*fleck.length,.6,3.5);
      ctx.fillStyle=fleck.shade?palette.soil[1]+'6e':palette.soil[3]+'99';
      ctx.beginPath();
      ctx.ellipse(p.x,p.y,s,s*.26,-.12,0,TAU);
      ctx.fill();
    }
    for(const plant of plants) drawTuft(ctx,view,palette,plant,elapsed);
    for(const reed of reeds) drawTuft(ctx,view,palette,reed,elapsed);
    ctx.restore();
  }

  return {rebuild,draw};
}
