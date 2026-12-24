import Avatar from '../src/open-world/vendor/avatar.cjs';
import Houses from '../src/open-world/vendor/houses.cjs';
import { createHouseSprites } from '../src/open-world/fusion-houses.js';

const LABELS = { gender:'性别',age:'年龄',build:'体型',skin:'肤色',face:'脸型',hair:'发型',hairColor:'发色',top:'上装',topColor:'上装颜色',pattern:'衣服纹样',bottom:'下装',bottomColor:'下装颜色',shoes:'鞋子',shoeColor:'鞋子颜色',head:'头饰',acc:'配饰',height:'身高' };
const PRESETS = [['daiGirl','傣家姑娘'],['daiBoy','傣家少年'],['jingpoMum','景颇阿姐'],['fairYouth','田野青年'],['oldMan','寨中长者'],['kid','花间小童']];
const ACTIONS = [['hut','免费搭小屋'],['field','免费开菜地'],['plant','种萝卜 · 72'],['harvest','收菜入背篓'],['sheep','领小羊 · 260'],['collect','收集羊毛'],['sell','出售背篓'],['bamboo','建竹楼 · 500']];
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const copy = o => JSON.parse(JSON.stringify(o));
const COLORS = { paper:'#fffaf0',ink:'#485b3e',muted:'#7d896e',line:'#cad4b6',leaf:'#77975c',pale:'#edf2df',error:'#ad6450' };

