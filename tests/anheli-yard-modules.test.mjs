import assert from 'node:assert/strict';
import test from 'node:test';
import {people} from '../demos/anheli-module-yard/person.js';
import {houseChoices} from '../demos/anheli-module-yard/houses.js';
import {createLivestock,crops,livestockTypes,processedGoods,homePrices,homeBuildSeconds}
  from '../demos/anheli-module-yard/livestock.js';

function memoryStorage(){
  const data=new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),data};
}

test('character and house modules expanded with Ruili identities',()=>{
  assert.equal(people.length,9);
  for(const name of ['景颇姑娘','阿昌小哥','傣家阿婆','茶农阿叔','玉石匠','赶集商人'])
    assert.ok(people.some(person=>person.name===name),name);
  assert.equal(houseChoices.length,13);
  for(const id of ['bamboo_court','river_house','tea_house','garden_villa']){
    assert.ok(houseChoices.some(house=>house.id===id),id);
    assert.ok(homePrices[id]>0,id);
    assert.ok(homeBuildSeconds[id]>0,id);
  }
});

test('new Ruili crops and livestock are priced and stocked',()=>{
  for(const id of ['banana','pineapple','chili','sugarcane'])assert.ok(crops[id],id);
  for(const id of ['bee','peacock']){
    assert.ok(livestockTypes[id].product,id);
    assert.ok(livestockTypes[id].feedPrice>0,id);
  }
  const game=createLivestock(memoryStorage(),{survival:true,clock:()=>0});
  assert.equal(game.snapshot().seeds.banana,0);
  assert.equal(game.snapshot().feed.bee,0);
  assert.equal(game.snapshot().processed.teaCake,0);
});

test('processing turns raw produce into premium specialties exactly once',()=>{
  const storage=memoryStorage();
  let now=0;
  const game=createLivestock(storage,{survival:true,clock:()=>now});
  // Seed inventory through a saved profile round-trip.
  const saved=JSON.parse([...storage.data.values()][0]??'null');
  assert.ok(saved===null||typeof saved==='object');
  const reopen=()=>createLivestock(storage,{survival:true,clock:()=>now});
  // Directly craft a save with raw materials.
  const profile=reopen().snapshot();
  profile.crops.tea=5;profile.goods.bee=3;profile.coins=1000;
  storage.setItem('anheli-independent-yard-survival-v1',JSON.stringify(profile));
  const stocked=reopen();
  const message=stocked.processGoods();
  assert.match(message,/茶饼 × 2/);
  assert.match(message,/土蜂蜜罐 × 1/);
  assert.equal(stocked.crops.tea,1);
  assert.equal(stocked.goods.bee,1);
  assert.equal(stocked.processed.teaCake,2);
  const before=stocked.coins;
  stocked.sellProcessed();
  assert.equal(stocked.coins,before+2*processedGoods.teaCake.value+processedGoods.honeyJar.value);
  assert.equal(stocked.processed.teaCake,0);
  assert.match(stocked.sellProcessed(),/还没有/);
});

test('daily market order pays a premium once and snacks restore energy for coins',()=>{
  const storage=memoryStorage();
  const dayMs=240_000;
  let now=2*dayMs; // order catalog index 2: honey x2
  const game=createLivestock(storage,{survival:true,clock:()=>now});
  const profile=game.snapshot();
  profile.goods.bee=2;profile.coins=500;profile.energy=40;
  storage.setItem('anheli-independent-yard-survival-v1',JSON.stringify(profile));
  const stocked=createLivestock(storage,{survival:true,clock:()=>now});
  const order=stocked.marketOrder();
  assert.equal(order.name,'蜂蜜');
  assert.equal(order.reward,Math.round(36*2*1.6));
  assert.match(stocked.fulfillOrder(),/溢价收购/);
  assert.equal(stocked.goods.bee,0);
  assert.match(stocked.fulfillOrder(),/已经交付/);
  const coins=stocked.coins;
  assert.match(stocked.buySnack(),/恢复/);
  assert.ok(stocked.coins<coins);
  assert.ok(stocked.snapshot().energy>40);
});

import {villagers,villagerDisplayName,nearestVillager,sanitizeKnownVillagers}
  from '../demos/anheli-module-yard/villagers.js';
import {fieldTerrainBlock} from '../demos/anheli-module-yard/woodland.js';

test('strangers show place villager, friends show real name',()=>{
  const wanding=villagers.find(v=>v.place==='畹町');
  assert.equal(villagerDisplayName(wanding,new Set()),'畹町村民');
  assert.equal(villagerDisplayName(wanding,new Set([wanding.id])),wanding.name);
  assert.equal(nearestVillager(wanding.x,wanding.z).id,wanding.id);
  assert.deepEqual([...sanitizeKnownVillagers({known:[wanding.id,'nope']})],[wanding.id]);
});

