import { chromium } from 'playwright';
const url = process.argv[2], shot = process.argv[3] || '/tmp/u';
const browser = await chromium.launch({ args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport:{width:1280,height:720} });
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
page.on('console',m=>{ if(m.type()==='error') logs.push('[c] '+m.text()); });
await page.goto(url,{waitUntil:'load',timeout:30000});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1000);
await page.screenshot({path:`${shot}-roof.png`});
// ارقص من السطح و ارمي الخيط و انت طاير
const samples=[];
for(let i=0;i<8;i++){
  await page.keyboard.press('Space');           // jump أو خيط
  await page.waitForTimeout(80);
  await page.keyboard.down('Space');            // امسك
  await page.waitForTimeout(700);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1),v:+p.vel.length().toFixed(1),rope:p.rope.active,len:+p.rope.len.toFixed(1),air:+p.airTime.toFixed(1)};});
  samples.push(st);
  await page.waitForTimeout(800);
  await page.keyboard.up('Space');
  if(i===1) await page.screenshot({path:`${shot}-swing.png`});
  await page.keyboard.down('KeyD'); await page.waitForTimeout(300); await page.keyboard.up('KeyD');
  if(st.m==='ground'&&i>2) break;
}
await page.screenshot({path:`${shot}-end.png`});
const fin=await page.evaluate(()=>{const p=window.__game.player;return {mode:p.mode,y:+p.pos.y.toFixed(1),air:+p.airTime.toFixed(1),maxAir:+p.maxAirTime.toFixed(1),fps:document.getElementById('fps').textContent};});
console.log(JSON.stringify({samples,fin,logs:logs.slice(0,8)}));
await browser.close();
