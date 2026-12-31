import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
const errs=[]; page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,120));});
await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(5000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
await page.evaluate(()=>{
  const g=window.__game;
  window.__auto={sign:null,h0:0,cal:false};
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  const held={KeyW:false,KeyA:false,KeyD:false,Space:false};
  const set=(c,v)=>{if(held[c]!==v){held[c]=v;key(c,v);}};
  set('KeyW',true);
  setInterval(()=>{
    const p=g.player, st=g.story; const t=st&&st.target;
    if(!t||!p) return;
    const dx=t.x-p.pos.x, dz=t.z-p.pos.z, dist=Math.hypot(dx,dz), dy=t.y-p.pos.y;
    const want=Math.atan2(dx,dz);
    let diff=((want-p.heading+Math.PI*3)%(Math.PI*2))-Math.PI;
    if(!window.__auto.cal){ window.__auto.cal=true; window.__auto.h0=p.heading;
      set('KeyD',true);
      setTimeout(()=>{set('KeyD',false);const d=((p.heading-window.__auto.h0+Math.PI*3)%(Math.PI*2))-Math.PI;window.__auto.sign=d>=0?1:-1;},380);
      return;
    }
    const s=window.__auto.sign;
    const turn=diff*s;
    set('KeyD', turn>0.10); set('KeyA', turn<-0.10);
    const needFly = dist>16 || dy>4;
    const landing = dist<11 && Math.abs(dy)<4;
    set('Space', needFly && !landing);
    window.__auto.state={dist:+dist.toFixed(1),dy:+dy.toFixed(1),y:+p.pos.y.toFixed(1),mode:p.mode,v:+p.vel.length().toFixed(1)};
  },60);
});
const t0=Date.now(); let shot=0; let last=null;
while(Date.now()-t0<96000){
  await page.waitForTimeout(1500);
  const st=await page.evaluate(()=>{
    const g=window.__game;
    const txt=document.body.innerText.replace(/\n+/g,' | ').slice(0,240);
    return {st:window.__auto.state, stage:(g.story&&(g.story.stage!==undefined?g.story.stage:g.story.idx)), done:!!(g.story&&g.story.done), txt};
  });
  const line=JSON.stringify(st.st);
  if(true){console.log(((Date.now()-t0)/1000).toFixed(0)+'s stage='+st.stage+' done='+st.done+' '+line); last=line;}
  if(st.txt.includes('آخر الليل')||st.txt.includes('العب تاني')){
    console.log('ENDING REACHED at '+((Date.now()-t0)/1000).toFixed(0)+'s');
    await page.screenshot({path:'/tmp/real-end.png'}); break;
  }
  if((Date.now()-t0)/1000 > 1000){ shot++; await page.screenshot({path:`/tmp/real-${shot}.png`}); }
}
console.log('ERRS '+JSON.stringify(errs.slice(0,6)));
await b.close();
