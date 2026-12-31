import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(5000);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1500);
const info=await page.evaluate(()=>{
  const g=window.__game; const sc=g.city.group||g.city.scene||null;
  let found=null;
  const scene=window.__renderer && null;
  // نلف على كل الـ scene
  const root=(window.__heroRef&&window.__heroRef.group.parent)||null;
  if(!root) return {err:'no root'};
  root.traverse(o=>{
    if(found) return;
    if(!o.isInstancedMesh) return;
    o.geometry.computeBoundingBox();
    const bb=o.geometry.boundingBox;
    const h=bb.max.y-bb.min.y, r=Math.max(bb.max.x,bb.max.z);
    if(h>1.0&&h<1.3&&r>0.5&&r<0.65){
      const m=new (o.instanceMatrix.constructor===Float32Array?Array:Array)(16);
      const arr=o.instanceMatrix.array;
      const x=arr[12],y=arr[13],z=arr[14];
      found={x,y,z,h:+h.toFixed(2),r:+r.toFixed(2),count:o.count};
    }
  });
  return found||{err:'not found'};
});
console.log(JSON.stringify(info));
if(info&&info.x!==undefined){
  await page.evaluate((p)=>{const g=window.__game;g.player.pos.set(p.x+2.2,p.y+0.2,p.z+2.2);g.player.vel.set(0,0,0);},info);
  await page.waitForTimeout(1400);
  await page.evaluate(()=>{window.__closeup={ang:2.4,dist:3.4,h:2.2,ly:1.0};});
  await page.waitForTimeout(500); await page.screenshot({path:'/tmp/tank1.png'});
  await page.evaluate(()=>{window.__closeup={ang:3.6,dist:4.2,h:2.6,ly:1.1};});
  await page.waitForTimeout(450); await page.screenshot({path:'/tmp/tank2.png'});
}
await b.close();
