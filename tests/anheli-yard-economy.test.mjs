import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLivestock,cropStage,livestockTypes,crops,plotPrice} from '../demos/anheli-module-yard/livestock.js';
import {cropFertilizer,fishBasketCapacity,fishMarket} from '../demos/anheli-module-yard/economy-config.js';
import {createYardClock,gameDayMilliseconds} from '../demos/anheli-module-yard/yard-clock.js';

function setup({coins=10000,fish={mandarin:2,crucian:6},...legacyProfile}={}) {
  let now=gameDayMilliseconds*8;
  const saved=new Map([['anheli-independent-yard-survival-v1',JSON.stringify({
    coins,nextId:1,animals:[],fish,...legacyProfile,
  })]]);
  const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
  const reopen=()=>createLivestock(storage,{survival:true,clock:()=>now});
  return {reopen,get now(){return now;},advance(ms){now+=ms;}};
}

test('legacy fish inventory quotes a mixed catch before selling, prioritizing higher full prices',()=>{
  const time=setup();
  const market=time.reopen();
  const quote=market.fishQuote();
  assert.equal(quote.allowance,5);
  assert.equal(quote.fullPriceCount,5);
  assert.equal(quote.surplusCount,3);
  assert.equal(quote.value,2*26+3*7+3*2);
  assert.equal(market.fish.mandarin,2);
  assert.equal(market.coins,10000);
  market.sellFish();
  assert.equal(market.coins,10000+quote.value);
  assert.equal(market.fishQuote().count,0);
  market.sellFish();
  assert.equal(market.coins,10000+quote.value);
});

test('fish demand survives reloads, price previews, and a clock moving backwards',()=>{
  const time=setup();
  const market=time.reopen();
  market.sellFish('crucian');
  assert.equal(market.fishQuote('mandarin').allowance,0);
  const reopened=time.reopen();
  const visualClock=createYardClock(time.now);
  visualClock.nextSeason();
  visualClock.nextPeriod(time.now);
  assert.equal(reopened.fishQuote('mandarin').value,18);
  assert.equal(reopened.fishQuote('mandarin',time.now-1).allowance,0);
  time.advance(gameDayMilliseconds-1);
  assert.equal(reopened.fishQuote('mandarin').allowance,0);
  time.advance(1);
  assert.equal(reopened.fishQuote('mandarin').allowance,fishMarket.fullPriceCount);
  assert.equal(reopened.fishQuote('mandarin').value,52);
  reopened.sellFish('mandarin');
  assert.equal(time.reopen().fishQuote().allowance,3);
});

test('the basket limits new fish while preserving an over-capacity legacy catch',()=>{
  const time=setup({fish:{crucian:fishBasketCapacity+1,mandarin:2}});
  let market=time.reopen();
  assert.deepEqual(market.fishBasket,{count:fishBasketCapacity+3,capacity:fishBasketCapacity,full:true});
  assert.match(market.catchFish('carp'),/鱼篓满了/);
  assert.equal(market.fish.carp,0);
  market.sellFish('crucian');
  for(let count=2;count<fishBasketCapacity;count++)market.catchFish('carp');
  market=time.reopen();
  assert.deepEqual(market.fishBasket,{count:fishBasketCapacity,capacity:fishBasketCapacity,full:true});
  assert.equal(market.fish.mandarin,2);
  assert.match(market.catchFish('carp'),/鱼篓满了/);
  market.sellFish('mandarin');
  assert.equal(market.fishBasket.full,false);
  assert.match(market.catchFish('carp'),/钓到/);
});

