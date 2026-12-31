import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:900,height:560}});
const errs=[]; page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,100));});
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(400);
await page.evaluate(()=>{
  const g=window.__game;
  const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
  const held={W:false,A:false,D:false,Space:false,Shift:false,S:false};
  const set=(k,v)=>{if(held[k]!==v){held[k]=v;key(k==='Shift'?'ShiftLeft':(k==='Space'?'Space':'Key'+k),v);}};
  window.__auto={state:null};
  setInterval(()=>{
    const p=g.player, st=g.story, t=st&&st.target, A=window.__auto;
    if(!t||!p){ set('W',false); A.state={wait:1,m:st&&st.mission}; return; }
    // توقع حركة الهدف (الحرامي/العربية بيمشوا)
    const A0=window.__auto;
    if(!A0.lp) A0.lp={x:t.x,z:t.z,ts:performance.now()};
    const dtms=Math.max(16,performance.now()-A0.lp.ts);
    const tvx=(t.x-A0.lp.x)/dtms*1000, tvz=(t.z-A0.lp.z)/dtms*1000;
    A0.lp={x:t.x,z:t.z,ts:performance.now()};
    const px=t.x+tvx*0.35, pz=t.z+tvz*0.35;
    const dx=px-p.pos.x, dz=pz-p.pos.z, dist=Math.hypot(dx,dz), dy=t.y-p.pos.y;
    const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    const err=norm(Math.atan2(dx,dz)-p.heading);
    set('A',err>0.07); set('D',err<-0.07);
    let space=false, dive=false;
    if(p.mode==='ground'){
      const pulse=(performance.now()%500)<260;
      set('W', dist>12 ? true : (dist>2.2 && pulse)); set('S', false);
      space = (dist<5.5 && dy>2.0);                 // وصل القاعدة: اتسلق
      // من غير نط على الأرض: اجري بس
    } else if(p.mode==='wall'){
      set('W',true); set('S',false);
    } else if(p.mode==='air'){
      set('W', dist>10);
      space = (dy>2.5) || (dist>55);
      dive = (dy<-2 && dist<16);
    } else { set('W', dist>2.2); }
    set('Space',space); set('Shift',dive);
    A.state={m:st.mission,d:+dist.toFixed(0),dy:+dy.toFixed(0),y:+p.pos.y.toFixed(0),mode:p.mode[0],v:+p.vel.length().toFixed(0)};
    if(p.mode!=='ground') set('S',false);
  },60);
});
const t0=Date.now(); let shot=0;
while(Date.now()-t0<106000){
  await page.waitForTimeout(1500);
  const st=await page.evaluate(()=>{const g=window.__game;return {s:window.__auto.state,done:!!(g.story&&g.story.done),txt:document.body.innerText.slice(0,90)};});
  console.log(((Date.now()-t0)/1000).toFixed(0)+'s '+JSON.stringify(st.s)+' done='+st.done);
  const mis=st.s&&st.s.m;
  if(mis===2){ console.log('M2 STARTED at '+((Date.now()-t0)/1000).toFixed(0)+'s'); await page.screenshot({path:'/tmp/sessA.png'}); break; }
  if(st.done||st.txt.includes('آخر الليل')){console.log('ENDING'); await page.screenshot({path:'/tmp/full-end.png'}); break;}
  if((Date.now()-t0)/1000>34*(shot+1)){shot++; await page.screenshot({path:`/tmp/full-${shot}.png`});}
}
console.log('ERRS '+JSON.stringify(errs.slice(0,4)));
await b.close();
