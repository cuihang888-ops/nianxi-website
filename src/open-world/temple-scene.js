import {buildTemple,buildPagoda} from './temple-architecture.js';

/** Canvas temple from the user-selected sample; host owns input, timing, audio and lifecycle. NPCs are local scenery. */
export function createTempleScene(env){
if(!env||!env.canvas||typeof env.createCanvas!=='function')throw new TypeError('Temple canvas and createCanvas are required');
var auxiliaryCanvases=new Set(),disposed=false,paused=false;
function createAuxiliaryCanvas(){var result=env.createCanvas();if(!result||result===env.canvas||typeof result.getContext!=='function')throw new TypeError('Separate auxiliary canvas required');auxiliaryCanvases.add(result);return result}
var TAU=Math.PI*2;
var tNow=0;
function clamp(v,a,b){return v<a?a:v>b?b:v}
function lerp(a,b,t){return a+(b-a)*t}
function smooth(t){return t*t*(3-2*t)}
function rnd(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function hash2(x,y){var s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function noise2(x,y){
  var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=smooth(xf),v=smooth(yf);
  var a=hash2(xi,yi),b=hash2(xi+1,yi),c=hash2(xi,yi+1),d=hash2(xi+1,yi+1);
  return lerp(lerp(a,b,u),lerp(c,d,u),v);
}
function fbm(x,y){var s=0,a=.5,f=1;for(var i=0;i<3;i++){s+=a*noise2(x*f,y*f);a*=.5;f*=2}return s}
function shade(c,f){return 'rgb('+(clamp(c[0]*f,0,255)|0)+','+(clamp(c[1]*f,0,255)|0)+','+(clamp(c[2]*f,0,255)|0)+')'}

var canvas=env.canvas,ctx=canvas.getContext('2d');
var W=1200,H=800,DPR=1;
var cam={yaw:0,pitch:.40,dist:15,tx:0,ty:1.0,tz:2.2};
var camGoal={yaw:0,pitch:.40,dist:15,tx:0,ty:1.0,tz:2.2};
var focal=1100,basis=null;

function resize(viewport){
 var next=viewport||env.viewport||{};
 W=Math.max(240,Number.isFinite(next.width)?next.width:1200);H=Math.max(240,Number.isFinite(next.height)?next.height:800);
 DPR=clamp(Number.isFinite(next.pixelRatio)?next.pixelRatio:1,1,2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
 ctx.setTransform(DPR,0,0,DPR,0,0);focal=880*clamp(Math.min(W/1180,H/780),Math.min(.70,W/600,H/780),1.2);buildVignette();updateBasis();
}
function updateBasis(){
  var cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  var dx=cp*Math.sin(cam.yaw),dy=sp,dz=cp*Math.cos(cam.yaw);
  var pos={x:cam.tx+dx*cam.dist,y:cam.ty+dy*cam.dist,z:cam.tz+dz*cam.dist};
  var fx=cam.tx-pos.x,fy=cam.ty-pos.y,fz=cam.tz-pos.z;
  var fl=Math.hypot(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
  var rx=-fz,ry=0,rz=fx;
  var rl=Math.hypot(rx,ry,rz)||1;rx/=rl;ry/=rl;rz/=rl;
  var ux=ry*fz-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy-ry*fx;
  basis={pos:pos,x:{x:rx,y:ry,z:rz},y:{x:ux,y:uy,z:uz},z:{x:fx,y:fy,z:fz}};
}
function project(x,y,z){
  var px=x-basis.pos.x,py=y-basis.pos.y,pz=z-basis.pos.z;
  var vz=px*basis.z.x+py*basis.z.y+pz*basis.z.z;
  if(vz<1.0)return null;
  var vx=px*basis.x.x+py*basis.x.y+pz*basis.x.z;
  var vy=px*basis.y.x+py*basis.y.y+pz*basis.y.z;
  var s=focal/vz;
  return {x:W*.5+vx*s,y:H*.5-vy*s,s:s,vz:vz};
}
function projPts(pts){
  var out=[];
  for(var i=0;i<pts.length;i++){
    var p=project(pts[i][0],pts[i][1],pts[i][2]);
    if(!p)return null;
    out.push(p);
  }
  return out;
}
function unproject(sx,sy,planeY){
  var d={
    x:basis.x.x*(sx-W*.5)/focal+basis.y.x*(H*.5-sy)/focal+basis.z.x,
    y:basis.x.y*(sx-W*.5)/focal+basis.y.y*(H*.5-sy)/focal+basis.z.y,
    z:basis.x.z*(sx-W*.5)/focal+basis.y.z*(H*.5-sy)/focal+basis.z.z
  };
  if(Math.abs(d.y)<1e-4)return null;
  var t=(planeY-basis.pos.y)/d.y;
  if(t<0)return null;
  return {x:basis.pos.x+d.x*t,z:basis.pos.z+d.z*t};
}
function depthOf(x,y,z){
  return (x-basis.pos.x)*basis.z.x+(y-basis.pos.y)*basis.z.y+(z-basis.pos.z)*basis.z.z;
}

function box(x0,x1,y0,y1,z0,z1,cTop,cSide,cFront){
  return [
    {p:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],c:cTop},
    {p:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],c:cFront},
    {p:[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],c:cSide},
    {p:[[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]],c:cSide},
    {p:[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],c:cFront}
  ];
}
function quad(p,c,extra){
  var f={p:p,c:c};
  if(extra)for(var k in extra)f[k]=extra[k];
  return f;
}
function drawFaces(faces){
  var list=[],i,j,f,pts,cx,cy,cz;
  for(i=0;i<faces.length;i++){
    f=faces[i];
    cx=0;cy=0;cz=0;
    for(j=0;j<f.p.length;j++){cx+=f.p[j][0];cy+=f.p[j][1];cz+=f.p[j][2]}
    cx/=f.p.length;cy/=f.p.length;cz/=f.p.length;
    list.push({f:f,d:depthOf(cx,cy,cz)});
  }
  list.sort(function(a,b){return b.d-a.d});
  for(i=0;i<list.length;i++){
    f=list[i].f;
    pts=projPts(f.p);
    if(!pts)continue;
    ctx.beginPath();
    ctx.moveTo(pts[0].x,pts[0].y);
    for(j=1;j<pts.length;j++)ctx.lineTo(pts[j].x,pts[j].y);
    ctx.closePath();
    ctx.fillStyle=f.c;
    ctx.fill();
    if(f.edge){ctx.strokeStyle=f.edge;ctx.lineWidth=1;ctx.stroke()}
    if(f.strips){
      ctx.strokeStyle=f.strips.col;
      ctx.lineWidth=f.strips.w||1;
      var n=f.strips.n;
      ctx.beginPath();
      for(j=1;j<n;j++){
        var tt=j/n;
        var ax=lerp(pts[0].x,pts[3].x,tt),ay=lerp(pts[0].y,pts[3].y,tt);
        var bx=lerp(pts[1].x,pts[2].x,tt),by=lerp(pts[1].y,pts[2].y,tt);
        ctx.moveTo(ax,ay);ctx.lineTo(bx,by);
      }
      ctx.stroke();
    }
  }
}

var C={
  stone:[178,173,160],stoneDark:[150,146,134],stoneLight:[198,193,180],
  wood:[120,84,58],woodDark:[88,60,42],col:[150,62,48],colDark:[118,46,36],
  green:[84,102,72],roof:[60,66,68],roofD:[46,51,53],roofL:[78,86,88]
};

var TEMPLE,PAGODA,LANTERNS=[],TREES=[],ROCKS=[];

function buildLantern(x,z){
  var f=[];
  f=f.concat(box(x-.30,x+.30,0,.20,z-.30,z+.30,shade(C.stone,1.02),shade(C.stone,.86),shade(C.stone,.94)));
  f=f.concat(box(x-.12,x+.12,.20,1.00,z-.12,z+.12,shade(C.stone,1.0),shade(C.stone,.82),shade(C.stone,.90)));
  f=f.concat(box(x-.34,x+.34,1.00,1.10,z-.34,z+.34,shade(C.stone,1.04),shade(C.stone,.88),shade(C.stone,.96)));
  f.push(quad([[x-.28,1.10,z-.28],[x+.28,1.10,z-.28],[x+.28,1.52,z-.28],[x-.28,1.52,z-.28]],'rgba(255,206,132,0.80)'));
  f.push(quad([[x+.28,1.10,z-.28],[x+.28,1.10,z+.28],[x+.28,1.52,z+.28],[x+.28,1.52,z-.28]],'rgba(244,186,110,0.62)'));
  f.push(quad([[x-.28,1.10,z+.28],[x+.28,1.10,z+.28],[x+.28,1.52,z+.28],[x-.28,1.52,z+.28]],'rgba(238,178,102,0.50)'));
  f.push(quad([[x-.30,1.52,z-.30],[x+.30,1.52,z-.30],[x,1.72,z]],shade(C.stoneDark,1.06)));
  f.push(quad([[x-.30,1.52,z+.30],[x+.30,1.52,z+.30],[x,1.72,z]],shade(C.stoneDark,.90)));
  f.push(quad([[x-.30,1.52,z-.30],[x-.30,1.52,z+.30],[x,1.72,z]],shade(C.stoneDark,.96)));
  f.push(quad([[x+.30,1.52,z-.30],[x+.30,1.52,z+.30],[x,1.72,z]],shade(C.stoneDark,.86)));
  return {faces:f,cx:x,cy:0.9,cz:z};
}

var spriteCache={};
function makePine(seed){
  var key='pine'+seed;
  if(spriteCache[key])return spriteCache[key];
  var w=300,h=460;
  var cv=createAuxiliaryCanvas();cv.width=w;cv.height=h;
  var g=cv.getContext('2d'),R=rnd(seed*733+19),i,j;
  var tx=w*0.5;
  g.strokeStyle='#3F3427';g.lineWidth=13;g.lineCap='round';
  g.beginPath();g.moveTo(tx,h-6);g.quadraticCurveTo(tx+8,h*0.55,tx-4,86);g.stroke();
  g.strokeStyle='#57483A';g.lineWidth=7;
  g.beginPath();g.moveTo(tx-1,h-10);g.quadraticCurveTo(tx+6,h*0.55,tx-6,90);g.stroke();
  function mass(cx,cy,rx,ry,rot){
    g.save();g.translate(cx,cy);g.rotate(rot);
    g.fillStyle='#2C4434';
    g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.fill();
    g.fillStyle='#3A5742';
    g.beginPath();g.ellipse(-rx*0.16,-ry*0.26,rx*0.72,ry*0.66,0,0,TAU);g.fill();
    g.fillStyle='rgba(120,160,120,0.20)';
    g.beginPath();g.ellipse(-rx*0.34,-ry*0.42,rx*0.40,ry*0.34,0,0,TAU);g.fill();
    g.restore();
  }
  var layers=[[86,108,34],[150,122,38],[230,140,42],[310,152,44],[386,150,40]];
  for(i=0;i<layers.length;i++){
    var ly=layers[i];
    mass(tx+(R()-.5)*16,ly[0],ly[1],ly[2],(R()-.5)*.10);
    for(j=0;j<2;j++){
      var side=j?1:-1;
      mass(tx+side*(38+R()*30),ly[0]+26+R()*22,(52+R()*26),(20+R()*10),side*(.18+R()*.10));
    }
  }
  mass(tx-4,54,42,26,0);
  spriteCache[key]=cv;
  return cv;
}
function makeRock(seed){
  var key='rock'+seed;if(spriteCache[key])return spriteCache[key];
  var cv=createAuxiliaryCanvas();cv.width=140;cv.height=110;
  var g=cv.getContext('2d');
  g.fillStyle='#8C8A7E';
  g.beginPath();
  g.moveTo(12,96);g.quadraticCurveTo(6,58,40,38);
  g.quadraticCurveTo(78,16,110,42);g.quadraticCurveTo(134,66,126,96);
  g.closePath();g.fill();
  g.fillStyle='#A5A296';
  g.beginPath();
  g.moveTo(30,64);g.quadraticCurveTo(56,34,92,38);
  g.quadraticCurveTo(112,44,104,66);g.quadraticCurveTo(70,54,30,64);
  g.closePath();g.fill();
  g.fillStyle='rgba(70,74,62,0.28)';
  g.beginPath();g.ellipse(86,86,38,14,0,0,TAU);g.fill();
  spriteCache[key]=cv;return cv;
}

function initScene(){
  TEMPLE=buildTemple();
  PAGODA=buildPagoda();
  LANTERNS=[buildLantern(-5.6,-2.2),buildLantern(5.6,-2.2),buildLantern(-5.6,3.8),buildLantern(5.6,3.8)];
  var tp=[[-11.5,-4.5,1.05],[-12.6,1.2,1.15],[-10.2,6.6,0.95],[11.4,-3.8,1.1],
          [12.8,1.8,1.0],[10.1,6.9,0.92],[-9.4,-12.2,1.2],[9.6,-13.0,1.18],
          [-3.6,-16.4,1.0],[3.9,-16.8,1.04],[0.4,-19.6,1.24],[-13.6,-8.4,0.95],
          [13.9,-9.2,0.98]];
  for(var i=0;i<tp.length;i++){
    TREES.push({x:tp[i][0],z:tp[i][1],sc:tp[i][2],sp:makePine(i%4+1)});
  }
  var rp=[[-7.2,3.4],[-3.9,6.9],[8.6,4.2],[-9.6,-1.0],[6.4,7.8]];
  for(i=0;i<rp.length;i++)ROCKS.push({x:rp[i][0],z:rp[i][1],sc:.55+(i%3)*.16,sp:makeRock(i+1)});
}

var PAL={robe:'#EFEDE3',robeD:'#CFCBBD',robeS:'#B4AFA0',
  skin:'#F7D8B8',skinD:'#E3B992',sash:'#8F8674',shoe:'#6F695D'};

function drawMonk(g,sx,sy,H,face,walk,P){
  var u=H/100;
  P=P||{};
  var pray=P.pray||0,bow=P.bow||0,sit=P.sit||0,beads=P.beads||0,beadPhase=P.beadPhase||0;
  g.save();
  g.translate(sx,sy);
  var bob=Math.sin(walk*2)*1.4*u;
  var sway=Math.sin(walk)*1.1*u;
  g.translate(sway,-bob);
  g.scale(1,1-bow*0.36);
  if(sit>0.01)g.scale(1.06,1-sit*0.34);
  var dirSign=face==='left'?-1:face==='right'?1:0;
  var isBack=face==='back';

  if(sit<=0.02){
    var lp=Math.sin(walk)*5*u;
    g.fillStyle=PAL.shoe;
    g.beginPath();g.ellipse(-7*u,-2*u-lp,5.4*u,3.4*u,0,0,TAU);g.fill();
    g.beginPath();g.ellipse(7*u,-2*u+lp,5.4*u,3.4*u,0,0,TAU);g.fill();
  }

  var wTop=13*u,wBot=(19+sit*16)*u;
  g.beginPath();
  g.moveTo(-wTop,-42*u);
  g.quadraticCurveTo(-wBot*1.02,-14*u,-wBot,-4*u);
  g.quadraticCurveTo(0,-1.2*u,wBot,-4*u);
  g.quadraticCurveTo(wBot*1.02,-14*u,wTop,-42*u);
  g.closePath();
  g.fillStyle=PAL.robe;g.fill();
  g.save();g.clip();
  var grd=g.createLinearGradient(-wBot,-10*u,wBot,-10*u);
  grd.addColorStop(0,'rgba(120,112,96,0.16)');
  grd.addColorStop(.38,'rgba(255,255,255,0.10)');
  grd.addColorStop(1,'rgba(110,102,88,0.22)');
  g.fillStyle=grd;g.fillRect(-wBot,-46*u,wBot*2,46*u);
  g.restore();
  g.strokeStyle='rgba(150,142,126,0.35)';g.lineWidth=1*u;
  g.beginPath();g.moveTo(-3*u,-38*u);g.quadraticCurveTo(-6*u,-20*u,-8*u,-6*u);g.stroke();
  g.beginPath();g.moveTo(4*u,-38*u);g.quadraticCurveTo(7*u,-20*u,9*u,-6*u);g.stroke();

  g.beginPath();
  g.moveTo(-12*u,-64*u);
  g.quadraticCurveTo(-13.5*u,-52*u,-11.5*u,-40*u);
  g.lineTo(11.5*u,-40*u);
  g.quadraticCurveTo(13.5*u,-52*u,12*u,-64*u);
  g.quadraticCurveTo(0,-67*u,-12*u,-64*u);
  g.closePath();
  g.fillStyle=PAL.robe;g.fill();
  g.strokeStyle='rgba(140,132,116,0.30)';g.lineWidth=1.1*u;g.stroke();

  g.fillStyle=PAL.sash;
  g.beginPath();g.moveTo(-12*u,-46*u);g.lineTo(12*u,-46*u);
  g.lineTo(12*u,-40.5*u);g.lineTo(-12*u,-40.5*u);g.closePath();g.fill();
  g.fillStyle='rgba(255,255,255,0.12)';
  g.fillRect(-12*u,-47.4*u,24*u,1.4*u);

  if(!isBack){
    g.strokeStyle='rgba(120,112,96,0.45)';g.lineWidth=1.5*u;
    g.beginPath();
    g.moveTo(-6.4*u,-65*u);g.lineTo(0,-56*u);g.lineTo(6.4*u,-65*u);
    g.stroke();
  }else{
    g.strokeStyle='rgba(130,122,106,0.40)';g.lineWidth=1.4*u;
    g.beginPath();g.moveTo(0,-65*u);g.lineTo(0,-41*u);g.stroke();
  }

  var shY=-60*u,shX=11.5*u,hands;
  if(pray>0.02){
    var hx=lerp(14*u,2.8*u,pray),hy=lerp(-40*u,-52*u,pray);
    hands=[[-hx,hy],[hx,hy]];
  }else if(beads>0.02){
    hands=[[-7*u,-43*u],[7*u,-43*u+Math.sin(beadPhase)*2*u]];
  }else if(sit>0.5){
    hands=[[-6*u,-38*u],[6*u,-38*u]];
  }else{
    var sw=Math.sin(walk)*3.4*u;
    hands=[[-14*u,-38*u+sw],[14*u,-38*u-sw]];
  }
  g.strokeStyle=PAL.robeS;g.lineCap='round';g.lineWidth=4.4*u;
  g.beginPath();
  g.moveTo(-shX,shY);
  g.quadraticCurveTo(hands[0][0]-1*u,hands[0][1]+7*u,hands[0][0],hands[0][1]);
  g.stroke();
  g.beginPath();
  g.moveTo(shX,shY);
  g.quadraticCurveTo(hands[1][0]+1*u,hands[1][1]+7*u,hands[1][0],hands[1][1]);
  g.stroke();
  g.fillStyle=PAL.robeD;
  g.beginPath();g.arc(hands[0][0],hands[0][1],3.2*u,0,TAU);g.fill();
  g.beginPath();g.arc(hands[1][0],hands[1][1],3.2*u,0,TAU);g.fill();
  g.fillStyle=PAL.skin;
  g.beginPath();g.arc(hands[0][0],hands[0][1]+1*u,2.6*u,0,TAU);g.fill();
  g.beginPath();g.arc(hands[1][0],hands[1][1]+1*u,2.6*u,0,TAU);g.fill();
  if(pray>0.5){
    g.fillStyle='rgba(255,246,214,'+(0.55*pray).toFixed(2)+')';
    g.beginPath();g.arc(0,-51*u,11*u*pray,0,TAU);g.fill();
  }
  if(beads>0.02){
    g.save();g.globalAlpha=clamp(beads*2,0,1);
    g.strokeStyle='#76523A';g.lineWidth=1.2*u;
    g.beginPath();g.ellipse(0,-37*u,11*u,8*u,0,0,TAU);g.stroke();
    for(var bi=0;bi<12;bi++){
      var ba=bi*TAU/12+beadPhase;
      g.fillStyle=bi===0?'#D1AC68':'#886145';
      g.beginPath();g.arc(Math.cos(ba)*11*u,-37*u+Math.sin(ba)*8*u,2.1*u,0,TAU);g.fill();
    }
    g.restore();
  }

  g.fillStyle=PAL.skinD;
  g.fillRect(-4*u,-68*u,8*u,6*u);

  var hyy=-80*u-bow*2*u,hxx=dirSign*3*u*bow;
  g.save();
  g.translate(hxx,hyy);
  g.fillStyle=PAL.skinD;
  if(!isBack){
    g.beginPath();g.ellipse(-18.5*u,1*u,3.2*u,5*u,0,0,TAU);g.fill();
    g.beginPath();g.ellipse(18.5*u,1*u,3.2*u,5*u,0,0,TAU);g.fill();
  }
  g.beginPath();g.ellipse(0,0,18.4*u,18.8*u,0,0,TAU);
  g.fillStyle=PAL.skin;g.fill();
  var hg=g.createRadialGradient(-6*u,-7*u,2*u,0,0,22*u);
  hg.addColorStop(0,'rgba(255,244,224,0.85)');
  hg.addColorStop(.55,'rgba(255,244,224,0.10)');
  hg.addColorStop(1,'rgba(190,140,100,0.22)');
  g.fillStyle=hg;
  g.beginPath();g.ellipse(0,0,18.4*u,18.8*u,0,0,TAU);g.fill();
  g.fillStyle='rgba(255,255,250,0.34)';
  g.beginPath();g.ellipse(-6*u,-9*u,7.6*u,4.6*u,-0.4,0,TAU);g.fill();

  if(!isBack){
    g.fillStyle='#3A2F26';
    if(face==='front'){
      g.beginPath();g.ellipse(-6.6*u,1.4*u,1.9*u,2.5*u,0,0,TAU);g.fill();
      g.beginPath();g.ellipse(6.6*u,1.4*u,1.9*u,2.5*u,0,0,TAU);g.fill();
      g.fillStyle='rgba(255,255,255,0.9)';
      g.beginPath();g.arc(-7.2*u,0.5*u,0.7*u,0,TAU);g.fill();
      g.beginPath();g.arc(6.0*u,0.5*u,0.7*u,0,TAU);g.fill();
      g.strokeStyle='rgba(186,120,104,0.75)';g.lineWidth=1.2*u;
      g.beginPath();g.moveTo(-1.8*u,8.2*u);g.quadraticCurveTo(0,9.6*u,1.8*u,8.2*u);g.stroke();
      g.fillStyle='rgba(226,150,134,0.26)';
      g.beginPath();g.ellipse(-11.5*u,6.4*u,4.2*u,2.8*u,0,0,TAU);g.fill();
      g.beginPath();g.ellipse(11.5*u,6.4*u,4.2*u,2.8*u,0,0,TAU);g.fill();
    }else{
      var sd=dirSign>=0?1:-1;
      g.beginPath();g.ellipse(sd*7*u,1.4*u,1.9*u,2.5*u,0,0,TAU);g.fill();
      g.fillStyle='rgba(255,255,255,0.9)';
      g.beginPath();g.arc(sd*6.4*u,0.5*u,0.7*u,0,TAU);g.fill();
      g.fillStyle='rgba(226,150,134,0.26)';
      g.beginPath();g.ellipse(sd*11*u,6.6*u,3.4*u,2.4*u,0,0,TAU);g.fill();
    }
  }else{
    g.fillStyle='rgba(200,150,110,0.20)';
    g.beginPath();g.ellipse(0,10*u,10*u,4.6*u,0,0,TAU);g.fill();
  }
  g.restore();
  g.restore();
}

var player={x:0,z:5.6,vx:0,vz:0,face:'back',walk:0,moving:false,
  pray:0,bowAmt:0,bowT:0,sit:0,sitGoal:0,beads:0,fishAnim:0,beadPhase:0,beadGoal:0};
var npcs=[],NPC_NAMES=['慧然','一空','明照','见山','守一','寂林','无尘','闻钟'];

function initNPCs(){
  var sitPos=[
    {x:-3.2,z:-1.4,face:'back'},{x:-1.1,z:-2.2,face:'back'},
    {x:1.4,z:-2.0,face:'back'},{x:3.5,z:-1.3,face:'back'},
    {x:-6.4,z:1.6,face:'front'},{x:6.6,z:2.2,face:'front'}
  ];
  var i;
  for(i=0;i<sitPos.length;i++){
    npcs.push({x:sitPos[i].x,z:sitPos[i].z,face:sitPos[i].face,sit:1,sitGoal:1,
      walk:.6+i,breath:i*1.4,name:NPC_NAMES[i],kind:'sit',
      bowAmt:0,pray:0,scale:.97+((i*37)%7)/100});
  }
  var walkPos=[
    {x:-1.2,z:3.4,tz:-5.4,face:'back',sp:.55},
    {x:2.4,z:-5.0,tz:5.2,face:'front',sp:.45},
    {x:-4.8,z:5.6,tz:-3.0,face:'back',sp:.40}
  ];
  for(i=0;i<walkPos.length;i++){
    var w=walkPos[i];
    npcs.push({x:w.x,z:w.z,tx:w.x,tz:w.tz,face:w.face,sit:0,sitGoal:0,
      walk:i*1.7,breath:i,sp:w.sp,name:NPC_NAMES[(i+5)%NPC_NAMES.length],kind:'walk',
      bowAmt:0,pray:0,scale:.95+((i*53)%9)/100});
  }
}

var smoke=[],motes=[],ripples=[];
function spawnSmoke(x,z,amount){
  for(var i=0;i<amount;i++){
    smoke.push({x:x+(Math.random()-.5)*.28,y:.9+Math.random()*.2,z:z+(Math.random()-.5)*.28,
      vx:(Math.random()-.5)*.10,vy:.16+Math.random()*.16,vz:(Math.random()-.5)*.10,
      life:0,max:4.5+Math.random()*3,size:.10+Math.random()*.13,ph:Math.random()*TAU});
  }
}
function initMotes(){
  var R=rnd(6060);
  for(var i=0;i<44;i++){
    motes.push({a:R()*TAU,r:2+R()*11,h:.3+R()*3.4,ph:R()*TAU,sp:.10+R()*.16,
      size:.5+R()*1.6,warm:R()>.55});
  }
}


var started=true,soundOn=true,autoBow=false,ambientTime=0;
var counters={bow:0,beads:0},counterTime=0,counterLabel='',counterValue=0;
function toast(message){if(typeof env.onToast==='function')env.onToast(message)}
function emitTone(kind,frequency,duration,gain,extra){if(paused||disposed||!soundOn||typeof env.playTone!=='function')return;env.playTone(Object.assign({kind:kind,frequency:frequency,duration:duration,gain:gain},extra||{}))}
function bellTone(mul){emitTone('bell',132,6,.14*(mul||1))}
function chime(){emitTone('chime',783.99,1.9,.026)}
function birdCall(){emitTone('bird',2700,.2,.02)}
function woodFish(){emitTone('woodfish',340,.26,.13,{endFrequency:180})}
function beadClick(){emitTone('bead',1660,.09,.03)}
function prayTone(){emitTone('pray',523.25,1.7,.04)}
function paintCounter(value,label){counterValue=value;counterLabel=label;counterTime=3.2}
function clearRituals(){player.pray=0;player.bowT=0;player.bowAmt=0;player.beads=0;player.fishAnim=0}
function standUp(){player.sitGoal=0;player.sit=0}
function doPray(){if(paused||disposed)return;clearRituals();player.pray=1;prayTone();toast('合掌 · 静一会儿')}
function doBow(){if(paused||disposed||player.bowT>0)return;clearRituals();standUp();player.bowT=1;counters.bow++;if(counters.bow%108===0){bellTone(1.1);toast('一零八拜 · 圆满')}else woodFish();spawnSmoke(player.x,player.z+.3,2);paintCounter((counters.bow-1)%108+1,'拜');ripples.push({x:player.x,z:player.z,t:0})}
function doFish(){if(paused||disposed)return;clearRituals();player.fishAnim=1;woodFish();ripples.push({x:player.x,z:player.z-.4,t:0});toast('木鱼 · 一声')}
function doBeads(){if(paused||disposed)return;clearRituals();counters.beads++;player.beads=1;player.beadGoal+=TAU/12;beadClick();paintCounter((counters.beads-1)%108+1,'珠');if(counters.beads%108===0){bellTone(.7);toast('一百零八颗 · 放下')}}
function toggleSit(){if(paused||disposed)return;clearRituals();player.sitGoal=player.sitGoal>.5?0:1;if(player.sitGoal>.5){toast('静坐 · 什么都不做');chime()}}
var keys={},drag=null,stick=null,pointers=new Map(),pinch=null;
function clearInput(){keys={};drag=null;stick=null;pinch=null;pointers.clear()}
function pinchDistance(){var ps=Array.from(pointers.values());return Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y)||1}
function validTouch(point){return point&&Number.isFinite(point.x)&&Number.isFinite(point.y)}
function input(event){
 if(disposed||paused||!event)return;
 if(event.type==='cancel'){clearInput();return}
 if(event.type==='key'){if(typeof event.key==='string')keys[event.key.toLowerCase()]=event.down===true;return}
 var changed=(event.changedTouches||[]).filter(validTouch),all=(event.touches||[]).filter(validTouch),i,p;
 if(event.type==='start'){
  for(i=0;i<changed.length;i++){p=changed[i];pointers.set(p.id,{x:p.x,y:p.y})}
  if(pointers.size>1){drag=null;stick=null;pinch={distance:pinchDistance(),zoom:camGoal.dist};return}
  p=changed[0];if(!p)return;if(p.x<W*.42)stick={ox:p.x,oy:p.y,x:p.x,y:p.y,id:p.id};else drag={x:p.x,y:p.y,id:p.id};
 }else if(event.type==='move'){
  for(i=0;i<all.length;i++){p=all[i];if(pointers.has(p.id))pointers.set(p.id,{x:p.x,y:p.y})}
  if(pinch){if(pointers.size>1)camGoal.dist=clamp(pinch.zoom*pinch.distance/pinchDistance(),9,26);return}
  for(i=0;i<changed.length;i++){p=changed[i];if(stick&&p.id===stick.id){stick.x=p.x;stick.y=p.y}if(drag&&p.id===drag.id){camGoal.yaw=clamp(camGoal.yaw-(p.x-drag.x)*.0045,-.85,.85);camGoal.pitch=clamp(camGoal.pitch+(p.y-drag.y)*.0026,.16,.72);drag.x=p.x;drag.y=p.y}}
 }else if(event.type==='end'){
  for(i=0;i<changed.length;i++){p=changed[i];pointers.delete(p.id);if(stick&&p.id===stick.id)stick=null;if(drag&&p.id===drag.id)drag=null}
  if(!all.length)clearInput();else if(pinch&&pointers.size===0)pinch=null;
 }
}
function stickVec(){if(!stick)return{x:0,y:0};var dx=stick.x-stick.ox,dy=stick.y-stick.oy,l=Math.hypot(dx,dy);if(l<10)return{x:0,y:0};var m=Math.min(1,l/62);return{x:dx/l*m,y:dy/l*m}}
function update(dt){
  if(!started||paused||disposed)return;
 dt=clamp(Number.isFinite(dt)?dt:0,0,.1);tNow+=dt;
 if(autoBow&&player.bowT<=0)doBow();counterTime=Math.max(0,counterTime-dt);ambientTime+=dt;if(ambientTime>10){ambientTime=0;chime()}
  var ix=0,iz=0;
  if(keys['w']||keys['arrowup'])iz-=1;
  if(keys['s']||keys['arrowdown'])iz+=1;
  if(keys['a']||keys['arrowleft'])ix-=1;
  if(keys['d']||keys['arrowright'])ix+=1;
  var sv=stickVec();
  ix+=sv.x;iz+=sv.y;
  var il=Math.hypot(ix,iz);
  if(il>1){ix/=il;iz/=il}

  var camF={x:-Math.sin(cam.yaw),z:-Math.cos(cam.yaw)};
  var camR={x:-camF.z,z:camF.x};
  var wx=ix*camR.x+(-iz)*camF.x;
  var wz=ix*camR.z+(-iz)*camF.z;

  if(Math.hypot(wx,wz)>.05&&player.sitGoal>.5)standUp();
  var speed=3.1;
  player.vx=wx*speed;player.vz=wz*speed;
  player.moving=Math.hypot(wx,wz)>.05;
  if(player.moving){
    player.x+=player.vx*dt;
    player.z+=player.vz*dt;
    player.walk+=dt*9*Math.min(1,Math.hypot(wx,wz));
    var fx=player.vx*camR.x+player.vz*camR.z;
    var fz=player.vx*camF.x+player.vz*camF.z;
    if(Math.abs(fx)>Math.abs(fz)*.9)player.face=fx>0?'right':'left';
    else player.face=fz>0?'back':'front';
    clearRituals();autoBow=false;
    if(player.sitGoal>.5){
      player.sitGoal=0;
    }
  }else{
    player.walk+=dt*1.4;
  }
  player.x=clamp(player.x,-8.6,8.6);
  player.z=clamp(player.z,-8.2,7.4);

  player.sit+=(player.sitGoal-player.sit)*Math.min(1,dt*4.5);
  player.pray=Math.max(0,player.pray-dt*.7);
  if(player.bowT>0)player.bowT=Math.max(0,player.bowT-dt*1.9);
  player.bowAmt=player.bowT>0?Math.sin((1-player.bowT)*Math.PI):0;
  player.fishAnim=Math.max(0,player.fishAnim-dt*3.2);
  player.beads=Math.max(0,player.beads-dt*.45);
  player.beadPhase+=(player.beadGoal-player.beadPhase)*Math.min(1,dt*12);

  camGoal.tx=player.x*.62;
  camGoal.tz=player.z*.62+1.4;
  var k=1-Math.pow(.0009,dt);
  cam.yaw+=(camGoal.yaw-cam.yaw)*k;
  cam.pitch+=(camGoal.pitch-cam.pitch)*k;
  cam.dist+=(camGoal.dist-cam.dist)*k;
  cam.tx+=(camGoal.tx-cam.tx)*k;
  cam.ty+=(camGoal.ty-cam.ty)*k;
  cam.tz+=(camGoal.tz-cam.tz)*k;

  for(var i=0;i<npcs.length;i++){
    var n=npcs[i];
    n.breath+=dt;
    if(n.kind==='walk'){
      var dx=n.tx-n.x,dz=n.tz-n.z,d=Math.hypot(dx,dz);
      if(d<.15){
        n.tz=n.tz<-1?5.4:-6.2;
        n.face=n.tz<-1?'back':'front';
      }else{
        n.x+=dx/d*n.sp*dt;n.z+=dz/d*n.sp*dt;
        n.walk+=dt*6.5*n.sp;
        n.face=dz<0?'back':'front';
      }
    }else{
      if(Math.random()<dt*.035)n.bowAmt=1;
      if(n.bowAmt>0)n.bowAmt=Math.max(0,n.bowAmt-dt*.9);
    }
  }

  for(i=smoke.length-1;i>=0;i--){
    var s=smoke[i];
    s.life+=dt;
    s.x+=s.vx*dt+Math.sin(tNow*.6+s.ph)*.06*dt;
    s.y+=s.vy*dt;
    s.z+=s.vz*dt;
    if(s.life>s.max)smoke.splice(i,1);
  }
  for(i=ripples.length-1;i>=0;i--){
    ripples[i].t+=dt*1.8;
    if(ripples[i].t>1)ripples.splice(i,1);
  }
  if(Math.random()<dt*1.4)spawnSmoke(0,-7.9,1);
}

var vignette=null;
function buildVignette(){
  if(vignette){vignette.width=0;vignette.height=0;auxiliaryCanvases.delete(vignette)}
  vignette=createAuxiliaryCanvas();
  vignette.width=Math.max(2,Math.round(W));vignette.height=Math.max(2,Math.round(H));
  var g=vignette.getContext('2d');
  var grd=g.createRadialGradient(W*.5,H*.46,Math.min(W,H)*.26,W*.5,H*.52,Math.max(W,H)*.80);
  grd.addColorStop(0,'rgba(60,48,32,0)');
  grd.addColorStop(.72,'rgba(60,48,32,0.05)');
  grd.addColorStop(1,'rgba(48,38,26,0.30)');
  g.fillStyle=grd;g.fillRect(0,0,W,H);
}

function drawSky(){
  var g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#8CA3B4');
  g.addColorStop(.34,'#B8C4C2');
  g.addColorStop(.62,'#E4DCC8');
  g.addColorStop(.82,'#F6E2C2');
  g.addColorStop(1,'#F0D8B4');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);

  var sun=project(2.5,7,-60);
  if(sun){
    var rg=ctx.createRadialGradient(sun.x,sun.y,4,sun.x,sun.y,Math.max(W,H)*.44);
    rg.addColorStop(0,'rgba(255,232,186,0.75)');
    rg.addColorStop(.3,'rgba(255,226,178,0.30)');
    rg.addColorStop(1,'rgba(255,226,178,0)');
    ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
  }
  var R=rnd(9137);
  for(var i=0;i<5;i++){
    var cx=((R()*1.5-.25)*W+(tNow*(2.2+i*1.3)))%(W*1.5)-W*.25;
    var cy=H*(.08+R()*.26);
    var s=(.8+R()*.9)*clamp(W/1200,.6,1.2);
    ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);
    ctx.fillStyle='rgba(252,246,234,0.50)';
    var blobs=[[0,0,52],[-52,12,36],[52,10,40],[18,-20,38],[-24,-16,32]];
    for(var k=0;k<blobs.length;k++){
      ctx.beginPath();ctx.arc(blobs[k][0],blobs[k][1],blobs[k][2],0,TAU);ctx.fill();
    }
    ctx.restore();
  }
}
function drawHills(){
  var horizon=project(0,0,-400);
  if(!horizon)return;
  var hy=horizon.y;
  var layers=[
    {col:'rgba(120,138,132,0.34)',amp:74,off:0,seed:31},
    {col:'rgba(94,116,108,0.42)',amp:54,off:26,seed:77},
    {col:'rgba(74,96,84,0.52)',amp:34,off:48,seed:113}
  ];
  for(var l=0;l<layers.length;l++){
    var L=layers[l],R=rnd(L.seed);
    var base=hy-L.off;
    ctx.beginPath();
    ctx.moveTo(-40,H+40);
    ctx.lineTo(-40,base+20);
    var step=W/9,ph=R()*TAU;
    for(var x=-40;x<=W+40;x+=step){
      var hh=Math.sin(x*.0042+L.seed)*L.amp*.5+Math.sin(x*.0016+ph)*L.amp*.7;
      ctx.lineTo(x,base-hh*.55);
    }
    ctx.lineTo(W+40,H+40);
    ctx.closePath();
    ctx.fillStyle=L.col;ctx.fill();
  }
  var mh=Math.min(H*.30,230);
  var mg=ctx.createLinearGradient(0,hy-mh,0,hy+50);
  mg.addColorStop(0,'rgba(246,236,220,0)');
  mg.addColorStop(.55,'rgba(246,236,220,0.42)');
  mg.addColorStop(.82,'rgba(242,230,210,0.66)');
  mg.addColorStop(1,'rgba(240,226,204,0.24)');
  ctx.fillStyle=mg;ctx.fillRect(0,hy-mh,W,mh+50);
}
function drawGround(){
  var far=project(0,0,-40),near=project(0,0,24);
  var lftF=project(-40,0,-40),rgtF=project(40,0,-40);
  var lftN=project(-40,0,24),rgtN=project(40,0,24);
  if(far&&near&&lftF&&rgtF&&lftN&&rgtN){
    var g=ctx.createLinearGradient(0,far.y,0,near.y);
    g.addColorStop(0,'#6F7A5C');
    g.addColorStop(.35,'#5E6A4E');
    g.addColorStop(1,'#4E5942');
    ctx.beginPath();
    ctx.moveTo(lftF.x,lftF.y);ctx.lineTo(rgtF.x,rgtF.y);
    ctx.lineTo(rgtN.x,rgtN.y);ctx.lineTo(lftN.x,lftN.y);
    ctx.closePath();
    ctx.fillStyle=g;ctx.fill();
  }

  var x0=-10.2,z0=-9.6,cell=1.28;
  var nx=16,nz=14;
  for(var j=0;j<nz;j++){
    for(var i=0;i<nx;i++){
      var sx=x0+i*cell,sz=z0+j*cell;
      var n=fbm(sx*.35+9,sz*.35-3);
      var fade=clamp(1-Math.max(0,Math.abs(sx)/10.2-.82)*6,0,1);
      if(fade<=.01)continue;
      var r=lerp(168,190,n),gg=lerp(163,183,n),b=lerp(150,170,n);
      var moss=Math.max(0,fbm(sx*.6-14,sz*.6+7)-.55)*2.2;
      r=lerp(r,110,moss*.55);gg=lerp(gg,128,moss*.55);b=lerp(b,86,moss*.55);
      var gp=.05;
      var P=projPts([
        [sx+gp,0,sz+gp],[sx+cell-gp,0,sz+gp],
        [sx+cell-gp,0,sz+cell-gp],[sx+gp,0,sz+cell-gp]
      ]);
      if(!P)continue;
      ctx.globalAlpha=fade;
      ctx.beginPath();
      ctx.moveTo(P[0].x,P[0].y);
      for(var q=1;q<4;q++)ctx.lineTo(P[q].x,P[q].y);
      ctx.closePath();
      ctx.fillStyle='rgb('+(r|0)+','+(gg|0)+','+(b|0)+')';
      ctx.fill();
    }
  }
  ctx.globalAlpha=1;

  for(var j2=0;j2<13;j2++){
    var pz=-9.0+j2*1.32;
    var px=Math.sin(j2*.7)*.16;
    var P2=projPts([[px-1.05,0,pz],[px+1.05,0,pz],[px+1.05,0,pz+1.05],[px-1.05,0,pz+1.05]]);
    if(!P2)continue;
    ctx.beginPath();
    ctx.moveTo(P2[0].x,P2[0].y);
    for(var q2=1;q2<4;q2++)ctx.lineTo(P2[q2].x,P2[q2].y);
    ctx.closePath();
    ctx.fillStyle='rgba(206,199,182,0.34)';
    ctx.fill();
  }
}

