// ===== Menus & screens =====
async function startMenu(){
  while(true){
    const items=[]; const acts=[];
    if(S.flags.starter){ items.push('KIN LOG'); acts.push('dex'); items.push('TEAM'); acts.push('team'); }
    items.push('BAG'); acts.push('bag'); items.push('SHELL'); acts.push('shell'); items.push(S.name); acts.push('card');
    items.push('SAVE'); acts.push('save'); items.push('OPTIONS'); acts.push('opts'); items.push('GAMES HUB'); acts.push('hub'); items.push('CLOSE'); acts.push('close');
    const i=await menu(items,{y:0,start:startMenu.last||0}); if(i<0||acts[i]==='close') return; startMenu.last=i;
    const a=acts[i]; Tele.ev('menu',a);
    if(a==='dex') await push(new DexScene());
    if(a==='team') await push(new PartyScene({mode:'menu'}));
    if(a==='bag') await push(new BagScene({}));
    if(a==='shell') await push(new ShellScene());
    if(a==='card') await push(new CardScene());
    if(a==='save'){ const r=await ask('Save your progress? (The game also saves by itself when you go through doors.)'); if(r===0){ saveGame(); await say('Saved! You can close the game any time.'); } }
    if(a==='opts') await push(new OptionsScene());
    if(a==='hub'){ const r=await ask('Go back to the games hub? Your game is saved.'); if(r===0){ saveGame(true); goHub(); } }
  }
}

