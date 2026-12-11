/* ---------- audio ---------- */
const A={c:null};
function audioInit(){
  if(A.c){if(A.c.state==='suspended')A.c.resume();return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  const a=A.c=new C();
  A.master=a.createGain();A.master.connect(a.destination);
  A.amb=a.createGain();A.amb.connect(A.master);
  A.fx=a.createGain();A.fx.connect(A.master);
  const nb=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=nb.getChannelData(0);let b0=0,b1=0,b2=0;
  for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b0=0.99765*b0+w*0.099046;b1=0.963*b1+w*0.2965164;b2=0.57*b2+w*1.0526913;d[i]=(b0+b1+b2+w*0.1848)*0.16}
  A.noise=nb;
  const loop=()=>{const s=a.createBufferSource();s.buffer=nb;s.loop=true;s.start();return s};
  // rain bed
  {const s=loop(),hp=a.createBiquadFilter(),lp=a.createBiquadFilter(),g=a.createGain();hp.type='highpass';hp.frequency.value=500;lp.type='lowpass';lp.frequency.value=6000;g.gain.value=0.22;s.connect(hp);hp.connect(lp);lp.connect(g);g.connect(A.amb);A.rainG=g}
  // engine
  {const o=a.createOscillator(),o2=a.createOscillator(),lp=a.createBiquadFilter(),g=a.createGain(),lfo=a.createOscillator(),lg=a.createGain();
   o.type='sawtooth';o.frequency.value=41;o2.type='square';o2.frequency.value=20.6;lp.type='lowpass';lp.frequency.value=150;g.gain.value=0.05;
   lfo.frequency.value=3.1;lg.gain.value=0.015;lfo.connect(lg);lg.connect(g.gain);o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(A.amb);o.start();o2.start();lfo.start();A.eng=o;A.eng2=o2;A.engF=lp}
  // wipe hiss
  {const s=loop(),bp=a.createBiquadFilter(),g=a.createGain();bp.type='bandpass';bp.frequency.value=1600;bp.Q.value=0.9;g.gain.value=0;s.connect(bp);bp.connect(g);g.connect(A.fx);A.wipeG=g;A.wipeF=bp}
  sfx.apply();
}
let squeakAt=0;
const sfx={
  apply(){if(!A.c)return;const t=A.c.currentTime;A.master.gain.setTargetAtTime(settings.sound?0.9:0,t,0.05);A.amb.gain.setTargetAtTime(settings.ambience?1:0,t,0.2)},
  duck(on){if(!A.c)return;A.amb.gain.setTargetAtTime(on?0.35*(settings.ambience?1:0):(settings.ambience?1:0),A.c.currentTime,0.2)},
  suspend(h){if(!A.c)return;if(h)A.c.suspend();else A.c.resume()},
  tone(f,t0,dur,type,vol,f2){if(!A.c)return;const a=A.c,o=a.createOscillator(),g=a.createGain(),t=a.currentTime+t0;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(A.fx);o.start(t);o.stop(t+dur+0.05)},
  squeak(){if(!A.c)return;const now=performance.now();if(now-squeakAt<130)return;squeakAt=now;const a=A.c,t=a.currentTime;
    const o=a.createOscillator(),g=a.createGain(),v=a.createOscillator(),vg=a.createGain();o.type='triangle';const f=950+Math.random()*700;
    o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*(1.1+Math.random()*0.25),t+0.11);v.frequency.value=38+Math.random()*20;vg.gain.value=f*0.04;v.connect(vg);vg.connect(o.frequency);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.035,t+0.02);g.gain.linearRampToValueAtTime(0.0,t+0.13);o.connect(g);g.connect(A.fx);o.start(t);v.start(t);o.stop(t+0.16);v.stop(t+0.16)},
  spot(n){const base=[659,784,988][Math.min(2,n-1)]||659;this.tone(base,0,0.5,'sine',0.13);this.tone(base*1.5,0.07,0.6,'sine',0.08);this.tone(base*2,0.14,0.7,'sine',0.04)},
  nope(){this.tone(220,0,0.22,'sine',0.11,150)},
  soft(){this.tone(330,0,0.15,'triangle',0.05,300)},
  ding(){this.tone(1568,0,0.6,'sine',0.09);this.tone(2352,0,0.4,'sine',0.03)},
  rare(){[784,988,1175,1568].forEach((f,i)=>this.tone(f,i*0.09,0.7,'sine',0.09))},
  bell(){for(const t0 of [0,0.32]){this.tone(1568,t0,0.7,'sine',0.11);this.tone(3920,t0,0.3,'sine',0.03);this.tone(2352,t0,0.5,'sine',0.04)}},
  line(){[523,659,784,1047].forEach((f,i)=>this.tone(f,i*0.07,0.5,'triangle',0.08))},
  full(){[523,659,784,1047,1319,1568].forEach((f,i)=>{this.tone(f,i*0.08,0.8,'triangle',0.08);this.tone(f*2,i*0.08+0.02,0.4,'sine',0.03)});this.bell()},
  boop(){const f=420+Math.random()*260;this.tone(f,0,0.14,'sine',0.07,f*1.5)},
  buy(){this.tone(1319,0,0.12,'square',0.04);this.tone(1760,0.08,0.3,'sine',0.08);this.tone(2637,0.12,0.25,'sine',0.03)},
  firework(dl){if(!A.c)return;const a=A.c,t=a.currentTime+dl+0.45;const s=a.createBufferSource(),lp=a.createBiquadFilter(),g=a.createGain();s.buffer=A.noise;lp.type='lowpass';lp.frequency.value=220;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.5,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+0.7);s.connect(lp);lp.connect(g);g.connect(A.fx);s.start(t,Math.random());s.stop(t+0.8);
    for(let k=0;k<7;k++)this.tone(2400+Math.random()*2400,dl+0.7+k*0.09+Math.random()*0.05,0.04,'square',0.008)},
  whoosh(){if(!A.c)return;const a=A.c,s=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=A.noise;bp.type='bandpass';bp.Q.value=0.7;
    bp.frequency.setValueAtTime(300,t);bp.frequency.linearRampToValueAtTime(900,t+1.4);bp.frequency.linearRampToValueAtTime(250,t+3.2);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.3,t+1.5);g.gain.linearRampToValueAtTime(0,t+3.4);
    s.connect(bp);bp.connect(g);g.connect(A.fx);s.start(t,Math.random());s.stop(t+3.5);this.tone(55,0,3,'sawtooth',0.02,48)},
  twinkle(){[2093,2637,3136,4186].forEach((f,i)=>this.tone(f,i*0.06,0.5,'sine',0.025))},
  ask(){this.tone(523,0,0.18,'sine',0.06);this.tone(659,0.12,0.25,'sine',0.06)},
  doors(){if(!A.c)return;const a=A.c,s=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=A.noise;bp.type='bandpass';bp.frequency.value=900;bp.Q.value=2;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.18,t+0.05);g.gain.linearRampToValueAtTime(0,t+0.5);s.connect(bp);bp.connect(g);g.connect(A.fx);s.start(t,Math.random());s.stop(t+0.6)},
  breath(){if(!A.c)return;const a=A.c,s=a.createBufferSource(),lp=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=A.noise;lp.type='lowpass';lp.frequency.value=700;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.16,t+0.45);g.gain.linearRampToValueAtTime(0,t+1.5);s.connect(lp);lp.connect(g);g.connect(A.fx);s.start(t,Math.random());s.stop(t+1.6)}
};
function updateAudio(dt){
  if(!A.c)return;const t=A.c.currentTime;
  const sp=wipeSpeed/Math.max(dt,0.001);wipeSpeed=0;
  A.wipeG.gain.setTargetAtTime(clamp(sp/1800,0,1)*0.22,t,0.04);A.wipeF.frequency.setTargetAtTime(900+clamp(sp,0,3000)*0.7,t,0.05);
  if(A.rainG&&world.legs.length){const w=legAt(cam+W/2).wx;A.rainG.gain.setTargetAtTime({drizzle:0.13,rain:0.22,downpour:0.36,snow:0.05}[w]||0.2,t,1.5)}
  const rev=0.82+clamp(vel/(SEGW/6.5),0,1.4)*0.45;A.eng.frequency.setTargetAtTime(41*rev,t,0.3);A.eng2.frequency.setTargetAtTime(20.6*rev,t,0.3);A.engF.frequency.setTargetAtTime(150*rev,t,0.3);
}

