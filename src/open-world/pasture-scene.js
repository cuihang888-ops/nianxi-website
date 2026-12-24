import { createSheepSpriteFactory, SHEEP_COLORS, SHEEP_HATS } from "./sheep-sprites.js";

/** Canvas-only adaptation of the user-approved Mianmian pasture.
 * The host owns canvas, input, frame loop, audio, and transactional persistence.
 * Render coordinates here are local pasture coordinates, never home addresses.
 */
export function createPastureScene(env) {
'use strict';
if(!env?.canvas||typeof env.createCanvas!=='function')throw new TypeError('Pasture requires a canvas factory');
var TAU = Math.PI * 2;
function clamp(v,a,b){return v<a?a:v>b?b:v}
function lerp(a,b,t){return a+(b-a)*t}
function smooth(t){return t*t*(3-2*t)}
function rnd(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function hash2(x,y){var s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function noise2(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  var u=smooth(xf),v=smooth(yf);var a=hash2(xi,yi),b=hash2(xi+1,yi),c=hash2(xi,yi+1),d=hash2(xi+1,yi+1);
  return lerp(lerp(a,b,u),lerp(c,d,u),v)}
function fbm(x,y){var s=0,a=.5,f=1;for(var i=0;i<3;i++){s+=a*noise2(x*f,y*f);a*=.5;f*=2}return s}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);
  g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}

var canvas=env.canvas,ctx=canvas.getContext('2d');
var W=1200,H=800,DPR=1;
var cam={yaw:-.14,pitch:.60,dist:25,tx:0,ty:.1,tz:.4};
var camGoal={yaw:cam.yaw,pitch:cam.pitch,dist:cam.dist,tx:cam.tx,ty:cam.ty,tz:cam.tz};
var focal=1150,basis=null,bakeDirty=true;

function resize(viewport){
  var v=viewport||env.viewport||{};
  W=Math.max(240,Number(v.width)||1200);H=Math.max(240,Number(v.height)||800);
  DPR=clamp(Number(v.pixelRatio)||1,1,2);
  canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  focal=1040*clamp(Math.min(W/1120,H/760),.20,1.18);
  bakeDirty=true;buildOverlay();
}
function updateBasis(){
  var cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  var dir={x:cp*Math.sin(cam.yaw),y:sp,z:cp*Math.cos(cam.yaw)};
  var pos={x:cam.tx+dir.x*cam.dist,y:cam.ty+dir.y*cam.dist,z:cam.tz+dir.z*cam.dist};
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
  if(vz<1.2)return null;
  var vx=px*basis.x.x+py*basis.x.y+pz*basis.x.z;
  var vy=px*basis.y.x+py*basis.y.y+pz*basis.y.z;
  var s=focal/vz;
  return {x:W*.5+vx*s,y:H*.5-vy*s,s:s,vz:vz};
}
function unproject(sx,sy,planeY){
  var d={x:basis.x.x*(sx-W*.5)/focal+basis.y.x*(H*.5-sy)/focal+basis.z.x,
         y:basis.x.y*(sx-W*.5)/focal+basis.y.y*(H*.5-sy)/focal+basis.z.y,
         z:basis.x.z*(sx-W*.5)/focal+basis.y.z*(H*.5-sy)/focal+basis.z.z};
  if(Math.abs(d.y)<1e-4)return null;
  var t=(planeY-basis.pos.y)/d.y;if(t<0)return null;
  return {x:basis.pos.x+d.x*t,z:basis.pos.z+d.z*t};
}

function RIM(a){return 10.2+.55*Math.sin(3*a+1.1)+.32*Math.sin(5*a+.3)+.18*Math.sin(7*a+2.1)}
function catmull(pts,seg){
  var out=[],i,j;
  for(i=0;i<pts.length-1;i++){
    var p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||pts[i+1];
    for(j=0;j<seg;j++){
      var t=j/seg,t2=t*t,t3=t2*t;
      out.push({
        x:.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
        z:.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)});
    }
  }
  out.push({x:pts[pts.length-1][0],z:pts[pts.length-1][1]});
  return out;
}
var riverPath=catmull([[-9.8,-3.6],[-7.8,-.9],[-6.7,1.4],[-7.1,3.5],[-8,5.5],[-7.7,7.7],[-6.6,9.9]],9);
var trailPath=catmull([[.2,-10.4],[1.1,-5.6],[.1,-2.3],[1.6,1.1],[2.9,4.9],[3.9,10]],9);

function distCurve(px,pz,pts){
  var best=1e9,i;
  for(i=0;i<pts.length-1;i++){
    var ax=pts[i].x,az=pts[i].z;
    var dx=pts[i+1].x-ax,dz=pts[i+1].z-az;
    var l2=dx*dx+dz*dz||1e-6;
    var t=clamp(((px-ax)*dx+(pz-az)*dz)/l2,0,1);
    var qx=ax+dx*t-px,qz=az+dz*t-pz;
    var d=qx*qx+qz*qz;if(d<best)best=d;
  }
  return Math.sqrt(best);
}
function inputHeight(x,z,dr,dp){
  var r=Math.hypot(x,z),rim=RIM(Math.atan2(z,x));
  var h=.68*Math.exp(-((x+3.4)*(x+3.4)+(z+2)*(z+2))/26)
      + .50*Math.exp(-((x-4.9)*(x-4.9)+(z+3.4)*(z+3.4))/20)
      + .36*Math.exp(-((x-.5)*(x-.5)+(z+5.4)*(z+5.4))/15)
      + .28*Math.exp(-((x+1.6)*(x+1.6)+(z-4.6)*(z-4.6))/13)
      + .16*fbm(x*.26+3.1,z*.26-1.4);
  var edge=smooth(clamp((rim-r)/2.1,0,1));
  h*=edge;
  h-=.52*Math.exp(-Math.pow((dr-.52)/1.25,2))*edge;
  return Math.max(-.34,h);
}
function gh(x,z){return inputHeight(x,z,distCurve(x,z,riverPath),distCurve(x,z,trailPath))}

var COLORS=SHEEP_COLORS,HATS=SHEEP_HATS;
var MOODS=[{name:'好奇·喜欢到处走走',rad:3,speed:.62,idle:[.7,2]},
  {name:'安静·喜欢晒太阳',rad:.9,speed:.28,idle:[3,6.5]},
  {name:'胆小·总躲在树后',rad:1.5,speed:.46,idle:[2,4.5]},
  {name:'贪吃·惦记着花',rad:2.4,speed:.54,idle:[1,2.8]},
  {name:'爱睡·一整天打盹',rad:.6,speed:.2,idle:[5,10]},
  {name:'温柔·爱凑近朋友',rad:2,speed:.42,idle:[1.4,3.8]}];
