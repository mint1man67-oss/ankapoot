import * as THREE from './three.module.js';

const G=30, AIR_DRAG=0.014, RUN_MAX=15, RUN_ACC=34, AIR_MAX=46;

// تقاطع شعاع مع صندوق (AABB) — أسرع من raycast المشهد
function rayBox(ox,oy,oz,dx,dy,dz,b){
  const minx=b.x-b.w/2, maxx=b.x+b.w/2, minz=b.z-b.d/2, maxz=b.z+b.d/2, miny=0, maxy=b.h;
  let tmin=0, tmax=1e9;
  for(const [o,d,mn,mx] of [[ox,dx,minx,maxx],[oy,dy,miny,maxy],[oz,dz,minz,maxz]]){
    if(Math.abs(d)<1e-6){ if(o<mn||o>mx) return -1; }
    else {
      let t1=(mn-o)/d, t2=(mx-o)/d;
      if(t1>t2){const t=t1;t1=t2;t2=t;}
      tmin=Math.max(tmin,t1); tmax=Math.min(tmax,t2);
      if(tmin>tmax) return -1;
    }
  }
  return tmin;
}

export class Player{
  constructor(city){
    this.city=city;
    this.pos=new THREE.Vector3(0,30,0);
    this.vel=new THREE.Vector3();
    this.heading=0;             // اتجاه النظر (yaw)
    this.mode='air';            // ground | air | swing | wall
    this.rope={active:false,anchor:new THREE.Vector3(),len:0,taut:false};
    this.onGround=false; this.supportY=0;
    this.wallNormal=new THREE.Vector3();
    this.landTimer=0; this.airTime=0; this.maxAirTime=0;
    this.events={onLand:null,onAttach:null,onDetach:null,onStep:null,onWall:null};
    this.stepPhase=0;
    this.speed=0;
    this.cool=0; this.chain=0;
  }

  reset(x,y,z){
    this.pos.set(x,y,z); this.vel.set(0,0,0); this.heading=0;
    this.mode='air'; this.rope.active=false; this.airTime=0;
  }

  supportAt(x,z,fromY){
    let best=0;
    const list=this.city.near(x,z);
    for(let i=0;i<list.length;i++){
      const b=list[i];
      if(Math.abs(x-b.x)<b.w/2+0.25 && Math.abs(z-b.z)<b.d/2+0.25){
        if(b.h<=fromY+0.45 && b.h>best) best=b.h;
      }
    }
    return best;
  }

