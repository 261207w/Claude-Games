// ===== Core engine: loop, input, scenes, UI helpers =====
const VERSION = '0.1.1';
const W=160, H=144;
const SAVE_KEY='glimmerkin-save-v1', SHELL_KEY='glimmerkin-shell-v1';
let cv, ctx, S=null;
const scenes=[]; const timers=[]; let frame=0;
const G={ fade:0, busy:0, toasts:[], flash:0 };

// ---------- Input ----------
const BTN=['up','down','left','right','a','b','start','select'];
const Input={ held:{}, q:{}, cur:{}, rt:{}, src:{},
  press(b,src){ src=src||'k'; this.src[b]=this.src[b]||{}; if(this.src[b][src]) return; this.src[b][src]=1;
    if(!this.held[b]){ this.held[b]=true; this.q[b]=true; this.rt[b]=0; } Audio.init(); },
  release(b,src){ src=src||'k'; if(this.src[b]) delete this.src[b][src]; if(!this.src[b]||!Object.keys(this.src[b]).length) this.held[b]=false; },
  releaseAll(){ for(const b of BTN){ this.held[b]=false; this.src[b]={}; } },
  update(){ this.cur=this.q; this.q={}; this.rep={};
    for(const b of BTN){ if(this.held[b]){ this.rt[b]++; if(this.rt[b]>16 && (this.rt[b]-16)%5===0) this.rep[b]=true; } } },
  pressed(b){ return !!this.cur[b]; },
  repeat(b){ return !!this.cur[b] || !!this.rep[b]; },
  dir(){ for(const d of ['up','down','left','right']) if(this.held[d]) return d; return null; },
};
const KEYMAP={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',
  KeyZ:'a',KeyJ:'a',Space:'a',KeyX:'b',KeyK:'b',Backspace:'b',Escape:'b',Enter:'start',KeyP:'start',ShiftLeft:'select',ShiftRight:'select',Tab:'select'};
window.addEventListener('keydown',e=>{ const b=KEYMAP[e.code]; if(b){ e.preventDefault(); if(!e.repeat) Input.press(b,'k'); pressFx(b,true); } });
window.addEventListener('keyup',e=>{ const b=KEYMAP[e.code]; if(b){ e.preventDefault(); Input.release(b,'k'); pressFx(b,false); } });
window.addEventListener('blur',()=>Input.releaseAll());

// ---------- Scenes ----------
function push(sc){ return new Promise(res=>{ sc._res=res; scenes.push(sc); if(sc.enter) sc.enter(); }); }
function pop(sc,val){ const i=scenes.indexOf(sc); if(i>=0) scenes.splice(i,1); if(sc._res) sc._res(val); }
function topScene(){ return scenes[scenes.length-1]; }
function wait(n){ return new Promise(r=>timers.push({n,r})); }
async function fadeOut(n=10){ for(let i=1;i<=n;i++){ G.fade=i/n; await wait(1);} }
async function fadeIn(n=10){ for(let i=n-1;i>=0;i--){ G.fade=i/n; await wait(1);} }
async function runScript(fn){ G.busy++; try{ await fn(); } catch(e){ console.error(e); } finally { G.busy--; } }

// ---------- Drawing helpers ----------
const UI={ bg:'#f8f8f0', ink:'#202838', line:'#5a6890', hi:'#e05a4a', dim:'#9098a8' };
function box(x,y,w,h){
  ctx.fillStyle=UI.ink; ctx.fillRect(x+1,y,w-2,h); ctx.fillRect(x,y+1,w,h-2);
  ctx.fillStyle=UI.bg; ctx.fillRect(x+2,y+2,w-4,h-4);
  ctx.fillStyle=UI.line; ctx.fillRect(x+3,y+3,w-6,1); ctx.fillRect(x+3,y+h-4,w-6,1); ctx.fillRect(x+3,y+3,1,h-6); ctx.fillRect(x+w-4,y+3,1,h-6);
}
function txt(s,x,y,c){ return drawText(ctx,s,x,y,c||UI.ink); }
function cursor(x,y){ if((frame>>4)%2===0||true) drawText(ctx,'▶',x,y,UI.hi); }
function hpBar(x,y,w,hp,max){
  ctx.fillStyle=UI.ink; ctx.fillRect(x,y,w+2,4);
  const f=Math.max(0,hp/max); const c=f>0.5?'#48c858':f>0.2?'#f0c030':'#e84838';
  ctx.fillStyle='#d8d8d0'; ctx.fillRect(x+1,y+1,w,2); ctx.fillStyle=c; ctx.fillRect(x+1,y+1,Math.ceil(w*f),2);
}
function typeTag(t,x,y){ const T=TYPES[t]; ctx.fillStyle=UI.ink; ctx.fillRect(x,y,32,9); ctx.fillStyle=T.col; ctx.fillRect(x+1,y+1,30,7); drawText(ctx,T.name.slice(0,5),x+16-textWidth(T.name.slice(0,5))/2,y+1,'#202838'); }