var STORIES=['把花戴在头上，把春天带在身边。','喜欢在草坡上打滚，滚完装作什么都没发生。',
  '听见风声就抬头，好像有人在叫它。','每天走同一条小路，走到一半就忘了要去哪。',
  '把云看成一团棉花，可以看很久。','会轻轻顶你的手心，然后飞快跑开。',
  '雨停之后，它第一个跑到河边。','觉得每一朵花都值得停下来。',
  '白天发呆，晚上数星星。','藏了一颗小石子，当成宝贝。',
  '喜欢挨着别的小羊坐着，一句话也不说。','风把毛吹乱了，它也懒得理。',
  '在树荫里打盹，梦见自己在飞。','走路慢慢的，但从不迟到。',
  '把脸埋进草里，闻一闻今天。','看见好看的天，会轻轻咩一声。'];

var spriteCache={};
var sheepSprites=createSheepSpriteFactory(env.createCanvas);
function makeSheepSprite(ci,hat,flip,variant){return sheepSprites.get({color:ci,hat:hat,flip:flip,variant:variant})}
function makeTreeSprite(seed){
  var key='tree'+seed;if(spriteCache[key])return spriteCache[key];
  var cv=env.createCanvas();cv.width=300;cv.height=340;
  var g=cv.getContext('2d'),R=rnd(seed*977+13),i;
  g.fillStyle='#A97C4E';g.beginPath();g.moveTo(140,336);g.lineTo(128,210);
  g.lineTo(172,210);g.lineTo(162,336);g.closePath();g.fill();
  g.fillStyle='rgba(120,82,48,.25)';g.beginPath();g.moveTo(152,336);g.lineTo(152,210);
  g.lineTo(172,210);g.lineTo(162,336);g.closePath();g.fill();
  var blobs=[[150,150,74],[96,176,56],[206,174,56],[126,108,62],[186,106,60],[150,196,58]];
  g.fillStyle='#6FA24E';
  for(i=0;i<blobs.length;i++){g.beginPath();g.arc(blobs[i][0],blobs[i][1],blobs[i][2],0,TAU);g.fill()}
  for(i=0;i<7;i++){g.beginPath();g.arc(90+R()*120,100+R()*90,26+R()*22,0,TAU);g.fill()}
  g.fillStyle='#8DBF63';
  for(i=0;i<blobs.length;i++){g.beginPath();g.arc(blobs[i][0]-12,blobs[i][1]-14,blobs[i][2]*.72,0,TAU);g.fill()}
  g.fillStyle='rgba(58,96,50,.28)';
  for(i=0;i<4;i++){g.beginPath();
    g.arc(150+Math.cos(i*1.6+.4)*66,178+Math.sin(i*1.6+.4)*38,30+R()*16,0,TAU);g.fill()}
  var grd=g.createRadialGradient(112,96,6,112,96,96);
  grd.addColorStop(0,'rgba(214,240,160,.55)');grd.addColorStop(1,'rgba(214,240,160,0)');
  g.fillStyle=grd;g.beginPath();g.arc(150,150,110,0,TAU);g.fill();
  spriteCache[key]=cv;return cv;
}
function makeBushSprite(seed){
  var key='bush'+seed;if(spriteCache[key])return spriteCache[key];
  var cv=env.createCanvas();cv.width=160;cv.height=160;
  var g=cv.getContext('2d'),R=rnd(seed*311+7),i;
  var blobs=[[80,96,34],[54,104,26],[106,102,27],[70,80,24],[94,78,22]];
  g.fillStyle='#77A955';
  for(i=0;i<blobs.length;i++){g.beginPath();g.arc(blobs[i][0],blobs[i][1],blobs[i][2],0,TAU);g.fill()}
  g.fillStyle='#8DC066';
  for(i=0;i<6;i++){g.beginPath();g.arc(46+R()*70,72+R()*34,14+R()*10,0,TAU);g.fill()}
  g.fillStyle='rgba(52,90,44,.22)';
  for(i=0;i<3;i++){g.beginPath();g.arc(84+R()*22,108+R()*14,18+R()*10,0,TAU);g.fill()}
  spriteCache[key]=cv;return cv;
}
function makeFlowerSprite(kind){
  var key='fl'+kind;if(spriteCache[key])return spriteCache[key];
  var cv=env.createCanvas();cv.width=32;cv.height=32;
  var g=cv.getContext('2d');
  var pal=[['#FFFDF4','#F0CE73'],['#F8D2D2','#EEB85C'],['#D6D2F0','#F2DE8E'],
           ['#F7E4A8','#E7B45C'],['#FBF7EC','#E5C88A']][kind%5];
  for(var i=0;i<5;i++){var a=i/5*TAU;g.fillStyle=pal[0];
    g.beginPath();g.ellipse(16+Math.cos(a)*6.2,16+Math.sin(a)*6.2,5.2,4.2,a,0,TAU);g.fill()}
  g.fillStyle=pal[1];g.beginPath();g.arc(16,16,3.6,0,TAU);g.fill();
  spriteCache[key]=cv;return cv;
}
function makeShadowSprite(){
  if(spriteCache.shadow)return spriteCache.shadow;
  var cv=env.createCanvas();cv.width=128;cv.height=128;
  var g=cv.getContext('2d');
  var grd=g.createRadialGradient(64,64,4,64,64,62);
  grd.addColorStop(0,'rgba(92,104,66,.34)');grd.addColorStop(.5,'rgba(92,104,66,.16)');
  grd.addColorStop(1,'rgba(92,104,66,0)');
  g.fillStyle=grd;g.fillRect(0,0,128,128);
  spriteCache.shadow=cv;return cv;
}

