import assert from 'node:assert/strict';import {chromium} from 'playwright';
const origin=process.argv[2]??'http://127.0.0.1:5190',browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{for(const [width,height] of [[390,844],[1440,1000]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram|THREE\./i.test(m.text()))errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('usage-consent-v1','deny'));
 await page.goto(`${origin}/?season=2026&race=china&screen=circuit&camera=circuit&immersive=1`);const canvas=page.locator('canvas[data-model-ready=true]');await canvas.waitFor({timeout:90000});const rect=await canvas.boundingBox(),x=rect.x+rect.width*.7,fromY=rect.y+rect.height*.65,toY=rect.y+rect.height*.2;
 const touch=width<500?await page.context().newCDPSession(page):null;
 if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:fromY,id:1}]});for(let i=1;i<=20;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:fromY+(toY-fromY)*i/20,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else{await page.mouse.move(x,fromY);await page.mouse.down();await page.mouse.move(x,toY,{steps:20});await page.mouse.up();}
 const doubleTap=async(x,y)=>{if(touch){for(let i=0;i<2;i++){await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}}else await page.mouse.dblclick(x,y,{delay:90});};
 const before=Number(await canvas.getAttribute('data-focus-count')??0);
 await doubleTap(rect.x+rect.width*.65,rect.y+rect.height*.3);
 assert.equal(Number(await canvas.getAttribute('data-focus-count')??0),before,'Empty sky cannot trigger zoom');
 await page.screenshot({path:`/tmp/f1-focus-sky-${width}.png`});
 await doubleTap(rect.x+rect.width*.8,rect.y+rect.height*.72);
 assert.equal(Number(await canvas.getAttribute('data-focus-count')),before+1,'Visible ground remains a valid destination');
 assert.equal(new URL(page.url()).searchParams.get('camera'),'circuit');assert.deepEqual(errors,[]);console.log(`${width}×${height}: sky ignored, physical ground focused, circuit mode retained, no runtime/shader errors (${touch?'touch':'mouse'})`);
 await touch?.detach();await page.close();
}}finally{await browser.close();}