test('fertilizing a watered legacy crop persists until harvest, then a new planting can be fertilized',()=>{
  const wateredAt=gameDayMilliseconds*8;
  const time=setup({nextPlotId:2,plots:[{id:1,x:0,z:0,crop:'rice',plantedAt:wateredAt-1,wateredAt}]});
  let market=time.reopen();
  assert.equal(market.plots[0].fertilized,false);
  assert.equal(cropStage(market.plots[0],time.now),'growing');
  assert.match(market.fertilizePlot(2),/自己的田/);
  assert.match(market.fertilizePlot(1,time.now-1),/开始生长/);
  assert.equal(market.energy,100);
  assert.match(market.fertilizePlot(1),/施肥完成/);
  market=time.reopen();
  assert.equal(market.plots[0].fertilized,true);
  assert.match(market.fertilizePlot(1),/已经施过肥/);
  assert.equal(market.energy,100-cropFertilizer.energy);
  assert.equal(market.coins,10000);
  time.advance(crops.rice.seconds*1000*cropFertilizer.growthTimeMultiplier-1);
  assert.equal(cropStage(market.plots[0],time.now),'growing');
  time.advance(1);
  assert.equal(cropStage(market.plots[0],time.now),'ready');
  assert.match(market.fertilizePlot(1),/已经熟了/);
  market.harvest(1,time.now);
  assert.equal(market.crops.rice,crops.rice.yield);
  market.plant(1,'rice',time.now);
  assert.equal(market.plots[0].fertilized,false);
  assert.match(market.fertilizePlot(1),/先浇水/);
  market.waterPlot(1,time.now);
  assert.match(market.fertilizePlot(1),/施肥完成/);
});

test('feeding costs coins and energy per animal, and mature produce is paid once',()=>{
  const time=setup({coins:2*livestockTypes.chicken.price+livestockTypes.chicken.feedPrice});
  const market=time.reopen();
  const chicken=livestockTypes.chicken;
  market.buy('chicken');
  market.buy('chicken');
  market.care('chicken',time.now);
  assert.equal(market.coins,0);
  assert.equal(market.energy,98);
  assert.deepEqual(market.animals.map(animal=>Boolean(animal.fedAt)),[true,false]);
  market.care('chicken',time.now);
  assert.equal(market.energy,98);
  time.advance(chicken.seconds*1000);
  const reopened=time.reopen();
  reopened.care('chicken',time.now);
  assert.equal(reopened.coins,chicken.value);
  assert.equal(reopened.energy,98);
  reopened.care('chicken',time.now);
  assert.equal(reopened.coins,chicken.value-chicken.feedPrice);
  assert.equal(reopened.energy,96);
});

test('fishing can fund a seed with an empty wallet and grow it into operating cash',()=>{
  const time=setup({coins:plotPrice});
  const market=time.reopen();
  market.buyPlot({x:0,z:0});
  assert.equal(market.coins,0);
  market.sellFish('mandarin');
  market.plant(1,'rice',time.now);
  assert.equal(market.coins,52-crops.rice.price);
  market.waterPlot(1,time.now);
  time.advance(crops.rice.seconds*1000);
  market.harvest(1,time.now);
  market.sellCrops();
  assert.equal(time.reopen().coins,52-crops.rice.price+crops.rice.value*crops.rice.yield);
});

test('free porridge covers a small energy deficit without consuming valuable crops',()=>{
  const time=setup({energy:94,crops:{rice:2},coins:0});
  const market=time.reopen();
  assert.match(market.eat(),/免费杂粮粥/);
  assert.equal(market.energy,100);
  assert.equal(market.crops.rice,2);
  assert.equal(market.coins,0);
});

function setupCity() {
  let now=gameDayMilliseconds*8;
  const saved=new Map();
  const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
  const reopen=()=>createLivestock(storage,{survival:true,cityMarket:true,clock:()=>now});
  return {reopen,get now(){return now;},advance(ms){now+=ms;}};
}