/* ---- static terrain cells (computed once) ---- */
var CELLS=null;
function buildCells(){
  CELLS=[];
  var N=46,span=22.6,step=span/N,half=span/2,nn=N+1,i,j;
  var HC=new Float32Array(nn*nn),DR=new Float32Array(nn*nn),DP=new Float32Array(nn*nn);
  for(j=0;j<nn;j++)for(i=0;i<nn;i++){
    var x=-half+i*step,z=-half+j*step;
    var dr=distCurve(x,z,riverPath),dp=distCurve(x,z,trailPath);
    DR[j*nn+i]=dr;DP[j*nn+i]=dp;HC[j*nn+i]=inputHeight(x,z,dr,dp);
  }
  var Lx=-.45,Ly=.85,Lz=.35,Ll=Math.hypot(Lx,Ly,Lz);Lx/=Ll;Ly/=Ll;Lz/=Ll;
  for(j=0;j<N;j++)for(i=0;i<N;i++){
    var x0=-half+i*step,z0=-half+j*step;
    var cx=x0+step*.5,cz=z0+step*.5;
    var rm=RIM(Math.atan2(cz,cx));
    if(Math.hypot(cx,cz)>rm-.06)continue;
    var h00=HC[j*nn+i],h10=HC[j*nn+i+1],h01=HC[(j+1)*nn+i],h11=HC[(j+1)*nn+i+1];
    var nx=-step*(h10-h00),nz=-step*(h01-h00),ny=step*step;
    var nl=Math.hypot(nx,ny,nz)||1;
    var nd=(nx*Lx+ny*Ly+nz*Lz)/nl;
    var col=terrainColor(cx,cz,(h00+h10+h01+h11)*.25,DR[j*nn+i],DP[j*nn+i],nd);
    CELLS.push({x:x0,z:z0,step:step,h00:h00,h10:h10,h01:h01,h11:h11,col:col});
  }
}
function terrainColor(x,z,h,dr,dp,nd){
  var n=fbm(x*.40+5.5,z*.40-2.2);
  var r=lerp(124,166,n),g2=lerp(178,205,n),b=lerp(84,112,n);
  var warm=Math.max(0,fbm(x*.30-9,z*.30+4)-.54)*2.4;
  r+=warm*30;g2+=warm*16;b-=warm*12;
  if(dr<2){var t1=1-dr/2;r-=16*t1;g2-=11*t1;b-=2*t1}
  if(dp<1.9){var t2=1-dp/1.9;r-=9*t2;g2-=8*t2;b-=5*t2}
  var sh=.80+.30*Math.max(0,nd)+.10*clamp(h/.85,0,1);
  return 'rgb('+(clamp(r*sh,0,255)|0)+','+(clamp(g2*sh,0,255)|0)+','+(clamp(b*sh,0,255)|0)+')';
}

var baked=null;
function bake(){
  bakeDirty=false;
  var bs=clamp(DPR*.85,1,1.5);
  var cw=Math.max(2,Math.round(W*bs)),ch=Math.max(2,Math.round(H*bs));
  if(!baked)baked=env.createCanvas();
  if(baked.width!==cw||baked.height!==ch){baked.width=cw;baked.height=ch}
  var g=baked.getContext('2d');
  g.setTransform(bs,0,0,bs,0,0);g.clearRect(0,0,W,H);

  var c0=project(0,0,0);
  if(c0){
    var rad=8.4*c0.s;
    var grd=g.createRadialGradient(0,0,rad*.2,0,0,rad);
    grd.addColorStop(0,'rgba(118,132,88,.28)');grd.addColorStop(.6,'rgba(118,132,88,.10)');
    grd.addColorStop(1,'rgba(118,132,88,0)');
    g.save();g.translate(c0.x,c0.y+rad*.09);g.scale(1,.40);
    g.fillStyle=grd;g.beginPath();g.arc(0,0,rad,0,TAU);g.fill();g.restore();
  }

  var B=200,i,a,x,z,hh,p1,p2,top=[],bot=[];
  for(i=0;i<=B;i++){
    a=i/B*TAU;var rim=RIM(a);
    x=Math.cos(a)*rim;z=Math.sin(a)*rim;hh=gh(x,z);
    p1=project(x,hh,z);p2=project(x,hh-1,z);
    if(p1&&p2){top.push(p1);bot.push(p2)}
  }
  if(top.length>3){
    var minY=1e9,maxY=-1e9;
    for(i=0;i<bot.length;i++){minY=Math.min(minY,top[i].y);maxY=Math.max(maxY,top[i].y)}
    g.beginPath();
    for(i=0;i<top.length-1;i++){
      g.moveTo(top[i].x,top[i].y);g.lineTo(top[i+1].x,top[i+1].y);
      g.lineTo(bot[i+1].x,bot[i+1].y);g.lineTo(bot[i].x,bot[i].y);g.closePath();
    }
    var sg=g.createLinearGradient(0,minY,0,maxY);
    sg.addColorStop(0,'#7BA557');sg.addColorStop(.45,'#68904A');sg.addColorStop(1,'#547840');
    g.fillStyle=sg;g.fill();
    g.beginPath();
    for(i=0;i<bot.length;i++){if(i===0)g.moveTo(bot[i].x,bot[i].y);else g.lineTo(bot[i].x,bot[i].y)}
    g.strokeStyle='rgba(63,92,50,.55)';g.lineWidth=2.2;g.stroke();
  }

  var draws=[],k;
  for(k=0;k<CELLS.length;k++){
    var c=CELLS[k];
    var P00=project(c.x,c.h00,c.z),P10=project(c.x+c.step,c.h10,c.z);
    var P11=project(c.x+c.step,c.h11,c.z+c.step),P01=project(c.x,c.h01,c.z+c.step);
    if(!P00||!P10||!P11||!P01)continue;
    draws.push({a:P00,b:P10,c:P11,d:P01,
      depth:(P00.vz+P10.vz+P11.vz+P01.vz)*.25,col:c.col});
  }
  draws.sort(function(p,q){return q.depth-p.depth});
  for(k=0;k<draws.length;k++){
    var cc=draws[k];
    g.beginPath();g.moveTo(cc.a.x,cc.a.y);g.lineTo(cc.b.x,cc.b.y);
    g.lineTo(cc.c.x,cc.c.y);g.lineTo(cc.d.x,cc.d.y);g.closePath();
    g.fillStyle=cc.col;g.strokeStyle=cc.col;g.lineWidth=1.1;g.fill();g.stroke();
  }
}

