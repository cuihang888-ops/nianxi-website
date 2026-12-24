import {FUSION_MAP_LAYOUT} from '../open-world/fusion-map-layout.js';
import Houses from '../open-world/vendor/houses.cjs';

const clone=value=>JSON.parse(JSON.stringify(value));
const finitePoint=point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.z);
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
const source=FUSION_MAP_LAYOUT.elements['reserved-homestead'];
if(!source?.center||!source?.bounds)throw new Error('Reserved RuiLi homestead anchor is required');
const origin=clone(source.center),style=Houses.STYLE_MAP.dai_stilt;
const localBounds={minX:source.bounds.minX-origin.x,maxX:source.bounds.maxX-origin.x,minZ:source.bounds.minZ-origin.z,maxZ:source.bounds.maxZ-origin.z};
const rect=(id,kind,x,z,width,depth,extra={})=>({id,kind,x,z,width,depth,...extra});

/** Layout and source references only: no new art, economics, save or map edits. */
export const HOME_COMPONENT_LAYOUT=freeze({
  id:'ruili-personal-home-environment-v1',
  mapVersion:FUSION_MAP_LAYOUT.id,
  sourceElementId:source.id,
  origin,
  bounds:localBounds,
  sourceBounds:clone(source.bounds),
  coordinates:{space:'homestead-local',axes:{x:'east',z:'south',y:'up'},rotation:0},
  house:rect('home-house','house',-1,-4,style.footprint.w,style.footprint.d,{
    styleId:'dai_stilt',tier:1,seed:'ruili-first-home',
    footprint:{w:style.footprint.w,d:style.footprint.d,width:style.footprint.w,depth:style.footprint.d},
    anchor:'ground-center',rotation:0,enterable:false,
    // drawHouse uses source front-left on the ground, not its painted bbox.
    // Source depth goes north (world -z); source elevation is screen -y.
    drawing:{source:'src/open-world/vendor/houses.cjs',projection:{kx:.62,ky:.34},sourceAnchor:'front-left-ground',
      frontLeftOffset:{x:-style.footprint.w/2,z:style.footprint.d/2},
      centerFromSource:{screenX:style.footprint.w/2+style.footprint.d*.31,screenY:-style.footprint.d*.17},
      unitsPerWorldUnit:1},
    approach:{x:-1,z:-.3},
  }),
  yard:rect('home-yard','yard',-.5,1.4,14,5.4,{surfaceRef:'packed-earth',walkable:true}),
  beds:[
    rect('home-bed-01','bed',-6.2,5,2.8,1.3,{cropRef:'existing-home-crop',slot:0}),
    rect('home-bed-02','bed',-2.5,5,2.8,1.3,{cropRef:'existing-home-crop',slot:1}),
    rect('home-bed-03','bed',-6.2,8.1,2.8,1.3,{cropRef:'existing-home-crop',slot:2}),
    rect('home-bed-04','bed',-2.5,8.1,2.8,1.3,{cropRef:'existing-home-crop',slot:3}),
  ],
  animalZone:rect('home-animal-zone','animal-zone',7.5,3.6,7,8,{speciesRef:'sheep',gate:{x:4,z:3.6},walkingRadius:.45,
    feedAnchor:{x:7.5,z:.6},waterAnchor:{x:9.6,z:5.8}}),
  paths:[
    {id:'home-entry-path',kind:'path',width:1.5,points:[{x:-15,z:0},{x:-10,z:0},{x:-7.5,z:1.4},{x:-1,z:1.4},{x:-1,z:-.3}],surfaceRef:'existing-footpath'},
    {id:'home-garden-path',kind:'path',width:1.1,points:[{x:-4.3,z:2},{x:-4.3,z:9.7}],surfaceRef:'existing-footpath'},
    {id:'home-animal-path',kind:'path',width:1.1,points:[{x:0,z:2},{x:4,z:3.6}],surfaceRef:'existing-footpath'},
  ],
  flora:[
    {id:'home-flora-mango',kind:'flora',speciesId:'mango',x:-10.8,z:-11,seed:'home-mango'},
    {id:'home-flora-bamboo',kind:'flora',speciesId:'bamboo',x:9.5,z:-10.5,seed:'home-bamboo'},
    {id:'home-flora-banana',kind:'flora',speciesId:'banana',x:-8,z:-6.7,seed:'home-banana'},
    {id:'home-flora-bougain-west',kind:'flora',speciesId:'bougain',x:-6.5,z:-3.5,seed:'home-bougain-west'},
    {id:'home-flora-bougain-east',kind:'flora',speciesId:'bougain',x:4.8,z:-5,seed:'home-bougain-east'},
    {id:'home-flora-fern',kind:'flora',speciesId:'fern',x:-11.8,z:10.3,seed:'home-fern'},
    {id:'home-flora-tea',kind:'flora',speciesId:'tea',x:1.8,z:11,seed:'home-tea'},
  ],
  freeSpace:rect('home-free-space','reserved-space',4.5,12,12,5,{walkable:true,editable:false,note:'Preview breathing room; no build rules or prices are added.'}),
  entrance:{id:'home-entrance',kind:'entrance',x:-15,z:0,width:2.4,facing:'west',connectsTo:'pasture-lane'},
  sceneAnchors:{
    home:{id:'home-camera-home',kind:'camera-anchor',x:-.5,z:2,lookAt:{x:-1,z:-3},suggestedExtent:19},
    neighbor:{id:'home-camera-neighbor',kind:'camera-anchor',x:-15,z:0,lookAt:{x:-29,z:0},suggestedExtent:30},
    garden:{id:'home-camera-garden',kind:'camera-anchor',x:-4.3,z:6.7,lookAt:{x:-4.3,z:6.7},suggestedExtent:13},
    animals:{id:'home-camera-animals',kind:'camera-anchor',x:7.5,z:3.6,lookAt:{x:7.5,z:3.6},suggestedExtent:13},
  },
});

