/* Interference: each source emits circular waves A*cos(k*r - w*t + phase)/sqrt(r). The sum is drawn on a low-res grid and scaled up. */
var GAME=(function(){
  var cv=document.getElementById("cv"),ctx=cv.getContext("2d"),off=document.createElement("canvas"),oc=off.getContext("2d"),img=null;
  var W=0,H=0,GW=0,GH=0,S=4,dpr=1,src=[],t=0,running=false,view=0,wl=1,preset=-1,beam=null;
  var WLS=[[.55,"S"],[1,"M"],[1.7,"L"]],VIEWS=["ripples","heat","quiet lines"],MAX=12;
  var stats=SHELL.stats;stats.placed=0;stats.maxAtOnce=0;stats.presets={};stats.views=0;
  function size(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;
    S=W*H>900000?5:4;GW=Math.ceil(W/S);GH=Math.ceil(H/S);off.width=GW;off.height=GH;img=oc.createImageData(GW,GH)}
  addEventListener("resize",size);size();
  function lambda(){return Math.max(26,Math.min(W,H)/11)*WLS[wl][0]}
  function plink(x){var a=SHELL.audio();if(!a||!SHELL.sound)return;var o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=330+660*(1-x/W)*(1.3-WLS[wl][0]*.4);
    g.gain.setValueAtTime(0,a.currentTime);g.gain.linearRampToValueAtTime(.18,a.currentTime+.01);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.9);o.connect(g);g.connect(SHELL.master);o.start();o.stop(a.currentTime+1)}
  function add(x,y,ph,quiet){if(src.length>=MAX){SHELL.toast("12 sources max");return null}var s={x:x,y:y,ph:ph||0,born:t};src.push(s);stats.placed++;stats.maxAtOnce=Math.max(stats.maxAtOnce,src.length);if(!quiet)plink(x);return s}
  function setPreset(i){src=[];beam=null;var cx=W/2,cy=H/2,L=lambda(),m=Math.min(W,H);preset=i;
    var names=["Two slits","Ring","Beam","Random"];stats.presets[names[i]]=(stats.presets[names[i]]||0)+1;SHELL.toast(names[i]+(i===2?": move to steer":""));
    if(i===0){add(cx-L*1.5,cy*.35,0,1);add(cx+L*1.5,cy*.35,0,1)}
    else if(i===1){for(var k=0;k<6;k++){var a=k/6*Math.PI*2;add(cx+Math.cos(a)*m*.18,cy+Math.sin(a)*m*.18,0,1)}}
    else if(i===2){beam={n:8,cy:H*.85};for(var k=0;k<8;k++)add(cx+(k-3.5)*L*.5,H*.85,0,1)}
    else{for(var k=0;k<4;k++)add(W*(.15+.7*Math.random()),H*(.15+.7*Math.random()),Math.random()*6,1)}
    plink(cx)}
  /* pointers: press on empty water = new source that follows the finger and stays when let go; press on a source = drag it; a quick tap on a source removes it */
  var ptr={};
  function near(x,y){var best=null,bd=30*30;for(var i=0;i<src.length;i++){var dx=src[i].x-x,dy=src[i].y-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=src[i]}}return best}
  cv.addEventListener("pointerdown",function(e){if(!SHELL.started())return;SHELL.audio();cv.setPointerCapture(e.pointerId);var s=near(e.clientX,e.clientY),fresh=false;
    if(!s){s=add(e.clientX,e.clientY,0);fresh=true}if(!s)return;beam=null;ptr[e.pointerId]={s:s,fresh:fresh,t:performance.now(),x:e.clientX,y:e.clientY,moved:false};hideCur()});
  cv.addEventListener("pointermove",function(e){var p=ptr[e.pointerId];
    if(!p){if(beam&&e.pointerType==="mouse")steer(e.clientX);return}
    if(Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)>8)p.moved=true;p.s.x=e.clientX;p.s.y=e.clientY});
  function up(e){var p=ptr[e.pointerId];if(!p)return;delete ptr[e.pointerId];if(!p.fresh&&!p.moved&&performance.now()-p.t<300){src.splice(src.indexOf(p.s),1)}}
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
  function steer(x){if(!beam)return;var a=(x/W-.5)*2.2;for(var k=0;k<src.length;k++)src[k].ph=-k*Math.sin(a)*Math.PI*.5*2}
  /* keyboard cursor */
  var cur={x:0,y:0,on:false},curEl=document.getElementById("cur");
  function showCur(){if(!cur.on){cur.on=true;cur.x=W/2;cur.y=H/2}curEl.style.display="block";curEl.style.left=cur.x+"px";curEl.style.top=cur.y+"px"}
  function hideCur(){cur.on=false;curEl.style.display="none"}
  addEventListener("keydown",function(e){if(!SHELL.started()||SHELL.anyOpen())return;var k=e.key,st=e.shiftKey?40:14;
    if(k.indexOf("Arrow")===0){showCur();cur.x=Math.max(0,Math.min(W,cur.x+(k==="ArrowLeft"?-st:k==="ArrowRight"?st:0)));cur.y=Math.max(0,Math.min(H,cur.y+(k==="ArrowUp"?-st:k==="ArrowDown"?st:0)));showCur();if(beam)steer(cur.x);e.preventDefault()}
    else if(k===" "&&document.activeElement===document.body){showCur();beam=null;add(cur.x,cur.y,0);e.preventDefault()}
    else if(k==="Backspace"||k==="Delete"){var s=cur.on?near(cur.x,cur.y):null;if(s)src.splice(src.indexOf(s),1);else src.pop();e.preventDefault()}
    else if(k==="c"||k==="C")clear();else if(k==="p"||k==="P")nextPreset();else if(k==="w"||k==="W")nextWave();else if(k==="v"||k==="V")nextView()});
  var bW=document.getElementById("bWave"),bV=document.getElementById("bView");
  function clear(){src=[];beam=null}
  function nextPreset(){setPreset((preset+1)%4)}
  function nextWave(){wl=(wl+1)%3;bW.textContent="Wave: "+WLS[wl][1]}
  function nextView(){view=(view+1)%3;bV.textContent="View: "+VIEWS[view];stats.views++}
  document.getElementById("bClear").onclick=clear;document.getElementById("bPreset").onclick=nextPreset;bW.onclick=nextWave;bV.onclick=nextView;
  /* colour maps, 256 entries */
  var maps=[[],[],[]];
  for(var i=0;i<256;i++){var v=i/255*2-1;
    maps[0][i]=v<0?[4+20*(1+v),18+40*(1+v),40+70*(1+v)]:[24+231*v*v,58+197*v,110+145*Math.sqrt(v)];
    var h=Math.abs(v);maps[1][i]=[Math.min(255,40+400*h*h),Math.min(255,20+260*h*h*h),Math.min(255,60+120*h)*(1-h*.6)];
    maps[2][i]=[0,0,0]}
  function frame(){t+=1/60;var d=img.data,n=src.length,k=2*Math.PI/lambda(),w=2*Math.PI*1.1,L=lambda();
    if(n){var sx=new Float32Array(n),sy=new Float32Array(n),sp=new Float32Array(n),sr=new Float32Array(n);
      for(var j=0;j<n;j++){sx[j]=src[j].x/S;sy[j]=src[j].y/S;sp[j]=src[j].ph-w*t;sr[j]=(t-src[j].born)*w/k/S}
      var kk=k*S,norm=1/Math.sqrt(Math.max(1,n)),m=maps[view];
      for(var y=0,o=0;y<GH;y++)for(var x=0;x<GW;x++,o+=4){var a=0,b=0;
        for(var j=0;j<n;j++){var dx=x-sx[j],dy=y-sy[j],r=Math.sqrt(dx*dx+dy*dy);if(r>sr[j])continue;var amp=1/Math.sqrt(1+r*S/L);a+=amp*Math.cos(kk*r+sp[j]);b+=amp*Math.sin(kk*r+sp[j])}
        var val;if(view===0)val=a*norm*1.3;else if(view===1)val=Math.sqrt(a*a+b*b)*norm*1.1;else{var e=Math.sqrt(a*a+b*b)*norm;val=0}
        if(view===2){var q=Math.min(1,e*1.6),c=q<.12?255:Math.round(20+60*q);d[o]=q<.12?255:10;d[o+1]=q<.12?245:20+c*.4;d[o+2]=q<.12?200:40+c;d[o+3]=255;continue}
        var ci=Math.max(0,Math.min(255,(val*.5+.5)*255|0)),cc=m[ci];d[o]=cc[0];d[o+1]=cc[1];d[o+2]=cc[2];d[o+3]=255}
    }else{for(var o=0;o<d.length;o+=4){d[o]=6;d[o+1]=16;d[o+2]=30;d[o+3]=255}}
    oc.putImageData(img,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(off,0,0,GW*S,GH*S);
    for(var j=0;j<n;j++){var s=src[j];ctx.beginPath();ctx.arc(s.x,s.y,7,0,7);ctx.fillStyle="#fff";ctx.shadowColor="#5fe3ff";ctx.shadowBlur=14;ctx.fill();ctx.shadowBlur=0}
    if(!n&&SHELL.started()){ctx.fillStyle="rgba(200,240,255,.55)";ctx.font="600 17px system-ui,sans-serif";ctx.textAlign="center";ctx.fillText("Touch the water",W/2,H/2)}
    requestAnimationFrame(frame)}
  setPreset(1);stats.presets={};SHELL.stats.placed=0;requestAnimationFrame(frame);
  return {start:function(){setPreset(0);stats.presets={}}};
})();
