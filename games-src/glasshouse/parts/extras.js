
/* ---------- v0.4: fleeting moments, a passing bus, and the passenger behind you ---------- */
const MOMENTS={
  fireworks:{label:'Fireworks',fares:4},
  shootingstar:{label:'Shooting star',fares:6},
  buswave:{label:'Wave from a passing bus',fares:2}
};
// requests from the passenger in the seat behind: things that are never on the card
const REQS=[
  {k:'greenumb',who:'A man behind you',ask:'Have you seen my mate? Green umbrella, can’t miss it.',label:'Green umbrella',props:{umb:'#2fae6a'},ok:w=>w!=='snow'},
  {k:'blueballoon',who:'A grandad behind you',ask:'My grandson’s out there with a blue balloon. See him?',label:'Kid with a blue balloon',props:{kid:true,balloon:'#46a3ff'}},
  {k:'beanie',who:'A woman behind you',ask:'My sister’s meeting me. Bobble hat. Spot her?',label:'Woolly hat',props:{hat:'beanie'}},
  {k:'orangecoat',who:'A girl behind you',ask:'Look out for an orange raincoat. That’s my dad!',label:'Orange raincoat',props:{coat:'#e8792e',hood:true}},
  {k:'whitedog',who:'A boy behind you',ask:'Is there a little white dog out there? Ours ran off.',label:'Little white dog',props:{dog:'#e8e0d0'}},
  {k:'yellowballoon',who:'A mum behind you',ask:'Can you see a kid with a yellow balloon? That’s mine.',label:'Kid with a yellow balloon',props:{kid:true,balloon:'#ffd23b'}}
];
let reqCool=9;
function planExtras(){
  const r=rng((ride.seed^0x5bd1e995)>>>0);world.moments=[];
  if(world.nseg<6)return;
  const segOf=pred=>{const ok=[];for(let i=2;i<world.nseg-1;i++)if(pred(segIndexLeg(i)))ok.push(i);return ok.length?pick(r,ok):2+Math.floor(r()*(world.nseg-3))};
  const skyY=()=>{const top=Math.max(ride.hudBottom+50,H*0.1),bot=Math.max(top+20,L.shopTop-50);return lerp(top,bot,0.2+r()*0.5)};
  const fs=segOf(l=>l.theme==='theatre'||l.theme==='seafront');
  world.moments.push({type:'fireworks',x:(fs+0.5)*SEGW,y:skyY(),seed:r()*1e6,dur:5});
  if(r()<0.7){const s=segOf(l=>l.wx!=='downpour');world.moments.push({type:'shootingstar',x:(s+0.3)*SEGW,y:Math.max(ride.hudBottom+30,H*0.08),seed:r()*1e6,dur:1.9})}
  const nb=1+(r()<0.6?1:0);for(let k=0;k<nb;k++){const s=2+Math.floor(r()*(world.nseg-3));world.moments.push({type:'obus',x:(s+r())*SEGW,seed:r()*1e6})}
  world.moments.sort((a,b)=>a.x-b.x);
  ride.req=null;reqCool=9;showReq();
}
function startMoment(m){
  m.t0=T;
  if(m.type==='fireworks'){sfx.firework(0);sfx.firework(0.9);sfx.firework(1.8)}
  if(m.type==='shootingstar'){m.sx=W*(0.6+Math.random()*0.25);sfx.twinkle()}
  if(m.type==='obus'){
    const r=rng(m.seed|0);
    const t={type:'obus',x:cam+W+30*U,y:L.lane2+3*U,s:10*U,role:'obus',vx:-SEGW/4.6,ph:r()*6.28,wi:1+Math.floor(r()*3),
      col:pick(r,[['#b8282a','#f0e6d8'],['#1f5a3a','#e8dcc0'],['#24406a','#d8e0ea']]),pass:[0,1,2,3,4].map(()=>({skin:pick(r,SKINS),coat:pick(r,COATS),hair:pick(r,HAIRS),on:r()<0.75})),dest:pick(r,['N7 HARBOUR','N4 DEPOT','N9 PARK','N5 STATION'])};
    t.pass[t.wi].on=true;world.things.push(t);world.things.sort((a,b)=>a.y-b.y);m.bus=t;sfx.whoosh();
  }
}
function fwBursts(m){const r=rng(m.seed|0);const out=[];for(let k=0;k<3;k++)out.push({t:k*0.9,dx:(r()-0.5)*Math.min(W*0.5,260),dy:(r()-0.5)*40,col:pick(r,['#ffd24f','#ff6fd0','#4fd8ff','#7dff9a','#ff6a3d','#ffffff']),col2:pick(r,['#ffffff','#ffe9a0','#c9f0ff']),n:44+Math.floor(r()*20),R:Math.min(W,H)*(0.1+r()*0.05)});return out}
function updateExtras(dt){
  if(mode!=='play')return;
  for(const m of world.moments){if(m.t0===undefined&&cam+W*0.85>m.x)startMoment(m)}
  if(ride.req){const t=ride.req.thing;const b=screenBox(t);
    if(b[0]+b[2]<-10&&!t.found){toast('“Ah well. Never mind.”',1800);ride.req=null;showReq();reqCool=10;if(run)run.reqMissed=(run.reqMissed||0)+1}}
  else if(vel>SEGW/20){reqCool-=dt;if(reqCool<=0)spawnRequest()}
}
function spawnRequest(){
  const i=Math.floor((cam+W)/SEGW)+1;if(i>=world.nseg-1){reqCool=999;return}
  const lg=segIndexLeg(i),r=rng((ride.seed^(i*31337)^(T*1000|0))>>>0);
  const clash=q=>ride.card.some(k=>{const T0=TARGETS[k];return T0&&T0.decoys&&T0.decoys.some(([p])=>Object.keys(q.props).some(kk=>p[kk]===q.props[kk]))});
  const pool=REQS.filter(q=>(!q.ok||q.ok(lg.wx))&&!clash(q)&&!(ride.reqDone||[]).includes(q.k));
  if(!pool.length){reqCool=999;return}
  const q=pick(r,pool);
  const t=Object.assign(personBase(r,lg.wx),q.props,{x:i*SEGW+SEGW*(0.3+r()*0.4),y:lerp(L.pav0+0.8*U,L.kerb-0.4*U,r()),role:'request',reqK:q.k,ph:r()*6.28});
  if(!q.props.umb&&lg.wx!=='snow')t.umb=null;
  t.s=10*U*lerp(0.94,1.06,(t.y-L.pav0)/(L.kerb-L.pav0));
  world.things.push(t);world.things.sort((a,b)=>a.y-b.y);
  ride.req={q,thing:t,t0:T};showReq();sfx.ask();
}
function showReq(){
  const el=$('#req');if(!el)return;const q=ride.req&&ride.req.q;
  el.classList.toggle('hidden',!q);if(!q)return;
  $('#reqWho').textContent=q.who;$('#reqAsk').textContent=q.ask;
}
function extrasTap(x,y){
  for(const m of world.moments){
    if(m.t0===undefined||m.found)continue;const age=T-m.t0;
    if(m.type==='fireworks'&&age<m.dur+0.4){
      for(const b of fwBursts(m)){const cx=m.x-cam+b.dx,cy=m.y+b.dy;if(Math.hypot(x-cx,y-cy)<b.R*1.1+20&&age>b.t+0.3){
        if(visOf([cx-b.R*0.6,cy-b.R*0.6,b.R*1.2,b.R*1.2])<0.3){toast('Too foggy to see it properly.');sfx.soft();return true}
        foundMoment(m);return true}}
    }
    if(m.type==='shootingstar'&&age<m.dur+0.3){
      const hp=starHead(m,Math.min(age,1.2)),tp=starHead(m,Math.max(0,Math.min(age,1.2)-0.35));
      const d=distSeg(x,y,tp[0],tp[1],hp[0],hp[1]);
      if(d<56){if(visOf([Math.min(tp[0],hp[0])-20,Math.min(tp[1],hp[1])-20,Math.abs(hp[0]-tp[0])+40,Math.abs(hp[1]-tp[1])+40])<0.25){toast('Too foggy to see it properly.');sfx.soft();return true}
        foundMoment(m);return true}
    }
  }
  return false;
}
function distSeg(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1;const t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);return Math.hypot(px-ax-t*dx,py-ay-t*dy)}
function starHead(m,a){const sp=Math.min(W,H)*0.9;return [m.sx-a*sp,m.y+a*sp*0.32]}
function foundMoment(m){
  const k=m.type==='obus'?'buswave':m.type;m.found=true;const f=MOMENTS[k].fares;
  ride.fares+=f;ride.moments.push(k);save.moments=save.moments||{};save.moments[k]=(save.moments[k]||0)+1;saveGame();
  if(run)(run.moments=run.moments||[]).push(k);
  toast((k==='buswave'?'They waved back! ':MOMENTS[k].label+'! ')+'+'+f+' fares',2000,true);sfx.rare();updateCardHead();
}
function helpRequest(t){
  t.found=true;const q=ride.req.q;ride.fares+=4;ride.helped++;(ride.reqDone=ride.reqDone||[]).push(q.k);
  save.helped=(save.helped||0)+1;saveGame();if(run)run.helped=(run.helped||0)+1;
  t.react=T;t.reactTxt='♥';addRing(screenBox(t),t);
  toast('“Oh, thank you!” +4 fares',2000,true);sfx.spot(2);ride.req=null;showReq();reqCool=14;updateCardHead();
}
function renderExtras(g){
  for(const m of world.moments){
    if(m.t0===undefined)continue;const age=T-m.t0;if(age>(m.dur||0)+0.5)continue;
    if(m.type==='fireworks'){g.save();g.globalCompositeOperation='lighter';
      for(const b of fwBursts(m)){const a=age-b.t;if(a<0)continue;const cx=m.x-cam+b.dx,cy=m.y+b.dy;
        if(a<0.45){const p=a/0.45,y0=L.shopTop;g.strokeStyle='rgba(255,230,190,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(cx,lerp(y0,cy,p)+16);g.lineTo(cx,lerp(y0,cy,p));g.stroke();continue}
        const q=a-0.45;if(q>2.2)continue;const fade=Math.max(0,1-q/2.2);
        if(q<0.25){const gr=g.createRadialGradient(cx,cy,0,cx,cy,b.R*1.4);gr.addColorStop(0,hexA(b.col,0.35*(1-q/0.25)));gr.addColorStop(1,hexA(b.col,0));g.fillStyle=gr;g.fillRect(cx-b.R*1.4,cy-b.R*1.4,b.R*2.8,b.R*2.8)}
        const ex=1-Math.exp(-q*3.2),gy=q*q*b.R*0.35;
        for(let k=0;k<b.n;k++){const an=k/b.n*6.283+(k%3)*0.05,sp=b.R*(0.75+((k*37)%11)/40);const x=cx+Math.cos(an)*sp*ex,y=cy+Math.sin(an)*sp*ex+gy;
          const tw=(k%2?1:0.6+0.4*Math.sin(q*30+k));g.fillStyle=hexA(k%4?b.col:b.col2,fade*tw);g.beginPath();g.arc(x,y,1.6+fade*1.4,0,7);g.fill();
          g.strokeStyle=hexA(b.col,fade*0.35);g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(cx+Math.cos(an)*sp*ex*0.8,cy+Math.sin(an)*sp*ex*0.8+gy*0.8);g.stroke()}}
      g.restore()}
    if(m.type==='shootingstar'&&age<1.5){const hp=starHead(m,Math.min(age,1.2)),tp=starHead(m,Math.max(0,Math.min(age,1.2)-0.35));const fade=age>1.2?1-(age-1.2)/0.3:1;
      g.save();g.globalCompositeOperation='lighter';const gr=g.createLinearGradient(tp[0],tp[1],hp[0],hp[1]);gr.addColorStop(0,'rgba(200,230,255,0)');gr.addColorStop(1,'rgba(240,250,255,'+(0.9*fade)+')');
      g.strokeStyle=gr;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(tp[0],tp[1]);g.lineTo(hp[0],hp[1]);g.stroke();bulb(g,hp[0],hp[1],2.2,'#ffffff');g.restore()}
  }
}
// a double-decker going the other way, close to the window
function drawOBus(g,p,x,y,s,t){
  const u=s/10,L0=46*u,Hh=27*u,top=y-Hh,x0=x-L0/2;const [c1,c2]=p.col;
  g.save();
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x,y+0.5*u,L0*0.52,1.6*u,0,0,7);g.fill();
  g.fillStyle=c1;rrect(g,x0,top,L0,Hh-1.5*u,2.4*u);g.fill();
  g.fillStyle=c2;g.fillRect(x0,top+12.2*u,L0,1.6*u);
  // windows: upper and lower deck, lit, with people
  const wy=[top+2.4*u,top+15*u],wh=8*u,n=5,ww=(L0-8*u)/n;
  for(let d=0;d<2;d++)for(let k=0;k<n;k++){const wx=x0+5*u+k*ww;
    const gr=g.createLinearGradient(0,wy[d],0,wy[d]+wh);gr.addColorStop(0,'#fff2c8');gr.addColorStop(1,'#e8c27a');g.fillStyle=gr;g.fillRect(wx,wy[d],ww-1.2*u,wh);
    const ps=d===0?p.pass[k]:p.pass[(k+2)%5];
    if(ps&&ps.on){const px=wx+ww*0.45,py=wy[d]+wh;g.fillStyle=ps.coat;g.beginPath();g.ellipse(px,py,2.4*u,3*u,0,Math.PI,0);g.fill();g.fillStyle=ps.skin;g.beginPath();g.arc(px,py-4.4*u,1.6*u,0,7);g.fill();g.fillStyle=ps.hair;g.beginPath();g.arc(px,py-4.9*u,1.6*u,Math.PI,0);g.fill();
      if(d===0&&k===p.wi){const wa=Math.sin(t*9)*0.5;g.strokeStyle=ps.coat;g.lineWidth=1.3*u;g.lineCap='round';g.beginPath();g.moveTo(px+1.6*u,py-2*u);g.lineTo(px+2.8*u+Math.sin(wa)*1.5*u,py-6*u-Math.cos(wa)*u);g.stroke();g.fillStyle=ps.skin;g.beginPath();g.arc(px+2.8*u+Math.sin(wa)*1.5*u,py-6.4*u-Math.cos(wa)*u,0.8*u,0,7);g.fill()}}
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(wx,wy[d],(ww-1.2*u)*0.3,wh)}
  // front (facing left): destination blind, headlight
  g.fillStyle='#111';g.fillRect(x0+0.6*u,top+0.8*u,3.6*u,2.6*u);
  g.fillStyle='#ff9d2e';g.font='800 '+(1.6*u)+'px ui-monospace,monospace';g.textAlign='left';g.textBaseline='middle';
  g.save();g.beginPath();g.rect(x0+5*u,top-0.1*u,L0*0.45,2.2*u);g.clip();g.fillStyle='#111';g.fillRect(x0+5*u,top,L0*0.45,2.1*u);g.fillStyle='#ffa53a';g.fillText(p.dest,x0+5.6*u,top+1.05*u);g.restore();
  g.save();g.globalCompositeOperation='lighter';bulb(g,x0+0.8*u,y-4.5*u,0.9*u,'#fff4d0');
  const gr=g.createLinearGradient(x0,0,x0-18*u,0);gr.addColorStop(0,'rgba(255,240,200,.35)');gr.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x0+0.8*u,y-5.5*u);g.lineTo(x0-18*u,y-8*u);g.lineTo(x0-18*u,y);g.lineTo(x0+0.8*u,y-3.5*u);g.fill();g.restore();
  g.fillStyle='#ff3030';g.fillRect(x0+L0-1*u,y-6*u,0.8*u,2*u);
  g.fillStyle='#0d0d0f';for(const wx of [x0+8*u,x0+L0-9*u]){g.beginPath();g.arc(wx,y-1.2*u,2.6*u,0,7);g.fill();g.fillStyle='#55595f';g.beginPath();g.arc(wx,y-1.2*u,1*u,0,7);g.fill();g.fillStyle='#0d0d0f'}
  g.restore();
}
function obusBox(p){const u=p.s/10,L0=46*u,x0=p.x-L0/2,ww=(L0-8*u)/5,wx=x0+5*u+p.wi*ww;return [wx-0.5*u,p.y-27*u+1.6*u,ww+u,9.5*u]}
function momentIcon(k,unknown){
  const c=document.createElement('canvas');c.width=c.height=68;const g=c.getContext('2d');g.fillStyle='#16222c';g.fillRect(0,0,68,68);
  if(k==='fireworks'){g.globalCompositeOperation='lighter';[['#ffd24f',24,26,16],['#ff6fd0',44,36,13]].forEach(([col,cx,cy,R])=>{for(let i=0;i<20;i++){const a=i/20*6.283;g.fillStyle=col;g.beginPath();g.arc(cx+Math.cos(a)*R,cy+Math.sin(a)*R,1.6,0,7);g.fill()}})}
  else if(k==='shootingstar'){const gr=g.createLinearGradient(56,14,18,46);gr.addColorStop(0,'rgba(200,230,255,0)');gr.addColorStop(1,'#fff');g.strokeStyle=gr;g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(58,12);g.lineTo(18,46);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(18,46,3,0,7);g.fill()}
  else{drawOBus(g,{col:['#b8282a','#f0e6d8'],pass:[0,1,2,3,4].map(()=>({skin:'#e8b896',coat:'#55687a',hair:'#3a2a1a',on:true})),wi:2,dest:'N7'},34,52,12,0.3)}
  if(unknown){g.globalCompositeOperation='source-atop';g.fillStyle='#0c141b';g.fillRect(0,0,68,68);g.globalCompositeOperation='source-over';g.fillStyle='rgba(160,190,205,.5)';g.font='800 30px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('?',34,36)}
  return c;
}
