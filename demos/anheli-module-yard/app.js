import {createAnimals} from './animals.js';
import {houseAnchor,houseChoices,primaryHouses,heritageHouses} from './houses.js';
import {people} from './person.js';
import {bounds,createCourtyard,houseSite} from './yard.js';
import {fieldTerrainBlock,lakeArrival,onAvenue,pondBlocks,shoreApproach,shoreFishingSpot} from './woodland.js';
import {createYardView} from './view3d.js';
import {createLivestock,crops,cropStage,cropYieldForPlot,livestockPosition,livestockTypes,loanHorse,processedGoods,stableBlocks} from './livestock.js';
import {paddockCapacity,plotSizes,plotWidth,plotPurpose,plotResaleValue,plotsOverlap,pointInPlot} from './yard-land.js';
import {homeSites,homeSiteById,houseFitsSite} from './yard-home-sites.js';
import {paddockBlocks,paddockGate} from './land-models.js';
import {openSegment,routeThroughYard} from './yard-navigation.js';
import {createFishing,fishCatalog} from './fishing.js';
import {cropFertilizer,fishMarket} from './economy-config.js';
import {createYardClock,gameDayMilliseconds} from './yard-clock.js';
import {marketCenter,inMarket} from './ruili-street.js';
import {bigMapBlocks,bigMapRegionName,explorationPoints,nearestExplorationPoint,nextExplorationPoint,sanitizeDiscovered} from './big-map.js';
import {nearestVillager,sanitizeKnownVillagers,villagerDisplayName,villagers} from './villagers.js';

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const yardArrival={x:-2.95,z:3.4};
const northBank={x:-15.6,z:-20.6};
const directions=new Map([
  ['arrowup',[0,-1]],['w',[0,-1]],['arrowdown',[0,1]],['s',[0,1]],
  ['arrowleft',[-1,0]],['a',[-1,0]],['arrowright',[1,0]],['d',[1,0]],
]);