// ---------- Party ----------
class PartyScene{
  constructor(o){ this.o=o; this.opaque=true; this.i=o.cur&&o.mode!=='battle'?o.cur:0; this.swap=-1; this.busy=false; }
  update(){
    if(this.busy) return; const n=S.party.length; if(!n){ pop(this,-1); return; }
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    if(Input.pressed('b')){ if(this.swap>=0){ this.swap=-1; Audio.sfx('back'); return; } if(this.o.forced) return; Audio.sfx('back'); pop(this,-1); return; }
    if(Input.pressed('a')){ Audio.sfx('select');
      if(this.swap>=0){ const t=S.party[this.swap]; S.party[this.swap]=S.party[this.i]; S.party[this.i]=t; this.swap=-1; return; }
      this.busy=true; this.choose().then(()=>this.busy=false);
    }
  }
  async choose(){
    const m=S.party[this.i], o=this.o;
    if(o.mode==='item'){ pop(this,this.i); return; }
    if(o.mode==='battle'){
      const r=await menu(['SEND OUT','SUMMARY','CANCEL'],{x:88,y:96,w:72});
      if(r===0){ if(!alive(m)){ await say(monName(m)+' has fainted and can\'t battle!'); return; } if(this.i===o.cur&&!o.forced){ await say(monName(m)+' is already out!'); return; } pop(this,this.i); }
      if(r===1) await push(new SummaryScene(this.i));
      return;
    }
    const r=await menu(['SUMMARY','MOVE','CANCEL'],{x:96,y:96,w:64});
    if(r===0) await push(new SummaryScene(this.i));
    if(r===1) this.swap=this.i;
  }
  draw(){
    ctx.fillStyle='#e8f0f8'; ctx.fillRect(0,0,W,H);
    for(let k=0;k<6;k++){
      const m=S.party[k], y=2+k*20; const sel=k===this.i;
      ctx.fillStyle=sel?'#ffffff':'#d0dcea'; ctx.fillRect(2,y,156,19); ctx.fillStyle=sel?UI.hi:'#a8b8cc'; ctx.fillRect(2,y+18,156,1);
      if(k===this.swap){ ctx.fillStyle='#ffe0a0'; ctx.fillRect(2,y,156,18); }
      if(!m){ drawText(ctx,'-',12,y+6,UI.dim); continue; }
      const bob=sel&&alive(m)?((frame>>3)%2):0;
      ctx.drawImage(kinSprite(m.id,16),4,y+1-bob);
      drawText(ctx,monName(m),24,y+2,alive(m)?UI.ink:UI.dim); drawText(ctx,'L'+m.lvl,24,y+10,UI.line);
      hpBar(82,y+4,48,m.hp,maxHp(m)); const hs=Math.ceil(m.hp)+'/'+maxHp(m); drawText(ctx,hs,156-textWidth(hs),y+10,UI.ink);
      if(m.status) drawText(ctx,m.status==='burn'?'BRN':'DZD',56,y+10,'#e05a4a'); if(!alive(m)) drawText(ctx,'OUT',56,y+10,'#e05a4a');
    }
    box(0,122,160,22);
    drawText(ctx,this.swap>=0?'MOVE TO WHERE?':this.o.forced?'CHOOSE THE NEXT KIN.':this.o.mode==='item'?'USE ON WHICH KIN?':'CHOOSE A KIN.',8,129,UI.ink);
  }
}
class SummaryScene{
  constructor(i){ this.i=i; this.opaque=true; this.page=0; }
  update(){
    const n=S.party.length;
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    if(Input.pressed('left')||Input.pressed('right')||Input.pressed('a')){ this.page^=1; Audio.sfx('blip'); }
    if(Input.pressed('b')){ Audio.sfx('back'); pop(this); }
  }
  draw(){
    const m=S.party[this.i], sp=SPECIES[m.id];
    ctx.fillStyle='#f8f4e8'; ctx.fillRect(0,0,W,H); ctx.fillStyle=sp.pal.b; ctx.fillRect(0,0,W,14);
    drawTextShadow(ctx,monName(m),4,4,'#ffffff','#202838'); drawText(ctx,'L'+m.lvl,128,4,'#ffffff');
    drawText(ctx,(this.page?'MOVES':'INFO')+' ▶',4,134,UI.line); drawText(ctx,(this.i+1)+'/'+S.party.length,128,134,UI.dim);
    if(this.page===0){
      ctx.drawImage(kinSprite(m.id,56),4,18);
      sp.types.forEach((t,k)=>typeTag(t,8+k*34,78));
      const st=['HP','ATTACK','DEFENCE','SPEED']; for(let k=0;k<4;k++){ drawText(ctx,st[k],68,20+k*11,UI.line); const v=k===0?Math.ceil(m.hp)+'/'+maxHp(m):''+calcStat(m,k); drawText(ctx,v,156-textWidth(v),20+k*11,UI.ink); }
      drawText(ctx,'XP NEXT',68,64,UI.line); const nx=''+(xpFor(m.lvl+1)-m.xp); drawText(ctx,nx,156-textWidth(nx),64,UI.ink);
      if(sp.evo){ drawText(ctx,'GROWS AT L'+sp.evo[1],68,76,'#2a8a4a'); }
      drawText(ctx,wrapText(sp.desc,25).slice(0,4).join('\n'),4,92,UI.ink);
    } else {
      m.moves.forEach((mv,k)=>{ const M=MOVES[mv], y=20+k*27; box(2,y,156,26); drawText(ctx,M.name,8,y+5,UI.ink); typeTag(M.t,118,y+4);
        drawText(ctx,M.desc?M.desc:(M.p?'POWER '+M.p+'  ACC '+M.a:''),8,y+15,UI.line); });
    }
  }
}
class CardScene{
  constructor(){ this.opaque=true; }
  update(){ if(Input.pressed('a')||Input.pressed('b')){ Audio.sfx('back'); pop(this);} }
  draw(){
    ctx.fillStyle='#e0e8f8'; ctx.fillRect(0,0,W,H); box(4,8,152,128);
    drawText(ctx,'KEEPER CARD',12,16,UI.line); ctx.drawImage(personSprite('player','down',0),126,14);
    const t=Math.floor(S.time/60); const rows=[['NAME',S.name],['COINS','$'+S.coins],['KIN LOG',caughtCount(S)+'/'+DEX_ORDER.length],['SEALS',S.flags.seal1?'1':'0'],['WINS',''+S.stats.wins],['STEPS',''+S.stats.steps],['TIME',Math.floor(t/60)+':'+String(t%60).padStart(2,'0')]];
    rows.forEach(([a,b],k)=>{ drawText(ctx,a,14,34+k*11,UI.line); drawText(ctx,b,146-textWidth(b),34+k*11,UI.ink); });
    if(S.flags.seal1){ ctx.fillStyle='#2f8a5a'; ctx.beginPath(); ctx.arc(80,124,7,0,7); ctx.fill(); drawText(ctx,'★',78,121,'#ffd86a'); }
  }
}

