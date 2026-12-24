const C={paper:'#fffaf0',ink:'#5c503f',muted:'#8b7c65',line:'#d2c5ac',green:'#788e61',pale:'#eee9d9',danger:'#a85f4e'};
const BUILDS=[['木屋',600],['谷仓',420],['棚屋',180],['鸡舍',250],['围栏',300]];
const ANIMALS=[['chicken','小鸡',140],['pig','小猪',180],['cow','奶牛',450]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const inside=(p,r)=>!!p&&!!r&&p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;

/** Native host UI only: Muse's world art and all game rules stay in the runtime. */
export function createVillageUI({ctx,getModel=()=>({}),onAction=()=>{},onMove=()=>{}}={}){
  if(!ctx)throw new TypeError('Village UI requires a Canvas 2D context');
  let view={width:390,height:844,safeTop:0,safeBottom:0,safeLeft:0,safeRight:0};
  let hitboxes=[],panel=null,body=null,menu=null,scroll=0,maxScroll=0,busy=false,disposed=false;
  let joystickId=null,stickX=0,stickY=0,message='',until=0;
  const touches=new Map();
  const model=()=>getModel()||{};
  const joystick=()=>({x:(view.safeLeft||0)+64,y:view.height-(view.safeBottom||0)-97,radius:48});
  function round(r,fill,stroke,radius=10){
    const {x,y,w,h}=r,a=Math.max(0,Math.min(radius,w/2,h/2));ctx.beginPath();ctx.moveTo(x+a,y);ctx.lineTo(x+w-a,y);ctx.quadraticCurveTo(x+w,y,x+w,y+a);ctx.lineTo(x+w,y+h-a);ctx.quadraticCurveTo(x+w,y+h,x+w-a,y+h);ctx.lineTo(x+a,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-a);ctx.lineTo(x,y+a);ctx.quadraticCurveTo(x,y,x+a,y);ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }
  function text(value,x,y,size=12,color=C.ink,align='left',maxWidth=Infinity){
    ctx.font=`${size}px sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;let s=String(value??'');
    if(Number.isFinite(maxWidth)&&ctx.measureText(s).width>maxWidth){while(s.length>1&&ctx.measureText(s+'…').width>maxWidth)s=s.slice(0,-1);s+='…';}ctx.fillText(s,x,y);
  }
  function button(id,label,r,action,arg,{disabled=false,primary=false,clip=false}={}){
    ctx.save();if(disabled)ctx.globalAlpha=.43;round(r,primary?C.green:'rgba(255,250,240,.96)',C.line,9);text(label,r.x+r.w/2,r.y+r.h/2,12,primary?'#fff':C.ink,'center',r.w-14);ctx.restore();
    let box={...r};if(clip&&body){const top=Math.max(r.y,body.y),bottom=Math.min(r.y+r.h,body.y+body.h);if(bottom<=top)return;box={...r,y:top,h:bottom-top};}
    hitboxes.push({...box,id,label,action,arg,disabled});
  }
  function toast(value){message=String(value||'');until=Date.now()+4000;}
  async function invoke(action,arg){
    if(disposed||busy||model().loading)return;
    if(action==='toggle'){menu=menu===arg?null:arg;scroll=0;maxScroll=0;return;}
    if(action==='close'){menu=null;scroll=0;return;}
    busy=true;
    try{const result=await onAction(action,arg);if(disposed)return;
      if(result?.ok===false)toast(result.error?.message||result.message||result.msg||'这次操作没有完成');else if(result?.msg||result?.message)toast(result.msg||result.message);
      if(action==='select'){menu=null;scroll=0;}
    }catch(error){if(!disposed)toast(error?.message||'操作未完成，请重试');}finally{busy=false;}
  }
  function release(){
    touches.clear();joystickId=null;stickX=0;stickY=0;onMove(0,0);
  }
  function resize(value){view={...view,...value};release();scroll=0;render();}
  function moveStick(p){
    const j=joystick(),dx=p.x-j.x,dy=p.y-j.y,length=Math.hypot(dx,dy),travel=29,n=length||1;
    const amount=clamp((length/travel-.08)/.92,0,1),extent=Math.min(length,travel);
    stickX=dx/n*extent;stickY=dy/n*extent;onMove(dx/n*amount||0,-dy/n*amount||0);
  }
  function render(){
    if(disposed)return;const m=model(),w=view.width,h=view.height,L=(view.safeLeft||0)+8,R=w-(view.safeRight||0)-8,top=(view.safeTop||0)+7,bottom=h-(view.safeBottom||0),landscape=w>h*1.18;
    hitboxes=[];panel=null;body=null;const disabled=busy||!!m.loading,money=Number(m.money)||0;
    ctx.save();
    const hud={x:L,y:top,w:Math.min(265,R-L-90),h:51};round(hud,'rgba(255,250,240,.92)',null,12);
    text('安和里 · 瑞丽村落',L+11,top+15,14);text(`${money.toLocaleString('zh-CN')} 安币  ·  ${String(Math.floor(Number(m.hour)||0)).padStart(2,'0')}:00`,L+11,top+35,12,C.ink,'left',hud.w-20);
    button('zoomIn','＋',{x:R-70,y:top+3,w:32,h:32},'zoomIn',undefined,{disabled});
    button('zoomOut','−',{x:R-32,y:top+3,w:32,h:32},'zoomOut',undefined,{disabled});
    const notice=m.loading?'正在载入瑞丽村落…':m.error?.message||m.error||(Date.now()<until?message:m.notice);
    if(notice){round({x:L,y:top+57,w:R-L,h:24},'rgba(255,250,240,.94)',null,7);text(notice,(L+R)/2,top+69,11,m.error?C.danger:C.muted,'center',R-L-16);}
    if(menu){
      const panelW=landscape?Math.min(300,(R-L)*.37):Math.min(420,R-L),px=landscape?R-panelW:L;
      const py=top+(notice?88:59),limit=landscape?bottom-192:h/2-45;
      const ph=Math.max(88,Math.min(350,limit-py));panel={x:px,y:py,w:panelW,h:ph};
      round(panel,'rgba(255,250,240,.97)',C.line,13);
      const title=menu==='build'?'建造自己的家':menu==='animal'?'小动物与陪伴':'瑞丽集市';
      text(title,px+12,py+21,14);button('close','×',{x:px+panelW-37,y:py+7,w:29,h:27},'close');
      body={x:px+8,y:py+42,w:panelW-16,h:ph-49};
      ctx.save();ctx.beginPath();ctx.rect(body.x,body.y,body.w,body.h);ctx.clip();let y=body.y+3-scroll;const rowH=38,gap=6;
      const line=(s,color=C.muted)=>{text(s,body.x+4,y+11,11,color,'left',body.w-8);y+=25;};
      const row=(id,label,action,arg,off=false,primary=false)=>{button(id,label,{x:body.x+2,y,w:body.w-4,h:rowH},action,arg,{disabled:disabled||off,primary,clip:true});y+=rowH+gap;};
      if(menu==='build'){
        line('选择后，点地图空地放置。');
        BUILDS.forEach(([name,cost],index)=>row(`select-${index}`,`${name} · ${cost} 安币`,'select',index,money<cost,m.selected===index));
      }else if(menu==='animal'){
        line('先建好对应圈舍，再领养。');
        ANIMALS.forEach(([kind,name,cost])=>row(`animal-${kind}`,`${name} · ${cost} 安币`,'animal',kind,money<cost));
      }else{
        const inventory=m.inventory||{};
        line(`背篓：鸡蛋 ${inventory.egg||0} · 猪肉 ${inventory.pork||0} · 牛奶 ${inventory.milk||0}`);
        if(!m.nearMarket)line('走到集市附近，即可交易。',C.danger);
        row('sellGoods','出售全部背篓收获','sellGoods',undefined,!m.nearMarket||!Object.values(inventory).some(v=>Number(v)>0));
        row('buyHorse',m.horse?.owned?'已经有一匹马了':'买一匹马','buyHorse',undefined,!m.nearMarket||!!m.horse?.owned);
        row('callHorse',m.horse?.mounted?'马儿就在身边':'呼唤我的马','callHorse',undefined,!m.horse?.owned);
        line('建筑出售：按原价返还 100%。');
        const owned=Array.isArray(m.buildings)?m.buildings:[];
        if(!owned.length)line('还没有可出售的自建房屋。');
        owned.forEach((building,index)=>row(`sellBuilding-${building.id??index}`,
          `${building.name||'建筑'} · 返还 ${Number(building.cost)||0}`,'sellBuilding',building.id,
          !m.nearMarket||!!building.blocked||building.id===undefined));
        line('独立试玩补给 · 无充值');
        row('grant','手动领取 100000 测试安币','grant',undefined,false);
        line('只在当前试玩使用，不影响原存档。');
      }
      maxScroll=Math.max(0,y+scroll-body.y-body.h+4);scroll=clamp(scroll,0,maxScroll);ctx.restore();
      if(maxScroll){const barH=Math.max(15,body.h*body.h/(body.h+maxScroll));round({x:px+panelW-5,y:body.y+(body.h-barH)*scroll/maxScroll,w:2,h:barH},'#b4a68a',null,1);}
    }
    const j=joystick(),active=joystickId!==null;
    ctx.beginPath();ctx.arc(j.x,j.y,j.radius,0,Math.PI*2);ctx.fillStyle='rgba(255,250,240,.65)';ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=C.line;ctx.stroke();
    ctx.beginPath();ctx.arc(j.x+stickX,j.y+stickY,19,0,Math.PI*2);ctx.fillStyle=active?'#81966c':'#fffaf0';ctx.fill();ctx.stroke();if(!active)text('走',j.x,j.y,13,C.ink,'center');
    hitboxes.push({id:'joystick',label:'行走摇杆',x:j.x-j.radius,y:j.y-j.radius,w:j.radius*2,h:j.radius*2,joystick:true,disabled:false});
    const interactW=Math.min(106,(R-L)*.34),interact={x:R-interactW,y:bottom-121,w:interactW,h:46};
    button('interact',m.horse?.mounted?'交互 / 下马':'交互',interact,'interact',undefined,{disabled,primary:true});
    if(Number(m.selected)>=0)button('cancel','取消放置',{x:R-interactW,y:bottom-166,w:interactW,h:32},'cancel',undefined,{disabled});
    const prompt=m.prompt||(Number(m.selected)>=0?'点地图空地，放下选好的建筑':'摇杆行走 · 到房屋与小动物旁交互');
    if(prompt){const py=bottom-184;round({x:L,y:py,w:R-L,h:25},'rgba(255,250,240,.86)',null,7);text(prompt,(L+R)/2,py+12,11,C.ink,'center',R-L-18);}
    const gap=6,btnW=(R-L-gap*2)/3,menuY=bottom-42;
    button('build',menu==='build'?'收起建造':'建造',{x:L,y:menuY,w:btnW,h:29},'toggle','build',{disabled,primary:menu==='build'});
    button('animal',menu==='animal'?'收起养殖':'养殖',{x:L+btnW+gap,y:menuY,w:btnW,h:29},'toggle','animal',{disabled,primary:menu==='animal'});
    button('market',menu==='market'?'收起集市':'集市',{x:L+(btnW+gap)*2,y:menuY,w:btnW,h:29},'toggle','market',{disabled,primary:menu==='market'});
    text('美术：Unknown Horizons · CC BY-SA 3.0',(L+R)/2,bottom-5,8,C.muted,'center',R-L);
    ctx.restore();
  }
  function points(values){return Array.from(values||[]).map(p=>({id:p.id??p.identifier??0,x:p.x??p.clientX,y:p.y??p.clientY})).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));}
  function find(p){for(let i=hitboxes.length-1;i>=0;i--){const box=hitboxes[i];if(inside(p,box)&&(!box.joystick||Math.hypot(p.x-joystick().x,p.y-joystick().y)<=joystick().radius))return box;}return null;}
  function handleTouch(type,event={}){
    if(disposed)return false;if(typeof type==='object'){event=type;type=event.type;}
    const phase=String(type||event.type||'').replace(/^touch/i,'').toLowerCase();
    if(phase==='cancel'){const handled=touches.size>0;release();return handled;}
    const changed=points(event.changedTouches),all=points(event.touches),list=phase==='move'?(all.length?all:changed):(changed.length?changed:all);
    let handled=false;
    for(const p of list){
      if(phase==='start'){
        if(touches.has(p.id)){handled=true;continue;}const target=find(p),inPanel=inside(p,panel);
        if(target?.joystick&&joystickId!==null){handled=true;touches.set(p.id,{blocked:true});continue;}
        if(target||inPanel){handled=true;const capture={target,startX:p.x,startY:p.y,lastY:p.y,moved:false,scroll:inPanel&&inside(p,body)};touches.set(p.id,capture);
          if(target?.joystick){joystickId=p.id;moveStick(p);}}
      }else{
        const capture=touches.get(p.id);if(!capture)continue;handled=true;
        if(capture.blocked){if(phase==='end')touches.delete(p.id);continue;}
        capture.moved ||= Math.hypot(p.x-capture.startX,p.y-capture.startY)>7;
        if(phase==='move'){
          if(p.id===joystickId)moveStick(p);else if(capture.scroll&&capture.moved)scroll=clamp(scroll+capture.lastY-p.y,0,maxScroll);capture.lastY=p.y;
        }else if(phase==='end'){
          touches.delete(p.id);
          if(p.id===joystickId){joystickId=null;stickX=0;stickY=0;onMove(0,0);}
          else if(!capture.moved&&!capture.target?.disabled&&inside(p,capture.target))invoke(capture.target.action,capture.target.arg);
        }
      }
    }
    return handled;
  }
  return {resize,render,handleTouch,release,snapshot(){return {menu,busy,scroll,maxScroll,panel:panel&&{...panel},body:body&&{...body},joystick:{...joystick(),active:joystickId!==null,stickX,stickY},
    hitboxes:hitboxes.map(({action,arg,...box})=>({...box,arg})),capturedIds:[...touches.keys()]};},dispose(){if(disposed)return;release();disposed=true;hitboxes=[];panel=null;body=null;}};
}
