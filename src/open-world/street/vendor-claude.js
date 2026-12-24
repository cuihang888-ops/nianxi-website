/** Claude 2026-11-17 delivered geometry, preserved in a host-injected factory.
 * Source: demos/claude-open-settlement-20261117/index.html (see original.html).
 * No module geometry is rescaled independently from the actor.
 */
export function createClaudeGeometry({ groundHeight = () => 0 } = {}) {
const TAU = Math.PI * 2;
const gh = (x, z) => groundHeight(x, z);
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const crs=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const nrm=a=>{const l=Math.hypot(a.x,a.y,a.z)||1;return{x:a.x/l,y:a.y/l,z:a.z/l};};
const hexc=h=>{const n=parseInt(h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

function h32(x){x=x|0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);
  x=x^(x>>>16);return x>>>0;}
function h2(a,b,s){
  return h32(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(s,83492791))/4294967296;
}
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ================= 调色 ================= */
const THEMES={
  dawn:{sky:['#8fb3c9','#cfd9d2','#f2e7cf'],sun:nrm({x:.55,y:.42,z:.72}),
    amb:[.54,.59,.68],sunc:[1.02,.93,.78],sunI:.62,fog:'#dfe5dd',fogX:0,win:.18,cloud:'#dde5e4'},
  noon:{sky:['#79b8dd','#b6d9e8','#e7f1ee'],sun:nrm({x:.34,y:.86,z:.38}),
    amb:[.56,.61,.66],sunc:[1,.99,.94],sunI:.74,fog:'#dcebe6',fogX:0,win:0,cloud:'#fff'},
  dusk:{sky:['#5f5b88','#c9857a','#f7c48d'],sun:nrm({x:-.72,y:.24,z:.4}),
    amb:[.44,.4,.48],sunc:[1.18,.72,.42],sunI:.82,fog:'#e3b193',fogX:.12,win:.62,cloud:'#eeae98'},
  night:{sky:['#0a1022','#182440','#3a4866'],sun:nrm({x:-.4,y:.52,z:.52}),
    amb:[.17,.21,.33],sunc:[.52,.62,.98],sunI:.3,fog:'#28324c',fogX:.45,win:1,cloud:'#2b3450'}
};
const SEASONS={
  spring:{g:['#8ec075','#a6ce86'],g2:'#9fc87e',leaf:['#9ccb70','#7fb45e','#b6da8d'],trunk:'#8b6750',
    stone:'#f1e8d5',ston2:'#ded1b8',roofA:'#cd7f5e',roofB:'#8e9fb6',
    path:'#e2d5b8',rock:'#bab4a6',wood:'#6d4c3a',snow:false},
  summer:{g:['#79b060','#8fc274'],g2:'#86bb6a',leaf:['#6fa758','#58924a','#8bbf66'],trunk:'#7d5c46',
    stone:'#f3ebd9',ston2:'#e2d6be',roofA:'#c86f50',roofB:'#8697b0',
    path:'#dccfae',rock:'#b2ac9f',wood:'#64452f',snow:false},
  autumn:{g:['#9caa62','#b5b678'],g2:'#a8ad68',leaf:['#d99a4e','#c96b3f','#e2b95f'],trunk:'#7a5741',
    stone:'#eee2ca',ston2:'#dbc9ab',roofA:'#b3603f',roofB:'#8a8fa0',
    path:'#dcc9a4',rock:'#b0a696',wood:'#5f4030',snow:false},
  winter:{g:['#e6eef1','#d8e4e9'],g2:'#dfe8ec',leaf:['#c3d3da','#b2c6d1','#dbe7ec'],trunk:'#6e5a4c',
    stone:'#f5f2eb',ston2:'#e4dfd4',roofA:'#c2c2c0',roofB:'#a9b2bd',
    path:'#e8edee',rock:'#c3c6c4',wood:'#5a4a3e',snow:true}
};
const state={time:'noon',season:'summer',fog:.46,den:.78,
  seed:20261117,walk:true,people:true};
let TH=THEMES.noon,SE=SEASONS.summer,PA=null;

function palette(){
  const s=SEASONS[state.season];
  return{stone:hexc(s.stone),ston2:hexc(s.ston2),roofA:hexc(s.roofA),roofB:hexc(s.roofB),
    wood:hexc(s.wood),path:hexc(s.path),rock:hexc(s.rock),g2:hexc(s.g2),
    win:mix(hexc('#4d3d34'),hexc('#ffcf86'),TH.win),
    water:hexc('#8fb7b5'),skin:hexc('#e8cdb4'),leather:hexc('#8a6547'),metal:hexc('#9aa3ab'),
    pants:hexc('#5b5347'),hay:hexc('#d9bd7c'),
    cloth:[hexc('#b8735a'),hexc('#6d7f9c'),hexc('#7e9468'),
           hexc('#d0a856'),hexc('#8a6a8f'),hexc('#94a07a')]};
}

/* ================= 几何 ================= */
let OUT=[],OCC=[];
let SXA,SYA,RA,GA,BA;

function shade(n,c){
  let col=c;
  if(SE.snow){const s=ss(.42,.9,n.y);if(s>.001)col=mix(c,[.95,.97,1],s*.85);}
  const d=Math.max(0,dot(n,TH.sun));
  const k=TH.sunI*(.2+.62*Math.pow(d,.85));
  return[col[0]*(TH.amb[0]+TH.sunc[0]*k),
         col[1]*(TH.amb[1]+TH.sunc[1]*k),
         col[2]*(TH.amb[2]+TH.sunc[2]*k)];
}
function tri(a,b,c,col,hint,dbl,emis,ac,bo){
  const n0=crs(sub(b,a),sub(c,a));
  const L=Math.hypot(n0.x,n0.y,n0.z);if(L<1e-7)return null;
  let n={x:n0.x/L,y:n0.y/L,z:n0.z/L};
  const X=(a.x+b.x+c.x)/3,Y=(a.y+b.y+c.y)/3,Z=(a.z+b.z+c.z)/3;
  if(hint&&(n.x*(X-hint.x)+n.y*(Y-hint.y)+n.z*(Z-hint.z))<0){
    const t=b;b=c;c=t;n={x:-n.x,y:-n.y,z:-n.z};
  }
  const T={ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,cx:c.x,cy:c.y,cz:c.z,
    nx:n.x,ny:n.y,nz:n.z,X,Y,Z,c:emis?col:shade(n,col),dbl:dbl?1:0,off:0};
  if(ac){T.ac=ac;T.bo=bo;}
  OUT.push(T);return T;
}
function quad(a,b,c,d,col,hint,dbl,emis,ac,bo){
  tri(a,b,c,col,hint,dbl,emis,ac,bo);tri(a,c,d,col,hint,dbl,emis,ac,bo);
}
function box(cx,cy,cz,sx,sy,sz,ry,col){
  const C=Math.cos(ry),S=Math.sin(ry);
  const P=(x,y,z)=>({x:cx+x*C+z*S,y:cy+y,z:cz-x*S+z*C});
  const hx=sx/2,hy=sy/2,hz=sz/2,o={x:cx,y:cy,z:cz};
  const A=P(-hx,-hy,-hz),B=P(hx,-hy,-hz),Cc=P(hx,hy,-hz),D=P(-hx,hy,-hz);
  const E=P(-hx,-hy,hz),F=P(hx,-hy,hz),G=P(hx,hy,hz),Hp=P(-hx,hy,hz);
  quad(A,B,Cc,D,col,o);quad(F,E,Hp,G,col,o);quad(E,A,D,Hp,col,o);
  quad(B,F,G,Cc,col,o);quad(D,Cc,G,Hp,col,o);quad(E,F,B,A,col,o);
}
function cyl(cx,cz,y0,y1,r0,r1,seg,col,cap){
  const o={x:cx,y:(y0+y1)/2,z:cz};
  for(let i=0;i<seg;i++){
    const a0=i/seg*TAU,a1=(i+1)/seg*TAU;
    quad({x:cx+Math.cos(a0)*r0,y:y0,z:cz+Math.sin(a0)*r0},
         {x:cx+Math.cos(a1)*r0,y:y0,z:cz+Math.sin(a1)*r0},
         {x:cx+Math.cos(a1)*r1,y:y1,z:cz+Math.sin(a1)*r1},
         {x:cx+Math.cos(a0)*r1,y:y1,z:cz+Math.sin(a0)*r1},col,o);
  }
  if(cap){
    const tp={x:cx,y:y1,z:cz},dn={x:cx,y:y1-1,z:cz};
    for(let i=0;i<seg;i++){
      const a0=i/seg*TAU,a1=(i+1)/seg*TAU;
      tri(tp,{x:cx+Math.cos(a0)*r1,y:y1,z:cz+Math.sin(a0)*r1},
             {x:cx+Math.cos(a1)*r1,y:y1,z:cz+Math.sin(a1)*r1},col,dn);
    }
  }
}
function cone(cx,cz,y0,y1,r,seg,col,off){
  off=off||0;
  const o={x:cx,y:(y0+y1)/2,z:cz},ap={x:cx,y:y1,z:cz};
  for(let i=0;i<seg;i++){
    const a0=off+i/seg*TAU,a1=off+(i+1)/seg*TAU;
    tri({x:cx+Math.cos(a0)*r,y:y0,z:cz+Math.sin(a0)*r},
        {x:cx+Math.cos(a1)*r,y:y0,z:cz+Math.sin(a1)*r},ap,col,o);
  }
}
function pyramid(cx,cy,cz,hw,hd,h,ry,col){
  const C=Math.cos(ry),S=Math.sin(ry);
  const P=(x,y,z)=>({x:cx+x*C+z*S,y:cy+y,z:cz-x*S+z*C});
  const o=P(0,h*.3,0),ap=P(0,h,0);
  const b=[P(-hw,0,-hd),P(hw,0,-hd),P(hw,0,hd),P(-hw,0,hd)];
  for(let i=0;i<4;i++)tri(b[i],b[(i+1)%4],ap,col,o);
}
function gable(cx,cy,cz,w,d,h,ry,col){
  const C=Math.cos(ry),S=Math.sin(ry);
  const P=(x,y,z)=>({x:cx+x*C+z*S,y:cy+y,z:cz-x*S+z*C});
  const hw=w/2,hd=d/2,o=P(0,h*.32,0);
  const b1=P(-hw,0,-hd),b2=P(hw,0,-hd),b3=P(hw,0,hd),b4=P(-hw,0,hd);
  const r1=P(0,h,-hd),r2=P(0,h,hd);
  quad(b1,b4,r2,r1,col,o);quad(b3,b2,r1,r2,col,o);
  tri(b1,b2,r1,col,o);tri(b4,b3,r2,col,o);
}
function blob(cx,cy,cz,r,col,seg,ring,jit,R,sy){
  sy=sy||1;const rows=[];
  for(let i=0;i<=ring;i++){
    const phi=i/ring*Math.PI,row=[];
    for(let j=0;j<seg;j++){
      const t=j/seg*TAU,rr=r*(1+(R()-.5)*jit);
      row.push({x:cx+Math.sin(phi)*Math.cos(t)*rr,y:cy+Math.cos(phi)*rr*sy,
                z:cz+Math.sin(phi)*Math.sin(t)*rr});
    }
    rows.push(row);
  }
  const o={x:cx,y:cy,z:cz};
  for(let i=0;i<ring;i++)for(let j=0;j<seg;j++){
    const j2=(j+1)%seg;
    tri(rows[i][j],rows[i][j2],rows[i+1][j2],col,o);
    tri(rows[i][j],rows[i+1][j2],rows[i+1][j],col,o);
  }
}
function stick(p0,p1,r0,r1,seg,col){
  const dx=p1.x-p0.x,dy=p1.y-p0.y,dz=p1.z-p0.z;
  const L=Math.hypot(dx,dy,dz)||1;
  const d={x:dx/L,y:dy/L,z:dz/L};
  let ux=0,uy=1,uz=0;
  if(Math.abs(d.y)>.9){ux=1;uy=0;uz=0;}
  let ax=d.y*uz-d.z*uy,ay=d.z*ux-d.x*uz,az=d.x*uy-d.y*ux;
  const al=Math.hypot(ax,ay,az)||1;ax/=al;ay/=al;az/=al;
  const vx=d.y*az-d.z*ay,vy=d.z*ax-d.x*az,vz=d.x*ay-d.y*ax;
  const o={x:(p0.x+p1.x)/2,y:(p0.y+p1.y)/2,z:(p0.z+p1.z)/2};
  for(let i=0;i<seg;i++){
    const a0=i/seg*TAU,a1=(i+1)/seg*TAU;
    const c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
    const A={x:p0.x+(ax*c0+vx*s0)*r0,y:p0.y+(ay*c0+vy*s0)*r0,z:p0.z+(az*c0+vz*s0)*r0};
    const B={x:p0.x+(ax*c1+vx*s1)*r0,y:p0.y+(ay*c1+vy*s1)*r0,z:p0.z+(az*c1+vz*s1)*r0};
    const C={x:p1.x+(ax*c1+vx*s1)*r1,y:p1.y+(ay*c1+vy*s1)*r1,z:p1.z+(az*c1+vz*s1)*r1};
    const D={x:p1.x+(ax*c0+vx*s0)*r1,y:p1.y+(ay*c0+vy*s0)*r1,z:p1.z+(az*c0+vz*s0)*r1};
    quad(A,B,C,D,col,o);
  }
}

function frm(x,z,ry){
  const C=Math.cos(ry),S=Math.sin(ry),y0=gh(x,z);
  const P=(lx,ly,lz)=>({x:x+lx*C+lz*S,y:y0+ly,z:z-lx*S+lz*C});
  P.y0=y0;P.ry=ry;P.C=C;P.S=S;P.x=x;P.z=z;
  return P;
}
const lb=(F,lx,ly,lz,w,h,d,col)=>{
  const p=F(lx,ly,lz);box(p.x,p.y,p.z,w,h,d,F.ry,col);};
const gb=(F,lx,ly,lz,w,d,h,col)=>{
  const p=F(lx,ly,lz);gable(p.x,p.y,p.z,w,d,h,F.ry,col);};
const gbX=(F,lx,ly,lz,spanX,spanZ,h,col)=>{
  const p=F(lx,ly,lz);gable(p.x,p.y,p.z,spanZ,spanX,h,F.ry+Math.PI/2,col);};
function plinth(F,w,d,col){
  const p=F(0,-.45,0);box(p.x,p.y,p.z,w,1.5,d,F.ry,col);
}
function faceQ(F,lx,ly,lz,w,h,col,emis){
  quad(F(lx-w/2,ly,lz),F(lx+w/2,ly,lz),F(lx+w/2,ly+h,lz),F(lx-w/2,ly+h,lz),
       col,F(0,ly+h*.5,0),1,emis);
}
function faceQX(F,lx,ly,lz,w,h,col,emis){
  quad(F(lx,ly,lz-w/2),F(lx,ly,lz+w/2),F(lx,ly+h,lz+w/2),F(lx,ly+h,lz-w/2),
       col,F(0,ly+h*.5,0),1,emis);
}
function shrink(F,w,d,col){
  quad(F(-w/2,.36,d),F(w/2,.36,d),F(w/2,.36+1.62,d),F(-w/2,.36+1.62,d),col,F(0,1,0),1,0);
}
function canopy(F,w,z0,z1,y,col,drop){
  quad(F(-w/2,y,z0),F(w/2,y,z0),F(w/2,y-drop,z1),F(-w/2,y-drop,z1),col,F(0,y+.4,(z0+z1)/2));
}
function posts(F,w,z,y,col){
  for(const s of[-1,1])stick(F(s*w*.44,y,z),F(s*w*.44,.3,z),.072,.086,5,col);
}
function chimney(F,x,z,y,col){
  lb(F,x,y,z,.42,1.5,.42,col);
  lb(F,x,y+.76,z,.54,.15,.54,col);
}

function modCottage(R,x,z,ry,V){
  const F=frm(x,z,ry),w=4.2,d=3.4,h=2.5,rh=1.9;
  plinth(F,w+.55,d+.55,PA.ston2);
  lb(F,0,.3+h/2,0,w,h,d,mix(PA.stone,PA.ston2,V?.tint||0));
  lb(F,0,.3+h-.09,0,w+.12,.18,d+.12,PA.wood);
  gb(F,0,.3+h,0,w+.62,d+.55,rh,PA.roofA);
  if(!V||V.chimney)chimney(F,w*.30,-d*.10,.3+h+rh*.5,PA.ston2);
  faceQ(F,0,.36,d/2+.02,.78,1.72,PA.wood,0);
  shrink(F,.44,d/2+.03,mix(PA.wood,[1,1,1],.2));
  faceQ(F,-w*.28,.36+1.42,d/2+.02,.58,.60,PA.win,1);
  faceQ(F, w*.28,.36+1.42,d/2+.02,.58,.60,PA.win,1);
  faceQX(F,-w/2-.02,.36+1.42,-d*.18,.52,.58,PA.win,1);
  faceQX(F, w/2+.02,.36+1.42,-d*.18,.52,.58,PA.win,1);
  const yT=.3+2.22;
  canopy(F,2.1,.62,1.62,yT,PA.roofB,.40);
  posts(F,2.1,1.52,yT-.36,PA.wood);
  OCC.push({x,z,r:2.6,s:.55});
}

function modTerrace(R,x,z,ry){
  const F=frm(x,z,ry),d=3.2;
  const bun=[{ox:-2.42,w:2.3,h:2.55,rh:1.55,roof:PA.roofA},
             {ox:0,w:2.2,h:3.30,rh:1.85,roof:PA.roofB},
             {ox:2.44,w:2.4,h:2.80,rh:1.70,roof:PA.roofA}];
  plinth(F,7.3,d+.5,PA.ston2);
  for(const b of bun){
    lb(F,b.ox,.3+b.h/2,0,b.w,b.h,d,PA.stone);
    lb(F,b.ox,.3+b.h-.08,0,b.w+.10,.16,d+.08,PA.wood);
    gb(F,b.ox,.3+b.h,0,b.w+.30,d+.42,b.rh,b.roof);
    faceQ(F,b.ox,.3+1.35,d/2+.02,.50,.58,PA.win,1);
    if(b.h>3)faceQ(F,b.ox,.3+2.35,d/2+.02,.50,.58,PA.win,1);
    chimney(F,b.ox,-d*.06,.3+b.h+b.rh*.42,PA.ston2);
    faceQ(F,b.ox,.36,d/2+.02,.68,1.58,PA.wood,0);
  }
  OCC.push({x,z,r:3.6,s:.58});
}

function modLonghouse(R,x,z,ry){
  const F=frm(x,z,ry),w=6.6,d=2.9,h=2.35,rh=1.7;
  plinth(F,w+.5,d+.5,PA.ston2);
  lb(F,0,.3+h/2,0,w,h,d,PA.stone);
  lb(F,0,.3+h-.08,0,w+.12,.16,d+.12,PA.wood);
  gbX(F,0,.3+h,0,w+.6,d+.5,rh,PA.roofA);
  const wx=-2.4,wz=-3.0,ww=2.6,wd=3.0,wh=2.15;
  plinth(F,ww+.4,wd+.4,PA.ston2);
  lb(F,wx,.3+wh/2,wz,ww,wh,wd,PA.stone);
  gb(F,wx,.3+wh,wz,ww+.4,wd+.4,1.5,PA.roofA);
  faceQ(F,-w*.28,.3+1.30,d/2+.02,.58,.60,PA.win,1);
  faceQ(F, w*.10,.3+1.30,d/2+.02,.58,.60,PA.win,1);
  faceQ(F, w*.42,.36,d/2+.02,.78,1.72,PA.wood,0);
  faceQ(F,wx,.36,wd/2+.02-.0,.66,1.60,PA.wood,0);
  chimney(F,w*.30,-d*.08,.3+h+rh*.5,PA.ston2);
  OCC.push({x,z,r:3.8,s:.52});
}

function modTower(R,x,z,ry){
  const F=frm(x,z,ry);
  plinth(F,3.5,3.5,PA.ston2);
  lb(F,0,.3+2.1,0,3.2,4.2,3.2,PA.stone);
  lb(F,0,.3+4.2+.75,0,3.95,1.5,3.95,PA.wood);
  lb(F,0,.3+4.2+.02,0,4.05,.16,4.05,PA.wood);
  const p=F(0,.3+5.70,0);
  pyramid(p.x,p.y,p.z,2.45,2.45,2.3,ry,PA.roofB);
  faceQ(F,0,.36,1.62,.80,1.78,PA.wood,0);
  faceQ(F,0,.36+2.55,1.62,.55,.66,PA.win,1);
  faceQX(F,-1.62,.36+2.55,0,.55,.66,PA.win,1);
  faceQX(F, 1.62,.36+2.55,0,.55,.66,PA.win,1);
  faceQ(F,0,.3+4.2+.75,2.00,.52,.60,PA.win,1);
  for(let i=0;i<3;i++){
    const u=(i+.5)/3-0.5;
    for(const s of[-1,1]){
      lb(F,u*3.9,.3+4.2+.75,1.95*s,.13,1.5,.13,PA.wood);
      lb(F,1.95*s,.3+4.2+.75,u*3.9,.13,1.5,.13,PA.wood);
    }
  }
  plinth(F,2.5,2.3,PA.ston2);
  lb(F,-2.35,.3+1.25,0,2.2,2.5,2.0,PA.stone);
  gb(F,-2.35,.3+2.5,0,2.6,2.4,1.15,PA.roofA);
  faceQ(F,-2.35,.36,1.02,.62,1.55,PA.wood,0);
  OCC.push({x,z,r:2.9,s:.58});
}

function modRound(R,x,z,ry){
  const F=frm(x,z,ry),y0=F.y0,r=2.15,h=2.95,rh=2.35;
  cyl(x,z,y0-1.1,y0+.16,r+.30,r+.30,12,PA.ston2,0);
  cyl(x,z,y0+.16,y0+.52,r+.55,r+.55,12,PA.ston2,1);
  cyl(x,z,y0+.16,y0+.16+h,r,r*.98,12,PA.stone,0);
  cone(x,z,y0+.16+h,y0+.16+h+rh,r*1.30,12,PA.roofA,.26);
  cyl(x,z,y0+.16+h-.10,y0+.16+h+.10,r*1.16,r*1.16,12,PA.wood,1);
  for(let i=0;i<6;i++){
    const a=-.9+i/5*1.8;
    const px=x+Math.sin(a)*(r+.30),pz=z+Math.cos(a)*(r+.30);
    stick({x:px,y:y0+.16,z:pz},{x:px,y:y0+2.10,z:pz},.075,.09,5,PA.wood);
  }
  for(let i=0;i<5;i++){
    const a0=-.9+i/5*1.8,a1=-.9+(i+1)/5*1.8;
    const A={x:x+Math.sin(a0)*(r+.34),y:y0+2.20,z:z+Math.cos(a0)*(r+.34)};
    const B={x:x+Math.sin(a1)*(r+.34),y:y0+2.20,z:z+Math.cos(a1)*(r+.34)};
    const Cc={x:x+Math.sin(a1)*(r+.10),y:y0+2.52,z:z+Math.cos(a1)*(r+.10)};
    const D={x:x+Math.sin(a0)*(r+.10),y:y0+2.52,z:z+Math.cos(a0)*(r+.10)};
    quad(A,B,Cc,D,PA.roofB,{x,y:y0+2.3,z});
  }
  faceQ(F,0,.2,r+.02,.80,1.80,PA.wood,0);
  for(const a of[-.62,.62]){
    const nx=Math.sin(a),nz=Math.cos(a);
    const px=x+nx*(r+.03),pz=z+nz*(r+.03),tx=nz,tz=-nx;
    quad({x:px+tx*.30,y:y0+1.45,z:pz+tz*.30},{x:px-tx*.30,y:y0+1.45,z:pz-tz*.30},
         {x:px-tx*.30,y:y0+2.06,z:pz-tz*.30},{x:px+tx*.30,y:y0+2.06,z:pz+tz*.30},
         PA.win,{x,y:y0+1.7,z});
  }
  OCC.push({x,z,r:2.8,s:.60});
}

function modTwostorey(R,x,z,ry,V){
  const F=frm(x,z,ry),w=4.0,d=3.6,h=4.8,rh=2.2;
  plinth(F,w+.6,d+.6,PA.ston2);
  lb(F,0,.3+h/2,0,w,h,d,mix(PA.stone,PA.ston2,V?.tint||0));
  lb(F,0,.3+h-.10,0,w+.14,.20,d+.14,PA.wood);
  lb(F,0,.3+2.30,0,w+.10,.14,d+.10,PA.wood);
  gb(F,0,.3+h,0,w+.64,d+.56,rh,PA.roofA);
  const dy=.3+h+rh*.34,dz=d*.34;
  lb(F,0,dy+.55,dz,1.15,1.15,1.05,PA.stone);
  gb(F,0,dy+1.12,dz,1.32,1.15,.55,PA.roofA);
  faceQ(F,0,dy+.62,dz+.55,.52,.52,PA.win,1);
  faceQ(F,0,.36,d/2+.02,.80,1.82,PA.wood,0);
  faceQ(F,0,.3+1.32,d/2+.02,.58,.62,PA.win,1);
  faceQ(F,-w*.30,.3+2.72,d/2+.02,.60,.62,PA.win,1);
  faceQ(F, w*.30,.3+2.72,d/2+.02,.60,.62,PA.win,1);
  for(const s of[-1,1]){
    faceQX(F,s*(w/2+.02),.3+1.32,0,.58,.62,PA.win,1);
    faceQX(F,s*(w/2+.02),.3+2.72,0,.58,.62,PA.win,1);
  }
  chimney(F,w*.32,-d*.12,.3+h+rh*.52,PA.ston2);
  stick(F(-w*.42,.3+2.55,d*.55),F(-w*.42,.36,d*.55),.07,.085,5,PA.wood);
  OCC.push({x,z,r:3.0,s:.58});
}

function modBarn(R,x,z,ry){
  const F=frm(x,z,ry),w=6.2,d=4.3,h=3.4,rh=2.3;
  plinth(F,w+.6,d+.6,PA.ston2);
  lb(F,0,.3+h/2,0,w,h,d,PA.wood);
  lb(F,0,.3+h-.10,0,w+.12,.20,d+.12,mix(PA.wood,[1,1,1],.25));
  gb(F,0,.3+h,0,w+.7,d+.6,rh,PA.roofA);
  faceQ(F,0,.36,d/2+.02,1.9,2.5,mix(PA.wood,[0,0,0],.16),0);
  faceQ(F,-.48,.36,d/2+.03,.07,2.5,mix(PA.wood,[1,1,1],.18),0);
  faceQ(F, .48,.36,d/2+.03,.07,2.5,mix(PA.wood,[1,1,1],.18),0);
  faceQ(F,0,.3+h+rh*.42,d/2+.02,.55,.55,PA.win,1);
  chimney(F,w*.34,-d*.10,.3+h+rh*.45,PA.ston2);
  OCC.push({x,z,r:3.6,s:.50});
}

function modShed(R,x,z,ry){
  const F=frm(x,z,ry),w=2.4,d=2.0,h=1.85;
  plinth(F,w+.3,d+.3,PA.ston2);
  lb(F,0,.3+h/2,0,w,h,d,PA.wood);
  const p=F(0,.3+h,0);
  quad(F(-w/2-.2,.3+h,-d/2-.2),F(w/2+.2,.3+h,-d/2-.2),
       F(w/2+.2,.3+h+.62,d/2+.2),F(-w/2-.2,.3+h+.62,d/2+.2),
       PA.roofA,{x,y:p.y-.6,z});
  faceQ(F,0,.36,d/2+.02,.62,1.35,mix(PA.wood,[0,0,0],.14),0);
  OCC.push({x,z,r:1.6,s:.48});
}

function modChapel(R,x,z,ry){
  const F=frm(x,z,ry),w=3.4,d=6.0,h=3.4,rh=2.0;
  plinth(F,w+.6,d+.8,PA.ston2);
  lb(F,0,.3+h/2,0,w,h,d,PA.stone);
  lb(F,0,.3+h-.10,0,w+.1,.18,d+.1,PA.wood);
  gb(F,0,.3+h,0,w+.65,d+.5,rh,PA.roofB);
  const tw=2.0,th=5.4;
  plinth(F,tw+.5,tw+.5,PA.ston2);
  lb(F,0,.3+th/2,-d/2,.2+.0,-.0,.0,PA.stone);
  const p=F(0,.3+th/2,-d/2-0.55);
  box(p.x,p.y,p.z,tw,th,tw,F.ry,PA.stone);
  const q=F(0,.3+th,-d/2-0.55);
  pyramid(q.x,q.y,q.z,tw*.78,tw*.78,1.8,ry,PA.roofA);
  faceQ(F,0,.3+th*.55,-d/2-.55-tw/2-.02,.5,.62,PA.win,1);
  faceQ(F,0,.36,d/2+.02,.9,1.95,PA.wood,0);
  for(let i=0;i<3;i++){
    const zz=-d*.30+i*d*.26;
    faceQX(F,-w/2-.02,.3+1.5,zz,.5,.62,PA.win,1);
    faceQX(F, w/2+.02,.3+1.5,zz,.5,.62,PA.win,1);
  }
  OCC.push({x,z,r:3.4,s:.60});
}

function modStall(R,x,z,ry){
  const F=frm(x,z,ry),w=2.6,d=1.9;
  const cloth=PA.cloth[Math.floor(R()*PA.cloth.length)];
  for(const sx of[-1,1])for(const sz of[-1,1])
    stick(F(sx*w*.44,0,sz*d*.40),F(sx*w*.44,2.0,sz*d*.40),.05,.045,4,PA.wood);
  lb(F,0,.95,d*.36,w*.92,.10,.62,PA.wood);
  lb(F,0,.52,d*.36,w*.80,.86,.50,mix(PA.wood,[1,1,1],.18));
  quad(F(-w*.52,2.05,-d*.52),F(w*.52,2.05,-d*.52),
       F(w*.52,2.05,d*.52),F(-w*.52,2.05,d*.52),cloth,{x,y:1.4,z});
  quad(F(-w*.52,2.35,-d*.10),F(w*.52,2.35,-d*.10),
       F(w*.52,2.05,d*.52),F(-w*.52,2.05,d*.52),mix(cloth,[1,1,1],.2),{x,y:1.4,z});
  OCC.push({x,z,r:1.7,s:.42});
}

function modWell(R,x,z){
  const y=gh(x,z);
  cyl(x,z,y-1.0,y+.70,1.05,.95,12,PA.stone,0);
  cyl(x,z,y+.70,y+.82,1.14,1.14,12,PA.ston2,1);
  for(const s of[-1,1])stick({x:x+s*.9,y:y,z},{x:x+s*.9,y:y+2.1,z},.07,.06,4,PA.wood);
  gable(x,y+2.05,z,2.2,1.5,.62,0,PA.roofA);
  OCC.push({x,z,r:1.6,s:.48});
}

function smallTree(R,x,z,s,leaf){
  const y=gh(x,z),th=.9*s;
  cyl(x,z,y-.2,y+th,.14*s,.09*s,5,hexc(SE.trunk));
  const nb=1+Math.floor(R()*2);
  for(let k=0;k<nb;k++){
    blob(x+(R()-.5)*.4*s,y+th+s*.55+k*s*.5,z+(R()-.5)*.4*s,
      s*(.62+R()*.3),mul(leaf[Math.floor(R()*leaf.length)],.94+R()*.14),6,3,.24,R,.9);
  }
  OCC.push({x,z,r:s*.8,s:.18});
}

function tuft(R,x,z,col,h){
  const y=gh(x,z),lit=shade({x:0,y:1,z:0},col);
  for(let k=0;k<3;k++){
    const a=k/3*TAU+R()*.9,w=.075+R()*.05,dx=Math.cos(a),dz=Math.sin(a);
    const px=x+(R()-.5)*.22,pz=z+(R()-.5)*.22;
    const t=tri({x:px-dx*w,y,z:pz-dz*w},{x:px+dx*w,y,z:pz+dz*w},
      {x:px+(R()-.5)*.3,y:y+h*(.7+R()*.6),z:pz+(R()-.5)*.3},lit,null,1,1);
    if(t)t.off=-.9;
  }
}

const ACTORS=[];
function makeActor(){
  const A={x:0,y:0,z:0,ry:0,ryC:1,ryS:0,
    b:[{p:[.105,.60,0],co:1,si:0},{p:[-.105,.60,0],co:1,si:0},{p:[0,0,0],co:1,si:0}],
    loop:null};
  return A;
}
function mark(A,bo,from){
  for(let k=from;k<OUT.length;k++){
    const T=OUT[k];T.ac=A;T.bo=bo;T.dbl=1;T.off=-2.6;
  }
}
function F0(){const f=(lx,ly,lz)=>({x:lx,y:ly,z:lz});f.y0=0;f.ry=0;return f;}
function buildPerson(R,A,cfg){
  const cloth=PA.cloth[cfg.cloth%PA.cloth.length];
  const trim=mix(cloth,[1,1,1],.45),skin=PA.skin,met=PA.metal;
  const sc=cfg.type==='child'?.72:1;
  const base=OUT.length;

  mark(A,0,OUT.length);
  stick({x:0,y:0,z:0},{x:0,y:-.58,z:0},.062,.055,5,PA.pants);
  box(0,-.585,.04,.10,.07,.19,0,PA.leather);
  mark(A,0,base+0);

  const s1=OUT.length;
  stick({x:0,y:0,z:0},{x:0,y:-.58,z:0},.062,.055,5,PA.pants);
  box(0,-.585,.04,.10,.07,.19,0,PA.leather);
  mark(A,1,s1);

  const s2=OUT.length;
  cyl(0,0,.16,1.02,.27,.20,7,cloth,0);
  cyl(0,0,.95,1.05,.225,.225,7,trim,1);
  blob(0,1.10,0,.225,cloth,7,3,.08,R,.62);
  cyl(0,0,1.02,1.18,.075,.075,5,skin,0);
  blob(0,1.34,0,.178,skin,8,4,.04,R,1);
  blob(0,1.30,-.05,.185,mix(skin,[.35,.28,.24],.55),8,4,.06,R,.92);
  stick({x:-.20,y:1.07,z:.02},{x:-.245,y:.62,z:.06},.062,.052,5,cloth);
  stick({x: .20,y:1.07,z:.02},{x: .245,y:.62,z:.06},.062,.052,5,cloth);
  blob(-.245,.60,.06,.055,skin,5,3,.05,R,1);
  blob( .245,.60,.06,.055,skin,5,3,.05,R,1);

  if(cfg.type==='villager'){
    cyl(0,0,1.43,1.56,.185,.155,8,trim,1);
    quad({x:-.17,y:.18,z:.20},{x:.17,y:.18,z:.20},
         {x:.17,y:.60,z:.20},{x:-.17,y:.60,z:.20},mix(cloth,[1,1,1],.6),{x:0,y:.4,z:0});
  }
  if(cfg.type==='guard'){
    blob(0,1.40,0,.205,met,8,4,.05,R,.78);
    cyl(0,0,1.34,1.42,.215,.215,8,met,0);
    stick({x:.30,y:1.62,z:.04},{x:.32,y:.02,z:.10},.024,.021,4,PA.wood);
    cone(.32,.10,.02,.30,.055,4,met,.79);
    quad({x:-.21,y:.95,z:.24},{x:.21,y:.95,z:.24},
         {x:.21,y:1.31,z:.24},{x:-.21,y:1.31,z:.24},trim,{x:0,y:1.1,z:0});
  }
  if(cfg.type==='traveler'){
    cone(0,0,1.40,1.63,.36,9,trim,0);
    blob(0,1.02,-.30,.20,PA.leather,6,3,.12,R,.82);
    stick({x:.26,y:.96,z:.12},{x:.30,y:.02,z:.24},.026,.023,4,PA.wood);
  }
  if(cfg.type==='child'){
    blob(0,1.30,0,.185,mix(skin,[.42,.30,.24],.5),8,4,.05,R,.95);
  }
  if(cfg.type==='merchant'){
    blob(0,1.42,0,.195,trim,7,4,.08,R,.85);
    blob(0,1.02,-.34,.26,PA.leather,7,4,.10,R,.86);
  }
  if(cfg.type==='shepherd'){
    cyl(0,0,1.40,1.68,.165,.145,8,trim,1);
    cyl(0,0,1.38,1.44,.27,.27,10,mix(trim,[1,1,1],.2),0);
    stick({x:.30,y:1.70,z:.04},{x:.34,y:.02,z:.10},.024,.021,4,PA.wood);
  }
  mark(A,2,s2);

  if(sc!==1){
    for(let k=base;k<OUT.length;k++){
      const T=OUT[k];
      T.ax*=sc;T.ay*=sc;T.az*=sc;T.bx*=sc;T.by*=sc;T.bz*=sc;
      T.cx*=sc;T.cy*=sc;T.cz*=sc;
    }
    for(const b of A.b){b.p[0]*=sc;b.p[1]*=sc;b.p[2]*=sc;}
  }
}

const LQ={x:0,z:0,dx:0,dz:0};
function loopPoint(x0,z0,x1,z1,s){
  const w=x1-x0,h=z1-z0,per=2*(w+h);
  s=((s%per)+per)%per;
  if(s<w){LQ.x=x0+s;LQ.z=z0;LQ.dx=1;LQ.dz=0;}
  else if(s<w+h){LQ.x=x1;LQ.z=z0+(s-w);LQ.dx=0;LQ.dz=1;}
  else if(s<2*w+h){LQ.x=x1-(s-w-h);LQ.z=z1;LQ.dx=-1;LQ.dz=0;}
  else{LQ.x=x0;LQ.z=z1-(s-2*w-h);LQ.dx=0;LQ.dz=-1;}
}
function updateActor(A,t,dt){
  if(!A.loop)return;
  const L=A.loop;
  loopPoint(L.x0,L.z0,L.x1,L.z1,L.phase+t*L.speed*L.dir);
  A.x=LQ.x;A.z=LQ.z;A.y=gh(LQ.x,LQ.z);
  A.ry=Math.atan2(LQ.dx*L.dir,LQ.dz*L.dir);
  A.ryC=Math.cos(A.ry);A.ryS=Math.sin(A.ry);
  const lp=t*6.2*L.speed+L.phase;
  const amp=.44;
  A.b[0].r=Math.sin(lp)*amp;
  A.b[1].r=-Math.sin(lp)*amp;
  A.b[0].co=Math.cos(A.b[0].r);A.b[0].si=Math.sin(A.b[0].r);
  A.b[1].co=Math.cos(A.b[1].r);A.b[1].si=Math.sin(A.b[1].r);
  A.b[2].co=1;A.b[2].si=0;
  A.y+=Math.abs(Math.sin(lp))*.02;
}

function toWorld(x,y,z,A,b,out){
  const y1=y*b.co-z*b.si, z1=y*b.si+z*b.co;
  const X=x+b.p[0],Y=y1+b.p[1],Z=z1+b.p[2];
  out[0]=A.x+X*A.ryC+Z*A.ryS;
  out[1]=A.y+Y;
  out[2]=A.z-X*A.ryS+Z*A.ryC;
}


PA = palette();
return {
  get triangles() { return OUT; },
  get occupancy() { return OCC; },
  get theme() { return TH; },
  get season() { return SE; },
  get palette() { return PA; },
  setTime(key) { if (!THEMES[key]) return false; state.time=key;TH=THEMES[key];PA=palette();return true; },
  clear() { OUT=[];OCC=[]; },
  house(kind, seed, x, z, ry) {
    const fn={cottage:modCottage,twostorey:modTwostorey,terrace:modTerrace,barn:modBarn,shed:modShed}[kind];
    if(!fn) throw new Error('Unsupported delivered house kind');
    const R=rng(seed);
    // Keep the two front windows: a third at x=0 would overlap the door.
    fn(R,x,z,ry,{chimney:R()<.68,tint:R()*.26});
  },
  person(seed, type='villager', cloth=0) { const A=makeActor(); buildPerson(rng(seed),A,{type,cloth});return A; },
  tree(seed,x,z,size=1) { smallTree(rng(seed),x,z,size,SE.leaf.map(hexc)); },
  tuft(seed,x,z,size=.4) { tuft(rng(seed),x,z,hexc(SE.g[0]),size); },
  quad, tri, box, toWorld, shade, hexc, mix, rng,
};
}
