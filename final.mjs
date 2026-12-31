import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vidF',size:{width:1280,height:720}}});
const page=await ctx.newPage();
const errs=[]; page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,100));});
await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
// منيو
for(let i=0;i<16;i++){ await page.waitForTimeout(400); const m=await page.isVisible('#menu'); if(m) break; }
await page.waitForTimeout(1200);
await page.screenshot({path:'/tmp/f-menu.png'});
await page.click('#playBtn');
await page.waitForTimeout(7200);                 // الراديو + بداية المهمة
await page.keyboard.down('KeyW'); await page.waitForTimeout(1000);
await page.keyboard.down('Space');               // نطة + تأرجح
await page.waitForTimeout(5000);
let maxV=0;
const t0=Date.now();
// سلسلة تأرجح مع لف يمين/شمال
while(Date.now()-t0<13000){
  await page.waitForTimeout(400);
  const v=await page.evaluate(()=>Math.round(window.__game.player.vel.length()*3.6));
  if(v>maxV) maxV=v;
  if(Date.now()-t0>2500 && Date.now()-t0<5500) await page.keyboard.down('KeyA');
  else await page.keyboard.up('KeyA');
  if(Date.now()-t0>8000 && Date.now()-t0<11000) await page.keyboard.down('KeyD');
  else await page.keyboard.up('KeyD');
  if(Date.now()-t0>6000 && Date.now()-t0<6600) await page.screenshot({path:'/tmp/f-swing.png'});
}
console.log('maxSpeed='+maxV);
await page.keyboard.up('KeyA'); await page.keyboard.up('KeyD');
// إفلات + هبوط
await page.keyboard.up('Space');
await page.keyboard.down('ShiftLeft');
let landed=false;
for(let i=0;i<30;i++){ await page.waitForTimeout(250);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  if(st.m==='ground'){ landed=true; break; } }
await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW');
console.log('landed='+landed);
await page.waitForTimeout(900);
// شاشة النهاية (نفس دالة اللعبة)
await page.evaluate(()=>{window.__game.story.finish();});
await page.waitForTimeout(2600);
await page.screenshot({path:'/tmp/f-ending.png'});
// كمّل في المدينة
await page.click('#freeRoamBtn');
await page.waitForTimeout(900);
await page.keyboard.down('KeyW'); await page.waitForTimeout(900);
await page.keyboard.down('Space'); await page.waitForTimeout(5200);
await page.keyboard.up('Space'); await page.keyboard.up('KeyW');
await page.screenshot({path:'/tmp/f-roam.png'});
const fin=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),m:p.mode,v:Math.round(p.vel.length()*3.6)};});
console.log('roam='+JSON.stringify(fin)+' errs='+JSON.stringify(errs.slice(0,4)));
await ctx.close(); await browser.close();
