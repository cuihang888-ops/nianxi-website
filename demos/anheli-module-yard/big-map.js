// The first large-map sample keeps the established yard/lake/street core in
// place and grows a walkable Ruili basin around it.  This module is pure data
// and terrain logic so the same rules can be tested without WebGL and reused
// by the browser and WeChat builds.

export const BIG_MAP_BOUNDS = Object.freeze({minX:-120,maxX:120,minZ:-90,maxZ:90});
export const CORE_BOUNDS = Object.freeze({minX:-34.5,maxX:56,minZ:-34,maxZ:24});
export const BIG_MAP_CHUNK_SIZE = 30;

export const explorationPoints = Object.freeze([
  Object.freeze({id:'river-lookout',name:'瑞丽江观景台',x:18,z:58,action:'远眺瑞丽江',
    message:'瑞丽江沿着坝子南边缓缓流过，对岸就是姐告方向。站一会儿，心也慢下来。'}),
  Object.freeze({id:'jade-bank',name:'瑞丽江玉石滩',x:-28,z:58,action:'捡一颗玉石',
    message:'你在江边浅滩捡到一颗温润的小玉石，放进口袋，留作今天的纪念。'}),
  Object.freeze({id:'yizhai',name:'一寨两国',x:-74,z:28,action:'看看寨门',
    message:'寨子安安静静，竹楼和田地连在一起。边境在这里不是一条线，是日常的生活。'}),
  Object.freeze({id:'nongdao',name:'弄岛',x:-92,z:34,action:'逛逛弄岛',
    message:'沿瑞丽大道向西走到弄岛，风里有稻田和竹林的味道。'}),
  Object.freeze({id:'jiegao',name:'姐告古渡',x:34,z:82,action:'江边坐一会儿',
    message:'过了瑞丽江就是姐告。江水不急，渡口边的时间好像也慢一些。'}),
  Object.freeze({id:'bamboo',name:'户育竹林',x:-72,z:52,action:'听一会儿竹声',
    message:'户育的竹林沙沙作响，偶尔有一滴露水落下来。'}),
  Object.freeze({id:'rice-village',name:'勐卯坝稻田基址',x:8,z:52,action:'看看这片空地',
    message:'勐卯坝水田平整、离路不远。以后有人安家，村子就会从这里慢慢长出来。'}),
  Object.freeze({id:'pagoda',name:'姐勒金塔',x:64,z:-33,action:'合掌祈愿',
    message:'你在姐勒金塔前合掌，许了一个不急着实现的小愿望。'}),
  Object.freeze({id:'east-lookout',name:'勐秀观景台',x:76,z:-18,action:'远眺瑞丽坝',
    message:'从勐秀高处看下去，弄莫湖、瑞丽大道、稻田和瑞丽江都在同一片光里。'}),
  Object.freeze({id:'banyan',name:'独树成林',x:82,z:24,action:'树下静坐',
    message:'一棵树长成一片林。风从气根之间穿过，像许多人轻轻说话。'}),
  Object.freeze({id:'waterfall',name:'莫里瀑布',x:95,z:-52,action:'瀑布边静坐',
    message:'莫里的水声把杂念冲得很远。你坐了一会儿，只听见自己的呼吸。'}),
  Object.freeze({id:'wanding',name:'畹町集市空地',x:106,z:52,action:'逛逛畹町',
    message:'沿瑞丽大道向东走到畹町。空地边有老树，等邻居多起来，这里适合摆一个小集市。'}),
]);

export const villageSites = Object.freeze([
  Object.freeze({id:'mengmao-rice-site',name:'勐卯坝村落基址',x:8,z:52,radius:13,height:.72}),
  Object.freeze({id:'wanding-site',name:'畹町村落基址',x:106,z:50,radius:13,height:.9}),
  Object.freeze({id:'nongdao-site',name:'弄岛村落基址',x:-97,z:44,radius:11,height:1.0}),
  Object.freeze({id:'jiegao-site',name:'姐告村落基址',x:34,z:84,radius:10,height:.82}),
  Object.freeze({id:'mengxiu-site',name:'勐秀山脚村落基址',x:72,z:42,radius:10,height:1.25}),
]);

