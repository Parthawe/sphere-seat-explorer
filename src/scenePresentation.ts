import {WebGLRenderTarget,HalfFloatType,type WebGLRenderer} from 'three';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js';
import type {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import type {LightPeriod} from './raceLighting';
/** Authored exposure balance for illustrative scenes, not venue photometry. */
export function standLightBalance(period:LightPeriod,overview=false){
 if(overview)return {ambient:.35,hemisphere:period==='day'?.32:.5,key:period==='day'?2:1.6,fill:.2};
 if(period==='day')return {ambient:.1,hemisphere:.32,key:2.2,fill:.28};
 if(period==='dusk')return {ambient:.12,hemisphere:.35,key:1.5,fill:.3};
 return {ambient:.055,hemisphere:.24,key:1.1,fill:.35};
}
export function presentationSamples(portable:boolean,supported:Iterable<number>,depthSupported?:Iterable<number>){const colour=Array.from(supported),depth=new Set(depthSupported?Array.from(depthSupported):colour);return Math.max(0,...colour.filter(n=>depth.has(n)&&Number.isInteger(n)&&n>0&&n<=(portable?2:4)));}
/** Query this float attachment's supported counts, not just the GPU-wide maximum. */
export function presentationTarget(gl:WebGLRenderer,portable:boolean){
 const context=gl.getContext();let supported:number[]=[],depth:number[]=[];try{if('getInternalformatParameter' in context){supported=Array.from(context.getInternalformatParameter(context.RENDERBUFFER,context.RGBA16F,context.SAMPLES)??[]);depth=Array.from(context.getInternalformatParameter(context.RENDERBUFFER,context.DEPTH_COMPONENT24,context.SAMPLES)??[]);}}catch{supported=[];depth=[];}
 const samples=presentationSamples(portable,supported,depth);gl.domElement.dataset.postSamples=String(samples);gl.domElement.dataset.postAntialias=samples?'msaa':'fxaa';return new WebGLRenderTarget(1,1,{type:HalfFloatType,samples,depthBuffer:true,stencilBuffer:false});
}
export function presentationOutput(composer:EffectComposer,samples:number){composer.addPass(new OutputPass());if(samples)return null;const fxaa=new ShaderPass(FXAAShader);composer.addPass(fxaa);return fxaa;}

/** Keep the selected study readable at both seat distance and whole-bank distance. */
export function subjectFogDensity(period:LightPeriod,mode:'circuit'|'stand'|'seat',distance:number){const base=mode==='circuit'?.00008:period==='night'?.0011:.00035;return Math.min(base,.32/Math.max(1,Number.isFinite(distance)?distance:1));}
