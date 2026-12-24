import Flora from '../vendor/content-flora.cjs';
import {createSheepSpriteFactory} from '../sheep-sprites.js';
import {createHomeEnvironmentModel} from '../../ruili-home/layout.js';
import {getRoadWidth, pathDistance, pointInPolygon} from './assembly-data.js';

const TAU = Math.PI * 2;
const SPRITE_SCALE = 58;
const MEADOW = ['mango','banana','bamboo','areca','banyan','jackfruit'];
const WOODLAND = ['teak','banyan','rubber','mango','bamboo','areca'];
const WATER_EDGE = ['rice','fern','banana','bamboo'];
const ROAD_EDGE = ['bougain','fern','tea','banana'];
const FLOWER_PALETTE = [
  ['#fff5d8','#dba356'], ['#f9c5bb','#d99461'], ['#ebc5d8','#d3a053'],
  ['#f5d58c','#c17d4a'], ['#faf1c5','#d2a050'],
];
const SHEEP = [
  {name:'铃铃',dx:-4.8,dz:-3.4,color:2,hat:'bell',phase:2},
  {name:'洋洋',dx:-8.7,dz:3.5,color:0,hat:'none',phase:.4},
  {name:'团团',dx:-11,dz:-6.8,color:1,hat:'none',phase:4},
];

function randomAt(x,z,salt=0){
  let k = Math.imul(x,374761393) ^ Math.imul(z,668265263) ^ Math.imul(salt,1013904223);
  k = Math.imul(k ^ k >>> 13,1274126177);
  return ((k ^ k >>> 16) >>> 0) / 2**32;
}

function containsRect(x,z,box,margin=0) {
  return x > box.minX-margin && x < box.maxX+margin &&
    z > box.minZ-margin && z < box.maxZ+margin;
}

function houseContains(x,z,house,margin) {
  const angle = house.ry || 0;
  const dx = x-house.x,dz = z-house.z;
  const lx = dx*Math.cos(angle)-dz*Math.sin(angle);
  const lz = dx*Math.sin(angle)+dz*Math.cos(angle);
  return Math.abs(lx)<(house.width||5)/2+margin && Math.abs(lz)<(house.depth||4)/2+margin;
}

// Canvas paint from the same rooted coordinate as the delivered Flora module.
function drawTreeBranchwork(ctx,flora,variant) {
  const height=flora.h*.92;
  const spread=flora.w;
  const midX=(randomAt(variant,2,14)-.5)*spread*.12;
  ctx.lineCap='round';
  ctx.strokeStyle='#66513b';
  ctx.lineWidth=spread*.056;
  ctx.beginPath();
  ctx.moveTo(0,-height*.42);
  ctx.quadraticCurveTo(midX,-height*.56,midX,-height*.80);
  ctx.stroke();
  ctx.lineWidth=spread*.033;
  for(const side of [-1,1]){
    ctx.beginPath();
    ctx.moveTo(midX*.85,-height*.52);
    ctx.quadraticCurveTo(midX+side*spread*.09,-height*.57,midX+side*spread*.21,-height*.69);
    ctx.stroke();
  }
}

function drawLeafLight(ctx,flora,variant) {
  const height=flora.h;
  const isBanyan=flora.kind==='banyan';
  const top=isBanyan?.78:.83;
  const light=['#b2bd78','#b9c77c','#92b064','#c3bc77'][variant];
  ctx.globalCompositeOperation='source-atop';
  ctx.globalAlpha=.23;
  for(let i=0;i<7;i++){
    const x=(randomAt(i,variant,10)-.5)*flora.w*.68;
    const y=-height*(top-.09*randomAt(i,variant,11));
    const size=flora.w*(.028+.017*randomAt(i,variant,12));
    ctx.fillStyle=light;
    ctx.beginPath();
    ctx.ellipse(x,y,size,size*.59,-.42+randomAt(i,variant,12)*.68,0,TAU);
    ctx.fill();
  }
  ctx.globalAlpha=1;
}

