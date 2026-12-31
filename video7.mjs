import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid7',size:{width:1280,height:720}}});
const page=await ctx.newPage();
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
for(let i=0;i<20;i++){ await page.waitForTimeout(500); const m=await page.evaluate(()=>window.__game&&window.__game.story?window.__game.story.mission:-1); if(m>0) break; }
await page.keyboard.down('KeyW'); await page.waitForTimeout(800);
await page.keyboard.down('Space');           // نطة + تأرجح
await page.waitForTimeout(8000);
await page.keyboard.down('KeyA'); await page.waitForTimeout(2000); await page.keyboard.up('KeyA');
await page.waitForTimeout(4000);
await page.keyboard.down('KeyD'); await page.waitForTimeout(2000); await page.keyboard.up('KeyD');
await page.waitForTimeout(3000);
await page.keyboard.up('Space');             // إفلات في القمة
// سقوط: W لسه مضغوط
let seq=[], landed=false;
for(let i=0;i<40;i++){ await page.waitForTimeout(250);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  seq.push(st.m[0]+st.y);
  if(st.m==='ground'&&st.y<8){ landed=true; break; } }
// دلوقتي: اجري ناحية أقرب مبنى و اتسلقه → يطلع على السطح
const tgt=await page.evaluate(()=>{const g=window.__game,p=g.player;let best=null,bd=1e9;
  for(const b of g.city.buildings){const d=Math.hypot(b.x-p.pos.x,b.z-p.pos.z); if(d>4&&d<bd){bd=d;best={x:b.x,z:b.z,h:b.h,w:b.w,d:b.d};}} return best;});
await page.evaluate((t)=>{
  const g=window.__game;
  const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
  const st={A:false,D:false}; const set=(k,v)=>{if(st[k]!==v){st[k]=v;key('Key'+k,v);}};
  window.__walk=setInterval(()=>{
    const p=g.player; const dx=t.x-p.pos.x, dz=t.z-p.pos.z;
    const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    const err=norm(Math.atan2(dx,dz)-p.heading);
    set('A',err>0.06); set('D',err<-0.06);
  },60);
},tgt);
let roof=false, wl=[];
for(let i=0;i<170;i++){ await page.waitForTimeout(250);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1)};});
  if(i%6===0) wl.push(st.m[0]+st.y);
  if(st.m==='ground'&&st.y>8){ roof=true; break; } }
await page.evaluate(()=>{if(window.__walk) clearInterval(window.__walk);
  ['KeyA','KeyD','KeyW','Space'].forEach(k=>window.dispatchEvent(new KeyboardEvent('keyup',{code:k})));});
await page.waitForTimeout(2000);
const fin=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),mode:p.mode,mission:window.__game.story.mission};});
console.log('landed='+landed+' ROOF='+roof+' fin='+JSON.stringify(fin));
console.log('fall='+seq.join(' '));
console.log('walk='+wl.join(' '));
await page.screenshot({path:'/tmp/vid7-end.png'});
await ctx.close(); await browser.close();
