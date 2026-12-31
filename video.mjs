import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/vid',size:{width:1280,height:720}}});
const page=await ctx.newPage();
await page.goto('http://localhost:8182/',{waitUntil:'load'});
await page.waitForTimeout(3500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(4000);          // الراديو + الوقفة على السطح
await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW');
await page.keyboard.down('Space');         // تأرجح متسلسل
await page.waitForTimeout(9000);
await page.keyboard.down('KeyD'); await page.waitForTimeout(2500); await page.keyboard.up('KeyD');
await page.waitForTimeout(6000);
await page.keyboard.down('KeyA'); await page.waitForTimeout(2500); await page.keyboard.up('KeyA');
await page.waitForTimeout(7000);
await page.keyboard.up('Space');
await page.waitForTimeout(1500);
// هبوط على سطح
await page.evaluate(()=>{const g=window.__game;const b=g.city.buildings.find(x=>x.h>24);g.player.pos.set(b.x,b.h+0.3,b.z);g.player.vel.set(0,0,-2);});
await page.waitForTimeout(2500);
await page.screenshot({path:'/tmp/vid-end.png'});
await ctx.close();
await browser.close();