// Three readable walking corridors.  They are not rails: the whole basin is
// walkable, but paths give a new player a gentle way to discover it.
export const bigMapRoutes = Object.freeze([
  // 瑞丽大道向西：喊沙、一寨两国、大等喊、弄岛。
  Object.freeze([[-23,10],[-42,16],[-58,22],[-74,28],[-84,32],[-92,34],[-97,44]]),
  // 户育竹林与瑞丽江北岸。
  Object.freeze([[-58,22],[-66,38],[-72,52],[-48,58],[-28,58],[8,52],[18,58]]),
  // 南下勐卯坝，过瑞丽江到姐告。
  Object.freeze([[-1,12.5],[0,32],[8,52],[18,58],[30,64],[34,72],[34,82]]),
  // 瑞丽大道向东，经独树成林到畹町。
  Object.freeze([[56,13],[68,16],[82,24],[94,34],[104,44],[106,52]]),
  // 东线地标：姐勒金塔、勐秀、莫里瀑布。
  Object.freeze([[56,13],[62,-12],[64,-33],[76,-18],[88,-38],[95,-52]]),
  // 勐卯坝向东串起勐秀山脚与畹町，跨南宛河。
  Object.freeze([[8,52],[34,56],[58,54],[72,42],[88,44],[104,44],[106,52]]),
]);

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const smoothstep=(value,min,max)=>{
  const t=clamp((value-min)/(max-min),0,1);
  return t*t*(3-2*t);
};
const lerp=(a,b,t)=>a+(b-a)*t;
const hill=(x,z,cx,cz,rx,rz)=>Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));

export function riverCenterZ(x){
  // 瑞丽江沿瑞丽坝南界自西向东流。
  return 68+3.2*Math.sin(x*.028)+1.4*Math.sin(x*.011+1.2);
}
export function nanwanCenterX(z){
  // 南宛河从北边下来，绕过勐卯坝东侧汇入瑞丽江。
  return 94+4.0*Math.sin(z*.032)+1.4*Math.sin(z*.013);
}
export function riverDistance(x,z){
  const main=Math.abs(z-riverCenterZ(x));
  const tributary=z<72?Math.abs(x-nanwanCenterX(z)):Infinity;
  return Math.min(main,tributary);
}
export function onBridge(x,z){
  const jiegaoBridge=Math.abs(x-34)<=2.15&&z>=58&&z<=84;
  const nanwanBridge=Math.abs(z-34)<=2.0&&x>=84&&x<=106;
  const southNanwanBridge=Math.abs(z-44)<=2.0&&x>=84&&x<=106;
  const moliBridge=Math.abs(z+38)<=2.0&&x>=82&&x<=104;
  return jiegaoBridge||nanwanBridge||southNanwanBridge||moliBridge;
}

function segmentDistance(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const length2=dx*dx+dz*dz;
  const t=length2?clamp(((x-a[0])*dx+(z-a[1])*dz)/length2,0,1):0;
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function bigMapPathDistance(x,z){
  let best=Infinity;
  for(const route of bigMapRoutes){
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i];
      const dx=Math.max(Math.min(a[0],b[0])-x,0,x-Math.max(a[0],b[0]));
      const dz=Math.max(Math.min(a[1],b[1])-z,0,z-Math.max(a[1],b[1]));
      if(Math.hypot(dx,dz)>=best)continue;
      best=Math.min(best,segmentDistance(x,z,a,b));
      if(best<.01)return best;
    }
  }
  return best;
}

