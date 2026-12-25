import * as THREE from 'three';
import {rounded} from './canvas-paths.js';

const names={starter:'羊圈旁安家',draw:'自由圈地',undo:'撤销上点',cancel:'取消',finish:'确认买地',home:'回到地里',
  'zone-plant':'划种植区','zone-stock':'划养殖区','zone-house':'建房',sellhouse:'卖房',
  plant:'种地',harvest:'收获',sell:'集市卖货',job:'打工',study:'读书',rest:'回家休息'};
const views={market:'去集市',farm:'去农庄',overview:'整体地图'};
const ink='#274738',paper='rgba(255,252,239,.965)',green='#376c4c';

export function makeHud(canvas,minimap){
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z=1;
  const mat=new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
  // Move only the thumb mesh while dragging, not a full-screen canvas upload.
  const thumb=new THREE.Mesh(new THREE.CircleGeometry(1,36),new THREE.MeshBasicMaterial({
    color:'#fff9e3',transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  }));
  thumb.renderOrder=1;scene.add(thumb);
  const stick={held:false,x:0,y:0};
  let pad=null;
  function steer(x,y){
    stick.held=x!=null&&!!pad;
    const dx=stick.held?x-pad.x:0,dy=stick.held?y-pad.y:0;
    const length=Math.hypot(dx,dy);
    const gain=length>4?Math.min(1,(length-4)/(pad.r*.64))/length:0;
    stick.x=dx*gain;stick.y=dy*gain;
    if(!pad)return;
    const travel=pad.r*.59;
    thumb.position.set(2*(pad.x+stick.x*travel)/width-1,1-2*(pad.y+stick.y*travel)/height,0);
  }
  function paintStick(base){
    const r=width<345?38:49,x=20+r,y=base-16-r;
    pad={x,y,r};thumb.visible=true;thumb.scale.set(.78*r/width,.78*r/height,1);
    g.save();g.translate(x,y);
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle='rgba(28,65,49,.52)';g.fill();
    g.lineWidth=2;g.strokeStyle='rgba(255,255,235,.86)';g.stroke();
    g.lineCap='round';g.lineJoin='round';g.lineWidth=3;
    for(let i=0;i<4;i++){
      g.beginPath();g.moveTo(-5,10-r);g.lineTo(0,6-r);g.lineTo(5,10-r);g.stroke();g.rotate(Math.PI/2);
    }
    g.restore();
    if(!stick.held)steer();
  }
  let g,width,height,top,bottom,dirty=true,lines=[],active=[],drawing=false,fence=true;
  let selected='market',distance='',message='',timer,price='',canBuy=false,canUndo=false;
  let boxes=[],act,view,quote;

  function block(x,y,w,h,color=paper,r=8){
    rounded(g,x,y,w,h,r);g.fillStyle=color;g.fill();
  }
  function text(value,x,y,max,size=14,color=ink,bold=false,align='center'){
    g.fillStyle=color;g.font=`${bold?'bold ':''}${size}px sans-serif`;
    g.textAlign=align;g.textBaseline='middle';
    const measured=g.measureText(value).width;
    if(measured>max)g.font=`${bold?'bold ':''}${Math.floor(size*max/measured)}px sans-serif`;
    g.fillText(value,x,y);
  }
  function wrap(value,w){
    g.font='13px sans-serif';
    const result=[];let line='';
    for(const ch of value){
      if(g.measureText(line+ch).width>w){result.push(line);line='';}
      line+=ch;
    }
    result.push(line);return result;
  }
  function paint(){
    boxes=[];g.clearRect(0,0,width,height);
    const span=Math.min(456,width-20),left=(width-span)/2;
    const mw=width<365?101:126, mh=Math.round(mw*.75), sw=span-mw-10;
    block(left,top,sw,113);
    text('安和里 · 瑞丽',left+10,top+17,sw-18,16,ink,true,'left');
    lines.forEach((line,i)=>text(line,left+10,top+40+i*19,sw-18,i===0?14:13,i===0?green:ink,i===0,'left'));
    const mx=width-left-mw;
    block(mx,top,mw,mh+6);g.drawImage(minimap,mx+3,top+3,mw-6,mh);
    block(mx,top+mh+10,mw,24);text(distance,mx+mw/2,top+mh+22,mw-8,12);
    let y=height-bottom;
    function row(ids,labels){
      const gap=5,w=(span-gap*(ids.length-1))/ids.length;
      y-=43;
      ids.forEach((id,i)=>{
        const x=left+(w+gap)*i;
        const disabled=(id==='finish'&&!canBuy)||(id==='undo'&&!canUndo);
        const main=id===selected||id==='starter'||(id==='draw'&&!active.includes('starter'))||id==='finish'||id==='zone-house';
        block(x,y,w,43,disabled?'#e4e7dd':main?green:paper);
        text(labels[id],x+w/2,y+22,w-9,14,disabled?'#738076':main?'#ffffff':ink,main);
        boxes.push({id,x,y,w,h:43,disabled});
      });
      y-=6;
    }
    row(Object.keys(views),views);
    const actions=Object.keys(names).filter(id=>active.includes(id));
    const cols=Math.min(width<345||actions.length===5?3:4,actions.length);
    for(let i=Math.ceil(actions.length/cols)-1;i>=0;i--)row(actions.slice(i*cols,(i+1)*cols),names);
    if(drawing){
      pad=null;thumb.visible=false;steer();
      const parts=wrap(price,span-20),h=parts.length*18+50;
      y-=h;block(left,y,span,h);
      parts.forEach((line,i)=>text(line,width/2,y+15+i*18,span-16,13));
      const cy=y+h-20;
      block(width/2-83,cy-9,18,18,fence?green:'#b9c3b8',4);
      if(fence){
        g.beginPath();g.moveTo(width/2-79,cy);g.lineTo(width/2-75,cy+4);g.lineTo(width/2-69,cy-4);
        g.strokeStyle='white';g.lineWidth=2;g.stroke();
      }
      text('竹篱笆 · 3 安币/米',width/2+14,cy,144,14,green,true);
      boxes.push({id:'fence',x:left,y:y+h-40,w:span,h:40});
    }else paintStick(y);
    if(message){
      const inset=pad&&pad.y-pad.r<top+205?pad.x+pad.r:0;
      const parts=wrap(message,span-24-inset),h=parts.length*18+14;
      const ty=Math.min(top+Math.max(113,mh+34)+8,y-h-6);
      block(left+inset,ty,span-inset,h,'rgba(30,63,46,.94)');
      parts.forEach((line,i)=>text(line,(width+inset)/2,ty+16+i*18,span-20-inset,13,'#fffbed'));
    }
    dirty=false;mat.map.needsUpdate=true;
  }
  return {
    stick,steer,
    hitsStick(x,y){return pad&&!drawing&&Math.hypot(x-pad.x,y-pad.y)<=pad.r+10;},
    countdown(s){
      const title=s>0?`收获 ${s}秒`:'收获';
      if(names.harvest!==title){names.harvest=title;dirty=true;}
    },
    resize(size){
      ({width,height,top,bottom}=size);
      const ratio=Math.min(2,size.dpr,Math.sqrt(1800000/(width*height)));
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      g=canvas.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);
      mat.map?.dispose();mat.map=new THREE.CanvasTexture(canvas);
      mat.map.colorSpace=THREE.SRGBColorSpace;mat.map.minFilter=THREE.LinearFilter;
      mat.map.generateMipmaps=false;mat.needsUpdate=true;dirty=true;
    },
    overlay(renderer){
      if(dirty)paint();
      const auto=renderer.autoClear;renderer.autoClear=false;
      renderer.render(scene,camera);renderer.autoClear=auto;
    },
    stats(actions,values,draw){active=actions;lines=values;drawing=draw;dirty=true;},
    toast(value){
      message=value;dirty=true;clearTimeout(timer);
      timer=setTimeout(()=>{message='';dirty=true;},3200);
    },
    fenced:()=>fence,
    quote(value,buy,undo){price=value;canBuy=buy;canUndo=undo;dirty=true;},
    distance(value){distance=value;dirty=true;},
    select(id){selected=id;dirty=true;},
    bind(action,go,update){act=action;view=go;quote=update;},
    hit(x,y){
      const box=boxes.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
      if(box)return box.disabled?'blocked':box.id;
      return y<top+130||y>=Math.min(...boxes.map(b=>b.y))-(drawing?48:0)?'blocked':null;
    },
    click(id){
      if(id==='fence'){fence=!fence;quote();}
      else if(views[id])view(id);
      else if(names[id])act(id);
    },
    snapshot:()=>({boxes,lines,price,fence,selected,pad,stick}),
  };
}
