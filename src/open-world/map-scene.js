// Canvas-only map extracted from the user supplied World Core sample.
// Owns rendering and geometry; assets and saving stay in the game controller.
import { createSheepSpriteFactory } from './sheep-sprites.js';
export const MAP_PLACES = Object.freeze({
  pasture: Object.freeze({x:-16,z:-10,label:'绵绵牧场',entry:Object.freeze({x:-5,z:2})}),
  temple: Object.freeze({x:22,z:-16,label:'瑞丽寺院',entry:Object.freeze({x:16,z:-6})}),
  homeSuggestion: Object.freeze({x:-14,z:10,label:'羊圈旁的草地'})
});

export function createMapScene(env) {
  const canvas=env.canvas,ctx=canvas.getContext('2d');
  const sheepSprites=createSheepSpriteFactory(env.createCanvas);
  let viewport=env.viewport, VW=900,VH=600,DPR=1, paused=false,disposed=false;
  let elapsed=0, playerTarget=null,playerPath=[];
  const initialPlayer=env.getPlayer?.()||MAP_PLACES.homeSuggestion;
  const player={x:initialPlayer.x,z:initialPlayer.z,walking:false,facing:1};
var TAU = Math.PI * 2;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function lerp(a,b,t){ return a+(b-a)*t; }
function smooth(t){ return t*t*(3-2*t); }
function smoothstep(e0,e1,x){
  var t = clamp((x-e0)/(e1-e0), 0, 1);
  return smooth(t);
}
function hash2(x,y){
  var s = Math.sin(x*127.1 + y*311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise2(x,y){
  var xi=Math.floor(x), yi=Math.floor(y);
  var xf=x-xi, yf=y-yi;
  var u=smooth(xf), v=smooth(yf);
  var a=hash2(xi,yi), b=hash2(xi+1,yi), c=hash2(xi,yi+1), d=hash2(xi+1,yi+1);
  return lerp(lerp(a,b,u), lerp(c,d,u), v);
}
function rng(seed){
  var s = seed >>> 0;
  return function(){ s = (s*1664525 + 1013904223) >>> 0; return s/4294967296; };
}

/* ============================================================
   2 · 世界时钟
   全宇宙只有一个时间。模组不许自己走时。
   现实 24 分钟 = 世界一天。
   ============================================================ */
var Clock = {
  minutes: 10 * 60,          // 从午夜起算的世界分钟
  speed: 1.0,               // 真实 1 秒 = 世界 1 分钟
  update: function(dt){
    this.minutes = (this.minutes + dt * this.speed) % 1440;
    if (this.minutes < 0) this.minutes += 1440;
  },
  hour: function(){ return this.minutes / 60; },
  label: function(){
    var h = Math.floor(this.minutes/60);
    var m = Math.floor(this.minutes%60);
    var phase = h<5?'深夜':h<7?'黎明':h<11?'清晨':h<14?'正午':h<17?'午后':h<19?'黄昏':h<22?'入夜':'深夜';
    return (h<10?'0':'')+h+':'+(m<10?'0':'')+m+'  '+phase;
  }
};

/* 灯光关键帧：返回 multiply 颜色。整张图最后统一盖一遍。 */
var LIGHT_KEYS = [
  [0,   [154,165,194]],
  [4.5, [164,173,201]],
  [6,   [140,138,168]],
  [7,   [255,212,182]],
  [9,   [255,246,230]],
  [12,  [255,251,242]],
  [15,  [255,244,224]],
  [17.5,[255,206,162]],
  [19,  [138,120,150]],
  [21,  [154,165,194]],
  [24,  [ 56, 64, 96]]
];
function lightAt(hour){
  var i;
  for (i=0; i<LIGHT_KEYS.length-1; i++){
    if (hour >= LIGHT_KEYS[i][0] && hour <= LIGHT_KEYS[i+1][0]) break;
  }
  if (i >= LIGHT_KEYS.length-1) i = LIGHT_KEYS.length-2;
  var a = LIGHT_KEYS[i], b = LIGHT_KEYS[i+1];
  var t = (hour - a[0]) / Math.max(0.001, b[0]-a[0]);
  return [
    Math.round(lerp(a[1][0], b[1][0], t)),
    Math.round(lerp(a[1][1], b[1][1], t)),
    Math.round(lerp(a[1][2], b[1][2], t))
  ];
}
/* 夜晚补一层冷光，黄昏补一层暖雾 */
function ambientAlpha(hour){
  if (hour < 5 || hour > 22) return 0.12;
  if (hour < 7)  return lerp(0.12, 0.06, (hour-5)/2);
  if (hour < 18) return 0.05;
  if (hour < 21) return lerp(0.05, 0.12, (hour-18)/3);
  return 0.12;
}

/* ============================================================
   3 · 材质风格令牌
   模组只报"我是草地/石头/木头"，颜色由世界给。
   这是防止接缝崩掉的第二道保险。
   ============================================================ */
var TOKENS = {
  grass:      [124,166,96],
  pasture:    [136,180,106],
  meadow:     [146,178,112],
  forest:     [ 96,124, 80],
  stone:      [198,192,174],
  stoneDark:  [164,159,144],
  road:       [206,184,142],
  wood:       [126, 92, 62],
  roof:       [ 72, 74, 78],
  water:      [ 96,150,176]
};
function tok(name, mul){
  var c = TOKENS[name] || TOKENS.grass;
  var m = mul === undefined ? 1 : mul;
  return 'rgb('+Math.min(255,c[0]*m|0)+','+Math.min(255,c[1]*m|0)+','+Math.min(255,c[2]*m|0)+')';
}

/* ============================================================
   4 · 地形
   纯函数：给坐标就出高度。不存任何状态。
   所以分块卸载后再回来，一模一样，存档只要存"改动"。
   ============================================================ */
var PASTURE = { x:-16, z:-10, r:16 };
var TEMPLE  = { x: 22, z:-16, r:19 };

var ROAD_A = { x:-4, z:-8 };
var ROAD_B = { x: 9, z:-13 };

function distToRoad(x,z){
  var dx = ROAD_B.x - ROAD_A.x;
  var dz = ROAD_B.z - ROAD_A.z;
  var l2 = dx*dx + dz*dz;
  var t = clamp(((x-ROAD_A.x)*dx + (z-ROAD_A.z)*dz) / l2, 0, 1);
  var px = ROAD_A.x + dx*t - x;
  var pz = ROAD_A.z + dz*t - z;
  return Math.hypot(px, pz);
}

function terrainH(x,z){
  var dP = Math.hypot(x-PASTURE.x, z-PASTURE.z);
  var dT = Math.hypot(x-TEMPLE.x, z-TEMPLE.z);

  var h = 0.30;
  h += 0.42 * Math.exp(-(dP*dP) / 300);
  h += 1.95 * smoothstep(20, 9, dT);
  h += 0.30 * (noise2(x*0.075+3.1, z*0.075-2.4) - 0.5);

  var rd = distToRoad(x,z);
  var w = smoothstep(6.0, 1.3, rd);
  h = h*(1-w) + (0.50 + 0.06*noise2(x*0.2, z*0.2))*w;

  return h;
}

/* 生物群系：只有名字，没有颜色 */
function biomeAt(x,z){
  var dT = Math.hypot(x-TEMPLE.x, z-TEMPLE.z);
  var dP = Math.hypot(x-PASTURE.x, z-PASTURE.z);
  if (distToRoad(x,z) < 1.6) return 'road';
  if (dT < 7.5) return 'stone';
  if (dT < TEMPLE.r) return 'forest';
  if (dP < PASTURE.r) return 'pasture';
  return 'meadow';
}

/* 把地形算成一块块菱形，颜色带高度与坡度的明暗 */
function tileShade(x,z,h){
  var hL = terrainH(x-0.5, z);
  var hR = terrainH(x+0.5, z);
  var hU = terrainH(x, z-0.5);
  var hD = terrainH(x, z+0.5);
  var slope = (Math.abs(hR-hL) + Math.abs(hD-hU)) * 0.5;
  var luma = 0.90 + 0.16 * clamp(h*0.55, -0.4, 1.0) - slope*0.55;
  return clamp(luma, 0.62, 1.16);
}

/* ============================================================
   5 · 相机（2D 等距）
   ============================================================ */
var TW = 44;   // 一个格子的菱形宽
var TH = 22;   // 高
var EH = 17;   // 每单位高度抬升的像素

var cam = { x:-14, z:4, zoom:1.1, gx:-14, gz:4, gzoom:1.1 };

function isoX(x,z){ return (x - z) * TW * 0.5; }
function isoY(x,z,y){ return (x + z) * TH * 0.5 - y * EH; }

function camIso(){
  return { sx: isoX(cam.x, cam.z), sy: isoY(cam.x, cam.z, 0) };
}
function toScreen(x,y,z){
  var c = camIso();
  return {
    x: VW*0.5 + (isoX(x,z) - c.sx) * cam.zoom,
    y: VH*0.5 + (isoY(x,z,y) - c.sy) * cam.zoom
  };
}

/* ============================================================
   6 · 分块流送
   每块 16×16 格，烘焙成一张离屏画布。
   按"离相机多近"决定加载；远了释放，回来重新生成。
   ============================================================ */
var CS = 16;              // 每块格子数
var MARGIN = 40;
var ELEV_PAD = 60;
var CHW = Math.round(CS*2*TW*0.5) + MARGIN*2;
var CHH = Math.round(CS*2*TH*0.5) + MARGIN*2 + ELEV_PAD;

var chunks = {};          // key "i,j" -> { canvas, originSX, originSY, j }
var chunkOrder = [];      // 用于淘汰

function chunkKey(i,j){ return i + ',' + j; }

function makeChunk(i,j,scale){
  var cv = env.createCanvas();
  cv.width = Math.ceil(CHW*scale);
  cv.height = Math.ceil(CHH*scale);
  var g = cv.getContext('2d');
  g.setTransform(scale,0,0,scale,0,0);

  var x0 = i*CS, z0 = j*CS;
  var minSX = isoX(x0, z0+CS);
  var minSY = isoY(x0, z0, 0);
  var originSX = minSX - MARGIN;
  var originSY = minSY - MARGIN - ELEV_PAD;

  /* 先按深度排一遍，保证高的、近的盖住远的 */
  var cells = [];
  var x,z;
  for (z=0; z<CS; z++){
    for (x=0; x<CS; x++){
      var wx = x0+x, wz = z0+z;
      cells.push({ x:wx, z:wz, d: wx+wz });
    }
  }
  cells.sort(function(a,b){ return a.d - b.d; });

  var k;
  for (k=0; k<cells.length; k++){
    var c = cells[k];
    var wx2 = c.x, wz2 = c.z;
    var h00 = terrainH(wx2,     wz2);
    var h10 = terrainH(wx2+1,   wz2);
    var h11 = terrainH(wx2+1,   wz2+1);
    var h01 = terrainH(wx2,     wz2+1);

    var p00 = { x: isoX(wx2,   wz2  ) - originSX, y: isoY(wx2,   wz2,   h00) - originSY };
    var p10 = { x: isoX(wx2+1, wz2  ) - originSX, y: isoY(wx2+1, wz2,   h10) - originSY };
    var p11 = { x: isoX(wx2+1, wz2+1) - originSX, y: isoY(wx2+1, wz2+1, h11) - originSY };
    var p01 = { x: isoX(wx2,   wz2+1) - originSX, y: isoY(wx2,   wz2+1, h01) - originSY };

    var bio = biomeAt(wx2+0.5, wz2+0.5);
    var n = noise2(wx2*0.31+7.7, wz2*0.31-3.3);
    var sh = tileShade(wx2+0.5, wz2+0.5, (h00+h10+h11+h01)*0.25);

    var col;
    if (bio === 'road')       col = tok('road', sh * (0.96 + n*0.10));
    else if (bio === 'stone') col = tok('stone', sh * (0.98 + n*0.06));
    else if (bio === 'forest')col = tok('forest', (1+(sh-1)*.45) * (0.99 + n*0.015));
    else if (bio === 'pasture')col= tok('pasture', (1+(sh-1)*.35) * (0.995 + n*0.01));
    else                      col = tok('meadow', (1+(sh-1)*.35) * (0.995 + n*0.01));

    g.beginPath();
    g.moveTo(p00.x, p00.y);
    g.lineTo(p10.x, p10.y);
    g.lineTo(p11.x, p11.y);
    g.lineTo(p01.x, p01.y);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = col;
    g.lineWidth = (bio === 'pasture'||bio === 'meadow'||bio === 'forest')?2.2/scale:1.1;
    g.stroke();

    /* 细碎点缀：草地上的花、石头上的苔 */
    if (bio === 'pasture' || bio === 'meadow'){
      var r = hash2(wx2*13.1, wz2*7.3);
      if (r > 0.86){
        var cx = (p00.x+p10.x+p11.x+p01.x)*0.25;
        var cy = (p00.y+p10.y+p11.y+p01.y)*0.25;
        g.fillStyle = r > 0.95 ? 'rgba(255,252,240,.75)' : 'rgba(250,226,214,.60)';
        g.beginPath();
        g.arc(cx + (r-0.9)*10, cy + (r-0.9)*4, 1.5, 0, TAU);
        g.fill();
      }
    }
  }

  return { canvas: cv, originSX: originSX, originSY: originSY, i:i, j:j, scale:scale, key: chunkKey(i,j) };
}

function chunkOf(x,z){ return { i: Math.floor(x/CS), j: Math.floor(z/CS) }; }

function neededChunks(){
  var c=camIso(),pad=48,need={};
  var halfX=(VW/2+pad)/cam.zoom,halfY=(VH/2+pad)/cam.zoom+ELEV_PAD;
  var span=halfX/TW+halfY/TH;
  for(var j=Math.floor((cam.z-span)/CS);j<=Math.floor((cam.z+span)/CS);j++){
    for(var i=Math.floor((cam.x-span)/CS);i<=Math.floor((cam.x+span)/CS);i++){
      var left=VW*.5+(isoX(i*CS,(j+1)*CS)-MARGIN-c.sx)*cam.zoom;
      var top=VH*.5+(isoY(i*CS,j*CS,0)-MARGIN-ELEV_PAD-c.sy)*cam.zoom;
      if(left>VW+pad||left+CHW*cam.zoom< -pad||top>VH+pad||top+CHH*cam.zoom< -pad)continue;
      need[chunkKey(i,j)]={i:i,j:j};
    }
  }
  return need;
}
function releaseChunk(ch){ch.canvas.width=0;ch.canvas.height=0}
function chunkScale(count){
  var preferred=cam.zoom<.6?.375:cam.zoom<.9?.5:1;
  var levels=[1,.5,.375,.25,.1875,.125,.09375,.0625];
  for(var level=0;level<levels.length;level++){
    var scale=levels[level];
    if(scale<=preferred&&count*Math.ceil(CHW*scale)*Math.ceil(CHH*scale)*4<=48*1024*1024)return scale;
  }
  return levels[levels.length-1];
}
function streamChunks(){
  var c = chunkOf(cam.x, cam.z), need=neededChunks();
  var scale=chunkScale(Object.keys(need).length);

  chunkOrder.length = 0;
  for (var k in chunks){
    if (need[k]) chunkOrder.push(k);
  }
  /* 释放视野外的 */
  var stale = [];
  for (k in chunks){
    if (!need[k]) stale.push(k);
  }
  var s;
  for (s=0; s<stale.length; s++){releaseChunk(chunks[stale[s]]);delete chunks[stale[s]]}

  /* 缺的补上，一帧最多两块，避免卡顿 */
  var budget = 2;
  var toAdd = [];
  for (k in need){
    if (!chunks[k]||chunks[k].scale!==scale) toAdd.push(need[k]);
  }
  toAdd.sort(function(a,b){
    var da = (chunks[chunkKey(a.i,a.j)]?1000:0)+Math.abs(a.i - c.i) + Math.abs(a.j - c.j);
    var db = (chunks[chunkKey(b.i,b.j)]?1000:0)+Math.abs(b.i - c.i) + Math.abs(b.j - c.j);
    return da - db;
  });
  for (s=0; s<toAdd.length && budget>0; s++){
    var key=chunkKey(toAdd[s].i,toAdd[s].j),previous=chunks[key];
    chunks[key] = makeChunk(toAdd[s].i, toAdd[s].j,scale);
    if(previous)releaseChunk(previous);
    budget--;
  }
}

function drawChunks(){
  var c = camIso();
  var ordered=Object.values(chunks).sort(function(a,b){return a.i+a.j-b.i-b.j||a.i-b.i});
  for (var index=0;index<ordered.length;index++){
    var ch = ordered[index];
    var sx = VW*0.5 + (ch.originSX - c.sx) * cam.zoom;
    var sy = VH*0.5 + (ch.originSY - c.sy) * cam.zoom;
    ctx.drawImage(ch.canvas, sx, sy, CHW*cam.zoom, CHH*cam.zoom);
  }
}

/* ============================================================
   7 · 实体
   羊、僧人、树、房子在结构上是同一种东西：
   { id, module, x, z, y, update, draw }
   这样跨模组交互才写得出来。
   ============================================================ */
var entities = [];
var nextId = 1;

function addEntity(e){
  e.id = nextId++;
  e.y = (e.y === undefined) ? terrainH(e.x, e.z) : e.y;
  entities.push(e);
  return e;
}
function removeEntitiesOfModule(mod){
  for (var i=entities.length-1; i>=0; i--){
    if (entities[i].module === mod) entities.splice(i,1);
  }
}

/* ---------- 通用绘制工具 ---------- */
function fillQuad(pts, color){
  var i, p = [];
  for (i=0;i<pts.length;i++){
    p.push(toScreen(pts[i][0], pts[i][1], pts[i][2]));
  }
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (i=1;i<p.length;i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function groundShadow(sx, sy, w, alpha){
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, 0.38);
  var g = ctx.createRadialGradient(0,0,1,0,0,w);
  g.addColorStop(0, 'rgba(48,52,36,'+(alpha*0.55).toFixed(3)+')');
  g.addColorStop(1, 'rgba(48,52,36,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0,0,w,0,TAU);
  ctx.fill();
  ctx.restore();
}

/* ============================================================
   8 · 模组
   每个模组只做两件事：声明元信息，往世界里放实体。
   颜色一律走 TOKENS，时间一律读 Clock。
   ============================================================ */
var modules = {};

function defineModule(meta, spawn){
  modules[meta.id] = { meta: meta, spawn: spawn, loaded: false };
}

function loadModule(id){
  var m = modules[id];
  if (!m || m.loaded) return;
  m.loaded = true;
  m.spawn();
}
function unloadModule(id){
  var m = modules[id];
  if (!m || !m.loaded) return;
  removeEntitiesOfModule(id);
  m.loaded = false;
}

/* ---------- 羊 ---------- */
function drawSheep(e, sx, sy, s){
  const personal=e.personal===true,appearance=personal?(env.getAppearance?.()?.['sheep-0001']||{}):{};
  const image=sheepSprites.get({color:personal?(appearance.color??0):(e.color??e.id%7),hat:personal?(appearance.hat||'none'):'none',flip:e.dir<0,variant:(e.id||0)%3});
  const size=Math.max(personal?58:46,(personal?70:60)*s),bob=Math.sin((e.t||0)*2.1+(e.seed||0))*Math.min(1.5,size*.018);
  groundShadow(sx,sy,size*.32,.55);
  ctx.drawImage(image,sx-size*.5,sy-size-bob,size,size);
  if(personal&&appearance.name){
    ctx.save();ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fdf9ed';ctx.shadowColor='rgba(46,65,40,.65)';ctx.shadowBlur=3;
    ctx.fillText(appearance.name,sx,sy-size+6);ctx.restore();
  }
}

/* ---------- 僧人 ---------- */
function drawMonk(e, sx, sy, s){
  var t = e.t || 0;
  var walk = e.walkT || 0;
  var sway = Math.sin(walk)*1.2*s;
  var bob = Math.abs(Math.sin(walk))*1.6*s;
  groundShadow(sx, sy, 12*s, 0.85);

  var H = 34*s;
  ctx.save();
  ctx.translate(sx + sway, sy - bob);

  /* 袍 */
  ctx.beginPath();
  ctx.moveTo(-7.5*s, -H*0.62);
  ctx.quadraticCurveTo(-11*s, -H*0.2, -10*s, 0);
  ctx.quadraticCurveTo(0, 2*s, 10*s, 0);
  ctx.quadraticCurveTo(11*s, -H*0.2, 7.5*s, -H*0.62);
  ctx.closePath();
  var gr = ctx.createLinearGradient(-10*s, -H, 10*s, 0);
  gr.addColorStop(0, '#F4F1E6');
  gr.addColorStop(1, '#C9C4B4');
  ctx.fillStyle = gr;
  ctx.fill();

  /* 腰带 */
  ctx.fillStyle = '#8E8672';
  ctx.fillRect(-8.6*s, -H*0.44, 17.2*s, 3.2*s);

  /* 头 */
  var hy = -H*0.78;
  ctx.fillStyle = '#E3B992';
  ctx.beginPath(); ctx.ellipse(0, hy, 8.6*s, 8.9*s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#F7D8B8';
  ctx.beginPath(); ctx.ellipse(-0.6*s, hy - 0.6*s, 7.6*s, 8.0*s, 0, 0, TAU); ctx.fill();

  /* 眼（背面时不画） */
  if (!e.back){
    ctx.fillStyle = '#3A2F26';
    ctx.beginPath(); ctx.arc(-3*s, hy + 0.6*s, 1.05*s, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc( 3*s, hy + 0.6*s, 1.05*s, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(226,150,134,.30)';
    ctx.beginPath(); ctx.ellipse(-5.4*s, hy + 4*s, 2.2*s, 1.5*s, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse( 5.4*s, hy + 4*s, 2.2*s, 1.5*s, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* ---------- 树 ---------- */
function drawTree(e, sx, sy, s){
  groundShadow(sx, sy, 14*s, 0.75);
  ctx.fillStyle = '#6B5334';
  ctx.fillRect(sx - 2.2*s, sy - 26*s, 4.4*s, 26*s);
  var blobs = [[0,-38,15],[-10,-31,11],[10,-31,11],[-4,-46,10],[6,-45,10]];
  ctx.fillStyle = '#3D5A3E';
  for (var i=0;i<blobs.length;i++){
    ctx.beginPath();
    ctx.arc(sx + blobs[i][0]*s, sy + blobs[i][1]*s, blobs[i][2]*s, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#4C6C48';
  for (i=0;i<blobs.length;i++){
    ctx.beginPath();
    ctx.arc(sx + blobs[i][0]*s - 2*s, sy + blobs[i][1]*s - 2.5*s, blobs[i][2]*0.72*s, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(150,190,140,.18)';
  ctx.beginPath();
  ctx.arc(sx - 4*s, sy - 44*s, 8*s, 0, TAU);
  ctx.fill();
}

/* ---------- 山门（模组自带建筑，但用世界的令牌取色） ---------- */
function drawGate(e, sx, sy, s){
  var w = 15*s, h = 30*s;
  groundShadow(sx, sy, w*1.3, 0.8);

  /* 台基 */
  fillQuad([
    [e.x-1.6, e.y,      e.z-1.6],
    [e.x+1.6, e.y,      e.z-1.6],
    [e.x+1.6, e.y,      e.z+1.6],
    [e.x-1.6, e.y,      e.z+1.6]
  ], tok('stoneDark', 0.96));
  fillQuad([
    [e.x-1.6, e.y+0.18, e.z-1.6],
    [e.x+1.6, e.y+0.18, e.z-1.6],
    [e.x+1.6, e.y+0.18, e.z+1.6],
    [e.x-1.6, e.y+0.18, e.z+1.6]
  ], tok('stone', 1.02));

  /* 柱 */
  ctx.fillStyle = tok('wood', 0.92);
  ctx.fillRect(sx - w, sy - h, 4.5*s, h);
  ctx.fillRect(sx + w - 4.5*s, sy - h, 4.5*s, h);
  ctx.fillStyle = 'rgba(60,44,30,.30)';
  ctx.fillRect(sx + w - 2*s, sy - h, 2*s, h);

  /* 横梁 */
  ctx.fillStyle = tok('wood', 0.86);
  ctx.fillRect(sx - w, sy - h - 5*s, w*2, 5*s);

  /* 屋顶（两片斜面） */
  ctx.fillStyle = tok('roof', 1.06);
  ctx.beginPath();
  ctx.moveTo(sx - w*1.35, sy - h - 5*s);
  ctx.lineTo(sx, sy - h - 20*s);
  ctx.lineTo(sx + w*1.35, sy - h - 5*s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = tok('roof', 0.86);
  ctx.beginPath();
  ctx.moveTo(sx - w*1.35, sy - h - 5*s);
  ctx.lineTo(sx - w*1.18, sy - h - 2.4*s);
  ctx.lineTo(sx + w*1.18, sy - h - 2.4*s);
  ctx.lineTo(sx + w*1.35, sy - h - 5*s);
  ctx.closePath();
  ctx.fill();

  /* 檐口高光 */
  ctx.strokeStyle = 'rgba(255,246,226,.30)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx - w*1.35, sy - h - 5*s);
  ctx.lineTo(sx, sy - h - 20*s);
  ctx.lineTo(sx + w*1.35, sy - h - 5*s);
  ctx.stroke();
}

/* ============================================================
   9 · 两个模组
   ============================================================ */
defineModule({ id:'pasture', name:'牧场', version:'0.1.0' }, function(){
  var R = rng(20260001);
  var i;
  for (i=0;i<14;i++){
    var a = R()*TAU;
    var r = Math.sqrt(R()) * 11;
    var x = PASTURE.x + Math.cos(a)*r;
    var z = PASTURE.z + Math.sin(a)*r;
    var faces = ['#F4EBD8','#E7D6B8','#CFDBD4','#F3D2CA','#CFD9BE','#FBF6EA'];
    addEntity({
      module:'pasture', kind:'sheep', x:x, z:z,
      dir: R()>0.5?1:-1,
      seed: R()*TAU,
      tint: faces[(R()*faces.length)|0],
      tintDark: '#D8C8AC',
      t: R()*10,
      home: { x:x, z:z },
      img: drawSheep,
      update: function(dt, self){
        self.t += dt;
        var dx = self.tx - self.x;
        var dz = self.tz - self.z;
        var d = Math.hypot(dx,dz);
        if (self.wait > 0){
          self.wait -= dt;
          return;
        }
        if (d < 0.25){
          var aa = R()*TAU, rr = 1 + R()*3.5;
          self.tx = clamp(self.home.x + Math.cos(aa)*rr, PASTURE.x-13, PASTURE.x+13);
          self.tz = clamp(self.home.z + Math.sin(aa)*rr, PASTURE.z-13, PASTURE.z+13);
          self.wait = 1.2 + R()*4;
        } else {
          self.x += dx/d * 0.9 * dt;
          self.z += dz/d * 0.9 * dt;
          self.dir = dx > 0 ? 1 : -1;
          self.y = terrainH(self.x, self.z);
        }
      }
    });
    var e = entities[entities.length-1];
    e.tx = e.x; e.tz = e.z; e.wait = R()*3;
  }
  /* 牧场围栏桩 */
  for (i=0;i<10;i++){
    var ang = i/10*TAU;
    addEntity({
      module:'pasture', kind:'post',
      x: PASTURE.x + Math.cos(ang)*13,
      z: PASTURE.z + Math.sin(ang)*13,
      img: function(e,sx,sy,s){
        ctx.fillStyle = '#B79A72';
        ctx.fillRect(sx-1.6*s, sy-9*s, 3.2*s, 9*s);
      }
    });
  }
});

defineModule({ id:'temple', name:'山寺', version:'0.1.0' }, function(){
  var R = rng(20260002);
  /* 山门 */
  addEntity({
    module:'temple', kind:'gate',
    x: TEMPLE.x - 6, z: TEMPLE.z + 10,
    img: drawGate
  });
  /* 松林 */
  var i;
  for (i=0;i<34;i++){
    var a = R()*TAU;
    var r = 6 + Math.sqrt(R())*12;
    var x = TEMPLE.x + Math.cos(a)*r;
    var z = TEMPLE.z + Math.sin(a)*r;
    if (Math.hypot(x-(TEMPLE.x-6), z-(TEMPLE.z+10)) < 3) continue;
    addEntity({
      module:'temple', kind:'tree', x:x, z:z,
      scale: 0.8 + R()*0.7,
      img: drawTree
    });
  }
  /* 同修 */
  for (i=0;i<5;i++){
    var aa = R()*TAU;
    var rr = 2 + R()*4;
    var mx = TEMPLE.x + Math.cos(aa)*rr;
    var mz = TEMPLE.z + Math.sin(aa)*rr;
    addEntity({
      module:'temple', kind:'monk', x:mx, z:mz,
      back: R()>0.4, walkT: R()*TAU, t: R()*10,
      img: drawMonk,
      update: function(dt, self){
        self.t += dt;
        self.walkT += dt * (self.moving ? 5.4 : 0.9);
        if (self.moveT === undefined) self.moveT = 1 + Math.random()*3;
        self.moveT -= dt;
        if (self.moveT <= 0){
          self.moving = !self.moving;
          self.moveT = 2 + Math.random()*4;
        }
        if (self.moving){
          var ang2 = Math.sin(self.t*0.21) * Math.PI * 2;
          self.x += Math.cos(ang2) * 0.42 * dt;
          self.z += Math.sin(ang2) * 0.42 * dt;
          var dd = Math.hypot(self.x-TEMPLE.x, self.z-TEMPLE.z);
          if (dd > 7){
            self.x = TEMPLE.x + (self.x-TEMPLE.x)/dd*7;
            self.z = TEMPLE.z + (self.z-TEMPLE.z)/dd*7;
          }
          self.y = terrainH(self.x, self.z);
        }
      }
    });
  }
});

/* 野花与散树，属于"世界"自己，不属于任何模组 */
function scatterWorld(){
  var R = rng(777001);
  var i;
  for (i=0;i<120;i++){
    var x = -55 + R()*110;
    var z = -60 + R()*110;
    var bio = biomeAt(x,z);
    if (bio === 'stone' || bio === 'road') continue;
    if (Math.hypot(x-PASTURE.x, z-PASTURE.z) < PASTURE.r) continue;
    if (Math.hypot(x-TEMPLE.x, z-TEMPLE.z) < 9) continue;
    if (Math.hypot(x+14,z-10)<9) continue;
    addEntity({
      module:'world', kind:'tree', x:x, z:z,
      scale: 0.65 + R()*0.85,
      img: drawTree
    });
  }
}

// All public coordinates are world plane coordinates, never canvas pixels.
function worldToScreen(point){
  return toScreen(point.x,terrainH(point.x,point.z),point.z);
}
function screenToWorld(point){
  const dx=(point.x-VW*.5)/cam.zoom,dy=(point.y-VH*.5)/cam.zoom;
  let x=cam.x+dx/TW+dy/TH,z=cam.z+dy/TH-dx/TW;
  for(let i=0;i<10;i++){
    const h=terrainH(x,z);
    x=cam.x+dx/TW+(dy+h*EH)/TH;
    z=cam.z+(dy+h*EH)/TH-dx/TW;
  }
  return {x,z};
}
const FOOTPRINT={halfX:3.5,halfZ:3.2};
function intersectsCircle(point,circle,padding=0){
  const x=clamp(circle.x,point.x-FOOTPRINT.halfX,point.x+FOOTPRINT.halfX);
  const z=clamp(circle.z,point.z-FOOTPRINT.halfZ,point.z+FOOTPRINT.halfZ);
  return Math.hypot(x-circle.x,z-circle.z)<circle.r+padding;
}
function checkPlacement(point){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return {ok:false,reason:'请先在草地上选一个位置'};
  for(const dx of [-FOOTPRINT.halfX,FOOTPRINT.halfX])for(const dz of [-FOOTPRINT.halfZ,FOOTPRINT.halfZ]){
    if(Math.hypot((point.x+dx)/250,(point.z+dz)/205)>1)return {ok:false,reason:'整片家园需要留在瑞丽坝界内'};
  }
  if(intersectsCircle(point,PASTURE,.35))return {ok:false,reason:'这是公共羊圈，请在围栏外的草地安家'};
  if(intersectsCircle(point,TEMPLE,.35))return {ok:false,reason:'请留出寺院和松林的公共空间'};
  for(let ix=-FOOTPRINT.halfX;ix<=FOOTPRINT.halfX;ix+=.5){
    for(let iz=-FOOTPRINT.halfZ;iz<=FOOTPRINT.halfZ;iz+=.5){
      const x=point.x+ix,z=point.z+iz;
      if(distToRoad(x,z)<2.2)return {ok:false,reason:'请为大家留出原有道路'};
      // Water is a reserved biome for future terrain data; never build on it.
      if(biomeAt(x,z)==='water')return {ok:false,reason:'水面不能建家'};
      const h=terrainH(x,z);
      if(Math.abs(h-terrainH(x+.5,z))>.5||Math.abs(h-terrainH(x,z+.5))>.5)return {ok:false,reason:'这片坡地太陡，请换块平缓草地'};
    }
  }
  return {ok:true,point:{x:point.x,z:point.z},footprint:{...FOOTPRINT}};
}
function homePosition(){
  const h=env.getHome?.();
  if(!h)return null;
  const p=h.position||h.custom||h;
  return Number.isFinite(p.x)&&Number.isFinite(p.z)?{...h,x:p.x,z:p.z}:null;
}
function polygonAt(points,fill,stroke){
  ctx.beginPath();
  points.forEach((v,i)=>{const p=toScreen(v[0],terrainH(v[0],v[1])+.025,v[1]);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});
  ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}
}
function drawGardenEdge(home){
  const x=home.x,z=home.z,R=rng(777),s=cam.zoom;
  // A few flowers and grasses soften the parcel boundary; the ground stays grassy.
  for(let i=0;i<24;i++){
    const edge=i%4,t=R(),px=edge<2?x-3.35+t*6.7:x+(edge===2?-3.35:3.35),pz=edge<2?z+(edge===0?-3.1:3.1):z-3.1+t*6.2;
    const p=worldToScreen({x:px,z:pz}),height=(3+R()*4)*s;
    ctx.strokeStyle='rgba(88,133,61,.65)';ctx.lineWidth=Math.max(1,s);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x-2*s,p.y-height*.6,p.x-3*s,p.y-height);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+2*s,p.y-height*.8);ctx.stroke();
    if(i%3===0){ctx.fillStyle=i%2?'#f4d7d0':'#fff5d8';for(let j=0;j<5;j++){const a=j*TAU/5;ctx.beginPath();ctx.arc(p.x+Math.cos(a)*2*s,p.y-height+Math.sin(a)*2*s,1.8*s,0,TAU);ctx.fill()}ctx.fillStyle='#d8b55a';ctx.beginPath();ctx.arc(p.x,p.y-height,1.5*s,0,TAU);ctx.fill()}
  }
  const fence=[[-3.1,-2.6],[-2.1,-2.6],[-1.1,-2.6],[-.1,-2.6]];
  let previous=null;
  for(const v of fence){const p=worldToScreen({x:x+v[0],z:z+v[1]});ctx.fillStyle='#c0a477';ctx.fillRect(p.x-2*s,p.y-13*s,4*s,13*s);if(previous){ctx.strokeStyle='#c5ab7f';ctx.lineWidth=2.2*s;for(const h of [5,10]){ctx.beginPath();ctx.moveTo(previous.x,previous.y-h*s);ctx.lineTo(p.x,p.y-h*s);ctx.stroke()}}previous=p}
}
function drawHomeGround(home){
  const x=home.x,z=home.z;
  const courtyard=worldToScreen(home),w=145*cam.zoom,h=59*cam.zoom;
  const ground=ctx.createRadialGradient(courtyard.x,courtyard.y,8*cam.zoom,courtyard.x,courtyard.y,w);
  ground.addColorStop(0,'rgba(216,217,163,.38)');ground.addColorStop(1,'rgba(216,217,163,0)');
  ctx.fillStyle=ground;ctx.beginPath();ctx.ellipse(courtyard.x,courtyard.y,w,h,0,0,TAU);ctx.fill();
  drawGardenEdge(home);
  // Small kitchen garden, on the same parcel as the house.
  const crops=env.getCrops?.()||home.beds||[];
  if(home.field)for(let row=0;row<2;row++)for(let col=0;col<2;col++){
    const fx=x+.6+col*1.1,fz=z+.1+row*1.1;
    polygonAt([[fx-.3,fz-.32],[fx+.3,fz-.32],[fx+.3,fz+.32],[fx-.3,fz+.32]],'#8e684b','#af8d60');
    const item=Array.isArray(crops)?crops[row*2+col]:crops;
    const planted=item&&(item.crop||item.kind||item.type||typeof item==='string');
    if(planted){
      const p=worldToScreen({x:fx,z:fz}),s=cam.zoom;
      ctx.strokeStyle='#487c3a';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,p.y-10*s);ctx.stroke();
      ctx.fillStyle=Number(item.readyAt)<=Math.floor((env.now?.()??Date.now())/1000)?'#e6bd51':'#6a9a46';
      ctx.beginPath();ctx.ellipse(p.x-3*s,p.y-6*s,5*s,2.8*s,-.5,0,TAU);ctx.fill();
      ctx.beginPath();ctx.ellipse(p.x+3*s,p.y-9*s,5*s,2.8*s,.5,0,TAU);ctx.fill();
    }
  }
  const p=worldToScreen({x:x-1.7,z:z+1.6});
  groundShadow(p.x,p.y,23*cam.zoom,.45);
  const animals=env.getAnimals?.()||home.animals||{};
  const kinds=Array.isArray(animals)?animals.map(a=>a.kind||a.type||'sheep'):Object.entries(animals).flatMap(([kind,n])=>Array.from({length:Math.min(6,Math.max(0,Number(n)||0))},()=>kind));
  for(let i=0;i<Math.min(kinds.length,6);i++){
    const a=worldToScreen({x:x-2.2+(i%3)*.7+Math.sin(elapsed*.4+i)*.18,z:z+1.2+Math.floor(i/3)*.65});
    if(kinds[i]==='sheep')drawSheep({t:elapsed,seed:i,id:1,dir:i%2?1:-1,personal:true},a.x,a.y,cam.zoom);
    else drawSmallAnimal(kinds[i],a.x,a.y,.75*cam.zoom);
  }
}
function drawSmallAnimal(kind,x,y,s){
  groundShadow(x,y,9*s,.45);ctx.fillStyle=kind==='chicken'?'#e9cb7e':'#e9e2d2';
  ctx.beginPath();ctx.ellipse(x,y-8*s,8*s,6*s,0,0,TAU);ctx.fill();
  ctx.beginPath();ctx.arc(x+5*s,y-14*s,4.5*s,0,TAU);ctx.fill();
  if(kind==='rabbit'){
    ctx.beginPath();ctx.ellipse(x+4*s,y-21*s,2*s,7*s,-.15,0,TAU);ctx.ellipse(x+8*s,y-20*s,2*s,6*s,.2,0,TAU);ctx.fill();
    ctx.fillStyle='#d7b5ac';ctx.fillRect(x+3.5*s,y-25*s,1*s,7*s);
  }else{
    ctx.fillStyle='#bf6651';ctx.beginPath();ctx.arc(x+4*s,y-19*s,2*s,0,TAU);ctx.arc(x+7*s,y-19*s,2*s,0,TAU);ctx.fill();
    ctx.fillStyle='#c58b3f';ctx.beginPath();ctx.moveTo(x+9*s,y-15*s);ctx.lineTo(x+14*s,y-13*s);ctx.lineTo(x+9*s,y-12*s);ctx.fill();
  }
  ctx.fillStyle='#4a3b31';ctx.beginPath();ctx.arc(x+7*s,y-15*s,1*s,0,TAU);ctx.fill();
}
function drawHomeHouse(home){
  if(!home.hut)return;
  const x=home.x-1.2,z=home.z-1.1,y=terrainH(x,z),s=cam.zoom,bamboo=home.house>=2,lift=bamboo?12*s:0;
  const base=[[-1.2,-.9],[1.2,-.9],[1.2,.9],[-1.2,.9]];
  const q=base.map(v=>toScreen(x+v[0],y+.22,z+v[1]));
  const up=p=>({x:p.x,y:p.y-39*s-lift}),top=q.map(up);
  if(bamboo)for(const p of q){ctx.fillStyle='#9e8859';ctx.fillRect(p.x-1.7*s,p.y-16*s,3.4*s,16*s)}
  ctx.fillStyle='#bf945c';ctx.beginPath();ctx.moveTo(q[1].x,q[1].y);ctx.lineTo(q[2].x,q[2].y);ctx.lineTo(top[2].x,top[2].y);ctx.lineTo(top[1].x,top[1].y);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e8c589';ctx.beginPath();ctx.moveTo(q[2].x,q[2].y);ctx.lineTo(q[3].x,q[3].y);ctx.lineTo(top[3].x,top[3].y);ctx.lineTo(top[2].x,top[2].y);ctx.closePath();ctx.fill();
  const center=toScreen(x,y,z),roofY=center.y-74*s-lift;
  ctx.fillStyle='#8f6648';ctx.beginPath();ctx.moveTo(top[0].x-10*s,top[0].y+3*s);ctx.lineTo(center.x,roofY);ctx.lineTo(top[2].x+10*s,top[2].y+3*s);ctx.lineTo(top[3].x-10*s,top[3].y+5*s);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c6a26d';ctx.beginPath();ctx.moveTo(center.x,roofY);ctx.lineTo(top[1].x+10*s,top[1].y+3*s);ctx.lineTo(top[2].x+10*s,top[2].y+3*s);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#dbc18c';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(top[0].x-10*s,top[0].y+3*s);ctx.lineTo(center.x,roofY);ctx.lineTo(top[1].x+10*s,top[1].y+3*s);ctx.stroke();
  const front={x:(q[2].x+q[3].x)/2,y:(q[2].y+q[3].y)/2};
  ctx.fillStyle='#765b42';ctx.fillRect(front.x-5*s,front.y-25*s,10*s,25*s);
  ctx.fillStyle='#ffe7a8';ctx.fillRect(front.x+12*s,front.y-28*s,9*s,10*s);
  if(bamboo){
    ctx.strokeStyle='#927a4f';ctx.lineWidth=s;
    for(let i=0;i<8;i++){const t=i/8;ctx.beginPath();ctx.moveTo(lerp(top[2].x,top[3].x,t),lerp(top[2].y,top[3].y,t)+5*s);ctx.lineTo(lerp(q[2].x,q[3].x,t),lerp(q[2].y,q[3].y,t)-3*s);ctx.stroke()}
    ctx.fillStyle='#c6aa72';ctx.fillRect(front.x-12*s,front.y-12*s,24*s,4*s);
    ctx.fillStyle='#ae935f';ctx.fillRect(front.x-10*s,front.y-7*s,20*s,4*s);
  }
  for(let i=0;i<4;i++){const p=toScreen(x-1.2+i*.8,y+.1,z+1.55);ctx.fillStyle='#b29b6d';ctx.fillRect(p.x-1.4*s,p.y-8*s,2.8*s,8*s)}
}
function label(text,point,color='#fff9e8'){
  const p=worldToScreen(point);ctx.save();ctx.font='600 12px sans-serif';ctx.textAlign='center';
  const w=ctx.measureText(text).width+18;ctx.fillStyle='rgba(53,74,51,.82)';
  ctx.fillRect(p.x-w/2,p.y-34,w,23);ctx.fillStyle=color;ctx.fillText(text,p.x,p.y-18);ctx.restore();
}
function drawPlayer(){
  const p=worldToScreen(player),s=Math.max(.9,cam.zoom),bob=player.walking?Math.abs(Math.sin(elapsed*9))*2*s:Math.sin(elapsed*2)*.35;
  groundShadow(p.x,p.y,12*s,.65);ctx.save();ctx.translate(p.x,p.y-bob);
  ctx.fillStyle='#6b665c';ctx.fillRect(-6*s,-8*s,4*s,8*s);ctx.fillRect(2*s,-8*s,4*s,8*s);
  ctx.fillStyle='#cf8c66';ctx.beginPath();ctx.moveTo(-7*s,-23*s);ctx.quadraticCurveTo(-10*s,-7*s,-8*s,-6*s);ctx.lineTo(8*s,-6*s);ctx.quadraticCurveTo(10*s,-7*s,7*s,-23*s);ctx.fill();
  ctx.fillStyle='#f3d3b0';ctx.beginPath();ctx.arc(0,-29*s,9*s,0,TAU);ctx.fill();
  ctx.fillStyle='#4a3930';ctx.beginPath();ctx.ellipse(0,-34*s,9*s,5*s,0,Math.PI,TAU);ctx.fill();
  ctx.fillStyle='#f0d69e';ctx.beginPath();ctx.ellipse(0,-35*s,13*s,4*s,0,0,TAU);ctx.fill();
  ctx.fillStyle='#4c4035';ctx.beginPath();ctx.arc(-3*s,-28*s,1*s,0,TAU);ctx.arc(3*s,-28*s,1*s,0,TAU);ctx.fill();
  ctx.restore();
  if(playerTarget){const target=worldToScreen(playerTarget);ctx.strokeStyle='rgba(255,252,220,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(target.x,target.y,9,4,0,0,TAU);ctx.stroke()}
}
function render(){
  if(disposed)return;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';
  const hr=Clock.hour(),lg=lightAt(hr),sky=ctx.createLinearGradient(0,0,0,VH);
  sky.addColorStop(0,'#bdd9d0');sky.addColorStop(1,'#e7e4bf');ctx.fillStyle=sky;ctx.fillRect(0,0,VW,VH);
  drawChunks();const home=homePosition();if(home)drawHomeGround(home);
  const visible=[];
  for(const e of entities){
    // A player parcel clears decorative trees without altering world assets.
    if(home&&e.kind==='tree'&&Math.abs(e.x-home.x)<4.2&&Math.abs(e.z-home.z)<3.9)continue;
    const p=worldToScreen(e);if(p.x< -260||p.x>VW+260||p.y< -360||p.y>VH+260)continue;
    visible.push({depth:e.x+e.z,draw:()=>e.img(e,p.x,p.y,(e.scale||1)*cam.zoom)});
  }
  if(home)visible.push({depth:home.x+home.z-2.3,draw:()=>drawHomeHouse(home)});
  visible.push({depth:player.x+player.z,draw:drawPlayer});visible.sort((a,b)=>a.depth-b.depth);visible.forEach(e=>e.draw());
  ctx.globalCompositeOperation='multiply';ctx.fillStyle=`rgb(${lg.join(',')})`;ctx.fillRect(0,0,VW,VH);ctx.globalCompositeOperation='source-over';
  label('绵绵牧场 · 点击进入',MAP_PLACES.pasture.entry);
  label('瑞丽寺院 · 点击进入',MAP_PLACES.temple.entry);
  if(home)label(home.label||home.name||'我的家',home);
  const placement=env.getPlacement?.();
  if(placement?.active&&placement.point){const p=placement.point,c=placement.ok?'#4d9a68':'#bd765e';
    polygonAt([[p.x-3.5,p.z-3.2],[p.x+3.5,p.z-3.2],[p.x+3.5,p.z+3.2],[p.x-3.5,p.z+3.2]],placement.ok?'rgba(205,244,185,.45)':'rgba(245,184,159,.4)',c)}
}
let drag=null,pinch=null;const pointers=new Map();
function clearInput(){drag=null;pinch=null;pointers.clear()}
function touchDistance(){const p=Array.from(pointers.values());return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)||1}
function setZoom(value){cam.gzoom=clamp(value,.35,2.4)}
function focus(point){
  clearInput();const home=homePosition(),nearHome=home&&Math.hypot(point.x-home.x,point.z-home.z)<9;
  const center=nearHome?{x:lerp(home.x,point.x,.2),z:lerp(home.z,point.z,.2)}:point;
  const desired=clamp(point.zoom||1.25,.35,2.4),fit=nearHome?Math.min(desired,Math.max(.55,(VW-38)/(TW*(FOOTPRINT.halfX+FOOTPRINT.halfZ)+50))):desired;
  cam.x=cam.gx=center.x;cam.z=cam.gz=center.z;cam.zoom=cam.gzoom=fit;streamChunks();
}
function setPlayerTarget(point){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return false;
  if(Math.hypot(point.x/250,point.z/205)>1){env.onToast?.('这里已到瑞丽坝边缘');return false}
  if(!walkable(point)){env.onToast?.('这里有建筑或树干，请点旁边的空地');return false}
  const target={x:point.x,z:point.z},route=planWalk(player,target);
  if(!route){env.onToast?.('前面暂时不能通过，换条草地小路试试');return false}
  playerPath=route;playerTarget=target;return true;
}
function walkable(point){
  if(Math.hypot(point.x/250,point.z/205)>1||biomeAt(point.x,point.z)==='water')return false;
  const home=homePosition();
  if(home?.hut&&Math.abs(point.x-(home.x-1.2))<1.45&&Math.abs(point.z-(home.z-1.1))<1.05)return false;
  for(const e of entities){
    if(e.kind!=='tree')continue;
    if(home&&Math.abs(e.x-home.x)<4.2&&Math.abs(e.z-home.z)<3.9)continue;
    if(Math.hypot(point.x-e.x,point.z-e.z)<.34*(e.scale||1)+.24)return false;
  }
  return true;
}
function canWalkSegment(a,b){
  const d=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.max(1,Math.ceil(d/.18));
  for(let i=1;i<=steps;i++){const t=i/steps;if(!walkable({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)}))return false}
  return true;
}
function planWalk(start,target){
  if(canWalkSegment(start,target))return [target];
  // A small world-space grid is only searched when the direct route is blocked.
  // Segment sampling also checks every shortcut and diagonal, avoiding tunnelling.
  const step=.9,pad=7,minX=Math.min(start.x,target.x)-pad,maxX=Math.max(start.x,target.x)+pad,
    minZ=Math.min(start.z,target.z)-pad,maxZ=Math.max(start.z,target.z)+pad;
  const key=(i,j)=>i+','+j,point=(i,j)=>({x:start.x+i*step,z:start.z+j*step});
  const origin={i:0,j:0,p:{x:start.x,z:start.z},cost:0,score:Math.hypot(target.x-start.x,target.z-start.z),parent:null};
  const open=[origin],best=new Map([[key(0,0),0]]);let visits=0;
  while(open.length&&visits++<14000){
    open.sort((a,b)=>a.score-b.score);const node=open.shift();
    if(canWalkSegment(node.p,target)){
      const reversed=[target];for(let n=node;n.parent;n=n.parent)reversed.push(n.p);
      const raw=reversed.reverse(),route=[];let anchor=start;
      for(let i=0;i<raw.length;){let next=i;for(let j=i+1;j<raw.length;j++){if(canWalkSegment(anchor,raw[j]))next=j;else break}route.push(raw[next]);anchor=raw[next];i=next+1}
      return route;
    }
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
      if(!di&&!dj)continue;const i=node.i+di,j=node.j+dj,p=point(i,j);
      if(p.x<minX||p.x>maxX||p.z<minZ||p.z>maxZ||!walkable(p)||!canWalkSegment(node.p,p))continue;
      const cost=node.cost+Math.hypot(di,dj)*step,id=key(i,j);if((best.get(id)??Infinity)<=cost)continue;
      best.set(id,cost);open.push({i,j,p,cost,score:cost+Math.hypot(target.x-p.x,target.z-p.z),parent:node});
    }
  }
  return null;
}
function input(event){
  if(paused||disposed)return;
  if(event.type==='cancel'){clearInput();return}
  if(event.type==='wheel'){const delta=Number(event.deltaY)||0;setZoom(cam.gzoom*Math.exp(-delta*.0012));return}
  const changed=event.changedTouches||[];
  if(event.type==='start'){
    for(const p of event.touches||changed)pointers.set(p.id,p);
    if(pointers.size>1){drag=null;pinch={distance:touchDistance(),zoom:cam.gzoom};return}
    const p=changed[0]||(event.touches||[])[0];if(p)drag={id:p.id,x:p.x,y:p.y,startX:p.x,startY:p.y,moved:false};
  }else if(event.type==='move'){
    for(const p of event.touches||changed)if(pointers.has(p.id))pointers.set(p.id,p);
    if(pinch){if(pointers.size>1)setZoom(pinch.zoom*touchDistance()/pinch.distance);return}
    if(!drag)return;const p=pointers.get(drag.id);if(!p)return;
    const dx=p.x-drag.x,dy=p.y-drag.y;drag.moved=drag.moved||Math.hypot(p.x-drag.startX,p.y-drag.startY)>7;
    if(drag.moved){cam.gx-=(dx/cam.zoom)/TW+(dy/cam.zoom)/TH;cam.gz-=(dy/cam.zoom)/TH-(dx/cam.zoom)/TW;cam.x=cam.gx;cam.z=cam.gz}
    drag.x=p.x;drag.y=p.y;
  }else if(event.type==='end'){
    const end=changed.find(p=>p.id===drag?.id)||changed[0];for(const p of changed)pointers.delete(p.id);
    if(pinch){if(!pointers.size)pinch=null;drag=null;return}
    if(drag&&!drag.moved&&end){
      let entry=null;for(const id of ['pasture','temple']){const p=worldToScreen(MAP_PLACES[id].entry);if(Math.hypot(end.x-p.x,end.y-(p.y-20))<36)entry=id}
      if(entry){env.onEnter?.(entry)}else{const point=screenToWorld(end);if(env.onWalk)env.onWalk(point);else setPlayerTarget(point)}
    }
    drag=null;
  }
}
function update(dt){
  if(paused||disposed)return;dt=clamp(Number.isFinite(dt)?dt:0,0,.05);elapsed+=dt;Clock.update(dt);
  const k=1-Math.pow(.0006,dt);cam.x+=(cam.gx-cam.x)*k;cam.z+=(cam.gz-cam.z)*k;cam.zoom+=(cam.gzoom-cam.zoom)*k;
  player.walking=false;
  if(playerTarget){const waypoint=playerPath[0]||playerTarget,dx=waypoint.x-player.x,dz=waypoint.z-player.z,d=Math.hypot(dx,dz),step=4.2*dt;
    const next=d<=step?waypoint:{x:player.x+dx/d*step,z:player.z+dz/d*step};
    if(!canWalkSegment(player,next)){playerTarget=null;playerPath=[];env.onToast?.('前面有障碍，请换条小路')}
    else if(d<=step){player.x=waypoint.x;player.z=waypoint.z;playerPath.shift();if(!playerPath.length)playerTarget=null}
    else{player.x=next.x;player.z=next.z;player.walking=true;player.facing=dx>=0?1:-1}}
  for(const e of entities)if(e.update)e.update(dt,e);streamChunks();
}
function resize(value){
  viewport=value||viewport;VW=Math.max(240,viewport.width);VH=Math.max(240,viewport.height);DPR=clamp(viewport.pixelRatio||1,1,2);
  const w=Math.round(VW*DPR),h=Math.round(VH*DPR);if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=true;streamChunks();
}
function getControls(){return [{id:'pasture',label:'羊圈'},{id:'temple',label:'寺院'},{id:'home',label:'回家'},{id:'overview',label:'地图全景'},{id:'zoom-out',label:'缩小地图'},{id:'zoom-in',label:'放大地图'}]}
function activate(id){
  if(id==='pasture'||id==='goPasture'){focus({...PASTURE,zoom:1.25});return true}
  if(id==='temple'||id==='goTemple'){focus({...TEMPLE,zoom:1.25});return true}
  if(id==='home'||id==='goHome'){focus({...homePosition()||MAP_PLACES.homeSuggestion,zoom:1.5});return true}
  if(id==='overview'||id==='goOverview'){focus({x:3,z:-9,zoom:clamp(Math.min((VW-48)/1100,(VH-140)/540),.35,1)});return true}
  if(id==='enter-pasture'){env.onEnter?.('pasture');return true}
  if(id==='enter-temple'){env.onEnter?.('temple');return true}
  if(id==='zoom-out'||id==='zoomOut'){setZoom(cam.gzoom/1.25);return true}
  if(id==='zoom-in'||id==='zoomIn'){setZoom(cam.gzoom*1.25);return true}
  return false;
}
function getSnapshot(){return {player:{x:player.x,z:player.z,walking:player.walking},target:playerTarget?{...playerTarget}:null,path:playerPath.map(p=>({...p})),camera:{...cam},time:Clock.minutes,timeLabel:Clock.label(),chunks:Object.keys(chunks).length,chunkBytes:Object.values(chunks).reduce((sum,c)=>sum+c.canvas.width*c.canvas.height*4,0),home:homePosition(),places:MAP_PLACES}}
function pause(){paused=true;clearInput()}
function resume(){paused=false;clearInput()}
function dispose(){disposed=true;clearInput();for(const ch of Object.values(chunks))releaseChunk(ch);chunks={};entities.length=0;sheepSprites.dispose()}
resize(viewport);scatterWorld();loadModule('pasture');loadModule('temple');streamChunks();
return {update,render,resize,input,pause,resume,dispose,getSnapshot,getControls,activate,worldToScreen,screenToWorld,focus,setPlayerTarget,checkPlacement};
}

/* ============================================================
   10 · 绘制与排序
   ============================================================ */
