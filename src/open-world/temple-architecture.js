const clamp = (value,low,high) => Math.min(high,Math.max(low,value));

function shade(c,f){return 'rgb('+(clamp(c[0]*f,0,255)|0)+','+(clamp(c[1]*f,0,255)|0)+','+(clamp(c[2]*f,0,255)|0)+')'}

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

const C={
  stone:[178,173,160],stoneDark:[150,146,134],stoneLight:[198,193,180],
  wood:[120,84,58],woodDark:[88,60,42],col:[150,62,48],colDark:[118,46,36],
  green:[84,102,72],roof:[60,66,68],roofD:[46,51,53],roofL:[78,86,88]
};

export function buildTemple(){
  var f=[];
  f=f.concat(box(-6.6,6.6,0,1.05,-13.8,-9.0,shade(C.stone,1.02),shade(C.stone,.86),shade(C.stoneDark,.96)));
  f.push(quad([[-6.6,1.05,-9.0],[6.6,1.05,-9.0],[6.6,1.02,-9.0],[-6.6,1.02,-9.0]],shade(C.stoneLight,1.0)));
  for(var s=0;s<3;s++){
    var y=0.78-s*0.26,z0=-9.0+s*0.34,z1=z0+0.34,w=3.4+s*0.28;
    f=f.concat(box(-w,w,y,y+0.26,z0,z1,shade(C.stone,1.0),shade(C.stone,.88),shade(C.stone,.94)));
  }
  f=f.concat(box(-5.2,5.2,1.05,3.7,-13.4,-9.6,shade(C.wood,.55),shade(C.woodDark,1.0),shade(C.woodDark,.92)));
  f.push(quad([[-3.6,3.36,-9.585],[3.6,3.36,-9.585],[3.6,1.06,-9.585],[-3.6,1.06,-9.585]],'rgba(150,62,48,0.18)'));
  f.push(quad([[-3.3,3.32,-9.58],[3.3,3.32,-9.58],[3.3,1.06,-9.58],[-3.3,1.06,-9.58]],'rgba(22,18,14,0.94)'));
  var cxs=[-5.05,-3.1,0,3.1,5.05];
  for(var i=0;i<cxs.length;i++){
    var x=cxs[i];
    f=f.concat(box(x-.19,x+.19,1.05,3.62,-9.3,-8.92,shade(C.col,1.12),shade(C.colDark,.86),shade(C.col,1.0)));
    f=f.concat(box(x-.30,x+.30,0.92,1.14,-9.42,-8.82,shade(C.stone,1.05),shade(C.stoneDark,.9),shade(C.stone,1.0)));
  }
  f=f.concat(box(-5.75,5.75,3.62,4.02,-13.6,-9.1,shade(C.green,1.1),shade(C.green,.9),shade(C.green,1.0)));
  f.push(quad([[-5.78,3.72,-9.08],[5.78,3.72,-9.08],[5.78,3.62,-9.08],[-5.78,3.62,-9.08]],shade(C.col,1.0)));
  f.push(quad([[-6.4,4.0,-8.6],[6.4,4.0,-8.6],[6.4,3.72,-9.1],[-6.4,3.72,-9.1]],'rgba(30,26,22,0.55)'));

  var ry=6.25,rz=-11.5,ex=7.2,ey=4.06,ezf=-8.05,ezb=-14.95;
  f.push(quad([[-6.05,ry,rz],[6.05,ry,rz],[ex,ey,ezf],[-ex,ey,ezf]],shade(C.roof,1.0),
    {strips:{n:26,col:'rgba(255,255,255,0.055)',w:1},edge:'rgba(120,120,118,0.35)'}));
  f.push(quad([[-6.05,ry,rz],[-ex,ey,ezb],[ex,ey,ezb],[6.05,ry,rz]],shade(C.roofD,1.0),
    {strips:{n:26,col:'rgba(255,255,255,0.03)',w:1}}));
  f.push(quad([[-6.05,ry,rz],[-ex,ey,ezf],[-ex,ey,ezb]],shade(C.roofD,1.08)));
  f.push(quad([[6.05,ry,rz],[ex,ey,ezb],[ex,ey,ezf]],shade(C.roofD,1.02)));
  f=f.concat(box(-6.15,6.15,ry-.10,ry+.14,rz-.16,rz+.16,shade(C.roofL,1.25),shade(C.roofL,1.05),shade(C.roofL,1.15)));
  f.push(quad([[-ex,ey,ezf],[ex,ey,ezf],[ex,ey+.10,ezf-.06],[-ex,ey+.10,ezf-.06]],shade(C.roofL,1.1)));
  f.push(quad([[-ex,ey,ezf],[-ex-.5,ey+.42,ezf+.16],[-ex+.55,ey+.06,ezf+.05]],shade(C.roofL,1.2)));
  f.push(quad([[ex,ey,ezf],[ex+.5,ey+.42,ezf+.16],[ex-.55,ey+.06,ezf+.05]],shade(C.roofL,1.2)));

  return {faces:f,cx:0,cy:2.5,cz:-11.4};
}

export function buildPagoda(){
  var f=[],x=-8.0,z=-5.2,i;
  f=f.concat(box(x-1.0,x+1.0,0,.45,z-1.0,z+1.0,shade(C.stoneDark,1.06),shade(C.stoneDark,.84),shade(C.stoneDark,.94)));
  var w=0.86,y=0.45;
  for(i=0;i<5;i++){
    f=f.concat(box(x-w*0.60,x+w*0.60,y,y+0.42,z-w*0.60,z+w*0.60,
      shade(C.stone,1.08),shade(C.stone,.90),shade(C.stone,1.0)));
    var r0=w;
    f.push(quad([[x-r0,y+0.46,z-r0],[x+r0,y+0.46,z-r0],
      [x+r0*.55,y+0.72,z-r0*.55],[x-r0*.55,y+0.72,z-r0*.55]],shade(C.stoneDark,1.02)));
    f.push(quad([[x-r0,y+0.46,z+r0],[x+r0,y+0.46,z+r0],
      [x+r0*.55,y+0.72,z+r0*.55],[x-r0*.55,y+0.72,z+r0*.55]],shade(C.stoneDark,.92)));
    f.push(quad([[x-r0,y+0.46,z-r0],[x-r0,y+0.46,z+r0],
      [x-r0*.55,y+0.72,z+r0*.55],[x-r0*.55,y+0.72,z-r0*.55]],shade(C.stoneDark,.96)));
    f.push(quad([[x+r0,y+0.46,z-r0],[x+r0,y+0.46,z+r0],
      [x+r0*.55,y+0.72,z+r0*.55],[x+r0*.55,y+0.72,z-r0*.55]],shade(C.stoneDark,.88)));
    y+=0.52;w*=0.84;
  }
  return {faces:f,cx:x,cy:2.0,cz:z};
}
