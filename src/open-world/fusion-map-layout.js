import RuiLiSource from './vendor/ruili-map-data.cjs';

export const FUSION_MAP_VERSION = 'ruili-20261117-160u';
const clone = value => JSON.parse(JSON.stringify(value));
const finitePoint = point => point && Number.isFinite(point.x) && Number.isFinite(point.z);
const compact = name => String(name || '').replace(/\s/g, '');

const PLACE_IDS = {
  '瑞丽（勐卯）':'mengmao', '姐勒金塔':'jiele-pagoda', '弄莫湖':'nongmo-lake',
  '姐告':'jiegao', '畹町':'wanding', '弄岛':'nongdao', '莫里瀑布':'moli-waterfall',
  '独树成林':'single-tree-forest', '莫里温泉':'moli-hot-spring', '雨林瀑布':'rainforest-waterfall',
  '姐告桥·古渡':'jiegao-crossing', '喊沙':'hansha', '一寨两国':'one-village-two-countries',
  '大等喊':'dadenghan', '湖畔':'hupan', '湖南':'hunan', '塔下':'taxia', '塔麓':'talu',
  '江畔':'jiangpan', '弄岛江畔':'nongdao-jiangpan', '河谷':'hegu', '上河谷':'shanghegu',
  '坝田':'batian', '莫里山麓':'moli-foothill', '芒令':'mangling',
};
const RIVER_IDS = { '瑞丽江':'ruili-river', '南宛河':'nanwan-river', '团结大沟':'tuanjie-ditch', '莫里河':'moli-river' };
const ZONE_IDS = {
  '勐卯坝子':'mengmao-basin', '北部山地':'north-mountains', '莫里山':'moli-mountain',
  '莫里雨林':'moli-rainforest', '金塔山':'jiele-hill', '江南山地（对岸）':'south-bank-mountains',
  '西部林地':'west-forest', '东部林地':'east-forest', '西北丘陵':'northwest-hills',
};
const ROAD_IDS = {
  'east-road':'east-trail', 'west-river-road':'west-riverside', 'jiegan-road':'jie-gao-road',
  'hupan-road':'hupan-village-road', 'mangling-road':'mangling-village-road',
  'nongdao-river-road':'nongdao-jiangpan-road',
};
const REFERENCE_IDS = {
  '集市':'market', '大厅':'hall', '水晶':'crystal', '姐勒金塔':'jiele-pagoda',
  '弄莫湖':'nongmo-lake', '独树成林':'single-tree-forest', '湖畔村原点':'hupan-origin', '瑞丽渡口':'ruili-ferry',
};

/** Keep Muse's source untouched; IDs and gameplay anchors belong to the host. */
export function createFusionMapLayout(source = RuiLiSource) {
  const map = clone(source);
  const assignIds = (items, names, prefix) => items.map(item => {
    const id = names[compact(item.name)] || item.id;
    if (!id) throw new Error(`Unmapped ${prefix}: ${item.name}`);
    return { ...item, id };
  });
  map.places = assignIds(map.places, PLACE_IDS, 'place');
  map.rivers = assignIds(map.rivers, RIVER_IDS, 'river');
  map.terrainZones = assignIds(map.terrainZones, ZONE_IDS, 'terrain');
  map.referenceAnchors = assignIds(map.referenceAnchors, REFERENCE_IDS, 'reference');
  map.waterBodies = map.waterBodies.map(water => ({ ...water, id: PLACE_IDS[compact(water.name)] || water.id, shape: water.shape || 'ellipse' }));
  map.roads = map.roads.map(road => ({ ...road, sourceId:road.id, id:ROAD_IDS[road.id] || road.id,
    ends:(road.ends || []).map((end, i) => typeof end === 'string'
      ? { at:clone(road.points[i === 0 ? 0 : road.points.length - 1]), label:end } : end) }));
  map.meta = { ...map.meta, id:FUSION_MAP_VERSION, name:map.meta.name || map.meta.title, unitsPerKilometre:160 };
  const elements = Object.fromEntries(map.elements.map(element => [element.id, element]));
  for (const id of ['mianmian-pasture','reserved-homestead','shansi-temple']) {
    if (!elements[id]) throw new Error(`Missing RuiLi anchor: ${id}`);
  }
  const pen = clone(elements['mianmian-pasture'].center);
  const home = clone(elements['reserved-homestead'].center);
  const jiele = clone(elements['shansi-temple'].landmark);
  // RuiLi 总佛寺 is a separate host scene, never a relabelled Jiele pagoda.
  const temple = { x:-470, z:-35 };
  const spawn = { x:(elements['mianmian-pasture'].bounds.maxX + elements['reserved-homestead'].bounds.minX) / 2, z:76 };
  return { id:FUSION_MAP_VERSION, map, elements, anchors:{ pen, home, jiele, temple, spawn } };
}

export const FUSION_MAP_LAYOUT = createFusionMapLayout();

