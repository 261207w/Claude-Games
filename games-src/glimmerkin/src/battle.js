// ===== Kin helpers =====
function xpFor(l){ return Math.floor(0.8*l*l*l); }
function calcStat(m,i){ const b=SPECIES[m.id].base[i]; return i===0?Math.floor(b*2*m.lvl/100)+m.lvl+10:Math.floor(b*2*m.lvl/100)+5; }
function maxHp(m){ return calcStat(m,0); }
function movesAt(id,lvl){ const ms=[]; for(const [l,mv] of SPECIES[id].moves){ if(l<=lvl && !ms.includes(mv)) ms.push(mv); } return ms.slice(-4); }
function makeMon(id,lvl){ const m={id,lvl,xp:xpFor(lvl),moves:movesAt(id,lvl),status:null,uid:Math.random().toString(36).slice(2,8)}; m.hp=maxHp(m); return m; }
function monName(m){ return m.nick||SPECIES[m.id].name; }
function alive(m){ return m && m.hp>0; }

async function startBattle(opt){
  Audio.play(opt.music||'battle');
  for(let i=0;i<3;i++){ G.flash=0.9; await wait(8); }
  await fadeOut(10);
  Tele.ev('battle',{kind:opt.wild?'wild':'trainer',id:opt.wild?opt.wild.id:(opt.trainer&&opt.trainer.name)});
  const b=new Battle(opt); const p=push(b); G.fade=0;
  const res=await p;
  Tele.ev('result',{r:res,vs:b.foe&&b.foe.id,lvl:b.foe&&b.foe.lvl}); Tele.flush();
  return res;
}

