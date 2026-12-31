import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto('http://localhost:8143/',{waitUntil:'load'});
await page.waitForTimeout(3500);
await page.evaluate(()=>{window.__noAuto=true;});
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1500);
await page.evaluate(()=>{window.__setQuality('medium');});
// شارع: تقاطع طرق
await page.evaluate(()=>{const g=window.__game;g.player.pos.set(29,0.3,29);g.player.vel.set(0,0,0);g.player.heading=0.4;});
await page.waitForTimeout(1500);
await page.screenshot({path:'/tmp/v-street.png'});
await page.evaluate(()=>{window.__closeup={ang:0.6,dist:2.6};});
await page.waitForTimeout(500);
await page.screenshot({path:'/tmp/v-close.png'});
await page.evaluate(()=>{window.__closeup=null;});
// من فوق: سطح
await page.evaluate(()=>{const g=window.__game;const b=g.city.buildings.find(x=>x.h>28);g.player.pos.set(b.x,b.h+0.2,b.z);g.player.vel.set(0,0,0);});
await page.waitForTimeout(1200);
await page.screenshot({path:'/tmp/v-roof.png'});
const st=await page.evaluate(()=>({calls:window.__renderer.info.render.calls,tris:window.__renderer.info.render.triangles,fps:document.getElementById('fps').textContent}));
console.log(JSON.stringify({st,logs:logs.slice(0,4)}));
await browser.close();