var trees=[],bushes=[],fences=[],pebbles=[],flowers=[],tufts=[],sheep=[];
function seedScene(){
  var tv=[[-4.8,-6,1.12,3],[-1.6,-7.6,.96,1],[-6.6,-5.2,1.02,2],[1.8,-8,.90,4],
    [6,-6.2,1.16,5],[7.8,-3.2,1,6],[8.6,1.4,.94,7],[4.6,-8.4,.92,2],
    [-3.2,7.4,.86,1],[6.9,6.3,.98,3],[-8.9,2.4,.82,4]];
  for(var i=0;i<tv.length;i++)trees.push({x:tv[i][0],z:tv[i][1],sc:tv[i][2],sp:makeTreeSprite(tv[i][3])});
  var bv=[[-3.6,-4.6],[-5.9,-3.5],[3.1,-7.2],[7.2,-4.8],[8.9,-1.2],[-2.4,8.6],[5.6,7.8],[2.2,8.9],[-7.4,4.4]];
  for(i=0;i<bv.length;i++)
    bushes.push({x:bv[i][0],z:bv[i][1],y:gh(bv[i][0],bv[i][1]),sc:.7+(i%3)*.12,sp:makeBushSprite(i+1)});
  var fa=[[4.2,-6.4],[8.2,-4.2],[5,-5.4],[7,-5.6],[3.6,-5.6]];
  for(i=0;i<fa.length;i++)fences.push({x:fa[i][0],z:fa[i][1]});

  var R=rnd(4477),k,px,pz,d1,d2,rr0,rm,aa;
  for(k=0;k<520;k++){
    aa=R()*TAU;rr0=Math.sqrt(R())*10.6;
    px=Math.cos(aa)*rr0;pz=Math.sin(aa)*rr0;rm=RIM(aa);
    if(rr0>rm-.45)continue;
    d1=distCurve(px,pz,riverPath);d2=distCurve(px,pz,trailPath);
    if(d1<1.15||d2<.75)continue;
    flowers.push({x:px,z:pz,y:gh(px,pz),k:(R()*5)|0,sc:.55+R()*.55,ph:R()*TAU});
  }
  for(k=0;k<150;k++){
    aa=R()*TAU;rr0=Math.sqrt(R())*10.6;
    px=Math.cos(aa)*rr0;pz=Math.sin(aa)*rr0;rm=RIM(aa);
    if(rr0>rm-.5)continue;
    d1=distCurve(px,pz,riverPath);d2=distCurve(px,pz,trailPath);
    if(d1<1||d2<.8)continue;
    tufts.push({x:px,z:pz,y:gh(px,pz),sc:.6+R()*.5,ph:R()*TAU});
  }
  for(k=0;k<70;k++){
    var idx=Math.floor(R()*(trailPath.length-1)),tp=trailPath[idx];
    if(!tp)continue;
    px=tp.x+(R()-.5)*1.3;pz=tp.z+(R()-.5)*.6;
    pebbles.push({x:px,z:pz,y:gh(px,pz),sc:.5+R()*.7});
  }
}

var SHEEP_SEED=[['小满',3,'knit',0,2.4,5.4],['云生',5,'none',1,-.8,3.6],
  ['阿糯',0,'straw',4,3.7,1.4],['拾一',1,'none',0,5.4,3],['树里',4,'flower',2,-4.6,4.2],
  ['麦芽',1,'party',3,1.4,-2.6],['眠眠',2,'none',4,-2.4,-.4],['小野',6,'none',0,6.2,-.8],
  ['团子',5,'scarf',5,.4,7.2],['茶茶',0,'bell',1,-4,2],['慢慢',2,'shell',1,3.2,6.4]];

function makeSheep(i,name,ci,hat,mood,x,z){
  var R=rnd(9001+i*37);
  return {id:i,name:name,ci:ci,hat:hat,mood:mood,
    story:STORIES[(i*5+2)%STORIES.length],x:x,z:z,tx:x,tz:z,
    dir:R()>.5?1:-1,sc:.92+R()*.26,phase:R()*TAU,bob:R()*10,
    state:'idle',t:.6+R()*3,lift:{x:0,y:0,on:false},hop:0,hopPhase:0,_p:null};
}
function startWander(sp){
  var m=MOODS[sp.mood];
  for(var a2=0;a2<12;a2++){
    var a=Math.random()*TAU,r=.35+Math.random()*m.rad;
    var nx=sp.x+Math.cos(a)*r,nz=sp.z+Math.sin(a)*r;
    if(Math.hypot(nx,nz)>RIM(Math.atan2(nz,nx))-1.4)continue;
    if(distCurve(nx,nz,riverPath)<1.5)continue;
    if(distCurve(nx,nz,trailPath)<.9)continue;
    sp.tx=nx;sp.tz=nz;sp.state='walk';sp.t=6;return;
  }
  sp.state='idle';sp.t=1.5+Math.random()*2;
}
function updateSheep(dt){
  for(var i=0;i<sheep.length;i++){
    var sp=sheep[i];
    if(sp.lift.on){sp.bob+=dt*2;continue}
    sp.t-=dt;
    if(sp.state==='walk'){
      var dx=sp.tx-sp.x,dz=sp.tz-sp.z,d=Math.hypot(dx,dz);
      if(d<.1||sp.t<=0){
        sp.state='idle';
        sp.t=MOODS[sp.mood].idle[0]+Math.random()*(MOODS[sp.mood].idle[1]-MOODS[sp.mood].idle[0]);
      }else{
        var spd=MOODS[sp.mood].speed;
        sp.x+=dx/d*spd*dt;sp.z+=dz/d*spd*dt;
        sp.dir=dx>0?1:-1;sp.bob+=dt*5.2;
      }
    }else{
      sp.bob+=dt*1.25;
      if(sp.t<=0)startWander(sp);
    }
    if(sp.hop>0){sp.hopPhase+=dt*2.6;if(sp.hopPhase>=1){sp.hopPhase=0;sp.hop=0}}
  }
}

