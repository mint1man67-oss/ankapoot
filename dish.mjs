import { chromium } from 'playwright';
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:1000,height:640}});
await page.goto('https://mint1man67-oss.github.io/ankapoot/',{waitUntil:'load'});
await page.waitForTimeout(4500);
if(await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
const info=await page.evaluate(()=>{
  const g=window.__game; const hero=g.player; const root=hero?null:null;
  // نجيب كل الـ InstancedMesh من الـ scene عن طريق مشهد المدينة
  const scene=(window.__heroRef&&window.__heroRef.group.parent)||(g.city&&g.city.group&&g.city.group.parent);
  const found={tank:null,dish:null,tanks:[]};
  scene.traverse(o=>{
    if(!o.isInstancedMesh) return;
    o.geometry.computeBoundingBox(); const bb=o.geometry.boundingBox;
    const h=bb.max.y-bb.min.y, r=Math.max(bb.max.x,bb.max.z);
    const arr=o.instanceMatrix.array;
    const isTank=h>1.0&&h<1.2&&r>0.5&&r<0.62;
    const isDish=h>0.85&&h<1.05&&r>0.4&&r<0.52;
    for(let i=0;i<o.count;i++){
      const x=arr[i*16+12],y=arr[i*16+13],z=arr[i*16+14];
      if(isTank&&!found.tank) found.tank={x,y,z};
      if(isDish&&!found.dish) found.dish={x,y,z};
      if(isTank&&found.tanks.length<400) found.tanks.push({x,y,z});
    }
  });
  // دش قريب من خزان عشان اللقطة تبقى فيها الاتنين
  if(found.dish&&found.tanks.length){
    let best=null,bd=1e9;
    for(const t of found.tanks){const d=Math.hypot(t.x-found.dish.x,t.z-found.dish.z); if(d<bd){bd=d;best=t;}}
    found.pair={dish:found.dish,tank:best,dist:+bd.toFixed(1)};
  }
  return found.pair||found;
});
console.log(JSON.stringify(info));
if(info&&info.dish){
  const cx=(info.dish.x+info.tank.x)/2, cz=(info.dish.z+info.tank.z)/2;
  await page.evaluate((p)=>{const g=window.__game;g.player.pos.set(p.cx,p.y+0.05,p.cz);g.player.vel.set(0,0,0);},{cx,cz,...info.tank});
  await page.waitForTimeout(900);
  await page.evaluate(()=>{window.__closeup={ang:2.2,dist:6.5,h:4.2,ly:0.9};});
  await page.waitForTimeout(600); await page.screenshot({path:'/tmp/dish1.png'});
  await page.evaluate(()=>{window.__closeup={ang:3.9,dist:7.5,h:4.8,ly:0.9};});
  await page.waitForTimeout(500); await page.screenshot({path:'/tmp/dish2.png'});
}
await b.close();