test('batch field work quotes partial work, persists once, sells, and funds the next planting',()=>{
  const time=setupCity();
  let market=time.reopen();
  const points=[{x:-2,z:10,size:3,purpose:'field'},{x:2,z:10,size:4,purpose:'field'},
    {x:7,z:10,size:3,purpose:'field'},{x:12,z:10,size:3,purpose:'paddock'}];
  const landCost=points.reduce((total,point)=>total+market.landQuote(point).price,0);
  for(const point of points)market.buyPlot(point);
  assert.equal(market.coins,10000-landCost);
  const ids=market.plots.map(plot=>plot.id);
  const fieldIds=ids.slice(0,3);

  market.buySeed('rice',2);
  const beforeSow=market.coins;
  let quote=market.fieldWorkQuote([...fieldIds,fieldIds[0],ids[3],999],'rice',time.now);
  assert.deepEqual(quote.fields,{total:3,empty:3,dry:0,growing:0,ready:0});
  assert.equal(quote.sow.count,2);
  assert.equal(quote.sow.eligible,3);
  assert.equal(quote.sow.seedCost,2*crops.rice.price);
  assert.equal(quote.sow.saleValue,market.plots.slice(0,2)
    .reduce((total,plot)=>total+market.fieldWorkQuote([plot.id],'rice',time.now).sow.saleValue,0));
  assert.equal(quote.sow.netValue,quote.sow.saleValue-quote.sow.seedCost);
  assert.match(market.plantPlots([...fieldIds,fieldIds[0],ids[3]],'rice',time.now),/还有 1 块空田/);
  assert.equal(market.coins,beforeSow,'city planting consumes seeds, not coins twice');
  assert.equal(market.seeds.rice,0);
  assert.equal(market.energy,92);
  assert.deepEqual(market.plots.map(plot=>plot.crop),['rice','rice',null,null]);

  market=time.reopen();
  assert.deepEqual(market.plots.map(plot=>plot.crop),['rice','rice',null,null]);
  assert.equal(market.operatingSummary(time.now).nextStep,'water');
  quote=market.fieldWorkQuote(fieldIds,'rice',time.now);
  assert.deepEqual(quote.fields,{total:3,empty:1,dry:2,growing:0,ready:0});
  assert.equal(quote.water.count,2);
  assert.match(market.waterPlots(fieldIds,time.now),/已给 2 块田浇水/);
  assert.equal(market.energy,88);
  assert.match(market.waterPlots(fieldIds,time.now),/没有待浇水/);
  assert.equal(market.energy,88,'repeating batch watering does not spend energy again');

  time.advance(crops.rice.seconds*1000);
  quote=market.fieldWorkQuote(fieldIds,'rice',time.now);
  assert.equal(quote.harvest.count,2);
  assert.ok(quote.harvest.quantity>0);
  assert.equal(quote.harvest.saleValue,quote.harvest.quantity*crops.rice.value);
  assert.equal(market.operatingSummary(time.now).nextStep,'harvest');
  assert.match(market.harvestPlots([...fieldIds,fieldIds[0]],time.now),/已收割 2 块田/);
  assert.equal(market.crops.rice,quote.harvest.quantity);
  assert.match(market.harvestPlots(fieldIds,time.now),/没有成熟/);
  assert.equal(market.crops.rice,quote.harvest.quantity,'repeating harvest cannot duplicate produce');

  const beforeSale=market.coins;
  assert.equal(market.operatingSummary(time.now).inventory.sellableValue,quote.harvest.saleValue);
  assert.equal(market.operatingSummary(time.now).nextStep,'sell');
  market.sellCrops();
  assert.equal(market.coins,beforeSale+quote.harvest.saleValue);
  market.sellCrops();
  assert.equal(market.coins,beforeSale+quote.harvest.saleValue,'repeating a sale cannot pay twice');

  market.buySeed('rice',3);
  assert.equal(market.seeds.rice,3);
  assert.equal(market.operatingSummary(time.now).nextStep,'sow');
  assert.match(market.plantPlots(fieldIds,'rice',time.now),/已在 3 块田播种/);
  assert.equal(time.reopen().plots.filter(plot=>plot.crop==='rice').length,3);
});

test('batch planting and watering stop at the energy limit without charging for skipped fields',()=>{
  const plots=[1,2,3].map(id=>({id,x:id*4,z:0,crop:null,plantedAt:null,wateredAt:null}));
  const time=setup({coins:1000,energy:10,nextPlotId:4,plots,fish:{}});
  const market=time.reopen();
  const quote=market.fieldWorkQuote([1,2,3,3],'rice',time.now);
  assert.equal(quote.sow.count,2);
  assert.equal(quote.sow.energy,8);
  assert.match(market.plantPlots([1,2,3],'rice',time.now),/还有 1 块空田/);
  assert.equal(market.coins,1000-2*crops.rice.price);
  assert.equal(market.energy,2);
  assert.match(market.waterPlots([1,2,3],time.now),/还有 1 块待浇/);
  assert.equal(market.energy,0);
  assert.deepEqual(market.plots.map(plot=>Boolean(plot.wateredAt)),[true,false,false]);
  assert.equal(time.reopen().energy,0);
});
