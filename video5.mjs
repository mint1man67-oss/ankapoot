import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid5',size:{width:1280,height:720}}});
const page=await ctx.newPage();
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
for(let i=0;i<20;i++){ await page.waitForTimeout(500); const m=await page.evaluate(()=>window.__game&&window.__game.story?window.__game.story.mission:-1); if(m>0) break; }
await page.keyboard.down('KeyW'); await page.waitForTimeout(800);
await page.keyboard.down('Space');
await page.waitForTimeout(8000);
await page.keyboard.down('KeyD'); await page.waitForTimeout(2200); await page.keyboard.up('KeyD');
await page.waitForTimeout(3800);
await page.keyboard.down('KeyA'); await page.waitForTimeout(2200); await page.keyboard.up('KeyA');
await page.waitForTimeout(3000);
await page.keyboard.up('Space');            // إفلات — W لسه مضغوط عشان يمسك حيطة في السقوط
let seq=[], roof=false;
for(let i=0;i<90;i++){
  await page.waitForTimeout(300);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  if(i%5===0) seq.push(st.m+':'+st.y);
  if(st.m==='ground'&&st.y>8){ roof=true; break; }
  // لو في الهوا أو على الحيطة: W مضغوط (يتسلق/يلمس الحيطة)
  if(st.m==='air'||st.m==='wall'){ await page.keyboard.down('KeyW'); }
  else if(st.m==='ground'){ await page.keyboard.down('KeyW'); }   // اجري ناحية مبنى
}
await page.keyboard.up('KeyW'); await page.keyboard.up('Space');
await page.waitForTimeout(1800);
const fin=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),mode:p.mode};});
console.log('ROOF='+roof+' fin='+JSON.stringify(fin)+' seq='+seq.join(' '));
await page.screenshot({path:'/tmp/vid5-end.png'});
await ctx.close(); await browser.close();
