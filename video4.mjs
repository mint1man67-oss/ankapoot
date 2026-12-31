import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid4',size:{width:1280,height:720}}});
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
await page.waitForTimeout(3500);
await page.keyboard.up('Space'); await page.keyboard.up('KeyW');   // إفلات
// نختار أقرب مبنى و نمشي نحوه عشان نتسلقه و نطلع السطح
const bld=await page.evaluate(()=>{const g=window.__game,p=g.player;let best=null,bd=1e9;
  for(const b of g.city.buildings){const d=Math.hypot(b.x-p.pos.x,b.z-p.pos.z); if(d<bd){bd=d;best={x:b.x,z:b.z,h:b.h};}} return best;});
await page.evaluate((t)=>{
  const g=window.__game;
  const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
  const st={A:false,D:false};
  const set=(k,v)=>{if(st[k]!==v){st[k]=v;key('Key'+k,v);}};
  window.__go=setInterval(()=>{
    const p=g.player; const dx=t.x-p.pos.x, dz=t.z-p.pos.z;
    const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    const err=norm(Math.atan2(dx,dz)-p.heading);
    set('D',err>0.08); set('A',err<-0.08);
  },70);
},bld);
let landed=false, log=[];
for(let i=0;i<80;i++){
  await page.waitForTimeout(300);
  const st=await page.evaluate(()=>{const p=window.__game.player;return {m:p.mode,y:+p.pos.y.toFixed(1),v:+p.vel.length().toFixed(0)};});
  if(i%4===0) log.push(st.m+':'+st.y);
  if(st.m==='ground'&&st.y>8){ landed=true; break; }
  if(st.m==='wall'){ await page.keyboard.up('Space'); await page.keyboard.down('KeyW'); }   // مسك حيطة و اتسلق
  else if(st.m==='ground'){ await page.keyboard.up('Space'); await page.keyboard.down('KeyW'); }  // اجري على مبنى
  else { await page.keyboard.up('KeyW'); }
}
await page.keyboard.up('KeyW'); await page.keyboard.up('Space');
await page.evaluate(()=>{if(window.__go) clearInterval(window.__go);});
await page.waitForTimeout(2000);
const fin=await page.evaluate(()=>{const p=window.__game.player;return {y:+p.pos.y.toFixed(1),mode:p.mode};});
console.log('ROOF='+landed+' fin='+JSON.stringify(fin)+' log='+log.join(' '));
await page.screenshot({path:'/tmp/vid4-end.png'});
await ctx.close(); await browser.close();
