import test from 'node:test';import assert from 'node:assert/strict';
import {racePreviewBankLink} from './previewStand';import {calendars} from './races';import {findCircuitModel} from './circuitSeating';import {readRoute} from './routing';
test('every actual modeled bank links to its own venue, edition and stand camera',()=>{
 let banks=0;for(const race of Object.values(calendars).flat()){const model=findCircuitModel(race.season,race.slug);if(!model)continue;for(const bank of model.banks){const link=racePreviewBankLink(race,bank.id);assert(link);const route=readRoute(link);assert.equal(route.season,race.season);assert.equal(route.race,race.slug);assert.equal(route.bank,bank.id);assert.equal(route.camera,'stand');assert.equal(route.circuit,true);assert.equal(route.immersive,true);assert.equal(route.seats,false);banks++;}}assert(banks>40);
});
test('unknown banks and editions without modeled seating cannot acquire stand links',()=>{
 for(const race of Object.values(calendars).flat()){assert.equal(racePreviewBankLink(race,'not-a-stand'),null);if(!findCircuitModel(race.season,race.slug))assert.equal(racePreviewBankLink(race,'main'),null);}
 assert.equal(readRoute('?season=2026&race=qatar&bank=main').bank,undefined);assert.equal(readRoute('?season=2028&race=qatar&screen=circuit&bank=main').bank,undefined);
});
