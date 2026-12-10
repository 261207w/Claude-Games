/* Chladni: square plate, modes (n,m) with shape f = cos(n pi x)cos(m pi y) - cos(m pi x)cos(n pi y) (a classic approximation for a free square plate).
   Each mode has a resonant frequency ~ n^2+m^2. Sand grains hop randomly with a step size proportional to |f| times how close you are to resonance,
   so they leave the shaking parts and pile up on the still (nodal) lines. */
var GAME=(function(){
  var cv=document.getElementById("cv"),ctx=cv.getContext("2d"),W,H,dpr,P,px,py,N,plate={x:0,y:0,s:100};
  var $=function(s){return document.querySelector(s)};
  var MODES=[[1,2],[1,3],[2,3],[1,4],[3,4],[2,5],[1,5],[3,5],[4,5],[2,7],[3,7],[5,6]].map(function(a){return {n:a[0],m:a[1],k:a[0]*a[0]+a[1]*a[1]}});
  var FMIN=110,FMAX=1760,base=FMIN*Math.pow(FMAX/FMIN,0)/ (MODES[0].k)*0.95;
  /* place the 12 resonances evenly (in pitch) across the slider */
  MODES.forEach(function(m,i){m.f=FMIN*Math.pow(FMAX/FMIN,(i+.6)/12.4)});
  var found={};try{found=JSON.parse(localStorage.getItem("chladni:found")||"{}")}catch(e){}
  var stats=SHELL.stats;stats.found=0;stats.resets=0;stats.sprinkles=0;stats.tunes=0;
  var slider=$("#freq"),f=0,cur=null,amp=0,settle=0;
  function sliderF(){return FMIN*Math.pow(FMAX/FMIN,slider.value/1000)}
  function size(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;
    var land=H<500,uiH=land?0:150,availW=land?W-330:W-24,availH=H-uiH-80;plate.s=Math.max(160,Math.min(availW,availH));plate.x=(land?(W-330-plate.s)/2+6:(W-plate.s)/2);plate.y=land?(H-plate.s)/2:64+(availH-plate.s)/2}
  addEventListener("resize",size);size();
  N=matchMedia("(pointer:coarse)").matches?9000:16000;px=new Float32Array(N);py=new Float32Array(N);
  function reset(){for(var i=0;i<N;i++){px[i]=Math.random();py[i]=Math.random()}settle=0}
  reset();
  function shape(md,x,y){var a=Math.PI*x,b=Math.PI*y;return Math.cos(md.n*a)*Math.cos(md.m*b)-Math.cos(md.m*a)*Math.cos(md.n*b)}
  /* nearest mode and how strongly it resonates (bell curve in pitch, ~ a third of a semitone wide) */
  function nearest(fq){var best=null,bd=1e9;MODES.forEach(function(m){var d=Math.abs(12*Math.log2(fq/m.f));if(d<bd){bd=d;best=m}});return {m:best,r:Math.exp(-bd*bd/(2*.22*.22)),d:bd}}
  /* sound: a hum at the slider pitch, louder near resonance */
  var osc=null,og=null,osc2=null;
  function hum(){var a=SHELL.audio();if(!a)return;if(!osc){osc=a.createOscillator();osc2=a.createOscillator();og=a.createGain();og.gain.value=0;osc.type="triangle";osc2.type="sine";osc.connect(og);osc2.connect(og);og.connect(SHELL.master);osc.start();osc2.start()}
    osc.frequency.setTargetAtTime(f,a.currentTime,.03);osc2.frequency.setTargetAtTime(f*2.01,a.currentTime,.03);og.gain.setTargetAtTime(SHELL.started()&&!document.hidden?.03+.09*amp:0,a.currentTime,.08)}
  function ding(){var a=SHELL.audio();if(!a||!SHELL.sound)return;[880,1320].forEach(function(fr,i){var o=a.createOscillator(),g=a.createGain();o.frequency.value=fr;g.gain.setValueAtTime(0,a.currentTime+i*.1);g.gain.linearRampToValueAtTime(.1,a.currentTime+i*.1+.02);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+i*.1+1.2);o.connect(g);g.connect(SHELL.master);o.start(a.currentTime+i*.1);o.stop(a.currentTime+1.6)})}
  slider.addEventListener("input",function(){stats.tunes++;SHELL.audio();settle=Math.min(settle,.3)});
  function nudge(d){slider.value=Math.max(0,Math.min(1000,+slider.value+d));stats.tunes++;settle=Math.min(settle,.3)}
  $("#dn").onclick=function(){nudge(-3)};$("#up").onclick=function(){nudge(3)};
  $("#bReset").onclick=function(){reset();stats.resets++};
  $("#bBook").onclick=function(){book();$("#book").classList.add("show")};
  function sprinkle(x,y){var u=(x-plate.x)/plate.s,v=(y-plate.y)/plate.s;if(u<0||u>1||v<0||v>1)return;stats.sprinkles++;var n=Math.floor(N*.06);for(var k=0;k<n;k++){var i=Math.floor(Math.random()*N),a=Math.random()*7,r=Math.sqrt(Math.random())*.12;px[i]=Math.min(1,Math.max(0,u+Math.cos(a)*r));py[i]=Math.min(1,Math.max(0,v+Math.sin(a)*r))}settle=Math.min(settle,.2)}
  var down=null;cv.addEventListener("pointerdown",function(e){if(!SHELL.started())return;SHELL.audio();down=1;sprinkle(e.clientX,e.clientY)});
  cv.addEventListener("pointermove",function(e){if(down&&e.buttons)sprinkle(e.clientX,e.clientY)});addEventListener("pointerup",function(){down=null});
  addEventListener("keydown",function(e){if(!SHELL.started()||SHELL.anyOpen())return;if(document.activeElement===slider&&(e.key==="ArrowLeft"||e.key==="ArrowRight"))return;
    if(e.key==="ArrowRight"||e.key==="ArrowUp"){nudge(e.shiftKey?25:3);e.preventDefault()}else if(e.key==="ArrowLeft"||e.key==="ArrowDown"){nudge(e.shiftKey?-25:-3);e.preventDefault()}
    else if(e.key==="s"||e.key==="S"||(e.key===" "&&document.activeElement===document.body)){sprinkle(plate.x+plate.s*Math.random(),plate.y+plate.s*Math.random());e.preventDefault()}
    else if(e.key==="r"||e.key==="R"){reset();stats.resets++}else if(e.key==="b"||e.key==="B")$("#bBook").click()});
  function key(m){return m.n+"-"+m.m}
  function count(){var c=Object.keys(found).length;$("#cnt").textContent=c+"/12";return c}count();
  function thumb(m,sz){var c=document.createElement("canvas");c.width=c.height=sz;var g=c.getContext("2d"),d=g.createImageData(sz,sz);
    for(var y=0;y<sz;y++)for(var x=0;x<sz;x++){var v=Math.abs(shape(m,x/sz,y/sz)),o=(y*sz+x)*4,s=v<.08?1:0;d.data[o]=40+200*s;d.data[o+1]=36+170*s;d.data[o+2]=30+110*s;d.data[o+3]=255}g.putImageData(d,0,0);return c}
  function book(){var p=$("#pages");p.innerHTML="";MODES.forEach(function(m,i){var d=document.createElement("div");if(found[key(m)]){d.appendChild(thumb(m,120));var s=document.createElement("span");s.textContent=Math.round(m.f)+" Hz";d.appendChild(s)}else d.textContent="?";p.appendChild(d)})}
  var hz=$("#hz"),res=$("#res"),last=performance.now();
  function frame(now){var dt=Math.min(.05,(now-last)/1000);last=now;f+=(sliderF()-f)*Math.min(1,dt*12);var nr=nearest(f);cur=nr.m;amp+=(nr.r-amp)*Math.min(1,dt*6);
    hz.textContent=Math.round(f)+" Hz";res.textContent=amp>.6?"resonating!":amp>.2?"getting close…":nr.d<1.2?"warm":"quiet";
    /* move sand */
    var step=(.002+.07*amp)*dt*60,md=cur;
    if(SHELL.started())for(var i=0;i<N;i++){var v=Math.abs(shape(md,px[i],py[i]))*amp+.015,s=step*v;px[i]+=(Math.random()-.5)*s;py[i]+=(Math.random()-.5)*s;if(px[i]<0)px[i]=-px[i];else if(px[i]>1)px[i]=2-px[i];if(py[i]<0)py[i]=-py[i];else if(py[i]>1)py[i]=2-py[i]}
    if(amp>.6){settle+=dt;if(settle>3.2&&!found[key(md)]){found[key(md)]=Date.now();try{localStorage.setItem("chladni:found",JSON.stringify(found))}catch(e){}stats.found++;var c=count();ding();SHELL.toast(c===12?"All 12 patterns found!":"New pattern! "+c+"/12")}}else settle=Math.max(0,settle-dt*2);
    hum();
    /* draw */
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#0d0b08";ctx.fillRect(0,0,W,H);
    var x0=plate.x,y0=plate.y,s=plate.s,j=amp*1.6;
    var g=ctx.createLinearGradient(x0,y0,x0+s,y0+s);g.addColorStop(0,"#3b3d44");g.addColorStop(.5,"#25272d");g.addColorStop(1,"#34363d");ctx.fillStyle=g;ctx.fillRect(x0-4,y0-4,s+8,s+8);
    ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=1;ctx.strokeRect(x0-4.5,y0-4.5,s+9,s+9);
    ctx.fillStyle="#f1dfae";var r=Math.max(1,s/420);
    for(var i=0;i<N;i++)ctx.fillRect(x0+px[i]*s+(Math.random()-.5)*j,y0+py[i]*s+(Math.random()-.5)*j,r,r);
    ctx.fillStyle="#555";ctx.beginPath();ctx.arc(x0+s/2,y0+s/2,Math.max(4,s/60),0,7);ctx.fill();
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange",hum);
  return {start:function(){SHELL.audio();hum()}};
})();
