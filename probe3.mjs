import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push(e.message.slice(0,140)));
await page.goto('http://localhost:8177/',{waitUntil:'load'});
await page.waitForTimeout(4500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1800);
console.log(JSON.stringify({logs:logs.slice(0,3),info:await page.evaluate(()=>{
  const r=window.__renderer; const i=r?r.info.render:null;
  return {calls:i&&i.calls, tris:i&&i.triangles, fps:document.getElementById('fps').textContent,
    ready:!!(window.__heroRef&&window.__heroRef.bones&&window.__heroRef.bones.Head)};
})}));
await page.evaluate(()=>{window.__closeup={ang:3.14,dist:1.4,h:1.5,ly:1.4};});
await page.waitForTimeout(400); await page.screenshot({path:'/tmp/g-face.png'});
await page.evaluate(()=>{window.__closeup=null;});
await page.waitForTimeout(600); await page.screenshot({path:'/tmp/g-play.png'});
await page.evaluate(()=>{window.__closeup={ang:2.2,dist:16,h:14,ly:1.0};});
await page.waitForTimeout(500); await page.screenshot({path:'/tmp/g-city.png'});
await b.close();
