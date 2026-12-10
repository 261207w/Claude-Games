// node tools/sens.js <tether|ring> <runs> <maxSec>: which skill factor (delay vs jitter) matters?
const path=require("path"),B=require("./bots.js");
const [game,runsS,maxS]=process.argv.slice(2);
const core=require(path.resolve(process.env.LAB_DIR||".",game+"-core.js"));
const pf={tether:B.tetherPlan,ring:B.ringPlan,gyre:B.gyrePlan}[game];
for(const [D,sg] of [[0,0],[15,0],[30,0],[0,1],[0,2],[0,4],[0,8],[15,2]]){
  const sc=[],tm=[];
  for(let i=1;i<=+runsS;i++){const r=B.run(core,i*101,B.planner(pf,{D,sigma:sg}),+maxS*60);sc.push(r.score);tm.push(r.ticks/60)}
  sc.sort((a,b)=>a-b);tm.sort((a,b)=>a-b);
  console.log(`D=${String(D).padStart(2)} sigma=${sg}  score med ${sc[sc.length>>1]} (min ${sc[0]}, max ${sc[sc.length-1]})  time med ${tm[tm.length>>1].toFixed(1)}s`);
}
