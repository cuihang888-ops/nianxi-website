import Houses from '../vendor/houses.cjs';

const STORY_HEIGHT = 2.55;

const wallColors = {
  bamboo: ['#e3c793','#c3a372','#fae9c0','#8b6a49'],
  plank: ['#c6976b','#ac7c56','#efd0a3','#75543b'],
  lumber: ['#ae805b','#91694c','#dab288','#634b3a'],
  plaster: ['#eee3cf','#cfbea4','#fff1d4','#91694f'],
  tileFace: ['#ead5ba','#cdb79c','#fff0d4','#9a6c4c'],
};
const roofColors = {
  thatch: ['#c7975e','#b0804f','#ddae70','#856449'],
  tin: ['#88989b','#73858b','#afbbb3','#5f7076'],
  tileDark: ['#626576','#55596b','#848490','#454552'],
  tileRed: ['#af6c58','#9a594a','#cc8c71','#784a42'],
  shingle: ['#927454','#806347','#b09166','#654c40'],
};
const colorSets = {
  cottage: ['lumber_cabin','thatch_bamboo','veranda_wood'],
  twostorey: ['dai_stilt','brick_dai','veranda_wood'],
  terrace: ['veranda_wood','brick_dai','dai_stilt'],
  barn: ['thatch_bamboo','lumber_cabin'],
  shed: ['lumber_cabin','thatch_bamboo'],
};

export function styleForStreetHouse(house) {
  const palette = colorSets[house.kind] || colorSets.cottage;
  const index = Houses.variantFor('frontage',0,house.seed ?? house.id) % palette.length;
  return palette[index];
}

export function styleForOwnedHouse(home) {
  return home?.bamboo ? 'dai_stilt' : 'lumber_cabin';
}

