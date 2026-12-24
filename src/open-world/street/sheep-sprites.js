// Original Muse wool sprite, extracted unchanged from ruili-playable-assembly.html.
function browserCanvas(){
  if(typeof document==='undefined')throw new Error('A canvas factory is required outside a browser.');
  return document.createElement('canvas');
}
/** One cache per host; WeChat supplies () => wx.createCanvas(). */
export function createSheepSprites(createCanvas=browserCanvas){
if(typeof createCanvas!=='function')throw new TypeError('A canvas factory is required.');
const TAU=Math.PI*2;
var COLORS=[
  {n:'奶油',base:'#F6EDDB',deep:'#8C7860'},{n:'燕麦',base:'#E6D5B8',deep:'#7E6A52'},
  {n:'雾蓝',base:'#CBD8DA',deep:'#5F7276'},{n:'浅粉',base:'#F4D1C9',deep:'#8E655E'},
  {n:'苔绿',base:'#CBD8B3',deep:'#68794F'},{n:'云白',base:'#FBF7EF',deep:'#7C6B58'},
  {n:'可可',base:'#B79C87',deep:'#4F3E32'}];

const HATS=[];
function pRnd(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function pSmooth(t){return t*t*(3-2*t)}
function pHash2(x,y){var h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)}
function pNoise2(x,y){
  var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  var a=pHash2(xi,yi),b=pHash2(xi+1,yi),c=pHash2(xi,yi+1),d=pHash2(xi+1,yi+1);
  var u=pSmooth(xf),v=pSmooth(yf);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function pFbm(x,y){
  return pNoise2(x,y)*0.55+pNoise2(x*2.13+7.3,y*2.13+3.1)*0.28+pNoise2(x*4.31+13.7,y*4.31+9.2)*0.17;
}
function pRR(g,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  g.beginPath();
  g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);
  g.closePath();
}
var PSPR={};
function pDrawHat(g,hat,cx,cy,s){
  g.save();g.translate(cx,cy);g.scale(s,s);
  if(hat==='straw'){
    g.fillStyle='#CBA96F';g.beginPath();g.ellipse(0,4,30,9,0,0,TAU);g.fill();
    g.fillStyle='#E4C98F';g.beginPath();g.ellipse(0,2,30,8.6,0,0,TAU);g.fill();
    g.fillStyle='#D7B474';g.beginPath();g.ellipse(0,-2,17,11,0,Math.PI,TAU);g.fill();
    g.fillStyle='#C4A261';g.fillRect(-17,-3.5,34,3);
  }else if(hat==='knit'){
    g.fillStyle='#C98E8E';
    g.beginPath();g.ellipse(0,1,19,13.5,0,Math.PI,TAU);g.closePath();g.fill();
    g.strokeStyle='rgba(150,90,90,0.45)';g.lineWidth=1.6;
    for(var i=-2;i<=2;i++){g.beginPath();g.moveTo(i*7,-11);g.lineTo(i*7,0);g.stroke()}
    g.fillStyle='#E8B4B4';g.fillRect(-19.5,-2,39,5);
    g.fillStyle='#F2D5D5';g.beginPath();g.arc(0,-14,6,0,TAU);g.fill();
  }else if(hat==='flower'){
    g.strokeStyle='#7FA05C';g.lineWidth=2.4;
    g.beginPath();g.ellipse(0,1,20,8,0,0,TAU);g.stroke();
    var cols=['#F6C6D8','#F9E08A','#FFFFFF','#F2A9C4','#FBD9A0'];
    for(var f=0;f<5;f++){
      var a=-.4+f*(Math.PI*2/5),fx=Math.cos(a)*17,fy=Math.sin(a)*7-1;
      g.fillStyle=cols[f];
      for(var p=0;p<5;p++){
        var pa=p*(Math.PI*2/5);
        g.beginPath();g.ellipse(fx+Math.cos(pa)*4,fy+Math.sin(pa)*4,4.4,3,pa,0,TAU);g.fill();
      }
      g.fillStyle='#F0B84C';g.beginPath();g.arc(fx,fy,2.4,0,TAU);g.fill();
    }
  }else if(hat==='party'){
    g.fillStyle='#E88CA0';
    g.beginPath();g.moveTo(-13,3);g.lineTo(0,-26);g.lineTo(13,3);g.closePath();g.fill();
    g.fillStyle='#F6D365';
    g.beginPath();g.moveTo(-8,-9);g.lineTo(9,-14);g.lineTo(11,-5);g.lineTo(-6,-1);g.closePath();g.fill();
    g.fillStyle='#FFF3F6';g.beginPath();g.arc(0,-27,5.4,0,TAU);g.fill();
    g.fillStyle='#D96B86';g.fillRect(-13.5,2,27,3.4);
  }else if(hat==='shell'){
    g.fillStyle='#F3E3CE';
    g.beginPath();g.moveTo(0,6);
    g.quadraticCurveTo(-24,-2,-19,-15);
    g.quadraticCurveTo(-8,-24,0,-24);
    g.quadraticCurveTo(8,-24,19,-15);
    g.quadraticCurveTo(24,-2,0,6);g.fill();
    g.strokeStyle='rgba(196,158,110,0.65)';g.lineWidth=1.6;
    for(var s2=-3;s2<=3;s2++){
      g.beginPath();g.moveTo(0,4);g.lineTo(s2*6,-19+Math.abs(s2)*2.4);g.stroke();
    }
    g.fillStyle='#EBCB9E';g.beginPath();g.ellipse(0,4,8,4,0,0,TAU);g.fill();
  }else if(hat==='scarf'){
    g.fillStyle='#C7D3B0';g.beginPath();g.ellipse(0,2,20,7.6,.12,0,TAU);g.fill();
    g.fillStyle='#B3C294';
    g.beginPath();g.moveTo(9,5);g.quadraticCurveTo(17,12,14,24);
    g.quadraticCurveTo(8,25,6,13);g.closePath();g.fill();
    g.strokeStyle='rgba(140,160,110,0.6)';g.lineWidth=1.4;
    g.beginPath();g.moveTo(-16,0);g.lineTo(17,-3);g.stroke();
  }else if(hat==='bell'){
    g.strokeStyle='#A9814E';g.lineWidth=3;
    g.beginPath();g.ellipse(0,0,19,6.6,.1,0,TAU);g.stroke();
    g.fillStyle='#E9B64F';
    g.beginPath();g.moveTo(-7,10);
    g.quadraticCurveTo(-8,20,-3,22);g.lineTo(5,22);
    g.quadraticCurveTo(9,20,7,10);g.closePath();g.fill();
    g.fillStyle='#C98F2E';g.fillRect(-7.5,9,15,3);
    g.fillStyle='#8A5E1E';g.beginPath();g.arc(1,18.6,2.2,0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,0.55)';g.beginPath();g.arc(-3.4,13,2,0,TAU);g.fill();
  }
  g.restore();
}
function makeSheepSpriteP(ci,hat,flip,variant){
  var key=ci+'|'+hat+'|'+(flip?1:0)+'|'+variant;
  if(PSPR[key])return PSPR[key];
  var col=COLORS[ci],cv=createCanvas();cv.width=cv.height=320;
  var g=cv.getContext('2d');
  var R=pRnd(900+ci*131+variant*17);
  var bx=172,by=198;
  g.fillStyle=col.deep;g.globalAlpha=.92;
  var legXs=[bx-64,bx-26,bx+28,bx+62];
  for(var li=0;li<4;li++)pRR(g,legXs[li]-7,242+(li%2)*5,14,74,6),g.fill();
  g.globalAlpha=1;
  g.fillStyle=col.base;
  var blobs=[];
  for(var i=0;i<12;i++){
    var a=i/12*TAU,rr2=58+((i*29+variant*7)%13);
    blobs.push([bx+Math.cos(a)*rr2*.96,by+Math.sin(a)*rr2*.62,42]);
  }
  for(var j=0;j<7;j++)blobs.push([bx-44+j*15,by-24+((j*23)%17),36]);
  blobs.push([bx,by-6,64]);
  for(var b=0;b<blobs.length;b++){
    g.beginPath();g.arc(blobs[b][0],blobs[b][1],blobs[b][2],0,TAU);g.fill();
  }
  g.save();
  g.globalCompositeOperation='source-atop';
  var lg=g.createLinearGradient(bx-70,by-90,bx+40,by+95);
  lg.addColorStop(0,'rgba(255,255,255,0.75)');
  lg.addColorStop(.34,'rgba(255,255,255,0)');
  lg.addColorStop(.72,'rgba(120,95,70,0.06)');
  lg.addColorStop(1,'rgba(105,82,60,0.26)');
  g.fillStyle=lg;g.fillRect(0,0,320,320);
  var hg=g.createRadialGradient(bx-40,by-46,6,bx-40,by-46,78);
  hg.addColorStop(0,'rgba(255,255,255,0.30)');hg.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=hg;g.fillRect(0,0,320,320);
  g.fillStyle='rgba(120,98,74,0.10)';
  for(var s3=0;s3<5;s3++){
    g.beginPath();
    g.ellipse(bx-52+R()*110,by+18+R()*44,17+R()*13,10+R()*7,R()*3,0,TAU);
    g.fill();
  }
  g.restore();
  var hx=268,hy=172;
  g.fillStyle=col.deep;
  g.beginPath();g.ellipse(hx-16,hy-13,13,7.5,-.7,0,TAU);g.fill();
  g.beginPath();g.ellipse(hx,hy,31,27,.12,0,TAU);g.fill();
  g.fillStyle='#F3E6D8';
  g.beginPath();g.ellipse(hx+16,hy+8,15.5,11,.25,0,TAU);g.fill();
  g.fillStyle='rgba(90,60,45,0.75)';
  g.beginPath();g.ellipse(hx+22,hy+6,2.1,1.5,.4,0,TAU);g.fill();
  g.fillStyle='#2E2018';
  g.beginPath();g.ellipse(hx+7,hy-5,3.1,4.3,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(hx+21,hy-6,2.7,3.8,0,0,TAU);g.fill();
  g.fillStyle='rgba(255,255,255,0.9)';
  g.beginPath();g.arc(hx+6,hy-7,1.2,0,TAU);g.fill();
  g.beginPath();g.arc(hx+20.2,hy-8,1,0,TAU);g.fill();
  g.fillStyle='rgba(226,148,136,0.30)';
  g.beginPath();g.ellipse(hx+2,hy+9,6.4,4,0,0,TAU);g.fill();
  var hatKey=(typeof hat==='string')?hat:(HATS[hat]?HATS[hat].key:'none');
  if(hatKey==='scarf'||hatKey==='bell')pDrawHat(g,hatKey,hx-6,hy-4,1);
  else if(hatKey!=='none')pDrawHat(g,hatKey,hx+2,hy-26,1);
  if(flip){
    var fc=createCanvas();fc.width=fc.height=320;
    var fg=fc.getContext('2d');fg.translate(320,0);fg.scale(-1,1);fg.drawImage(cv,0,0);
    cv=fc;
  }
  PSPR[key]=cv;
  return cv;
}

const getSheepSprite=(index=0,flip=false)=>makeSheepSpriteP(((index%COLORS.length)+COLORS.length)%COLORS.length,'none',flip,0);
return {get:getSheepSprite,getSheepSprite,dispose(){for(const key of Object.keys(PSPR)){PSPR[key].width=PSPR[key].height=0;delete PSPR[key];}}};
}
let browserSprites;
export const getSheepSprite=(index=0,flip=false)=>(browserSprites||(browserSprites=createSheepSprites())).get(index,flip);
