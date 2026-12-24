/** Muse a4cd210, 2026-11-18. Native platform adaptation; original art/gameplay retained. */
export function createVillageRuntime({canvas,createCanvas,createImage,storage,onNotice=()=>{}}){
let notice='',assetError='',saveError='',restoreData=null,inTransaction=false,blocked=false;

/* ===================== 0. 数据（真实瑞丽） ===================== */
const MAPDATA = {
 "bounds": {
  "height": 2700,
  "maxX": 4050,
  "maxZ": 750,
  "minX": -2650,
  "minZ": -1950,
  "width": 6700
 },
 "elements": [
  {
   "bounds": {
    "maxX": -545,
    "maxZ": 64,
    "minX": -575,
    "minZ": 32
   },
   "center": {
    "x": -560,
    "z": 48
   },
   "gate": {
    "side": "东",
    "x": -545,
    "z": 48
   },
   "id": "mianmian-pasture",
   "inside": {
    "水槽": {
     "x": -566,
     "z": 59
    },
    "羊棚": {
     "d": 6,
     "w": 9,
     "x": -569,
     "z": 37
    },
    "草垛": {
     "x": -550,
     "z": 38
    },
    "食槽": {
     "x": -552,
     "z": 57
    }
   },
   "kind": "绵绵牧场羊圈",
   "note": "弄莫湖北岸草甸，瑞丽大道北侧；南缘距湖岸线约 16–17，南缘距大道中心线约 9–10；东门接牧场路"
  },
  {
   "bounds": {
    "maxX": -503,
    "maxZ": 64,
    "minX": -533,
    "minZ": 32
   },
   "center": {
    "x": -518,
    "z": 48
   },
   "id": "reserved-homestead",
   "kind": "预留宅地（空地）",
   "note": "羊圈以东，隔 12 宽牧场路；南缘距瑞丽大道中心线约 8–9；留空待用户建房（30×32 ≈ 190×200 米）"
  },
  {
   "gate": {
    "x": 282,
    "z": -303
   },
   "id": "shansi-temple",
   "inside": {
    "大殿": {
     "d": 11,
     "w": 24,
     "x": 282,
     "z": -327
    },
    "金塔": {
     "x": 268,
     "z": -314
    },
    "钟亭": {
     "d": 6,
     "w": 6,
     "x": 295,
     "z": -311
    }
   },
   "kind": "山寺（姐勒金塔处）",
   "landmark": {
    "x": 280,
    "z": -320
   },
   "note": "台地 44×34 以金塔点为中心；南门接塔下路末端 (282,−303)",
   "precinct": {
    "bounds": {
     "maxX": 302,
     "maxZ": -303,
     "minX": 258,
     "minZ": -337
    },
    "center": {
     "x": 280,
     "z": -320
    }
   }
  },
  {
   "id": "lakeshore-path",
   "kind": "湖岸小径",
   "note": "羊圈西南角下至弄莫湖北岸的小径（示意）",
   "points": [
    [
     -572,
     64
    ],
    [
     -573,
     72
    ],
    [
     -574,
     79
    ]
   ]
  }
 ],
 "meta": {
  "description": "按真实地理比例重排：1 公里 ≈ 160 游戏单位，勐卯城区为原点 (0,0)，x+ 向东、z+ 向南。弄莫湖 144×80（约 0.9×0.5 公里）；瑞丽江宽约 55（约 340 米）。人文尺度不变：羊圈/宅地 30×32（约 190×200 米），寺台 44×34，大道宽约 7。位置为大概地理落位，非测绘坐标。",
  "generatedAt": "2026-11-17",
  "proportion": "1 km ≈ 160 units",
  "scaledAt": "2026-11-17（真实比例重排，supersedes ×4 放大）",
  "title": "瑞丽纯地图 · 地理底图（真实比例版）"
 },
 "places": [
  {
   "name": "瑞丽（勐卯）",
   "tier": "主要",
   "x": 0,
   "z": 0
  },
  {
   "name": "姐勒金塔",
   "tier": "主要",
   "x": 280,
   "z": -320
  },
  {
   "name": "弄莫湖",
   "tier": "主要",
   "x": -560,
   "z": 120
  },
  {
   "name": "姐告",
   "tier": "主要",
   "x": 60,
   "z": 340
  },
  {
   "name": "畹町",
   "tier": "主要",
   "x": 3840,
   "z": 160
  },
  {
   "name": "弄岛",
   "tier": "主要",
   "x": -2400,
   "z": 300
  },
  {
   "name": "莫里瀑布",
   "tier": "主要",
   "x": 1700,
   "z": -1500
  },
  {
   "name": "独树成林",
   "tier": "主要",
   "x": 1300,
   "z": 420
  },
  {
   "name": "莫里温泉",
   "tier": "次要",
   "x": 1850,
   "z": -1380
  },
  {
   "name": "雨林瀑布",
   "tier": "次要",
   "x": -800,
   "z": -700
  },
  {
   "name": "姐告桥·古渡",
   "tier": "次要",
   "x": 40,
   "z": 300
  },
  {
   "name": "喊沙",
   "tier": "次要",
   "x": -1280,
   "z": 220
  },
  {
   "name": "一寨两国",
   "tier": "次要",
   "x": -1760,
   "z": 260
  },
  {
   "name": "大等喊",
   "tier": "次要",
   "x": -2080,
   "z": 280
  },
  {
   "name": "湖畔",
   "tier": "次要",
   "x": -500,
   "z": 84
  },
  {
   "name": "湖南",
   "tier": "次要",
   "x": -560,
   "z": 178
  },
  {
   "name": "塔下",
   "tier": "次要",
   "x": 280,
   "z": -255
  },
  {
   "name": "塔麓",
   "tier": "次要",
   "x": 430,
   "z": -310
  },
  {
   "name": "江畔",
   "tier": "次要",
   "x": -900,
   "z": 205
  },
  {
   "name": "弄岛江畔",
   "tier": "次要",
   "x": -2250,
   "z": 272
  },
  {
   "name": "河谷",
   "tier": "次要",
   "x": 320,
   "z": -350
  },
  {
   "name": "上河谷",
   "tier": "次要",
   "x": 480,
   "z": -1100
  },
  {
   "name": "坝田",
   "tier": "次要",
   "x": 1100,
   "z": 60
  },
  {
   "name": "莫里山麓",
   "tier": "次要",
   "x": 950,
   "z": -780
  },
  {
   "name": "芒令",
   "tier": "次要",
   "x": 450,
   "z": -55
  }
 ],
 "referenceAnchors": [
  {
   "name": "集市",
   "x": 0,
   "z": 10
  },
  {
   "name": "大厅",
   "x": -30,
   "z": -10
  },
  {
   "name": "水晶",
   "x": 8,
   "z": 12
  },
  {
   "name": "姐勒金塔",
   "x": 280,
   "z": -320
  },
  {
   "name": "弄莫湖",
   "x": -560,
   "z": 120
  },
  {
   "name": "独树成林",
   "x": 1300,
   "z": 420
  },
  {
   "name": "湖畔村原点",
   "x": -500,
   "z": 84
  },
  {
   "name": "瑞丽渡口",
   "x": 30,
   "z": 235
  }
 ],
 "rivers": [
  {
   "name": "瑞丽江",
   "points": [
    [
     4050,
     210
    ],
    [
     3200,
     195
    ],
    [
     2400,
     225
    ],
    [
     1600,
     255
    ],
    [
     1000,
     268
    ],
    [
     700,
     278
    ],
    [
     300,
     272
    ],
    [
     0,
     275
    ],
    [
     -300,
     278
    ],
    [
     -700,
     282
    ],
    [
     -1280,
     270
    ],
    [
     -1760,
     285
    ],
    [
     -2080,
     300
    ],
    [
     -2400,
     325
    ],
    [
     -2650,
     345
    ]
   ],
   "width": 55
  },
  {
   "name": "南宛河",
   "points": [
    [
     520,
     -1950
    ],
    [
     500,
     -1600
    ],
    [
     480,
     -1100
    ],
    [
     520,
     -700
    ],
    [
     560,
     -300
    ],
    [
     620,
     50
    ],
    [
     700,
     278
    ]
   ],
   "width": 20
  },
  {
   "name": "团结大沟",
   "points": [
    [
     -495,
     152
    ],
    [
     -350,
     205
    ],
    [
     -150,
     245
    ],
    [
     0,
     272
    ]
   ],
   "width": 8
  },
  {
   "name": "莫里河",
   "points": [
    [
     1750,
     -1450
    ],
    [
     1600,
     -1000
    ],
    [
     1450,
     -600
    ],
    [
     1300,
     -200
    ],
    [
     1150,
     100
    ],
    [
     1000,
     262
    ]
   ],
   "width": 14
  }
 ],
 "roads": [
  {
   "ends": [
    "往缅甸",
    "往芒市"
   ],
   "id": "ruili-avenue",
   "level": "trunk",
   "name": "瑞丽大道",
   "note": "东西主干（G320 走廊）：西经弄岛出境，东经畹町往芒市；城区段沿弄莫湖北岸擦过",
   "points": [
    [
     -2650,
     300
    ],
    [
     -2400,
     285
    ],
    [
     -2080,
     262
    ],
    [
     -1760,
     240
    ],
    [
     -1280,
     200
    ],
    [
     -900,
     150
    ],
    [
     -700,
     110
    ],
    [
     -640,
     80
    ],
    [
     -575,
     74
    ],
    [
     -500,
     72
    ],
    [
     -400,
     50
    ],
    [
     -150,
     18
    ],
    [
     0,
     8
    ],
    [
     300,
     20
    ],
    [
     700,
     40
    ],
    [
     1100,
     60
    ],
    [
     1600,
     90
    ],
    [
     2400,
     120
    ],
    [
     3200,
     145
    ],
    [
     3760,
     175
    ],
    [
     3840,
     160
    ],
    [
     4050,
     150
    ]
   ]
  },
  {
   "ends": [
    "",
    "往陇川"
   ],
   "id": "north-road",
   "level": "trunk",
   "name": "北线古道",
   "note": "沿南宛河西岸北上陇川方向",
   "points": [
    [
     0,
     8
    ],
    [
     150,
     -150
    ],
    [
     320,
     -350
    ],
    [
     450,
     -700
    ],
    [
     480,
     -1100
    ],
    [
     500,
     -1600
    ],
    [
     520,
     -1950
    ]
   ]
  },
  {
   "ends": [
    "",
    "往莫里"
   ],
   "id": "east-road",
   "level": "trunk",
   "name": "东线古道",
   "note": "东北向：经塔下、塔麓、莫里山麓上莫里瀑布",
   "points": [
    [
     0,
     8
    ],
    [
     180,
     -180
    ],
    [
     280,
     -255
    ],
    [
     430,
     -310
    ],
    [
     700,
     -500
    ],
    [
     950,
     -750
    ],
    [
     1250,
     -1050
    ],
    [
     1500,
     -1280
    ],
    [
     1700,
     -1480
    ]
   ]
  },
  {
   "ends": [
    "",
    "往缅甸"
   ],
   "id": "west-river-road",
   "level": "trunk",
   "name": "西线江畔道",
   "note": "沿瑞丽江北岸西行，经江畔、喊沙、一寨两国、大等喊至弄岛",
   "points": [
    [
     0,
     8
    ],
    [
     -200,
     120
    ],
    [
     -450,
     165
    ],
    [
     -700,
     200
    ],
    [
     -900,
     235
    ],
    [
     -1280,
     255
    ],
    [
     -1760,
     278
    ],
    [
     -2080,
     292
    ],
    [
     -2400,
     300
    ],
    [
     -2650,
     315
    ]
   ]
  },
  {
   "ends": [
    "",
    "往木姐"
   ],
   "id": "jiegan-road",
   "level": "trunk",
   "name": "姐告道",
   "note": "南下经姐告桥·古渡跨瑞丽江至姐告，再往木姐",
   "points": [
    [
     0,
     8
    ],
    [
     20,
     140
    ],
    [
     40,
     300
    ],
    [
     60,
     340
    ],
    [
     80,
     520
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "hupan-road",
   "level": "branch",
   "name": "湖畔村路",
   "note": "湖畔起，沿弄莫湖东岸、东南岸至湖南",
   "points": [
    [
     -640,
     80
    ],
    [
     -570,
     74
    ],
    [
     -500,
     84
    ],
    [
     -478,
     120
    ],
    [
     -500,
     160
    ],
    [
     -560,
     178
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "taxia-road",
   "level": "branch",
   "name": "塔下路",
   "note": "塔下村口北上山寺南门",
   "points": [
    [
     280,
     -255
    ],
    [
     285,
     -280
    ],
    [
     282,
     -303
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "dukou-road",
   "level": "branch",
   "name": "渡口路",
   "note": "城区南下瑞丽渡口（江北岸）",
   "points": [
    [
     10,
     60
    ],
    [
     20,
     150
    ],
    [
     30,
     235
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "mangling-road",
   "level": "branch",
   "name": "芒令村路",
   "note": "瑞丽大道向东北至芒令",
   "points": [
    [
     300,
     20
    ],
    [
     380,
     -20
    ],
    [
     450,
     -55
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "nongdao-river-road",
   "level": "branch",
   "name": "弄岛江畔村路",
   "note": "弄岛东至弄岛江畔",
   "points": [
    [
     -2400,
     300
    ],
    [
     -2320,
     285
    ],
    [
     -2250,
     272
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "pasture-lane",
   "level": "branch",
   "name": "牧场路",
   "note": "瑞丽大道北上：羊圈东门与预留宅地之间的村道",
   "points": [
    [
     -539,
     76
    ],
    [
     -539,
     64
    ],
    [
     -539,
     48
    ]
   ]
  },
  {
   "ends": [
    "",
    ""
   ],
   "id": "dushu-road",
   "level": "branch",
   "name": "独树村路",
   "note": "坝田南下，涉渡瑞丽江至独树成林",
   "points": [
    [
     1100,
     60
    ],
    [
     1180,
     220
    ],
    [
     1300,
     410
    ]
   ]
  }
 ],
 "terrainZones": [
  {
   "cx": 700.0,
   "cz": -30.0,
   "name": "勐卯坝子",
   "points": [
    [
     -2650,
     -560
    ],
    [
     -900,
     -620
    ],
    [
     200,
     -560
    ],
    [
     1500,
     -350
    ],
    [
     2900,
     -300
    ],
    [
     4050,
     -260
    ],
    [
     4050,
     430
    ],
    [
     2900,
     560
    ],
    [
     1500,
     470
    ],
    [
     300,
     430
    ],
    [
     -900,
     470
    ],
    [
     -2000,
     520
    ],
    [
     -2650,
     460
    ]
   ],
   "rx": 3350.0,
   "rz": 590.0,
   "shape": "polygon",
   "type": "坝子平原"
  },
  {
   "cx": 700.0,
   "cz": -1295.0,
   "name": "北部山地",
   "points": [
    [
     -2650,
     -1950
    ],
    [
     4050,
     -1950
    ],
    [
     4050,
     -900
    ],
    [
     2400,
     -820
    ],
    [
     900,
     -700
    ],
    [
     -300,
     -640
    ],
    [
     -1500,
     -700
    ],
    [
     -2650,
     -900
    ]
   ],
   "rx": 3350.0,
   "rz": 655.0,
   "shape": "polygon",
   "type": "山地"
  },
  {
   "cx": 1850.0,
   "cz": -1450.0,
   "name": "莫里山",
   "points": [
    [
     1050,
     -1950
    ],
    [
     2650,
     -1950
    ],
    [
     2600,
     -1050
    ],
    [
     1950,
     -950
    ],
    [
     1500,
     -1150
    ],
    [
     1200,
     -1500
    ]
   ],
   "rx": 800.0,
   "rz": 500.0,
   "shape": "polygon",
   "type": "山地"
  },
  {
   "cx": 1050.0,
   "cz": -850.0,
   "name": "莫里雨林",
   "points": [
    [
     700,
     -1150
    ],
    [
     1250,
     -1250
    ],
    [
     1450,
     -800
    ],
    [
     1250,
     -450
    ],
    [
     850,
     -500
    ],
    [
     650,
     -800
    ]
   ],
   "rx": 400.0,
   "rz": 400.0,
   "shape": "polygon",
   "type": "林地"
  },
  {
   "cx": 285.0,
   "cz": -325.0,
   "name": "金塔山",
   "points": [
    [
     130,
     -440
    ],
    [
     280,
     -465
    ],
    [
     430,
     -430
    ],
    [
     455,
     -320
    ],
    [
     400,
     -215
    ],
    [
     280,
     -185
    ],
    [
     160,
     -215
    ],
    [
     115,
     -320
    ]
   ],
   "rx": 170.0,
   "rz": 140.0,
   "shape": "polygon",
   "type": "丘陵"
  },
  {
   "cx": 700.0,
   "cz": 605.0,
   "name": "江南山地（对岸）",
   "points": [
    [
     -2650,
     470
    ],
    [
     -1200,
     500
    ],
    [
     200,
     460
    ],
    [
     1500,
     500
    ],
    [
     2900,
     590
    ],
    [
     4050,
     460
    ],
    [
     4050,
     750
    ],
    [
     -2650,
     750
    ]
   ],
   "rx": 3350.0,
   "rz": 145.0,
   "shape": "polygon",
   "type": "山地"
  },
  {
   "cx": -1150.0,
   "cz": -110.0,
   "name": "西部林地",
   "points": [
    [
     -1500,
     -350
    ],
    [
     -850,
     -300
    ],
    [
     -800,
     60
    ],
    [
     -1150,
     130
    ],
    [
     -1500,
     40
    ]
   ],
   "rx": 350.0,
   "rz": 240.0,
   "shape": "polygon",
   "type": "林地"
  },
  {
   "cx": 2100.0,
   "cz": -85.0,
   "name": "东部林地",
   "points": [
    [
     1750,
     -250
    ],
    [
     2350,
     -280
    ],
    [
     2450,
     60
    ],
    [
     1850,
     110
    ]
   ],
   "rx": 350.0,
   "rz": 195.0,
   "shape": "polygon",
   "type": "林地"
  },
  {
   "cx": -835.0,
   "cz": -785.0,
   "name": "西北丘陵",
   "points": [
    [
     -1250,
     -1050
    ],
    [
     -450,
     -1000
    ],
    [
     -420,
     -600
    ],
    [
     -900,
     -520
    ],
    [
     -1250,
     -700
    ]
   ],
   "rx": 415.0,
   "rz": 265.0,
   "shape": "polygon",
   "type": "丘陵"
  }
 ],
 "waterBodies": [
  {
   "cx": -560,
   "cz": 120,
   "name": "弄莫湖",
   "rx": 72,
   "rz": 40
  }
 ]
};
const UH_SRCS = [0,1,2,3,4].map(i=>`assets/village/art-${i}.png`);
const B = MAPDATA.bounds;
const RIVERS = MAPDATA.rivers;                       // {name,width,points[[x,z]..]}
const ROADS  = MAPDATA.roads.map(r => ({ ...r, w: r.level === "trunk" ? 11.5 : 5.2 }));
const PLACES = MAPDATA.places;
const ZONES  = MAPDATA.terrainZones;
const LAKES  = MAPDATA.waterBodies;                   // {name,cx,cz,rx,rz}
const ELEMS  = MAPDATA.elements.filter(e => e.bounds);
const SITES  = ["湖畔","湖南","塔下","塔麓","江畔","弄岛江畔","河谷","上河谷","坝田","莫里山麓","芒令"];

/* ===================== 1. 常量（经济以瑞丽宿主为准） ===================== */
const DAY_SEC = 300;                                  // 现实秒 → 游戏一天（同参考）
const START_MONEY = 1000;                             // 宿主确认：新档安家 1000 安币
const SAVE_KEY = "anheli-ruili-village-wechat-v1";                  // 本演示专用存档键
const SUN = (() => { const v = [-0.62, -0.78], L = Math.hypot(v[0], v[1]); return [v[0]/L, v[1]/L]; })();

const THEMES = {
  dawn : { light:[1.06,0.84,0.60], amb:[0.30,0.26,0.30], win:0.55, shK:1.9 },
  noon : { light:[1.00,0.99,0.95], amb:[0.20,0.21,0.26], win:0,    shK:1.0 },
  dusk : { light:[1.10,0.66,0.40], amb:[0.25,0.19,0.26], win:0.9,  shK:2.3 },
  night: { light:[0.30,0.40,0.62], amb:[0.07,0.09,0.17], win:1,    shK:0.7 }
};
const HAZE = { dawn:[236,206,178], noon:[214,224,216], dusk:[219,152,108], night:[20,30,50] };

/* 足迹为参考原值 ×3（瑞丽世界单位）；价格：宿主值优先，其余沿用参考演示值 */
const FOOT = {
  cottage: { w:14.5, d:12.0, h:2.7, cost:600, name:"木屋", sprite:0 },
  barn   : { w:20.0, d:15.0, h:3.3, cost:420, name:"谷仓", sprite:-1 },
  shed   : { w:8.0,  d:7.0,  h:2.0, cost:180, name:"棚",   sprite:1 },
  coop   : { w:12.0, d:9.0,  h:2.2, cost:250, name:"鸡舍", sprite:-1, pen:true, cap:6 },
  pen    : { w:21.0, d:15.0, h:0.5, cost:300, name:"围栏", sprite:-1, pen:true, cap:5 }
};
const BUILD_ORDER = ["cottage","barn","shed","coop","pen"];
const ANIMALS = {
  chicken: { name:"鸡", cost:140, good:"egg",  rate:8,  price:16, pen:"coop", r:1.1, col:[240,236,226] },
  pig    : { name:"猪", cost:180, good:"pork", rate:12, price:20, pen:"pen",  r:1.35, col:[214,170,168] },
  cow    : { name:"牛", cost:450, good:"milk", rate:10, price:30, pen:"pen",  r:1.95, col:[238,232,220] }
};
const ANIMAL_ORDER = ["chicken","pig","cow"];
const GOOD_NAME = { egg:"蛋", pork:"猪肉", milk:"奶" };
const SELL = { egg:16, pork:20, milk:30 };

/* 交通与测试（2026-11-18 用户定版）：步行放慢、远途只能用马、无任何传送 */
const WALK_SPD = 8;                                   // 步行速度（单位/秒）；旧值 62
const RIDE_SPD = 22;                                  // 骑行速度（单位/秒）
const HORSE_PRICE = 1200;                             // 宿主确认马价（陇川骏马 1200 安币）
const TEST_GRANT = 100000;                            // 测试金：每档限领一次，仅试玩测经济用

/* ===================== 2. 工具 ===================== */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function distSeg(px, pz, a, b) {
  const vx = b[0] - a[0], vz = b[1] - a[1];
  const L2 = vx * vx + vz * vz || 1;
  let t = ((px - a[0]) * vx + (pz - a[1]) * vz) / L2;
  t = clamp(t, 0, 1);
  const dx = px - (a[0] + vx * t), dz = pz - (a[1] + vz * t);
  return { d: Math.hypot(dx, dz), ang: Math.atan2(vz, vx) };
}
function distPolyline(pts, x, z) {
  let best = { d: 1e12, ang: 0 };
  for (let i = 1; i < pts.length; i++) {
    const s = distSeg(x, z, pts[i-1], pts[i]);
    if (s.d < best.d) best = s;
  }
  return best;
}
function pointInPoly(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function along(pts, frac) {
  let tot = 0; const segs = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1]); segs.push(l); tot += l; }
  let want = tot * frac, acc = 0;
  for (let i = 0; i < segs.length; i++) {
    if (acc + segs[i] >= want) { const t = segs[i] ? (want - acc) / segs[i] : 0;
      return { x: pts[i][0] + (pts[i+1][0]-pts[i][0]) * t, z: pts[i][1] + (pts[i+1][1]-pts[i][1]) * t,
               ang: Math.atan2(pts[i+1][1]-pts[i][1], pts[i+1][0]-pts[i][0]) }; }
    acc += segs[i];
  }
  const p = pts[pts.length - 1]; return { x: p[0], z: p[1], ang: 0 };
}

/* ===================== 3. 世界查询 ===================== */
function lakeNorm(x, z, pad) {
  const w = LAKES[0];
  const dx = (x - w.cx) / (w.rx + (pad || 0)), dz = (z - w.cz) / (w.rz + (pad || 0));
  return dx * dx + dz * dz;
}
function isWater(x, z, pad) {
  pad = pad || 0;
  if (lakeNorm(x, z, pad) < 1) return true;
  for (const r of RIVERS) if (distPolyline(r.points, x, z).d < r.width / 2 + pad) return true;
  return false;
}
function nearRoad(x, z) {
  let best = { d: 1e12, ang: 0 };
  for (const r of ROADS) {
    const s = distPolyline(r.points, x, z);
    const edge = s.d - r.w / 2;
    if (edge < best.d) best = { d: edge, ang: s.ang };
  }
  return best;
}
function zoneWeight(x, z) {           // 0.3 坝田 · 0.6 丘陵 · 1 山地/林地
  let w = 0.3;
  for (const zn of ZONES) {
    if (!pointInPoly(zn.points, x, z)) continue;
    if (zn.type === "山地" || zn.type === "林地") w = Math.max(w, 1);
    else if (zn.type === "丘陵") w = Math.max(w, 0.6);
  }
  return w;
}
const LANDMARK_BLOCK = { "瑞丽（勐卯）":0, "畹町":0, "弄岛":0, "姐告":0 };   // 城镇本身不设禁建圈
function landmarkDist(x, z) {
  let best = 1e12, name = "";
  for (const p of PLACES) {
    if (p.name in LANDMARK_BLOCK) continue;
    const r = SITES.includes(p.name) ? 45 : (p.tier === "主要" ? 95 : 55);
    const d = Math.hypot(p.x - x, p.z - z) - r;
    if (d < best) { best = d; name = p.name; }
  }
  return { d: best, name };
}
function inReserved(x, z, pad) {
  for (const e of ELEMS) {
    const b = e.bounds;
    if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return e;
  }
  return null;
}

/* ===================== 4. 光照（同参考） ===================== */
function lightAt(h) {
  const K = [[0,"night"],[4.5,"night"],[7,"dawn"],[10,"noon"],[15.5,"noon"],[18,"dusk"],[20.5,"dusk"],[22,"night"],[24,"night"]];
  let a = K[0], b = K[K.length - 1];
  for (let i = 1; i < K.length; i++) if (h <= K[i][0]) { a = K[i-1]; b = K[i]; break; }
  const t = b[0] === a[0] ? 0 : (h - a[0]) / (b[0] - a[0]);
  const A = THEMES[a[1]], B = THEMES[b[1]];
  const mix = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const mixS = (p, q) => p + (q - p) * t;
  return { light: mix(A.light, B.light), amb: mix(A.amb, B.amb), haze: mix(HAZE[a[1]], HAZE[b[1]]),
           win: mixS(A.win, B.win), shK: mixS(A.shK, B.shK) };
}
function shadeRGB(r, g, b, lit, L) {
  const k = 0.20 + 0.62 * Math.pow(lit, 0.85);
  return "rgb(" +
    clamp(Math.round(r * (L.amb[0] + L.light[0] * k)), 0, 255) + "," +
    clamp(Math.round(g * (L.amb[1] + L.light[1] * k)), 0, 255) + "," +
    clamp(Math.round(b * (L.amb[2] + L.light[2] * k)), 0, 255) + ")";
}
const SH = (rgb, lit, L) => shadeRGB(rgb[0], rgb[1], rgb[2], lit, L);
function groundTint(L) {              // 地面昼夜染色（近似参考的逐格着色）
  return [clamp(L.amb[0] + L.light[0] * 0.82, 0.08, 1),
          clamp(L.amb[1] + L.light[1] * 0.82, 0.08, 1),
          clamp(L.amb[2] + L.light[2] * 0.82, 0.08, 1)];
}

/* ===================== 5. OBB（同参考） ===================== */
function obbCorners(b) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang), hw = b.w / 2, hd = b.d / 2;
  return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u, v]) => [b.x + u * c - v * s, b.z + u * s + v * c]);
}
function obbOverlap(A, B, m) {
  const ca = obbCorners(A), cb = obbCorners(B);
  const axes = [[Math.cos(A.ang), Math.sin(A.ang)], [-Math.sin(A.ang), Math.cos(A.ang)],
                [Math.cos(B.ang), Math.sin(B.ang)], [-Math.sin(B.ang), Math.cos(B.ang)]];
  for (const [ax, ay] of axes) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of ca) { const d = p[0] * ax + p[1] * ay; if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (const p of cb) { const d = p[0] * ax + p[1] * ay; if (d < b0) b0 = d; if (d > b1) b1 = d; }
    if (a1 + m < b0 || b1 + m < a0) return false;
  }
  return true;
}
function hitOBB(px, pz, r, b) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang);
  const dx = px - b.x, dz = pz - b.z;
  const u = dx * c + dz * s, v = -dx * s + dz * c;
  const du = Math.max(0, Math.abs(u) - b.w / 2), dv = Math.max(0, Math.abs(v) - b.d / 2);
  return du * du + dv * dv < r * r;
}

/* ===================== 6. 世界生成（树/点缀屋/集市） ===================== */
let houses = [], trees = [], pens = [], animals = [], market = null;
const MARKET_POS = { x: -40, z: 70 };
const SPAWN = { x: -40, z: 118 };

function genWorld() {
  houses = []; trees = []; pens = []; animals = [];
  market = { kind: "stall", x: MARKET_POS.x, z: MARKET_POS.z, ang: 0, w: 17, d: 11.5, h: 3.4, isMarket: true };

  // 集市旁点缀屋（UH 精灵外观，仅装饰，已登记碰撞；不沿路铺满）
  const dress = [
    { kind: "cottage",   x: -128, z: -36, ang: 0.06 },
    { kind: "twostorey", x: 118,  z: -64, ang: -0.05 },
    { kind: "stonehouse",x: -185, z: 55,  ang: 0.12 },
    { kind: "cottage",   x: 150,  z: 88,  ang: -0.08 }
  ];
  const DSIZE = { cottage: FOOT.cottage, twostorey: { w: 14, d: 13 }, stonehouse: { w: 19, d: 12.5 } };
  for (const d of dress) {
    const s = DSIZE[d.kind];
    houses.push({ kind: d.kind, x: d.x, z: d.z, ang: d.ang, w: s.w, d: s.d, h: 3, dressing: true });
  }

  // ===== 城镇民居（UH 精灵景物房）：四镇沿街成巷 + 瑞丽大道三处农舍 =====
  // 仅外观、登记碰撞、不入存档（dressing）；村落基址保持空地，集市晒场与出生点留空。
  // 选址与玩家建造校验（placeError）同源：避水、路缘留距、地标禁建圈外、避预留地、互不重叠。
  function sceneCheck(b) {
    if (b.x < B.minX + 30 || b.z < B.minZ + 30 || b.x > B.maxX - 30 || b.z > B.maxZ - 30) return "edge";
    const c = Math.cos(b.ang), s = Math.sin(b.ang), hw = b.w / 2, hd = b.d / 2;
    const pts = [[0, 0], [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    for (const [u, v] of pts) {
      const px = b.x + u * c - v * s, pz = b.z + u * s + v * c;
      if (isWater(px, pz, 1)) return "water";
      if (nearRoad(px, pz).d < 2.5) return "road";
      if (inReserved(px, pz, 6)) return "reserved";
    }
    if (landmarkDist(b.x, b.z).d < 5) return "landmark";
    if (Math.hypot(b.x - MARKET_POS.x, b.z - MARKET_POS.z) < 58) return "market";
    if (Math.hypot(b.x - SPAWN.x, b.z - SPAWN.z) < 20) return "spawn";
    for (const h of houses) if (obbOverlap(b, h, 2.5)) return "overlap";
    if (obbOverlap(b, market, 3)) return "market";
    return null;
  }
  const SCENE_KIND_W = [["cottage", 0.45], ["twostorey", 0.75], ["stonehouse", 1.0]];
  function sceneKind(rnd) {
    const r = rnd();
    for (const [k, w] of SCENE_KIND_W) if (r < w) return k;
    return "cottage";
  }
  function plantCluster(cx, cz, R, target, band, seed, town) {
    const rnd = mulberry32(seed);
    let placed = 0, tries = 0;
    while (placed < target && tries < target * 90) {
      tries++;
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd()) * R;
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr * 0.85;
      const rd = nearRoad(x, z).d;
      if (rd < band[0] || rd > band[1]) continue;              // 沿街带：离路不远不近
      const kind = sceneKind(rnd);
      const base = DSIZE[kind], sc = 0.92 + rnd() * 0.18;
      const b = { kind, x: Math.round(x), z: Math.round(z), ang: (rnd() - 0.5) * 0.3,
                  w: base.w * sc, d: base.d * sc, h: 3, dressing: true, scenery: true, town };
      let nearOther = false;
      for (const h of houses) if (h.scenery && Math.hypot(h.x - b.x, h.z - b.z) < 15) { nearOther = true; break; }
      if (nearOther) continue;
      if (sceneCheck(b)) continue;
      houses.push(b); placed++;
    }
    return placed;
  }
  function plantRing(cx, cz, rMin, rMax, target, band, seed, town) {
    const rnd = mulberry32(seed);
    let placed = 0, tries = 0;
    while (placed < target && tries < target * 120) {
      tries++;
      const a = rnd() * 6.2832, rr = rMin + Math.sqrt(rnd()) * (rMax - rMin);
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr * 0.9;
      const rd = nearRoad(x, z).d;
      if (rd < band[0] || rd > band[1]) continue;
      const kind = sceneKind(rnd);
      const base = DSIZE[kind], sc = 0.92 + rnd() * 0.18;
      const b = { kind, x: Math.round(x), z: Math.round(z), ang: (rnd() - 0.5) * 0.3,
                  w: base.w * sc, d: base.d * sc, h: 3, dressing: true, scenery: true, town };
      let nearOther = false;
      for (const h of houses) if (h.scenery && Math.hypot(h.x - b.x, h.z - b.z) < 15) { nearOther = true; break; }
      if (nearOther) continue;
      if (sceneCheck(b)) continue;
      houses.push(b); placed++;
    }
    return placed;
  }
  plantCluster(-20, 55, 255, 18, [3, 36], 20261118, "mengmao");   // 勐卯：集市周边成街巷
  plantRing(MARKET_POS.x, MARKET_POS.z, 62, 150, 7, [3, 30], 20261125, "mengmao"); // 集市外圈加密：出生即见镇子
  plantCluster(-150, 130, 85, 4, [3, 55], 20261126, "mengmao");   // 集市西南后巷：江畔道与大沟之间的里弄
  plantCluster(3840, 150, 150, 9, [3, 34], 20261119, "wanding"); // 畹町
  plantCluster(-2400, 272, 130, 7, [3, 30], 20261120, "nongdao"); // 弄岛（江北岸）
  plantCluster(70, 368, 95, 7, [3, 30], 20261121, "jiegao");      // 姐告（江南岸）
  plantCluster(1600, 84, 62, 3, [3, 26], 20261122, "farm1");      // 大道农舍·东
  plantCluster(-1000, 148, 62, 3, [3, 26], 20261123, "farm2");    // 大道农舍·西
  plantCluster(2400, 112, 62, 3, [3, 26], 20261124, "farm3");     // 大道农舍·中东

  // 镇边白桦：围着民居点缀（UH 白桦精灵为主），同样避水/路/房/集市
  function sceneTree(x, z) {
    if (isWater(x, z, 7)) return false;
    if (nearRoad(x, z).d < 7) return false;
    if (landmarkDist(x, z).d < 4) return false;
    if (inReserved(x, z, 10)) return false;
    if (Math.hypot(x - MARKET_POS.x, z - MARKET_POS.z) < 58) return false;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 22) return false;
    for (const h of houses) if (Math.hypot(h.x - x, h.z - z) < 15) return false;
    for (const t of trees) if (Math.hypot(t.x - x, t.z - z) < 9) return false;
    return true;
  }
  const R3 = mulberry32(334455);
  const treeSpots = [[-20, 55, 250, 16], [3840, 150, 145, 8], [-2400, 272, 125, 7], [70, 368, 92, 6],
                     [1600, 84, 70, 3], [-1000, 148, 70, 3], [2400, 112, 70, 3]];
  for (const [tcx, tcz, tR, tn] of treeSpots) {
    let added = 0, tt = 0;
    while (added < tn && tt < tn * 60) {
      tt++;
      const a = R3() * 6.2832, rr = Math.sqrt(R3()) * tR;
      const x = tcx + Math.cos(a) * rr, z = tcz + Math.sin(a) * rr * 0.85;
      if (!sceneTree(x, z)) continue;
      const roll = R3();
      trees.push({ x, z, r: 6.5 + R3() * 4.5, kind: roll < 0.72 ? "birch" : "broad", hue: R3(), townTree: true });
      added++;
    }
  }

  // 树：确定性撒点，密于林地/山地，避水/路/地标/集市/预留地
  const R = mulberry32(445566);
  let tries = 0;
  while (trees.length < 560 && tries < 6000) {
    tries++;
    const x = B.minX + 30 + R() * (B.width - 60), z = B.minZ + 30 + R() * (B.height - 60);
    if (isWater(x, z, 7)) continue;
    if (nearRoad(x, z).d < 7) continue;
    if (Math.hypot(x - MARKET_POS.x, z - MARKET_POS.z) < 100) continue;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 24) continue;
    if (landmarkDist(x, z).d < 4) continue;
    if (inReserved(x, z, 14)) continue;
    let bad = false;
    for (const h of houses) if (Math.hypot(h.x - x, h.z - z) < 26) { bad = true; break; }
    if (bad) continue;
    const wgt = zoneWeight(x, z);
    if (R() > 0.16 + wgt * 0.84) continue;
    const roll = R();
    trees.push({ x, z, r: 6.5 + R() * 4.5, kind: roll < 0.55 ? "birch" : roll < 0.85 ? "broad" : "pine", hue: R() });
  }

  // 近镇林带加密：集市周边、瑞丽江北岸、弄莫湖岸（玩家主要活动区要有林子）
  const R2 = mulberry32(778899);
  const tryTree = (x, z) => {
    if (isWater(x, z, 7)) return false;
    if (nearRoad(x, z).d < 7) return false;
    if (Math.hypot(x - MARKET_POS.x, z - MARKET_POS.z) < 100) return false;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 24) return false;
    if (landmarkDist(x, z).d < 4) return false;
    if (inReserved(x, z, 14)) return false;
    for (const h of houses) if (Math.hypot(h.x - x, h.z - z) < 26) return false;
    const roll = R2();
    trees.push({ x, z, r: 6.5 + R2() * 4.5, kind: roll < 0.55 ? "birch" : roll < 0.85 ? "broad" : "pine", hue: R2() });
    return true;
  };
  let added = 0, t2 = 0;
  while (added < 120 && t2 < 4000) {
    t2++;
    const a = R2() * 6.2832, d = 110 + Math.pow(R2(), 0.8) * 700;
    if (tryTree(MARKET_POS.x + Math.cos(a) * d, MARKET_POS.z + Math.sin(a) * d * 0.8)) added++;
  }
  added = 0; t2 = 0;
  while (added < 48 && t2 < 4000) {
    t2++;
    const x = -2500 + R2() * 6300, z = 40 + R2() * 220;
    const rd = distPolyline(RIVERS[0].points, x, z).d;
    if (rd < 38 || rd > 100) continue;
    if (tryTree(x, z)) added++;
  }
  added = 0; t2 = 0;
  while (added < 18 && t2 < 900) {
    t2++;
    const a = R2() * 6.2832, rr = 1.18 + R2() * 0.4, w = LAKES[0];
    if (tryTree(w.cx + Math.cos(a) * w.rx * rr, w.cz + Math.sin(a) * w.rz * rr)) added++;
  }
}

/* ===================== 7. 地面瓦片（按纯地图画法烘焙） ===================== */
const TILE = 512, TSC = 2;                       // 512 单位/块，2 px/单位
const tileCache = new Map();
const GRASS_TONES = ["#8fc274", "#79b060", "#a5ce8a", "#9cc47c", "#86bd6d", "#d9d09c"];
const FLOWER_COLS = ["#F2A9C4", "#FFF3DC", "#F7D774", "#C3B2E8", "#F28BA8"];
const ROOFS = ["#c86f50", "#8697b0", "#d0835f", "#77879e", "#c9856a", "#93a5ba"];
const FONT = "\"Yuanti SC\",\"Hiragino Maru Gothic ProN\",\"PingFang SC\",\"Microsoft YaHei\",sans-serif";

function tileKey(ti, tj) { return ti + "," + tj; }
function getTile(ti, tj) {
  const k = tileKey(ti, tj);
  let c = tileCache.get(k);
  if (!c) {
    if(tileCache.size>=9){const first=tileCache.keys().next().value;const old=tileCache.get(first);old.width=0;old.height=0;tileCache.delete(first);}
    c = bakeTile(ti, tj);
    tileCache.set(k, c);
  }
  return c;
}
function softBlobW(g, x, z, rx, rz, color, a) {
  g.save();
  g.translate(x, z); g.scale(1, rz / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, color); gr.addColorStop(1, color);
  g.globalAlpha = a;
  g.fillStyle = gr;
  g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill();
  g.restore(); g.globalAlpha = 1;
}
function bakeTile(ti, tj) {
  const ox = B.minX + ti * TILE, oz = B.minZ + tj * TILE;
  const cv2 = createCanvas();
  cv2.width = TILE * TSC; cv2.height = TILE * TSC;
  const g = cv2.getContext("2d");
  g.setTransform(TSC, 0, 0, TSC, -ox * TSC, -oz * TSC);
  g.lineCap = "round"; g.lineJoin = "round";
  const inT = (x, z, m) => x > ox - m && x < ox + TILE + m && z > oz - m && z < oz + TILE + m;

  // 底草
  g.fillStyle = "#8ec274"; g.fillRect(ox, oz, TILE, TILE);
  // 地貌分区染色
  for (const zn of ZONES) {
    g.beginPath();
    zn.points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.closePath();
    if (zn.type === "山地") g.fillStyle = "rgba(103,146,88,0.88)";
    else if (zn.type === "林地") g.fillStyle = "rgba(94,148,82,0.66)";
    else if (zn.type === "丘陵") g.fillStyle = "rgba(170,166,106,0.38)";
    else g.fillStyle = "rgba(246,242,196,0.10)";
    g.fill();
  }
  // 草色斑块（90 单位晶格，跨瓦片连续）
  const lat = 90;
  for (let lx = Math.floor((ox - 130) / lat); lx <= Math.floor((ox + TILE + 130) / lat); lx++) {
    for (let lz = Math.floor((oz - 130) / lat); lz <= Math.floor((oz + TILE + 130) / lat); lz++) {
      const bx = lx * lat + hash2(lx, lz, 11) * 46, bz = lz * lat + hash2(lx, lz, 12) * 46;
      const br = 42 + hash2(lx, lz, 13) * 62;
      softBlobW(g, bx, bz, br, br * 0.7, GRASS_TONES[Math.floor(hash2(lx, lz, 14) * GRASS_TONES.length)], 0.16);
    }
  }
  // 细草色晶格（45 单位，叠出草甸的呼吸感；偶有暖黄）
  const lat2 = 45;
  for (let lx = Math.floor((ox - 60) / lat2); lx <= Math.floor((ox + TILE + 60) / lat2); lx++) {
    for (let lz = Math.floor((oz - 60) / lat2); lz <= Math.floor((oz + TILE + 60) / lat2); lz++) {
      const bx = lx * lat2 + hash2(lx, lz, 31) * 24, bz = lz * lat2 + hash2(lx, lz, 32) * 24;
      const br = 20 + hash2(lx, lz, 33) * 30;
      const warm = hash2(lx, lz, 34) > 0.78;
      softBlobW(g, bx, bz, br, br * 0.72, warm ? "#cfe08a" : GRASS_TONES[Math.floor(hash2(lx, lz, 35) * GRASS_TONES.length)], 0.10);
    }
  }
  // 林地/山地树斑纹理（30 单位晶格）
  for (let lx = Math.floor(ox / 30); lx <= Math.floor((ox + TILE) / 30); lx++) {
    for (let lz = Math.floor(oz / 30); lz <= Math.floor((oz + TILE) / 30); lz++) {
      const px = lx * 30 + hash2(lx, lz, 21) * 22, pz = lz * 30 + hash2(lx, lz, 22) * 22;
      const wgt = zoneWeight(px, pz);
      if (wgt < 0.55) continue;
      const h = hash2(lx, lz, 23);
      if (h > wgt) continue;
      const al = wgt >= 1 ? 0.30 : 0.16;
      g.fillStyle = h < 0.5 ? "rgba(56,96,52," + al + ")" : "rgba(70,116,60," + al * 0.9 + ")";
      g.beginPath(); g.arc(px, pz, 2.2 + h * 3.2, 0, 6.2832); g.fill();
    }
  }
  // 北山雾带 + 向北渐隐提亮（世界 z 定带，跨瓦片连续；只在北部一带生效）
  if (oz < -480) {
    const lg = g.createLinearGradient(0, -1950, 0, -520);
    lg.addColorStop(0, "rgba(240,246,242,0.22)"); lg.addColorStop(1, "rgba(240,246,242,0)");
    g.fillStyle = lg; g.fillRect(ox, oz, TILE, TILE);
    for (const zc of [-880, -1130, -1420, -1720]) {
      if (oz > zc + 110 || oz + TILE < zc - 110) continue;
      const bg = g.createLinearGradient(0, zc - 100, 0, zc + 100);
      bg.addColorStop(0, "rgba(242,247,243,0)");
      bg.addColorStop(0.5, "rgba(242,247,243,0.32)");
      bg.addColorStop(1, "rgba(242,247,243,0)");
      g.fillStyle = bg; g.fillRect(ox, zc - 100, TILE, 200);
    }
  }
  // 花甸（全图固定 26 处，与纯地图同法）
  for (let dI = 0; dI < 26; dI++) {
    const dx = B.minX + hash2(dI, 3.17, 50) * B.width, dz = B.minZ + hash2(dI, 5.71, 90) * B.height;
    if (!inT(dx, dz, 130)) continue;
    const drx = 30 + hash2(dI, 7.3, 91) * 70, drz = drx * 0.55, col = FLOWER_COLS[dI % FLOWER_COLS.length];
    for (let j = 0; j < 46; j++) {
      const a = hash2(dI * 131, j, 1.7) * 6.2832, r2 = Math.sqrt(hash2(dI * 97, j, 2.3));
      const fx = dx + Math.cos(a) * drx * r2, fz = dz + Math.sin(a) * drz * r2;
      g.fillStyle = col; g.globalAlpha = 0.5;
      g.beginPath(); g.arc(fx, fz, 1.5, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  }
  // 近镇 / 沿大道 / 湖岸加密花甸（绘本色：粉白黄淡紫，与 FLOWER_COLS 同表）
  const drift = (cx, cz, rx, n, seed) => {
    for (let j = 0; j < n; j++) {
      const a = hash2(seed, j, 3.1) * 6.2832, r2 = Math.sqrt(hash2(seed, j, 4.2));
      const fx = cx + Math.cos(a) * rx * r2, fz = cz + Math.sin(a) * rx * 0.6 * r2;
      if (isWater(fx, fz, 2) || nearRoad(fx, fz).d < 4) continue;
      g.fillStyle = FLOWER_COLS[Math.floor(hash2(seed, j, 5.3) * FLOWER_COLS.length)];
      g.globalAlpha = 0.6;
      g.beginPath(); g.arc(fx, fz, 1.35, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  };
  if (inT(MARKET_POS.x, MARKET_POS.z, 340)) {
    for (let k = 0; k < 9; k++) {
      const a = hash2(k, 7, 61) * 6.2832, rr = 80 + hash2(k, 8, 62) * 190;
      drift(MARKET_POS.x + Math.cos(a) * rr, MARKET_POS.z + Math.sin(a) * rr * 0.8, 20 + hash2(k, 9, 63) * 22, 30, 1000 + k);
    }
  }
  const trunk0 = ROADS.find(r => r.level === "trunk");
  if (trunk0) for (let k = 0; k < 10; k++) {
    const p = along(trunk0.points, (k + 0.5) / 10);
    if (!inT(p.x, p.z, 90)) continue;
    drift(p.x + (hash2(k, 1, 64) - 0.5) * 60, p.z + 16 + hash2(k, 2, 65) * 26, 17, 24, 2000 + k);
  }
  for (const w of LAKES) if (inT(w.cx, w.cz, w.rx + 90)) {
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.2832 + hash2(k, 3, 66) * 0.5;
      drift(w.cx + Math.cos(a) * (w.rx + 16), w.cz + Math.sin(a) * (w.rz + 12), 13, 20, 3000 + k);
    }
  }
  // 村落基址空地（保持空：仅晒场色 + 木牌，地名在标签层）
  for (const p of PLACES) {
    if (!SITES.includes(p.name) || !inT(p.x, p.z, 60)) continue;
    softBlobW(g, p.x, p.z, 34, 22, "#dccfae", 0.45);
    softBlobW(g, p.x, p.z, 20, 12, "#e8dfc2", 0.5);
    g.strokeStyle = "#7d5c46"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(p.x + 4, p.z + 6); g.lineTo(p.x + 4, p.z); g.stroke();
    g.fillStyle = "#dccfae"; g.strokeStyle = "#7d5c46"; g.lineWidth = 1.1;
    g.beginPath(); g.rect(p.x + 4 - 5.5, p.z - 2.5, 11, 5); g.fill(); g.stroke();
  }
  // 集市晒场
  if (inT(MARKET_POS.x, MARKET_POS.z, 90)) {
    softBlobW(g, MARKET_POS.x, MARKET_POS.z + 4, 58, 38, "#e2d6be", 0.5);
    softBlobW(g, MARKET_POS.x, MARKET_POS.z + 4, 38, 24, "#e9dfc2", 0.55);
  }
  // 城镇地面晒场（三镇民居已改为 UH 精灵景物房，见 genWorld；此处只留地面色块，不再画扁平小屋免得重影）
  const towns = [ { x: 3840, z: 150, R: 70 }, { x: -2400, z: 285, R: 64 }, { x: 70, z: 365, R: 46 } ];
  for (const t of towns) {
    if (!inT(t.x, t.z, t.R + 30)) continue;
    softBlobW(g, t.x, t.z, t.R * 1.05, t.R * 0.8, "#e2d6be", 0.4);
  }
  // 城镇周边修剪草带（极淡的同心环，营造人住过的整饬感）
  const mowCenters = [{ x: MARKET_POS.x, z: MARKET_POS.z, R: 125 }, { x: 0, z: 10, R: 150 },
    { x: 3840, z: 150, R: 110 }, { x: -2400, z: 285, R: 100 }, { x: 70, z: 365, R: 80 }];
  for (const mc of mowCenters) {
    if (!inT(mc.x, mc.z, mc.R + 20)) continue;
    for (let r = 17, i = 0; r < mc.R; r += 15, i++) {
      if (i % 2) continue;
      g.beginPath(); g.ellipse(mc.x, mc.z, r, r * 0.72, 0, 0, 6.2832);
      g.strokeStyle = "rgba(255,252,220,0.05)"; g.lineWidth = 7.5; g.stroke();
    }
  }
  // 地标微缩：姐勒金塔 / 独树成林 / 瀑布 / 温泉（烘焙在地面上，禁建圈保护）
  if (inT(280, -320, 80)) {
    g.fillStyle = "#e8dfc2"; g.fillRect(280 - 22, -320 - 15, 44, 30);
    g.strokeStyle = "rgba(120,100,60,0.4)"; g.lineWidth = 1.2; g.strokeRect(280 - 22, -320 - 15, 44, 30);
    g.fillStyle = "#d9a441";
    const tiers = [[13, 0], [10, -7], [7.5, -13], [5, -18.5]];
    for (const [hw, dy] of tiers) { g.beginPath(); g.moveTo(280 - hw, -320 + dy + 6); g.lineTo(280 + hw, -320 + dy + 6); g.lineTo(280 + hw * 0.72, -320 + dy); g.lineTo(280 - hw * 0.72, -320 + dy); g.closePath(); g.fill(); }
    g.strokeStyle = "#a87c28"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(280, -320 - 18.5); g.lineTo(280, -320 - 27); g.stroke();
    g.fillStyle = "#f3c96b"; g.beginPath(); g.arc(280, -320 - 28, 2.2, 0, 6.2832); g.fill();
  }
  if (inT(1300, 420, 60)) {
    g.fillStyle = "#6d4c3a"; g.fillRect(1300 - 1.6, 420 - 2, 3.2, 10);
    for (const [cx2, cz2, r] of [[1300, 408, 17], [1286, 414, 11], [1314, 414, 11], [1300, 418, 12]]) {
      g.fillStyle = "rgba(63,104,54,0.9)"; g.beginPath(); g.arc(cx2, cz2, r, 0, 6.2832); g.fill();
      g.fillStyle = "rgba(84,128,70,0.85)"; g.beginPath(); g.arc(cx2 - r * 0.25, cz2 - r * 0.25, r * 0.62, 0, 6.2832); g.fill();
    }
  }
  for (const wf of [{ x: 1700, z: -1500 }, { x: -800, z: -700 }]) {
    if (!inT(wf.x, wf.z, 60)) continue;
    g.fillStyle = "#7db6de"; g.beginPath(); g.ellipse(wf.x, wf.z + 8, 15, 8, 0, 0, 6.2832); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2.2;
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(wf.x + k * 4.5, wf.z - 13); g.lineTo(wf.x + k * 3.4, wf.z + 5); g.stroke(); }
  }
  if (inT(1850, -1380, 50)) {
    g.fillStyle = "#bfe0ea";
    for (const [hx2, hz2] of [[1850, -1380], [1838, -1372], [1862, -1371]]) { g.beginPath(); g.ellipse(hx2, hz2, 7, 4.6, 0, 0, 6.2832); g.fill(); }
  }
  // 水系：湖
  for (const w of LAKES) {
    if (!inT(w.cx, w.cz, w.rx + 40)) continue;
    g.fillStyle = "#e6d6a4";
    g.beginPath(); g.ellipse(w.cx, w.cz, w.rx + 8, w.rz + 6, 0, 0, 6.2832); g.fill();
    const gr = g.createRadialGradient(w.cx, w.cz, 6, w.cx, w.cz, w.rx);
    gr.addColorStop(0, "#a9d1ec"); gr.addColorStop(1, "#6ea9d8");
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(w.cx, w.cz, w.rx, w.rz, 0, 0, 6.2832); g.fill();
    for (let j = 0; j < 16; j++) {           // 西南睡莲角
      const lx = w.cx - 40 + hash2(j, 1, 31) * 30, lz = w.cz + 12 + hash2(j, 2, 32) * 16;
      g.fillStyle = "rgba(84,140,80,0.8)"; g.beginPath(); g.arc(lx, lz, 2.4, 0, 6.2832); g.fill();
      if (j % 3 === 0) { g.fillStyle = "#F2A9C4"; g.beginPath(); g.arc(lx + 2, lz - 1.6, 1.5, 0, 6.2832); g.fill(); }
    }
  }
  // 水系：河
  for (const r of RIVERS) {
    const path = () => { g.beginPath(); r.points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
    path(); g.strokeStyle = "#dcc9a0"; g.lineWidth = r.width + 8; g.stroke();
    path(); g.strokeStyle = "#79b4dd"; g.lineWidth = r.width; g.stroke();
    path(); g.strokeStyle = "rgba(230,244,252,0.45)"; g.lineWidth = r.width * 0.42; g.stroke();
  }
  // 芦苇岸线：湖周一圈 + 河流两岸（短 strokes，干湿两色）
  const reed = (x, z, seed) => {
    const n = 2 + Math.floor(hash2(seed, 1, 71) * 2);
    for (let i = 0; i < n; i++) {
      const rx = x + (hash2(seed, i, 72) - 0.5) * 3, rz = z + (hash2(seed, i, 73) - 0.5) * 3;
      const len = 3 + hash2(seed, i, 74) * 2.6, lean = (hash2(seed, i, 75) - 0.5) * 1.6;
      g.strokeStyle = hash2(seed, i, 76) > 0.72 ? "rgba(178,158,104,0.75)" : "rgba(96,138,84,0.8)";
      g.lineWidth = 0.85;
      g.beginPath(); g.moveTo(rx, rz); g.lineTo(rx + lean, rz - len); g.stroke();
    }
  };
  for (const w of LAKES) {
    if (!inT(w.cx, w.cz, w.rx + 40)) continue;
    for (let k = 0; k < 110; k++) {
      const a = (k / 110) * 6.2832 + hash2(k, 5, 77) * 0.05;
      const rr = 1.015 + hash2(k, 6, 78) * 0.09;
      const x = w.cx + Math.cos(a) * w.rx * rr, z = w.cz + Math.sin(a) * w.rz * rr;
      if (nearRoad(x, z).d < 3.4) continue;
      reed(x, z, 5000 + k);
    }
  }
  for (const r of RIVERS) {
    for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i];
      const segL = Math.hypot(bx - ax, bz - az), n = Math.floor(segL / 24);
      if (!n) continue;
      const nx = -(bz - az) / (segL || 1), nz = (bx - ax) / (segL || 1);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, seed = i * 733 + k;
        if (hash2(seed, 1, 79) < 0.35) continue;
        const sgn = hash2(seed, 2, 80) > 0.5 ? 1 : -1;
        const x = ax + (bx - ax) * t + nx * sgn * (r.width / 2 + 2.5);
        const z = az + (bz - az) * t + nz * sgn * (r.width / 2 + 2.5);
        if (!inT(x, z, 10)) continue;
        reed(x, z, 6000 + seed);
      }
    }
  }
  // 道路（纯地图配色：支路先行，主干在上）
  const strokeRoad = (r) => { g.beginPath(); r.points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  for (const r of ROADS) if (r.level === "branch") {
    strokeRoad(r); g.strokeStyle = "#dccfae"; g.lineWidth = 5.2; g.stroke();
    strokeRoad(r); g.strokeStyle = "#eee4c8"; g.lineWidth = 3.2; g.stroke();
  }
  for (const r of ROADS) if (r.level === "trunk") {
    g.save(); g.translate(0, 1.6); strokeRoad(r); g.strokeStyle = "rgba(120,100,60,0.25)"; g.lineWidth = 13.5; g.stroke(); g.restore();
    strokeRoad(r); g.strokeStyle = "#c9b489"; g.lineWidth = 11.5; g.stroke();
    strokeRoad(r); g.strokeStyle = "#e9dfc2"; g.lineWidth = 8; g.stroke();
    g.save(); g.setLineDash([2, 26]); strokeRoad(r); g.strokeStyle = "rgba(180,160,110,0.5)"; g.lineWidth = 1.4; g.stroke(); g.restore();
  }
  // 标签
  const drawLabel = (txt, x, z, size, color, weight) => {
    if (!inT(x, z, 110)) return;
    g.font = (weight || "600") + " " + size + "px " + FONT;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.strokeStyle = "rgba(253,249,238,0.85)"; g.lineWidth = Math.max(0.8, size / 5);
    g.strokeText(txt, x, z); g.fillStyle = color; g.fillText(txt, x, z);
  };
  for (const r of ROADS) {
    if (r.level === "trunk") {
      let tot = 0; for (let i = 0; i < r.points.length - 1; i++) tot += Math.hypot(r.points[i+1][0]-r.points[i][0], r.points[i+1][1]-r.points[i][1]);
      const n = Math.max(2, Math.round(tot / 1100));
      for (let k = 0; k < n; k++) { const p = along(r.points, (k + 0.5) / n); drawLabel(r.name, p.x, p.z - 15, 11.5, "#7d5c46", "700"); }
    } else {
      const p = along(r.points, 0.5); drawLabel(r.name, p.x, p.z - 11, 8.5, "#96793F", "600");
    }
  }
  for (const p of PLACES) {
    if (p.tier === "主要") drawLabel(p.name, p.x, p.z - 14, 13, "#54432c", "700");
    else drawLabel(p.name, p.x, p.z - 10, 9.5, "#6d5a2e", "600");
  }
  drawLabel("弄 莫 湖", LAKES[0].cx - 6, LAKES[0].cz, 15, "#1F5C8C", "700");
  drawLabel("瑞丽江", -1200, 318, 13, "#1F5C8C", "700");
  drawLabel("瑞丽江", 2100, 262, 13, "#1F5C8C", "700");
  drawLabel("勐卯集市", MARKET_POS.x, MARKET_POS.z - 24, 10.5, "#7d5c46", "700");
  return cv2;
}

/* ===================== 8. 状态 ===================== */
const player = { x: SPAWN.x, z: SPAWN.z, ang: -Math.PI / 2, face: "N", r: 1.7, spd: WALK_SPD, walkPh: 0, moving: false };
const state = { money: START_MONEY, inv: {}, hour: 7.5, t: 0, testClaimed: false };
/* 马：远途唯一交通工具。owned 后出现在集市边；mounted 时与玩家同位；coming 为唤马赶来中 */
const horse = { owned: false, x: 0, z: 0, ang: -Math.PI / 2, mounted: false, coming: false, stuckT: 0, comeT: 0, lastX: 0, lastZ: 0 };
let cam = { x: SPAWN.x, z: SPAWN.z, zoom: 4.6 };
let buildSel = -1, mouse = { x: 0, y: 0, wx: SPAWN.x, wz: SPAWN.z }, ghost = null;
const keys = Object.create(null);
let VW = 0, VH = 0, DPR = 1;
const cv = canvas;
const ctx = cv.getContext("2d", { alpha: false });
function SX(x) { return (x - cam.x) * cam.zoom + VW / 2; }
function SY(z) { return (z - cam.z) * cam.zoom + VH * 0.55; }
function screenToWorld(px, py) { return { x: (px - VW / 2) / cam.zoom + cam.x, z: (py - VH * 0.55) / cam.zoom + cam.z }; }

/* ===================== 9. 实体绘制 ===================== */
const UH_IMGS=UH_SRCS.map(src=>{const im=createImage();im.__ready=false;im.onload=()=>{im.__ready=true;};im.onerror=()=>{assetError='图片加载失败，请退出后重进';};im.src=src;return im;});
const SPRITE_IDX = { cottage: 0, shed: 1, twostorey: 2, stonehouse: 3 };
function uhDraw(im, wx, wz, width, bright) {
  if (!im.__ready || !(im.width||im.naturalWidth)) return false;
  const w = width * cam.zoom, h = w * (im.height||im.naturalHeight) / (im.width||im.naturalWidth);
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  if (bright < 0.995) ctx.filter = "brightness(" + bright.toFixed(3) + ") saturate(" + (0.8 + 0.2 * bright).toFixed(3) + ")";
  ctx.drawImage(im, SX(wx) - w / 2, SY(wz) - h * 0.84, w, h);
  ctx.restore();
  return true;
}
/* 柔和接触影：预渲染径向渐变贴图，drawImage 复用（便宜、边缘软） */
const shadowCv = (() => {
  const c = createCanvas(); c.width = c.height = 128;
  const x = c.getContext("2d");
  const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(20,28,20,0.55)"); gr.addColorStop(0.7, "rgba(20,28,20,0.26)"); gr.addColorStop(1, "rgba(20,28,20,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return c;
})();
function softShadow(wx, wz, rw, rz, a) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.drawImage(shadowCv, SX(wx) - rw * cam.zoom, SY(wz) - rz * cam.zoom, rw * 2 * cam.zoom, rz * 2 * cam.zoom);
  ctx.restore();
}
/* 精灵小屋的暖窗（黄昏/夜里）：不改 UH 原图，只在精灵正面叠两枚发光小窗 */
function drawSpriteWindows(b, L) {
  if (!L.win || L.win < 0.05) return;
  const im = UH_IMGS[SPRITE_IDX[b.kind]];
  if (!im || !(im.width||im.naturalWidth)) return;
  const w = Math.max(b.w, b.d) * 1.32 * cam.zoom, h = w * (im.height||im.naturalHeight) / (im.width||im.naturalWidth);
  const cx = SX(b.x), base = SY(b.z);
  ctx.save();
  ctx.shadowColor = "rgba(255,190,90,0.9)"; ctx.shadowBlur = 9 * L.win;
  ctx.fillStyle = "rgba(255,214,130," + (0.92 * L.win).toFixed(3) + ")";
  for (const s of [-1, 1]) {
    const wx = cx + s * w * 0.155, wy = base - h * 0.315;
    const ww = Math.max(2.2, w * 0.052), wh = Math.max(3, w * 0.068);
    ctx.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
  }
  ctx.restore();
}
function quad(p, fill) {
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = fill; ctx.lineWidth = 0.6; ctx.stroke();
}
const WALL = [206, 196, 172], ROOF_A = [126, 96, 78], ROOF_B = [96, 74, 62];
const FENCE = [150, 122, 88], SOIL = [128, 108, 82];

function drawBuilding(b, L, bright) {
  const idx = SPRITE_IDX[b.kind];
  if (idx !== undefined) {
    softShadow(b.x, b.z, Math.max(b.w, b.d) * 0.68, Math.max(b.w, b.d) * 0.37, 0.5);
    if (uhDraw(UH_IMGS[idx], b.x, b.z, Math.max(b.w, b.d) * 1.32, bright)) { drawSpriteWindows(b, L); return; }
  }
  const cs = obbCorners(b);
  const P = cs.map(p => [SX(p[0]), SY(p[1])]);
  const H = Math.max(2, b.h * cam.zoom * 0.40) * 3;   // 高度按 ×3 世界尺度放大
  const off = b.h * 0.28 * 3;
  ctx.beginPath();
  const sh = cs.map(p => [SX(p[0] + off * 0.3 * (L.shK || 1)), SY(p[1] + off * 0.33 * (L.shK || 1))]);
  ctx.moveTo(sh[0][0], sh[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(sh[i][0], sh[i][1]);
  ctx.closePath();
  ctx.fillStyle = "rgba(30,38,30," + (0.30 * Math.min(1, L.light[0] + 0.25)) + ")";
  ctx.fill();
  const edges = [];
  for (let i = 0; i < 4; i++) {
    const a = P[i], c = P[(i + 1) % 4];
    edges.push({ a, c, mid: (a[1] + c[1]) / 2, w0: cs[i], w1: cs[(i + 1) % 4] });
  }
  edges.sort((p, q) => p.mid - q.mid);
  let front = null, bestMid = -1e9;
  for (const e of edges) {
    const dx = e.w1[0] - e.w0[0], dy = e.w1[1] - e.w0[1];
    let nx = -dy, ny = dx;
    const L2 = Math.hypot(nx, ny) || 1; nx /= L2; ny /= L2;
    const mx_ = (e.w0[0] + e.w1[0]) / 2 - b.x, my_ = (e.w0[1] + e.w1[1]) / 2 - b.z;
    if (nx * mx_ + ny * my_ < 0) { nx = -nx; ny = -ny; }
    const lit = 0.42 + 0.58 * Math.max(0, nx * SUN[0] + ny * SUN[1]);
    const col = b.kind === "stall" ? [196, 168, 130] : WALL;
    quad([e.a, e.c, [e.c[0], e.c[1] - H], [e.a[0], e.a[1] - H]], SH(col, lit * 0.92, L));
    if (e.mid > bestMid) { bestMid = e.mid; front = e; }
  }
  const inset = Math.min(b.w, b.d) * 0.08;
  const c0 = Math.cos(b.ang), s0 = Math.sin(b.ang);
  const toW = (u, v) => [b.x + u * c0 - v * s0, b.z + u * s0 + v * c0];
  const hw = b.w / 2, hd = b.d / 2;
  const roofPoly = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => {
    const su = u * (1 - inset / hw), sv = v * (1 - inset / hd);
    const wpt = toW(su, sv); return [SX(wpt[0]), SY(wpt[1]) - H];
  });
  if (b.h < 1.0) { quad(roofPoly, SH(SOIL, 0.85, L)); return; }
  const ridgeA = toW(-(hw - inset), 0), ridgeB = toW(hw - inset, 0);
  const rA = [SX(ridgeA[0]), SY(ridgeA[1]) - H], rB = [SX(ridgeB[0]), SY(ridgeB[1]) - H];
  quad([roofPoly[0], roofPoly[1], rB, rA], SH(ROOF_A, 0.86, L));
  quad([roofPoly[3], roofPoly[2], rB, rA], SH(ROOF_B, 0.62, L));
  ctx.save();
  ctx.strokeStyle = SH([77, 57, 47], .7, L); ctx.globalAlpha = .28; ctx.lineWidth = .65;
  for (let j = 1; j < 7; j++) {
    const t = j / 7;
    for (const edge of [[roofPoly[0], roofPoly[1]], [roofPoly[3], roofPoly[2]]]) {
      const a = [edge[0][0] * (1 - t) + rA[0] * t, edge[0][1] * (1 - t) + rA[1] * t];
      const c = [edge[1][0] * (1 - t) + rB[0] * t, edge[1][1] * (1 - t) + rB[1] * t];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
    }
  }
  ctx.restore();
  if (b.kind === "stall") {           // 集市棚顶条纹
    ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = SH([168, 84, 60], 0.8, L); ctx.lineWidth = Math.max(1.4, cam.zoom * 0.5);
    for (let j = 1; j < 4; j++) {
      const t = j / 4;
      const a = [roofPoly[0][0] * (1 - t) + roofPoly[3][0] * t, roofPoly[0][1] * (1 - t) + roofPoly[3][1] * t];
      const c = [roofPoly[1][0] * (1 - t) + roofPoly[2][0] * t, roofPoly[1][1] * (1 - t) + roofPoly[2][1] * t];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
    }
    ctx.restore();
  }
  if (front && b.w > 9) {
    const a = front.a, c = front.c;
    for (let i = 0; i < 2; i++) {
      const t = 0.30 + i * 0.40;
      const px = a[0] + (c[0] - a[0]) * t, py = a[1] + (c[1] - a[1]) * t - H * 0.42;
      const ww = Math.max(2, cam.zoom * 1.1), hh = Math.max(3, cam.zoom * 1.6);
      if (L.win > 0.05) {           // 黄昏/夜里：窗子亮起暖光
        ctx.save();
        ctx.shadowColor = "rgba(255,190,90,0.9)"; ctx.shadowBlur = 8 * L.win;
        ctx.fillStyle = "rgba(255,214,130," + (0.95 * L.win).toFixed(3) + ")";
        ctx.fillRect(px - ww / 2, py - hh / 2, ww, hh);
        ctx.restore();
      } else {
        ctx.fillStyle = SH([70, 92, 104], 0.55, L);
        ctx.fillRect(px - ww / 2, py - hh / 2, ww, hh);
      }
    }
  }
}
function drawPen(p, L) {
  const cs = obbCorners(p);
  const P = cs.map(q => [SX(q[0]), SY(q[1])]);
  quad(P, SH(SOIL, 0.9, L));
  ctx.strokeStyle = SH([96, 78, 58], 0.9, L);
  ctx.lineWidth = Math.max(1.2, cam.zoom * 0.22);
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = SH([172, 141, 102], 0.85, L);
  ctx.lineWidth = Math.max(2, cam.zoom * 0.5);
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath(); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = P[i], c = P[(i + 1) % 4];
    const n = Math.max(2, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / (cam.zoom * 1.7)));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      ctx.fillStyle = SH(FENCE, 0.62, L);
      const s = Math.max(3, cam.zoom * 0.85);
      ctx.fillRect(a[0] + (c[0] - a[0]) * t - s / 2, a[1] + (c[1] - a[1]) * t - s / 2, s, s);
    }
  }
}
function drawTree(t, L, bright) {
  if (t.kind === "birch") {
    softShadow(t.x, t.z, t.r * 1.2, t.r * 0.62, 0.42);
    if (uhDraw(UH_IMGS[4], t.x, t.z, t.r * 2.1, bright)) return;
  }
  const sx = SX(t.x), sy = SY(t.z), rr = t.r * cam.zoom;
  ctx.beginPath();
  ctx.ellipse(sx + rr * 0.30, sy + rr * 0.26, rr * 0.72, rr * 0.34, 0, 0, 6.2832);
  ctx.fillStyle = "rgba(28,36,28,.34)"; ctx.fill();
  ctx.fillStyle = SH([92, 68, 52], 0.8, L);
  ctx.fillRect(sx - rr * 0.09, sy - rr * 0.10, rr * 0.18, rr * 0.32);
  const base = t.kind === "pine" ? [58, 92, 72] : [76, 108, 72];
  const v = 0.82 + t.hue * 0.34;
  const blobs = t.kind === "pine"
    ? [[0, -0.30, 0.60], [0.06, -0.62, 0.44], [-0.04, -0.90, 0.28]]
    : [[-0.26, -0.34, 0.50], [0.26, -0.38, 0.48], [0, -0.66, 0.46]];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br] = blobs[i];
    const lit = 0.52 + 0.42 * (1 - i / blobs.length);
    ctx.beginPath();
    ctx.arc(sx + bx * rr, sy + by * rr - rr * 0.18, br * rr, 0, 6.2832);
    ctx.fillStyle = SH(base.map(c => c * v), lit, L);
    ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6; ctx.stroke();
  }
  // 树冠高光（左上受光面，淡淡一抹）
  ctx.save(); ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.arc(sx - rr * 0.16, sy - rr * 0.82, rr * 0.30, 0, 6.2832);
  ctx.fillStyle = SH(base.map(c => Math.min(255, c * 1.5 + 30)), 0.95, L);
  ctx.fill(); ctx.restore();
}
function drawAnimal(a, L) {
  const A = ANIMALS[a.type];
  const sx = SX(a.x), sy = SY(a.z), rr = A.r * cam.zoom;
  ctx.beginPath();
  ctx.ellipse(sx + rr * 0.28, sy + rr * 0.30, rr * 0.90, rr * 0.42, 0, 0, 6.2832);
  ctx.fillStyle = "rgba(28,36,28,.30)"; ctx.fill();
  ctx.beginPath();
  ctx.ellipse(sx, sy, rr * 0.92, rr * 0.72, a.ang, 0, 6.2832);
  ctx.fillStyle = SH(A.col, 0.88, L); ctx.fill();
  ctx.strokeStyle = "rgba(80,64,44,0.38)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath();
  ctx.arc(sx + Math.cos(a.ang) * rr * 0.72, sy + Math.sin(a.ang) * rr * 0.72, rr * 0.34, 0, 6.2832);
  ctx.fillStyle = SH(A.col.map(c => c * 0.92), 0.80, L); ctx.fill();
  if (a.type === "cow") {
    ctx.beginPath();
    ctx.ellipse(sx - rr * 0.2, sy - rr * 0.15, rr * 0.34, rr * 0.24, a.ang, 0, 6.2832);
    ctx.fillStyle = SH([120, 104, 92], 0.8, L); ctx.fill();
  }
  if (a.type === "chicken") {
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a.ang) * rr * 0.78, sy + Math.sin(a.ang) * rr * 0.78 - rr * 0.2, rr * 0.13, 0, 6.2832);
    ctx.fillStyle = SH([198, 74, 56], 0.9, L); ctx.fill();
  }
}
/* 马（与动物同款俯视色块画法：长身+头颈+鞍+鬃+尾；闲时尾巴轻甩，小跑时腿交替） */
function drawHorse(L) {
  if (!horse.owned) return;
  const hx = horse.mounted ? player.x : horse.x, hz = horse.mounted ? player.z : horse.z;
  const ang = horse.mounted ? player.ang : horse.ang;
  const moving = horse.mounted ? player.moving : horse.coming;
  const sx = SX(hx), sy = SY(hz), u = cam.zoom;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const pt = (lx, ly) => [sx + (lx * ca - ly * sa) * u, sy + (lx * sa + ly * ca) * u];
  // 影（柔和接触影贴图）
  softShadow(hx + 0.4, hz + 0.5, 3.5, 1.8, 0.5);
  // 腿（四角短腿，小跑交替）
  ctx.fillStyle = SH([104, 80, 58], 0.9, L);
  const ph = moving ? Math.sin(state.t * 12) * 0.5 : 0;
  for (const [lx, ly, s] of [[1.9, -1.0, 1], [1.9, 1.0, -1], [-1.9, -1.0, -1], [-1.9, 1.0, 1]]) {
    const p = pt(lx + ph * s, ly * 1.3);
    ctx.beginPath(); ctx.arc(p[0], p[1], u * 0.34, 0, 6.2832); ctx.fill();
  }
  // 身
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
  ctx.beginPath(); ctx.ellipse(0, 0, u * 2.85, u * 1.28, 0, 0, 6.2832);
  ctx.fillStyle = SH([146, 106, 70], 0.92, L); ctx.fill();
  ctx.strokeStyle = "rgba(80,58,36,.4)"; ctx.lineWidth = 1; ctx.stroke();
  // 鞍
  ctx.beginPath(); ctx.ellipse(-u * 0.25, 0, u * 0.95, u * 0.86, 0, 0, 6.2832);
  ctx.fillStyle = SH([122, 74, 48], 0.95, L); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-u * 0.25, 0, u * 0.6, u * 0.55, 0, 0, 6.2832);
  ctx.fillStyle = SH([168, 120, 74], 0.95, L); ctx.fill();
  ctx.restore();
  // 头颈（朝向端）+ 双耳
  const hp = pt(3.35, 0);
  ctx.beginPath(); ctx.ellipse(hp[0], hp[1], u * 0.95, u * 0.55, ang, 0, 6.2832);
  ctx.fillStyle = SH([140, 100, 65], 0.92, L); ctx.fill();
  ctx.fillStyle = SH([120, 84, 54], 0.9, L);
  for (const s of [-0.42, 0.42]) {
    const ep = pt(2.75, s);
    ctx.beginPath(); ctx.arc(ep[0], ep[1], u * 0.17, 0, 6.2832); ctx.fill();
  }
  // 鬃毛（沿背线）
  ctx.strokeStyle = SH([84, 60, 40], 0.9, L); ctx.lineWidth = Math.max(1, u * 0.22); ctx.lineCap = "round";
  const m1 = pt(2.6, 0), m2 = pt(0.9, 0);
  ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
  // 尾（闲时轻甩）
  const flick = Math.sin(state.t * 2.2 + 1.7) * 0.35 + (moving ? Math.sin(state.t * 12) * 0.3 : 0);
  const t0 = pt(-2.85, 0), t1 = pt(-3.75, flick);
  ctx.strokeStyle = SH([84, 60, 40], 0.9, L); ctx.lineWidth = Math.max(1, u * 0.3);
  ctx.beginPath(); ctx.moveTo(t0[0], t0[1]); ctx.lineTo(t1[0], t1[1]); ctx.stroke();
}
/* 村民（移植自主机组装版 drawVillager：发髻+麻衣+走路摆动；按朝向画正/背/侧面） */
function drawVillager(L) {
  const u = cam.zoom * 3.3;                       // 村民局部单位（总高 ≈ 2.1u ≈ 7 世界单位）
  const sx = SX(player.x), sy = SY(player.z);
  const walk = player.moving, ph = player.walkPh;
  const bob = walk ? Math.abs(Math.sin(ph)) * 0.16 : 0;
  const face = player.face;
  const flip = face === "W" ? -1 : 1;
  const shC = c => SH(c, 0.92, L);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.beginPath(); ctx.ellipse(u * 0.22, u * 0.10, u * 0.85, u * 0.36, 0, 0, 6.2832);
  ctx.fillStyle = "rgba(24,32,26,.38)"; ctx.fill();
  ctx.translate(0, -bob * u * 0.3 - (horse.mounted ? u * 0.52 : 0));
  ctx.scale(flip, 1);
  // 腿（骑马时藏在马身后，不画）
  if (!horse.mounted) {
  ctx.fillStyle = shC([110, 91, 67]);
  if (!walk) {
    ctx.fillRect(-0.30 * u, -0.02 * u, 0.20 * u, 0.45 * u);
    ctx.fillRect(0.10 * u, -0.02 * u, 0.20 * u, 0.45 * u);
  } else {
    const sw = Math.sin(ph) * 0.16;
    ctx.fillRect((-0.30 + sw * 0.4) * u, -0.02 * u, 0.20 * u, 0.45 * u);
    ctx.fillRect((0.10 - sw * 0.4) * u, -0.02 * u, 0.20 * u, 0.45 * u);
  }
  }
  // 麻衣身
  ctx.fillStyle = shC([183, 160, 106]);
  ctx.beginPath();
  ctx.moveTo(-0.52 * u, 0.06 * u); ctx.lineTo(0.52 * u, 0.06 * u);
  ctx.lineTo(0.36 * u, -0.84 * u); ctx.lineTo(-0.36 * u, -0.84 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shC([166, 143, 88]); ctx.fillRect(-0.42 * u, -0.38 * u, 0.84 * u, 0.09 * u);
  ctx.fillStyle = shC([138, 109, 59]); ctx.fillRect(-0.06 * u, -0.42 * u, 0.12 * u, 0.17 * u);
  // 手臂
  ctx.fillStyle = shC([242, 201, 164]);
  const asw = walk ? Math.sin(ph) * 0.14 : 0;
  ctx.beginPath(); ctx.arc(-0.58 * u, (-0.48 + asw) * u, 0.115 * u, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(0.58 * u, (-0.48 - asw) * u, 0.115 * u, 0, 6.2832); ctx.fill();
  // 头
  const hy = -1.18 * u;
  ctx.fillStyle = shC([242, 201, 164]);
  ctx.beginPath(); ctx.arc(0, hy, 0.335 * u, 0, 6.2832); ctx.fill();
  ctx.fillStyle = shC([58, 50, 48]);
  if (face === "N") {                              // 背面：头发盖满 + 发髻
    ctx.beginPath(); ctx.arc(0, hy, 0.335 * u, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(0, hy - 0.40 * u, 0.14 * u, 0, 6.2832); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, hy - 0.03 * u, 0.335 * u, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
    ctx.beginPath(); ctx.arc(0, hy - 0.42 * u, 0.14 * u, 0, 6.2832); ctx.fill();
    ctx.fillStyle = shC([58, 50, 48]);
    if (face === "S") {
      ctx.beginPath(); ctx.arc(-0.11 * u, hy + 0.02 * u, 0.032 * u, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(0.11 * u, hy + 0.02 * u, 0.032 * u, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "rgba(240,140,130,.5)";
      ctx.beginPath(); ctx.arc(-0.19 * u, hy + 0.11 * u, 0.055 * u, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(0.19 * u, hy + 0.11 * u, 0.055 * u, 0, 6.2832); ctx.fill();
    } else {                                       // 侧面：一只眼偏向朝向侧
      ctx.beginPath(); ctx.arc(0.14 * u, hy + 0.02 * u, 0.032 * u, 0, 6.2832); ctx.fill();
    }
  }
  ctx.restore();
}
function drawGhost(L) {
  if (!ghost) return;
  const ok = !ghost.err;
  const cs = obbCorners(ghost);
  const P = cs.map(p => [SX(p[0]), SY(p[1])]);
  const H = Math.max(2, ghost.h * cam.zoom * 0.40) * 3;
  for (let i = 0; i < 4; i++) {
    const a = P[i], c = P[(i + 1) % 4];
    quad([a, c, [c[0], c[1] - H], [a[0], a[1] - H]],
      ok ? "rgba(160,208,140,.30)" : "rgba(214,110,90,.30)");
  }
  quad(P, ok ? "rgba(190,230,160,.24)" : "rgba(230,140,120,.24)");
  ctx.strokeStyle = ok ? "rgba(200,240,170,.9)" : "rgba(240,150,130,.9)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath(); ctx.stroke();
}

/* ===================== 10. 地面渲染 ===================== */
function drawGround() {
  const x0 = cam.x - VW / 2 / cam.zoom - 20, x1 = cam.x + VW / 2 / cam.zoom + 20;
  const z0 = cam.z - VH * 0.55 / cam.zoom - 20, z1 = cam.z + VH * 0.45 / cam.zoom + 20;
  const ti0 = Math.max(0, Math.floor((x0 - B.minX) / TILE)), ti1 = Math.min(Math.floor(B.width / TILE), Math.floor((x1 - B.minX) / TILE));
  const tj0 = Math.max(0, Math.floor((z0 - B.minZ) / TILE)), tj1 = Math.min(Math.floor(B.height / TILE), Math.floor((z1 - B.minZ) / TILE));
  for (let tj = tj0; tj <= tj1; tj++) {
    for (let ti = ti0; ti <= ti1; ti++) {
      const t = getTile(ti, tj);
      const ox = B.minX + ti * TILE, oz = B.minZ + tj * TILE;
      ctx.drawImage(t, SX(ox), SY(oz), TILE * cam.zoom, TILE * cam.zoom);
    }
  }
}
const FLOWER_RGB = FLOWER_COLS.map(c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
function drawSurfaceDetail(L) {
  const step = cam.zoom < 2.2 ? 13 : cam.zoom < 3.2 ? 9 : 5;
  const x0 = Math.floor((cam.x - VW / 2 / cam.zoom - 4) / step) * step, x1 = cam.x + VW / 2 / cam.zoom + 4;
  const z0 = Math.floor((cam.z - VH * 0.55 / cam.zoom - 4) / step) * step, z1 = cam.z + VH * 0.45 / cam.zoom + 4;
  ctx.lineCap = "round";
  for (let wz = z0; wz < z1; wz += step) {
    for (let wx = x0; wx < x1; wx += step) {
      const gx = Math.round(wx / step), gz = Math.round(wz / step);
      const v = hash2(gx, gz, 421);
      const px = wx + hash2(gx, gz, 42) * step * 0.8, pz = wz + hash2(gx, gz, 43) * step * 0.8;
      if (isWater(px, pz, -1)) continue;
      const rd = nearRoad(px, pz).d;
      if (rd < 0) {
        if (v > 0.8) { ctx.fillStyle = SH([162, 145, 117], .85, L); ctx.beginPath(); ctx.ellipse(SX(px), SY(pz), cam.zoom * 0.28, cam.zoom * 0.13, 0, 0, 6.2832); ctx.fill(); }
        continue;
      }
      if (v < 0.20) {
        const fv = hash2(gx, gz, 77);
        const nearBloom = rd < 18 || lakeNorm(px, pz, 30) < 1 || isWater(px, pz, 7);
        if (fv > (nearBloom ? 0.90 : 0.955)) {
          ctx.fillStyle = SH(FLOWER_RGB[Math.floor(fv * 997) % FLOWER_RGB.length], 0.95, L);
          ctx.beginPath(); ctx.arc(SX(px), SY(pz), Math.max(.9, cam.zoom * 0.15), 0, 7); ctx.fill();
        }
        continue;
      }
      const sx = SX(px), sy = SY(pz), h = cam.zoom * (0.5 + v * 0.65);
      ctx.strokeStyle = SH(v > 0.65 ? [147, 168, 102] : [87, 115, 70], .85, L);
      ctx.lineWidth = Math.max(.6, cam.zoom * 0.07);
      ctx.beginPath();
      ctx.moveTo(sx - h * 0.4, sy - h * 0.7); ctx.lineTo(sx, sy); ctx.lineTo(sx + h * 0.35, sy - h);
      ctx.stroke();
      if (v > 0.972) {
        ctx.fillStyle = SH([226, 210, 160], 1, L);
        ctx.beginPath(); ctx.arc(sx, sy - h, Math.max(.8, cam.zoom * 0.16), 0, 7); ctx.fill();
      }
    }
  }
}
/* 水面微光（哈希定点 + 时间相位闪烁；先哈希筛掉九成点，再判水，成本可控） */
function drawWaterGlints(L) {
  const lum = (L.light[0] + L.light[1] + L.light[2]) / 3;
  if (lum < 0.25) return;
  const step = 13;
  const x0 = Math.floor((cam.x - VW / 2 / cam.zoom - 4) / step) * step, x1 = cam.x + VW / 2 / cam.zoom + 4;
  const z0 = Math.floor((cam.z - VH * 0.55 / cam.zoom - 4) / step) * step, z1 = cam.z + VH * 0.45 / cam.zoom + 4;
  ctx.fillStyle = "#ffffff";
  for (let wz = z0; wz < z1; wz += step) {
    for (let wx = x0; wx < x1; wx += step) {
      const gx = Math.round(wx / step), gz = Math.round(wz / step);
      const hv = hash2(gx, gz, 913);
      if (hv < 0.90) continue;
      const px = wx + hash2(gx, gz, 914) * step * 0.8, pz = wz + hash2(gx, gz, 915) * step * 0.8;
      if (!isWater(px, pz, -1)) continue;
      const tw = 0.5 + 0.5 * Math.sin(state.t * 2.2 + hv * 47);
      ctx.globalAlpha = 0.10 + 0.30 * tw * lum;
      ctx.beginPath(); ctx.ellipse(SX(px), SY(pz), Math.max(1.2, cam.zoom * 0.5), Math.max(0.7, cam.zoom * 0.16), 0, 0, 6.2832); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
/* 暗角（按尺寸缓存一张渐变图，每帧贴一次） */
let vigCv = null, vigW = 0, vigH = 0;
function drawVignette() {
  if (!vigCv || vigW !== VW || vigH !== VH) {
    vigW = VW; vigH = VH;
    vigCv = createCanvas(); vigCv.width = Math.max(2, VW); vigCv.height = Math.max(2, VH);
    const x = vigCv.getContext("2d");
    const gr = x.createRadialGradient(VW / 2, VH * 0.46, Math.min(VW, VH) * 0.42, VW / 2, VH * 0.5, Math.max(VW, VH) * 0.78);
    gr.addColorStop(0, "rgba(26,22,30,0)"); gr.addColorStop(1, "rgba(26,22,30,0.21)");
    x.fillStyle = gr; x.fillRect(0, 0, VW, VH);
  }
  ctx.drawImage(vigCv, 0, 0, VW, VH);
}
function render() {
  const L = lightAt(state.hour);
  const tint = groundTint(L);
  const bright = clamp((tint[0] + tint[1] + tint[2]) / 3, 0.42, 1);
  drawGround();
  // 地面昼夜染色
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "rgb(" + Math.round(tint[0] * 255) + "," + Math.round(tint[1] * 255) + "," + Math.round(tint[2] * 255) + ")";
  ctx.fillRect(0, 0, VW, VH);
  ctx.restore();
  drawSurfaceDetail(L);
  drawWaterGlints(L);

  const vx0 = cam.x - VW / 2 / cam.zoom - 70, vx1 = cam.x + VW / 2 / cam.zoom + 70;
  const vz0 = cam.z - VH * 0.55 / cam.zoom - 90, vz1 = cam.z + VH * 0.45 / cam.zoom + 70;
  const inView = (x, z) => x > vx0 && x < vx1 && z > vz0 && z < vz1;
  const list = [];
  for (const t of trees) if (inView(t.x, t.z)) list.push({ y: t.z, f: () => drawTree(t, L, bright) });
  for (const h of houses) if (inView(h.x, h.z)) list.push({ y: h.z, f: () => drawBuilding(h, L, bright) });
  for (const p of pens) if (inView(p.x, p.z)) list.push({ y: p.z, f: () => drawPen(p, L) });
  list.push({ y: market.z, f: () => drawBuilding(market, L, bright) });
  for (const a of animals) if (inView(a.x, a.z)) list.push({ y: a.z, f: () => drawAnimal(a, L) });
  if (horse.owned) {
    if (horse.mounted) list.push({ y: player.z - 0.05, f: () => drawHorse(L) });
    else if (inView(horse.x, horse.z)) list.push({ y: horse.z, f: () => drawHorse(L) });
  }
  list.push({ y: player.z, f: () => drawVillager(L) });
  list.sort((p, q) => p.y - q.y);
  for (const o of list) o.f();

  // 集市名牌已烘焙进地面瓦片，此处不再重复绘制

  drawGhost(L);

  // 远雾（同参考：指数 2.15 径向）
  const cx = VW / 2, cy2 = VH / 2;
  const R0 = Math.min(VW, VH) * 0.16, R1 = Math.hypot(VW, VH) * 0.62;
  const g = ctx.createRadialGradient(cx, cy2, R0, cx, cy2, R1);
  const hz = L.haze;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const blend = 1 - Math.exp(-Math.pow(t * 3.4, 2.15));
    g.addColorStop(t, "rgba(" + Math.round(hz[0]) + "," + Math.round(hz[1]) + "," + Math.round(hz[2]) + "," + (blend * 0.42).toFixed(3) + ")");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, VH);

  drawVignette();
}

/* ===================== 11. 交互 ===================== */
let toastT = 0;
function toast(msg){notice=String(msg);toastT=3.6;onNotice?.(notice);}
function addGood(k, n) { state.inv[k] = (state.inv[k] || 0) + n; }
function nearestPen() {
  let best = null, bd = 1e9;
  for (const p of pens) {
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (d < bd) { bd = d; best = p; }
  }
  return bd < Math.max(14, best ? Math.max(best.w, best.d) * 0.75 : 0) ? best : null;
}
function sellGoods() {
  let sum = 0, n = 0; const parts = [];
  for (const k in state.inv) {
    const c = state.inv[k]; if (!c) continue;
    sum += c * SELL[k]; n += c;
    parts.push(GOOD_NAME[k] + "×" + c);
  }
  if (!n) { toast("货筐是空的"); return false; }
  state.money += sum; state.inv = {};
  toast("卖出 " + parts.join(" ") + "  →  +" + sum + " 安币");
  syncBar(); panelSig = ""; save();
  return true;
}
function interact() {
  // 马优先：骑着时 E 先下马；在马边时 E 先上马（避免与集市卖货/栏舍收取抢键）
  if (horse.owned) {
    if (horse.mounted) { dismountHorse(); return; }
    if (!horse.coming && Math.hypot(horse.x - player.x, horse.z - player.z) < 8) { mountHorse(); return; }
  }
  const md = Math.hypot(market.x - player.x, market.z - player.z);
  if (md < 44) { sellGoods(); return; }
  const pen = nearestPen();
  if (pen) {
    let any = false; const parts = [];
    for (const k in pen.goods) {
      const c = pen.goods[k]; if (!c) continue;
      addGood(k, c); parts.push(GOOD_NAME[k] + "×" + c); pen.goods[k] = 0; any = true;
    }
    toast(any ? "收进筐里：" + parts.join(" ") : "还什么都没产出");
  }
}
function buyAnimal(type) {
  const A = ANIMALS[type];
  if (state.money < A.cost) { toast("安币不够，买" + A.name + "要 " + A.cost + " 安币"); return; }
  const ofKind = pens.filter(p => p.penKind === A.pen);
  if (!ofKind.length) { toast("先盖一座" + (A.pen === "coop" ? "鸡舍" : "围栏")); return; }
  const pen = ofKind.find(p => p.animals.length < p.cap);
  if (!pen) { toast((A.pen === "coop" ? "鸡舍" : "围栏") + "都满了（每座 " + FOOT[A.pen].cap + "）"); return; }
  state.money -= A.cost;
  const c = Math.cos(pen.ang), s = Math.sin(pen.ang);
  const u = (Math.random() - 0.5) * (pen.w - 4), v = (Math.random() - 0.5) * (pen.d - 4);
  const a = { type, pen, x: pen.x + u * c - v * s, z: pen.z + u * s + v * c,
              tx: 0, tz: 0, ang: Math.random() * 6.28, timer: Math.random() * A.rate };
  a.tx = a.x; a.tz = a.z;
  animals.push(a); pen.animals.push(a);
  toast("买了一只" + A.name + "  -" + A.cost + " 安币");
  syncBar();
}

/* ===================== 11b. 马 · 测试金 · 出售建筑 · 集市面板 ===================== */
function buyHorse() {
  if (horse.owned) { toast("你已经有一匹马了"); return; }
  if (state.money < HORSE_PRICE) { toast("安币不够，买马要 " + HORSE_PRICE + " 安币"); return; }
  state.money -= HORSE_PRICE;
  horse.owned = true; horse.mounted = false; horse.coming = false; horse.ang = -Math.PI / 2;
  let placed = false;
  for (const [ox, oz] of [[17, 8], [21, 14], [-19, 16], [24, -4], [13, 20], [-24, -8]]) {
    const x = market.x + ox, z = market.z + oz;
    if (walkable(x, z) && !collideStatic(x, z, 2.2)) { horse.x = x; horse.z = z; placed = true; break; }
  }
  if (!placed) { horse.x = market.x + 17; horse.z = market.z + 8; }
  toast("买了一匹马！它在集市边等你——走到跟前按 E 上马");
  syncBar(); panelSig = ""; save();
}
function mountHorse() {
  horse.mounted = true; horse.coming = false;
  player.x = horse.x; player.z = horse.z; player.ang = horse.ang;
  toast("上马 · 远途就靠它了（E 下马）");
}
function dismountHorse() {
  horse.mounted = false; horse.x = player.x; horse.z = player.z; horse.ang = player.ang;
  const ca = Math.cos(player.ang + Math.PI / 2), sa = Math.sin(player.ang + Math.PI / 2);
  for (const s of [1, -1]) {
    const x = player.x + ca * 4.6 * s, z = player.z + sa * 4.6 * s;
    if (walkable(x, z) && !collideStatic(x, z, player.r)) { player.x = x; player.z = z; break; }
  }
  toast("下马 · 马留在原地，HUD「唤马」可叫它过来");
}
function callHorse() {
  if (!horse.owned || horse.mounted) return;
  if (Math.hypot(horse.x - player.x, horse.z - player.z) < 6) { toast("马儿就在身边"); return; }
  horse.coming = true; horse.comeT = 0; horse.stuckT = 0; horse.lastX = horse.x; horse.lastZ = horse.z;
  toast("唤马 · 它正跑过来");
}
function horseRespawnNear() {           // 唤马被地形卡死时的兜底：直接落到玩家身边空地
  for (const [ox, oz] of [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]]) {
    const x = player.x + ox, z = player.z + oz;
    if (walkable(x, z) && !collideStatic(x, z, 2.2)) { horse.x = x; horse.z = z; break; }
  }
  horse.coming = false; horse.stuckT = 0; horse.comeT = 0;
  toast("马儿绕不过来，直接跑到了你身边");
}
function updateHorseCome(dt) {
  const dx = player.x - horse.x, dz = player.z - horse.z;
  const d = Math.hypot(dx, dz);
  if (d < 5) { horse.coming = false; toast("马儿跑到你身边了"); return; }
  horse.comeT += dt;
  const step = RIDE_SPD * dt, ux = dx / d, uz = dz / d;
  horse.ang = Math.atan2(uz, ux);
  const nx = horse.x + ux * step, nz = horse.z + uz * step;
  if (walkable(nx, horse.z) && !collideStatic(nx, horse.z, 2.2)) horse.x = nx;
  if (walkable(horse.x, nz) && !collideStatic(horse.x, nz, 2.2)) horse.z = nz;
  if (Math.hypot(horse.x - horse.lastX, horse.z - horse.lastZ) < 0.4) {
    horse.stuckT += dt;
    if (horse.stuckT > 1.2 || horse.comeT > 25) horseRespawnNear();
  } else { horse.stuckT = 0; horse.lastX = horse.x; horse.lastZ = horse.z; }
}
function claimGrant() {
  if (state.testClaimed) { toast("测试金已经领过了（每档一次）"); return; }
  state.testClaimed = true;
  state.money += TEST_GRANT;
  toast("领取测试金 +" + TEST_GRANT.toLocaleString("en-US") + " 安币（测试专用）");
  syncBar(); panelSig = ""; save();
}
/* 出售自建建筑：按买价全额返还（宿主规则：售卖所得全额归卖家，不抽成） */
function sellBuilding(b) {
  const fp = FOOT[b.kind];
  if (b.pen) {
    if (b.animals.length) { toast("栏里还有 " + b.animals.length + " 只牲畜，不能出售"); return; }
    const got = [];
    for (const k in b.goods) {
      if (b.goods[k]) { addGood(k, b.goods[k]); got.push(GOOD_NAME[k] + "×" + b.goods[k]); b.goods[k] = 0; }
    }
    if (got.length) toast("先把栏里的 " + got.join(" ") + " 收进筐里");
    pens.splice(pens.indexOf(b), 1);
  } else {
    houses.splice(houses.indexOf(b), 1);
  }
  state.money += fp.cost;
  toast("出售" + fp.name + "  →  +" + fp.cost + " 安币（全额返还）");
  syncBar(); panelSig = ""; save();
}
/* 集市交易面板（靠近集市时显示；状态签名变化才重建，避免每帧重排 DOM） */
let panelSig="";function syncMarketPanel(){}
/* ===================== 12. 建造 ===================== */
function ghostAt() {
  if (buildSel < 0) { ghost = null; return; }
  const kind = BUILD_ORDER[buildSel];
  const fp = FOOT[kind];
  const info = nearRoad(mouse.wx, mouse.wz);
  const x = Math.round(mouse.wx), z = Math.round(mouse.wz);
  const ang = info.d < 130 ? info.ang : 0;
  ghost = { kind, x, z, ang, w: fp.w, d: fp.d, h: fp.h };
  ghost.err = placeError(ghost);
}
function placeError(b) {
  const fp = FOOT[b.kind];
  if (b.x < B.minX + 30 || b.z < B.minZ + 30 || b.x > B.maxX - 30 || b.z > B.maxZ - 30) return "太靠地图边缘";
  const hw = b.w / 2, hd = b.d / 2, c = Math.cos(b.ang), s = Math.sin(b.ang);
  for (const [u, v] of [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd],[0,0]]) {
    if (isWater(b.x + u * c - v * s, b.z + u * s + v * c, 1)) return "这里是水面";
  }
  if (nearRoad(b.x, b.z).d < 3) return "压到路面了";
  const lm = landmarkDist(b.x, b.z);
  if (lm.d < Math.max(hw, hd) * 0.4) return "离地标太近（" + lm.name + "）";
  if (inReserved(b.x, b.z, 6)) return "这里是预留地（牧场/宅地）";
  for (const h of houses) if (obbOverlap(b, h, 2)) return "和建筑重叠";
  if (obbOverlap(b, market, 2.5)) return "和集市重叠";
  for (const p of pens) if (obbOverlap(b, p, 2)) return "和栏舍重叠";
  for (const t of trees) if (Math.hypot(t.x - b.x, t.z - b.z) < t.r + Math.min(hw, hd) * 0.7) return "树挡着";
  if (state.money < fp.cost) return "安币不够（" + fp.cost + " 安币）";
  return null;
}
function attemptBuild() {
  if (!ghost) return;
  ghost.err = placeError(ghost);          // 实时复核，防止同点重复触发建造
  if (ghost.err) { toast(ghost.err); return; }
  const fp = FOOT[ghost.kind];
  state.money -= fp.cost;
  const b = { kind: ghost.kind, x: ghost.x, z: ghost.z, ang: ghost.ang, w: fp.w, d: fp.d, h: fp.h };
  if (fp.pen) {
    b.pen = true; b.penKind = ghost.kind; b.cap = fp.cap; b.animals = []; b.goods = {};
    pens.push(b);
  } else {
    houses.push(b);
  }
  toast("盖好了：" + fp.name + "  -" + fp.cost + " 安币");
  syncBar();
}

/* ===================== 13. 更新 ===================== */
function walkable(x, z) {
  if (x < B.minX + 6 || z < B.minZ + 6 || x > B.maxX - 6 || z > B.maxZ - 6) return false;
  if (isWater(x, z, -0.5)) return false;
  return true;
}
function collideStatic(x, z, r) {
  for (const h of houses) if (hitOBB(x, z, r, h)) return true;
  if (hitOBB(x, z, r, market)) return true;
  for (const t of trees) {
    if (Math.abs(t.x - x) > 14 || Math.abs(t.z - z) > 14) continue;
    if (Math.hypot(t.x - x, t.z - z) < 2.3 + r) return true;
  }
  return false;
}
let joyVec = { x: 0, z: 0 };
function update(dt) {
  state.t += dt;
  state.hour = (state.hour + dt * 24 / DAY_SEC) % 24;

  let mx = 0, mz = 0;
  if (keys["a"] || keys["arrowleft"]) mx -= 1;
  if (keys["d"] || keys["arrowright"]) mx += 1;
  if (keys["w"] || keys["arrowup"]) mz -= 1;
  if (keys["s"] || keys["arrowdown"]) mz += 1;
  if (joyVec.x || joyVec.z) { mx += joyVec.x; mz += joyVec.z; }
  player.moving = !!(mx || mz);
  if (player.moving) {
    const L = Math.hypot(mx, mz); mx /= L; mz /= L;
    player.ang = Math.atan2(mz, mx);
    player.face = Math.abs(mz) >= Math.abs(mx) ? (mz < 0 ? "N" : "S") : (mx < 0 ? "W" : "E");
    player.walkPh += dt * (horse.mounted ? 13 : 9);
    const step = (horse.mounted ? RIDE_SPD : player.spd) * dt;
    const prad = horse.mounted ? 2.4 : player.r;
    const nx = player.x + mx * step, nz = player.z + mz * step;
    if (walkable(nx, player.z) && !collideStatic(nx, player.z, prad)) player.x = nx;
    if (walkable(player.x, nz) && !collideStatic(player.x, nz, prad)) player.z = nz;
  }
  const k = 1 - Math.pow(0.0025, dt);
  cam.x += (player.x - cam.x) * k;
  cam.z += (player.z - cam.z) * k;

  if (horse.owned) {
    if (horse.mounted) { horse.x = player.x; horse.z = player.z; horse.ang = player.ang; }
    else if (horse.coming) updateHorseCome(dt);
  }

  const daytime = state.hour > 6 && state.hour < 20;
  for (const a of animals) {
    const A = ANIMALS[a.type];
    const d = Math.hypot(a.tx - a.x, a.tz - a.z);
    if (d < 0.8) {
      const p = a.pen, c = Math.cos(p.ang), s = Math.sin(p.ang);
      const u = (Math.random() - 0.5) * (p.w - 5), v = (Math.random() - 0.5) * (p.d - 5);
      a.tx = p.x + u * c - v * s; a.tz = p.z + u * s + v * c;
    } else {
      const spd = 1.1 + A.r * 0.8;
      const ax = (a.tx - a.x) / d, az = (a.tz - a.z) / d;
      a.x += ax * spd * dt; a.z += az * spd * dt;
      a.ang = Math.atan2(az, ax);
    }
    if (daytime) {
      a.timer += dt;
      if (a.timer >= A.rate) {
        a.timer -= A.rate;
        a.pen.goods[A.good] = (a.pen.goods[A.good] || 0) + 1;
      }
    }
  }
  ghostAt();
  if (toastT > 0) {
    toastT -= dt;
    if(toastT<=0)notice="";
  }
  updateHUD();
  tickSave(dt);
}

function syncBar(){}
function updateHUD(){}
/* ===================== 16. 存档 ===================== */
let saveT = 0;
function save(){if(inTransaction)return true;return persist();}
function tickSave(dt) { saveT += dt; if (saveT > 6) { saveT = 0; save(); } }
function load() {
  let d = null;
  d=restoreData;
  if(!d)return false;
  state.money = d.money ?? START_MONEY;
  state.inv = d.inv || {};
  state.hour = d.hour ?? 7.5;
  state.testClaimed = !!d.testClaimed;                    // 旧档无此字段 → 未领取，可正常领
  if (d.player) { player.x = d.player.x; player.z = d.player.z; }
  if (d.horse) {                                          // 旧档无 horse 字段 → 默认无马
    horse.owned = true;
    horse.x = d.horse.x ?? player.x; horse.z = d.horse.z ?? player.z;
    horse.ang = d.horse.ang ?? -Math.PI / 2;
    horse.mounted = !!d.horse.mounted;
    if (horse.mounted) { horse.x = player.x; horse.z = player.z; }
  }
  for (const h of (d.houses || [])) {
    const fp = FOOT[h.kind]; if (!fp) continue;
    houses.push({ kind: h.kind, x: h.x, z: h.z, ang: h.ang, w: fp.w, d: fp.d, h: fp.h });
  }
  pens = []; animals = [];
  for (const p of (d.pens || [])) {
    const fp = FOOT[p.kind]; if (!fp) continue;
    const np = { kind: p.kind, x: p.x, z: p.z, ang: p.ang, w: fp.w, d: fp.d, h: fp.h,
                 pen: true, penKind: p.kind, cap: fp.cap, goods: p.goods || {}, animals: [] };
    pens.push(np);
    for (const a of (p.animals || [])) {
      const na = { type: a.type, pen: np, x: a.x, z: a.z, tx: a.x, tz: a.z, ang: 0, timer: Math.random() * ANIMALS[a.type].rate };
      np.animals.push(na); animals.push(na);
    }
  }
  return true;
}


function serialize(){return {v:1,money:state.money,inv:{...state.inv},hour:state.hour,testClaimed:state.testClaimed,
 horse:horse.owned?{x:horse.x,z:horse.z,ang:horse.ang,mounted:horse.mounted}:null,player:{x:player.x,z:player.z},
 houses:houses.filter(h=>!h.dressing).map(h=>({kind:h.kind,x:h.x,z:h.z,ang:h.ang})),
 pens:pens.map(p=>({kind:p.kind,x:p.x,z:p.z,ang:p.ang,goods:{...p.goods},animals:p.animals.map(a=>({type:a.type,x:a.x,z:a.z}))}))};}
function valid(d){
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=B.minX&&p.x<=B.maxX&&p.z>=B.minZ&&p.z<=B.maxZ;
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
 const goods=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>Object.hasOwn(SELL,k)&&count(v));
 const building=p=>point(p)&&Number.isFinite(p.ang)&&Object.hasOwn(FOOT,p.kind);
 return d&&d.v===1&&count(d.money)&&goods(d.inv)&&Number.isFinite(d.hour)&&d.hour>=0&&d.hour<24&&point(d.player)
 &&(d.testClaimed===undefined||typeof d.testClaimed==='boolean')
 &&(d.horse==null||(point(d.horse)&&Number.isFinite(d.horse.ang)&&typeof d.horse.mounted==='boolean'))
 &&Array.isArray(d.houses)&&d.houses.length<=2000&&d.houses.every(h=>building(h)&&!FOOT[h.kind].pen)
 &&Array.isArray(d.pens)&&d.pens.length<=2000&&d.pens.every(p=>building(p)&&FOOT[p.kind].pen&&goods(p.goods)
 &&Array.isArray(p.animals)&&p.animals.length<=FOOT[p.kind].cap&&p.animals.every(a=>point(a)&&Object.hasOwn(ANIMALS,a.type)&&ANIMALS[a.type].pen===p.kind));
}
function restore(d){
 houses=houses.filter(h=>h.dressing);pens=[];animals=[];
 Object.assign(horse,{owned:false,mounted:false,coming:false});restoreData=d;load();restoreData=null;
 cam.x=player.x;cam.z=player.z;
}
function persist(){
 if(blocked)return false;
 try{const value=serialize();if(!valid(value))throw Error('invalid');storage.setItem(SAVE_KEY,JSON.stringify(value));saveError='';return true;}
 catch{saveError='未能保存，进度已保留在原档，请重试';onNotice(saveError);return false;}
}
function transact(fn){
 if(blocked)return {ok:false,error:{message:saveError}};
 const before=serialize();inTransaction=true;
 try{fn();}finally{inTransaction=false;}
 if(!persist()){restore(before);return {ok:false,error:{message:saveError}};}
 return {ok:true};
}
genWorld();
try{const raw=storage.getItem(SAVE_KEY);if(raw){const d=JSON.parse(raw);if(!valid(d))throw Error('invalid');restore(d);}}
catch{blocked=true;saveError='这个试玩存档暂时无法读取，原数据保留；请勿清档';}
let disposed=false;
function resizeNative(width,height,ratio=1){VW=width;VH=height;DPR=Math.min(2,Math.max(1,ratio));cv.width=Math.round(width*DPR);cv.height=Math.round(height*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);vigCv=null;}
function model(){
 const mine=[...houses.filter(h=>!h.dressing),...pens];
 let prompt='左下摇杆行走 · 建造后点空地放置';
 if(horse.mounted)prompt='骑行中 · 点交互下马';
 else if(horse.owned&&Math.hypot(horse.x-player.x,horse.z-player.z)<8)prompt='点交互上马';
 else if(Math.hypot(market.x-player.x,market.z-player.z)<44)prompt='勐卯集市 · 可卖货、买马和领测试金';
 else if(nearestPen())prompt='靠近栏舍 · 点交互收取产物';
 if(ghost)prompt=ghost.err||('点空地放置'+FOOT[ghost.kind].name);
 return {money:state.money,hour:state.hour,inventory:{...state.inv},selected:buildSel,
 nearMarket:Math.hypot(market.x-player.x,market.z-player.z)<44,horse:{...horse},
 buildings:mine.map((b,i)=>({id:String(i),name:FOOT[b.kind].name,cost:FOOT[b.kind].cost,blocked:!!(b.pen&&b.animals.length)})),
 prompt,notice,error:saveError||assetError,loading:UH_IMGS.some(im=>!im.__ready),
 player:{...player},camera:{...cam},counts:{houses:houses.length,pens:pens.length,animals:animals.length},
 owned:serialize(),goods:pens.map(p=>({...p.goods})),version:'muse-a4cd210-wechat-v1'};
}
return {
 resize:resizeNative,
 update(dt){if(!disposed&&!blocked)update(Math.max(0,Math.min(.05,dt)));},
 render(){if(!disposed&&VW&&VH)render();},
 move(x,z){joyVec={x:Number(x)||0,z:Number(z)||0};},
 select(i){buildSel=buildSel===i?-1:i;ghostAt();},
 placeScreen(x,y){if(buildSel<0)return{ok:false};const p=screenToWorld(x,y);mouse.wx=p.x;mouse.wz=p.z;ghostAt();if(ghost?.err){toast(ghost.err);return{ok:false};}return transact(attemptBuild);},
 action(id,arg){
  if(id==='select'){this.select(arg);return{ok:true};}
  if(id==='cancel'){buildSel=-1;ghost=null;return{ok:true};}
  if(id==='zoomIn'||id==='zoomOut'){cam.zoom=clamp(cam.zoom*(id==='zoomIn'?1.2:1/1.2),1.4,9);return{ok:true};}
  if(id==='callHorse'){callHorse();return{ok:true};}
  if(['grant','buyHorse','sellGoods','sellBuilding'].includes(id)&&Math.hypot(market.x-player.x,market.z-player.z)>=44){toast('走近勐卯集市再交易');return{ok:false};}
  const fn={grant:claimGrant,buyHorse,interact,animal:()=>{if(ANIMALS[arg])buyAnimal(arg);},sellGoods,
   sellBuilding:()=>{const b=[...houses.filter(h=>!h.dressing),...pens][Number(arg)];if(b&&!(b.pen&&b.animals.length))sellBuilding(b);}}[id];
  if(!fn)return{ok:false};return transact(fn);
 },
 zoom(factor){cam.zoom=clamp(cam.zoom*factor,1.4,9);},
 snapshot:model,save:persist,
 dispose(){disposed=true;joyVec={x:0,z:0};for(const c of tileCache.values()){c.width=0;c.height=0;}tileCache.clear();shadowCv.width=0;shadowCv.height=0;if(vigCv){vigCv.width=0;vigCv.height=0;}},
};
}