function render(){
  updateBasis();
  drawSky();
  drawHills();
  drawGround();

  var list=[],i,p;

  list.push({d:depthOf(TEMPLE.cx,TEMPLE.cy,TEMPLE.cz),faces:TEMPLE.faces});
  list.push({d:depthOf(PAGODA.cx,PAGODA.cy,PAGODA.cz),faces:PAGODA.faces});
  for(i=0;i<LANTERNS.length;i++){
    var L=LANTERNS[i];
    list.push({d:depthOf(L.cx,L.cy,L.cz),faces:L.faces});
  }

  list.push({d:depthOf(0,2.2,-9.55),draw:function(){
    var pb=project(0,2.15,-9.55);
    if(!pb)return;
    var s=pb.s;
    var g=ctx.createRadialGradient(pb.x,pb.y-s*.30,2,pb.x,pb.y-s*.30,s*1.5);
    g.addColorStop(0,'rgba(255,214,140,0.55)');
    g.addColorStop(.45,'rgba(240,186,110,0.20)');
    g.addColorStop(1,'rgba(240,186,110,0)');
    ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(pb.x,pb.y-s*.30,s*1.5,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(246,206,132,0.85)';
    ctx.beginPath();ctx.ellipse(pb.x,pb.y-s*.34,s*.085,s*.10,0,0,TAU);ctx.fill();
    ctx.beginPath();
    ctx.moveTo(pb.x-s*.22,pb.y-s*.02);
    ctx.quadraticCurveTo(pb.x-s*.17,pb.y-s*.26,pb.x,pb.y-s*.28);
    ctx.quadraticCurveTo(pb.x+s*.17,pb.y-s*.26,pb.x+s*.22,pb.y-s*.02);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,236,190,0.55)';
    ctx.beginPath();ctx.arc(pb.x,pb.y-s*.50,s*.10,0,TAU);ctx.fill();
  }});

  for(i=0;i<TREES.length;i++){
    var t2=TREES[i];
    p=project(t2.x,0,t2.z);
    if(!p)continue;
    list.push({d:p.vz,draw:(function(tt,pp){
      return function(){
        var hh=8.4*tt.sc*pp.s,ww=hh*(300/460);
        ctx.drawImage(tt.sp,pp.x-ww*.5,pp.y-hh,ww,hh);
      };
    })(t2,p)});
  }
  for(i=0;i<ROCKS.length;i++){
    var rk=ROCKS[i];
    p=project(rk.x,0,rk.z);
    if(!p)continue;
    list.push({d:p.vz,draw:(function(r1,pp){
      return function(){
        var hh=.72*r1.sc*pp.s;
        ctx.drawImage(r1.sp,pp.x-hh*.5,pp.y-hh*.82,hh,hh);
      };
    })(rk,p)});
  }

  for(i=0;i<npcs.length;i++){
    var n=npcs[i];
    p=project(n.x,0,n.z);
    if(!p)continue;
    list.push({d:p.vz,draw:(function(nn,pp){
      return function(){monkOnScreen(nn,pp)};
    })(n,p)});
  }
  var pc=project(player.x,0,player.z);
  if(pc)list.push({d:pc.vz,draw:function(){drawPlayer(pc)}});

  list.sort(function(a,b){return b.d-a.d});
  for(i=0;i<list.length;i++){
    if(list[i].faces)drawFaces(list[i].faces);
    else if(list[i].draw)list[i].draw();
  }

  drawSmoke();
  drawRipples();
  drawMotes();
  if(vignette)ctx.drawImage(vignette,0,0,W,H);
  drawStick();
}

