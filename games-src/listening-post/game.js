/* Listening Post: aim an antenna array (real interference / array factor), tune a resonant plate (Chladni modes),
   then decode the signal (a real FFT spectrum analyser draws the picture hidden in the sound). */
var GAME=(function(){
  "use strict";
  var VERSION="__VERSION__";
  var $=function(s){return document.querySelector(s)};
  var cv=document.getElementById("cv"),ctx=cv.getContext("2d"),W=0,H=0,dpr=1;
  var SIG=LP_SIGNALS,BY={};SIG.forEach(function(s){BY[s.id]=s});
  var MYST=SIG.filter(function(s){return s.cat==="mystery"});
  var stats=SHELL.stats;["nights","signals","locks","stars3","buys","styles","tx","rip","plate","replies","skips"].forEach(function(k){stats[k]=0});stats.clar=[];
  var PHONE=matchMedia("(pointer:coarse)").matches;
  /* ---------- save ---------- */
  var SKEY="listening-post:save",S;
  function fresh(){return {v:1,night:1,data:0,earned:0,up:{},style:{sand:"sand",pal:"inferno"},own:{sand:1,inferno:1},cat:{},chain:0,chainNight:1,needReply:false,reply:null,tonight:null,ended:false,intro:false,coach:{},plate:{}}}
  try{S=JSON.parse(localStorage.getItem(SKEY)||"null")}catch(e){S=null}
  if(!S||S.v!==1)S=fresh();
  function persist(){try{localStorage.setItem(SKEY,JSON.stringify(S))}catch(e){}}
  function hud(pop){$("#hNight").textContent="Night "+S.night;$("#hData").textContent=Math.floor(S.data);if(pop){var h=$("#hud");h.classList.remove("pop");void h.offsetWidth;h.classList.add("pop")}}
  /* ---------- styles ---------- */
  var SANDS={sand:{name:"Sand",cost:0,plate:["#3b3d44","#25272d"],grain:"#f1dfae"},salt:{name:"Salt",cost:40,plate:["#1d2a3a","#101822"],grain:"#ffffff"},
    iron:{name:"Iron filings",cost:70,plate:["#d9dde3","#a9b0ba"],grain:"#23252b"},glitter:{name:"Glitter",cost:120,plate:["#1a1426","#0d0a14"],grain:"rainbow"},
    ember:{name:"Embers",cost:160,plate:["#1a0e08","#0b0604"],grain:"#ff8a3d",glow:1}};
  var PALS={inferno:{name:"Inferno",cost:0,c:[[0,0,4],[40,11,84],[101,21,110],[159,42,99],[212,72,66],[245,125,21],[250,193,39],[252,255,164]]},
    ocean:{name:"Deep sea",cost:40,c:[[2,4,14],[8,29,70],[12,70,120],[20,120,150],[60,170,170],[130,215,190],[210,245,220],[250,255,245]]},
    phosphor:{name:"Phosphor",cost:60,c:[[0,4,0],[0,30,6],[0,70,14],[10,120,30],[30,170,50],[80,220,90],[170,255,150],[235,255,220]]},
    ice:{name:"Glacier",cost:80,c:[[2,2,8],[20,24,60],[40,60,120],[70,110,180],[120,160,220],[170,205,240],[215,235,252],[255,255,255]]},
    vapor:{name:"Vaporwave",cost:110,c:[[8,2,20],[40,6,70],[90,16,120],[160,30,160],[230,60,170],[255,120,180],[120,230,255],[230,255,255]]}};
  function cmap(v){var M=PALS[S.style.pal].c;v=Math.max(0,Math.min(.999,v))*(M.length-1);var i=Math.floor(v),t=v-i,a=M[i],b=M[i+1];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
  /* ---------- upgrades (three branches) ---------- */
  var UPS=[
    {id:"ant4",br:"Array",name:"4th dish",cost:40,desc:"Narrower beam, cleaner signal."},
    {id:"spread",br:"Array",name:"Spread dial",cost:90,req:"ant4",desc:"Space the dishes out for a sharper beam. Watch for ghost beams."},
    {id:"ant6",br:"Array",name:"Dishes 5 and 6",cost:150,req:"ant4",desc:"An even tighter beam to slip past interference."},
    {id:"ant8",br:"Array",name:"Dishes 7 and 8",cost:320,req:"ant6",desc:"The full array. Pin-sharp."},
    {id:"plate",br:"Receiver",name:"Bigger plate",cost:35,desc:"Resonances are easier to hit."},
    {id:"hint",br:"Receiver",name:"Beat finder",cost:60,req:"plate",desc:"Shows which way to tune when you're close."},
    {id:"quick",br:"Receiver",name:"Fine sand",cost:90,req:"plate",desc:"Sand settles into patterns 40% faster."},
    {id:"doppler",br:"Receiver",name:"Doppler lock",cost:160,req:"hint",desc:"Moving satellites stop drifting off pitch."},
    {id:"lna1",br:"Decoder",name:"Low-noise amp",cost:50,desc:"Less static in decoded pictures."},
    {id:"map",br:"Decoder",name:"Sky map",cost:70,req:"lna1",desc:"Names signals you've logged before, right in the sky."},
    {id:"lna2",br:"Decoder",name:"Cooled amp",cost:190,req:"lna1",desc:"Real telescopes chill their amps to -260°C. So do you."},
    {id:"owl",br:"Decoder",name:"Night owl",cost:240,req:"map",desc:"Rare signals turn up twice as often, plus one more signal a night."}];
  function nAnt(){return S.up.ant8?8:S.up.ant6?6:S.up.ant4?4:3}
  /* ---------- badges: each one is +3% data forever ---------- */
  var BADGES=[
    {id:"first",name:"First light",desc:"Log your first signal."},
    {id:"perfect",name:"Crystal clear",desc:"Decode a signal for 3 stars."},
    {id:"streak3",name:"Steady hands",desc:"Three 3-star catches in a row."},
    {id:"n3",name:"Night owl",desc:"Reach night 3."},
    {id:"n10",name:"Old hand",desc:"Reach night 10."},
    {id:"log10",name:"Collector",desc:"Log 10 different signals."},
    {id:"logall",name:"The whole sky",desc:"Log every signal in the sky."},
    {id:"rare",name:"Lucky ear",desc:"Catch a rare signal."},
    {id:"noise",name:"Through the noise",desc:"Lock on with interference right next to the signal."},
    {id:"reply",name:"Hello back",desc:"Send them a reply."},
    {id:"ending",name:"Not alone",desc:"Finish the mystery."},
    {id:"plate12",name:"Sand artist",desc:"Find all 12 patterns on the Sand plate."},
    {id:"secret",name:"Secret keeper",desc:"Share a secret sound link."},
    {id:"allup",name:"Fully kitted",desc:"Install all 12 upgrades."},
    {id:"cat",name:"Station cat",desc:"Someone lives in the hut."},
    {id:"aurora",name:"Northern lights",desc:"Log a signal on an aurora night."}];
  function badge(id){if(!S.badges)S.badges={};if(S.badges[id])return;S.badges[id]=Date.now();persist();var b=BADGES.filter(function(x){return x.id===id})[0];setTimeout(function(){chime();SHELL.toast("Badge: "+b.name+" (+3% data)")},700)}
  function bonus(){return 1+.03*Object.keys(S.badges||{}).length}
  /* ---------- night conditions: a bit of variety every night ---------- */
  var CONDS={clear:{name:"Clear night",line:"Clear skies. A good night to listen."},
    aurora:{name:"Aurora night",line:"The northern lights are out. Nature signals pay 1.5x."},
    storm:{name:"Solar storm",line:"The Sun is throwing a tantrum: more static, but rare signals turn up more."},
    moon:{name:"Full moon",line:"Bright moon, busy sky. Human-made signals pay 1.5x."},
    meteors:{name:"Meteor shower",line:"Shooting stars all night. Meteor pings guaranteed, and they pay double."}};
  function cond(){return (S.tonight&&S.tonight.cond)||"clear"}
  /* ---------- audio ---------- */
  var A={ok:false};
  function audioInit(){var a=SHELL.audio();if(!a||A.ok)return a;A.ok=true;var M=SHELL.master;
    var nb=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=nb.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.noise=nb;
    function loopNoise(freq,q,type){var s=a.createBufferSource();s.buffer=nb;s.loop=true;var f=a.createBiquadFilter();f.type=type||"bandpass";f.frequency.value=freq;f.Q.value=q;var g=a.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(M);s.start();return g}
    A.stat=loopNoise(1900,.5);A.wind=loopNoise(380,.7,"lowpass");
    A.sig=a.createOscillator();A.sig.type="sine";A.sigG=a.createGain();A.sigG.gain.value=0;A.sig.connect(A.sigG);A.sigG.connect(M);A.sig.start();
    A.hum=a.createOscillator();A.hum.type="triangle";A.hum2=a.createOscillator();A.humG=a.createGain();A.humG.gain.value=0;A.hum.connect(A.humG);A.hum2.connect(A.humG);A.humG.connect(M);A.hum.start();A.hum2.start();
    A.tgt=a.createOscillator();A.tgtG=a.createGain();A.tgtG.gain.value=0;A.tgt.connect(A.tgtG);A.tgtG.connect(M);A.tgt.start();
    return a}
  function setG(g,v,t){if(!A.ok||!g)return;var a=SHELL.audio();g.gain.setTargetAtTime(v,a.currentTime,t||.06)}
  function setF(o,f,t){if(!A.ok||!o)return;var a=SHELL.audio();o.frequency.setTargetAtTime(f,a.currentTime,t||.03)}
  function quiet(){setG(A.stat,0);setG(A.sigG,0);setG(A.humG,0);setG(A.tgtG,0)}
  function blip(fr,dur,vol,type,when){var a=SHELL.audio();if(!a||!SHELL.sound)return;var t=a.currentTime+(when||0),o=a.createOscillator(),g=a.createGain();o.type=type||"sine";o.frequency.value=fr;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.1,t+.01);g.gain.exponentialRampToValueAtTime(.0008,t+(dur||.3));o.connect(g);g.connect(SHELL.master);o.start(t);o.stop(t+(dur||.3)+.05)}
  function chime(){[660,880,1320].forEach(function(f,i){blip(f,1.1,.08,"sine",i*.08)})}
  function click(){blip(1800,.05,.05,"square")}
  function coin(){blip(1320,.12,.07,"square");blip(1760,.25,.06,"square",.07)}
  var amb=true;try{amb=localStorage.getItem("listening-post:amb")!=="0"}catch(e){}
  var cricketT=0;
  function ambience(dt,on){if(!A.ok)return;setG(A.wind,on&&amb?.025:0,.5);if(!on||!amb||!SHELL.sound)return;cricketT-=dt;if(cricketT<0){cricketT=1.2+Math.random()*3.5;var f=4200+Math.random()*600;for(var i=0;i<3;i++)blip(f,.05,.012,"sine",i*.07)}}
  /* ---------- scenes ---------- */
  var scene="title",scenes={};
  function go(name,arg){if(scenes[scene]&&scenes[scene].exit)scenes[scene].exit();quiet();scene=name;document.body.dataset.scene=name;if(scenes[name].enter)scenes[name].enter(arg);steps();}
  function steps(){var order=["sky","tune","dec"],i=order.indexOf(scene);document.querySelectorAll("#steps span").forEach(function(s,k){s.classList.toggle("on",k===i);s.classList.toggle("done",i>k)})}
  function size(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);for(var k in scenes)if(scenes[k].resize)scenes[k].resize()}
  addEventListener("resize",function(){setTimeout(size,50)});
  function layer(id,on){$(id).classList.toggle("show",on!==false)}
  function coach(t){var c=$("#coach");if(!t){c.hidden=true;return}c.textContent=t;c.hidden=false}
  function story(kick,title,text,cb){$("#sKick").textContent=kick;$("#sTitle").textContent=title;$("#sText").textContent=text;layer("#storyL");var b=$("#sGo");b.onclick=function(){layer("#storyL",false);if(cb)cb()};setTimeout(function(){b.focus()},60)}
  function landscape(){return H<=500}

  /* =====================================================================
     SKY: the antenna array. Each dish is a wave source; a phase step steers the beam.
     ===================================================================== */
  var sky=(function(){
    var bg=document.createElement("canvas"),bx=bg.getContext("2d"),fld=document.createElement("canvas"),fx=fld.getContext("2d"),img=null,GW=0,GH=0,CS=6;
    var st={th:0,spread:.5,t:0,lockT:0,best:null,qa:[],attract:true},stars=[],geo={cx:0,by:0,R0:0,aw:0},sweepT=0;
    function layout(){var ui=landscape()?0:150;geo.aw=landscape()?W-320:W;geo.cx=geo.aw/2;geo.by=H-ui-(landscape()?44:36);geo.R0=Math.max(120,Math.min(geo.by-90,geo.aw*.62))}
    function resize(){layout();bg.width=cv.width;bg.height=cv.height;drawBg();CS=W*H>900000?7:6;GW=Math.ceil(geo.aw/CS);GH=Math.ceil(geo.by/CS);fld.width=GW;fld.height=GH;img=fx.createImageData(GW,GH)}
    function drawBg(){var x=bx;x.setTransform(dpr,0,0,dpr,0,0);var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#03050e");g.addColorStop(.55,"#0b1230");g.addColorStop(.85,"#251a44");g.addColorStop(1,"#3a2140");x.fillStyle=g;x.fillRect(0,0,W,H);
      /* milky way */
      var r=mk(42);x.save();try{x.filter="blur(10px)"}catch(e){}x.translate(W*.5,H*.4);x.rotate(-.5);for(var i=0;i<900;i++){var u=(r()-.5)*W*1.6,v=(r()+r()+r()-1.5)*H*.09;x.fillStyle="rgba("+(170+r()*60|0)+","+(170+r()*50|0)+",255,"+(r()*.13)+")";x.beginPath();x.arc(u,v,4+r()*16,0,7);x.fill()}x.restore();x.filter="none";
      stars=[];for(i=0;i<(PHONE?220:360);i++){var sx=r()*W,sy=r()*H*.9;stars.push([sx,sy,r()*1.3+.2,r()*6.28]);x.fillStyle="rgba(255,255,255,"+(.25+r()*.5)+")";x.fillRect(sx,sy,1,1)}
      /* hills */
      function hill(y0,amp,col,seed){var rr=mk(seed);x.fillStyle=col;x.beginPath();x.moveTo(0,H);for(var k=0;k<=W;k+=8){x.lineTo(k,y0-amp*(.5+.5*Math.sin(k/170+seed)+.3*Math.sin(k/53+seed*2)))}x.lineTo(W,H);x.fill()}
      hill(geo.by-18,46,"#120d22",3);hill(geo.by+6,26,"#0a0814",9);x.fillStyle="#07060d";x.fillRect(0,geo.by+8,W,H);
      /* control hut */
      var hx=geo.cx+Math.min(geo.aw*.36,240);x.fillStyle="#0d0b16";x.fillRect(hx-18,geo.by-16,36,24);x.beginPath();x.moveTo(hx-22,geo.by-16);x.lineTo(hx,geo.by-30);x.lineTo(hx+22,geo.by-16);x.fill();x.fillStyle="#ffc46b";x.fillRect(hx-10,geo.by-9,8,7);x.fillStyle="rgba(255,196,107,.18)";x.beginPath();x.arc(hx-6,geo.by-5,16,0,7);x.fill();
      x.strokeStyle="#0d0b16";x.lineWidth=2;x.beginPath();x.moveTo(hx+12,geo.by-26);x.lineTo(hx+12,geo.by-50);x.stroke();x.fillStyle="#ff4d5e";x.fillRect(hx+11,geo.by-52,3,3)}
    function mk(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
    function lam(){return Math.max(30,Math.min(84,Math.min(geo.aw,H)/9))}
    function elems(){var n=nAnt(),L=lam(),d=st.spread*L,a=[];for(var i=0;i<n;i++)a.push((i-(n-1)/2)*d);return a}
    /* array factor: how strongly the array hears direction th (radians from straight up) */
    function AF(th){var xs=elems(),k=2*Math.PI/lam(),re=0,im=0,du=Math.sin(st.th)-Math.sin(th);for(var i=0;i<xs.length;i++){var p=k*xs[i]*du;re+=Math.cos(p);im+=Math.sin(p)}return Math.sqrt(re*re+im*im)/xs.length}
    function pos(b){return {x:geo.cx+Math.sin(b.th)*b.r*geo.R0,y:geo.by-Math.cos(b.th)*b.r*geo.R0}}
    var JAM={oven:{name:"Microwave oven",p:.7},mast:{name:"Phone mast",p:.55},radar:{name:"Airport radar",p:.9,pulse:1}};
    function jamP(j){var J=JAM[j.type];return J.p*(J.pulse?(.5+.5*Math.sin(st.t*1.7+j.th*5)):1)}
    function quality(b){var s=Math.pow(AF(b.th),2),jn=0;(S.tonight.jam||[]).forEach(function(j){jn+=Math.pow(AF(j.th),2)*jamP(j)});var n0=.75/nAnt()*(S.up.lna2?.6:S.up.lna1?.8:1)*(cond()==="storm"?1.3:1);return s/(s+jn+n0)}
    var THR=.66,LOCK=1.3;
    /* ---------- night setup ---------- */
    function genNight(){var n=S.night,r=Math.random,cnt=3+(n>=3?1:0)+(n>=6?1:0)+(S.up.owl?1:0),picks=[],cd="clear";if(n>1){var cr=r();cd=cr<.4?"clear":cr<.55?"aurora":cr<.7?"storm":cr<.85?"moon":"meteors"}if(cd==="meteors")picks.push("meteor");
      if(n===1&&!S.earned){picks=["pulsar","hydrogen"]}
      var myst=null;if(S.chain<MYST.length&&!S.needReply&&n>=S.chainNight)myst=MYST[S.chain].id;
      var pool=SIG.filter(function(s){return s.cat!=="mystery"&&picks.indexOf(s.id)<0});
      while(picks.length<cnt-(myst?1:0)&&pool.length){var tot=0,w=pool.map(function(s){var v=(S.cat[s.id]?1:3)*(s.rare?(S.up.owl?.6:.3)*(cd==="storm"?3:1):1)*(cd==="aurora"&&s.cat==="nature"?1.6:1)*(cd==="moon"&&s.cat==="human"?1.6:1)*(n<2&&s.kind==="sat"?0:1)*(n<2&&s.rare?0:1);tot+=v;return v});var x=r()*tot,i=0;while(i<w.length-1&&x>w[i]){x-=w[i];i++}picks.push(pool[i].id);pool.splice(i,1)}
      if(myst)picks.push(myst);
      var ths=[];picks.forEach(function(){for(var tries=0;tries<40;tries++){var th=(r()*2-1)*.95;if(ths.every(function(o){return Math.abs(o-th)>.26}))break}ths.push(th)});
      var blips=picks.map(function(id,i){var s=BY[id];return {id:id,th:ths[i],r:.55+r()*.38,w:s.kind==="sat"?(r()<.5?-1:1)*(.035+r()*.03):(r()<.5?-1:1)*.004,solved:false}});
      var tries,th,jam=[],nj=n>=3?(n>=5?2:1):0,types=["oven","mast","radar"];
      for(var k=0;k<nj;k++){for(tries=0;tries<40;tries++){th=(r()*2-1)*1.05;if(blips.every(function(b){return Math.abs(b.th-th)>.4})&&jam.every(function(j){return Math.abs(j.th-th)>.3}))break}jam.push({type:types[(n+k)%3],th:th,r:.3+r()*.25})}
      var wanted=picks.filter(function(id){return BY[id].cat!=="mystery"});S.tonight={night:n,blips:blips,jam:jam,got:[],cond:cd,want:n>1&&wanted.length?wanted[Math.floor(r()*wanted.length)]:null};persist();if(n>1)setTimeout(function(){SHELL.toast(CONDS[cd].name)},400)}
    function condChip(){var c=cond(),e=$("#cond"),w=S.tonight&&S.tonight.want;e.hidden=c==="clear"&&!w;e.className=c;e.textContent=(c!=="clear"?CONDS[c].name:"")+(w?(c!=="clear"?" · ":"")+"Wanted: "+(S.cat[w]?BY[w].name:"a "+{nature:"nature",human:"human-made"}[BY[w].cat]+" signal")+" x3":"")}
    function enter(){layout();if(!S.tonight||S.tonight.night!==S.night)genNight();condChip();st.lockT=0;st.qa=[];st.attract=false;hud();$("#spreadRow").hidden=!S.up.spread;$("#spread").value=Math.round((st.spread-.5)/.6*100);
      $("#bNext").hidden=!(S.tonight.got.length>0);if(!S.coach.aim)coach(PHONE?"Drag across the sky to aim the dishes":"Move the mouse or use ← → to aim the dishes");
      if(S.needReply)coach("They're waiting for your reply: Bench → Transmitter")}
    /* ---------- input ---------- */
    var drag=false;
    function aimAt(px,py){st.th=Math.max(-1.3,Math.min(1.3,Math.atan2(px-geo.cx,Math.max(10,geo.by-py))))}
    cv.addEventListener("pointerdown",function(e){if(scene!=="sky")return;audioInit();drag=true;cv.setPointerCapture(e.pointerId);aimAt(e.clientX,e.clientY);hutTap(e.clientX,e.clientY)});
    cv.addEventListener("pointermove",function(e){if(scene!=="sky")return;if(drag||e.pointerType==="mouse")aimAt(e.clientX,e.clientY)});
    addEventListener("pointerup",function(){drag=false});
    $("#spread").addEventListener("input",function(){st.spread=.5+$("#spread").value/100*.6});
    var hutN=0;function hutTap(x,y){var hx=geo.cx+Math.min(geo.aw*.36,240);if(Math.abs(x-hx)<26&&Math.abs(y-(geo.by-12))<24){hutN++;blip(300+hutN*80,.1,.06,"square");if(hutN===5){hutN=0;stats.cat=1;badge("cat");SHELL.toast("The station cat says hello");catT=6}}}
    var catT=0;
    function key(e){if(scene!=="sky")return false;var k=e.key;if(k==="ArrowLeft"||k==="ArrowRight"){audioInit();st.th=Math.max(-1.3,Math.min(1.3,st.th+(k==="ArrowLeft"?-1:1)*(e.shiftKey?.09:.025)));return true}
      if((k==="ArrowUp"||k==="ArrowDown")&&S.up.spread){st.spread=Math.max(.5,Math.min(1.1,st.spread+(k==="ArrowUp"?.03:-.03)));$("#spread").value=Math.round((st.spread-.5)/.6*100);return true}
      if(k==="l"||k==="L"){$("#bCat").click();return true}if(k==="u"||k==="U"){$("#bStation").click();return true}if(k==="b"||k==="B"){$("#bBench").click();return true}if(k==="n"||k==="N"){if(!$("#bNext").hidden)$("#bNext").click();return true}return false}
    /* ---------- frame ---------- */
    function frame(dt){st.t+=dt;var T=S.tonight;if(st.attract){sweepT+=dt;st.th=Math.sin(sweepT*.35)*.8}
      var best=null,bq=0;if(T&&!st.attract){T.blips.forEach(function(b){b.th+=b.w*dt;if(b.th>1.15||b.th<-1.15){b.w=-b.w;b.th=Math.max(-1.15,Math.min(1.15,b.th))}if(b.solved)return;var q=quality(b);b.q=q;if(q>bq){bq=q;best=b}})}
      if(st.locking){st.locking.t+=dt;if(st.locking.t>.55){var L0=st.locking;st.locking=null;lock(L0.b);return}draw();return}
      if(!st.attract){var paused=SHELL.anyOpen();if(paused){}else if(best&&bq>THR){st.lockT+=dt;st.qa.push(bq);if(st.lockT>=LOCK){st.locking={b:best,t:0};chime();setG(A.stat,0,.05);return}}else{st.lockT=Math.max(0,st.lockT-dt*1.6);if(st.lockT===0)st.qa=[]}
        var jn=0;(T.jam||[]).forEach(function(j){jn+=Math.pow(AF(j.th),2)*jamP(j)});
        setG(A.stat,SHELL.started()?.045*(1-bq)+.05*Math.min(1,jn):0,.08);
        if(best&&bq>.2){var s=BY[best.id],f=300+(s.f-110)/1650*500,m=1;if(s.id==="pulsar")m=(st.t*6%1)<.25?1:.1;else if(s.kind==="sat")m=(st.t*2.5%1)<.5?1:.35;else if(s.cat==="mystery")m=.6+.4*Math.sin(st.t*9);setF(A.sig,f);setG(A.sigG,.07*bq*bq*m,.02)}else setG(A.sigG,0);
        $("#mFill").style.width=(bq*100).toFixed(1)+"%";$("#mLock").style.width=(st.lockT/LOCK*100)+"%";
        $("#mName").textContent=best&&bq>.3?(S.cat[best.id]?BY[best.id].name:"Unknown signal")+(bq>THR?" · hold…":""):T.blips.every(function(b){return b.solved})?"Sky's quiet. Next night when you're ready":(S.needReply?"Waiting for your reply…":"Sweep the sky");$("#mPct").textContent=bq>.05?Math.round(bq*100)+"%":"";
        st.best=best;st.bq=bq}
      ambience(dt,true);draw()}
    function lock(b){if(!S.coach.aim){S.coach.aim=1;coach(null)}stats.locks++;var qa=st.qa.reduce(function(a,c){return a+c},0)/Math.max(1,st.qa.length);(S.tonight.jam||[]).forEach(function(j){if(Math.abs(j.th-b.th)<.38)b.noisy=1});st.lockT=0;st.qa=[];persist();go("tune",{blip:b,sig:BY[b.id],qa:qa})}
    function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);
      /* twinkles */
      for(var i=0;i<stars.length;i+=3){var s=stars[i],a=.4+.6*Math.sin(st.t*2+s[3]);if(a<.5)continue;ctx.fillStyle="rgba(255,255,255,"+(a*.8)+")";ctx.fillRect(s[0],s[1],s[2],s[2])}
      var cd=cond();
      if(cd==="aurora"){ctx.save();ctx.globalCompositeOperation="lighter";for(var k=0;k<3;k++){var gy=H*.12+k*28;var ag=ctx.createLinearGradient(0,gy,0,gy+H*.32);ag.addColorStop(0,"rgba(60,255,160,0)");ag.addColorStop(.35,"rgba(60,255,160,"+(.09-k*.02)+")");ag.addColorStop(1,"rgba(120,80,255,0)");ctx.fillStyle=ag;ctx.beginPath();ctx.moveTo(0,gy+H*.32);for(var ax=0;ax<=W;ax+=16)ctx.lineTo(ax,gy+Math.sin(ax/140+st.t*.4+k*2)*26+Math.sin(ax/47+st.t*.9)*8);ctx.lineTo(W,gy+H*.32);ctx.fill()}ctx.restore()}
      else if(cd==="moon"){var mx=geo.aw*.82,my=H*.14,mr=Math.max(18,Math.min(W,H)*.045);var mg=ctx.createRadialGradient(mx,my,mr*.6,mx,my,mr*4);mg.addColorStop(0,"rgba(255,250,230,.25)");mg.addColorStop(1,"rgba(255,250,230,0)");ctx.fillStyle=mg;ctx.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);ctx.fillStyle="#f4efdc";ctx.beginPath();ctx.arc(mx,my,mr,0,7);ctx.fill();ctx.fillStyle="rgba(170,165,150,.35)";ctx.beginPath();ctx.arc(mx-mr*.3,my-mr*.2,mr*.22,0,7);ctx.arc(mx+mr*.35,my+mr*.3,mr*.15,0,7);ctx.fill()}
      else if(cd==="meteors"){if(!st.met||st.met.t>1.2){st.met={x:Math.random()*W,y:Math.random()*H*.4,t:0,a:.5+Math.random()*.4}}st.met.t+=1/60;var mt=st.met,len=120*Math.min(1,mt.t*3),al=Math.max(0,1-mt.t);var hx2=mt.x+Math.cos(mt.a)*mt.t*300,hy2=mt.y+Math.sin(mt.a)*mt.t*300;var mg2=ctx.createLinearGradient(hx2,hy2,hx2-Math.cos(mt.a)*len,hy2-Math.sin(mt.a)*len);mg2.addColorStop(0,"rgba(255,255,255,"+al+")");mg2.addColorStop(1,"rgba(255,255,255,0)");ctx.strokeStyle=mg2;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hx2,hy2);ctx.lineTo(hx2-Math.cos(mt.a)*len,hy2-Math.sin(mt.a)*len);ctx.stroke()}
      else if(cd==="storm"){ctx.fillStyle="rgba(255,80,60,"+(.03+.03*Math.sin(st.t*3))+")";ctx.fillRect(0,0,W,H);for(var si=0;si<40;si++){ctx.fillStyle="rgba(255,200,180,"+Math.random()*.25+")";ctx.fillRect(Math.random()*W,Math.random()*geo.by,Math.random()*30,1)}}
      /* wave field of the array: sum of N circular waves, coloured by the real part */
      var xs=elems(),n=xs.length,L=lam(),k=2*Math.PI/L,w=st.t*5.2,ph=xs.map(function(x){return k*x*Math.sin(st.th)}),d=img.data,kc=k*CS,ex=xs.map(function(x){return (geo.cx+x)/CS}),ey=geo.by/CS;
      for(var y=0,o=0;y<GH;y++){for(var x=0;x<GW;x++,o+=4){var re=0,im=0;for(var j=0;j<n;j++){var dx=x-ex[j],dy=y-ey,r=Math.sqrt(dx*dx+dy*dy),p=kc*r-w+ph[j];re+=Math.cos(p);im+=Math.sin(p)}
          var e=Math.sqrt(re*re+im*im)/n,v=re/n,dist=Math.sqrt((x-GW*.5*geo.aw/geo.aw)*0+(ey-y)*(ey-y))/GH,fade=Math.max(0,1-dist*1.05),iv=(.5+.5*v)*e*e*fade;
          d[o]=30*iv;d[o+1]=200*iv;d[o+2]=190*iv;d[o+3]=255}}
      fx.putImageData(img,0,0);ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.75;ctx.imageSmoothingEnabled=true;ctx.drawImage(fld,0,0,GW*CS,GH*CS);ctx.restore();
      /* beam lobe outline */
      ctx.save();ctx.beginPath();for(var a2=-1.45;a2<=1.45;a2+=.012){var rr=Math.pow(AF(a2),2)*geo.R0*1.04;ctx.lineTo(geo.cx+Math.sin(a2)*rr,geo.by-Math.cos(a2)*rr)}ctx.closePath();
      var lg=ctx.createRadialGradient(geo.cx,geo.by,0,geo.cx,geo.by,geo.R0);lg.addColorStop(0,"rgba(255,196,107,.16)");lg.addColorStop(1,"rgba(255,196,107,.02)");ctx.fillStyle=lg;ctx.fill();ctx.strokeStyle="rgba(255,206,130,.7)";ctx.lineWidth=1.5;ctx.shadowColor="#ffc46b";ctx.shadowBlur=10;ctx.stroke();ctx.restore();
      var T=S.tonight;
      if(T&&!st.attract){
        (T.jam||[]).forEach(function(j){var p=pos(j),pw=jamP(j),fl=.5+.5*Math.random();ctx.save();ctx.strokeStyle="rgba(255,90,110,"+(.4+.5*pw*fl)+")";ctx.lineWidth=2;ctx.shadowColor="#ff4d6a";ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(p.x-8,p.y-9);ctx.lineTo(p.x+2,p.y-1);ctx.lineTo(p.x-3,p.y+1);ctx.lineTo(p.x+7,p.y+9);ctx.stroke();ctx.restore();
          ctx.fillStyle="rgba(255,140,150,.75)";ctx.font="600 11px system-ui";ctx.textAlign="center";ctx.fillText(JAM[j.type].name,p.x,p.y+24)});
        T.blips.forEach(function(b){var p=pos(b),s=BY[b.id];if(b.solved){ctx.fillStyle=s.cat==="mystery"?"#c48cff":s.cat==="human"?"#ffc46b":"#57e3d2";ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(p.x,p.y,3,0,7);ctx.fill();ctx.globalAlpha=1;return}
          var q=b.q||0,ph2=((st.t*.8+b.th)%1+1)%1,mys=s.cat==="mystery";ctx.strokeStyle=mys?"rgba(210,170,255,"+(1-ph2)*.8+")":"rgba(255,230,180,"+(1-ph2)*.7+")";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,5+ph2*18,0,7);ctx.stroke();
          var on=s.kind==="sat"?(st.t*2%1<.5):true;ctx.fillStyle=mys?"#e2ccff":"#fff2d6";ctx.shadowColor=mys?"#c48cff":"#ffc46b";ctx.shadowBlur=8+q*20;ctx.beginPath();ctx.arc(p.x,p.y,on?2.6+q*3.2:1.6,0,7);ctx.fill();ctx.shadowBlur=0;
          if(st.best===b&&q>.3){ctx.strokeStyle="rgba(255,255,255,"+(.3+.7*Math.min(1,st.lockT/LOCK))+")";ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,16,-Math.PI/2,-Math.PI/2+6.283*Math.min(1,st.lockT/LOCK));ctx.stroke()}
          if(S.tonight.want===b.id){ctx.strokeStyle="rgba(255,196,107,.9)";ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(p.x,p.y,11,0,7);ctx.stroke();ctx.setLineDash([])}
          if(S.up.map&&S.cat[b.id]){ctx.fillStyle="rgba(220,235,255,.7)";ctx.font="600 11px system-ui";ctx.textAlign="center";ctx.fillText(s.name,p.x,p.y-14)}else if(S.up.map&&s.rare){ctx.fillStyle="#ffc46b";ctx.font="700 11px system-ui";ctx.textAlign="center";ctx.fillText("rare",p.x,p.y-14)}})}
      if(st.locking){var lp=pos(st.locking.b),lt=st.locking.t/.55;ctx.save();ctx.strokeStyle="rgba(255,240,200,"+(1-lt)+")";ctx.lineWidth=3;ctx.shadowColor="#ffc46b";ctx.shadowBlur=20;for(var ri=0;ri<3;ri++){ctx.beginPath();ctx.arc(lp.x,lp.y,10+lt*(60+ri*40),0,7);ctx.stroke()}ctx.globalAlpha=(1-lt)*.5;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(geo.cx,geo.by-14);ctx.lineTo(lp.x,lp.y);ctx.stroke();ctx.restore();ctx.fillStyle="rgba(255,240,210,"+(.25*(1-lt))+")";ctx.fillRect(0,0,W,H)}
      /* dishes, pointing along the beam */
      xs.forEach(function(x){var px=geo.cx+x,py=geo.by;ctx.save();ctx.translate(px,py);ctx.scale(1.35,1.35);ctx.fillStyle="#1a1830";ctx.fillRect(-2,-12,4,14);ctx.translate(0,-14);ctx.rotate(st.th);ctx.fillStyle="#cfd7e6";ctx.beginPath();ctx.ellipse(0,0,11,4.5,0,Math.PI,0,true);ctx.fill();ctx.fillStyle="#8792a8";ctx.fillRect(-1,-10,2,8);ctx.restore()});
      ctx.fillStyle="#07060d";ctx.fillRect(geo.cx-xs.length*lam()*st.spread/2-20,geo.by,xs.length*lam()*st.spread+40,4);
      if(catT>0){catT-=1/60;var hx=geo.cx+Math.min(geo.aw*.36,240)+30;ctx.fillStyle="#0d0b16";ctx.beginPath();ctx.ellipse(hx,geo.by+2,9,6,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(hx+8,geo.by-5,5,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(hx+5,geo.by-8);ctx.lineTo(hx+6,geo.by-14);ctx.lineTo(hx+9,geo.by-9);ctx.moveTo(hx+9,geo.by-9);ctx.lineTo(hx+12,geo.by-14);ctx.lineTo(hx+12,geo.by-7);ctx.fill();ctx.fillStyle="#7dffa0";ctx.fillRect(hx+7,geo.by-6,1.5,1.5);ctx.fillRect(hx+10,geo.by-6,1.5,1.5)}}
    return {enter:enter,frame:frame,resize:resize,key:key,st:st,AF:AF,quality:quality,genNight:genNight,attract:function(on){st.attract=on},exit:function(){coach(null)}};
  })();
  scenes.sky=sky;scenes.title={enter:function(){sky.attract(true)},frame:function(dt){sky.frame(dt)}};

  /* =====================================================================
     TUNE: the receiver plate. Sand random-walks with a step proportional to the vibration,
     so near a resonance it leaves the shaking parts and gathers on the still (nodal) lines.
     ===================================================================== */
  var MODES12=[[1,2],[1,3],[2,3],[1,4],[3,4],[2,5],[1,5],[3,5],[4,5],[2,7],[3,7],[5,6]].map(function(a,i){return {n:a[0],m:a[1],f:110*Math.pow(16,(i+.6)/12.4)}});
  var tune=(function(){
    var FMIN=110,FMAX=1760,slider=$("#freq"),N=PHONE?9000:15000,px=new Float32Array(N),py=new Float32Array(N),hue=new Float32Array(N),plate={x:0,y:0,s:100};
    var st={f:300,amp:0,settle:0,amps:[],t:0,arg:null,bench:false};
    for(var i=0;i<N;i++)hue[i]=Math.random()*360;
    function sliderF(){return FMIN*Math.pow(FMAX/FMIN,slider.value/1000)}
    function resize(){var land=landscape(),uiH=land?0:180,top=land?62:112,availW=land?W-340:W-24,availH=H-uiH-top-(land?12:10);plate.s=Math.max(140,Math.min(availW,availH,640));plate.x=land?(W-330-plate.s)/2+6:(W-plate.s)/2;plate.y=top+(availH-plate.s)/2}
    function reset(){for(var i=0;i<N;i++){px[i]=Math.random();py[i]=Math.random()}st.settle=0}
    function shape(md,x,y){var a=Math.PI*x,b=Math.PI*y;return Math.cos(md.n*a)*Math.cos(md.m*b)-Math.cos(md.m*a)*Math.cos(md.n*b)}
    function sigma(){return .3*(S.up.plate?1.5:1)}
    function target(){if(st.bench){var best=null,bd=1e9;MODES12.forEach(function(m){var d=Math.abs(12*Math.log2(st.f/m.f));if(d<bd){bd=d;best=m}});return {m:best,d:bd,f:best.f}}
      var s=st.arg.sig,f=s.f;if(s.kind==="sat"&&!S.up.doppler)f*=Math.pow(2,.8*Math.sin(st.t*.55)/12);return {m:{n:s.mode[0],m:s.mode[1]},d:12*Math.log2(st.f/f),f:f}}
    function enter(arg){resize();st.bench=!arg;st.arg=arg;st.t=0;st.amps=[];reset();audioInit();
      if(arg){var semis=(Math.random()<.5?-1:1)*(9+Math.random()*10),f0=arg.sig.f*Math.pow(2,semis/12);if(f0<FMIN*1.05||f0>FMAX*.95)f0=arg.sig.f*Math.pow(2,-semis/12);f0=Math.max(FMIN,Math.min(FMAX,f0));slider.value=Math.round(Math.log(f0/FMIN)/Math.log(FMAX/FMIN)*1000)}
      st.f=sliderF();$("#bBook").hidden=!!arg;$("#tBack").lastChild.textContent=arg?"Sky":"Back";$("#hint").textContent="";count();
      if(arg&&!S.coach.tune)coach("Slide the dial until the sand jumps into a pattern");if(!arg)coach(null)}
    function nudge(d){slider.value=Math.max(0,Math.min(1000,+slider.value+d));st.settle=Math.min(st.settle,.3)}
    $("#dn").onclick=function(){nudge(-3)};$("#up").onclick=function(){nudge(3)};
    slider.addEventListener("input",function(){audioInit();st.settle=Math.min(st.settle,.3)});
    $("#tBack").onclick=function(){go("sky")};
    function sprinkle(x,y){var u=(x-plate.x)/plate.s,v=(y-plate.y)/plate.s;if(u<0||u>1||v<0||v>1)return;var n=Math.floor(N*.05);for(var k=0;k<n;k++){var i=Math.floor(Math.random()*N),a=Math.random()*7,r=Math.sqrt(Math.random())*.12;px[i]=Math.min(1,Math.max(0,u+Math.cos(a)*r));py[i]=Math.min(1,Math.max(0,v+Math.sin(a)*r))}st.settle=Math.min(st.settle,.2)}
    var down=false;cv.addEventListener("pointerdown",function(e){if(scene!=="tune"&&scene!=="plate")return;audioInit();down=true;sprinkle(e.clientX,e.clientY)});
    cv.addEventListener("pointermove",function(e){if(down&&e.buttons&&(scene==="tune"||scene==="plate"))sprinkle(e.clientX,e.clientY)});addEventListener("pointerup",function(){down=false});
    function key(e){if(scene!=="tune"&&scene!=="plate")return false;if(document.activeElement===slider&&(e.key==="ArrowLeft"||e.key==="ArrowRight"))return false;var k=e.key;
      if(k==="ArrowRight"||k==="ArrowUp"){nudge(e.shiftKey?25:3);return true}if(k==="ArrowLeft"||k==="ArrowDown"){nudge(e.shiftKey?-25:-3);return true}
      if(k==="s"||k==="S"){sprinkle(plate.x+plate.s*Math.random(),plate.y+plate.s*Math.random());return true}if(k==="r"||k==="R"){reset();return true}if((k==="b"||k==="B")&&st.bench){$("#bBook").click();return true}return false}
    function count(){$("#cnt").textContent=Object.keys(S.plate).length+"/12"}
    function thumb(m,sz,c){c=c||document.createElement("canvas");c.width=c.height=sz;var g=c.getContext("2d"),d=g.createImageData(sz,sz),sd=SANDS[S.style.sand];
      for(var y=0;y<sz;y++)for(var x=0;x<sz;x++){var v=Math.abs(shape(m,x/sz,y/sz)),o=(y*sz+x)*4,s=v<.08?1:0;var pc=hex(sd.plate[1]),gc=sd.grain==="rainbow"?[255,220,255]:hex(sd.grain);for(var q=0;q<3;q++)d.data[o+q]=s?gc[q]:pc[q];d.data[o+3]=255}g.putImageData(d,0,0);return c}
    function hex(h){return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
    $("#bBook").onclick=function(){var p=$("#pages");p.innerHTML="";MODES12.forEach(function(m){var d=document.createElement("div");if(S.plate[m.n+"-"+m.m]){d.appendChild(thumb(m,120));var s=document.createElement("span");s.textContent=Math.round(m.f)+" Hz";d.appendChild(s)}else d.textContent="?";p.appendChild(d)});layer("#bookL")};
    function frame(dt){st.t+=dt;st.f+=(sliderF()-st.f)*Math.min(1,dt*12);var tg=target(),ad=Math.abs(tg.d),r=Math.exp(-ad*ad/(2*sigma()*sigma()));st.amp+=(r-st.amp)*Math.min(1,dt*6);var amp=st.amp,md=tg.m;
      $("#hz").textContent=Math.round(st.f)+" Hz";$("#res").textContent=amp>.6?"resonating!":ad<1.5?"very close":ad<4?"warm":ad<9?"cool":"cold";
      $("#hint").textContent=!st.bench&&S.up.hint&&ad<7&&amp<.6?(tg.d<0?"▲ higher":"▼ lower"):"";
      var step=(.002+.07*amp)*dt*60*(S.up.quick?1.4:1);
      for(var i=0;i<N;i++){var v=Math.abs(shape(md,px[i],py[i]))*amp+.015,s=step*v;px[i]+=(Math.random()-.5)*s;py[i]+=(Math.random()-.5)*s;if(px[i]<0)px[i]=-px[i];else if(px[i]>1)px[i]=2-px[i];if(py[i]<0)py[i]=-py[i];else if(py[i]>1)py[i]=2-py[i]}
      var need=2.3/(S.up.quick?1.4:1);
      if(SHELL.anyOpen()){}else if(amp>.6){st.settle+=dt;st.amps.push(amp)}else st.settle=Math.max(0,st.settle-dt*2);
      $("#tFill").style.width=Math.min(100,st.settle/need*100)+"%";
      if(st.bench){if(st.settle>3&&!S.plate[md.n+"-"+md.m]){S.plate[md.n+"-"+md.m]=Date.now();persist();chime();count();var c=Object.keys(S.plate).length;SHELL.toast(c===12?"All 12 plate patterns found!":"New plate pattern "+c+"/12");if(c===12)badge("plate12")}}
      else if(st.settle>=need){if(!S.coach.tune){S.coach.tune=1;coach(null)}var qt=st.amps.slice(-60).reduce(function(a,c){return a+c},0)/Math.min(60,st.amps.length);chime();go("dec",{blip:st.arg.blip,sig:st.arg.sig,qa:st.arg.qa,qt:qt});return}
      /* sound: your hum against the signal's own note; the beating slows as you close in */
      if(SHELL.started()&&!document.hidden){setF(A.hum,st.f);setF(A.hum2,st.f*2.01);setG(A.humG,.025+.07*amp);if(!st.bench){setF(A.tgt,tg.f);setG(A.tgtG,.035)}}
      draw(amp)}
    function md(){return target().m}
    var gc=document.createElement("canvas"),gkey="";
    function glow(m,x0,y0,s,pr){var k=m.n+"-"+m.m+S.style.sand;if(k!==gkey){gkey=k;var z=160;gc.width=gc.height=z;var g=gc.getContext("2d"),d=g.createImageData(z,z),sd=SANDS[S.style.sand],col=sd.grain==="rainbow"?[255,200,255]:sd.grain==="#23252b"?[40,40,60]:hex(sd.grain);for(var y=0;y<z;y++)for(var x=0;x<z;x++){var v=Math.abs(shape(m,x/z,y/z)),a=Math.max(0,1-v/.12),o=(y*z+x)*4;d.data[o]=col[0];d.data[o+1]=col[1];d.data[o+2]=col[2];d.data[o+3]=a*200}g.putImageData(d,0,0)}
      ctx.save();ctx.globalAlpha=pr*.85;ctx.imageSmoothingEnabled=true;ctx.drawImage(gc,x0,y0,s,s);ctx.restore()}
    function draw(amp){var sd=SANDS[S.style.sand];ctx.setTransform(dpr,0,0,dpr,0,0);var g0=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.7);g0.addColorStop(0,"#121a2c");g0.addColorStop(1,"#05070f");ctx.fillStyle=g0;ctx.fillRect(0,0,W,H);
      var x0=plate.x,y0=plate.y,s=plate.s,j=amp*1.6;
      ctx.save();ctx.shadowColor="rgba(0,0,0,.6)";ctx.shadowBlur=30;var g=ctx.createLinearGradient(x0,y0,x0+s,y0+s);g.addColorStop(0,sd.plate[0]);g.addColorStop(.5,sd.plate[1]);g.addColorStop(1,sd.plate[0]);ctx.fillStyle=g;ctx.fillRect(x0-5,y0-5,s+10,s+10);ctx.restore();
      ctx.strokeStyle="rgba(255,255,255,.14)";ctx.lineWidth=1;ctx.strokeRect(x0-5.5,y0-5.5,s+11,s+11);
      var r=Math.max(1.1,s/380);if(sd.glow){ctx.save();ctx.globalCompositeOperation="lighter"}
      if(sd.grain==="rainbow"){for(var i=0;i<N;i+=1){ctx.fillStyle="hsl("+((hue[i]+st.t*40)%360|0)+",90%,70%)";ctx.fillRect(x0+px[i]*s+(Math.random()-.5)*j,y0+py[i]*s+(Math.random()-.5)*j,r,r)}}
      else{ctx.fillStyle=sd.grain;for(i=0;i<N;i++)ctx.fillRect(x0+px[i]*s+(Math.random()-.5)*j,y0+py[i]*s+(Math.random()-.5)*j,r,r)}
      if(sd.glow)ctx.restore();
      var pr=Math.min(1,st.settle/(st.bench?3:2.3/(S.up.quick?1.4:1)));if(pr>.02)glow(md(),x0,y0,s,pr);
      ctx.fillStyle="#555";ctx.beginPath();ctx.arc(x0+s/2,y0+s/2,Math.max(4,s/60),0,7);ctx.fill();
      if(!st.bench&&y0>80){ctx.fillStyle="rgba(220,230,250,.6)";ctx.font="600 12px system-ui";ctx.textAlign="center";ctx.fillText("RECEIVER PLATE · "+(S.cat[st.arg.sig.id]?st.arg.sig.name.toUpperCase():"UNKNOWN SIGNAL"),x0+s/2,y0-14)}}
    return {enter:enter,frame:frame,resize:resize,key:key,thumb:thumb,shape:shape,exit:function(){coach(null)},st:st};
  })();
  scenes.tune=tune;scenes.plate={enter:function(){stats.plate++;tune.enter(null)},frame:function(dt){tune.frame(dt)},resize:tune.resize,key:tune.key};

  /* =====================================================================
     DECODE: synthesise the picture (one sine per row), add real noise from imperfect aim and tuning,
     and let the analyser draw what it hears.
     ===================================================================== */
  var C=128,R=64,F0=300,F1=4500,DUR=4,SR=24000;
  function rowF(r){return F0+(F1-F0)*Math.max(0,Math.min(R-1,r))/(R-1)}
  function synth(g){var a=SHELL.audio(),n=SR*DUR,b=a.createBuffer(1,n,SR),o=b.getChannelData(0),spc=n/C,fade=Math.round(SR*.01);
    for(var r=0;r<R;r++){var any=0;for(var c=0;c<C;c++)any+=g[r*C+c];if(any<.01)continue;
      var w=2*Math.PI*rowF(r)/SR,cw=Math.cos(w),sw=Math.sin(w),th=Math.random()*6.283,re=Math.cos(th),im=Math.sin(th);
      for(var i=0;i<n;i++){var u=i/spc-.5,c0=u<0?0:Math.floor(u),c1=c0+1>C-1?C-1:c0+1,t=u-c0;if(t<0)t=0;if(t>1)t=1;var amp=g[r*C+c0]*(1-t)+g[r*C+c1]*t;
        var nr=re*cw-im*sw;im=re*sw+im*cw;re=nr;if(amp>0)o[i]+=amp*im;if((i&4095)===0){var m=Math.hypot(re,im);re/=m;im/=m}}}
    var mx=0;for(i=0;i<n;i++){var v=o[i]<0?-o[i]:o[i];if(v>mx)mx=v}var k=mx?.85/mx:0;for(i=0;i<n;i++){var f=i<fade?i/fade:i>n-fade?(n-i)/fade:1;o[i]*=k*f}return b}
  function picGrid(sig){var c=document.createElement("canvas");c.width=C;c.height=R;var x=c.getContext("2d");x.fillStyle=x.strokeStyle="#fff";var rep=null;if(sig.id==="m4"&&S.reply)rep=decGrid(S.reply);sig.draw(x,rep);var d=x.getImageData(0,0,C,R).data,g=new Float32Array(C*R);
    for(var r=0;r<R;r++)for(var k=0;k<C;k++)g[(R-1-r)*C+k]=d[(r*C+k)*4+3]/255;return g}
  function corr(a,b){var n=a.length,sa=0,sb=0,i;for(i=0;i<n;i++){sa+=a[i];sb+=b[i]}var ma=sa/n,mb=sb/n,ab=0,aa=0,bb=0;for(i=0;i<n;i++){var x=a[i]-ma,y=b[i]-mb;ab+=x*y;aa+=x*x;bb+=y*y}return aa&&bb?Math.max(0,ab/Math.sqrt(aa*bb)):0}
  /* an analyser view drawing into a canvas column by column */
  function Analyser(panel){var cvs=document.createElement("canvas"),x=cvs.getContext("2d"),heard=document.createElement("canvas"),xh=heard.getContext("2d"),spec=new Float32Array(C*R),pw=0,ph=0,an=null,fd=null,t0=0,lastX=-1,src=null;
    panel.insertBefore(cvs,panel.firstChild);
    var me={spec:spec,heard:heard,playing:false,loop:false,onend:null,
      area:function(w,h){return {x:10,y:30,w:w-20,h:h-40}},
      resize:function(){var b=panel.getBoundingClientRect();pw=b.width;ph=b.height;cvs.width=Math.max(2,pw*dpr);cvs.height=Math.max(2,ph*dpr);var nh=document.createElement("canvas");nh.width=Math.max(2,Math.round(pw*dpr));nh.height=Math.max(2,Math.round(ph*dpr));if(heard.width>2)nh.getContext("2d").drawImage(heard,0,0,nh.width,nh.height);heard=nh;xh=heard.getContext("2d");me.heard=heard;me.draw()},
      clear:function(){spec.fill(0);xh.fillStyle="rgb("+cmap(0).join(",")+")";xh.fillRect(0,0,heard.width,heard.height)},
      play:function(buf){var a=SHELL.audio();me.stop(true);src=a.createBufferSource();src.buffer=buf;src.loop=me.loop;an=a.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=0;an.minDecibels=-72;an.maxDecibels=-22;fd=new Uint8Array(an.frequencyBinCount);
        src.connect(an);an.connect(SHELL.master);src.start();t0=a.currentTime;me.playing=true;lastX=-1;me.clear();src.onended=function(){if(me.playing&&!me.loop)me.finish()}},
      stop:function(silent){if(src){src.onended=null;try{src.stop()}catch(e){}src=null}if(!silent)me.finish();else me.playing=false},
      finish:function(){var was=me.playing;me.playing=false;me.draw();if(was&&me.onend)me.onend()},
      setLoop:function(l){me.loop=l;if(src)src.loop=l},
      u:function(){return ((SHELL.audio().currentTime-t0)%DUR)/DUR},
      listen:function(){if(!me.playing||!an)return;var a=SHELL.audio(),el=a.currentTime-t0,u=(el%DUR)/DUR;if(!me.loop&&el>DUR+.05)return;
        an.getByteFrequencyData(fd);var bw=a.sampleRate/an.fftSize,A2=me.area(heard.width/dpr,heard.height/dpr),xx=Math.round((A2.x+u*A2.w)*dpr);if(me.loop&&lastX>xx)spec.fill(0);
        var x0=lastX<0||lastX>xx?Math.round(A2.x*dpr):lastX+1,col=xh.createImageData(1,heard.height),hpx=heard.height,top=A2.y*dpr,hgt=A2.h*dpr;
        for(var y=0;y<hpx;y++){var fr=y<top||y>top+hgt?-1:F0-(F1-F0)/(R-1)*.5+(1-(y-top)/hgt)*(F1-F0)*R/(R-1),v=0;if(fr>0){var bi=fr/bw,b0=Math.floor(bi),tt=bi-b0;v=((fd[b0]||0)*(1-tt)+(fd[b0+1]||0)*tt)/255}
          var cc=cmap(v*1.12);col.data[y*4]=cc[0];col.data[y*4+1]=cc[1];col.data[y*4+2]=cc[2];col.data[y*4+3]=255}
        for(var q=Math.max(0,x0);q<=xx;q++)xh.putImageData(col,q,0);lastX=xx;
        var c2=Math.min(C-1,Math.floor(u*C));for(var r=0;r<R;r++){var bin=rowF(r)/bw,v2=(fd[Math.round(bin)]||0)/255;spec[r*C+c2]=Math.max(spec[r*C+c2],Math.max(0,(v2-.25)/.6))}},
      draw:function(hintText){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cvs.width,cvs.height);x.drawImage(heard,0,0);x.setTransform(dpr,0,0,dpr,0,0);var A2=me.area(pw,ph);
        x.strokeStyle="rgba(160,200,255,.06)";x.lineWidth=1;x.beginPath();for(var i=1;i<8;i++){var yy=A2.y+A2.h*i/8;x.moveTo(A2.x,yy);x.lineTo(A2.x+A2.w,yy);var xx=A2.x+A2.w*i/8;x.moveTo(xx,A2.y);x.lineTo(xx,A2.y+A2.h)}x.stroke();
        x.fillStyle="rgba(200,215,240,.45)";x.font="10px system-ui";x.fillText((F1/1000).toFixed(1)+"k",A2.x+3,A2.y+11);x.fillText(F0+"Hz",A2.x+3,A2.y+A2.h-4);x.fillText(DUR+"s",A2.x+A2.w-18,A2.y+A2.h-4);
        if(me.hint&&!me.playing){x.fillStyle="rgba(205,215,235,.55)";x.font="14px system-ui";x.textAlign="center";x.fillText(me.hint,pw/2,ph/2+4);x.textAlign="left"}
        if(me.playing){var xx2=A2.x+me.u()*A2.w;x.fillStyle="rgba(255,255,255,.85)";x.fillRect(xx2-1,A2.y,2,A2.h)}},
      thumb:function(c){var A2=me.area(heard.width/dpr,heard.height/dpr),g=c.getContext("2d");g.drawImage(heard,A2.x*dpr,A2.y*dpr,A2.w*dpr,A2.h*dpr,0,0,c.width,c.height)}};
    return me}
  var dec=(function(){
    var an=Analyser($("#pDec")),st={arg:null,g0:null,clar:0,buf:null,done:false};
    function enter(arg){st.arg=arg;st.done=false;$("#dDone").disabled=true;$("#dClar").textContent="";var s=arg.sig;$("#dTitle").textContent=S.cat[s.id]?"Decoding: "+s.name:"Decoding: unknown signal";
      an.resize();an.hint="";an.clear();an.draw();
      st.g0=picGrid(s);
      /* how good was the catch? aim quality 0.66..1, plate resonance 0.6..1 */
      var qa=Math.max(0,Math.min(1,(arg.qa-.66)/.3)),qt=Math.max(0,Math.min(1,(arg.qt-.6)/.38)),q=.55*qa+.45*qt,noise=((1-q)*.6+.1)*(S.up.lna2?.55:S.up.lna1?.75:1);st.q=q;st.noise=noise;
      var g=new Float32Array(C*R);for(var i=0;i<g.length;i++){var v=st.g0[i]*(.7+.3*q);if(Math.random()<noise*.28)v+=Math.random()*noise*1.3;g[i]=Math.min(1,v)}
      var nr=Math.round(noise*8);for(var k=0;k<nr;k++){var rr=Math.floor(Math.random()*R),c0=Math.floor(Math.random()*C),len=10+Math.random()*40;for(var c=c0;c<Math.min(C,c0+len);c++)g[rr*C+c]=Math.max(g[rr*C+c],noise*.6)}
      st.buf=synth(g);setTimeout(function(){if(scene==="dec")an.play(st.buf)},450)}
    an.onend=function(){if(scene!=="dec")return;var m=corr(st.g0,an.spec);st.clar=Math.max(st.clar&&st.done?st.clar:0,m);$("#dClar").textContent="Clarity "+Math.round(m*100)+"%";if(!st.done){st.done=true;st.clar=m;$("#dDone").disabled=false;setTimeout(function(){if(scene==="dec"&&!$("#resultL").classList.contains("show"))result()},900)}};
    $("#dPlay").onclick=function(){if(st.buf)an.play(st.buf)};
    $("#dDone").onclick=function(){result()};
    function frame(){if(an.playing){an.listen();an.draw()}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#04060d";ctx.fillRect(0,0,W,H)}
    function stars(n){var s="";for(var i=0;i<3;i++)s+=i<n?"★":"<i>★</i>";return s}
    function result(){if($("#resultL").classList.contains("show"))return;var s=st.arg.sig,c=Math.round(st.clar*100),n=c>=74?3:c>=52?2:1,prev=S.cat[s.id],first=!prev;
      var cd=cond(),cm=(cd==="aurora"&&s.cat==="nature")||(cd==="moon"&&s.cat==="human")?1.5:(cd==="meteors"&&s.id==="meteor")?2:1;S.streak=n===3?(S.streak||0)+1:0;var wm=S.tonight.want===s.id?3:1;cm*=wm;var sm=1+.1*Math.min(5,Math.max(0,S.streak-1)),gain=Math.round((s.base*n*cm*sm+(first?20:0))*bonus());S.data+=gain;S.earned+=gain;stats.signals++;stats.clar.push(c);if(n===3)stats.stars3++;
      if(!prev)prev=S.cat[s.id]={n:0,best:0,stars:0,first:S.night};prev.n++;var better=c>prev.best;prev.best=Math.max(prev.best,c);prev.stars=Math.max(prev.stars,n);
      var tc=$("#rImg");an.thumb(tc);if(better)try{prev.img=tc.toDataURL("image/jpeg",.72)}catch(e){}
      st.arg.blip.solved=true;S.tonight.got.push({id:s.id,stars:n,gain:gain});
      var chainNext=false;if(s.cat==="mystery"&&s.chain===S.chain){S.chain++;S.chainNight=S.night+1;if(s.reply)S.needReply=true;chainNext=true}
      persist();hud(true);coin();
      $("#rKick").textContent=first?"NEW SIGNAL":"SIGNAL LOGGED";$("#rName").textContent=s.name;var cc=$("#rCat");cc.textContent={nature:"Nature",human:"Human-made",mystery:"Mystery"}[s.cat]+(s.rare?" · rare":"");cc.className="chip "+s.cat;
      $("#rStars").innerHTML=stars(n);$("#rLine").textContent="Clarity "+c+"% · +"+gain+" data"+(first?" · first catch":"")+(wm>1?" · wanted x3":"")+(cm/wm>1?" · "+CONDS[cd].name+" x"+(cm/wm):"")+(sm>1?" · streak x"+sm.toFixed(1):"");
      badge("first");if(n===3)badge("perfect");if(S.streak>=3)badge("streak3");if(s.rare)badge("rare");if(cd==="aurora")badge("aurora");if(st.arg.blip.noisy)badge("noise");var lg=SIG.filter(function(q){return S.cat[q.id]}).length;if(lg>=10)badge("log10");if(lg>=SIG.length)badge("logall");if(s.id==="m6")badge("ending");$("#rBlurb").textContent=s.blurb;
      $("#rReply").hidden=!(s.reply&&S.needReply);$("#rGo").textContent=s.id==="m6"?"Continue":"Back to the sky";
      $("#rGo").onclick=function(){layer("#resultL",false);if(s.id==="m6"&&!S.ended){S.ended=true;persist();story("THE END… FOR NOW","They're not alone any more","You answered a voice from the dark, and it answered back. The station's still yours: the sky keeps talking every night, rare signals keep turning up, and the log isn't full yet. Thank you for listening.",afterResult)}else if(s.reply&&S.needReply){story("A QUESTION","They want an answer","Open the Bench, pick the Transmitter, and paint a reply. Anything you like: your name, a face, a drawing. Then press Transmit and listen again tomorrow night.",afterResult)}else afterResult()};
      $("#rReply").onclick=function(){layer("#resultL",false);go("tx","reply")};
      layer("#resultL");setTimeout(function(){$("#rGo").focus()},60)}
    function afterResult(){if(S.tonight.blips.every(function(b){return b.solved}))nightEnd();else go("sky")}
    return {enter:enter,frame:frame,resize:function(){if(scene==="dec")an.resize()},exit:function(){an.stop(true)},an:an,st:st,result:result};
  })();
  scenes.dec=dec;
  /* ---------- end of night ---------- */
  function nightEnd(skip){go("sky");var T=S.tonight,tot=0,list=$("#nList");list.innerHTML="";T.got.forEach(function(gt){tot+=gt.gain;var d=document.createElement("div"),a=document.createElement("b"),b=document.createElement("span");a.textContent=BY[gt.id].name;b.textContent="★★★".slice(0,gt.stars)+"  +"+gt.gain;d.appendChild(a);d.appendChild(b);list.appendChild(d)});
    if(!T.got.length){var d=document.createElement("div");d.textContent="A quiet night.";list.appendChild(d)}
    $("#nTitle").textContent="Night "+S.night+(skip?" over":" complete");$("#nLine").textContent="You earned "+tot+" data. Spend it at the Station.";
    S.night++;S.tonight=null;stats.nights++;if(S.night>=3)badge("n3");if(S.night>=10)badge("n10");if(skip)stats.skips++;persist();$("#nGo").textContent="Start night "+S.night;layer("#nightL");setTimeout(function(){$("#nGo").focus()},60)}
  $("#nGo").onclick=function(){layer("#nightL",false);go("sky");var M=S.chain<MYST.length&&!S.needReply&&S.night>=S.chainNight;if(M&&S.chain>0)SHELL.toast("Something's out there again tonight…")};
  $("#nStation").onclick=function(){layer("#nightL",false);go("sky");openStation()};
  $("#bNext").onclick=function(){nightEnd(true)};

  /* ---------- catalogue ---------- */
  var catTab="nature";
  function openCat(){var got=SIG.filter(function(s){return S.cat[s.id]}).length;$("#catSum").textContent=got+" of "+SIG.length+" signals logged";renderCat();layer("#catL")}
  function renderCat(){document.querySelectorAll("[data-tab]").forEach(function(b){b.classList.toggle("on",b.dataset.tab===catTab)});var g=$("#catGrid");g.innerHTML="";
    if(catTab==="badges"){var got=Object.keys(S.badges||{}).length;var hd=document.createElement("p");hd.className="tag";hd.style.gridColumn="1/-1";hd.textContent=got+" of "+BADGES.length+" badges · +"+(got*3)+"% data on every catch";g.appendChild(hd);
      BADGES.forEach(function(b){var on=S.badges&&S.badges[b.id],d=document.createElement("div");d.className="badge"+(on?" on":"");var i=document.createElement("i");i.textContent=on?"★":"?";var t=document.createElement("b");t.textContent=on||b.id!=="cat"?b.name:"???";var s2=document.createElement("small");s2.textContent=b.desc;d.appendChild(i);d.appendChild(t);d.appendChild(s2);g.appendChild(d)});return}
    SIG.filter(function(s){return s.cat===catTab}).forEach(function(s){var e=S.cat[s.id],b=document.createElement("button"),c=document.createElement("canvas");c.width=128;c.height=64;var x=c.getContext("2d");
      if(e&&e.img){var im=new Image();im.onload=function(){x.drawImage(im,0,0,128,64)};im.src=e.img}else{x.fillStyle="#0a0f1c";x.fillRect(0,0,128,64);x.fillStyle="#2c3550";x.font="900 30px system-ui";x.textAlign="center";x.fillText("?",64,43)}
      b.appendChild(c);var nm=document.createElement("span");nm.textContent=e?s.name:(s.cat==="mystery"?"???":"Unknown");b.appendChild(nm);var sm=document.createElement("small");sm.textContent=e?"★★★".slice(0,e.stars):"";b.appendChild(sm);if(!e)b.className="unk";
      b.setAttribute("aria-label",e?s.name:"Not logged yet");b.onclick=function(){if(e)openEntry(s);else SHELL.toast(s.cat==="mystery"?"Keep listening…":"Not caught yet")};g.appendChild(b)})}
  document.querySelectorAll("[data-tab]").forEach(function(b){b.onclick=function(){catTab=b.dataset.tab;renderCat()}});
  function openEntry(s){var e=S.cat[s.id];$("#eName").textContent=s.name;var cc=$("#eCat");cc.textContent={nature:"Nature",human:"Human-made",mystery:"Mystery"}[s.cat]+(s.rare?" · rare":"");cc.className="chip "+s.cat;
    var c=$("#eImg"),x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,256,128);if(e.img){var im=new Image();im.onload=function(){x.drawImage(im,0,0,256,128)};im.src=e.img}
    tune.thumb({n:s.mode[0],m:s.mode[1]},96,$("#ePlate"));$("#eFacts").innerHTML="";[["Best clarity",e.best+"%"],["Stars","★★★".slice(0,e.stars)],["Caught",e.n+(e.n===1?" time":" times")],["First heard","night "+e.first],["Plate note",Math.round(s.f)+" Hz"]].forEach(function(r){var d=document.createElement("div");d.textContent=r[0]+": ";var b=document.createElement("b");b.textContent=r[1];d.appendChild(b);$("#eFacts").appendChild(d)});
    $("#eBlurb").textContent=s.blurb;layer("#entryL")}
  $("#bCat").onclick=function(){click();openCat()};
  /* ---------- station: upgrade tree + styles ---------- */
  var stTab="up";
  function openStation(){renderStation();layer("#stationL")}
  function renderStation(){$("#stData").textContent=Math.floor(S.data)+" data";document.querySelectorAll("[data-stab]").forEach(function(b){b.classList.toggle("on",b.dataset.stab===stTab)});var body=$("#stBody");body.innerHTML="";
    if(stTab==="up"){["Array","Receiver","Decoder"].forEach(function(br){var w=document.createElement("div");w.className="branch";var h=document.createElement("h3");h.textContent={Array:"Array · aim",Receiver:"Receiver · tune",Decoder:"Decoder · clarity"}[br];w.appendChild(h);var row=document.createElement("div");row.className="nodes";
      UPS.filter(function(u){return u.br===br}).forEach(function(u){var b=document.createElement("button"),own=S.up[u.id],locked=u.req&&!S.up[u.req],poor=S.data<u.cost;b.className="node"+(own?" own":locked?" lock":poor?" poor":"");
        var t=document.createElement("b");t.textContent=u.name;var d=document.createElement("small");d.textContent=u.desc;var c=document.createElement("span");c.className="cost";c.textContent=own?"Installed":locked?"Needs "+UPS.filter(function(o){return o.id===u.req})[0].name:u.cost+" data";b.appendChild(t);b.appendChild(d);b.appendChild(c);
        b.onclick=function(){if(own)return;if(locked){SHELL.toast("Install "+UPS.filter(function(o){return o.id===u.req})[0].name+" first");return}if(poor){SHELL.toast("Need "+(u.cost-Math.floor(S.data))+" more data");return}S.data-=u.cost;S.up[u.id]=1;stats.buys++;persist();if(UPS.every(function(o){return S.up[o.id]}))badge("allup");hud(true);chime();SHELL.toast(u.name+" installed");$("#spreadRow").hidden=!S.up.spread;renderStation()};
        row.appendChild(b)});w.appendChild(row);body.appendChild(w)})}
    else{[["Plate sand",SANDS,"sand"],["Decoder colours",PALS,"pal"]].forEach(function(grp){var h=document.createElement("h3");h.className="branch";h.style.cssText="margin:4px 0 6px;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#57e3d2;text-align:left";h.textContent=grp[0];body.appendChild(h);var wrap=document.createElement("div");wrap.className="swatches";
      Object.keys(grp[1]).forEach(function(k){var it=grp[1][k],b=document.createElement("button"),own=S.own[k],on=S.style[grp[2]]===k;b.className="sw"+(on?" on":"");var c=document.createElement("canvas");c.width=120;c.height=44;var x=c.getContext("2d");
        if(grp[2]==="sand"){var gr=x.createLinearGradient(0,0,120,44);gr.addColorStop(0,it.plate[0]);gr.addColorStop(1,it.plate[1]);x.fillStyle=gr;x.fillRect(0,0,120,44);for(var i=0;i<260;i++){var a=Math.random()*120,yy=22+Math.sin(a/12)*10+(Math.random()-.5)*4;x.fillStyle=it.grain==="rainbow"?"hsl("+(Math.random()*360|0)+",90%,70%)":it.grain;x.fillRect(a,yy,1.6,1.6)}}
        else{for(var i2=0;i2<120;i2++){var v=i2/119,M=it.c,p=v*(M.length-1),j=Math.min(M.length-2,Math.floor(p)),t=p-j,a2=M[j],b2=M[j+1];x.fillStyle="rgb("+[0,1,2].map(function(q){return Math.round(a2[q]+(b2[q]-a2[q])*t)}).join(",")+")";x.fillRect(i2,0,1,44)}}
        b.appendChild(c);var nm=document.createElement("span");nm.textContent=it.name;b.appendChild(nm);var sm=document.createElement("small");sm.textContent=on?"In use":own?"Owned":it.cost+" data";b.appendChild(sm);
        b.onclick=function(){if(!own){if(S.data<it.cost){SHELL.toast("Need "+(it.cost-Math.floor(S.data))+" more data");return}S.data-=it.cost;S.own[k]=1;stats.styles++;coin();hud(true)}S.style[grp[2]]=k;persist();click();renderStation()};wrap.appendChild(b)});body.appendChild(wrap)})}}
  document.querySelectorAll("[data-stab]").forEach(function(b){b.onclick=function(){stTab=b.dataset.stab;renderStation()}});
  $("#bStation").onclick=function(){click();openStation()};
  /* ---------- bench ---------- */
  $("#bBench").onclick=function(){click();layer("#benchL")};
  $("#bTx").onclick=function(){layer("#benchL",false);go("tx",S.needReply?"reply":"free")};
  $("#bRip").onclick=function(){layer("#benchL",false);go("rip")};
  $("#bPlate").onclick=function(){layer("#benchL",false);go("plate")};

  /* =====================================================================
     TRANSMITTER: paint a sound (the original Spectrogram toy). Also how you reply to the mystery.
     ===================================================================== */
  function encGrid(g){var out=[],bit=0,run=0;for(var i=0;i<C*R;i++){var b=g[i]>.3?1:0;if(b===bit){run++;if(run===255){out.push(255,0);run=0}}else{out.push(run);bit=b;run=1}}out.push(run);var s="";out.forEach(function(v){s+=String.fromCharCode(v)});return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
  function decGrid(t){try{var s=atob(t.replace(/-/g,"+").replace(/_/g,"/")),i=0,bit=0,k,out=new Float32Array(C*R);for(k=0;k<s.length;k++){var n=s.charCodeAt(k);for(var j=0;j<n&&i<C*R;j++)out[i++]=bit?1:0;bit^=1}return i===C*R?out:null}catch(e){return null}}
  var tx=(function(){
    var g=new Float32Array(C*R),hist=[],dirty=true,buf=null,tool="brush",bsize=1,sizes=[["S",.7],["M",1.3],["L",2.4]],mode="free";
    var pv=$("#pPaint"),cP=document.createElement("canvas"),xP=cP.getContext("2d");pv.insertBefore(cP,pv.firstChild);var an=Analyser($("#pHear"));
    var PW=0,PH=0,cur={c:C/2,r:R/2,show:false},painting=false,last=null,prevOn=true,loop=false,secret=false;
    try{prevOn=localStorage.getItem("listening-post:prev")!=="0";loop=localStorage.getItem("listening-post:loop")==="1"}catch(e){}
    an.setLoop(loop);an.hint="Press Play. The analyser draws only what it hears.";
    function resize(){var a=pv.getBoundingClientRect();PW=a.width;PH=a.height;cP.width=Math.max(2,PW*dpr);cP.height=Math.max(2,PH*dpr);an.resize();draw()}
    function area(w,h){return {x:10,y:30,w:w-20,h:h-40}}
    function snap(){hist.push(g.slice());if(hist.length>40)hist.shift()}
    function dab(c,r,erase){var s=sizes[bsize][1]*(erase?1.6:1),rad=Math.ceil(s+1);for(var dc=-rad;dc<=rad;dc++)for(var dr=-rad;dr<=rad;dr++){var cc=Math.round(c)+dc,rr=Math.round(r)+dr;if(cc<0||cc>=C||rr<0||rr>=R)continue;var d=Math.hypot(cc-c,rr-r),w=Math.max(0,1-d/(s+.6));if(!w)continue;var k=rr*C+cc;g[k]=erase?Math.max(0,g[k]-w):Math.min(1,g[k]+w*.7)}dirty=true}
    function stroke(c,r,erase){if(last){var n=Math.ceil(Math.hypot(c-last.c,r-last.r)*2)||1;for(var i=1;i<=n;i++)dab(last.c+(c-last.c)*i/n,last.r+(r-last.r)*i/n,erase)}else dab(c,r,erase);last={c:c,r:r};tone(r);draw()}
    function cell(e){var a=pv.getBoundingClientRect(),A2=area(a.width,a.height);return {c:(e.clientX-a.left-A2.x)/A2.w*C-.5,r:(1-(e.clientY-a.top-A2.y)/A2.h)*R-.5}}
    pv.addEventListener("pointerdown",function(e){if(secret)return;audioInit();pv.setPointerCapture(e.pointerId);painting=true;last=null;snap();cur.show=false;var p=cell(e);stroke(p.c,p.r,tool==="erase")});
    pv.addEventListener("pointermove",function(e){if(!painting)return;var p=cell(e);stroke(p.c,p.r,tool==="erase")});
    function endPaint(){if(painting){painting=false;last=null;tone(-1)}}pv.addEventListener("pointerup",endPaint);pv.addEventListener("pointercancel",endPaint);
    function tone(r){if(!A.ok)return;if(r<0||!prevOn||tool==="erase"){setG(A.sigG,0,.04);return}setF(A.sig,rowF(r),.015);setG(A.sigG,.05,.02)}
    function play(){audioInit();if(an.playing){an.stop();return}if(dirty||!buf){buf=synth(g);dirty=false}an.play(buf);$("#clarity").textContent="";setPlay(true)}
    an.onend=function(){setPlay(false);if(scene!=="tx")return;var sa=0;for(var i=0;i<g.length;i++)sa+=g[i];if(sa<.5){$("#clarity").textContent="";return}var m=corr(g,an.spec);$("#clarity").textContent="Clarity "+Math.round(m*100)+"%";
      if(secret){secret=false;$("#secret").hidden=true;SHELL.toast("Secret revealed");draw()}else if(m>.8)SHELL.toast("Crystal clear")};
    function setPlay(on){$("#tPlay").classList.toggle("playing",on);$("#playLbl").textContent=on?"Stop":"Play";$("#playIco").innerHTML=on?'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>':'<path d="M7 4l13 8-13 8z" fill="currentColor"/>'}
    var pimg=document.createElement("canvas");pimg.width=C;pimg.height=R;var pctx=pimg.getContext("2d"),pdata=pctx.createImageData(C,R);
    function draw(){xP.setTransform(dpr,0,0,dpr,0,0);xP.clearRect(0,0,PW,PH);var A2=area(PW,PH);xP.strokeStyle="rgba(255,196,107,.07)";xP.lineWidth=1;xP.beginPath();for(var i=1;i<8;i++){var yy=A2.y+A2.h*i/8;xP.moveTo(A2.x,yy);xP.lineTo(A2.x+A2.w,yy);var xx=A2.x+A2.w*i/8;xP.moveTo(xx,A2.y);xP.lineTo(xx,A2.y+A2.h)}xP.stroke();
      if(!secret){for(var r=0;r<R;r++)for(var c=0;c<C;c++){var v=g[r*C+c],k=((R-1-r)*C+c)*4;pdata.data[k]=255;pdata.data[k+1]=140+100*v;pdata.data[k+2]=60+110*v*v;pdata.data[k+3]=Math.min(255,v*290)}
        pctx.putImageData(pdata,0,0);xP.imageSmoothingEnabled=true;xP.save();xP.shadowColor="rgba(255,170,60,.8)";xP.shadowBlur=14;xP.drawImage(pimg,A2.x,A2.y,A2.w,A2.h);xP.restore()}
      if(cur.show&&!secret){var cx=A2.x+(cur.c+.5)/C*A2.w,cy=A2.y+(1-(cur.r+.5)/R)*A2.h,rr2=(sizes[bsize][1]+.6)/C*A2.w;xP.strokeStyle="#fff";xP.lineWidth=1.5;xP.beginPath();xP.arc(cx,cy,Math.max(5,rr2),0,7);xP.moveTo(cx-12,cy);xP.lineTo(cx-6,cy);xP.moveTo(cx+6,cy);xP.lineTo(cx+12,cy);xP.stroke()}
      if(an.playing){var u=an.u();xP.fillStyle="rgba(255,255,255,.85)";xP.fillRect(A2.x+u*A2.w-1,A2.y,2,A2.h)}an.draw()}
    function frame(){if(an.playing){an.listen();draw()}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#04060d";ctx.fillRect(0,0,W,H)}
    function blit(fn,clear){snap();var o=document.createElement("canvas");o.width=C;o.height=R;var x=o.getContext("2d");x.fillStyle="#fff";x.strokeStyle="#fff";fn(x);var d=x.getImageData(0,0,C,R).data;
      for(var r=0;r<R;r++)for(var c=0;c<C;c++){var v=d[(r*C+c)*4+3]/255,k=(R-1-r)*C+c;g[k]=clear?v:Math.max(g[k],v)}dirty=true;draw()}
    function textStamp(s){s=(s||"").trim().slice(0,12);if(!s)return;blit(function(x){var fs=44;x.font="900 "+fs+"px system-ui,sans-serif";while(x.measureText(s).width>C-8&&fs>14){fs-=2;x.font="900 "+fs+"px system-ui,sans-serif"}x.textAlign="center";x.textBaseline="middle";x.fillText(s,C/2,R/2+2)})}
    var STAMPS={Heart:function(x){x.beginPath();x.moveTo(64,54);x.bezierCurveTo(20,30,34,4,64,20);x.bezierCurveTo(94,4,108,30,64,54);x.fill()},
      Star:function(x){x.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?11:27;x.lineTo(64+Math.cos(a)*rr*1.5,34+Math.sin(a)*rr)}x.fill()},
      Smile:function(x){x.lineWidth=4;x.beginPath();x.arc(64,32,26,0,7);x.stroke();x.beginPath();x.arc(64,34,15,.2,Math.PI-.2);x.stroke();x.fillRect(53,20,5,7);x.fillRect(70,20,5,7)},
      Wave:function(x){x.lineWidth=4;for(var k=0;k<3;k++){x.beginPath();for(var i=0;i<=128;i+=2)x.lineTo(i,16+k*16+Math.sin(i/9+k)*6);x.stroke()}},
      Rings:function(x){x.lineWidth=3;for(var k=1;k<5;k++){x.beginPath();x.ellipse(64,32,k*13,k*7,0,0,7);x.stroke()}},
      Person:function(x){x.lineWidth=3;x.lineCap="round";x.beginPath();x.arc(64,16,6,0,7);x.stroke();x.beginPath();x.moveTo(64,22);x.lineTo(64,42);x.lineTo(56,58);x.moveTo(64,42);x.lineTo(72,58);x.moveTo(64,28);x.lineTo(54,36);x.moveTo(64,28);x.lineTo(74,14);x.stroke()}};
    var sw=$("#stamps");Object.keys(STAMPS).forEach(function(n){var b=document.createElement("button"),c=document.createElement("canvas");c.width=C;c.height=R;var x=c.getContext("2d");x.fillStyle=x.strokeStyle="#ffc46b";STAMPS[n](x);b.appendChild(c);b.appendChild(document.createTextNode(n));b.setAttribute("aria-label","Stamp "+n);
      b.onclick=function(){blit(STAMPS[n]);layer("#stampL",false)};sw.appendChild(b)});
    $("#txtGo").onclick=function(){textStamp($("#txt").value);layer("#stampL",false)};
    $("#txt").addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){$("#txtGo").click();e.preventDefault()}if(e.key==="Escape")layer("#stampL",false)});
    function link(){var u=location.href.split("#")[0]+"#s="+encGrid(g);badge("secret");if(navigator.share&&PHONE){navigator.share({title:"A secret sound",text:"I hid something in this sound. Press Play and watch.",url:u}).catch(function(){})}
      else if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){SHELL.toast("Secret link copied")},function(){prompt("Copy this link",u)});else prompt("Copy this link",u)}
    function wav(){if(dirty||!buf){buf=synth(g);dirty=false}var d=buf.getChannelData(0),n=d.length,ab=new ArrayBuffer(44+n*2),v=new DataView(ab),p=0;function s4(s){for(var i=0;i<4;i++)v.setUint8(p++,s.charCodeAt(i))}function u32(x){v.setUint32(p,x,true);p+=4}function u16(x){v.setUint16(p,x,true);p+=2}
      s4("RIFF");u32(36+n*2);s4("WAVE");s4("fmt ");u32(16);u16(1);u16(1);u32(SR);u32(SR*2);u16(2);u16(16);s4("data");u32(n*2);for(var i=0;i<n;i++){v.setInt16(p,Math.max(-1,Math.min(1,d[i]))*32767,true);p+=2}save(new Blob([ab],{type:"audio/wav"}),"secret-sound.wav")}
    function png(){var o=document.createElement("canvas"),w=1200,h=760;o.width=w;o.height=h;var x=o.getContext("2d");x.fillStyle="#070a14";x.fillRect(0,0,w,h);x.fillStyle="#ffc46b";x.font="800 30px system-ui";x.fillText("Listening Post",30,48);x.fillStyle="#a9b8cf";x.font="16px system-ui";x.fillText("Top: what I painted. Bottom: what a spectrum analyser heard.",260,46);
      x.drawImage(cP,30,70,w-60,330);x.drawImage(an.heard,30,410,w-60,330);o.toBlob(function(b){save(b,"listening-post.png")},"image/png");if(window.cgKit&&cgKit.moment)cgKit.moment("save")}
    function save(blob,name){var f;try{f=new File([blob],name,{type:blob.type})}catch(e){}if(f&&navigator.canShare&&navigator.canShare({files:[f]})&&PHONE){navigator.share({files:[f]}).catch(function(){})}else{var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000)}}
    function setTool(t){tool=t;$("#tBrush").classList.toggle("on",t==="brush");$("#tErase").classList.toggle("on",t==="erase")}
    $("#tBrush").onclick=function(){if(tool==="brush")bsize=(bsize+1)%3;setTool("brush");$("#bSize").textContent="Brush "+sizes[bsize][0]};
    $("#tErase").onclick=function(){setTool("erase")};
    $("#tStamp").onclick=function(){layer("#stampL");setTimeout(function(){$("#txt").focus()},50)};
    $("#tUndo").onclick=undo;function undo(){if(hist.length){g.set(hist.pop());dirty=true;draw()}}
    $("#tClear").onclick=function(){snap();g.fill(0);dirty=true;secret=false;$("#secret").hidden=true;draw()};
    $("#tShare").onclick=function(){if(mode==="reply"){transmit();return}layer("#shareL");$("#sLink").focus()};
    $("#tPlay").onclick=play;$("#tExit").onclick=function(){go("sky")};
    $("#sLink").onclick=link;$("#sWav").onclick=wav;$("#sPng").onclick=png;
    function transmit(){var sa=0;for(var i=0;i<g.length;i++)sa+=g[i];if(sa<25){SHELL.toast("Paint a bit more first");return}S.reply=encGrid(g);S.needReply=false;S.chainNight=S.night+1;stats.replies++;persist();badge("reply");
      audioInit();if(dirty||!buf){buf=synth(g);dirty=false}an.play(buf);setPlay(true);[523,659,784,1047].forEach(function(f,i){blip(f,.6,.06,"triangle",i*.12)});
      setTimeout(function(){story("SENT","Your reply is on its way","It'll take them a while to hear it. Keep listening: try again tomorrow night.",function(){go("sky")})},DUR*1000+300)}
    function enter(m){mode=m||"free";if(mode==="free")stats.tx++;document.body.classList.toggle("reply",mode==="reply");$("#txMsg").hidden=mode!=="reply";$("#txMsg").textContent="They're listening. Paint your reply, press Play to check it, then Transmit.";
      $("#shareLbl").textContent=mode==="reply"?"Transmit":"Share";if(mode==="reply"&&!hist.length){g.fill(0);textStamp("hi");hist=[]}requestAnimationFrame(resize)}
    function key(e){if(scene!=="tx"||e.target.tagName==="INPUT")return false;var k=e.key,mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[k];
      if(mv){var s=e.shiftKey?4:1;cur.c=Math.max(0,Math.min(C-1,cur.c+mv[0]*s));cur.r=Math.max(0,Math.min(R-1,cur.r+mv[1]*s));cur.show=true;if(held[" "]||held.x)stroke(cur.c,cur.r,!!held.x);else draw();return true}
      if((k===" "||k==="x"||k==="X")&&!e.repeat){if(secret)return true;held[k===" "?" ":"x"]=1;snap();last=null;cur.show=true;stroke(cur.c,cur.r,k!==" ");return true}
      if(k===" ")return true;if(k==="Enter"&&document.activeElement.tagName!=="BUTTON"){play();return true}if(k==="z"||k==="Z"){undo();return true}if(k==="t"||k==="T"){$("#tStamp").click();return true}if(k==="e"||k==="E"){setTool("erase");return true}return false}
    var held={};addEventListener("keyup",function(e){if(e.key===" ")held[" "]=0;if(e.key==="x"||e.key==="X")held.x=0;if(!held[" "]&&!held.x){last=null;tone(-1)}});
    var m=location.hash.match(/s=([A-Za-z0-9_-]+)/),sg=m&&decGrid(m[1]);if(sg){g.set(sg);secret=true;$("#secret").hidden=false}else textStamp("hello");hist=[];
    function sbtn(id,on){var b=$(id);b.textContent=on?"On":"Off";b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
    $("#prevBtn").onclick=function(){prevOn=!prevOn;sbtn("#prevBtn",prevOn);try{localStorage.setItem("listening-post:prev",prevOn?"1":"0")}catch(e){}};
    $("#loopBtn").onclick=function(){loop=!loop;sbtn("#loopBtn",loop);an.setLoop(loop);try{localStorage.setItem("listening-post:loop",loop?"1":"0")}catch(e){}};
    sbtn("#prevBtn",prevOn);sbtn("#loopBtn",loop);
    return {enter:enter,frame:frame,resize:function(){if(scene==="tx")resize()},key:key,exit:function(){an.stop(true);setPlay(false);document.body.classList.remove("reply");setG(A.sigG,0)},secret:function(){return !!sg},g:g,an:an};
  })();
  scenes.tx=tx;

  /* =====================================================================
     RIPPLE TANK (bench): the original Interference toy.
     ===================================================================== */
  var rip=(function(){
    var off=document.createElement("canvas"),oc=off.getContext("2d"),img=null,GW=0,GH=0,CS=4,src=[],t=0,view=0,wl=1,preset=-1,beam=null,ptr={};
    var WLS=[[.55,"S"],[1,"M"],[1.7,"L"]],VIEWS=["ripples","heat","quiet lines"],MAX=12;
    function resize(){CS=W*H>900000?5:4;GW=Math.ceil(W/CS);GH=Math.ceil(H/CS);off.width=GW;off.height=GH;img=oc.createImageData(GW,GH)}
    function lambda(){return Math.max(26,Math.min(W,H)/11)*WLS[wl][0]}
    function plink(x){blip(330+660*(1-x/W)*(1.3-WLS[wl][0]*.4),.9,.15)}
    function add(x,y,ph,q){if(src.length>=MAX){SHELL.toast("12 sources max");return null}var s={x:x,y:y,ph:ph||0,born:t};src.push(s);if(!q)plink(x);return s}
    function setPreset(i){src=[];beam=null;var cx=W/2,cy=H/2,L=lambda(),m=Math.min(W,H);preset=i;SHELL.toast(["Two slits","Ring","Beam: move to steer","Random"][i]);
      if(i===0){add(cx-L*1.5,cy*.35,0,1);add(cx+L*1.5,cy*.35,0,1)}else if(i===1){for(var k=0;k<6;k++){var a=k/6*Math.PI*2;add(cx+Math.cos(a)*m*.18,cy+Math.sin(a)*m*.18,0,1)}}
      else if(i===2){beam=1;for(k=0;k<8;k++)add(cx+(k-3.5)*L*.5,H*.8,0,1)}else{for(k=0;k<4;k++)add(W*(.15+.7*Math.random()),H*(.15+.7*Math.random()),Math.random()*6,1)}plink(cx)}
    function near(x,y){var best=null,bd=30*30;src.forEach(function(s){var d=(s.x-x)*(s.x-x)+(s.y-y)*(s.y-y);if(d<bd){bd=d;best=s}});return best}
    cv.addEventListener("pointerdown",function(e){if(scene!=="rip")return;audioInit();var s=near(e.clientX,e.clientY),fresh=false;if(!s){s=add(e.clientX,e.clientY,0);fresh=true}if(!s)return;beam=null;ptr[e.pointerId]={s:s,fresh:fresh,t:performance.now(),x:e.clientX,y:e.clientY,moved:false};hideCur()});
    cv.addEventListener("pointermove",function(e){if(scene!=="rip")return;var p=ptr[e.pointerId];if(!p){if(beam&&e.pointerType==="mouse")steer(e.clientX);return}if(Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)>8)p.moved=true;p.s.x=e.clientX;p.s.y=e.clientY});
    function up(e){var p=ptr[e.pointerId];if(!p)return;delete ptr[e.pointerId];if(!p.fresh&&!p.moved&&performance.now()-p.t<300)src.splice(src.indexOf(p.s),1)}
    cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
    function steer(x){var a=(x/W-.5)*2.2;for(var k=0;k<src.length;k++)src[k].ph=-k*Math.sin(a)*Math.PI}
    var cur={x:0,y:0,on:false},curEl=$("#rcur");function showCur(){if(!cur.on){cur.on=true;cur.x=W/2;cur.y=H/2}curEl.style.display="block";curEl.style.left=cur.x+"px";curEl.style.top=cur.y+"px"}function hideCur(){cur.on=false;curEl.style.display="none"}
    function key(e){if(scene!=="rip")return false;var k=e.key,s=e.shiftKey?40:14;if(k.indexOf("Arrow")===0){showCur();cur.x=Math.max(0,Math.min(W,cur.x+(k==="ArrowLeft"?-s:k==="ArrowRight"?s:0)));cur.y=Math.max(0,Math.min(H,cur.y+(k==="ArrowUp"?-s:k==="ArrowDown"?s:0)));showCur();if(beam)steer(cur.x);return true}
      if(k===" "&&document.activeElement===document.body){showCur();beam=null;add(cur.x,cur.y,0);return true}if(k==="Backspace"||k==="Delete"){var n=cur.on?near(cur.x,cur.y):null;if(n)src.splice(src.indexOf(n),1);else src.pop();return true}
      if(k==="c"||k==="C"){src=[];beam=null;return true}if(k==="p"||k==="P"){setPreset((preset+1)%4);return true}if(k==="w"||k==="W"){$("#rWave").click();return true}if(k==="v"||k==="V"){$("#rView").click();return true}return false}
    $("#rClear").onclick=function(){src=[];beam=null};$("#rPreset").onclick=function(){setPreset((preset+1)%4)};
    $("#rWave").onclick=function(){wl=(wl+1)%3;$("#rWave").textContent="Wave: "+WLS[wl][1]};$("#rView").onclick=function(){view=(view+1)%3;$("#rView").textContent="View: "+VIEWS[view]};
    $("#rExit").onclick=function(){go("sky")};
    var maps=[[],[],[]];for(var i=0;i<256;i++){var v=i/255*2-1;maps[0][i]=v<0?[4+20*(1+v),18+40*(1+v),40+70*(1+v)]:[24+231*v*v,58+197*v,110+145*Math.sqrt(v)];var h=Math.abs(v);maps[1][i]=[Math.min(255,40+400*h*h),Math.min(255,20+260*h*h*h),Math.min(255,60+120*h)*(1-h*.6)]}
    function frame(){t+=1/60;var d=img.data,n=src.length,L=lambda(),k=2*Math.PI/L,w=2*Math.PI*1.1;
      if(n){var sx=[],sy=[],sp=[],sr=[];for(var j=0;j<n;j++){sx[j]=src[j].x/CS;sy[j]=src[j].y/CS;sp[j]=src[j].ph-w*t;sr[j]=(t-src[j].born)*w/k/CS}var kk=k*CS,norm=1/Math.sqrt(n),m=maps[view];
        for(var y=0,o=0;y<GH;y++)for(var x=0;x<GW;x++,o+=4){var a=0,b=0;for(j=0;j<n;j++){var dx=x-sx[j],dy=y-sy[j],r=Math.sqrt(dx*dx+dy*dy);if(r>sr[j])continue;var amp=1/Math.sqrt(1+r*CS/L);a+=amp*Math.cos(kk*r+sp[j]);b+=amp*Math.sin(kk*r+sp[j])}
          if(view===2){var q=Math.min(1,Math.sqrt(a*a+b*b)*norm*1.6);d[o]=q<.12?255:10;d[o+1]=q<.12?245:20+q*30;d[o+2]=q<.12?200:40+q*80;d[o+3]=255;continue}
          var val=view===0?a*norm*1.3:Math.sqrt(a*a+b*b)*norm*1.1,ci=Math.max(0,Math.min(255,(val*.5+.5)*255|0)),cc=m[ci];d[o]=cc[0];d[o+1]=cc[1];d[o+2]=cc[2];d[o+3]=255}}
      else for(var o2=0;o2<d.length;o2+=4){d[o2]=6;d[o2+1]=16;d[o2+2]=30;d[o2+3]=255}
      oc.putImageData(img,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(off,0,0,GW*CS,GH*CS);
      src.forEach(function(s){ctx.beginPath();ctx.arc(s.x,s.y,7,0,7);ctx.fillStyle="#fff";ctx.shadowColor="#57e3d2";ctx.shadowBlur=14;ctx.fill();ctx.shadowBlur=0});
      if(!n){ctx.fillStyle="rgba(200,240,255,.55)";ctx.font="600 17px system-ui";ctx.textAlign="center";ctx.fillText("Touch the water",W/2,H/2)}}
    return {enter:function(){stats.rip++;resize();setPreset(0)},frame:frame,resize:resize,key:key,exit:hideCur};
  })();
  scenes.rip=rip;

  /* ---------- keyboard + main loop ---------- */
  addEventListener("keydown",function(e){if(!SHELL.started()||SHELL.anyOpen())return;var s=scenes[scene];if(s&&s.key&&s.key(e))e.preventDefault()});
  var last=performance.now();
  function loop(now){var dt=Math.min(.05,(now-last)/1000);last=now;var s=scenes[scene];if(s&&s.frame)s.frame(dt);requestAnimationFrame(loop)}
  /* settings extras */
  function sbtn(id,on){var b=$(id);b.textContent=on?"On":"Off";b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  sbtn("#ambBtn",amb);$("#ambBtn").onclick=function(){amb=!amb;sbtn("#ambBtn",amb);try{localStorage.setItem("listening-post:amb",amb?"1":"0")}catch(e){}};
  $("#kitBtn").onclick=function(){if(window.cgKit&&cgKit.open){layer("#settings",false);cgKit.open()}else SHELL.toast("Not available here")};
  var wipeArm=0;$("#wipeBtn").onclick=function(){if(Date.now()-wipeArm>3000){wipeArm=Date.now();$("#wipeBtn").textContent="Sure?";return}S=fresh();persist();location.reload()};
  /* title screen */
  var secretGo=false;
  function titleSetup(){var b=$("#startBtn");b.textContent=S.earned>0?"Continue: night "+S.night:"Start the night";var ex=$("#titleExtra");ex.innerHTML="";
    if(tx.secret()){var sb=document.createElement("button");sb.textContent="Open the secret sound";sb.onclick=function(){secretGo=true;$("#startBtn").click()};ex.appendChild(sb)}}
  titleSetup();hud();
  document.body.dataset.scene="title";
  requestAnimationFrame(function(){size();requestAnimationFrame(loop)});
  window.__lp={S:function(){return S},sky:sky,tune:tune,dec:dec,tx:tx,go:go,BY:BY,set:function(o){for(var k in o)S[k]=o[k];persist()},scene:function(){return scene}};
  return {start:function(){audioInit();if(secretGo){go("tx","free");return}if(!S.intro){S.intro=true;persist();go("sky");story("NIGHT SHIFT","Welcome to the listening post","An old radio telescope on a dark hill, and it's yours for the night. Swing the dishes until a signal comes in clear, tune the receiver until the sand dances, then watch what the sound is hiding. Some of what you find is nature. Some is us. Some of it is… something else.")}else go("sky")},
    esc:function(){if(scene==="tune"||scene==="plate"||scene==="tx"||scene==="rip"){go("sky");return true}return false}};
})();