function rawOuterHeight(x,z){
  let height=.55+.38*Math.sin(x*.045+z*.021)+.30*Math.cos(z*.052-x*.017)
    +1.15*hill(x,z,-52,-58,34,28)+1.0*hill(x,z,28,-62,42,30)
    +1.25*hill(x,z,-48,66,38,26)+.9*hill(x,z,38,42,34,30);
  // Layered basin rim.  The playable edge rises into misty hills instead of
  // ending at a visible rectangular wall.
  const rim=Math.max(Math.abs(x)/120,Math.abs(z)/90);
  height+=10.5*smoothstep(rim,.72,1.02)**2;
  height+=5.2*hill(x,z,104,-72,30,34)+4.6*hill(x,z,-108,-76,28,30)
    +3.8*hill(x,z,106,72,34,28)+3.4*hill(x,z,-108,76,30,28);
  // Named high places.
  height+=4.2*hill(x,z,76,-18,17,15);         // 勐秀 lookout
  height+=7.5*hill(x,z,108,-58,18,17);        // 莫里 waterfall cliff
  height+=2.7*hill(x,z,68,-38,15,14);         // 姐勒金塔 hill
  height+=1.5*hill(x,z,88,18,16,15);          // 独树成林 rise
  return height;
}

export function bigMapHeight(x,z){
  let height=rawOuterHeight(x,z);

  // Rice basin and village clearings are deliberately calm and buildable.
  for(const site of villageSites){
    const distance=Math.hypot(x-site.x,z-site.z);
    height=lerp(site.height,height,smoothstep(distance,site.radius*.58,site.radius*1.25));
  }
  const rice=smoothstep(Math.hypot((x-8)/42,(z-63)/22),.55,1.05);
  height=lerp(.62,height,rice);

  // Landmark terraces.
  height=lerp(4.05,height,smoothstep(Math.hypot(x-76,z+18),4.5,13));
  height=lerp(3.0,height,smoothstep(Math.hypot(x-68,z+38),5,14));
  height=lerp(1.55,height,smoothstep(Math.hypot(x-88,z-18),5,14));
  height=lerp(2.15,height,smoothstep(Math.hypot(x-98,z+52),4.5,13));

  // River valley, then the bridge deck above it.
  const river=riverDistance(x,z);
  height=lerp(-.72,height,smoothstep(river,4.6,13));
  if(z>=56&&z<=86){
    const bridge=smoothstep(Math.abs(x-34),1.5,4.2);
    height=lerp(.58,height,bridge);
  }
  if(x>=82&&x<=108){
    const bridge=Math.min(smoothstep(Math.abs(z-34),1.4,3.8),smoothstep(Math.abs(z-44),1.4,3.8),smoothstep(Math.abs(z+38),1.4,3.8));
    height=lerp(.72,height,bridge);
  }

  // Paths soften local slopes without flattening the whole landscape.
  const path=bigMapPathDistance(x,z);
  if(path<4){
    const gentle=.72+.24*Math.sin(x*.035)+.18*Math.cos(z*.04)
      +3.25*hill(x,z,76,-18,15,14)+1.9*hill(x,z,68,-38,14,13)
      +.75*hill(x,z,88,18,15,14)+1.25*hill(x,z,98,-52,13,12);
    height=lerp(gentle,height,smoothstep(path,1.15,4));
  }
  return height;
}

const landmarkBlocks=[
  {x:68,z:-38,radius:3.4},    // 姐勒金塔 base
  {x:88,z:18,radius:2.7},     // 独树成林 trunk
  {x:104,z:-56,radius:5.2},   // 莫里瀑布 cliff / pool edge
];

export function bigMapBlocks(x,z){
  if(x<BIG_MAP_BOUNDS.minX||x>BIG_MAP_BOUNDS.maxX||z<BIG_MAP_BOUNDS.minZ||z>BIG_MAP_BOUNDS.maxZ)return true;
  if(riverDistance(x,z)<5.05&&!onBridge(x,z))return true;
  if(landmarkBlocks.some(block=>Math.hypot(x-block.x,z-block.z)<block.radius))return true;
  // Very steep rim/cliff faces are scenery, not a climbing system.  Paths and
  // terraces are flattened above, so named places remain reachable.
  if(bigMapHeight(x,z)>3.4&&bigMapPathDistance(x,z)>2.4){
    const e=.55;
    const gradient=Math.hypot(bigMapHeight(x+e,z)-bigMapHeight(x-e,z),
      bigMapHeight(x,z+e)-bigMapHeight(x,z-e))/(2*e);
    if(gradient>1.28)return true;
  }
  return false;
}

