import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid3',size:{width:1280,height:720}}});
const page=await ctx.newPage();
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
for(let i=0;i<20;i++){ await page.waitForTimeout(500); const m=await page.evaluate(()=>window.__game&&window.__game.story?window.__game.story.mission:-1); if(m>0) break; }
await page.keyboard.down('KeyW'); await page.waitForTimeout(900);
await page.keyboard.down('Space');
await page.waitForTimeout(8000);
await page.keyboard.down('KeyD'); await page.waitForTimeout(2200); await page.keyboard.up('KeyD');
await page.waitForTimeout(4000);
await page.keyboard.down('KeyA'); await page.waitForTimeout(2200); await page.keyboard.up('KeyA');
await page.waitForTimeout(4000);
// إفلات في القمة
await page.keyboard.up('Space'); await page.keyboard.up('KeyW');
// نختار مبنى تحته و نطير نحوه و ننزل عليه
const tgt=await page.evaluate(()=>{const g=window.__game,p=g.player;let best=null,bd=1e9;
  for(const b of g.city.buildings){const d=Math.hypot(b.x-p.pos.x,b.z-p.pos.z); if(b.h<p.pos.y-2&&b.h>p.pos.y-45&&d<bd&&d<50){bd=d;best={x:b.x,z:b.z,h:b.h,d:+d.toFixed(1)};}}
  return best;});
console.log('tgt '+JSON.stringify(tgt));
if(tgt){
  await page.evaluate((t)=>{
    const g=window.__game;
    const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
    const st={D:false,A:false,S:false};
    const set=(k,v)=>{if(st[k]!==v){st[k]=v;key(k==='S'?'ShiftLeft':'Key'+k,v);}};
    window.__land=setInterval(()=>{
      const p=g.player;
      const dx=t.x-p.pos.x, dz=t.z-p.pos.z, d=Math.hypot(dx,dz);
      const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
      const err=norm(Math.atan2(dx,dz)-p.heading);
      set('D', err>0.08); set('A', err<-0.08);
      set('S', p.pos.y>t.h+0.5 && d<9);
      if(p.mode==='ground'){ clearInterval(window.__land); key('ShiftLeft',false); key('KeyA',false); key('KeyD',false); }
    },70);
  },tgt);
  for(let i=0;i<24;i++){ await page.waitForTimeout(400); const m=await page.evaluate(()=>window.__game.player.mode); if(m==='ground') break; }
}
await page.evaluate(()=>{if(window.__land) clearInterval(window.__land);});
await page.waitForTimeout(2000);
const st=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),mode:p.mode,mission:window.__game.story.mission};});
console.log(JSON.stringify(st));
await page.screenshot({path:'/tmp/vid3-end.png'});
await ctx.close(); await browser.close();
