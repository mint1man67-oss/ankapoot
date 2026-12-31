import * as THREE from './three.module.js';
import { LiveCity } from './live.js';
import {buildCity} from './city.js';
import {Hero} from './hero.js';
import {Player} from './physics.js';
import {Story,VOICE_FILES} from './story.js';
import * as A from './audio.js';

const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
renderer.setPixelRatio(1);
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,0.35,1200);

// ===== تحميل =====
const el=id=>document.getElementById(id);
const loadBar=el('barFill'), loadTxt=el('loadTxt');
let city=null, hero=null, player=null, story=null, heroLight=null, heroFill=null;
// ===== الجودة =====
let quality='medium';
function detectQuality(){
  const hc=navigator.hardwareConcurrency||2;
  const mem=navigator.deviceMemory||2;
  const dpr=window.devicePixelRatio||1;
  if(hc<=4||mem<=4||dpr>2.5) return 'low';
  return 'medium';
}
function cityOpts(q){
  return q==='low'
    ? {radius:5, detail:false, peds:false, cars:24, signs:12, distant:true, fog:true}
    : {radius:6, detail:true, peds:true, cars:70, signs:22, distant:true, fog:true};
}
function disposeGroup(g){
  g.traverse(o=>{
    if(o.geometry) o.geometry.dispose();
    if(o.material){ const m=o.material; (Array.isArray(m)?m:[m]).forEach(mm=>{ if(mm.map) mm.map.dispose(); mm.dispose(); }); }
  });
}
function applyQuality(q){
  quality=q;
  renderer.setPixelRatio(q==='low'?0.65:1);
  if(city&&city.setQuality) city.setQuality(q);
  document.querySelectorAll('[data-q]').forEach(b=>b.classList.toggle('on',b.dataset.q===q));
}
function rebuildCity(q,persist){
  if(q===quality) return;
  if(persist!==false){ try{localStorage.setItem('ankapoot_q',q);}catch(e){} }
  // الترقية لـ«متوسط» محتاجة بناء المدينة من الأول (ناس و تفاصيل) — ريستارت
  if(q==='medium'&&quality==='low'){ location.reload(); return; }
  applyQuality(q);
}

function boot(){
  loadBar.style.width='18%'; loadTxt.textContent='بتبني الشوارع…';
  setTimeout(()=>{
    let savedQ=null; try{savedQ=localStorage.getItem('ankapoot_q');}catch(e){}
    quality=(savedQ==='low'||savedQ==='medium')?savedQ:detectQuality();
    document.querySelectorAll('[data-q]').forEach(b=>b.classList.toggle('on',b.dataset.q===quality));
    city=buildCity(scene, cityOpts(quality));
    renderer.setPixelRatio(quality==='low'?0.65:1);
    if(quality==='low'&&city.setQuality) city.setQuality('low');
    loadBar.style.width='58%'; loadTxt.textContent='بتركّب المباني…';
    setTimeout(()=>{
      hero=new Hero(); scene.add(hero.group); window.__heroRef=hero;
      heroLight=new THREE.PointLight(0xfff0dd,14,20,2); scene.add(heroLight);
      heroFill=new THREE.PointLight(0x9fd0ff,5.5,26,2); scene.add(heroFill);
      player=new Player(city);
      // نقطة بداية: سطح متوسط الارتفاع و حواليه مباني أعلى
      const cands=city.buildings.filter(b=>b.h>20&&b.h<30&&Math.abs(b.x)<90&&Math.abs(b.z)<90);
      const taller=(b)=>city.buildings.filter(o=>o!==b&&o.h>b.h+4&&Math.hypot(o.x-b.x,o.z-b.z)<55).length;
      const spawn=cands.sort((a,b)=>taller(b)-taller(a))[0]||city.buildings[0];
      player.reset(spawn.x,spawn.h+0.1,spawn.z);
      story=new Story({scene,city,player,hero,audio:A,ui:{objective:el('objective'),sub:el('sub')}});
      live=new LiveCity({scene,city,player,hero,audio:A,story:story,ui:{crimeVal:el('crimeVal'),tokenVal:el('tokenVal'),tokenMax:el('tokenMax'),live:el('live'),liveDist:el('liveDist'),toast:el('toast')}});
      makeWebLine(); makeSpark();
      loadBar.style.width='100%'; loadTxt.textContent='جاهز';
      setTimeout(()=>{ el('loading').classList.add('hidden'); el('menu').classList.remove('hidden'); },350);
    },30);
  },30);
}