// ---------- Bag ----------
class BagScene{
  constructor(o){ this.o=o; this.opaque=true; this.i=0; this.busy=false; }
  list(){ return Object.keys(ITEMS).filter(k=>S.bag[k]>0); }
  update(){
    if(this.busy) return; const L=this.list(); const n=L.length+1;
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    if(this.i>=n) this.i=n-1;
    if(Input.pressed('b')||(Input.pressed('a')&&this.i===L.length)){ Audio.sfx('back'); pop(this,null); return; }
    if(Input.pressed('a')){ Audio.sfx('select'); this.busy=true; this.use(L[this.i]).then(()=>this.busy=false); }
  }
  async use(id){
    const I=ITEMS[id];
    if(I.kind==='catch'){ if(this.o.battle){ pop(this,{id}); return; } await say('Use lanterns in battle to catch weak wild kin.'); return; }
    const t=await push(new PartyScene({mode:'item'})); if(t==null||t<0) return;
    const m=S.party[t];
    if(I.kind==='heal'){ if(!alive(m)){ await say('It has fainted. A WAKE SEED would help.'); return; } if(m.hp>=maxHp(m)){ await say('It is already at full HP.'); return; } }
    if(I.kind==='revive' && alive(m)){ await say('It is not fainted.'); return; }
    if(I.kind==='cure' && !m.status){ await say('It is not burned or dazed.'); return; }
    if(this.o.battle){ pop(this,{id,target:t}); return; }
    S.bag[id]--; Audio.sfx('heal');
    if(I.kind==='heal'){ m.hp=Math.min(maxHp(m),m.hp+I.amt); await say(monName(m)+' recovered HP!'); }
    if(I.kind==='revive'){ m.hp=Math.floor(maxHp(m)/2); await say(monName(m)+' woke up!'); }
    if(I.kind==='cure'){ m.status=null; await say(monName(m)+' feels fine now!'); }
  }
  draw(){
    ctx.fillStyle='#f0e0c0'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#c8945a'; ctx.fillRect(0,0,W,14); drawText(ctx,'BAG',6,4,'#fff');
    const cs='$'+S.coins; drawText(ctx,cs,154-textWidth(cs),4,'#fff');
    const L=this.list(); box(2,16,156,88);
    const rows=7, sc=Math.max(0,Math.min(this.i-rows+1,L.length+1-rows));
    for(let k=0;k<rows;k++){ const j=k+sc; if(j>L.length) break; const y=22+k*11;
      if(j===L.length) drawText(ctx,'CLOSE BAG',16,y,UI.ink); else { drawText(ctx,ITEMS[L[j]].name,16,y,UI.ink); const c='×'+S.bag[L[j]]; drawText(ctx,c,150-textWidth(c),y,UI.ink); }
      if(j===this.i) cursor(7,y); }
    box(0,106,160,38); const id=L[this.i]; drawText(ctx,id?wrapText(ITEMS[id].desc,24).join('\n'):(L.length?'':'YOUR BAG IS EMPTY.'),8,113,UI.ink);
  }
}