  // الخيط: مروحة أشعة، و لو مفيش، أقرب مبنى عالي قدامك
  tryAttach(){
    const fwd=new THREE.Vector3(Math.sin(this.heading),0,Math.cos(this.heading));
    const ox=this.pos.x, oy=this.pos.y+1.5, oz=this.pos.z;
    let bestT=46, bestP=null;
    const seen=new Set();
    const dirs=[];
    for(const yaw of [-0.45,-0.22,0,0.22,0.45])
      for(const pitch of [-0.35,-0.12,0.12,0.4,0.75]){
        const c=Math.cos(yaw), s2=Math.sin(yaw);
        const fx=fwd.x*c-fwd.z*s2, fz=fwd.x*s2+fwd.z*c;
        dirs.push(new THREE.Vector3(fx,Math.sin(pitch),fz).normalize());
      }
    const scan=(cx,cz)=>{
      const arr=this.city.near(cx,cz);
      for(let i=0;i<arr.length;i++){
        const b=arr[i]; if(seen.has(b)) continue; seen.add(b);
        for(const dir of dirs){
          const hx=dir.x, hz=dir.z, hl=Math.hypot(hx,hz)||1;
          const ahead=(hx/hl)*fwd.x+(hz/hl)*fwd.z;
          if(ahead<0.1) continue;
          const t=rayBox(ox,oy,oz,dir.x,dir.y,dir.z,b);
          if(t>4&&t<bestT){ bestT=t; bestP=new THREE.Vector3(ox+dir.x*t,oy+dir.y*t,oz+dir.z*t); }
        }
      }
    };
    for(let d=0;d<=2;d++) scan(ox+fwd.x*22*(d+1), oz+fwd.z*22*(d+1));
    // لو مفيش حاجة: دور على أعلى مبنى في المخروط اللي قدامك
    if(!bestP){
      let bestScore=-1e9, bestB=null;
      const cands=[];
      for(const k of this.city.buildings){
        if(Math.hypot(k.x-ox,k.z-oz)<72) cands.push(k);
      }
      for(const b of cands){
        const dx=b.x-ox, dz=b.z-oz;
        const dist=Math.hypot(dx,dz);
        if(dist<6||dist>100) continue;
        const dot=(dx*fwd.x+dz*fwd.z)/dist;
        if(dot<-0.45) continue;
        const rise=b.h-this.pos.y;
        if(rise<-14) continue;
        const score=dot*22+Math.max(-10,Math.min(30,rise))*0.9-dist*0.25;
        if(score>bestScore){bestScore=score;bestB=b;}
      }
      if(bestB){
        const dx=bestB.x-ox, dz=bestB.z-oz, dist=Math.hypot(dx,dz)||1;
        const faceY=Math.max(6,Math.min(bestB.h-1, this.pos.y+Math.min(20,Math.max(6,bestB.h*0.7))));
        bestP=new THREE.Vector3(bestB.x-dx/dist*0.6, faceY, bestB.z-dz/dist*0.6);
        bestT=dist;
      }
    }
    if(!bestP) return false;
    this.rope.active=true; this.rope.anchor.copy(bestP);
    this.rope.len=Math.max(10,Math.min(38,this.pos.distanceTo(bestP)));
    this.rope.taut=false;
    const wasGround=this.mode==='ground';
    this.mode='swing';
    const fwd2=new THREE.Vector3(Math.sin(this.heading),0,Math.cos(this.heading));
    if(wasGround){
      // طلعة من السطح: اندفاع للأمام و فوق
      this.vel.set(fwd2.x*15,9.5,fwd2.z*15);
      this.pos.y+=0.2; this.onGround=false;
    } else {
      // حافظ على الزخم: السرعة متقلش تحت ٢٤ م/ث
      const sp=this.vel.length();
      const dir=sp>0.5?this.vel.clone().normalize():fwd2.clone();
      // خلّي الحركة مماسية للخيط
      const toA=bestP.clone().sub(this.pos).normalize();
      const radial=dir.dot(toA);
      const tang=dir.clone().addScaledVector(toA,-radial).normalize();
      const keep=Math.max(sp,24);
      this.vel.copy(tang.multiplyScalar(Math.min(keep,42)));
      this.vel.y=Math.max(this.vel.y,5.5);
    }
    if(this.events.onAttach) this.events.onAttach(bestP);
    return true;
  }

  detach(){
    if(!this.rope.active) return;
    this.rope.active=false;
    // دفعة الإفلات: أعلى سرعة لو أفلتت و انت طالع
    const sp=this.vel.length();
    if(this.vel.y>-3) this.vel.y+=Math.min(7,1.8+sp*0.09);
    this.mode='air';
    if(this.events.onDetach) this.events.onDetach(sp);
  }

  jump(){
    this.vel.y=11; this.mode='air'; this.onGround=false;
  }

