const actionLabels={
  season:'春', 'time-of-day':'白天', interact:'摸摸小羊', water:'给菜地浇水',
  market:'去集市', 'home-route':'回林间小院', livestock:'围栏买卖', mount:'骑马', land:'买田',
  'settle-home':'安家', 'fence-land':'圈地', 'build-fence':'建篱笆',
  'build-house':'选地建房', 'shop-homes':'购买现房', 'housing-close':'关闭', 'housing-back':'返回安家',
  'home-sites':'只买宅地', 'buy-home-site':'买下宅地', 'sell-home-site':'卖出空宅地', 'visit-home-site':'去看地',
  'rename-player':'改名字',
  'north-bank-route':'北岸步道', 'big-map-route':'探索瑞丽', explore:'探索', 'camera-mode':'透视3D', 'field-route':'我的田地', 'route-cancel':'停下', 'fish-log':'鱼类手记',
  'survey-close':'完成选地', 'land-smaller':'缩小', 'land-larger':'放大', 'pen-land':'选地建围栏',
  fishing:'下竿', 'lake-route':'去湖边', 'pen-route':'去围栏',
  reel:'收竿', 'buy-plot':'买地', zoom:'近看', eat:'吃饭', 'market-help':'领开荒补助',
  sow:'播种', irrigate:'浇水', fertilize:'施肥', harvest:'收获', 'buy-seed':'购买种子',
  'buy-seed-pack':'买3份',
  'sell-crops':'卖出收成', 'talk':'搭话', 'homestead-land':'圈地买地', 'plan-house':'规划建房', 'plan-field':'规划种植', 'plan-paddock':'规划养殖', 'rest-home':'回家休息', 'hire-worker':'聘帮工', 'apply-job':'去应聘', 'enroll':'去读书', 'sell-plot':'退回空田', 'sell-goods':'卖出畜产',
  'sell-fish':'卖出鱼获', 'process-goods':'加工坊加工', 'sell-processed':'卖出特产', 'fulfill-order':'交付订单', 'buy-snack':'买小吃', 'house-upgrade':'开工建造', 'house-sell':'挂牌出售宅院',
  'house-repair':'修缮住宅', 'buy-used-house':'买入宅院',
  'house-cancel-sale':'取消挂牌', 'switch-player':'切换试玩角色',
};

function control(textContent=''){
  const listeners=new Map();
  const attributes=new Map();
  return {
    textContent,children:[],dataset:{},hidden:false,disabled:false,open:false,value:'',
    append(...children){this.children.push(...children);},
    add(option){this.append(option);if(this.children.length===1)this.value=String(option.value);},
    replaceChildren(...children){this.children=children;},
    setAttribute(key,value){attributes.set(key,value);},
    getAttribute(key){return attributes.get(key);},
    scrollIntoView(){},
    addEventListener(name,listener){listeners.set(name,listener);},
    fire(name='click'){if(!this.hidden&&!this.disabled)listeners.get(name)?.({currentTarget:this});},
  };
}

/**
 * Scoped controls for the native canvas surface. Gameplay callbacks use the
 * same controls as the browser and keep the platform's UI outside the rules.
 */
export function createYardControls(){
  const elements=new Map();
  const actions=new Map(Object.entries(actionLabels).map(([id,label])=>{
    const button=control(label);
    button.dataset.action=id;
    return [id,button];
  }));
  function element(id){
    if(!elements.has(id))elements.set(id,control());
    return elements.get(id);
  }
  for(const id of ['reel','home-route','buy-plot','market-help','sell-plot','build-fence','house-upgrade','house-sell','house-repair','buy-used-house','house-cancel-sale','switch-player']){
    actions.get(id).hidden=true;
  }
  const choices=type=>type==='house'
    ? [...element('houses').children,...element('heritage-houses').children]
    : element('avatars').children;
  const document={
    createElement:()=>control(),
    getElementById:element,
    querySelector(selector){return actions.get(selector.slice(13,-1));},
    querySelectorAll(selector){return selector==='[data-action]'?[...actions.values()]:choices(selector.slice(6,-1));},
  };
  element('message').textContent='点「安家」选地建房，点「圈地」建篱笆。';
  return {document,actions,element,choices,createOption:(textContent,value)=>({textContent,value})};
}

