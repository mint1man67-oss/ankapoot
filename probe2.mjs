import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:800,height:800}});
const logs=[]; page.on('pageerror',e=>logs.push(e.message.slice(0,120)));
await page.goto('http://localhost:8176/',{waitUntil:'load'});
await page.waitForTimeout(4000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
console.log(JSON.stringify({logs:logs.slice(0,3), ...await page.evaluate(()=>{
  const H=window.__heroRef; if(!H) return {err:1};
  const V=H.group.position.constructor; const out={err:window.__emblemErr||null,hasEmblem:!!H.emblem};
  if(H.emblem){const p=new V();H.emblem.getWorldPosition(p);out.emblem=[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)];}
  out.pos=[+window.__game.player.pos.x.toFixed(2),+window.__game.player.pos.y.toFixed(2),+window.__game.player.pos.z.toFixed(2)];
  return out;
})}));
await page.evaluate(()=>{window.__closeup={ang:3.14,dist:0.95,h:1.5,ly:1.3};});
await page.waitForTimeout(400); await page.screenshot({path:'/tmp/e-chest.png'});
await b.close();
