
/* ---------- loop ---------- */
let last=performance.now(),headT=0,pruneT=0;
function update(dt){
  T+=dt;
  updateKeys(dt);
  if(mode==='play'||mode==='title'){breathT-=dt;if(breathT<=0){newBreath();breathT=(settings.gentle?6.5:4.6)*(1+0.2*upg('thermos'))+Math.random()*2.4}}
  updateBus(dt);updateExtras(dt);
  updateFog(dt);updateDrips(dt);updateRain(dt);
  for(const t of world.things){if(t.vx)t.x+=t.vx*dt;if(t.rise){t.y-=dt*H/40;if(t.y<-20)t.y=t.y0}}
  if(mode==='play'){headT-=dt;if(headT<=0){headT=0.25;updateCardHead();rainRate=(WX[legAt(cam+W/2).wx]||WX.rain).rain}}
  pruneT-=dt;if(pruneT<=0){pruneT=2;const lim=cam-2*SEGW;
    if(world.things.length&&world.things[0]!==undefined)world.things=world.things.filter(t=>t.x>lim||(t.kind==='sign'&&t.box[0]+t.box[2]>lim));
    if(world.blocks.length>60)world.blocks=world.blocks.filter(b=>b.x+b.w>cam-3*SEGW);
    for(let k=rings.length-1;k>=0;k--)if(rings[k].wx+rings[k].r<cam-60)rings.splice(k,1)}
}
function relayoutWorld(){
  const p=world.len?cam/world.len:0,done=world.stops.map(s=>s.done),wait=ride.wait;
  SEGW=Math.round(clamp(W,420,1500));layoutLines();
  ride.hudBottom=hudBottom();
  buildWorld(routeIdx,ride.seed,ride.card);segCache.clear();
  world.stops.forEach((s,i)=>s.done=!!done[i]);
  cam=p*world.len;rings.length=0;
  if(wait>0){const st=world.stops.find(s=>!s.done);if(st)cam=st.x-W/2}
  if(mode==='play'){planExtras();for(const m of world.moments)if(m.x<cam+W)m.t0=-999}
  if(mode==='title')vel=SEGW/14;
  else if(mode==='play'||mode==='ending')vel=Math.min(vel,SEGW/6.5);
}
function render(){
  const lg=world.legs.length?legAt(cam+W/2):{wx:'rain'},wx=WX[lg.wx]||WX.rain;
  sctx.setTransform(1,0,0,1,0,0);
  const i0=Math.max(0,Math.floor(cam/SEGW)),i1=Math.floor((cam+W)/SEGW);
  for(let i=i0;i<=i1;i++){const c=segCanvas(i);sctx.drawImage(c,Math.round((i*SEGW-cam)*DPR),0)}
  if(!world.segs.has(i1+1))populate(i1+1);
  sctx.setTransform(DPR,0,0,DPR,0,0);
  sctx.save();sctx.globalCompositeOperation='lighter';
  for(const b of blocksIn(cam-12*U,cam+W+12*U)){const l=b.lamp;if(!l)continue;const xx=l.x-2.4*U-cam;
    const gr=sctx.createRadialGradient(xx,l.y,0,xx,l.y,9*U);gr.addColorStop(0,hexA(l.col,0.55));gr.addColorStop(0.25,hexA(l.col,0.18));gr.addColorStop(1,hexA(l.col,0));sctx.fillStyle=gr;sctx.fillRect(xx-9*U,l.y-9*U,18*U,18*U)}
  sctx.restore();
  const cl=cam-30*U,cr=cam+W+30*U;
  for(const t of world.things){if(t.x<cl||t.x>cr)continue;drawThing(sctx,t,T,cam)}
  renderExtras(sctx);
  if(wx.snow){
    sctx.fillStyle='rgba(240,246,252,0.8)';
    for(let k=0;k<110;k++){const sp=0.35+(k%7)*0.08,x=((k*137.5+Math.sin(T*0.8+k)*18-cam*0.35)%W+W)%W,y=((k*97.3+T*H*0.09*sp)%(H+20))-10,r=0.8+(k%3)*0.7;sctx.beginPath();sctx.arc(x,y,r,0,7);sctx.fill()}
  }else{
    const sl=-3-vel*0.012;
    sctx.strokeStyle='rgba(190,215,235,0.22)';sctx.lineWidth=1;sctx.beginPath();
    const rs=T*900;for(let k=0;k<wx.lines;k++){const x=((k*137.5-cam*0.25)%W+W)%W,y=((k*97.3+rs*(0.8+(k%5)*0.08))%(H+40))-20;sctx.moveTo(x,y);sctx.lineTo(x+sl,y+16)}sctx.stroke();
  }
  bctx.setTransform(1,0,0,1,0,0);bctx.drawImage(sceneC,0,0);
  for(const d of rain){const a=clamp(Math.min(d.age*3,(d.life-d.age)*2),0,1);if(a<=0)continue;
    if(d.flake){sctx.fillStyle='rgba(245,250,255,'+(0.75*a)+')';sctx.beginPath();sctx.arc(d.x,d.y,d.r,0,7);sctx.fill();sctx.strokeStyle='rgba(245,250,255,'+(0.5*a)+')';sctx.lineWidth=0.7;for(let k=0;k<3;k++){const an=k*Math.PI/3;sctx.beginPath();sctx.moveTo(d.x-Math.cos(an)*d.r*1.8,d.y-Math.sin(an)*d.r*1.8);sctx.lineTo(d.x+Math.cos(an)*d.r*1.8,d.y+Math.sin(an)*d.r*1.8);sctx.stroke()}continue}
    const st=Math.min(1,Math.abs(d.vx)/60),rx=d.r*(1+st*0.6),ry=d.r*(1+Math.min(1,Math.abs(d.vy)/60)*0.5)*(1-st*0.25);lens(sctx,bgC,d.x,d.y,rx,ry,5,d.r*9);drawDropFx(sctx,d.x,d.y,rx,ry,a*0.8)}
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(sceneC,0,0);
  s1.drawImage(sceneC,0,0,s1C.width,s1C.height);s2.drawImage(s1C,0,0,s2C.width,s2C.height);
  writeMask();
  const FW=fogC.width,FH=fogC.height;
  fctx.setTransform(1,0,0,1,0,0);
  fctx.globalCompositeOperation='source-over';fctx.globalAlpha=1;fctx.imageSmoothingEnabled=true;
  fctx.drawImage(s2C,0,0,FW,FH);
  fctx.fillStyle=wx.snow?'rgba(150,172,190,0.52)':'rgba(132,160,180,0.5)';fctx.fillRect(0,0,FW,FH);
  fctx.globalCompositeOperation='lighter';fctx.globalAlpha=0.4;fctx.drawImage(s2C,0,0,FW,FH);fctx.globalAlpha=1;
  fctx.globalCompositeOperation='source-over';fctx.fillStyle=speckPat;fctx.globalAlpha=0.55;fctx.fillRect(0,0,FW,FH);fctx.globalAlpha=1;
  fctx.globalCompositeOperation='destination-in';fctx.drawImage(maskC,0,0,GW*CELL*DPR,GH*CELL*DPR);fctx.globalCompositeOperation='source-over';
  ctx.drawImage(fogC,0,0);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  for(const d of drips){const rx=1.1+d.m*2.4,ry=rx*(1+Math.min(1.2,d.v/90));lens(ctx,sceneC,d.x,d.y,rx,ry,5,rx*5);drawDropFx(ctx,d.x,d.y,rx,ry,1)}
  for(const rg of rings){const p=clamp((T-rg.t0)/0.45,0,1),pts=ringPts(rg,40),m=Math.max(1,Math.floor(p*40));const a=mode==='ending'||mode==='result'?Math.max(0,0.6-endT*0.4):0.6+0.4*Math.max(0,1-(T-rg.t0));
    if(a<=0)continue;ctx.strokeStyle='rgba(240,250,255,'+a+')';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let k=1;k<=m;k++)ctx.lineTo(pts[k][0],pts[k][1]);ctx.stroke()}
  if(mode==='title'&&titleTxt){const p=clamp((T-titleT0)/1.8,0,1);ctx.save();ctx.beginPath();ctx.rect(0,0,W*p+20,H);ctx.clip();
    ctx.font='900 '+titleTxt.fs+'px ui-rounded,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    titleTxt.lines.forEach((l,k)=>{const y=titleTxt.cy+(k-(titleTxt.lines.length-1)/2)*titleTxt.fs*1.02;
      ctx.strokeStyle='rgba(230,242,248,0.28)';ctx.lineWidth=3;ctx.strokeText(l,titleTxt.cx,y);ctx.fillStyle='rgba(200,225,240,0.08)';ctx.fillText(l,titleTxt.cx,y)});ctx.restore()}
  if(kb.on&&(mode==='play'||mode==='title')&&!paused){ctx.strokeStyle=kb.keys[' ']?'rgba(255,220,140,.9)':'rgba(255,255,255,.75)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(kb.x,kb.y,R,0,7);ctx.stroke();ctx.beginPath();ctx.arc(kb.x,kb.y,2.5,0,7);ctx.fillStyle='#fff';ctx.fill()}
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(frameC,0,0);
}
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(!paused)update(dt);
  render();updateAudio(dt);
  requestAnimationFrame(frame);
}
let rzT=0;
addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(resize,120)});
resize();applyStyle();startTitle();cv.focus({preventScroll:true});
requestAnimationFrame(frame);
window.__gh={get mode(){return mode},get world(){return world},get ride(){return ride},get run(){return run},get save(){return save},
  get cam(){return cam},set cam(v){cam=v},get vel(){return vel},set vel(v){vel=v},get dens(){return dens},get SEGW(){return SEGW},
  wipeLine,trySpot,thingBox,spawnRequest,get moments(){return world.moments},screenBox,visOf,startRoute,startTitle,openBook,openDepot,closeDepot,endRide,setPaused(v){paused=v}};
