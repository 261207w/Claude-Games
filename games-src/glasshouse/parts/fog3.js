/* ---------- fog ---------- */
function wipeStamp(x,y,str){
  const r=R,r2=r*r,rr=r*1.4,rr2=rr*rr;
  const x0=Math.max(0,Math.floor((x-rr)/CELL)),x1=Math.min(GW-1,Math.ceil((x+rr)/CELL));
  const y0=Math.max(0,Math.floor((y-rr)/CELL)),y1=Math.min(GH-1,Math.ceil((y+rr)/CELL));
  let removed=0,rimW=0;const rim=[];
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
    const dx=cx*CELL-x,dy=cy*CELL-y,q=dx*dx+dy*dy,i=cy*GW+cx;
    if(q<r2){const f=1-q/r2;const d=dens[i];let nd=d*(1-0.93*f*str);if(f>0.45)nd=Math.max(nd,Math.min(d,resid[i]));dens[i]=nd;removed+=d-nd}
    else if(q<rr2){const w=dy>0?1.5:0.6;rim.push(i,w);rimW+=w}
  }
  if(removed>0&&rimW>0){const per=removed*0.13/rimW;for(let k=0;k<rim.length;k+=2){const i=rim[k];dens[i]=Math.min(1.4,dens[i]+per*rim[k+1])}}
  return removed;
}
function wipeLine(x0,y0,x1,y1,str){
  const d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/(R*0.3)));let rem=0;
  for(let k=1;k<=n;k++)rem+=wipeStamp(lerp(x0,x1,k/n),lerp(y0,y1,k/n),str);
  return rem;
}
let blurA=null,blurB=null;
const breaths=[];let breathT=3;
function updateFog(dt){
  let regen=settings.gentle?0.034:0.055;
  if(mode==='title')regen*=0.7;
  if(mode==='play'){regen*=1-0.13*upg('warmer');regen*=1+0.06*Math.min(4,world.stops.filter(s=>s.done).length)}
  const dripP=0.4*Math.pow(CELL/6,3);
  const n=GW*GH;
  for(let i=0;i<n;i++){
    let d=dens[i];
    if(d<1)d+=dt*regen*edgeK[i]*(1.02-d);
    else{d-=dt*0.05*(d-0.98);
      if(d>1.08&&drips.length<36&&Math.random()<dt*dripP){spawnDrip((i%GW)*CELL,Math.floor(i/GW)*CELL,0.42+(d-1)*1.6);d-=0.28;const q=i%GW;if(q>0)dens[i-1]=Math.min(dens[i-1],1);if(q<GW-1)dens[i+1]=Math.min(dens[i+1],1)}}
    dens[i]=d;
  }
  // breath puffs
  for(let b=breaths.length-1;b>=0;b--){
    const br=breaths[b];br.t+=dt;const k=Math.sin(Math.PI*clamp(br.t/br.dur,0,1))*br.k*dt;
    if(br.t>br.dur){breaths.splice(b,1);continue}
    const sg=br.sig,r3=sg*2.6;const x0=Math.max(0,Math.floor((br.x-r3)/CELL)),x1=Math.min(GW-1,Math.ceil((br.x+r3)/CELL)),y0=Math.max(0,Math.floor((br.y-r3)/CELL)),y1=Math.min(GH-1,Math.ceil((br.y+r3)/CELL));
    const inv=1/(2*sg*sg);
    for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const dx=cx*CELL-br.x,dy=(cy*CELL-br.y)*1.25,i=cy*GW+cx;const g=Math.exp(-(dx*dx+dy*dy)*inv);if(dens[i]<1.05)dens[i]+=k*g*(1.08-dens[i])*2.2}
  }
  // spontaneous condensation drips from heavy fog
  if(Math.random()<dt*0.5&&drips.length<44){const x=Math.floor(Math.random()*GW),y=Math.floor(Math.random()*GH*0.7);const i=y*GW+x;if(dens[i]>0.93)spawnDrip(x*CELL,y*CELL,0.4+Math.random()*0.15)}
  // spotted rings stay clear
  for(const rg of rings)if(rg.keep)keepRing(rg);
  // title letters
  if(mode==='title'&&titleMask){const p=clamp((T-titleT0)/1.8,0,1);const lim=p*GW;
    for(let y=0;y<GH;y++)for(let x=0;x<lim&&x<GW;x++){const i=y*GW+x,m=titleMask[i];if(m>0){const v=1-m*0.95;if(dens[i]>v){if(dens[i]>0.5&&m>0.6&&Math.random()<0.002&&drips.length<44)spawnDrip(x*CELL,(y+1)*CELL,0.5);dens[i]=Math.min(dens[i],v)}}}}
}
function newBreath(){
  const m=Math.min(W,H);
  breaths.push({x:W*(0.5+(Math.random()-0.5)*0.35),y:H*(0.74+Math.random()*0.16),sig:m*(0.15+Math.random()*0.06),t:0,dur:1.6,k:0.55});
  sfx.breath();
}
function writeMask(){
  const md=maskImg.data,n=GW*GH;
  if(!blurA||blurA.length!==n){blurA=new Float32Array(n);blurB=new Float32Array(n)}
  for(let i=0;i<n;i++){let a=dens[i];blurA[i]=a<0?0:a>1?1:a}
  // soften the grid: one small blur pass so wipe edges are round, not blocky
  for(let y=0;y<GH;y++){const o=y*GW;blurB[o]=blurA[o];blurB[o+GW-1]=blurA[o+GW-1];for(let x=1;x<GW-1;x++)blurB[o+x]=(blurA[o+x-1]+2*blurA[o+x]+blurA[o+x+1])*0.25}
  for(let x=0;x<GW;x++){blurA[x]=blurB[x];blurA[(GH-1)*GW+x]=blurB[(GH-1)*GW+x]}
  for(let y=1;y<GH-1;y++){const o=y*GW;for(let x=0;x<GW;x++)blurA[o+x]=(blurB[o+x-GW]+2*blurB[o+x]+blurB[o+x+GW])*0.25}
  for(let i=0;i<n;i++){const a=blurA[i];md[i*4+3]=(a*a*(3-2*a))*255}
  mctx.putImageData(maskImg,0,0);
}

