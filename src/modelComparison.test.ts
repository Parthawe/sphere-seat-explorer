import test from 'node:test';import assert from 'node:assert/strict';
import {circuitModels,normalizeModelPosition} from './circuitSeating';
import {modelComparisonKey,readModelViews,writeModelViews,validModelViews} from './modelComparison';
const memory=()=>{const data=new Map<string,string>();return {data,getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};};
test('model comparisons survive reload, are scoped to race/season, and clear only their own key',()=>{
 const store=memory(),model=circuitModels.qatar,p=normalizeModelPosition(model,{});store.setItem('unrelated','keep');
 assert(writeModelViews(model,[p],store));assert.deepEqual(readModelViews(model,store),[p]);assert.deepEqual(readModelViews(circuitModels.bahrain,store),[]);
 assert.notEqual(modelComparisonKey(model),modelComparisonKey({...model,season:2027}));assert(writeModelViews(model,[],store));assert.deepEqual(readModelViews(model,store),[]);assert.equal(store.getItem('unrelated'),'keep');
});
test('corrupt, foreign and obsolete coordinates never become saved model views',()=>{
 const model=circuitModels.qatar,store=memory(),p=normalizeModelPosition(model,{}),key=modelComparisonKey(model);
 for(const raw of ['broken','null',JSON.stringify({version:1,season:2027,circuit:model.id,positions:[p]}),JSON.stringify({version:1,season:model.season,circuit:'china',positions:[p]})]){store.setItem(key,raw);assert.deepEqual(readModelViews(model,store),[]);}
 const dirty={...p,ticket:'PRIVATE',email:'PRIVATE'},list=validModelViews(model,[{...p,bank:'unknown'},{...p,row:99999},null,{},dirty,dirty,{...p,row:1},{...p,row:2},{...p,row:3}]);
 assert.equal(list.length,3);assert.deepEqual(list[0],p);assert(writeModelViews(model,list,store));assert(!store.getItem(key)?.includes('PRIVATE'));assert(!Object.keys(list[0]).includes('ticket'));
});
test('unavailable or full storage leaves comparison controls usable',()=>{
 const model=circuitModels.qatar,p=normalizeModelPosition(model,{}),blocked={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('quota');},removeItem:()=>{throw Error('blocked');}};
 assert.deepEqual(readModelViews(model,blocked),[]);assert.equal(writeModelViews(model,[p],blocked),false);assert.equal(writeModelViews(model,[],blocked),false);
});
