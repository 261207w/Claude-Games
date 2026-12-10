// node tools/sweep2.js '{"SPINEXP":1,"RMIN":46}' label  -- good+novice planner on r4 with param overrides
const B=require("./bots.js"),core=require("../"+(process.env.CORE||"r4")+"/gyre-core.js"); Object.assign(core.P,JSON.parse(process.argv[2]));
const sk={good:{D:9,sigma:2},novice:{D:24,sigma:8}}; const out=[];
for(const [n,k] of Object.entries(sk)){const res=[];for(let s=1;s<=16;s++)res.push(B.run(core,s*101,B.planner(B.gyrePlan,k),18000));
 const sc=res.map(r=>r.score).sort((a,b)=>a-b),tm=res.map(r=>r.ticks/60).sort((a,b)=>a-b),w=res.map(r=>r.wave||0).sort((a,b)=>a-b);
 out.push(`${n}: score med ${sc[8]} time med ${tm[8].toFixed(0)}s p10 ${tm[1].toFixed(0)}s`);}
console.log(process.argv[3],process.argv[2],"|",out.join(" | "));
