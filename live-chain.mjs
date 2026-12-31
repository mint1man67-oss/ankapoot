import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1024,height:640}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
const r=await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(5000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1500);
const fast=()=>page.evaluate(()=>{const s=window.__game.story;s.speakT=0.02;});
const tp=()=>page.evaluate(()=>{const g=window.__game;const t=g.story.target;if(t){g.player.pos.set(t.x,t.y+1.0,t.z);g.player.vel.set(0,0,0);}});
const st=()=>page.evaluate(()=>{const s=window.__game.story;return{m:s.mission,obj:(document.getElementById('objective').innerText||'').split('\n')[0],end:!document.getElementById('ending').classList.contains('hidden')};});
const out=[];
// مهمة ١
await page.evaluate(()=>window.__game.story.startM1()); await page.waitForTimeout(600);
for(let i=0;i<6;i++){ await tp(); await page.waitForTimeout(450); }
out.push(['m1-hit',await st()]);
for(let i=0;i<8;i++){ await fast(); await page.waitForTimeout(350); }
out.push(['m1-done',await st()]);
// مهمة ٢
for(let i=0;i<10;i++){ await fast(); await page.waitForTimeout(300); }
for(let i=0;i<6;i++){ await tp(); await page.waitForTimeout(450); }
out.push(['m2-hit',await st()]);
for(let i=0;i<8;i++){ await fast(); await page.waitForTimeout(350); }
out.push(['m2-done',await st()]);
// مهمة ٣
for(let i=0;i<10;i++){ await fast(); await page.waitForTimeout(300); }
for(let i=0;i<6;i++){ await tp(); await page.waitForTimeout(450); }
out.push(['m3-hit',await st()]);
for(let i=0;i<8;i++){ await fast(); await page.waitForTimeout(350); }
out.push(['m3-done',await st()]);
// النهاية
for(let i=0;i<10;i++){ await fast(); await page.waitForTimeout(300); }
for(let i=0;i<6;i++){ await tp(); await page.waitForTimeout(450); }
for(let i=0;i<12;i++){ await fast(); await page.waitForTimeout(350); }
out.push(['final',await st()]);
await page.screenshot({path:'/tmp/chain-end.png'});
console.log(JSON.stringify({status:r.status(),logs:logs.slice(0,3),out}));
await b.close();