function monkShadow(sx,sy,s){
  var w=.62*s;
  var g=ctx.createRadialGradient(sx,sy,1,sx,sy,w*.6);
  g.addColorStop(0,'rgba(40,36,26,0.42)');
  g.addColorStop(1,'rgba(40,36,26,0)');
  ctx.fillStyle=g;
  ctx.save();ctx.translate(sx,sy);ctx.scale(1,.36);
  ctx.beginPath();ctx.arc(0,0,w*.5,0,TAU);ctx.fill();
  ctx.restore();
}
function monkOnScreen(n,p){
  var Hh=1.56*n.scale*p.s;
  monkShadow(p.x,p.y,p.s);
  drawMonk(ctx,p.x,p.y,Hh,n.face,n.walk,{pray:n.pray,bow:n.bowAmt,sit:n.sit});
}
function drawPlayer(p){
  var Hh=1.60*p.s;
  monkShadow(p.x,p.y,p.s);
  drawMonk(ctx,p.x,p.y,Hh,player.face,player.moving?player.walk:player.walk*.28,
    {pray:player.pray,bow:player.bowAmt,sit:player.sit,beads:player.beads,beadPhase:player.beadPhase});

  if(player.fishAnim>.02){
    var fx=p.x+(player.face==='left'?-.18*p.s:player.face==='right'?.18*p.s:0);
    var fy=p.y-.05*p.s,s=p.s*.34;
    ctx.globalAlpha=clamp(player.fishAnim*1.6,0,1);
    ctx.fillStyle='#6E4A32';
    ctx.beginPath();ctx.ellipse(fx,fy,s*.9,s*.42,0,0,TAU);ctx.fill();
    ctx.fillStyle='#845C3E';
    ctx.beginPath();ctx.ellipse(fx,fy-s*.12,s*.78,s*.34,0,0,TAU);ctx.fill();
    var strike=Math.sin((1-player.fishAnim)*Math.PI),tipX=fx+s*.3,tipY=fy-s*(1.15-strike*.7);
    ctx.strokeStyle='#C19B65';ctx.lineWidth=Math.max(2,p.s*.045);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(fx+s*1.5,fy-s*.95);ctx.lineTo(tipX,tipY);ctx.stroke();
    ctx.fillStyle='#9B7147';ctx.beginPath();ctx.ellipse(tipX,tipY,s*.25,s*.18,-.5,0,TAU);ctx.fill();
    ctx.globalAlpha=1;
  }
  if(player.sit>.5){
    ctx.strokeStyle='rgba(200,168,110,0.30)';
    ctx.lineWidth=1.2;
    ctx.beginPath();
    ctx.ellipse(p.x,p.y,p.s*.42,p.s*.14,0,0,TAU);
    ctx.stroke();
  }
}

