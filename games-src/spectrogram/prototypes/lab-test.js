const puppeteer=require('puppeteer-core');
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const pg=await br.newPage();pg.on('pageerror',e=>console.log('ERR',e.message));
for(const vp of [[390,844],[844,390]]){
await pg.setViewport({width:vp[0],height:vp[1]});
await pg.goto('file:///home/user/work/proto/lab.html#A');await new Promise(r=>setTimeout(r,300));
await pg.evaluate(()=>{LAB.demos.A.text('HI');LAB.demos.A.play()});await new Promise(r=>setTimeout(r,3600));
console.log(vp,'A match',await pg.evaluate(()=>LAB.demos.A.stats.match.toFixed(2)));
await pg.screenshot({path:`/home/user/work/proto/A-${vp[0]}.png`});
// C: drag times
const resC=await pg.evaluate(()=>{LAB.go('C');const C=LAB.demos.C,out=[];
 for(const T of [0.4,0.7,1,1.5,2.5,4]){C.enter();const x0=C.plate.x,x1=innerWidth-40;LAB.setDown(true);let t=0,res='timeout';
  for(let i=0;i<60*(T+3);i++){t+=1/60;const u=Math.min(1,t/T),e=u*u*(3-2*u);LAB.ptr.x=x0+(x1-x0)*e;C.frame(1/60);const s=document.getElementById('info').textContent;if(s.startsWith('Deliv')){res='win';break}if(s.startsWith('Splat')){res='spill';break}}
  LAB.setDown(false);out.push(T+'s:'+res)}
 // linear (jerky start) drag
 C.enter();LAB.setDown(true);const x0=C.plate.x;let r='timeout';for(let i=0;i<400;i++){LAB.ptr.x=i<5?x0:innerWidth-40;C.frame(1/60);const s=document.getElementById('info').textContent;if(s.startsWith('Deliv')){r='win';break}if(s.startsWith('Splat')){r='spill';break}}out.push('snap:'+r);LAB.setDown(false);C.enter();return out.join(' ')});
console.log(vp,'C',resC);
for(let i=0;i<40;i++)await pg.evaluate(()=>LAB.demos.C.frame(1/60));
await pg.evaluate(()=>{LAB.setDown(true);LAB.ptr.x=innerWidth*0.5});await new Promise(r=>setTimeout(r,500));
await pg.screenshot({path:`/home/user/work/proto/C-${vp[0]}.png`});await pg.evaluate(()=>LAB.setDown(false));
// B bot
const resB=await pg.evaluate(()=>{LAB.go('B');const B=LAB.demos.B,out=[];
 for(let trial=0;trial<5;trial++){B.enter();let t=0,done=false;
  for(let i=0;i<30*240&&!done;i++){t+=1/30;const b=B.b,p=B.pad,dir=Math.sign(p.x-b.x),dist=Math.abs(p.x-b.x);
   let want;if(dist<160)want=-50;else{let best=0,bv=-1e9;for(let y=40;y<500;y+=10){const v=B.wind(y)*dir-Math.abs(y-b.y)*.05;if(v>bv){bv=v;best=y}}want=best}
   LAB.keys[' ']=(b.y<want-5&&b.vy<40)||(want<0&&b.vy<-26&&b.y<60)?1:0;B.frame(1/30);if(B.stats.won>trial)done=true}
  out.push(done?t.toFixed(0)+'s':'fail')}LAB.keys[' ']=0;return out.join(' ')+' landings:'+B.stats.landings});
console.log(vp,'B',resB);
await pg.evaluate(()=>{LAB.go('B');LAB.keys[' ']=1});await new Promise(r=>setTimeout(r,4000));await pg.screenshot({path:`/home/user/work/proto/B-${vp[0]}.png`});await pg.evaluate(()=>LAB.keys[' ']=0);
}
await br.close()})();
