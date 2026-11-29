import {useEffect,useRef,type RefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3,type PerspectiveCamera} from 'three';
import type {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {requestOrbitTurn,advanceOrbitTurn,type OrbitTurn} from './orbitTurn';
/** Keyboard input owns only the preview's orbit; drag/replay cancels it. */
export default function usePreviewKeyboardOrbit(enabled:boolean,controls:RefObject<OrbitControls|null>,reset:number|undefined,stopFlight:()=>void,framing:string){
 const {camera,gl,invalidate,size}=useThree(),motion=useRef<OrbitTurn|null>(null),scratch=useRef(new Vector3()),stop=useRef(stopFlight);stop.current=stopFlight;
 useEffect(()=>{motion.current=null;},[enabled,reset,framing,size.width,size.height]);
 useEffect(()=>{if(!enabled)return;const element=gl.domElement,cancel=()=>{motion.current=null;},rotate=(event:Event)=>{const c=controls.current;if(!c)return;const next=requestOrbitTurn(camera as PerspectiveCamera,c.target,motion.current,(event as CustomEvent<string>).detail,performance.now(),c.maxPolarAngle);if(!next)return;stop.current();motion.current=next;if(matchMedia('(prefers-reduced-motion: reduce)').matches){advanceOrbitTurn(camera as PerspectiveCamera,c.target,next,performance.now(),scratch.current,true);motion.current=null;}invalidate();},reduce=()=>{const c=controls.current;if(preference.matches&&c&&motion.current){advanceOrbitTurn(camera as PerspectiveCamera,c.target,motion.current,performance.now(),scratch.current,true);motion.current=null;invalidate();}},preference=matchMedia('(prefers-reduced-motion: reduce)');
  element.addEventListener('previewrotate',rotate);element.addEventListener('pointerdown',cancel,{capture:true});preference.addEventListener('change',reduce);return()=>{element.removeEventListener('previewrotate',rotate);element.removeEventListener('pointerdown',cancel,{capture:true});preference.removeEventListener('change',reduce);};
 },[enabled,camera,gl,controls,invalidate]);
 useFrame(()=>{const c=controls.current;if(enabled&&c&&motion.current){if(!advanceOrbitTurn(camera as PerspectiveCamera,c.target,motion.current,performance.now(),scratch.current))motion.current=null;invalidate();}});
}
