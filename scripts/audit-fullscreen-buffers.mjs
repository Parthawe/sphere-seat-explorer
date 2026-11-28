import assert from 'node:assert/strict';import {chromium} from 'playwright';
const origin=process.argv[2]??'http://127.0.0.1:5190',browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{for(const [race,season]of[['las-vegas',2026],['bahrain',2027]]){
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:3,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram|THREE\./i.test(m.text()))errors.push(m.text());});await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
 await page.goto(`${origin}/?season=${season}&race=${race}&screen=${race==='las-vegas'?'seats&view=circuit':'circuit&camera=circuit'}&immersive=1`);const canvas=page.locator('canvas').first();await canvas.waitFor();await canvas.evaluate(el=>el.dataset.retainedBufferCanvas='yes');
 for(const [width,height]of[[1440,1000],[390,844],[844,390],[320,740],[1440,1000]]){
  await page.setViewportSize({width,height});const expected=width<=900?1.25:1.5;
  await page.waitForFunction(({expected,width,height})=>{const c=document.querySelector('canvas');return c&&c.dataset.postWidth&&c.dataset.postHeight&&Math.abs(c.width-width*expected)<1&&Math.abs(c.height-height*expected)<1&&Math.abs(Number(c.dataset.postWidth)-c.width)<1&&Math.abs(Number(c.dataset.postHeight)-c.height)<1;},{expected,width,height},{timeout:90000});
  assert.equal(await canvas.getAttribute('data-retained-buffer-canvas'),'yes');
  if(race==='las-vegas'){
   const footer=page.locator('.model-caption');assert(await footer.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight)<1),'Expanded footer is docked to viewport bottom');
   const issues=await page.locator('.view-switch button,.scene-tools button,.track-demo>button,.scene-controls>summary').evaluateAll(els=>els.filter(el=>el.getClientRects().length).flatMap(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width<43||r.height<43||r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight||!el.contains(hit)?[{name:el.getAttribute('aria-label')||el.textContent.trim(),rect:r.toJSON(),hit:hit?.tagName}]:[];}));assert.deepEqual(issues,[],`${width}: all primary controls remain reachable`);
   if(height<500)assert(await page.locator('.north').evaluate(el=>{const r=el.getBoundingClientRect();return ![...document.querySelectorAll('.track-demo>button,.scene-tools button')].some(button=>{const b=button.getBoundingClientRect();return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;});}),'Landscape compass stays clear of action buttons');
  }
  console.log(`${race} ${width}×${height}: ${expected} DPR, matching postprocessing buffers, retained canvas${race==='las-vegas'?', docked footer and 44px controls':''}`);
  if(width!==1440)await page.screenshot({path:`/tmp/f1-fullscreen-${race}-${width}.png`});
 }
 if(race==='las-vegas'){
  await page.getByRole('button',{name:'Exit expanded 3D',exact:true}).click();await page.setViewportSize({width:390,height:844});assert.equal(await page.locator('.scene-area').getAttribute('data-immersive'),null);assert(await page.locator('.model-caption').evaluate(el=>Math.abs(el.parentElement.getBoundingClientRect().bottom-el.getBoundingClientRect().bottom-87)<2),'Normal mobile view retains its collapsed panel allowance');
 }
 assert.deepEqual(errors,[]);await page.close();
}}finally{await browser.close();}
