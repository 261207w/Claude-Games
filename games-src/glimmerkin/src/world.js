// ===== Overworld =====
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const OPP={up:'down',down:'up',left:'right',right:'left'};
class World{
  constructor(){ this.opaque=true; this.p={x:S.x,y:S.y,dir:S.dir,ox:0,oy:0,moving:0,walk:0}; this.turnT=0; this.bumpT=0; this.banner=0; this.load(S.map,S.x,S.y,S.dir,true); }
  load(id,x,y,dir,first){
    this.id=id; this.m=MAPS[id]; S.map=id; S.x=x; S.y=y; if(dir) S.dir=dir;
    Object.assign(this.p,{x,y,dir:dir||this.p.dir,ox:0,oy:0,moving:0});
    this.npcs=(this.m.npcs||[]).filter(n=>!n.cond||n.cond(S)).map(n=>({def:n,x:n.x,y:n.y,hx:n.x,hy:n.y,dir:n.dir,ox:0,oy:0,moving:0,walk:0,wt:60+Math.random()*120|0}));
    this.banner=this.m.indoor?0:120;
    Audio.play(this.m.music); Tele.ev('map',id);
    if(this.m.onEnter) this.m.onEnter(S);
  }
  refreshNpcs(){ const old=this.npcs; this.npcs=(this.m.npcs||[]).filter(n=>!n.cond||n.cond(S)).map(n=>{ const o=old.find(q=>q.def===n); return o||{def:n,x:n.x,y:n.y,hx:n.x,hy:n.y,dir:n.dir,ox:0,oy:0,moving:0,walk:0,wt:100}; }); }
  tile(x,y){ if(x<0||y<0||x>=this.m.w||y>=this.m.h) return null; return this.m.grid[y][x]; }
  itemAt(x,y){ return (this.m.items||[]).find(it=>it.x===x&&it.y===y&&!S.flags[it.id]); }
  npcAt(x,y){ return this.npcs.find(n=>(n.x===x&&n.y===y)||(n.moving&&n.tx===x&&n.ty===y)); }
  blocked(x,y,self){
    const t=this.tile(x,y); if(t===null) return true; if(SOLID.has(t)) return true;
    if(this.itemAt(x,y)) return true;
    const n=this.npcAt(x,y); if(n&&n!==self) return true;
    if(self && this.p.x===x&&this.p.y===y) return true;
    if(self && this.p.moving && this.p.tx===x && this.p.ty===y) return true;
    return false;
  }
  update(){
    // npcs
    for(const n of this.npcs){
      if(n.moving){ n.moving--; const [dx,dy]=DIRS[n.dir]; n.ox+=dx; n.oy+=dy; n.walk++; if(n.moving===0){ n.x=n.tx; n.y=n.ty; n.ox=n.oy=0; } continue; }
      if(n.def.wander && !G.busy && --n.wt<=0){
        n.wt=90+Math.random()*150|0; const d=['up','down','left','right'][Math.random()*4|0]; n.dir=d;
        const [dx,dy]=DIRS[d], nx=n.x+dx, ny=n.y+dy;
        if(Math.abs(nx-n.hx)<=2 && Math.abs(ny-n.hy)<=2 && !this.blocked(nx,ny,n) && !this.isWarp(nx,ny)) { n.tx=nx; n.ty=ny; n.moving=16; }
      }
    }
    if(this.banner>0) this.banner--;
    const p=this.p;
    if(p.moving){
      const sp=p.run?2:1; const [dx,dy]=DIRS[p.dir];
      for(let k=0;k<sp && p.moving;k++){ p.ox+=dx; p.oy+=dy; p.moving--; }
      p.walk+=sp;
      if(p.moving===0){ p.x=p.tx; p.y=p.ty; p.ox=p.oy=0; S.x=p.x; S.y=p.y; this.onStep(); }
      return;
    }
    if(G.busy) return;
    if(this.bumpT>0) this.bumpT--;
    if(Input.pressed('start')){ Audio.sfx('select'); runScript(()=>startMenu()); return; }
    if(Input.pressed('select')){ Audio.sfx('select'); runScript(()=>push(new ShellScene())); return; }
    if(Input.pressed('a')){ this.interact(); return; }
    const d=Input.dir();
    if(!d){ this.turnT=0; p.walk=0; return; }
    if(d!==p.dir && this.turnT===0){ p.dir=d; S.dir=d; this.turnT=1; this.turnHold=0; return; }
    if(this.turnT===1 && ++this.turnHold<5) return;
    this.turnT=2; p.dir=d; S.dir=d;
    const [dx,dy]=DIRS[d], nx=p.x+dx, ny=p.y+dy;
    if(this.blocked(nx,ny) && !this.isWarp(nx,ny)){ if(this.bumpT<=0){ Audio.sfx('bump'); this.bumpT=18; } p.walk=(p.walk+1)%64; return; }
    p.tx=nx; p.ty=ny; p.moving=16; p.run=Input.held.b;
  }
  isWarp(x,y){ return (this.m.warps||[]).some(w=>w.x===x&&w.y===y); }
  onStep(){
    S.stats.steps++;
    const w=(this.m.warps||[]).find(w=>w.x===this.p.x&&w.y===this.p.y);
    if(w){ runScript(()=>this.warp(w)); return; }
    const tr=(this.m.triggers||[]).find(t=>t.x===this.p.x&&t.y===this.p.y);
    if(tr){ runScript(tr.run); return; }
    if(this.checkTrainers()) return;
    const t=this.tile(this.p.x,this.p.y);
    if((t===','||t===';') && this.m.encounters && S.party.length && Math.random()<0.11){ runScript(()=>wildEncounter(this.m.encounters)); }
  }
  async warp(w){
    Audio.sfx('door'); await fadeOut(8);
    this.load(w.to,w.tx,w.ty,w.dir);
    saveGame(true);
    await fadeIn(8);
  }
  checkTrainers(){
    for(const n of this.npcs){
      const T=n.def.trainer; if(!T || S.flags[n.def.id]) continue;
      const [dx,dy]=DIRS[n.dir];
      for(let k=1;k<=T.range;k++){
        const x=n.x+dx*k, y=n.y+dy*k;
        if(x===this.p.x && y===this.p.y){ runScript(()=>trainerSpotted(n,k)); return true; }
        const t=this.tile(x,y); if(t===null||SOLID.has(t)||this.npcAt(x,y)) break;
      }
    }
    return false;
  }
  facing(){ const [dx,dy]=DIRS[this.p.dir]; return [this.p.x+dx,this.p.y+dy]; }
  interact(){
    let [fx,fy]=this.facing();
    let n=this.npcAt(fx,fy);
    if(!n && this.tile(fx,fy)==='c'){ const [dx,dy]=DIRS[this.p.dir]; n=this.npcAt(fx+dx,fy+dy); }
    if(n){ runScript(()=>talkTo(n)); return; }
    const it=this.itemAt(fx,fy); if(it){ runScript(()=>pickItem(it)); return; }
    const sg=(this.m.signs||[]).find(s=>s.x===fx&&s.y===fy);
    if(sg){ runScript(async()=>{ if(sg.run) await sg.run(); else await say(sg.text); }); return; }
    const t=this.tile(fx,fy);
    if(t==='~') runScript(()=>say('The water is calm and clear.'));
  }
  // walk an npc n steps toward the player (used by trainers)
  async npcWalk(n,dir,steps){ for(let i=0;i<steps;i++){ const [dx,dy]=DIRS[dir]; n.dir=dir; n.tx=n.x+dx; n.ty=n.y+dy; n.moving=16; while(n.moving) await wait(1); } }
  draw(){
    const p=this.p, m=this.m;
    const camx=p.x*16+p.ox-72, camy=p.y*16+p.oy-64;
    const x0=Math.floor(camx/16), y0=Math.floor(camy/16);
    const af=(frame>>5)%2;
    if(m.indoor){ ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H); }
    for(let ty=y0;ty<=y0+10;ty++) for(let tx=x0;tx<=x0+11;tx++){
      let t=this.tile(tx,ty); if(t===null){ if(m.indoor) continue; t=m.border; }
      let v=0;
      if('RBXY'.includes(t)){ const L=this.tile(tx-1,ty), Rr=this.tile(tx+1,ty), D=this.tile(tx,ty+1); if(L!==t) v|=1; if(Rr!==t) v|=2; if(D!==t) v|=4; }
      else v=(tx*7+ty*13)&3;
      ctx.drawImage(tileCanvas(t,v,('~,;*'.includes(t))?af:0),tx*16-camx,ty*16-camy);
    }
    // items
    for(const it of m.items||[]){ if(S.flags[it.id]) continue; const sx=it.x*16-camx, sy=it.y*16-camy; if(sx<-16||sy<-16||sx>W||sy>H) continue; drawPickup(sx,sy,!!it.sticker); }
    // actors sorted by y
    const actors=this.npcs.map(n=>({y:n.y*16+n.oy,draw:()=>this.drawActor(n.def.look,n.dir,n.moving?((n.walk>>3)%4):0,n.x*16+n.ox-camx,n.y*16+n.oy-camy,n)}));
    actors.push({y:p.y*16+p.oy,draw:()=>this.drawActor('player',p.dir,(p.moving||p.walk)?((p.walk>>3)%4):0,72,64,null)});
    actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
    if(m.dark){ // forest gloom with a soft light around the player
      const g=ctx.createRadialGradient(80,72,20,80,72,110); g.addColorStop(0,'rgba(10,0,40,0)'); g.addColorStop(1,'rgba(10,0,40,0.55)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
      for(let i=0;i<6;i++){ const fx=(i*53+frame*0.3*(i%2?1:-1))%W, fy=(i*37+Math.sin(frame/40+i)*10+H)%H; ctx.fillStyle=(frame+i*20)%60<30?'#fff6a0':'#c8ff90'; ctx.fillRect((fx+W)%W|0,fy|0,1,1); }
    }
    if(this.banner>0){ const k=Math.min(1,this.banner/15,(120-this.banner)/10); const y=Math.round(-20+24*k); box(4,y,textWidth(m.name)+16,18); drawText(ctx,m.name,12,y+6,UI.ink); }
    if(this.alert){ drawText(ctx,'!',this.alert.x+5,this.alert.y-10,'#e02020'); }
  }
  drawActor(look,dir,f,x,y,n){
    if(x<-16||y<-16||x>W||y>H) return;
    ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.fillRect(x+3,y+14,10,2);
    ctx.drawImage(personSprite(look,dir,f),x,y-2);
    // tall grass covers feet
    const tx=n?n.x:this.p.x, ty=n?n.y:this.p.y; const moving=n?n.moving:this.p.moving;
    const t=this.tile(tx,ty);
    if((t===','||t===';') && !moving){ const tc=tileCanvas(t,0,0); ctx.drawImage(tc,0,9,16,7,x,y+9,16,7); }
  }
}
function drawPickup(x,y,sticker){
  const b=Math.sin(frame/10)*1.5|0;
  ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.fillRect(x+4,y+12,8,2);
  if(sticker){ ctx.fillStyle='#ffffff'; ctx.fillRect(x+3,y+3+b,10,10); ctx.fillStyle='#ff6ab0'; ctx.fillRect(x+4,y+4+b,8,8); drawText(ctx,'★',x+5,y+5+b,'#fff6a0'); }
  else { ctx.fillStyle=UI.ink; ctx.fillRect(x+4,y+4+b,8,9); ctx.fillStyle='#ffd86a'; ctx.fillRect(x+5,y+5+b,6,7); ctx.fillStyle='#fff6c0'; ctx.fillRect(x+6,y+6+b,2,3); ctx.fillStyle='#8a6a3a'; ctx.fillRect(x+6,y+2+b,4,2); }
  if((frame>>3)%8===0){ ctx.fillStyle='#fff'; ctx.fillRect(x+12,y+2+b,1,1); }
}
let world=null;