// ---------- Kin log ----------
class DexScene{
  constructor(){ this.opaque=true; this.i=0; this.detail=false; }
  update(){
    const n=DEX_ORDER.length;
    if(this.detail){ if(Input.pressed('b')||Input.pressed('a')){ this.detail=false; Audio.sfx('back'); }
      if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); } if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); } return; }
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    if(Input.repeat('left')){ this.i=Math.max(0,this.i-7); Audio.sfx('blip'); }
    if(Input.repeat('right')){ this.i=Math.min(n-1,this.i+7); Audio.sfx('blip'); }
    if(Input.pressed('a') && S.seen[DEX_ORDER[this.i]]){ this.detail=true; Audio.sfx('select'); }
    if(Input.pressed('b')){ Audio.sfx('back'); pop(this); }
  }
  draw(){
    ctx.fillStyle='#e04a3a'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#a8281c'; ctx.fillRect(0,0,W,14);
    const seen=DEX_ORDER.filter(k=>S.seen[k]).length, cau=DEX_ORDER.filter(k=>S.caught[k]).length;
    drawText(ctx,'KIN LOG',5,4,'#fff'); drawText(ctx,'SEEN '+seen+' GOT '+cau,70,4,'#ffe0a0');
    const id=DEX_ORDER[this.i];
    if(this.detail){
      const sp=SPECIES[id]; box(2,16,156,126); ctx.drawImage(S.caught[id]?kinSprite(id,56):kinSilhouette(id,56),6,20);
      drawText(ctx,'NO.'+String(this.i+1).padStart(3,'0'),68,24,UI.line); drawText(ctx,sp.name,68,36,UI.ink);
      sp.types.forEach((t,k)=>typeTag(t,68+k*34,48));
      if(S.caught[id]){ drawText(ctx,wrapText(sp.desc,24).join('\n'),8,82,UI.ink); }
      else drawText(ctx,'SEEN BUT NOT CAUGHT.\nCATCH ONE TO LEARN MORE.',8,82,UI.line);
      return;
    }
    // left: list; right: preview
    box(2,16,90,126); const rows=11, sc=Math.max(0,Math.min(this.i-5,DEX_ORDER.length-rows));
    for(let k=0;k<rows;k++){ const j=k+sc; if(j>=DEX_ORDER.length) break; const d=DEX_ORDER[j], y=22+k*11;
      drawText(ctx,String(j+1).padStart(2,'0'),14,y,UI.line); drawText(ctx,S.seen[d]?SPECIES[d].name.slice(0,9):'---------',30,y,S.seen[d]?UI.ink:UI.dim);
      if(S.caught[d]){ ctx.fillStyle='#e8a020'; ctx.fillRect(86,y+1,3,5); }
      if(j===this.i) cursor(6,y); }
    box(94,16,64,66); ctx.fillStyle='#f0f4ff'; ctx.fillRect(97,19,58,60);
    if(S.seen[id]) ctx.drawImage(S.caught[id]?kinSprite(id,48):kinSilhouette(id,48),102,24); else drawText(ctx,'?',123,44,UI.dim);
    box(94,84,64,58); drawText(ctx,'▶ A: INFO\n◀▶ PAGE',99,92,UI.line);
    drawText(ctx,'CATCH KIN\nTO UNLOCK\nSHELLS!',99,112,'#c04a3a');
  }
}