/** Native Canvas UI. All persisted mutations belong to the host callbacks. */
export function createFusionUI(options) {
  const {ctx,canvas,wx,getState=()=>({}),getMode=()=> 'map'} = options;
  const catalog = Avatar.catalog(), fields = Object.keys(catalog);
  let width = 390,height = 844,now = Date.now(),hit = [],panelBounds = null,keyboardConfirm = null;
  let transform = {x:0,y:0,s:1},panelTransformed=false;
  let houseSprites = null;
  const state = { panel:null,avatarDraft:null,houseDraft:null,housePage:0,avatarPage:0,preset:0,
    placement:null,error:'',busy:false,toast:'',toastUntil:0,safeTop:0,safeBottom:0 };
  const snapshot = () => { const s=getState()||{};return s.state||s; };
  function toast(message) {state.toast=String(message||'');state.toastUntil=Date.now()+2800;}
  function rounded(x,y,w,h,r,fill,stroke) {
    const a=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+a,y);ctx.lineTo(x+w-a,y);ctx.quadraticCurveTo(x+w,y,x+w,y+a);ctx.lineTo(x+w,y+h-a);ctx.quadraticCurveTo(x+w,y+h,x+w-a,y+h);ctx.lineTo(x+a,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-a);ctx.lineTo(x,y+a);ctx.quadraticCurveTo(x,y,x+a,y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }
  function text(message,x,y,size=13,color=COLORS.ink,align='left',maxWidth) {
    ctx.fillStyle=color;ctx.font=`${size}px sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';
    if(maxWidth) {let s=String(message);while(s.length>1&&ctx.measureText(s).width>maxWidth)s=s.slice(0,-2)+'…';ctx.fillText(s,x,y);}
    else ctx.fillText(String(message),x,y);
  }
  function lines(message,x,y,maxWidth,size=12,color=COLORS.muted,maxLines=3) {
    ctx.font=`${size}px sans-serif`;let row='',n=0;
    for(const ch of String(message)){if(row&&ctx.measureText(row+ch).width>maxWidth){text(row,x,y+n*(size+6),size,color);row='';n++;if(n>=maxLines)return n*(size+6);}row+=ch;}
    if(row)text(row,x,y+n*(size+6),size,color);return (n+1)*(size+6);
  }
  function button(id,label,x,y,w,h,callback,{primary=false,disabled=false,selected=false,size=12}={}) {
    ctx.save();if(disabled)ctx.globalAlpha=.46;
    rounded(x,y,w,h,12,primary?COLORS.leaf:selected?'#dce9c7':COLORS.paper,primary?COLORS.leaf:COLORS.line);
    text(label,x+w/2,y+h/2,size,primary?'#ffffff':COLORS.ink,'center',w-10);ctx.restore();
    hit.push({id,label,x:transform.x+x*transform.s,y:transform.y+y*transform.s,w:w*transform.s,h:h*transform.s,callback,disabled});
  }
  async function invoke(fn,args=[],{close=false,message}={}) {
    if(state.busy)return {ok:false};state.busy=true;state.error='';
    try {
      if(typeof fn!=='function'){state.error='这项操作还在准备中';return {ok:false};}
      const r=await fn(...args);
      if(r?.ok===false){state.error=r.error?.message||r.message||'本次没有保存，请重试';toast(state.error);return r;}
      if(close)closePanel();if(r?.msg||message)toast(r?.msg||message);return r||{ok:true};
    }catch{state.error='本次没有保存，请重试';toast(state.error);return {ok:false};}
    finally{state.busy=false;}
  }
  function closePanel(){state.panel=null;state.avatarDraft=null;state.houseDraft=null;state.error='';}
  function open(panel) {
    const s=snapshot();state.error='';
    if(panel==='farm'&&!s.home)panel='land';
    if(panel==='house'&&!s.home?.hut){toast('先安家，再免费搭一座小屋');return;}
    if(panel==='avatar'&&!s.name){open('welcome');return;}
    options.onOpen?.(panel);
    state.panel=panel;state.avatarDraft=null;state.houseDraft=null;
    if(panel==='house') {state.houseDraft=copy(s.houseAppearance||{styleId:s.home?.bamboo?'dai_stilt':'thatch_bamboo',tier:0,seed:s.name||''});state.housePage=Math.floor(Math.max(0,Houses.STYLES.findIndex(x=>x.id===state.houseDraft.styleId))/3);}
    if(panel==='avatar'){state.avatarDraft=Avatar.normalizeDesc(s.avatarAppearance||Avatar.applyPreset('daiGirl'));state.avatarPage=0;}
  }
  function enterName(){
    const success=res=>{if(!res?.confirm)return;const value=String(res.content||res.value||'').trim();invoke(options.onName,[value],{close:true});};
    if(typeof wx?.showModal==='function') {
      wx.showModal({title:'给自己取个名字',content:snapshot().name||'',placeholderText:'1–12 个字',editable:true,confirmText:'开始生活',success,
        fail:()=>keyboardName()});
    } else keyboardName();
  }
  function keyboardName(){
    if(typeof wx?.showKeyboard!=='function'){state.error='请在微信里输入名字';return;}
    if(keyboardConfirm)wx.offKeyboardConfirm?.(keyboardConfirm);
    keyboardConfirm=res=>{wx.offKeyboardConfirm?.(keyboardConfirm);keyboardConfirm=null;wx.hideKeyboard?.();successKeyboard(res);};
    function successKeyboard(res){invoke(options.onName,[String(res.value||'').trim()],{close:true});}
    wx.onKeyboardConfirm?.(keyboardConfirm);wx.showKeyboard({defaultValue:snapshot().name||'',maxLength:12,multiple:false,confirmHold:false,confirmType:'done'});
  }
  function ensureHouseSprites(){if(!houseSprites&&typeof wx?.createCanvas==='function')houseSprites=createHouseSprites(()=>wx.createCanvas());return houseSprites;}
  function housePreview(record,x,y,w,h) {
    try {const p=ensureHouseSprites()?.get(record);if(!p)return;const s=Math.min(w/p.width,h/p.height);ctx.drawImage(p.canvas,x+(w-p.width*s)/2,y+(h-p.height*s)/2,p.width*s,p.height*s);}catch{ text('房型预览',x+w/2,y+h/2,12,COLORS.muted,'center'); }
  }
  function panel(title,h) {
    const landscape=width>height*1.3;
    const actualW=landscape?Math.min(390,width*.48):Math.min(480,width-16);
    const x=landscape?width-actualW-8:(width-actualW)/2;
    const bottom=12+state.safeBottom;
    const available=height-state.safeTop-(landscape?10:88)-bottom;
    const scale=Math.min(1,Math.max(.5,available/h)),w=actualW/scale,y=height-bottom-h*scale;
    panelBounds={x,y,w:actualW,h:h*scale};transform={x,y,s:scale};panelTransformed=true;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    rounded(0,0,w,h,21,'rgba(255,250,240,.98)',COLORS.line);
    text(title,16,24,17);
    button('close','×',w-44,9,32,30,closePanel,{size:20});return {x:14,y:51,w:w-28,h:h-65,bottom:h-14};
  }
  function errorAt(box){if(state.error)text(state.error,box.x,box.bottom-2,11,COLORS.error,'left',box.w);}
  function drawWelcome(){
    ctx.fillStyle='rgba(60,75,43,.22)';ctx.fillRect(0,0,width,height);
    const b=panel('在这里，慢慢生活',250);
    lines('带着 1000 安币，在羊圈旁安家，养只小羊，种一畦菜。',b.x,b.y+8,b.w,14,COLORS.ink,3);
    button('name','给自己取名 · 开始生活',b.x,b.y+77,b.w,46,enterName,{primary:true,size:15});
    text('免费单人试玩 · 进度保存在本机',b.x+b.w/2,b.y+144,11,COLORS.muted,'center');errorAt(b);
  }
  function drawLand(){
    const s=snapshot(),p=state.placement;const b=panel(s.home?'搬到更喜欢的地方':'选一片喜欢的空地',224);
    lines(p?.reason||'关闭面板，点地图选择空地；也可先去羊圈旁推荐地。',b.x,b.y+5,b.w,12,COLORS.muted,2);
    if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z))text(`选址 ${Math.round(p.x)}, ${Math.round(p.z)}`,b.x,b.y+45,12);
    const gap=7,bw=(b.w-gap)/2;
    button('landRecommend','羊圈旁推荐地',b.x,b.y+66,bw,40,()=>invoke(options.onTravel,['recommend']));
    button('landConfirm',s.home?'免费搬家':'600 安币 · 安家',b.x+bw+gap,b.y+66,bw,40,()=>invoke(options.onSettle,[],{close:true}),{primary:true,disabled:p?.ok===false});
    button('landPick','收起面板 · 选址',b.x,b.y+114,b.w,36,()=>{state.panel=null;options.onView?.('placement');toast('点空地选址，再点下方“确认安家”');});errorAt(b);
  }
  function drawFarm(){
    const s=snapshot(),h=s.home;if(!h){state.panel='land';drawLand();return;}
    const b=panel((s.name||'我')+'的湖畔人家',370);
    const seconds=h.crop?Math.max(0,Math.ceil((h.readyAt-now)/1000)):0;
    text(`${s.coins||0} 安币 · 小羊 ${h.animals||0} 只`,b.x,b.y+4,13);
    text(`背篓：萝卜 ${h.basket?.carrot||0} / 羊毛 ${h.basket?.wool||0}${h.crop?' · '+(seconds?seconds+' 秒后收菜':'萝卜成熟了'):''}`,b.x,b.y+26,11);
    const disabled={hut:h.hut,field:!h.hut||h.field,plant:!h.field||!!h.crop||s.coins<72,harvest:!h.crop||seconds>0,sheep:!h.hut||s.coins<260||h.animals>=16,collect:!h.animals,sell:!h.basket?.carrot&&!h.basket?.wool,bamboo:!h.hut||h.bamboo||s.coins<500};
    const gap=7,bw=(b.w-gap)/2;
    ACTIONS.forEach(([id,label],i)=>button('action-'+id,label,b.x+(i%2)*(bw+gap),b.y+49+Math.floor(i/2)*44,bw,37,()=>invoke(options.onAction,[id]),{disabled:!!disabled[id]}));
    button('house-open','免费房型试装 · 竹楼 / 木屋 / 大院',b.x,b.y+232,b.w,39,()=>open('house'),{disabled:!h.hut});errorAt(b);
  }
  function drawHouses(){
    const b=panel('住成自己喜欢的样子',348),record=state.houseDraft;if(!record)return;
    const style=Houses.STYLE_MAP[record.styleId],page=state.housePage,start=page*3,gap=7,bw=(b.w-gap*2)/3;
    text('免费试装，家当、菜地和余额都保留',b.x,b.y+1,11,COLORS.muted);
    for(let i=0;i<3;i++){const item=Houses.STYLES[start+i];if(!item)continue;const x=b.x+i*(bw+gap),y=b.y+16;
      button('house-'+item.id,'',x,y,bw,88,()=>{state.houseDraft={...record,styleId:item.id};},{selected:item.id===record.styleId});
      housePreview({...record,styleId:item.id},x+4,y+3,bw-8,61);text(item.name,x+bw/2,y+75,11,COLORS.ink,'center',bw-8);
    }
    button('house-prev','‹',b.x,b.y+111,36,30,()=>{state.housePage=(page+2)%3;});
    text(`房型 ${page+1} / 3 · ${style?.name||''}`,b.x+b.w/2,b.y+126,12,COLORS.ink,'center');
    button('house-next','›',b.x+b.w-36,b.y+111,36,30,()=>{state.housePage=(page+1)%3;});
    ['简式','常式','精式'].forEach((label,i)=>button('tier-'+i,label,b.x+i*(bw+gap),b.y+151,bw,35,()=>{state.houseDraft={...record,tier:i};},{selected:record.tier===i}));
    button('house-save','免费换成这座房子',b.x,b.y+199,b.w,43,()=>invoke(options.onChooseHouse,[record.styleId,record.tier,record.seed],{close:true}),{primary:true});errorAt(b);
  }
  function drawAvatar(){
    const b=panel('我的模样 · 所有外观免费',413),desc=state.avatarDraft;if(!desc)return;
    const previewX=b.x+b.w-47,previewY=b.y+103;
    rounded(previewX-38,b.y-1,76,113,14,COLORS.pale);
    try{Avatar.drawAvatar(ctx,desc,{x:previewX,y:previewY,s:85,pose:'idle',dir:'s'});}catch{}
    button('avatar-random','随机青年',b.x,b.y+4,b.w-93,32,()=>{state.avatarDraft=Avatar.randomDesc({seed:String(Date.now()),age:'young'});});
    const preset=PRESETS[state.preset];
    button('avatar-preset',preset[1]+' ›',b.x,b.y+44,b.w-93,32,()=>{state.preset=(state.preset+1)%PRESETS.length;state.avatarDraft=Avatar.applyPreset(PRESETS[state.preset][0]);});
    text('点左右箭头逐项试穿',b.x,b.y+94,11,COLORS.muted);
    const page=state.avatarPage,start=page*4;
    for(let i=0;i<4;i++){const field=fields[start+i];if(!field)continue;const list=catalog[field],index=list.findIndex(o=>o.id===desc[field]),y=b.y+122+i*35;
      text(LABELS[field],b.x,y+14,12);
      const change=delta=>{state.avatarDraft=Avatar.normalizeDesc({...state.avatarDraft,[field]:list[(index+delta+list.length)%list.length].id});};
      button('avatar-'+field+'-prev','‹',b.x+76,y,31,29,()=>change(-1));
      text(list[index]?.name||'',b.x+107+(b.w-145)/2,y+14,12,COLORS.ink,'center',b.w-150);
      button('avatar-'+field+'-next','›',b.x+b.w-31,y,31,29,()=>change(1));
    }
    button('avatar-page-prev','上一页',b.x,b.y+270,72,29,()=>{state.avatarPage=(page+4)%5;});
    text(`${page+1} / 5`,b.x+b.w/2,b.y+285,12,COLORS.muted,'center');
    button('avatar-page-next','下一页',b.x+b.w-72,b.y+270,72,29,()=>{state.avatarPage=(page+1)%5;});
    button('avatar-save','免费保存模样',b.x,b.y+309,b.w,39,()=>invoke(options.onChooseAvatar,[copy(state.avatarDraft)],{close:true}),{primary:true});errorAt(b);
  }
  function drawTemple(){
    const s=snapshot(),t=s.temple||{},cols=width>height*1.3?5:3,gap=6,bw=(width-20-gap*(cols-1))/cols,bh=42,rows=Math.ceil(10/cols),y=height-state.safeBottom-10-rows*(bh+gap);
    rounded(5,y-8,width-10,rows*(bh+gap)+11,18,'rgba(255,250,240,.95)',COLORS.line);
    const items=[['pray','合掌'],['bow','礼拜 '+(t.bow||0)],['fish','木鱼 '+(t.fishCount||0)],['beads','念珠 '+(t.beads||0)],['sit','静坐 / 起身'],['knot','挂红结 '+(t.knots||0)],['autoBow','自动礼拜'],['autoFish','自动木鱼'],['sound','声音开关'],['exit','走出庭院']];
    items.forEach(([id,label],i)=>button('temple-'+id,label,10+(i%cols)*(bw+gap),y+Math.floor(i/cols)*(bh+gap),bw,bh,()=>invoke(options.onTemple,[id])));
    panelBounds={x:0,y:y-8,w:width,h:height-y+8};
  }
  function drawHud(){
    const s=snapshot(),top=state.safeTop+8;
    rounded(8,top,width-16,55,17,'rgba(255,250,240,.93)',COLORS.line);
    const wallet=(s.coins||0)+' 安币';ctx.font='13px sans-serif';
    const nameWidth=Math.max(0,width-20-ctx.measureText(wallet).width-12-88);
    text('安和里',20,top+18,17);
    if(nameWidth>16)text(s.name||'瑞丽湖畔',88,top+18,12,COLORS.muted,'left',nameWidth);
    text(wallet,width-20,top+18,13,'#96743b','right');
    text(getMode()==='temple'?'瑞丽总佛寺 · 庭院样板':'点地走路 · 拖动转向 · 双指缩放',20,top+40,10,COLORS.muted,'left',width-35);
    const labels=[['pen','绵绵羊圈'],['temple','总佛寺'],['home','我的家'],['avatar','我的模样']];
    const gap=5,bw=(width-16-gap*3)/4;
    labels.forEach(([id,label],i)=>button('hud-'+id,label,8+i*(bw+gap),top+64,bw,33,()=>id==='avatar'?open('avatar'):invoke(options.onTravel,[id])));
    if(getMode()!=='temple'){
      const y=top+104;
      button('view-zoomOut','−',8,y,31,30,()=>invoke(options.onView,['zoomOut']),{size:17});
      button('view-overview','全图',44,y,47,30,()=>invoke(options.onView,['overview']),{size:11});
      button('view-zoomIn','+',96,y,31,30,()=>invoke(options.onView,['zoomIn']),{size:17});
    }
  }
  function drawDock(){
    const s=snapshot(),gap=5,bw=(width-16-gap*3)/4,y=height-state.safeBottom-53;
    const items=[['land',s.home?'自由搬家':'安家选址',()=>open('land')],['farm','种养背篓',()=>open('farm')],['supply',s.supplyClaimed?'补给已领':'补给 +3000',()=>invoke(options.onAction,['supply'])],['follow','找回人物',()=>invoke(options.onView,['follow'])]];
    items.forEach(([id,label,fn],i)=>button('dock-'+id,label,8+i*(bw+gap),y,bw,43,fn,{primary:id==='land',disabled:id==='supply'&&!!s.supplyClaimed,size:11}));
    if(state.placement&&!state.panel)button('placement-reopen','确认安家',width/2-65,y-48,130,37,()=>open('land'),{primary:true});
  }
  function draw(w,h,at=Date.now()) {
    width=Math.max(240,w||canvas?.width||390);height=Math.max(240,h||canvas?.height||844);now=at;hit=[];panelBounds=null;transform={x:0,y:0,s:1};panelTransformed=false;
    const s=snapshot();if(!s.name&&!state.panel)state.panel='welcome';
    ctx.save();ctx.globalAlpha=1;ctx.lineWidth=1;
    drawHud();if(getMode()==='temple'&&!state.panel)drawTemple();else if(!state.panel)drawDock();
    if(state.panel)hit=[];
    if(state.panel==='welcome')drawWelcome();else if(state.panel==='land')drawLand();else if(state.panel==='farm')drawFarm();else if(state.panel==='house')drawHouses();else if(state.panel==='avatar')drawAvatar();
    if(panelTransformed){ctx.restore();panelTransformed=false;transform={x:0,y:0,s:1};}
    if(now<state.toastUntil&&state.toast){
      ctx.font='12px sans-serif';const tw=Math.min(width-30,ctx.measureText(state.toast).width+28),x=(width-tw)/2,y=state.safeTop+112;
      rounded(x,y,tw,38,15,'rgba(65,82,48,.94)');text(state.toast,width/2,y+19,12,'#fffaf0','center',tw-18);
    }
    if(state.busy) {rounded(width/2-47,height/2-20,94,40,13,'#566a48');text('正在保存…',width/2,height/2,12,'#fff','center');}
    ctx.restore();
  }
  function tap(x,y) {
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    for(let i=hit.length-1;i>=0;i--){const b=hit[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){if(!b.disabled&&!state.busy)b.callback?.();return true;}}
    if(state.panel==='welcome')return true;
    if(panelBounds&&x>=panelBounds.x&&x<=panelBounds.x+panelBounds.w&&y>=panelBounds.y&&y<=panelBounds.y+panelBounds.h)return true;
    // A sheet consumes the gesture outside itself, except land selection.
    return !!state.panel&&state.panel!=='land';
  }
  function blocksPoint(x,y){if(state.panel==='welcome'||(state.panel&&state.panel!=='land'))return true;return hit.some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)||!!(panelBounds&&x>=panelBounds.x&&x<=panelBounds.x+panelBounds.w&&y>=panelBounds.y&&y<=panelBounds.y+panelBounds.h);}
  return {draw,tap,open,close:closePanel,toast,state,blocksPoint,
    getHitRects(){return hit.map(({id,label,x,y,w,h,disabled})=>({id,label,x,y,w,h,enabled:!disabled&&!state.busy}));},
    getPanelBounds(){return panelBounds?{...panelBounds}:null;},
    setPlacement(p){state.placement=p?{...p}:null;},
    setSafeArea({top=0,bottom=0}={}){state.safeTop=Math.max(0,top);state.safeBottom=Math.max(0,bottom);},
    get avatarAppearance(){return state.avatarDraft||snapshot().avatarAppearance||Avatar.applyPreset('daiGirl');},
    get houseAppearance(){return state.houseDraft||snapshot().houseAppearance;},
    dispose(){if(keyboardConfirm)wx?.offKeyboardConfirm?.(keyboardConfirm);keyboardConfirm=null;houseSprites?.dispose();hit=[];state.panel=null;}
  };
}