// ---------- Interactions & story ----------
async function talkTo(n){
  const d=n.def; const w=world; n.dir=OPP[w.p.dir];
  if(d.trainer && !S.flags[d.id]){ await trainerBattle(n); return; }
  if(d.trainer){ await say(d.trainer.after); return; }
  if(d.run){ await d.run(n); return; }
  await say(d.text);
}
async function trainerSpotted(n,dist){
  const w=world; Audio.sfx('alert'); Audio.play('trainer');
  const camx=w.p.x*16-72, camy=w.p.y*16-64;
  w.alert={x:n.x*16-camx,y:n.y*16-camy}; await wait(30); w.alert=null;
  if(dist>1) await w.npcWalk(n,n.dir,dist-1);
  w.p.dir=OPP[n.dir]; S.dir=w.p.dir;
  await trainerBattle(n);
}
async function trainerBattle(n){
  const d=n.def, T=d.trainer;
  Audio.play('trainer');
  await say(T.name+': '+T.before);
  const res=await startBattle({trainer:T, team:T.team.map(([id,l])=>makeMon(id,l)), music:'trainer'});
  if(res==='win'){ S.flags[d.id]=1; await say(T.name+': '+T.after); }
  Audio.play(world.m.music);
}
async function pickItem(it){
  S.flags[it.id]=1; Audio.sfx('item');
  if(it.sticker){ S.flags['st_'+it.sticker]=1; await say('You found a '+STICKERS.find(s=>s.id===it.sticker).name+' STICKER! Put it on your handheld from the SHELL menu.'); checkUnlocks(); }
  else { addItem(it.item,it.n||1); await say('You found '+(it.n>1?it.n+' ':'a ')+ITEMS[it.item].name+(it.n>1?'S':'')+'!'); }
  saveGame(true);
}
function addItem(id,n){ S.bag[id]=(S.bag[id]||0)+n; }
async function noStarterBlock(){
  if(S.flags.starter) return;
  Audio.sfx('alert');
  await say('WREN: Wait! Wild kin live in the tall grass. Come to my lab first. It is the one with the blue roof!');
  await world.npcWalkPlayer('down');
}
World.prototype.npcWalkPlayer=async function(dir){ const p=this.p; const [dx,dy]=DIRS[dir]; p.dir=dir; p.tx=p.x+dx; p.ty=p.y+dy; p.moving=16; p.run=false; while(p.moving) await wait(1); p.dir=OPP[dir]; };

