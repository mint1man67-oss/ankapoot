import { chromium } from 'playwright';
const url=process.argv[2], shot=process.argv[3]||'/tmp/x';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto(url,{waitUntil:'load',timeout:30000});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
// سيب المقدمة تخلص
const steps=[];
for(let i=0;i<9;i++){
  await page.waitForTimeout(1200);
  const st=await page.evaluate(()=>{const g=window.__game;return {m:g.story.mission,obj:document.getElementById('objective').innerText.split('\n')[0],tgt:g.story.target?[+g.story.target.x.toFixed(0),+g.story.target.y.toFixed(0),+g.story.target.z.toFixed(0)]:null};});
  steps.push(st);
  if(st.tgt){ await page.evaluate(()=>{const g=window.__game;const t=g.story.target;g.player.pos.set(t.x,t.y+1.5,t.z);g.player.vel.set(0,0,0);}); }
}
await page.waitForTimeout(1500);
const fin=await page.evaluate(()=>({m:window.__game.story.mission,ending:!document.getElementById('ending').classList.contains('hidden'),title:document.getElementById('endTitle').textContent}));
await page.screenshot({path:`${shot}-story.png`});
console.log(JSON.stringify({steps,fin,logs:logs.slice(0,6)}));
await browser.close();