// ===== خيط العنكبوت =====
const UP=new THREE.Vector3(0,1,0);
const WEBN=14, WEBW=0.05;
let webMesh=null, webGeo=null, webPos=null, webSplat=null, webSplatMat=null;
const webState={t:1, on:false, fade:0, from:new THREE.Vector3(), to:new THREE.Vector3()};

function webSplatTexture(){
  const S=128, c=document.createElement('canvas'); c.width=c.height=S;
  const g=c.getContext('2d');
  g.clearRect(0,0,S,S);
  g.strokeStyle='rgba(240,252,248,0.95)'; g.lineWidth=3.2; g.lineCap='round';
  for(let i=0;i<10;i++){
    const a=i/10*Math.PI*2;
    g.beginPath(); g.moveTo(64,64);
    g.lineTo(64+Math.cos(a)*58,64+Math.sin(a)*58); g.stroke();
  }
  g.lineWidth=2.2;
  for(let r=14;r<=50;r+=12){
    g.beginPath();
    for(let i=0;i<=10;i++){ const a=i/10*Math.PI*2; const x=64+Math.cos(a)*r, y=64+Math.sin(a)*r; i?g.lineTo(x,y):g.moveTo(x,y); }
    g.stroke();
  }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

function makeWebLine(){
  webGeo=new THREE.BufferGeometry();
  webPos=new Float32Array((WEBN+1)*2*3);
  webGeo.setAttribute('position',new THREE.BufferAttribute(webPos,3));
  const idx=[];
  for(let i=0;i<WEBN;i++){
    const a=i*2, b=i*2+1, c2=i*2+2, d=i*2+3;
    idx.push(a,b,c2, b,d,c2);
  }
  webGeo.setIndex(idx);
  const mat=new THREE.MeshBasicMaterial({color:0xdfeeea,transparent:true,opacity:0.95,side:THREE.DoubleSide,depthWrite:false});
  webMesh=new THREE.Mesh(webGeo,mat); webMesh.frustumCulled=false; webMesh.visible=false;
  scene.add(webMesh);
}

function makeSpark(){
  webSplatMat=new THREE.MeshBasicMaterial({map:webSplatTexture(),transparent:true,opacity:0.95,depthWrite:false,side:THREE.DoubleSide});
  webSplat=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),webSplatMat);
  webSplat.visible=false; scene.add(webSplat);
}

const _hw=new THREE.Vector3(), _tan=new THREE.Vector3(), _side=new THREE.Vector3(), _view=new THREE.Vector3(), _pt=new THREE.Vector3();
let spark=null; // اسم قديم متبقّي عشان أي كود تاني

