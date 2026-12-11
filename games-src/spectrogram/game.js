/* Spectrogram: paint on a time x pitch grid. Play turns every painted row into a sine wave at that row's pitch,
   loud where the paint is bright. A real FFT spectrum analyser (Web Audio AnalyserNode) listens to the sound as it
   plays and draws what it hears, so the picture comes back out of the sound. Nothing is faked: the lower panel is
   drawn only from the audio. */
var GAME=(function(){
  var C=128,R=64,F0=300,F1=4500,DUR=4,SR=24000;
  var $=function(s){return document.querySelector(s)};
  var stats=SHELL.stats;stats.paints=0;stats.plays=0;stats.best=0;stats.stamps=0;stats.texts=0;stats.links=0;stats.wavs=0;stats.pngs=0;stats.secret=0;stats.kbd=0;
  var g=new Float32Array(C*R),hist=[],dirty=true,buf=null;
  var tool="brush",bsize=1,sizes=[["S",.7],["M",1.3],["L",2.4]];
  var pv=$("#pPaint"),ph=$("#pHear"),cP=document.createElement("canvas"),cH=document.createElement("canvas"),xP=cP.getContext("2d"),xH=cH.getContext("2d");
  pv.insertBefore(cP,pv.firstChild);ph.insertBefore(cH,ph.firstChild);
  var heard=document.createElement("canvas"),xh=heard.getContext("2d"),spec=new Float32Array(C*R);
  var dpr=1,PW,PH,HW,HH,cur={c:C/2,r:R/2,show:false},painting=false,last=null,prevOn=true,loop=false,secret=false;
  try{prevOn=localStorage.getItem("spectrogram:prev")!=="0";loop=localStorage.getItem("spectrogram:loop")==="1"}catch(e){}
  /* inferno-like colour map for the analyser */
  var MAP=[[0,0,4],[40,11,84],[101,21,110],[159,42,99],[212,72,66],[245,125,21],[250,193,39],[252,255,164]];
  function cmap(v){v=Math.max(0,Math.min(.999,v))*(MAP.length-1);var i=Math.floor(v),t=v-i,a=MAP[i],b=MAP[i+1];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
  function size(){dpr=Math.min(devicePixelRatio||1,2);var a=pv.getBoundingClientRect(),b=ph.getBoundingClientRect();PW=a.width;PH=a.height;HW=b.width;HH=b.height;
    cP.width=PW*dpr;cP.height=PH*dpr;cH.width=HW*dpr;cH.height=HH*dpr;
    var nh=document.createElement("canvas");nh.width=Math.max(2,Math.round(HW*dpr));nh.height=Math.max(2,Math.round(HH*dpr));if(heard.width>2)nh.getContext("2d").drawImage(heard,0,0,nh.width,nh.height);heard=nh;xh=heard.getContext("2d");draw()}
  addEventListener("resize",function(){setTimeout(size,60)});
  /* the painting area inside a panel leaves room for the label at the top */
  function area(w,h){return {x:10,y:30,w:w-20,h:h-40}}
  function snap(){hist.push(g.slice());if(hist.length>40)hist.shift()}
  function dab(c,r,erase){var s=sizes[bsize][1]*(erase?1.6:1),rad=Math.ceil(s+1);for(var dc=-rad;dc<=rad;dc++)for(var dr=-rad;dr<=rad;dr++){var cc=Math.round(c)+dc,rr=Math.round(r)+dr;if(cc<0||cc>=C||rr<0||rr>=R)continue;
      var d=Math.hypot(cc-c,rr-r),w=Math.max(0,1-d/(s+.6));if(!w)continue;var k=rr*C+cc;g[k]=erase?Math.max(0,g[k]-w):Math.min(1,g[k]+w*.7)}dirty=true}
  function stroke(c,r,erase){if(last){var n=Math.ceil(Math.hypot(c-last.c,r-last.r)*2)||1;for(var i=1;i<=n;i++)dab(last.c+(c-last.c)*i/n,last.r+(r-last.r)*i/n,erase)}else dab(c,r,erase);last={c:c,r:r};stats.paints++;tone(r);draw()}
  function cell(e){var a=pv.getBoundingClientRect(),A=area(a.width,a.height);return {c:(e.clientX-a.left-A.x)/A.w*C-.5,r:(1-(e.clientY-a.top-A.y)/A.h)*R-.5}}
  pv.addEventListener("pointerdown",function(e){if(secret)return;SHELL.audio();pv.setPointerCapture(e.pointerId);painting=true;last=null;snap();cur.show=false;var p=cell(e);stroke(p.c,p.r,tool==="erase")});
  pv.addEventListener("pointermove",function(e){if(!painting)return;var p=cell(e);stroke(p.c,p.r,tool==="erase")});
  function endPaint(){if(painting){painting=false;last=null;tone(-1)}}
  pv.addEventListener("pointerup",endPaint);pv.addEventListener("pointercancel",endPaint);
  /* little preview note while painting: pitch of the row under your finger */
  var po=null,pg=null;
  function rowF(r){return F0+(F1-F0)*Math.max(0,Math.min(R-1,r))/(R-1)}
  function tone(r){var a=SHELL.audio();if(!a)return;if(!po){po=a.createOscillator();pg=a.createGain();pg.gain.value=0;po.type="sine";po.connect(pg);pg.connect(SHELL.master);po.start()}
    if(r<0||!prevOn||tool==="erase"){pg.gain.setTargetAtTime(0,a.currentTime,.04);return}po.frequency.setTargetAtTime(rowF(r),a.currentTime,.015);pg.gain.setTargetAtTime(.05,a.currentTime,.02)}
  /* synthesis: one sine per row, amplitude interpolated across columns, phasor rotation instead of Math.sin per sample */
  function synth(){var a=SHELL.audio(),n=SR*DUR,b=a.createBuffer(1,n,SR),o=b.getChannelData(0),spc=n/C,fade=Math.round(SR*.01);
    for(var r=0;r<R;r++){var any=0;for(var c=0;c<C;c++)any+=g[r*C+c];if(any<.01)continue;
      var w=2*Math.PI*rowF(r)/SR,cw=Math.cos(w),sw=Math.sin(w),th=Math.random()*6.283,re=Math.cos(th),im=Math.sin(th);
      for(var i=0;i<n;i++){var u=i/spc-.5,c0=u<0?0:Math.floor(u),c1=c0+1>C-1?C-1:c0+1,t=u-c0;if(t<0)t=0;if(t>1)t=1;var amp=g[r*C+c0]*(1-t)+g[r*C+c1]*t;
        var nr=re*cw-im*sw;im=re*sw+im*cw;re=nr;if(amp>0)o[i]+=amp*im;if((i&4095)===0){var m=Math.hypot(re,im);re/=m;im/=m}}}
    var mx=0;for(i=0;i<n;i++){var v=o[i]<0?-o[i]:o[i];if(v>mx)mx=v}var k=mx?.85/mx:0;for(i=0;i<n;i++){var f=i<fade?i/fade:i>n-fade?(n-i)/fade:1;o[i]*=k*f}
    return b}
  /* playback + live analyser */
  var src=null,an=null,fd=null,t0=0,playing=false,lastX=-1;
  function play(){var a=SHELL.audio();if(!a)return;if(playing){stop();return}
    if(dirty||!buf){buf=synth();dirty=false}
    src=a.createBufferSource();src.buffer=buf;src.loop=loop;an=a.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=0;an.minDecibels=-72;an.maxDecibels=-22;fd=new Uint8Array(an.frequencyBinCount);
    src.connect(an);an.connect(SHELL.master);src.start();t0=a.currentTime;playing=true;lastX=-1;spec.fill(0);xh.fillStyle="#000004";xh.fillRect(0,0,heard.width,heard.height);
    stats.plays++;$("#clarity").textContent="";setPlay(true);src.onended=function(){if(playing&&!loop)finish()}}
  function stop(){if(src){src.onended=null;try{src.stop()}catch(e){}}finish()}
  function finish(){var was=playing;playing=false;setPlay(false);if(was)score();draw()}
  function setPlay(on){$("#tPlay").classList.toggle("playing",on);$("#playLbl").textContent=on?"Stop":"Play";$("#playIco").innerHTML=on?'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>':'<path d="M7 4l13 8-13 8z" fill="currentColor"/>'}
  function score(){/* how closely the heard picture matches the painted one (correlation of the two grids) */
    var n=C*R,sa=0,sb=0,i;for(i=0;i<n;i++){sa+=g[i];sb+=spec[i]}if(sa<.5){$("#clarity").textContent="";return}var ma=sa/n,mb=sb/n,ab=0,aa=0,bb=0;
    for(i=0;i<n;i++){var x=g[i]-ma,y=spec[i]-mb;ab+=x*y;aa+=x*x;bb+=y*y}var m=aa&&bb?Math.max(0,ab/Math.sqrt(aa*bb)):0;stats.last=Math.round(m*100);stats.best=Math.max(stats.best,stats.last);
    $("#clarity").textContent="Clarity "+stats.last+"%";if(secret){secret=false;$("#secret").hidden=true;SHELL.toast("Secret revealed ✨");draw()}else if(m>.8)SHELL.toast("Crystal clear ✨")}
  function listen(){if(!playing||!an)return;var a=SHELL.audio(),el=a.currentTime-t0,u=(el%DUR)/DUR;if(!loop&&el>DUR+.05)return;
    an.getByteFrequencyData(fd);var bw=a.sampleRate/an.fftSize,A=area(heard.width/dpr,heard.height/dpr),x=Math.round((A.x+u*A.w)*dpr);
    if(loop&&lastX>x)spec.fill(0);
    var x0=lastX<0||lastX>x?Math.round(A.x*dpr):lastX+1,col=xh.createImageData(1,heard.height),hpx=heard.height,top=A.y*dpr,hgt=A.h*dpr;
    for(var y=0;y<hpx;y++){var fr=y<top||y>top+hgt?-1:F0-(F1-F0)/(R-1)*.5+(1-(y-top)/hgt)*(F1-F0)*R/(R-1),v=0;if(fr>0){var bi=fr/bw,b0=Math.floor(bi),tt=bi-b0;v=((fd[b0]||0)*(1-tt)+(fd[b0+1]||0)*tt)/255}
      var cc=cmap(v*1.12);col.data[y*4]=cc[0];col.data[y*4+1]=cc[1];col.data[y*4+2]=cc[2];col.data[y*4+3]=255}
    for(var xx=Math.max(0,x0);xx<=x;xx++)xh.putImageData(col,xx,0);lastX=x;
    var cc2=Math.min(C-1,Math.floor(u*C));for(var r=0;r<R;r++){var bin=rowF(r)/bw,v2=(fd[Math.round(bin)]||0)/255;spec[r*C+cc2]=Math.max(spec[r*C+cc2],Math.max(0,(v2-.25)/.6))}}
  /* drawing */
  function grid(x,w,h,col){var A=area(w,h);x.strokeStyle=col;x.lineWidth=1;x.beginPath();for(var i=1;i<8;i++){var yy=A.y+A.h*i/8;x.moveTo(A.x,yy);x.lineTo(A.x+A.w,yy)}for(i=1;i<8;i++){var xx=A.x+A.w*i/8;x.moveTo(xx,A.y);x.lineTo(xx,A.y+A.h)}x.stroke();
    x.fillStyle="rgba(200,180,230,.45)";x.font="10px system-ui";x.fillText((F1/1000).toFixed(1)+"k",A.x+3,A.y+11);x.fillText(F0+"Hz",A.x+3,A.y+A.h-4);x.fillText(DUR+"s",A.x+A.w-18,A.y+A.h-4);return A}
  var pimg=document.createElement("canvas");pimg.width=C;pimg.height=R;var pctx=pimg.getContext("2d"),pdata=pctx.createImageData(C,R);
  function draw(){xP.setTransform(dpr,0,0,dpr,0,0);xP.clearRect(0,0,PW,PH);var A=grid(xP,PW,PH,"rgba(255,179,71,.07)");
    if(!secret){for(var r=0;r<R;r++)for(var c=0;c<C;c++){var v=g[r*C+c],k=((R-1-r)*C+c)*4;pdata.data[k]=255;pdata.data[k+1]=120+110*v;pdata.data[k+2]=40+120*v*v;pdata.data[k+3]=Math.min(255,v*290)}
      pctx.putImageData(pdata,0,0);xP.imageSmoothingEnabled=true;xP.save();xP.shadowColor="rgba(255,150,40,.8)";xP.shadowBlur=14;xP.drawImage(pimg,A.x,A.y,A.w,A.h);xP.restore()}
    if(cur.show&&!secret){var cx=A.x+(cur.c+.5)/C*A.w,cy=A.y+(1-(cur.r+.5)/R)*A.h,rr=(sizes[bsize][1]+.6)/C*A.w;xP.strokeStyle="#fff";xP.lineWidth=1.5;xP.beginPath();xP.arc(cx,cy,Math.max(5,rr),0,7);xP.moveTo(cx-12,cy);xP.lineTo(cx-6,cy);xP.moveTo(cx+6,cy);xP.lineTo(cx+12,cy);xP.stroke()}
    xH.setTransform(1,0,0,1,0,0);xH.clearRect(0,0,cH.width,cH.height);xH.drawImage(heard,0,0);xH.setTransform(dpr,0,0,dpr,0,0);var B=grid(xH,HW,HH,"rgba(196,163,255,.06)");
    if(!stats.plays&&!playing){xH.fillStyle="rgba(205,190,230,.55)";xH.font="14px system-ui";xH.textAlign="center";xH.fillText("Press Play. The analyser draws only what it hears.",HW/2,HH/2+4);xH.textAlign="left"}
    if(playing){var u=((SHELL.audio().currentTime-t0)%DUR)/DUR;[[xP,A],[xH,B]].forEach(function(p){var xx=p[1].x+u*p[1].w;p[0].fillStyle="rgba(255,255,255,.85)";p[0].fillRect(xx-1,p[1].y,2,p[1].h)})}}
  function frame(){if(playing){listen();draw()}requestAnimationFrame(frame)}
  /* stamps */
  function blit(fn,clear){snap();var o=document.createElement("canvas");o.width=C;o.height=R;var x=o.getContext("2d");x.fillStyle="#fff";x.strokeStyle="#fff";fn(x);var d=x.getImageData(0,0,C,R).data;
    for(var r=0;r<R;r++)for(var c=0;c<C;c++){var v=d[(r*C+c)*4+3]/255,k=(R-1-r)*C+c;g[k]=clear?v:Math.max(g[k],v)}dirty=true;draw()}
  function textStamp(s){s=(s||"").trim().slice(0,12);if(!s)return;blit(function(x){var fs=44;x.font="900 "+fs+"px system-ui,sans-serif";while(x.measureText(s).width>C-8&&fs>14){fs-=2;x.font="900 "+fs+"px system-ui,sans-serif"}x.textAlign="center";x.textBaseline="middle";x.fillText(s,C/2,R/2+2)});stats.texts++}
  var STAMPS={Heart:function(x){x.beginPath();x.moveTo(64,54);x.bezierCurveTo(20,30,34,4,64,20);x.bezierCurveTo(94,4,108,30,64,54);x.fill()},
    Star:function(x){x.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?11:27;x.lineTo(64+Math.cos(a)*rr*1.5,34+Math.sin(a)*rr)}x.fill()},
    Smile:function(x){x.lineWidth=4;x.beginPath();x.arc(64,32,26,0,7);x.stroke();x.beginPath();x.arc(64,34,15,.2,Math.PI-.2);x.stroke();x.fillRect(53,20,5,7);x.fillRect(70,20,5,7)},
    Wave:function(x){x.lineWidth=4;for(var k=0;k<3;k++){x.beginPath();for(var i=0;i<=128;i+=2)x.lineTo(i,16+k*16+Math.sin(i/9+k)*6);x.stroke()}},
    Rings:function(x){x.lineWidth=3;for(var k=1;k<5;k++){x.beginPath();x.ellipse(64,32,k*13,k*7,0,0,7);x.stroke()}},
    Stairs:function(x){for(var k=0;k<8;k++)x.fillRect(4+k*15,52-k*6,11,4+k*2)}};
  var sw=$("#stamps");Object.keys(STAMPS).forEach(function(n){var b=document.createElement("button"),cv=document.createElement("canvas");cv.width=C;cv.height=R;var x=cv.getContext("2d");x.fillStyle=x.strokeStyle="#ffb347";STAMPS[n](x);b.appendChild(cv);b.appendChild(document.createTextNode(n));b.setAttribute("aria-label","Stamp "+n);
    b.onclick=function(){blit(STAMPS[n]);stats.stamps++;$("#stampL").classList.remove("show")};sw.appendChild(b)});
  $("#txtGo").onclick=function(){textStamp($("#txt").value);$("#stampL").classList.remove("show")};
  $("#txt").addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){$("#txtGo").click();e.preventDefault()}if(e.key==="Escape"){$("#stampL").classList.remove("show")}});
  /* secret links: grid thresholded to on/off, run-length encoded, base64url */
  function enc(){var out=[],bit=0,run=0;for(var i=0;i<C*R;i++){var b=g[i]>.3?1:0;if(b===bit){run++;if(run===255){out.push(255,0);run=0}}else{out.push(run);bit=b;run=1}}out.push(run);
    var s="";out.forEach(function(v){s+=String.fromCharCode(v)});return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
  function dec(t){try{var s=atob(t.replace(/-/g,"+").replace(/_/g,"/")),i=0,bit=0,k;var out=new Float32Array(C*R);for(k=0;k<s.length;k++){var n=s.charCodeAt(k);for(var j=0;j<n&&i<C*R;j++)out[i++]=bit?1:0;bit^=1}return i===C*R?out:null}catch(e){return null}}
  function link(){var u=location.href.split("#")[0]+"#s="+enc();stats.links++;
    if(navigator.share&&matchMedia("(pointer:coarse)").matches){navigator.share({title:"A secret sound",text:"I hid something in this sound. Press Play and watch.",url:u}).catch(function(){})}
    else if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){SHELL.toast("Secret link copied")},function(){prompt("Copy this link",u)});else prompt("Copy this link",u)}
  function wav(){if(dirty||!buf){buf=synth();dirty=false}var d=buf.getChannelData(0),n=d.length,ab=new ArrayBuffer(44+n*2),v=new DataView(ab),p=0;
    function s4(s){for(var i=0;i<4;i++)v.setUint8(p++,s.charCodeAt(i))}function u32(x){v.setUint32(p,x,true);p+=4}function u16(x){v.setUint16(p,x,true);p+=2}
    s4("RIFF");u32(36+n*2);s4("WAVE");s4("fmt ");u32(16);u16(1);u16(1);u32(SR);u32(SR*2);u16(2);u16(16);s4("data");u32(n*2);for(var i=0;i<n;i++){v.setInt16(p,Math.max(-1,Math.min(1,d[i]))*32767,true);p+=2}
    save(new Blob([ab],{type:"audio/wav"}),"secret-sound.wav");stats.wavs++}
  function png(){var o=document.createElement("canvas"),w=1200,h=760;o.width=w;o.height=h;var x=o.getContext("2d");x.fillStyle="#0c0716";x.fillRect(0,0,w,h);x.fillStyle="#ffb347";x.font="800 30px system-ui";x.fillText("Spectrogram",30,48);x.fillStyle="#a99bbd";x.font="16px system-ui";x.fillText("Top: what I painted. Bottom: what a spectrum analyser heard.",230,46);
    x.drawImage(cP,30,70,w-60,330);x.drawImage(heard,30,410,w-60,330);o.toBlob(function(b){save(b,"spectrogram.png")},"image/png");stats.pngs++;if(window.cgKit&&cgKit.moment)cgKit.moment("save")}
  function save(blob,name){var f;try{f=new File([blob],name,{type:blob.type})}catch(e){}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia("(pointer:coarse)").matches){navigator.share({files:[f]}).catch(function(){})}
    else{var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000)}}
  /* tools */
  function setTool(t){tool=t;$("#tBrush").classList.toggle("on",t==="brush");$("#tErase").classList.toggle("on",t==="erase")}
  $("#tBrush").onclick=function(){if(tool==="brush"){bsize=(bsize+1)%3}setTool("brush");$("#bSize").textContent="Brush "+sizes[bsize][0]};
  $("#tErase").onclick=function(){setTool("erase")};
  $("#tStamp").onclick=function(){$("#stampL").classList.add("show");setTimeout(function(){$("#txt").focus()},50)};
  $("#tUndo").onclick=undo;function undo(){if(hist.length){g.set(hist.pop());dirty=true;draw()}}
  $("#tClear").onclick=function(){snap();g.fill(0);dirty=true;secret=false;$("#secret").hidden=true;draw()};
  $("#tShare").onclick=function(){$("#shareL").classList.add("show");$("#sLink").focus()};
  $("#tPlay").onclick=play;
  $("#sLink").onclick=link;$("#sWav").onclick=wav;$("#sPng").onclick=png;
  function sbtn(id,on){var b=$(id);b.textContent=on?"On":"Off";b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  $("#prevBtn").onclick=function(){prevOn=!prevOn;sbtn("#prevBtn",prevOn);try{localStorage.setItem("spectrogram:prev",prevOn?"1":"0")}catch(e){}};
  $("#loopBtn").onclick=function(){loop=!loop;sbtn("#loopBtn",loop);if(src)src.loop=loop;try{localStorage.setItem("spectrogram:loop",loop?"1":"0")}catch(e){}};
  $("#kitBtn").onclick=function(){if(window.cgKit&&cgKit.open){$("#settings").classList.remove("show");cgKit.open()}else SHELL.toast("Not available here")};
  sbtn("#prevBtn",prevOn);sbtn("#loopBtn",loop);
  /* keyboard: arrows move a cursor, hold Space to paint, X erase, Enter play, Z undo, T stamps */
  var held={};
  addEventListener("keydown",function(e){if(!SHELL.started()||SHELL.anyOpen()||e.target.tagName==="INPUT")return;var k=e.key,mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[k];stats.kbd++;
    if(mv){var st=e.shiftKey?4:1;cur.c=Math.max(0,Math.min(C-1,cur.c+mv[0]*st));cur.r=Math.max(0,Math.min(R-1,cur.r+mv[1]*st));cur.show=true;if(held[" "]||held.x){stroke(cur.c,cur.r,!!held.x)}else draw();e.preventDefault();return}
    if((k===" "||k==="x"||k==="X")&&!e.repeat){if(secret)return;held[k===" "?" ":"x"]=1;snap();last=null;cur.show=true;stroke(cur.c,cur.r,k!==" ");e.preventDefault();return}
    if(k===" "){e.preventDefault();return}
    if(k==="Enter"&&document.activeElement.tagName!=="BUTTON"){play();e.preventDefault()}else if(k==="z"||k==="Z"){undo()}else if(k==="t"||k==="T"){$("#tStamp").click();e.preventDefault()}else if(k==="b"||k==="B"){$("#tBrush").click()}else if(k==="e"||k==="E"){setTool("erase")}});
  addEventListener("keyup",function(e){if(e.key===" ")held[" "]=0;if(e.key==="x"||e.key==="X")held.x=0;if(!held[" "]&&!held.x){last=null;tone(-1)}});
  /* starting picture: a secret from a link, otherwise a friendly hello */
  var m=location.hash.match(/s=([A-Za-z0-9_-]+)/),sg=m&&dec(m[1]);
  if(sg){g.set(sg);secret=true;stats.secret=1;$("#secret").hidden=false}
  else{textStamp("hello");hist=[];stats.texts=0}
  requestAnimationFrame(function(){size();requestAnimationFrame(frame)});
  return {start:function(){size()},_:{g:g,spec:spec,play:play,stats:stats,enc:enc,dec:dec,textStamp:textStamp,get playing(){return playing}}};
})();