export function createYardApp({document,canvas,createCanvas:makeCanvas,createOption,storage,survival=false,pixelRatio,renderCards=true,overlay,requestName}) {
  const message=document.getElementById('message');
  const locationLabel=document.getElementById('avenue-location');
  const courtyard=createCourtyard(makeCanvas,{survival});
  const garden=courtyard.describe();
  const animals=createAnimals(makeCanvas);
  const livestock=createLivestock(storage,{survival,cityMarket:true,clock:()=>Date.now()});
  livestock.settle();
  const player={...yardArrival,facing:'s',heading:.40,walking:false,avatar:people[0].id,mountedId:null};
  const view=createYardView(canvas,{garden,houseSite,animalIds:animals.describe().map(sheep=>sheep.id),createCanvas:makeCanvas,survival,pixelRatio,overlay});
  const houseById=new Map(houseChoices.map(choice=>[choice.id,choice]));
  let house=houseById.get(livestock.homeId)??null;
  let quotedHouse=house??houseById.get('simple_shed'), surveying=false, selectedSpot=null, selectedPlotId=null;
  let landSize=3,landPurpose='field',surveyKey='',recommended=false;
  let surveyCells=[];
  let sceneHouse=null,site=houseSite,houseVolumes=[],destination=null,animalTarget=null,gesture=null;
  let otherSceneHouse=null,otherSite=houseSite,otherVolumes=[];
  let primaryEstate=null,secondaryEstate=null;
  let selectedHomeSiteId=livestock.homeSiteId??'yard';
  let visibleProjectsKey='';
  let renderedOwnPlots,renderedOtherPlots,scenePlots=[],scenePaddocks=[];
  let time=0,last=0,wateredIndex=-1,wateredAt=null,nextFarmUpdate=0;
  const keys=new Set();
  let movementX=0,movementY=0;
  const gate={x:3.75,z:4.6};
  const inside={x:4.95,z:4.6};
  let animalRoute=null;
  let horseRoute=null;
  let publicRoute=null,openMarket=false,confirmEstate=false;
  let housingMode='';
  const clock=createYardClock();
  const fishing=createFishing();
  let fishingSpot=null;
  let naming=false;
  let biteAnnounced=false;
  const explorationKey='anheli-ruili-exploration-v1';
  let discovered=new Set();
  try{discovered=sanitizeDiscovered(JSON.parse(storage?.getItem(explorationKey)??'null'));}catch{discovered=new Set();}
  view.setExploration(discovered);
  const villagersKey='anheli-villagers-v1';
  let knownVillagers=new Set();
  try{knownVillagers=sanitizeKnownVillagers(JSON.parse(storage?.getItem(villagersKey)??'null'));}catch{knownVillagers=new Set();}
  view.setKnownVillagers(knownVillagers);
  function talk(){
    const villager=nearbyVillager();
    if(!villager){message.textContent='走近一位村民，就能和他搭话。';return;}
    const first=!knownVillagers.has(villager.id);
    if(first){
      knownVillagers.add(villager.id);
      view.setKnownVillagers(knownVillagers);
      try{storage?.setItem(villagersKey,JSON.stringify({known:[...knownVillagers]}));}catch{}
    }
    message.textContent=villager.greeting+(first?'（你们成了朋友，头顶会显示他的真名：'+villager.name+'）':'');
    updateContext(Date.now());
  }
  function nearbyVillager(){
    return nearestVillager(player.x,player.z,6);
  }
  const parkedHorses=new Map();
  const rideButton=document.querySelector('[data-action=mount]');
  const horseSpeed=8.1;
  const frameTime={sum:0,count:0,peak:0,lastAverage:0,lastPeak:0};

  function blocked(x,z) {
    if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)return true;
    const outsideCore=x<-38||x>60||z<-38||z>28;
    if(outsideCore)return bigMapBlocks(x,z)||scenePaddocks.some(plot=>paddockBlocks(x,z,plot));
    return pondBlocks(x,z)||stableBlocks(x,z)||scenePaddocks.some(plot=>paddockBlocks(x,z,plot))
      ||courtyard.blocked(x,z,sceneHouse,site,houseVolumes)
      ||otherVolumes.some(volume=>Math.abs(x-otherSite.x-volume.x)<volume.width/2+.19&&
        Math.abs(z-otherSite.z-volume.z)<volume.depth/2+.19);
  }
  function nearbyExploration(){
    return nearestExplorationPoint(player.x,player.z,3.6);
  }
  function explore(){
    const point=nearbyExploration();
    if(!point){message.textContent='走近发光的探索标记，就能在这里停一停。';return;}
    const first=!discovered.has(point.id);
    if(first){
      discovered.add(point.id);
      view.setExploration(discovered);
      try{storage?.setItem(explorationKey,JSON.stringify({discovered:[...discovered]}));}catch{}
    }
    message.textContent=point.message+(first?' 已记入瑞丽探索手记（'+discovered.size+'/'+explorationPoints.length+'）。':'');
    updateContext(Date.now());
  }
  function water() {
    const plot=nearbyPlot();
    if(plot){
      const ids=nearbyFields().map(field=>field.id);
      const quote=livestock.fieldWorkQuote(ids,undefined,Date.now());
      changeFarm(()=>quote.water.eligible>1?livestock.waterPlots(ids):livestock.waterPlot(plot.id));
      return;
    }
    const plant=courtyard.water(player,time);
    message.textContent=plant?'给'+plant+'浇了水。':survival?'选中一块已播种的田地，再给它浇水。':'走近菜地，再给它浇水。';
    if(plant){
      wateredIndex=garden.findIndex(bed=>bed.label===plant);
      wateredAt=time;
    }
  }
  function pet(id) {
    const result=animals.interact(player,time,id);
    message.textContent=result?result.message+'。':'走进羊圈，靠近小羊就能摸摸它。';
    return result;
  }
  function publicPenNearby(){
    return (player.x>=2.7&&player.x<=12.1&&player.z>=.7&&player.z<=8.5)||
      (player.x>=11.75&&player.x<=18.5&&player.z>=1.1&&player.z<=9.5);
  }
  function plotDistance(plot){
    const half=plotWidth(plot)/2;
    return Math.hypot(Math.max(0,Math.abs(player.x-plot.x)-half),Math.max(0,Math.abs(player.z-plot.z)-half));
  }
  function nearbyPaddock(){
    let best=1.5,paddock=null;
    for(const plot of livestock.plots){
      if(plotPurpose(plot)!=='paddock')continue;
      const gap=plotDistance(plot);
      if(gap<best){paddock=plot;best=gap;}
    }
    return paddock;
  }
  function nearPen(){return Boolean(nearbyPaddock())||publicPenNearby();}
  function localPaddockId(){return nearbyPaddock()?.id??null;}
  function nearbyPlot(){
    let found=null,best=1.7;
    for(const plot of livestock.plots){
      if(plotPurpose(plot)!=='field')continue;
      const margin=plotDistance(plot);
      if(margin<best){found=plot;best=margin;}
    }
    return found;
  }
  function nearbyFields(){
    if(!nearbyPlot())return [];
    return livestock.plots
      .filter(plot=>plotPurpose(plot)==='field'&&plotDistance(plot)<=8)
      .sort((first,second)=>plotDistance(first)-plotDistance(second));
  }
  function nearbyShore(){
    return shoreFishingSpot(player.x,player.z);
  }
  function clearPath() {
    destination=null;
    animalTarget=null;
    animalRoute=null;
    horseRoute=null;
    publicRoute=null;
  }
  function leaveFishing() {
    fishing.cancel();
    fishingSpot=null;
    biteAnnounced=false;
  }

  function stockAt() {
    return [{...loanHorse,heading:-.73,moving:false},
      ...livestock.otherAnimals.map(animal=>({
        ...animal,...livestockPosition(animal,time,livestock.otherPlots),id:'estate-'+animal.id,moving:true,visiting:true,
      })),
      ...livestock.animals.map(animal=>({...animal,...livestockPosition(animal,time,livestock.plots),moving:true}))].map(record=>{
      const parked=parkedHorses.get(record.id);
      if(record.id===player.mountedId)return {...record,x:player.x,z:player.z,heading:player.heading,moving:player.walking};
      return parked?{...record,...parked,moving:false}:record;
    });
  }

  function mount(horse) {
    clearPath();
    player.mountedId=horse.id;
    player.x=horse.x;
    player.z=horse.z;
    player.heading=horse.heading;
    player.walking=false;
    updateMarket();
    message.textContent='已上马。用摇杆或点地面，沿瑞丽大道小跑。';
  }

  function ride(horseId) {
    leaveFishing();
    if(player.mountedId!==null){
      parkedHorses.set(player.mountedId,{x:player.x,z:player.z,heading:player.heading});
      player.mountedId=null;
      player.walking=false;
      clearPath();
      updateMarket();
      message.textContent='已下马。马在身边等你。';
      return;
    }
    const horses=stockAt().filter(record=>record.species==='horse'&&!record.visiting);
    const horse=horses.find(record=>record.id===horseId) ??
      horses.find(record=>distance(record,player)<2&&openSegment(player,record,blocked))??horses[0];
    if(distance(horse,player)<2&&openSegment(player,horse,blocked)){
      mount(horse);
      return;
    }
    clearPath();
    const waypoints=routeThroughYard(player,horse,bounds,blocked);
    if(!waypoints.length){
      message.textContent='先到围场入口，再走向马匹。';
      return;
    }
    horseRoute={id:horse.id,waypoints};
    message.textContent='正在走向马匹。';
  }

  const market=document.getElementById('livestock-market');
  const storefront=document.getElementById('city-market');
  const inventory=document.getElementById('livestock-inventory');
  const marketRows=new Map();
  for(const [species,type] of Object.entries(livestockTypes)){
    const row=document.createElement('div');
    row.className='livestock-row';
    row.dataset.livestock=species;
    const title=document.createElement('strong');
    const subtitle=document.createElement('small');
    const actions=document.createElement('div');
    actions.className='livestock-actions';
    row.append(title,subtitle,actions);
    const button=(action,label,callback)=>{
      const control=document.createElement('button');
      control.className='quiet';
      control.dataset[action]=species;
      control.textContent=label;
      control.addEventListener('click',()=>{
        message.textContent=callback();
        document.getElementById('livestock-result').textContent=message.textContent;
        updateMarket();
      });
      actions.append(control);
      return control;
    };
    const buy=button('livestockBuy','买入 '+type.price,()=>livestockTrade(()=>
      livestock.buy(species,trading()?undefined:localPaddockId())));
    const sell=button('livestockSell','卖出 '+type.resale,()=>livestockTrade(()=>
      livestock.sell(species,player.mountedId,trading()?undefined:localPaddockId())));
    const feed=type.product?button('livestockFeed','买饲料 '+type.feedPrice,()=>marketTrade(()=>livestock.buyFeed(species))):null;
    const feedPack=type.product?button('livestockFeedPack','饲料×3',()=>marketTrade(()=>livestock.buyFeed(species,3))):null;
    const care=type.product?button('livestockCare','喂养 / 收取',()=>nearPen()
      ?livestock.care(species,Date.now(),localPaddockId()):'请到围栏附近照料牲畜。'):null;
    inventory.append(row);
    marketRows.set(species,{type,title,subtitle,buy,sell,feed,feedPack,care});
  }
  function trading(){return openMarket&&inMarket(player.x,player.z);}
  function marketTrade(run){return trading()?run():'到瑞丽集市即可交易。';}
  function livestockTrade(run){return trading()||nearPen()?run():'到羊圈或瑞丽集市即可交易牲畜。';}

  function updateMarket() {
    document.getElementById('livestock-balance').textContent=livestock.coins+' 安币';
    document.getElementById('livestock-capacity').textContent='自有牲畜 '+livestock.animals.length+' 只 · 可用空位 '+livestock.animalSlotsAvailable;
    document.getElementById('livestock-storage').hidden=!livestock.temporary;
    refreshFarm();
    rideButton.textContent=player.mountedId!==null?'下马':'骑马';
    rideButton.setAttribute('aria-pressed',String(player.mountedId!==null));
    updateLivestockContext();
    updateStorefront();
  }
  function updateLivestockContext(){
    const atPen=nearPen(),canTrade=atPen||trading();
    const paddock=nearbyPaddock();
    const penId=paddock?.id??null;
    const free=livestock.paddockSlotsAvailable(penId);
    action('pen-land').hidden=!atPen||trading();
    for(const [species,row] of marketRows){
      const owned=livestock.animals.filter(animal=>animal.species===species&&
        (trading()||(animal.paddockId??null)===penId));
      row.title.textContent=row.type.name+' · '+owned.length+' 只';
      row.subtitle.textContent=row.type.product
        ? '饲料 '+(livestock.feed[species]??0)+' 份 · '+row.type.seconds+' 秒后收'+row.type.product+' · 每份 '+row.type.value+' 安币'
        : '沿大道骑行时比步行快，可向集市转卖。';
      row.buy.hidden=row.sell.hidden=!canTrade;
      row.buy.disabled=!canTrade||livestock.coins<row.type.price||(trading()?livestock.animalSlotsAvailable:free)<=0;
      row.sell.disabled=!canTrade||!owned.some(animal=>animal.id!==player.mountedId);
      if(row.feed){
        row.feed.hidden=row.feedPack.hidden=!trading();
        row.feed.disabled=!trading()||livestock.coins<row.type.feedPrice;
        row.feedPack.disabled=!trading()||livestock.coins<row.type.feedPrice*3;
      }
      if(row.care){
        row.care.hidden=!atPen||!owned.length;
        row.care.disabled=!atPen||!owned.length;
      }
    }
    const goods=Object.entries(livestock.goods).filter(([,count])=>count>0);
    get('goods-basket').textContent=goods.map(([id,count])=>livestockTypes[id].product+' × '+count).join(' · ')||'还没有养殖产物';
    action('sell-goods').hidden=!trading();
    action('sell-goods').disabled=!trading()||!goods.length;
  }
  const get=id=>document.getElementById(id);
  const actions=new Map([...document.querySelectorAll('[data-action]')].map(button=>[button.dataset.action,button]));
  const action=id=>actions.get(id);
  const housingPanel=get('housing-panel');
  const housingTitles={home:'安家',site:'只买宅地',estate:'购买现房',house:'选地建房'};
  function setHousing(mode){
    if(housingMode!==mode)get('housing-result').textContent='';
    housingMode=mode;
    housingPanel.open=Boolean(mode);
    housingPanel.dataset.mode=mode;
    housingPanel.hidden=!mode&&!openMarket;
    get('housing-title').textContent=housingTitles[mode]??'住宅';
    action('housing-close').hidden=!mode;
    action('housing-back').hidden=!mode||mode==='home';
    if(mode)housingPanel.scrollIntoView({block:'nearest'});
  }
  const plotPicker=get('plot-picker'),cropPicker=get('crop-picker');
  const homeSitePicker=get('home-site-picker');
  function selectHomeSite(id){
    selectedHomeSiteId=id;
    if(id==='custom'&&![...homeSitePicker.options].some(option=>option.value==='custom'))
      homeSitePicker.add(createOption('自选宅地','custom'));
    homeSitePicker.value=id;
    get('housing-result').textContent='';
  }
  const plotStatus=get('farm-plot-state');
  get('fish-catalog').textContent=Object.values(fishCatalog).map(fish=>fish.name+' '+fish.value+' 安币').join(' · ');
  get('fish-market-rules').textContent='每轮前 '+fishMarket.fullPriceCount+' 条按原价收购，其余按 '+Math.round(fishMarket.surplusRate*100)+'% 收购，向下取整。每 '+gameDayMilliseconds/60_000+' 分钟开启新一轮。';
  let shownPlots=null;
  const plotLabels={empty:'空田',dry:'待浇水',growing:'生长中',ready:'可收获'};
  for(const [id,crop] of Object.entries(crops))cropPicker.add(createOption(crop.name,id));
  for(const lot of homeSites)homeSitePicker.add(createOption(lot.name,lot.id));
  homeSitePicker.value=selectedHomeSiteId;
  homeSitePicker.addEventListener('change',()=>{
    selectHomeSite(homeSitePicker.value);
    showHousePrice();
  });
  function updateStorefront(){
    const near=inMarket(player.x,player.z);
    const destination=action('market');
    const goingToMarket=publicRoute?.target===marketCenter;
    destination.textContent=goingToMarket?'取消前往':openMarket?'离开集市':near?'逛集市':'去集市';
    const routeLabel=get('route-status');
    const routeText=publicRoute?.name?'前往'+publicRoute.name+
      ' · 约 '+Math.max(1,Math.ceil(publicRoute.waypoints.reduce(
        (length,point,index)=>length+distance(point,publicRoute.waypoints[index-1]??player),0)/5)*5)+' 步':'';
    if(routeLabel.textContent!==routeText)routeLabel.textContent=routeText;
    routeLabel.hidden=!routeText;
    action('route-cancel').hidden=!publicRoute?.name;
    action('field-route').hidden=!livestock.plots.some(plot=>plotPurpose(plot)==='field');
    const homeRoute=action('home-route');
    const homeFront=homeSiteById(livestock.homeSiteId)?.front??yardArrival;
    const goingHome=publicRoute?.target===homeFront;
    homeRoute.hidden=!goingHome&&(livestock.homesteadOwned
      ?distance(player,homeFront)<6
      :player.x<=18&&player.x>=-38&&player.z>=-9&&player.z<=28);
    homeRoute.textContent=goingHome?'取消返回':'回家';
    storefront.open=openMarket;
    housingPanel.hidden=!housingMode&&!openMarket;
    get('market-status').textContent=goingToMarket?'沿瑞丽大道前往集市。':openMarket?'瑞丽集市 · 买卖、宅院和城主账本':near?'已到瑞丽集市。':'可在瑞丽集市买种子、饲料和房产，出售收成。';
    const owner=livestock.residentId==='resident';
    get('player-role').textContent=owner?'当前角色 · 你的居民':'当前角色 · 本机试买者';
    get('city-balance').hidden=!owner;
    get('city-balance').textContent='城主收入 '+livestock.cityRevenue+' 安币';
    get('city-receipts').textContent=owner&&livestock.cityReceipts.length
      ?'宅院成交 '+livestock.cityReceipts.length+' 笔 · 最近到账 '+livestock.cityReceipts.at(-1).amount+' 安币':'';
    const order=livestock.marketOrder();
    const processedEntries=Object.entries(livestock.processed).filter(([,count])=>count>0);
    get('trade-status').textContent=trading()
      ?'加工坊：'+(processedEntries.length?processedEntries.map(([id,count])=>processedGoods[id].name+' × '+count).join(' · '):'原料够了就能加工成特产')
        +'；今日订单：'+order.name+' × '+order.quantity+' → '+order.reward+' 安币'+(order.done?'（已交付）':'（你有 '+order.stock+'）')
      :'';
    for(const id of ['process-goods','sell-processed','fulfill-order','buy-snack','hire-worker','apply-job','enroll'])
      action(id).hidden=!trading();
    action('sell-processed').disabled=!processedEntries.length;
    action('fulfill-order').disabled=order.done||order.stock<order.quantity;
    const jobs=livestock.jobListings();
    const education=livestock.educationStatus();
    action('enroll').textContent=education.studying?'在读'+education.next?.name
      :education.next?'读'+education.next.name+'（学费'+education.next.cost+'）':'大学毕业';
    const treasury=livestock.treasuryStatus();
    get('job-status').textContent='学历 '+education.name+'（工钱×'+education.wageRate+'）· 系统总账 '+treasury.treasury+' 安币 · 配套 建路'+treasury.amenities.road+' 美化'+treasury.amenities.beauty+' 安保'+treasury.amenities.security+' 医院'+treasury.amenities.hospital
      +(treasury.project?' · 工程进行中':' · 下一个工程 '+treasury.next.name+' 需 '+treasury.next.price)+'。'
      +(trading()
      ?(livestock.job?'正在打工，工钱到时自动结算。'
        :'大户招工：'+jobs.map(job=>job.household+job.work+(job.demand?'（缺'+job.demand+'人，'+job.wage+'安币）':'（不缺人）')).join('；'))
        +(livestock.workerUntil>Date.now()?' 帮工打理中，种养自动收获。':' 种养自动收获需要聘帮工打理。')
      :'');
    action('switch-player').hidden=!trading();
    action('switch-player').textContent=owner?'切换本机试买角色':'返回你的居民';
  }
  function refreshFarm(now=Date.now()){
    const status=livestock.coins+' 安币 · 体力 '+livestock.energy+'/100';
    if(get('farm-status').textContent!==status)get('farm-status').textContent=status;
    if(shownPlots!==livestock.plots){
      const fields=livestock.plots.filter(plot=>plotPurpose(plot)==='field');
      plotPicker.replaceChildren(...(fields.length?fields.map(plot=>
        createOption('第 '+plot.id+' 块田'+(plot.crop?' · '+crops[plot.crop].name:''),plot.id)):
        [createOption('还没有田地','')]));
      plotPicker.value=selectedPlotId??'';
      shownPlots=livestock.plots;
    }
    const plot=nearbyPlot();
    const stage=cropStage(plot,now);
    const growth=plot?.crop?crops[plot.crop].seconds*(plot.fertilized?cropFertilizer.growthTimeMultiplier:1):0;
    const seconds=stage==='growing'?Math.ceil((plot.wateredAt+growth*1000-now)/1000):0;
    const text=plot?plotLabels[stage]+(seconds?' · 约 '+seconds+' 秒成熟':''):'在「安家」里点「买田」。';
    if(plotStatus.textContent!==text)plotStatus.textContent=text;
    const nearby=nearbyFields();
    const work=livestock.fieldWorkQuote(nearby.map(field=>field.id),cropPicker.value,now);
    action('buy-seed').hidden=action('buy-seed-pack').hidden=!trading();
    action('sow').hidden=trading()||surveying||!work.sow.eligible;
    action('sow').disabled=!work.sow.count;
    action('sow').textContent=work.sow.eligible>1?'批量播种 '+work.sow.count+'/'+work.sow.eligible:'播种';
    action('irrigate').hidden=trading()||surveying||!work.water.eligible;
    action('irrigate').disabled=!work.water.count;
    action('irrigate').textContent=work.water.eligible>1?'批量浇水 '+work.water.count+'/'+work.water.eligible:'浇水';
    action('fertilize').hidden=trading()||surveying||stage!=='growing'||plot.fertilized;
    action('fertilize').disabled=livestock.energy<cropFertilizer.energy;
    action('harvest').hidden=trading()||surveying||!work.harvest.count;
    action('harvest').disabled=false;
    action('harvest').textContent=work.harvest.count>1?'批量收获 '+work.harvest.count+' 块':'收获';
    const workParts=[];
    if(work.fields.total)workParts.push('附近 '+work.fields.total+' 块田：空 '+work.fields.empty+' · 待浇 '+work.fields.dry+' · 生长 '+work.fields.growing+' · 可收 '+work.fields.ready);
    if(work.sow.eligible)workParts.push('可播 '+work.sow.count+'/'+work.sow.eligible+' 块，耗种子 '+work.sow.seedCount+' 份、体力 '+work.sow.energy+'，预计收成 '+work.sow.saleValue+' 安币（扣种子成本净 '+work.sow.netValue+'）');
    if(work.water.eligible)workParts.push('可浇 '+work.water.count+'/'+work.water.eligible+' 块，耗体力 '+work.water.energy);
    if(work.harvest.count)workParts.push('可收 '+work.harvest.count+' 块、'+work.harvest.quantity+' 份，集市估价 '+work.harvest.saleValue+' 安币');
    get('field-work-summary').textContent=workParts.join('；');
    action('market-help').hidden=livestock.marketHelpAmount===0;
    const inventory=Object.keys(crops).filter(id=>livestock.crops[id]>0).map(id=>crops[id].product+' × '+livestock.crops[id]);
    get('farm-inventory').textContent=inventory.length?inventory.join(' · '):'背篓是空的';
    const operating=livestock.operatingSummary(now);
    const nextSteps={harvest:'去田边收获',sell:'到集市出售产出',water:'给待浇的田浇水',sow:'播种空田','buy-seeds':'到集市补种子',wait:'等作物成熟',raise:'照料围栏里的动物','buy-land':'买一块田或围栏'};
    get('operating-summary').textContent='经营：可卖产出 '+operating.inventory.sellableValue+' 安币 · 种子 '+operating.supplies.seedQuantity+' 份 · 饲料 '+operating.supplies.feedQuantity+' 份 · 下一步：'+nextSteps[operating.nextStep];
    action('sell-crops').hidden=!trading();
    action('sell-crops').disabled=!trading()||!inventory.length;
    const crop=crops[cropPicker.value];
    action('buy-seed').textContent='买种子 '+crop.price+' 安币';
    action('buy-seed').disabled=!trading()||livestock.coins<crop.price;
    action('buy-seed-pack').textContent='买3份 · '+crop.price*3+' 安币';
    action('buy-seed-pack').disabled=!trading()||livestock.coins<crop.price*3;
    get('crop-price').textContent='种子 '+(livestock.seeds[cropPicker.value]??0)+' 份 · 浇水后 '+crop.seconds+' 秒 · 收成值 '+crop.value*cropYieldForPlot(plot,crop)+' 安币';
    showHousePrice(now);
  }

  const overlaps=(first,x,z,width,depth)=>
    Math.abs(first.x-x)<(plotWidth(first)+width)/2 && Math.abs(first.z-z)<(plotWidth(first)+depth)/2;

  function landReason(spot){
    if(livestock.otherPlots.some(plot=>plotsOverlap(plot,spot)))return '这块地已有归属。';
    if(livestock.plots.some(plot=>plotsOverlap(plot,spot)))return '与已有地块重叠。';
    const half=plotWidth(spot)/2;
    if(spot.x-half<bounds.minX||spot.x+half>bounds.maxX||spot.z-half<bounds.minZ||spot.z+half>bounds.maxZ)
      return '地块需完整留在地图里。';
    if(sceneHouse&&overlaps(spot,site.x,site.z,sceneHouse.width+.34,sceneHouse.depth+.34))return '这块地和住宅重叠。';
    if(otherSceneHouse&&overlaps(spot,otherSite.x,otherSite.z,otherSceneHouse.width+.34,otherSceneHouse.depth+.34))return '这块地和住宅重叠。';
    if(homeSites.some(lot=>lot.width&&overlaps(spot,lot.x,lot.z,lot.width,lot.depth)))return '这块空地是湖边宅基地。';
    if(survival){
      const starter=houseById.get('simple_shed');
      const anchor=houseAnchor(starter,houseSite);
      if(overlaps(spot,anchor.x,anchor.z,starter.width+.34,starter.depth+.34))return '这块地是预留宅地。';
    }
    const pending=houseById.get((livestock.construction??livestock.cityEstate?.construction)?.id);
    if(pending){
      const anchor=anchorOnSite(pending,livestock.construction?livestock.homeSiteId:livestock.cityEstate.homeSiteId);
      if(overlaps(spot,anchor.x,anchor.z,pending.width+.34,pending.depth+.34))return '这块地在住宅施工范围里。';
    }
    if(overlaps(spot,7.95,4.6,7.7,6.45)||overlaps(spot,15.08,5.05,5.65,6.5))return '这块地在围场里。';
    const samples=Math.ceil(plotWidth(spot)/.5);
    for(let row=0;row<=samples;row++){
      for(let column=0;column<=samples;column++){
        const x=spot.x-half+column*2*half/samples,z=spot.z-half+row*2*half/samples;
        const reason=fieldTerrainBlock(x,z);
        if(reason)return reason;
        if(blocked(x,z))return '这块地上已有设施。';
      }
    }
    return '';
  }

  function landAt(x,z){
    const owned=livestock.plots.find(plot=>pointInPlot({x,z},plot));
    const other=livestock.otherPlots.find(plot=>pointInPlot({x,z},plot));
    return owned??other??null;
  }

  function landSelection(point){
    const plot=landAt(point.x,point.z);
    if(plot)return {...plot,owned:livestock.plots.includes(plot),
      reason:livestock.plots.includes(plot)?'':'已有归属'};
    const quote=livestock.landQuote({...point,size:landSize,purpose:landPurpose},landReason);
    return {...quote,valid:!quote.reason};
  }

  function refreshLand(result=''){
    const panel=get('land-survey');
    panel.open=surveying;
    panel.hidden=!surveying;
    panel.dataset.purpose=landPurpose;
    get('land-legend').textContent='绿可买 · 蓝已拥有 · 灰红不可买';
    const buy=action('buy-plot'),sell=action('sell-plot');
    const fence=action('build-fence'),paddockMode=landPurpose==='paddock';
    const owned=selectedSpot?.owned?livestock.plots.find(plot=>plot.id===selectedSpot.id):null;
    const enclosure=owned&&plotPurpose(owned)==='paddock';
    const fenceQuote=paddockMode&&owned&&!enclosure?livestock.fenceQuote(owned.id):null;
    const fenceSite=fenceQuote?.valid?owned:paddockMode&&selectedSpot?.valid?selectedSpot:null;
    const onFenceLine=fenceSite&&paddockBlocks(player.x,player.z,fenceSite);
    action('land-smaller').hidden=action('land-larger').hidden=Boolean(owned);
    action('land-smaller').disabled=landSize===plotSizes[0];
    action('land-larger').disabled=landSize===plotSizes.at(-1);
    buy.hidden=!surveying||!selectedSpot?.valid;
    buy.disabled=buy.hidden||Boolean(onFenceLine)||livestock.coins<selectedSpot.price;
    buy.textContent=landPurpose==='parcel'?'买下这块地':landPurpose==='homestead'?'买下宅地':paddockMode?'买地建篱笆':'买下田地';
    fence.hidden=!surveying||!fenceQuote;
    const ownParcel=owned&&plotPurpose(owned)==='parcel';
    for(const id of ['plan-house','plan-field','plan-paddock'])action(id).hidden=!surveying||!ownParcel;
    fence.disabled=!fenceQuote?.valid||Boolean(onFenceLine)||livestock.coins<fenceQuote.price;
    fence.textContent='补建篱笆';
    const occupied=owned&&livestock.animals.some(animal=>animal.paddockId===owned.id);
    const resale=owned?plotResaleValue(owned):0;
    sell.hidden=!surveying||!owned;
    sell.disabled=sell.hidden||Boolean(owned.crop)||occupied;
    sell.textContent='卖出 '+resale+' 安币';
    let quote=landSize+'×'+landSize+' · 点地图看报价';
    if(surveying&&!selectedSpot&&!surveyCells.some(cell=>cell.state==='available')){
      quote=landSize+'×'+landSize+' · 附近没有可买地块，可缩小尺寸或沿大道找空地。';
    }
    if(owned)quote=(plotPurpose(owned)==='parcel'?'自有地块（点下面按钮规划）':enclosure?'自有围栏':'自有田地')+' '+plotWidth(owned)+'×'+plotWidth(owned)+
      (occupied?' · 围栏里还有牲畜':owned.crop?' · 收获后可出售':' · 回收 '+resale+' 安币');
    if(fenceQuote)quote=fenceQuote.valid
      ?'自有空田 · 篱笆 '+fenceQuote.price+' 安币 · 可养 '+fenceQuote.capacity+' 只'+
        (livestock.coins<fenceQuote.price?' · 安币不足':'')
      :fenceQuote.reason;
    else if(enclosure)quote+=' · 可养 '+paddockCapacity(owned)+' 只';
    if(!owned&&selectedSpot?.valid)quote=(recommended?'附近推荐 · ':'')+landSize+'×'+landSize+
      (paddockMode?' · 地与篱笆 ':' · 地价 ')+selectedSpot.price+' / 回收 '+selectedSpot.resale+
      (landPurpose==='paddock'?' · '+selectedSpot.capacity+' 只':'')+
      (livestock.coins<selectedSpot.price?' · 安币不足':'');
    else if(!owned&&selectedSpot)quote=landSize+'×'+landSize+' · '+selectedSpot.reason;
    get('land-help').textContent=landPurpose==='parcel'?'看上哪片空地就点哪里，虚线是地块边界，用缩小/放大自选大小。买下后自己规划建房、种植、养殖；买地钱进系统总账。':paddockMode?'点绿地买地建篱笆，或点蓝色空田补建。':'任意空地都能圈地（山和水里不行）。';
    if(onFenceLine)quote+=' · 请先离开篱笆边线';
    get('land-quote').textContent=result?result+' '+quote:quote;
    if(!surveying)return;
    if(owned)view.fields.select(owned,'owned');
    else if(selectedSpot)view.fields.select(selectedSpot,selectedSpot.valid?'available':'blocked');
    else view.fields.clearSelection();
  }

  function refreshSurveyGrid(){
    if(!surveying)return;
    const cx=Math.round(player.x/2)*2,cz=Math.round(player.z/2)*2;
    const key=[cx,cz,landSize,landPurpose].join('/');
    if(surveyKey===key)return;
    surveyKey=key;
    const cells=[];
    const reach=inMarket(player.x,player.z)?12:8;
    for(let dz=-reach;dz<=reach;dz+=2)for(let dx=-reach;dx<=reach;dx+=2){
      const x=cx+dx,z=cz+dz;
      if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)continue;
      const spot=landSelection({x,z});
      cells.push({x,z,size:landSize,markerSize:1.55,state:spot.owned?'owned':spot.valid?'available':'blocked'});
    }
    surveyCells=cells;
    view.fields.showSurvey(cells);
  }

  function feedback(text){
    message.textContent=text;
    get('farm-feedback').textContent=text;
  }

  function survey(enabled,purpose=landPurpose){
    leaveFishing();
    surveying=enabled;
    landPurpose=purpose;
    selectedSpot=null;
    surveyKey='';
    recommended=false;
    clearPath();
    view.setSurvey(enabled);
    view.fields.clearSelection();
    if(enabled){
      if(openMarket)setMarket(false);
      market.open=false;
      refreshSurveyGrid();
      const candidate=surveyCells.filter(cell=>cell.state==='available')
        .sort((a,b)=>distance(player,a)-distance(player,b))[0];
      if(candidate){selectedSpot=landSelection(candidate);recommended=true;}
    }else view.fields.hideSurvey();
    action('survey-close').hidden=!enabled;
    if(enabled)setHousing('');
    refreshLand();
    refreshFarm();
  }

  function selectPlot(id){
    selectedPlotId=id;
    if(id!==null)plotPicker.value=String(id);
    if(!surveying)view.fields.clearSelection();
    refreshFarm();
  }
  function changeFarm(run){
    feedback(run());
    updateMarket();
  }
  action('land').addEventListener('click',()=>{
    survey(true,'field');
  });
  action('survey-close').addEventListener('click',()=>survey(false));
  action('fence-land').addEventListener('click',()=>{landSize=6;survey(true,'parcel');});
  action('homestead-land').addEventListener('click',()=>{landSize=6;survey(true,'parcel');});
  action('rest-home').addEventListener('click',()=>changeFarm(()=>livestock.restHome()));
  action('pen-land').addEventListener('click',()=>survey(true,'paddock'));
  function changeLand(size){
    landSize=size;
    recommended=false;
    if(selectedSpot&&!selectedSpot.owned)selectedSpot=landSelection(selectedSpot);
    refreshSurveyGrid();
    refreshLand();
  }
  action('land-smaller').addEventListener('click',()=>changeLand(plotSizes[plotSizes.indexOf(landSize)-1]??landSize));
  action('land-larger').addEventListener('click',()=>changeLand(plotSizes[plotSizes.indexOf(landSize)+1]??landSize));
  action('buy-plot').addEventListener('click',()=>{
    if(!surveying||!selectedSpot?.valid)return;
    if(landPurpose==='paddock'&&paddockBlocks(player.x,player.z,selectedSpot))return;
    const before=livestock.plots.length;
    const result=livestock.buyPlot(selectedSpot,landReason);
    if(livestock.plots.length>before){
      selectedSpot={...livestock.plots.at(-1),owned:true};
      if(landPurpose==='homestead')selectHomeSite('custom');
      recommended=false;
      surveyKey='';
      refreshSurveyGrid();
    }
    refreshLand(result);
    feedback(result);
    updateMarket();
  });
  for(const [id,kind] of [['plan-house','house'],['plan-field','field'],['plan-paddock','paddock']])
    action(id).addEventListener('click',()=>{
      if(!selectedSpot?.owned)return;
      const result=livestock.planZone(selectedSpot.id,kind);
      if(kind==='house')selectHomeSite('custom');
      surveyKey='';refreshSurveyGrid();refreshLand(result);feedback(result);updateMarket();
    });
  action('build-fence').addEventListener('click',()=>{
    if(!surveying||landPurpose!=='paddock'||!selectedSpot?.owned)return;
    if(paddockBlocks(player.x,player.z,selectedSpot))return;
    const id=selectedSpot.id;
    const result=livestock.buildFence(id);
    const plot=livestock.plots.find(candidate=>candidate.id===id);
    if(plot&&plotPurpose(plot)==='paddock'){
      selectedSpot={...plot,owned:true};
      if(selectedPlotId===id)selectPlot(null);
      surveyKey='';
      refreshSurveyGrid();
    }
    refreshLand(result);
    feedback(result);
    updateMarket();
  });
  plotPicker.addEventListener('change',()=>selectPlot(Number(plotPicker.value)||null));
  cropPicker.addEventListener('change',()=>refreshFarm());
  function workPlot(run){
    const plot=nearbyPlot();
    if(plot)changeFarm(()=>run(plot.id));
  }
  function workFields(kind){
    const ids=nearbyFields().map(field=>field.id);
    if(!ids.length)return;
    const quote=livestock.fieldWorkQuote(ids,cropPicker.value,Date.now());
    changeFarm(()=>{
      if(kind==='sow')return quote.sow.eligible>1?livestock.plantPlots(ids,cropPicker.value):livestock.plant(quote.sow.plotIds[0],cropPicker.value);
      if(kind==='water')return quote.water.eligible>1?livestock.waterPlots(ids):livestock.waterPlot(quote.water.plotIds[0]);
      return quote.harvest.count>1?livestock.harvestPlots(ids):livestock.harvest(quote.harvest.plotIds[0]);
    });
  }
  action('sow').addEventListener('click',()=>workFields('sow'));
  action('irrigate').addEventListener('click',()=>workFields('water'));
  action('fertilize').addEventListener('click',()=>workPlot(livestock.fertilizePlot));
  action('harvest').addEventListener('click',()=>workFields('harvest'));
  action('buy-seed').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.buySeed(cropPicker.value))));
  action('buy-seed-pack').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.buySeed(cropPicker.value,3))));
  action('sell-crops').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.sellCrops())));
  action('sell-goods').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.sellGoods())));
  action('process-goods').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.processGoods())));
  action('sell-processed').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.sellProcessed())));
  action('fulfill-order').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.fulfillOrder())));
  action('buy-snack').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.buySnack())));
  action('hire-worker').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.hireWorker())));
  action('enroll').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>livestock.enroll())));
  action('apply-job').addEventListener('click',()=>changeFarm(()=>marketTrade(()=>{
    const listing=livestock.jobListings().find(job=>job.demand>0);
    return listing?livestock.applyJob(listing.id):'各家大户现在都不缺人手，过些时候再来问问。';
  })));
  action('sell-plot').addEventListener('click',()=>{
    if(!surveying||!selectedSpot?.owned)return;
    const before=livestock.plots.length;
    const result=livestock.sellPlot(selectedSpot.id);
    if(livestock.plots.length<before){
      selectedSpot=landSelection(selectedSpot);
      surveyKey='';
      refreshSurveyGrid();
    }
    refreshLand(result);
    feedback(result);
    updateMarket();
  });
  action('eat').addEventListener('click',()=>changeFarm(()=>livestock.eat()));
  action('market-help').addEventListener('click',()=>changeFarm(()=>livestock.marketHelp()));
  function fishState(now){
    return {...fishing.snapshot(now),spot:fishingSpot};
  }
  function updateFishingControls(now,day){
    const {phase}=fishState(now);
    if(phase==='bite'&&!biteAnnounced)fishFeedback('鱼上钩了，可以收竿。');
    biteAnnounced=phase==='bite';
    const atLake=Boolean(fishingSpot||nearbyShore());
    action('fish-log').hidden=trading()||surveying||!atLake;
    get('fish-journal').hidden=action('fish-log').hidden;
    const text={idle:'抛竿',waiting:'等待鱼咬钩',bite:'鱼上钩了'}[phase];
    if(action('fishing').textContent!==text)action('fishing').textContent=text;
    action('fishing').hidden=trading()||surveying||!atLake||phase==='bite';
    action('fishing').disabled=phase!=='idle'||livestock.fishBasket.full;
    action('reel').hidden=phase!=='bite';
    action('reel').disabled=phase!=='bite';
    const period=String(Math.floor(day.hour)).padStart(2,'0')+':'+String(Math.floor(day.hour%1*60)).padStart(2,'0');
    action('season').textContent=day.seasonName;
    action('time-of-day').textContent=day.period+' '+period;
    const basket=Object.keys(fishCatalog).filter(id=>livestock.fish[id]>0).map(id=>fishCatalog[id].name+' × '+livestock.fish[id]);
    get('fish-basket').textContent=basket.join(' · ')||'还没有鱼获';
    const discovered=livestock.discoveredFish??[];
    const collection=discovered.length
      ?discovered.length+'/'+Object.keys(fishCatalog).length+' 种 · '+discovered.map(id=>fishCatalog[id].name).join('、')
      :'钓到新鱼种会记在这里。';
    const records=get('fish-discoveries');
    if(records.textContent!==collection)records.textContent=collection;
    const quote=livestock.fishQuote(undefined,now);
    const sale=action('sell-fish');
    const caption=quote?.count?'卖出鱼获 · '+quote.value+' 安币':'卖出鱼获';
    if(sale.textContent!==caption)sale.textContent=caption;
    sale.hidden=!trading();
    sale.disabled=!trading()||!quote?.count;
    const demand=quote?.count
      ?'本次原价 '+quote.fullPriceCount+' 条 · 折价 '+quote.surplusCount+' 条'
      :quote?'本轮还可原价出售 '+quote.allowance+' 条':'';
    if(get('fish-quote').textContent!==demand)get('fish-quote').textContent=demand;
  }
  function fishFeedback(text){
    message.textContent=text;
    get('fish-feedback').textContent=text;
  }
  function castLine(spot,now){
    clearPath();
    fishingSpot=spot;
    player.heading=Math.atan2(spot.bobber.x-player.x,spot.bobber.z-player.z);
    const day=clock.read(now);
    if(fishing.cast(now,day.season,day.hour))fishFeedback('鱼漂落水了，等它动一动。');
    updateFishingControls(now,day);
  }
  action('fishing').addEventListener('click',()=>{
    const now=Date.now();
    const spot=nearbyShore();
    if(fishState(now).phase!=='idle'||!spot||trading()||surveying)return;
    if(livestock.fishBasket.full){fishFeedback('鱼篓已满，可以去集市卖鱼。');return;}
    if(player.mountedId!==null)ride();
    castLine(spot,now);
  });
  action('reel').addEventListener('click',()=>{
    const id=fishing.reel(Date.now());
    if(id){
      fishingSpot=null;
      const firstCatch=!livestock.discoveredFish?.includes(id);
      const result=livestock.catchFish(id);
      fishFeedback(firstCatch&&livestock.discoveredFish?.includes(id)?result+' 已记入鱼类手记。':result);
    }
    updateMarket();
    const now=Date.now();
    updateFishingControls(now,clock.read(now));
    updateContext(now);
  });
  action('sell-fish').addEventListener('click',()=>{
    const now=Date.now();
    fishFeedback(marketTrade(()=>livestock.sellFish(undefined,now)));
    updateMarket();
    updateFishingControls(now,clock.read(now));
  });
  action('season').addEventListener('click',()=>clock.nextSeason());
  action('time-of-day').addEventListener('click',()=>clock.nextPeriod(Date.now()));

  function setMarket(open){
    openMarket=open;
    confirmEstate=false;
    setHousing('');
    if(open){
      storefront.scrollIntoView({block:'nearest'});
      message.textContent='到了瑞丽集市。';
    }
    updateMarket();
    const now=Date.now();
    updateFishingControls(now,clock.read(now));
  }
  storefront.addEventListener('toggle',()=>{
    if(storefront.open===openMarket)return;
    if(inMarket(player.x,player.z))setMarket(storefront.open);
    else storefront.open=false;
  });
  function goToPublicPlace(target,travelMessage,arrivalMessage,name){
    if(publicRoute?.target===target){
      clearPath();
      message.textContent='已停止前往'+(name??'目的地')+'。';
      updateStorefront();
      return;
    }
    if(surveying)survey(false);
    leaveFishing();
    clearPath();
    const waypoints=routeThroughYard(player,target,bounds,blocked);
    if(!waypoints.length){message.textContent='暂时找不到可走的路，可以先挪到附近空地。';return;}
    publicRoute={target,waypoints,arrivalMessage,name};
    view.markDestination(target);
    message.textContent=travelMessage;
    updateStorefront();
  }
  action('market').addEventListener('click',()=>{
    if(openMarket){setMarket(false);return;}
    if(inMarket(player.x,player.z)){if(surveying)survey(false);setMarket(true);return;}
    setHousing('');
    goToPublicPlace(marketCenter,'沿瑞丽大道前往集市。',undefined,'瑞丽集市');
  });
  action('home-route').addEventListener('click',()=>{
    if(openMarket)setMarket(false);
    const home=homeSiteById(livestock.homeSiteId)??homeSites[0];
    goToPublicPlace(home.front,home.id==='yard'?'沿瑞丽大道回小院。':'沿环湖路回家。','到家了。','家');
  });
  action('lake-route').addEventListener('click',()=>{
    if(openMarket)setMarket(false);
    goToPublicPlace(lakeArrival,'沿碎石路去湖边。','到了湖边，可以抛竿。','湖边');
  });
  action('north-bank-route').addEventListener('click',()=>{
    if(openMarket)setMarket(false);
    goToPublicPlace(northBank,'沿环湖路前往北岸。','到了北岸步道，可以赏湖或抛竿。','北岸步道');
  });
  action('big-map-route').addEventListener('click',()=>{
    if(openMarket)setMarket(false);
    const point=nextExplorationPoint(player.x,player.z,discovered);
    if(point)goToPublicPlace(point,'沿瑞丽的路前往'+point.name+'。','到了'+point.name+'。',point.name);
  });
  action('explore').addEventListener('click',explore);
  action('talk').addEventListener('click',talk);
  action('camera-mode').addEventListener('click',()=>{
    const mode=view.setCameraMode(view.getCamera().mode==='perspective'?'orthographic':'perspective');
    action('camera-mode').textContent=mode==='perspective'?'透视3D':'微缩模型';
    action('camera-mode').setAttribute('aria-pressed',String(mode==='perspective'));
    message.textContent=mode==='perspective'?'已切换到透视3D镜头，拖动画面可以转视角。':'已切换到微缩模型镜头。';
  });
  action('field-route').addEventListener('click',()=>{
    if(openMarket)setMarket(false);
    const field=livestock.plots.filter(plot=>plotPurpose(plot)==='field')
      .sort((a,b)=>distance(player,a)-distance(player,b))[0];
    if(field){
      selectPlot(field.id);
      goToPublicPlace(field,'沿小路去田边。','到了田边。','我的田地');
    }
  });
  action('route-cancel').addEventListener('click',()=>{
    if(!publicRoute)return;
    const name=publicRoute.name;
    clearPath();
    message.textContent='已停止前往'+(name??'目的地')+'。';
    updateStorefront();
  });
  action('pen-route').addEventListener('click',()=>{
    if(openMarket)setMarket(false);
    const nearest=livestock.plots.filter(plot=>plotPurpose(plot)==='paddock')
      .sort((a,b)=>distance(player,a)-distance(player,b))[0];
    const entry=nearest?paddockGate(nearest):gate;
    const name=nearest?'自家围栏':'公共羊圈';
    goToPublicPlace(nearest?{x:entry.x,z:entry.z+.48}:gate,'前往'+name+'。','到了'+name+'。',name);
  });

  function openHousing(mode){
    if(surveying)survey(false);
    leaveFishing();
    if(mode==='house'&&livestock.homesteadOwned)selectOwnedHomeSite();
    clearPath();
    setHousing(mode);
    showHousePrice();
  }
  action('settle-home').addEventListener('click',()=>openHousing('home'));
  action('build-house').addEventListener('click',()=>openHousing('house'));
  action('shop-homes').addEventListener('click',()=>openHousing('estate'));
  action('home-sites').addEventListener('click',()=>openHousing('site'));
  action('housing-close').addEventListener('click',()=>setHousing(''));
  action('housing-back').addEventListener('click',()=>openHousing('home'));
  action('buy-home-site').addEventListener('click',()=>{
    const result=livestock.buyHomestead(selectedHomeSiteId);
    get('housing-result').textContent=result;
    feedback(result);
    setHouse(houseById.get(livestock.homeId)??null);
    updateMarket();
  });
  action('sell-home-site').addEventListener('click',()=>{
    if(selectedHomeSiteId!==livestock.homeSiteId)return;
    const result=livestock.sellHomestead();
    get('housing-result').textContent=result;
    feedback(result);
    setHouse(houseById.get(livestock.homeId)??null);
    updateMarket();
  });
  action('visit-home-site').addEventListener('click',()=>{
    const lot=homeSiteById(selectedHomeSiteId);
    if(!lot)return;
    if(openMarket)setMarket(false);
    else setHousing('');
    goToPublicPlace(lot.front,'正在前往'+lot.name+'。','已到'+lot.name+'。点宅地可查看。',lot.name);
  });
  action('rename-player').addEventListener('click',async()=>{
    if(naming||!requestName)return;
    cancelInput();
    leaveFishing();
    clearPath();
    naming=true;
    try {
      const name=await requestName({value:livestock.playerName,maxLength:12});
      if(name!==null&&name!==undefined){
        feedback(livestock.renamePlayer(name));
        setHouse(houseById.get(livestock.homeId)??null);
      }
    } catch {
      feedback('暂时无法打开名字输入框，请重试。');
    } finally {
      naming=false;
    }
  });

  function updateContext(now){
    const active=!trading()&&!surveying;
    const atLake=active&&Boolean(fishingSpot||nearbyShore());
    const plot=active?nearbyPlot():null;
    const atPen=active&&nearPen();
    const reachableHorse=active&&stockAt().some(record=>record.species==='horse'&&!record.visiting&&
      distance(player,record)<2.3&&openSegment(player,record,blocked));
    const exploration=active?nearbyExploration():null;
    const status=get('yard-context');
    const kind=atLake?'lake':plot?'field':atPen?'pen':exploration?'explore':reachableHorse||player.mountedId!==null?'horse':'';
    const {count,capacity,full}=livestock.fishBasket;
    const stage=cropStage(plot,now);
    const description={
      lake:'湖边 · 鱼篓 '+count+'/'+capacity+(full?' · 可到集市卖鱼':''),
      field:plot?'田地 '+plot.id+' · '+plotLabels[stage]+(nearbyFields().length>1?' · 附近共 '+nearbyFields().length+' 块':''):'',
      pen:nearbyPaddock()?'自有围栏 · 照料与买卖':'羊圈 · 轻点小羊互动',
      horse:player.mountedId!==null?'骑行中':'马匹在附近',
      explore:exploration?exploration.name+' · 探索 '+discovered.size+'/'+explorationPoints.length:'',
    }[kind]??'';
    if(status.textContent!==description)status.textContent=description;
    if(status.dataset.kind!==kind){status.dataset.kind=kind;status.value=kind;}
    status.hidden=!kind;
    action('interact').hidden=!atPen||!publicPenNearby()||Boolean(nearbyPaddock());
    action('livestock').hidden=!atPen;
    action('mount').hidden=!reachableHorse&&player.mountedId===null;
    action('explore').hidden=!exploration;
    if(exploration)action('explore').textContent=exploration.action;
    const villager=nearbyVillager();
    action('talk').hidden=!villager;
    if(villager)action('talk').textContent=knownVillagers.has(villager.id)
      ?'和'+villager.name+'聊聊':'和'+villagerDisplayName(villager,knownVillagers)+'搭话';
    const nextPoint=nextExplorationPoint(player.x,player.z,discovered);
    action('big-map-route').textContent=publicRoute?.name&&explorationPoints.some(point=>point.name===publicRoute.name)
      ?'停止前往'+publicRoute.name
      :(discovered.size>=explorationPoints.length?'再逛瑞丽 · ':'探索瑞丽 · ')+(nextPoint?.name??'');
    if(!atPen&&!trading())market.open=false;
    const penKey=atPen?(localPaddockId()??'public'):null;
    if(lastPen!==penKey){
      lastPen=penKey;
      updateLivestockContext();
    }
    get('market-tools').hidden=!trading();
    get('field-options').hidden=!trading()&&!plot;
    market.hidden=!atPen&&!trading();
    if(trading())market.open=true;
    get('local-actions').hidden=['interact','livestock','mount','fishing','reel','fish-log','sow','irrigate','fertilize','harvest','explore','talk'].every(id=>action(id).hidden);
  }
  let lastPen;

  function move(dt) {
    const yaw=view.getCamera().yaw;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let vx=movementX,vy=movementY;
    for(const key of keys){
      const [dx,dy]=directions.get(key);
      vx+=dx;
      vy+=dy;
    }
    if(vx||vy){
      leaveFishing();
      clearPath();
    }
    if(publicRoute){
      const {target,waypoints,arrivalMessage}=publicRoute;
      if(distance(player,target)<.38){
        clearPath();
        if(target===marketCenter)setMarket(true);
        else if(arrivalMessage)message.textContent=arrivalMessage;
      }else{
        if(waypoints.length>1&&distance(player,waypoints[0])<.14&&
          openSegment(player,waypoints[1],blocked))waypoints.shift();
        destination=waypoints[0]??target;
      }
    }
    if(horseRoute){
      const horse=stockAt().find(record=>record.id===horseRoute.id&&!record.visiting);
      if(!horse){
        clearPath();
      }else if(distance(player,horse)<1.30&&openSegment(player,horse,blocked)){
        mount(horse);
      }else{
        const waypoints=horseRoute.waypoints;
        if(waypoints.length&&distance(player,waypoints[0])<.16) waypoints.shift();
        destination=waypoints[0]??horse;
      }
    }
    if(animalTarget){
      const sheep=animals.describe().find(animal=>animal.id===animalTarget);
      if(distance(player,sheep)<2.18&&player.x>4.52){
        pet(animalTarget);
        clearPath();
      }else{
        if(animalRoute?.length&&distance(player,animalRoute[0])<.17) animalRoute.shift();
        destination=animalRoute?.[0]??sheep;
      }
    }

    let dx=vx*c+vy*s,dz=vy*c-vx*s;
    if(destination){
      dx=destination.x-player.x;
      dz=destination.z-player.z;
      if(Math.hypot(dx,dz)<.115&&!animalTarget&&!horseRoute&&!publicRoute){
        clearPath();
        dx=0;
        dz=0;
      }
    }
    const length=Math.hypot(dx,dz);
    const oldX=player.x,oldZ=player.z;
    if(length>0){
      const speed=player.mountedId===null?4.45:horseSpeed;
      const strength=destination?1:Math.min(1,Math.hypot(vx,vy));
      const step=Math.min(dt*speed*strength,destination?length:Infinity);
      const steps=Math.max(1,Math.ceil(step/.19));
      for(let index=0;index<steps;index++){
        const x=player.x+dx/length*step/steps,z=player.z+dz/length*step/steps;
        if(!blocked(x,z)){
          player.x=x;
          player.z=z;
        }else{
          if(!blocked(x,player.z))player.x=x;
          if(!blocked(player.x,z))player.z=z;
        }
      }
    }

    const movedX=player.x-oldX,movedZ=player.z-oldZ;
    player.walking=Math.hypot(movedX,movedZ)>.0001;
    if(player.walking){
      player.heading=Math.atan2(movedX,movedZ);
      const screenX=movedX*c-movedZ*s,screenY=movedX*s+movedZ*c;
      player.facing=Math.abs(screenX)>Math.abs(screenY)?(screenX>0?'e':'w'):(screenY>0?'s':'n');
    }else if(dt>0&&destination){
      clearPath();
      message.textContent='沿小路绕过围栏和墙。';
    }
  }

  function draw(dt) {
    animals.update(time);
    move(dt);
    const nearMarket=inMarket(player.x,player.z);
    if(openMarket&&!nearMarket)setMarket(false);
    const outsideCore=player.x<-38||player.x>60||player.z<-38||player.z>28;
    locationLabel.textContent=nearMarket?'瑞丽集市':onAvenue(player.x,player.z)?'瑞丽大道':bigMapRegionName(player.x,player.z);
    locationLabel.hidden=!outsideCore&&!onAvenue(player.x,player.z)&&!nearMarket;
    const now=Date.now();
    const day=clock.read(now);
    const cast=fishState(now);
    if(now>=nextFarmUpdate){
      const completed=livestock.settle(now);
      view.setAmenities(livestock.treasuryStatus().amenities);
      const notice=livestock.takeNotice();
      if(notice)feedback(notice);
      setHouse(houseById.get(livestock.homeId)??null);
      if(completed){
        updateMarket();
        feedback(houseById.get(completed).name+'已完工。');
      }
      syncConstruction();
      updateStorefront();
      refreshFarm(now);
      updateFishingControls(now,day);
      updateContext(now);
      refreshSurveyGrid();
      if(surveying&&player.walking)refreshLand();
      nextFarmUpdate=now+260;
    }
    const otherPlots=livestock.otherPlots;
    if(renderedOwnPlots!==livestock.plots||renderedOtherPlots!==otherPlots){
      renderedOwnPlots=livestock.plots;
      renderedOtherPlots=otherPlots;
      scenePlots=otherPlots.length?[...renderedOwnPlots,...otherPlots]:renderedOwnPlots;
      scenePaddocks=scenePlots.filter(plot=>plotPurpose(plot)==='paddock');
      surveyKey='';
    }
    view.frame(player,animals.describe(),stockAt(),time,wateredIndex,wateredAt,dt,scenePlots,now,day,cast,scenePaddocks);
  }

  function step(now) {
    const interval=last?now-last:16;
    const dt=Math.min(.085,interval/1000);
    time+=dt;
    draw(dt);
    if(interval<250){
      frameTime.sum+=interval;
      frameTime.count++;
      frameTime.peak=Math.max(frameTime.peak,interval);
      if(frameTime.count===90){
        frameTime.lastAverage=frameTime.sum/frameTime.count;
        frameTime.lastPeak=frameTime.peak;
        frameTime.sum=frameTime.count=frameTime.peak=0;
      }
    }
    last=now;
  }

  function addChoice(container,type,id,name,renderCard,activate,caption) {
    const button=document.createElement('button');
    button.className=type==='house'?'choice':'avatar';
    button.dataset[type]=id;
    button.setAttribute('aria-pressed','false');
    if(renderCards){
      const card=makeCanvas();
      card.className=type==='house'?'thumb':'portrait';
      card.width=type==='house'?136:100;
      card.height=type==='house'?91:100;
      card.setAttribute('aria-hidden','true');
      renderCard(card,id);
      button.append(card);
    }
    const label=document.createElement('span');
    if(caption){
      const title=document.createElement('strong');
      const detail=document.createElement('small');
      title.textContent=name;
      detail.textContent=caption;
      label.append(title,detail);
    }else label.textContent=name;
    button.append(label);
    button.addEventListener('click',activate);
    container.append(button);
  }

  function select(type,id) {
    for(const button of document.querySelectorAll('[data-'+type+']')){
      button.setAttribute('aria-pressed',String(button.dataset[type]===id));
    }
  }
  function showProduct(choice) {
    const product=choice.product;
    document.getElementById('product-name').textContent=choice.role?choice.role+' · '+choice.name:choice.name;
    document.getElementById('product-floor-plan').textContent=product?.floorPlan??'';
    document.getElementById('product-silhouette').textContent=product?.silhouette??'';
    document.getElementById('product-experience').textContent=product?.experience??'';
    document.getElementById('product-expansion').textContent=product?.expansion??'';
    const tier=document.getElementById('product-tier');
    tier.hidden=!product;
    tier.textContent=product?'方案级别 · '+product.paidTier:'';
    get('product-details').hidden=!product;
    showHousePrice();
  }

  function showHousePrice(now=Date.now()) {
    const upgrade=action('house-upgrade');
    const sell=action('house-sell');
    const repair=action('house-repair');
    const buyUsed=action('buy-used-house');
    const cancel=action('house-cancel-sale');
    const isCurrent=quotedHouse===house;
    const selectedSite=homeSiteById(selectedHomeSiteId);
    const siteQuote=livestock.homeSiteQuote(selectedHomeSiteId);
    const quote=livestock.houseQuote(quotedHouse.id,now,selectedHomeSiteId);
    const canFit=houseFitsSite(quotedHouse,selectedSite);
    const construction=livestock.construction;
    const siteStatus=get('home-site-status');
    siteStatus.textContent=selectedSite.name+' · '+(siteQuote.owned?'你的宅地':siteQuote.available?'可购买':'当前不可购买');
    const sitePrice=get('home-site-price');
    sitePrice.textContent='买入 '+siteQuote.price+' 安币 · 空地回收 '+siteQuote.resale+' 安币';
    if(siteQuote.reason)sitePrice.textContent+=' · '+siteQuote.reason;
    const buySite=action('buy-home-site');
    buySite.hidden=housingMode!=='site'||!siteQuote.available;
    buySite.disabled=livestock.coins<siteQuote.price;
    buySite.textContent='买下宅地 · '+siteQuote.price;
    const sellSite=action('sell-home-site');
    sellSite.hidden=housingMode!=='site'||!siteQuote.owned||Boolean(house||construction);
    sellSite.textContent='卖出空宅地 · '+siteQuote.resale;
    action('build-house').textContent=housingMode==='site'?'在这块地建房':house?'升级房屋':'选地建房';
    action('build-house').disabled=housingMode==='site'&&!siteQuote.available&&!siteQuote.owned;
    const guide=get('housing-guide');
    guide.textContent=housingMode==='site'?'可先买宅地，也可选好房型一起付。':
      housingMode==='estate'
      ?livestock.estateListing?'现房包含宅地、院里的作物与牲畜。':'':
      housingMode==='house'?(house?'选更高一级的房型。':'选一块宅地和一个房型。'):'';
    const remaining=construction?Math.max(0,Math.ceil((construction.readyAt-now)/1000)):0;
    const currentSite=homeSiteById(livestock.homeSiteId);
    const progress=construction?houseById.get(construction.id).name+'施工中 · '+remaining+' 秒'
      : house?currentSite.name+' · '+house.name:livestock.homesteadOwned?'已有'+currentSite.name+' · 可选房型开工':'尚未安家';
    const progressLabel=get('house-progress');
    if(progressLabel.textContent!==progress)progressLabel.textContent=progress;
    let text;
    if(quote.owned){
      text=(isCurrent?'当前住宅':'已拥有')+' · 屋况 '+quote.condition+'%';
      if(quote.saleValue)text+=' · 集市估价 '+quote.saleValue+' 安币';
    }else{
      text='合计 '+quote.total+' 安币 · 工期 '+quote.seconds+' 秒';
      if(quote.landPrice)text+=' · 宅地 '+quote.landPrice+' + 建造 '+quote.price;
      if(quote.structureCredit)text+=' · 已抵扣旧屋 '+quote.structureCredit;
    }
    const priceLabel=get('house-price');
    if(quote.upgradeBlocked&&!isCurrent)text=quote.upgradeBlocked;
    else if(!canFit)text='这处宅地放不下此房型，请换一处宅地或选小一些的房型。';
    if(priceLabel.textContent!==text)priceLabel.textContent=text;
    upgrade.hidden=(housingMode!=='house'&&!trading())||isCurrent||Boolean(construction);
    upgrade.disabled=upgrade.hidden||!canFit||Boolean(quote.upgradeBlocked)||livestock.coins<quote.total;
    upgrade.textContent=house?'确认升级':'确认开工';
    const estate=livestock.estateListing;
    sell.hidden=!trading()||!house||!livestock.houseQuote(house.id,now).canList;
    sell.disabled=sell.hidden;
    sell.textContent=confirmEstate?'确认挂牌整院':'挂牌出售整院';
    cancel.hidden=!confirmEstate||sell.hidden;
    get('estate-confirm').hidden=cancel.hidden;
    const listing=confirmEstate?livestock.listingQuote(now):null;
    get('estate-confirm').textContent=listing
      ?'挂牌价 '+listing.price+' 安币 · 含宅地、'+listing.plotCount+' 块田及田里作物、'+listing.animalCount+' 只牲畜。成交款计入城主账本。':'';
    const repairCost=house?livestock.houseQuote(house.id,now,livestock.homeSiteId).repairCost:0;
    repair.hidden=!trading()||!repairCost;
    repair.disabled=livestock.coins<repairCost;
    repair.textContent='维修 · '+repairCost+' 安币';
    get('estate-summary').textContent=estate
      ?'闲置待售 · '+homeSiteById(estate.homeSiteId??'yard').name+' · '+houseById.get(estate.homeId).name+' · '+estate.plots.length+' 块田 · '+estate.animals.length+' 只牲畜 · '+estate.price+' 安币'
      :livestock.cityEstate?.status==='occupied'?'宅院已有住户。':'暂无现房挂牌，可选地建房。';
    buyUsed.hidden=(housingMode!=='estate'&&!trading())||!estate;
    buyUsed.disabled=buyUsed.hidden||!livestock.canBuyEstate||livestock.coins<estate?.price;
    buyUsed.textContent=estate?'买下宅院 · '+estate.price+' 安币':'购买闲置宅院';
  }

  function anchorOnSite(choice,siteId){
    const lot=livestock.resolveSite(siteId)??homeSiteById(siteId)??homeSites[0];
    return lot.id==='yard'?houseAnchor(choice,houseSite):lot;
  }

  function syncConstruction() {
    const other=livestock.cityEstate;
    const projects=[
      [livestock.construction,livestock.homeSiteId],
      [other?.construction,other?.homeSiteId],
    ].filter(([project])=>project);
    const key=projects.map(([project,siteId])=>siteId+'/'+project.id).join('|');
    if(key===visibleProjectsKey)return;
    visibleProjectsKey=key;
    view.setConstruction(projects.map(([project,siteId])=>{
      const choice=houseById.get(project.id);
      return {site:anchorOnSite(choice,siteId),width:choice.width,depth:choice.depth};
    }));
  }

  function setHouse(choice) {
    const ownerChanged=house!==choice;
    house=choice;
    const occupied=livestock.cityEstate;
    const listed=livestock.estateListing;
    const own=choice?{homeId:choice.id,homeSiteId:livestock.homeSiteId,ownerName:livestock.playerName}:null;
    const other=occupied?.homeId&&occupied.status==='occupied'?occupied:null;
    const primary=own??other??listed;
    const secondary=own?other??listed:other?listed:null;
    const primaryKey=primary&&primary.homeId+'/'+primary.homeSiteId;
    const secondaryKey=secondary&&secondary.homeId+'/'+secondary.homeSiteId;
    if(primaryEstate!==primaryKey||secondaryEstate!==secondaryKey){
      primaryEstate=primaryKey;
      secondaryEstate=secondaryKey;
      sceneHouse=houseById.get(primary?.homeId)??null;
      otherSceneHouse=houseById.get(secondary?.homeId)??null;
      site=sceneHouse?anchorOnSite(sceneHouse,primary.homeSiteId):houseSite;
      otherSite=otherSceneHouse?anchorOnSite(otherSceneHouse,secondary.homeSiteId):houseSite;
      houseVolumes=view.setHouse(sceneHouse?.id??null,site);
      otherVolumes=view.setOtherHouse(otherSceneHouse?.id??null,otherSite);
      if((sceneHouse||otherSceneHouse)&&blocked(player.x,player.z)){
        const safe=homeSiteById(primary?.homeSiteId)?.front??yardArrival;
        leaveFishing();
        clearPath();
        player.x=safe.x;
        player.z=safe.z;
      }
    }
    const sign=estate=>estate?.ownerName?estate.ownerName+'家':'';
    view.setNames(livestock.playerName,sign(primary),sign(secondary));
    view.setEstateVacant(listed?anchorOnSite(houseById.get(listed.homeId),listed.homeSiteId):null);
    view.setClaimedHomeSites(new Set([
      livestock.homesteadOwned?livestock.homeSiteId:null,occupied?.homeSiteId,listed?.homeSiteId,
    ]));
    if(!ownerChanged)return;
    quotedHouse=choice??quotedHouse;
    select('house',quotedHouse.id);
    showProduct(quotedHouse);
  }

  function quoteHouse(choice){
    confirmEstate=false;
    quotedHouse=choice;
    select('house',choice.id);
    showProduct(choice);
    if(quotedHouse!==house)action('house-upgrade').scrollIntoView({block:'nearest'});
  }

  function acquireHouse(acquire){
    if(housingMode!=='house'&&!trading())return;
    const anchor=anchorOnSite(quotedHouse,selectedHomeSiteId);
    if([...livestock.plots,...livestock.otherPlots].some(plot=>overlaps(plot,anchor.x,anchor.z,quotedHouse.width+.34,quotedHouse.depth+.34))){
      const result='这间住宅的占地和已有田地重叠。';
      get('housing-result').textContent=result;
      feedback(result);
      return;
    }
    const result=acquire(quotedHouse.id,Date.now(),selectedHomeSiteId);
    setHouse(houseById.get(livestock.homeId)??null);
    syncConstruction();
    get('housing-result').textContent=result;
    feedback(result);
    updateMarket();
  }
  action('house-upgrade').addEventListener('click',()=>acquireHouse(livestock.buyHome));
  action('buy-used-house').addEventListener('click',()=>{
    if((housingMode!=='estate'&&!trading())||!livestock.estateListing)return;
    const result=livestock.buyEstate(livestock.estateListing.id);
    selectOwnedHomeSite();
    get('housing-result').textContent=result;
    feedback(result);
    setHouse(houseById.get(livestock.homeId)??null);
    selectPlot(livestock.plots[0]?.id??null);
    updateMarket();
  });
  action('house-sell').addEventListener('click',()=>{
    if(!trading()||!house)return;
    if(!confirmEstate){confirmEstate=true;showHousePrice();return;}
    confirmEstate=false;
    if(player.mountedId!==null&&player.mountedId!==loanHorse.id)ride();
    const previousHorses=livestock.animals.filter(animal=>animal.species==='horse');
    const result=livestock.listEstate();
    if(livestock.estateListing)for(const horse of previousHorses)parkedHorses.delete(horse.id);
    setHouse(houseById.get(livestock.homeId)??null);
    selectPlot(livestock.plots[0]?.id??null);
    feedback(result);
    updateMarket();
  });
  action('house-cancel-sale').addEventListener('click',()=>{confirmEstate=false;showHousePrice();});
  action('house-repair').addEventListener('click',()=>{
    const result=marketTrade(()=>livestock.repairHome(house?.id));
    feedback(result);
    updateMarket();
  });
  action('switch-player').addEventListener('click',()=>{
    if(!trading())return;
    if(player.mountedId!==null)ride();
    leaveFishing();
    clearPath();
    survey(false);
    confirmEstate=false;
    const result=livestock.switchResident(livestock.residentId==='resident'?'buyer':'resident');
    selectOwnedHomeSite();
    setHouse(houseById.get(livestock.homeId)??null);
    selectPlot(livestock.plots[0]?.id??null);
    feedback(result);
    updateMarket();
  });
  function selectOwnedHomeSite(){
    selectHomeSite(livestock.homeSiteId);
  }
  const houseMenu=document.getElementById('houses');
  const heritageMenu=document.getElementById('heritage-houses');
  for(const choice of primaryHouses){
    addChoice(houseMenu,'house',choice.id,choice.role,view.houseCard,()=>quoteHouse(choice),choice.name);
  }
  for(const choice of heritageHouses){
    addChoice(heritageMenu,'house',choice.id,choice.name,view.houseCard,()=>quoteHouse(choice));
  }
  setHouse(house);
  syncConstruction();
  select('house',quotedHouse.id);
  showProduct(quotedHouse);
  selectPlot(livestock.plots[0]?.id??null);
  updateMarket();
  const avatarMenu=document.getElementById('avatars');
  for(const person of people){
    addChoice(avatarMenu,'avatar',person.id,person.name,view.portrait,()=>{
      player.avatar=person.id;
      select('avatar',person.id);
      message.textContent='已换成'+person.name+'。';
    });
  }
  select('avatar',player.avatar);

  function walkTo(event) {
    if(movementX||movementY)return;
    const box=canvas.getBoundingClientRect();
    const x=event.clientX-box.left,y=event.clientY-box.top;
    let target=view.pickGround(x,y);
    if(fishingSpot)leaveFishing();
    if(surveying){
      if(!target)return;
      const current=landAt(target.x,target.z);
      const spot=current??{x:Math.round(target.x*2)/2,z:Math.round(target.z*2)/2};
      selectedSpot=landSelection(spot);
      recommended=false;
      refreshLand();
      return;
    }
    const horse=view.hitHorse(x,y);
    if(horse!==null&&player.mountedId===null&&stockAt().some(record=>record.id===horse&&!record.visiting)){
      ride(horse);
      return;
    }
    const hit=view.hitSheep(x,y,box.width);
    clearPath();
    if(hit){
      const inPen=player.x>4.52&&player.x<11.43&&player.z>1.77&&player.z<7.43;
      if(inPen&&animals.interact(player,time,hit)){
        const sheep=animals.describe().find(animal=>animal.id===hit);
        message.textContent=sheep.name+'蹭了蹭你的手。';
      }else{
        animalTarget=hit;
        animalRoute=inPen?[]:[gate,inside];
        message.textContent='向小羊走过去。';
      }
      return;
    }
    if(!target)return;
    target.x=clamp(target.x,bounds.minX,bounds.maxX);
    target.z=clamp(target.z,bounds.minZ,bounds.maxZ);
    const lot=homeSites.find(entry=>entry.width&&
      Math.abs(target.x-entry.x)<=entry.width/2&&Math.abs(target.z-entry.z)<=entry.depth/2);
    if(lot&&livestock.homeSiteQuote(lot.id).available){
      selectHomeSite(lot.id);
      openHousing('site');
      return;
    }
    const plot=livestock.plots.find(plot=>pointInPlot(target,plot));
    if(plot&&plotPurpose(plot)==='field')selectPlot(plot.id);
    if(pondBlocks(target.x,target.z)){
      target=shoreApproach(target.x,target.z,blocked);
      if(!target){
        message.textContent='这里是深水。点岸边的路，或从「去逛逛」前往北岸。';
        return;
      }
      if(distance(player,target)<.38){
        view.markDestination(target);
        message.textContent='你已经在这侧湖岸。点沿湖小路可继续走。';
        return;
      }
    }
    if(blocked(target.x,target.z)){
      message.textContent='点石板路或空地，人物会走过去。';
      return;
    }
    if(inMarket(target.x,target.z)&&!openMarket){
      if(inMarket(player.x,player.z))setMarket(true);
      else {goToPublicPlace(marketCenter,'沿瑞丽大道前往集市。',undefined,'瑞丽集市');return;}
    }
    const waypoints=routeThroughYard(player,target,bounds,blocked);
    if(waypoints.length){
      publicRoute={target,waypoints};
      view.markDestination(target);
    }else message.textContent='这里暂时走不到，点附近的空地或小路试试。';
  }

  function pointerDown(event){
    if(naming||gesture||event.button!==0)return;
    canvas.setPointerCapture?.(event.pointerId);
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,dragged:false};
  }
  function pointerMove(event){
    if(gesture?.id!==event.pointerId)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(!gesture.dragged&&Math.hypot(dx,dy)<10)return;
    gesture={id:gesture.id,x:event.clientX,y:event.clientY,dragged:true};
    view.orbit(dx,dy);
  }
  function pointerUp(event){
    if(gesture?.id!==event.pointerId)return;
    const clicked=!gesture.dragged;
    gesture=null;
    if(clicked)walkTo(event);
  }
  function keyDown(event){
    if(event.ctrlKey||event.metaKey||event.altKey)return;
    if(naming)return;
    if(event.key==='Escape'&&(surveying||fishingSpot||publicRoute||openMarket||housingMode)){
      if(surveying)survey(false);
      if(openMarket)setMarket(false);
      else if(housingMode)setHousing('');
      leaveFishing();
      clearPath();
      return;
    }
    if(event.target?.matches?.('select,input,textarea,[contenteditable]'))return;
    const key=event.key.toLowerCase();
    if(directions.has(key)){
      event.preventDefault();
      keys.add(key);
    }else if(!event.repeat&&key==='e'&&nearbyExploration())explore();
    else if(!event.repeat&&key==='e'&&nearPen())pet();
    else if(!event.repeat&&key==='f')water();
    else if(!event.repeat&&key==='r'&&!rideButton.hidden)ride();
  }
  function keyUp(event){keys.delete(event.key.toLowerCase());}
  action('fish-log').addEventListener('click',()=>{
    const journal=get('fish-journal');
    journal.open=!journal.open;
    if(journal.open)journal.scrollIntoView({block:'nearest'});
  });
  function setMovement(x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    if(naming)return;
    const strength=Math.max(1,Math.hypot(x,y));
    movementX=x/strength;
    movementY=y/strength;
  }
  function cancelInput(){gesture=null;keys.clear();setMovement(0,0);last=0;}
  document.querySelector('[data-action=interact]').addEventListener('click',()=>{
    if(!nearPen())return;
    const sheep=animals.describe().reduce((best,entry)=>!best||distance(player,entry)<distance(player,best)?entry:best,null);
    if(pet(sheep?.id)||!sheep)return;
    const waypoints=routeThroughYard(player,sheep,bounds,blocked);
    if(waypoints.length){clearPath();animalTarget=sheep.id;animalRoute=waypoints;}
  });
  rideButton.addEventListener('click',()=>ride());
  document.querySelector('[data-action=livestock]').addEventListener('click',()=>{
    if(nearPen()||trading()){
      market.open=!market.open;
      if(market.open)market.scrollIntoView({block:'nearest'});
    }
  });

  function resize(ratio) {
    const box=canvas.getBoundingClientRect();
    view.resize(Math.max(1,Math.round(box.width)),Math.max(1,Math.round(box.height)),player,ratio);
  }
  resize();
  draw(0);
  return {
    resize,step,pointerDown,pointerMove,pointerUp,keyDown,keyUp,setMovement,cancelInput,dispose:view.dispose,
    project:view.project,
    snapshot:()=>({
      house:house&&{...house,site:{...site}},
      playerName:livestock.playerName,
      homeSignName:livestock.homeSignName,
      homeSites:{selectedId:selectedHomeSiteId,quotes:homeSites.map(lot=>({...lot,...livestock.homeSiteQuote(lot.id)}))},
      houseBounds:view.getHouseBounds(),
      player:{...player,mounted:player.mountedId!==null,screen:view.project(player.x,player.z)},
      livestock:{coins:livestock.coins,animals:livestock.animals.map(animal=>({...animal})),
        mountedId:player.mountedId,stock:stockAt()},
      economy:{...livestock.snapshot(),selectedSpot:selectedSpot&&{...selectedSpot},selectedPlotId},
      survey:{open:surveying,purpose:landPurpose,size:landSize,quote:selectedSpot&&{...selectedSpot},cells:surveying?surveyCells:[]},
      market:{open:openMarket,near:inMarket(player.x,player.z),approaching:publicRoute?.target===marketCenter,center:marketCenter},
      villagers:{known:[...knownVillagers],nearby:nearbyVillager()?.id??null,total:villagers.length},
      route:publicRoute?.name?{name:publicRoute.name,target:publicRoute.target}:null,
      clock:clock.read(Date.now()),
      fishing:{...fishState(Date.now()),availableSpot:nearbyShore(),arrival:lakeArrival,approaching:publicRoute?.target===lakeArrival},
      context:{kind:get('yard-context').dataset.kind,plotId:nearbyPlot()?.id??null,fishBasket:livestock.fishBasket,
        fieldWork:livestock.fieldWorkQuote(nearbyFields().map(field=>field.id),cropPicker.value,Date.now()),
        operating:livestock.operatingSummary(Date.now())},
      animals:animals.describe(),
      garden:courtyard.describe(),
      camera:view.getCamera(),
      bigMap:{bounds:{...bounds},region:bigMapRegionName(player.x,player.z),
        discovered:[...discovered],discoveredCount:discovered.size,totalPoints:explorationPoints.length,
        nearbyPoint:nearbyExploration()?.id??null,nextPoint:nextExplorationPoint(player.x,player.z,discovered)?.id??null},
      stats:{...view.getStats(),averageFrameMs:frameTime.lastAverage,peakFrameMs:frameTime.lastPeak},
    }),
  };
}
