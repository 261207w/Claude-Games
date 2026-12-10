// ===== Chiptune audio (WebAudio, no files) =====
const Audio = {
  ctx:null, master:null, musicGain:null, sfxGain:null, track:null, timer:null, step:0, nextTime:0,
  musicOn:true, sfxOn:true,
  init(){
    if(this.ctx) { if(this.ctx.state==='suspended') this.ctx.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    this.ctx=new AC(); this.master=this.ctx.createGain(); this.master.gain.value=0.5; this.master.connect(this.ctx.destination);
    this.musicGain=this.ctx.createGain(); this.musicGain.gain.value=this.musicOn?0.32:0; this.musicGain.connect(this.master);
    this.sfxGain=this.ctx.createGain(); this.sfxGain.gain.value=this.sfxOn?0.5:0; this.sfxGain.connect(this.master);
    const len=this.ctx.sampleRate*0.5; this.noise=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const d=this.noise.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    if(this.want) this.play(this.want,true);
  },
  setMusic(on){ this.musicOn=on; if(this.musicGain) this.musicGain.gain.value=on?0.32:0; },
  setSfx(on){ this.sfxOn=on; if(this.sfxGain) this.sfxGain.gain.value=on?0.5:0; },
  tone(freq,t,dur,type,vol,dest,slide){
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t); if(slide) o.frequency.linearRampToValueAtTime(slide,t+dur);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+0.008); g.gain.setValueAtTime(vol,t+dur*0.7); g.gain.linearRampToValueAtTime(0,t+dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+0.02);
  },
  hit(t,vol,dest,hp){
    const s=this.ctx.createBufferSource(); s.buffer=this.noise; const g=this.ctx.createGain(); const f=this.ctx.createBiquadFilter();
    f.type=hp?'highpass':'lowpass'; f.frequency.value=hp?6000:900;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+(hp?0.05:0.12));
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t+0.15);
  },
  // tracks: tempo (steps/sec), lead/bass strings of note tokens separated by spaces; '.' rest, '-' hold
  play(name,force){
    this.want=name;
    if(!this.ctx) return;
    if(this.track===name && !force) return;
    this.track=name; this.step=0; this.nextTime=this.ctx.currentTime+0.05;
    clearInterval(this.timer);
    const T=TRACKS[name]; if(!T){ return; }
    const parse=s=>s.trim().split(/\s+/);
    const lead=parse(T.lead), bass=parse(T.bass), drum=T.drum?parse(T.drum):null;
    const len=lead.length, dt=1/T.tempo;
    this.timer=setInterval(()=>{
      if(this.track!==name) return;
      while(this.nextTime < this.ctx.currentTime+0.2){
        const i=this.step%len, t=this.nextTime;
        const holdLen=(arr,i)=>{ let n=1; while(arr[(i+n)%arr.length]==='-' && n<16) n++; return n; };
        const ln=lead[i]; if(ln!=='.'&&ln!=='-') this.tone(noteFreq(ln),t,dt*holdLen(lead,i)*0.92,T.wave||'square',0.10,this.musicGain);
        const bn=bass[i%bass.length]; if(bn!=='.'&&bn!=='-') this.tone(noteFreq(bn),t,dt*holdLen(bass,i%bass.length)*0.9,'triangle',0.22,this.musicGain);
        if(drum){ const d=drum[i%drum.length]; if(d==='k') this.tone(140,t,0.08,'sine',0.35,this.musicGain,50); else if(d==='h') this.hit(t,0.06,this.musicGain,true); else if(d==='s') this.hit(t,0.18,this.musicGain); }
        this.step++; this.nextTime+=dt;
        if(T.once && this.step>=len){ this.track=null; clearInterval(this.timer); if(T.then) setTimeout(()=>this.play(T.then),dt*1000); return; }
      }
    },40);
  },
  stop(){ this.track=null; this.want=null; clearInterval(this.timer); },
  sfx(name){
    if(!this.ctx||!this.sfxOn) return; const t=this.ctx.currentTime, D=this.sfxGain;
    switch(name){
      case 'blip': this.tone(880,t,0.04,'square',0.15,D); break;
      case 'select': this.tone(660,t,0.05,'square',0.15,D); this.tone(990,t+0.05,0.06,'square',0.15,D); break;
      case 'back': this.tone(520,t,0.05,'square',0.13,D); this.tone(390,t+0.05,0.06,'square',0.13,D); break;
      case 'bump': this.tone(90,t,0.08,'square',0.2,D,60); break;
      case 'door': this.hit(t,0.25,D); this.tone(200,t,0.12,'triangle',0.3,D,120); break;
      case 'hit': this.hit(t,0.5,D); this.tone(160,t,0.1,'square',0.2,D,60); break;
      case 'super': this.hit(t,0.6,D); this.tone(300,t,0.08,'square',0.25,D,80); this.hit(t+0.09,0.5,D); break;
      case 'weak': this.hit(t,0.3,D); break;
      case 'faint': this.tone(600,t,0.5,'square',0.2,D,80); break;
      case 'throw': this.tone(300,t,0.3,'triangle',0.25,D,900); break;
      case 'wobble': this.tone(220,t,0.08,'square',0.18,D,180); this.tone(180,t+0.1,0.08,'square',0.18,D,220); break;
      case 'catch': [523,659,784,1047].forEach((f,i)=>this.tone(f,t+i*0.09,0.12,'square',0.18,D)); break;
      case 'break': this.tone(800,t,0.2,'square',0.2,D,200); this.hit(t,0.3,D,true); break;
      case 'heal': [523,659,784,659,784,1047].forEach((f,i)=>this.tone(f,t+i*0.11,0.14,'triangle',0.3,D)); break;
      case 'levelup': [523,659,784,1047,784,1047].forEach((f,i)=>this.tone(f,t+i*0.07,0.1,'square',0.16,D)); break;
      case 'item': [784,988,1175,1568].forEach((f,i)=>this.tone(f,t+i*0.08,0.12,'square',0.16,D)); break;
      case 'unlock': [659,784,988,1319,1568].forEach((f,i)=>this.tone(f,t+i*0.06,0.16,'square',0.14,D)); this.tone(2093,t+0.32,0.3,'triangle',0.2,D); break;
      case 'alert': this.tone(1200,t,0.06,'square',0.2,D); this.tone(1600,t+0.07,0.12,'square',0.2,D); break;
      case 'run': this.tone(400,t,0.25,'triangle',0.25,D,1200); break;
      case 'buff': this.tone(400,t,0.2,'square',0.15,D,900); break;
      case 'debuff': this.tone(900,t,0.2,'square',0.15,D,300); break;
      case 'evolve': for(let i=0;i<12;i++) this.tone(400+i*60,t+i*0.08,0.1,'triangle',0.25,D); break;
      case 'save': this.tone(784,t,0.08,'square',0.15,D); this.tone(1047,t+0.1,0.15,'square',0.15,D); break;
    }
  }
};
const NOTE_IDX={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
function noteFreq(n){ const m=n.match(/^([A-G]#?)(\d)$/); if(!m) return 440; const midi=12*(+m[2]+1)+NOTE_IDX[m[1]]; return 440*Math.pow(2,(midi-69)/12); }

const TRACKS = {
  title:{tempo:7, lead:'E5 - G5 - A5 - B5 A5 G5 - E5 - D5 - E5 - - - C5 - E5 - G5 - A5 G5 E5 - D5 - C5 - D5 - - - E5 - G5 - A5 - B5 A5 G5 - E5 - D5 - E5 - G5 - A5 - G5 E5 D5 - C5 - D5 - C5 - - -',
    bass:'C3 - - - G3 - - - A2 - - - E3 - - - F2 - - - C3 - - - G2 - - - G3 - - -', drum:'k . h . s . h . k . h . s . h h'},
  town:{tempo:6.5, lead:'C5 - E5 G5 - E5 F5 - A5 - G5 - E5 - - - D5 - F5 A5 - F5 E5 - G5 - E5 - C5 - - - C5 - E5 G5 - E5 F5 - A5 - C6 - B5 A5 G5 - F5 - E5 - D5 - G5 - C5 - - - - - . .',
    bass:'C3 - G3 - A2 - E3 - F2 - C3 - G2 - B2 -', drum:'k . h . s . h . '},
  home:{tempo:5, lead:'E5 - D5 - C5 - - - G4 - A4 - C5 - - - D5 - E5 - D5 - C5 - A4 - G4 - - - - - E5 - D5 - C5 - - - G4 - A4 - C5 - - - D5 - C5 - A4 - C5 - - - - - - -',
    bass:'C3 - - - A2 - - - F2 - - - G2 - - -', wave:'triangle'},
  route:{tempo:8, lead:'G4 - C5 D5 E5 - G5 - E5 - D5 C5 D5 - - - A4 - D5 E5 F5 - A5 - G5 - F5 E5 D5 - - - G4 - C5 D5 E5 - G5 - A5 - G5 E5 D5 - C5 - D5 - E5 - C5 - - - - - - - . . . .',
    bass:'C3 . C3 G2 C3 . C3 G2 F2 . F2 C3 G2 . G2 D3', drum:'k h s h k h s h k h s h k k s h'},
  forest:{tempo:6, lead:'A4 - C5 - E5 - - - D5 - C5 - B4 - - - G4 - B4 - D5 - - - C5 - B4 - A4 - - - A4 - C5 - E5 - A5 - G5 - E5 - D5 - - - E5 - D5 - C5 - B4 - A4 - - - - - - -',
    bass:'A2 - E3 - A2 - E3 - G2 - D3 - G2 - D3 - F2 - C3 - F2 - C3 - E2 - B2 - E2 - B2 -', drum:'k . . h . . s . k . . h . . s h', wave:'triangle'},
  hearth:{tempo:6, lead:'C5 E5 G5 C6 - - G5 - A5 - G5 - E5 - - - F5 A5 C6 F6 - - C6 - D6 - C6 - G5 - - - C5 E5 G5 C6 - - G5 - A5 - G5 - E5 - C5 - D5 - E5 - D5 - C5 - - - - - - -',
    bass:'C3 - - - E3 - - - F2 - - - G2 - - -'},
  hall:{tempo:8, lead:'E5 - E5 - G5 - E5 - D5 - C5 - D5 - - - E5 - E5 - G5 - A5 - G5 - E5 - D5 - - - C5 - C5 - E5 - C5 - B4 - A4 - B4 - - - C5 - E5 - D5 - B4 - C5 - - - - - - -',
    bass:'A2 . A2 . E3 . A2 . G2 . G2 . D3 . G2 . F2 . F2 . C3 . F2 . E2 . E2 . B2 . E2 .', drum:'k h k h s h k h'},
  battle:{tempo:10, lead:'E5 E5 . E5 . C5 E5 . G5 - - - G4 - - - C5 . . G4 . . E4 . . A4 . B4 . A#4 A4 . G4 E5 G5 A5 . F5 G5 . E5 . C5 D5 B4 . . . C5 . . G4 . . E4 . . A4 . B4 . A#4 A4 . . .',
    bass:'C3 . C3 C4 C3 . C3 C4 G2 . G2 G3 G2 . G2 G3 A2 . A2 A3 A2 . A2 A3 F2 . F2 F3 G2 . G2 G3', drum:'k h s h k k s h'},
  trainer:{tempo:11, lead:'A4 C5 E5 A5 G5 E5 C5 E5 G4 B4 D5 G5 F5 D5 B4 D5 F4 A4 C5 F5 E5 C5 A4 C5 E4 G#4 B4 E5 D5 B4 G#4 B4 A4 . A5 . G5 . E5 . F5 . E5 . D5 . C5 . D5 . C5 . B4 . G4 . A4 - - - E4 - - -',
    bass:'A2 A2 A3 A2 G2 G2 G3 G2 F2 F2 F3 F2 E2 E2 E3 E2', drum:'k h s h k h s s'},
  victory:{tempo:8, once:true, then:null, lead:'C5 E5 G5 C6 - - G5 C6 - - - - D6 C6 B5 C6 - - - - . . . .', bass:'C3 - - - - - G2 C3 - - - - G2 - - C3 - - - - . . . .'},
};