// ---------- Shop ----------
class ShopScene{
  constructor(list){ this.list=list; this.opaque=false; this.i=0; this.qty=0; }
  update(){
    const n=this.list.length+1;
    if(this.qty){ const I=ITEMS[this.list[this.i]]; const mx=Math.max(1,Math.min(99,Math.floor(S.coins/I.price)));
      if(Input.repeat('up')){ this.qty=this.qty>=mx?1:this.qty+1; Audio.sfx('blip'); } if(Input.repeat('down')){ this.qty=this.qty<=1?mx:this.qty-1; Audio.sfx('blip'); }
      if(Input.repeat('right')){ this.qty=Math.min(mx,this.qty+10); Audio.sfx('blip'); } if(Input.repeat('left')){ this.qty=Math.max(1,this.qty-10); Audio.sfx('blip'); }
      if(Input.pressed('a')){ const c=I.price*this.qty; if(c>S.coins){ Audio.sfx('bump'); this.msg='NOT ENOUGH COINS!'; } else { S.coins-=c; addItem(this.list[this.i],this.qty); Audio.sfx('item'); this.msg='THANK YOU!'; } this.qty=0; }
      if(Input.pressed('b')){ this.qty=0; Audio.sfx('back'); } return; }
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); this.msg=null; }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); this.msg=null; }
    if(Input.pressed('b')||(Input.pressed('a')&&this.i===this.list.length)){ Audio.sfx('back'); pop(this); saveGame(true); return; }
    if(Input.pressed('a')){ const I=ITEMS[this.list[this.i]]; if(S.coins<I.price){ Audio.sfx('bump'); this.msg='NOT ENOUGH COINS!'; } else { this.qty=1; Audio.sfx('select'); } }
  }
  draw(){
    box(0,0,160,16); const cs='$'+S.coins; drawText(ctx,'SHOP',8,5,UI.line); drawText(ctx,cs,152-textWidth(cs),5,UI.ink);
    box(0,16,160,86);
    [...this.list,'CANCEL'].forEach((k,j)=>{ const y=22+j*11; const I=ITEMS[k]; drawText(ctx,I?I.name:k,14,y,UI.ink); if(I){ const p='$'+I.price; drawText(ctx,p,152-textWidth(p),y,UI.ink);} if(j===this.i) cursor(5,y); });
    box(0,102,160,42); const I=ITEMS[this.list[this.i]];
    if(this.qty){ drawText(ctx,'HOW MANY?  ×'+this.qty+'\n$'+(I.price*this.qty)+'  (A: BUY)',8,110,UI.ink); }
    else drawText(ctx,this.msg||(I?wrapText(I.desc,24).join('\n')+(S.bag[this.list[this.i]]?'\nIN BAG: '+S.bag[this.list[this.i]]:''):'SEE YOU AGAIN!'),8,110,UI.ink);
  }
}
class ShellShopScene{
  constructor(){ this.i=0; this.build(); }
  build(){ this.list=[]; for(const [key,list,label] of CATS) for(const p of list) if(p.price) this.list.push({key,p,label}); }
  update(){
    const n=this.list.length+1;
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); this.msg=null; this.preview(); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); this.msg=null; this.preview(); }
    if(Input.pressed('b')||(Input.pressed('a')&&this.i===this.list.length)){ Audio.sfx('back'); applyShell(); pop(this); saveGame(true); return; }
    if(Input.pressed('a')){ const e=this.list[this.i]; if(S.unlocked[e.key].includes(e.p.id)){ this.msg='YOU ALREADY OWN THIS.'; return; }
      if(S.coins<e.p.price){ Audio.sfx('bump'); this.msg='NOT ENOUGH COINS!'; return; }
      S.coins-=e.p.price; S.unlocked[e.key].push(e.p.id); toast('NEW '+e.label+' UNLOCKED!',e.p.name); this.msg='BOUGHT! EQUIP IT IN SHELL.'; }
  }
  preview(){ const e=this.list[this.i]; if(!e){ applyShell(); return; } const tmp=Object.assign({},S.shell,{stickers:S.shell.stickers.slice()});
    if(e.key==='shells') tmp.shell=e.p.id; if(e.key==='buttons') tmp.buttons=e.p.id; if(e.key==='screens') tmp.screen=e.p.id; if(e.key==='stickers') tmp.stickers[1]=e.p.id; applyShell(tmp); }
  enter(){ this.preview(); }
  draw(){
    box(0,0,160,16); const cs='$'+S.coins; drawText(ctx,'TINKER PARTS',8,5,UI.line); drawText(ctx,cs,152-textWidth(cs),5,UI.ink);
    box(0,16,160,90);
    [...this.list,{p:{name:'LEAVE'}}].forEach((e,j)=>{ const y=21+j*10; drawText(ctx,e.p.name,14,y,UI.ink); if(e.p.price){ const own=S.unlocked[e.key].includes(e.p.id); const t=own?'OWNED':'$'+e.p.price; drawText(ctx,t,152-textWidth(t),y,own?UI.dim:UI.ink);} if(j===this.i) cursor(5,y); });
    box(0,106,160,38); const e=this.list[this.i];
    drawText(ctx,this.msg||(e?e.label+' PART\nPREVIEWING ON YOUR SHELL':'COME BACK SOON!'),8,113,UI.ink);
  }
}

// ---------- Storage box ----------
class BoxScene{
  constructor(){ this.opaque=true; this.side=0; this.i=0; }
  update(){
    const L=this.side?S.box:S.party; const n=L.length;
    if(Input.pressed('left')||Input.pressed('right')){ this.side^=1; this.i=0; Audio.sfx('blip'); return; }
    if(n){ if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); } if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); } }
    if(this.i>=n) this.i=Math.max(0,n-1);
    if(Input.pressed('b')){ Audio.sfx('back'); pop(this); saveGame(true); return; }
    if(Input.pressed('a') && n){
      if(this.side===0){ if(S.party.length<=1){ Audio.sfx('bump'); this.msg='KEEP AT LEAST ONE KIN!'; return; } const m=S.party.splice(this.i,1)[0]; healOne(m); S.box.push(m); Audio.sfx('select'); this.msg=monName(m)+' STORED.'; }
      else { if(S.party.length>=6){ Audio.sfx('bump'); this.msg='YOUR TEAM IS FULL!'; return; } const m=S.box.splice(this.i,1)[0]; healOne(m); S.party.push(m); Audio.sfx('select'); this.msg=monName(m)+' JOINED THE TEAM.'; }
    }
  }
  draw(){
    ctx.fillStyle='#3a4a6a'; ctx.fillRect(0,0,W,H); drawText(ctx,'KIN STORAGE',6,4,'#fff');
    for(const s of [0,1]){ const x=s?81:2, L=s?S.box:S.party; box(x,14,77,100); drawText(ctx,s?'STORAGE':'TEAM',x+6,19,this.side===s?UI.hi:UI.line);
      const rows=8, sc=Math.max(0,Math.min(this.i-rows+1,L.length-rows));
      for(let k=0;k<rows;k++){ const j=s===this.side?k+sc:k; const m=L[j]; if(!m) break; const y=30+k*10; drawText(ctx,SPECIES[m.id].name.slice(0,7),x+12,y,UI.ink); drawText(ctx,''+m.lvl,x+72-textWidth(''+m.lvl),y,UI.line); if(s===this.side&&j===this.i) cursor(x+4,y); }
      if(!L.length) drawText(ctx,'EMPTY',x+12,30,UI.dim); }
    box(0,116,160,28); drawText(ctx,this.msg||'A: MOVE KIN  ◀▶: SWITCH\nB: DONE',8,122,UI.ink);
  }
}
function healOne(m){ m.hp=maxHp(m); m.status=null; }

