import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.argv[2]??'http://127.0.0.1:5190';
const editions=Object.entries(JSON.parse(readFileSync(new URL('../src/calendarIndex.json',import.meta.url),'utf8'))).filter(([,entry])=>entry.model).map(([key])=>key.split(':'));
const browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{
 for(const [season,race] of editions){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'&&/shader|WebGLProgram|THREE\.|GL_INVALID/i.test(message.text()))errors.push(message.text());});
  await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
  await page.goto(`${base}/?season=${season}&race=${race}&screen=circuit&camera=seat&modelRow=4&position=4&immersive=1`);
  const canvas=page.locator('canvas').first(),region=page.locator('.circuit-model-canvas');
  await page.locator('canvas[data-geometry-ready=true][data-model-ready=true][data-car-heading]').waitFor({timeout:90000});
  const state=()=>canvas.evaluate(el=>({progress:el.dataset.carProgress,line:el.dataset.carLateral,heading:el.dataset.carHeading}));
  const initial=await state();
  await region.focus();await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowRight');
  await page.locator('canvas[data-model-ready=true]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('modelRow'),'5');
  assert.equal(new URL(page.url()).searchParams.get('position'),'5');
  assert.deepEqual(await state(),initial,'Changing the eye within one bank preserves every exposed car pose component');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.getByRole('button',{name:'Show passing cars',exact:true}).click();
  await page.waitForFunction(start=>document.querySelector('canvas')?.dataset.carProgress!==start,initial.progress);
  // Capture immediately after the real pause handler, before a subsequent render.
  await page.getByRole('button',{name:'Pause cars',exact:true}).evaluate(button=>{button.click();window.pausedPose=(()=>{const d=document.querySelector('canvas').dataset;return {progress:d.carProgress,line:d.carLateral,heading:d.carHeading};})();});
  await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.carsPlaying==='false');
  const paused=await page.evaluate(()=>window.pausedPose);
  await region.focus();await page.keyboard.press('ArrowDown');
  await page.locator('canvas[data-model-ready=true]').waitFor();
  assert.deepEqual(await state(),paused,'Pausing and moving the camera cannot rotate or teleport cars');
  await page.getByRole('button',{name:'Zoom in on seated view',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.zoomState==='ready');
  assert.deepEqual(await state(),paused,'Lens zoom leaves paused traffic untouched');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[],`${season}:${race}`);
  console.log(`${season}:${race}: mobile seat changes, pause/resume, heading freeze and zoom preserve traffic`);
  await page.close();
 }
}finally{await browser.close();}