/** A relocated instance keeps IDs and local geometry; only world translation changes. */
export function createHomeEnvironmentModel({origin:at=HOME_COMPONENT_LAYOUT.origin}={}){
  if(!finitePoint(at))throw new TypeError('Home origin must contain finite x/z coordinates');
  const instanceOrigin={x:at.x,z:at.z};
  const localToWorld=point=>{
    if(!finitePoint(point))throw new TypeError('Local point must contain finite x/z coordinates');
    return {...point,x:point.x+instanceOrigin.x,z:point.z+instanceOrigin.z};
  };
  const worldToLocal=point=>{
    if(!finitePoint(point))throw new TypeError('World point must contain finite x/z coordinates');
    return {...point,x:point.x-instanceOrigin.x,z:point.z-instanceOrigin.z};
  };
  const transform=value=>{
    if(Array.isArray(value))return value.map(transform);
    if(!value||typeof value!=='object')return value;
    const out=Object.fromEntries(Object.entries(value).map(([key,item])=>[key,transform(item)]));
    return finitePoint(value)?{...out,x:value.x+instanceOrigin.x,z:value.z+instanceOrigin.z}:out;
  };
  // Drawing offsets are vectors, not world points. Keep the source contract local.
  function instance(local){const world=transform(local);if(local.drawing)world.drawing=clone(local.drawing);world.local=clone(local);world.world={x:world.x,z:world.z};return world;}
  const house=instance(HOME_COMPONENT_LAYOUT.house),yard=instance(HOME_COMPONENT_LAYOUT.yard),beds=HOME_COMPONENT_LAYOUT.beds.map(instance),animalZone=instance(HOME_COMPONENT_LAYOUT.animalZone);
  const paths=HOME_COMPONENT_LAYOUT.paths.map(path=>({...clone(path),points:path.points.map(localToWorld),local:clone(path)}));
  const flora=HOME_COMPONENT_LAYOUT.flora.map(instance),freeSpace=instance(HOME_COMPONENT_LAYOUT.freeSpace),entrance=instance(HOME_COMPONENT_LAYOUT.entrance);
  const sceneAnchors=Object.fromEntries(Object.entries(HOME_COMPONENT_LAYOUT.sceneAnchors).map(([key,value])=>[key,instance(value)]));
  const b=HOME_COMPONENT_LAYOUT.bounds;
  const bounds={minX:b.minX+at.x,maxX:b.maxX+at.x,minZ:b.minZ+at.z,maxZ:b.maxZ+at.z};
  return {id:HOME_COMPONENT_LAYOUT.id,mapVersion:HOME_COMPONENT_LAYOUT.mapVersion,sourceElementId:HOME_COMPONENT_LAYOUT.sourceElementId,
    origin:instanceOrigin,bounds,localBounds:clone(b),localLayout:HOME_COMPONENT_LAYOUT,
    house,yard,beds,animalZone,paths,flora,freeSpace,entrance,sceneAnchors,
    components:[house,yard,...beds,animalZone,...paths,...flora,freeSpace,entrance],
    localToWorld,worldToLocal,
  };
}
