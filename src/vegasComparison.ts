import {key,normalize,stands,type Selection} from './model';
type Store=Pick<Storage,'getItem'|'setItem'>;
export const vegasComparisonKey=(season:number)=>`f1-vegas-views-v1:${season}`;
export function validVegasViews(value:unknown):Selection[]{
 if(!Array.isArray(value))return [];
 const positions:Selection[]=[],seen=new Set<string>();
 for(const item of value.slice(0,20)){
  if(!item||typeof item!=='object'||!stands.some(stand=>stand.id===item.stand)||!Number.isInteger(item.row)||!Number.isInteger(item.seat)||(item.party!==undefined&&!Number.isInteger(item.party)))continue;
  const position=normalize(item);
  if(position.row!==item.row||position.seat!==item.seat||(position.party??1)!==(item.party??1)||seen.has(key(position)))continue;
  seen.add(key(position));positions.push(position);if(positions.length===3)break;
 }
 return positions;
}
export function readVegasViews(season:number,storage?:Store):{positions:Selection[];stored:boolean}{
 try{
  const store=storage??globalThis.localStorage,raw=store.getItem(vegasComparisonKey(season));
  // The former unscoped shortlist was created for the 2026 reference model only.
  const legacy=raw===null&&season===2026?store.getItem('sphere-shortlist-v1'):null;
  const text=raw??legacy;if(!text||text.length>12000)return {positions:[],stored:true};
  const data=JSON.parse(text);
  return {positions:raw===null?validVegasViews(data):data?.version===1&&data.season===season?validVegasViews(data.positions):[],stored:true};
 }catch{return {positions:[],stored:false};}
}
export function writeVegasViews(season:number,positions:Selection[],storage?:Store):boolean{
 try{(storage??globalThis.localStorage).setItem(vegasComparisonKey(season),JSON.stringify({version:1,season,positions:validVegasViews(positions)}));return true;}catch{return false;}
}
