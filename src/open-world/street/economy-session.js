import {createFusionProgress} from '../fusion-progress.js';
import {createEconomyTelemetry} from '../../economy-telemetry.js';
import {checkStreetPlacement} from './assembly-data.js';

export const STREET_SAVE_PREFIX='anheli-ruili-street-v1';
/** Keep this new assembly independent from every previous browser/WeChat save. */
export function createStreetEconomy(storage,{map,now=Date.now}={}){
  const isolated={getItem:key=>storage.getItem(`${STREET_SAVE_PREFIX}:${key}`),setItem:(key,value)=>storage.setItem(`${STREET_SAVE_PREFIX}:${key}`,value)};
  const base=createFusionProgress(isolated,{now,mapLayout:true,checkPlacement:point=>checkStreetPlacement(map,point)});
  const tracker=createEconomyTelemetry(isolated,{now});
  const types={supply:'trialSupply',plant:'plant',sheep:'buyAnimal',sell:'sell'};
  const progress={get state(){return base.state;},get error(){return base.error;},get revision(){return base.revision;}};
  for(const key of ['register','settle','action','saveLocation']){
    progress[key]=(...args)=>{
      const before={coins:base.state.coins},result=base[key](...args);
      if(result.ok&&key!=='saveLocation')tracker.recordAction({eventId:tracker.nextEventId(),
        action:{type:key==='settle'?'buyPlot':key==='action'?(types[args[0]]||args[0]):key},before,after:{coins:base.state.coins},ok:true,saved:true});
      return result;
    };
  }
  return{progress,tracker};
}