/* ---------- drips & rain ---------- */
const drips=[];
function spawnDrip(x,y,m){drips.push({x:x+(Math.random()-0.5)*CELL,y,m:Math.min(1.1,m),v:0,hold:0.15+Math.random()*0.4,ph:Math.random()*6.28,dx:(Math.random()-0.5)*6})}
function updateDrips(dt){
  for(let k=drips.length-1;k>=0;k--){
    const d=drips[k];
    if(d.hold>0){d.hold-=dt;d.v*=0.8}
    else if(d.m>0.36){d.v=Math.min(d.v+dt*380,25+140*d.m);if(Math.random()<dt*0.7)d.hold=0.05+Math.random()*0.3}
    else d.v*=Math.pow(0.05,dt);
    const dy=d.v*dt;d.y+=dy;d.x+=Math.sin(d.y*0.06+d.ph)*dy*0.08+d.dx*dt*0.2;
    const cx=Math.round(d.x/CELL),cy=Math.round(d.y/CELL);
    if(cx>=0&&cx<GW&&cy>=0&&cy<GH){const i=cy*GW+cx;const v=dens[i];if(v>0.12){d.m+=Math.min(v,1)*dy*0.0035*(CELL/6);}dens[i]=Math.min(v,0.05);if(CELL<6&&d.m>0.3){if(cx>0)dens[i-1]=Math.min(dens[i-1],0.25);if(cx<GW-1)dens[i+1]=Math.min(dens[i+1],0.25)}}
    d.m-=dt*0.05+dy*0.0028;
    if(d.m<0.18||d.y>H+12)drips.splice(k,1);
  }
}
const rain=[];let rainRate=5;
function updateRain(dt){
  const snowy=world.legs.length&&legAt(cam+W/2).wx==='snow';const vk=clamp(vel/(SEGW/6.5),0,1.5);
  if(rain.length<70&&Math.random()<dt*(snowy?4:rainRate))rain.push({x:Math.random()*W,y:Math.random()*H,r:snowy?1+Math.random()*2.2:0.8+Math.random()*Math.random()*3.4,life:snowy?3+Math.random()*4:6+Math.random()*12,age:0,vy:0,vx:0,flake:snowy});
  for(let k=rain.length-1;k>=0;k--){const d=rain[k];d.age+=dt;
    if(!d.flake&&vk>0.3&&d.r>1.6){d.vx=lerp(d.vx,-vk*d.r*26,dt*1.5);d.vy=lerp(d.vy,vk*6,dt)}
    else if(!d.flake&&d.r>3&&d.vy===0&&Math.random()<dt*0.05)d.vy=30+Math.random()*40;
    d.x+=d.vx*dt;d.y+=d.vy*dt;
    if(d.age>d.life||d.y>H+5||d.x<-5)rain.splice(k,1)}
}
function lens(g,src,x,y,rx,ry,mag,up){
  const sw=Math.max(2,rx*2*mag*DPR),sh=Math.max(2,ry*2*mag*DPR);
  let sx=x*DPR-sw/2,sy=(y-(up||0))*DPR-sh/2;sx=clamp(sx,0,src.width-sw);sy=clamp(sy,0,src.height-sh);
  if(sw>src.width||sh>src.height)return;
  g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.clip();
  g.translate(x,y);g.scale(1,-1);g.drawImage(src,sx,sy,sw,sh,-rx,-ry,rx*2,ry*2);g.restore();
}
function drawDropFx(g,x,y,rx,ry,a){
  g.fillStyle='rgba(225,240,250,'+(0.2*a)+')';g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();
  g.strokeStyle='rgba(0,0,0,'+(0.1*a)+')';g.lineWidth=Math.max(0.5,rx*0.12);g.beginPath();g.ellipse(x,y+ry*0.08,rx*0.95,ry*0.95,0,0.15*Math.PI,0.85*Math.PI);g.stroke();
  g.fillStyle='rgba(255,255,255,'+(0.75*a)+')';g.beginPath();g.ellipse(x-rx*0.32,y-ry*0.38,rx*0.24,ry*0.2,-0.4,0,7);g.fill();
}

