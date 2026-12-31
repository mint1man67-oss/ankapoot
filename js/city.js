import * as THREE from './three.module.js';
import { mergeGeometries } from './addons/utils/BufferGeometryUtils.js';

const CELL=58, ROAD=15, BLOCK=CELL-ROAD;
const FACADES=['#c9b79a','#8e8a84','#b0705a','#7f8b93','#c4a882','#6f6259','#a89e92','#8a6f5c','#9d8f7e','#5f6b73'];
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];

function facadeTexture(base){
  const S=256, c=document.createElement('canvas'); c.width=c.height=S;
  const g=c.getContext('2d');
  g.fillStyle=base; g.fillRect(0,0,S,S);
  // خشونة الحيط
  for(let i=0;i<2600;i++){
    g.fillStyle=`rgba(0,0,0,${Math.random()*0.05})`;
    g.fillRect(Math.random()*S,Math.random()*S,3,3);
  }
  // رقعة الأسطح (أسمنت غامق) في الركن — الأسطح بتاخد UV ثابت هنا
  g.fillStyle='#26262a'; g.fillRect(0,0,10,10);
  const cell=S/4, pad=cell*0.22;
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    const wx=x*cell+pad, wy=y*cell+pad, ww=cell-pad*2, wh=cell*0.52;
    g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(wx-2,wy-2,ww+4,wh+4);
    const lit=Math.random();
    if(lit>0.55){
      const warm=Math.random()>0.25;
      g.fillStyle=warm?`rgba(255,214,150,${0.55+Math.random()*0.4})`:`rgba(190,220,255,${0.4+Math.random()*0.35})`;
    } else g.fillStyle='rgba(16,22,32,.95)';
    g.fillRect(wx,wy,ww,wh);
    // شبكة الشباك
    g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=1.4;
    g.beginPath(); g.moveTo(wx+ww/2,wy); g.lineTo(wx+ww/2,wy+wh); g.stroke();
    // سلكة
    if(Math.random()>0.7){ g.fillStyle='rgba(20,20,25,.5)'; g.fillRect(wx-1,wy-3,ww+2,3); }
  }
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=1;
  return t;
}

function cementTexture(){
  const S=256, cv=document.createElement('canvas'); cv.width=cv.height=S;
  const g=cv.getContext('2d');
  g.fillStyle='#41444a'; g.fillRect(0,0,S,S);
  for(let i=0;i<5000;i++){
    const v=Math.random();
    g.fillStyle=v>0.5?`rgba(255,255,255,${Math.random()*0.06})`:`rgba(0,0,0,${Math.random()*0.12})`;
    g.fillRect(Math.random()*S,Math.random()*S,2+Math.random()*3,2+Math.random()*3);
  }
  // بقع و شقوق
  for(let i=0;i<14;i++){
    g.fillStyle=`rgba(20,20,24,${0.10+Math.random()*0.18})`;
    g.beginPath(); g.ellipse(Math.random()*S,Math.random()*S,8+Math.random()*26,6+Math.random()*20,Math.random()*3,0,Math.PI*2); g.fill();
  }
  g.strokeStyle='rgba(15,15,18,0.35)'; g.lineWidth=1.6;
  for(let i=0;i<6;i++){
    g.beginPath(); let x=Math.random()*S,y=Math.random()*S; g.moveTo(x,y);
    for(let k=0;k<4;k++){ x+=(Math.random()-0.5)*40; y+=(Math.random()-0.5)*40; g.lineTo(x,y); }
    g.stroke();
  }
  // فواصل الصبة
  g.strokeStyle='rgba(25,26,30,0.55)'; g.lineWidth=2;
  g.strokeRect(0,0,S,S);
  const t2=new THREE.CanvasTexture(cv);
  t2.wrapS=t2.wrapT=THREE.RepeatWrapping; t2.colorSpace=THREE.SRGBColorSpace; t2.anisotropy=1;
  return t2;
}

