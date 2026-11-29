import type {PerspectiveCamera,Vector3} from 'three';
export type LensMotion={target:number;at:number};
export type OrbitMotion=LensMotion&{bounds:{min:number;max:number}};
type DistanceControls={minDistance:number;maxDistance:number};
export function orbitZoomRequest(control:DistanceControls,radius:number,previous:OrbitMotion|null,factor:number,now:number):OrbitMotion{
 const bounds=previous?.bounds??{min:control.minDistance,max:control.maxDistance};
 const target=Math.max(bounds.min,Math.min(bounds.max,(previous?.target??radius)*factor));
 control.minDistance=Math.min(bounds.min,radius);control.maxDistance=Math.max(bounds.max,radius);
 return {target,at:previous?.at??now,bounds};
}
export function restoreOrbitBounds(control:DistanceControls|null|undefined,motion:OrbitMotion|null){if(control&&motion){control.minDistance=motion.bounds.min;control.maxDistance=motion.bounds.max;}}
/** An owned clock prevents an idle demand-render loop from skipping the first zoom frames. */
export function advanceLens(camera:PerspectiveCamera,motion:LensMotion,now:number):boolean{
 const dt=Math.max(0,Math.min(.05,(now-motion.at)/1000));motion.at=now;
 const next=motion.target+(camera.fov-motion.target)*Math.exp(-22*dt),moving=Math.abs(next-motion.target)>.01;
 camera.fov=moving?next:motion.target;camera.updateProjectionMatrix();return moving;
}
export function cameraViewOffset(camera:PerspectiveCamera){return camera.view?.enabled?camera.view.offsetY/camera.view.fullHeight:0;}
/** Blend framing and lens together; normalized offset survives viewport changes. */
export function applyCameraProjection(camera:PerspectiveCamera,fov:number,offset:number,width:number,height:number){
 camera.aspect=Math.max(1,width)/Math.max(1,height);camera.fov=fov;
 if(Math.abs(offset)<1e-8)camera.clearViewOffset();else camera.setViewOffset(width,height,0,offset*height,width,height);
 camera.updateProjectionMatrix();
}

export function applyOrbitRadius(camera:PerspectiveCamera,target:Vector3,radius:number,scratch:Vector3){
 scratch.copy(camera.position).sub(target);if(scratch.lengthSq()<1e-12)scratch.set(0,0,1);
 scratch.setLength(radius);camera.position.copy(target).add(scratch);
}
export function advanceOrbit(camera:PerspectiveCamera,target:Vector3,motion:LensMotion,now:number,scratch:Vector3):boolean{
 const dt=Math.max(0,Math.min(.05,(now-motion.at)/1000));motion.at=now;
 const radius=camera.position.distanceTo(target),next=motion.target+(radius-motion.target)*Math.exp(-22*dt),moving=Math.abs(next-motion.target)>Math.max(.002,motion.target*.00002);
 applyOrbitRadius(camera,target,moving?next:motion.target,scratch);return moving;
}
export function orbitWheelFactor(delta:number,mode:number,height:number){
 const pixels=delta*(mode===1?16:mode===2?Math.max(1,height):1);
 return Math.exp(Math.max(-500,Math.min(500,pixels))*.0015);
}
/** Consume orbit-wheel input before OrbitControls applies an immediate dolly. */
export function bindOrbitWheel(element:HTMLElement,request:(factor:number)=>void){
 const wheel=(event:WheelEvent)=>{if(!Number.isFinite(event.deltaY)||event.deltaY===0)return;event.preventDefault();event.stopImmediatePropagation();request(orbitWheelFactor(event.deltaY,event.deltaMode,element.clientHeight));};
 element.addEventListener('wheel',wheel,{capture:true,passive:false});
 return()=>element.removeEventListener('wheel',wheel,{capture:true});
}
/** Expose actual rendered state for motion audits without rewriting unchanged attributes. */
export function reportCameraMotion(camera:PerspectiveCamera,target:Vector3,data:DOMStringMap){
 const eye=camera.position.toArray().map(n=>n.toFixed(5)).join(','),look=target.toArray().map(n=>n.toFixed(5)).join(',');if(data.cameraEye!==eye)data.cameraEye=eye;if(data.cameraTarget!==look)data.cameraTarget=look;
 const azimuth=String(Math.atan2(camera.position.x-target.x,camera.position.z-target.z));if(data.cameraAzimuth!==azimuth)data.cameraAzimuth=azimuth;
 const fov=String(camera.fov),radius=String(camera.position.distanceTo(target)),projection=String(camera.projectionMatrix.elements[9]),far=String(camera.far),near=String(camera.near);
 if(data.seatFov!==fov)data.seatFov=fov;if(data.orbitRadius!==radius)data.orbitRadius=radius;if(data.projectionY!==projection)data.projectionY=projection;if(data.cameraFar!==far)data.cameraFar=far;if(data.cameraNear!==near)data.cameraNear=near;
}
