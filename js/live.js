import * as THREE from './three.module.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// ===== حرامي =====
function makeThief(){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.24,0.85,4,8),
    new THREE.MeshStandardMaterial({color:0x24262e,roughness:.9}));
  body.position.y=0.9; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),
    new THREE.MeshStandardMaterial({color:0x1b1d22,roughness:.85}));
  head.position.y=1.52; g.add(head);
  const bag=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.46,0.3),
    new THREE.MeshStandardMaterial({color:0x9c2230,roughness:.7}));
  bag.position.set(0.26,0.95,0.18); g.add(bag);
  const legs=new THREE.Mesh(new THREE.CapsuleGeometry(0.1,0.55,3,6),
    new THREE.MeshStandardMaterial({color:0x14161b,roughness:.9}));
  legs.position.set(0,0.36,0); legs.scale.set(1.5,1,1); g.add(legs);
  // علامة حمراء فوق دماغه تبان من السطوح
  const mark=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.9,10,8,1,true),
    new THREE.MeshBasicMaterial({color:0xff5b5b,transparent:true,opacity:0.13,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  mark.position.y=5.2; g.add(mark);
  return g;
}

// ===== كنز على السطح =====
function makeToken(){
  const g=new THREE.Group();
  const core=new THREE.Mesh(new THREE.OctahedronGeometry(0.42,0),
    new THREE.MeshStandardMaterial({color:0x6cf6c8,emissive:0x2ad9a4,emissiveIntensity:1.5,roughness:.25,metalness:.3}));
  g.add(core);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(0.75,10,8),
    new THREE.MeshBasicMaterial({color:0x5cf2c0,transparent:true,opacity:0.13,depthWrite:false,blending:THREE.AdditiveBlending}));
  g.add(halo);
  g.userData={core,halo};
  return g;
}

export class LiveCity{
  constructor({scene,city,player,hero,audio,ui,story}){
    this.scene=scene; this.city=city; this.player=player; this.hero=hero; this.audio=audio;
    this.ui=ui||{}; this.story=story||null;
    this.crimes=0; this.tokens=0; this.tokenTotal=0;
    this.tokensList=[]; this.thief=null; this.crimeWait=8; this.thiefLife=0;
    this.enabled=false;
    this.spawnTokens(14);
    this.syncCounters();
  }

  syncCounters(){
    if(this.ui.crimeVal) this.ui.crimeVal.textContent=String(this.crimes);
    if(this.ui.tokenVal) this.ui.tokenVal.textContent=String(this.tokens);
    if(this.ui.tokenMax) this.ui.tokenMax.textContent=String(this.tokenTotal);
  }

  spawnTokens(n){
    this.tokensList.forEach(t=>this.scene.remove(t));
    this.tokensList=[]; this.tokens=0;
    const roofs=this.city.buildings.filter(b=>b.h>12&&b.h<70);
    const used=new Set();
    for(let i=0;i<n;i++){
      let b=roofs[(Math.random()*roofs.length)|0];
      let guard=0;
      while(b&&used.has(b)&&guard++<60){ b=roofs[(Math.random()*roofs.length)|0]; }
      if(!b) continue;
      used.add(b);
      const m=makeToken();
      m.position.set(b.x+(Math.random()-0.5)*b.w*0.5, b.h+1.1, b.z+(Math.random()-0.5)*b.d*0.5);
      this.scene.add(m); this.tokensList.push(m);
    }
    this.tokenTotal=this.tokensList.length;
    this.syncCounters();
  }

  spawnThief(){
    const p=this.player.pos;
    // نقطة في الشارع بعيدة ٥٥–١٢٠ م
    let best=null;
    for(let i=0;i<40;i++){
      const a=Math.random()*Math.PI*2, d=55+Math.random()*65;
      const x=p.x+Math.cos(a)*d, z=p.z+Math.sin(a)*d;
      const sup=this.player.supportAt(x,z,200);
      if(sup<=0.2){ best=V(x,0,z); break; }   // الشارع فاضي (مفيش مبنى)
      if(!best) best=V(x,0,z);
    }
    if(!best) return;
    const t=makeThief(); t.position.copy(best); this.scene.add(t);
    this.thief={obj:t,dir:Math.random()>0.5?1:-1,axis:Math.random()>0.5?'x':'z',t:0,turn:1.2+Math.random()*2};
    this.thiefLife=0;
    if(this.story) this.story.target=t.position.clone();
    if(this.ui.live) this.ui.live.classList.remove('hidden');
  }