  update(dt, input){
    const p=this.pos, v=this.vel;
    const fwd=new THREE.Vector3(Math.sin(this.heading),0,Math.cos(this.heading));
    const right=new THREE.Vector3(fwd.z,0,-fwd.x);

    // لف
    let turn=0;
    if(input.left) turn+=1; if(input.right) turn-=1;
    const turnRate=this.mode==='ground'?2.9:(this.mode==='swing'?1.5:2.1);
    this.heading+=turn*turnRate*dt;

    if(this.mode==='wall'){
      // جري على الحيطة
      v.set(0,0,0);
      const n=this.wallNormal;
      const along=new THREE.Vector3(-n.z,0,n.x).normalize();
      let mv=new THREE.Vector3();
      if(input.forward) mv.addScaledVector(new THREE.Vector3(0,1,0),1);
      if(input.back) mv.addScaledVector(new THREE.Vector3(0,1,0),-1);
      if(input.left) mv.addScaledVector(along,-1);
      if(input.right) mv.addScaledVector(along,1);
      if(mv.lengthSq()>0){
        mv.normalize().multiplyScalar(7.5*dt);
        p.add(mv);
        // ارفض الدخول جوه المبنى
        this.resolveWalls(true);
        this.stepPhase+=dt*9;
        if(this.stepPhase>1){ this.stepPhase=0; if(this.events.onStep) this.events.onStep('wall'); }
      }
      // اطلع فوق لو وصلت السطح
      if(p.y>=this.supportAt(p.x,p.z,p.y+1)-0.1 && this.supportAt(p.x,p.z,p.y+1)>0){
        this.mode='ground'; this.onGround=true;
      }
      // وصلت حرف الحيطة؟ اطلع على السطح بدل ما تفضل تتسلق للسما
      if(this.wallTop){
        if(p.y>=this.wallTop-0.3){
          p.y=this.wallTop+0.05;
          p.x-=n.x*1.9; p.z-=n.z*1.9;   // ادخل جوه السطح كفاية عشان يقف ثابت مش على الحرف
          this.mode='ground'; this.onGround=true; this.vel.set(0,0,0);
          this.wallTop=0;
          if(this.events.onStep) this.events.onStep('roof');
          return;
        }
        // حماية: لو عدى ارتفاع الحيطة بأي حال، سيب الحيطة
        if(p.y>this.wallTop+2){ this.mode='air'; this.onGround=false; this.wallTop=0; return; }
      }
      if(input.space){ this.detach(); this.tryAttach(); }
      return;
    }

    // جاذبية
    if(this.mode!=='ground') v.y-=G*dt;

    // التأرجح
    if(this.mode==='swing' && this.rope.active){
      const a=this.rope.anchor;
      // تقصير الخيط و انت نازل = سرعة، و تطويله و انت طالع
      if(v.y<-1) this.rope.len=Math.max(12,this.rope.len-11*dt);
      else this.rope.len=Math.min(40,this.rope.len+4*dt);
      // ضخّ مماسي: يزود السرعة في اتجاه الحركة
      const sp0=v.length();
      if(sp0>1){
        const tang=v.clone().normalize();
        v.addScaledVector(tang,(v.y<0?7.5:3.0)*dt);
      }
      // توجيه بالأيمن/شمال
      if(turn!==0) v.addScaledVector(right,turn*9*dt);
      // ممنوع يتعلّق ساكن: لو بطيء، دفعة للأمام
      const sp1=v.length();
      if(sp1<14) v.addScaledVector(fwd,(14-sp1)*1.6*dt+6*dt);
      if(sp1<5 && this.cool<=0){
        const toA=this.rope.anchor.clone().sub(this.pos);
        const aheadH=(toA.x*fwd.x+toA.z*fwd.z)/Math.max(1,Math.hypot(toA.x,toA.z));
        if(aheadH<0.45){ this.detach(); this.cool=0.12; }
      }
      p.addScaledVector(v,dt);
      const d=p.clone().sub(a); const dist=d.length();
      this.rope.taut=dist>this.rope.len;
      if(dist>this.rope.len){
        const n=d.divideScalar(dist);
        p.copy(a).addScaledVector(n,this.rope.len);
        const radial=v.dot(n);
        if(radial>0) v.addScaledVector(n,-radial);
      }
      // ضخّ الطاقة: زوّد السرعة المماسية شوية
      const speed=v.length();
      if(speed>0.1 && speed<48) v.multiplyScalar(1+0.05*dt);
    } else {
      // طيران حر
      if(input.forward) v.addScaledVector(fwd,13*dt);
      if(input.back) v.addScaledVector(fwd,-9*dt);
      if(input.dive) v.y-=22*dt;
      // ميل خفيف بالـA/D
      if(turn!==0) v.addScaledVector(right,turn*7*dt);
      v.multiplyScalar(1-AIR_DRAG*dt);
      p.addScaledVector(v,dt);
    }

    // تأرجح متسلسل: طول ما Space مضغوط، بيسيب الخيط في القمة و يرمي واحد جديد
    this.cool=Math.max(0,this.cool-dt);
    if(input.space && this.mode!=='wall'){
      if(this.rope.active){
        const past=p.y > this.rope.anchor.y-2.5;
        if(v.y>-0.5 && past && this.cool<=0){ this.detach(); this.cool=0.05; this.chain++; }
      } else if(this.cool<=0){
        this.tryAttach();
        this.cool=0.06;
      }
    }

    // الأرض/السطح
    const sup=this.supportAt(p.x,p.z,p.y+0.6);
    this.supportY=sup;
    if(p.y<=sup+0.02 && v.y<=0){
      if(this.mode!=='ground'){
        const impact=Math.abs(v.y);
        p.y=sup;
        v.y=0;
        if(this.mode==='swing' && this.rope.active){ this.rope.active=false; }
        this.mode='ground'; this.onGround=true;
        if(this.maxAirTime>1.2 || impact>14){ if(this.events.onLand) this.events.onLand(impact,this.maxAirTime); }
        this.airTime=0; this.maxAirTime=0;
      }
    }

    if(this.mode==='ground'){
      p.y=sup;
      // جري
      const flat=new THREE.Vector3(v.x,0,v.z);
      const sp=flat.length();
      if(input.forward){
        flat.addScaledVector(fwd,RUN_ACC*dt);
      } else if(input.back){
        flat.addScaledVector(fwd,-RUN_ACC*0.7*dt);
      }
      // احتكاك
      const fr=Math.max(0,1-6.5*dt);
      if(!input.forward && !input.back) flat.multiplyScalar(fr);
      if(flat.length()>RUN_MAX) flat.setLength(RUN_MAX);
      v.x=flat.x; v.z=flat.z;
      p.addScaledVector(v,dt);
      const spd=Math.hypot(v.x,v.z);
      this.speed=spd;
      if(spd>1.5){
        this.stepPhase+=dt*(2.2+spd*0.45);
        if(this.stepPhase>1){ this.stepPhase=0; if(this.events.onStep) this.events.onStep('roof'); }
      }
      // اقف على حرف السطح؟ لأ — تحقق من الدعم بعد الحركة
      const s2=this.supportAt(p.x,p.z,p.y+0.6);
      if(p.y>s2+0.35){ this.mode='air'; this.onGround=false; }
      else p.y=s2;
      // الحيطة: لو W و انت واقف جنب مبنى أعلى منك
      if(input.forward){
        const w=this.wallNear();
        if(w && w.h>p.y+2){ this.mode='wall'; this.wallNormal.copy(w.n); this.wallTop=w.h; this.vel.set(0,0,0); if(this.events.onWall) this.events.onWall(); }
      }
      return;
    }

    // في الهوا: شوف حيطة
    this.airTime+=dt; this.maxAirTime=Math.max(this.maxAirTime,this.airTime);
    if(!this.rope.active){
      this.resolveWalls(false);
      const w=this.wallNear();
      if(w && (input.forward||input.space) && w.h>p.y+1.5 && v.y<4){
        this.mode='wall'; this.wallNormal.copy(w.n); this.wallTop=w.h; this.vel.set(0,0,0);
        if(this.events.onWall) this.events.onWall();
      }
    } else {
      this.resolveWalls(false);
    }
    this.speed=v.length();
  }

