import test from 'node:test';import assert from 'node:assert/strict';import {PerspectiveCamera,Vector3} from 'three';
import {orbitZoomRequest,restoreOrbitBounds,advanceLens,advanceOrbit,applyCameraProjection,cameraViewOffset,orbitWheelFactor} from './cameraMotion';
import {flightEase} from './cameraFlight';
test('lens zoom has its own clock, converges smoothly and keeps the seat eye fixed',()=>{
 const camera=new PerspectiveCamera(90);camera.position.set(100,8,20);camera.lookAt(120,3,40);const eye=camera.position.clone(),direction=camera.getWorldDirection(new Vector3()),motion={target:60,at:60000};
 assert(advanceLens(camera,motion,60000));assert.equal(camera.fov,90);
 advanceLens(camera,motion,60016);assert(camera.fov>60&&camera.fov<90);
 for(let time=60032;time<=60800;time+=16)advanceLens(camera,motion,time);
 assert.equal(camera.fov,60);assert.deepEqual(camera.position,eye);assert(camera.getWorldDirection(new Vector3()).distanceTo(direction)<1e-12);
});
test('zoom response matches across 30, 60 and 120 Hz and accepts a new target without a pose jump',()=>{
 const values=[];for(const hz of [30,60,120]){const c=new PerspectiveCamera(90),m={target:60,at:0};for(let i=1;i<=hz/5;i++)advanceLens(c,m,i*1000/hz);values.push(c.fov);}
 assert(Math.max(...values)-Math.min(...values)<1e-10);
 const c=new PerspectiveCamera(90),m={target:60,at:0};advanceLens(c,m,50);const from=c.fov;m.target=100;advanceLens(c,m,50);assert.equal(c.fov,from);advanceLens(c,m,66);assert(c.fov>from&&c.fov<100);
});
test('orbit zoom follows the viewing ray without lift and retains its look target',()=>{
 const c=new PerspectiveCamera(),look=new Vector3(20,3,-10),scratch=new Vector3();c.position.set(600,200,-800);const direction=c.position.clone().sub(look).normalize(),original=look.clone(),radius=c.position.distanceTo(look),motion={target:radius*.75,at:0};
 advanceOrbit(c,look,motion,0,scratch);assert(Math.abs(c.position.distanceTo(look)-radius)<1e-10);
 for(let time=16;time<1000;time+=16)advanceOrbit(c,look,motion,time,scratch);
 assert(Math.abs(c.position.distanceTo(look)-motion.target)<1e-9);assert(c.position.clone().sub(look).normalize().distanceTo(direction)<1e-12);assert.deepEqual(look,original);
 assert.equal(orbitWheelFactor(160,0,800),orbitWheelFactor(10,1,800));assert.equal(orbitWheelFactor(160,0,800),orbitWheelFactor(.2,2,800));
});
test('framing crop and field of view blend continuously and settle at the symmetric projection',()=>{
 const c=new PerspectiveCamera(45,1);applyCameraProjection(c,45,-.08,390,844);const first=c.projectionMatrix.clone(),eye=c.position.clone();
 for(const t of [0,.1,.25,.5,.75,1]){const e=flightEase(t);applyCameraProjection(c,45+45*e,-.08*(1-e),390,844);assert(Math.abs(cameraViewOffset(c)-(-.08*(1-e)))<1e-8);if(!t)assert.deepEqual(c.projectionMatrix,first);}
 assert.equal(cameraViewOffset(c),0);assert(Math.abs(c.projectionMatrix.elements[9])<1e-12);assert.equal(c.aspect,390/844);assert.deepEqual(c.position,eye);
});

test('interrupted fly-in zoom preserves intended bounds while allowing intermediate radii',()=>{
 const controls={minDistance:6,maxDistance:650},camera=new PerspectiveCamera(),look=new Vector3(),scratch=new Vector3();camera.position.set(0,0,2400);
 let motion=orbitZoomRequest(controls,2400,null,.9,0);assert.equal(motion.target,650);assert.equal(controls.maxDistance,2400);
 advanceOrbit(camera,look,motion,16,scratch);const intermediate=camera.position.length();assert(intermediate>650&&intermediate<2400);
 motion=orbitZoomRequest(controls,intermediate,motion,1.12,16);assert.equal(motion.target,650);assert.equal(motion.bounds.max,650);
 for(let time=32;time<1400;time+=16)advanceOrbit(camera,look,motion,time,scratch);
 restoreOrbitBounds(controls,motion);assert.deepEqual(controls,{minDistance:6,maxDistance:650});assert.equal(camera.position.length(),650);
 const within=orbitZoomRequest(controls,400,null,.9,2000);assert.deepEqual(controls,{minDistance:6,maxDistance:650});assert.equal(within.target,360);
});
