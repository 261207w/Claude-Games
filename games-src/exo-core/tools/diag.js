// node tools/diag.js <runs> <maxSec>  -> per skill: wave reached, what killed you, what you killed, heals, presses/s
const path=require("path"),B=require("./bots.js");
const core=require(path.resolve(process.env.LAB_DIR||".","gyre-core.js"));
const [runsS="6",maxS="300"]=process.argv.slice(2);
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]};
for(const [name,D,sg] of [["novice",24,8],["average",15,4],["good",9,2],["perfect",0,0]]){
  const waves=[],tm=[],hby={},kby={},pby={};let heals=0,presses=0,secs=0,near=0,kills=0;
  for(let i=1;i<=+runsS;i++){
    const s=core.init(i*101),act=B.planner(B.gyrePlan,{D,sigma:sg})(core,i*101);
    while(!s.over&&s.t<+maxS*60){core.step(s,!!act(s))}
    waves.push(s.wave);tm.push(s.t/60);heals+=s.ev.heals;presses+=s.ev.presses;secs+=s.t/60;near+=s.ev.near;kills+=s.ev.kills;
    for(const k in s.ev.hBy)hby[k]=(hby[k]||0)+s.ev.hBy[k];for(const k in s.ev.pBy)pby[k]=(pby[k]||0)+s.ev.pBy[k];for(const k in s.ev.kBy)kby[k]=(kby[k]||0)+s.ev.kBy[k];
  }
  const fmt=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+":"+v).join(" ");
  console.log(`${name.padEnd(8)} wave med ${med(waves)} (max ${Math.max(...waves)})  time med ${med(tm).toFixed(0)}s  heals ${heals}  presses/s ${(presses/secs).toFixed(2)}  near/kill ${(near/kills).toFixed(2)}\n   hit by: ${fmt(hby)}\n   hit by pattern: ${fmt(pby)}\n   killed: ${fmt(kby)}`);
}
