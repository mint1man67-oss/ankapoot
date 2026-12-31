import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid2',size:{width:1280,height:720}}});
const page=await ctx.newPage();
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(3000);                     // الراديو شغال و المهمة بدأت
await page.keyboard.down('KeyW'); await page.waitForTimeout(900);
await page.keyboard.down('Space');                    // نطة + سلسلة خيوط
await page.waitForTimeout(8000);
await page.keyboard.down('KeyD'); await page.waitForTimeout(2200); await page.keyboard.up('KeyD');
await page.waitForTimeout(4000);
await page.keyboard.down('KeyA'); await page.waitForTimeout(2200); await page.keyboard.up('KeyA');
await page.waitForTimeout(4000);
await page.keyboard.up('Space'); await page.keyboard.up('KeyW');
// سقوط حر
for(let i=0;i<14;i++){ await page.waitForTimeout(400); const m=await page.evaluate(()=>window.__game.player.mode); if(m==='ground') break; }
await page.waitForTimeout(600);
// دلوقتي نجري على مبنى و نتسلقه (اللي اتصلح) عشان نخلص على سطح
await page.keyboard.down('KeyW'); await page.keyboard.down('Space');
let roof=false;
for(let i=0;i<26;i++){ await page.waitForTimeout(400);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  if(st.m==='ground'&&st.y>8){ roof=true; break; } }
await page.keyboard.up('Space'); await page.keyboard.up('KeyW');
await page.waitForTimeout(2200);
const st=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),mode:p.mode,mission:window.__game.story.mission,roof:0};});
console.log('ROOF='+roof+' '+JSON.stringify(st));
await page.screenshot({path:'/tmp/vid2-end.png'});
await ctx.close(); await browser.close();
