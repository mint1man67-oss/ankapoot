import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
const errs=[]; page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,120));});
await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(4500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(700);
await page.evaluate(()=>{
  const g=window.__game;
  window.__auto={sign:1,prevAbsErr:9,lastAct:null,state:null,flips:0};
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  const held={KeyW:false,KeyA:false,KeyD:false,Space:false};
  const set=(c,v)=>{if(held[c]!==v){held[c]=v;key(c,v);}};
  set('KeyW',true);
  setInterval(()=>{
    const p=g.player, st=g.story; const t=st&&st.target;
    if(!t||!p){ window.__auto.state={wait:1,mission:st&&st.mission}; return; }
    const dx=t.x-p.pos.x, dz=t.z-p.pos.z, dist=Math.hypot(dx,dz), dy=t.y-p.pos.y;
    const want=Math.atan2(dx,dz);
    const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    const err=norm(want-p.heading);
    const A=window.__auto;
    // لو الخطأ كبر بعد ما لفينا، اقلب اتجاه اللف
    if(A.lastAct==='D' && Math.abs(err)>A.prevAbsErr+0.05){ A.sign*=-1; A.flips++; }
    if(A.lastAct==='A' && Math.abs(err)>A.prevAbsErr+0.05){ A.sign*=-1; A.flips++; }
    A.prevAbsErr=Math.abs(err);
    const turn=err*A.sign;
    const dOn=turn>0.08, aOn=turn<-0.08;
    set('KeyD',dOn); set('KeyA',aOn);
    // قرّب بسرعة، بس اهدى لما تقرب عشان متلفّش حوالين الهدف
    set('KeyW', !(dist<6.5 && Math.abs(dy)<4) || p.mode==='wall');
    A.lastAct = dOn?'D':(aOn?'A':null);
    // منطق اللاعب: اجري على الأرض لحد قاعدة المبنى، بعدها اتسلق، و في الهوا ارمي خيط
    const A2=window.__auto;
    let wantSpace=false;
    if(p.mode==='ground'){
      wantSpace = (dist<4.5 && dy>2.5);                 // وصلت القاعدة: ابدأ التسلق
      if(dist>14 && p.vel.length()<3.5){ A2.jump=performance.now()+400; }  // مخنوق: نطة
    } else if(p.mode==='air'){
      wantSpace = (dy>3) || (dy>-4 && dist>14);          // في الهوا: خيط بس لو الهدف قدام/عالي، لو تحتي انزل
    } else if(p.mode==='wall'){
      wantSpace = false;                                // بيتسلق بـ W
    }
    if(A2.jump && performance.now()<A2.jump) wantSpace=true;
    set('Space', wantSpace);
    A.state={m:st.mission,d:+dist.toFixed(1),dy:+dy.toFixed(1),y:+p.pos.y.toFixed(1),mode:p.mode,v:+p.vel.length().toFixed(0),err:+err.toFixed(2),flip:A.flips};
  },60);
});
const t0=Date.now(); let shot=0;
while(Date.now()-t0<110000){
  await page.waitForTimeout(2000);
  const st=await page.evaluate(()=>{const g=window.__game;return {s:window.__auto.state,done:!!(g.story&&g.story.done),txt:document.body.innerText.slice(0,120)};});
  console.log(((Date.now()-t0)/1000).toFixed(0)+'s '+JSON.stringify(st.s)+' done='+st.done);
  if(st.done||st.txt.includes('آخر الليل')){console.log('ENDING'); await page.screenshot({path:'/tmp/real-end.png'}); break;}
  if((Date.now()-t0)/1000>26*(shot+1)){shot++; await page.screenshot({path:`/tmp/run-${shot}.png`});}
}
console.log('ERRS '+JSON.stringify(errs.slice(0,5)));
await b.close();
