import type {PerspectiveCamera,Vector3} from 'three';
export type OrbitTurn={theta:number;phi:number;at:number};
function angles(camera:PerspectiveCamera,target:Vector3){const x=camera.position.x-target.x,y=camera.position.y-target.y,z=camera.position.z-target.z,radius=Math.hypot(x,y,z);return {theta:Math.atan2(x,z),phi:Math.acos(Math.max(-1,Math.min(1,y/Math.max(radius,1e-9)))),radius};}
export function requestOrbitTurn(camera:PerspectiveCamera,target:Vector3,previous:OrbitTurn|null,key:string,now:number,maxPolar=Math.PI*.48):OrbitTurn|null{
 const delta=key==='ArrowLeft'?[-.12,0]:key==='ArrowRight'?[.12,0]:key==='ArrowUp'?[0,-.08]:key==='ArrowDown'?[0,.08]:null;if(!delta)return null;
 const from=previous??angles(camera,target);return {theta:from.theta+delta[0],phi:Math.max(.06,Math.min(maxPolar,from.phi+delta[1])),at:previous?.at??now};
}
/** Orbit at the current radius so keyboard rotation can coexist with lens/distance zoom. */
export function advanceOrbitTurn(camera:PerspectiveCamera,target:Vector3,motion:OrbitTurn,now:number,scratch:Vector3,instant=false){
 const from=angles(camera,target),dt=Math.max(0,Math.min(.05,(now-motion.at)/1000));motion.at=now;
 const difference=Math.atan2(Math.sin(motion.theta-from.theta),Math.cos(motion.theta-from.theta)),polar=motion.phi-from.phi,alpha=instant?1:1-Math.exp(-22*dt),moving=!instant&&(Math.abs(difference)+Math.abs(polar))>.0001;
 const theta=moving?from.theta+difference*alpha:motion.theta,phi=moving?from.phi+polar*alpha:motion.phi;
 scratch.set(from.radius*Math.sin(phi)*Math.sin(theta),from.radius*Math.cos(phi),from.radius*Math.sin(phi)*Math.cos(theta));camera.position.copy(target).add(scratch);camera.lookAt(target);return moving;
}