var overlay=null,items=[],hitList=[],tNow=0,paused=false;
function buildOverlay(){
  if(overlay){overlay.width=0;overlay.height=0}overlay=env.createCanvas();
  overlay.width=Math.max(2,Math.round(W));overlay.height=Math.max(2,Math.round(H));
  var g=overlay.getContext('2d');
  var grd=g.createRadialGradient(W*.5,H*.48,Math.min(W,H)*.22,W*.5,H*.5,Math.max(W,H)*.78);
  grd.addColorStop(0,'rgba(120,112,80,0)');grd.addColorStop(1,'rgba(120,112,80,.16)');
  g.fillStyle=grd;g.fillRect(0,0,W,H);
}
function drawClouds(){
  var R=rnd(55),i;
  for(i=0;i<4;i++){
    var cx=((R()*1.4-.2)*W+tNow*(6+i*3))%(W*1.4)-W*.2;
    var cy=H*(.10+R()*.22),s=.7+R()*.7;
    ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);
    ctx.fillStyle='rgba(232,225,206,.55)';
    var blobs=[[0,10,34],[-30,14,24],[30,14,26],[10,-6,26],[-12,-4,22]];
    for(var k=0;k<blobs.length;k++){ctx.beginPath();ctx.arc(blobs[k][0],blobs[k][1],blobs[k][2],0,TAU);ctx.fill()}
    ctx.fillStyle='rgba(253,250,242,.75)';
    for(k=0;k<blobs.length;k++){ctx.beginPath();
      ctx.arc(blobs[k][0]-2,blobs[k][1]-5,blobs[k][2]*.86,0,TAU);ctx.fill()}
    ctx.restore();
  }
  for(var b=0;b<3;b++){
    var ang=tNow*(.06+b*.012)+b*2.1;
    var bx=W*.5+Math.cos(ang)*W*(.22+b*.05);
    var by=H*.16+Math.sin(ang*1.7)*18;
    ctx.strokeStyle='rgba(140,136,116,.45)';ctx.lineWidth=1.1;
    var f=Math.sin(tNow*5+b)*2.2;
    ctx.beginPath();ctx.moveTo(bx-6,by-f);ctx.quadraticCurveTo(bx-3,by-2,bx,by);
    ctx.quadraticCurveTo(bx+3,by-2,bx+6,by-f);ctx.stroke();
  }
}
function ribbonGeom(pts,widthFn){
  var L=[],R=[],M=[];
  for(var i=0;i<pts.length;i++){
    var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    var dx=b.x-a.x,dz=b.z-a.z,dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
    var nx=-dz,nz=dx,w=widthFn(i/(pts.length-1));
    var x=pts[i].x,z=pts[i].z;
    var lx=x+nx*w,lz=z+nz*w,rx=x-nx*w,rz=z-nz*w;
    var pl=project(lx,gh(lx,lz)+.03,lz),pr=project(rx,gh(rx,rz)+.03,rz),pm=project(x,gh(x,z)+.03,z);
    if(pl&&pr&&pm){L.push(pl);R.push(pr);M.push(pm)}
  }
  return {L:L,R:R,M:M};
}
function fillRibbon(L,R,style){
  if(L.length<2||R.length<2)return;
  ctx.beginPath();ctx.moveTo(L[0].x,L[0].y);
  for(var i=1;i<L.length;i++)ctx.lineTo(L[i].x,L[i].y);
  for(i=R.length-1;i>=0;i--)ctx.lineTo(R[i].x,R[i].y);
  ctx.closePath();ctx.fillStyle=style;ctx.fill();
}
function drawRivers(){
  var rg=ribbonGeom(riverPath,function(s){return .95+.16*Math.sin(s*9)});
  var tg=ribbonGeom(trailPath,function(s){return .46+.10*Math.sin(s*7+1.4)});
  fillRibbon(rg.L,rg.R,'rgba(74,110,66,.18)');
  fillRibbon(rg.L,rg.R,'#5CA7CE');
  var L2=[],R2=[],i;
  for(i=0;i<rg.L.length;i++){
    var mx=(rg.L[i].x+rg.R[i].x)*.5,my=(rg.L[i].y+rg.R[i].y)*.5;
    L2.push({x:lerp(rg.L[i].x,mx,.42),y:lerp(rg.L[i].y,my,.42)});
    R2.push({x:lerp(rg.R[i].x,mx,.42),y:lerp(rg.R[i].y,my,.42)});
  }
  fillRibbon(L2,R2,'#7FC2E0');
  for(var k=0;k<12;k++){
    var t=((tNow*.05+k*.083)%1),idx=Math.floor(t*(rg.M.length-1)),p=rg.M[idx];
    if(!p)continue;
    var al=.16+.14*Math.sin(tNow*2+k);
    ctx.fillStyle='rgba(255,255,255,'+al.toFixed(3)+')';
    ctx.beginPath();ctx.ellipse(p.x,p.y,p.s*.30,p.s*.055,0,0,TAU);ctx.fill();
  }
  fillRibbon(tg.L,tg.R,'#DCC292');
  var L3=[],R3=[];
  for(i=0;i<tg.L.length;i++){
    var mx3=(tg.L[i].x+tg.R[i].x)*.5,my3=(tg.L[i].y+tg.R[i].y)*.5;
    L3.push({x:lerp(tg.L[i].x,mx3,.25),y:lerp(tg.L[i].y,my3,.25)});
    R3.push({x:lerp(tg.R[i].x,mx3,.25),y:lerp(tg.R[i].y,my3,.25)});
  }
  fillRibbon(L3,R3,'#E4CEA3');
}
function drawShadowAt(p,wW,hW,alpha){
  var sh=makeShadowSprite();
  var w=wW*p.s,h=hW*p.s;
  ctx.globalAlpha=alpha;ctx.drawImage(sh,p.x-w*.5,p.y-h*.42,w,h);ctx.globalAlpha=1;
}
function drawSheepSprite(sp,p,extraLift){
  var img=makeSheepSprite(sp.ci,sp.hat,sp.dir<0,sp.id%3);
  var Hh=1.62*sp.sc*p.s;
  var bob=Math.sin(sp.bob)*.018+(sp.hop>0?Math.sin(sp.hopPhase*Math.PI)*.16:0);
  var lift=extraLift||{x:0,y:0};
  var x=p.x+lift.x,y=p.y-Hh+lift.y-bob*p.s;
  if(sp.lift.on){
    ctx.save();ctx.translate(x,y+Hh*.5);ctx.rotate(Math.sin(tNow*9)*.035);
    ctx.drawImage(img,-Hh*.5,-Hh*.5,Hh,Hh);ctx.restore();
  }else{
    ctx.drawImage(img,x-Hh*.5,y,Hh,Hh);
  }
}
function drawNameCapsule(text,cx,cy){
  ctx.font='11px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  var tw=ctx.measureText(text).width,w=tw+26,h=22;
  ctx.save();ctx.shadowColor='rgba(90,86,66,.16)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  rr(ctx,cx-w/2,cy-h/2,w,h,11);ctx.fillStyle='rgba(253,250,242,.95)';ctx.fill();ctx.restore();
  ctx.fillStyle='#8FA96E';ctx.beginPath();ctx.arc(cx-w/2+11,cy,2.6,0,TAU);ctx.fill();
  ctx.fillStyle='#5A584A';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,cx+4,cy+.5);ctx.textAlign='start';ctx.textBaseline='alphabetic';
}
function drawFence(o){
  var i=o.i,f=o.o,p=o.p;
  var postH=.52*p.s,postW=Math.max(2,.055*p.s);
  ctx.fillStyle='#C9AE86';rr(ctx,p.x-postW*.5,p.y-postH,postW,postH,postW*.4);ctx.fill();
  ctx.fillStyle='rgba(120,94,62,.35)';ctx.fillRect(p.x,p.y-postH,postW*.42,postH);
  var nf=fences[i+1];if(!nf)return;
  var p2=project(nf.x,gh(nf.x,nf.z),nf.z);if(!p2)return;
  var hs=[.30,.46];
  for(var k=0;k<hs.length;k++){
    var y1=p.y-hs[k]*p.s,y2=p2.y-hs[k]*p2.s;
    ctx.strokeStyle=k===0?'#D5BC94':'#DCC5A0';
    ctx.lineWidth=Math.max(1.2,.045*p.s);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(p.x,y1);
    ctx.quadraticCurveTo((p.x+p2.x)*.5,(y1+y2)*.5-1.2*p.s*.03,p2.x,y2);ctx.stroke();
  }
}
var motes=[];
function initMotes(){var R=rnd(8181);for(var i=0;i<26;i++)
  motes.push({x:R(),y:R(),r:.8+R()*1.8,ph:R()*TAU,sp:.12+R()*.3})}
