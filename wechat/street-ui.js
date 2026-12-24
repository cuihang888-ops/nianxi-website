import Economy from './vendor/preview-economy.cjs';

const H=Economy.HOME,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const C={paper:'#fffaf0',ink:'#60513f',muted:'#8e8069',line:'#d7cbb5',leaf:'#819a68',pale:'#efeddd',error:'#ad5d4b'};

/** Native Canvas interface only. Prices, assets and persistence belong to the host. */
export function createStreetUI(options){
  const {ctx,wx,getState=()=>({})}=options;
  let view={width:390,height:844,safeTop:0,safeBottom:0},hit=[],panel=null,body=null,scroll=0,maxScroll=0;
  const times=[{key:'noon',next:'黄昏'},{key:'dusk',next:'夜景'},{key:'night',next:'白天'}];
  let expanded=false,busy=false,disposed=false,timeIndex=0,message='',until=0,error='',keyboard=null;
  const touches=new Map();
  let joystickId=null,stickX=0,stickY=0,moveX=0,moveZ=0;
  const state=()=>{const s=getState()||{};return s.state||s;};
  const contains=(r,p)=>r&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
  function toast(value){message=String(value||'');until=Date.now()+3600;options.onNotice?.(message);}
  function round(x,y,w,h,r,fill,stroke){
    r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function text(value,x,y,size=12,color=C.ink,align='left',limit){
    ctx.font=`${size}px sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;let s=String(value);
    if(limit&&ctx.measureText(s).width>limit){while(s.length>1&&ctx.measureText(s+'…').width>limit)s=s.slice(0,-1);s+='…';}ctx.fillText(s,x,y);
  }
  function button(id,label,x,y,w,h,fn,{disabled=false,primary=false,clip=false}={}){
    ctx.save();if(disabled)ctx.globalAlpha=.45;round(x,y,w,h,10,primary?C.leaf:C.paper,C.line);text(label,x+w/2,y+h/2,12,primary?'#fff':C.ink,'center',w-12);ctx.restore();
    let area={x,y,w,h};if(clip&&body){const y1=Math.max(y,body.y),y2=Math.min(y+h,body.y+body.h);if(y2<=y1)return;area={x,y:y1,w,h:y2-y1};}
    hit.push({...area,id,label,fn,disabled:disabled||busy});
  }
  async function invoke(fn,args=[]){
    if(busy||disposed)return {ok:false};busy=true;error='';
    try{if(typeof fn!=='function')return {ok:false};const r=await fn(...args);if(disposed)return r;
      if(r?.ok===false){error=r.error?.message||r.msg||'本次操作未保存，请重试';toast(error);}else if(r?.msg)toast(r.msg);return r||{ok:true};
    }catch{error='本次操作未完成，请重试';toast(error);return {ok:false};}finally{busy=false;}
  }
  function releasePad(){joystickId=null;stickX=0;stickY=0;moveX=0;moveZ=0;options.onMoveInput?.(0,0);}
  function close(){expanded=false;touches.clear();releasePad();}
  function open(){expanded=true;scroll=0;touches.clear();releasePad();}
  function enterName(){
    releasePad();
    const accept=res=>{if(res?.confirm)invoke(options.onName,[String(res.content||'').trim()]);};
    const fallback=()=>{
      if(!wx?.showKeyboard||!wx?.onKeyboardConfirm){toast('请在微信中输入名字');return;}
      if(keyboard)wx.offKeyboardConfirm?.(keyboard);
      keyboard=res=>{wx.offKeyboardConfirm?.(keyboard);keyboard=null;wx.hideKeyboard?.();invoke(options.onName,[String(res.value||'').trim()]);};
      wx.onKeyboardConfirm(keyboard);wx.showKeyboard({defaultValue:state().name||'',maxLength:12,multiple:false,confirmHold:false,confirmType:'done'});
    };
    if(wx?.showModal)wx.showModal({title:'给自己取个名字',content:state().name||'',editable:true,placeholderText:'1–12 个字',confirmText:'开始生活',success:accept,fail:fallback});else fallback();
  }
  function named(fn){return ()=>{if(!state().name){enterName();return;}return fn();};}
  function joystick(){return{x:(view.safeLeft||0)+70,y:view.height-(view.safeBottom||0)-75,radius:52};}
  function moveStick(p){
    const j=joystick(),dx=p.x-j.x,dy=p.y-j.y,length=Math.hypot(dx,dy),travel=j.radius-19;
    const extent=Math.min(length,travel),magnitude=clamp((length/travel-.10)/.90,0,1),n=length||1;
    stickX=dx/n*extent;stickY=dy/n*extent;moveX=dx/n*magnitude||0;moveZ=-dy/n*magnitude||0;
    options.onMoveInput?.(moveX,moveZ);
  }
  function resize(v){view={...view,...v};touches.clear();releasePad();scroll=0;}
  function seconds(end){return Math.max(0,Math.ceil((end-Date.now())/1000));}
  function render(){
    if(disposed)return;hit=[];panel=null;body=null;const s=state(),home=s.home,w=view.width,h=view.height,top=(view.safeTop||0)+8,bottom=(view.safeBottom||0)+10,landscape=w>h*1.3;
    const left=(view.safeLeft||0)+10,right=w-(view.safeRight||0)-10;
    const hudW=Math.min(240,right-left);
    ctx.save();round(left,top,hudW,67,12,'rgba(255,250,240,.92)');text('安和里 · 瑞丽小世界',left+10,top+17,16);text(`${s.name?s.name+' · ':''}${(s.coins||0).toLocaleString('zh-CN')} 安币`,20,top+39,13);text('免费本机试玩 · 街上行人为NPC',20,top+56,10,C.muted);
    const gap=4,tw=Math.min(74,(right-left-gap*4)/5),ty=top+72;
    const destinations=[['street','瑞丽大道'],['lake','弄莫湖'],['approach','小院路口'],['home','回家旁']];
    destinations.forEach(([id,label],index)=>button(id,label,left+index*(tw+gap),ty,tw,34,()=>invoke(options.onTravel,[id])));
    button('time',times[timeIndex].next,left+4*(tw+gap),ty,tw,34,async()=>{
      const next=(timeIndex+1)%times.length;
      const result=await invoke(options.onTime,[times[next].key]);
      if(result.ok)timeIndex=next;
    });
    const toggleW=Math.min(228,w-148),toggleY=h-bottom-43;
    button('economy',expanded?'收起经营 ▾':'安家与经营 ▴',w-toggleW-10,toggleY,toggleW,43,()=>expanded?close():open(),{primary:expanded});
    if(!expanded){
      const j=joystick(),active=joystickId!==null;
      ctx.beginPath();ctx.arc(j.x,j.y,j.radius,0,Math.PI*2);ctx.fillStyle='rgba(255,250,240,.56)';ctx.fill();ctx.strokeStyle=active?'#819a68':C.line;ctx.lineWidth=1.5;ctx.stroke();
      ctx.beginPath();ctx.arc(j.x,j.y,j.radius-19,0,Math.PI*2);ctx.strokeStyle='rgba(142,128,105,.22)';ctx.lineWidth=1;ctx.stroke();
      ctx.beginPath();ctx.arc(j.x+stickX,j.y+stickY,19,0,Math.PI*2);ctx.fillStyle=active?'rgba(129,154,104,.94)':'rgba(255,250,240,.94)';ctx.fill();ctx.strokeStyle=C.line;ctx.stroke();
      if(!active)text('走',j.x,j.y,13,C.ink,'center');
      hit.push({id:'joystick',label:'自由行走',x:j.x-j.radius,y:j.y-j.radius,w:j.radius*2,h:j.radius*2,joystick:true,disabled:false});
      const farm=options.getFarmAction?.();
      if(farm)button('farm-context',farm.label,w-toggleW-10,toggleY-52,toggleW,40,()=>invoke(options.onFarmAction,[farm.id]),{primary:true});
      else if(options.getCanEnterYard?.())button('enter-yard','进湖畔小院',w-toggleW-10,toggleY-52,toggleW,40,()=>invoke(options.onEnterYard),{primary:true});
      else if(options.onVisitYard)button('visit-yard','先去湖畔小院',w-toggleW-10,toggleY-52,toggleW,40,()=>invoke(options.onVisitYard));
    }
    if(expanded){
      const pw=landscape?Math.min(370,w*.48):Math.min(440,w-20),px=landscape?w-pw-10:10;
      const py=landscape?top:Math.max(top+116,h-bottom-43-Math.min(465,h*.58)),ph=toggleY-py-8;
      panel={x:px,y:py,w:pw,h:ph};round(px,py,pw,ph,16,'rgba(255,250,240,.98)',C.line);
      text('安家、种养与背篓',px+13,py+22,15);button('close','×',px+pw-42,py+7,32,29,close);
      body={x:px+8,y:py+44,w:pw-16,h:Math.max(30,ph-52)};
      ctx.save();ctx.beginPath();ctx.rect(body.x,body.y,body.w,body.h);ctx.clip();let y=body.y+8-scroll;const bx=body.x+4,bw=body.w-8;
      const line=(value,size=11,color=C.muted)=>{text(value,bx+3,y+9,size,color,'left',bw-6);y+=22;};
      const row=(id,label,fn,disabled=false)=>{button(id,label,bx,y,bw,37,fn,{disabled,clip:true});y+=43;};
      line(s.name?`${s.name}的瑞丽生活`:'欢迎，先取名再安家',13,C.ink);
      if(!s.name)row('name','给自己取名 · 开始生活',enterName);
      if(home){
        line(`家园 (${Math.round(home.x)}, ${Math.round(home.z)}) · 小羊${home.animals}只`);
        line(home.crop?`萝卜：${seconds(home.readyAt)?seconds(home.readyAt)+'秒后成熟':'可以收获'}`:'菜地：'+(home.field?'等待播种':'尚未开垦'));
        const cycles=home.animals?Math.min(H.PRODUCE_CAP,Math.max(0,Math.floor((Date.now()-home.produceAt)/(H.PRODUCE_INTERVAL.sheep*1000)))):0;
        line(`背篓：萝卜${home.basket.carrot}根 · 羊毛${home.basket.wool}份`);
        line(home.animals?`待收羊毛 ${cycles*home.animals}份`:'可以领养一只小羊陪伴你');
      }else line('羊圈旁有预留空地，也可自由选址。');
      line('1 · 选址与房屋',12,C.ink);
      row('settle',home?'搬到羊圈旁 · 免费':`羊圈旁安家 · ${H.CUSTOM_PLOT_PRICE}安币`,named(()=>invoke(options.onSettle,[{x:-518,z:48}])));
      row('choose','地图上另选空地',named(async()=>{close();const r=await invoke(options.onChooseSpot);if(r.ok)toast('点击空草地安家；成功后才扣币');}));
      row('hut',home?.hut?'房屋已搭好':'免费搭建房屋',named(()=>invoke(options.onAction,['hut'])),!!home?.hut);
      row('field',home?.field?'菜地已开好':'免费开菜地',named(()=>invoke(options.onAction,['field'])),!!home?.field);
      row('bamboo',home?.bamboo?'住宅已升级':`住宅升级 · ${H.BAMBOO_PRICE}安币`,named(()=>invoke(options.onAction,['bamboo'])),!!home?.bamboo);
      line('首次安家600；已有家园搬家免费。');
      line('2 · 种植与养殖',12,C.ink);
      row('plant',`播种萝卜 · ${H.BEDS*H.CARROT_SEED_PER_BED}安币`,named(()=>invoke(options.onAction,['plant'])));
      row('harvest','收获萝卜',named(()=>invoke(options.onAction,['harvest'])));
      row('sheep',`领养小羊 · ${H.ANIMAL_PRICE.sheep}安币`,named(()=>invoke(options.onAction,['sheep'])));
      row('collect','收取羊毛',named(()=>invoke(options.onAction,['collect'])));
      line(`萝卜${H.CARROT_GROW_SEC}秒；羊毛${H.PRODUCE_INTERVAL.sheep}秒/轮。`);
      line('3 · 背篓与集市',12,C.ink);
      const value=home?home.basket.carrot*H.CARROT_SELL+home.basket.wool*H.PRODUCE_SELL.wool:0;
      row('sell',value?`出售背篓 · +${value}安币`:'出售背篓收获',named(()=>invoke(options.onAction,['sell'])));
      row('supply',s.supplyClaimed?'免费试玩补给已领取':`免费领取一次${Economy.trialSupplyCoins}安币`,named(()=>invoke(options.onAction,['supply'])),!!s.supplyClaimed);
      line('本机自动保存 · 无充值 · 无云同步');line('房屋目前为外观，不支持进入室内。');
      if(error)line(error,11,C.error);
      maxScroll=Math.max(0,y+scroll-body.y-body.h+8);scroll=clamp(scroll,0,maxScroll);ctx.restore();
      if(maxScroll){const barH=Math.max(28,body.h*body.h/(body.h+maxScroll));round(px+pw-5,body.y+(body.h-barH)*scroll/maxScroll,2,barH,1,'#b8ad96');}
    }
    if(message&&Date.now()<until){const tw=Math.min(w-24,440),x=(w-tw)/2,y=Math.min(h-bottom-100,top+119);round(x,y,tw,43,12,'rgba(255,250,236,.96)',C.line);text(message,x+tw/2,y+21,12,error?C.error:C.ink,'center',tw-20);}
    ctx.restore();
  }
  function points(event,changed=false){const list=changed?event?.changedTouches:event?.touches;return Array.from(list||[]).map(p=>({x:p.x??p.clientX??0,y:p.y??p.clientY??0,id:p.identifier??p.id??0}));}
  function find(p){for(let i=hit.length-1;i>=0;i--){const target=hit[i];if(contains(target,p)&&(!target.joystick||Math.hypot(p.x-joystick().x,p.y-joystick().y)<=joystick().radius))return target;}return null;}
  function handleTouch(phase,event){
    if(disposed)return false;phase=String(phase||event?.type||'').replace(/^touch/i,'').toLowerCase();
    if(phase==='cancel'){const owned=touches.size>0;touches.clear();releasePad();return owned;}
    const changed=points(event,true),list=phase==='start'||phase==='end'?(changed.length?changed:points(event)):points(event);
    if(!list.length)return false;let handled=false;
    for(const p of list){
      if(phase==='start'){
        if(touches.has(p.id)){handled=true;continue;}
        const target=find(p),inPanel=contains(panel,p);
        if(target?.joystick&&joystickId!==null)continue;
        if(target||inPanel){handled=true;touches.set(p.id,{target,sx:p.x,sy:p.y,lastY:p.y,moved:false,scroll:inPanel&&contains(body,p)});
          if(target?.joystick){joystickId=p.id;moveStick(p);}}
      }else if(phase==='move'){
        const t=touches.get(p.id);if(!t)continue;handled=true;t.moved ||= Math.hypot(p.x-t.sx,p.y-t.sy)>7;
        if(p.id===joystickId){moveStick(p);continue;}
        if(t.scroll&&t.moved)scroll=clamp(scroll+t.lastY-p.y,0,maxScroll);t.lastY=p.y;
      }else if(phase==='end'){
        const t=touches.get(p.id);if(!t)continue;handled=true;touches.delete(p.id);
        if(p.id===joystickId){releasePad();continue;}
        if(!t.moved&&t.target&&!t.target.disabled&&contains(t.target,p))t.target.fn?.();
      }
    }return handled;
  }
  return{resize,render,handleTouch,toast,open,close,
    ownsTouch:id=>touches.has(id),
    blocksPoint:(x,y)=>!!find({x,y})||contains(panel,{x,y}),
    snapshot:()=>({expanded,busy,scroll,maxScroll,panel:panel&&{...panel},body:body&&{...body},error,night:timeIndex===2,time:times[timeIndex].key,
      joystick:{...joystick(),knobX:joystick().x+stickX,knobY:joystick().y+stickY,active:joystickId!==null,input:{x:moveX,z:moveZ}},
      hitboxes:hit.map(({fn,...r})=>({...r}))}),
    dispose(){if(disposed)return;disposed=true;touches.clear();releasePad();if(keyboard)wx.offKeyboardConfirm?.(keyboard);hit=[];},
  };
}
