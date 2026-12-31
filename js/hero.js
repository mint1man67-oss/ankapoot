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
    loader.load('models/soldier.glb',
      (gltf)=>{ try{ this._setup(gltf); }catch(e){ console.warn('hero setup',e); } },
      undefined,
      (err)=>{ console.warn('hero load failed', err); });
  }

  _setup(gltf){
    const root=gltf.scene;
    const suit=new THREE.MeshStandardMaterial({map:suitTexture(),roughness:0.58,metalness:0.06,color:0xffffff});
    const navy=new THREE.MeshStandardMaterial({color:0x1b2447,roughness:0.62,metalness:0.05});
    const visor=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xbfe9ff,emissiveIntensity:0.75,roughness:0.25,metalness:0.1});
    root.traverse(o=>{
      if(o.isMesh||o.isSkinnedMesh){
        o.castShadow=false; o.receiveShadow=false;
        const n=(o.name||'').toLowerCase();
        if(n.includes('visor')){ o.material=visor; }
        else { o.material=suit; }
        o.frustumCulled=false;
      }
    });
    // لمعة على الأطراف السفلية: نلون جزء من الجسم بالكحلي عبر طبقة إضافية مش ممكن، فنسيبها حمرا
    // ضبط المقاس: الطول ١.٧٨ و القدمين على الأرض
    const box=new THREE.Box3().setFromObject(root);
    const size=new THREE.Vector3(); box.getSize(size);
    window.__heroSize=[size.x.toFixed(2),size.y.toFixed(2),size.z.toFixed(2)];
    root.scale.setScalar(1.0);
    root.rotation.y=Math.PI;
    this.model=root;
    this.group.remove(this.fallback);
    this.group.add(root);

    this.mixer=new THREE.AnimationMixer(root);
    this.actions={};
    gltf.animations.forEach(clip=>{
      const a=this.mixer.clipAction(clip);
      a.setEffectiveWeight(0); a.play();
      this.actions[clip.name]=a;
    });
    if(this.actions.Idle) this.actions.Idle.setEffectiveWeight(1);

    this.bones={};
    root.traverse(o=>{ if(o.isBone) this.bones[(o.name||'').replace('mixamorig:','')]=o; });
    this.baseQ={};
    for(const k in this.bones) this.baseQ[k]=this.bones[k].quaternion.clone();

    this.ready=true;
    this._applyMode('idle',0,0,true);
  }

  setPose(name){ this.mode=name; }

  handWorld(out){
    const h=this.bones&&this.bones.RightHand;
    if(h) return h.getWorldPosition(out);
    return out.copy(this.group.position).add(V(0,1.4,0));
  }

  // الأوضاع اليدوية (فوق أنيميشن الموديل)
  _poseFor(mode){
    switch(mode){
      case 'swing': return {
        RightArm:[-2.35,0.15,-0.25], RightForeArm:[-0.25,0,0],
        LeftArm:[0.45,0,0.55], LeftForeArm:[-0.5,0,0],
        Spine:[0.12,0,0], Spine1:[0.10,0,0], Head:[-0.18,0,0],
        LeftUpLeg:[-0.35,0,0.06], LeftLeg:[0.75,0,0],
        RightUpLeg:[-0.10,0,-0.06], RightLeg:[0.35,0,0]
      };
      case 'air': return {
        RightArm:[-1.15,0,0.85], RightForeArm:[-0.6,0,0],
        LeftArm:[-1.15,0,-0.85], LeftForeArm:[-0.6,0,0],
        Spine:[-0.10,0,0], Head:[-0.10,0,0],
        LeftUpLeg:[-0.45,0,0.12], LeftLeg:[0.8,0,0],
        RightUpLeg:[-0.15,0,-0.12], RightLeg:[0.45,0,0]
      };
      case 'land': return {
        Spine:[0.45,0,0], Spine1:[0.20,0,0], Head:[-0.35,0,0],
        LeftUpLeg:[-1.3,0,0.1], LeftLeg:[1.9,0,0],
        RightUpLeg:[-1.3,0,-0.1], RightLeg:[1.9,0,0],
        RightArm:[-0.5,0,0.4], LeftArm:[-0.5,0,-0.4]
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

  _applyMode(mode, dt, speed, instant){
    if(!this.ready) return;
    // وزن الأنيميشن الأساسي
    const a=this.actions;
    const runW=Math.min(1,Math.max(0,(speed-2)/8));
    const idleW=1-runW;
    const ground=(mode==='idle'||mode==='run');
    const setW=(name,w)=>{ if(a[name]) a[name].setEffectiveWeight(w); };
    if(ground){
      setW('Idle', idleW*(mode==='idle'?1:0.25));
      setW('Walk', mode==='run'?Math.min(1,Math.max(0,1-runW*0.7)):idleW*0.5);
      setW('Run', mode==='run'?runW:0);
    } else {
      setW('Idle',0.15); setW('Walk',0); setW('Run',0);
    }
    // طبقة الأوضاع اليدوية
    const pose=this._poseFor(mode==='run'?'none':mode);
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

  update(dt, speed, mode){
    this._t+=dt;
    this.speedSmooth+=(speed-this.speedSmooth)*Math.min(1,dt*6);
    if(!this.ready){
      this.fallback.position.y=0.95+Math.sin(this._t*2)*0.02;
      return;
    }
    this._applyMode(mode, dt, this.speedSmooth, false);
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
