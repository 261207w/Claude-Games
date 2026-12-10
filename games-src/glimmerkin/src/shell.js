// ===== The handheld shell: layout, touch controls, customisation =====
const $=s=>document.querySelector(s);
function layout(){
  const vv=window.visualViewport; const vw=vv?vv.width:innerWidth, vh=vv?vv.height:innerHeight;
  const sh=$('#shell'), leg=$('#legend');
  const land = vw/vh > 1.05;
  sh.classList.toggle('land',land); sh.classList.toggle('port',!land);
  const cs=getComputedStyle(document.documentElement);
  const st=parseFloat(cs.getPropertyValue('--sat'))||0, sb=parseFloat(cs.getPropertyValue('--sab'))||0, sl=parseFloat(cs.getPropertyValue('--sal'))||0, sr=parseFloat(cs.getPropertyValue('--sar'))||0;
  const aw=vw-sl-sr-8, showLeg=!matchMedia('(pointer:coarse)').matches; leg.style.display=showLeg?'block':'none';
  const ah=vh-st-sb-8-(showLeg?22:0);
  let u;
  if(land){ u=Math.min(aw/200, ah/100); } else { u=Math.min(aw/100, ah/178); }
  sh.style.fontSize=u+'px';
  // screen size in em: portrait 88 wide in a 96 bezel, landscape 95.5 wide in a 103 bezel
  const CW=land?95.5:88, CL=land?3.75:4, CT=land?3:4;
  // snap to whole device pixels per game pixel only when the screen is small (keeps pixels even)
  const dpr=window.devicePixelRatio||1, want=CW*u, k=Math.floor(want*dpr/160);
  const snap=k*160/dpr, w=(k>=2&&snap/want>=0.92)?snap:want; cv.style.width=w+'px'; cv.style.height=(w*0.9)+'px';
  cv.style.left=(CL*u+(want-w)/2)+'px'; cv.style.top=(CT*u+(want-w)*0.45)+'px';
}
window.addEventListener('resize',layout); if(window.visualViewport) visualViewport.addEventListener('resize',layout);
window.addEventListener('orientationchange',()=>setTimeout(layout,250));

// ---------- touch / mouse controls ----------
function bindControls(){
  document.querySelectorAll('[data-btn]').forEach(el=>{
    const b=el.dataset.btn;
    el.addEventListener('pointerdown',e=>{ e.preventDefault(); try{el.setPointerCapture(e.pointerId);}catch(_){} Input.press(b,'p'+e.pointerId); el.classList.add('down'); });
    const up=e=>{ Input.release(b,'p'+e.pointerId); el.classList.remove('down'); };
    el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); el.addEventListener('lostpointercapture',up);
  });
  // d-pad: direction from the touch point, slide between directions
  const dp=$('#dpad'); const act={};
  const setDir=(id,d)=>{ if(act[id]===d) return; if(act[id]){ Input.release(act[id],'d'+id); dp.classList.remove('d-'+act[id]); } act[id]=d; if(d){ Input.press(d,'d'+id); dp.classList.add('d-'+d); } };
  const dirFrom=e=>{ const r=dp.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width-0.5, y=(e.clientY-r.top)/r.height-0.5; if(Math.hypot(x,y)<0.09) return null; return Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down'); };
  dp.addEventListener('pointerdown',e=>{ e.preventDefault(); try{dp.setPointerCapture(e.pointerId);}catch(_){} setDir(e.pointerId,dirFrom(e)); });
  dp.addEventListener('pointermove',e=>{ if(act[e.pointerId]!==undefined) setDir(e.pointerId,dirFrom(e)); });
  const end=e=>{ setDir(e.pointerId,null); delete act[e.pointerId]; };
  dp.addEventListener('pointerup',end); dp.addEventListener('pointercancel',end); dp.addEventListener('lostpointercapture',end);
  $('#homeBtn').addEventListener('click',e=>{ e.preventDefault(); if(S) saveGame(true); goHub(); });
  $('#verBtn').addEventListener('click',e=>{ e.preventDefault(); Audio.init(); openChangelog(); });
  // tap the screen = A (or the version button on screens that show it)
  cv.addEventListener('pointerdown',e=>{ e.preventDefault(); Audio.init(); const r=cv.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width*W, y=(e.clientY-r.top)/r.height*H;
    const t=topScene(); const vb=t&&t.verRect?t.verRect():null;
    if(vb && x>=vb[0]&&x<=vb[0]+vb[2]&&y>=vb[1]&&y<=vb[1]+vb[3]){ openChangelog(); return; }
    Input.press('a','tap'); setTimeout(()=>Input.release('a','tap'),60); });
  document.addEventListener('gesturestart',e=>e.preventDefault());
  document.addEventListener('dblclick',e=>e.preventDefault());
  document.addEventListener('contextmenu',e=>e.preventDefault());
}
function openChangelog(){ if(!(topScene() instanceof ChangelogScene)) push(new ChangelogScene()); }
TitleScene.prototype.verRect=function(){ if(this.stage!==1) return null; return [36,this.verY(),88,26]; };
OptionsScene.prototype.verRect=function(){ return [36,106,88,26]; };
const KEY_EL={up:'#dpad',down:'#dpad',left:'#dpad',right:'#dpad',a:'#btnA',b:'#btnB',start:'#btnStart',select:'#btnSel'};
function pressFx(b,on){ const el=$(KEY_EL[b]); if(!el) return; if(el.id==='dpad') el.classList.toggle('d-'+b,on); else el.classList.toggle('down',on); }
function shellFlash(){ const l=$('#led'); l.classList.remove('flash'); void l.offsetWidth; l.classList.add('flash'); }
function goHub(){ location.href='../../'; }

