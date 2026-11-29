import test from 'node:test';import assert from 'node:assert/strict';
import {circuitModels,normalizeModelPosition} from './circuitSeating';import {relativeBankPosition} from './relativeBankPosition';
test('all modeled bank switches keep valid relative front/high and edge ranks',()=>{
 for(const model of Object.values(circuitModels))for(const from of model.banks)for(const to of model.banks){
  assert.deepEqual(relativeBankPosition(model,{bank:from.id,section:1,row:1,seat:1},to.id),{bank:to.id,section:from.sections===1?Math.ceil(to.sections/2):1,row:from.rows===1?Math.ceil(to.rows/2):1,seat:from.seats===1?Math.ceil(to.seats/2):1});
  const high=relativeBankPosition(model,{bank:from.id,section:from.sections,row:from.rows,seat:from.seats},to.id);assert.equal(high.row,to.rows);assert.equal(high.seat,to.seats);assert.deepEqual(normalizeModelPosition(model,high),high);
 }
});
test('bank switching bounds stale numeric coordinates and rejects unknown banks',()=>{
 const model=circuitModels.qatar,to=model.banks.at(-1)!;const mapped=relativeBankPosition(model,{bank:'main',section:999,row:999,seat:999},to.id);assert.equal(mapped.row,to.rows);assert.equal(mapped.seat,to.seats);
 assert.throws(()=>relativeBankPosition(model,{bank:'missing',section:1,row:1,seat:1},to.id));assert.throws(()=>relativeBankPosition(model,{bank:'main',section:1,row:1,seat:1},'missing'));
});

test('a single source rank maps to the destination middle rather than an edge',()=>{
 const source={...circuitModels.qatar.banks[0],id:'one',sections:1,rows:1,seats:1},target={...source,id:'many',sections:4,rows:3,seats:6},model={...circuitModels.qatar,banks:[source,target]};
 assert.deepEqual(relativeBankPosition(model,{bank:'one',section:1,row:1,seat:1},'many'),{bank:'many',section:2,row:2,seat:3});
});
