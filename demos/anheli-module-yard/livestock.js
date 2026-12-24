import {fishCatalog} from './fishing.js';
import {cityHomeWearMilliseconds,cropFertilizer,crops,cropWork,fishBasketCapacity,fishMarket,landMarket,livestockTypes,marketSnacks,processedGoods} from './economy-config.js';
import {gameDayMilliseconds} from './yard-clock.js';
import {listYardEstate,purchaseYardEstate,residentIds} from './yard-estate-market.js';
import {paddockCapacity,plotPurpose,plotResaleValue,plotSizes,plotWidth,plotsOverlap,quoteYardFence,quoteYardLand} from './yard-land.js';
import {houseChoices} from './houses.js';
import {homeSiteById,houseFitsSite} from './yard-home-sites.js';
export {crops,livestockTypes,marketSnacks,processedGoods};

export const loanHorse = Object.freeze({id:'loan-horse', species:'horse', x:14.55, z:8.9});
export const livestockLimit=9;
export const plotSize=landMarket.legacySize;
export const plotPrice=landMarket.legacyPrice;
export const plotResale=landMarket.legacyResale;
export const homePrices=Object.freeze({
  lumber_cabin:0, simple_shed:0, dai_stilt:650, brick_dai:900, myanmar_villa:1250,
  merchant:1500, official:2400, landlord:2800, grand_estate:4500,
  bamboo_court:520, river_house:760, tea_house:980, garden_villa:1800,
});
export const survivalHomePrices=Object.freeze({...homePrices,lumber_cabin:420,simple_shed:180});
export const homesteadPrice=300;
export const homeBuildSeconds=Object.freeze({
  simple_shed:9, lumber_cabin:18, dai_stilt:25, brick_dai:31, myanmar_villa:43,
  merchant:52, official:68, landlord:80, grand_estate:110,
  bamboo_court:22, river_house:30, tea_house:38, garden_villa:60,
});
const homeWearMilliseconds=3*gameDayMilliseconds;
const minimumCondition=50;
const homeRepairRate=.008;
const homeResaleRate=.68;
const usedHomeAskingRate=.81;
const known=id=>Object.hasOwn(livestockTypes,id);
const knownCrop=id=>Object.hasOwn(crops,id);
const knownFish=id=>Object.hasOwn(fishCatalog,id);
const fishMarketOrder=Object.keys(fishCatalog).sort((first,second)=>fishCatalog[second].value-fishCatalog[first].value);
const knownHome=id=>Object.hasOwn(homePrices,id);
const homeChoicesById=new Map(houseChoices.map(house=>[house.id,house]));
const counter=number=>Number.isSafeInteger(number)&&number>=0;
const stapleCrops=['rice','corn'];
const cheapestSeedPrice=Math.min(...Object.values(crops).map(crop=>crop.price));
const emptyField={crop:null,plantedAt:null,wateredAt:null,fertilized:false};
const paddockSlots=[
  [13.30,3.1],[13.30,4.75],[13.30,6.13],[14.62,4.75],[14.62,6.13],
  [15.93,4.75],[15.93,6.35],[17.05,4.86],[17.05,6.22],
];

export function livestockPosition(animal,time,plots=[]) {
  const paddock=animal.paddockId===undefined?null:plots.find(plot=>plot.id===animal.paddockId);
  const capacity=paddockCapacity(paddock);
  let [x,z]=paddockSlots[animal.slot];
  if(capacity){
    const size=plotWidth(paddock);
    const columns=capacity===6?3:Math.min(2,capacity);
    const rows=Math.ceil(capacity/columns);
    x=paddock.x+size*((animal.slot%columns+1)/(columns+1)-.5);
    z=paddock.z+size*((Math.floor(animal.slot/columns)+1)/(rows+1)-.5);
  }
  const phase=time*.46+animal.slot*2.39;
  return {x:x+Math.sin(phase)*.22,z:z+Math.cos(phase)*.25,heading:Math.atan2(.22*Math.cos(phase),-.25*Math.sin(phase))};
}

export function stableBlocks(x,z) {
  return (z>1.8&&z<2.20&&x>12.25&&x<17.9) ||
    (z>1.8&&z<8.30&&(Math.abs(x-12.45)<.21||Math.abs(x-17.7)<.21)) ||
    (Math.abs(z-8.10)<.21&&((x>12.24&&x<13.65)||(x>15.35&&x<17.91))) ||
    (x>14.04&&x<17.24&&z>2.12&&z<4);
}

export function cropStage(plot,now=Date.now()) {
  if(!plot||!knownCrop(plot.crop))return 'empty';
  if(plot.wateredAt===null)return 'dry';
  const growthTimeMultiplier=plot.fertilized===true?cropFertilizer.growthTimeMultiplier:1;
  return now-plot.wateredAt>=crops[plot.crop].seconds*1000*growthTimeMultiplier?'ready':'growing';
}

export function cropYieldForPlot(plot,crop=crops[plot?.crop]) {
  if(!crop)return 0;
  const areaRatio=(plotWidth(plot)/plotSize)**2;
  const minimumYield=Math.floor(crop.price/crop.value)+1;
  return Math.max(minimumYield,Math.round(crop.yield*areaRatio));
}

const animalSlotKey=animal=>`${animal.paddockId??'public'}:${animal.slot}`;

function validPlotTerms(plot,cityMarket){
  if(plot.size===undefined&&plot.purpose===undefined&&plot.price===undefined&&plot.resale===undefined)return true;
  return cityMarket&&plotSizes.includes(plot.size)&&(plot.purpose==='field'||plot.purpose==='paddock'||plot.purpose==='homestead'||plot.purpose==='parcel')&&
    counter(plot.price)&&plot.price>0&&counter(plot.resale)&&plot.resale<plot.price;
}

const defaultPlayerName='安和里村民';
const invisibleNameCharacters=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/;

function normalizePlayerName(value){
  if(typeof value!=='string')return '';
  const name=value.trim();
  return name&&[...name].length<=12&&!invisibleNameCharacters.test(name)?name:'';
}

