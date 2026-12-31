import { chromium } from 'playwright';
const url=process.argv[2], shot=process.argv[3]||'/tmp/v';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto(url,{waitUntil:'load',timeout:30000});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(800);
await page.screenshot({path:`${shot}-1roof.png`});
// امسك Space و سيب اللعبة تتأرجح لوحدها
await page.keyboard.down('Space');
const track=[];
for(let i=0;i<14;i++){
  await page.waitForTimeout(450);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1),v:+p.vel.length().toFixed(1),rope:p.rope.active,len:+p.rope.len.toFixed(0),air:+p.airTime.toFixed(1),x:+p.pos.x.toFixed(0),z:+p.pos.z.toFixed(0)};});
  track.push(st);
  if(i===3) await page.screenshot({path:`${shot}-2swing.png`});
  if(i===7) await page.screenshot({path:`${shot}-3swing.png`});
}
await page.keyboard.up('Space');
await page.screenshot({path:`${shot}-4end.png`});
const fin=await page.evaluate(()=>{const p=window.__game.player;return {mode:p.mode,maxAir:+p.maxAirTime.toFixed(1),fps:document.getElementById('fps').textContent,mission:window.__game.story.mission};});
console.log(JSON.stringify({track,fin,logs:logs.slice(0,6)}));
await browser.close();
