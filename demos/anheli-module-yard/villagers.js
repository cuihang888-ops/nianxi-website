// Villagers of the Ruili basin. Overhead-name rule (user ruling 2026-12-24):
// strangers show as "<place>村民"; once you have talked and become friends,
// their real name shows. Known/related people always show their real name.
export const villagers=Object.freeze([
  {id:'yu-meng',name:'玉梦',place:'瑞丽',avatar:'daiGirl',x:24,z:16,
    greeting:'我是玉梦，在瑞丽集市边上长大。以后路过就来我家喝茶。'},
  {id:'yan-han',name:'岩罕',place:'瑞丽',avatar:'daiBoy',x:40,z:20,
    greeting:'我是岩罕，刚从姐告桥那边回来。江边的风，吹着最舒服。'},
  {id:'li-xiu',name:'李秀英',place:'弄岛',avatar:'jingpoGirl',x:-90,z:38,
    greeting:'我是李秀英，弄岛的。竹林里凉快，常来坐坐。'},
  {id:'pai-zao',name:'排早',place:'户育',avatar:'teaFarmer',x:-68,z:56,
    greeting:'我是排早，户育竹林边种茶的。今年的春茶，香得很。'},
  {id:'yu-xiang',name:'玉香',place:'勐卯坝',avatar:'daiGranny',x:14,z:48,
    greeting:'我是玉香，勐卯坝的。稻子熟的时候，坝子里一片金黄。'},
  {id:'dao-wen',name:'刀文',place:'姐告',avatar:'marketTrader',x:38,z:80,
    greeting:'我是刀文，姐告古渡摆摊的。江对岸的货，什么都有。'},
  {id:'zhao-guo',name:'赵国强',place:'畹町',avatar:'achangBoy',x:104,z:56,
    greeting:'我是赵国强，畹町的。集市空地还等着邻居们来摆摊呢。'},
  {id:'yang-li',name:'杨丽',place:'姐勒',avatar:'jadeCarver',x:60,z:-28,
    greeting:'我是杨丽，在姐勒金塔下刻玉。心里不静的时候，就来塔下坐坐。'},
  {id:'meng-han',name:'勐罕',place:'勐秀',avatar:'daiBoy',x:72,z:-14,
    greeting:'我是勐罕，勐秀山脚的。站在观景台，整个瑞丽坝都看得见。'},
  {id:'yu-fen',name:'玉芬',place:'独树成林',avatar:'daiGirl',x:84,z:28,
    greeting:'我是玉芬。独树成林这棵榕树，我小时候就这么大了。'},
  {id:'li-guo',name:'李国栋',place:'莫里',avatar:'teaFarmer',x:92,z:-48,
    greeting:'我是李国栋，莫里瀑布边上的。瀑布声听久了，心就静了。'},
  {id:'yan-xiang',name:'岩香',place:'一寨两国',avatar:'jingpoGirl',x:-70,z:32,
    greeting:'我是岩香，一寨两国的。寨门两边，都是邻居。'},
].map(villager=>Object.freeze(villager)));

export function villagerDisplayName(villager,known){
  return known&&known.has(villager.id)?villager.name:villager.place+'村民';
}

export function nearestVillager(x,z,maxDistance=3.6){
  let best=null,bestDistance=maxDistance;
  for(const villager of villagers){
    const distance=Math.hypot(villager.x-x,villager.z-z);
    if(distance<bestDistance){best=villager;bestDistance=distance;}
  }
  return best;
}

export function sanitizeKnownVillagers(value){
  const ids=new Set(villagers.map(villager=>villager.id));
  const list=Array.isArray(value)?value:value?.known;
  return new Set(Array.isArray(list)?list.filter(id=>ids.has(id)):[]);
}