function updateWebLine(dt){
  const active=player.rope.active;
  if(active){
    hero.handWorld(_hw);
    webState.from.copy(_hw);
    webState.to.copy(player.rope.anchor);
    webState.on=true;
    webState.fade=1;
    webState.t=Math.min(1,webState.t+(dt||0.016)/0.10); // الخيط بيمتد في ~٠.١ ثانية
  } else if(webState.on){
    webState.fade-=((dt||0.016)/0.16); // بعد الفك: fade سريع
    if(webState.fade<=0){ webState.fade=0; webState.on=false; }
  }
  if(!webState.on||webState.fade<=0){
    webMesh.visible=false; if(webSplat) webSplat.visible=false; return;
  }
  const ease=1-Math.pow(1-webState.t,3);
  const end=webState.to;
  const tip=webState.from.clone().lerp(end,ease);
  const len=webState.from.distanceTo(tip);
  const sagDir=webState.from.clone().sub(tip).normalize().cross(UP).normalize();
  const sag=(0.10+len*0.012)*(1-webState.t*0.55);
  camera.getWorldDirection(_view);
  // نقطة على القوس
  const P=(u)=>{
    const x=webState.from.x+(tip.x-webState.from.x)*u;
    const y=webState.from.y+(tip.y-webState.from.y)*u;
    const z=webState.from.z+(tip.z-webState.from.z)*u;
    const s=Math.sin(Math.PI*u)*sag;
    return [x+sagDir.x*s, y+sagDir.y*s-0.02, z+sagDir.z*s];
  };
  // عرض الشريط في اتجاه عمودي على الخيط و على نظر الكاميرا
  for(let i=0;i<=WEBN;i++){
    const u=i/WEBN;
    const p=P(u), q=P(Math.min(1,u+1/WEBN));
    _tan.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
    _side.copy(_tan).cross(_view).normalize().multiplyScalar(WEBW*(1-0.25*u));
    const k=i*6;
    webPos[k]  =p[0]+_side.x; webPos[k+1]=p[1]+_side.y; webPos[k+2]=p[2]+_side.z;
    webPos[k+3]=p[0]-_side.x; webPos[k+4]=p[1]-_side.y; webPos[k+5]=p[2]-_side.z;
  }
  webGeo.attributes.position.needsUpdate=true;
  webGeo.computeBoundingSphere();
  webMesh.material.opacity=0.95*webState.fade;
  webMesh.visible=true;
  if(webSplat){
    webSplat.visible=true;
    webSplat.position.copy(end);
    webSplat.lookAt(camera.position);
    const sc=1.0+0.10*Math.sin(clock.elapsedTime*14);
    webSplat.scale.setScalar(sc*(0.6+0.4*Math.min(1,webState.t*3)));
    webSplatMat.opacity=0.95*webState.fade*Math.min(1,webState.t*4);
  }
}

// ===== غبار و اهتزاز =====
const DUST=140;
const dustPos=new Float32Array(DUST*3), dustVel=new Float32Array(DUST*3), dustLife=new Float32Array(DUST);
const dustGeo=new THREE.BufferGeometry();
dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
const dustMat=new THREE.PointsMaterial({color:0xb9a99a,size:0.42,transparent:true,opacity:0.55,depthWrite:false});
const dust=new THREE.Points(dustGeo,dustMat); dust.frustumCulled=false; scene.add(dust);
let dustHead=0;
function spawnDust(x,y,z,n,power){
  for(let i=0;i<n;i++){
    const k=(dustHead++)%DUST;
    dustPos[k*3]=x+(Math.random()-0.5)*1.6;
    dustPos[k*3+1]=y+Math.random()*0.6;
    dustPos[k*3+2]=z+(Math.random()-0.5)*1.6;
    dustVel[k*3]=(Math.random()-0.5)*power;
    dustVel[k*3+1]=Math.random()*power*0.7+1;
    dustVel[k*3+2]=(Math.random()-0.5)*power;
    dustLife[k]=0.9+Math.random()*0.5;
  }
}
function updateDust(dt){
  for(let i=0;i<DUST;i++){
    if(dustLife[i]<=0) continue;
    dustLife[i]-=dt;
    dustVel[i*3+1]-=6*dt;
    dustPos[i*3]+=dustVel[i*3]*dt;
    dustPos[i*3+1]+=dustVel[i*3+1]*dt;
    dustPos[i*3+2]+=dustVel[i*3+2]*dt;
    if(dustLife[i]<=0) dustPos[i*3+1]=-999;
  }
  dustGeo.attributes.position.needsUpdate=true;
}
let shake=0;
const flash=el('flash');
function doFlash(a){ flash.style.transition='none'; flash.style.opacity=a; requestAnimationFrame(()=>{ flash.style.transition='opacity .5s'; flash.style.opacity=0; }); }

