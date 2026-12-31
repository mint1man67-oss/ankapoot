import { chromium } from 'playwright';
const url=process.argv[2], shot=process.argv[3]||'/tmp/y';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto(url,{waitUntil:'load',timeout:30000});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(600);
// لقطة قريبة من الضهر
await page.evaluate(()=>{window.__closeup={ang:0,dist:2.6};});
await page.waitForTimeout(400);
await page.screenshot({path:`${shot}-back.png`});
await page.evaluate(()=>{window.__closeup={ang:1.6,dist:2.6};});
await page.waitForTimeout(300);
await page.screenshot({path:`${shot}-side.png`});
await page.evaluate(()=>{window.__closeup=null;});
// تأرجح ١٥ ثانية و قيس أطول فترة في الهوا
await page.keyboard.down('Space');
let maxAir=0, maxV=0, track=[];
for(let i=0;i<26;i++){
  await page.waitForTimeout(500);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(0),v:+p.vel.length().toFixed(0),air:+p.airTime.toFixed(1),x:+p.pos.x.toFixed(0),z:+p.pos.z.toFixed(0)};});
  maxAir=Math.max(maxAir,st.air); maxV=Math.max(maxV,st.v);
  if(i%4===0) track.push(st);
  if(i===6) await page.screenshot({path:`${shot}-swing.png`});
}
await page.keyboard.up('Space');
const fin=await page.evaluate(()=>({fps:document.getElementById('fps').textContent,m:window.__game.story.mission}));
console.log(JSON.stringify({maxAir,maxV,track,fin,logs:logs.slice(0,5)}));
await browser.close();
