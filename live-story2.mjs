import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1024,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
const r=await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(5000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
const tp=()=>page.evaluate(()=>{const g=window.__game;const t=g.story.target;if(t){g.player.pos.set(t.x,t.y+1.0,t.z);g.player.vel.set(0,0,0);}});
const st=()=>page.evaluate(()=>{const s=window.__game.story;return{m:s.mission,obj:(document.getElementById('objective').innerText||'').split('\n')[0],end:!document.getElementById('ending').classList.contains('hidden')};});
const out=[];
await page.waitForTimeout(42000);          // الراديو بيخلص لوحده
out.push(['after-intro',await st()]);
for(const name of ['m1','m2','m3']){
  for(let i=0;i<6;i++){ await tp(); await page.waitForTimeout(500); }
  await page.waitForTimeout(9000);
  out.push([name,await st()]);
}
for(let i=0;i<8;i++){ await tp(); await page.waitForTimeout(500); }
await page.waitForTimeout(12000);
out.push(['final',await st()]);
await page.screenshot({path:'/tmp/story-end2.png'});
console.log(JSON.stringify({status:r.status(),logs:logs.slice(0,3),out}));
await b.close();