// ---------- Toasts ----------
function toast(t1,t2){ G.toasts.push({t1,t2,n:170}); if(G.toasts.length===1){ Audio.sfx('unlock'); shellFlash(); } }
function drawToasts(){
  const t=G.toasts[0]; if(!t) return;
  const tp=topScene(); if(tp && (tp.constructor.name==='Battle'||tp.constructor.name==='EvolveScene')) return;
  t.n--; const k=Math.min(1,(170-t.n)/10,t.n/10); const y=Math.round(-26+30*k);
  box(4,y,152,24); drawText(ctx,t.t1,10,y+5,UI.hi); drawText(ctx,t.t2,10,y+14,UI.ink);
  if(t.n<=0){ G.toasts.shift(); if(G.toasts.length){ Audio.sfx('unlock'); shellFlash(); } }
}

// ---------- Dialog ----------
class Dialog{
  constructor(text,opt){ opt=opt||{}; this.lines=wrapText(text,24); this.page=0; this.chars=0; this.keep=opt.keep; this.auto=opt.auto; this.t=0; this.choices=opt.choices; }
  get speed(){ return [1,2,4][S?S.opts.text:1]; }
  update(){
    if(this.menu) return this.menu.update();
    const pl=this.pageText(); this.t++;
    if(this.choices && this.chars>=pl.length && (this.page+1)*3>=this.lines.length){ this.menu=new Menu(this.choices,{cancel:true}); this.menu._res=v=>pop(this,v); return; }
    if(this.chars<pl.length){ this.chars+=this.speed; if(Input.pressed('a')||Input.pressed('b')) this.chars=pl.length; return; }
    if(this.auto && this.t>this.auto){ return this.next(); }
    if(Input.pressed('a')||Input.pressed('b')) this.next();
  }
  next(){ if((this.page+1)*3<this.lines.length){ this.page++; this.chars=0; Audio.sfx('blip'); } else { pop(this); } }
  pageText(){ return this.lines.slice(this.page*3,this.page*3+3).join('\n'); }
  draw(){
    box(0,104,160,40); const s=this.pageText().slice(0,Math.floor(this.chars));
    drawText(ctx,s,8,110,UI.ink);
    if(this.chars>=this.pageText().length && !this.keep && (frame>>4)%2) drawText(ctx,'▼',146,134,UI.hi);
  }
}
function say(text,opt){ return push(new Dialog(text,opt)); }
async function sayAll(arr){ for(const t of arr) await say(t); }

// ---------- List menu ----------
class Menu{
  constructor(items,opt){ opt=opt||{}; this.items=items; this.i=opt.start||0; this.x=opt.x; this.y=opt.y; this.w=opt.w; this.cancel=opt.cancel!==false; this.rows=opt.rows||items.length; this.scroll=0; this.under=opt.under; this.onMove=opt.onMove; this.title=opt.title;
    if(this.w==null) this.w=Math.max(...items.map(s=>textWidth(s)+22),40);
    this.h=this.rows*11+8+(this.title?10:0); if(this.x==null) this.x=W-this.w; if(this.y==null) this.y=104-this.h; }
  update(){
    const n=this.items.length;
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); this.onMove&&this.onMove(this.i); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); this.onMove&&this.onMove(this.i); }
    if(this.i<this.scroll) this.scroll=this.i; if(this.i>=this.scroll+this.rows) this.scroll=this.i-this.rows+1;
    if(Input.pressed('a')){ Audio.sfx('select'); pop(this,this.i); }
    else if(Input.pressed('b') && this.cancel){ Audio.sfx('back'); pop(this,-1); }
  }
  draw(){
    if(this.under) this.under.draw();
    box(this.x,this.y,this.w,this.h); let oy=this.y+5;
    if(this.title){ drawText(ctx,this.title,this.x+6,oy,UI.line); oy+=10; }
    for(let k=0;k<this.rows && k+this.scroll<this.items.length;k++){
      const j=k+this.scroll; drawText(ctx,this.items[j],this.x+13,oy+k*11,UI.ink);
      if(j===this.i) cursor(this.x+5,oy+k*11);
    }
    if(this.scroll>0) drawText(ctx,'▶',this.x+this.w-9,this.y+3,UI.dim);
  }
}
function menu(items,opt){ return push(new Menu(items,opt)); }
function ask(text,items){ return push(new Dialog(text,{keep:true,choices:items||['YES','NO']})); }

