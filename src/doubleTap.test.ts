import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindDoubleTap} from './useDoubleTapFocus';

test('double-tap focus excludes single taps, drags, pinches and cancelled touches',()=>{
 const original=globalThis.window;
 globalThis.window=new EventTarget() as unknown as Window & typeof globalThis;
 const element=new EventTarget() as HTMLElement;
 let calls=0;
 const dispose=bindDoubleTap(element,()=>calls++);
 const send=(type:string,x=20,y=20,id=1)=>{
  const e=new Event(type);Object.assign(e,{clientX:x,clientY:y,pointerId:id,pointerType:'touch',isPrimary:id===1,button:0});element.dispatchEvent(e);
 };
 const tap=()=>{send('pointerdown');send('pointerup');};
 try{
  tap();assert.equal(calls,0);
  tap();assert.equal(calls,1);
  send('pointerdown');send('pointermove',60);send('pointerup',60);tap();assert.equal(calls,1);
  send('pointercancel');
  send('pointerdown');send('pointerdown',40,40,2);send('pointerup',40,40,2);send('pointerup');tap();assert.equal(calls,1);
  send('pointercancel');
  send('pointerdown');send('pointercancel');tap();assert.equal(calls,1);
  send('pointercancel');tap();tap();assert.equal(calls,2);
  dispose();tap();tap();assert.equal(calls,2,'Unmount removes gesture listeners');
 }finally{dispose();globalThis.window=original;}
});

test('capture loss cancels an unfinished tap without erasing normally completed taps',()=>{
 const original=globalThis.window;globalThis.window=new EventTarget() as unknown as Window & typeof globalThis;
 const owner=Object.assign(new EventTarget(),{hidden:false}),element=Object.assign(new EventTarget(),{ownerDocument:owner}) as unknown as HTMLElement;
 let calls=0;const detach=bindDoubleTap(element,()=>calls++);
 const send=(type:string,id=1)=>element.dispatchEvent(Object.assign(new Event(type),{pointerId:id,clientX:20,clientY:20,pointerType:'touch',isPrimary:true,button:0}));
 const tap=(id:number)=>{send('pointerdown',id);send('pointerup',id);send('lostpointercapture',id);};
 try{
  tap(1);tap(2);assert.equal(calls,1,'Normal capture release after up preserves double tap');
  send('pointerdown',3);send('lostpointercapture',3);tap(4);assert.equal(calls,1);tap(5);assert.equal(calls,2,'A lost finger does not poison future pointer IDs');
  tap(6);owner.hidden=true;owner.dispatchEvent(new Event('visibilitychange'));owner.hidden=false;tap(7);assert.equal(calls,2,'A background interruption cannot complete an old tap');tap(8);assert.equal(calls,3);
 }finally{detach();globalThis.window=original;}
});