  catchThief(){
    if(!this.thief) return;
    this.scene.remove(this.thief.obj);
    this.thief=null;
    this.crimes++;
    if(this.story) this.story.target=null;
    this.crimeWait=12+Math.random()*10;
    this.syncCounters();
    if(this.ui.live) this.ui.live.classList.add('hidden');
    if(this.audio&&this.audio.missionChime) this.audio.missionChime();
    if(this.ui.toast) this.toast('تمسّك! 🕸  الجرايم: '+this.crimes);
  }

  toast(txt){
    const el=this.ui.toast; if(!el) return;
    el.textContent=txt;
    el.classList.remove('hidden');
    clearTimeout(this._toastT);
    this._toastT=setTimeout(()=>el.classList.add('hidden'),2200);
  }

  update(dt){
    const p=this.player.pos;
    // الكنوز
    for(let i=this.tokensList.length-1;i>=0;i--){
      const m=this.tokensList[i];
      m.rotation.y+=dt*1.7;
      m.position.y+=Math.sin(performance.now()*0.002+i)*dt*0.35;
      const d=m.position.distanceTo(p);
      if(d<3.0){
        this.scene.remove(m); this.tokensList.splice(i,1);
        this.tokens++; this.syncCounters();
        if(this.audio&&this.audio.pickup) this.audio.pickup(); else if(this.audio&&this.audio.missionChime) this.audio.missionChime();
        if(this.tokensList.length===0){
          this.toast('جمعت كل الكنوز! 🕸  هتظهر تاني');
          setTimeout(()=>this.spawnTokens(14),1200);
        }
      }
    }
    // الجرايم
    if(this.thief){
      const t=this.thief, o=t.obj;
      this.thiefLife+=dt;
      t.t+=dt; t.turn-=dt;
      if(t.turn<=0){ t.turn=1.4+Math.random()*2.2; if(Math.random()<0.5) t.axis=(t.axis==='x'?'z':'x'); t.dir=Math.random()>0.5?1:-1; }
      // اهرب بعيد عن اللاعب
      const dx=o.position.x-p.x, dz=o.position.z-p.z;
      const awayX=Math.abs(dx)>Math.abs(dz)?'x':'z';
      if(t.t>1.5) t.axis=awayX;
      const sgn=(t.axis==='x'?dx:dz)>=0?1:-1;
      const sp=4.6;
      const nx=o.position.x+(t.axis==='x'?sgn*sp*dt:0);
      const nz=o.position.z+(t.axis==='z'?sgn*sp*dt:0);
      // لو دخل مبنى، غيّر اتجاه
      const blocked=this.player.supportAt(nx,nz,200)>0.2;
      if(blocked){ t.axis=(t.axis==='x'?'z':'x'); }
      else { o.position.x=nx; o.position.z=nz; }
      o.position.y=0;
      o.rotation.y=Math.atan2(sgn*(t.axis==='x'?1:0),sgn*(t.axis==='z'?1:0));
      o.position.y=Math.abs(Math.sin(t.t*9))*0.12;
      const d=o.position.distanceTo(p);
      if(this.ui.liveDist) this.ui.liveDist.textContent=Math.round(d)+' م';
      if(this.story) this.story.target.copy(o.position);
      if(d<3.2){ this.catchThief(); }
      else if(this.thiefLife>45){ this.scene.remove(o); this.thief=null; if(this.story) this.story.target=null; this.crimeWait=6; if(this.ui.live) this.ui.live.classList.add('hidden'); }
    } else {
      this.crimeWait-=dt;
      if(this.crimeWait<=0 && this.enabled) this.spawnThief();
    }
  }
}