async function talkMum(){
  if(!S.flags.starter){ await say('MUM: Morning, '+S.name+'! Keeper Wren was looking for you. Her lab is across the square.'); return; }
  if(!S.flags.mum_gift){ S.flags.mum_gift=1; addItem('berry',3); Audio.sfx('item'); await say('MUM: A kin of your own! Take these BERRIES for the road. And come home if you get tired, your bed is always made.'); return; }
  await say('MUM: Your bed upstairs is always ready if your kin need a rest.');
}
async function bedRest(){
  const r=await ask('Take a nap?'); if(r!==0) return;
  await fadeOut(12); healParty(); Audio.sfx('heal'); await wait(50); await fadeIn(12);
  S.heal={map:'home',x:8,y:2}; S.flags.healed=1; checkUnlocks(); saveGame(true);
  await say('You feel rested! Your kin are full of energy.');
}
async function talkNeighbor(){
  if(!S.flags.nb_gift && S.flags.starter){ S.flags.nb_gift=1; addItem('lantern',2); Audio.sfx('item'); await say('Oh, you have a kin now? Here, take these 2 LANTERNS. They were my grandad\'s.'); return; }
  await say('I love watching the lanterns over the pond at night. Wild kin come right up to see them.');
}
async function talkJunoLab(){
  if(!S.flags.starter) await say('JUNO: Hey '+S.name+'! Wren said we could each pick a kin. Go on, you choose first. I already know which one beats yours, hehe.');
  else await say('JUNO: My kin and I are going to be the best team in the whole region. See you out there!');
}
async function talkWren(){
  if(!S.flags.starter){ await sayAll(['WREN: Ah, '+S.name+'! Right on time.','WREN: Kin are creatures drawn to light. People who travel with them carry a lantern.','WREN: On the table are three lanterns, each with a kin inside. Pick the one you like!']); return; }
  if(!S.flags.wren_lanterns){ S.flags.wren_lanterns=1; addItem('lantern',5); Audio.sfx('item');
    await sayAll(['WREN: Take these 5 LANTERNS. When a wild kin is weak, use one from your BAG to catch it.','WREN: Your handheld also keeps a KIN LOG of everything you see and catch. Try to fill it!','WREN: Oh, and Brookfield to the north has a Warden. Beat her to win a Seal!']); return; }
  const n=caughtCount(S); await say('WREN: Your KIN LOG has '+n+' caught. '+(n<5?'Plenty more out there!':n<12?'Wonderful progress!':'Remarkable! You are a real keeper now.'));
}
async function pickStarter(id){
  if(S.flags.starter){ await say('An empty lantern stand.'); return; }
  const sp=SPECIES[id]; S.seen[id]=1;
  await push(new KinPreview(id));
  const r=await ask('Choose '+sp.name+', the '+sp.types[0]+' kin?'); if(r!==0) return;
  const mon=makeMon(id,5); S.party.push(mon); S.caught[id]=1; S.flags.starter=id;
  Audio.sfx('catch'); await say(S.name+' received '+sp.name+'!');
  const rivalPick={cindle:'puddlit',sprigg:'cindle',puddlit:'sprigg'}[id]; S.flags.rival=rivalPick;
  await say('JUNO: Then I pick '+SPECIES[rivalPick].name+'! Its element beats yours. See you on Fernway!');
  S.flags.juno_left=1; world.refreshNpcs(); S.seen[rivalPick]=1;
  checkUnlocks(); saveGame(true);
  await say('WREN: Come and talk to me before you head out, I have something for you.');
}
class KinPreview{
  constructor(id){ this.id=id; this.t=0; }
  update(){ this.t++; if(this.t>20&&(Input.pressed('a')||Input.pressed('b'))) pop(this); }
  draw(){ box(36,10,88,88); const sp=SPECIES[this.id]; ctx.drawImage(kinSprite(this.id,48),56,18+(Math.sin(this.t/8)*2|0)); drawText(ctx,sp.name,80-textWidth(sp.name)/2,70,UI.ink); typeTag(sp.types[0],64,81); }
}
async function junoRoute(fromTalk){
  if(!S.flags.starter || S.flags.juno1) return;
  if(!fromTalk && S.flags.juno_try && !fromTalk) { /* already met, only by talking */ return; }
  const w=world; const n=w.npcs.find(q=>q.def.id==='juno_route');
  Audio.play('trainer');
  if(!S.flags.juno_try){ Audio.sfx('alert'); await say('JUNO: '+S.name+'! Let\'s see whose kin is stronger. Battle!'); }
  else await say('JUNO: Back for a rematch? Bring it!');
  S.flags.juno_try=1;
  const rp=S.flags.rival; const team=[makeMon(rp,6)];
  if(S.flags.juno_try && S.stats.wins>2) team.unshift(makeMon('fluffin',4));
  const res=await startBattle({trainer:{name:'JUNO'},team,music:'trainer',noBlackout:true});
  if(res==='win'){ S.flags.juno1=1; await say('JUNO: What?! You got lucky! I will be stronger next time. See you around!'); w.refreshNpcs(); checkUnlocks(); }
  else { healParty(); await say('JUNO: Ha! My kin was stronger. Here, I patched yours up. Find me here for a rematch!'); }
  Audio.play(w.m.music); saveGame(true);
}
async function talkTradeOld(){
  await say('Long ago, kin did not come in elements at all. Then the five lights fell from the sky... or so my granny said.');
}
function healParty(){ for(const m of S.party){ m.hp=maxHp(m); m.status=null; } }
async function hearthHeal(){
  const r=await ask('KEEPER: Welcome to the Hearth! Shall I rest your kin?'); if(r!==0){ await say('KEEPER: Come back any time!'); return; }
  await say('KEEPER: Okay, warming them by the fire...');
  Audio.sfx('heal'); await wait(70); healParty();
  S.heal={map:'hearth',x:3,y:4}; S.flags.healed=1; checkUnlocks(); saveGame(true);
  await say('KEEPER: All better! Your kin are glowing.');
}
async function talkMaple(){
  if(S.flags.seal1){ await say('MAPLE: You have the FERN SEAL. The next Warden is far beyond Glimwood. Keep growing!'); return; }
  await sayAll(['MAPLE: I am Maple, Warden of Brookfield. My ROOT kin have deep roots and long patience.','MAPLE: Show me how bright your lantern burns!']);
  Audio.play('trainer');
  const res=await startBattle({trainer:{name:'WARDEN MAPLE'},team:WARDEN_TEAM.map(([id,l])=>makeMon(id,l)),music:'trainer',coins:600});
  if(res==='win'){
    S.flags.seal1=1; Audio.sfx('levelup');
    await sayAll(['MAPLE: Wonderful! You and your kin grew together.','You received the FERN SEAL!','MAPLE: Take this too.']);
    addItem('bright',3); addItem('revive',1); Audio.sfx('item'); await say('You got 3 BRIGHT LANTERNS and a WAKE SEED!');
    checkUnlocks(); saveGame(true);
  }
  Audio.play(world.m.music);
}
async function shop(){
  await say('CLERK: Welcome! Lanterns, berries, the works.');
  await push(new ShopScene(['lantern','bright','berry','bigberry','cool','revive']));
}
async function shellShop(){
  await say('TINKER: I make handheld parts! New shells, buttons, screens and stickers. Have a look.');
  await push(new ShellShopScene());
}
async function openBox(){ await push(new BoxScene()); }

// ---------- Encounters ----------
function pickWeighted(list){ const tot=list.reduce((a,b)=>a+b[1],0); let r=Math.random()*tot; for(const e of list){ r-=e[1]; if(r<0) return e[0]; } return list[0][0]; }
async function wildEncounter(enc){
  const id=pickWeighted(enc.list); let lv=enc.lv[0]+Math.floor(Math.random()*(enc.lv[1]-enc.lv[0]+1));
  if(id==='lumira') lv=12;
  await startBattle({wild:makeMon(id,lv),music:'battle'});
  Audio.play(world.m.music);
}