function drawFlowerClump(ctx,variant) {
  const blossoms = [[-.5,-.38,.094],[-.28,-.56,.12],[-.066,-.41,.083],
    [.20,-.64,.12],[.47,-.43,.088],[.57,-.25,.071]];
  ctx.lineCap='round';
  for (let index=0;index<blossoms.length;index++){
    const [x,baseY,size] = blossoms[index];
    const y = baseY-(randomAt(index,variant,10)-.5)*.14;
    ctx.strokeStyle=index%2?'#879451':'#6d884e';
    ctx.lineWidth=.025;
    ctx.beginPath();
    ctx.moveTo(x*.69,.015);
    ctx.quadraticCurveTo(x+.045,y*.42,x,y);
    ctx.stroke();
    ctx.fillStyle=index%2?'#9ca05d':'#718e54';
    ctx.beginPath();
    ctx.ellipse(x*.76-.043,y*.48,.11,.027,-.68,0,TAU);
    ctx.fill();
    const [petal,center] = FLOWER_PALETTE[(variant+index%3)%FLOWER_PALETTE.length];
    ctx.fillStyle=petal;
    ctx.beginPath();
    for (let j=0;j<5;j++) {
      const angle=j*TAU/5;
      const px=x+Math.cos(angle)*size*.55, py=y+Math.sin(angle)*size*.49;
      ctx.moveTo(px+size*.52,py);
      ctx.ellipse(px,py,size*.52,size*.44,angle,0,TAU);
    }
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle=center;
    ctx.arc(x,y,size*.31,0,TAU);
    ctx.fill();
  }
}

function drawCarrot(ctx,variant,mature) {
  if (mature) {
    ctx.fillStyle='#d59058';
    ctx.beginPath();
    ctx.ellipse(0,-.018,.17,.15,0,0,TAU);
    ctx.fill();
  }
  for (let i=-1;i<=1;i++) {
    const reach=.24+.17*randomAt(i,variant,26);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(i*.29,-reach*.79,i*.25,-reach);
    ctx.strokeStyle=i===0?'#7d9d50':'#5c8749';
    ctx.lineWidth=i===0?.064:.051;
    ctx.lineCap='round';
    ctx.stroke();
  }
}

function drawGrassClump(ctx,variant) {
  for(let i=0;i<6;i++){
    const x = (i-2.4)*.151;
    const y = -.19-randomAt(i,variant,21)*.28;
    ctx.beginPath();
    ctx.moveTo(x*.46,.015);
    ctx.quadraticCurveTo(x*.67,y*.63,x,y);
    ctx.quadraticCurveTo(x*.91,y*.27,x*.55,.013);
    ctx.closePath();
    ctx.fillStyle=['#779456','#96aa67','#a5b576'][i%3];
    ctx.fill();
  }
}

