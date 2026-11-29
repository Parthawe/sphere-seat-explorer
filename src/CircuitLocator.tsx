import UiIcon from './UiIcon';
import {bankFrame,modelPosition,type CircuitModel,type ModelPosition} from './circuitSeating';
export default function CircuitLocator({model,selection,onOpen,compact=false}:{model:CircuitModel;selection:ModelPosition;onOpen:()=>void;compact?:boolean}) {
 const bank=model.banks.find(item=>item.id===selection.bank)!;
 const eye=modelPosition(model,selection),frame=bankFrame(model,bank);
 const points=[...model.track,...model.banks.map(item=>item.center),[eye[0],eye[2]]];
 const xs=points.map(point=>point[0]),ys=points.map(point=>point[1]);
 const span=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),1),pad=span*.09;
 const x=Math.min(...xs)-pad,y=Math.min(...ys)-pad,w=Math.max(...xs)-x+pad,h=Math.max(...ys)-y+pad;
 const dot=span/75,ray=span*.13,half=Math.PI*35/180;
 const edge=(angle:number)=>`${eye[0]+Math.sin(angle)*ray},${eye[2]+Math.cos(angle)*ray}`;
 return <button className={"circuit-locator"+(compact?" circuit-locator-compact":"")} aria-label={compact?"Show modeled location on circuit map":"Circuit map & viewing banks"} onClick={onOpen} title="Open the circuit map. Position and direction are illustrative.">
  <svg viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true">
   <polyline points={model.track.map(point=>point.join(',')).join(' ')} fill="none" stroke={compact?"#d4dbe5":"#7f899c"} strokeWidth={compact?1.3:span/130} vectorEffect={compact?"non-scaling-stroke":undefined} strokeLinejoin="round"/>
   {model.banks.map(item=><circle key={item.id} cx={item.center[0]} cy={item.center[1]} r={compact?dot:dot*.65} fill={item.id===bank.id?'#ff342e':'#8d98aa'}/>)}
   {!compact&&<polygon points={`${eye[0]},${eye[2]} ${edge(frame.yaw-half)} ${edge(frame.yaw+half)}`} fill="#ff342e" fillOpacity=".25" stroke="#ff342e" strokeWidth={span/340}/>}
   <circle cx={eye[0]} cy={eye[2]} r={compact?dot*1.6:dot} fill="#ff342e" stroke="#fff" strokeWidth={span/400}/>
  </svg>
  <span className="circuit-locator-caption"><span><UiIcon name="map"/><strong>{compact?"Your location":"Circuit map"}</strong></span><UiIcon name="arrow"/></span>
 </button>;
}
