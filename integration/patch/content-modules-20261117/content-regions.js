/*! 念西 · 地区包 / content-regions.js
 * 五个德宏地区 + 缅方一侧。换地区只改这份数据，不动任何逻辑。
 */
(function (root) {
  'use strict';
  const C = root.NXContent;
  if (!C) throw new Error('先加载 content-registry.js');

  const REGIONS = [
    {
      id: 'ruili', name: '瑞丽', full: '瑞丽市',
      blurb: '坝区开阔，瑞丽江从南边过，姐告口岸一街之隔就是缅甸。',
      tone: { ground: '#C9B183', groundAlt: '#B79E6E', water: '#7E9EA8', sky: '#BFD6DE', fog: '#D8E4E8' },
      climate: { season: 'rain', rainMm: 1400, tempC: 21, foggy: true },
      peoples: ['傣族', '景颇族', '德昂族', '阿昌族', '傈僳族'],
      specialties: ['jade', 'rubberSheet', 'jackfruit', 'dendrobium', 'mango'],
      temple: { id: 'zongfosi', name: '总佛寺', kind: 'daiTemple' },
      market: { id: 'jiegao', name: '姐告边贸集市' },
      festivals: ['water', 'munao', 'jiaohua', 'kuoshi'],
      biomes: ['寨内', '坝区', '山地', '水边', '路边', '寺院'],
      houses: ['thatch_bamboo', 'tin_stilt', 'lumber_cabin', 'veranda_wood',
               'dai_stilt', 'brick_dai', 'myanmar_villa', 'border_shophouse', 'dai_compound'],
      fauna: ['peacock', 'pheasant', 'cattle', 'buffalo', 'chicken', 'duck', 'dog', 'cat', 'fish'],
      neighbors: ['mangshi', 'longchuan', 'myanmar'],
      travel: { mangshi: 120, longchuan: 60, myanmar: 8 },
      mapNote: '坝区为主，口岸在姐告，瑞丽江在南缘。',
    },
    {
      id: 'mangshi', name: '芒市', full: '芒市',
      blurb: '州府所在，街面比瑞丽规整，树多、寺多、机关多。',
      tone: { ground: '#C6BA92', groundAlt: '#B0A47C', water: '#7C9AA4', sky: '#C4D8DE', fog: '#DCE6E8' },
      climate: { season: 'rain', rainMm: 1600, tempC: 20, foggy: true },
      peoples: ['傣族', '景颇族', '汉族', '德昂族'],
      specialties: ['bambooShoot', 'coffeeBean', 'cardamom', 'silverware'],
      temple: { id: 'shubao', name: '树包塔', kind: 'daiTemple' },
      market: { id: 'mangshiMarket', name: '芒市街子' },
      festivals: ['water', 'munao', 'kuoshi'],
      biomes: ['寨内', '坝区', '山地', '路边', '寺院'],
      houses: ['tin_stilt', 'veranda_wood', 'dai_stilt', 'brick_dai',
               'myanmar_villa', 'border_shophouse', 'dai_compound'],
      fauna: ['pheasant', 'cattle', 'chicken', 'dog', 'cat', 'fish'],
      neighbors: ['ruili', 'lianghe', 'longchuan'],
      travel: { ruili: 120, lianghe: 110, longchuan: 90 },
      mapNote: '坡地多，城区规整，树包塔是地标。',
    },
    {
      id: 'longchuan', name: '陇川', full: '陇川县',
      blurb: '户撒坝子出刀，景颇山歌一响，整条街都跟着动。',
      tone: { ground: '#C2AE84', groundAlt: '#AB9770', water: '#7A98A2', sky: '#BCD2DA', fog: '#D6E2E6' },
      climate: { season: 'rain', rainMm: 1550, tempC: 19, foggy: false },
      peoples: ['景颇族', '阿昌族', '傣族', '傈僳族'],
      specialties: ['husaKnife', 'rice', 'sugarcane', 'bambooShoot'],
      temple: { id: 'jingkan', name: '景坎佛寺', kind: 'daiTemple' },
      market: { id: 'zhangfeng', name: '章凤集市' },
      festivals: ['munao', 'aluwo', 'water'],
      biomes: ['寨内', '坝区', '山地', '路边', '寺院'],
      houses: ['thatch_bamboo', 'tin_stilt', 'lumber_cabin', 'veranda_wood',
               'dai_stilt', 'brick_dai', 'dai_compound'],
      fauna: ['pheasant', 'loris', 'cattle', 'buffalo', 'chicken', 'dog', 'cat'],
      neighbors: ['ruili', 'mangshi', 'yingjiang'],
      travel: { ruili: 60, mangshi: 90, yingjiang: 130 },
      mapNote: '山地占比高，户撒在西北角。',
    },
    {
      id: 'yingjiang', name: '盈江', full: '盈江县',
      blurb: '大盈江穿城，坝子最宽，稻子一年两熟，象群偶尔从山上下到田里。',
      tone: { ground: '#CBB98C', groundAlt: '#B4A276', water: '#7FA2AC', sky: '#C0D6DE', fog: '#DAE4E8' },
      climate: { season: 'rain', rainMm: 1700, tempC: 22, foggy: true },
      peoples: ['傣族', '景颇族', '傈僳族', '汉族'],
      specialties: ['rice', 'sugarcane', 'banana', 'fish'],
      temple: { id: 'yunyan', name: '允燕佛塔', kind: 'daiTemple' },
      market: { id: 'yingjiangMarket', name: '盈江街子' },
      festivals: ['water', 'munao', 'kuoshi'],
      biomes: ['寨内', '坝区', '山地', '水边', '路边', '寺院'],
      houses: ['thatch_bamboo', 'tin_stilt', 'lumber_cabin', 'veranda_wood',
               'dai_stilt', 'brick_dai', 'dai_compound'],
      fauna: ['peacock', 'elephant', 'sambar', 'cattle', 'buffalo', 'chicken', 'duck', 'fish'],
      neighbors: ['longchuan', 'lianghe'],
      travel: { longchuan: 130, lianghe: 90 },
      mapNote: '坝子最宽，水域多，稻田连片。',
    },
    {
      id: 'lianghe', name: '梁河', full: '梁河县',
      blurb: '山路绕得人晕，葫芦丝就是从这一带传开的。',
      tone: { ground: '#BCAA84', groundAlt: '#A2916C', water: '#7894A0', sky: '#B8CED8', fog: '#D2DEE4' },
      climate: { season: 'rain', rainMm: 1450, tempC: 18, foggy: true },
      peoples: ['傣族', '阿昌族', '景颇族', '汉族'],
      specialties: ['gourdFlute', 'tea', 'husaKnife', 'bambooShoot'],
      temple: { id: 'nandian', name: '南甸宣抚司署', kind: 'tusiYamen' },
      market: { id: 'liangheMarket', name: '梁河街子' },
      festivals: ['aluwo', 'water', 'munao'],
      biomes: ['寨内', '山地', '路边', '水边', '寺院'],
      houses: ['thatch_bamboo', 'lumber_cabin', 'veranda_wood', 'dai_stilt', 'brick_dai'],
      fauna: ['pheasant', 'loris', 'cattle', 'chicken', 'dog', 'cat'],
      neighbors: ['mangshi', 'yingjiang'],
      travel: { mangshi: 110, yingjiang: 90 },
      mapNote: '山地为主，平地少，建房要挑台地。',
    },
    {
      id: 'myanmar', name: '木姐一侧', full: '缅甸木姐',
      blurb: '过一道口岸就是另一种街面：缅文招牌、笼基、金顶佛塔。',
      tone: { ground: '#C7B48C', groundAlt: '#B09E78', water: '#7C9AA2', sky: '#C6D6DA', fog: '#DAE2E4' },
      climate: { season: 'dry', rainMm: 900, tempC: 24, foggy: false },
      peoples: ['缅族', '掸族', '傣族'],
      specialties: ['jade', 'teak', 'thanaka'],
      temple: { id: 'musePaya', name: '木姐佛塔', kind: 'myanmarPaya' },
      market: { id: 'museMarket', name: '木姐口岸市场' },
      festivals: ['water'],
      biomes: ['寨内', '坝区', '路边', '寺院'],
      houses: ['tin_stilt', 'myanmar_villa', 'border_shophouse'],
      fauna: ['cattle', 'chicken', 'dog', 'cat'],
      neighbors: ['ruili'],
      travel: { ruili: 8 },
      locked: true,
      lockNote: '需口岸通行证解锁；首版不开放。',
      mapNote: '口岸对面，尺度小，作为远景与后续内容预留。',
    },
  ];

  const MAP = {};
  REGIONS.forEach(function (r) { MAP[r.id] = r; });

  function get(id) { return MAP[id] || null; }
  function list(opts) {
    const o = opts || {};
    return REGIONS.filter(function (r) { return o.includeLocked || !r.locked; });
  }
  function canTravel(fromId, toId) {
    const a = MAP[fromId], b = MAP[toId];
    if (!a || !b) return { ok: false, reason: '地区不存在' };
    if (b.locked) return { ok: false, reason: b.lockNote || '尚未开放' };
    if (a.neighbors.indexOf(toId) < 0) return { ok: false, reason: '两地不相邻' };
    return { ok: true, days: Math.max(1, Math.round((a.travel[toId] || 100) / 80)) };
  }

  /** 交叉校验：地区引用的房型/动物/物品/节庆是否都存在 */
  function validate() {
    const bad = [];
    REGIONS.forEach(function (r) {
      if (root.NXHouses) {
        r.houses.forEach(function (h) {
          if (!root.NXHouses.STYLE_MAP[h]) bad.push(r.id + ' 引用了不存在的房型 ' + h);
        });
      }
      if (root.NXFauna) {
        r.fauna.forEach(function (f) {
          if (!root.NXFauna.MAP[f]) bad.push(r.id + ' 引用了不存在的动物 ' + f);
        });
      }
      if (root.NXItems) {
        r.specialties.forEach(function (i) {
          if (!root.NXItems.MAP[i]) bad.push(r.id + ' 引用了不存在的物品 ' + i);
        });
      }
      if (root.NXWeather) {
        r.festivals.forEach(function (f) {
          const hit = root.NXWeather.FESTIVALS.some(function (x) { return x.id === f; });
          if (!hit) bad.push(r.id + ' 引用了不存在的节庆 ' + f);
        });
      }
      if (root.NXFlora) {
        r.biomes.forEach(function (b) {
          if (root.NXFlora.BIOMES.indexOf(b) < 0) bad.push(r.id + ' 引用了不存在的生境 ' + b);
        });
      }
      r.neighbors.forEach(function (n) {
        if (!MAP[n]) bad.push(r.id + ' 的邻区 ' + n + ' 不存在');
      });
    });
    return bad;
  }

  root.NXRegions = { REGIONS: REGIONS, MAP: MAP, get: get, list: list, canTravel: canTravel, validate: validate };

  C.definePack({
    id: 'regions', name: '地区包', version: 1, saveNs: 'regions',
    defaults: { current: 'ruili', visited: ['ruili'], unlocked: ['ruili'] },
    requires: ['flora'],
    data: { regions: REGIONS },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
