// node tools/sweep.js <game> '<json grid>' [runs] [maxSec]   e.g. '{"BLADE":[5,10],"V0":[90,120]}'
const path=require("path"),B=require("./bots.js");
const [game,gridS,runsS="6",maxS="240"]=process.argv.slice(2);
const core=require(path.resolve(process.env.LAB_DIR||".",game+"-core.js"));
const pf={tether:B.tetherPlan,ring:B.ringPlan,gyre:B.gyrePlan}[game];
const grid=JSON.parse(gridS),keys=Object.keys(grid);
const base={};keys.forEach(k=>base[k]=core.P[k]);
const combos=[{}];for(const k of keys){const n=[];for(const c of combos)for(const v of grid[k])n.push({...c,[k]:v});combos.length=0;combos.push(...n);}
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]};
const skills=[["novice",24,8],["average",15,4],["good",9,2],["perfect",0,0]];
for(const c of combos){
  Object.assign(core.P,base,c);
  const out=skills.map(([n,D,sg])=>{const t=[];for(let i=1;i<=+runsS;i++){t.push(B.run(core,i*101,B.planner(pf,{D,sigma:sg}),+maxS*60).ticks/60)}return n[0].toUpperCase()+":"+med(t).toFixed(0)+"s"});
  console.log(JSON.stringify(c).padEnd(46),out.join("  "));
}
