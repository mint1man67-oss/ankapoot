import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1024,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto('http://localhost:8150/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1500);
const skip=()=>page.evaluate(()=>{const s=window.__game.story;s.queue.length=0;s.speaking=null;s.speakT=0;document.getElementById('sub').innerHTML='';});
const tp=()=>page.evaluate(()=>{const g=window.__game;const t=g.story.target;if(t){g.player.pos.set(t.x,t.y+1.0,t.z);g.player.vel.set(0,0,0);}});
const st=()=>page.evaluate(()=>{const s=window.__game.story;return{m:s.mission,obj:document.getElementById('objective').innerText.split('\n')[0],end:!document.getElementById('ending').classList.contains('hidden'),tgt:!!s.target};});
const out=[];
await skip(); await page.waitForTimeout(1500);
out.push(['intro→m1',await st()]);
// m1
await tp(); await page.waitForTimeout(1500); out.push(['m1 catch',await st()]);
await skip(); await page.waitForTimeout(2500); out.push(['m1→m2',await st()]);
await tp(); await page.waitForTimeout(1500); out.push(['m2 catch',await st()]);
await skip(); await page.waitForTimeout(2500); out.push(['m2→m3',await st()]);
for(let i=0;i<4;i++){ await tp(); await page.waitForTimeout(500); }
out.push(['m3 catch',await st()]);
await skip(); await page.waitForTimeout(2500); out.push(['m3→final',await st()]);
await tp(); await page.waitForTimeout(1500); out.push(['tower',await st()]);
await skip(); await page.waitForTimeout(3000); out.push(['ending',await st()]);
await page.screenshot({path:'/tmp/end.png'});
console.log(JSON.stringify({out,logs:logs.slice(0,4)}));
await browser.close();
