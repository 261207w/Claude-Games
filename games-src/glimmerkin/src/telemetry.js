// ===== Anonymous gameplay data (only inside a Claude artifact; nothing is sent from the website) =====
// One document per play session in collection "plays": a random id, no names. Used for reviews.
const Tele = {
  db:null, id:null, dirty:false, d:null, busy:false,
  init(){
    this.id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    this.d={ v:VERSION, started:new Date().toISOString(), secs:0, screen:[innerWidth,innerHeight], coarse:matchMedia('(pointer:coarse)').matches,
      input:{key:0,touch:0,mouse:0}, maps:{}, steps:0, battles:{wild:0,trainer:0,won:0,lost:0,ran:0,caught:0}, enc:{}, catches:{}, faints:{},
      losses:[], milestones:{}, starter:null, party:[], shellChanges:0, menus:{}, lastMap:null, lastSpot:null, events:[] };
    try{ if(window.claude && claude.use) claude.use('db').then(db=>{ this.db=db; }).catch(()=>{}); }catch(e){}
    setInterval(()=>this.flush(),45000);
    addEventListener('pagehide',()=>this.flush());
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) this.flush(); });
    addEventListener('keydown',()=>this.d.input.key++,true);
    addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse') this.d.input.mouse++; else this.d.input.touch++; },true);
  },
  ev(type,info){ if(!this.d) return; this.dirty=true; const D=this.d;
    if(S){ D.secs=Math.round(S.time||0); D.steps=S.stats.steps; D.lastMap=S.map; D.lastSpot=[S.x,S.y]; D.starter=S.flags.starter||null; D.party=S.party.map(m=>m.id+':'+m.lvl); }
    switch(type){
      case 'map': D.maps[info]=(D.maps[info]||0)+1; break;
      case 'battle': D.battles[info.kind]++; if(info.kind==='wild') D.enc[info.id]=(D.enc[info.id]||0)+1; break;
      case 'result': if(info.r==='win') D.battles.won++; if(info.r==='lose'){ D.battles.lost++; D.losses.push([S&&S.map,info.vs,info.lvl]); if(D.losses.length>30) D.losses.shift(); } if(info.r==='run') D.battles.ran++; if(info.r==='catch'){ D.battles.caught++; D.catches[info.vs]=(D.catches[info.vs]||0)+1; } break;
      case 'faint': D.faints[S.map]=(D.faints[S.map]||0)+1; break;
      case 'milestone': if(!D.milestones[info]) D.milestones[info]=Math.round(S?S.time:0); break;
      case 'shell': D.shellChanges++; break;
      case 'menu': D.menus[info]=(D.menus[info]||0)+1; break;
    }
    if(type!=='menu'){ D.events.push([Math.round(S?S.time:0),type,typeof info==='object'?JSON.stringify(info):info]); if(D.events.length>120) D.events.splice(0,D.events.length-120); }
  },
  async flush(){
    if(!this.db||!this.dirty||this.busy) return; this.busy=true; this.dirty=false;
    try{ if(S) this.d.secs=Math.round(S.time||0); this.d.saved=new Date().toISOString(); await this.db.collection('plays').doc(this.id).set(JSON.parse(JSON.stringify(this.d))); }
    catch(e){ this.dirty=true; } finally { this.busy=false; }
  },
};