// ===== تحكم =====
const input={forward:false,back:false,left:false,right:false,space:false,dive:false};
let running=false, paused=false, dead=false;
addEventListener('keydown',e=>{
  const k=e.code;
  if(k==='KeyW'||k==='ArrowUp') input.forward=true;
  if(k==='KeyS'||k==='ArrowDown') input.back=true;
  if(k==='KeyA'||k==='ArrowLeft') input.left=true;
  if(k==='KeyD'||k==='ArrowRight') input.right=true;
  if(k==='ShiftLeft'||k==='ShiftRight') input.dive=true;
  if(k==='Space'){ e.preventDefault(); if(!input.space) onWeb(); input.space=true; }
  if(k==='Escape'&&running){ togglePause(); }
});
addEventListener('keyup',e=>{
  const k=e.code;
  if(k==='KeyW'||k==='ArrowUp') input.forward=false;
  if(k==='KeyS'||k==='ArrowDown') input.back=false;
  if(k==='KeyA'||k==='ArrowLeft') input.left=false;
  if(k==='KeyD'||k==='ArrowRight') input.right=false;
  if(k==='ShiftLeft'||k==='ShiftRight') input.dive=false;
  if(k==='Space'){ input.space=false; if(player&&player.rope.active) player.detach(); }
});
addEventListener('mousedown',e=>{ if(e.button===0&&running) onWeb(); });
addEventListener('mouseup',e=>{ if(e.button===0&&player&&player.rope.active) player.detach(); });
addEventListener('contextmenu',e=>e.preventDefault());

function onWeb(){
  if(!player||!running) return;
  if(player.rope.active){ player.detach(); return; }
  if(player.mode==='ground' && !player.tryAttach()){ player.jump(); return; }
  player.tryAttach();
}

// ===== حلقة اللعب =====
const clock=new THREE.Clock();
let fpsAcc=0, fpsN=0, fpsShown=0, lowFpsCount=0;
const camPos=new THREE.Vector3(0,40,0);
const camEye=new THREE.Vector3(), camDir=new THREE.Vector3();
const tmpV=new THREE.Vector3();
let live=null;
let landPose=0;
let mantlePose=0;
let prevHeading=0, prevMode='air';
let pitchSmooth=0, rollSmooth=0;

