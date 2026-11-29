import {closedTrafficTangent} from './trafficCurve';
import {useEffect,useRef,type RefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as T from 'three';
import FormulaCar from './FormulaCar';
import {advanceTraffic,createTrafficField,fieldColors,trafficLineOffset} from './raceTraffic';

const colors=['#e10600','#e8e8ec','#2ca99f'];
export function CircuitCars({path,phase,playing,scale=.035,height=.36*scale+.002,lapSeconds=35}:{path:T.Curve<T.Vector3>;phase:RefObject<number>;playing:boolean;scale?:number;height?:number;lapSeconds?:number}) {
  const cars=useRef<(T.Group|null)[]>([]),wheels=useRef<(T.Group|null)[]>([]),field=useRef(createTrafficField(phase.current)),snapHeading=useRef(true);
  const scratch=useRef({p:new T.Vector3(),t:new T.Vector3(),next:new T.Vector3(),before:new T.Vector3(),after:new T.Vector3(),q:new T.Quaternion(),euler:new T.Euler()});
  const {gl,invalidate}=useThree();
  useEffect(()=>{field.current=createTrafficField(phase.current);snapHeading.current=true;invalidate();},[path,phase,invalidate]);
  useEffect(()=>{gl.domElement.dataset.carCount=String(fieldColors.length);gl.domElement.dataset.carsPlaying=String(playing);gl.domElement.dataset.carDetail=scale===1?'formula':'formula-miniature';gl.domElement.dataset.carScale=String(scale);gl.domElement.dataset.trafficLines='bounded';},[gl,playing,scale]);
  useFrame((_,dt)=>{
    if(playing)advanceTraffic(field.current,dt,lapSeconds,6*scale/path.getLength(),u=>{const {t,next,before,after}=scratch.current;closedTrafficTangent(path,u,t,before,after);closedTrafficTangent(path,u+.003,next,before,after);return .57+.43*Math.max(0,t.dot(next))**16;});
    cars.current.forEach((car,i)=>{if(!car)return;const u=field.current.positions[i];
      const {p,t,next,before,after}=scratch.current;path.getPointAt(u,p);closedTrafficTangent(path,u,t,before,after);closedTrafficTangent(path,u+.003,next,before,after);const lateral=trafficLineOffset(i,u,t.x*next.z-t.z*next.x,scale,scale===1?8:.105);p.x-=t.z*lateral;p.z+=t.x*lateral;if(i===0){const progress=u.toFixed(6),line=lateral.toFixed(4);if(gl.domElement.dataset.carProgress!==progress)gl.domElement.dataset.carProgress=progress;if(gl.domElement.dataset.carLateral!==line)gl.domElement.dataset.carLateral=line;}
      car.position.copy(p);car.position.y+=height;
      const {q,euler}=scratch.current;euler.set(-Math.atan2(t.y,Math.hypot(t.x,t.z)),Math.atan2(t.x,t.z),0,'YXZ');q.setFromEuler(euler);if(snapHeading.current)car.quaternion.copy(q);else if(playing)car.quaternion.slerp(q,1-Math.exp(-Math.min(dt,.05)*18));if(i===0){const heading=car.quaternion.toArray().map(n=>n.toFixed(6)).join(',');if(gl.domElement.dataset.carHeading!==heading)gl.domElement.dataset.carHeading=heading;}
      if(playing)wheels.current[i]?.children.forEach(w=>w.rotation.x-=field.current.travel[i]*path.getLength()/(.36*scale));
    });
    snapHeading.current=false;
    if(playing)invalidate();
  });
  return <>{fieldColors.map((color,i)=><group key={i} ref={r=>{cars.current[i]=r;}} scale={scale}><FormulaCar color={color} compact={scale!==1||i>=4} wheels={r=>{wheels.current[i]=r;}}/></group>)}</>;
}

export function StraightPassCars({playing}:{playing:boolean}) {
  const cars=useRef<(T.Group|null)[]>([]),wheels=useRef<(T.Group|null)[]>([]),distance=useRef(34);
  const {gl}=useThree();
  useEffect(()=>{gl.domElement.dataset.carCount='3';gl.domElement.dataset.carsPlaying=String(playing);gl.domElement.dataset.carDetail='formula';},[gl,playing]);
  useFrame((_,dt)=>{
    if(playing)distance.current=(distance.current+Math.min(dt,.05)*27)%115;
    cars.current.forEach((car,i)=>{if(!car)return;const x=((distance.current-i*12+115)%115)-57.5;
      car.position.set(x,.395,28+(i-1)*.5);car.visible=x>-49&&x<49;
      if(playing)wheels.current[i]?.children.forEach(w=>w.rotation.x-=Math.min(dt,.05)*27/.36);
    });
  });
  return <>{colors.map((color,i)=><group key={color} ref={r=>{cars.current[i]=r;}} rotation={[0,Math.PI/2,0]}><FormulaCar color={color} wheels={r=>{wheels.current[i]=r;}}/></group>)}</>;
}
