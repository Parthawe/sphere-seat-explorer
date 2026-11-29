import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.argv[2]??'http://127.0.0.1:5190';
const editions=Object.entries(JSON.parse(readFileSync(new URL('../src/calendarIndex.json',import.meta.url),'utf8'))).filter(([,entry])=>entry.model).map(([key])=>key.split(':'));
const browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{for(const [season,race] of editions)for(const [width,height] of [[390,844],[844,390]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'&&/shader|WebGLProgram|THREE\.|GL_INVALID/i.test(message.text()))errors.push(message.text());});
 await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
 await page.goto(`${base}/?season=${season}&race=${race}&screen=circuit&camera=seat&immersive=1`);
 const canvas=page.locator('canvas').first(),stage=page.locator('.circuit-model-stage');
 await page.locator('canvas[data-model-ready=true][data-geometry-ready=true][data-camera-eye]').waitFor({timeout:90000});
 const retained=await canvas.elementHandle(),eye=await canvas.getAttribute('data-camera-eye'),targets=[];
 for(const direction of ['left','track','right']){
  const button=page.getByRole('button',{name:`Look ${direction==='track'?'at track':direction} from this position`,exact:true});
  await button.click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.equal(await button.getAttribute('aria-pressed'),'true');
  assert.equal(await canvas.getAttribute('data-camera-eye'),eye,'Direction presets preserve the modeled eye');targets.push(await canvas.getAttribute('data-camera-target'));
 }
 assert.equal(new Set(targets).size,3,'Each directional control produces a distinct rendered view');
 const rect=await canvas.boundingBox();await page.mouse.move(rect.x+rect.width*.5,rect.y+rect.height*.48);await page.mouse.down();await page.mouse.move(rect.x+rect.width*.6,rect.y+rect.height*.48,{steps:8});await page.mouse.up();
 assert.equal(await stage.locator('.seat-look-options [aria-pressed=true]').count(),0,'Manual looking clears the preset indicator');
 const picker=page.getByRole('combobox',{name:'Viewing bank',exact:true}),banks=await picker.locator('option').evaluateAll(options=>options.filter(option=>option.value).map(option=>option.value));
 await picker.selectOption(banks.at(-1));await page.locator('canvas[data-model-ready=true]').waitFor();
 assert.equal(new URL(page.url()).searchParams.get('bank'),banks.at(-1));assert.equal(new URL(page.url()).searchParams.get('camera'),'stand');
 await stage.locator('.circuit-camera-modes button').last().click();await page.locator('canvas[data-model-ready=true]').waitFor();
 assert.equal(await retained.evaluate(element=>element.isConnected),true,'Stand changes keep the existing canvas');
 await page.getByRole('button',{name:'Show modeled location on circuit map',exact:true}).click();await page.locator('.circuit-overview-dialog[open]').waitFor();await page.keyboard.press('Escape');
 assert.equal(await stage.getAttribute('data-immersive'),'true','Map dismissal preserves fullscreen');
 const failures=await stage.evaluate(stage=>{
  const outer=stage.getBoundingClientRect(),selectors='.circuit-scene-actions button,.circuit-seat-zoom button,.circuit-camera-modes button,.circuit-photo-trigger,.seat-look-options button,.scene-bank-choice,.scene-location-study';
  const items=[...stage.querySelectorAll(selectors)].filter(element=>element.getClientRects().length).map(element=>({name:element.getAttribute('aria-label')??element.className,r:element.getBoundingClientRect()})),bad=[];
  for(const {name,r} of items)if(r.left<outer.left+11||r.right>outer.right-11||r.top<outer.top||r.bottom>outer.bottom||r.height<43||r.width<43)bad.push(`${name}: size/bounds`);
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j];if(Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>1&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>1)bad.push(`${a.name}/${b.name}: overlap`);}
  return bad;
 });
 assert.deepEqual(failures,[],`${race} ${width}×${height}`);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 if(race==='qatar'||race==='belgium')await page.screenshot({path:`/tmp/f1-decision-final-${race}-${width}.png`});
 console.log(`${season}:${race} ${width}×${height}: fixed-eye directions, stand switching, map, control bounds and retained canvas passed`);await page.close();
}}finally{await browser.close();}