function drawSmoke(){
  for(var i=0;i<smoke.length;i++){
    var s=smoke[i];
    var p=project(s.x,s.y,s.z);
    if(!p)continue;
    var t=s.life/s.max;
    var a=(1-t)*(t<.12?t/.12:1)*.28;
    var r=s.size*(1+t*2.2)*p.s;
    ctx.globalAlpha=a;
    var g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    g.addColorStop(0,'rgba(238,236,228,0.9)');
    g.addColorStop(.6,'rgba(226,222,212,0.4)');
    g.addColorStop(1,'rgba(220,216,206,0)');
    ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill();
  }
  ctx.globalAlpha=1;
}
function drawRipples(){
  for(var i=0;i<ripples.length;i++){
    var r=ripples[i];
    var p=project(r.x,.02,r.z);
    if(!p)continue;
    var a=(1-r.t)*.30;
    ctx.strokeStyle='rgba(255,238,196,'+a.toFixed(3)+')';
    ctx.lineWidth=1.6*(1-r.t)+.4;
    ctx.beginPath();
    ctx.ellipse(p.x,p.y,p.s*(.3+r.t*1.5),p.s*(.1+r.t*.5),0,0,TAU);
    ctx.stroke();
  }
}
function drawMotes(){
  for(var i=0;i<motes.length;i++){
    var m=motes[i];
    var ang=m.a+tNow*m.sp*.6;
    var x=Math.cos(ang)*m.r,z=Math.sin(ang)*m.r*.8-2;
    var y=m.h+Math.sin(tNow*.7+m.ph)*.35;
    var p=project(x,y,z);
    if(!p)continue;
    var a=.16+.20*Math.sin(tNow*1.1+m.ph);
    if(a<=.02)continue;
    ctx.fillStyle=m.warm?'rgba(255,228,170,'+a.toFixed(3)+')':'rgba(255,252,236,'+(a*.8).toFixed(3)+')';
    ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.6,m.size*p.s*.010),0,TAU);ctx.fill();
  }
}
function drawStick(){
  if(!stick)return;
  ctx.globalAlpha=.22;
  ctx.fillStyle='rgba(255,250,238,0.8)';
  ctx.beginPath();ctx.arc(stick.ox,stick.oy,38,0,TAU);ctx.fill();
  ctx.globalAlpha=.35;
  ctx.strokeStyle='rgba(255,250,238,0.9)';
  ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(stick.ox,stick.oy,38,0,TAU);ctx.stroke();
  var dx=clamp(stick.x-stick.ox,-38,38),dy=clamp(stick.y-stick.oy,-38,38);
  ctx.globalAlpha=.55;
  ctx.fillStyle='rgba(255,252,244,0.95)';
  ctx.beginPath();ctx.arc(stick.ox+dx,stick.oy+dy,15,0,TAU);ctx.fill();
  ctx.globalAlpha=1;
}