const LEGACY_ANCHORS = [
  ['home',-76,-8,-518,48], ['pen',-118,-2,-560,48], ['temple',-50,-65,-470,-35],
  ['jiele',152,-118,280,-320], ['mengmao',0,2,0,0], ['lake',-144,60,-560,120],
  ['jiegao',16,246,60,340], ['wanding',648,58,3840,160], ['nongdao',-560,150,-2400,300],
  ['moli',430,-260,1700,-1500], ['single-tree',128,26,1300,420], ['hot-spring',452,-238,1850,-1380],
  ['rainforest',-158,-118,-800,-700], ['hansha',-280,118,-1280,220],
  ['one-village',-380,132,-1760,260], ['dadenghan',-470,140,-2080,280],
  ['hupan',-64,66,-500,84], ['hunan',-210,130,-560,178], ['taxia',66,-52,280,-255],
  ['talu',196,-72,430,-310], ['jiangpan',-336,92,-900,205], ['nongdao-jiangpan',-500,108,-2250,272],
  ['hegu',-48,-140,320,-350], ['shanghegu',120,-300,480,-1100], ['batian',300,60,1100,60],
  ['moli-foothill',300,-190,950,-780], ['mangling',190,92,450,-55],
];

/** No global scale exists: Muse geographically repositioned individual places. */
export function mapLegacyFusionPoint(point) {
  if (!finitePoint(point)) throw new TypeError('Legacy map point must be finite');
  const nearest = LEGACY_ANCHORS.map(anchor => ({ anchor, distance:Math.hypot(point.x-anchor[1],point.z-anchor[2]) }))
    .sort((a,b) => a.distance-b.distance).slice(0,4);
  if (nearest[0].distance < 12) {
    const a=nearest[0].anchor; return { x:point.x+a[3]-a[1], z:point.z+a[4]-a[2] };
  }
  let dx=0,dz=0,total=0;
  for (const {anchor:a,distance} of nearest) {
    const weight=1/(distance*distance); dx+=(a[3]-a[1])*weight; dz+=(a[4]-a[2])*weight; total+=weight;
  }
  return { x:point.x+dx/total, z:point.z+dz/total };
}

function migrationError(code) { const error=new Error(code); error.code=code; return error; }
function accepted(result) { return result === true || result?.ok === true; }
function translate(point, delta) { return { ...point, x:point.x+delta.x, z:point.z+delta.z }; }

/** Pure, idempotent migration. Never edits money, inventory, clocks or the input. */
export function migrateFusionMapState(state, { isSafePoint, checkPlacement } = {}) {
  if (!state || state.version !== 1) throw migrationError('FUSION_MAP_UNSUPPORTED_STATE');
  const next=clone(state);
  if (state.mapVersion === FUSION_MAP_VERSION) return next;
  if (state.mapVersion != null) throw migrationError('FUSION_MAP_UNSUPPORTED_VERSION');
  if (!finitePoint(state.player) || state.home && !finitePoint(state.home)) throw migrationError('FUSION_MAP_INVALID_POSITION');
  let homeDelta=null;
  if (state.home) {
    // Preserve deliberate placement within the original reserved neighbourhood.
    const inReserved = state.home.x>=-91 && state.home.x<=-61 && state.home.z>=-24 && state.home.z<=8;
    const home=inReserved?{x:state.home.x-442,z:state.home.z+56}:mapLegacyFusionPoint(state.home);
    if (checkPlacement && !accepted(checkPlacement(home))) throw migrationError('FUSION_MAP_HOME_BLOCKED');
    homeDelta={x:home.x-state.home.x,z:home.z-state.home.z};
    next.home=translate(state.home,homeDelta);
  }
  const p=state.player;
  let mappedPlayer;
  if (homeDelta && Math.hypot(p.x-state.home.x,p.z-state.home.z)<=38) mappedPlayer=translate(p,homeDelta);
  else {
    const local=LEGACY_ANCHORS.slice(1,4).find(a => Math.hypot(p.x-a[1],p.z-a[2]) <= (a[0]==='pen'?30:a[0]==='jiele'?35:24));
    mappedPlayer=local?translate(p,{x:local[3]-local[1],z:local[4]-local[2]}):{...p,...mapLegacyFusionPoint(p)};
  }
  if (isSafePoint && !accepted(isSafePoint(mappedPlayer))) throw migrationError('FUSION_MAP_POSITION_BLOCKED');
  next.player=mappedPlayer;
  next.sheep=(state.sheep || []).map(sheep => {
    if (!finitePoint(sheep)) throw migrationError('FUSION_MAP_INVALID_POSITION');
    const numeric=typeof sheep.id==='number'?sheep.id:/^sheep-\d+$/.test(sheep.id)?Number(sheep.id.slice(6)):NaN;
    if (numeric>=0&&numeric<11) return translate(sheep,{x:-442,z:50});
    if (numeric>=11&&homeDelta) return translate(sheep,homeDelta);
    return {...sheep,...mapLegacyFusionPoint(sheep)};
  });
  next.mapVersion=FUSION_MAP_VERSION;
  return next;
}
