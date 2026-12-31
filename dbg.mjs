import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:900,height:600}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto('http://localhost:8137/',{waitUntil:'load'});
await page.waitForTimeout(3000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
for(let i=0;i<6;i++){
  await page.waitForTimeout(1500);
  const st=await page.evaluate(()=>{const s=window.__game.story;return {m:s.mission,t:+s.timer.toFixed(1),q:s.queue.length,sp:s.speaking?{f:s.speaking.file,t:+s.speakT.toFixed(1)}:null,go:+s.missionGoAt.toFixed(1)};});
  console.log(JSON.stringify(st));
}
console.log(logs.slice(0,5));
await browser.close();