export function bigMapFieldBlock(x,z){
  if(riverDistance(x,z)<7)return '这块地贴着瑞丽江。';
  if(bigMapPathDistance(x,z)<1.7)return '这块地占用探索小路。';
  if(landmarkBlocks.some(block=>Math.hypot(x-block.x,z-block.z)<block.radius+2.2))return '这块地属于地标周围。';
  // Village sites are exactly where settlers may claim land and build.
  if(bigMapHeight(x,z)>4.8)return '山坡太陡，不适合开田。';
  return '';
}

export function nearestExplorationPoint(x,z,maxDistance=3.4){
  let best=null,bestDistance=maxDistance;
  for(const point of explorationPoints){
    const distance=Math.hypot(x-point.x,z-point.z);
    if(distance<bestDistance){best=point;bestDistance=distance;}
  }
  return best;
}

export function nextExplorationPoint(x,z,discovered=new Set()){
  const remaining=explorationPoints.filter(point=>!discovered.has(point.id));
  const pool=remaining.length?remaining:explorationPoints;
  return [...pool].sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0]??null;
}

export function sanitizeDiscovered(value){
  const known=new Set(explorationPoints.map(point=>point.id));
  const ids=Array.isArray(value)?value:value&&Array.isArray(value.discovered)?value.discovered:[];
  return new Set(ids.filter(id=>known.has(id)));
}

export function chunkFor(x,z){
  return {
    column:Math.floor((x-BIG_MAP_BOUNDS.minX)/BIG_MAP_CHUNK_SIZE),
    row:Math.floor((z-BIG_MAP_BOUNDS.minZ)/BIG_MAP_CHUNK_SIZE),
  };
}
export function chunkCenter(column,row){
  return {
    x:BIG_MAP_BOUNDS.minX+(column+.5)*BIG_MAP_CHUNK_SIZE,
    z:BIG_MAP_BOUNDS.minZ+(row+.5)*BIG_MAP_CHUNK_SIZE,
  };
}
export function chunkVisibility(x,z){
  const columns=Math.ceil((BIG_MAP_BOUNDS.maxX-BIG_MAP_BOUNDS.minX)/BIG_MAP_CHUNK_SIZE);
  const rows=Math.ceil((BIG_MAP_BOUNDS.maxZ-BIG_MAP_BOUNDS.minZ)/BIG_MAP_CHUNK_SIZE);
  const visible=[];
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
    const center=chunkCenter(column,row);
    const distance=Math.hypot(x-center.x,z-center.z);
    visible.push({column,row,x:center.x,z:center.z,distance,
      detail:distance<=48,mid:distance<=74,far:distance<=150});
  }
  return visible;
}

export function bigMapRegionName(x,z){
  const point=nearestExplorationPoint(x,z,9);
  if(point)return point.name;
  if(z>76)return '姐告';
  if(riverDistance(x,z)<11)return onBridge(x,z)?'瑞丽江桥':'瑞丽江畔';
  if(x<-78)return '弄岛方向';
  if(x<-48&&z>34)return '户育竹林';
  if(x>88&&z<-34)return '莫里山谷';
  if(x>88&&z>30)return '畹町方向';
  if(x>52&&z<-24)return '姐勒方向';
  if(x>52&&z<28)return '勐秀坝子';
  if(z>42)return '勐卯坝稻田';
  if(z<-42)return '勐秀北山';
  if(x<-40)return '弄莫湖西原野';
  if(x>62)return '勐卯东坝';
  return '瑞丽坝';
}
