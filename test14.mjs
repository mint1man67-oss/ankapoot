import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1024,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto('http://localhost:8151/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
const skip=()=>page.evaluate(()=>{const s=window.__game.story;s.queue.length=0;s.speaking=null;s.speakT=0;document.getElementById('sub').innerHTML='';});
const st=()=>page.evaluate(()=>{const s=window.__game.story;return{m:s.mission,end:!document.getElementById('ending').classList.contains('hidden'),done:s.done};});
await page.evaluate(()=>{window.__game.story.startM3();});
await page.waitForTimeout(300);
for(let i=0;i<8;i++){
  await page.evaluate(()=>{const g=window.__game;const t=g.story.target;if(t){g.player.pos.set(t.x,t.y+1.2,t.z);g.player.vel.set(0,0,0);}});
  await page.waitForTimeout(300);
}
const m3=await st();
await skip(); await page.waitForTimeout(2000);
await page.evaluate(()=>{window.__game.story.startFinal();});
await page.waitForTimeout(300);
await page.evaluate(()=>{const g=window.__game;const t=g.story.target;g.player.pos.set(t.x,t.y+1.2,t.z);g.player.vel.set(0,0,0);});
await page.waitForTimeout(1200);
const tw=await st();
await skip(); await page.waitForTimeout(2500);
const end=await st();
await page.screenshot({path:'/tmp/end2.png'});
console.log(JSON.stringify({m3,tw,end,logs:logs.slice(0,4)}));
await browser.close();