function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(0.05,clock.getDelta());
  const t=clock.elapsedTime;

  if(running&&!paused&&player&&hero&&story){
    player.update(dt,input);
    story.update(dt);
    if(live){ live.enabled=!!story.done; live.update(dt); }
    hero.group.position.copy(player.pos);
    hero.group.rotation.order='YXZ';
    // في الهوا: الجسم بيتلف ناحية الكاميرا (٣/٤) عشان الوش و الصدر يبانوا زي سبايدر مان
    let bodyYaw=player.heading;
    if(player.mode==='swing') bodyYaw=player.heading+Math.PI-0.55;
    else if(player.mode==='air'&&player.pos.y>2.5) bodyYaw=player.heading+Math.PI-0.35;

    // ===== فيزيا الوضعية: ميل مع السرعة (pitch + roll) =====
    const vv=player.vel, hspd=Math.hypot(vv.x,vv.z), spd3=vv.length();
    let dHead=player.heading-prevHeading;
    while(dHead>Math.PI) dHead-=Math.PI*2;
    while(dHead<-Math.PI) dHead+=Math.PI*2;
    const turnRate=dt>0.0001?dHead/dt:0;
    prevHeading=player.heading;
    const clampN=(x,a,b)=>Math.max(a,Math.min(b,x));
    let pitch=0, roll=0;
    if(player.mode==='swing'){
      // بندول: طالع → مايل لقدام، نازل → مايل لورا، مع رجة خفيفة في القمة
      pitch=clampN(vv.y*0.050+hspd*0.013,-0.85,0.85);
      roll=clampN(-turnRate*0.32,-0.55,0.55)+Math.sin(t*2.4)*0.05;
    } else if(player.mode==='air'&&player.pos.y>1.2){
      // سقوط حر: غطسة (الجسم أفقي) كل ما السرعة تزيد
      const dive=clampN((Math.abs(vv.y)+hspd*0.35)/26,0,1);
      pitch=0.28+0.58*dive;
      roll=clampN(-turnRate*0.22,-0.35,0.35);
    } else if(player.mode==='wall'){
      pitch=-0.05; roll=0;
    } else {
      pitch=clampN(hspd*0.012,0,0.20);
      roll=clampN(-turnRate*0.18,-0.28,0.28);
    }
    // الموديل الجاهز عنده كليبات فيها الميل بنفسها، فنخفف ميل الجسم
    const pScale=hero.animMode?0.15:1;
    pitch*=pScale; roll*=pScale;
    const ks=1-Math.exp(-9*dt);
    pitchSmooth+=(pitch-pitchSmooth)*ks;
    rollSmooth+=(roll-rollSmooth)*ks;
    hero.group.rotation.set(pitchSmooth,bodyYaw,rollSmooth);
    // اللف حوالين الوسط مش حوالين الرجلين
    const hipY=1.0;
    hero.group.position.copy(player.pos);
    hero.group.position.y+=hipY;
    hero.group.position.sub(tmpV.set(0,hipY,0).applyEuler(hero.group.rotation));

    if(prevMode==='wall'&&player.mode!=='wall'&&player.pos.y>4) mantlePose=0.55;
    prevMode=player.mode;

    let mode='idle';
    if(player.mode==='swing') mode='swing';
    else if(player.mode==='wall') mode='crawl';
    else if(player.mode==='air') mode='air';
    else if(player.speed>1.6) mode='run';
    if(landPose>0){ mode='land'; landPose-=dt; }
    else if(mantlePose>0){ mode='mantle'; mantlePose-=dt; }
    hero.update(dt,player.speed,mode,{vy:vv.y,dive:clampN((Math.abs(vv.y)+hspd*0.35)/26,0,1),spd:spd3});
    updateWebLine(dt);
    A.setWind(player.vel.length(),player.pos.y);
    updateHUD();
  } else if(hero){
    hero.update(dt,0,'idle');
  }

  if(city) city.update(dt,t,player?player.pos:null);
  if(heroLight&&player){
    heroLight.position.copy(player.pos).add(new THREE.Vector3(0,3.0,0));
    heroFill.position.copy(player.pos).add(new THREE.Vector3(-Math.sin(player.heading)*4,3.4,-Math.cos(player.heading)*4));
  }
  updateDust(dt);

  // كاميرا
  const back=new THREE.Vector3(-Math.sin(player?player.heading:0),0,-Math.cos(player?player.heading:0));
  const spd=player?player.vel.length():0;
  const dist=3.6+Math.min(1.9,spd*0.045);
  const height=1.9+Math.min(0.9,spd*0.010);
  const goal=tmpV.copy(player?player.pos:new THREE.Vector3()).addScaledVector(back,dist).add(new THREE.Vector3(0,height,0));
  const k=1-Math.exp(-(player&&player.mode==='swing'?7.5:9.5)*dt);
  camPos.lerp(goal,k);
  camera.position.copy(camPos);
  // منع الكاميرا تدخل جوّه المباني (كانت بتخرم الحيطة و الشاشة تبقى حيطة)
  if(city&&player&&!window.__cam&&!window.__closeup){
    camEye.set(player.pos.x,player.pos.y+height*0.75,player.pos.z);
    camDir.copy(camera.position).sub(camEye);
    const L=camDir.length();
    if(L>0.05){
      camDir.multiplyScalar(1/L);
      let hit=L;
      const STEPS=14; // خطوات أدق عشان الحيطة الرقيقة ما تعديش بين نقطتين
      for(let i=1;i<=STEPS;i++){
        const t=L*i/STEPS;
        const px=camEye.x+camDir.x*t, py=camEye.y+camDir.y*t, pz=camEye.z+camDir.z*t;
        if(py<0.5){ hit=Math.max(0.8,t-0.3); break; }
        let inside=false;
        const nearB=city.near(px,pz);
        for(let j=0;j<nearB.length;j++){
          const b=nearB[j];
          if(py<b.h+0.8&&Math.abs(px-b.x)<b.w*0.5+0.5&&Math.abs(pz-b.z)<b.d*0.5+0.5){ inside=true; break; }
        }
        if(inside){ hit=Math.max(0.8,t-0.3); break; } // بنقرّب الكاميرا للاعب و مش بنعدّي الحيطة
      }
      if(hit<L-0.02){
        camera.position.copy(camEye).addScaledVector(camDir,hit);
        // لو الكاميرا اتزنقت في حيطة، ارفعها شوية عشان تبان المدينة مش الطوب
        if(hit<3.4) camera.position.y+=Math.min(1.5,(3.4-hit)*0.55);
      }
      // تصحيح نهائي: لو الكاميرا لسه جوّه مبنى، قرّبها ناحية اللاعب لحد ما تخرج (عمرها ما تدخل الجيو)
      for(let g2=0;g2<12;g2++){
        const cx=camera.position.x, cy=camera.position.y, cz=camera.position.z;
        let inside=false;
        const nb=city.near(cx,cz);
        for(let j=0;j<nb.length;j++){
          const bd=nb[j];
          if(cy<bd.h+0.15&&Math.abs(cx-bd.x)<bd.w*0.5+0.3&&Math.abs(cz-bd.z)<bd.d*0.5+0.3){ inside=true; break; }
        }
        if(!inside) break;
        camera.position.lerp(camEye,0.4);
        if(camera.position.distanceTo(camEye)<0.55) break;
      }
      camPos.copy(camera.position);
    }
  }
  if(window.__closeup&&player){
    const a=window.__closeup.ang||0, d=window.__closeup.dist||2.6;
    const hx=player.pos.x+Math.sin(player.heading+Math.PI+a)*d;
    const hz=player.pos.z+Math.cos(player.heading+Math.PI+a)*d;
    camera.position.set(hx,player.pos.y+(window.__closeup.h!==undefined?window.__closeup.h:1.25),hz);
    const ly=(window.__closeup.ly!==undefined?window.__closeup.ly:1.05);
    camera.lookAt(player.pos.x,player.pos.y+ly,player.pos.z);
  }
  if(shake>0){
    camera.position.x+=(Math.random()-0.5)*shake;
    camera.position.y+=(Math.random()-0.5)*shake;
    camera.position.z+=(Math.random()-0.5)*shake;
    shake=Math.max(0,shake-dt*2.6);
  }
  if(!window.__closeup){
    const look=player?player.pos.clone().add(new THREE.Vector3(0,1.5,0)).addScaledVector(new THREE.Vector3(Math.sin(player.heading),0,Math.cos(player.heading)),3.5):new THREE.Vector3();
    camera.lookAt(look);
  }
  const roll=-input.left*0.03+input.right*0.03;
  camera.rotateZ(roll);
  const targetFov=60+Math.min(13,spd*0.26);
  camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*3);
  camera.updateProjectionMatrix();

  updateObjectiveMarker();
  if(window.__cam){ camera.position.set(window.__cam.x,window.__cam.y,window.__cam.z); camera.lookAt(window.__cam.lx,window.__cam.ly,window.__cam.lz); }
  renderer.render(scene,camera);

  fpsAcc+=dt; fpsN++;
  if(fpsAcc>0.5){
    fpsShown=Math.round(fpsN/fpsAcc); fpsAcc=0; fpsN=0;
    el('fps').textContent=fpsShown+' FPS · '+(quality==='low'?'منخفض':'متوسط');
    // دقة عرض متغيرة: بننزل البكسلات بس لحد أرضية محترمة (مش مموّه)، و بعدها ننزل الجودة نفسها
    if(running&&!window.__noAuto){
      const pr=renderer.getPixelRatio();
      const floor=quality==='low'?0.55:0.65, ceil=quality==='low'?0.85:1;
      if(fpsShown<24&&pr>floor) renderer.setPixelRatio(Math.max(floor,pr-0.1));
      else if(fpsShown>40&&pr<ceil) renderer.setPixelRatio(Math.min(ceil,pr+0.06));
    }
    // «متوسط» على جهاز مش قادر: ننزل «منخفض» بس بعد ما الدقة توصل الأرضية
    if(running&&quality==='medium'&&!window.__noAuto){
      lowFpsCount=fpsShown<26?lowFpsCount+1:0;
      if(lowFpsCount>8&&renderer.getPixelRatio()<=0.66){ lowFpsCount=0; rebuildCity('low',false); }
    }
  }
}


