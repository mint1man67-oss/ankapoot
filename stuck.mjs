import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:800,height:500}});
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(7000);
const info=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),x:+p.pos.x.toFixed(1),z:+p.pos.z.toFixed(1),m:p.mode};});
console.log('start '+JSON.stringify(info));
await page.keyboard.down('KeyW');
const rows=[];
for(let i=0;i<14;i++){ await page.waitForTimeout(500);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {x:+p.pos.x.toFixed(1),z:+p.pos.z.toFixed(1),y:+p.pos.y.toFixed(1),m:p.mode,v:+p.vel.length().toFixed(1)};});
  rows.push(st.m[0]+' x'+st.x+' z'+st.z+' y'+st.y+' v'+st.v);
}
await page.keyboard.up('KeyW');
console.log(rows.join('\n'));
await b.close();
