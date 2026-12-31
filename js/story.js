import * as THREE from './three.module.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);

function makeMarker(color=0x5cf2c0){
  const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.2,0.09,6,24),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.85}));
  ring.rotation.x=-Math.PI/2; ring.position.y=0.15; g.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.5,1.4,26,10,1,true),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.10,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  beam.position.y=13; g.add(beam);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(2.2,0.06,6,24),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.5}));
  ring2.rotation.x=-Math.PI/2; ring2.position.y=3; g.add(ring2);
  g.userData={ring,beam,ring2};
  return g;
}
function makePerson(col=0x6b6f76, scale=1){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.22,0.8,4,8), new THREE.MeshStandardMaterial({color:col,roughness:.85}));
  body.position.y=0.85; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.16,10,8), new THREE.MeshStandardMaterial({color:0xc9a68a,roughness:.8}));
  head.position.y=1.45; g.add(head);
  const legs=new THREE.Mesh(new THREE.CapsuleGeometry(0.09,0.55,3,6), new THREE.MeshStandardMaterial({color:0x2b2f38,roughness:.9}));
  legs.position.set(0,0.35,0); legs.scale.set(1.5,1,1); g.add(legs);
  g.scale.setScalar(scale);
  return g;
}
function makeCar(color=0x14161c){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.75,4.3), new THREE.MeshStandardMaterial({color,roughness:.35,metalness:.5}));
  body.position.y=0.7; g.add(body);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.7,0.6,2.0), new THREE.MeshStandardMaterial({color:0x0c1018,roughness:.2,metalness:.3}));
  cab.position.set(0,1.32,-0.1); g.add(cab);
  const lightMat=new THREE.MeshBasicMaterial({color:0xfff2c8});
  [-0.62,0.62].forEach(x=>{
    const hl=new THREE.Mesh(new THREE.BoxGeometry(0.35,0.18,0.1),lightMat);
    hl.position.set(x,0.72,2.15); g.add(hl);
    const tl=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.16,0.08),new THREE.MeshBasicMaterial({color:0xff3a2a}));
    tl.position.set(x,0.75,-2.16); g.add(tl);
  });
  return g;
}

const LINES={
  intro:[
    ['radio','r01','الو… حد سامعني؟ … كويس. أنا مش هطوّل.'],
    ['radio','r02','فيه حاجة بتحصل الليلة في البلد دي، و انت الوحيد اللي فوق.'],
    ['hero','r03','مين معايا؟'],
    ['radio','r04','اسمي مش مهم. المهم إنك تسمع.'],
  ],
  m1:[
    ['radio','r05','فيه واحد خد شنطة ست عجوزة في شارع ٩ و جري.'],
    ['radio','r06','الحقه. متسيبوش يطلع من الشارع.'],
  ],
  m1done:[
    ['hero','r07','خدته.'],
    ['radio','r08','تمام… طالع فوق بقى. فيه حد واقف على سطح عمارة و مش قادر ينزل.'],
  ],
  m2:[
    ['radio','r09','العمارة اللي على شمالك، اللي سطحها فيه نور. الراجل واقف على الحرف.'],
  ],
  m2done:[
    ['radio','r10','شكراً… بص، أنا عارف إنك مش فاهم حاجة.'],
    ['radio','r11','بس لسه فيه عربية سودا جاية من ناحية النيل. لو وقفتها هتفهم.'],
  ],
  m3:[
    ['radio','r12','العربية بتهرب. لو سبقتها و نزلت قدامها، هتقف.'],
  ],
  m3done:[
    ['hero','r13','مين انت؟'],
    ['radio','r14','تعال. أنا فوق البرج اللي عليه النور الأخضر.'],
  ],
  final:[
    ['radio','r15','قربت… خلاص. اقعد.'],
    ['radio','r16','الراديو اللي هناك… ده راديوي أنا. من سنين.'],
  ],
};
export const VOICE_FILES=['r01','r02','r03','r04','r05','r06','r07','r08','r09','r10','r11','r12','r13','r14','r15','r16','r17'];

export class Story{
  constructor({scene,city,player,hero,audio,ui}){
    this.scene=scene; this.city=city; this.player=player; this.hero=hero; this.A=audio; this.ui=ui;
    this.mission=-1; this.timer=0; this.queue=[]; this.speaking=null; this.speakT=0;
    this.target=null;
    this.props={}; this.markers=[];
    this.done=false;
    this._subT=0;
  }

  say(who,file,text){
    this.queue.push({who,file,text});
  }
  playQueue(prefix){
    (LINES[prefix]||[]).forEach(([w,f,t])=>this.say(w,f,t));
  }

  spawnMarker(pos,color){
    const m=makeMarker(color); m.position.copy(pos); this.scene.add(m); this.markers.push(m); return m;
  }
  clearMarkers(){
    this.markers.forEach(m=>this.scene.remove(m));
    this.markers=[];
  }