// ===== علامة الهدف على الشاشة: سهم + المسافة =====
const objEl=document.getElementById('objMarker'), objArrow=document.getElementById('objArrow'), objDist=document.getElementById('objDist');
const _objV=new THREE.Vector3();
function updateObjectiveMarker(){
  const st=window.__game&&window.__game.story;
  const tg=st&&st.target;
  if(!objEl) return;
  if(!tg||!running||paused){ objEl.style.display='none'; return; }
  objEl.style.display='block';
  const d=player.pos.distanceTo(tg);
  objDist.textContent=Math.round(d)+' م';
  _objV.copy(tg).project(camera);
  const W=window.innerWidth, H=window.innerHeight;
  const behind=_objV.z>1;
  let x=(_objV.x*0.5+0.5)*W, y=(-_objV.y*0.5+0.5)*H;
  const off=behind||x<70||x>W-70||y<80||y>H-100;
  if(off){
    let dx=x-W/2, dy=y-H/2;
    if(behind){ dx=-dx; dy=-dy; }
    if(Math.abs(dx)+Math.abs(dy)<1){ dx=0; dy=1; }
    const rx=W/2-80, ry=H/2-110;
    const ang=Math.atan2(dy,dx);
    const k=1/Math.max(Math.abs(Math.cos(ang))/rx, Math.abs(Math.sin(ang))/ry);
    x=W/2+Math.cos(ang)*k; y=H/2+Math.sin(ang)*k;
    objArrow.style.transform='rotate('+(ang*180/Math.PI+90)+'deg)';
    objArrow.style.opacity='1';
  } else {
    objArrow.style.transform='rotate(0deg)';
    objArrow.style.opacity='0.35';
  }
  objEl.style.left=x+'px'; objEl.style.top=y+'px';
}

