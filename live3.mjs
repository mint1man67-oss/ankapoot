import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push(e.message.slice(0,120)));
const r=await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(5000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1600);
await page.evaluate(()=>{ const g=window.__game,p=g.player.pos; if(g.story) g.story.target=new p.constructor(p.x+40,p.y+8,p.z-120); });
await page.waitForTimeout(700);
const st=await page.evaluate(()=>{
  const e=document.getElementById('objMarker');
  return {display:e?getComputedStyle(e).display:'none', dist:e?document.getElementById('objDist').textContent:'', hasOldArrow:!!document.getElementById('arrowWrap')};
});
console.log(JSON.stringify({status:r.status(),logs:logs.slice(0,2),...st}));
await page.screenshot({path:'/tmp/lv-marker.png'});
await b.close();
