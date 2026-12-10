const fs=require("fs"),C=require("../"+(process.env.CORE||"r3")+"/gyre-core.js");
const dir=process.env.DIR||"logs/playtest/runs/";
for(const f of fs.readdirSync(dir).sort()){
  const d=JSON.parse(fs.readFileSync(dir+f));
  const runs=d.rle.split(",").map(Number); const log=[]; runs.forEach((n,i)=>{for(let k=0;k<n;k++)log.push(i%2)});
  const s=C.init(d.seed); const hits=[]; let hold=0,pr=0,prev=0,lens=[],cur=0;
  for(let t=0;t<log.length;t++){const l=s.lives; C.step(s,!!log[t]); if(s.lives<l)hits.push({t:(t/60).toFixed(1),w:s.wave,r:Math.round(s.r)});
    if(log[t]){hold++;} if(log[t]&&!prev)pr++; prev=log[t];}
  const tail=log.length-1;
  console.log(f.slice(1),"| rec w"+d.wave,"sc"+d.score,"ticks",d.ticks,"| replay w"+s.wave,"sc"+s.score,"lives",s.lives,"| match",s.score===d.score&&s.wave===d.wave,"| dev",JSON.stringify(d.inp),d.screen.coarse?"touch":"mouse",d.final?"final":"paused");
  console.log("   hold%",(100*hold/log.length).toFixed(0),"presses",pr,"presses/s",(pr/(log.length/60)).toFixed(1),"killedBy",d.deathBy,"kills",s.ev.kBy,"hitsBy",s.ev.hBy,"hits@",hits.map(h=>h.t+"s w"+h.w+" r"+h.r).join("; "));
}