function updateHUD(){
  el('speedVal').textContent=Math.round(player.vel.length()*3.6);
  el('altVal').textContent=Math.round(player.pos.y);
}

// أحداث اللاعب
function wirePlayer(){
  player.events.onLand=(impact,air)=>{
    shake=Math.min(0.55,impact*0.02);
    spawnDust(player.pos.x,player.pos.y,player.pos.z,26,Math.min(9,impact*0.5));
    A.thud(Math.min(18,impact));
    landPose=0.55;
    if(impact>16) doFlash(0.18);
  };
  player.events.onAttach=()=>{ webState.t=0; webState.fade=1; webState.on=true; A.thwip(); setTimeout(()=>A.attachTick(),60); };
  player.events.onDetach=(sp)=>{ A.releaseWhoosh(sp); };
  player.events.onStep=()=>{ A.step('roof'); };
  player.events.onWall=()=>{ A.attachTick(); };
}

// ===== واجهة =====
el('playBtn').onclick=()=>{
  if(!player||!story) return;
  A.initAudio(); A.preloadVoices(VOICE_FILES);
  el('menu').classList.add('hidden');
  el('hud').classList.add('on');
  running=true; paused=false;
  wirePlayer();
  story.start();
  clock.getDelta();
};
document.querySelectorAll('[data-q]').forEach(b=>{ b.onclick=()=>rebuildCity(b.dataset.q); });
window.__setQuality=(q)=>rebuildCity(q);
el('ctrlBtn').onclick=()=>el('controls').classList.remove('hidden');
el('ctrlClose').onclick=()=>el('controls').classList.add('hidden');
el('creditsBtn').onclick=()=>el('credits').classList.remove('hidden');
el('creditsClose').onclick=()=>el('credits').classList.add('hidden');
el('resumeBtn').onclick=()=>togglePause();
el('restartBtn').onclick=()=>location.reload();
el('againBtn').onclick=()=>location.reload();
el('freeRoamBtn').onclick=()=>{
  el('ending').classList.add('hidden');
  el('hud').classList.add('on');
  running=true; paused=false;
  if(story){ story.target=null; story.clearMarkers&&story.clearMarkers(); story.ui.objective.innerHTML='<b>تأرجح في القاهرة</b><br>الليل لسه طويل'; }
  if(A&&A.radioBeep) A.radioBeep();
};
function togglePause(){
  paused=!paused;
  el('pause').classList.toggle('hidden',!paused);
  if(paused) A.stopSpeech();
}
export function finishGame(title,text){
  running=false;
  el('endTitle').textContent=title;
  el('endText').innerHTML=text;
  el('ending').classList.remove('hidden');
  el('hud').classList.remove('on');
}
window.__finishGame=finishGame;
window.__audio=A;
window.__renderer=renderer;
window.__game={get player(){return player;},get story(){return story;},get city(){return city;},get hero(){return hero;},get live(){return live;},get camera(){return camera;},get renderer(){return renderer;},get scene(){return scene;}};

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

boot();
loop();
