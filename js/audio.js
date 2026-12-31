// الصوت كله متولّد بالكود — مفيش ملفات
let ctx=null, master=null, windGain=null, windFilter=null, ambGain=null, started=false;
const noiseBufs={};

function makeNoise(sec, brown){
  const sr=ctx.sampleRate, len=Math.floor(sr*sec), b=ctx.createBuffer(1,len,sr), d=b.getChannelData(0);
  let last=0;
  for(let i=0;i<len;i++){
    const w=Math.random()*2-1;
    if(brown){ last=(last+0.02*w)/1.02; d[i]=last*3.2; } else d[i]=w;
  }
  return b;
}

export function initAudio(){
  if(started) return;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC) return;
  ctx=new AC(); started=true;
  master=ctx.createGain(); master.gain.value=0.9;
  const comp=ctx.createDynamicsCompressor();
  comp.threshold.value=-16; comp.ratio.value=4;
  master.connect(comp); comp.connect(ctx.destination);
  noiseBufs.white=makeNoise(2,false); noiseBufs.brown=makeNoise(4,true);

  // رياح
  const src=ctx.createBufferSource(); src.buffer=noiseBufs.white; src.loop=true;
  windFilter=ctx.createBiquadFilter(); windFilter.type='bandpass'; windFilter.frequency.value=420; windFilter.Q.value=0.7;
  windGain=ctx.createGain(); windGain.gain.value=0.0;
  src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); src.start();

  // زحمة المدينة
  const tsrc=ctx.createBufferSource(); tsrc.buffer=noiseBufs.brown; tsrc.loop=true;
  const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=320;
  ambGain=ctx.createGain(); ambGain.gain.value=0.0;
  tsrc.connect(lp); lp.connect(ambGain); ambGain.connect(master); tsrc.start();
  ambGain.gain.setTargetAtTime(0.16,ctx.currentTime,1.5);
  scheduleHorns();
  if(ctx.resume) ctx.resume();
}

function env(g,t0,a,d,peak){
  g.gain.cancelScheduledValues(t0);
  g.gain.setValueAtTime(0.0001,t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002,peak),t0+a);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+a+d);
}

export function setWind(speed, height){
  if(!ctx||!windGain) return;
  const s=Math.min(speed,60);
  const g=Math.min(0.5,Math.pow(s/60,1.4)*0.42)+Math.min(0.12,height/900);
  windGain.gain.setTargetAtTime(g,ctx.currentTime,0.18);
  windFilter.frequency.setTargetAtTime(300+s*22,ctx.currentTime,0.2);
}
export function setAmbient(v){ if(ctx&&ambGain) ambGain.gain.setTargetAtTime(v,ctx.currentTime,1.2); }

export function thwip(){
  if(!ctx) return;
  const t=ctx.currentTime, s=ctx.createBufferSource(); s.buffer=noiseBufs.white;
  const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=6;
  bp.frequency.setValueAtTime(2600,t); bp.frequency.exponentialRampToValueAtTime(700,t+0.16);
  const g=ctx.createGain(); env(g,t,0.004,0.15,0.5);
  s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t+0.25);
}
export function attachTick(){
  if(!ctx) return;
  const t=ctx.currentTime, o=ctx.createOscillator(), g=ctx.createGain();
  o.type='square'; o.frequency.setValueAtTime(680,t); o.frequency.exponentialRampToValueAtTime(240,t+0.06);
  env(g,t,0.002,0.06,0.16); o.connect(g); g.connect(master); o.start(t); o.stop(t+0.1);
}
export function releaseWhoosh(power){
  if(!ctx) return;
  const t=ctx.currentTime, s=ctx.createBufferSource(); s.buffer=noiseBufs.white;
  const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=1.4;
  bp.frequency.setValueAtTime(900,t); bp.frequency.exponentialRampToValueAtTime(260,t+0.35);
  const g=ctx.createGain(); env(g,t,0.01,0.34,Math.min(0.4,0.12+power*0.02));
  s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t+0.5);
}
export function thud(power){
  if(!ctx) return;
  const t=ctx.currentTime;
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type='sine'; o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(38,t+0.28);
  env(g,t,0.004,0.32,Math.min(0.85,0.2+power*0.05)); o.connect(g); g.connect(master); o.start(t); o.stop(t+0.45);
  const s=ctx.createBufferSource(); s.buffer=noiseBufs.white;
  const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900;
  const g2=ctx.createGain(); env(g2,t,0.002,0.2,Math.min(0.5,0.1+power*0.03));
  s.connect(lp); lp.connect(g2); g2.connect(master); s.start(t); s.stop(t+0.3);
}
export function step(surface){
  if(!ctx) return;
  const t=ctx.currentTime, s=ctx.createBufferSource(); s.buffer=noiseBufs.white;
  const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=1.2;
  bp.frequency.value=surface==='metal'?1400:760;
  const g=ctx.createGain(); env(g,t,0.001,0.07,0.09);
  s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t+0.12);
}
export function horn(){
  if(!ctx) return;
  const t=ctx.currentTime, o=ctx.createOscillator(), o2=ctx.createOscillator(), g=ctx.createGain();
  const base=300+Math.random()*260;
  o.type='sawtooth'; o.frequency.value=base; o2.type='sawtooth'; o2.frequency.value=base*1.26;
  const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=base*1.6; bp.Q.value=2.5;
  const dur=0.18+Math.random()*0.5;
  env(g,t,0.02,dur,0.05);
  o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(master);
  o.start(t); o2.start(t); o.stop(t+dur+0.2); o2.stop(t+dur+0.2);
}
function scheduleHorns(){
  const delay=1200+Math.random()*4200;
  setTimeout(()=>{ if(ctx&&ctx.state!=='suspended') horn(); scheduleHorns(); },delay);
}
export function radioBeep(){
  if(!ctx) return;
  const t=ctx.currentTime;
  [0,0.09,0.19].forEach((d,i)=>{
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.value=i===2?1500:1000;
    env(g,t+d,0.005,0.06,0.07); o.connect(g); g.connect(master); o.start(t+d); o.stop(t+d+0.1);
  });
}
export function pickup(){
  if(!ctx) return;
  const t=ctx.currentTime;
  [880,1320].forEach((f,i)=>{
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(f,t+i*0.07);
    o.frequency.exponentialRampToValueAtTime(f*1.5,t+i*0.07+0.12);
    env(g,t+i*0.07,0.005,0.18,0.10); o.connect(g); g.connect(master); o.start(t+i*0.07); o.stop(t+i*0.07+0.25);
  });
}

