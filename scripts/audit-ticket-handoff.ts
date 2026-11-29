import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {circuitModels} from '../src/circuitSeating';
const base=process.argv[2]??'http://127.0.0.1:5190',browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{for(const model of Object.values(circuitModels)){
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
 const first=model.banks[0],last=model.banks.at(-1)!;
 await page.goto(`${base}/?season=${model.season}&race=${model.id}&bank=${first.id}&screen=circuit&camera=seat&immersive=1`);
 await page.locator('canvas[data-geometry-ready=true][data-model-ready=true]').waitFor({timeout:90000});
 const opener=page.getByRole('button',{name:'Open saved model views',exact:true}),dialog=page.locator('.model-views-dialog');
 await opener.click();await dialog.getByRole('button',{name:'Save current view',exact:true}).click();await page.keyboard.press('Escape');
 await page.getByRole('combobox',{name:'Viewing bank',exact:true}).selectOption(last.id);await page.locator('canvas[data-model-ready=true]').waitFor();
 await page.locator('.circuit-camera-modes button').last().click();await page.locator('canvas[data-model-ready=true]').waitFor();
 await opener.click();await dialog.getByRole('button',{name:'Save current view',exact:true}).click();
 assert.deepEqual(await dialog.locator('.model-views-list a').evaluateAll(links=>links.map(link=>(link as HTMLAnchorElement).href)),[first.source,last.source]);
 assert.match(await dialog.innerText(),/Confirm the stand, admission days and final seat allocation/);
 assert(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
 if(model.id==='qatar')await page.screenshot({path:'/tmp/f1-evidence-handoff-phone-final.png'});
 console.log(`${model.season}:${model.id}: distinct saved banks retain their own official information URLs`);await page.close();
}}finally{await browser.close();}