// ---------- Options ----------
class OptionsScene{
  constructor(){ this.opaque=true; this.i=0; }
  items(){ return [['MUSIC',S.opts.music?'ON':'OFF'],['SOUND FX',S.opts.sfx?'ON':'OFF'],['TEXT SPEED',['SLOW','MID','FAST'][S.opts.text]],['CHANGELOG',''],['DONE','']]; }
  update(){
    const n=5;
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    const chg=Input.pressed('a')||Input.pressed('left')||Input.pressed('right');
    if(Input.pressed('b')||(Input.pressed('a')&&this.i===4)){ Audio.sfx('back'); saveGame(true); pop(this); return; }
    if(!chg) return;
    if(this.i===0){ S.opts.music=!S.opts.music; Audio.setMusic(S.opts.music); }
    if(this.i===1){ S.opts.sfx=!S.opts.sfx; Audio.setSfx(S.opts.sfx); }
    if(this.i===2){ S.opts.text=(S.opts.text+(Input.pressed('left')?2:1))%3; }
    if(this.i===3 && Input.pressed('a')){ push(new ChangelogScene()); }
    Audio.sfx('blip');
  }
  draw(){
    ctx.fillStyle='#dfe8f0'; ctx.fillRect(0,0,W,H); box(4,4,152,96); drawText(ctx,'OPTIONS',12,11,UI.line);
    this.items().forEach(([a,b],k)=>{ const y=26+k*13; drawText(ctx,a,20,y,UI.ink); drawText(ctx,b,146-textWidth(b),y,UI.hi); if(k===this.i) cursor(10,y); });
    drawVersionButton(36,106,this.i===3);
  }
}
// Version button, styled like the handheld's own pill buttons
function drawVersionButton(x,y,sel){
  const w=88; ctx.fillStyle='#202838'; ctx.fillRect(x+2,y,w-4,16); ctx.fillRect(x,y+2,w,12);
  ctx.fillStyle=sel?'#e05a4a':'#5a6890'; ctx.fillRect(x+2,y+2,w-4,12); ctx.fillStyle=sel?'#ff8a7a':'#7a88b0'; ctx.fillRect(x+3,y+2,w-6,2);
  const v='V'+VERSION; drawText(ctx,v,x+w/2-textWidth(v)/2,y+5,'#ffffff');
  drawText(ctx,'VIEW CHANGELOG',x+w/2-textWidth('VIEW CHANGELOG')/2,y+19,UI.line);
}

