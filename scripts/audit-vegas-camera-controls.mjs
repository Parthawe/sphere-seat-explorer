import assert from 'node:assert/strict';import {chromium} from 'playwright';
const origin=process.argv[2]??'http://127.0.0.1:5190',browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{for(const [width,height]of[[320,740],[390,844],[844,390],[1440,1000]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
 await page.goto(`${origin}/?season=2026&race=las-vegas&screen=seats&view=circuit&immersive=1`);await page.locator('canvas[data-camera-state=ready]').waitFor({timeout:90000});
 for(const name of ['Seat view','Grandstand','Sphere','Full circuit']){
  const button=page.getByRole('button',{name,exact:true});await button.click();await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.cameraState==='ready');
  const issues=await page.locator('.view-switch button').evaluateAll(els=>els.flatMap(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width<44||r.height<44||r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight||!el.contains(hit)?[{name:el.textContent,rect:r.toJSON(),hit:hit?.tagName}]:[];}));assert.deepEqual(issues,[],`${width}: camera modes are visible 44px hit targets`);
  assert(await page.locator('.view-switch').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.scene-heading').getBoundingClientRect().bottom+10),'Camera modes stay below the full heading');
 }
 await page.screenshot({path:`/tmp/f1-vegas-controls-${width}.png`});await page.getByRole('button',{name:'Exit expanded 3D',exact:true}).click();
 const seat=page.getByRole('button',{name:'Seat view',exact:true});await seat.click();assert.equal(await seat.getAttribute('aria-pressed'),'true');assert.deepEqual(errors,[]);console.log(`${width}×${height}: all four camera modes clickable, 44px targets, heading gap, normal/expanded entry passed`);await page.close();
}}finally{await browser.close();}