function drawMotes(){
  for(var i=0;i<motes.length;i++){
    var m=motes[i];
    var x=(m.x+Math.sin(tNow*m.sp+m.ph)*.02)*W*1.05-W*.02;
    var y=((m.y-tNow*.006*m.sp*6)%1+1)%1*H;
    var a=.18+.18*Math.sin(tNow*1.2+m.ph);
    ctx.fillStyle='rgba(255,253,240,'+a.toFixed(3)+')';
    ctx.beginPath();ctx.arc(x,y,m.r,0,TAU);ctx.fill();
  }
}

function render(){
  updateBasis();
  if(bakeDirty)bake();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#F3EEE2';ctx.fillRect(0,0,W,H);
  drawClouds();
  if(baked)ctx.drawImage(baked,0,0,W,H);
  drawRivers();

  hitList.length=0;items.length=0;
  var i,it,p;
  for(i=0;i<trees.length;i++){
    var t=trees[i],ty=gh(t.x,t.z);
    p=project(t.x,ty,t.z);
    if(p)items.push({kind:'tree',p:p,o:t,depth:p.vz});
  }
  for(i=0;i<bushes.length;i++){
    var b=bushes[i];p=project(b.x,b.y,b.z);
    if(p)items.push({kind:'bush',p:p,o:b,depth:p.vz});
  }
  for(i=0;i<fences.length;i++){
    var f=fences[i];p=project(f.x,gh(f.x,f.z),f.z);
    if(p)items.push({kind:'fence',p:p,o:f,i:i,depth:p.vz+i*.001});
  }
  for(i=0;i<flowers.length;i++){
    var fl=flowers[i];p=project(fl.x,fl.y,fl.z);
    if(p)items.push({kind:'flower',p:p,o:fl,depth:p.vz});
  }
  for(i=0;i<tufts.length;i++){
    var tf=tufts[i];p=project(tf.x,tf.y,tf.z);
    if(p)items.push({kind:'tuft',p:p,o:tf,depth:p.vz});
  }
  for(i=0;i<pebbles.length;i++){
    var pbs=pebbles[i];p=project(pbs.x,pbs.y,pbs.z);
    if(p)items.push({kind:'pebble',p:p,o:pbs,depth:p.vz});
  }
  for(i=0;i<sheep.length;i++){
    var sp=sheep[i];
    p=project(sp.x,gh(sp.x,sp.z),sp.z);
    sp._p=p;
    if(!p)continue;
    if(!sp.lift.on)items.push({kind:'sheep',p:p,o:sp,depth:p.vz});
    hitList.push({sp:sp,x:p.x,y:p.y-.5*p.s,r:Math.max(18,.52*p.s)});
  }
  items.sort(function(a,b){return b.depth-a.depth});

  for(i=0;i<items.length;i++){
    it=items[i];
    if(it.kind==='tree')drawShadowAt(it.p,1.5*it.o.sc,.62*it.o.sc,.5);
    else if(it.kind==='sheep')drawShadowAt(it.p,.92*it.o.sc,.40*it.o.sc,it.o.lift.on?.2:.75);
    else if(it.kind==='bush')drawShadowAt(it.p,.9,.34,.35);
  }

  for(i=0;i<items.length;i++){
    var o=items[i],q=o.p,ob=o.o;
    if(o.kind==='tree'){
      var th=3.1*ob.sc*q.s,tw2=th*(300/340);
      ctx.drawImage(ob.sp,q.x-tw2*.5,q.y-th,tw2,th);
    }else if(o.kind==='bush'){
      var bh=.85*ob.sc*q.s;
      ctx.drawImage(ob.sp,q.x-bh*.5,q.y-bh*.86,bh,bh);
    }else if(o.kind==='fence'){
      drawFence(o);
    }else if(o.kind==='flower'){
      var fs=.20*ob.sc*q.s,sway=Math.sin(tNow*1.5+ob.ph)*.9;
      ctx.globalAlpha=.95;
      ctx.drawImage(makeFlowerSprite(ob.k),q.x-fs*.5+sway,q.y-fs*.9,fs,fs);
      ctx.globalAlpha=1;
    }else if(o.kind==='tuft'){
      var ts=.20*ob.sc*q.s;
      ctx.strokeStyle='rgba(86,124,62,.55)';
      ctx.lineWidth=Math.max(1,ts*.10);
      ctx.beginPath();
      ctx.moveTo(q.x-ts*.30,q.y);
      ctx.quadraticCurveTo(q.x-ts*.34,q.y-ts*.55,q.x-ts*.46,q.y-ts*.7);
      ctx.moveTo(q.x,q.y);
      ctx.quadraticCurveTo(q.x+ts*.02,q.y-ts*.6,q.x+ts*.06,q.y-ts*.82);
      ctx.moveTo(q.x+ts*.28,q.y);
      ctx.quadraticCurveTo(q.x+ts*.32,q.y-ts*.5,q.x+ts*.44,q.y-ts*.62);
      ctx.stroke();
    }else if(o.kind==='pebble'){
      ctx.fillStyle='rgba(168,150,118,.55)';
      ctx.beginPath();ctx.ellipse(q.x,q.y,.055*ob.sc*q.s,.03*ob.sc*q.s,0,0,TAU);ctx.fill();
    }else if(o.kind==='sheep'){
      drawSheepSprite(ob,q,null);
    }
  }

  for(i=0;i<sheep.length;i++){
    var hsp=sheep[i];
    if(!hsp.lift.on||!hsp._p)continue;
    drawSheepSprite(hsp,hsp._p,hsp.lift);
  }
  for(i=0;i<sheep.length;i++){
    var ns=sheep[i];
    if(!ns._p)continue;
    if(ns===selected||ns===hovered){
      var topY=ns._p.y-1.35*ns._p.s+(ns.lift.on?ns.lift.y:0);
      drawNameCapsule(ns.name,ns._p.x+(ns.lift.on?ns.lift.x:0),topY);
    }
  }
  drawMotes();
  ctx.setTransform(1,0,0,1,0,0);
  if(overlay)ctx.drawImage(overlay,0,0,canvas.width,canvas.height);
  ctx.setTransform(DPR,0,0,DPR,0,0);
}

