import * as THREE from './three.module.js';
import { GLTFLoader } from './addons/loaders/GLTFLoader.js';

// ===== خامات البدلة =====
function suitTexture(){
  const S=512, c=document.createElement('canvas'); c.width=c.height=S;
  const g=c.getContext('2d');
  g.fillStyle='#b81f2a'; g.fillRect(0,0,S,S);
  const grd=g.createRadialGradient(256,120,30,256,256,400);
  grd.addColorStop(0,'rgba(255,90,90,.18)'); grd.addColorStop(1,'rgba(40,0,10,.35)');
  g.fillStyle=grd; g.fillRect(0,0,S,S);
  g.strokeStyle='rgba(12,16,34,.55)'; g.lineWidth=2.0;
  for(let i=-10;i<=10;i++){
    g.beginPath(); g.moveTo(256+i*54,0); g.lineTo(256+i*54+140,S); g.stroke();
    g.beginPath(); g.moveTo(256+i*54,0); g.lineTo(256+i*54-140,S); g.stroke();
  }
  for(let r=1;r<=7;r++){
    const y=60+r*62; g.beginPath(); g.moveTo(0,y);
    for(let x=0;x<=S;x+=24) g.lineTo(x,y+Math.sin(x/S*Math.PI*2)*10);
    g.stroke();
  }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping;
  return t;
}

const V=(x,y,z)=>new THREE.Vector3(x,y,z);

export class Hero{
  constructor(){
    this.group=new THREE.Group();
    this.ready=false;
    this.mode='idle';
    this._t=0;
    this._blend=0;
    this.speedSmooth=0;

    // مؤقت لحد ما الموديل يحمّل
    this.fallback=new THREE.Mesh(new THREE.CapsuleGeometry(0.3,0.9,4,8),
      new THREE.MeshStandardMaterial({color:0xb81f2a,roughness:.6}));
    this.fallback.position.y=0.95; this.group.add(this.fallback);

    const loader=new GLTFLoader();
    const onOK=(gltf)=>{ try{ this._setup(gltf); }catch(e){ console.warn('hero setup',e); } };
    loader.load('models/miles.glb', onOK, undefined, (err)=>{
      console.warn('miles load failed, fallback to Xbot', err);
      loader.load('models/Xbot.glb', onOK, undefined, (e2)=>console.warn('hero load failed', e2));
    });
  }

