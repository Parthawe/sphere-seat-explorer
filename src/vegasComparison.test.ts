import test from 'node:test';import assert from 'node:assert/strict';
import {readVegasViews,writeVegasViews,vegasComparisonKey,validVegasViews} from './vegasComparison';
const makeStore=()=>{const entries=new Map<string,string>();return {getItem:(key:string)=>entries.get(key)??null,setItem:(key:string,value:string)=>{entries.set(key,value);}};};
const first={stand:'C',row:12,seat:18},second={stand:'M',row:8,seat:30};
test('Vegas comparisons remain in their season and legacy views belong only to 2026',()=>{
 const store=makeStore();store.setItem('sphere-shortlist-v1',JSON.stringify([first]));assert.deepEqual(readVegasViews(2026,store).positions,[first]);assert.deepEqual(readVegasViews(2027,store).positions,[]);
 assert(writeVegasViews(2026,[first],store));assert(writeVegasViews(2027,[second],store));assert.deepEqual(readVegasViews(2026,store).positions,[first]);assert.deepEqual(readVegasViews(2027,store).positions,[second]);
 assert(writeVegasViews(2026,[],store));assert.deepEqual(readVegasViews(2026,store).positions,[],'Removing all saves must not resurrect the legacy shortlist');assert.deepEqual(readVegasViews(2027,store).positions,[second]);
});
test('stored Vegas views reject corrupt records, mismatched seasons and stale coordinates',()=>{
 assert.deepEqual(validVegasViews([first,first,{...first,stand:'missing'},{...first,row:999},{...first,seat:1.5},{...first,party:9},second]),[first,second]);
 const store=makeStore();store.setItem(vegasComparisonKey(2026),JSON.stringify({version:1,season:2027,positions:[first]}));assert.deepEqual(readVegasViews(2026,store).positions,[]);
 assert.doesNotThrow(()=>{store.setItem(vegasComparisonKey(2026),'invalid json');readVegasViews(2026,store);});
});
test('storage denial reports visit-only persistence without throwing',()=>{
 const blocked={getItem:()=>{throw new Error('Blocked');},setItem:()=>{throw new Error('Quota');}};assert.deepEqual(readVegasViews(2026,blocked),{positions:[],stored:false});assert.equal(writeVegasViews(2026,[first],blocked),false);
});
