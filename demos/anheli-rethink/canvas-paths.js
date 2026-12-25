// Some iPhone game canvases only implement the original 2D path methods.
export function rounded(g,x,y,w,h,r){
  g.beginPath();
  if(g.roundRect){g.roundRect(x,y,w,h,r);return;}
  g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);
  g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);
  g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();
}

export function oval(g,x,y,a,b,angle){
  g.beginPath();
  if(g.ellipse){g.ellipse(x,y,a,b,angle,0,Math.PI*2);return;}
  g.save();g.translate(x,y);g.rotate(angle);g.scale(a,b);g.arc(0,0,1,0,Math.PI*2);g.restore();
}