export function missionChime(){
  if(!ctx) return;
  const t=ctx.currentTime;
  [523,659,784,1046].forEach((f,i)=>{
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='triangle'; o.frequency.value=f;
    env(g,t+i*0.11,0.01,0.5,0.12); o.connect(g); g.connect(master); o.start(t+i*0.11); o.stop(t+i*0.11+0.7);
  });
}

// ===== أصوات الحوار (ملفات wav) =====
const voiceBuf={};
let voiceSources=[];
export async function preloadVoices(names){
  if(!ctx) return 0;
  let n=0;
  for(const name of names){
    if(voiceBuf[name]) continue;
    try{
      const r=await fetch('audio/'+name+'.wav');
      if(!r.ok) continue;
      const ab=await r.arrayBuffer();
      voiceBuf[name]=await ctx.decodeAudioData(ab);
      n++;
    }catch(e){}
  }
  return n;
}
export function voiceReady(name){ return !!voiceBuf[name]; }
export function playVoice(name, radio, vol){
  if(!ctx||!voiceBuf[name]) return 0;
  const b=voiceBuf[name];
  const src=ctx.createBufferSource(); src.buffer=b;
  const g=ctx.createGain(); g.gain.value=(vol===undefined?1:vol);
  let node=src;
  if(radio){
    const hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=430;
    const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=3100;
    const pk=ctx.createBiquadFilter(); pk.type='peaking'; pk.frequency.value=1900; pk.gain.value=5;
    src.connect(hp); hp.connect(lp); lp.connect(pk); node=pk;
    const ns=ctx.createBufferSource(); ns.buffer=noiseBufs.white; ns.loop=true;
    const nf=ctx.createBiquadFilter(); nf.type='bandpass'; nf.frequency.value=2300; nf.Q.value=0.7;
    const ng=ctx.createGain(); ng.gain.value=0.025;
    ns.connect(nf); nf.connect(ng); ng.connect(g);
    ns.start(); ns.stop(ctx.currentTime+b.duration+0.15);
    voiceSources.push(ns);
  }
  node.connect(g); g.connect(master);
  src.start();
  voiceSources.push(src);
  return b.duration;
}
export function stopVoice(){
  voiceSources.forEach(s=>{ try{ s.stop(); }catch(e){} });
  voiceSources=[];
}
// صوت الراديو — بيستخدم أصوات المتصفح العربية لو موجودة، و الترجمة على الشاشة دايماً
let arVoice=null, voicesReady=false;
function pickVoice(){
  if(!('speechSynthesis' in window)) return null;
  const vs=speechSynthesis.getVoices()||[];
  const ar=vs.filter(v=>/ar/i.test(v.lang));
  if(!ar.length) return null;
  const eg=ar.find(v=>/ar[-_]EG/i.test(v.lang));
  return eg||ar[0];
}
export function initVoice(){
  if(!('speechSynthesis' in window)) return;
  pickVoice();
  speechSynthesis.onvoiceschanged=()=>{ arVoice=pickVoice(); voicesReady=true; };
  arVoice=pickVoice();
}
export function speak(text, pitch=1.0, rate=1.0){
  if(!('speechSynthesis' in window)) return;
  try{
    if(!arVoice) arVoice=pickVoice();
    if(!arVoice) return;
    const u=new SpeechSynthesisUtterance(text);
    u.voice=arVoice; u.lang=arVoice.lang; u.pitch=pitch; u.rate=rate; u.volume=0.95;
    speechSynthesis.speak(u);
  }catch(e){}
}
export function stopSpeech(){ try{ speechSynthesis.cancel(); }catch(e){} stopVoice(); }
export function audioReady(){ return started; }
