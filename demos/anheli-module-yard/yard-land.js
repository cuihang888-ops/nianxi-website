import {landMarket} from './economy-config.js';
import {avenueHalfWidth,avenueZ,marketSquare} from './ruili-street.js';

export const plotSizes=landMarket.sizes;
export const plotWidth=plot=>plot?.size??landMarket.legacySize;
export const plotPurpose=plot=>plot?.purpose??'field';
export const plotResaleValue=plot=>plot?.resale??landMarket.legacyResale;
export const paddockCapacity=plot=>plotPurpose(plot)==='paddock'?landMarket.paddockCapacities[plotWidth(plot)]??0:0;
const fencePrice=size=>4*size*landMarket.fencePerMeter;
const resalePrice=paid=>Math.floor(paid*landMarket.resaleRate);

export function plotsOverlap(first,second) {
  const combinedHalf=(plotWidth(first)+plotWidth(second))/2;
  return Math.abs(first.x-second.x)<combinedHalf&&Math.abs(first.z-second.z)<combinedHalf;
}

export function pointInPlot(point,plot) {
  const half=plotWidth(plot)/2;
  return Math.abs(point.x-plot.x)<=half&&Math.abs(point.z-plot.z)<=half;
}

export function quoteYardLand(plot) {
  const {x,z,size,purpose}=plot;
  const avenueDistance=Math.max(0,Math.abs(z-avenueZ(x))-avenueHalfWidth);
  const {west,east,north,south}=marketSquare;
  const marketDistance=Math.hypot(Math.max(0,west-x,x-east),Math.max(0,north-z,z-south));
  const avenuePremium=landMarket.avenuePremium*Math.max(0,1-avenueDistance/landMarket.avenueReach);
  const marketPremium=landMarket.marketPremium*Math.max(0,1-marketDistance/landMarket.marketReach);
  const fenceCost=purpose==='paddock'?fencePrice(size):0;
  const basePrice=size*size*landMarket.basePerArea;
  const avenuePrice=Math.round(basePrice*(1+avenuePremium));
  const landPrice=Math.round(basePrice*(1+avenuePremium+marketPremium));
  const price=landPrice+fenceCost;
  return {price,landPrice,basePrice,avenueSurcharge:avenuePrice-basePrice,
    marketSurcharge:landPrice-avenuePrice,fenceCost,resale:resalePrice(price),capacity:paddockCapacity(plot)};
}

export function quoteYardFence(plot) {
  const size=plotWidth(plot);
  const price=fencePrice(size);
  const paid=(plot.price??landMarket.legacyPrice)+price;
  return {size,price,paid,resale:resalePrice(paid),capacity:landMarket.paddockCapacities[size]};
}