  // جدار قريب: بيرجع {n, h} لو البطل لازق في واجهة
  wallNear(){
    const p=this.pos, list=this.city.near(p.x,p.z);
    const r=0.9;
    for(let i=0;i<list.length;i++){
      const b=list[i];
      if(p.y>b.h-0.2 || p.y<0) continue;
      const dx=p.x-b.x, dz=p.z-b.z;
      const hx=b.w/2, hz=b.d/2;
      if(Math.abs(dx)<hx+r && Math.abs(dz)<hz+r){
        const px=hx+r-Math.abs(dx), pz=hz+r-Math.abs(dz);
        if(px<pz) return {n:new THREE.Vector3(Math.sign(dx),0,0),h:b.h,b};
        return {n:new THREE.Vector3(0,0,Math.sign(dz)),h:b.h,b};
      }
    }
    return null;
  }

  // دفع البطل برّه المباني
  resolveWalls(soft){
    const p=this.pos, list=this.city.near(p.x,p.z), r=0.55;
    for(let i=0;i<list.length;i++){
      const b=list[i];
      if(p.y>b.h-0.15) continue;
      const dx=p.x-b.x, dz=p.z-b.z, hx=b.w/2+r, hz=b.d/2+r;
      if(Math.abs(dx)<hx && Math.abs(dz)<hz){
        const px=hx-Math.abs(dx), pz=hz-Math.abs(dz);
        if(px<pz){
          p.x=b.x+Math.sign(dx||1)*hx;
          if(this.vel.x*Math.sign(dx||1)<0) this.vel.x=0;
        } else {
          p.z=b.z+Math.sign(dz||1)*hz;
          if(this.vel.z*Math.sign(dz||1)<0) this.vel.z=0;
        }
      }
    }
    if(p.y<0){ p.y=0; if(this.vel.y<0) this.vel.y=0; }
  }
}
