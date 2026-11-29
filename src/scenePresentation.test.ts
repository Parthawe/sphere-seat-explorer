import test from 'node:test';import assert from 'node:assert/strict';import type {WebGLRenderer} from 'three';import {presentationSamples,presentationTarget,subjectFogDensity} from './scenePresentation';
test('offscreen MSAA uses supported float-attachment counts within the mobile and desktop budgets',()=>{
 assert.equal(presentationSamples(true,[8,4]),0);assert.equal(presentationSamples(true,[8,4,2]),2);assert.equal(presentationSamples(false,[8,4,2]),4);assert.equal(presentationSamples(false,[]),0);assert.equal(presentationSamples(false,[NaN,-1,2.5]),0);
});
test('unavailable float multisampling prepares the FXAA path without creating an unsupported target',()=>{
 for(const [counts,expected] of [[[],0],[[4],0],[[4,2],2]] as const){const dataset:Record<string,string>={},context={RENDERBUFFER:1,RGBA16F:2,SAMPLES:3,getInternalformatParameter:(buffer:number,format:number,parameter:number)=>{assert.equal(buffer,1);assert.equal(format,2);assert.equal(parameter,3);return new Int32Array(counts);}},gl={getContext:()=>context,domElement:{dataset}} as unknown as WebGLRenderer,target=presentationTarget(gl,true);assert.equal(target.samples,expected);assert.equal(dataset.postAntialias,expected?'msaa':'fxaa');target.dispose();}
});

test('fog retains at least ninety percent subject transmission at seat and wide-stand distances',()=>{
 for(const period of ['day','dusk','night'] as const)for(const mode of ['seat','stand','circuit'] as const)for(const distance of [1,90,500,2000,10000]){const density=subjectFogDensity(period,mode,distance);assert(Number.isFinite(density)&&density>0);assert(Math.exp(-((density*distance)**2))>.9);}
 assert(subjectFogDensity('night','stand',2000)<subjectFogDensity('night','seat',90));
});
