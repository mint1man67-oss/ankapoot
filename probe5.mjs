import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push(e.message.slice(0,140)));
await page.goto('http://localhost:8179/',{waitUntil:'load'});
await page.waitForTimeout(4500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1500);
// هدف بعيد ورا اللاعب
console.log(JSON.stringify(await page.evaluate(()=>{
  const g=window.__game, p=g.player.pos;
  g.story.target=new p.constructor(p.x+60,p.y+10,p.z+180);
  return {ok:true, hasEl:!!document.getElementById('objMarker')};
})));
await page.waitForTimeout(500);
console.log(JSON.stringify(await page.evaluate(()=>{
  const e=document.getElementById('objMarker');
  return {display:getComputedStyle(e).display, left:e.style.left, top:e.style.top, dist:document.getElementById('objDist').textContent, rot:document.getElementById('objArrow').style.transform, logs:0};
})));
await page.screenshot({path:'/tmp/m-far.png'});
// هدف قريب قدام
await page.evaluate(()=>{ const g=window.__game,p=g.player.pos; g.story.target=new p.constructor(p.x+8,p.y+1.2,p.z-30); });
await page.waitForTimeout(450);
await page.screenshot({path:'/tmp/m-near.png'});
console.log(JSON.stringify({logs:logs.slice(0,2)}));
await b.close();
