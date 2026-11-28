import {normalizeModelPosition,positionKey,type CircuitModel,type ModelPosition} from './circuitSeating';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export const modelComparisonKey=(model:Pick<CircuitModel,'id'|'season'>)=>`f1-model-views-v1:${model.season}:${model.id}`;
/** Restore only complete, still-valid public model coordinates, never ticket text. */
export function validModelViews(model:CircuitModel,value:unknown):ModelPosition[]{
 if(!Array.isArray(value))return [];
 const seen=new Set<string>(),out:ModelPosition[]=[];
 for(const item of value.slice(0,20)){
  if(!item||typeof item!=='object'||typeof item.bank!=='string'||![item.section,item.row,item.seat].every(Number.isInteger))continue;
  const p=normalizeModelPosition(model,item);
  if(p.bank!==item.bank||p.section!==item.section||p.row!==item.row||p.seat!==item.seat||seen.has(positionKey(p)))continue;
  seen.add(positionKey(p));out.push(p);if(out.length===3)break;
 }
 return out;
}
export function readModelViews(model:CircuitModel,storage?:Store):ModelPosition[]{
 try{const raw=(storage??globalThis.localStorage).getItem(modelComparisonKey(model));if(!raw||raw.length>12000)return [];
  const data=JSON.parse(raw);return data?.version===1&&data.season===model.season&&data.circuit===model.id?validModelViews(model,data.positions):[];
 }catch{return [];}
}
export function writeModelViews(model:CircuitModel,positions:ModelPosition[],storage?:Store):boolean{
 try{const store=storage??globalThis.localStorage,key=modelComparisonKey(model),valid=validModelViews(model,positions);
  if(valid.length)store.setItem(key,JSON.stringify({version:1,season:model.season,circuit:model.id,positions:valid}));else store.removeItem(key);return true;
 }catch{return false;}
}
