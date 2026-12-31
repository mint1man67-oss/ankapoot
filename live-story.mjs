import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1024,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
const r=await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(5000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1500);
const skip=()=>page.evaluate(()=>{const s=window.__game.story;s.queue.length=0;s.speaking=null;s.speakT=0;document.getElementById('sub').innerHTML='';});
const tp=()=>page.evaluate(()=>{const g=window.__game;const t=g.story.target;if(t){g.player.pos.set(t.x,t.y+1.0,t.z);g.player.vel.set(0,0,0);}});
const st=()=>page.evaluate(()=>{const s=window.__game.story;return{m:s.mission,obj:(document.getElementById('objective').innerText||'').split('\n')[0],end:!document.getElementById('ending').classList.contains('hidden'),tgt:!!s.target};});
const out=[];
await skip(); await page.waitForTimeout(1200);
out.push(['intro',await st()]);
for(const name of ['m1','m2','m3']){
  for(let i=0;i<5;i++){ await tp(); await page.waitForTimeout(600); }
  out.push([name+'-hit',await st()]);
  await skip(); await page.waitForTimeout(2200);
  out.push([name+'-after',await st()]);
}
// المهمة الأخيرة/النهاية
for(let i=0;i<6;i++){ await tp(); await page.waitForTimeout(600); }
await skip(); await page.waitForTimeout(2500);
out.push(['final',await st()]);
await page.screenshot({path:'/tmp/story-end.png'});
console.log(JSON.stringify({status:r.status(),logs:logs.slice(0,3),out}));
await b.close();