function smoothCam(dt){
  var k=1-Math.pow(.0012,dt);
  var keys=['yaw','pitch','dist','tx','ty','tz'];
  for(var i=0;i<keys.length;i++){
    var key=keys[i],d=camGoal[key]-cam[key];
    if(Math.abs(d)>.0006)bakeDirty=true;
    cam[key]+=d*k;
  }
}

var selected=null,hovered=null,drag=null,pointers=new Map(),pinch=null;
var disposed=false,hidden=false,ownCount=-1,isPublic=true,appearanceCache={},activeView='wide';
var returnedAppearance=typeof env.appearance==='function'?env.appearance():env.appearance;
if(returnedAppearance&&typeof returnedAppearance==='object')appearanceCache=JSON.parse(JSON.stringify(returnedAppearance));
var returnLifts=[];
function toast(message){env.onToast?.(message)}
function tone(frequency){env.playTone?.(frequency||620)}
function appearanceOf(sp){return {name:sp.name,color:sp.ci,hat:sp.hat,mood:sp.mood,story:sp.story}}
function applyAppearance(sp,a){
  if(!a||typeof a!=='object')return;
  if(typeof a.name==='string')sp.name=a.name.slice(0,6)||'小羊';
  var color=a.color??a.ci;if(Number.isInteger(color))sp.ci=clamp(color,0,COLORS.length-1);
  if(HATS.some(function(h){return h.key===a.hat}))sp.hat=a.hat;
  if(Number.isInteger(a.mood))sp.mood=clamp(a.mood,0,MOODS.length-1);
  if(typeof a.story==='string')sp.story=a.story.slice(0,80);
}
function syncAnimals(){
  var count=Number(env.getAnimalCount?.()??0);
  count=Number.isFinite(count)?clamp(Math.floor(count),0,48):0;
  if(count===ownCount)return;
  ownCount=count;isPublic=count===0;
  var total=isPublic?SHEEP_SEED.length:count,old={};
  for(var i=0;i<sheep.length;i++)old[sheep[i].animalId]=sheep[i];
  var next=[];
  for(var n=0;n<total;n++){
    var animalId=(isPublic?'public-sheep-':'sheep-')+String(n+1).padStart(4,'0');
    var seed=SHEEP_SEED[n%SHEEP_SEED.length],sp=old[animalId];
    if(!sp){sp=makeSheep(n,seed[0],seed[1],seed[2],seed[3],seed[4]+Math.floor(n/SHEEP_SEED.length)*.35,seed[5]);sp.animalId=animalId;sp.owned=!isPublic;applyAppearance(sp,appearanceCache[animalId]);}
    next.push(sp);
  }
  if(selected&&!next.includes(selected))selected=null;
  cancelDrag();sheep=next;
}
function openPanel(sp){selected=sp;hovered=sp;sp.hop=1;sp.hopPhase=.001;tone(620)}
function closePanel(){selected=null}
function changeAppearance(mutator){
  if(!selected)return false;
  var sp=selected,before=appearanceOf(sp);mutator(sp);sp.t=0;
  if(!sp.owned){tone(560);toast('公共牧场小羊：外观仅供本次体验');return true}
  var next=JSON.parse(JSON.stringify(appearanceCache));next[sp.animalId]=appearanceOf(sp);
  try{
    var result=typeof env.onAppearanceChange==='function'?env.onAppearanceChange(next):false;
    if(result===false||result?.ok===false||result?.then){applyAppearance(sp,before);toast('外观未能保存，请重试');return false}
    appearanceCache=next;tone(560);return true;
  }catch(error){applyAppearance(sp,before);toast('外观未能保存，请重试');return false}
}
function setView(mode){
  activeView=mode==='close'?'close':'wide';
  if(mode==='close'){
    var target=selected||hovered||sheep[0];if(!target)return;
    camGoal.tx=target.x;camGoal.tz=target.z;camGoal.ty=.55;
    camGoal.dist=clamp(11.5*Math.min(W/760,1),7,11.5);camGoal.pitch=.46;
  }else{
    camGoal.tx=0;camGoal.ty=.1;camGoal.tz=.4;camGoal.dist=25;camGoal.pitch=.60;
  }
  bakeDirty=true;
}
function cancelDrag(){
  if(drag?.sp){drag.sp.lift.on=false;drag.sp.lift.x=0;drag.sp.lift.y=0}
  drag=null;for(var i=0;i<returnLifts.length;i++){returnLifts[i].sp.lift.on=false;returnLifts[i].sp.lift.x=0;returnLifts[i].sp.lift.y=0}returnLifts=[];
}
function pointerDistance(){var points=Array.from(pointers.values());return Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y)||1}
function pickSheep(pt){
  var best=null,bd=1e9;
  for(var i=0;i<hitList.length;i++){var h=hitList[i],d=Math.hypot(pt.x-h.x,pt.y-h.y);if(d<h.r&&d<bd){bd=d;best=h.sp}}
  return best;
}
function beginPointer(point){
  pointers.set(point.id,point);
  if(pointers.size>1){cancelDrag();pinch={distance:pointerDistance(),zoom:camGoal.dist};return}
  var sp=pickSheep(point);
  if(sp?._p){
    drag={mode:'sheep',pointerId:point.id,sp:sp,sx:point.x,sy:point.y,moved:0};
    sp.lift.on=true;sp.lift.x=point.x-sp._p.x;sp.lift.y=point.y-sp._p.y;hovered=sp;
  }else drag={mode:'cam',pointerId:point.id,x:point.x,y:point.y,moved:0};
}
function movePointer(point){
  if(pointers.has(point.id))pointers.set(point.id,point);
  if(pinch){if(pointers.size>1){camGoal.dist=clamp(pinch.zoom*pinch.distance/pointerDistance(),7,42);bakeDirty=true}return}
  if(!drag){hovered=pickSheep(point);return}
  if(drag.pointerId!==point.id)return;
  if(drag.mode==='sheep'){
    var sp=drag.sp;if(!sp._p)return;
    sp.lift.x=point.x-sp._p.x;sp.lift.y=point.y-sp._p.y;
    drag.moved=Math.max(drag.moved,Math.hypot(point.x-drag.sx,point.y-drag.sy));
  }else{
    var dx=point.x-drag.x,dy=point.y-drag.y;drag.x=point.x;drag.y=point.y;drag.moved+=Math.abs(dx)+Math.abs(dy);
    camGoal.yaw-=dx*.006;camGoal.pitch=clamp(camGoal.pitch+dy*.0035,.20,.95);bakeDirty=true;
  }
}
function endPointer(point){
  pointers.delete(point.id);
  if(pinch){if(pointers.size===0)pinch=null;return}
  if(!drag||drag.pointerId!==point.id)return;
  if(drag.mode==='sheep'){
    var sp=drag.sp;
    if(drag.moved<8){sp.lift.on=false;sp.lift.x=0;sp.lift.y=0;openPanel(sp)}
    else{
      var hit=unproject(point.x,point.y,gh(sp.x,sp.z));
      if(hit){
        var rim=RIM(Math.atan2(hit.z,hit.x)),rlen=Math.hypot(hit.x,hit.z);
        if(rlen>rim-1.3){hit.x*=(rim-1.3)/rlen;hit.z*=(rim-1.3)/rlen}
        if(distCurve(hit.x,hit.z,riverPath)>=1.15){sp.x=hit.x;sp.z=hit.z;sp.tx=hit.x;sp.tz=hit.z;sp.state='idle';sp.t=1.5+Math.random()*2;sp.hop=1;sp.hopPhase=.001}
      }
      returnLifts.push({sp:sp,x:sp.lift.x,y:sp.lift.y,time:0});
    }
  }
  drag=null;
}
function input(event){
  if(disposed||hidden)return;
  if(event.type==='cancel'){cancelDrag();pointers.clear();pinch=null;return}
  if(event.type==='wheel'){camGoal.dist=clamp(camGoal.dist*(1+(Number(event.deltaY)||0)*.0011),7,42);bakeDirty=true;return}
  var points=event.changedTouches||event.touches||[];
  if(event.type==='start')for(var i=0;i<points.length;i++)beginPointer(points[i]);
  if(event.type==='move')for(var j=0;j<points.length;j++)movePointer(points[j]);
  if(event.type==='end')for(var k=0;k<points.length;k++)endPointer(points[k]);
}
function update(dt){
  if(disposed||hidden)return;
  dt=clamp(Number(dt)||0,0,.05);syncAnimals();
  if(!paused){tNow+=dt;updateSheep(dt)}
  if(activeView==='close'){
    var focus=selected||hovered||sheep[0];
    if(focus){camGoal.tx=focus.x;camGoal.tz=focus.z}
  }
  smoothCam(dt);
  for(var i=returnLifts.length-1;i>=0;i--){
    var r=returnLifts[i];r.time+=dt;var t=clamp(r.time/.18,0,1),remaining=Math.pow(1-t,3);
    r.sp.lift.x=r.x*remaining;r.sp.lift.y=r.y*remaining;
    if(t===1){r.sp.lift.on=false;r.sp.lift.x=0;r.sp.lift.y=0;returnLifts.splice(i,1)}
  }
}
function getControls(){
  var controls=[{id:'close-view',label:'近看小羊'},{id:'wide-view',label:'牧场全景'},{id:'select',label:selected?'下一只小羊':'认识小羊'}];
  if(selected)controls.push(
    {id:'rename',label:'取名字'},{id:'color',label:'毛色：'+COLORS[selected.ci].n},
    {id:'hat',label:'配饰：'+HATS.find(function(h){return h.key===selected.hat}).label},
    {id:'mood',label:'性格：'+MOODS[selected.mood].name.split('·')[0]},
    {id:'story',label:'写小故事'},{id:'close-panel',label:'收起衣橱'});
  return controls;
}
async function activate(id){
  if(disposed)return false;
  if(id==='close-view'){setView('close');return true}
  if(id==='wide-view'){setView('wide');return true}
  if(id==='select'){if(!sheep.length)return false;openPanel(sheep[(sheep.indexOf(selected)+1)%sheep.length]);setView('close');return true}
  if(id==='close-panel'){closePanel();return true}
  if(id==='pause'){paused=!paused;return true}
  if(!selected)return false;
  if(id==='color')return changeAppearance(function(sp){sp.ci=(sp.ci+1)%COLORS.length});
  if(id==='hat')return changeAppearance(function(sp){sp.hat=HATS[(HATS.findIndex(function(h){return h.key===sp.hat})+1)%HATS.length].key});
  if(id==='mood')return changeAppearance(function(sp){sp.mood=(sp.mood+1)%MOODS.length});
  if(id==='rename'||id==='story'){
    if(typeof env.requestName!=='function'){toast('当前设备暂不支持文字输入');return false}
    var target=selected,field=id==='rename'?'name':'story',limit=id==='rename'?6:80,value;
    try{value=await env.requestName({title:id==='rename'?'给小羊取名':'小羊的小故事',value:target[field],maxLength:limit})}catch(error){return false}
    if(disposed||selected!==target||typeof value!=='string')return false;
    return changeAppearance(function(sp){sp[field]=value.slice(0,limit)||(field==='name'?'小羊':'')});
  }
  return false;
}
function getSnapshot(){
  return {kind:'pasture',label:isPublic?'绵绵牧场 · 公共小羊（本地场景）':'我的羊圈',publicPreview:isPublic,ownedCount:ownCount,
    selected:selected?{animalId:selected.animalId,owned:selected.owned,...appearanceOf(selected)}:null,
    camera:{...cam},animals:sheep.map(function(sp){return {animalId:sp.animalId,owned:sp.owned,x:sp.x,z:sp.z,lifted:sp.lift.on,...appearanceOf(sp),screen:sp._p?{x:sp._p.x,y:sp._p.y-.5*sp._p.s}:null}}),
    input:{pointers:pointers.size,pinch:!!pinch,drag:!!drag},controls:getControls()};
}
function pause(){hidden=true;cancelDrag();pointers.clear();pinch=null}
function resume(){hidden=false}
function dispose(){
  if(disposed)return;disposed=true;pause();sheepSprites.dispose();
  for(var key of Object.keys(spriteCache)){spriteCache[key].width=0;spriteCache[key].height=0}
  if(baked){baked.width=0;baked.height=0}if(overlay){overlay.width=0;overlay.height=0}
  spriteCache={};CELLS=[];trees=[];bushes=[];flowers=[];tufts=[];pebbles=[];sheep=[];selected=null;hovered=null;
}
seedScene();syncAnimals();initMotes();resize(env.viewport);updateBasis();buildCells();bake();
return {update,render:function(){if(!disposed&&!hidden)render()},resize,input,pause,resume,dispose,getSnapshot,getControls,activate};
}
