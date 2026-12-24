/** Native Canvas host for Muse's RuiLi map. This panel never teleports a player. */
export function createStreetMinimap({ctx,map,getPlayer,getHome,getHouses,landmark,onFocus=()=>{}}) {
  if(!ctx||!map?.bounds)throw new TypeError('Street minimap needs Canvas and map bounds');
  const clamp=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b));
  const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const inside=(p,r)=>p&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
  let viewport={width:390,height:844,safeTop:58,safeBottom:12,safeLeft:0,safeRight:0};
  let rect={x:230,y:168,w:150,h:145},full=false,span=150,gesture=null,disposed=false,initialized=false;
  const HEADER=23,FOOTER=27;
  function safe(){
    const v=viewport,left=(v.safeLeft||0)+6,right=v.width-(v.safeRight||0)-6;
    const top=(v.safeTop||0)+8,bottom=Math.max(top+100,v.height-(v.safeBottom||0)-138);
    return{left,right,top,bottom};
  }
  function fit(){
    const b=safe(),maxW=Math.max(120,Math.min(330,b.right-b.left)),maxH=Math.max(100,Math.min(330,b.bottom-b.top));
    rect.w=clamp(rect.w,Math.min(150,maxW),maxW);rect.h=clamp(rect.h,Math.min(130,maxH),maxH);
    rect.x=clamp(rect.x,b.left,b.right-rect.w);rect.y=clamp(rect.y,b.top,b.bottom-rect.h);
  }
  function resize(v){
    if(disposed)return;
    viewport={...viewport,...v};
    if(!initialized){rect={x:viewport.width-(viewport.safeRight||0)-158,y:(viewport.safeTop||0)+(viewport.width>viewport.height?8:110),w:150,h:145};initialized=true;}
    fit();gesture=null;
  }
  function regions(){
    const {x,y,w,h}=rect,space=Math.max(96,w-30),gap=2;
    const widths=[22,22,Math.max(30,(space-50)*.46),Math.max(30,(space-50)*.54)];
    let bx=x+4;const by=y+h-FOOTER+2;
    const controls=['zoomIn','zoomOut','full','focus'].map((id,i)=>{const r={id:'minimap-'+id,x:bx,y:by,w:widths[i],h:23};bx+=widths[i]+gap;return r;});
    return{header:{x,y,w,h:HEADER},grow:{x:x+w-24,y:y+h-24,w:24,h:24},controls};
  }
  function round(x,y,w,h,r){
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
  }
  function drawMap(x,y,w,h){
    const player=getPlayer?.(),home=getHome?.(),houses=getHouses?.()||[];
    const fallback=finite(player)?player:finite(home)?home:{x:-460,z:56},b=map.bounds;
    const center=full?{x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2}:fallback;
    const scale=full?Math.min((w-10)/(b.maxX-b.minX),(h-10)/(b.maxZ-b.minZ)):w/span;
    const X=value=>x+w/2+(value-center.x)*scale,Z=value=>y+h/2+(value-center.z)*scale;
    const visible=p=>finite(p)&&X(p.x)>x-12&&X(p.x)<x+w+12&&Z(p.z)>y-12&&Z(p.z)<y+h+12;
    function path(points,close=false){ctx.beginPath();points.forEach((p,i)=>{const px=Array.isArray(p)?p[0]:p.x,pz=Array.isArray(p)?p[1]:p.z;i?ctx.lineTo(X(px),Z(pz)):ctx.moveTo(X(px),Z(pz));});if(close)ctx.closePath();}
    function label(text,p,color='#6c6b4e',dy=-6){
      if(!visible(p))return;ctx.font=(full?'8':'9')+'px sans-serif';ctx.textAlign='center';
      const textWidth=ctx.measureText(text).width,px=clamp(X(p.x),x+textWidth/2+2,x+w-textWidth/2-2),py=clamp(Z(p.z)+dy,y+10,y+h-3);
      ctx.lineWidth=2.8;ctx.strokeStyle='#f8f6e9';ctx.strokeText(text,px,py);ctx.fillStyle=color;ctx.fillText(text,px,py);
    }
    function dot(p,color,r){if(!finite(p))return;ctx.beginPath();ctx.arc(X(p.x),Z(p.z),r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fffdf4';ctx.lineWidth=1;ctx.stroke();}
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#eaf1d9';ctx.fillRect(x,y,w,h);
    const colors={'坝子平原':'#e7efcf','丘陵':'#cadfb0','山地':'#abc994','林地':'#bbd3a6'};
    for(const zone of map.terrainZones||[]){ctx.fillStyle=colors[zone.type]||'#dce7bf';if(zone.points){path(zone.points,true);ctx.fill();}else if(Number.isFinite(zone.rx)&&Number.isFinite(zone.rz)){ctx.beginPath();ctx.ellipse(X(zone.cx),Z(zone.cz),zone.rx*scale,zone.rz*scale,0,0,Math.PI*2);ctx.fill();}}
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const river of map.rivers||[]){path(river.points);ctx.strokeStyle='#98c7d8';ctx.lineWidth=Math.max(.8,(river.width||8)*scale);ctx.stroke();}
    for(const lake of map.waterBodies||[]){ctx.beginPath();ctx.ellipse(X(lake.cx),Z(lake.cz),lake.rx*scale,lake.rz*scale,0,0,Math.PI*2);ctx.fillStyle='#a6d2e2';ctx.fill();}
    for(const road of map.roads||[]){path(road.points);ctx.strokeStyle=road.id==='ruili-avenue'||road.sourceId==='ruili-avenue'?'#bd9c69':'#d0bd93';ctx.lineWidth=Math.max(full?.8:1.1,(road.level==='trunk'?7:4.4)*scale);ctx.stroke();path(road.points);ctx.strokeStyle='#faf0cf';ctx.lineWidth=Math.max(.3,ctx.lineWidth*.57);ctx.stroke();}
    for(const house of houses){if(!visible(house))continue;const hw=Number(house.width||house.w||house.footprint?.width||5),hd=Number(house.depth||house.d||house.footprint?.depth||4);ctx.save();ctx.translate(X(house.x),Z(house.z));ctx.rotate(-(house.ry||house.rotation||0));ctx.fillStyle='#bd886e';const pw=Math.max(2.5,hw*scale),ph=Math.max(2.5,hd*scale);ctx.fillRect(-pw/2,-ph/2,pw,ph);ctx.restore();}
    const pen=(map.elements||[]).find(e=>e.id==='mianmian-pasture');
    if(pen?.bounds){ctx.strokeStyle='#997e51';ctx.lineWidth=1;ctx.strokeRect(X(pen.bounds.minX),Z(pen.bounds.minZ),(pen.bounds.maxX-pen.bounds.minX)*scale,(pen.bounds.maxZ-pen.bounds.minZ)*scale);}
    const lake=(map.waterBodies||[]).find(e=>e.name==='弄莫湖');if(lake)label('弄莫湖',{x:lake.cx,z:lake.cz},'#5b8a9b',3);
    if(pen?.center)label('羊圈',pen.center);
    const avenue=(map.roads||[]).find(e=>e.id==='ruili-avenue'||e.sourceId==='ruili-avenue');
    if(avenue){let best=avenue.points[0],distance=Infinity;for(let i=0;i<avenue.points.length-1;i++){const a=avenue.points[i],bb=avenue.points[i+1],dx=bb[0]-a[0],dz=bb[1]-a[1],t=clamp(((center.x-a[0])*dx+(center.z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),p=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(center.x-p[0],center.z-p[1]);if(d<distance){distance=d;best=p;}}label('瑞丽大道',{x:best[0],z:best[1]},'#8f754a',12);}
    if(full)for(const place of map.places||[])if(['瑞丽（勐卯）','畹町','弄岛'].includes(place.name))label(place.name.replace('（勐卯）',''),place);
    if(landmark){dot(landmark,'#43744d',2.8);label(landmark.name,landmark,'#365740',-7);}
    dot(home,'#b9805f',2.8);if(finite(home))label('我的家',home,'#9f684e',-7);dot(player,'#587f83',3);if(finite(player))label('我',player,'#426c74',13);
    ctx.fillStyle='#7a8869';ctx.font='8px sans-serif';ctx.textAlign='left';ctx.fillText('北 ↑',x+5,y+11);ctx.restore();
  }
  function render(){
    if(disposed)return;
    const {x,y,w,h}=rect,{controls}=regions();ctx.save();round(x,y,w,h,10);ctx.fillStyle='rgba(250,248,238,.96)';ctx.fill();ctx.strokeStyle='#cfc5ac';ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle='#f3eddc';ctx.fillRect(x+1,y+10,w-2,HEADER-9);ctx.fillStyle='#655d47';ctx.font='600 10px sans-serif';ctx.textAlign='left';ctx.fillText('瑞丽小地图',x+7,y+15);ctx.textAlign='right';ctx.font='8px sans-serif';ctx.fillStyle='#92866a';ctx.fillText('拖动',x+w-7,y+15);
    drawMap(x+1,y+HEADER,w-2,h-HEADER-FOOTER);
    const labels=['+','−',full?'附近':'全图','回到我'];
    controls.forEach((r,i)=>{round(r.x,r.y,r.w,r.h,5);ctx.fillStyle='#fffdf5';ctx.fill();ctx.strokeStyle='#dcd4bf';ctx.lineWidth=.8;ctx.stroke();ctx.textAlign='center';ctx.font=i<2?'13px sans-serif':'9px sans-serif';ctx.fillStyle='#756344';ctx.fillText(labels[i],r.x+r.w/2,r.y+15);});
    ctx.strokeStyle='#a89b7b';ctx.lineWidth=1;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x+w-4-i*4,y+h-4);ctx.lineTo(x+w-4,y+h-4-i*4);ctx.stroke();}ctx.restore();
  }
  function point(value){if(!value)return null;const x=value.x??value.clientX,y=value.y??value.clientY;return Number.isFinite(x)&&Number.isFinite(y)?{id:value.id??value.identifier??0,x,y}:null;}
  function points(values){return(Array.isArray(values)?values:[]).map(point).filter(Boolean);}
  function handleTouch(phase,event={}){
    if(disposed)return false;
    if(typeof phase==='object'){event=phase;phase=event.type;}
    phase=String(phase||'').toLowerCase().replace(/^touch/,'');
    const changed=points(event.changedTouches),touches=points(event.touches),p=changed[0]||touches[0];
    if(phase==='cancel'){const captured=!!gesture;gesture=null;return captured||inside(p,rect);}
    if(phase==='start'){
      if(gesture)return true;
      const target=changed.find(v=>inside(v,rect))||touches.find(v=>inside(v,rect));if(!target)return false;
      const {header,grow,controls}=regions();
      const control=controls.find(r=>inside(target,r));
      const mode=inside(target,grow)?'size':inside(target,header)?'move':control?'button':'map';
      gesture={id:target.id,mode,start:{...target},rect:{...rect},button:control?.id,moved:false};return true;
    }
    if(!gesture)return inside(p,rect);
    const active=changed.find(v=>v.id===gesture.id)||touches.find(v=>v.id===gesture.id);
    if(active){const dx=active.x-gesture.start.x,dy=active.y-gesture.start.y;if(Math.hypot(dx,dy)>5)gesture.moved=true;
      if(phase==='move'){if(gesture.mode==='move'){rect.x=gesture.rect.x+dx;rect.y=gesture.rect.y+dy;}else if(gesture.mode==='size'){rect.w=gesture.rect.w+dx;rect.h=gesture.rect.h+dy;}fit();}
    }
    if(phase==='end'&&(active||!touches.some(v=>v.id===gesture.id))){
      const previous=gesture;gesture=null;
      if(active&&!previous.moved&&previous.mode==='button'){
        const button=regions().controls.find(r=>r.id===previous.button);if(inside(active,button)){
          if(button.id==='minimap-zoomIn'){full=false;span=clamp(span/1.4,35,900);}else if(button.id==='minimap-zoomOut'){full=false;span=clamp(span*1.4,35,900);}else if(button.id==='minimap-full')full=!full;else if(button.id==='minimap-focus'){full=false;const player=getPlayer?.();if(finite(player))onFocus({x:player.x,z:player.z});}
        }
      }
    }
    return true;
  }
  return{resize,render,handleTouch,snapshot(){const r=regions();return{rect:{...rect},header:r.header,resize:r.grow,controls:r.controls,full,span,captured:!!gesture};},getRect(){return{...rect};},dispose(){disposed=true;gesture=null;}};
}
