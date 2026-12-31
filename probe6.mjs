import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
await page.goto('http://localhost:8180/',{waitUntil:'load'});
await page.waitForTimeout(4500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
await page.evaluate(()=>{ const g=window.__game,p=g.player.pos; g.story.target=new p.constructor(p.x+60,p.y+10,p.z+180); });
await page.waitForTimeout(400);
console.log(JSON.stringify(await page.evaluate(()=>{
  const els=[...document.querySelectorAll('#objMarker')];
  return {count:els.length, rects:els.map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y)];})};
})));
await b.close();