export function createCozyPlanting({map,createCanvas}) {
  const plantSprites = new Map();
  const sheepSprites = createSheepSpriteFactory(createCanvas);
  const knownYard = createHomeEnvironmentModel();
  const pasture = map.elements?.find(element=>element.id==='mianmian-pasture');
  const protectedAreas = (map.elements||[]).flatMap(element=>{
    const area = element.bounds || element.precinct?.bounds;
    return area ? [area] : [];
  });
  const lakes = map.waterBodies || [];
  const rivers = map.rivers || [];
  const roads = map.roads || [];
  const shorePath = map.elements?.find(element=>element.id==='lakeshore-path')?.points;
  const wooded = (map.terrainZones||[]).filter(zone=>zone.points && /山地|丘陵|林地/.test(zone.type));
  let plants = [];
  let plantedCrops = [];
  let sheepVisible = false;

  function spriteFor(species,variant) {
    const key=species+'|'+variant;
    if(plantSprites.has(key))return plantSprites.get(key);
    const flora=Flora.MAP[species];
    const w=flora ? Math.max(flora.w*1.4,flora.h*1.25)+.48 : 1.67;
    const h=flora ? flora.h*1.34+.54 : 1.05;
    const sprite=createCanvas();
    sprite.width=Math.ceil(w*SPRITE_SCALE);
    sprite.height=Math.ceil(h*SPRITE_SCALE);
    const ctx=sprite.getContext('2d');
    const origin=1-.39*SPRITE_SCALE/sprite.height;
    if (flora) {
      const x=sprite.width/2,y=origin*sprite.height;
      const branches=flora.kind==='canopy'||flora.kind==='rowTree';
      if(branches){
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(SPRITE_SCALE,SPRITE_SCALE);
        drawTreeBranchwork(ctx,flora,variant);
        ctx.restore();
      }
      Flora.drawFlora(ctx,flora,{x,y,s:SPRITE_SCALE,seed:'ruili'+variant});
      if(branches||flora.kind==='banyan'){
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(SPRITE_SCALE,SPRITE_SCALE);
        drawLeafLight(ctx,flora,variant);
        ctx.restore();
      }
    } else {
      ctx.translate(sprite.width/2,origin*sprite.height);
      ctx.scale(SPRITE_SCALE,SPRITE_SCALE);
      if(species==='flowers')drawFlowerClump(ctx,variant);
      else if(species==='carrot-leaves'||species==='carrot-ripe')drawCarrot(ctx,variant,species==='carrot-ripe');
      else drawGrassClump(ctx,variant);
    }
    const result={canvas:sprite, anchorX:.5, anchorY:origin, height:sprite.height/SPRITE_SCALE};
    plantSprites.set(key,result);
    return result;
  }

  function rebuild({center,houses=[],home,extraPath,landmarkFootprint}) {
    const allowed = map.bounds;
    const near = (x,z) => Math.abs(center.x-x) < 149 && Math.abs(center.z-z) < 149;
    const forest = (x,z) => wooded.some(area=>pointInPolygon(x,z,area.points));
    const occupiedHouses = houses.filter(house=>near(house.x,house.z));
    if (landmarkFootprint) occupiedHouses.push(landmarkFootprint);
    const onWater = (x,z,pad) =>
      lakes.some(w=>((x-w.cx)/(w.rx+pad))**2+((z-w.cz)/(w.rz+pad))**2<1)
      || rivers.some(r=>pathDistance(x,z,r.points)<r.width/2+pad);
    const distanceToRoad = (x,z) => {
      let min=extraPath ? pathDistance(x,z,extraPath)-.88 : Infinity;
      if (shorePath) min=Math.min(min,pathDistance(x,z,shorePath)-.72);
      for(const road of roads)min=Math.min(min,pathDistance(x,z,road.points)-getRoadWidth(road)/2);
      return min;
    };
    const occupied = (x,z,pad) =>
      occupiedHouses.some(h=>houseContains(x,z,h,pad))
      || protectedAreas.some(area=>containsRect(x,z,area,pad))
      || (home && Math.abs(x-home.x)<8+pad && Math.abs(z-home.z)<8+pad);
    const next = [];
    const plant = (x,z,species,scale,variant,y=0) => {
      const sp=spriteFor(species,variant%4);
      next.push({x,y,z,canvas:sp.canvas,anchorX:sp.anchorX,anchorY:sp.anchorY,
        height:sp.height*scale,kind:'flora'});
    };

    // Several plants grow around each sampled position, with open fields between groups.
    const step=10;
    for(let gx=Math.floor((center.x-140)/step);gx<=Math.floor((center.x+140)/step);gx++){
      for(let gz=Math.floor((center.z-140)/step);gz<=Math.floor((center.z+140)/step);gz++){
        const x=(gx+.12+.77*randomAt(gx,gz,3))*step;
        const z=(gz+.11+.78*randomAt(gx,gz,4))*step;
        if(!containsRect(x,z,allowed)||occupied(x,z,.55)||onWater(x,z,.52))continue;
        const roadside=distanceToRoad(x,z);
        if(roadside<1)continue;
        const r=randomAt(gx,gz,5);
        const variant=Math.floor(randomAt(gx,gz,6)*4);
        const forested=forest(x,z);
        const grassland=Math.sin(x*.012+z*.019)+Math.cos(x*.038-z*.018);
        if(roadside>5 && r<(forested?.73:.5+grassland*.14)){
          const list=forested?WOODLAND:MEADOW;
          const species=list[Math.floor(randomAt(gx,gz,7)*list.length)];
          const scale=.72+randomAt(gx,gz,8)*.50;
          if(occupied(x,z,1)||onWater(x,z,1.3))continue;
          plant(x,z,species,scale,variant);
          const offset=1.15+randomAt(gx,gz,18)*1.5;
          const companionX=x-offset,companionZ=z+offset*.32;
          if(!occupied(companionX,companionZ,.55) && !onWater(companionX,companionZ,.5)
              && distanceToRoad(companionX,companionZ)>.8){
            plant(companionX,companionZ,r>.28?'fern':'bamboo',r>.28?1.18:.62,variant);
          }
        }else if (r<.79){
          const species=roadside<6?ROAD_EDGE[Math.floor(randomAt(gx,gz,9)*ROAD_EDGE.length)]
            : r>.59?'flowers':'grass';
          plant(x,z,species,.60+randomAt(gx,gz,11)*.64,variant);
        }
      }
    }

    // Dot the verge with varied smaller clusters rather than growing into the road.
    const flowerGrid=5.5;
    for(let gx=Math.floor((center.x-81)/flowerGrid);gx<=Math.floor((center.x+81)/flowerGrid);gx++){
      for(let gz=Math.floor((center.z-81)/flowerGrid);gz<=Math.floor((center.z+81)/flowerGrid);gz++){
        const r=randomAt(gx,gz,12);
        const x=(gx+.1+randomAt(gx,gz,13)*.8)*flowerGrid,z=(gz+.1+randomAt(gx,gz,14)*.8)*flowerGrid;
        if(r>.49||!containsRect(x,z,allowed)||occupied(x,z,.34)||onWater(x,z,.33))continue;
        const roadside=distanceToRoad(x,z);
        if(roadside<.7 || roadside>14&&r>.27)continue;
        plant(x,z,r>.19||roadside<3.4?'flowers':'grass',.62+randomAt(gx,gz,15)*.6,Math.floor(r*8));
      }
    }

    // Ground flora beside the house front and beside the lane to 绵绵牧场.
    for(const house of occupiedHouses){
      const angle=house.ry||0;
      const r=randomAt(Math.round(house.x),Math.round(house.z),16);
      for(const sign of r<.47?[-1,1]:[r<.74?-1:1]){
        const lx=house.width*.40*sign,lz=house.depth/2+.37;
        const x=house.x+Math.cos(angle)*lx+Math.sin(angle)*lz;
        const z=house.z-Math.sin(angle)*lx+Math.cos(angle)*lz;
        if(distanceToRoad(x,z)<.19||onWater(x,z,.2)||occupiedHouses.some(other=>other!==house&&houseContains(x,z,other,.15)))continue;
        plant(x,z,r<.24?'bougain':'flowers',r<.24?.47:.74,Math.floor(r*12));
      }
    }
    for(const p of knownYard.flora){
      if (near(p.x,p.z)&&(!home?.hut||Math.hypot(home.x-knownYard.origin.x,home.z-knownYard.origin.z)>9)) {
        plant(p.x,p.z,p.speciesId,1,0);
      }
    }
    plantedCrops=[];
    if(home?.field && near(home.x,home.z) && home.crop){
      for(let bed=0;bed<4;bed++) {
        for(let sprout=0;sprout<3;sprout++){
          // Same rows as the renderer's existing four raised plots.
          const x=home.x-4.5+(bed%2)*3.2+(sprout-1)*.68;
          const z=home.z+2.6+Math.floor(bed/2)*1.6;
          plantedCrops.push({x,z,variant:(bed+sprout)%4,plantedAt:home.plantedAt,readyAt:home.readyAt});
        }
      }
    }

    // Grow the land vegetation outside the waterline, using lotus only in the shallows.
    for (const lake of lakes) {
      if(Math.abs(lake.cx-center.x)>lake.rx+148 || Math.abs(lake.cz-center.z)>lake.rz+148)continue;
      const samples=Math.ceil(TAU*Math.sqrt((lake.rx**2+lake.rz**2)/2)/4.45);
      for (let i=0;i<samples;i++){
        const angle=(i+randomAt(i,1,25)*.75)*TAU/samples;
        const t=1.025+randomAt(i,2,26)*.085;
        const x=lake.cx+Math.cos(angle)*lake.rx*t;
        const z=lake.cz+Math.sin(angle)*lake.rz*t;
        if(near(x,z)&&!occupied(x,z,.4)&&distanceToRoad(x,z)>.55) {
          const type=WATER_EDGE[i%WATER_EDGE.length];
          plant(x,z,type,type==='bamboo'?.72:.88,i%4);
          if(i%5!==3){
            const wetX=lake.cx+Math.cos(angle)*lake.rx*.941;
            const wetZ=lake.cz+Math.sin(angle)*lake.rz*.941;
            plant(wetX,wetZ,'lotus',.82+randomAt(i,3,28)*.52,i%4,.068);
          }
        }
      }
    }

    // More palms and low flowers around the public pasture gate without blocking it.
    if(pasture?.gate && near(pasture.gate.x,pasture.gate.z)){
      const {x,z}=pasture.gate;
      for(const [dx,dz,species,scale] of [
        [-.2,-3,'bougain',.73],[-.1,3.1,'bougain',.65],[-.8,-8,'banana',.9],
        [-.7,9,'fern',1.2],[-3,-11,'mango',1],[-6,13,'fern',.94],
      ]){
        plant(x+dx,z+dz,species,scale,(Math.abs(Math.round(dz))+1)%4);
      }
    }

    plants=next;
    sheepVisible=!!pasture?.gate && near(pasture.gate.x,pasture.gate.z);
  }

  function billboards(elapsed=0) {
    const output=[...plants];
    const now=Date.now();
    for(const crop of plantedCrops) {
      const ripe=now>=crop.readyAt;
      const sp=spriteFor(ripe?'carrot-ripe':'carrot-leaves',crop.variant);
      const growth=Math.max(0,Math.min(1,(now-crop.plantedAt)/(crop.readyAt-crop.plantedAt||1)));
      output.push({...sp,x:crop.x,y:.37,z:crop.z,height:sp.height*(.45+growth*.40),kind:'garden-crop'});
    }
    if(!sheepVisible)return output;
    const {x,z}=pasture.gate;
    return output.concat(SHEEP.map((sheep,index)=>{
      const t=elapsed*.29+sheep.phase;
      return {kind:'pasture-sheep',id:'pasture-sheep-'+index,
        x:x+sheep.dx+Math.sin(t)*1.4,z:z+sheep.dz+Math.cos(t)*1.25,
        canvas:sheepSprites.get({color:sheep.color,hat:sheep.hat,flip:Math.cos(t)<0,variant:index}),
        height:1.73,anchorY:.983};
    }));
  }

  function dispose() {
    plants=[];
    plantedCrops=[];
    sheepVisible=false;
    for(const {canvas} of plantSprites.values())canvas.width=canvas.height=0;
    plantSprites.clear();
    sheepSprites.dispose();
  }

  return {rebuild,billboards,dispose};
}

