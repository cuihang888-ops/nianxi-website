/*! 念西 · 地形与选址 / content-terrain.js
 * 只管两件事：地形允不允许、钱够不够。临路、等级、任务一律不作门槛。
 */
(function (root) {
  'use strict';
  const C = root.NXContent;
  if (!C) throw new Error('先加载 content-registry.js');

  const TERRAIN = {
    flat:   { id: 'flat',   name: '平地', build: true,  clear: 0,   walk: true,  color: '#C9B183' },
    paddy:  { id: 'paddy',  name: '稻田', build: true,  clear: 180, walk: true,  color: '#8FA84E', note: '改土需付费' },
    slope:  { id: 'slope',  name: '坡地', build: true,  clear: 0,   walk: true,  color: '#B79E6E', costMul: 1.15, note: '坡地工价高' },
    forest: { id: 'forest', name: '林地', build: true,  clear: 260, walk: true,  color: '#4E6B3C', note: '需先清林' },
    shore:  { id: 'shore',  name: '河滩', build: true,  clear: 120, walk: true,  color: '#CDBB94' },
    water:  { id: 'water',  name: '水域', build: false, clear: 0,   walk: false, color: '#7E9EA8' },
    road:   { id: 'road',   name: '村道', build: false, clear: 0,   walk: true,  color: '#A89880' },
    temple: { id: 'temple', name: '寺院地', build: false, clear: 0, walk: true,  color: '#C8A96E' },
    market: { id: 'market', name: '集市地', build: false, clear: 0, walk: true,  color: '#B08858' },
    cliff:  { id: 'cliff',  name: '崖壁', build: false, clear: 0,   walk: false, color: '#8A7A62' },
  };

  function defOf(kind) { return TERRAIN[kind] || TERRAIN.flat; }

  /** 世界矩形 → 覆盖的格子 */
  function footprintCells(x, y, w, d, cell) {
    const c = cell || 2;
    const i0 = Math.floor(x / c), i1 = Math.ceil((x + w) / c) - 1;
    const j0 = Math.floor(y / c), j1 = Math.ceil((y + d) / c) - 1;
    const out = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) out.push({ i: i, j: j });
    return out;
  }

  /** 世界坐标吸附到格心 */
  function snap(x, y, cell) {
    const c = cell || 2;
    return { x: (Math.floor(x / c) + 0.5) * c, y: (Math.floor(y / c) + 0.5) * c };
  }

  /**
   * 选址报价与判定。
   * @param {object} o { styleId, tier, x, y, cell, funds, getTerrain(i,j)->kind, getRoad?(i,j)->bool }
   * @return {ok, reason, breakdown:{build,clear,total}, short, cells, roadBonus, warnings}
   */
  function canPlace(o) {
    const H = root.NXHouses;
    const style = H && H.STYLE_MAP[o.styleId];
    if (!style) return { ok: false, reason: '未知房型', breakdown: { build: 0, clear: 0, total: 0 } };

    const tier = Math.max(0, Math.min(2, o.tier | 0));
    const cell = o.cell || 2;
    const cells = footprintCells(o.x, o.y, style.footprint.w, style.footprint.d, cell);

    const blocked = [];
    let clear = 0, mul = 1;
    const seen = {};
    cells.forEach(function (c) {
      const kind = o.getTerrain ? o.getTerrain(c.i, c.j) : 'flat';
      const d = defOf(kind);
      if (!d.build) blocked.push(d.name);
      clear += d.clear;
      if (d.costMul) mul = Math.max(mul, d.costMul);
      seen[kind] = (seen[kind] || 0) + 1;
    });

    const build = Math.round(style.costs[tier] * mul);
    const total = build + clear;
    const funds = typeof o.funds === 'number' ? o.funds : 0;

    if (blocked.length) {
      const uniq = blocked.filter(function (v, i, a) { return a.indexOf(v) === i; });
      return { ok: false, reason: '此处不宜建房：' + uniq.join('、'),
               breakdown: { build: build, clear: clear, total: total }, cells: cells };
    }
    if (funds < total) {
      return { ok: false, reason: '安币不足', short: total - funds,
               breakdown: { build: build, clear: clear, total: total }, cells: cells };
    }

    // 临路只给折扣提示，不作门槛
    let roadBonus = 0;
    if (typeof o.getRoad === 'function') {
      const edge = cells.filter(function (c) {
        return o.getRoad(c.i - 1, c.j) || o.getRoad(c.i + 1, c.j) ||
               o.getRoad(c.i, c.j - 1) || o.getRoad(c.i, c.j + 1);
      });
      if (edge.length) roadBonus = 0.05;
    }

    return { ok: true, reason: '', breakdown: { build: build, clear: clear, total: total },
             cells: cells, roadBonus: roadBonus, terrain: seen };
  }

  /** 玩家自己修路的价钱（可选玩法，不影响能否安家） */
  const ROAD_COST_PER_CELL = 90;
  function roadQuote(cellCount, terrainKinds) {
    let n = 0;
    (terrainKinds || []).forEach(function (k) { if (k === 'water' || k === 'cliff') n++; });
    return { ok: n === 0, cost: cellCount * ROAD_COST_PER_CELL,
             reason: n ? '水与崖不能修路' : '' };
  }

  function validate() {
    const bad = [];
    Object.keys(TERRAIN).forEach(function (k) {
      const t = TERRAIN[k];
      if (typeof t.build !== 'boolean') bad.push(k + ' 缺少 build');
      if (typeof t.walk !== 'boolean') bad.push(k + ' 缺少 walk');
    });
    return bad;
  }

  root.NXTerrain = {
    TERRAIN: TERRAIN, defOf: defOf, footprintCells: footprintCells, snap: snap,
    canPlace: canPlace, roadQuote: roadQuote, ROAD_COST_PER_CELL: ROAD_COST_PER_CELL,
    validate: validate,
  };

  C.definePack({
    id: 'terrain', name: '地形与选址', version: 1, saveNs: 'terrain',
    defaults: { roads: [], cleared: [] },
    requires: ['regions'],
    data: { terrain: TERRAIN },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
