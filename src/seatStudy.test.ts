import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from 'three';
import {circuitModels,modelPosition,normalizeModelPosition} from './circuitSeating';
import {seatStudy} from './seatStudy';
test('directional studies retain the actual model eye and use finite track context at every bank',()=>{
 for(const model of Object.values(circuitModels))for(const bank of model.banks){const selection=normalizeModelPosition(model,{bank:bank.id}),p=modelPosition(model,selection),study=seatStudy(model,selection);assert.deepEqual(study.eye,{x:p[0],y:p[1]+1.15,z:p[2]});assert(Number.isFinite(study.distance)&&study.distance>0);const eye=new Vector3(study.eye.x,study.eye.y,study.eye.z),directions=['left','track','right'].map(look=>{const next=seatStudy(model,selection,look as 'left'|'track'|'right');assert.deepEqual(next.eye,study.eye);const ray=new Vector3(...next.target).sub(eye);assert(Math.abs(ray.length()-90)<1e-8);assert(ray.toArray().every(Number.isFinite));return ray.normalize();});assert(directions[0].dot(directions[2])<directions[0].dot(directions[1]));}
});
