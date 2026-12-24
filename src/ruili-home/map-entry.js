import {HOME_COMPONENT_LAYOUT} from './layout.js';
import {FUSION_MAP_LAYOUT} from '../open-world/fusion-map-layout.js';

const {origin, entrance} = HOME_COMPONENT_LAYOUT;
export const gate = {x:origin.x+entrance.x,z:origin.z+entrance.z};
const lane = FUSION_MAP_LAYOUT.map.roads.find(road=>road.id===entrance.connectsTo);
const [laneX,laneZ] = lane.points[lane.points.length-1];
export const approach = {x:laneX,z:laneZ};
const pasture = FUSION_MAP_LAYOUT.elements['mianmian-pasture'];
export const homePath = [
  [pasture.gate.x,pasture.gate.z],
  [laneX,laneZ],
  [gate.x,gate.z],
  [gate.x+3,gate.z],
];
export const homeMarker = {x:gate.x,z:gate.z,name:'湖畔小院'};
