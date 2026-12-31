import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto('http://localhost:8147/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(800);
await page.evaluate(()=>{window.__land=0;window.__game.player.events.onLand=((o)=>function(i,a){window.__land++;o&&o(i,a);})(window.__game.player.events.onLand);});
await page.keyboard.down('Space');
const t0=Date.now(); let maxAir=0, samples=[];
while(Date.now()-t0<40000){
  await page.waitForTimeout(1000);
  const s=await page.evaluate(()=>({a:+window.__game.player.airTime.toFixed(1),v:+window.__game.player.vel.length().toFixed(0),m:window.__game.player.mode,y:+window.__game.player.pos.y.toFixed(0),land:window.__land}));
  maxAir=Math.max(maxAir,s.a); samples.push(s);
}
await page.keyboard.up('Space');
await page.screenshot({path:'/tmp/w2-swing.png'});
console.log(JSON.stringify({maxAir,landings:samples[samples.length-1].land,samples:samples.filter((_,i)=>i%5===0),logs:logs.slice(0,4)}));
await browser.close();
