import { chromium } from 'playwright';
const url=process.argv[2], shot=process.argv[3]||'/tmp/q';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
page.on('console',m=>{if(m.type()==='error')logs.push('[c] '+m.text());});
await page.goto(url,{waitUntil:'load',timeout:30000});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(6000);
const aud=await page.evaluate(()=>({ready:['r01','r05','r17'].map(n=>[n,window.__audio.voiceReady(n)]),m:window.__game.story.mission,sub:document.getElementById('sub').innerText.slice(0,60)}));
const steps=[];
for(let i=0;i<20;i++){
  await page.waitForTimeout(2000);
  const st=await page.evaluate(()=>{const g=window.__game;return {m:g.story.mission,obj:document.getElementById('objective').innerText.split('\n')[0],tgt:g.story.target?[+g.story.target.x.toFixed(0),+g.story.target.y.toFixed(0),+g.story.target.z.toFixed(0)]:null,ending:!document.getElementById('ending').classList.contains('hidden')};});
  steps.push(st);
  if(st.ending) break;
  if(st.tgt) await page.evaluate(()=>{const g=window.__game;const t=g.story.target;g.player.pos.set(t.x,t.y+1.2,t.z);g.player.vel.set(0,0,0);});
}
await page.waitForTimeout(2000);
const fin=await page.evaluate(()=>({m:window.__game.story.mission,ending:!document.getElementById('ending').classList.contains('hidden'),title:document.getElementById('endTitle').textContent}));
await page.screenshot({path:`${shot}-story.png`});
console.log(JSON.stringify({aud,steps,fin,logs:logs.slice(0,5)}));
await browser.close();
