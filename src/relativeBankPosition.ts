import {normalizeModelPosition,type CircuitModel,type ModelPosition} from './circuitSeating';
/** Preserve normalized model ranks, never an organizer's seat-number correspondence. */
export function relativeBankPosition(model:CircuitModel,current:ModelPosition,bankId:string):ModelPosition{
 const from=model.banks.find(bank=>bank.id===current.bank),to=model.banks.find(bank=>bank.id===bankId);
 if(!from||!to)throw new Error('Unknown modeled bank');
 const position=normalizeModelPosition(model,current);
 const rank=(value:number,oldCount:number,newCount:number)=>oldCount===1?Math.ceil(newCount/2):Math.round((value-1)/(oldCount-1)*(newCount-1))+1;
 return {bank:to.id,section:rank(position.section,from.sections,to.sections),row:rank(position.row,from.rows,to.rows),seat:rank(position.seat,from.seats,to.seats)};
}
