import * as THREE from './three.module.js';

// ===== خامات البدلة =====
function webTexture(baseColor, lineColor){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const g=c.getContext('2d');
  g.fillStyle=baseColor; g.fillRect(0,0,512,512);
  // تدرّج خفيف
  const grd=g.createRadialGradient(256,180,40,256,256,380);
  grd.addColorStop(0,'rgba(255,255,255,.10)'); grd.addColorStop(1,'rgba(0,0,0,.28)');
  g.fillStyle=grd; g.fillRect(0,0,512,512);
  g.strokeStyle=lineColor; g.lineWidth=2.2; g.globalAlpha=.85;
  // شبكة عنكبوت: خطوط قطرية + أقواس
  for(let i=-8;i<=8;i++){
    g.beginPath(); g.moveTo(256+i*70,0); g.lineTo(256+i*70+180,512); g.stroke();
    g.beginPath(); g.moveTo(256+i*70,0); g.lineTo(256+i*70-180,512); g.stroke();
  }
  for(let r=1;r<=6;r++){
    const y=90+r*66;
    g.beginPath();
    g.moveTo(0,y);
    for(let x=0;x<=512;x+=32) g.lineTo(x, y+Math.sin(x/512*Math.PI*2)*16);
    g.stroke();
  }
  g.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
function plainTexture(hex){
  const c=document.createElement('canvas'); c.width=c.height=64;
  const g=c.getContext('2d'); g.fillStyle=hex; g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

const RED='#c92f36', NAVY='#1b2447', DARK='#0d1020', MINT='#5cf2c0';

function mat(map, rough=0.55, metal=0.06){
  return new THREE.MeshStandardMaterial({map, color:0xffffff, roughness:rough, metalness:metal});
}

function part(geo, material, parent, x=0,y=0,z=0){
  const m=new THREE.Mesh(geo, material);
  m.position.set(x,y,z); m.castShadow=false; m.receiveShadow=false;
  parent.add(m); return m;
}

export class Hero{
  constructor(){
    this.group=new THREE.Group();
    this.root=new THREE.Group(); this.root.rotation.y=Math.PI; this.group.add(this.root);
    const suitMap=webTexture(RED,'rgba(10,14,32,.75)');
    const suitMat=mat(suitMap,0.5,0.05);
    const navyMat=mat(plainTexture(NAVY),0.62,0.04);
    const darkMat=mat(plainTexture(DARK),0.7,0.1);
    this.mats={suitMat,navyMat,darkMat};

    const B=(name,parent,x,y,z)=>{const o=new THREE.Group(); o.name=name; o.position.set(x,y,z); parent.add(o); return o;};
    // هيكل: الجذر عند القدمين
    this.hips=B('hips',this.root,0,0.94,0);
    this.spine=B('spine',this.hips,0,0.10,0);
    this.chest=B('chest',this.spine,0,0.20,0);
    this.neck=B('neck',this.chest,0,0.20,0);
    this.head=B('head',this.neck,0,0.10,0);

    // الجسم: صدر رفيع لفوق، وسط أرفع
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.135,0.11,6,12), suitMat);
    torso.scale.set(1.02,1.0,0.62); torso.position.y=0.03; this.chest.add(torso);
    const waist=new THREE.Mesh(new THREE.CapsuleGeometry(0.112,0.09,6,10), suitMat);
    waist.scale.set(1.0,1,0.66); waist.position.y=-0.02; this.spine.add(waist);
    // حزام
    const belt=new THREE.Mesh(new THREE.CylinderGeometry(0.148,0.148,0.05,14), darkMat);
    belt.scale.set(1.1,1,0.74); belt.position.y=-0.02; this.spine.add(belt);

    // شعار على الصدر
    const emb=new THREE.Mesh(new THREE.CircleGeometry(0.055,16), new THREE.MeshStandardMaterial({color:MINT,emissive:0x2fbf96,emissiveIntensity:.7,roughness:.4}));
    emb.position.set(0,0.075,-0.098); emb.rotation.y=Math.PI; this.chest.add(emb);

    // الرقبة و الراس
    part(new THREE.CylinderGeometry(0.047,0.058,0.13,10), navyMat, this.neck, 0,0.03,0);
    const headGeo=new THREE.SphereGeometry(0.092,20,16);
    const head=new THREE.Mesh(headGeo, suitMat); head.scale.set(1,1.05,1.02); head.position.y=0.145; this.head.add(head);
    // عيون الماسك: بيضا كبيرة
    const eyeMat=new THREE.MeshStandardMaterial({color:0xf6ffff,emissive:0xbfe9ff,emissiveIntensity:.55,roughness:.25});
    const rimMat=new THREE.MeshStandardMaterial({color:0x07090f,roughness:.5});
    [-1,1].forEach(s=>{
      const rim=new THREE.Mesh(new THREE.CircleGeometry(0.046,18), rimMat);
      rim.scale.set(1,1.32,1); rim.position.set(s*0.045,0.10,-0.096); rim.rotation.y=Math.PI; rim.rotation.z=s*0.34;
      this.head.add(rim);
      const eye=new THREE.Mesh(new THREE.CircleGeometry(0.037,18), eyeMat);
      eye.scale.set(1,1.34,1); eye.position.set(s*0.045,0.10,-0.101); eye.rotation.y=Math.PI; eye.rotation.z=s*0.34;
      this.head.add(eye);
    });

    // الأيدي و الأرجل
    const armGeoL=new THREE.CapsuleGeometry(0.045,0.20,5,10);
    const foreGeoL=new THREE.CapsuleGeometry(0.040,0.18,5,10);
    this.arms={};
    [-1,1].forEach(s=>{
      const key=s<0?'L':'R';
      const sh=B('shoulder'+key,this.chest,s*0.195,0.115,0);
      const up=new THREE.Mesh(armGeoL, navyMat); up.position.y=-0.12; sh.add(up);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.056,12,10), suitMat); cap.position.y=0.0; sh.add(cap);
      const el=B('elbow'+key,sh,0,-0.24,0);
      const fore=new THREE.Mesh(foreGeoL, suitMat); fore.position.y=-0.11; el.add(fore);
      const hand=B('hand'+key,el,0,-0.235,0);
      const palm=new THREE.Mesh(new THREE.SphereGeometry(0.05,10,8), suitMat); palm.scale.set(1,1.15,0.72); hand.add(palm);
      this.arms[key]={sh,el,hand};
    });

    const thighGeo=new THREE.CapsuleGeometry(0.066,0.24,5,10);
    const shinGeo=new THREE.CapsuleGeometry(0.054,0.22,5,10);
    this.legs={};
    [-1,1].forEach(s=>{
      const key=s<0?'L':'R';
      const hip=B('hip'+key,this.hips,s*0.082,-0.03,0);
      const th=new THREE.Mesh(thighGeo, navyMat); th.position.y=-0.15; hip.add(th);
      const kn=B('knee'+key,hip,0,-0.30,0);
      const sh2=new THREE.Mesh(shinGeo, suitMat); sh2.position.y=-0.14; kn.add(sh2);
      const an=B('ankle'+key,kn,0,-0.28,0);
      const foot=new THREE.Mesh(new THREE.BoxGeometry(0.095,0.06,0.21), suitMat); foot.position.set(0,-0.03,-0.045); an.add(foot);
      this.legs[key]={hip,kn,an};
    });

    this.bones={hips:this.hips,spine:this.spine,chest:this.chest,neck:this.neck,head:this.head,
      shL:this.arms.L.sh,shR:this.arms.R.sh,elL:this.arms.L.el,elR:this.arms.R.el,haL:this.arms.L.hand,haR:this.arms.R.hand,
      hiL:this.legs.L.hip,hiR:this.legs.R.hip,knL:this.legs.L.kn,knR:this.legs.R.kn,anL:this.legs.L.an,anR:this.legs.R.an};
    this._t={}; for(const k in this.bones) this._t[k]=new THREE.Euler(0,0,0);
    this.phase=0; this.poseName='idle';
    this.group.scale.setScalar(1);
  }

  setPose(name){ this.poseName=name; }

  handWorld(out){
    this.arms.R.hand.getWorldPosition(out);
    return out;
  }

  // الأنيميشن كله بالكود: كل عظمة بتلف ناحية زاوية هدف
  update(dt, speed, mode){
    const b=this.bones, T=this._t;
    const set=(k,x,y,z)=>{ const e=T[k]; e.x=x; e.y=y; e.z=z; };
    const t=this.phase;
    for(const k in T) set(k,0,0,0);

    if(mode==='swing'){
      set('hips',0.10,0,0); set('spine',0.16,0,0); set('chest',0.10,0,0);
      set('shR',-2.5,0.10,-0.18); set('elR',-0.30,0,0);
      set('shL',0.55,0,0.45); set('elL',-0.55,0,0);
      set('hiL',-0.30,0,0.03); set('knL',0.62,0,0);
      set('hiR',-0.05,0,-0.03); set('knR',0.30,0,0);
      set('head',-0.12,0,0);
    } else if(mode==='air'){
      const f=Math.sin(t*3)*0.10;
      set('hips',0.05,0,0); set('spine',-0.06,0,0); set('chest',-0.05,0,0);
      set('shR',-1.15,0,0.75); set('elR',-0.55,0,0);
      set('shL',-1.15,0,-0.75); set('elL',-0.55,0,0);
      set('hiL',-0.42+f,0,0.10); set('knL',0.75,0,0);
      set('hiR',-0.18-f,0,-0.10); set('knR',0.45,0,0);
      set('head',-0.05,0,0);
    } else if(mode==='land'){
      set('hips',0.55,0,0); set('spine',0.22,0,0); set('chest',0.10,0,0);
      set('shR',-0.55,0,0.35); set('elR',-0.9,0,0);
      set('shL',-0.55,0,-0.35); set('elL',-0.9,0,0);
      set('hiL',-1.35,0,0.12); set('knL',2.0,0,0);
      set('hiR',-1.35,0,-0.12); set('knR',2.0,0,0);
      set('head',-0.35,0,0);
    } else if(mode==='crawl'){
      const c=Math.sin(t*7);
      set('hips',-0.2,0,0); set('spine',-0.05,0,0);
      set('shR',-1.7+c*0.45,0,0.55); set('elR',-0.7,0,0);
      set('shL',-1.7-c*0.45,0,-0.55); set('elL',-0.7,0,0);
      set('hiL',-0.55-c*0.35,0,0.28); set('knL',1.15,0,0);
      set('hiR',-0.55+c*0.35,0,-0.28); set('knR',1.15,0,0);
      set('head',-0.55,0,0);
    } else if(mode==='run'){
      const cyc=t*Math.min(13,6+speed*0.55);
      const s=Math.sin(cyc), c2=Math.cos(cyc);
      set('hips',0.16,0,0); set('spine',0.14,0,0); set('chest',0.06,0,0);
      set('hiL',-0.85*s-0.10,0,0.03); set('knL',Math.max(0.15,1.15*(0.5-0.5*c2))+0.25,0,0);
      set('hiR',0.85*s-0.10,0,-0.03); set('knR',Math.max(0.15,1.15*(0.5+0.5*c2))+0.25,0,0);
      set('shL',0.95*s-0.15,0,0.18); set('elL',-1.15,0,0);
      set('shR',-0.95*s-0.15,0,-0.18); set('elR',-1.15,0,0);
      set('head',-0.06,0,0);
    } else { // idle
      const br=Math.sin(t*1.6)*0.02;
      set('spine',0.04+br,0,0); set('chest',0.02,0,0);
      set('shL',-0.10,0,0.24); set('elL',-0.38,0,0);
      set('shR',-0.10,0,-0.24); set('elR',-0.38,0,0);
      set('hiL',-0.06,0,0.04); set('knL',0.14,0,0);
      set('hiR',-0.06,0,-0.04); set('knR',0.14,0,0);
    }

    const k=1-Math.exp(-14*dt);
    for(const name in T){
      const bone=b[name], target=T[name];
      bone.rotation.x+=(target.x-bone.rotation.x)*k;
      bone.rotation.y+=(target.y-bone.rotation.y)*k;
      bone.rotation.z+=(target.z-bone.rotation.z)*k;
    }
    this.phase+=dt;
  }
}
