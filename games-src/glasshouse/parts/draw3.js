/* ---------- drawing things ---------- */
function line(g,x1,y1,x2,y2){g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function drawPerson(g,p,x,y,s,t){
  if(p.kid)s*=0.68;
  const walk=p.vx?Math.sin(t*7+p.ph):0,sway=Math.sin(t*1.3+p.ph)*s*0.008;
  x+=sway;
  if(p.dance){g.save();g.translate(x,y);g.scale(Math.cos(t*3+p.ph)>0?1:-1,1);g.rotate(Math.sin(t*6+p.ph)*0.12);g.translate(-x,-y)}
  g.lineCap='round';g.lineJoin='round';
  // shadow
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x,y,s*0.2,s*0.035,0,0,7);g.fill();
  // legs
  g.strokeStyle='#14171c';g.lineWidth=s*0.075;
  const hip=y-s*0.42;
  line(g,x-s*0.05,hip,x-s*0.05-walk*s*0.12,y-s*0.02);line(g,x+s*0.05,hip,x+s*0.05+walk*s*0.12,y-s*0.02);
  // body
  const coat=p.coat;g.fillStyle=coat;g.beginPath();
  g.moveTo(x-s*0.13,y-s*0.78);g.lineTo(x+s*0.13,y-s*0.78);g.quadraticCurveTo(x+s*0.17,y-s*0.6,x+s*0.18,y-s*0.37);
  g.lineTo(x-s*0.18,y-s*0.37);g.quadraticCurveTo(x-s*0.17,y-s*0.6,x-s*0.13,y-s*0.78);g.fill();
  g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x-s*0.01,y-s*0.77,s*0.02,s*0.4);
  // arms
  g.strokeStyle=shade(coat,-0.25);g.lineWidth=s*0.07;
  line(g,x-s*0.14,y-s*0.74,x-s*0.19-walk*s*0.04,y-s*0.47);
  let hx=x+s*0.19,hy=y-s*0.47;
  const reacting=p.react&&t-p.react<1.6;
  if(p.wave||reacting){const a=Math.sin(t*9+p.ph);hx=x+s*0.27+a*s*0.07;hy=y-s*1.0;}
  else if(p.umb){hx=x+s*0.06;hy=y-s*0.62}
  else if(p.dog||p.balloon){hx=x+s*0.2;hy=y-s*0.52}
  else if(p.phone){hx=x+s*0.08;hy=y-s*0.8}
  else if(p.paper||p.guitar){hx=x+s*0.1;hy=y-s*0.58}
  else if(p.dance){hx=x+s*0.3;hy=y-s*0.95+Math.sin(t*6+p.ph)*s*0.05}
  line(g,x+s*0.14,y-s*0.74,hx,hy);
  g.fillStyle=p.skin;g.beginPath();g.arc(hx,hy,s*0.035,0,7);g.fill();
  if(p.bag){g.fillStyle=p.bag;g.fillRect(hx-s*0.06,hy,s*0.12,s*0.14)}
  if(p.guitar){g.save();g.translate(x+s*0.02,y-s*0.55);g.rotate(-0.6);g.fillStyle='#b8742e';g.beginPath();g.ellipse(0,s*0.06,s*0.12,s*0.09,0,0,7);g.fill();g.beginPath();g.ellipse(0,-s*0.06,s*0.09,s*0.07,0,0,7);g.fill();
    g.fillStyle='#1a1008';g.beginPath();g.arc(0,s*0.01,s*0.03,0,7);g.fill();g.fillStyle='#3a2410';g.fillRect(-s*0.015,-s*0.36,s*0.03,s*0.28);g.restore();
    g.fillStyle='#2a2018';g.beginPath();g.ellipse(x-s*0.3,y-s*0.02,s*0.13,s*0.04,0,0,7);g.fill();g.fillStyle='#c9a24a';g.beginPath();g.arc(x-s*0.3,y-s*0.04,s*0.015,0,7);g.arc(x-s*0.26,y-s*0.035,s*0.012,0,7);g.fill()}
  if(p.paper){g.fillStyle='#e9e4d6';g.fillRect(x-s*0.16,y-s*0.72,s*0.32,s*0.22);g.fillStyle='rgba(0,0,0,.35)';for(let k=0;k<4;k++)g.fillRect(x-s*0.13,y-s*0.69+k*s*0.045,s*0.26,s*0.015)}
  // head
  const hy0=y-s*0.88,hr=s*0.1;
  if(p.hood){g.fillStyle=coat;g.beginPath();g.arc(x,hy0,hr*1.3,0,7);g.fill();g.fillStyle=p.skin;g.beginPath();g.ellipse(x,hy0+hr*0.1,hr*0.72,hr*0.8,0,0,7);g.fill()}
  else{
    g.fillStyle=p.skin;g.beginPath();g.arc(x,hy0,hr,0,7);g.fill();
    g.fillStyle=p.hair;g.beginPath();g.arc(x,hy0-hr*0.1,hr*1.02,Math.PI*1.05,Math.PI*1.95);g.fill();
  }
  if(p.phone){g.save();g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(hx,hy,0,hx,hy,s*0.22);gr.addColorStop(0,'rgba(150,200,255,.55)');gr.addColorStop(1,'rgba(150,200,255,0)');g.fillStyle=gr;g.fillRect(hx-s*0.22,hy-s*0.22,s*0.44,s*0.44);g.restore();
    g.fillStyle='#cfe6ff';g.fillRect(hx-s*0.03,hy-s*0.05,s*0.06,s*0.09)}
  if(p.hat==='top'){g.fillStyle='#0c0d10';g.fillRect(x-hr*0.85,hy0-hr*2.6,hr*1.7,hr*2.0);g.fillRect(x-hr*1.45,hy0-hr*0.78,hr*2.9,hr*0.38);
    g.fillStyle='#5a1f2a';g.fillRect(x-hr*0.85,hy0-hr*1.15,hr*1.7,hr*0.35)}
  else if(p.hat==='beanie'){g.fillStyle='#b8473a';g.beginPath();g.arc(x,hy0-hr*0.25,hr*1.05,Math.PI,0);g.fill();g.beginPath();g.arc(x,hy0-hr*1.35,hr*0.35,0,7);g.fill()}
  else if(p.hat==='cap'){g.fillStyle='#4a4238';g.beginPath();g.ellipse(x+hr*0.25,hy0-hr*0.55,hr*1.25,hr*0.5,0,Math.PI,0);g.fill()}
  // umbrella
  if(p.umb){
    const cx=x+s*0.05,cy=y-s*1.06,ur=s*0.36;
    g.strokeStyle='#111';g.lineWidth=s*0.025;line(g,cx,cy,hx,hy);
    const ug=g.createLinearGradient(0,cy-ur*0.7,0,cy);ug.addColorStop(0,shade(p.umb,0.25));ug.addColorStop(1,p.umb);
    g.fillStyle=ug;g.beginPath();g.moveTo(cx-ur,cy);
    g.quadraticCurveTo(cx-ur,cy-ur*0.75,cx,cy-ur*0.78);g.quadraticCurveTo(cx+ur,cy-ur*0.75,cx+ur,cy);
    for(let k=3;k>=0;k--){const x1=cx-ur+ur*2*(k)/4;g.quadraticCurveTo(x1+ur*0.25,cy-ur*0.16,x1,cy)}
    g.closePath();g.fill();
    g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;for(let k=1;k<4;k++){const x1=cx-ur+ur*2*k/4;line(g,cx,cy-ur*0.78,x1,cy)}
    g.strokeStyle='#111';g.lineWidth=s*0.02;line(g,cx,cy-ur*0.78,cx,cy-ur*0.95);
  }
  // balloon
  if(p.balloon){
    const bx=hx+s*0.06+Math.sin(t*1.4+p.ph)*s*0.05,by=y-s*1.45+Math.sin(t*1.9+p.ph)*s*0.03;
    g.strokeStyle='rgba(230,230,230,.7)';g.lineWidth=1;g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo(hx+s*0.1,(hy+by)/2,bx,by+s*0.17);g.stroke();
    g.fillStyle=p.balloon;g.beginPath();g.ellipse(bx,by,s*0.13,s*0.16,0,0,7);g.fill();
    g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(bx-s*0.04,by-s*0.06,s*0.03,s*0.045,-0.5,0,7);g.fill();
  }
  // dog
  if(p.dog){
    const dx=x+s*0.42,dy=y,ds=s*0.9;const wag=Math.sin(t*14+p.ph);
    g.strokeStyle=p.dog;g.lineWidth=ds*0.04;
    line(g,dx-ds*0.1,dy-ds*0.1,dx-ds*0.11,dy);line(g,dx-ds*0.05,dy-ds*0.1,dx-ds*0.04,dy);line(g,dx+ds*0.06,dy-ds*0.1,dx+ds*0.07,dy);line(g,dx+ds*0.11,dy-ds*0.1,dx+ds*0.12,dy);
    g.fillStyle=p.dog;g.beginPath();g.ellipse(dx,dy-ds*0.13,ds*0.15,ds*0.06,0,0,7);g.fill();
    g.beginPath();g.arc(dx+ds*0.16,dy-ds*0.2,ds*0.055,0,7);g.fill();
    g.beginPath();g.ellipse(dx+ds*0.21,dy-ds*0.19,ds*0.04,ds*0.025,0,0,7);g.fill();
    g.fillStyle=shade(p.dog,-0.4);g.beginPath();g.ellipse(dx+ds*0.14,dy-ds*0.24,ds*0.02,ds*0.04,-0.4,0,7);g.fill();
    g.strokeStyle=p.dog;g.lineWidth=ds*0.03;line(g,dx-ds*0.14,dy-ds*0.15,dx-ds*0.22,dy-ds*0.22-wag*ds*0.03);
    g.strokeStyle='#c33';g.lineWidth=1;g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo((hx+dx)/2,dy-ds*0.12,dx+ds*0.13,dy-ds*0.17);g.stroke();
  }
  if(p.dance)g.restore();
}
function drawBike(g,p,x,y,s){
  const wr=s*0.17,a=x-s*0.3,b=x+s*0.3,wy=y-wr;
  g.strokeStyle='#0c0e12';g.lineWidth=s*0.03;g.beginPath();g.arc(a,wy,wr,0,7);g.stroke();g.beginPath();g.arc(b,wy,wr,0,7);g.stroke();
  g.strokeStyle=p.col;g.lineWidth=s*0.035;g.lineCap='round';
  g.beginPath();g.moveTo(a,wy);g.lineTo(x-s*0.05,wy);g.lineTo(x+s*0.17,y-s*0.42);g.lineTo(x-s*0.12,y-s*0.42);g.closePath();g.stroke();
  line(g,x-s*0.05,wy,x-s*0.14,y-s*0.5);line(g,x+s*0.17,y-s*0.42,b,wy);line(g,x+s*0.17,y-s*0.42,x+s*0.2,y-s*0.55);
  g.strokeStyle='#0c0e12';line(g,x+s*0.15,y-s*0.56,x+s*0.27,y-s*0.56);line(g,x-s*0.2,y-s*0.51,x-s*0.08,y-s*0.51);
}
function drawWinThing(g,p,t){
  const w=p.win;if(!w)return;const x=w.x+w.w/2,by=w.y+w.h,s=w.w;
  g.save();g.beginPath();g.rect(w.x,w.y,w.w,w.h);g.clip();
  if(p.type==='cat'){
    g.fillStyle='#0b0c0f';
    g.beginPath();g.ellipse(x,by-s*0.18,s*0.24,s*0.2,0,0,7);g.fill();
    g.beginPath();g.arc(x,by-s*0.48,s*0.15,0,7);g.fill();
    g.beginPath();g.moveTo(x-s*0.14,by-s*0.55);g.lineTo(x-s*0.1,by-s*0.74);g.lineTo(x-s*0.02,by-s*0.6);g.fill();
    g.beginPath();g.moveTo(x+s*0.14,by-s*0.55);g.lineTo(x+s*0.1,by-s*0.74);g.lineTo(x+s*0.02,by-s*0.6);g.fill();
    const sw=Math.sin(t*1.6+p.ph);g.strokeStyle='#0b0c0f';g.lineWidth=s*0.07;g.lineCap='round';
    g.beginPath();g.moveTo(x+s*0.2,by-s*0.06);g.quadraticCurveTo(x+s*0.42,by-s*0.1,x+s*0.38+sw*s*0.06,by-s*0.36);g.stroke();
    // eyes glint
    if(Math.sin(t*0.7+p.ph)>-0.9){g.fillStyle='#d8f27a';g.fillRect(x-s*0.08,by-s*0.5,s*0.05,s*0.025);g.fillRect(x+s*0.03,by-s*0.5,s*0.05,s*0.025)}
  }else if(p.type==='ghost'){
    const fl=Math.sin(t*1.5+p.ph)*s*0.06;g.fillStyle='rgba(240,248,255,.88)';g.beginPath();g.moveTo(x-s*0.22,by);g.lineTo(x-s*0.22,by-s*0.5+fl);g.arc(x,by-s*0.5+fl,s*0.22,Math.PI,0);g.lineTo(x+s*0.22,by);
    for(let k=0;k<4;k++)g.lineTo(x+s*0.22-(k+0.5)*s*0.11,by-s*0.08*(k%2?0:1));g.fill();
    g.fillStyle='#1a1a22';g.beginPath();g.ellipse(x-s*0.08,by-s*0.52+fl,s*0.035,s*0.05,0,0,7);g.ellipse(x+s*0.08,by-s*0.52+fl,s*0.035,s*0.05,0,0,7);g.fill();
  }else if(p.type==='plant'){
    g.fillStyle='#0b0c0f';g.fillRect(x-s*0.14,by-s*0.22,s*0.28,s*0.22);
    for(let k=0;k<6;k++){const a=-Math.PI/2+(k-2.5)*0.38;g.beginPath();g.ellipse(x+Math.cos(a)*s*0.18,by-s*0.3+Math.sin(a)*s*0.2,s*0.07,s*0.18,a+Math.PI/2,0,7);g.fill()}
  }else if(p.type==='tlamp'){
    g.fillStyle='#0b0c0f';g.fillRect(x-s*0.03,by-s*0.4,s*0.06,s*0.4);g.fillRect(x-s*0.12,by-s*0.05,s*0.24,s*0.05);
    g.fillStyle='#ffe9b0';g.beginPath();g.moveTo(x-s*0.12,by-s*0.4);g.lineTo(x+s*0.12,by-s*0.4);g.lineTo(x+s*0.07,by-s*0.62);g.lineTo(x-s*0.07,by-s*0.62);g.fill();
  }
  g.restore();
}
function drawFox(g,p,x,y,s,t,cat){
  const dir=p.vx<0?-1:1,st=Math.sin(t*9+p.ph)*(p.vx?1:0.1),c=cat?'#2a2622':'#d8692a';
  g.save();g.translate(x,y);g.scale(dir,1);
  g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,s*0.25,s*0.03,0,0,7);g.fill();
  g.strokeStyle=c;g.lineWidth=s*0.035;g.lineCap='round';
  for(const [lx,ph] of [[-0.14,0],[-0.08,3],[0.08,3],[0.14,0]]){g.beginPath();g.moveTo(lx*s,-s*0.12);g.lineTo(lx*s+Math.sin(t*9+p.ph+ph)*s*0.03*(p.vx?1:0),-s*0.01);g.stroke()}
  g.fillStyle=c;g.beginPath();g.ellipse(0,-s*0.15,s*0.18,s*0.065,0,0,7);g.fill();
  g.beginPath();g.moveTo(s*0.15,-s*0.18);g.lineTo(s*0.3,-s*0.2);g.lineTo(s*0.2,-s*0.27);g.closePath();g.fill();
  g.beginPath();g.arc(s*0.18,-s*0.22,s*0.06,0,7);g.fill();
  g.beginPath();g.moveTo(s*0.14,-s*0.26);g.lineTo(s*0.16,-s*0.34);g.lineTo(s*0.2,-s*0.27);g.fill();g.beginPath();g.moveTo(s*0.2,-s*0.27);g.lineTo(s*0.23,-s*0.34);g.lineTo(s*0.25,-s*0.25);g.fill();
  if(!cat){g.fillStyle='#f4efe6';g.beginPath();g.moveTo(s*0.22,-s*0.19);g.lineTo(s*0.3,-s*0.2);g.lineTo(s*0.2,-s*0.16);g.fill()}
  g.strokeStyle=c;g.lineWidth=s*(cat?0.03:0.07);g.beginPath();g.moveTo(-s*0.17,-s*0.16);g.quadraticCurveTo(-s*0.32,-s*0.16+st*s*0.02,-s*0.36,cat?-s*0.32:-s*0.1);g.stroke();
  if(!cat){g.strokeStyle='#f4efe6';g.lineWidth=s*0.05;g.beginPath();g.moveTo(-s*0.33,-s*0.11);g.lineTo(-s*0.37,-s*0.1);g.stroke()}
  g.restore();
}
function drawCar(g,p,x,y,s,t){
  const L2=s*2.1,h=s*0.55,dir=p.dir||1;
  g.save();g.translate(x,y);g.scale(dir,1);
  g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(0,0,L2*0.5,s*0.05,0,0,7);g.fill();
  g.fillStyle=p.col;rrect(g,-L2/2,-h*0.6,L2,h*0.45,s*0.08);g.fill();
  g.beginPath();g.moveTo(-L2*0.3,-h*0.6);g.lineTo(-L2*0.2,-h);g.lineTo(L2*0.18,-h);g.lineTo(L2*0.3,-h*0.6);g.fill();
  g.fillStyle='rgba(20,30,40,.85)';g.beginPath();g.moveTo(-L2*0.26,-h*0.62);g.lineTo(-L2*0.18,-h*0.94);g.lineTo(-0.01*L2,-h*0.94);g.lineTo(-0.01*L2,-h*0.62);g.fill();
  g.beginPath();g.moveTo(0.02*L2,-h*0.62);g.lineTo(0.02*L2,-h*0.94);g.lineTo(L2*0.16,-h*0.94);g.lineTo(L2*0.26,-h*0.62);g.fill();
  g.fillStyle='#0a0a0c';g.beginPath();g.arc(-L2*0.3,-h*0.15,s*0.11,0,7);g.arc(L2*0.3,-h*0.15,s*0.11,0,7);g.fill();
  if(p.taxi!==undefined){g.fillStyle=p.taxi?'#fff6c0':'#4a4636';g.fillRect(-s*0.16,-h-s*0.09,s*0.32,s*0.09);
    if(p.taxi){g.save();g.globalCompositeOperation='lighter';bulb(g,0,-h-s*0.05,s*0.06,'#ffe680');g.restore();g.fillStyle='#3a3010';g.font='800 '+(s*0.07)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('TAXI',0,-h-s*0.045)}}
  g.save();g.globalCompositeOperation='lighter';
  const gr=g.createLinearGradient(L2/2,0,L2/2+s*1.6,0);gr.addColorStop(0,'rgba(255,245,210,.45)');gr.addColorStop(1,'rgba(255,245,210,0)');g.fillStyle=gr;
  g.beginPath();g.moveTo(L2/2,-h*0.45);g.lineTo(L2/2+s*1.6,-h*0.85);g.lineTo(L2/2+s*1.6,h*0.1);g.closePath();g.fill();
  bulb(g,L2/2-s*0.03,-h*0.42,s*0.04,'#fff6d0');bulb(g,-L2/2+s*0.03,-h*0.42,s*0.04,'#ff3030');g.restore();
  g.restore();
}
function drawCyclist(g,p,x,y,s,t){
  const dir=p.vx<0?-1:1;g.save();g.translate(x,y);g.scale(dir,1);
  const b={col:'#d0d4d8'};drawBike(g,b,0,0,s);
  const a=t*8+p.ph,px=Math.cos(a)*s*0.08,py=Math.sin(a)*s*0.08;
  g.strokeStyle='#14171c';g.lineWidth=s*0.06;g.lineCap='round';line(g,-s*0.12,-s*0.55,-s*0.05+px,-s*0.17+py);line(g,-s*0.12,-s*0.55,-s*0.05-px,-s*0.17-py);
  g.strokeStyle=p.coat;g.lineWidth=s*0.12;line(g,-s*0.12,-s*0.55,s*0.06,-s*0.85);g.lineWidth=s*0.05;line(g,s*0.04,-s*0.82,s*0.2,-s*0.56);
  g.fillStyle='#e8b896';g.beginPath();g.arc(s*0.1,-s*0.95,s*0.08,0,7);g.fill();g.fillStyle=p.coat;g.beginPath();g.arc(s*0.1,-s*0.97,s*0.085,Math.PI,0);g.fill();
  g.save();g.globalCompositeOperation='lighter';bulb(g,s*0.3,-s*0.5,s*0.035,'#fff6d0');bulb(g,-s*0.32,-s*0.3,s*0.03,'#ff3030');g.restore();
  g.restore();
}
function drawBird(g,p,x,y,s,t,pigeon){
  const bob=Math.sin(t*2+p.ph)>0.85?s*0.02:0;g.save();g.translate(x,y);
  g.fillStyle=pigeon?'#6a7078':'#f2f2f0';g.beginPath();g.ellipse(0,-s*0.07,s*0.09,s*0.05,0.15,0,7);g.fill();
  g.beginPath();g.arc(s*0.07,-s*0.12-bob,s*0.035,0,7);g.fill();
  g.fillStyle=pigeon?'#454a52':'#9aa4ae';g.beginPath();g.ellipse(-s*0.02,-s*0.08,s*0.07,s*0.03,0.2,0,7);g.fill();
  g.fillStyle=pigeon?'#c08a4a':'#f2b52e';g.beginPath();g.moveTo(s*0.1,-s*0.125-bob);g.lineTo(s*0.15,-s*0.115-bob);g.lineTo(s*0.1,-s*0.105-bob);g.fill();
  g.strokeStyle='#d08a3a';g.lineWidth=1;line(g,-s*0.01,-s*0.03,-s*0.01,0);line(g,s*0.02,-s*0.03,s*0.02,0);
  g.restore();
}
function drawSnowman(g,p,x,y,s){
  g.fillStyle='#eef3f7';g.beginPath();g.arc(x,y-s*0.18,s*0.19,0,7);g.fill();g.beginPath();g.arc(x,y-s*0.48,s*0.14,0,7);g.fill();g.beginPath();g.arc(x,y-s*0.7,s*0.1,0,7);g.fill();
  g.fillStyle='rgba(120,150,180,.35)';g.beginPath();g.arc(x+s*0.05,y-s*0.15,s*0.17,-0.6,1.6);g.fill();
  g.fillStyle='#14161a';g.fillRect(x-s*0.1,y-s*0.84,s*0.2,s*0.03);g.fillRect(x-s*0.065,y-s*0.98,s*0.13,s*0.14);
  g.fillRect(x-s*0.04,y-s*0.73,s*0.02,s*0.02);g.fillRect(x+s*0.02,y-s*0.73,s*0.02,s*0.02);
  g.fillStyle='#ff7a1a';g.beginPath();g.moveTo(x,y-s*0.7);g.lineTo(x+s*0.1,y-s*0.68);g.lineTo(x,y-s*0.67);g.fill();
  g.fillStyle='#c8323a';g.fillRect(x-s*0.11,y-s*0.62,s*0.22,s*0.04);g.fillRect(x+s*0.04,y-s*0.62,s*0.04,s*0.12);
  g.strokeStyle='#3a2a1a';g.lineWidth=s*0.02;line(g,x-s*0.13,y-s*0.5,x-s*0.3,y-s*0.62);line(g,x+s*0.13,y-s*0.5,x+s*0.3,y-s*0.6);
}
function drawCouple(g,p,x,y,s,t){
  const a=Object.assign({},p,{umb:null,coat:'#4a3a5a',skin:'#e8b896',hair:'#3a2a1a'}),b=Object.assign({},p,{umb:null,coat:'#3a5a5a',skin:'#a86f45',hair:'#17110c',ph:p.ph+1});
  drawPerson(g,a,x-s*0.11,y,s*0.97,t);drawPerson(g,b,x+s*0.11,y,s,t);
  const cx=x,cy=y-s*1.08,ur=s*0.44;
  g.strokeStyle='#111';g.lineWidth=s*0.025;line(g,cx,cy,cx,y-s*0.6);
  const ug=g.createLinearGradient(0,cy-ur*0.7,0,cy);ug.addColorStop(0,shade(p.umb,0.25));ug.addColorStop(1,p.umb);
  g.fillStyle=ug;g.beginPath();g.moveTo(cx-ur,cy);g.quadraticCurveTo(cx-ur,cy-ur*0.75,cx,cy-ur*0.78);g.quadraticCurveTo(cx+ur,cy-ur*0.75,cx+ur,cy);
  for(let k=3;k>=0;k--){const x1=cx-ur+ur*2*k/4;g.quadraticCurveTo(x1+ur*0.25,cy-ur*0.16,x1,cy)}g.closePath();g.fill();
}
function drawOwl(g,p,x,y,s,t){
  const blink=Math.sin(t*0.9+p.ph)>0.96;g.fillStyle='#5a4a3a';g.beginPath();g.ellipse(x,y-s*0.1,s*0.075,s*0.1,0,0,7);g.fill();
  g.beginPath();g.moveTo(x-s*0.07,y-s*0.17);g.lineTo(x-s*0.06,y-s*0.24);g.lineTo(x-s*0.02,y-s*0.18);g.fill();g.beginPath();g.moveTo(x+s*0.07,y-s*0.17);g.lineTo(x+s*0.06,y-s*0.24);g.lineTo(x+s*0.02,y-s*0.18);g.fill();
  g.fillStyle='#c9b08a';g.beginPath();g.ellipse(x,y-s*0.07,s*0.045,s*0.06,0,0,7);g.fill();
  if(!blink){g.fillStyle='#ffd23b';g.beginPath();g.arc(x-s*0.03,y-s*0.15,s*0.022,0,7);g.arc(x+s*0.03,y-s*0.15,s*0.022,0,7);g.fill();g.fillStyle='#000';g.beginPath();g.arc(x-s*0.03,y-s*0.15,s*0.01,0,7);g.arc(x+s*0.03,y-s*0.15,s*0.01,0,7);g.fill()}
}
function drawDolphin(g,p,x,y,s,t){
  const per=5,ph=((t+p.ph)%per)/per;if(ph>0.3)return;const a=ph/0.3;const jx=x+(a-0.5)*s*1.2,jy=y-Math.sin(a*Math.PI)*s*0.6;
  g.save();g.translate(jx,jy);g.rotate((a-0.5)*2.2);g.fillStyle='#5a7a9a';g.beginPath();g.ellipse(0,0,s*0.22,s*0.06,0,0,7);g.fill();
  g.beginPath();g.moveTo(-s*0.02,-s*0.05);g.lineTo(s*0.04,-s*0.13);g.lineTo(s*0.07,-s*0.04);g.fill();g.beginPath();g.moveTo(-s*0.2,0);g.lineTo(-s*0.3,-s*0.07);g.lineTo(-s*0.28,s*0.06);g.fill();
  g.restore();g.fillStyle='rgba(220,235,255,.5)';if(a<0.15||a>0.85){g.beginPath();g.arc(x+(a<0.5?-1:1)*s*0.6,y,s*0.05,0,7);g.fill()}
}
function drawLostBalloon(g,p,x,y,s,t){const bx=x+Math.sin(t*0.8+p.ph)*s*0.15;
  g.strokeStyle='rgba(230,230,230,.6)';g.lineWidth=1;g.beginPath();g.moveTo(bx,y);g.quadraticCurveTo(bx+s*0.06,y+s*0.2,bx-s*0.03,y+s*0.38);g.stroke();
  g.fillStyle=p.col;g.beginPath();g.ellipse(bx,y-s*0.16,s*0.13,s*0.16,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(bx-s*0.04,y-s*0.22,s*0.03,s*0.045,-0.5,0,7);g.fill()}
function drawRobin(g,p,x,y,s,t){const hop=Math.max(0,Math.sin(t*3+p.ph))*s*0.04;g.save();g.translate(x,y-hop);
  g.fillStyle='#6a4a32';g.beginPath();g.ellipse(0,-s*0.06,s*0.06,s*0.045,0,0,7);g.fill();g.beginPath();g.arc(s*0.045,-s*0.1,s*0.03,0,7);g.fill();
  g.fillStyle='#e8502a';g.beginPath();g.ellipse(s*0.025,-s*0.065,s*0.035,s*0.03,0,0,7);g.fill();g.fillStyle='#000';g.fillRect(s*0.05,-s*0.11,s*0.01,s*0.01);
  g.fillStyle='#d8a040';g.beginPath();g.moveTo(s*0.07,-s*0.1);g.lineTo(s*0.095,-s*0.095);g.lineTo(s*0.07,-s*0.09);g.fill();g.restore()}
function drawThing(g,p,t,ox){
  const x=p.x-ox;
  if(p.react&&t-p.react<0.5&&!p.win&&p.kind!=='sign'){const k=(t-p.react)/0.5;g.save();g.translate(0,-Math.sin(k*Math.PI)*(p.s||40)*0.08)}
  drawThing2(g,p,t,ox,x);
  if(p.react&&t-p.react<0.5&&!p.win&&p.kind!=='sign')g.restore();
  if(p.react&&t-p.react<1.2){const b=thingBox(p),a=1-(t-p.react)/1.2;g.save();g.globalAlpha=a;g.fillStyle='#fff';g.font='900 '+Math.max(12,(p.s||40)*0.22)+'px ui-rounded,system-ui';g.textAlign='center';g.fillText(p.reactTxt||'!',b[0]-ox+b[2]/2,b[1]-4-(t-p.react)*10);g.restore()}
}
function drawThing2(g,p,t,ox,x){
  if(p.type==='person')drawPerson(g,p,x,p.y,p.s,t);
  else if(p.type==='bike')drawBike(g,p,x,p.y,p.s);
  else if(p.type==='fox'||p.type==='pcat')drawFox(g,p,x,p.y,p.s,t,p.type==='pcat');
  else if(p.type==='car')drawCar(g,p,x,p.y,p.s,t);
  else if(p.type==='cyclist')drawCyclist(g,p,x,p.y,p.s,t);
  else if(p.type==='gull'||p.type==='pigeon')drawBird(g,p,x,p.y,p.s,t,p.type==='pigeon');
  else if(p.type==='snowman')drawSnowman(g,p,x,p.y,p.s);
  else if(p.type==='couple')drawCouple(g,p,x,p.y,p.s,t);
  else if(p.type==='owl')drawOwl(g,p,x,p.y,p.s,t);
  else if(p.type==='dolphin')drawDolphin(g,p,x,p.y,p.s,t);
  else if(p.type==='lostballoon')drawLostBalloon(g,p,x,p.y,p.s,t);
  else if(p.type==='robin')drawRobin(g,p,x,p.y,p.s,t);
  else if(p.type==='obus')drawOBus(g,p,x,p.y,p.s,t);
  else if(p.win){const w=p.win;const sv=w.x;w.x-=ox;drawWinThing(g,p,t);w.x=sv}
}
function thingBox(p){
  if(p.kind==='sign')return p.box;
  if(p.win)return [p.win.x,p.win.y,p.win.w,p.win.h];
  if(p.type==='obus')return obusBox(p);
  if(p.type==='bike')return [p.x-p.s*0.5,p.y-p.s*0.6,p.s,p.s*0.6];
  if(p.type==='fox'||p.type==='pcat')return [p.x-p.s*0.38,p.y-p.s*0.36,p.s*0.76,p.s*0.36];
  if(p.type==='car')return [p.x-p.s*1.05,p.y-p.s*0.66,p.s*2.1,p.s*0.66];
  if(p.type==='cyclist')return [p.x-p.s*0.5,p.y-p.s*1.05,p.s,p.s*1.05];
  if(p.type==='gull'||p.type==='pigeon')return [p.x-p.s*0.12,p.y-p.s*0.18,p.s*0.3,p.s*0.18];
  if(p.type==='snowman')return [p.x-p.s*0.3,p.y-p.s*1.0,p.s*0.6,p.s];
  if(p.type==='couple')return [p.x-p.s*0.45,p.y-p.s*1.45,p.s*0.9,p.s*1.45];
  if(p.type==='owl')return [p.x-p.s*0.1,p.y-p.s*0.26,p.s*0.2,p.s*0.26];
  if(p.type==='dolphin')return [p.x-p.s*0.7,p.y-p.s*0.75,p.s*1.4,p.s*0.8];
  if(p.type==='lostballoon')return [p.x-p.s*0.2,p.y-p.s*0.35,p.s*0.4,p.s*0.6];
  if(p.type==='robin')return [p.x-p.s*0.1,p.y-p.s*0.16,p.s*0.22,p.s*0.16];
  let s=p.s;if(p.kid)s*=0.68;
  let top=p.y-s*1.02,l=p.x-s*0.22,r=p.x+s*0.25;
  if(p.umb)top=p.y-s*1.48;if(p.balloon)top=p.y-s*1.65;if(p.hat==='top')top=p.y-s*1.18;if(p.wave)top=Math.min(top,p.y-s*1.1);
  if(p.dog)r=p.x+s*0.68;if(p.guitar)l=p.x-s*0.45;if(p.dance){l=p.x-s*0.4;r=p.x+s*0.4;top=p.y-s*1.1}if(p.umb){l=p.x-s*0.33;r=p.x+s*0.43}
  return [l,top,r-l,p.y-top];
}
// icon drawing for the ticket and sketchbook
function iconFor(key,unknown){
  const c=document.createElement('canvas');c.width=c.height=68;const g=c.getContext('2d');
  g.fillStyle='#16222c';g.fillRect(0,0,68,68);const t=0.3;
  if(key==='sign'){neonText(g,ride.card.includes('sign')&&!unknown?ride.signWord:'SIGN',34,34,15,'#ff4f6d',60)}
  else if(key==='cat'||key==='ghost'){g.fillStyle='#f7c77a';g.fillRect(16,10,36,48);drawWinThing(g,{type:key,ph:0,win:{x:16,y:10,w:36,h:48}},0)}
  else{
    let p;if(TARGETS[key])p=TARGETS[key].make(()=>0.3);else p={type:key,col:'#ff3b4f'};
    p=Object.assign({coat:'#55687a',skin:'#e8b896',hair:'#3a2a1a',ph:0},p);
    const tp=p.type;
    if(tp==='person'){let s=40;if(p.umb)s=34;if(p.kid)s=50;if(p.dog)drawPerson(g,p,22,62,40,t);else if(p.guitar)drawPerson(g,p,40,62,40,t);else drawPerson(g,p,34,p.kid?64:62,s,t)}
    else if(key==='dancer'){drawPerson(g,Object.assign(p,{type:'person',dance:true,coat:'#8a4ac9'}),34,62,42,t)}
    else{const big={bike:[34,58,52],fox:[34,50,90],car:[34,50,30],cyclist:[34,62,48],gull:[30,52,200],snowman:[34,64,58],couple:[34,64,36],owl:[34,52,190],dolphin:[34,52,60],lostballoon:[34,42,80],robin:[30,50,260]}[tp]||[34,60,40];
      if(tp==='car')p.dir=1;if(tp==='dolphin')p.ph=0.6;
      drawThing(g,Object.assign(p,{x:big[0],y:big[1],s:big[2]}),tp==='dolphin'?0.15:t,0)}
  }
  if(unknown){g.globalCompositeOperation='source-atop';g.fillStyle='#0c141b';g.fillRect(0,0,68,68);g.globalCompositeOperation='source-over';g.fillStyle='rgba(160,190,205,.5)';g.font='800 30px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('?',34,36)}
  return c;
}
