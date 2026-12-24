function livestock(name, price, resale, product, value, seconds, feedPrice) {
  return Object.freeze({name,price,resale,product,value,seconds,feedPrice});
}

export const livestockTypes=Object.freeze({
  sheep:livestock('羊',260,215,'羊毛',32,65,17),
  chicken:livestock('鸡',140,110,'鸡蛋',16,35,9),
  duck:livestock('鸭',160,130,'鸭蛋',19,45,10),
  goose:livestock('鹅',200,165,'鹅蛋',24,55,13),
  rabbit:livestock('兔子',180,145,'兔毛',22,55,11),
  bee:livestock('蜜蜂',300,250,'蜂蜜',36,70,14),
  peacock:livestock('孔雀',520,450,'孔雀羽毛',30,90,16),
  cattle:livestock('牛',430,365,'牛奶',42,95,20),
  horse:Object.freeze({name:'马',price:760,resale:700}),
});

function crop(name, product, price, value, yieldCount, seconds, energy) {
  return Object.freeze({name,product,price,value,yield:yieldCount,seconds,...(energy?{energy}:{})});
}

export const crops=Object.freeze({
  rice:crop('水稻','稻米',22,12,3,24,30),
  corn:crop('玉米','玉米',30,17,3,32,24),
  tobacco:crop('烟叶','烟叶',39,22,3,50),
  coffee:crop('咖啡','咖啡豆',50,30,3,70),
  tea:crop('茶','茶叶',42,19,4,58),
  banana:crop('香蕉','香蕉',46,26,3,64),
  pineapple:crop('菠萝','菠萝',40,22,3,56),
  chili:crop('辣椒','辣椒',26,15,4,36),
  sugarcane:crop('甘蔗','甘蔗',34,19,3,48),
});

export const fishMarket=Object.freeze({fullPriceCount:5,surplusRate:.35});
export const fishBasketCapacity=12;
export const cropWork=Object.freeze({sowEnergy:4,waterEnergy:2});
export const cropFertilizer=Object.freeze({energy:2,growthTimeMultiplier:.75});
export const cityHomeWearMilliseconds=24*60*60*1000;

export const landMarket=Object.freeze({
  sizes:Object.freeze([2,3,4,5,6,8,10]),
  legacySize:3,
  legacyPrice:160,
  legacyResale:120,
  basePerArea:12,
  avenuePremium:.55,
  avenueReach:18,
  marketPremium:.80,
  marketReach:24,
  fencePerMeter:4,
  resaleRate:.75,
  paddockCapacities:Object.freeze({2:1,3:2,4:4,5:6,6:9,8:16,10:25}),
});

// 加工坊: raw produce becomes a higher-value local specialty.
export const processedGoods=Object.freeze({
  riceCake:Object.freeze({name:'米糕',from:'rice',fromKind:'crop',uses:2,value:34}),
  teaCake:Object.freeze({name:'茶饼',from:'tea',fromKind:'crop',uses:2,value:52}),
  roastedCoffee:Object.freeze({name:'烘焙咖啡',from:'coffee',fromKind:'crop',uses:2,value:82}),
  brownSugar:Object.freeze({name:'红糖',from:'sugarcane',fromKind:'crop',uses:2,value:52}),
  bananaChips:Object.freeze({name:'香蕉干',from:'banana',fromKind:'crop',uses:2,value:70}),
  honeyJar:Object.freeze({name:'土蜂蜜罐',from:'bee',fromKind:'goods',uses:2,value:96}),
  woolFelt:Object.freeze({name:'羊毛毡',from:'sheep',fromKind:'goods',uses:2,value:86}),
});
// 集市小吃: spend coins, restore energy, taste Ruili.
export const marketSnacks=Object.freeze({
  pineappleRice:Object.freeze({name:'菠萝饭',price:18,energy:34}),
  sapie:Object.freeze({name:'撒撇',price:14,energy:26}),
  paoluda:Object.freeze({name:'泡鲁达',price:12,energy:22}),
  baitSi:Object.freeze({name:'饵丝',price:10,energy:20}),
});
