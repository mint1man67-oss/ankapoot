import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:800,height:800}});
await page.goto('http://localhost:8175/',{waitUntil:'load'});
await page.waitForTimeout(4000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
const info=await page.evaluate(()=>{
  const H=window.__heroRef,bones=H&&H.bones; if(!bones) return {err:'no bones'};
  const V=H.group.position.constructor; const out={};
  const m=H.maskMesh; if(m){const p=new V();m.getWorldPosition(p);out.maskWorld=[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)];out.maskScale=[m.scale.x,m.scale.y,m.scale.z].map(v=>+v.toFixed(2));}
  const hd=bones.Head; if(hd){const p=new V();hd.getWorldPosition(p);out.headWorld=[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)];}
  out.pos=[+window.__game.player.pos.x.toFixed(2),+window.__game.player.pos.y.toFixed(2),+window.__game.player.pos.z.toFixed(2)];
  return out;
});
console.log(JSON.stringify(info));
await page.evaluate(()=>{window.__closeup={ang:3.14,dist:1.35,h:1.5,ly:1.42};});
await page.waitForTimeout(400); await page.screenshot({path:'/tmp/f-front.png'});
await page.evaluate(()=>{window.__closeup={ang:0,dist:1.35,h:1.5,ly:1.42};});
await page.waitForTimeout(400); await page.screenshot({path:'/tmp/f-back.png'});
await page.evaluate(()=>{window.__closeup={ang:2.5,dist:1.8,h:1.5,ly:1.2};});
await page.waitForTimeout(400); await page.screenshot({path:'/tmp/f-side.png'});
await b.close();