// ---------- Changelog ----------
class ChangelogScene{
  constructor(){ this.opaque=true; this.s=0; this.lines=[];
    for(const raw of CHANGELOG_MD.split('\n')){ let l=raw.replace(/\*\*/g,'').replace(/`/g,''); if(/^# /.test(l)) continue;
      if(/^## /.test(l)){ this.lines.push(''); this.lines.push({h:l.slice(3)}); continue; }
      const bullet=/^\s*- /.test(l); l=l.replace(/^\s*- /,''); if(!l.trim()) continue;
      wrapText(l,bullet?22:24).forEach((w,k)=>this.lines.push((bullet?(k?'  ':'- '):'')+w)); }
    while(this.lines[0]==='') this.lines.shift(); }
  update(){ const mx=Math.max(0,this.lines.length-13);
    if(Input.repeat('down')) this.s=Math.min(mx,this.s+1); if(Input.repeat('up')) this.s=Math.max(0,this.s-1);
    if(Input.repeat('right')) this.s=Math.min(mx,this.s+12); if(Input.repeat('left')) this.s=Math.max(0,this.s-12);
    if(Input.pressed('b')||Input.pressed('a')){ Audio.sfx('back'); pop(this); } }
  draw(){
    ctx.fillStyle='#202838'; ctx.fillRect(0,0,W,H); drawText(ctx,'CHANGELOG',6,4,'#ffd86a'); drawText(ctx,'V'+VERSION,154-textWidth('V'+VERSION),4,'#9098a8');
    box(0,13,160,121);
    for(let k=0;k<13;k++){ const l=this.lines[this.s+k]; if(l==null) break; const y=19+k*9; if(typeof l==='object') drawText(ctx,l.h.slice(0,24),6,y,UI.hi); else drawText(ctx,l,6,y,UI.ink); }
    const mx=Math.max(1,this.lines.length-13); ctx.fillStyle=UI.dim; ctx.fillRect(155,17,2,113); ctx.fillStyle=UI.hi; ctx.fillRect(155,17+Math.round(100*this.s/mx),2,13);
    drawText(ctx,'▲▼ SCROLL  B: BACK',6,136,'#9098a8');
  }
}

// ---------- Name entry ----------
class NameScene{
  constructor(){ this.opaque=true; this.name=''; this.c=0; this.r=0; this.keys=['ABCDEFGHI','JKLMNOPQR','STUVWXYZ ','<<<   END']; }
  update(){
    if(Input.repeat('left')){ this.c=(this.c+8)%9; Audio.sfx('blip'); } if(Input.repeat('right')){ this.c=(this.c+1)%9; Audio.sfx('blip'); }
    if(Input.repeat('up')){ this.r=(this.r+3)%4; Audio.sfx('blip'); } if(Input.repeat('down')){ this.r=(this.r+1)%4; Audio.sfx('blip'); }
    if(Input.pressed('b')){ this.name=this.name.slice(0,-1); Audio.sfx('back'); }
    if(Input.pressed('start')){ this.r=3; this.c=8; }
    if(Input.pressed('a')){
      if(this.r===3){ if(this.c<3){ this.name=this.name.slice(0,-1); Audio.sfx('back'); return; } if(this.c>=6){ if(!this.name.trim()) this.name='RIO'; Audio.sfx('select'); pop(this,this.name.trim()); return; } return; }
      const ch=this.keys[this.r][this.c]; if(this.name.length<7){ this.name+=ch; Audio.sfx('blip'); }
    }
  }
  draw(){
    ctx.fillStyle='#e0ecf8'; ctx.fillRect(0,0,W,H); box(4,4,152,34); drawText(ctx,'YOUR NAME?',12,11,UI.line);
    ctx.drawImage(personSprite('player','down',0),132,12);
    const shown=this.name+((frame>>4)%2&&this.name.length<7?'_':''); drawText(ctx,shown,14,24,UI.ink,1);
    box(4,42,152,98);
    for(let r=0;r<4;r++) for(let c=0;c<9;c++){ const x=18+c*15, y=52+r*20;
      let ch=this.keys[r][c]; if(r===3){ if(c===0) ch='DEL'; else if(c===6) ch='END'; else ch=''; }
      if(ch) drawText(ctx,ch,x,y,UI.ink);
      const selc=r===3?(this.c<3?0:this.c>=6?6:-1):this.c;
      if(r===this.r && (r<3?c===this.c:c===selc)) cursor(x-8,y);
    }
    drawText(ctx,'B: DELETE  START: DONE',14,128,UI.dim);
  }
}

// ---------- Title ----------
class TitleScene{
  constructor(){ this.opaque=true; this.t=0; this.i=0; this.has=!!loadGame(); this.stage=0; Audio.play('title'); this.parade=DEX_ORDER.filter(k=>k!=='lumira'); }
  opts(){ return this.has?['CONTINUE','NEW GAME']:['NEW GAME']; }
  verY(){ return 84+8+this.opts().length*11+4; }
  update(){
    this.t++; if(this.stage===0){ if(this.t>30&&(Input.pressed('a')||Input.pressed('start'))){ this.stage=1; Audio.sfx('select'); } return; }
    const n=this.opts().length+1;
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); } if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    if(Input.pressed('select')){ push(new ShellScene()); return; }
    if(Input.pressed('a')||Input.pressed('start')){
      Audio.sfx('select');
      if(this.i===n-1){ push(new ChangelogScene()); return; }
      const o=this.opts()[this.i];
      if(o==='CONTINUE'){ S=loadGame(); migrate(); beginWorld(); }
      else runScript(async()=>{ if(this.has){ const r=await ask('Start over? Your old save will be replaced!'); if(r!==0) return; } await newGame(); });
    }
    if(Input.pressed('b')) this.stage=0;
  }
  draw(){
    const t=this.t; const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#1a1440'); g.addColorStop(1,'#4a2a6a'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    for(let i=0;i<30;i++){ const x=(i*47)%W, y=(i*29)%70; ctx.fillStyle=(t+i*7)%50<25?'#fff6c0':'#8a7ab8'; ctx.fillRect(x,y,1,1); }
    // hills
    ctx.fillStyle='#2a6a4a'; ctx.beginPath(); ctx.ellipse(40,150,90,40,0,0,7); ctx.fill(); ctx.fillStyle='#1c4a3a'; ctx.beginPath(); ctx.ellipse(140,156,90,44,0,0,7); ctx.fill();
    // logo
    const lx=80-textWidth('GLIMMERKIN',2)/2, ly=16+(Math.sin(t/30)*2|0);
    drawText(ctx,'GLIMMERKIN',lx+2,ly+2,'#1a0c2a',2); drawText(ctx,'GLIMMERKIN',lx,ly,'#ffd86a',2); drawText(ctx,'GLIMMERKIN',lx,ly,'#ffd86a',2);
    ctx.fillStyle='#fff6c0'; for(let i=0;i<10;i++) if((t>>2)%10===i) ctx.fillRect(lx+i*12+4,ly-2,2,2);
    drawText(ctx,'CATCH THE LIGHT',80-textWidth('CATCH THE LIGHT')/2,36,'#e4a8ff');
    // parade of kin
    const id=this.parade[Math.floor(t/120)%this.parade.length]; const k=(t%120); const x=k<15?160-k*5:k>105?80-24-(k-105)*6:56;
    ctx.drawImage(kinSprite(id,48),x,48);
    if(this.stage===0){ if((t>>5)%2) drawText(ctx,'PRESS START',80-textWidth('PRESS START')/2,104,'#ffffff'); drawText(ctx,'V'+VERSION,4,134,'#8a7ab8'); return; }
    const O=this.opts(); box(36,84,88,8+O.length*11);
    O.forEach((s,j)=>{ drawText(ctx,s,52,89+j*11,UI.ink); if(j===this.i) cursor(44,89+j*11); });
    drawVersionButton(36,this.verY(),this.i===O.length);
  }
}
async function newGame(){
  const name=await push(new NameScene());
  S=newSave(name); applyShell();
  await fadeOut(10); scenes.length=0; G.fade=1;
  push(new IntroScene()).then(()=>{});
  await fadeIn(10);
}
class IntroScene{
  constructor(){ this.opaque=true; this.t=0; runScript(async()=>{ await wait(20);
    await sayAll(['Welcome to the world of GLIMMERKIN!','Kin are curious creatures drawn to light. People and kin have travelled together for as long as anyone remembers.','Carry a lantern, and the kin who like you will come along.','Your story starts in the little town of DAWNMERE. Have fun, '+S.name+'!']);
    await fadeOut(12); pop(this); beginWorld(); await fadeIn(12); }); }
  update(){ this.t++; }
  draw(){ ctx.fillStyle='#1a1440'; ctx.fillRect(0,0,W,H); const ids=['cindle','sprigg','puddlit']; ids.forEach((id,k)=>ctx.drawImage(kinSprite(id,40),12+k*48,30+(Math.sin(this.t/12+k)*3|0))); }
}
function migrate(){ const d=newSave(S.name); for(const k in d) if(S[k]===undefined) S[k]=d[k]; for(const k in d.unlocked) if(!S.unlocked[k]) S.unlocked[k]=d.unlocked[k]; for(const k in d.opts) if(S.opts[k]===undefined) S.opts[k]=d.opts[k]; }
function beginWorld(){
  scenes.length=0; Audio.setMusic(S.opts.music); Audio.setSfx(S.opts.sfx); applyShell();
  world=new World(); push(world); checkUnlocks();
}