test('any empty land can be claimed as homestead and built on',()=>{
  const storage=memoryStorage();
  const game=createLivestock(storage,{survival:true,cityMarket:true,clock:()=>0});
  assert.equal(fieldTerrainBlock(2,44),'');
  const small=game.landQuote({x:2,z:44,size:3,purpose:'homestead'},()=> '');
  assert.match(small.reason,/4×4/);
  const message=game.buyPlot({x:2,z:44,size:4,purpose:'homestead'},()=> '');
  assert.match(message,/已买下这块宅地/);
  assert.equal(game.snapshot().homeSiteId,'custom');
  const quote=game.houseQuote('bamboo_court',0,'custom');
  assert.equal(quote.landPrice,0);
  assert.match(game.buyHome('bamboo_court',0,'custom'),/开工/);
});

test('automation needs a hired worker; working for a big household pays',()=>{
  const storage=memoryStorage();
  let now=0;
  const game=createLivestock(storage,{survival:true,cityMarket:true,clock:()=>now});
  const profile=game.snapshot();
  profile.coins=1000;profile.energy=50;
  profile.plots=[{id:1,x:8,z:52,size:3,purpose:'field',price:108,resale:81,
    crop:'rice',plantedAt:0,wateredAt:0,fertilized:false}];
  profile.nextPlotId=2;
  storage.setItem('anheli-independent-yard-survival-v1-city-v1',JSON.stringify({
    residentId:'resident',residents:{resident:profile,buyer:{...profile,plots:[],animals:[]}},
    listing:null,receipts:[],nextListingId:1,nextId:1,nextPlotId:2}));
  const stocked=createLivestock(storage,{survival:true,cityMarket:true,clock:()=>now});
  now=60_000; // rice ready
  stocked.settle(now);
  assert.equal(stocked.crops.rice,0,'no worker, no auto harvest');
  assert.match(stocked.hireWorker(now),/已聘帮工/);
  stocked.settle(now+1000);
  assert.ok(stocked.crops.rice>0,'worker auto-harvests');
  assert.match(stocked.takeNotice(),/帮工已打理/);
  const listing=stocked.jobListings(now).find(job=>job.demand>0);
  assert.ok(listing);
  const coins=stocked.coins;
  assert.match(stocked.applyJob(listing.id,now),/应聘成功/);
  stocked.settle(now+listing.seconds*1000+1000);
  assert.equal(stocked.coins,coins+listing.wage);
  assert.match(stocked.takeNotice(),/结工钱/);
  assert.match(stocked.restHome(),/体力|房子/);
});

test('buy a parcel first, then plan house, field and paddock zones inside',()=>{
  const storage=memoryStorage();
  const game=createLivestock(storage,{survival:true,cityMarket:true,clock:()=>0});
  const coins=game.coins;
  const message=game.buyPlot({x:2,z:44,size:10,purpose:'parcel'},()=> '');
  assert.match(message,/已买下这块地（10×10）/);
  const parcel=game.plots.find(plot=>plot.purpose==='parcel');
  assert.ok(parcel);
  assert.equal(game.treasury,coins-game.coins,'land money enters the system treasury');
  assert.match(game.planZone(parcel.id,'field'),/种植区/);
  assert.match(game.planZone(parcel.id,'paddock'),/养殖区/);
  assert.match(game.planZone(parcel.id,'house'),/建房区/);
  assert.equal(game.snapshot().homeSiteId,'custom');
  const zones=game.plots.filter(plot=>plot.parentId===parcel.id);
  assert.equal(zones.length,3);
});

test('treasury funds amenities and employs villagers, consuming the pool',()=>{
  const storage=memoryStorage();
  let now=0;
  const game=createLivestock(storage,{survival:true,cityMarket:true,clock:()=>now});
  game.buyPlot({x:2,z:44,size:10,purpose:'parcel'},()=> '');
  const before=game.treasury;
  assert.ok(before>=600,'parcel price funds the first project');
  game.settle(now);
  const status=game.treasuryStatus();
  assert.ok(status.project,'road project starts when treasury can afford it');
  assert.equal(status.treasury,before-600);
  const listing=game.jobListings(now).find(job=>job.project);
  assert.ok(listing,'project employs villagers');
  assert.match(game.applyJob(listing.id,now),/应聘成功/);
  assert.equal(game.treasuryStatus().treasury,before-600-60,'wage comes out of the treasury');
  now+=200_000;
  game.settle(now);
  assert.equal(game.treasuryStatus().amenities.road,1);
});

test('education costs coins and time, then raises wage value and job access',()=>{
  const storage=memoryStorage();
  let now=0;
  const game=createLivestock(storage,{survival:true,cityMarket:true,clock:()=>now});
  const wageBefore=game.jobListings(now).find(job=>job.id==='estate-farm').wage;
  assert.match(game.enroll(now),/已报名小学/);
  assert.equal(game.treasury,100,'half the tuition enters the treasury');
  now+=61_000;
  game.settle(now);
  assert.equal(game.educationStatus().name,'小学');
  const wageAfter=game.jobListings(now).find(job=>job.id==='estate-farm').wage;
  assert.ok(wageAfter>wageBefore,'graduate earns more per shift');
  assert.match(game.applyJob('shop-help',now),/需要初中|不缺人手/);
});