const ink='#2b493c';
const pale='#fff9ec';
const border='#d3d8be';
const muted='#5d7060';
const marketTabs=[['farm','田地'],['market','养殖'],['fish','鱼获'],['house','宅院']];
const ownerTabs=[...marketTabs,['city','城主']];
const travelActions=['market','home-route'];
const quickActions=['settle-home','fence-land'];
const homeActions=['build-house','shop-homes','home-sites','land'];
const surveyActions=['land-smaller','land-larger','buy-plot','build-fence','sell-plot'];
const surveyLabels=['land-legend','land-quote','land-help'];
const surveyColors=['#315b34','#385c89','#844d4e'];
const localActions=['fishing','reel','fish-log','sow','irrigate','fertilize','harvest','interact','livestock','mount','explore','talk'];
const panelTitles={farm:'田地与农产',market:'牲畜与饲料',fish:'出售鱼获',home:'安家',house:'选地建房',estate:'购买现房',site:'宅基地',city:'城主账本',pen:'围栏',settings:'菜单',explore:'去逛逛',guide:'初到安和里',journal:'鱼类手记'};
const inventoryLabels=['livestock-capacity','goods-basket','livestock-result','livestock-storage'];
const panelContent={
  farm:{actions:['buy-seed','buy-seed-pack','sell-crops'],labels:['farm-plot-state','field-work-summary','crop-price','farm-inventory','operating-summary','farm-feedback'],pickers:['plot-picker','crop-picker']},
  market:{actions:['sell-goods','process-goods','sell-processed','fulfill-order','buy-snack'],labels:inventoryLabels},
  pen:{actions:['pen-land'],labels:inventoryLabels},
  fish:{actions:['sell-fish'],labels:['fish-basket','fish-quote','fish-feedback','fish-catalog']},
  home:{actions:homeActions,labels:['house-progress','housing-result']},
  house:{actions:['housing-back','build-house','shop-homes','switch-player','house-sell','house-cancel-sale','house-upgrade','house-repair'],
    labels:['housing-guide','housing-result','estate-summary','estate-confirm','product-name','house-progress','house-price',
      'product-floor-plan','product-silhouette','product-experience','product-expansion'],choice:'house',pickers:['home-site-picker']},
  estate:{actions:['housing-back','buy-used-house'],labels:['housing-guide','estate-summary','housing-result']},
  site:{actions:['housing-back','build-house','buy-home-site','sell-home-site','visit-home-site'],labels:['housing-guide','home-site-status','home-site-price','housing-result'],pickers:['home-site-picker']},
  city:{actions:['switch-player'],labels:['player-role','city-balance','city-receipts']},
  settings:{actions:['lake-route','pen-route','season','time-of-day','camera-mode','eat','market-help'],choice:'avatar'},
  explore:{actions:['big-map-route','lake-route','north-bank-route','pen-route','field-route']},
  journal:{labels:['fish-discoveries','fish-basket','fish-feedback']},
};

const label=node=>node.textContent||node.children?.map(label).join(' · ')||'';

function wrap(ctx,text,maxWidth,limit){
  const lines=[];
  let line='';
  for(const character of text){
    const next=line+character;
    if(line&&ctx.measureText(next).width>maxWidth){
      lines.push(line);
      if(lines.length===limit){
        lines[limit-1]=lines[limit-1].slice(0,-1)+'…';
        return lines;
      }
      line=character;
    }else line=next;
  }
  if(line)lines.push(line);
  return lines;
}

