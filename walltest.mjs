import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:800,height:500}});
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(3000);
// نمشي ناحية أقرب مبنى من مكان البداية (اللاعب على سطح، فننزل الأول بالجري)
const tgt=await page.evaluate(()=>{const g=window.__game,p=g.player;let best=null,bd=1e9;
  for(const b of g.city.buildings){const d=Math.hypot(b.x-p.pos.x,b.z-p.pos.z); if(d>6&&d<bd){bd=d;best={x:b.x,z:b.z,h:b.h,w:b.w,d:b.d,d0:+d.toFixed(1)};}} return best;});
console.log('tgt '+JSON.stringify(tgt));
await page.evaluate((t)=>{
  const g=window.__game;
  const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
  const st={A:false,D:false}; const set=(k,v)=>{if(st[k]!==v){st[k]=v;key('Key'+k,v);}};
  key('KeyW',true);
  window.__st=setInterval(()=>{
    const p=g.player; const dx=t.x-p.pos.x, dz=t.z-p.pos.z;
    const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    const err=norm(Math.atan2(dx,dz)-p.heading);
    set('A',err>0.06); set('D',err<-0.06);
  },60);
},tgt);
const rows=[];
for(let i=0;i<40;i++){ await page.waitForTimeout(300);
  const r=await page.evaluate((t)=>{const p=window.__game.player;
    const ddx=Math.max(0,Math.abs(p.pos.x-t.x)-t.w/2), ddz=Math.max(0,Math.abs(p.pos.z-t.z)-t.d/2);
    return {m:p.mode,y:+p.pos.y.toFixed(1),d:+Math.hypot(ddx,ddz).toFixed(1)};},tgt);
  rows.push(r.m[0]+'/'+r.d+'/'+r.y);
  if(r.m==='wall'){ break; } }
console.log(rows.join(' '));
await b.close();
