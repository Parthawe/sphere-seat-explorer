import type {Race} from './races';
import {findCircuitModel} from './circuitSeating';
import {racePreviewLink} from './racePreview';
/** A stand link must belong to this exact modeled venue and edition. */
export function racePreviewBankLink(race:Race,bank:string){
 const model=findCircuitModel(race.season,race.slug);if(!model?.banks.some(area=>area.id===bank))return null;
 const params=new URLSearchParams(racePreviewLink(race,'circuit').slice(1));params.set('bank',bank);params.set('camera','stand');params.set('immersive','1');return '?'+params;
}