// ---------- apply customisation ----------
function applyShell(cfg){
  cfg=cfg||(S&&S.shell)||loadShellPrefs();
  const sh=SHELLS.find(x=>x.id===cfg.shell)||SHELLS[0], bt=BUTTONS.find(x=>x.id===cfg.buttons)||BUTTONS[0];
  const el=$('#shell');
  el.style.setProperty('--main',sh.c[0]); el.style.setProperty('--dark',sh.c[1]); el.style.setProperty('--light',sh.c[2]); el.style.setProperty('--btn',bt.c);
  el.classList.toggle('clear',!!sh.clear); el.classList.toggle('metal',!!sh.metal);
  const lum=hexToRgb(sh.c[0][0]==='#'?sh.c[0]:'#9a7ac8'); el.classList.toggle('darkshell',(lum[0]*0.3+lum[1]*0.55+lum[2]*0.15)<110);
  for(let i=0;i<4;i++){ const s=$('#st'+i), id=cfg.stickers[i]; s.style.backgroundImage=id?`url(${stickerURL(id)})`:'none'; s.style.display=id?'block':'none'; }
  setTint(cfg.screen);
}

// ---------- in-game customiser ----------
class ShellScene{
  constructor(){ this.opaque=true; this.tab=0; this.i=0; this.slot=-1; this.sv=S||{unlocked:(loadGame()||newSave()).unlocked,shell:loadShellPrefs()}; this.cfg=this.sv.shell; }
  cat(){ return CATS[this.tab]; }
  list(){ const [key,list]=this.cat(); return list; }
  owned(p){ return this.sv.unlocked[this.cat()[0]].includes(p.id); }
  update(){
    if(this.slot>=0) return this.updateStickers();
    const L=this.list(); const isSt=this.tab===3; const n=isSt?4:L.length;
    if(Input.pressed('left')){ this.tab=(this.tab+3)%4; this.i=0; Audio.sfx('blip'); }
    if(Input.pressed('right')){ this.tab=(this.tab+1)%4; this.i=0; Audio.sfx('blip'); }
    if(Input.repeat('up')){ this.i=(this.i-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.i=(this.i+1)%n; Audio.sfx('blip'); }
    if(Input.pressed('b')||Input.pressed('select')){ Audio.sfx('back'); this.save(); pop(this); return; }
    if(Input.pressed('a')){
      if(isSt){ this.slot=this.i; const cur=this.cfg.stickers[this.slot]; const SL=this.stList(); this.j=Math.max(0,SL.indexOf(cur)); Audio.sfx('select'); return; }
      const p=L[this.i]; if(!this.owned(p)){ Audio.sfx('bump'); return; }
      const key=['shell','buttons','screen'][this.tab]; this.cfg[key]=p.id; Audio.sfx('select'); Tele.ev('shell'); applyShell(this.cfg); this.save();
    }
  }
  stList(){ return [null,...STICKERS.filter(p=>this.sv.unlocked.stickers.includes(p.id)).map(p=>p.id)]; }
  updateStickers(){
    const SL=this.stList(), n=SL.length;
    if(Input.repeat('up')){ this.j=(this.j-1+n)%n; Audio.sfx('blip'); }
    if(Input.repeat('down')){ this.j=(this.j+1)%n; Audio.sfx('blip'); }
    const prev=this.cfg.stickers.slice(); prev[this.slot]=SL[this.j]; applyShell(Object.assign({},this.cfg,{stickers:prev}));
    if(Input.pressed('a')){ this.cfg.stickers[this.slot]=SL[this.j]; Audio.sfx('select'); Tele.ev('shell'); this.slot=-1; applyShell(this.cfg); this.save(); }
    if(Input.pressed('b')){ Audio.sfx('back'); this.slot=-1; applyShell(this.cfg); }
  }
  save(){ if(S){ S.shell=this.cfg; saveGame(true); } else { const sv=loadGame(); if(sv){ sv.shell=this.cfg; try{localStorage.setItem(SAVE_KEY,JSON.stringify(sv));}catch(e){} } } try{ localStorage.setItem(SHELL_KEY,JSON.stringify(this.cfg)); }catch(e){} }
  draw(){
    ctx.fillStyle='#2a2440'; ctx.fillRect(0,0,W,H);
    const tabs=['SHELL','BUTTON','SCREEN','STICKER'];
    tabs.forEach((t,k)=>{ const x=2+k*39; ctx.fillStyle=k===this.tab?'#f8f8f0':'#4a4268'; ctx.fillRect(x,2,38,12); drawText(ctx,t.slice(0,6),x+19-textWidth(t.slice(0,6))/2,5,k===this.tab?UI.ink:'#b8b0d8'); });
    drawText(ctx,'◀▶',140,17,'#8a82b0');
    box(0,15,160,104);
    if(this.tab===3){
      if(this.slot<0){
        for(let k=0;k<4;k++){ const y=24+k*22, id=this.cfg.stickers[k]; drawText(ctx,'SPOT '+(k+1),16,y+4,UI.ink);
          if(id){ const st=STICKERS.find(s=>s.id===id); drawText(ctx,st.name,70,y+4,UI.line); } else drawText(ctx,'EMPTY',70,y+4,UI.dim);
          if(k===this.i) cursor(6,y+4); }
      } else {
        const SL=this.stList(); const rows=8, sc=Math.max(0,Math.min(this.j-rows+1,SL.length-rows));
        drawText(ctx,'SPOT '+(this.slot+1)+':',8,20,UI.line);
        for(let k=0;k<rows;k++){ const j=k+sc; if(j>=SL.length) break; const y=31+k*11; drawText(ctx,SL[j]?STICKERS.find(s=>s.id===SL[j]).name:'NONE',16,y,UI.ink); if(j===this.j) cursor(7,y); }
      }
      const total=STICKERS.length, got=this.sv.unlocked.stickers.length; drawText(ctx,'STICKERS '+got+'/'+total,90,20,UI.line);
    } else {
      const L=this.list(); const rows=9, sc=Math.max(0,Math.min(this.i-4,L.length-rows));
      const key=['shell','buttons','screen'][this.tab];
      for(let k=0;k<rows;k++){ const j=k+sc; if(j>=L.length) break; const p=L[j], y=20+k*11, own=this.owned(p);
        drawText(ctx,own?p.name:'???',16,y,own?UI.ink:UI.dim); if(this.cfg[key]===p.id) drawText(ctx,'★',148,y,UI.hi);
        if(!own){ ctx.fillStyle=UI.dim; ctx.fillRect(140,y+2,5,4); ctx.fillRect(141,y,3,2); }
        if(j===this.i) cursor(7,y); }
    }
    box(0,119,160,25);
    let info='';
    if(this.tab===3){ info=this.slot<0?'PICK A SPOT FOR A STICKER.':'A: STICK IT  B: CANCEL'; }
    else { const p=this.list()[this.i]; info=this.owned(p)?'A: EQUIP':'LOCKED: '+p.how.toUpperCase(); }
    drawText(ctx,wrapText(info,24).slice(0,2).join('\n'),8,124,UI.ink);
  }
}

// ---------- boot ----------
function boot(){
  cv=$('#screen'); ctx=cv.getContext('2d'); ctx.imageSmoothingEnabled=false;
  layout(); bindControls(); Tele.init(); applyShell(loadShellPrefs());
  const sv=loadGame(); if(sv){ Audio.setMusic(sv.opts.music); Audio.setSfx(sv.opts.sfx); }
  $('#verBtn .v').textContent='v'+VERSION;
  push(new TitleScene());
  requestAnimationFrame(loop);
  if(new URLSearchParams(location.search).has('debug')) window.GK={S:()=>S,setS:v=>S=v,scenes,push,beginWorld,newSave,makeMon,MAPS,startBattle,world:()=>world,Input,runScript,checkUnlocks,applyShell};
}
window.addEventListener('load',boot);
