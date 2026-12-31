import { chromium } from 'playwright';
const url='http://localhost:8142/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const logs=[]; page.on('pageerror',e=>logs.push('[err] '+e.message));
await page.goto(url,{waitUntil:'load'});
await page.waitForTimeout(4000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(2500);
const a=await page.evaluate(()=>({y:+window.__game.player.pos.y.toFixed(1),calls:window.__renderer.info.render.calls,fps:document.getElementById('fps').textContent}));
await page.screenshot({path:'/tmp/r-roof.png'});
// الشارع
await page.evaluate(()=>{const g=window.__game;g.player.pos.set(6,0.2,10);g.player.vel.set(0,0,0);g.player.heading=0.7;});
await page.waitForTimeout(1200);
await page.screenshot({path:'/tmp/r-street.png'});
await page.evaluate(()=>{window.__closeup={ang:0.9,dist:2.4};});
await page.waitForTimeout(600);
await page.screenshot({path:'/tmp/r-close.png'});
await page.evaluate(()=>{window.__closeup=null;});
// تأرجح
await page.keyboard.down('Space');
let mx=0,mv=0;
for(let i=0;i<16;i++){await page.waitForTimeout(500);const st=await page.evaluate(()=>({a:window.__game.player.airTime,v:window.__game.player.vel.length()}));mx=Math.max(mx,st.a);mv=Math.max(mv,st.v);}
await page.keyboard.up('Space');
await page.screenshot({path:'/tmp/r-swing.png'});
const b=await page.evaluate(()=>({fps:document.getElementById('fps').textContent,y:+window.__game.player.pos.y.toFixed(1)}));
console.log(JSON.stringify({a,b,maxAir:+mx.toFixed(1),maxV:+mv.toFixed(1),logs:logs.slice(0,5)}));
await browser.close();