/** Adapt the approved house catalogue to the perspective renderer's occupied parcels. */
export function createCozyBuildings({geometry}) {
  const {hexc, mix, quad, tri} = geometry;
  const colors = new Map();
  function color(hex) {
    if (!colors.has(hex)) colors.set(hex,hexc(hex));
    return colors.get(hex);
  }

  function draw(house,{styleId=styleForStreetHouse(house),tier=0,time='noon',detail=true}={}) {
    const style = Houses.STYLE_MAP[styleId] || Houses.STYLE_MAP.dai_stilt;
    const spec = Houses.resolveParams(style,tier);
    const explicitModel = Boolean(house.styleId);
    const seed = Houses.variantFor(style.id,tier,house.seed ?? house.id);
    const random = geometry.rng(seed);
    const night = time === 'dusk' || time === 'night';
    const material = hex => night ? mix(color(hex),color('#59647c'),time === 'night' ? .43 : .26) : color(hex);
    const [wall,wallEnd,trim,timber] = (wallColors[spec.wall] || wallColors.bamboo).map(material);
    const [roof,roofShade,roofLight,ridge] = (roofColors[spec.roof] || roofColors.tileDark).map(material);
    const tint = .05 + random()*.12;
    const upperWall = mix(wall,trim,tint);
    const lowerWall = mix(wall,timber,tint*.6);
    const warmWood = mix(timber,trim,.19);
    const plankLight = mix(warmWood,trim,.26);
    const windowColor = color(night ? '#f4ce8b' : '#585e55');
    const windowShade = color(night ? '#c6925d' : '#797b68');
    const doorColor = material('#795941');
    const gutter = mix(ridge,roof,.25);
    const width = house.width ?? style.footprint.w;
    const depth = house.depth ?? style.footprint.d;
    const ax = width/2, az = depth/2;
    const angle = house.ry ?? 0, c = Math.cos(angle), s = Math.sin(angle);
    const smallShed = house.kind === 'shed';
    const storeys = Math.max(spec.storeys ?? 1,house.kind === 'twostorey' ? 2 : 1);
    const stilt = smallShed ? .13 : spec.stilt;
    const floor = stilt + storeys * (smallShed ? 1.92 : STORY_HEIGHT);
    // Existing street spacing leaves room for the eaves without blocking alleys.
    const overhang = smallShed ? .26 : explicitModel ? .72 : .36;
    const peak = floor + Math.min(smallShed ? 1.55 : 3.45,az*(spec.pitch || .9)*.94);
    const skirt = smallShed ? .13 : .23;
    const porch = !smallShed && (spec.deck || spec.balcony || spec.courtyard);
    const porchDepth = house.setback ? Math.min(.85,house.setback*.8) : 1.1;
    const pillar = smallShed ? .12 : .16;

    function point(x,y,z) {
      return {x:house.x+x*c+z*s,y,z:house.z-x*s+z*c};
    }
    // The renderer uses a depth-sorted face list. Compose each facade as adjacent
    // surfaces so panes and trim do not fight with a wall drawn behind them.
    function face(vertices,paint,hint) {
      const p=vertices.map(vertex=>point(...vertex));
      const normalFrom=hint ? point(...hint) : undefined;
      if (p.length===3) tri(p[0],p[1],p[2],paint,normalFrom,!hint,true);
      else quad(p[0],p[1],p[2],p[3],paint,normalFrom,!hint,true);
    }
    function pier(x,z,xSize,zSize,bottom,top,paint) {
      if (top<=bottom) return;
      const l=x-xSize/2, r=x+xSize/2, b=z-zSize/2, f=z+zSize/2;
      const side = mix(paint,timber,.22);
      const inside=[x,(top+bottom)*.5,z];
      face([[l,bottom,f],[r,bottom,f],[r,top,f],[l,top,f]],paint,inside);
      face([[r,bottom,b],[l,bottom,b],[l,top,b],[r,top,b]],side,inside);
      face([[l,bottom,b],[l,bottom,f],[l,top,f],[l,top,b]],side,inside);
      face([[r,bottom,f],[r,bottom,b],[r,top,b],[r,top,f]],side,inside);
      face([[l,top,b],[r,top,b],[r,top,f],[l,top,f]],mix(paint,trim,.14),inside);
    }

    function facade(half,depthAt,positive,sideWall=false) {
      const sign=positive ? 1 : -1;
      const inside=[0,stilt+.7,0];
      const p=(v,y)=>sideWall ? [depthAt*sign,y,v] : [v,y,depthAt*sign];
      const main=positive&&!sideWall;
      const wallShade=sideWall ? wallEnd : main ? upperWall : lowerWall;
      const darkWall=mix(wallShade,timber,.2);
      function rect(left,right,low,high,paint) {
        if (right-left<.004 || high-low<.004) return;
        face([p(left,low),p(right,low),p(right,high),p(left,high)],paint,inside);
      }
      function boards(left,right,low,high) {
        if (low>=high) return;
        if (!detail || high-low<.62 || spec.wall === 'plaster' || spec.wall === 'tileFace') {
          rect(left,right,low,high,wallShade);
          return;
        }
        const count=Math.max(2,Math.round((high-low)/.49));
        const layer=(high-low)/count;
        for(let row=0;row<count;row++) {
          const y=low+row*layer;
          rect(left,right,y,y+layer,mix(wallShade,darkWall,row%2 ? .30 : .10));
        }
      }
      function opening(left,right,low,high,isDoor) {
        const frame=Math.min(.13,(right-left)*.14);
        const jamb=main ? trim : mix(trim,wallEnd,.24);
        rect(left,right,low,low+frame,jamb);
        rect(left,right,high-frame,high,jamb);
        rect(left,left+frame,low+frame,high-frame,jamb);
        rect(right-frame,right,low+frame,high-frame,jamb);
        const mid=(left+right)*.5;
        if (isDoor) {
          rect(left+frame,mid,low+frame,high-frame,doorColor);
          rect(mid,right-frame,low+frame,high-frame,mix(doorColor,warmWood,.35));
          return;
        }
        rect(left+frame,mid-.027,low+frame,high-frame,windowColor);
        rect(mid+.027,right-frame,low+frame,high-frame,windowShade);
        rect(mid-.027,mid+.027,low+frame,high-frame,jamb);
      }
      const levelHeight=(floor-stilt)/storeys;
      const bays=smallShed ? 1 : main ? 3 : 2;
      const bandWidth=2*half/bays;
      for (let level=0;level<storeys;level++) {
        const baseY=stilt+level*levelHeight;
        const topY=baseY+levelHeight;
        for (let bay=0;bay<bays;bay++) {
          const x=-half+bay*bandWidth;
          const x2=x+bandWidth;
          const centre=(x+x2)*.5;
          const door=main && level===0 && bay===Math.floor(bays/2);
          const blank=!door && (smallShed || !detail && !main || !main && bay===0);
          if (blank) {
            boards(x,x2,baseY,topY);
            continue;
          }
          const ww=Math.min(door ? .96 : 1.12,bandWidth*(door ? .72 : .66));
          const offset=detail && !door && bay===0 ? bandWidth*.04 : 0;
          const left=centre-ww/2+offset,right=centre+ww/2+offset;
          const low=baseY+(door ? .02 : .86);
          const high=baseY+(door ? 1.82 : 1.68);
          boards(x,left,baseY,topY);
          boards(right,x2,baseY,topY);
          boards(left,right,baseY,low);
          boards(left,right,high,topY);
          opening(left,right,low,high,door);
        }
      }
    }

    if (stilt>.42) {
      const supports=ax>2.8 ? [-ax+.21,0,ax-.21] : [-ax+.2,ax-.2];
      for (const x of supports) {
        for (const z of [-az+.19,az-.18]) pier(x,z,pillar,pillar,0,stilt,warmWood);
      }
      pier(0,0,width+.16,depth+.12,stilt-.20,stilt,warmWood);
      if (detail && porch && (!house.setback || house.setback>.86)) {
        const steps=Math.min(5,Math.ceil(stilt/.32));
        const stairDepth=house.setback ? Math.min(.55,house.setback-porchDepth+.25) : 1.2;
        const stairX=width>.5 ? width/6 : 0;
        for (let i=0;i<steps;i++) {
          const step=(i+.5)*stairDepth/steps;
          pier(stairX,az+porchDepth+step,.98,stairDepth/steps+.03,0,
            stilt*(steps-i)/steps,plankLight);
        }
      }
    } else {
      pier(0,0,width+.09,depth+.08,0,Math.max(.10,stilt),mix(timber,trim,.44));
    }

    facade(ax,az,true);
    facade(ax,az,false);
    facade(az,ax,true,true);
    facade(az,ax,false,true);
    if (detail && !smallShed) {
      for (const side of [-1,1]) {
        for (const x of [-ax+.06,ax-.06]) pier(x,side*az,.11,.12,stilt,floor,warmWood);
        if (storeys>1) pier(0,side*az,width+.1,.11,stilt+STORY_HEIGHT-.055,stilt+STORY_HEIGHT+.06,plankLight);
      }
    }

    if (porch) {
      pier(0,az+porchDepth/2,width+.23,porchDepth,stilt-.18,stilt,plankLight);
      if (detail && spec.railing) {
        for (const sign of [-1,1]) {
          const end=sign*ax;
          const start=sign*ax*.41;
          const midpoint=(end+start)*.5;
          pier(midpoint,az+porchDepth,Math.abs(end-start),.085,stilt+.56,stilt+.66,plankLight);
          for (const x of [end,start,midpoint]) pier(x,az+porchDepth,.082,.085,stilt,stilt+.64,warmWood);
        }
      }
    }

    // Roof strips provide a raised ridge and hand-painted tile courses. Every
    // face follows the rotated parcel, including the rear elevations.
    const eave=ax+overhang, reach=az+overhang;
    const shape=spec.roof==='thatch' ? .93 : .87;
    const roofHeight=fraction=>floor+(peak-floor)*fraction**shape;
    for (const sign of [-1,1]) {
      const gableX=sign*ax;
      face([[gableX,floor,-az],[gableX,floor,az],[gableX,roofHeight(1)-.10,0]],wallEnd,[0,floor,0]);
      if (detail && !smallShed) {
        // A dark, timber-framed vent sits near the apex inside each end wall.
        const frameX=sign*(ax+.02);
        face([[frameX,floor+.44,-.27],[frameX,floor+.44,.27],[frameX,floor+.91,.19],
          [frameX,floor+.91,-.19]],warmWood,[0,floor,0]);
      }
    }
    const roofStart=geometry.triangles.length;
    const rows=detail ? (smallShed ? 5 : 7) : 3;
    for (const sign of [-1,1]) {
      for (let row=0;row<rows;row++) {
        const t0=row/rows,t1=(row+1)/rows;
        const z0=sign*reach*(1-t0),z1=sign*reach*(1-t1);
        const surface=mix(sign>0 ? roof : roofShade,roofLight,.07+row/rows*.22+random()*.08);
        // Split each roof course into staggered broad tiles at walking distance.
        const split=detail && !smallShed ? (row%2 ? .29 : -.26) : 0;
        const across=detail && !smallShed
          ? [-eave,split,eave] : [-eave,eave];
        const top=roofHeight(t1),bottom=roofHeight(t0);
        for (const edge of [-eave,eave]) {
          face([[edge,bottom-.14,z0],[edge,bottom,z0],[edge,top,z1],[edge,top-.14,z1]],gutter,[0,floor,0]);
        }
        for (let tile=0;tile<across.length-1;tile++) {
          const left=across[tile],right=across[tile+1];
          const paint=mix(surface,tile%2===0 ? roofShade : roofLight,random()*.20);
          const lipZ=z0+(z1-z0)*.18;
          if (detail) {
            const lipY=bottom+(top-bottom)*.18;
            face([[left,bottom,z0],[right,bottom,z0],[right,lipY,lipZ],[left,lipY,lipZ]],
              mix(paint,ridge,.37),[0,floor-.3,0]);
            face([[left,lipY,lipZ],[right,lipY,lipZ],[right,top,z1],[left,top,z1]],paint,[0,floor-.3,0]);
          } else {
            face([[left,bottom,z0],[right,bottom,z0],[right,top,z1],[left,top,z1]],paint,[0,floor-.3,0]);
          }
        }
      }
      const pieces=detail ? Math.ceil(eave*2/1.1) : 1;
      for (let piece=0;piece<pieces;piece++) {
        const left=-eave+eave*2*piece/pieces,right=-eave+eave*2*(piece+1)/pieces;
        face([[left,floor-skirt,sign*reach],[right,floor-skirt,sign*reach],
          [right,floor+.012,sign*reach],[left,floor+.012,sign*reach]],gutter,[0,floor-.3,0]);
      }
    }
    pier(0,0,eave*2+.12,.13,peak-.06,peak+.12,ridge);
    if ((spec.ridgeOrnament || house.kind==='twostorey') && !smallShed) {
      for (const sign of [-1,1]) {
        const x=sign*(eave-.03);
        const tip=sign*(eave+.14);
        const paint=mix(ridge,roofLight,.34);
        face([[x,peak-.03,.068],[tip,peak+.48,.035],[sign*(eave+.35),peak+.55,.02],
          [tip,peak+.17,.063]],paint);
        face([[x,peak-.03,-.068],[tip,peak+.48,-.035],[sign*(eave+.35),peak+.55,-.02],
          [tip,peak+.17,-.063]],paint);
      }
    }
    for(let index=roofStart;index<geometry.triangles.length;index++) geometry.triangles[index].roofBias=.7;
    if (detail && spec.courtyard) {
      const landing=az+porchDepth;
      for (const sign of [-1,1]) {
        const x=sign*(ax*.74);
        pier(x,landing,ax*.48,.13,0,.79,wallEnd);
        pier(x,landing,ax*.50,.20,.78,.89,trim);
      }
      const posts=[-ax*.43,ax*.43];
      for (const x of posts) pier(x,landing,.24,.24,0,1.63,warmWood);
      const west=posts[0]-.23,east=posts[1]+.23;
      face([[west,1.62,landing+.34],[east,1.62,landing+.34],[east,1.98,landing-.37],
        [west,1.98,landing-.37]],roof,[0,1.35,0]);
    }
    if (detail && spec.chimney && seed%3!==0) {
      const x=seed%2 ? -ax*.62 : ax*.56;
      const z=-az*.38;
      const y=roofHeight(1-Math.abs(z)/reach)-.16;
      const stone=material('#a58a76');
      pier(x,z,.52,.52,y,y+.98,stone);
      pier(x,z,.65,.62,y+.85,y+1.04,ridge);
    }
    if (detail && spec.lowerEave && porch) {
      const outer = az+porchDepth+.12;
      const outerY = stilt + 2.22;
      const pieces=Math.ceil((width+.44)/1.1);
      for (let piece=0;piece<pieces;piece++) {
        const left=-ax-.22+(width+.44)*piece/pieces,right=left+(width+.44)/pieces;
        face([[left,outerY,outer],[right,outerY,outer],[right,outerY+.34,az+.035],
          [left,outerY+.34,az+.035]],mix(roof,roofLight,piece%2 ? .09 : .04),[0,stilt,0]);
        face([[left,outerY-.085,outer],[right,outerY-.085,outer],
          [right,outerY,outer],[left,outerY,outer]],ridge,[0,stilt,0]);
      }
    }
  }

  return {draw};
}

