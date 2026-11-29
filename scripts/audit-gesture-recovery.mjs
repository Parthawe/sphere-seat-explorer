import assert from 'node:assert/strict';import {chromium} from 'playwright';
const origin=process.argv[2]??'http://127.0.0.1:5190',browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{for(const [race,season,seatName,zoomName,state,ready] of [['bahrain',2027,'Seated view','Zoom in on seated view','modelReady','true'],['las-vegas',2026,'Seat view','Zoom in','cameraState','ready']])for(const [width,height] of [[390,844],[1440,1000]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<500,reducedMotion:'no-preference'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram|THREE\./i.test(m.text()))errors.push(m.text());});await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
 await page.goto(`${origin}/?season=${season}&race=${race}&screen=${race==='las-vegas'?'seats&view=circuit':'circuit&camera=circuit'}&immersive=1`);const canvas=page.locator('canvas').first();
 const wait=async value=>page.waitForFunction(({state,value})=>document.querySelector('canvas')?.dataset[state]===value,{state,value},{timeout:90000});await wait(ready);
 const target=race==='las-vegas'?(width<500?100:72):(width<500?90:70);
 for(const input of ['wheel','button']){
  await page.getByRole('button',{name:seatName,exact:true}).click();await wait('moving');
  if(input==='wheel')await canvas.dispatchEvent('wheel',{deltaY:-100,deltaMode:0,bubbles:true,cancelable:true});else await page.getByRole('button',{name:zoomName,exact:true}).click();
  await wait(ready);const expected=target-(input==='wheel'?(race==='las-vegas'?3.5:3):(race==='las-vegas'?6:10));
  await page.waitForFunction(expected=>Math.abs(Number(document.querySelector('canvas')?.dataset.seatFov)-expected)<.001,expected,{timeout:3000});
  const stable=await canvas.evaluate((el,expected)=>new Promise(resolve=>{const started=performance.now();let okay=true;function frame(){okay&&=Math.abs(Number(el.dataset.seatFov)-expected)<.001;if(performance.now()-started<1500)requestAnimationFrame(frame);else resolve(okay);}frame();}),expected);assert(stable,'Arrival never overwrites the requested zoom');
  if(input==='wheel'){await page.getByRole('button',{name:'Full circuit',exact:true}).click();await wait(ready);}
 }
 const box=await canvas.boundingBox();await page.mouse.move(box.x+box.width*.6,box.y+box.height*.5);await page.mouse.down();assert(await canvas.evaluate(el=>el.hasPointerCapture(1)),'Seated drag captures the pointer');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await canvas.evaluate(el=>el.hasPointerCapture(1)),false,'Blur releases the active drag');await page.mouse.up();
 await page.getByRole('button',{name:zoomName,exact:true}).click();assert(Number(await canvas.getAttribute('data-seat-fov'))<target);assert.deepEqual(errors,[]);console.log(`${race} ${width}×${height}: wheel/button during arrival retained zoom, blur released capture, controls recovered, no runtime/shader errors`);await page.close();
}}finally{await browser.close();}