function getControls(){return[
 {id:'pray',label:'合掌',active:player.pray>0},{id:'bow',label:'礼拜',active:player.bowT>0},{id:'fish',label:'木鱼',active:player.fishAnim>0},{id:'beads',label:'念珠',active:player.beads>0},{id:'sit',label:player.sitGoal>.5?'起身':'静坐',active:player.sitGoal>.5},
 {id:'auto-bow',label:autoBow?'停止礼拜':'自动礼拜',active:autoBow,secondary:true},{id:'zoom-in',label:'近看',secondary:true},{id:'zoom-out',label:'全景',secondary:true},{id:'sound',label:soundOn?'声音开':'声音关',active:soundOn,secondary:true}]}
function activate(id){
 if(paused||disposed)return false;if(!['auto-bow','zoom-in','zoom-out','sound'].includes(id))autoBow=false;
 if(id==='pray')doPray();else if(id==='bow')doBow();else if(id==='fish')doFish();else if(id==='beads')doBeads();else if(id==='sit')toggleSit();
 else if(id==='auto-bow'){autoBow=!autoBow;if(autoBow){standUp();doBow()}else clearRituals()}
 else if(id==='zoom-in')camGoal.dist=clamp(camGoal.dist/1.2,9,26);else if(id==='zoom-out')camGoal.dist=clamp(camGoal.dist*1.2,9,26);else if(id==='sound')soundOn=!soundOn;else return false;return true;
}
function getSnapshot(){return{scene:'temple',title:'瑞丽 · 寺院庭院',designPreview:true,paused:paused,disposed:disposed,soundOn:soundOn,player:Object.assign({},player),camera:Object.assign({},cam),autoBow:autoBow,counters:Object.assign({},counters),counter:counterTime>0?{value:counterValue,label:counterLabel}:null,npcs:npcs.map(function(n){return{x:n.x,z:n.z,kind:n.kind,local:true}}),input:{pointers:pointers.size,drag:!!drag,stick:!!stick,pinch:!!pinch},time:tNow}}
function pause(){paused=true;clearInput()}
function resume(){if(!disposed)paused=false}
function dispose(){if(disposed)return;disposed=true;clearInput();for(var auxiliary of auxiliaryCanvases){auxiliary.width=0;auxiliary.height=0}auxiliaryCanvases.clear();spriteCache={};vignette=null;smoke=[];motes=[];ripples=[];TREES=[];ROCKS=[];npcs=[]}
initScene();initNPCs();initMotes();resize(env.viewport);
return{update:update,render:render,resize:resize,input:input,pause:pause,resume:resume,dispose:dispose,getSnapshot:getSnapshot,getControls:getControls,activate:activate};
}