  start(){
    this.A.radioBeep();
    this.playQueue('intro');
    this.mission=0; this.timer=0;
    this.ui.objective.innerHTML='<b>اسمع الراديو</b>';
    this.missionGoAt=6.5;
  }

  // ===== المهام =====
  startM1(){
    this.mission=1;
    const base=this.player.pos;
    // مبنى قريب لاختيار شارع
    const b=this.city.buildings.reduce((best,x)=>{
      const d=Math.hypot(x.x-base.x,x.z-base.z);
      return (d<best.d&&d>25)?{d,b:x}:best;
    },{d:1e9,b:null}).b;
    const start=V((b?b.x:0)+18, 0, (b?b.z:0)+24);
    const thief=makePerson(0x2b2b33,1); thief.position.copy(start); this.scene.add(thief);
    const bag=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.45,0.3),new THREE.MeshStandardMaterial({color:0x8a1f2a,roughness:.7}));
    bag.position.set(0.25,0.9,0.2); thief.add(bag);
    this.props.thief={obj:thief,dir:Math.random()>0.5?1:-1,t:0,speed:4.2};
    this.spawnMarker(start.clone().setY(0.2),0xff6b6b);
    this.ui.objective.innerHTML='<b>الحق الحرامي</b><br>خد الشنطة منه';
    this.target=start.clone();
    this.playQueue('m1');
  }

  startM2(){
    this.mission=2;
    const p=this.player.pos;
    const cands=this.city.buildings.filter(b=>b.h>22&&b.h<40&&Math.hypot(b.x-p.x,b.z-p.z)>40&&Math.hypot(b.x-p.x,b.z-p.z)<130);
    const b=cands[(Math.random()*cands.length)|0]||this.city.buildings[0];
    const pos=V(b.x+b.w*0.3, b.h+0.1, b.z+b.d*0.3);
    const man=makePerson(0x4a5a70,1); man.position.copy(pos); this.scene.add(man);
    this.props.man={obj:man,base:pos.clone()};
    this.spawnMarker(pos,0x8fd8ff);
    this.ui.objective.innerHTML='<b>واحد على السطح</b><br>اوصله قبل ما ينزل';
    this.target=pos.clone();
    this.playQueue('m2');
  }

  startM3(){
    this.mission=3;
    const p=this.player.pos;
    const start=V(p.x+40, 0, p.z+40);
    const car=makeCar(0x101218); car.position.copy(start); this.scene.add(car);
    const axis=Math.random()>0.5?'x':'z';
    this.props.car={obj:car,t:0,speed:16,axis,lane:axis==='x'?start.z:start.x,sign:1};
    this.spawnMarker(start.clone().setY(0.4),0xffd166);
    this.ui.objective.innerHTML='<b>عربية بتهرب</b><br>اقطع عليها الطريق';
    this.target=start.clone();
    this.playQueue('m3');
  }

  startFinal(){
    this.mission=4;
    // برج عالي بعيد شوية
    const p=this.player.pos;
    let best=null,bestScore=-1e9;
    for(const b of this.city.buildings){
      const d=Math.hypot(b.x-p.x,b.z-p.z);
      const score=b.h*0.6-Math.abs(d-140)*0.35;
      if(d>70&&d<230&&score>bestScore){bestScore=score;best=b;}
    }
    const b=best||this.city.buildings[0];
    const pos=V(b.x,b.h+0.1,b.z);
    this.spawnMarker(pos,0x5cf2c0);
    const tower=new THREE.Mesh(new THREE.CylinderGeometry(0.6,1.2,10,8),new THREE.MeshStandardMaterial({color:0x2c3a3a,roughness:.8}));
    tower.position.copy(pos).add(V(0,5,0)); this.scene.add(tower);
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.55,10,8),new THREE.MeshBasicMaterial({color:0x5cffb0}));
    lamp.position.copy(pos).add(V(0,10.4,0)); this.scene.add(lamp);
    const radio=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.45,0.4),new THREE.MeshStandardMaterial({color:0x2a2622,roughness:.7}));
    radio.position.copy(pos).add(V(1.2,0.3,0)); this.scene.add(radio);
    this.props.radio=radio; this.props.towerPos=pos.clone();
    this.ui.objective.innerHTML='<b>مصدر الإرسال</b><br>روح للبرج';
    this.target=pos.clone();
    this.A.radioBeep();
    this.say('radio','r14','تعال. أنا مستنيك.');
  }

  finish(){
    if(this.done) return; this.done=true;
    this.target=null;
    this.A.stopSpeech();
    this.A.playVoice('r17',false,1.0);
    const text='الراديو اللي على السطح مش بيبث. شغال على بطارية، و جواه شريط واحد بس — صوت اللي كان فوق قبلك، مسجّل قبل ما ينزل و ميرجعش.<br><br>'+
      '«لو سمعتني… أنا كنت زيك.»<br><br>'+
      '<span style="color:#5cf2c0">خلصت الليلة. القاهرة لسه تحت.</span>';
    if(window.__finishGame) window.__finishGame('آخر الليل',text);
    this.A.missionChime();
  }

  update(dt){
    if(this.done) return;   // بعد النهاية/الوضع الحر مفيش منطق قصة
    this.timer+=dt;
    // الحوار
    if(this.speaking){
      this.speakT-=dt;
      if(this.speakT<=0){ this.speaking=null; this.ui.sub.innerHTML=''; }
    } else if(this.queue.length){
      const line=this.queue.shift();
      const who=line.who==='radio'?'الراديو':'انت';
      this.ui.sub.innerHTML=`<span class="who">${who}</span>${line.text}`;
      if(line.who==='radio') this.A.radioBeep();
      const dur=this.A.playVoice(line.file, line.who==='radio', line.who==='radio'?0.92:1.0);
      this.speaking=line;
      this.speakT=(dur||Math.max(2.8,line.text.length*0.085))+0.55;
    }

    // الماركرات
    for(const m of this.markers){
      const u=m.userData;
      u.ring.rotation.z+=dt*1.2;
      u.ring2.position.y=1.5+Math.sin(this.timer*1.8)*1.1;
      u.ring2.rotation.z-=dt*0.8;
    }

    const p=this.player.pos;

    if(this.mission===0){
      // المهمة الأولى تبدأ و الراديو لسه شغال — اللاعب يقدر يتحرك بدل ما يستنى ٩٠ ثانية
      if(this.timer>this.missionGoAt){ this.startM1(); }
      return;
    }

    if(this.mission===1&&this.props.thief){
      const th=this.props.thief;
      th.t+=dt;
      const obj=th.obj;
      obj.position.x+=th.dir*th.speed*dt;
      obj.position.z+=Math.sin(th.t*1.4)*0.6*dt;
      obj.rotation.y=th.dir>0?Math.PI/2:-Math.PI/2;
      obj.position.y=0;
      if(Math.random()<0.01) th.dir*=-1;
      this.target.copy(obj.position).setY(0.5);
      this.markers.forEach(m=>m.position.copy(obj.position).setY(0.2));
      if(p.distanceTo(obj.position)<2.6){
        this.scene.remove(obj); this.props.thief=null;
        this.clearMarkers(); this.A.missionChime();
        this.playQueue('m1done');
        this.mission=10; this.timer=0;
      }
      return;
    }

    if(this.mission===2&&this.props.man){
      const man=this.props.man.obj;
      man.rotation.y=Math.sin(this.timer*0.8)*0.5;
      if(p.distanceTo(man.position)<3.2){
        this.scene.remove(man); this.props.man=null;
        this.clearMarkers(); this.A.missionChime();
        this.playQueue('m2done');
        this.mission=11; this.timer=0;
      }
      return;
    }

    if(this.mission===3&&this.props.car){
      const c=this.props.car, obj=c.obj;
      c.t+=dt;
      const d=c.t*c.speed;
      if(c.axis==='x'){ obj.position.set(obj.position.x+Math.cos(c.t*0.06)*c.speed*dt, 0, c.lane+Math.sin(c.t*0.5)*3); obj.rotation.y=Math.PI/2; }
      else { obj.position.set(c.lane+Math.sin(c.t*0.5)*3, 0, obj.position.z+Math.cos(c.t*0.06)*c.speed*dt); obj.rotation.y=0; }
      this.target.copy(obj.position).setY(0.8);
      this.markers.forEach(m=>m.position.copy(obj.position).setY(0.4));
      const dh=Math.hypot(p.x-obj.position.x,p.z-obj.position.z);
      if(dh<5.5 && Math.abs(p.y-obj.position.y)<7){
        this.scene.remove(obj); this.props.car=null;
        this.clearMarkers(); this.A.missionChime();
        this.playQueue('m3done');
        this.mission=12; this.timer=0;
      }
      return;
    }

    if(this.mission===4){
      if(p.distanceTo(this.props.towerPos)<4.5 && !this.done){
        this.playQueue('final');
        this.mission=13; this.timer=0;
      }
      return;
    }

    // انتقالات بعد الحوار
    if(this.mission===10 && !this.queue.length && !this.speaking){ this.startM2(); }
    if(this.mission===11 && !this.queue.length && !this.speaking){ this.startM3(); }
    if(this.mission===12 && !this.queue.length && !this.speaking){ this.startFinal(); }
    if(this.mission===13 && !this.queue.length && !this.speaking){ this.finish(); }
  }
}
