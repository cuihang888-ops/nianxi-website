import {createHomeEnvironmentModel} from './layout.js';
import {FUSION_MAP_LAYOUT} from '../open-world/fusion-map-layout.js';
import Houses from '../open-world/vendor/houses.cjs';
import Avatar from '../open-world/vendor/avatar.cjs';
import Flora from '../open-world/vendor/content-flora.cjs';
import {createSheepSpriteFactory} from '../open-world/sheep-sprites.js';

const KX = .62, KY = .34;
const TAU = Math.PI * 2;
const map = FUSION_MAP_LAYOUT.map;
const pasture = FUSION_MAP_LAYOUT.elements['mianmian-pasture'];
const lane = map.roads.find(road => road.id === 'pasture-lane');
const avenue = map.roads.find(road => road.id === 'ruili-avenue');
const lake = map.waterBodies.find(water => water.id === 'nongmo-lake');
const adultHeight = 1.65;
const radius = .24;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const between = (point, box, pad=0) =>
  Math.abs(point.x-box.x) < box.width/2+pad && Math.abs(point.z-box.z) < box.depth/2+pad;

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(value,1664525) + 1013904223) >>> 0;
    return value / 2**32;
  };
}

export function createHomeEnvironment(canvas, {createCanvas=() => document.createElement('canvas'), managedCanvas=false,compact = false}={}) {
  const ctx = canvas.getContext('2d');
  const model = createHomeEnvironmentModel();
  const {origin, house, yard, beds, animalZone:pen, entrance} = model;
  const locate = (x,z) => model.localToWorld({x,z});
  const fromMap = points => points.map(([x,z]) => ({x,z}));
  const gate = {x:pasture.gate.x,z:pasture.gate.z};
  const laneEnd = fromMap(lane.points.slice(-1))[0];
  const publicPen = {x:pasture.center.x,z:pasture.center.z,
    width:pasture.bounds.maxX-pasture.bounds.minX,depth:pasture.bounds.maxZ-pasture.bounds.minZ};
  const routes = [
    {points:fromMap(avenue.points),width:4.8,color:'#d2bc94'},
    {points:fromMap(lane.points),width:1.8,color:'#dfc399'},
    {points:[gate,laneEnd,entrance],width:1.65,color:'#dfc399'},
    ...model.paths.map(path => ({...path,color:'#e4c79b'})),
  ];
  const views = {
    home: {...locate(-1.15,-1),extent:28},
    yard: {...locate(-.9,0),extent:34},
    pen: {...locate(7.1,4),extent:17},
    pasture: {x:gate.x,z:gate.z+4,extent:35},
  };
  let view = 'yard', time = 'day', following = false;
  let width = 0, height = 0, ratio = 1, last = 0, elapsed = 0;
  let waypoints = [];
  let zoomLevel = 1, destination, facing = 's', walking = false;
  let petUntil = 0, petId, lastAction = -100;
  const player = locate(-1,2.2);
  const mapExitX = entrance.x - 1.5;
  let fromMapEntrance = false;
  let mapExitPosition;
  const camera = {x:views.yard.x,z:views.yard.z,scale:20};
  const sheepSprites = createSheepSpriteFactory(createCanvas);
  const avatar = Avatar.applyPreset('daiGirl');
  const animals = [
    {id:'home-sheep-mianmian',name:'绵绵',color:0,hat:'flower',angle:.25},
    {id:'home-sheep-maimai',name:'麦麦',color:1,hat:'straw',angle:2.3},
    {id:'home-sheep-yun',name:'小云',color:5,hat:'scarf',angle:4.45},
  ].map((animal,index) => ({...animal,x:pen.x,z:pen.z,flip:false,index}));
  const publicSheep = [
    {x:gate.x-4.8,z:gate.z-3.4,color:2,hat:'bell',phase:2},
    {x:gate.x-8.7,z:gate.z+3.5,color:0,hat:'none',phase:.4},
    {x:gate.x-11,z:gate.z-6.8,color:1,hat:'none',phase:4},
  ].map((animal,index) => ({...animal,id:'pasture-sheep-'+index,index,baseX:animal.x,baseZ:animal.z}));
  const cropIds = ['rice','tea','rice','tea'];
  const garden = beds.map((bed,index) => ({bed,species:cropIds[index],wateredAt:-100}));
  const random = seededRandom(7089);
  const foliage = [...model.flora];
  for (const [x,z,speciesId] of [
    [-21,-11,'mango'],[-17,-9,'bamboo'],[-24,11,'banyan'],
    [-14,-15,'areca'],[-8,-17,'teak'],[6,-17,'areca'],[12,-14,'mango'],
    [17,-10,'banyan'],[17,-5,'banana'],[15,0,'bamboo'],[16,9,'bougain'],
    [-14,8,'bougain'],[-12,14,'banana'],[-4,16,'fern'],[10,14,'fern'],
    [-32,-13,'mango'],[-38,-15,'bamboo'],[-51,11,'banyan'],
    [-34,15,'banana'],[-41,20,'areca'],[19,17,'mango'],
  ]) foliage.push({...locate(x,z),speciesId,seed:'border:'+x+':'+z});
  if (compact) {
    for (const [x,z,speciesId] of [
      [-12,-8,'banyan'],[-7,-14,'banana'],[-3,-15,'mango'],[3,-16,'bamboo'],
      [10,-12,'banana'],[13,-11,'mango'],[14,-2,'bamboo'],[13,5,'bougain'],
      [-11,4,'bougain'],[-12,9,'banana'],[-14,12,'mango'],
      [-7,13,'bougain'],[3,13,'fern'],[6,13,'banyan'],[11,11,'banana'],
      [-10,18,'bamboo'],[-6,19,'banyan'],[0,20,'bougain'],[6,20,'mango'],
    ]) foliage.push({...locate(x,z),speciesId,seed:'near:'+x+':'+z});
  }
  const patches = Array.from({length:480}, () => ({
    ...locate(random()*130-84,random()*123-60),
    size:.15+random()*.82,tint:random(),angle:random()*TAU,
  }));
  const grass = patches.filter(p => !between(p,yard,1) && !between(p,house,1) &&
    !beds.some(b => between(p,b,.35)) && !between(p,pen,.25));
  const light = [
    {x:-9,z:-4,w:14,d:12},{x:10,z:6,w:14,d:16},
    {x:-21,z:9,w:17,d:9},{x:-38,z:7,w:24,d:23},
    {x:2,z:17,w:13,d:10},{x:-11,z:-21,w:25,d:22},
  ].map(p => ({...p,...locate(p.x,p.z)}));
  const land = {minX:origin.x-65,maxX:origin.x+28,minZ:origin.z-21,maxZ:origin.z+39};
  const privateGate = {x:pen.gate.x,z:pen.gate.z};
  const obstacles = [
    house,...beds,
    {x:pen.feedAnchor.x,z:pen.feedAnchor.z,width:1.8,depth:.55},
    {x:pen.waterAnchor.x,z:pen.waterAnchor.z,width:1.25,depth:.55},
  ];

  function borderOf(box, sideGate) {
    const a = box.x-box.width/2, b = box.x+box.width/2;
    const c = box.z-box.depth/2, d = box.z+box.depth/2;
    return [
      {a:{x:a,z:c},b:{x:b,z:c}},
      {a:{x:a,z:d},b:{x:b,z:d}},
      ...[a,b].flatMap(x => Math.abs(x-sideGate.x)<.1
        ? [{a:{x,z:c},b:{x,z:sideGate.z-1}},{a:{x,z:sideGate.z+1},b:{x,z:d}}]
        : [{a:{x,z:c},b:{x,z:d}}]),
    ];
  }

  const borders = [...borderOf(pen,privateGate),...borderOf(publicPen,gate)];
  const rails = borders.flatMap(({a,b}) => {
    const pieces = Math.ceil(distance(a,b)/1.55);
    const point = step => ({x:a.x+(b.x-a.x)*step/pieces,z:a.z+(b.z-a.z)*step/pieces});
    return Array.from({length:pieces},(_,i) => ({a:point(i),b:point(i+1),end:i===pieces-1}));
  });

  function scaleFor(preset) {
    const mobile = width < 640;
    return clamp(width/(preset.extent+(mobile ? -3 : 0)), 7, Math.min(43,height/24));
  }

  function resize(viewport) {
    width = viewport?.width ?? canvas.clientWidth;
    height = viewport?.height ?? canvas.clientHeight;
    const deviceRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio;
    ratio = managedCanvas ? canvas.width / width : viewport?.pixelRatio || Math.min(2, deviceRatio || 1);
    const pixelWidth = Math.round(width*ratio);
    const pixelHeight = Math.round(height*ratio);
    if (!managedCanvas && canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (!managedCanvas && canvas.height !== pixelHeight) canvas.height = pixelHeight;
    camera.scale = scaleFor(views[view])*zoomLevel;
  }

  function screen(point, elevation=0) {
    const z = point.z-camera.z;
    return [
      width*.5 + (point.x-camera.x-KX*z)*camera.scale,
      height*(width<640?.51:.59) + (KY*z-elevation)*camera.scale,
    ];
  }

  function pointAt(x,y) {
    const z = (y-height*(width<640?.51:.59))/(camera.scale*KY);
    return {x:camera.x+(x-width*.5)/camera.scale+KX*z,z:camera.z+z};
  }

  function pan(dx,dy) {
    following = false;
    const delta = pointAt(width*.5-dx,height*(width<640?.51:.59)-dy);
    camera.x = clamp(delta.x,land.minX,land.maxX);
    camera.z = clamp(delta.z,land.minZ,land.maxZ);
  }

  function focus(name) {
    const target = views[name];
    if (!target) return;
    view = name;
    zoomLevel = 1;
    following = false;
    Object.assign(camera,{x:target.x,z:target.z,scale:scaleFor(target)});
  }

  function enterFromMap(position,{welcome=false}={}) {
    const x = Number.isFinite(position?.x) ? position.x : entrance.x;
    const z = Number.isFinite(position?.z) ? position.z : entrance.z;
    player.x = clamp(x, entrance.x - .4, entrance.x + 1.5);
    player.z = clamp(z, entrance.z - entrance.width/2, entrance.z + entrance.width/2);
    destination = undefined;
    facing = 'e';
    walking = false;
    fromMapEntrance = true;
    mapExitPosition = undefined;
    last = 0;
    focus('yard');
    waypoints = [];
    if (welcome) {
      Object.assign(player,locate(-4.35,4.15));
      camera.x = player.x+3.0;
      camera.z = player.z-3.15;
      if (compact) zoom(1.32);
    } else camera.x = (camera.x + player.x) / 2;
  }

  function takeMapExit() {
    const exit = mapExitPosition;
    mapExitPosition = undefined;
    return exit;
  }

  function zoom(factor) {
    zoomLevel = clamp(zoomLevel*factor,.63,2.15);
    camera.scale = scaleFor(views[view])*zoomLevel;
  }

  function toggleTime() {
    time = time === 'day' ? 'dusk' : 'day';
    return time;
  }

  function setStyle(styleId) {
    const style = Houses.STYLE_MAP[styleId];
    if (!style) return;
    const {w,d} = style.footprint;
    Object.assign(house,{styleId,width:w,depth:d,footprint:{w,d,width:w,depth:d}});
    house.drawing.frontLeftOffset = {x:-w/2,z:d/2};
    house.drawing.centerFromSource = {screenX:w/2+d*.31,screenY:-d*.17};
    house.approach.z = house.z+d/2+.7;
    if (between(player,house,radius)) {
      player.z = house.approach.z;
      destination = undefined;
    }
  }

  function inLake(p, pad=0) {
    return ((p.x-lake.cx)/(lake.rx+pad))**2 + ((p.z-lake.cz)/(lake.rz+pad))**2 < 1;
  }

  function fenceBlocks(p,{a,b}) {
    if (a.x === b.x) return Math.abs(p.x-a.x)<radius+.07 &&
      p.z>Math.min(a.z,b.z)-radius && p.z<Math.max(a.z,b.z)+radius;
    return Math.abs(p.z-a.z)<radius+.07 &&
      p.x>Math.min(a.x,b.x)-radius && p.x<Math.max(a.x,b.x)+radius;
  }

  function passable(p) {
    return p.x>land.minX && p.x<land.maxX && p.z>land.minZ && p.z<land.maxZ &&
      !inLake(p,radius) && !obstacles.some(obstacle => between(p,obstacle,radius)) &&
      !borders.some(border => fenceBlocks(p,border));
  }

  function nearestAction() {
    const sheep = animals.find(animal => distance(player,animal)<(compact?2.05:1.35));
    if (sheep) return {kind:'sheep',id:sheep.id,label:'摸摸'+sheep.name,sheep};
    const plot = garden.find(({bed}) => between(player,bed,1.05));
    if (plot) return {kind:'garden',id:plot.bed.id,label:'给菜地浇水',plot};
    if (distance(player,house.approach)<1.25) return {kind:'house',id:house.id,label:'看看房屋'};
    return null;
  }

  function interact() {
    const action = nearestAction();
    if (!action) return null;
    lastAction = elapsed;
    if (action.sheep) {
      petId = action.sheep.id;
      petUntil = elapsed+2.4;
      return action.sheep.name+'凑过来了';
    }
    if (action.plot) {
      action.plot.wateredAt = elapsed;
      return '浇好了一畦菜';
    }
    return '这里可以看看'+Houses.STYLE_MAP[house.styleId].name+'的外观';
  }

  function guideTo(kind) {
    const yardPath=locate(-.5,2.35);
    const penApproach={x:pen.gate.x+.58,z:pen.gate.z};
    const penCenter={x:pen.x,z:pen.z};
    const gardenApproach=locate(-4.35,3.65);
    const inPen=between(player,pen);
    waypoints=kind==='sheep' ? (inPen?[penCenter]:[yardPath,penApproach,penCenter]) :
      (inPen?[penApproach,{x:pen.gate.x-.65,z:pen.gate.z},yardPath,gardenApproach]:[yardPath,gardenApproach]);
    destination=waypoints.shift();
    following=true;
  }

  function drawGuide(kind) {
    const target=kind==='sheep'?{x:pen.gate.x-.65,z:pen.gate.z}:locate(-4.35,3.65);
    const [x,y]=screen(target);
    ctx.save();
    ctx.beginPath();ctx.ellipse(x,y,10,4,0,0,TAU);
    ctx.strokeStyle='#fff0ae';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
  }

  function moveTo(x,y) {
    waypoints=[];
    destination = pointAt(x,y);
    following = true;
  }

  function update(delta,movement) {
    let x = movement.x, z = movement.z;
    if (x || z) {
      waypoints=[];
      destination = undefined;
      following = true;
      // Convert a direction on the screen to the oblique ground plane.
      const south = z/.63;
      x += KX*south;
      z = south;
    } else if (destination) {
      x = destination.x-player.x;
      z = destination.z-player.z;
      if (Math.hypot(x,z)<.19) {
        destination = waypoints.shift();
        x = z = 0;
      }
    }
    walking = false;
    const previousX = player.x;
    const previousZ = player.z;
    const magnitude = Math.hypot(x,z);
    if (magnitude > 0) {
      facing = Math.abs(x-KX*z)>Math.abs(z)*.6 ? (x-KX*z>0?'e':'w') : (z>0?'s':'n');
      const step = Math.min(destination ? magnitude : Infinity,delta*5.15);
      const dx = x/magnitude*step, dz = z/magnitude*step;
      const next = {x:player.x+dx,z:player.z};
      if (dx && passable(next)) {player.x=next.x;walking=true;}
      next.x = player.x;
      next.z = player.z+dz;
      if (dz && passable(next)) {player.z=next.z;walking=true;}
      if (!walking && delta && destination && Math.hypot(x,z)>.19) {
        destination = undefined;
        waypoints=[];
      }
    }
    if (fromMapEntrance && previousX >= mapExitX && player.x < mapExitX) {
      const progress = (previousX-mapExitX)/(previousX-player.x);
      const crossingZ = previousZ+(player.z-previousZ)*progress;
      if (Math.abs(crossingZ-entrance.z) <= entrance.width/2) {
        mapExitPosition = {x:mapExitX,z:crossingZ};
        fromMapEntrance = false;
      }
    }
    if (following) {
      const amount = 1-Math.exp(-4.3*delta);
      camera.x += (player.x-camera.x)*amount;
      camera.z += (player.z-camera.z)*amount;
    }
    for (const sheep of publicSheep) {
      const t = elapsed*.29+sheep.phase;
      sheep.x= sheep.baseX+Math.sin(t)*1.4;
      sheep.z= sheep.baseZ+Math.cos(t)*1.25;
      sheep.flip= Math.cos(t)<0;
    }
    for (const sheep of animals) {
      const angle = sheep.angle+elapsed*(.37+sheep.index*.045);
      if (sheep.id===petId && elapsed<petUntil) continue;
      const x0 = pen.x+Math.cos(angle)*(1.4+sheep.index*.32);
      if (Math.abs(x0-sheep.x)>.005) sheep.flip = x0<sheep.x;
      const z0 = pen.z+Math.sin(angle)*2.31;
      const closeToFixture = obstacles.slice(-2).some(box => between({x:x0,z:z0},box,.5));
      if (!closeToFixture || elapsed<.15) {
        sheep.x=x0;
        sheep.z=z0;
      }
    }
  }

  function ellipse(point,rx,rz,color,elevation=0) {
    const p = screen(point,elevation);
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(p[0],p[1],rx*camera.scale,rz*camera.scale,0,0,TAU);
    ctx.fill();
  }

  function polygon(vertices, fill) {
    ctx.beginPath();
    for (const [index,vertex] of vertices.entries()) {
      const [x,y] = screen(vertex,vertex.y || 0);
      if (index===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function quad(box,y,color) {
    const x=box.x-box.width/2,z=box.z-box.depth/2;
    polygon([{x,z,y},{x:x+box.width,z,y},{x:x+box.width,z:z+box.depth,y},{x,z:z+box.depth,y}],color);
  }

  function line(points,color,size) {
    ctx.beginPath();
    for (const [index,p] of points.entries()) {
      const [x,y] = screen(p,p.y || 0);
      if (index===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=color;
    ctx.lineWidth=size*camera.scale;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.stroke();
  }

  function trail(points,width,color) {
    // Scale and skew the ground-plane strokes so the two map routes keep physical widths.
    const s = camera.scale;
    const [x,y] = screen(origin);
    ctx.save();
    ctx.transform(s,0,-s*KX,s*KY,x,y);
    ctx.beginPath();
    for (const [index,p] of points.entries()) {
      if (index===0) ctx.moveTo(p.x-origin.x,p.z-origin.z);
      else ctx.lineTo(p.x-origin.x,p.z-origin.z);
    }
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
    ctx.restore();
  }

  function drawLake() {
    const center={x:lake.cx,z:lake.cz};
    const shore = Array.from({length:72},(_,i) => {
      const a=i/72*TAU;
      return {x:center.x+lake.rx*Math.cos(a),z:center.z+lake.rz*Math.sin(a)};
    });
    trail([...shore,shore[0]],2.05,'#dbd7a4');
    const [,y] = screen(center);
    const water = ctx.createLinearGradient(0,y-18*camera.scale,0,y+16*camera.scale);
    water.addColorStop(0,'#9dbca3');
    water.addColorStop(.45,'#79ad9d');
    water.addColorStop(1,'#5a978a');
    polygon(shore,water);
    ctx.save();
    ctx.clip();
    for (let i=0;i<37;i++) {
      const x=lake.cx-69+(i*37)%138+Math.sin(elapsed*.38+i)*.36;
      const z=lake.cz-39+(i*13)%78;
      line([{x,z},{x:x+1.1+(i%4)*.54,z}],i%3?'#e4ead558':'#f9f2d569',.028);
    }
    ctx.restore();
  }

  function drawGround() {
    const ground = ctx.createLinearGradient(0,0,width*.64,height);
    ground.addColorStop(0,compact?'#839e67':'#829b65');
    ground.addColorStop(.48,compact?'#beca87':'#abbd79');
    ground.addColorStop(1,compact?'#8fa86e':'#9daf72');
    ctx.fillStyle=ground;
    ctx.fillRect(0,0,width,height);
    for (const p of light) ellipse(p,p.w/2,p.d*KY/2,'#dae29a24');
    for (const p of grass) {
      if (inLake(p)) continue;
      ellipse(p,p.size,p.size*.31,p.tint>.63?'#d0da9540':'#58774824');
    }
    drawLake();
    for (const path of routes) {
      trail(path.points,path.width+.26,'#8f8e5a70');
      trail(path.points,path.width,path.color);
      trail(path.points,path.width*.54,'#f4deae45');
    }
    ellipse(yard,7.1,1.08,'#cbb381');
    ellipse(yard,6.65,.91,'#ddc49a');
    for (const path of model.paths) trail(path.points,path.width,path.id==='home-entry-path'?'#e8cba0':'#e3c59c');
    quad(publicPen,.008,'#b8c68291');
    quad(pen,.009,'#c1cb8aaa');
    ellipse(pen.feedAnchor,1.7,.52,'#d3c18e7a');
    ellipse(pen.waterAnchor,1.15,.42,'#d3c18e62');
    for (const p of grass) {
      const [x,y]=screen(p);
      if (x<-20 || x>width+20 || y<-20 || y>height+20 || inLake(p) || p.tint<.67) continue;
      ctx.strokeStyle='#6387486b';
      ctx.lineWidth=Math.max(1,camera.scale*.021);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+p.size*2,y-p.size*7,x+p.size*5,y-p.size*7);
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x-p.size*2,y-p.size*5,x-p.size*5,y-p.size*6);
      ctx.stroke();
      if (p.tint>.91) {
        ellipse(p,.045,.038,'#fcdb9c',.22);
        ellipse({x:p.x+.13,z:p.z},.041,.036,'#fff1d4',.14);
      }
    }
  }

  function drawHouse() {
    const [x,y] = screen({x:house.x-house.width/2,z:house.z+house.depth/2});
    Houses.drawHouse(ctx,{x,y,s:camera.scale,styleId:house.styleId,tier:house.tier,seed:house.seed});
  }

  function drawFlora(p,species,seed,scale=1) {
    const [x,y] = screen(p);
    if (x < -300 || x > width+300 || y < -90 || y > height+400) return;
    Flora.drawFlora(ctx,species,{x,y,s:camera.scale*scale,seed,t:elapsed,wind:.38});
  }

  function drawBed({bed,species,wateredAt}) {
    const x=bed.x-bed.width/2,z=bed.z+bed.depth/2;
    const h=.17;
    polygon([{x,z},{x:x+bed.width,z},{x:x+bed.width,z,y:h},{x,z,y:h}],'#916549');
    polygon([{x,z},{x,z:z-bed.depth},{x,z:z-bed.depth,y:h},{x,z,y:h}],'#a37955');
    quad(bed,h,'#bc9566');
    const moist = elapsed-wateredAt<15;
    quad({...bed,width:bed.width-.21,depth:bed.depth-.22},h+.012,moist?'#755b44':'#9a7250');
    for (let i=0;i<2;i++) {
      const rowZ=bed.z+(i-.5)*.55;
      line([{x:x+.24,z:rowZ,y:h+.015},{x:x+bed.width-.24,z:rowZ,y:h+.015}],'#c09b735f',.06);
      for (let j=0;j<5;j++) {
        const plot={x:x+.37+j*.49,z:rowZ};
        const [px,py]=screen(plot,h);
        Flora.drawFlora(ctx,species,{x:px,y:py,s:camera.scale*(species==='rice'?.38:.28),seed:bed.id+i+j,t:elapsed,wind:.52});
      }
    }
    if (elapsed-wateredAt<.65) {
      for (let i=0;i<7;i++) {
        const phase=(elapsed-wateredAt)*1.6;
        ellipse({x:x+.28+i*.32,z:bed.z+Math.sin(i)*.4},.047,.06,'#d8ede0',.72*(1-phase)+.15);
      }
    }
  }

  function drawRail({a,b,end}) {
    for (const y of [.32,.63]) {
      line([{...a,y},{...b,y}],'#976b4b',.098);
      line([{...a,y:y+.027},{...b,y:y+.027}],'#d0a579',.041);
    }
    for (const p of end?[a,b]:[a]) {
      ellipse(p,.095,.046,'#5a5a394d');
      line([p,{...p,y:.82}],'#886247',.105);
      line([{...p,x:p.x-.022,y:.22},{...p,x:p.x-.022,y:.79}],'#d0a579',.031);
    }
  }

  function drawTrough(position,water) {
    const w=water?1.1:1.6,d=.53,h=.28;
    const x=position.x-w/2,z=position.z+d/2;
    ellipse(position,w*.58,.19,'#665e3b3b');
    polygon([{x,z},{x:x+w,z},{x:x+w,z,y:h},{x,z,y:h}],'#986e4d');
    quad({...position,width:w,depth:d},h,'#cfaa79');
    quad({...position,width:w-.17,depth:d-.15},h+.014,water?'#78a99a':'#c7ac63');
    if (water) line([{x:x+.21,z:position.z,y:h+.02},{x:x+w-.21,z:position.z,y:h+.02}],'#cedeae',.022);
  }

  function drawSheep(animal) {
    const [x,y] = screen(animal);
    ellipse(animal,.55,.18,'#4f5a3445');
    const sprite=sheepSprites.get({color:animal.color,hat:animal.hat,flip:animal.flip,variant:animal.index});
    const size=camera.scale*1.73;
    const bob=Math.abs(Math.sin(elapsed*6.2+animal.index))*camera.scale*.045;
    ctx.drawImage(sprite,x-size*.56,y-size*.982-bob,size,size);
    if (animal.id === petId && elapsed<petUntil) {
      const fade=clamp((petUntil-elapsed)*1.7,0,1);
      ctx.save();
      ctx.globalAlpha=fade;
      ctx.font='bold '+Math.max(14,camera.scale*.43)+'px sans-serif';
      ctx.textAlign='center';
      ctx.fillStyle='#f3b8a0';
      ctx.fillText('♥',x,y-size*(1.01+.15*(1-fade)));
      ctx.restore();
    }
  }

  function drawPlayer() {
    const [x,y] = screen(player);
    ellipse(player,.4,.13,'#414b304d');
    Avatar.drawAvatar(ctx,avatar,{x,y,s:adultHeight*camera.scale,dir:facing,
      pose:walking?'walk':elapsed-lastAction<.75?'carry':'idle',frame:Math.floor(elapsed*10)%4});
  }

  function draw(timestamp,movement={x:0,z:0}) {
    const delta=last ? Math.min(.055,(timestamp-last)/1000) : 0;
    last=timestamp;
    elapsed+=delta;
    update(delta,movement);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    drawGround();
    const objects=[
      {z:house.z+house.depth/2-.08,paint:drawHouse},
      ...foliage.map(p=>({z:p.z,paint:()=>drawFlora(p,p.speciesId,p.seed)})),
      ...garden.map(plot=>({z:plot.bed.z+plot.bed.depth/2,paint:()=>drawBed(plot)})),
      ...rails.map(rail=>({z:(rail.a.z+rail.b.z)/2,paint:()=>drawRail(rail)})),
      {z:pen.feedAnchor.z,paint:()=>drawTrough(pen.feedAnchor,false)},
      {z:pen.waterAnchor.z,paint:()=>drawTrough(pen.waterAnchor,true)},
      ...[...animals,...publicSheep].map(sheep=>({z:sheep.z,paint:()=>drawSheep(sheep)})),
      {z:player.z,paint:drawPlayer},
    ];
    for (const item of objects.sort((a,b)=>a.z-b.z)) item.paint();
    if (destination) {
      ellipse(destination,.25,.09,'#fbf6d9b3');
    }
    const wash=ctx.createLinearGradient(0,0,width,height);
    wash.addColorStop(0,time==='dusk'?'#a352444f':'#fff1bb29');
    wash.addColorStop(.52,time==='dusk'?'#a9624d24':'#fff0c410');
    wash.addColorStop(1,time==='dusk'?'#4b486959':'#44644921');
    ctx.fillStyle=wash;
    ctx.fillRect(0,0,width,height);
  }

  function drawMap(minimap) {
    const g=minimap.getContext('2d'),w=minimap.width,h=minimap.height;
    const x0=origin.x-63,z0=origin.z-21;
    const sx=x=>w*(x-x0)/91,sz=z=>h*(z-z0)/61;
    g.fillStyle='#c7d1ab';
    g.fillRect(0,0,w,h);
    g.fillStyle='#9abdb3';
    g.beginPath();
    g.ellipse(sx(lake.cx),sz(lake.cz),lake.rx*w/91,lake.rz*h/61,0,0,TAU);
    g.fill();
    for (const route of routes.slice(0,3)) {
      g.beginPath();
      for (const [index,p] of route.points.entries()) {
        if (index===0) g.moveTo(sx(p.x),sz(p.z));
        else g.lineTo(sx(p.x),sz(p.z));
      }
      g.strokeStyle='#f5e6bd';g.lineWidth=route.width*h/61;
      g.stroke();
    }
    g.fillStyle='#99ad73';
    g.fillRect(sx(pasture.bounds.minX),sz(pasture.bounds.minZ),publicPen.width*w/91,publicPen.depth*h/61);
    g.fillStyle='#f4e5bf';
    g.fillRect(sx(model.bounds.minX),sz(model.bounds.minZ),
      (model.bounds.maxX-model.bounds.minX)*w/91,(model.bounds.maxZ-model.bounds.minZ)*h/61);
    g.fillStyle='#875a45';
    g.fillRect(sx(house.x-house.width/2),sz(house.z-house.depth/2),house.width*w/91,house.depth*h/61);
    g.font=Math.max(w*.058,9)+'px sans-serif';
    g.fillStyle='#314733';
    g.textAlign='center';
    g.fillText('绵绵牧场',sx(pasture.center.x),sz(pasture.center.z)+4);
    g.fillText('小院',sx(origin.x)+7,sz(origin.z)+10);
    g.strokeStyle='#fffcf0';
    g.fillStyle='#b94847';
    g.lineWidth=1.6;
    g.beginPath();g.arc(sx(player.x),sz(player.z),3.5,0,TAU);g.fill();g.stroke();
  }

  function snapshot() {
    return {
      player:{...player},camera:{...camera},view,time,
      model:{origin:{...origin},house:{...house},beds:beds.map(bed=>({...bed}))},
      animals:animals.map(animal=>({...animal})),
      wateredBeds:garden.filter(plot=>elapsed-plot.wateredAt<15).map(plot=>plot.bed.id),
      petting:elapsed<petUntil ? petId : null,
    };
  }

  return {resize,draw,drawMap,focus,zoom,pan,toggleTime,setStyle,moveTo,interact,snapshot,
    enterFromMap,takeMapExit,guideTo,drawGuide,
    getInteraction(){const hit=nearestAction();return hit?{id:hit.id,kind:hit.kind,label:hit.label}:null;},
    dispose:()=>sheepSprites.dispose(),
    actionLabel:()=>nearestAction()?.label ?? null};
}


