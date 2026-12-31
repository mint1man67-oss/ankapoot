import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:800,height:500}});
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(3000);
await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.down('Space');
const rows=[];
for(let i=0;i<50;i++){ await page.waitForTimeout(300);
  const r=await page.evaluate(()=>{
    const g=window.__game,p=g.player;
    let best=null,bd=1e9;
    for(const b of g.city.buildings){
      const inX=Math.abs(p.pos.x-b.x)<b.w/2, inZ=Math.abs(p.pos.z-b.z)<b.d/2;
      if(inX&&inZ){ best={h:+b.h.toFixed(1)}; break; }
    }
    return {m:p.mode,y:+p.pos.y.toFixed(1),vy:+p.vel.y.toFixed(1),above:best?+(p.pos.y-best.h).toFixed(1):null};
  });
  rows.push(r.m[0]+r.y+'/'+(r.above===null?'-':r.above));
}
console.log(rows.join(' '));
await b.close();
