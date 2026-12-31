import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid6',size:{width:1280,height:720}}});
const page=await ctx.newPage();
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
for(let i=0;i<20;i++){ await page.waitForTimeout(500); const m=await page.evaluate(()=>window.__game&&window.__game.story?window.__game.story.mission:-1); if(m>0) break; }
await page.keyboard.down('KeyW'); await page.waitForTimeout(800);
await page.keyboard.down('Space');
await page.waitForTimeout(7000);
await page.keyboard.down('KeyD'); await page.waitForTimeout(2000); await page.keyboard.up('KeyD');
await page.waitForTimeout(3000);
// اختار مبنى و اتأرجح ناحيته
const tgt=await page.evaluate(()=>{const g=window.__game,p=g.player;let best=null,bd=1e9;
  for(const b of g.city.buildings){ const d=Math.hypot(b.x-p.pos.x,b.z-p.pos.z); if(b.h>12&&b.h<70&&d>10&&d<70&&d<bd){bd=d;best={x:b.x,z:b.z,h:b.h,w:b.w,d:b.d};} } return best;});
await page.evaluate((t)=>{
  const g=window.__game;
  const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
  const st={A:false,D:false}; const set=(k,v)=>{if(st[k]!==v){st[k]=v;key('Key'+k,v);}};
  window.__over=false;
  window.__steer=setInterval(()=>{
    const p=g.player;
    const dx=t.x-p.pos.x, dz=t.z-p.pos.z;
    const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    const err=norm(Math.atan2(dx,dz)-p.heading);
    set('D',err>0.06); set('A',err<-0.06);
    const inX=Math.abs(dx)<t.w/2-1, inZ=Math.abs(dz)<t.d/2-1;
    const ddx=Math.max(0,Math.abs(dx)-t.w/2), ddz=Math.max(0,Math.abs(dz)-t.d/2);
    const dwall=Math.hypot(ddx,ddz);
    window.__over = dwall<7 && p.vel.y<4 && p.pos.y<t.h+4 && p.pos.y>t.h-6;
  },60);
},tgt);
let rel=false;
for(let i=0;i<80;i++){ await page.waitForTimeout(200);
  const over=await page.evaluate(()=>window.__over);
  if(over){ rel=true; break; } }
await page.keyboard.up('Space'); await page.keyboard.up('KeyW');
await page.evaluate(()=>{if(window.__steer) clearInterval(window.__steer);
  ['KeyA','KeyD'].forEach(k=>window.dispatchEvent(new KeyboardEvent('keyup',{code:k})));});
await page.keyboard.down('ShiftLeft');
let roof=false;
for(let i=0;i<30;i++){ await page.waitForTimeout(250);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  if(st.m==='ground'){ roof = st.y>8; break; } }
await page.keyboard.up('ShiftLeft');
await page.waitForTimeout(1800);
const fin=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),mode:p.mode};});
console.log('rel='+rel+' ROOF='+roof+' fin='+JSON.stringify(fin));
await page.screenshot({path:'/tmp/vid6-end.png'});
await ctx.close(); await browser.close();
