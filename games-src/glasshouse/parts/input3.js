/* ---------- input ---------- */
function ppos(e){return [e.clientX,e.clientY]}
cv.addEventListener('pointerdown',e=>{
  if(paused)return;audioInit();
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  inputs[e.pointerType==='touch'||e.pointerType==='pen'?'touch':'mouse']++;
  if(hintStage===1){hintStage=2;setTimeout(()=>{if(hintStage===2&&mode==='play')toast('See something on your card? Tap it.',2600)},2500)}
  const [x,y]=ppos(e);ptrs.set(e.pointerId,{x,y,sx:x,sy:y,t0:performance.now(),dist:0,vx:0,vy:0});
  wipeStamp(x,y,0.6);kb.on=false;
  e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
  for(const ev of (evs.length?evs:[e])){
    const [x,y]=ppos(ev);const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<0.5)continue;
    wipeLine(p.x,p.y,x,y,1);
    // direction reversal squeak
    if(d>2){const dot=(dx*p.vx+dy*p.vy);if(dot<0&&Math.hypot(p.vx,p.vy)>3)sfx.squeak();p.vx=dx;p.vy=dy}
    p.dist+=d;p.x=x;p.y=y;wipeSpeed+=d;if(mode==='play'&&run)run.wipe+=d|0;
  }
  e.preventDefault();
});
function endPtr(e){
  const p=ptrs.get(e.pointerId);if(!p)return;ptrs.delete(e.pointerId);
  if(p.dist<14&&performance.now()-p.t0<380)trySpot(p.sx,p.sy);
}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',e=>ptrs.delete(e.pointerId));
cv.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('dblclick',e=>e.preventDefault());

addEventListener('keydown',e=>{
  const k=e.key;
  if(k==='Escape'){e.preventDefault();if(!$('#logPanel').classList.contains('hidden'))closeLog();else if(!$('#settings').classList.contains('hidden'))closeSettings();else if(!$('#book').classList.contains('hidden'))closeBook();else if(!$('#depot').classList.contains('hidden'))closeDepot();else if(mode!=='result')openSettings();return}
  if(anyModal())return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D',' '].includes(k)){
    if(document.activeElement&&document.activeElement.tagName==='BUTTON'&&k===' ')return;
    if(document.activeElement&&document.activeElement.tagName==='A'&&k===' ')return;
    e.preventDefault();audioInit();
    inputs.key++;if(!kb.on){kb.on=true;if(!kb.x){kb.x=W/2;kb.y=H*0.62}}
    kb.keys[k.toLowerCase()]=true;
  }
  if((k==='Enter'||k==='e'||k==='E')&&document.activeElement===cv){e.preventDefault();if(mode==='title'){startRoute(routeIdx);return}kb.on=true;trySpot(kb.x,kb.y)}
});
addEventListener('keyup',e=>{kb.keys[e.key.toLowerCase()]=false});
function updateKeys(dt){
  if(!kb.on)return;const K=kb.keys;const sp=(K[' ']?320:520)*dt;
  let dx=(K.arrowright||K.d?1:0)-(K.arrowleft||K.a?1:0),dy=(K.arrowdown||K.s?1:0)-(K.arrowup||K.w?1:0);
  const ox=kb.x,oy=kb.y;
  if(dx||dy){const l=Math.hypot(dx,dy);kb.x=clamp(kb.x+dx/l*sp,0,W);kb.y=clamp(kb.y+dy/l*sp,0,H)}
  if(K[' ']){if(ox!==kb.x||oy!==kb.y){wipeLine(ox,oy,kb.x,kb.y,1);const dd=Math.hypot(kb.x-ox,kb.y-oy);wipeSpeed+=dd;if(mode==='play'&&run)run.wipe+=dd;
      const vx=kb.x-ox,vy=kb.y-oy;if(kb.vx!==undefined&&vx*kb.vx+vy*kb.vy<0)sfx.squeak();kb.vx=vx;kb.vy=vy}
    else wipeStamp(kb.x,kb.y,dt*3)}
}

