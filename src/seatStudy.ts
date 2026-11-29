import {bankFrame,closestTrack,modelPosition,type CircuitModel,type ModelPosition} from './circuitSeating';
import {roadSample} from './circuitTerrain';
import {seatedLookTarget} from './seatLook';
export type SeatLook='left'|'track'|'right';
/** A directional study from the same modeled eye, never a new ticket position. */
export function seatStudy(model:CircuitModel,selection:ModelPosition,look:SeatLook='track'){
 const bank=model.banks.find(bank=>bank.id===selection.bank)!,position=modelPosition(model,selection),eye={x:position[0],y:position[1]+1.15,z:position[2]},frame=bankFrame(model,bank);
 const nearest=closestTrack(model,[eye.x,eye.z]),distance=Math.hypot(nearest[0]-eye.x,nearest[1]-eye.z),pitch=Math.atan2(roadSample(model,...nearest).height+1.1-eye.y,Math.max(distance,1));
 const yaw=frame.yaw+(look==='left'?Math.PI/4:look==='right'?-Math.PI/4:0);
 return {eye,target:seatedLookTarget(eye,yaw,Math.max(-.65,Math.min(.35,pitch))),distance};
}