// ---------- Main loop ----------
let last=0, acc=0;
function loop(t){
  requestAnimationFrame(loop);
  if(!last) last=t; acc+=Math.min(100,t-last); last=t;
  let steps=0;
  while(acc>=1000/60 && steps<4){ acc-=1000/60; tick(); steps++; }
  render();
}
function tick(){
  frame++; Input.update();
  const sc=topScene(); if(sc && sc.update) sc.update();
  for(let i=timers.length-1;i>=0;i--){ if(--timers[i].n<=0){ const t=timers.splice(i,1)[0]; t.r(); } }
  if(S) S.time=(S.time||0)+1/60;
}
function render(){
  ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
  let start=0; for(let i=scenes.length-1;i>=0;i--){ if(scenes[i].opaque){ start=i; break; } }
  for(let i=start;i<scenes.length;i++){ if(scenes[i].draw) scenes[i].draw(); }
  if(G.fade>0){ ctx.fillStyle=`rgba(0,0,0,${G.fade})`; ctx.fillRect(0,0,W,H); }
  if(G.flash>0){ ctx.fillStyle=`rgba(255,255,255,${G.flash})`; ctx.fillRect(0,0,W,H); G.flash=Math.max(0,G.flash-0.08); }
  drawToasts();
  applyTint();
}
// Screen tint: map luminance to a 4-shade palette
let TINT=null;
function applyTint(){
  if(!TINT) return;
  const img=ctx.getImageData(0,0,W,H), d=img.data, p=TINT;
  for(let i=0;i<d.length;i+=4){
    const l=d[i]*0.3+d[i+1]*0.55+d[i+2]*0.15; const k=l<60?0:l<120?1:l<185?2:3; const c=p[k];
    d[i]=c[0]; d[i+1]=c[1]; d[i+2]=c[2];
  }
  ctx.putImageData(img,0,0);
}
function setTint(id){ const s=SCREENS.find(x=>x.id===id); TINT=s&&s.pal?s.pal.map(hexToRgb):null; }

// ---------- Save ----------
function newSave(name){
  return { v:1, name:name||'RIO', map:'home', x:3, y:2, dir:'down', party:[], box:[], bag:{}, coins:300, flags:{}, caught:{}, seen:{},
    stats:{wins:0,losses:0,steps:0,catches:0}, heal:{map:'home',x:3,y:2},
    opts:{music:true,sfx:true,text:1}, time:0,
    unlocked:{shells:['grey','cream'],buttons:['plum','ink'],screens:['color','moss'],stickers:['star']},
    shell:loadShellPrefs() };
}
function saveGame(quiet){ if(!S) return; try{ localStorage.setItem(SAVE_KEY,JSON.stringify(S)); if(!quiet) Audio.sfx('save'); }catch(e){} }
function loadGame(){ try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(s&&s.v) return s; }catch(e){} return null; }
function defaultShell(){ return {shell:'grey',buttons:'plum',screen:'color',stickers:['star',null,null,null]}; }
function loadShellPrefs(){ try{ const s=JSON.parse(localStorage.getItem(SHELL_KEY)); if(s&&s.shell) return s; }catch(e){} return defaultShell(); }
function storeShellPrefs(){ try{ localStorage.setItem(SHELL_KEY,JSON.stringify(S.shell)); }catch(e){} }

// ---------- Unlocks ----------
const CATS=[['shells',SHELLS,'SHELL'],['buttons',BUTTONS,'BUTTONS'],['screens',SCREENS,'SCREEN'],['stickers',STICKERS,'STICKER']];
function checkUnlocks(){
  if(!S) return;
  for(const f of ['starter','juno1','seal1','glimwood','healed']) if(S.flags[f]) Tele.ev('milestone',f);
  const cc=caughtCount(S); for(const n of [3,6,10,15,19]) if(cc>=n) Tele.ev('milestone','caught'+n);
  for(const [key,list,label] of CATS){
    for(const p of list){ if(p.test && !S.unlocked[key].includes(p.id) && p.test(S)){ S.unlocked[key].push(p.id); toast('NEW '+label+' UNLOCKED!',p.name); } }
  }
}
