import {MathUtils,PerspectiveCamera,Vector3} from 'three';

type Point={x:number;y:number};
export function pinchedFieldOfView(fov:number,previousDistance:number,distance:number,max=105){
 if(!Number.isFinite(previousDistance)||!Number.isFinite(distance)||previousDistance<4||distance<4)return fov;
 return MathUtils.clamp(MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(fov)/2)*previousDistance/distance)),35,max);
}

/** One finger looks; two fingers change the lens without translating the seat eye. */
export function attachSeatedPointerControls(element:HTMLElement,camera:PerspectiveCamera,{
 onStart,onLook,onZoom,requestZoom,readZoom,invalidate,pitchLimits=[-1.1,.7],maxFov=105,wheelScale=.03,
}:{onStart:()=>void;onLook:(yaw:number,pitch:number)=>void;onZoom?:(fov:number)=>void;requestZoom?:(fov:number)=>void;readZoom?:()=>number;invalidate:()=>void;pitchLimits?:[number,number];maxFov?:number;wheelScale?:number}){
 const owner=element.ownerDocument,view=owner?.defaultView;
 const pointers=new Map<number,Point>();let last:Point|null=null,pinch:number|null=null,yaw=0,pitch=0;
 const sync=()=>{const direction=camera.getWorldDirection(new Vector3());yaw=Math.atan2(direction.x,direction.z);pitch=Math.asin(MathUtils.clamp(direction.y,-1,1));};
 const distance=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):null;};
 const zoom=(fov:number)=>{if(requestZoom)requestZoom(fov);else{camera.fov=fov;camera.updateProjectionMatrix();}onZoom?.(fov);invalidate();};
 const currentFov=()=>readZoom?.()??camera.fov;
 const down=(event:PointerEvent)=>{
  if(event.pointerType!=='touch'&&event.button!==0)return;
  onStart();if(!pointers.size)sync();
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});element.setPointerCapture(event.pointerId);
  if(pointers.size===1)last=pointers.get(event.pointerId)!;else{last=null;pinch=distance();}
 };
 const move=(event:PointerEvent)=>{
  if(!pointers.has(event.pointerId))return;
  const point={x:event.clientX,y:event.clientY};pointers.set(event.pointerId,point);
  if(pointers.size>1){const next=distance();if(next!==null&&pinch!==null)zoom(pinchedFieldOfView(currentFov(),pinch,next,maxFov));pinch=next;return;}
  if(last){yaw-=(point.x-last.x)*.003;pitch=MathUtils.clamp(pitch+(point.y-last.y)*.003,...pitchLimits);onLook(yaw,pitch);invalidate();}
  last=point;
 };
 const up=(event:PointerEvent)=>{
  if(!pointers.delete(event.pointerId))return;
  if(element.hasPointerCapture(event.pointerId))element.releasePointerCapture(event.pointerId);
  pinch=distance();last=pointers.size===1?[...pointers.values()][0]:null;if(last)sync();
 };
 const release=()=>{const ids=[...pointers.keys()];pointers.clear();last=null;pinch=null;for(const id of ids)if(element.hasPointerCapture(id))element.releasePointerCapture(id);};
 const hidden=()=>{if(owner.hidden)release();};
 const wheel=(event:WheelEvent)=>{if(!Number.isFinite(event.deltaY)||event.deltaY===0)return;event.preventDefault();onStart();const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?Math.max(1,element.clientHeight):1);zoom(MathUtils.clamp(currentFov()+pixels*wheelScale,35,maxFov));};
 view?.addEventListener('blur',release);owner?.addEventListener('visibilitychange',hidden);
 element.addEventListener('pointerdown',down);element.addEventListener('pointermove',move);element.addEventListener('pointerup',up);element.addEventListener('pointercancel',up);element.addEventListener('lostpointercapture',up);element.addEventListener('wheel',wheel,{passive:false});
 return ()=>{
  element.removeEventListener('pointerdown',down);element.removeEventListener('pointermove',move);element.removeEventListener('pointerup',up);element.removeEventListener('pointercancel',up);element.removeEventListener('lostpointercapture',up);element.removeEventListener('wheel',wheel);
  view?.removeEventListener('blur',release);owner?.removeEventListener('visibilitychange',hidden);release();
 };
}
