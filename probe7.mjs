import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
await page.goto('http://localhost:8181/',{waitUntil:'load'});
await page.waitForTimeout(4500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
await page.evaluate(()=>{ const g=window.__game,p=g.player.pos; g.story.target=new p.constructor(p.x+60,p.y+10,p.z+180); });
await page.waitForTimeout(900);
await page.screenshot({path:'/tmp/q1.png'});
await page.waitForTimeout(600);
await page.screenshot({path:'/tmp/q2.png'});
console.log(JSON.stringify(await page.evaluate(()=>{
  const e=document.getElementById('objMarker'); const r=e.getBoundingClientRect();
  const kids=[...document.querySelectorAll('#objDist')].length;
  return {x:Math.round(r.x),y:Math.round(r.y),dists:kids,html:e.outerHTML.slice(0,120)};
})));
await b.close();
