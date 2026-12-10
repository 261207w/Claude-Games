/* Afterimage: the picture is shown with its colours flipped (luma kept, chroma negated and boosted) while you stare at a dot.
   Your colour cells tire of those colours; when the image turns grey, the tired cells make you see the opposite, i.e. the real colours. */
var GAME=(function(){
  var cv=document.getElementById("cv"),ctx=cv.getContext("2d"),W,H,dpr;
  var $=function(s){return document.querySelector(s)},scene=0,photo=null,secs=20,endWhite=false,phase="menu",tStart=0,neg=null,grey=null,raf=0;
  var stats=SHELL.stats;stats.stares=0;stats.yes=0;stats.no=0;stats.photos=0;stats.scenes={};stats.quit=0;
  var NAMES=["Sunset","Fruit bowl","Colour bars","Parrot"];
  function size(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;if(phase!=="menu")prep();draw()}
  addEventListener("resize",size);
  /* pictures, drawn in a 400x300 box */
  function paint(c,i){c.save();
    if(i===0){var g=c.createLinearGradient(0,0,0,180);g.addColorStop(0,"#5a2a8a");g.addColorStop(.5,"#ff5a3c");g.addColorStop(1,"#ffc23c");c.fillStyle=g;c.fillRect(0,0,400,180);
      c.fillStyle="#fff176";c.beginPath();c.arc(200,170,52,0,7);c.fill();c.fillStyle="#1666c4";c.fillRect(0,175,400,60);c.fillStyle="#2a8ae0";for(var k=0;k<8;k++)c.fillRect(20+k*48,190+(k%3)*12,30,4);
      c.fillStyle="#f2d06b";c.beginPath();c.moveTo(0,300);c.lineTo(0,235);c.quadraticCurveTo(200,215,400,240);c.lineTo(400,300);c.fill();
      c.strokeStyle="#7a4a1e";c.lineWidth=10;c.beginPath();c.moveTo(70,290);c.quadraticCurveTo(80,200,110,120);c.stroke();c.fillStyle="#1fb04a";for(var k=0;k<6;k++){c.save();c.translate(110,120);c.rotate(k*1.05);c.beginPath();c.ellipse(38,0,40,10,0,0,7);c.fill();c.restore()}}
    else if(i===1){c.fillStyle="#1d5fd6";c.fillRect(0,0,400,300);c.fillStyle="#f4f0e6";c.fillRect(0,210,400,90);c.fillStyle="#e8e2d0";c.beginPath();c.ellipse(200,225,150,40,0,0,7);c.fill();
      var f=[["#e8262a",130,170,42],["#ff8a1c",215,160,40],["#36c23a",285,180,34],["#ffd21c",175,120,30]];f.forEach(function(a){c.fillStyle=a[0];c.beginPath();c.arc(a[1],a[2],a[3],0,7);c.fill()});
      c.fillStyle="#7d2bd1";for(var k=0;k<9;k++){c.beginPath();c.arc(250+(k%3)*16,120+Math.floor(k/3)*15,9,0,7);c.fill()}c.strokeStyle="#ffe23c";c.lineWidth=18;c.lineCap="round";c.beginPath();c.arc(150,90,60,.3,1.3);c.stroke();
      c.fillStyle="#2b8a2b";c.fillRect(128,122,5,14)}
    else if(i===2){var cs=["#ff2a2a","#ff9a1a","#ffe21a","#2ad13a","#1aa8ff","#3a3aff","#c22aff"];cs.forEach(function(col,k){c.fillStyle=col;c.fillRect(k*400/7,0,400/7+1,300)})}
    else if(i===3){c.fillStyle="#1aa14a";c.fillRect(0,0,400,300);c.fillStyle="#0d6e31";for(var k=0;k<7;k++){c.beginPath();c.ellipse(k*70,40+(k%2)*200,60,26,k,0,7);c.fill()}
      c.strokeStyle="#6b3d16";c.lineWidth=14;c.beginPath();c.moveTo(60,250);c.lineTo(360,235);c.stroke();
      c.fillStyle="#e3201f";c.beginPath();c.ellipse(205,150,48,78,-.25,0,7);c.fill();c.fillStyle="#1d6fe8";c.beginPath();c.moveTo(185,200);c.lineTo(240,290);c.lineTo(205,205);c.fill();
      c.fillStyle="#ffd21c";c.beginPath();c.ellipse(225,160,22,46,-.3,0,7);c.fill();c.fillStyle="#1d6fe8";c.beginPath();c.ellipse(232,175,14,32,-.3,0,7);c.fill();
      c.fillStyle="#f6f1e2";c.beginPath();c.arc(198,95,18,0,7);c.fill();c.fillStyle="#222";c.beginPath();c.arc(200,93,5,0,7);c.fill();c.fillStyle="#f6f1e2";c.beginPath();c.moveTo(172,92);c.quadraticCurveTo(150,110,172,122);c.lineTo(182,104);c.fill()}
    c.restore()}
  /* thumbnails */
  var sc=$("#scenes");NAMES.forEach(function(n,i){var b=document.createElement("button"),t=document.createElement("canvas");t.width=200;t.height=150;var c=t.getContext("2d");c.scale(.5,.5);paint(c,i);b.appendChild(t);b.appendChild(document.createTextNode(n));b.onclick=function(){scene=i;photo=null;mark()};sc.appendChild(b)});
  function mark(){[].forEach.call(sc.children,function(b,i){b.classList.toggle("on",!photo&&i===scene)});$("#photoBtn").classList.toggle("on",!!photo)}mark();
  $("#photo").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var im=new Image();im.onload=function(){photo=im;stats.photos++;mark();SHELL.toast("Photo ready")};im.src=URL.createObjectURL(f)});
  function chips(id,fn){var bs=$(id).children;[].forEach.call(bs,function(b,i){b.onclick=function(){[].forEach.call(bs,function(x){x.classList.remove("on")});b.classList.add("on");fn(i)}})}
  chips("#secs",function(i){secs=[10,20,30][i]});chips("#end",function(i){endWhite=i===1});
  /* build the flipped and grey versions at screen size */
  function prep(){var w=Math.round(W*dpr),h=Math.round(H*dpr),o=document.createElement("canvas");o.width=w;o.height=h;var c=o.getContext("2d");
    c.fillStyle="#808080";c.fillRect(0,0,w,h);var iw=photo?photo.width:400,ih=photo?photo.height:300,s=Math.min(w/iw,h/ih)*.94;c.translate((w-iw*s)/2,(h-ih*s)/2);c.scale(s,s);
    if(photo)c.drawImage(photo,0,0);else{c.beginPath();c.rect(0,0,400,300);c.clip();paint(c,scene)}
    var d=c.getImageData(0,0,w,h),p=d.data,g=c.createImageData(w,h),q=g.data,boost=photo?1.6:1.15;
    for(var i=0;i<p.length;i+=4){var r=p[i],gg=p[i+1],b=p[i+2],y=.299*r+.587*gg+.114*b,cb=-(b-y)*boost,cr=-(r-y)*boost,cg=-(gg-y)*boost;
      p[i]=y+cr;p[i+1]=y+cg;p[i+2]=y+cb;q[i]=q[i+1]=q[i+2]=y;q[i+3]=255}
    neg=d;grey=g}
  function draw(){ctx.setTransform(1,0,0,1,0,0);
    if(phase==="menu"||!neg){ctx.fillStyle="#0c0a12";ctx.fillRect(0,0,cv.width,cv.height);return}
    var el=(performance.now()-tStart)/1000;
    if(phase==="stare"){ctx.putImageData(neg,0,0);dot(el/secs,"#000")}
    else{if(endWhite){ctx.fillStyle="#fff";ctx.fillRect(0,0,cv.width,cv.height)}else ctx.putImageData(grey,0,0);dot(-1,"#000")}}
  function dot(f,col){ctx.setTransform(dpr,0,0,dpr,0,0);var x=W/2,y=H/2;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();
    if(f>=0&&f<=1){ctx.strokeStyle="rgba(0,0,0,.55)";ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,18,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-f));ctx.stroke()}}
  function chime(){var a=SHELL.audio();if(!a||!SHELL.sound)return;[523,784,1046].forEach(function(f,i){var o=a.createOscillator(),g=a.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,a.currentTime+i*.08);g.gain.linearRampToValueAtTime(.08,a.currentTime+i*.08+.02);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+i*.08+1.4);o.connect(g);g.connect(SHELL.master);o.start(a.currentTime+i*.08);o.stop(a.currentTime+2)})}
  var msg=$("#msg");
  function loop(){var el=(performance.now()-tStart)/1000;
    if(phase==="stare"){var left=Math.ceil(secs-el);msg.textContent=left>secs-3?"Keep your eyes on the dot":left<=3?String(left):"";if(el>=secs){phase="after";tStart=performance.now();chime();msg.textContent="Keep looking at the dot…"}}
    else if(phase==="after"){if(el>3)msg.textContent=endWhite?"See the colours on the white?":"It's black and white. Really.";if(el>8){phase="done";$("#ask").classList.add("show");msg.textContent="";$("#yes").focus()}}
    draw();if(phase==="stare"||phase==="after")raf=requestAnimationFrame(loop)}
  function go(){$("#menu").classList.remove("show");phase="stare";prep();tStart=performance.now();stats.stares++;var n=photo?"photo":NAMES[scene];stats.scenes[n]=(stats.scenes[n]||0)+1;cancelAnimationFrame(raf);loop()}
  function menu(){cancelAnimationFrame(raf);if(phase==="stare"||phase==="after")stats.quit++;phase="menu";msg.textContent="";$("#ask").classList.remove("show");$("#menu").classList.add("show");draw();$("#goBtn").focus()}
  $("#goBtn").onclick=go;$("#again").onclick=function(){$("#ask").classList.remove("show");go()};$("#other").onclick=menu;
  $("#yes").onclick=function(){stats.yes++;$("#askTxt").textContent="That colour came from your own eyes. Try Your photo next.";SHELL.toast("Your brain did that")};
  $("#no").onclick=function(){stats.no++;$("#askTxt").textContent="Try 30 seconds and keep your eyes really still on the dot.";};
  cv.addEventListener("pointerdown",function(){if(phase==="stare"||phase==="after")menu()});
  addEventListener("keydown",function(e){if(!SHELL.started())return;if(e.key==="Enter"&&phase==="menu"&&document.activeElement.tagName!=="BUTTON"&&$("#menu").classList.contains("show")){go();e.preventDefault()}
    else if((phase==="stare"||phase==="after")&&e.key!=="Escape"&&e.key.length===1){menu()}});
  size();
  return {start:function(){menu()}};
})();
