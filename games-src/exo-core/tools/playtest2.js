const fs=require("fs"),C=require("../"+(process.env.CORE||"r5")+"/gyre-core.js"),dir=process.env.DIR;
let prevAt=0;
for(const f of fs.readdirSync(dir).sort()){
  const d=JSON.parse(fs.readFileSync(dir+f)); const runs=d.rle.split(",").map(Number),log=[];runs.forEach((n,i)=>{for(let k=0;k<n;k++)log.push(i%2)});
  const s=C.init(d.seed); const hits=[],pw=[]; let prev=0,pr=0,hold=0,inpw=0,pickT=[]; let lastPw=0;
  for(let t=0;t<log.length;t++){const l=s.lives,a=s.armour,p=s.ev.pw; C.step(s,!!log[t]); if(s.lives<l||s.armour<a)hits.push(+(t/60).toFixed(1)+"s/w"+s.wave+"/r"+Math.round(s.r)); if(s.ev.pw>p)pickT.push(+(t/60).toFixed(0)); if(log[t]&&!prev)pr++; prev=log[t]; hold+=log[t];}
  const gap=prevAt?((d.at-prevAt)/1000).toFixed(0):"-"; prevAt=d.at;
  console.log(f.slice(1,12),"gap"+gap+"s |",d.theme||"-","|","w"+d.wave,"score",d.score,"len",(d.ticks/60).toFixed(0)+"s","by",d.deathBy||"(paused)","| match",s.score===d.score&&s.wave===d.wave,"| dev",JSON.stringify(d.inp),d.screen.w+"x"+d.screen.h);
  console.log("    hold",(100*hold/log.length).toFixed(0)+"%","presses/s",(pr/(log.length/60)).toFixed(2),"powerups",s.ev.pw,"@",pickT.join(","),"absorbed",s.ev.absorbed,"armourHits",s.ev.armourHits,"| hits(after armour/iframes):",hits.join(" "),"| kills",JSON.stringify(s.ev.kBy),"hitsBy",JSON.stringify(s.ev.hBy));
}
