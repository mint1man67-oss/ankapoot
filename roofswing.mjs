import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:800,height:500}});
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(3000);
await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.down('Space');
let roof=null, seq=[];
for(let i=0;i<60;i++){ await page.waitForTimeout(400);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  seq.push(st.m[0]+st.y);
  if(st.m==='ground'&&st.y>8){ roof=st; break; }
}
console.log('ROOF='+JSON.stringify(roof));
console.log(seq.join(' '));
await b.close();