export function createYardCanvasUI(controls,canvas){
  const ctx=canvas.getContext('2d');
  const {actions,element,choices}=controls;
  let viewport,active='',scroll=0,maxScroll=0,clipTop=0,clipBottom=0;
  let hits=[],last='',drag=null,dirty=true,marketOpen=false,penOpen=false,surveyOpen=false,housingMode='';
  let choosingHouse=false;
  let lastMessage='',noticeUntil=0;
  let stick={x:0,y:0,radius:42},stickTouch=null,stickX=0,stickY=0;
  function resize(value,pixelRatio=1){
    viewport=value;
    const width=Math.max(1,Math.round(value.width*pixelRatio));
    const height=Math.max(1,Math.round(value.height*pixelRatio));
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    ctx.setTransform(width/value.width,0,0,height/value.height,0,0);
    stick={x:value.safeLeft+57,y:value.height-value.safeBottom-56,radius:42};
    scroll=0;
    dirty=true;
  }
  function round(x,y,w,h,r){
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);
    else{
      ctx.moveTo(x+r,y);
      ctx.arcTo(x+w,y,x+w,y+h,r);
      ctx.arcTo(x+w,y+h,x,y+h,r);
      ctx.arcTo(x,y+h,x,y,r);
      ctx.arcTo(x,y,x+w,y,r);
      ctx.closePath();
    }
  }
  function plate(x,y,w,h,fill=pale){
    round(x,y,w,h,9);
    ctx.fillStyle=fill;
    ctx.fill();
    ctx.strokeStyle=border;
    ctx.lineWidth=1;
    ctx.stroke();
  }
  function text(value,x,y,size=13,color=ink){
    ctx.textAlign='left';
    ctx.textBaseline='middle';
    ctx.font=size+'px sans-serif';
    ctx.fillStyle=color;
    ctx.fillText(value,x,y);
  }
  function button(id,node,x,y,w,h=35,onTap,pressed=false,clipped=false,caption){
    if(!node||node.hidden)return;
    const disabled=node.disabled;
    plate(x,y,w,h,pressed||node.getAttribute?.('aria-pressed')==='true'?'#dce9ce':disabled?'#efeee2':pale);
    ctx.font='13px sans-serif';
    const content=wrap(ctx,caption??label(node),w-12,2);
    content.forEach((line,index)=>text(line,x+6,y+h/2+(index-(content.length-1)/2)*14,13,disabled?muted:ink));
    if(clipped){
      const bottom=Math.min(clipBottom,y+h);
      y=Math.max(y,clipTop);
      h=bottom-y;
    }
    if(h>0)hits.push({id,x,y,w,h,disabled,activate:disabled?()=>{}:onTap||(()=>node.fire())});
  }
  const action=(id,x,y,w,h,clipped)=>button(id,actions.get(id),x,y,w,h,null,false,clipped);
  function picker(id,x,y,w,clipped=true,height=35){
    const node=element(id);
    const selected=node.children.find(child=>String(child.value)===String(node.value))??node.children[0];
    if(!selected)return;
    button(id,control(label(selected)+' ▸'),x,y,w,height,()=>{
      const index=node.children.indexOf(selected);
      const next=node.children[(index+1)%node.children.length];
      if(next){node.value=String(next.value);node.fire('change');}
    },false,clipped);
  }
  function switchMenu(value){
    const next=active===value?'':value;
    if(housingMode&&active===housingMode&&next!==housingMode)actions.get('housing-close').fire();
    if(active==='pen'&&next!=='pen'){
      element('livestock-market').open=false;
      penOpen=false;
    }
    active=next;
    choosingHouse=false;
    scroll=0;
    dirty=true;
  }
  function drawJoystick(){
    const {x,y,radius}=stick;
    ctx.beginPath();
    ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.fillStyle=stickTouch===null?'#fff9ec99':'#fff9ecda';
    ctx.fill();
    ctx.lineWidth=1.5;
    ctx.strokeStyle='#697c61ae';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x+stickX*26,y+stickY*26,15,0,2*Math.PI);
    ctx.fillStyle=stickTouch===null?'#77916bdd':'#6f8a62';
    ctx.fill();
    ctx.strokeStyle='#fff9ecdd';
    ctx.stroke();
  }
  function drawSurvey(x,bottom,width,fenceMode){
    const selectedActions=surveyActions.filter(id=>!actions.get(id).hidden);
    const padding=8,gap=4,buttonHeight=44;
    const inside=width-padding*2;
    ctx.font='13px sans-serif';
    const quote=wrap(ctx,label(element('land-quote')),inside,3);
    ctx.font='11px sans-serif';
    const help=wrap(ctx,label(element('land-help')),inside,2);
    const legend=label(element('land-legend')).split(' · ');
    const height=padding*2+17+quote.length*16+help.length*14+buttonHeight+gap;
    const y=bottom-height;
    plate(x,y,width,height);
    hits.push({id:'land-survey',x,y,w:width,h:height,activate:()=>{}});
    let legendX=x+padding;
    for(const [index,entry] of legend.entries()){
      text(entry,legendX,y+padding+6,11,surveyColors[index]??muted);
      legendX+=ctx.measureText(entry).width+8;
    }
    quote.forEach((line,index)=>text(line,x+padding,y+padding+24+index*16));
    help.forEach((line,index)=>text(line,x+padding,y+padding+23+quote.length*16+index*14,11,muted));
    const widths=selectedActions.map(id=>id==='land-smaller'||id==='land-larger'?1:2);
    const unit=(inside-(selectedActions.length-1)*gap)/widths.reduce((sum,width)=>sum+width,0);
    let buttonX=x+padding;
    for(const [index,id] of selectedActions.entries()){
      const node=actions.get(id);
      const caption=id==='buy-plot'?(fenceMode?'买地建篱笆':'买下田地'):id==='sell-plot'?'卖出':id==='build-fence'?'建篱笆':node.textContent;
      const buttonWidth=widths[index]*unit;
      button(id,node,buttonX,bottom-padding-buttonHeight,buttonWidth,buttonHeight,null,false,false,caption);
      buttonX+=buttonWidth+gap;
    }
  }
  function draw(){
    if(!viewport)return false;
    const {width,height,safeTop,safeBottom,safeLeft,safeRight}=viewport;
    const context=element('yard-context');
    const place=context.dataset.kind||context.value;
    const survey=element('land-survey');
    const surveying=survey.open;
    const fenceMode=survey.dataset.purpose==='paddock';
    if(surveying!==surveyOpen){
      surveyOpen=surveying;
      if(surveyOpen){active='';scroll=0;}
      dirty=true;
    }
    if(active==='journal'&&actions.get('fish-log').hidden){active='';scroll=0;dirty=true;}
    const atMarket=!surveyOpen&&element('city-market').open;
    const requestedHousing=element('housing-panel').dataset.mode||'';
    const atPen=!surveyOpen&&!actions.get('livestock').hidden&&!atMarket&&element('livestock-market').open;
    if(atMarket!==marketOpen){
      marketOpen=atMarket;
      active=atMarket?'house':'';
      scroll=0;
      dirty=true;
    }
    if(atPen!==penOpen){
      penOpen=atPen;
      if(atPen||active==='pen'){
        active=atPen?'pen':'';
        scroll=0;
        dirty=true;
      }
    }
    if(housingMode!==requestedHousing){
      if(!requestedHousing&&active===housingMode&&!marketOpen)active='';
      if(requestedHousing)active=requestedHousing;
      housingMode=requestedHousing;
      choosingHouse=false;
      scroll=0;
      dirty=true;
    }
    const isOwner=!element('city-balance').hidden;
    if(active==='city'&&!isOwner)switchMenu('house');
    const message=label(element('message'));
    const now=Date.now();
    if(message!==lastMessage){
      lastMessage=message;
      noticeUntil=now+4800;
    }
    const notice=now<noticeUntil?message:'';
    const local=marketOpen||surveyOpen||active?[]:localActions.filter(id=>!actions.get(id).hidden);
    const chooseCrop=local.includes('sow');
    const content=panelContent[active];
    const actionState=id=>{
      const node=actions.get(id);
      return [id,node.textContent,node.hidden,node.disabled,node.getAttribute('aria-pressed')];
    };
    const labelState=id=>{
      const node=element(id);
      return node.hidden?'':label(node);
    };
    const pickerState=id=>{
      const node=element(id);
      return [node.value,node.children.map(label)];
    };
    const mark=JSON.stringify([
      marketOpen,surveyOpen,isOwner,active,housingMode,fenceMode,choosingHouse,scroll,active||surveyOpen?'':notice,active||surveyOpen?'':context.textContent,
      [...travelActions,...quickActions,'rename-player','route-cancel',...local,...(surveyOpen?[...surveyActions,'survey-close']:content?.actions??[])].map(actionState),
      ['avenue-location','farm-status','route-status',...(surveyOpen?surveyLabels:content?.labels??[])].map(labelState),
      (chooseCrop?['crop-picker']:content?.pickers??[]).map(pickerState),
      content?.choice?choices(content.choice).map(node=>[label(node),node.getAttribute('aria-pressed')]):null,
      active==='market'||active==='pen'
        ?element('livestock-inventory').children.map(row=>[label(row),row.children[2].children.map(node=>[node.hidden,node.disabled])])
        :null,
    ]);
    if(!dirty&&mark===last)return false;
    dirty=false;
    last=mark;
    hits=[];
    ctx.clearRect(0,0,width,height);
    const left=safeLeft+8;
    const usable=width-left-safeRight-8;
    const top=safeTop+7;
    const bottom=height-safeBottom-7;
    const right=left+usable;
    const hudWidth=Math.min(usable-(surveyOpen?0:126),210);
    plate(left,top,hudWidth,46);
    const title=surveyOpen?(fenceMode?'安和里 · 圈地建篱笆':'安和里 · 买田'):marketOpen?'安和里 · 瑞丽集市':'安和里 · 林间小院';
    text(title,left+8,top+11,15);
    text(label(element('farm-status')),left+8,top+32,12);
    if(!surveyOpen){
      action('rename-player',right-118,top,64,42);
      button('tab-settings',control('菜单'),right-48,top,48,42,()=>switchMenu('settings'),active==='settings');
      const quickWidth=(Math.min(usable,182)-5)/2;
      quickActions.forEach((id,index)=>button(id,actions.get(id),left+index*(quickWidth+5),top+52,quickWidth,42,null,
        id==='settle-home'&&Boolean(housingMode)));
    }
    const location=element('avenue-location');
    if(!location.hidden&&location.textContent){
      ctx.font='13px sans-serif';
      const y=top+(surveyOpen?52:100);
      plate(left,y,ctx.measureText(location.textContent).width+14,25);
      text(location.textContent,left+7,y+12,13);
    }

    drawJoystick();
    const stripX=Math.max(stick.x+stick.radius+9,right-380);
    const stripWidth=right-stripX;
    const travel=surveyOpen?['survey-close']:['tab-explore',...travelActions.filter(id=>!actions.get(id).hidden)];
    const travelWidth=(stripWidth-(travel.length-1)*5)/travel.length;
    travel.forEach((id,index)=>{
      const x=stripX+index*(travelWidth+5);
      if(id==='tab-explore')button(id,control('去逛逛'),x,bottom-42,travelWidth,42,()=>switchMenu('explore'),active==='explore');
      else action(id,x,bottom-42,travelWidth,42);
    });
    let panelBottom=bottom-50;
    if(surveyOpen){
      drawSurvey(stripX,panelBottom,stripWidth,fenceMode);
      return true;
    }
    if(marketOpen&&!housingMode){
      const tabs=isOwner?ownerTabs:marketTabs;
      const tabWidth=(stripWidth-(tabs.length-1)*4)/tabs.length;
      tabs.forEach(([id,name],index)=>button('tab-'+id,control(name),stripX+index*(tabWidth+4),panelBottom-40,tabWidth,40,()=>switchMenu(id),active===id));
      panelBottom-=48;
    }else if(!active){
      if(place&&context.textContent){
        ctx.font='13px sans-serif';
        const contextWidth=Math.min(stripWidth,Math.max(136,ctx.measureText(context.textContent).width+22));
        plate(right-contextWidth,panelBottom-28,contextWidth,28);
        text(context.textContent,right-contextWidth+8,panelBottom-14,13);
        panelBottom-=35;
      }
      const count=local.length+Number(chooseCrop);
      if(count){
        const columns=Math.min(count,stripWidth<290?2:3);
        const actionWidth=(stripWidth-(columns-1)*5)/columns;
        panelBottom-=Math.ceil(count/columns)*45;
        let index=0;
        if(chooseCrop){
          picker('crop-picker',stripX,panelBottom,actionWidth,false,41);
          index++;
        }
        for(const id of local){
          const x=stripX+(index%columns)*(actionWidth+5),y=panelBottom+Math.floor(index/columns)*45;
          if(id==='fish-log')button(id,actions.get(id),x,y,actionWidth,41,()=>switchMenu('journal'));
          else action(id,x,y,actionWidth,41);
          index++;
        }
      }
    }
    if(!active){
      const route=labelState('route-status');
      if(route){
        const y=panelBottom-34;
        const marketOrHomeGoing=travel.some(id=>actions.get(id)?.textContent.startsWith('取消'));
        const stopWidth=marketOrHomeGoing?0:47;
        plate(stripX,y,stripWidth-stopWidth-(stopWidth?4:0),29);
        text(route,stripX+7,y+15,12);
        if(stopWidth)action('route-cancel',right-stopWidth,y,stopWidth,29);
        panelBottom-=40;
      }
      ctx.font='12px sans-serif';
      const lines=wrap(ctx,notice,Math.max(0,stripWidth-18),2);
      if(lines.length){
        const w=Math.min(stripWidth,Math.max(...lines.map(item=>ctx.measureText(item).width))+18);
        const y=panelBottom-lines.length*15-13;
        plate(right-w,y,w,lines.length*15+6);
        lines.forEach((item,index)=>text(item,right-w+9,y+11+index*15,12));
      }
      return true;
    }

    const portrait=width<height;
    if(portrait)panelBottom=Math.min(panelBottom,stick.y-stick.radius-7);
    const panelWidth=Math.min(portrait?usable:stripWidth,433);
    const panelX=right-panelWidth;
    const overlapsQuickActions=panelX<left+Math.min(usable,182);
    const preferredHeight=active==='house'&&housingMode&&!choosingHouse
      ?265
      :({home:181,estate:224,site:322,explore:232,guide:225,journal:194}[active]??382);
    const panelY=Math.max(top+(overlapsQuickActions?102:51),panelBottom-Math.min(height*.66,preferredHeight));
    const panelHeight=panelBottom-panelY;
    if(panelHeight<75)return true;
    plate(panelX,panelY,panelWidth,panelHeight);
    const panelLeft=panelX+7;
    const inside=panelWidth-14;
    clipTop=panelY+44;
    clipBottom=panelY+panelHeight-4;
    hits.push({id:'menu-panel',x:panelX,y:panelY,w:panelWidth,h:panelHeight,activate:()=>{}});
    text(panelTitles[active],panelLeft+2,panelY+22,15);
    if(housingMode&&housingMode!=='home')action('housing-back',right-144,panelY+4,83,36);
    button('close-panel',control('关闭'),right-57,panelY+4,50,36,()=>switchMenu(active));
    let y=clipTop-scroll;
    ctx.save();
    ctx.beginPath();
    ctx.rect(panelLeft,clipTop,inside,clipBottom-clipTop);
    ctx.clip();
    const line=(id,size=12)=>{
      const node=element(id);
      const value=node.hidden?'':label(node);
      if(!value)return;
      ctx.font=size+'px sans-serif';
      for(const item of wrap(ctx,value,inside-6,4)){
        text(item,panelLeft+2,y+8,size,muted);
        y+=17;
      }
      y+=3;
    };
    const actionRow=(ids,onTap,maxColumns=3)=>{
      const shown=ids.filter(id=>actions.has(id)&&!actions.get(id).hidden);
      if(!shown.length)return;
      const columns=Math.min(shown.length,maxColumns);
      const w=(inside-4*(columns-1))/columns;
      shown.forEach((id,index)=>button(id,actions.get(id),panelLeft+(index%columns)*(w+4),y+Math.floor(index/columns)*42,w,38,onTap?()=>onTap(id):null,false,true));
      y+=Math.ceil(shown.length/columns)*42;
    };
    const guideButton=()=>{
      button('tab-guide',control('初到安和里'),panelLeft,y,inside,38,()=>switchMenu('guide'),false,true);
      y+=42;
    };
    const choicesGrid=(nodes,type,onTap)=>{
      for(let index=0;index<nodes.length;index+=2){
        const w=(inside-4)/2;
        nodes.slice(index,index+2).forEach((node,column)=>button(type+'-'+node.dataset[type],node,panelLeft+column*(w+4),y,w,35,
          onTap?()=>onTap(node):null,false,true));
        y+=39;
      }
    };
    if(active==='farm'){
      line('farm-plot-state');
      line('field-work-summary');
      picker('plot-picker',panelLeft,y,(inside-4)/2);
      picker('crop-picker',panelLeft+(inside+4)/2,y,(inside-4)/2);
      y+=39;
      line('crop-price');
      actionRow(['buy-seed','buy-seed-pack']);
      line('farm-inventory');
      line('operating-summary');
      actionRow(['sell-crops']);
      line('farm-feedback');
    }else if(active==='market'||active==='pen'){
      if(active==='pen')actionRow(['pen-land']);
      line('livestock-capacity');
      line('goods-basket');
      if(active==='market')actionRow(['sell-goods','process-goods','sell-processed','fulfill-order','buy-snack']);
      line('livestock-result');
      if(!element('livestock-storage').hidden)line('livestock-storage');
      for(const row of element('livestock-inventory').children){
        const [title,subtitle,group]=row.children;
        const buttons=group.children.filter(node=>!node.hidden&&(active==='pen'||!node.dataset.livestockCare));
        text(label(title),panelLeft+2,y+8,13);
        y+=19;
        ctx.font='12px sans-serif';
        wrap(ctx,label(subtitle),inside-6,2).forEach(item=>{text(item,panelLeft+2,y+8,12,muted);y+=16;});
        if(buttons.length){
          const columns=Math.min(buttons.length,3);
          const w=(inside-4*(columns-1))/columns;
          buttons.forEach((node,index)=>button('market-'+Object.keys(node.dataset)[0]+'-'+row.dataset.livestock,node,
            panelLeft+(index%columns)*(w+4),y+Math.floor(index/columns)*39,w,33,null,false,true));
          y+=Math.ceil(buttons.length/columns)*39;
        }
      }
    }else if(active==='fish'){
      line('fish-basket',13);
      line('fish-quote');
      if(marketOpen)actionRow(['sell-fish']);
      line('fish-feedback');
      line('fish-catalog');
    }else if(active==='home'){
      line('house-progress',14);
      actionRow(['build-house','shop-homes']);
      actionRow(['home-sites','land']);
      line('housing-result');
    }else if(active==='house'){
      if(!housingMode){
        line('house-progress',14);
        actionRow(['build-house','shop-homes']);
        line('estate-summary');
        line('estate-confirm');
        actionRow(['house-sell','house-cancel-sale','house-repair']);
        actionRow(['switch-player']);
        line('housing-result');
      }else{
        picker('home-site-picker',panelLeft,y,inside);
        y+=40;
        const model=label(element('product-name'));
        button('house-model-picker',control(model+' ▸'),panelLeft,y,inside,40,()=>{
          choosingHouse=!choosingHouse;
          scroll=0;
          dirty=true;
        },choosingHouse,true);
        y+=45;
        if(choosingHouse){
          choicesGrid(choices('house'),'house',node=>{
            node.fire();
            choosingHouse=false;
            scroll=0;
            dirty=true;
          });
        }
        line('house-progress');
        line('house-price',13);
        actionRow(['house-upgrade']);
        line('housing-result');
        line('housing-guide',12);
      }
    }else if(active==='estate'){
      line('estate-summary',14);
      actionRow(['buy-used-house']);
      line('housing-result');
      line('housing-guide');
    }else if(active==='site'){
      picker('home-site-picker',panelLeft,y,inside);
      y+=40;
      line('home-site-status',14);
      line('home-site-price',13);
      actionRow(['buy-home-site','sell-home-site','visit-home-site','build-house'],null,2);
      line('housing-result');
      line('housing-guide');
    }else if(active==='city'){
      line('player-role',13);
      line('city-balance',14);
      actionRow(['switch-player']);
      line('city-receipts');
    }else if(active==='explore'){
      actionRow(['lake-route','north-bank-route','pen-route','field-route'],id=>{
        actions.get(id).fire();
        switchMenu('explore');
      },2);
      guideButton();
    }else if(active==='guide'){
      for(const value of ['想逛逛，就去湖边钓鱼。鱼获可以在瑞丽集市卖掉。','想住下来，点「安家」选宅地和房型。','种田先买田，再到集市买种子。养动物就去「圈地」建篱笆。']){
        ctx.font='13px sans-serif';
        for(const item of wrap(ctx,value,inside-6,3)){
          text(item,panelLeft+2,y+8,13,muted);
          y+=17;
        }
        y+=6;
      }
    }else if(active==='journal'){
      line('fish-discoveries',14);
      line('fish-basket');
      line('fish-feedback');
    }else if(active==='settings'){
      actionRow(['lake-route','pen-route'],id=>{
        actions.get(id).fire();
        switchMenu('settings');
      });
      actionRow(['season','time-of-day']);
      actionRow(['eat','market-help']);
      guideButton();
      choicesGrid(choices('avatar'),'avatar');
    }
    ctx.restore();
    maxScroll=Math.max(0,y+scroll-clipBottom);
    if(scroll>maxScroll){scroll=maxScroll;dirty=true;}
    return true;
  }
  function hit(x,y){
    for(let index=hits.length-1;index>=0;index--){
      const box=hits[index];
      if(x>=box.x&&x<=box.x+box.w&&y>=box.y&&y<=box.y+box.h)return box;
    }
  }
  function joystickMove(point){
    const offsetX=point.x-stick.x,offsetY=point.y-stick.y;
    const distance=Math.hypot(offsetX,offsetY);
    const deadZone=7,travel=stick.radius-10;
    const intensity=Math.max(0,Math.min(1,(distance-deadZone)/(travel-deadZone)));
    stickX=distance?offsetX/distance*intensity:0;
    stickY=distance?offsetY/distance*intensity:0;
    dirty=true;
  }
  function overJoystick(point){
    return Math.hypot(point.x-stick.x,point.y-stick.y)<=stick.radius+5;
  }
  function joystickStart(point){
    if(stickTouch!==null||hit(point.x,point.y)||!overJoystick(point))return false;
    stickTouch=point.id;
    joystickMove(point);
    return true;
  }
  function releaseJoystick(){
    stickTouch=null;
    stickX=0;
    stickY=0;
    dirty=true;
  }
  function joystickTouch(point,type){
    if(stickTouch===null||point.id!==stickTouch)return false;
    if(type==='move')joystickMove(point);
    else if(type==='end')releaseJoystick();
    return true;
  }
  function touchStart(point){
    const target=hit(point.x,point.y);
    if(!target)return false;
    const panel=hits.find(box=>box.id==='menu-panel');
    const inPanel=!!panel&&point.x>=panel.x&&point.x<=panel.x+panel.w&&point.y>=panel.y&&point.y<=panel.y+panel.h;
    drag={target,startX:point.x,startY:point.y,lastY:point.y,scroll:inPanel,moved:false};
    return true;
  }
  function touchMove(point){
    if(!drag)return;
    if(Math.hypot(point.x-drag.startX,point.y-drag.startY)>7)drag.moved=true;
    if(drag.moved&&drag.scroll){
      scroll=Math.max(0,Math.min(maxScroll,scroll+drag.lastY-point.y));
      dirty=true;
    }
    drag.lastY=point.y;
  }
  function touchEnd(point){
    if(drag&&!drag.moved&&hit(point.x,point.y)?.id===drag.target.id){drag.target.activate();dirty=true;}
    drag=null;
  }
  return {
    resize,draw,touchStart,touchMove,touchEnd,joystickStart,joystickTouch,
    hitsControl:point=>overJoystick(point)||!!hit(point.x,point.y),
    movement:()=>({x:stickX,y:stickY}),
    cancel(){drag=null;releaseJoystick();},
    snapshot:()=>({
      menu:active,scroll,survey:surveyOpen,
      context:element('yard-context').dataset.kind||element('yard-context').value,
      joystick:{...stick,dx:stickX,dy:stickY,active:stickTouch!==null},
      buttons:hits.map(({id,x,y,w,h,disabled=false})=>({id,x,y,w,h,disabled})),
    }),
  };
}
