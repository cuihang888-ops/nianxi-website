/*! 念西 · 物品与图鉴 / content-items.js
 * 只记录"见过/得到过"，不做交易。商城与支付由主项目负责。
 */
(function (root) {
  'use strict';
  const C = root.NXContent;
  if (!C) throw new Error('先加载 content-registry.js');

  const CATS = ['特产', '食材', '建材', '手工', '礼器', '作物'];

  const ITEMS = [
    { id: 'jade',        name: '翡翠',   cat: '特产', rarity: 5, source: '口岸 / 矿区', note: '赌石，一刀穷一刀富' },
    { id: 'rubberSheet', name: '胶块',   cat: '特产', rarity: 2, source: '橡胶林', note: '破晓割胶，凝成片' },
    { id: 'teak',        name: '柚木',   cat: '建材', rarity: 3, source: '山地', note: '耐腐，造船和家具都要' },
    { id: 'husaKnife',   name: '户撒刀', cat: '手工', rarity: 4, source: '户撒', note: '阿昌族打的，软硬两刃' },
    { id: 'gourdFlute',  name: '葫芦丝', cat: '手工', rarity: 3, source: '梁河', note: '一吹就是那支调子' },
    { id: 'silverware',  name: '银饰',   cat: '手工', rarity: 3, source: '集市', note: '项圈、腰带、耳坠' },
    { id: 'weaveCloth',  name: '织锦',   cat: '手工', rarity: 2, source: '景颇 / 阿昌', note: '筒裙和包头都用它' },
    { id: 'rice',        name: '稻谷',   cat: '作物', rarity: 1, source: '稻田', note: '一年两熟' },
    { id: 'sugarcane',   name: '甘蔗',   cat: '作物', rarity: 1, source: '坝区', note: '榨糖，也直接嚼' },
    { id: 'banana',      name: '芭蕉',   cat: '作物', rarity: 1, source: '寨边', note: '房前屋后都种' },
    { id: 'mango',       name: '芒果',   cat: '作物', rarity: 2, source: '坝区', note: '干季熟' },
    { id: 'jackfruit',   name: '菠萝蜜', cat: '作物', rarity: 2, source: '寨内', note: '一棵树够一家人吃' },
    { id: 'dendrobium',  name: '石斛',   cat: '特产', rarity: 4, source: '山地树干', note: '绑在树上养' },
    { id: 'coffeeBean',  name: '咖啡豆', cat: '作物', rarity: 2, source: '山地', note: '德宏种得不少' },
    { id: 'tea',         name: '茶叶',   cat: '作物', rarity: 2, source: '山地', note: '回甘重' },
    { id: 'cardamom',    name: '草果',   cat: '特产', rarity: 3, source: '山地', note: '炖肉的香料' },
    { id: 'bambooShoot', name: '竹笋',   cat: '食材', rarity: 1, source: '竹林', note: '雨季一场雨一层笋' },
    { id: 'fish',        name: '鱼',     cat: '食材', rarity: 1, source: '江边', note: '酸笋煮鱼是家常' },
    { id: 'thanaka',     name: '檀那卡', cat: '特产', rarity: 2, source: '缅方', note: '抹在脸上的黄粉' },
    { id: 'incense',     name: '香',     cat: '礼器', rarity: 1, source: '寺院', note: '进殿先点一支' },
    { id: 'flower',      name: '供花',   cat: '礼器', rarity: 1, source: '寺院 / 寨内', note: '缅桂花、莲花' },
    { id: 'waterJar',    name: '水缸',   cat: '建材', rarity: 2, source: '窑口', note: '院子里常年备着' },
    { id: 'tileDark',    name: '黑瓦',   cat: '建材', rarity: 2, source: '瓦窑', note: '傣式屋顶用' },
    { id: 'bamboo',      name: '竹材',   cat: '建材', rarity: 1, source: '竹林', note: '搭楼、编器、做篱' },
    { id: 'timber',      name: '木料',   cat: '建材', rarity: 1, source: '林地', note: '清林时顺带' },
  ];

  const MAP = {};
  ITEMS.forEach(function (i) { MAP[i.id] = i; });

  function byCat(cat) { return ITEMS.filter(function (i) { return i.cat === cat; }); }
  function get(id) { return MAP[id] || null; }

  /* ---------- 图鉴状态 ---------- */
  function emptyCodex() { return { seen: {}, got: {} }; }

  /** 记录一次目击或获得。state 是 content-registry 的 ns('items') 对象 */
  function record(state, itemId, how) {
    if (!MAP[itemId]) return false;
    const s = state || emptyCodex();
    if (!s.seen) s.seen = {};
    if (!s.got) s.got = {};
    const now = (s.seen[itemId] || 0) + 1;
    s.seen[itemId] = now;
    if (how === 'got') s.got[itemId] = (s.got[itemId] || 0) + 1;
    return true;
  }

  function progress(state) {
    const s = state || emptyCodex();
    const seen = Object.keys(s.seen || {}).length;
    const got = Object.keys(s.got || {}).length;
    return {
      seen: seen, got: got, total: ITEMS.length,
      seenPct: Math.round(seen / ITEMS.length * 100),
      gotPct: Math.round(got / ITEMS.length * 100),
      byCat: CATS.map(function (c) {
        const list = byCat(c);
        const g = list.filter(function (i) { return s.got && s.got[i.id]; }).length;
        return { cat: c, got: g, total: list.length };
      }),
    };
  }

  function validate() {
    const bad = [];
    const seen = {};
    ITEMS.forEach(function (i) {
      if (seen[i.id]) bad.push('物品 id 重复: ' + i.id);
      seen[i.id] = 1;
      if (CATS.indexOf(i.cat) < 0) bad.push(i.id + ' 的分类未定义: ' + i.cat);
      if (i.rarity < 1 || i.rarity > 5) bad.push(i.id + ' 稀有度越界');
    });
    return bad;
  }

  root.NXItems = {
    ITEMS: ITEMS, MAP: MAP, CATS: CATS, get: get, byCat: byCat,
    emptyCodex: emptyCodex, record: record, progress: progress, validate: validate,
  };

  C.definePack({
    id: 'items', name: '物品与图鉴', version: 1, saveNs: 'items',
    defaults: { seen: {}, got: {} },
    data: { items: ITEMS },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