class Battle{
  constructor(o){
    this.opaque=true; this.o=o; this.wild=o.wild; this.trainer=o.trainer; this.team=o.team||[o.wild]; this.ei=0;
    this.foe=this.team[0]; this.pi=S.party.findIndex(alive); this.me=S.party[this.pi];
    this.st={me:{atk:0,def:0,spd:0},foe:{atk:0,def:0,spd:0}};
    this.text=''; this.shown=0; this.mode='text'; this.sel=0; this.msel=0;
    this.a={foeX:-60,meX:120,foeShake:0,meShake:0,foeVis:1,meVis:1,foeDrop:0,meDrop:0,lantern:null,foeFlash:0,meFlash:0};
    this.part=new Set([this.me.uid]); this.leveled=new Set();
    S.seen[this.foe.id]=1;
    this.run().then(r=>this.finish(r));
  }
  // ---- async helpers ----
  async msg(t,fast){
    this.mode='text'; this.text=wrapText(t,24).slice(0,3).join('\n'); this.shown=0; this.waitA=false;
    while(this.shown<this.text.length) await wait(1);
    let n=0; const lim=fast?25:70; this.waitA=true;
    while(n<lim){ if(Input.pressed('a')||Input.pressed('b')) break; n++; await wait(1); }
    this.waitA=false;
  }
  choose(mode){ this.mode=mode; return new Promise(r=>this.resolve=r); }
  async anim(key,from,to,n){ for(let i=1;i<=n;i++){ this.a[key]=from+(to-from)*i/n; await wait(1);} }
  async shake(who){ const k=who==='foe'?'foeShake':'meShake'; for(let i=0;i<12;i++){ this.a[k]=(i%2?2:-2); this.a[who+'Flash']=i%4<2?1:0; await wait(2);} this.a[k]=0; this.a[who+'Flash']=0; }
  async drainHp(m,to){ to=Math.max(0,Math.min(maxHp(m),Math.round(to))); const step=Math.max(1,Math.ceil(Math.abs(to-m.hp)/24)); while(m.hp!==to){ m.hp+=m.hp<to?Math.min(step,to-m.hp):-Math.min(step,m.hp-to); await wait(1);} }
  // ---- main flow ----
  async run(){
    await Promise.all([this.anim('foeX',-60,0,30),this.anim('meX',120,0,30)]);
    if(this.wild) await this.msg('A wild '+monName(this.foe)+' appeared!');
    else { await this.msg(this.trainer.name+' wants to battle!'); await this.msg(this.trainer.name+' sent out '+monName(this.foe)+'!',true); }
    await this.msg('Go, '+monName(this.me)+'!',true);
    while(true){
      const act=await this.playerTurn(); if(act==='run') return 'run'; if(act==='caught') return 'catch';
      const r=await this.checkFaints(); if(r) return r;
      for(const [who,m] of [['me',this.me],['foe',this.foe]]){
        if(m.status==='burn' && m.hp>0){ await this.msg(monName(m)+' is hurt by its burn!',true); await this.drainHp(m,m.hp-Math.max(1,Math.floor(maxHp(m)/12))); }
      }
      const r2=await this.checkFaints(); if(r2) return r2;
    }
  }
  async playerTurn(){
    while(true){
      const a=await this.choose('action');
      if(a===0){ // fight
        const mi=await this.choose('moves'); if(mi<0) continue;
        await this.doTurn({type:'move',move:this.me.moves[mi]}); return;
      }
      if(a===1){ // team
        const idx=await push(new PartyScene({mode:'battle',cur:this.pi})); if(idx==null||idx<0||idx===this.pi) continue;
        await this.switchTo(idx); await this.foeAct(); return;
      }
      if(a===2){ // bag
        const it=await push(new BagScene({battle:true})); if(!it) continue;
        const I=ITEMS[it.id];
        if(I.kind==='catch'){
          if(!this.wild){ await this.msg('You can\'t catch another keeper\'s kin!'); continue; }
          S.bag[it.id]--; const got=await this.throwLantern(I); if(got) return 'caught'; await this.foeAct(); return;
        }
        // heal-type item: used on it.target
        const m=S.party[it.target]; S.bag[it.id]--;
        if(I.kind==='heal'){ Audio.sfx('heal'); await this.drainHp(m,m.hp+I.amt); await this.msg(monName(m)+' recovered HP!',true); }
        if(I.kind==='revive'){ m.hp=Math.floor(maxHp(m)/2); Audio.sfx('heal'); await this.msg(monName(m)+' woke up!',true); }
        if(I.kind==='cure'){ m.status=null; Audio.sfx('heal'); await this.msg(monName(m)+' feels fine now!',true); }
        await this.foeAct(); return;
      }
      if(a===3){ // run
        if(!this.wild){ await this.msg('You can\'t run from a keeper battle!'); continue; }
        const ms=calcStat(this.me,3), fs=calcStat(this.foe,3);
        if(ms>=fs || Math.random()<0.5+(ms/fs)*0.3){ Audio.sfx('run'); await this.msg('Got away safely!',true); return 'run'; }
        await this.msg('Couldn\'t get away!'); await this.foeAct(); return;
      }
    }
  }
  foeMove(){
    const f=this.foe; let best=null, bs=-1;
    for(const mv of f.moves){ const M=MOVES[mv]; let sc;
      if(M.p>0){ sc=M.p*typeMult(M.t,SPECIES[this.me.id].types)*(SPECIES[f.id].types.includes(M.t)?1.25:1); }
      else sc=M.e&&M.e.heal?(f.hp<maxHp(f)*0.4?140:5):(M.e&&M.e.burn||M.e&&M.e.daze)?(this.me.status?0:45):30;
      sc*=0.7+Math.random()*0.6; if(sc>bs){ bs=sc; best=mv; } }
    return best;
  }
  async foeAct(){ if(alive(this.foe)) await this.useMove('foe',this.foeMove()); }
  async doTurn(act){
    const fm=this.foeMove();
    const mp=(MOVES[act.move].e||{}).prio||0, fp=(MOVES[fm].e||{}).prio||0;
    const msp=calcStat(this.me,3)*stageMul(this.st.me.spd), fsp=calcStat(this.foe,3)*stageMul(this.st.foe.spd);
    const meFirst = mp!==fp ? mp>fp : (msp!==fsp ? msp>fsp : Math.random()<0.5);
    const order=meFirst?[['me',act.move],['foe',fm]]:[['foe',fm],['me',act.move]];
    for(const [who,mv] of order){
      const u=who==='me'?this.me:this.foe, t=who==='me'?this.foe:this.me;
      if(!alive(u)||!alive(t)) continue;
      await this.useMove(who,mv);
    }
  }
  async useMove(who,mv){
    const u=who==='me'?this.me:this.foe, t=who==='me'?this.foe:this.me, tw=who==='me'?'foe':'me';
    const M=MOVES[mv], E=M.e||{};
    const pre=who==='foe'&&this.wild?'Wild ':who==='foe'?'Foe ':'';
    if(u.status==='daze'){ u.daze=(u.daze||0)-1; if(u.daze<=0){ u.status=null; await this.msg(pre+monName(u)+' snapped out of its daze!',true); }
      else if(Math.random()<0.4){ await this.msg(pre+monName(u)+' is too dazed to move!'); return; } }
    await this.msg(pre+monName(u)+' used '+M.name+'!',true);
    if(Math.random()*100>=M.a){ await this.msg('But it missed!',true); return; }
    // attack animation: lunge
    const k=who==='me'?'meX':'foeX'; await this.anim(k,0,who==='me'?8:-8,4); await this.anim(k,who==='me'?8:-8,0,4);
    if(M.p>0){
      const uT=SPECIES[u.id].types, tT=SPECIES[t.id].types;
      const atk=calcStat(u,1)*stageMul(this.st[who].atk), def=calcStat(t,2)*stageMul(this.st[tw].def);
      const mult=typeMult(M.t,tT), stab=uT.includes(M.t)?1.25:1, crit=Math.random()<0.06?1.5:1;
      let dmg=Math.floor(((2*u.lvl/5+2)*M.p*atk/def)/50+2); dmg=Math.max(1,Math.floor(dmg*mult*stab*crit*(0.85+Math.random()*0.15)));
      Audio.sfx(mult>1?'super':mult<1?'weak':'hit');
      await this.shake(tw); await this.drainHp(t,t.hp-dmg);
      if(crit>1) await this.msg('A critical hit!',true);
      if(mult>1) await this.msg('It\'s super effective!',true); else if(mult<1) await this.msg('It\'s not very effective...',true);
      if(E.drain && alive(u)){ await this.drainHp(u,u.hp+Math.ceil(dmg/2)); await this.msg(pre+monName(u)+' sipped some energy!',true); }
      if(E.recoil){ await this.drainHp(u,u.hp-Math.ceil(dmg/E.recoil)); await this.msg(pre+monName(u)+' is hurt by the recoil!',true); }
      if(alive(t)){
        if(E.burn && !t.status && Math.random()*100<E.burn && !SPECIES[t.id].types.includes('EMBER')){ t.status='burn'; await this.msg(monName(t)+' was burned!',true); }
        if(E.daze && !t.status && Math.random()*100<E.daze){ t.status='daze'; t.daze=2+(Math.random()*3|0); await this.msg(monName(t)+' is dazed!',true); }
        if(E.foe && Math.random()*100<(E.ch||100)) await this.stage(tw,E.foe,E.st);
      }
    } else {
      if(E.heal){ if(u.hp>=maxHp(u)){ await this.msg('But it is already at full HP!',true); } else { Audio.sfx('heal'); await this.drainHp(u,u.hp+maxHp(u)*E.heal/100); await this.msg(pre+monName(u)+' recovered HP!',true); } }
      if(E.self) await this.stage(who,E.self,E.st);
      if(E.foe) await this.stage(tw,E.foe,E.st);
      if(E.burn){ if(t.status||SPECIES[t.id].types.includes('EMBER')) await this.msg('But it failed!',true); else { t.status='burn'; Audio.sfx('debuff'); await this.msg(monName(t)+' was burned!',true);} }
      if(E.daze){ if(t.status) await this.msg('But it failed!',true); else { t.status='daze'; t.daze=2+(Math.random()*3|0); Audio.sfx('debuff'); await this.msg(monName(t)+' is dazed!',true);} }
    }
  }
  async stage(who,stat,d){
    const s=this.st[who], m=who==='me'?this.me:this.foe, names={atk:'ATTACK',def:'DEFENCE',spd:'SPEED'};
    const nv=Math.max(-6,Math.min(6,s[stat]+d));
    if(nv===s[stat]){ await this.msg(monName(m)+'\'s '+names[stat]+' won\'t go any '+(d>0?'higher!':'lower!'),true); return; }
    s[stat]=nv; Audio.sfx(d>0?'buff':'debuff');
    await this.msg(monName(m)+'\'s '+names[stat]+(d>1?' rose sharply!':d>0?' rose!':' fell!'),true);
  }
  async switchTo(idx){
    await this.msg(monName(this.me)+', come back!',true); await this.anim('meX',0,-80,12);
    this.pi=idx; this.me=S.party[idx]; this.st.me={atk:0,def:0,spd:0}; this.part.add(this.me.uid);
    await this.msg('Go, '+monName(this.me)+'!',true); await this.anim('meX',-80,0,12);
  }
  async checkFaints(){
    if(!alive(this.foe)){
      Audio.sfx('faint'); await this.anim('foeDrop',0,40,16); this.a.foeVis=0;
      await this.msg((this.wild?'Wild ':'Foe ')+monName(this.foe)+' fainted!');
      await this.giveXp(this.foe);
      if(!alive(this.me)){ const r=await this.meFainted(); if(r) return r; }
      const next=this.team.findIndex(alive);
      if(next<0){ return 'win'; }
      this.ei=next; this.foe=this.team[next]; S.seen[this.foe.id]=1; this.st.foe={atk:0,def:0,spd:0};
      this.a.foeDrop=0; this.a.foeVis=1; await this.anim('foeX',-60,0,16);
      await this.msg(this.trainer.name+' sent out '+monName(this.foe)+'!',true);
      this.part=new Set([this.me.uid]);
      return null;
    }
    if(!alive(this.me)) return await this.meFainted();
    return null;
  }
  async meFainted(){
    Tele.ev('faint'); Audio.sfx('faint'); await this.anim('meDrop',0,50,16);
    await this.msg(monName(this.me)+' fainted!');
    this.part.delete(this.me.uid);
    if(!S.party.some(alive)) return 'lose';
    let idx=-1; while(idx<0||!alive(S.party[idx])) { idx=await push(new PartyScene({mode:'battle',forced:true,cur:this.pi})); if(idx==null) idx=-1; }
    this.pi=idx; this.me=S.party[idx]; this.st.me={atk:0,def:0,spd:0}; this.part.add(this.me.uid); this.a.meDrop=0;
    await this.msg('Go, '+monName(this.me)+'!',true); await this.anim('meX',-80,0,12);
    return null;
  }
  async giveXp(foe){
    const gain=Math.floor(SPECIES[foe.id].xp*foe.lvl/4*(this.wild?1:1.5));
    for(const m of S.party){
      if(!alive(m) || !this.part.has(m.uid) || m.lvl>=50) continue;
      m.xp+=gain; await this.msg(monName(m)+' gained '+gain+' XP!',true);
      while(m.lvl<50 && m.xp>=xpFor(m.lvl+1)){
        const oldMax=maxHp(m); m.lvl++; m.hp+=maxHp(m)-oldMax; this.leveled.add(m.uid);
        Audio.sfx('levelup'); await this.msg(monName(m)+' grew to level '+m.lvl+'!');
        for(const [l,mv] of SPECIES[m.id].moves) if(l===m.lvl && !m.moves.includes(mv)) await learnMove(m,mv,t=>this.msg(t));
      }
    }
  }
  async throwLantern(I){
    Audio.sfx('throw');
    this.a.lantern={x:20,y:80,s:0};
    for(let i=0;i<=24;i++){ const t=i/24; this.a.lantern.x=20+t*108; this.a.lantern.y=80-Math.sin(t*Math.PI)*60-t*30; await wait(1); }
    G.flash=0.6; this.a.foeVis=0; this.a.lantern.y=48; Audio.sfx('break');
    const f=this.foe, sp=SPECIES[f.id];
    let p=sp.catch*I.mult*(1.3-f.hp/maxHp(f))*(f.status?1.4:1);
    p=Math.min(0.97,Math.max(0.02,p));
    const success=Math.random()<p; const wob=success?3:(Math.random()<p*2?2:Math.random()<0.5?1:0);
    await wait(20);
    for(let i=0;i<wob;i++){ Audio.sfx('wobble'); for(let k=0;k<16;k++){ this.a.lantern.s=Math.sin(k/16*Math.PI*2)*3; await wait(1);} this.a.lantern.s=0; await wait(18); }
    if(success){
      Audio.sfx('catch'); this.a.lantern.glow=1; await this.msg('Gotcha! '+sp.name+' was caught!');
      const isNew=!S.caught[f.id]; S.caught[f.id]=1; S.stats.catches++;
      if(isNew) await this.msg(sp.name+'\'s data was added to the KIN LOG.',true);
      f.status=null;
      if(S.party.length<6){ S.party.push(f); } else { S.box.push(f); await this.msg(sp.name+' was sent to the Hearth storage.',true); }
      await this.giveXpCatch(f);
      checkUnlocks();
      return true;
    }
    Audio.sfx('break'); this.a.lantern=null; this.a.foeVis=1; G.flash=0.4;
    await this.msg(['Oh no! It broke free!','Aww! It appeared to be caught!','Argh! So close!'][Math.min(2,wob)]);
    return false;
  }
  async giveXpCatch(f){ const save=this.part; await this.giveXp(f); this.part=save; }
  async finish(r){
    if(r==='win'){
      S.stats.wins++; Audio.play('victory');
      if(this.trainer){ const c=this.o.coins||this.trainer.coins||Math.max(...this.team.map(m=>m.lvl))*40; S.coins+=c; await this.msg('You got $'+c+' for winning!'); }
    }
    if(r==='lose'){
      S.stats.losses++;
      if(this.o.noBlackout){ await this.msg('You lost the battle...'); }
      else { await this.msg('You have no kin left who can fight!'); const lost=Math.floor(S.coins/2); S.coins-=lost; await this.msg('You dropped $'+lost+' and hurried back to safety...'); }
    }
    for(const m of S.party){ if(m.status==='daze') m.status=null; }
    // evolutions
    for(const m of S.party){ const ev=SPECIES[m.id].evo; if(ev && alive(m) && m.lvl>=ev[1] && this.leveled.has(m.uid)) await push(new EvolveScene(m,ev[0])); }
    checkUnlocks();
    await fadeOut(10); pop(this,r);
    if(r==='lose' && !this.o.noBlackout){ healParty(); world.load(S.heal.map,S.heal.x,S.heal.y,'down'); }
    saveGame(true);
    await fadeIn(10);
  }
  update(){
    if(this.mode==='text'){ if(this.shown<this.text.length){ this.shown+= (Input.held.a?4:[1,2,4][S.opts.text]); } return; }
    if((this.mode==='action'||this.mode==='moves') && !this.resolve) return;
    if(this.mode==='action'){
      if(Input.repeat('left')||Input.repeat('right')){ this.sel^=1; Audio.sfx('blip'); }
      if(Input.repeat('up')||Input.repeat('down')){ this.sel^=2; Audio.sfx('blip'); }
      if(Input.pressed('a')){ Audio.sfx('select'); const r=this.resolve; this.resolve=null; this.mode='wait'; r(this.sel); }
      return;
    }
    if(this.mode==='moves'){
      const n=this.me.moves.length;
      if(Input.repeat('up')){ this.msel=(this.msel-1+n)%n; Audio.sfx('blip'); }
      if(Input.repeat('down')){ this.msel=(this.msel+1)%n; Audio.sfx('blip'); }
      if(this.msel>=n) this.msel=0;
      if(Input.pressed('a')){ Audio.sfx('select'); const r=this.resolve; this.resolve=null; this.mode='wait'; r(this.msel); }
      else if(Input.pressed('b')){ Audio.sfx('back'); const r=this.resolve; this.resolve=null; this.mode='wait'; r(-1); }
    }
  }
  draw(){
    const A=this.a;
    // backdrop
    const dark=world&&world.m.dark;
    ctx.fillStyle=dark?'#3a3058':'#f0f4e0'; ctx.fillRect(0,0,W,100);
    ctx.fillStyle=dark?'#4a4070':'#d8ecc0'; ctx.fillRect(0,40,W,60);
    for(let i=0;i<8;i++){ ctx.fillStyle=dark?'#584c80':'#c8e0a8'; ctx.fillRect((i*23+frame/8|0)%180-10,44+(i*7)%40,12,1); }
    // platforms
    const plat=(cx,cy,rx,ry)=>{ ctx.fillStyle=dark?'#2a2448':'#a8c880'; ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,7); ctx.fill(); ctx.fillStyle=dark?'#3a3260':'#c0dc98'; ctx.beginPath(); ctx.ellipse(cx,cy-1,rx-3,ry-2,0,0,7); ctx.fill(); };
    plat(128+A.foeX*-1,52,30,7); plat(38+A.meX*-1,97,36,8);
    // foe
    if(A.foeVis && this.foe){
      const bob=Math.sin(frame/14)*1|0; const y=12+bob+A.foeDrop;
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,54); ctx.clip();
      if(!A.foeFlash) ctx.drawImage(kinSprite(this.foe.id,40),108-A.foeX+A.foeShake,y);
      ctx.restore();
    }
    if(A.lantern){ const L=A.lantern; ctx.save(); ctx.translate(L.x,L.y); ctx.rotate(L.s*0.08); ctx.fillStyle=UI.ink; ctx.fillRect(-5,-6,10,12); ctx.fillStyle=L.glow&&frame%10<5?'#fff6c0':'#ffd86a'; ctx.fillRect(-4,-5,8,10); ctx.fillStyle='#8a6a3a'; ctx.fillRect(-3,-8,6,2); ctx.restore(); }
    // me
    if(A.meVis && this.me){
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,100); ctx.clip();
      if(!A.meFlash) ctx.drawImage(kinSprite(this.me.id,48,true),14+A.meX+A.meShake,52+A.meDrop);
      ctx.restore();
    }
    // foe box
    if(this.foe && A.foeVis!==undefined && A.foeX>-30){
      box(2,4,86,26); drawText(ctx,monName(this.foe).slice(0,9),7,9,UI.ink); drawText(ctx,'L'+this.foe.lvl,66,9,UI.ink);
      drawText(ctx,'HP',7,19,UI.line); hpBar(20,20,56,this.foe.hp,maxHp(this.foe));
      if(this.foe.status) drawText(ctx,this.foe.status==='burn'?'BRN':'DZD',7,0+30-9,'#e05a4a');
      if(this.wild && S.caught[this.foe.id]){ ctx.fillStyle='#ffd86a'; ctx.fillRect(80,20,4,5); }
    }
    if(this.me && A.meX<40){
      box(74,62,86,36); drawText(ctx,monName(this.me).slice(0,9),79,67,UI.ink); drawText(ctx,'L'+this.me.lvl,138,67,UI.ink);
      drawText(ctx,'HP',79,77,UI.line); hpBar(92,78,60,this.me.hp,maxHp(this.me));
      const hs=Math.max(0,Math.ceil(this.me.hp))+'/'+maxHp(this.me); drawText(ctx,hs,154-textWidth(hs),85,UI.ink);
      if(this.me.status) drawText(ctx,this.me.status==='burn'?'BRN':'DZD',79,85,'#e05a4a');
      const x0=xpFor(this.me.lvl), x1=xpFor(this.me.lvl+1); const f=Math.min(1,(this.me.xp-x0)/(x1-x0));
      ctx.fillStyle='#d8d8d0'; ctx.fillRect(80,94,74,1); ctx.fillStyle='#3d9bff'; ctx.fillRect(80,94,Math.floor(74*f),1);
    }
    // bottom
    if(this.mode==='text'||this.mode==='wait'){ box(0,100,160,44); drawText(ctx,this.text.slice(0,this.shown|0),8,107,UI.ink); if(this.waitA&&(frame>>4)%2) drawText(ctx,'▼',146,134,UI.hi); }
    else if(this.mode==='action'){
      box(0,100,160,44); drawText(ctx,'WHAT WILL\n'+monName(this.me)+' DO?',8,111,UI.ink);
      box(82,100,78,44); const L=['FIGHT','TEAM','BAG','RUN'];
      L.forEach((s,i)=>{ const x=96+(i&1)*34, y=111+(i>>1)*15; drawText(ctx,s,x,y,UI.ink); if(this.sel===i) cursor(x-8,y); });
    } else if(this.mode==='moves'){
      box(0,100,104,44); box(100,100,60,44);
      this.me.moves.forEach((mv,i)=>{ drawText(ctx,MOVES[mv].name,12,105+i*9,UI.ink); if(this.msel===i) cursor(4,105+i*9); });
      const M=MOVES[this.me.moves[this.msel]]; if(M){ typeTag(M.t,114,106); drawText(ctx,M.p?'POW '+M.p:'STATUS',106,120,UI.ink);
        const mm=M.p?typeMult(M.t,SPECIES[this.foe.id].types):1; if(M.p&&S.caught[this.foe.id]||M.p&&S.seen[this.foe.id]) drawText(ctx,mm>1?'GREAT':mm<1?'WEAK':'',106,131,mm>1?'#2a9a3a':'#c04a3a'); }
    }
  }
}
function stageMul(s){ return s>=0?(2+s)/2:2/(2-s); }