function signTexture(text, color, bg){
  const W=512,H=160,c=document.createElement('canvas'); c.width=W; c.height=H;
  const g=c.getContext('2d');
  g.fillStyle=bg; g.fillRect(0,0,W,H);
  g.strokeStyle=color; g.lineWidth=8; g.strokeRect(6,6,W-12,H-12);
  g.font='bold 92px Tahoma, Arial'; g.textAlign='center'; g.textBaseline='middle';
  g.shadowColor=color; g.shadowBlur=28;
  g.fillStyle=color; g.fillText(text,W/2,H/2+6);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

function signAtlas(){
  const CW=256, CH=128, COLS=4, ROWS=4;
  const c=document.createElement('canvas'); c.width=CW*COLS; c.height=CH*ROWS;
  const g=c.getContext('2d');
  const cells=[];
  for(let i=0;i<COLS*ROWS;i++){
    const [txt,col,bg]=SIGNS[i%SIGNS.length];
    const cx=(i%COLS)*CW, cy=Math.floor(i/COLS)*CH;
    g.fillStyle=bg; g.fillRect(cx,cy,CW,CH);
    g.strokeStyle=col; g.lineWidth=4; g.strokeRect(cx+3,cy+3,CW-6,CH-6);
    g.font='bold 44px Tahoma, Arial'; g.textAlign='center'; g.textBaseline='middle';
    g.shadowColor=col; g.shadowBlur=18; g.fillStyle=col;
    g.fillText(txt, cx+CW/2, cy+CH/2+2);
    cells.push({u0:(cx+5)/c.width, u1:(cx+CW-5)/c.width, v0:1-(cy+CH-5)/c.height, v1:1-(cy+5)/c.height});
  }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  return {tex:t, cells};
}

function latticeTexture(){
  const S=256,c=document.createElement('canvas'); c.width=c.height=S;
  const g=c.getContext('2d');
  g.clearRect(0,0,S,S);
  g.strokeStyle='#e9e3d6'; g.lineWidth=7;
  for(let i=-S;i<S*2;i+=22){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+S,S); g.stroke(); g.beginPath(); g.moveTo(i,S); g.lineTo(i+S,0); g.stroke(); }
  g.strokeStyle='#cfc7b6'; g.lineWidth=10;
  for(let y=0;y<=S;y+=64){ g.beginPath(); g.moveTo(0,y); g.lineTo(S,y); g.stroke(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(3,10); t.colorSpace=THREE.SRGBColorSpace; return t;
}

const SIGNS=[
  ['كشري التحرير','#ff5a3c','rgba(30,4,0,.86)'],
  ['كافيه النيل','#5cf2c0','rgba(0,20,16,.86)'],
  ['صيدلية العزبي','#8fffa8','rgba(0,22,8,.86)'],
  ['موبايلات الشروق','#ffd166','rgba(26,16,0,.86)'],
  ['شقة للإيجار','#ff8fd8','rgba(24,0,18,.86)'],
  ['فول و طعمية','#ffb347','rgba(28,14,0,.86)'],
  ['فرن الجبل','#ff6b6b','rgba(26,0,0,.86)'],
  ['ورشة نجارة','#9ad0ff','rgba(0,12,26,.86)'],
  ['سوبر ماركت الأمانة','#ffe066','rgba(24,20,0,.86)'],
  ['بوفيه الشارع','#ff9f45','rgba(28,12,0,.86)'],
  ['مخبز أبو شامة','#ffd9a0','rgba(28,18,0,.86)'],
  ['حلاق السيدة','#9be7ff','rgba(0,16,24,.86)'],
  ['مطعم البرنس','#ff7a45','rgba(30,8,0,.86)'],
  ['قطع غيار سيارات','#c7ff6b','rgba(14,24,0,.86)'],
  ['عيادة د. سمير','#b9c8ff','rgba(0,8,28,.86)'],
  ['دهب الحسين','#ffe9a8','rgba(30,22,0,.86)'],
];

function glowSpriteTex(){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d'); const gr=g.createRadialGradient(64,64,4,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.5,'rgba(255,255,255,0.25)'); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr; g.beginPath(); g.arc(64,64,64,0,7); g.fill();
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

export function buildCity(scene, opts={}){
  const R=opts.radius||6;
  const DETAIL=opts.detail!==false;
  const PEDS=opts.peds!==false;
  const NCARS=opts.cars===undefined?44:opts.cars;
  const NSIGNS=opts.signs===undefined?88:opts.signs;
  const DISTANT=opts.distant!==false;
  const FOGON=opts.fog!==false; // عدد البلوكات في كل اتجاه
  let civicMesh=null, cableLines=null;
  const buildings=[]; const extras=[];      // {x,z,w,d,h,top}
  const group=new THREE.Group(); scene.add(group);

  // ===== الأرض =====
  const gc=document.createElement('canvas'); gc.width=gc.height=512;
  const gg=gc.getContext('2d');
  gg.fillStyle='#15171c'; gg.fillRect(0,0,512,512);
  for(let i=0;i<9000;i++){ gg.fillStyle=`rgba(255,255,255,${Math.random()*0.03})`; gg.fillRect(Math.random()*512,Math.random()*512,2,2); }
  const gt=new THREE.CanvasTexture(gc); gt.wrapS=gt.wrapT=THREE.RepeatWrapping; gt.repeat.set(60,60); gt.colorSpace=THREE.SRGBColorSpace;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(CELL*2*(R+3),CELL*2*(R+3)), new THREE.MeshStandardMaterial({map:gt,roughness:0.95,color:0xcfd6dc}));
  ground.rotation.x=-Math.PI/2; ground.position.y=0; group.add(ground);

  // ===== تقسيم البلوكات =====
  for(let bx=-R;bx<=R;bx++)for(let bz=-R;bz<=R;bz++){
    const cx=bx*CELL, cz=bz*CELL;
    const inner=BLOCK/2;
    // عدد المباني في البلوك
    const n=(Math.abs(bx)<2&&Math.abs(bz)<2)?2:(Math.random()<0.45?1:2);
    for(let k=0;k<n;k++){
      const w=rand(11,Math.min(22,inner*1.5)), d=rand(11,Math.min(22,inner*1.5));
      const ox=rand(-inner+w/2+1,inner-w/2-1), oz=rand(-inner+d/2+1,inner-d/2-1);
      // ارتفاعات متنوعة: برج عالي في النص، متوسط في الوسط، بيوت قصيرة على الأطراف
      const dist=Math.max(Math.abs(bx),Math.abs(bz));
      let floors;
      if(dist<=2) floors=Math.round(rand(12,26));
      else if(dist<=4) floors=Math.round(rand(7,16));
      else floors=Math.round(rand(3,10));
      if(Math.random()<0.08) floors+=Math.round(rand(10,18));
      const h=floors*3+rand(0.5,1.5);
      const b={x:cx+ox,z:cz+oz,w,d,h,top:h,c:pick(FACADES),floors};
      buildings.push(b);
      // تنويع الأسطح: دور زيادة أصغر (setback) أو برج/سباير
      if(Math.random()<0.4){
        extras.push({x:b.x+rand(-1.5,1.5),z:b.z+rand(-1.5,1.5),w:w*rand(0.5,0.72),d:d*rand(0.5,0.72),y0:h,h:rand(3,9),c:b.c});
      }
      if(Math.random()<0.14){
        extras.push({x:b.x+rand(-2,2),z:b.z+rand(-2,2),w:rand(1.6,2.6),d:rand(1.6,2.6),y0:h+(Math.random()<0.5?0:rand(0,6)),h:rand(6,16),c:b.c});
      }
    }
  }

  // ===== دمج المباني في mesh واحد لكل لون واجهة =====
  const byColor={};
  for(const b of buildings){
    const geo=new THREE.BoxGeometry(b.w,b.h,b.d);
    const uv=geo.attributes.uv;
    // مقياس النوافذ: كل 3.1م شباك
    const sx=Math.max(1,Math.round(b.w/3.1)), sy=Math.max(1,Math.round(b.h/3.0));
    for(let i=0;i<uv.count;i++){ uv.setXY(i, uv.getX(i)*sx/2, uv.getY(i)*sy/2); }
    // أوجه السطح و القاع: رقعة الأسمنت
    for(let i=8;i<16;i++) uv.setXY(i, 0.006, 0.006);
    geo.translate(b.x, b.h/2, b.z);
    (byColor[b.c]=byColor[b.c]||[]).push(geo);
  }
  for(const e of extras){
    const geo=new THREE.BoxGeometry(e.w,e.h,e.d);
    const uv=geo.attributes.uv;
    const sx=Math.max(1,Math.round(e.w/3.1)), sy=Math.max(1,Math.round(e.h/3.0));
    for(let i=0;i<uv.count;i++){ uv.setXY(i, uv.getX(i)*sx/2, uv.getY(i)*sy/2); }
    for(let i=8;i<16;i++) uv.setXY(i, 0.006, 0.006);
    geo.translate(e.x, e.y0+e.h/2, e.z);
    (byColor[e.c]=byColor[e.c]||[]).push(geo);
  }
  for(const col in byColor){
    const merged=mergeGeometries(byColor[col],false);
    const tex=facadeTexture(col);
    const mat=new THREE.MeshStandardMaterial({
      map:tex, emissiveMap:tex, emissive:0xffffff, emissiveIntensity:0.36,
      roughness:0.92, metalness:0.02, vertexColors:false
    });
    const m=new THREE.Mesh(merged,mat); m.frustumCulled=true; group.add(m);
  }

  // ===== أرضية الأسطح: أسمنت رمادي غامق (mesh واحد لكل المدينة) =====
  const roofGeos=[];
  const addRoof=(x,z,w,d,y)=>{
    const g=new THREE.PlaneGeometry(w,d);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i, uv.getX(i)*w/4, uv.getY(i)*d/4);
    g.rotateX(-Math.PI/2); g.translate(x,y+0.03,z);
    roofGeos.push(g);
  };
  for(const b of buildings) addRoof(b.x,b.z,b.w,b.d,b.h);
  for(const e of extras) addRoof(e.x,e.z,e.w,e.d,e.y0+e.h);
  if(roofGeos.length){
    const rm=new THREE.Mesh(mergeGeometries(roofGeos,false),
      new THREE.MeshStandardMaterial({map:cementTexture(),roughness:0.96,metalness:0.0}));
    rm.frustumCulled=true; group.add(rm);
  }

  // ===== الأسطح: خزانات, تكييفات, أطباق دش, حواجز =====
  // خزان مياه: أسطوانة بأضلاع + غطا، قاعدة على السطح (مش طاير)
  const tankGeo=mergeGeometries([
    new THREE.CylinderGeometry(0.5,0.5,0.92,10).translate(0,0.46,0),
    // أضلاع الخزان (٣ حلقات بارزة) — عشان يبان خزان مش أسطوانة سادة
    new THREE.CylinderGeometry(0.545,0.545,0.055,10,1,true).translate(0,0.18,0),
    new THREE.CylinderGeometry(0.55,0.55,0.055,10,1,true).translate(0,0.46,0),
    new THREE.CylinderGeometry(0.545,0.545,0.055,10,1,true).translate(0,0.74,0),
    new THREE.CylinderGeometry(0.56,0.56,0.07,10).translate(0,0.94,0),
    new THREE.CylinderGeometry(0.2,0.2,0.11,6).translate(0,1.02,0)
  ],false);
  // وحدة تكييف على قاعدة
  const acGeo=mergeGeometries([
    new THREE.BoxGeometry(0.95,0.1,0.6).translate(0,0.05,0),
    new THREE.BoxGeometry(0.78,0.55,0.48).translate(0,0.38,0)
  ],false);
  // طبق دش على عمود
  const dishGeo=mergeGeometries([
    new THREE.CylinderGeometry(0.07,0.1,0.42,6).translate(0,0.21,0),
    // الطبق نفسه: مايل ٤٥ درجة لفوق
    new THREE.ConeGeometry(0.55,0.16,10,1,true).rotateX(Math.PI/4).translate(0,0.58,0),
    // زراع الـ LNB قدام الطبق
    new THREE.CylinderGeometry(0.018,0.018,0.5,4).rotateX(Math.PI/4).translate(0,0.72,0.16)
  ],false);
  const parGeo=new THREE.BoxGeometry(1,0.7,0.25);
  const tanks=new THREE.InstancedMesh(tankGeo,new THREE.MeshStandardMaterial({color:0x8d979e,roughness:.34,metalness:.55,emissive:0x2e363d,emissiveIntensity:0.5}),buildings.length*2);
  const acs=new THREE.InstancedMesh(acGeo,new THREE.MeshStandardMaterial({color:0x9aa3ab,roughness:.55,metalness:.15,emissive:0x262d33,emissiveIntensity:0.6}),buildings.length*3);
  const dishes=new THREE.InstancedMesh(dishGeo,new THREE.MeshStandardMaterial({color:0x9aa3ab,roughness:.55,metalness:.25,side:THREE.DoubleSide,emissive:0x3d464e,emissiveIntensity:0.55}),buildings.length*2);
  // فتحة سلم + ماسورة + حبل غسيل
  const pd=new THREE.Object3D();
  const hatchGeo=new THREE.BoxGeometry(1.3,0.55,1.3);
  const hatchMat=new THREE.MeshStandardMaterial({color:0x2f3238,roughness:.85});
  const hatches=new THREE.InstancedMesh(hatchGeo,hatchMat,buildings.length);
  const pipeGeo=new THREE.CylinderGeometry(0.11,0.11,1.7,8);
  const pipeMat=new THREE.MeshStandardMaterial({color:0x6b6f74,roughness:.7,metalness:.35});
  const pipes=new THREE.InstancedMesh(pipeGeo,pipeMat,buildings.length);
  let hi=0,pi2=0;
  const clothGeos=[];
  for(const b of buildings){
    if(hi<buildings.length){
      pd.position.set(b.x+rand(-b.w/4,b.w/4),b.h+0.28,b.z+rand(-b.d/4,b.d/4));
      pd.rotation.set(0,rand(0,3),0); pd.scale.setScalar(1); pd.updateMatrix();
      hatches.setMatrixAt(hi++,pd.matrix);
    }
    if(pi2<buildings.length){
      pd.position.set(b.x+(Math.random()<0.5?-1:1)*(b.w/2-0.5),b.h+0.85,b.z+rand(-b.d/3,b.d/3));
      pd.rotation.set(0,0,0); pd.scale.setScalar(1); pd.updateMatrix();
      pipes.setMatrixAt(pi2++,pd.matrix);
    }
    // حبل غسيل: عمودين + حبل + هدوم
    if(Math.random()<0.45){
      const len=rand(3.2,6.0), ang=rand(0,3.14);
      const cx2=b.x+rand(-b.w/4,b.w/4), cz2=b.z+rand(-b.d/4,b.d/4);
      const dx=Math.cos(ang)*len/2, dz=Math.sin(ang)*len/2;
      const hy=b.h+1.5;
      const post=(px,pz)=>{ const g=new THREE.BoxGeometry(0.09,1.5,0.09); g.translate(px,hy,pz); clothGeos.push([g,0x8a8f96]); };
      post(cx2-dx,cz2-dz); post(cx2+dx,cz2+dz);
      const rope=new THREE.BoxGeometry(len,0.03,0.03); rope.rotateY(-ang); rope.translate(cx2,hy,cz2); clothGeos.push([rope,0xd8d2c2]);
      const nCloth=1+((Math.random()*3)|0);
      for(let q=0;q<nCloth;q++){
        const f=rand(-0.38,0.38);
        const cg=new THREE.PlaneGeometry(rand(0.5,0.85),rand(0.7,1.15));
        cg.translate(cx2+dx*f*2,hy-0.6,cz2+dz*f*2);
        clothGeos.push([cg,[0xc9d6e2,0xd9c9c9,0xbfd8bf,0xe2dcc4][(Math.random()*4)|0]]);
      }
    }
  }
  hatches.count=hi; pipes.count=pi2;
  group.add(hatches); group.add(pipes);
  if(clothGeos.length){
    const parts=[];
    for(const [g,col] of clothGeos){
      const gg=g.toNonIndexed?g.toNonIndexed():g;
      const n=gg.attributes.position.count;
      const arr=new Float32Array(n*3);
      const cc=new THREE.Color(col);
      for(let i=0;i<n;i++){ arr[i*3]=cc.r; arr[i*3+1]=cc.g; arr[i*3+2]=cc.b; }
      gg.setAttribute('color',new THREE.BufferAttribute(arr,3));
      if(!gg.attributes.normal) gg.computeVertexNormals();
      if(!gg.attributes.uv) gg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
      parts.push(gg);
    }
    const merged=mergeGeometries(parts,false);
    const cm=new THREE.Mesh(merged,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.05,side:THREE.DoubleSide}));
    cm.frustumCulled=true; group.add(cm);
  }

  const pars=[];
  const dummy=new THREE.Object3D();
  let ti=0,ai=0,di=0;
  for(const b of buildings){
    const top=b.h;
    const tx=b.x+rand(-b.w/3,b.w/3), tz=b.z+rand(-b.d/3,b.d/3);
    dummy.position.set(tx,top+0.02,tz);
    dummy.rotation.set(0,rand(0,3),0); dummy.scale.setScalar(1); dummy.updateMatrix();
    tanks.setMatrixAt(ti++,dummy.matrix);
    // خزان تاني للمباني العالية (سطوح مليانة)
    if(b.h>8){
      const t2x=b.x+rand(-b.w/3,b.w/3), t2z=b.z+rand(-b.d/3,b.d/3);
      if(Math.hypot(t2x-tx,t2z-tz)>1.8){
        dummy.position.set(t2x,top+0.02,t2z); dummy.rotation.set(0,rand(0,3),0); dummy.scale.setScalar(rand(0.8,1.05)); dummy.updateMatrix();
        tanks.setMatrixAt(ti++,dummy.matrix); dummy.scale.setScalar(1);
      }
    }
    const nAc=Math.random()<0.55?3:2;
    for(let k=0;k<nAc;k++){
      dummy.position.set(b.x+rand(-b.w/2+0.9,b.w/2-0.9),top+0.02,b.z+rand(-b.d/2+0.9,b.d/2-0.9));
      dummy.rotation.set(0,rand(0,3),0); dummy.updateMatrix(); acs.setMatrixAt(ai++,dummy.matrix);
    }
    if(Math.random()<0.92){
      // الدش بعيد عن الخزان عشان ميتداخلوش
      let dx2=0,dz2=0,tries=0;
      const mx=Math.max(1.2,b.w/3-0.7), mz=Math.max(1.2,b.d/3-0.7);
      do{ dx2=b.x+rand(-mx,mx); dz2=b.z+rand(-mz,mz); tries++; }
      while(Math.hypot(dx2-tx,dz2-tz)<1.7 && tries<8);
      dummy.position.set(dx2,top+0.02,dz2);
      dummy.rotation.set(0,rand(0,3),0); dummy.updateMatrix(); dishes.setMatrixAt(di++,dummy.matrix);
      if(b.h>12 && Math.random()<0.5){
        let ex=0,ez=0,tr2=0;
        do{ ex=b.x+rand(-mx,mx); ez=b.z+rand(-mz,mz); tr2++; } while((Math.hypot(ex-tx,ez-tz)<1.7||Math.hypot(ex-dx2,ez-dz2)<1.4) && tr2<8);
        dummy.position.set(ex,top+0.02,ez); dummy.rotation.set(0,rand(0,3),0); dummy.updateMatrix();
        dishes.setMatrixAt(di++,dummy.matrix);
      }
    }
    // حواجز السطح
    for(const s of [[0,-1],[0,1],[-1,0],[1,0]]){
      const g=new THREE.BoxGeometry(s[0]?0.25:b.w, 0.75, s[1]?0.25:b.d);
      g.translate(b.x+s[0]*(b.w/2-0.1), top+0.38, b.z+s[1]*(b.d/2-0.1));
      pars.push(g);
    }
    // حجرة السلم + أوضة صغيرة على السطح (طابع القاهرة)
    {
      const rw=rand(2.2,3.2), rd=rand(2.2,3.0), rh=rand(2.2,2.8);
      const rx=b.x+rand(-b.w/2+rw/2+0.6,b.w/2-rw/2-0.6), rz=b.z+rand(-b.d/2+rd/2+0.6,b.d/2-rd/2-0.6);
      if(Math.hypot(rx-tx,rz-tz)>2.0){
        const room=new THREE.BoxGeometry(rw,rh,rd);
        room.translate(rx,top+rh/2,rz); pars.push(room);
        const cap=new THREE.BoxGeometry(rw+0.5,0.18,rd+0.5);
        cap.translate(rx,top+rh+0.06,rz); pars.push(cap);
      }
      if(b.h>12 && Math.random()<0.6){
        const sw=rand(1.6,2.4), sd=rand(1.6,2.4), sh=rand(1.8,2.4);
        const sx=b.x+rand(-b.w/2+sw/2+0.6,b.w/2-sw/2-0.6), sz=b.z+rand(-b.d/2+sd/2+0.6,b.d/2-sd/2-0.6);
        const small=new THREE.BoxGeometry(sw,sh,sd); small.translate(sx,top+sh/2,sz); pars.push(small);
      }
    }
  }
  tanks.count=ti; acs.count=ai; dishes.count=di;
  group.add(tanks,acs,dishes);
  // بلاط السطح — بيخلي السطوح تبان أسمنت فاتح بدل ما كانت سودة
  {
    const slabs=[];
    for(const b of buildings){
      const g=new THREE.PlaneGeometry(Math.max(1,b.w-0.5),Math.max(1,b.d-0.5));
      g.rotateX(-Math.PI/2); g.translate(b.x,b.h+0.04,b.z); slabs.push(g);
    }
    if(slabs.length){
      const sm=new THREE.Mesh(mergeGeometries(slabs,false),
        new THREE.MeshStandardMaterial({color:0xc9c3b4,roughness:1,metalness:0,emissive:0x241f18,emissiveIntensity:1}));
      sm.frustumCulled=true; group.add(sm);
    }
  }
  if(pars.length){
    const pm=new THREE.Mesh(mergeGeometries(pars,false), new THREE.MeshStandardMaterial({color:0x9c9a94,roughness:.9,emissive:0x1a1815,emissiveIntensity:1}));
    group.add(pm);
  }

  // ===== اللافتات النيون (مدمجة في mesh واحد) =====
  const signGroup=new THREE.Group(); group.add(signGroup);
  const {tex:signTex, cells:signCells}=signAtlas();
  const signGeos=[]; let sn=0;
  for(const b of buildings){
    if(sn>=NSIGNS) break;
    if(Math.random()>0.5) continue;
    const cell=signCells[sn%signCells.length];
    const w=rand(4.5,8.5), h=w*0.5;
    const g=new THREE.PlaneGeometry(w,h);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i, cell.u0+(cell.u1-cell.u0)*uv.getX(i), cell.v0+(cell.v1-cell.v0)*uv.getY(i));
    const y=rand(4,Math.max(6,b.h-5));
    const side=Math.random()>0.5?1:-1;
    if(Math.random()>0.5){
      g.rotateY(side>0?Math.PI/2:-Math.PI/2);
      g.translate(b.x+side*(b.w/2+0.15), y, b.z+rand(-b.d/3,b.d/3));
    } else {
      g.rotateY(side>0?0:Math.PI);
      g.translate(b.x+rand(-b.w/3,b.w/3), y, b.z+side*(b.d/2+0.15));
    }
    signGeos.push(g); sn++;
  }
  if(signGeos.length){
    const sm=new THREE.Mesh(mergeGeometries(signGeos,false), new THREE.MeshBasicMaterial({map:signTex,side:THREE.DoubleSide}));
    sm.frustumCulled=true; signGroup.add(sm);
  }

  // ===== مساجد: قباب و مآذن فوق السطوح =====
  const mosqueCands=buildings.filter(b=>b.h>=10&&b.h<=48&&b.w>10&&b.d>10);
  const nMosques=Math.min(30, Math.max(8, Math.floor(mosqueCands.length*0.22)));
  const stoneGeos=[];
  for(let i=0;i<nMosques;i++){
    const b=mosqueCands[(Math.random()*mosqueCands.length)|0];
    if(!b||b.__mosque) continue; b.__mosque=true;
    const r=Math.min(3.4, Math.min(b.w,b.d)*0.3);
    const top=b.h;
    const drum=new THREE.CylinderGeometry(r*0.92,r*0.96,0.9,14); drum.translate(b.x,top+0.45,b.z); stoneGeos.push(drum);
    const dome=new THREE.SphereGeometry(r,14,10,0,Math.PI*2,0,Math.PI/2); dome.translate(b.x,top+0.9,b.z); stoneGeos.push(dome);
    const fin=new THREE.ConeGeometry(0.22,1.1,8); fin.translate(b.x,top+0.9+r+0.5,b.z); stoneGeos.push(fin);
    const nM=2+((Math.random()*2)|0);
    for(let k=0;k<nM;k++){
      const sx=(k%2===0?-1:1)*(b.w/2-1.0);
      const sz=(k<2?(Math.random()>0.5?1:-1):0)*(b.d/2-1.0);
      const mx=b.x+sx+(k>1?rand(-2,2):0), mz=b.z+sz+(k>1?rand(-2,2):0);
      const hh=rand(13,23);
      const shaft=new THREE.CylinderGeometry(0.46,0.68,hh,8); shaft.translate(mx,top+hh/2,mz); stoneGeos.push(shaft);
      const balc=new THREE.CylinderGeometry(1.0,0.9,0.4,8); balc.translate(mx,top+hh-0.8,mz); stoneGeos.push(balc);
      const cap=new THREE.ConeGeometry(0.66,2.6,8); cap.translate(mx,top+hh+1.1,mz); stoneGeos.push(cap);
    }
  }
  if(stoneGeos.length){
    const sm2=new THREE.Mesh(mergeGeometries(stoneGeos,false),
      new THREE.MeshStandardMaterial({color:0xcdc6b6,roughness:.85,metalness:.05,emissive:0x2a2620,emissiveIntensity:.35}));
    sm2.frustumCulled=true; group.add(sm2);
  }

  // ===== برج القاهرة (معلم باين من بعيد) =====
  {
    const TX=165, TZ=-165;
    const parts=[];
    const plinth=new THREE.CylinderGeometry(17,19,7,20); plinth.translate(TX,3.5,TZ); parts.push(plinth);
    const shaft=new THREE.CylinderGeometry(9,13,108,20,1,true); shaft.translate(TX,7+54,TZ); parts.push(shaft);
    const crown=new THREE.CylinderGeometry(21,9,11,20); crown.translate(TX,7+108+5.5,TZ); parts.push(crown);
    const up=new THREE.CylinderGeometry(6.5,8,14,16); up.translate(TX,7+108+11+7,TZ); parts.push(up);
    const spire=new THREE.ConeGeometry(3.2,14,12); spire.translate(TX,7+108+11+14+7,TZ); parts.push(spire);
    const towerMat=new THREE.MeshStandardMaterial({
      map:latticeTexture(), alphaTest:0.35, side:THREE.DoubleSide,
      color:0xd9d3c6, roughness:.8, metalness:.1, emissive:0x4a463c, emissiveIntensity:.55
    });
    const tower=new THREE.Mesh(mergeGeometries(parts,false),towerMat);
    tower.frustumCulled=true; group.add(tower);
    // شبكة نور على التاج + ضوء أحمر في القمة
    const ring=new THREE.Mesh(new THREE.CylinderGeometry(21.4,21.4,1.2,24),
      new THREE.MeshBasicMaterial({color:0xffd9a0}));
    ring.position.set(TX,7+108+5.5,TZ); group.add(ring);
    const beacon=new THREE.Mesh(new THREE.SphereGeometry(1.1,8,6), new THREE.MeshBasicMaterial({color:0xff2a2a}));
    beacon.position.set(TX,7+108+11+14+15,TZ); group.add(beacon);
    window.__towerPos={x:TX,z:TZ};
  }

  // ===== أرصفة =====
  const walkGeos=[];
  const WH=0.18, WW=2.4;
  for(let bx=-R;bx<=R;bx++)for(let bz=-R;bz<=R;bz++){
    const cx=bx*CELL, cz=bz*CELL, h=BLOCK/2+WW/2;
    const g1=new THREE.BoxGeometry(BLOCK+WW*2,WH,WW); g1.translate(cx,WH/2,cz+h); walkGeos.push(g1);
    const g2=new THREE.BoxGeometry(BLOCK+WW*2,WH,WW); g2.translate(cx,WH/2,cz-h); walkGeos.push(g2);
    const g3=new THREE.BoxGeometry(WW,WH,BLOCK); g3.translate(cx+h,WH/2,cz); walkGeos.push(g3);
    const g4=new THREE.BoxGeometry(WW,WH,BLOCK); g4.translate(cx-h,WH/2,cz); walkGeos.push(g4);
  }
  if(walkGeos.length){
    const wm=new THREE.Mesh(mergeGeometries(walkGeos,false),
      new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:0.95}));
    group.add(wm);
  }

  // ===== خطوط الطريق =====
  const lineGeos=[];
  for(let k=-R;k<=R;k++){
    const road=k*CELL+CELL/2;
    for(let t=-CELL*(R+1);t<CELL*(R+1);t+=9){
      const g1=new THREE.PlaneGeometry(0.16,3.4); g1.rotateX(-Math.PI/2); g1.translate(road,0.03,t); lineGeos.push(g1);
      const g2=new THREE.PlaneGeometry(3.4,0.16); g2.rotateX(-Math.PI/2); g2.translate(t,0.03,road); lineGeos.push(g2);
    }
  }
  if(lineGeos.length){
    const lm=new THREE.Mesh(mergeGeometries(lineGeos,false),
      new THREE.MeshBasicMaterial({color:0xd8d4c4,transparent:true,opacity:0.55}));
    group.add(lm);
  }

  // ===== أعمدة النور + برك نور (instanced) =====
  const lampPos=[];
  for(let bx=-R;bx<=R;bx++)for(let bz=-R;bz<=R;bz++){
    lampPos.push([bx*CELL+BLOCK/2+1.4, bz*CELL+rand(-BLOCK/2,BLOCK/2)]);
    if(DETAIL) lampPos.push([bx*CELL-BLOCK/2-1.4, bz*CELL+rand(-BLOCK/2,BLOCK/2)]);
  }
  const NL=lampPos.length;
  const poleM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09,0.12,6.5,5),
    new THREE.MeshStandardMaterial({color:0x2b2f36,roughness:.85}),NL);
  const headM=new THREE.InstancedMesh(new THREE.BoxGeometry(0.9,0.18,0.35),
    new THREE.MeshBasicMaterial({color:0xffc98a}),NL);
  const pc=document.createElement('canvas'); pc.width=pc.height=128;
  const pg=pc.getContext('2d');
  const rg=pg.createRadialGradient(64,64,4,64,64,62);
  rg.addColorStop(0,'rgba(255,190,130,0.95)'); rg.addColorStop(0.45,'rgba(255,160,90,0.35)'); rg.addColorStop(1,'rgba(255,140,70,0)');
  pg.fillStyle=rg; pg.fillRect(0,0,128,128);
  const poolTex=new THREE.CanvasTexture(pc); poolTex.colorSpace=THREE.SRGBColorSpace;
  const poolM=new THREE.InstancedMesh(new THREE.PlaneGeometry(7.5,13),
    new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0.55,blending:THREE.AdditiveBlending,depthWrite:false}),NL);
  const d3=new THREE.Object3D();
  for(let i=0;i<NL;i++){
    const [x,z]=lampPos[i];
    d3.position.set(x,3.25,z); d3.rotation.set(0,0,0); d3.scale.setScalar(1); d3.updateMatrix(); poleM.setMatrixAt(i,d3.matrix);
    d3.position.set(x-0.5,6.5,z); d3.updateMatrix(); headM.setMatrixAt(i,d3.matrix);
    d3.position.set(x-0.9,0.07,z); d3.rotation.set(-Math.PI/2,0,0); d3.updateMatrix(); poolM.setMatrixAt(i,d3.matrix);
    d3.rotation.set(0,0,0);
  }
  group.add(poleM,headM,poolM);

  // ===== محلات في الدور الأرضي =====
  const shopGeo=new THREE.PlaneGeometry(4.2,3.0);
  const shopTex=(()=>{
    const W=128,H=96,c2=document.createElement('canvas'); c2.width=W; c2.height=H;
    const g2=c2.getContext('2d');
    const grd2=g2.createLinearGradient(0,0,0,H);
    grd2.addColorStop(0,'rgba(255,240,205,1)'); grd2.addColorStop(0.6,'rgba(255,215,160,0.95)'); grd2.addColorStop(1,'rgba(180,140,95,0.9)');
    g2.fillStyle=grd2; g2.fillRect(0,0,W,H);
    // باب
    g2.fillStyle='rgba(30,22,16,.85)'; g2.fillRect(W*0.62,H*0.35,W*0.22,H*0.65);
    // شباك و رفوف
    g2.fillStyle='rgba(40,28,20,.55)';
    for(let i=0;i<3;i++) g2.fillRect(W*0.08,H*(0.45+i*0.16),W*0.42,H*0.06);
    // لافتة فوق
    g2.fillStyle='rgba(20,16,12,.9)'; g2.fillRect(0,0,W,H*0.22);
    g2.fillStyle='rgba(255,220,150,.95)';
    for(let i=0;i<5;i++) g2.fillRect(W*(0.08+i*0.17),H*0.07,W*0.1,H*0.08);
    const t2=new THREE.CanvasTexture(c2); t2.colorSpace=THREE.SRGBColorSpace; return t2;
  })();
  const shopMat=new THREE.MeshBasicMaterial({map:shopTex,vertexColors:true,transparent:false,side:THREE.DoubleSide});
  const shopColors=[0xffcf9a,0xfff0c0,0xa8e8ff,0xffb0d0,0x9dffc0,0xffd166];
  const shopList=[];
  for(const b of buildings){
    if(Math.random()>0.9) continue;
    const side=(Math.random()*4)|0;
    const off=0.16;
    const g=shopGeo.clone();
    let x,z,ry;
    if(side===0){ x=b.x+b.w/2+off; z=b.z+rand(-b.d/2+2,b.d/2-2); ry=Math.PI/2; }
    else if(side===1){ x=b.x-b.w/2-off; z=b.z+rand(-b.d/2+2,b.d/2-2); ry=-Math.PI/2; }
    else if(side===2){ x=b.x+rand(-b.w/2+2,b.w/2-2); z=b.z+b.d/2+off; ry=0; }
    else { x=b.x+rand(-b.w/2+2,b.w/2-2); z=b.z-b.d/2-off; ry=Math.PI; }
    g.rotateY(ry);
    g.translate(x,1.7,z);
    const c=new THREE.Color(shopColors[(Math.random()*shopColors.length)|0]);
    const cnt=g.attributes.position.count; const arr=new Float32Array(cnt*3);
    for(let i=0;i<cnt;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}
    g.setAttribute('color',new THREE.BufferAttribute(arr,3));
    shopList.push(g);
  }
  if(shopList.length){
    const sm=new THREE.Mesh(mergeGeometries(shopList,false),shopMat);
    group.add(sm);
  }

  // ===== عربيات و تكاتك و ناس (instanced, بتتحرك) =====
  const carGeo=new THREE.BoxGeometry(1.8,0.52,4.2);
  const cabGeo=new THREE.BoxGeometry(1.52,0.52,1.95);
  const carMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.3,vertexColors:false});
  const cars=new THREE.InstancedMesh(carGeo,carMat,NCARS);
  const cabs=new THREE.InstancedMesh(cabGeo,new THREE.MeshStandardMaterial({color:0x2b3d52,roughness:.16,metalness:.6,emissive:0x16283c,emissiveIntensity:1}),NCARS);
  const wheelGeo=new THREE.CylinderGeometry(0.37,0.37,0.24,10); wheelGeo.rotateZ(Math.PI/2);
  const wheels=new THREE.InstancedMesh(wheelGeo,new THREE.MeshStandardMaterial({color:0x2a2c31,roughness:.9}),NCARS*4);
  wheels.frustumCulled=false;
  // سقف لامع بسيط فوق الكابينة يبان في النور
  const roofGeo=new THREE.BoxGeometry(1.42,0.06,1.7);
  const roofs=new THREE.InstancedMesh(roofGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:.5}),NCARS);
  cars.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NCARS*3),3);
  const carData=[];
  const carCols=[0xd8d8dc,0x2b3a55,0x7a1f24,0x1f4d3a,0x33363b,0xc9b45a,0x8899aa];
  for(let i=0;i<NCARS;i++){
    const alongX=Math.random()>0.5;
    const line=Math.floor(rand(-R,R+1));
    const dir=Math.random()>0.5?1:-1;
    const lane=dir*(3.5+rand(-0.3,0.3));
    carData.push({alongX,line,lane,t:Math.random()*1000,speed:rand(7,15),dir});
    const c=new THREE.Color(pick(carCols));
    cars.setColorAt(i,c);
    roofs.setColorAt(i,c);
  }
  group.add(cars,cabs,wheels,roofs);
  // هالات كشافات
  const glowGeo=new THREE.PlaneGeometry(5.5,9); glowGeo.rotateX(-Math.PI/2);
  const glowTex=(()=>{
    const c2=document.createElement('canvas'); c2.width=c2.height=128;
    const g2=c2.getContext('2d');
    const rg2=g2.createRadialGradient(64,64,2,64,64,62);
    rg2.addColorStop(0,'rgba(255,240,200,0.9)'); rg2.addColorStop(1,'rgba(255,220,150,0)');
    g2.fillStyle=rg2; g2.fillRect(0,0,128,128);
    const t2=new THREE.CanvasTexture(c2); t2.colorSpace=THREE.SRGBColorSpace; return t2;
  })();
  const glows=new THREE.InstancedMesh(glowGeo,
    new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:0.5,blending:THREE.AdditiveBlending,depthWrite:false}),NCARS);
  group.add(glows);
  // كشافات قدام و فوانيس ورا
  const lampGeo=new THREE.BoxGeometry(0.46,0.18,0.12);
  const heads=new THREE.InstancedMesh(lampGeo,new THREE.MeshBasicMaterial({color:0xfff4d6}),NCARS*2);
  const tails=new THREE.InstancedMesh(lampGeo,new THREE.MeshBasicMaterial({color:0xff2a10}),NCARS*2);
  heads.frustumCulled=false; tails.frustumCulled=false;
  group.add(heads,tails);

  // شخص: رجلين + جسم + راس (كله geo واحدة مدمجة = draw call واحد للناس كلها)
  const pedParts=[];
  const legGeo=()=>{const g=new THREE.BoxGeometry(0.155,0.52,0.17);return g;};
  const lg1=legGeo(); lg1.translate(-0.11,0.26,0); pedParts.push(lg1);
  const lg2=legGeo(); lg2.translate(0.11,0.26,0); pedParts.push(lg2);
  const torso=new THREE.CapsuleGeometry(0.185,0.34,3,7); torso.scale(1,1,0.72); torso.translate(0,0.78,0); pedParts.push(torso);
  const head=new THREE.SphereGeometry(0.135,8,6); head.translate(0,1.16,0); pedParts.push(head);
  const pedGeo=mergeGeometries(pedParts,false);
  const NPED=PEDS?110:40; // في «منخفض» ٤٠ شخص برضه: draw call واحد و ~٥ آلاف مثلث
  const peds=new THREE.InstancedMesh(pedGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),NPED);
  // المشي على خط الرصيف حوالين البلوك
  const PH=BLOCK/2+WW/2, PL=2*PH, PP=4*PL;
  const ringPt=(s,out)=>{
    s=((s%PP)+PP)%PP;
    if(s<PL){ out.x=-PH+s; out.z=-PH; }
    else if(s<2*PL){ out.x=PH; out.z=-PH+(s-PL); }
    else if(s<3*PL){ out.x=PH-(s-2*PL); out.z=PH; }
    else { out.x=-PH; out.z=PH-(s-3*PL); }
    return out;
  };
  const PEDCOL=[0x2f3b52,0x7d8794,0xb3aa9e,0x6b2f2f,0xd9d4c8,0x27404a,0x8a6a3a,0x3a3a44];
  const pedData=[];
  for(let i=0;i<NPED;i++){
    const bx=Math.floor(rand(-R,R+1)), bz=Math.floor(rand(-R,R+1));
    pedData.push({cx:bx*CELL,cz:bz*CELL,s:rand(0,PP),d:Math.random()<0.5?1:-1,v:rand(0.75,1.45),p:Math.random()*10,sc:rand(0.92,1.12)});
    peds.setColorAt(i,new THREE.Color(PEDCOL[(Math.random()*PEDCOL.length)|0]));
  }
  if(peds.instanceColor) peds.instanceColor.needsUpdate=true;
  group.add(peds);

  // ===== مآذن بعيدة (مدمجة) =====
  const minGeos=[];
  for(let i=0;i<(DISTANT?7:3);i++){
    const a=rand(0,6.28), dist=rand(CELL*(R+2),CELL*(R+4));
    const x=Math.cos(a)*dist, z=Math.sin(a)*dist;
    const g1=new THREE.CylinderGeometry(1.6,2.2,26,8); g1.translate(x,13,z); minGeos.push(g1);
    const g2=new THREE.CylinderGeometry(2.6,2.6,1.0,10); g2.translate(x,27,z); minGeos.push(g2);
    const g3=new THREE.ConeGeometry(1.5,7,8); g3.translate(x,31,z); minGeos.push(g3);
  }
  if(minGeos.length){
    const mm=new THREE.Mesh(mergeGeometries(minGeos,false), new THREE.MeshStandardMaterial({color:0x3a4450,roughness:.9,emissive:0x0a1a12,emissiveIntensity:.6}));
    group.add(mm);
  }

  // ===== أبراج بعيدة (سيلويت) =====
  const farGeos=[];
  for(let i=0;i<(DISTANT?70:0);i++){
    const a=rand(0,6.28), dist=rand(CELL*(R+3),CELL*(R+6));
    const w=rand(12,30), h=rand(30,90);
    const g=new THREE.BoxGeometry(w,h,w*0.8);
    g.translate(Math.cos(a)*dist,h/2,Math.sin(a)*dist);
    farGeos.push(g);
  }
  if(farGeos.length){
    const far=new THREE.Mesh(mergeGeometries(farGeos,false), new THREE.MeshStandardMaterial({color:0x28323f,roughness:1,emissive:0x0b1220}));
    group.add(far);
  }

  // ===== الأهرامات في البعيد (الجيزة) =====
  {
    const pm=new THREE.MeshStandardMaterial({color:0x8b7350,roughness:1,metalness:0,emissive:0x3a2a16,emissiveIntensity:1,fog:false});
    const base=new THREE.Vector3(-620,0,640);
    const specs=[[0,0,96],[118,54,74],[-96,-64,52]];
    const geos=[];
    for(const sp of specs){
      const g=new THREE.ConeGeometry(sp[2]*1.55,sp[2],4,1);
      g.rotateY(Math.PI/4);
      g.translate(base.x+sp[0],sp[2]/2,base.z+sp[1]);
      geos.push(g);
    }
    const pyr=new THREE.Mesh(mergeGeometries(geos,false),pm);
    pyr.frustumCulled=false; group.add(pyr);
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowSpriteTex(),color:0xffc98a,transparent:true,opacity:0.3,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));
    gl.scale.set(700,320,1); gl.position.set(base.x,60,base.z); gl.frustumCulled=false; group.add(gl);
  }

  // ===== برج حمام + بلكونات + أسلاك (طابع القاهرة) =====
  const civicGeos=[];
  const pushColored=(g,col)=>{
    const gg=g.index?g.toNonIndexed():g;
    const n=gg.attributes.position.count; const arr=new Float32Array(n*3);
    const c=new THREE.Color(col);
    for(let i=0;i<n;i++){ arr[i*3]=c.r; arr[i*3+1]=c.g; arr[i*3+2]=c.b; }
    gg.setAttribute('color',new THREE.BufferAttribute(arr,3));
    if(!gg.attributes.normal) gg.computeVertexNormals();
    if(!gg.attributes.uv) gg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
    civicGeos.push(gg);
  };

  // برج حمام: صندوق شبكي بقبة مخروطية فوق السطح
  for(const b of buildings){
    if(b.h<9 || Math.random()>0.16) continue;
    const s=rand(1.5,2.4);
    const cx=b.x+rand(-b.w/4,b.w/4), cz=b.z+rand(-b.d/4,b.d/4);
    const body=new THREE.BoxGeometry(s,s*1.8,s);
    body.translate(cx,b.h+s*0.9,cz);
    pushColored(body,0x9a7b57);
    const cap=new THREE.ConeGeometry(s*0.92,s*0.7,4);
    cap.rotateY(Math.PI/4); cap.translate(cx,b.h+s*1.8+s*0.32,cz);
    pushColored(cap,0x6a4f36);
    // حواف خشب
    for(const dy of [0.35,1.0,1.55]){
      const rim=new THREE.BoxGeometry(s*1.08,0.07,s*1.08);
      rim.translate(cx,b.h+s*dy,cz);
      pushColored(rim,0x4e3a28);
    }
  }

  // بلكونات على الواجهات
  for(const b of buildings){
    if(b.h<8) continue;
    const nBal=3+((Math.random()*4)|0);
    for(let i=0;i<nBal;i++){
      const side=(Math.random()*4)|0;
      const y=rand(5,Math.max(6,b.h-3));
      const w=rand(1.8,2.8), d=0.9;
      let nx=0,nz=0,x=b.x,z=b.z,ry=0;
      if(side===0){ nx=1; x=b.x+b.w/2+d/2; z=b.z+rand(-b.d/3,b.d/3); ry=Math.PI/2; }
      else if(side===1){ nx=-1; x=b.x-b.w/2-d/2; z=b.z+rand(-b.d/3,b.d/3); ry=-Math.PI/2; }
      else if(side===2){ nz=1; z=b.z+b.d/2+d/2; x=b.x+rand(-b.w/3,b.w/3); ry=0; }
      else { nz=-1; z=b.z-b.d/2-d/2; x=b.x+rand(-b.w/3,b.w/3); ry=Math.PI; }
      const slab=new THREE.BoxGeometry(w,0.14,d);
      slab.rotateY(ry); slab.translate(x,y,z);
      pushColored(slab,0xb9b2a4);
      const rail=new THREE.BoxGeometry(w,0.6,0.08);
      rail.rotateY(ry);
      rail.translate(x+nx*d/2, y+0.37, z+nz*d/2);
      pushColored(rail,0x8c8577);
      if(Math.random()<0.45){
        const cl=new THREE.PlaneGeometry(rand(0.7,1.3),rand(0.6,1.1));
        cl.rotateY(ry);
        cl.translate(x+nx*(d/2+0.03), y-0.42, z+nz*(d/2+0.03));
        pushColored(cl,[0xc9d6e2,0xe0c9c9,0xbfd8bf,0xe8dfc0][(Math.random()*4)|0]);
      }
    }
  }
  if(civicGeos.length){
    const cm=new THREE.Mesh(mergeGeometries(civicGeos,false),
      new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.04,side:THREE.DoubleSide,emissive:0x11161c,emissiveIntensity:1}));
    cm.frustumCulled=true; group.add(cm); civicMesh=cm;
  }

  // أسلاك و حبال معلقة بين المباني
  {
    const pts=[];
    for(let i=0;i<buildings.length;i++){
      const a=buildings[i];
      const b=buildings[(i*7+13)%buildings.length];
      if(a===b) continue;
      const dd=Math.hypot(a.x-b.x,a.z-b.z);
      if(dd<14||dd>52||Math.random()>0.35) continue;
      const ya=Math.min(a.h-1,rand(9,Math.min(26,a.h))), yb=Math.min(b.h-1,rand(9,Math.min(26,b.h)));
      const segs=5;
      for(let k=0;k<segs;k++){
        const t0=k/segs, t1=(k+1)/segs;
        const sag=1.6;
        const p0=[a.x+(b.x-a.x)*t0, ya+(yb-ya)*t0-Math.sin(Math.PI*t0)*sag, a.z+(b.z-a.z)*t0];
        const p1=[a.x+(b.x-a.x)*t1, ya+(yb-ya)*t1-Math.sin(Math.PI*t1)*sag, a.z+(b.z-a.z)*t1];
        pts.push(p0[0],p0[1],p0[2],p1[0],p1[1],p1[2]);
      }
    }
    if(pts.length){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x14161c,transparent:true,opacity:0.75}));
      l.frustumCulled=true; group.add(l); cableLines=l;
    }
  }

  // ===== السماء =====
  const skyGeo=new THREE.SphereGeometry(CELL*(R+9),24,16);
  const skyMat=new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false,
    uniforms:{},
    vertexShader:`varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader:`varying vec3 vP;
      void main(){
        float h=normalize(vP).y;
        vec3 top=vec3(0.008,0.014,0.038);
        vec3 hor=vec3(0.30,0.15,0.075);
        vec3 low=vec3(0.06,0.05,0.05);
        vec3 c=mix(low,hor,smoothstep(-0.12,0.10,h));
        c=mix(c,top,smoothstep(0.06,0.62,h));
        // نجوم خفيفة فوق
        vec3 d=normalize(vP);
        float st=step(0.9985, fract(sin(dot(floor(d*380.0),vec3(12.9898,78.233,37.719)))*43758.5453));
        c+=vec3(st)*0.55*smoothstep(0.25,0.7,h);
        gl_FragColor=vec4(c,1.0);
      }`
  });
  const sky=new THREE.Mesh(skyGeo,skyMat); scene.add(sky);
  // السما بتتبع الكاميرا — من غير كده طرف الكرة بيعدي الـ far plane و يبان كتلة سودة دايرة في السما
  sky.onBeforeRender=(r,sc,cam)=>{ if(cam) sky.position.copy(cam.position); };
  sky.frustumCulled=false;
  scene.fog=FOGON?new THREE.FogExp2(0x111a28,0.0072):null;
  // ===== القمر =====
  (function(){
    const c=document.createElement('canvas'); c.width=c.height=128;
    const g=c.getContext('2d');
    const gr=g.createRadialGradient(64,64,6,64,64,64);
    gr.addColorStop(0,'rgba(255,246,224,1)');
    gr.addColorStop(0.42,'rgba(255,240,210,0.95)');
    gr.addColorStop(0.55,'rgba(240,225,200,0.28)');
    gr.addColorStop(1,'rgba(220,210,200,0)');
    g.fillStyle=gr; g.beginPath(); g.arc(64,64,64,0,7); g.fill();
    const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,fog:false}));
    sp.scale.set(150,150,1);
    const off=new THREE.Vector3(-430,300,-520);
    sp.onBeforeRender=(r,sc,cam)=>{ if(cam) sp.position.copy(cam.position).add(off); };
    sp.frustumCulled=false;
    scene.add(sp);
  })();


  // ===== إضاءة =====
  const hemi=new THREE.HemisphereLight(0x4a5f80,0x2f2a26,0.85); scene.add(hemi);
  const amb=new THREE.AmbientLight(0x2c3a55,0.55); scene.add(amb);
  const moon=new THREE.DirectionalLight(0xa8c0dc,0.42); moon.position.set(-80,140,60); scene.add(moon);
  const cityGlow=new THREE.PointLight(0xffa860,1.1,220,2); cityGlow.position.set(0,26,0); scene.add(cityGlow);
  // هالة دافية على الشوارع
  const streetGlow=new THREE.Mesh(new THREE.PlaneGeometry(CELL*2*(R+1),CELL*2*(R+1)),
    new THREE.MeshBasicMaterial({color:0xffb877,transparent:true,opacity:0.13,blending:THREE.AdditiveBlending,depthWrite:false}));
  streetGlow.rotation.x=-Math.PI/2; streetGlow.position.y=0.12; group.add(streetGlow);

  // ===== شبكة بحث سريعة عن المباني =====
  const grid=new Map();
  const key=(ix,iz)=>ix+','+iz;
  for(const b of buildings){
    const ix=Math.floor(b.x/CELL), iz=Math.floor(b.z/CELL);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const k=key(ix+dx,iz+dz);
      if(!grid.has(k)) grid.set(k,[]);
      grid.get(k).push(b);
    }
  }
  function near(x,z){ return grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[]; }

  const dummy2=new THREE.Object3D();
  function update(dt, t, heroPos){
    // عربيات
    for(let i=0;i<NCARS;i++){
      const c=carData[i];
      c.t+=dt*c.speed*c.dir;
      const span=CELL*(R+2);
      let pos=((c.t%(span*2))+span*2)%(span*2)-span;
      let x,z,rot;
      const roadC=(c.line+0.5)*CELL; // نص الشارع بين البلوكات
      if(c.alongX){ x=pos; z=roadC+c.lane; rot=c.dir>0?0:Math.PI; }
      else { z=pos; x=roadC+c.lane; rot=c.dir>0?Math.PI/2:-Math.PI/2; }
      if(heroPos){
        const dx=x-heroPos.x, dz=z-heroPos.z;
        if(Math.hypot(dx,dz)>150){
          // انقل العربية لحارة قريبة من اللاعب
          const hx=Math.round(heroPos.x/CELL), hz=Math.round(heroPos.z/CELL);
          if(c.alongX){ c.line=hz+Math.round(rand(-2,2)); c.t=heroPos.x+rand(-60,60)+CELL*(R+2); }
          else { c.line=hx+Math.round(rand(-2,2)); c.t=heroPos.z+rand(-60,60)+CELL*(R+2); }
          x=c.alongX?heroPos.x+rand(-70,70):roadC+c.lane;
          z=c.alongX?roadC+c.lane:heroPos.z+rand(-70,70);
        }
      }
      dummy2.position.set(x,0.66,z); dummy2.rotation.set(0,rot,0); dummy2.scale.setScalar(1); dummy2.updateMatrix();
      cars.setMatrixAt(i,dummy2.matrix);
      dummy2.position.y=1.16; dummy2.scale.set(1,1,1); dummy2.updateMatrix();
      cabs.setMatrixAt(i,dummy2.matrix);
      dummy2.position.y=1.45; dummy2.updateMatrix();
      roofs.setMatrixAt(i,dummy2.matrix);
      {
        const cr0=Math.cos(rot), sr0=Math.sin(rot);
        for(let wj=0;wj<4;wj++){
          const wx=(wj%2?0.84:-0.84), wz=(wj<2?1.38:-1.38);
          dummy2.position.set(x+wx*cr0+wz*sr0,0.33,z-wx*sr0+wz*cr0);
          dummy2.rotation.set(0,rot,0); dummy2.scale.set(1,1,1); dummy2.updateMatrix();
          wheels.setMatrixAt(i*4+wj,dummy2.matrix);
        }
        dummy2.rotation.set(0,rot,0);
      }
      dummy2.position.set(x+Math.sin(rot)*5.2,0.05,z+Math.cos(rot)*5.2);
      dummy2.scale.set(1,1,1); dummy2.updateMatrix(); glows.setMatrixAt(i,dummy2.matrix);
      const cr=Math.cos(rot), sr=Math.sin(rot);
      for(let j=0;j<2;j++){
        const dx=(j?1:-1)*0.64;
        dummy2.scale.set(1,1,1); dummy2.rotation.set(0,rot,0);
        dummy2.position.set(x+dx*cr+2.08*sr,0.78,z-dx*sr+2.08*cr); dummy2.updateMatrix(); heads.setMatrixAt(i*2+j,dummy2.matrix);
        dummy2.position.set(x+dx*cr-2.08*sr,0.84,z-dx*sr-2.08*cr); dummy2.updateMatrix(); tails.setMatrixAt(i*2+j,dummy2.matrix);
      }
    }
    cars.instanceMatrix.needsUpdate=true; cabs.instanceMatrix.needsUpdate=true; glows.instanceMatrix.needsUpdate=true;
    heads.instanceMatrix.needsUpdate=true; tails.instanceMatrix.needsUpdate=true; wheels.instanceMatrix.needsUpdate=true; roofs.instanceMatrix.needsUpdate=true;
    // ناس
    const pp={x:0,z:0}, pp2={x:0,z:0};
    for(let i=0;i<NPED;i++){
      const p=pedData[i];
      p.s+=p.d*p.v*dt;
      ringPt(p.s,pp); ringPt(p.s+0.6*p.d,pp2);
      const wx=p.cx+pp.x, wz=p.cz+pp.z;
      const ang=Math.atan2(pp2.z-pp.z,pp2.x-pp.x);
      const bob=Math.abs(Math.sin(t*3.1+p.p))*0.035;
      dummy2.position.set(wx,0.18+bob,wz);
      dummy2.rotation.set(0,-ang+Math.PI/2,0);
      dummy2.scale.set(p.sc,p.sc,p.sc);
      dummy2.updateMatrix(); peds.setMatrixAt(i,dummy2.matrix);
    }
    peds.instanceMatrix.needsUpdate=true;
  }

  function setQuality(q){
    const low=q==='low';
    peds.visible=NPED>0;
    cars.count=low?Math.min(14,NCARS):NCARS;
    cabs.count=low?Math.min(14,NCARS):NCARS;
    glows.count=cars.count;
    heads.count=cars.count*2; tails.count=cars.count*2; wheels.count=cars.count*4; roofs.count=cars.count;
    poolM.visible=!low;
    glows.visible=!low; // هالات الكشافات على الأرض: overdraw كبير على الجهاز الضعيف
    if(civicMesh) civicMesh.visible=true; // البلكونات و أبراج الحمام بتفضل — هي طابع المدينة
    if(cableLines) cableLines.visible=!low;
    scene.fog=new THREE.FogExp2(0x111a28,0.0072); // الضباب رخيص و بيخفي حرف الأرض و يوضّح المسافة
  }
  return {group, buildings, near, update, R, CELL, BLOCK, setQuality, peds, cars, cabs, wheels, heads, tails, roofs, signGroup};
}
