import test from 'node:test';import assert from 'node:assert/strict';import {shareViewLink} from './viewSharing';
const url='https://f1tickets.online/?season=2026&race=qatar&screen=circuit&session=p1';
test('native sharing uses the generated URL; cancellation does not copy or open a fallback',async()=>{
 let copied=0;assert.equal(await shareViewLink(url,'Qatar',{share:async data=>{assert.equal(data.url,url);},clipboard:{writeText:async()=>{copied++;}}}),'shared');assert.equal(copied,0);
 assert.equal(await shareViewLink(url,'Qatar',{share:async()=>{throw {name:'AbortError'};},clipboard:{writeText:async()=>{copied++;}}}),'cancelled');assert.equal(copied,0);
});
test('unsupported or rejected native share falls back to copy, then manual selection',async()=>{
 let value='';assert.equal(await shareViewLink(url,'Qatar',{clipboard:{writeText:async text=>{value=text;}}}),'copied');assert.equal(value,url);
 assert.equal(await shareViewLink(url,'Qatar',{share:async()=>{throw {name:'NotAllowedError'};},clipboard:{writeText:async text=>{value=text;}}}),'copied');
 assert.equal(await shareViewLink(url,'Qatar',{}),'manual');assert.equal(await shareViewLink(url,'Qatar',{clipboard:{writeText:async()=>{throw Error('blocked');}}}),'manual');
});