  _setup(gltf){
    if(gltf.animations && gltf.animations.some(c=>c.name==='hang_a')) return this._setupAnimated(gltf);
    const root=gltf.scene;
    const suit=new THREE.MeshStandardMaterial({map:suitTexture(),roughness:0.58,metalness:0.06,color:0xffffff});
    const navy=new THREE.MeshStandardMaterial({color:0x1b2447,roughness:0.62,metalness:0.05});
    const visor=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xbfe9ff,emissiveIntensity:0.75,roughness:0.25,metalness:0.1});
    root.traverse(o=>{
      if(!(o.isMesh||o.isSkinnedMesh)) return;
      o.castShadow=false; o.receiveShadow=false; o.frustumCulled=false;
      const n=(o.name||'').toLowerCase();
      if(n.includes('visor')){ o.material=visor; return; }
      const g=o.geometry;
      if(!g.attributes.position){ o.material=suit; return; }
      const pos=g.attributes.position;
      const idx=g.index?g.index.array:null;
      const count=idx?idx.length:pos.count;
      // تصنيف بالعظام: الدراعين و الرجلين كحلي
      const navyBones=new Set(['LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand',
        'LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase','Hips']);
      const bones=(o.skeleton&&o.skeleton.bones)||[];
      const navyIdx=new Set();
      bones.forEach((b,i)=>{
        const nm=(b.name||'').replace(/[^A-Za-z]/g,'');
        for(const target of navyBones){ if(nm.endsWith(target)){ navyIdx.add(i); break; } }
      });
      window.__navyBones=navyIdx.size;
      const si=g.attributes.skinIndex, sw=g.attributes.skinWeight;
      const redI=[], navyI=[];
      const triIsNavy=(a,b,c)=>{
        if(!si||!sw) return false;
        let navy=0, total=0;
        for(const vi of [a,b,c]){
          const wv=[sw.getX(vi),sw.getY(vi),sw.getZ(vi),sw.getW(vi)];
          const iv=[si.getX(vi),si.getY(vi),si.getZ(vi),si.getW(vi)];
          for(let k=0;k<4;k++){
            const w=wv[k];
            if(w<=0) continue;
            total+=w;
            if(navyIdx.has(iv[k])) navy+=w;
          }
        }
        return total>0 && (navy/total)>0.5;
      };
      for(let i=0;i<count;i+=3){
        const a=idx?idx[i]:i, b=idx?idx[i+1]:i+1, c=idx?idx[i+2]:i+2;
        if(triIsNavy(a,b,c)) navyI.push(a,b,c); else redI.push(a,b,c);
      }
      const merged=new Uint32Array(redI.length+navyI.length);
      merged.set(redI,0); merged.set(navyI,redI.length);
      g.setIndex(new THREE.BufferAttribute(merged,1));
      g.clearGroups();
      g.addGroup(0,redI.length,0);
      g.addGroup(redI.length,navyI.length,1);
      o.material=[suit,navy];
    });
    // لمعة على الأطراف السفلية: نلون جزء من الجسم بالكحلي عبر طبقة إضافية مش ممكن، فنسيبها حمرا
    // ضبط المقاس: الطول ١.٧٨ و القدمين على الأرض
    const box=new THREE.Box3().setFromObject(root);
    const size=new THREE.Vector3(); box.getSize(size);
    window.__heroSize=[size.x.toFixed(2),size.y.toFixed(2),size.z.toFixed(2)];
    root.scale.set(0.92,1.0,0.92);
    root.rotation.y=0;
    this.model=root;
    this.group.remove(this.fallback);
    this.group.add(root);

    this.mixer=new THREE.AnimationMixer(root);
    this.actions={};
    gltf.animations.forEach(clip=>{
      const a=this.mixer.clipAction(clip);
      a.setEffectiveWeight(0); a.play();
      this.actions[clip.name]=a;
      this.actions[clip.name.toLowerCase()]=a;
    });
    if(this.actions.idle) this.actions.idle.setEffectiveWeight(1);

    this.bones={};
    const wanted=['Hips','Spine','Spine1','Spine2','Neck','Head','RightArm','RightForeArm','RightHand',
      'LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
    root.traverse(o=>{
      if(!o.isBone) return;
      const nm=(o.name||'').replace(/[^A-Za-z]/g,'');
      for(const w of wanted){ if(nm.endsWith(w)){ if(!this.bones[w]) this.bones[w]=o; } }
    });
    this.baseQ={};
    for(const k in this.bones) this.baseQ[k]=this.bones[k].quaternion.clone();
    // نحيف: نضيّق الكتفين و الصدر ١٢٪
    ['Spine1','Spine2'].forEach(k=>{ const b=this.bones[k]; if(b){ b.scale.x*=0.88; b.scale.z*=0.94; } });
    if(this.bones.Hips){ this.bones.Hips.scale.x*=0.9; this.bones.Hips.scale.z*=0.9; }
    if(this.bones.Head){ this.bones.Head.scale.multiplyScalar(0.86); }
    if(this.bones.Neck){ this.bones.Neck.scale.x*=1.15; this.bones.Neck.scale.z*=1.15; }
    root.updateMatrixWorld(true);

    this._addMask();
    try{ this._addEmblem(); }catch(e){ window.__emblemErr=String(e); }
    this.ready=true;
    this._applyMode('idle',0,0,true);
  }

  // ===== مسار الموديل الجاهز (Miles: هيكل Mixamo + كليبات) =====
  _setupAnimated(gltf){
    const root=gltf.scene;
    root.traverse(o=>{
      if(!(o.isMesh||o.isSkinnedMesh)) return;
      o.castShadow=false; o.receiveShadow=false; o.frustumCulled=false;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      mats.forEach(m=>{ if(!m) return; if(m.map) m.map.colorSpace=THREE.SRGBColorSpace; m.roughness=Math.min(1,(m.roughness===undefined?0.7:m.roughness)); m.needsUpdate=true; });
    });
    root.updateMatrixWorld(true);
    let box=new THREE.Box3().setFromObject(root);
    let size=new THREE.Vector3(); box.getSize(size);
    let h=size.y;
    if(h<0.6){ // الموديل ممكن يجي بمقاس صغير
      const hips=root.getObjectByName('mixamorigHips');
      if(hips){ const wp=hips.getWorldPosition(new THREE.Vector3()); h=wp.y*1.0; }
    }
    const target=1.82;
    const sc=(h>0.4&&h<6)?target/h:1;
    root.scale.setScalar(sc);
    root.updateMatrixWorld(true);
    box=new THREE.Box3().setFromObject(root);
    root.position.y-=box.min.y;
    window.__heroSize=[size.x.toFixed(2),size.y.toFixed(2),size.z.toFixed(2),+sc.toFixed(3)];
    this.model=root;
    this.group.remove(this.fallback);
    this.group.add(root);
    this.mixer=new THREE.AnimationMixer(root);
    this.actions={};
    gltf.animations.forEach(cl=>{
      const a=this.mixer.clipAction(cl);
      a.setLoop(THREE.LoopRepeat,Infinity);
      a.play(); a.setEffectiveWeight(0);
      this.actions[cl.name]=a; this.actions[cl.name.toLowerCase()]=a;
    });
    this.bones={};
    const wanted=['Hips','Spine','Spine1','Spine2','Neck','Head','RightArm','RightForeArm','RightHand',
      'LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
    root.traverse(o=>{
      if(!o.isBone) return;
      const nm=(o.name||'').replace(/[^A-Za-z]/g,'');
      for(const w of wanted){ if(nm.endsWith(w)){ if(!this.bones[w]) this.bones[w]=o; } }
    });
    this.animMode=true;
    this._curClip='idle';
    if(this.actions.idle) this.actions.idle.setEffectiveWeight(1);
    this.ready=true;
  }

  _clipFor(mode){
    switch(mode){
      case 'swing': return 'hang_a';
      case 'air': return 'fall';
      case 'land': return 'land_a';
      case 'mantle': return 'getup';
      case 'crawl': return 'crawl';
      case 'run': return 'run';
      default: return 'idle';
    }
  }

  _animUpdate(dt, speed, mode){
    if(!this.ready||!this.mixer) return;
    const want=this._clipFor(mode);
    const k=1-Math.exp(-12*dt);
    for(const name in this.actions){
      if(name!==name.toLowerCase()) continue; // مرة واحدة لكل كليب
      const a=this.actions[name];
      const tgt=(name===want)?1:0;
      const w=a.getEffectiveWeight();
      if(Math.abs(tgt-w)>0.001) a.setEffectiveWeight(w+(tgt-w)*k);
    }
    // سرعة الجري تتغير مع السرعة الفعلية
    const run=this.actions.run;
    if(run) run.timeScale=THREE.MathUtils.clamp(speed/9,0.7,1.9);
    this.mixer.update(dt);
  }

  _addMask(){
    const head=this.bones&&this.bones.Head;
    if(!head) return;
    this.group.updateMatrixWorld(true);
    // خامة الماسك: أحمر + عينين بيضا كبيرتين (مرسومين على النصين عشان الاتجاه)
    const W=512,H=256,c=document.createElement('canvas'); c.width=W; c.height=H;
    const g2=c.getContext('2d');
    g2.fillStyle='#b81f28'; g2.fillRect(0,0,W,H);
    // خيوط العنكبوت على القناع
    g2.strokeStyle='rgba(20,6,8,0.55)'; g2.lineWidth=2.4;
    for(let i=0;i<=8;i++){ const x=i*W/8; g2.beginPath(); g2.moveTo(x,0); g2.lineTo(x,H); g2.stroke(); }
    for(let i=1;i<6;i++){ const y=i*H/6; g2.beginPath(); g2.moveTo(0,y); g2.lineTo(W,y); g2.stroke(); }
    const drawEyes=(cx)=>{
      [-1,1].forEach(side=>{
        g2.save();
        g2.translate(cx+side*44,134); g2.rotate(side*0.30);
        g2.fillStyle='#0a0d14';
        g2.beginPath(); g2.ellipse(0,0,52,36,0,0,Math.PI*2); g2.fill();
        g2.fillStyle='#ffffff';
        g2.beginPath(); g2.ellipse(0,0,44,28,0,0,Math.PI*2); g2.fill();
        g2.restore();
      });
    };
    drawEyes(W*0.25); drawEyes(W*0.75);
    const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:0.6,roughness:0.5,metalness:0.0});
    const geo=new THREE.SphereGeometry(0.125,20,16);
    const mask=new THREE.Mesh(geo,mat);
    const hp=head.getWorldPosition(new THREE.Vector3());
    const fwdW=new THREE.Vector3(0,0,1).applyQuaternion(this.model.getWorldQuaternion(new THREE.Quaternion()));
    const localPos=head.worldToLocal(hp.clone().add(new THREE.Vector3(0,0.098,0)).addScaledVector(fwdW,0.012));
    mask.position.copy(localPos);
    const ws=head.getWorldScale(new THREE.Vector3());
    const R=0.126; // نصف قطر الماسك بالمتر في عالم اللعبة
    mask.scale.set(R/0.125/ws.x, R*1.2/0.125/ws.y, R*1.03/0.125/ws.z);
    head.add(mask);
    this.maskMesh=mask;
    this._addEmblem();
  }

  _addEmblem(){
    const root=this.model; if(!root||this.emblem) return;
    const c=document.createElement('canvas'); c.width=c.height=256;
    const g=c.getContext('2d');
    g.fillStyle='#12060a'; g.strokeStyle='#12060a'; g.lineWidth=8; g.lineCap='round';
    g.beginPath(); g.ellipse(128,96,18,26,0,0,Math.PI*2); g.fill();
    g.beginPath(); g.ellipse(128,146,25,32,0,0,Math.PI*2); g.fill();
    g.beginPath(); g.ellipse(128,52,13,15,0,0,Math.PI*2); g.fill();
    const legs=[[-1,-1],[-1,-0.3],[-1,0.4],[-1,1.1]];
    legs.forEach(([sx,dy],i)=>{
      [1,-1].forEach(dir=>{
        g.beginPath(); g.moveTo(128+dir*16,92+dy*16);
        g.quadraticCurveTo(128+dir*64,72+dy*36+i*6,128+dir*92,52+dy*62+i*10);
        g.stroke();
      });
    });
    const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);
    plane.position.set(0,1.30,0.115);
    plane.scale.set(0.21,0.21,0.21);
    root.add(plane);
    this.emblem=plane;
  }

  setPose(name){ this.mode=name; }

  handWorld(out){
    const h=this.bones&&this.bones.RightHand;
    if(h) return h.getWorldPosition(out);
    return out.copy(this.group.position).add(V(0,1.4,0));
  }

  // الأوضاع اليدوية (فوق أنيميشن الموديل)
  _poseFor(mode, ex){
    const C=(x,a,b)=>Math.max(a,Math.min(b,x));
    const vy=(ex&&ex.vy)||0;
    const trail=C(vy/16,-1,1); // طالع = رجلين لورا، نازل = لقدام
    switch(mode){
      case 'swing': return {
        RightArm:[-2.55,0.12,-0.18], RightForeArm:[-0.22,0,0],
        LeftArm:[0.30,0,0.95], LeftForeArm:[-0.50,0,0],
        Spine:[0.12,0,0], Spine1:[0.06,0,0], Head:[-0.18,0,0],
        LeftUpLeg:[-0.30-0.35*trail,0,0.42], LeftLeg:[0.85+0.25*trail,0,0],
        RightUpLeg:[0.20+0.55*trail,0,-0.40], RightLeg:[0.70,0,0]
      };
      case 'air': {
        // غطسة: الجسم أفقي، الدراعين مفتوحين/ورا، الرجلين مفرودة ورا
        const d=(ex&&ex.dive)||0;
        return {
          RightArm:[-0.45-0.30*d,0,1.20], RightForeArm:[-0.45,0,0],
          LeftArm:[-0.45-0.30*d,0,-1.20], LeftForeArm:[-0.45,0,0],
          Spine:[-0.10,0,0], Head:[-0.40,0,0],
          LeftUpLeg:[-0.18,0,0.16], LeftLeg:[0.22,0,0],
          RightUpLeg:[-0.18,0,-0.16], RightLeg:[0.22,0,0]
        };
      }
      case 'land': return {
        // نزول على ركبة واحدة
        Spine:[0.50,0,0], Spine1:[0.22,0,0], Head:[-0.45,0,0],
        LeftUpLeg:[-1.15,0,0.16], LeftLeg:[1.45,0,0],
        RightUpLeg:[0.75,0,-0.14], RightLeg:[2.05,0,0],
        RightArm:[-1.05,0,0.55], RightForeArm:[-0.35,0,0],
        LeftArm:[0.35,0,-0.55], LeftForeArm:[-0.30,0,0]
      };
      case 'mantle': return {
        // طلوع من الحيطة بمجهود: الدراعين بتشد، الجسم مايل لقدام
        Spine:[0.55,0,0], Spine1:[0.30,0,0], Head:[-0.55,0,0],
        RightArm:[-2.30,0,0.35], RightForeArm:[-1.15,0,0],
        LeftArm:[-2.30,0,-0.35], LeftForeArm:[-1.15,0,0],
        LeftUpLeg:[-0.95,0,0.22], LeftLeg:[1.55,0,0],
        RightUpLeg:[-0.75,0,-0.22], RightLeg:[1.35,0,0]
      };
      case 'crawl': return {
        Spine:[0.35,0,0], Spine1:[0.25,0,0], Head:[-0.55,0,0],
        RightArm:[-2.1,0,0.5], RightForeArm:[-0.7,0,0],
        LeftArm:[-2.1,0,-0.5], LeftForeArm:[-0.7,0,0],
        LeftUpLeg:[-0.7,0,0.25], LeftLeg:[1.2,0,0],
        RightUpLeg:[-0.7,0,-0.25], RightLeg:[1.2,0,0]
      };
      default: return null;
    }
  }

  _applyMode(mode, dt, speed, instant, extra){
    if(!this.ready) return;
    // وزن الأنيميشن الأساسي
    const a=this.actions;
    const runW=Math.min(1,Math.max(0,(speed-2)/8));
    const idleW=1-runW;
    const ground=(mode==='idle'||mode==='run');
    const setW=(name,w)=>{ if(a[name]) a[name].setEffectiveWeight(w); };
    if(ground){
      setW('idle', idleW*(mode==='idle'?1:0.25));
      setW('walk', mode==='run'?Math.min(1,Math.max(0,1-runW*0.7)):idleW*0.5);
      setW('run', mode==='run'?runW:0);
    } else {
      setW('idle',0.15); setW('walk',0); setW('run',0);
    }
    // طبقة الأوضاع اليدوية
    const pose=this._poseFor(mode==='run'?'none':mode, extra);
    const k=instant?1:(1-Math.exp(-10*(dt||0.016)));
    this._off=this._off||{};
    const keys=['RightArm','RightForeArm','LeftArm','LeftForeArm','Spine','Spine1','Head','LeftUpLeg','LeftLeg','RightUpLeg','RightLeg'];
    for(const bone of keys){
      const b=this.bones[bone]; if(!b) continue;
      const target=pose&&pose[bone]?pose[bone]:[0,0,0];
      const cur=this._off[bone]||[0,0,0];
      for(let i=0;i<3;i++) cur[i]+= (target[i]-cur[i])*k;
      this._off[bone]=cur;
      if(!this.baseQ[bone]) this.baseQ[bone]=b.quaternion.clone();
    }
  }

  update(dt, speed, mode, extra){
    this._t+=dt;
    this.speedSmooth+=(speed-this.speedSmooth)*Math.min(1,dt*6);
    if(!this.ready){
      this.fallback.position.y=0.95+Math.sin(this._t*2)*0.02;
      return;
    }
    if(this.animMode){ this._animUpdate(dt, this.speedSmooth, mode); return; }
    this._applyMode(mode, dt, this.speedSmooth, false, extra);
    if(this.mixer) this.mixer.update(dt);
    // بعد الأنيميشن: ضع الإزاحات
    const off=this._off||{};
    for(const bone in off){
      const b=this.bones[bone]; if(!b) continue;
      const e=off[bone];
      if(Math.abs(e[0])+Math.abs(e[1])+Math.abs(e[2])<0.002) continue;
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0],e[1],e[2],'XYZ'));
      b.quaternion.multiply(q);
    }
  }
}