async function learnMove(m,mv,say2){
  const sp=say2||say; const nm=MOVES[mv].name;
  if(m.moves.length<4){ m.moves.push(mv); Audio.sfx('item'); await sp(monName(m)+' learned '+nm+'!'); return; }
  await sp(monName(m)+' wants to learn '+nm+', but already knows 4 moves.');
  const r=await push(new Menu([...m.moves.map(x=>MOVES[x].name),'KEEP OLD'],{x:40,y:10,w:120,title:'FORGET WHICH?'}));
  if(r<0||r===4){ await sp(monName(m)+' did not learn '+nm+'.'); return; }
  const old=MOVES[m.moves[r]].name; m.moves[r]=mv; Audio.sfx('item');
  await sp('1, 2, poof! '+monName(m)+' forgot '+old+' and learned '+nm+'!');
}

class EvolveScene{
  constructor(m,to){ this.m=m; this.to=to; this.opaque=true; this.t=0; this.phase=0; this.from=m.id; this.go(); }
  async go(){
    Audio.stop(); this.text='What? '+monName(this.m)+' is changing!'; await wait(90);
    Audio.sfx('evolve'); this.phase=1; await wait(150);
    const oldMax=maxHp(this.m); const wasNick=this.m.nick; this.m.id=this.to; this.m.hp+=maxHp(this.m)-oldMax;
    S.caught[this.to]=1; S.seen[this.to]=1; G.flash=1; this.phase=2; Audio.sfx('catch');
    this.text=SPECIES[this.from].name+' became '+SPECIES[this.to].name+'!'; await wait(120);
    for(const [l,mv] of SPECIES[this.to].moves) if(l===this.m.lvl && !this.m.moves.includes(mv)) await learnMove(this.m,mv);
    checkUnlocks(); pop(this);
  }
  update(){ this.t++; }
  draw(){
    ctx.fillStyle='#202040'; ctx.fillRect(0,0,W,H);
    for(let i=0;i<20;i++){ ctx.fillStyle=i%2?'#fff6a0':'#a8c8ff'; const a=i/20*Math.PI*2+this.t/30, r=30+((this.t*2+i*13)%50); ctx.fillRect(80+Math.cos(a)*r|0,52+Math.sin(a)*r|0,1,1); }
    let id=this.phase===2?this.to:this.from;
    if(this.phase===1){ const sp=Math.max(2,20-this.t/12|0); id=(this.t/sp|0)%2?this.to:this.from; }
    const spr=this.phase===1?kinSilhouette(id,56,(this.t>>2)%2?'#ffffff':'#d8c8ff'):kinSprite(id,56); ctx.drawImage(spr,52,24);
    box(0,104,160,40); drawText(ctx,wrapText(this.text,24).join('\n'),8,111,UI.ink);
  }
}