export function createLivestock(storage,{survival=false,cityMarket=false,clock=Date.now}={}) {
  const legacyKey=survival?'anheli-independent-yard-survival-v1':'anheli-independent-yard-livestock-v1';
  const saveKey=cityMarket?legacyKey+'-city-v1':legacyKey;
  const prices=survival?survivalHomePrices:homePrices;
  const openedAt=clock();
  const stockedSpecies=Object.keys(livestockTypes).filter(id=>livestockTypes[id].product);
  const cropIds=Object.keys(crops);
  const fishIds=Object.keys(fishCatalog);
  const processedIds=Object.keys(processedGoods);
  const inventory=(keys,source)=>Object.fromEntries(keys.map(id=>[id,counter(source?.[id])?source[id]:0]));
  function resolveSite(siteId,profile=state){
    if(siteId==='custom'&&profile?.customHomeSite)
      return {id:'custom',name:'自选宅地',x:profile.customHomeSite.x,z:profile.customHomeSite.z,
        width:9,depth:9,price:profile.customHomeSite.price??300,
        front:{x:profile.customHomeSite.x,z:profile.customHomeSite.z+6}};
    return homeSiteById(siteId);
  }
  function initialProfile(openYard){
    const defaultHomes=openYard?Object.keys(homePrices).filter(id=>homePrices[id]===0):[];
    return {
    coins:survival?10000:1000, nextId:1, animals:[], nextPlotId:1, plots:[],
    crops:inventory(cropIds), fish:inventory(fishIds), discoveredFish:[],
    seeds:inventory(cropIds), feed:inventory(stockedSpecies), goods:inventory(stockedSpecies),
    processed:inventory(processedIds), orderDoneDay:-1,
    customHomeSite:null, workerUntil:0, job:null, notice:'',
    treasury:0, amenities:{road:0,beauty:0,security:0,hospital:0}, project:null,
    education:0, studying:null,
    fishSales:null,
    homeId:openYard?'lumber_cabin':null, ownedHomes:defaultHomes, energy:100,
    homesteadOwned:openYard, homeSiteId:'yard', homeSitePrice:openYard?homesteadPrice:0,
    homeRecords:Object.fromEntries(defaultHomes.map(id=>[id,{maintainedAt:openedAt}])),
    construction:null, usedHomes:{}, playerName:defaultPlayerName, marketHelpClaimed:false,
    };
  }
  let temporary=!storage;
  function restoreProfile(saved,initial,{strict=false}={}){
      const ids=new Set(),slots=new Set();
      const plotIds=new Set();
      const validPlots=counter(saved?.nextPlotId)&&saved.nextPlotId>0&&Array.isArray(saved.plots)&&
        saved.plots.every(plot=>{
          if(!plot||!counter(plot.id)||plot.id===0||plot.id>=saved.nextPlotId||plotIds.has(plot.id)||
            !Number.isFinite(plot.x)||!Number.isFinite(plot.z)||!validPlotTerms(plot,cityMarket))return false;
          const validPlant=plot.crop===null
            ? plot.plantedAt===null&&plot.wateredAt===null
            : plotPurpose(plot)==='field'&&knownCrop(plot.crop)&&counter(plot.plantedAt)&&
              (plot.wateredAt===null||counter(plot.wateredAt)&&plot.wateredAt>=plot.plantedAt);
          plotIds.add(plot.id);
          return validPlant;
        });
      if(strict&&!validPlots)return null;
      const plots=validPlots?saved.plots.map(plot=>({...plot,
        fertilized:plot.crop!==null&&plot.wateredAt!==null&&plot.fertilized===true,
      })):initial.plots;
      const paddocks=new Map(plots.filter(plot=>plotPurpose(plot)==='paddock').map(plot=>[plot.id,plot]));
      if(counter(saved?.coins)&&counter(saved.nextId)&&saved.nextId>0&&Array.isArray(saved.animals)&&
        saved.animals.every(animal=>{
          if(!animal||!counter(animal.id)||animal.id>=saved.nextId||ids.has(animal.id)||
            !known(animal.species)||!counter(animal.fedAt))return false;
          const key=animalSlotKey(animal);
          const capacity=animal.paddockId===undefined?livestockLimit:paddockCapacity(paddocks.get(animal.paddockId));
          if(!Number.isInteger(animal.slot)||animal.slot<0||animal.slot>=capacity||slots.has(key))return false;
          ids.add(animal.id);
          slots.add(key);
          return true;
        })){
        const ownedHomes=new Set(initial.ownedHomes);
        if(Array.isArray(saved.ownedHomes))saved.ownedHomes.filter(knownHome).forEach(id=>ownedHomes.add(id));
        const homeRecords=Object.fromEntries([...ownedHomes].map(id=>{
          const maintainedAt=saved.homeRecords?.[id]?.maintainedAt;
          return [id,{maintainedAt:counter(maintainedAt)?maintainedAt:openedAt}];
        }));
        const project=saved.construction;
        const validProject=project&&knownHome(project.id)&&(cityMarket||!ownedHomes.has(project.id))&&
          counter(project.startedAt)&&counter(project.readyAt)&&
          project.readyAt-project.startedAt===homeBuildSeconds[project.id]*1000;
        const usedHomes=Object.fromEntries(Object.entries(saved.usedHomes??{}).filter(([id,record])=>
          knownHome(id)&&prices[id]>0&&counter(record?.maintainedAt)).map(([id,record])=>
          [id,{maintainedAt:record.maintainedAt}]));
        const homesteadOwned=initial.homesteadOwned||saved.homesteadOwned===true||ownedHomes.size>0||Boolean(validProject);
        const homeSite=saved.homeSiteId==='custom'&&saved.customHomeSite?{id:'custom',name:'自选宅地',x:saved.customHomeSite.x,z:saved.customHomeSite.z,price:saved.customHomeSite.price??300}:homeSiteById(saved.homeSiteId??'yard');
        if(strict&&homesteadOwned&&!homeSite)return null;
        const homeSiteId=homesteadOwned?homeSite?.id??'yard':'yard';
        const homeSitePrice=homesteadOwned
          ?counter(saved.homeSitePrice)&&saved.homeSitePrice>0?saved.homeSitePrice:homeSite?.price??homesteadPrice
          :0;
        const fish=inventory(fishIds,saved.fish);
        const discoveries=new Set(Array.isArray(saved.discoveredFish)?saved.discoveredFish:[]);
        const discoveredFish=fishIds.filter(id=>fish[id]>0||discoveries.has(id));
        return {
          ...initial, coins:saved.coins, nextId:saved.nextId, animals:saved.animals,
          nextPlotId:validPlots?saved.nextPlotId:initial.nextPlotId,
          plots,
          crops:inventory(cropIds,saved.crops), fish,discoveredFish,
          seeds:inventory(cropIds,saved.seeds), feed:inventory(stockedSpecies,saved.feed), goods:inventory(stockedSpecies,saved.goods),
          processed:inventory(processedIds,saved.processed),
          orderDoneDay:counter(saved.orderDoneDay)?saved.orderDoneDay:-1,
          customHomeSite:saved.customHomeSite&&Number.isFinite(saved.customHomeSite.x)&&Number.isFinite(saved.customHomeSite.z)
            ?{x:saved.customHomeSite.x,z:saved.customHomeSite.z,price:counter(saved.customHomeSite.price)?saved.customHomeSite.price:300}:null,
          workerUntil:counter(saved.workerUntil)?saved.workerUntil:0,
          job:saved.job&&typeof saved.job.id==='string'&&counter(saved.job.endsAt)&&counter(saved.job.wage)?saved.job:null,
          notice:typeof saved.notice==='string'?saved.notice:'',
          treasury:counter(saved.treasury)?saved.treasury:0,
          amenities:Object.fromEntries(['road','beauty','security','hospital'].map(id=>[id,counter(saved.amenities?.[id])?saved.amenities[id]:0])),
          project:saved.project&&typeof saved.project.id==='string'&&counter(saved.project.endsAt)?saved.project:null,
          education:counter(saved.education)?Math.min(4,saved.education):0,
          studying:saved.studying&&counter(saved.studying.level)&&counter(saved.studying.endsAt)?saved.studying:null,
          fishSales:counter(saved.fishSales?.day)&&counter(saved.fishSales?.fullPriceSold)
            ?{day:saved.fishSales.day,fullPriceSold:Math.min(fishMarket.fullPriceCount,saved.fishSales.fullPriceSold)}:null,
          homeId:ownedHomes.has(saved.homeId)?saved.homeId:initial.homeId,
          ownedHomes:[...ownedHomes], energy:counter(saved.energy)?Math.min(100,saved.energy):100,
          homesteadOwned,homeSiteId,homeSitePrice,
          homeRecords,usedHomes,playerName:normalizePlayerName(saved.playerName)||defaultPlayerName,
          marketHelpClaimed:saved.marketHelpClaimed===true,
          construction:validProject?{id:project.id,startedAt:project.startedAt,readyAt:project.readyAt}:null,
        };
      }
      return strict?null:initial;
  }
  const first=initialProfile(!survival);
  const second=initialProfile(false);
  let state=first;
  let savedVersion=null,blockedSave=false,city=null;
  function restoreCity(saved){
    if(!residentIds.includes(saved?.residentId)||!Array.isArray(saved.receipts)||
      !counter(saved.nextListingId)||!saved.nextListingId||!counter(saved.nextId)||!saved.nextId||
      !counter(saved.nextPlotId)||!saved.nextPlotId||!saved.residents)return null;
    const residents=Object.fromEntries(residentIds.map(id=>[id,restoreProfile(saved.residents[id],second,{strict:true})]));
    if(residentIds.some(id=>!residents[id]))return null;
    let listing=saved.listing;
    if(listing&&(!residentIds.includes(listing.sellerId)||!knownHome(listing.homeId)||!counter(listing.price)||
      !listing.price||!counter(listing.listedAt)||!Array.isArray(listing.ownedHomes)||
      !Array.isArray(listing.animals)||!Array.isArray(listing.plots)||!listing.homeRecords||
      listing.id!=='estate-'+(saved.nextListingId-1)))return null;
    if(listing){
      const assets=restoreProfile({...listing,coins:0,nextId:saved.nextId,nextPlotId:saved.nextPlotId},second,{strict:true});
      if(!assets||assets.homeId!==listing.homeId||assets.animals.length!==listing.animals.length||
        assets.plots.length!==listing.plots.length)return null;
      const {homeId,homeSiteId,homeSitePrice,homeRecords,ownedHomes,plots,animals}=assets;
      const {id,sellerId,price,listedAt}=listing;
      listing={id,sellerId,price,listedAt,homeId,homeSiteId,homeSitePrice,homeRecords,ownedHomes,plots,animals};
    }
    const siteClaims=Object.values(residents).filter(profile=>profile.homesteadOwned).map(profile=>profile.homeSiteId);
    if(listing)siteClaims.push(listing.homeSiteId);
    if(new Set(siteClaims).size!==siteClaims.length)return null;
    const assetSets=[...Object.values(residents),...(listing?[listing]:[])];
    const animals=assetSets.flatMap(profile=>profile.animals);
    const plots=assetSets.flatMap(profile=>profile.plots);
    if(animals.some(animal=>animal.id>=saved.nextId)||
      new Set(animals.map(animal=>animal.id)).size!==animals.length||
      new Set(animals.map(animalSlotKey)).size!==animals.length||
      plots.some(plot=>plot.id>=saved.nextPlotId)||
      new Set(plots.map(plot=>plot.id)).size!==plots.length||
      plots.some((plot,index)=>plots.slice(index+1).some(other=>plotsOverlap(plot,other))))return null;
    const receipts=saved.receipts;
    if(receipts.some((receipt,index)=>!residentIds.includes(receipt?.buyerId)||
      !residentIds.includes(receipt.sellerId)||receipt.sellerId===receipt.buyerId||
      !counter(receipt.amount)||!receipt.amount||!counter(receipt.settledAt)||
      receipt.listingId!=='estate-'+(index+1))||
      receipts.length!==saved.nextListingId-(listing?2:1)||
      !counter(receipts.reduce((sum,receipt)=>sum+receipt.amount,0)))return null;
    return {...saved,residents,receipts,listing:listing??null};
  }
  try {
    savedVersion=storage?.getItem(saveKey)??null;
    if(cityMarket){
      city=savedVersion?restoreCity(JSON.parse(savedVersion)):null;
      blockedSave=Boolean(savedVersion&&!city);
      if(!city){
        const previous=storage?.getItem(legacyKey);
        state=restoreProfile(previous?JSON.parse(previous):null,first);
        city={
          residentId:'resident',residents:{resident:state,buyer:second},listing:null,receipts:[],
          nextListingId:1,nextId:state.nextId,nextPlotId:state.nextPlotId,
        };
      }
      state=city.residents[city.residentId];
    }else if(savedVersion){
      state=restoreProfile(JSON.parse(savedVersion),first);
    }
  } catch {
    temporary=true;
    blockedSave=Boolean(savedVersion);
    if(cityMarket&&!city)city={residentId:'resident',residents:{resident:state,buyer:second},
      listing:null,receipts:[],nextListingId:1,nextId:state.nextId,nextPlotId:state.nextPlotId};
  }

  function commitCity(next,message){
    if(blockedSave)return '暂时无法写入城镇存档。';
    try{
      if(storage){
        if((storage.getItem(saveKey)??null)!==savedVersion)return '城镇存档已更新，请重新进入后再交易。';
        const version=JSON.stringify(next);
        storage.setItem(saveKey,version);
        savedVersion=version;
      }
    }catch{
      temporary=true;
      return '暂时无法保存城镇交易，请重试。';
    }
    city=next;
    state=city.residents[city.residentId];
    return message;
  }

  function commit(next,message) {
    if(city)return commitCity({...city,nextId:Math.max(city.nextId,next.nextId),
      nextPlotId:Math.max(city.nextPlotId,next.nextPlotId),residents:{...city.residents,[city.residentId]:next}},message);
    state=next;
    try {
      if(!storage)temporary=true;
      else storage.setItem(saveKey,JSON.stringify(next));
    } catch {
      temporary=true;
    }
    return message;
  }

  function renamePlayer(value) {
    const playerName=normalizePlayerName(value);
    if(!playerName)return '请输入 1 到 12 个可见字符作为名字。';
    if(playerName===state.playerName)return '当前名字是'+playerName+'。';
    return commit({...state,playerName},'名字已改为'+playerName+'。');
  }

  function homeSignName(){
    const owner=state.homeId?state:inactiveProfile();
    return owner?.homeId?owner.playerName+'家':'';
  }

  function completedProfile(profile,now) {
    const project=profile.construction;
    if(!project||!counter(now)||now<project.readyAt)return null;
    const {id,readyAt}=project;
    const oldHome=city?profile.homeId:null;
    const ownedHomes=[...new Set([...profile.ownedHomes.filter(home=>home!==oldHome),id])];
    const homeRecords={...profile.homeRecords,[id]:{maintainedAt:readyAt}};
    if(oldHome)delete homeRecords[oldHome];
    return {...profile,homeId:id,ownedHomes,homeRecords,construction:null};
  }

  // --- 打理与打工: automation needs a hired hand; villagers can work ----
  const workerWage=60;
  // System treasury: land money pools here and funds city amenities.
  // Building them employs villagers, which consumes the pooled economy.
  const amenityCatalog=[
    {id:'road',name:'建路',cost:600,seconds:90,work:'修路铺石'},
    {id:'beauty',name:'美化',cost:800,seconds:90,work:'种花植树'},
    {id:'security',name:'安保',cost:1000,seconds:120,work:'巡护值守'},
    {id:'hospital',name:'医院',cost:2000,seconds:180,work:'医馆帮工'},
  ];
  function nextProject(profile){
    const options=amenityCatalog.map(item=>({...item,
      level:profile.amenities[item.id],price:item.cost*(profile.amenities[item.id]+1)}))
      .sort((a,b)=>a.level-b.level||a.price-b.price);
    return options.find(item=>profile.treasury>=item.price)??null;
  }
  function treasuryStatus(){
    const next=amenityCatalog.map(item=>({...item,
      level:state.amenities[item.id],price:item.cost*(state.amenities[item.id]+1)}))
      .sort((a,b)=>a.level-b.level||a.price-b.price)[0];
    return {treasury:state.treasury,amenities:{...state.amenities},
      project:state.project,next:{id:next.id,name:next.name,price:next.price}};
  }
  // Education ladder: studying costs coins and time; higher levels earn more.
  const educationLevels=[
    {level:0,name:'未入学',wageRate:1},
    {level:1,name:'小学',cost:200,seconds:60,wageRate:1.2},
    {level:2,name:'初中',cost:500,seconds:90,wageRate:1.5},
    {level:3,name:'高中',cost:1000,seconds:120,wageRate:1.9},
    {level:4,name:'大学',cost:2500,seconds:180,wageRate:2.5},
  ];
  function educationStatus(){
    const current=educationLevels[state.education];
    const next=educationLevels[state.education+1]??null;
    return {level:state.education,name:current.name,wageRate:current.wageRate,
      studying:state.studying,next:next&&{name:next.name,cost:next.cost,seconds:next.seconds,wageRate:next.wageRate}};
  }
  function enroll(now=clock()){
    if(state.studying)return '正在读'+educationLevels[state.studying.level].name+'，先读完这一级。';
    const next=educationLevels[state.education+1];
    if(!next)return '已经大学毕业了，是坝子里最有学问的人。';
    if(state.coins<next.cost)return '读'+next.name+'需要学费 '+next.cost+' 安币，先攒一攒。';
    if(state.energy<20)return '体力太低，先回家休息再来报名。';
    return commit({...state,coins:state.coins-next.cost,energy:state.energy-20,
      treasury:state.treasury+Math.floor(next.cost/2),
      studying:{level:next.level,startedAt:now,endsAt:now+next.seconds*1000}},
      '已报名'+next.name+'，学费 '+next.cost+' 安币（一半进系统总账办教育），约 '+next.seconds+' 秒后毕业。毕业后打工工钱按 '+next.wageRate+' 倍算。');
  }
  const jobCatalog=[
    {id:'estate-farm',household:'望林大宅',work:'打理田地',wage:55,seconds:60},
    {id:'estate-herd',household:'丰谷庄',work:'照料牲畜',wage:50,seconds:60},
    {id:'estate-garden',household:'清和府',work:'看护花园',wage:45,seconds:50},
    {id:'shop-help',household:'街边铺宅',work:'铺面帮工',wage:48,seconds:50,requires:2},
    {id:'tea-help',household:'茶山木楼',work:'采茶晒茶',wage:52,seconds:60,requires:1},
    {id:'river-help',household:'江边渔家',work:'晒网理鱼',wage:46,seconds:50},
  ];
  function jobListings(now=clock()){
    const day=Math.floor(now/gameDayMilliseconds);
    const wageRate=educationLevels[state.education].wageRate;
    const listings=jobCatalog.map((job,index)=>({
      ...job,
      wage:Math.round(job.wage*wageRate),
      demand:(day+index)%3===0?0:1+((day+index)%2),
      active:state.job?.id===job.id,
    }));
    if(state.project){
      const item=amenityCatalog.find(entry=>entry.id===state.project.id);
      listings.unshift({id:'project-'+item.id,household:'系统总账·'+item.name+'工程',
        work:item.work,wage:Math.round(60*wageRate),seconds:60,demand:2,active:state.job?.id==='project-'+item.id,project:true,
        requires:item.id==='hospital'?3:item.id==='security'?2:0});
    }
    return listings;
  }
  function applyJob(id,now=clock()){
    if(state.job)return '你正在'+(jobCatalog.find(job=>job.id===state.job.id)?.household??'大户')+'打工，先做完这一班。';
    const listing=jobListings(now).find(job=>job.id===id);
    if(!listing)return '先选一户人家应聘。';
    if(!listing.demand)return listing.household+'现在不缺人手，过些时候再来问问。';
    if(listing.requires&&state.education<listing.requires)
      return listing.household+'的活需要'+educationLevels[listing.requires].name+'学历，你现在是'+educationLevels[state.education].name+'，先去读书吧。';
    if(state.energy<10)return '体力太低了，先回家休息或吃点东西再来应聘。';
    if(listing.project&&state.treasury<listing.wage)
      return '系统总账里钱不够发工钱了。';
    return commit({...state,energy:state.energy-10,
      treasury:listing.project?state.treasury-listing.wage:state.treasury,
      job:{id,startedAt:now,endsAt:now+listing.seconds*1000,wage:listing.wage}},
      '应聘成功：在'+listing.household+listing.work+'，约 '+listing.seconds+' 秒后结工钱 '+listing.wage+' 安币。期间可以挂机，也可以四处逛逛。');
  }
  function hireWorker(now=clock()){
    if(state.workerUntil>now)return '已经聘了帮工打理，工期还没结束。';
    if(state.coins<workerWage)return '聘帮工一天需要 '+workerWage+' 安币。';
    return commit({...state,coins:state.coins-workerWage,workerUntil:now+gameDayMilliseconds},
      '已聘帮工打理一天（'+workerWage+' 安币）：成熟的作物会自动收获，牲畜产物会自动收取并续喂。');
  }
  function restHome(){
    if(!state.homeId)return '先建一间自己的房子，回家就能恢复体力。';
    if(state.energy>=100)return '体力已经满了。';
    return commit({...state,energy:100},'回到家歇了一会儿，体力恢复满了。');
  }
  function autoManage(profile,now){
    if(!(profile.workerUntil>now))return null;
    let changed=false;
    const notices=[];
    const cropsNext={...profile.crops};
    const plots=profile.plots.map(plot=>{
      if(plotPurpose(plot)==='field'&&cropStage(plot,now)==='ready'){
        cropsNext[plot.crop]+=cropYieldForPlot(plot);
        changed=true;
        notices.push(crops[plot.crop].product);
        return {...plot,...emptyField};
      }
      return plot;
    });
    const goodsNext={...profile.goods};
    const feedNext={...profile.feed};
    const animals=profile.animals.map(animal=>{
      const type=livestockTypes[animal.species];
      if(type?.product&&animal.fedAt&&now-animal.fedAt>=type.seconds*1000){
        goodsNext[animal.species]+=1;
        changed=true;
        notices.push(type.product);
        if(feedNext[animal.species]>0){feedNext[animal.species]-=1;return {...animal,fedAt:now};}
        return {...animal,fedAt:0};
      }
      return animal;
    });
    if(!changed)return null;
    return {...profile,plots,crops:cropsNext,goods:goodsNext,feed:feedNext,animals,
      notice:'帮工已打理：收了'+[...new Set(notices)].join('、')+'，放进了背篓。'};
  }
  function takeNotice(){
    const notice=state.notice;
    if(notice)commit({...state,notice:''});
    return notice;
  }

  function settle(now=clock()) {
    let profile=state;
    if(profile.job&&now>=profile.job.endsAt){
      const listing=jobCatalog.find(job=>job.id===profile.job.id);
      profile={...profile,coins:profile.coins+profile.job.wage,job:null,
        notice:'在'+(listing?.household??'大户')+'打工结工钱，收到 '+profile.job.wage+' 安币。'};
      commit(profile);
    }
    const managed=autoManage(state,now);
    if(managed)commit(managed);
    if(state.studying&&now>=state.studying.endsAt){
      const level=state.studying.level;
      commit({...state,education:level,studying:null,
        notice:'恭喜'+educationLevels[level].name+'毕业！打工工钱现在按 '+educationLevels[level].wageRate+' 倍算，能接的活也更多了。'});
    }
    if(state.project&&now>=state.project.endsAt){
      const item=amenityCatalog.find(entry=>entry.id===state.project.id);
      commit({...state,project:null,
        amenities:{...state.amenities,[item.id]:state.amenities[item.id]+1},
        notice:'系统总账出资的'+item.name+'工程完工了，村民们都来帮忙出的力。'});
    }
    if(!state.project){
      const next=nextProject(state);
      if(next)commit({...state,treasury:state.treasury-next.price,
        project:{id:next.id,startedAt:now,endsAt:now+next.seconds*1000},
        notice:'系统总账攒够了，'+next.name+'工程开工（出资 '+next.price+' 安币），需要村民来做工，去集市应聘吧。'});
    }
    const finished=completedProfile(state,now);
    if(!city){
      if(finished)commit(finished);
      return finished?.homeId??null;
    }
    const otherId=inactiveResidentId();
    const finishedOther=completedProfile(city.residents[otherId],now);
    if(finished||finishedOther){
      const residents={
        ...city.residents,
        [city.residentId]:finished??state,
        [otherId]:finishedOther??city.residents[otherId],
      };
      commitCity({...city,residents});
    }
    return finished&&!state.construction?finished.homeId:null;
  }

  const emptyAssets=Object.freeze([]);
  const visibleAssets={animals:{},plots:{}};
  function inactiveResidentId(){
    return city.residentId==='resident'?'buyer':'resident';
  }
  function inactiveProfile(){
    return city?.residents[inactiveResidentId()];
  }
  function otherAssets(key){
    if(!city)return emptyAssets;
    const owned=inactiveProfile()[key];
    const listed=city.listing?.[key]??emptyAssets;
    const cache=visibleAssets[key];
    if(owned!==cache.owned||listed!==cache.listed){
      cache.owned=owned;
      cache.listed=listed;
      cache.copy=Object.freeze([...owned,...listed].map(item=>Object.freeze({...item})));
    }
    return cache.copy;
  }
  function otherAnimals(){
    return otherAssets('animals');
  }
  function otherPlots(){
    return otherAssets('plots');
  }
  function paddockSlotsAvailable(paddockId){
    if(paddockId===null)return publicSlotsAvailable();
    const plot=state.plots.find(plot=>plot.id===paddockId);
    return Math.max(0,paddockCapacity(plot)-state.animals.filter(animal=>animal.paddockId===paddockId).length);
  }
  function publicSlotsAvailable(){
    return livestockLimit-[...state.animals,...otherAnimals()].filter(animal=>animal.paddockId===undefined).length;
  }
  function animalSlotsAvailable(){
    const capacity=state.plots.reduce((total,plot)=>total+paddockCapacity(plot),0);
    return publicSlotsAvailable()+capacity-state.animals.filter(animal=>animal.paddockId!==undefined).length;
  }
  function buy(species,paddockId) {
    if(!known(species))return '';
    const type=livestockTypes[species];
    const paddock=paddockId===undefined
      ? state.plots.find(plot=>paddockCapacity(plot)>0&&paddockSlotsAvailable(plot.id)>0)
      : state.plots.find(plot=>plot.id===paddockId&&paddockCapacity(plot)>0);
    if(paddockId!==undefined&&paddockId!==null&&!paddock)return '先选一处自有围栏。';
    if(paddock?paddockSlotsAvailable(paddock.id)<=0:publicSlotsAvailable()<=0)return '围栏里的位置都已占用。';
    if(state.coins<type.price)return '安币还不够。';
    const slots=new Set([...state.animals,...otherAnimals()].filter(animal=>animal.paddockId===paddock?.id).map(animal=>animal.slot));
    let slot=0;
    while(slots.has(slot))slot++;
    const id=city?.nextId??state.nextId;
    if(!counter(id+1))return '暂时不能购买牲畜。';
    const animal={id,slot,species,fedAt:0,...(paddock?{paddockId:paddock.id}:{})};
    return commit({...state,coins:state.coins-type.price,nextId:id+1,
      animals:[...state.animals,animal]},type.name+(paddock?'已送到你的围栏。':'已来到右侧围栏。'));
  }

  function animalsOfSpecies(species,paddockId){
    return state.animals.filter(animal=>animal.species===species&&
      (paddockId===undefined||(animal.paddockId??null)===paddockId));
  }

  function sell(species,mountedId,paddockId) {
    if(!known(species))return '';
    const type=livestockTypes[species];
    const mine=animalsOfSpecies(species,paddockId);
    const animal=mine.find(record=>record.id!==mountedId);
    if(!animal)return mine.length
      ? '先下马，再卖出正在骑的马。' : '围场里还没有这种动物。';
    return commit({...state,coins:state.coins+type.resale,animals:state.animals.filter(record=>record!==animal)},
      '卖出'+type.name+'，收到 '+type.resale+' 安币。');
  }

  function care(species,now=Date.now(),paddockId) {
    if(!known(species))return '';
    const type=livestockTypes[species];
    const mine=animalsOfSpecies(species,paddockId);
    if(!mine.length)return '先领养一只动物。';
    if(!type.product)return '马已经吃过草，可以带它去散步。';
    const ready=mine.filter(animal=>animal.fedAt&&now-animal.fedAt>=type.seconds*1000);
    if(ready.length){
      const animals=state.animals.map(animal=>ready.includes(animal)?{...animal,fedAt:0}:animal);
      if(city){
        const goods={...state.goods,[species]:state.goods[species]+ready.length};
        return commit({...state,animals,goods},'已收取 '+ready.length+' 份'+type.product+'，可以带去集市卖出。');
      }
      const payout=ready.length*type.value;
      return commit({...state,coins:state.coins+payout,animals},
        '卖出'+ready.length+'份'+type.product+'，收到 '+payout+' 安币。');
    }
    const hungry=mine.filter(animal=>animal.fedAt===0);
    if(!hungry.length)return type.product+'还在准备，稍等一会儿。';
    if(state.energy<2)return '有点累了，先吃点东西。';
    const feedAvailable=city?state.feed[species]:Math.floor(state.coins/type.feedPrice);
    const portions=Math.min(hungry.length,Math.floor(state.energy/2),feedAvailable);
    if(!portions)return city?'先在集市买'+type.name+'的饲料。':'每只动物的饲料需要 '+type.feedPrice+' 安币。';
    const fed=new Set(hungry.slice(0,portions).map(animal=>animal.id));
    const feedCost=portions*type.feedPrice;
    const animals=state.animals.map(animal=>fed.has(animal.id)?{...animal,fedAt:now}:animal);
    const operation=city?{feed:{...state.feed,[species]:state.feed[species]-portions}}:{coins:state.coins-feedCost};
    const cost=city?'用了 '+portions+' 份饲料':'饲料花费 '+feedCost+' 安币';
    return commit({...state,...operation,energy:state.energy-portions*2,animals},
      '已喂 '+portions+' 只，'+cost+'，约 '+type.seconds+' 秒后可收'+type.product+'。');
  }

  function buySupply(inventoryName,id,name,unitPrice,quantity){
    if(!city||!unitPrice)return '集市目前没有这种货物。';
    if(!Number.isInteger(quantity)||quantity<1||quantity>12)return '每次可购买 1 至 12 份。';
    const price=unitPrice*quantity;
    const amount=quantity===1?'一份':quantity+' 份';
    if(state.coins<price)return '购买'+(quantity===1?'':amount)+name+'需要 '+price+' 安币。';
    const stock=state[inventoryName][id]+quantity;
    if(!counter(stock))return '背篓里已经有足够的'+name+'。';
    const items={...state[inventoryName],[id]:stock};
    return commit({...state,[inventoryName]:items,coins:state.coins-price},'买入'+amount+name+'，花费 '+price+' 安币。');
  }
  function buySeed(id,quantity=1){
    const crop=knownCrop(id)?crops[id]:null;
    return buySupply('seeds',id,(crop?.name??'')+'种子',crop?.price,quantity);
  }
  function buyFeed(species,quantity=1){
    const type=known(species)?livestockTypes[species]:null;
    return buySupply('feed',species,(type?.name??'')+'的饲料',type?.feedPrice,quantity);
  }
  function sellGoods(){
    const value=stockedSpecies.reduce((sum,id)=>sum+state.goods[id]*livestockTypes[id].value,0);
    if(!value)return '背篓里还没有可以出售的畜产。';
    if(!counter(state.coins+value))return '暂时无法结算畜产。';
    return commit({...state,coins:state.coins+value,goods:inventory(stockedSpecies)},'卖出畜产，收到 '+value+' 安币。');
  }

  function landQuote(point,validate) {
    const {x,z,size=plotSize,purpose='field'}=point??{};
    const parcel={x,z,size,purpose};
    if(!Number.isFinite(x)||!Number.isFinite(z))return {...parcel,reason:'先在地面上选一块空地。'};
    if(!plotSizes.includes(size)||(purpose!=='field'&&purpose!=='paddock'&&purpose!=='homestead'&&purpose!=='parcel')||(!city&&(size!==plotSize||purpose!=='field')))
      return {...parcel,reason:'请选择有效的地块尺寸和用途。'};
    // Existing yard callers used an unqualified 3×3 parcel with a fixed price.
    const terms=city&&(point.size!==undefined||point.purpose!==undefined)
      ? quoteYardLand(parcel)
      : {price:plotPrice,landPrice:plotPrice,basePrice:plotPrice,avenueSurcharge:0,marketSurcharge:0,
        fenceCost:0,resale:plotResale,capacity:0};
    if(purpose==='homestead'&&size<4)return {...parcel,...terms,reason:'宅地至少要 4×4，房子才放得下。'};
    if(purpose==='homestead'&&state.homesteadOwned&&state.homeSiteId==='custom')
      return {...parcel,...terms,reason:'你已经有一块自选宅地了。'};
    const quote={...parcel,...terms,reason:''};
    if(otherPlots().some(owned=>plotsOverlap(quote,owned)))return {...quote,reason:'这块地与其他居民或集市托管的地块重叠，已有归属。'};
    if(state.plots.some(owned=>plotsOverlap(quote,owned)))return {...quote,reason:'这块地和已有地块重叠了。'};
    const validation=validate?.(quote);
    if(typeof validation==='string'&&validation)return {...quote,reason:validation};
    if(validation===false)return {...quote,reason:'这块地现在不能出售。'};
    return quote;
  }

  function buyPlot(point,validate) {
    const {x,z,size,purpose,price,resale,reason}=landQuote(point,validate);
    if(reason)return reason;
    if(state.coins<price)return '购买这块地需要 '+price+' 安币。';
    const id=city?.nextPlotId??state.nextPlotId;
    if(!counter(id+1))return '暂时不能登记新地块。';
    const plot={id,x,z,...emptyField};
    if(city&&(point.size!==undefined||point.purpose!==undefined))Object.assign(plot,{size,purpose,price,resale});
    const treasury=state.treasury+price;
    if(purpose==='homestead'){
      return commit({...state,coins:state.coins-price,treasury,nextPlotId:id+1,plots:[...state.plots,plot],
        homesteadOwned:true,homeSiteId:'custom',homeSitePrice:price,
        customHomeSite:{x,z,price}},
        '已买下这块宅地，花费 '+price+' 安币进了系统总账。现在可以在「安家」里选房型建房了。');
    }
    if(purpose==='parcel'){
      return commit({...state,coins:state.coins-price,treasury,nextPlotId:id+1,plots:[...state.plots,plot]},
        '已买下这块地（'+size+'×'+size+'），'+price+' 安币进了系统总账。点这块地，自己规划建房、种植还是养殖。');
    }
    return commit({...state,coins:state.coins-price,treasury,nextPlotId:id+1,plots:[...state.plots,plot]},
      (purpose==='paddock'?'已建好围栏':'已买下田地')+'，花费 '+price+' 安币进了系统总账。');
  }

  // After buying a parcel, the owner plans zones inside it for free:
  // a house plot, planting fields, or livestock paddocks.
  function planZone(parcelId,kind){
    const parcel=state.plots.find(plot=>plot.id===parcelId);
    if(!parcel||plotPurpose(parcel)!=='parcel')return '先点自己买下的那块地。';
    const zoneSize=kind==='house'?4:3;
    const purpose=kind==='house'?'homestead':kind==='paddock'?'paddock':'field';
    if(kind==='house'&&state.homesteadOwned&&state.homeSiteId==='custom')
      return '你已经规划过建房区了。';
    const half=plotWidth(parcel)/2,zoneHalf=zoneSize/2;
    let spot=null;
    for(let z=parcel.z-half+zoneHalf;z<=parcel.z+half-zoneHalf+.01&&!spot;z+=1)
      for(let x=parcel.x-half+zoneHalf;x<=parcel.x+half-zoneHalf+.01;x+=1){
        const candidate={x,z,size:zoneSize};
        if(!state.plots.some(plot=>plot!==parcel&&plotsOverlap(candidate,plot))){spot=candidate;break;}
      }
    if(!spot)return '这块地里已经规划满了，买一块更大的地吧。';
    const id=city?.nextPlotId??state.nextPlotId;
    if(!counter(id+1))return '暂时不能登记规划。';
    const zone={id,x:spot.x,z:spot.z,...emptyField,size:zoneSize,purpose,price:1,resale:0,parentId:parcel.id};
    const base={...state,nextPlotId:id+1,plots:[...state.plots,zone]};
    if(kind==='house')
      return commit({...base,homesteadOwned:true,homeSiteId:'custom',homeSitePrice:parcel.price??300,
        customHomeSite:{x:spot.x,z:spot.z,price:parcel.price??300}},
        '已规划建房区。去「安家」选房型，就在这块地上建房。');
    return commit(base,kind==='paddock'
      ?'已规划养殖区，篱笆围好了，可以领养牲畜。'
      :'已规划种植区，可以播种了。');
  }

  function updatePlot(plot,changes,updates,message) {
    const plots=state.plots.map(record=>record===plot?{...record,...changes}:record);
    return commit({...state,...updates,plots},message);
  }

  function updateFields(fields,change,updates,message) {
    const included=new Set(fields.map(plot=>plot.id));
    const plots=state.plots.map(plot=>included.has(plot.id)?{...plot,...change(plot)}:plot);
    return commit({...state,...updates,plots},message);
  }

  function fenceQuote(plotId) {
    const plot=state.plots.find(record=>record.id===plotId);
    if(!city||!plot)return {valid:false,reason:'先选择一块自有空田。'};
    if(plotPurpose(plot)==='paddock')return {valid:false,reason:'这里已经有篱笆了。'};
    if(plot.crop!==null)return {valid:false,reason:'这块田还有作物，收获后可以建篱笆。'};
    const terms=quoteYardFence(plot);
    if(!counter(terms.paid))return {valid:false,reason:'暂时不能结算地块。'};
    return {valid:true,reason:'',...terms};
  }

  function buildFence(plotId) {
    const quote=fenceQuote(plotId);
    if(!quote.valid)return quote.reason;
    if(state.coins<quote.price)return '建篱笆需要 '+quote.price+' 安币。';
    const plot=state.plots.find(record=>record.id===plotId);
    return updatePlot(plot,{size:quote.size,purpose:'paddock',price:quote.paid,resale:quote.resale},
      {coins:state.coins-quote.price},
      '已建好篱笆，花费 '+quote.price+' 安币，可养 '+quote.capacity+' 只动物。');
  }

  function sellPlot(plotId) {
    const plot=state.plots.find(record=>record.id===plotId);
    if(!plot)return '先选择一块自有地。';
    if(plot.crop!==null)return '只能退回空田。';
    const paddock=plotPurpose(plot)==='paddock';
    if(paddock&&state.animals.some(animal=>animal.paddockId===plot.id))return '围栏里还有动物，清空后才能卖出。';
    const resale=plotResaleValue(plot);
    if(!counter(state.coins+resale))return '暂时不能结算地块。';
    return commit({...state,coins:state.coins+resale,plots:state.plots.filter(record=>record.id!==plotId)},
      '已卖出'+(paddock?'围栏':'空田')+'，收到 '+resale+' 安币。');
  }

  function fieldWorkPlan(plotIds,cropId,now) {
    const byId=new Map(state.plots.map(plot=>[plot.id,plot]));
    const empty=[],dry=[],growing=[],ready=[];
    for(const id of new Set(Array.isArray(plotIds)?plotIds:[])){
      const plot=byId.get(id);
      if(!plot||plotPurpose(plot)!=='field')continue;
      const stage=cropStage(plot,now);
      if(stage==='empty')empty.push(plot);
      else if(stage==='dry')dry.push(plot);
      else if(stage==='growing')growing.push(plot);
      else if(stage==='ready')ready.push(plot);
    }
    const crop=knownCrop(cropId)?crops[cropId]:null;
    const seedAvailable=crop?(city?state.seeds[cropId]:Math.floor(state.coins/crop.price)):0;
    return {
      total:empty.length+dry.length+growing.length+ready.length,
      emptyCount:empty.length,dryCount:dry.length,growingCount:growing.length,readyCount:ready.length,
      sow:empty.slice(0,Math.min(seedAvailable,Math.floor(state.energy/cropWork.sowEnergy))),
      water:dry.slice(0,Math.floor(state.energy/cropWork.waterEnergy)),
      harvest:ready,
    };
  }

  function fieldWorkQuote(plotIds,cropId,now=clock()) {
    const plan=fieldWorkPlan(plotIds,cropId,now);
    const crop=knownCrop(cropId)?crops[cropId]:null;
    const seedCount=plan.sow.length;
    const seedCost=seedCount*(crop?.price??0);
    const saleValue=plan.sow.reduce((total,plot)=>total+cropYieldForPlot(plot,crop)*crop.value,0);
    const harvest={count:plan.harvest.length,quantity:0,saleValue:0};
    for(const plot of plan.harvest){
      const quantity=cropYieldForPlot(plot);
      harvest.quantity+=quantity;
      harvest.saleValue+=quantity*crops[plot.crop].value;
    }
    return {
      fields:{total:plan.total,empty:plan.emptyCount,dry:plan.dryCount,
        growing:plan.growingCount,ready:plan.readyCount},
      sow:{count:seedCount,eligible:plan.emptyCount,energy:seedCount*cropWork.sowEnergy,
        seedCount,seedCost,saleValue,netValue:saleValue-seedCost,plotIds:plan.sow.map(plot=>plot.id)},
      water:{count:plan.water.length,eligible:plan.dryCount,energy:plan.water.length*cropWork.waterEnergy,
        plotIds:plan.water.map(plot=>plot.id)},
      harvest:{...harvest,energy:0,plotIds:plan.harvest.map(plot=>plot.id)},
    };
  }

  function sowFields(plots,cropId,now,message) {
    if(!counter(now))return '暂时无法登记播种时间。';
    const count=plots.length;
    const cost=city?{seeds:{...state.seeds,[cropId]:state.seeds[cropId]-count}}
      :{coins:state.coins-crops[cropId].price*count};
    return updateFields(plots,()=>({crop:cropId,plantedAt:now,wateredAt:null,fertilized:false}),
      {...cost,energy:state.energy-count*cropWork.sowEnergy},message);
  }

  function plant(plotId,cropId,now=Date.now()) {
    const plot=state.plots.find(record=>record.id===plotId);
    if(!plot||plotPurpose(plot)!=='field')return '先选自己的一块田。';
    if(plot.crop!==null)return '这块田已经种了作物。';
    if(!knownCrop(cropId))return '先选一种作物。';
    const crop=crops[cropId];
    if(city&&!state.seeds[cropId])return '先在集市买'+crop.name+'种子。';
    if(!city&&state.coins<crop.price)return '种子需要 '+crop.price+' 安币。';
    if(state.energy<cropWork.sowEnergy)return '有点累了，先吃点东西。';
    return sowFields([plot],cropId,now,crop.name+'种下了，浇水后就会生长。');
  }

  function plantPlots(plotIds,cropId,now=clock()) {
    if(!knownCrop(cropId))return '先选一种作物。';
    const crop=crops[cropId];
    const plan=fieldWorkPlan(plotIds,cropId,now);
    if(!plan.emptyCount)return '附近没有空田可以播种。';
    if(state.energy<cropWork.sowEnergy)return '有点累了，先吃点东西。';
    if(!plan.sow.length)return city?'先在集市买'+crop.name+'种子。':'种子需要 '+crop.price+' 安币。';
    const remaining=plan.emptyCount-plan.sow.length;
    return sowFields(plan.sow,cropId,now,'已在 '+plan.sow.length+' 块田播种'+crop.name+'，浇水后就会生长。'
      +(remaining?'还有 '+remaining+' 块空田，等种子或体力补上再种。':''));
  }

  function irrigateFields(plots,now,message) {
    if(!counter(now))return '暂时无法登记浇水时间。';
    return updateFields(plots,plot=>({wateredAt:Math.max(now,plot.plantedAt)}),
      {energy:state.energy-plots.length*cropWork.waterEnergy},message);
  }

  function waterPlot(plotId,now=Date.now()) {
    const plot=state.plots.find(record=>record.id===plotId);
    const stage=cropStage(plot,now);
    if(stage==='empty')return '先在这块田播种。';
    if(stage==='ready')return '作物已经熟了，可以收获。';
    if(stage==='growing')return '已经浇过了，再等一会儿。';
    if(state.energy<cropWork.waterEnergy)return '有点累了，先吃点东西。';
    const crop=crops[plot.crop];
    return irrigateFields([plot],now,crop.name+'浇好水了，约 '+crop.seconds+' 秒后成熟。');
  }

  function waterPlots(plotIds,now=clock()) {
    const plan=fieldWorkPlan(plotIds,undefined,now);
    if(!plan.dryCount)return '附近没有待浇水的作物。';
    if(!plan.water.length)return '有点累了，先吃点东西。';
    const remaining=plan.dryCount-plan.water.length;
    return irrigateFields(plan.water,now,'已给 '+plan.water.length+' 块田浇水。'
      +(remaining?'还有 '+remaining+' 块待浇，休息后再来。':''));
  }

  function fertilizePlot(plotId,now=clock()) {
    const plot=state.plots.find(record=>record.id===plotId);
    if(!plot?.crop)return '先在自己的田里播种。';
    if(plot.wateredAt===null)return '作物需要先浇水。';
    if(!counter(now)||now<plot.wateredAt)return '等作物开始生长后再施肥。';
    if(cropStage(plot,now)==='ready')return '作物已经熟了，可以收获。';
    if(plot.fertilized)return '这茬作物已经施过肥了。';
    if(state.energy<cropFertilizer.energy)return '有点累了，先吃点东西。';
    const nextPlot={...plot,fertilized:true};
    const message=cropStage(nextPlot,now)==='ready'
      ?'施肥完成，作物已经可以收获。':'施肥完成，作物会长得更快。';
    return updatePlot(plot,{fertilized:true},{energy:state.energy-cropFertilizer.energy},message);
  }

  function harvestFields(plots,describe) {
    const inventory={...state.crops};
    let total=0;
    for(const plot of plots){
      const quantity=cropYieldForPlot(plot);
      inventory[plot.crop]+=quantity;
      if(!counter(inventory[plot.crop]))return '背篓里已经有足够的'+crops[plot.crop].product+'。';
      total+=quantity;
    }
    return updateFields(plots,()=>emptyField,{crops:inventory},describe(total));
  }

  function harvest(plotId,now=Date.now()) {
    const plot=state.plots.find(record=>record.id===plotId);
    const stage=cropStage(plot,now);
    if(stage==='empty')return '这块田还是空的。';
    if(stage==='dry')return '作物需要先浇水。';
    if(stage==='growing')return '作物正在生长，再等一会儿。';
    const crop=crops[plot.crop];
    return harvestFields([plot],quantity=>'收获 '+quantity+' 份'+crop.product+'，已经放进背篓。');
  }

  function harvestPlots(plotIds,now=clock()) {
    const {harvest:ready}=fieldWorkPlan(plotIds,undefined,now);
    if(!ready.length)return '附近还没有成熟的作物。';
    return harvestFields(ready,quantity=>'已收割 '+ready.length+' 块田，'+quantity+' 份作物放进了背篓。');
  }

  function sellCrops(cropId) {
    const ids=cropId===undefined?Object.keys(crops):[cropId];
    if(ids.some(id=>!knownCrop(id)))return '先选一种要卖的作物。';
    const value=ids.reduce((total,id)=>total+state.crops[id]*crops[id].value,0);
    if(!value)return '背篓里还没有可以卖的作物。';
    if(!counter(state.coins+value))return '暂时无法结算作物。';
    const inventory={...state.crops};
    ids.forEach(id=>inventory[id]=0);
    return commit({...state,coins:state.coins+value,crops:inventory},'卖出作物，收到 '+value+' 安币。');
  }

  function fishBasket() {
    const count=Object.values(state.fish).reduce((total,quantity)=>total+quantity,0);
    return {count,capacity:fishBasketCapacity,full:count>=fishBasketCapacity};
  }

  function catchFish(id) {
    if(!knownFish(id))return '还没有钓到鱼。';
    if(fishBasket().full)return '鱼篓满了，先卖掉一些鱼再继续钓。';
    const fish={...state.fish,[id]:state.fish[id]+1};
    const discoveredFish=state.discoveredFish.includes(id)?state.discoveredFish:[...state.discoveredFish,id];
    return commit({...state,fish,discoveredFish},'钓到一条'+fishCatalog[id].name+'，放进了鱼篓。');
  }

  function fishQuote(id,now=clock()) {
    if((id!==undefined&&!knownFish(id))||!counter(now))return null;
    const day=Math.max(state.fishSales?.day??0,Math.floor(now/gameDayMilliseconds));
    const sold=state.fishSales?.day===day?state.fishSales.fullPriceSold:0;
    const allowance=fishMarket.fullPriceCount-sold;
    let count=0,fullPriceCount=0,value=0;
    const ids=id===undefined?fishMarketOrder:[id];
    for(const fishId of ids){
      const caught=state.fish[fishId];
      const price=fishCatalog[fishId].value;
      const fullPrice=Math.min(caught,allowance-fullPriceCount);
      const surplus=caught-fullPrice;
      count+=caught;
      fullPriceCount+=fullPrice;
      value+=fullPrice*price+surplus*Math.max(1,Math.floor(price*fishMarket.surplusRate));
    }
    return Number.isSafeInteger(value)&&Number.isSafeInteger(state.coins+value)
      ?{day,count,value,allowance,fullPriceCount,surplusCount:count-fullPriceCount}:null;
  }

  function sellFish(id,now=clock()) {
    const quote=fishQuote(id,now);
    if(!quote)return '暂时无法结算鱼获。';
    if(!quote.count)return '鱼篓里还没有可以卖的鱼。';
    const ids=id===undefined?fishMarketOrder:[id];
    const fish={...state.fish};
    ids.forEach(fishId=>fish[fishId]=0);
    const {day,count,value,allowance,fullPriceCount}=quote;
    const fishSales={day,fullPriceSold:fishMarket.fullPriceCount-allowance+fullPriceCount};
    return commit({...state,coins:state.coins+value,fish,fishSales},'卖出 '+count+' 条鱼，收到 '+value+' 安币。');
  }

  // --- 加工坊 / 集市订单 / 小吃: more ways to earn and spend -------------
  function processQuote(){
    const batches=[];
    for(const [id,item] of Object.entries(processedGoods)){
      const stock=item.fromKind==='crop'?state.crops[item.from]:state.goods[item.from];
      const count=Math.floor((stock??0)/item.uses);
      if(count>0)batches.push({id,count,value:count*item.value});
    }
    return batches;
  }
  function processGoods(){
    const batches=processQuote();
    if(!batches.length)return '背篓里还没有够加工的原料。稻米、茶叶、咖啡豆、甘蔗、香蕉、蜂蜜、羊毛都能加工。';
    const cropsNext={...state.crops},goodsNext={...state.goods},processed={...state.processed};
    const made=[];
    for(const batch of batches){
      const item=processedGoods[batch.id];
      if(item.fromKind==='crop')cropsNext[item.from]-=batch.count*item.uses;
      else goodsNext[item.from]-=batch.count*item.uses;
      processed[batch.id]+=batch.count;
      made.push(item.name+' × '+batch.count);
    }
    return commit({...state,crops:cropsNext,goods:goodsNext,processed},
      '加工坊做好了'+made.join('、')+'，卖出价比原料更高。');
  }
  function sellProcessed(){
    const entries=Object.entries(state.processed).filter(([,count])=>count>0);
    if(!entries.length)return '还没有加工好的特产。';
    const value=entries.reduce((sum,[id,count])=>sum+count*processedGoods[id].value,0);
    if(!counter(state.coins+value))return '暂时无法结算特产。';
    return commit({...state,coins:state.coins+value,processed:inventory(processedIds)},
      '卖出加工特产，收到 '+value+' 安币。');
  }
  const orderCatalog=[
    {kind:'crop',id:'banana',quantity:3},{kind:'crop',id:'tea',quantity:4},
    {kind:'goods',id:'bee',quantity:2},{kind:'crop',id:'pineapple',quantity:3},
    {kind:'goods',id:'sheep',quantity:3},{kind:'crop',id:'chili',quantity:4},
    {kind:'processed',id:'teaCake',quantity:1},{kind:'crop',id:'sugarcane',quantity:3},
  ];
  function marketOrder(now=clock()){
    const day=Math.floor(now/gameDayMilliseconds);
    const demand=orderCatalog[((day%orderCatalog.length)+orderCatalog.length)%orderCatalog.length];
    const base=demand.kind==='crop'?crops[demand.id].value
      :demand.kind==='goods'?livestockTypes[demand.id].value:processedGoods[demand.id].value;
    const name=demand.kind==='crop'?crops[demand.id].product
      :demand.kind==='goods'?livestockTypes[demand.id].product:processedGoods[demand.id].name;
    const stock=demand.kind==='crop'?state.crops[demand.id]
      :demand.kind==='goods'?state.goods[demand.id]:state.processed[demand.id];
    return {...demand,day,name,stock:stock??0,
      reward:Math.round(base*demand.quantity*1.6),done:state.orderDoneDay===day};
  }
  function fulfillOrder(now=clock()){
    const order=marketOrder(now);
    if(order.done)return '今天的集市订单已经交付了，明天再来看看。';
    if(order.stock<order.quantity)
      return '订单需要'+order.name+' × '+order.quantity+'，你现在有 '+order.stock+'。';
    if(!counter(state.coins+order.reward))return '暂时无法结算订单。';
    const patch={coins:state.coins+order.reward,orderDoneDay:order.day};
    if(order.kind==='crop')patch.crops={...state.crops,[order.id]:state.crops[order.id]-order.quantity};
    else if(order.kind==='goods')patch.goods={...state.goods,[order.id]:state.goods[order.id]-order.quantity};
    else patch.processed={...state.processed,[order.id]:state.processed[order.id]-order.quantity};
    return commit({...state,...patch},
      '交付集市订单：'+order.name+' × '+order.quantity+'，收到 '+order.reward+' 安币（溢价收购）。');
  }
  function buySnack(id){
    if(state.energy>=100)return '体力已经满了，先去逛逛再来吃。';
    const missing=100-state.energy;
    const choices=Object.entries(marketSnacks)
      .filter(([snackId,snack])=>(!id||snackId===id)&&state.coins>=snack.price)
      .sort((a,b)=>Math.abs(a[1].energy-missing)-Math.abs(b[1].energy-missing));
    if(!choices.length)return '安币不够买小吃，先卖点收成吧。';
    const [,snack]=choices[0];
    const energy=Math.min(100,state.energy+snack.energy);
    return commit({...state,coins:state.coins-snack.price,energy},
      '买了一份'+snack.name+'（'+snack.price+' 安币），恢复 '+(energy-state.energy)+' 点体力。');
  }

  function eat() {
    if(state.energy===100)return '体力已经满了。';
    const missingEnergy=100-state.energy;
    const freeMealEnergy=12;
    const foodId=missingEnergy>freeMealEnergy?stapleCrops.find(id=>state.crops[id]>0):undefined;
    const food=crops[foodId];
    const energy=Math.min(100,state.energy+(food?.energy??freeMealEnergy));
    const restored=energy-state.energy;
    if(!food)return commit({...state,energy},'喝了一碗免费杂粮粥，恢复 '+restored+' 点体力。');
    return commit({...state,energy,crops:{...state.crops,[foodId]:state.crops[foodId]-1}},
      '吃了一份'+food.product+'，恢复 '+restored+' 点体力。');
  }

  function homeCondition(record,now) {
    const wearInterval=cityMarket?cityHomeWearMilliseconds:homeWearMilliseconds;
    const wear=record?Math.max(0,Math.floor((now-record.maintainedAt)/wearInterval)):0;
    return Math.max(minimumCondition,100-wear);
  }

  function homeSiteQuote(siteId=state.homeSiteId) {
    const site=resolveSite(siteId);
    if(!site)return {price:0,resale:0,owned:false,available:false,reason:'请选择一块可用的宅地。'};
    const owned=state.homesteadOwned&&state.homeSiteId===site.id;
    const price=owned?state.homeSitePrice:site.price;
    const resale=Math.floor(price*landMarket.resaleRate);
    let reason='';
    if(!owned){
      const other=inactiveProfile();
      if(city?.listing?.homeSiteId===site.id)reason='这处整院正在集市待售。';
      else if(other?.homesteadOwned&&other.homeSiteId===site.id)reason='这处宅地已有其他归属。';
      else if(state.homesteadOwned)reason='你已经拥有一块宅地。';
    }
    return {price,resale,owned,available:!owned&&!reason,reason};
  }

  function buyHomestead(siteId) {
    const quote=homeSiteQuote(siteId);
    if(quote.owned)return '这里已经是你的宅地。';
    if(!quote.available)return quote.reason;
    if(state.coins<quote.price)return '购买这块宅地需要 '+quote.price+' 安币。';
    const site=resolveSite(siteId??state.homeSiteId);
    return commit({...state,coins:state.coins-quote.price,homesteadOwned:true,homeSiteId:site.id,
      homeSitePrice:quote.price},'已付 '+quote.price+' 安币买下'+site.name+'。现在可以建房了。');
  }

  function sellHomestead() {
    if(!state.homesteadOwned)return '你还没有可回收的宅地。';
    if(state.homeId||state.construction)return '已有施工或住宅的宅地可随完工整院交易。';
    const {resale}=homeSiteQuote();
    if(!counter(state.coins+resale))return '暂时无法回收宅地，请重试。';
    return commit({...state,coins:state.coins+resale,homesteadOwned:false,homeSiteId:'yard',
      homeSitePrice:0},'系统已回收宅地，收到 '+resale+' 安币。');
  }

  function houseQuote(id,now=clock(),siteId=state.homeSiteId) {
    if(!knownHome(id))return null;
    const price=prices[id];
    const record=state.homeRecords[id];
    const site=homeSiteQuote(siteId);
    const address=resolveSite(siteId);
    const sizeBlocked=address&&!houseFitsSite(homeChoicesById.get(id),address)?'这块宅地放不下这个房型。':'';
    const landPrice=site.owned?0:site.price;
    const condition=homeCondition(record,now);
    const repairCost=record&&price?Math.ceil(price*(100-condition)*homeRepairRate):0;
    if(city){
      const canList=state.homeId===id&&!state.construction&&!city.listing;
      const upgradeBlocked=site.reason||sizeBlocked||
        (state.homeId&&survivalHomePrices[id]<=survivalHomePrices[state.homeId]?'住宅只能升级为价格更高的房型。':'');
      const structureCredit=state.homeId?Math.floor(prices[state.homeId]*homeCondition(state.homeRecords[state.homeId],now)*homeResaleRate/100):0;
      const buildPrice=Math.max(0,price-structureCredit);
      return {price:buildPrice,structureCredit,landPrice,total:buildPrice+landPrice,seconds:homeBuildSeconds[id],
        owned:Boolean(record),condition,saleValue:0,repairCost,canList,upgradeBlocked,
        usedCondition:null,usedPrice:0,usedTotal:0};
    }
    const saleValue=record&&price?Math.floor(price*condition*homeResaleRate/100):0;
    const listing=state.usedHomes[id];
    const usedCondition=listing?homeCondition(listing,now):null;
    const usedPrice=listing&&!record?Math.ceil(price*usedCondition*usedHomeAskingRate/100):0;
    return {price,landPrice,total:price+landPrice,seconds:price?homeBuildSeconds[id]:0,
      owned:Boolean(record),condition,saleValue,repairCost,usedCondition,usedPrice,upgradeBlocked:site.reason||sizeBlocked,
      usedTotal:usedPrice?usedPrice+landPrice:0};
  }

  function buyHome(id,now=clock(),siteId=state.homeSiteId) {
    if(!knownHome(id))return '先选一种住宅。';
    if(!counter(now)||!counter(now+homeBuildSeconds[id]*1000))return '暂时无法开始建造。';
    settle(now);
    if(state.construction){
      const remain=Math.max(0,Math.ceil((state.construction.readyAt-now)/1000));
      return '正在建造住宅，还需要约 '+remain+' 秒。';
    }
    if(id===state.homeId)return '现在住的就是这间房。';
    const {total,seconds,upgradeBlocked}=houseQuote(id,now,siteId);
    if(upgradeBlocked)return upgradeBlocked;
    if(!city&&state.ownedHomes.includes(id))return commit({...state,homeId:id},'已换到选中的住宅。');
    if(state.coins<total)return '建造这间住宅共需 '+total+' 安币。';
    const site=resolveSite(siteId);
    return commit({...state,coins:state.coins-total,homesteadOwned:true,homeSiteId:site.id,
      homeSitePrice:state.homesteadOwned?state.homeSitePrice:site.price,
      construction:{id,startedAt:now,readyAt:now+seconds*1000}},
      '已付 '+total+' 安币开工，预计 '+seconds+' 秒后完工。');
  }

  function sellHome(id=state.homeId,now=clock()){
    if(city)return id===state.homeId?listEstate(now):'请选择整院挂牌。';
    if(!counter(now))return '暂时无法出售住宅。';
    settle(now);
    if(state.construction)return '房屋建造完成后才能交易。';
    const value=houseQuote(id,now)?.saleValue;
    if(!value)return '这间住宅还不能交易。';
    const homeRecords={...state.homeRecords};
    delete homeRecords[id];
    const homeId=id===state.homeId?(survival?null:'lumber_cabin'):state.homeId;
    return commit({...state,coins:state.coins+value,homeId,homeRecords,usedHomes:{...state.usedHomes,[id]:state.homeRecords[id]},
      ownedHomes:state.ownedHomes.filter(home=>home!==id)},
      '集市已收购住宅，收到 '+value+' 安币。宅地仍归你。');
  }

  function buyUsedHome(id,now=clock()){
    if(city)return '请选择待售整院。';
    if(!counter(now))return '暂时无法购买住宅。';
    settle(now);
    if(state.construction)return '房屋完工后可以购买现房。';
    const {usedTotal:total,upgradeBlocked}=houseQuote(id,now)??{};
    if(!total)return '集市目前没有可买的这类住宅。';
    if(upgradeBlocked)return upgradeBlocked;
    if(state.coins<total)return '购买现房共需 '+total+' 安币。';
    const usedHomes={...state.usedHomes};
    const record=usedHomes[id];
    delete usedHomes[id];
    return commit({...state,coins:state.coins-total,homeId:id,homesteadOwned:true,
      homeSitePrice:state.homesteadOwned?state.homeSitePrice:homeSiteQuote().price,
      ownedHomes:[...state.ownedHomes,id],homeRecords:{...state.homeRecords,[id]:record},usedHomes},
      '买下集市现房，支付 '+total+' 安币。');
  }

  function repairHome(id=state.homeId,now=clock()){
    if(!counter(now))return '暂时无法维修住宅。';
    settle(now);
    if(city&&id!==state.homeId)return '只能维修当前使用的住宅。';
    const cost=houseQuote(id,now)?.repairCost;
    if(!cost)return '这间住宅暂时无需付费维修。';
    if(state.coins<cost)return '维修这间住宅需要 '+cost+' 安币。';
    return commit({...state,coins:state.coins-cost,
      homeRecords:{...state.homeRecords,[id]:{maintainedAt:now}}},'已付 '+cost+' 安币维修，屋况恢复到 100%。');
  }

  function copyEstate(data){
    return {...data,
      plots:data.plots.map(plot=>({...plot})),animals:data.animals.map(animal=>({...animal})),
    };
  }
  function estateListing(now=clock()){
    if(!city?.listing)return null;
    const {id,sellerId,price,listedAt,homeId,homeSiteId,homeSitePrice,homeRecords,plots,animals}=city.listing;
    return copyEstate({id,sellerId,price,listedAt,homeId,homeSiteId,homeSitePrice,status:'vacant',construction:null,
      condition:homeCondition(homeRecords[homeId],now),plots,animals});
  }
  function otherEstate(){
    if(!city)return null;
    const profile=inactiveProfile();
    if(!profile.homesteadOwned)return estateListing();
    const ownerId=city.residentId==='resident'?'buyer':'resident';
    return copyEstate({id:'estate-site',ownerId,ownerName:profile.playerName,status:'occupied',homeId:profile.homeId,
      homeSiteId:profile.homeSiteId,homeSitePrice:profile.homeSitePrice,
      condition:homeCondition(profile.homeRecords[profile.homeId],clock()),
      construction:profile.construction&&{...profile.construction},plots:profile.plots,animals:profile.animals});
  }
  function listingQuote(now=clock()){
    if(!city||!state.homeId||state.construction||city.listing)return null;
    const condition=homeCondition(state.homeRecords[state.homeId],now);
    const structure=Math.ceil(prices[state.homeId]*condition*usedHomeAskingRate/100);
    const land=state.homeSitePrice+state.plots.reduce((total,plot)=>total+plotResaleValue(plot),0);
    const plants=state.plots.reduce((total,plot)=>total+(plot.crop?crops[plot.crop].price:0),0);
    const animals=state.animals.reduce((total,animal)=>total+livestockTypes[animal.species].resale,0);
    const price=structure+land+plants+animals;
    if(!counter(price)||!counter(city.nextListingId+1))return null;
    return {price,structure,land,plants,animals,
      plotCount:state.plots.length,animalCount:state.animals.length};
  }
  function listEstate(now=clock()){
    if(!city||!counter(now))return '暂时无法挂牌。';
    settle(now);
    const quote=listingQuote(now);
    if(!quote)return city.listing?'集市目前已有一处待售整院。':'只有已完工的自有整院可以挂牌。';
    return commitCity(listYardEstate(city,quote.price,now),
      '整院已挂牌，售价 '+quote.price+' 安币。宅地、田地、围栏、作物和自有牲畜由集市托管。');
  }
  function canBuyEstate(){
    const listing=city?.listing;
    return Boolean(listing&&listing.sellerId!==city.residentId&&!state.homesteadOwned&&state.coins>=listing.price&&
      counter(cityRevenue()+listing.price));
  }
  function buyEstate(id,now=clock()){
    if(!counter(now)||!city?.listing||city.listing.id!==id)return '这处整院已下架。';
    if(city.listing.sellerId===city.residentId)return '挂牌人不能购买这处整院。';
    if(state.homesteadOwned)return '你已经拥有一块宅地。';
    if(!canBuyEstate())return '购买这处整院需要 '+city.listing.price+' 安币。';
    const next=purchaseYardEstate(city,id,now);
    if(!next)return '暂时无法购买这处整院。';
    return commitCity(next,'已买下整院，宅地、田地、围栏、作物和牲畜已交接。');
  }
  function switchResident(id){
    if(!city||!residentIds.includes(id))return '请选择一个本地试玩身份。';
    if(id===city.residentId)return '当前已使用这个身份。';
    settle();
    return commitCity({...city,residentId:id},id==='buyer'?'已切换到本地试购居民。':'已切换回经营居民。');
  }
  function cityRevenue(){
    return city?.receipts.reduce((total,receipt)=>total+receipt.amount,0)??0;
  }
  function cityReceipts(){
    return city?.receipts.map(receipt=>({...receipt}))??[];
  }

  function marketHelpAmount() {
    if(city&&state.marketHelpClaimed)return 0;
    if(state.animals.some(animal=>{
      const type=livestockTypes[animal.species];
      return type.product&&(animal.fedAt>0||(city?state.feed[animal.species]>0:state.coins>=type.feedPrice));
    })||
      state.plots.some(plot=>plot.crop!==null)||Object.values(state.crops).some(Boolean)||
      Object.values(state.fish).some(Boolean)||Object.values(state.goods).some(Boolean))return 0;
    const seedCost=Object.values(state.seeds).some(Boolean)?0:cheapestSeedPrice;
    const reserve=seedCost+(state.plots.some(plot=>plotPurpose(plot)==='field')?0:plotPrice);
    return Math.max(0,reserve-state.coins);
  }

  function marketHelp() {
    const amount=marketHelpAmount();
    if(city&&state.marketHelpClaimed)return '已领过开荒补助。还可以去湖边钓鱼。';
    if(!amount)return '还有资金或产出可以继续经营。';
    return commit({...state,coins:state.coins+amount,marketHelpClaimed:state.marketHelpClaimed||Boolean(city)},
      '领到 '+amount+' 安币开荒补助，可以继续种田了。');
  }

  function operatingSummary(now=clock()) {
    const fieldIds=state.plots.filter(plot=>plotPurpose(plot)==='field').map(plot=>plot.id);
    const fields=fieldWorkQuote(fieldIds,undefined,now).fields;
    const cropQuantity=Object.values(state.crops).reduce((total,count)=>total+count,0);
    const cropValue=cropIds.reduce((total,id)=>total+state.crops[id]*crops[id].value,0);
    const goodsQuantity=stockedSpecies.reduce((total,id)=>total+state.goods[id],0);
    const goodsValue=stockedSpecies.reduce((total,id)=>total+state.goods[id]*livestockTypes[id].value,0);
    const seedQuantity=Object.values(state.seeds).reduce((total,count)=>total+count,0);
    const feedQuantity=Object.values(state.feed).reduce((total,count)=>total+count,0);
    const fish=fishQuote(undefined,now);
    const processedValue=Object.entries(state.processed).reduce((sum,[id,count])=>sum+count*processedGoods[id].value,0);
    const sellableValue=cropValue+goodsValue+processedValue+(fish?.value??0);
    const nextStep=fields.ready?'harvest'
      :sellableValue?'sell'
      :fields.dry?'water'
      :fields.empty&&seedQuantity?'sow'
      :fields.empty?'buy-seeds'
      :fields.growing?'wait'
      :state.plots.some(plot=>plotPurpose(plot)==='paddock')?'raise'
      :'buy-land';
    return {
      coins:state.coins,energy:state.energy,
      plots:{total:state.plots.length,fields:fieldIds.length,
        paddocks:state.plots.length-fieldIds.length,
        empty:fields.empty,dry:fields.dry,growing:fields.growing,ready:fields.ready},
      inventory:{cropQuantity,cropValue,goodsQuantity,goodsValue,
        fishQuantity:fish?.count??0,fishValue:fish?.value??0,sellableValue},
      supplies:{seedQuantity,feedQuantity},
      animals:state.animals.length,nextStep,
    };
  }

  function snapshot() {
    return {
      ...state, animals:state.animals.map(animal=>({...animal})), plots:state.plots.map(plot=>({...plot})),
      crops:{...state.crops}, fish:{...state.fish}, discoveredFish:[...state.discoveredFish],
      fishSales:state.fishSales&&{...state.fishSales},
      seeds:{...state.seeds},feed:{...state.feed},goods:{...state.goods},processed:{...state.processed},
      order:marketOrder(),workerUntil:state.workerUntil,job:state.job,jobs:jobListings(),treasury:treasuryStatus(),education:educationStatus(),
      ownedHomes:[...state.ownedHomes],
      homeRecords:Object.fromEntries(Object.entries(state.homeRecords).map(([id,record])=>[id,{...record}])),
      usedHomes:Object.fromEntries(Object.entries(state.usedHomes).map(([id,record])=>[id,{...record}])),
      construction:state.construction&&{...state.construction},
      ...(city?{residentId:city.residentId,estateListing:estateListing(),cityEstate:otherEstate(),
        cityRevenue:cityRevenue(),cityReceipts:cityReceipts()}:{}),
    };
  }

  return {
    buy,sell,care,paddockSlotsAvailable,landQuote,buyPlot,sellPlot,fenceQuote,buildFence,plant,waterPlot,fertilizePlot,harvest,sellCrops,
    fieldWorkQuote,plantPlots,waterPlots,harvestPlots,operatingSummary,
    catchFish,fishQuote,sellFish,eat,buySeed,buyFeed,sellGoods,
    processQuote,processGoods,sellProcessed,marketOrder,fulfillOrder,buySnack,
    jobListings,applyJob,hireWorker,restHome,takeNotice,resolveSite,planZone,treasuryStatus,educationStatus,enroll,
    buyHome,buyUsedHome,sellHome,repairHome,houseQuote,homeSiteQuote,buyHomestead,sellHomestead,marketHelp,snapshot,settle,
    listEstate,listingQuote,buyEstate,switchResident,renamePlayer,
    get playerName(){return state.playerName;},
    get homeSignName(){return homeSignName();},
    get coins(){return state.coins;},
    get animals(){return state.animals;},
    get plots(){return state.plots;},
    get crops(){return state.crops;},
    get fish(){return state.fish;},
    get discoveredFish(){return [...state.discoveredFish];},
    get fishBasket(){return fishBasket();},
    get seeds(){return state.seeds;},
    get feed(){return state.feed;},
    get goods(){return state.goods;},
    get processed(){return state.processed;},
    get workerUntil(){return state.workerUntil;},
    get job(){return state.job;},
    get customHomeSite(){return state.customHomeSite;},
    get treasury(){return state.treasury;},
    get otherPlots(){return otherPlots();},
    get otherAnimals(){return otherAnimals();},
    get animalSlotsAvailable(){return animalSlotsAvailable();},
    get homeId(){return state.homeId;},
    get homesteadOwned(){return state.homesteadOwned;},
    get homeSiteId(){return state.homeSiteId;},
    get ownedHomes(){return state.ownedHomes;},
    get construction(){return state.construction&&{...state.construction};},
    get energy(){return state.energy;},
    get marketHelpAmount(){return marketHelpAmount();},
    get temporary(){return temporary;},
    get estateListing(){return estateListing();},
    get cityEstate(){return otherEstate();},
    get cityRevenue(){return cityRevenue();},
    get cityReceipts(){return cityReceipts();},
    get residentId(){return city?.residentId??'resident';},
    get canBuyEstate(){return canBuyEstate();},
  };
}
