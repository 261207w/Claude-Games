const C=require("../r5/gyre-core.js"),B=require("./bots.js");
// 1) what spawns, how soon; 2) timers freeze without threat; 3) armour/inv; 4) aim assist effect on catch rate (scripted)
const seen={},arr=[];
for(let seed=1;seed<=20;seed++){const s=C.init(seed*7);let n=0;const pol=B.planner(B.gyrePlan,{D:15,sigma:4})(C,seed);
 while(!s.over&&n<3600){C.step(s,!!pol(s),n++);}
 for(const k in s.ev.kBy)seen[k]=(seen[k]||0)+s.ev.kBy[k]; arr.push([s.wave,s.ev.pw,s.ev.absorbed,s.ev.armourHits]);}
console.log("per-run [wave, powerups collected, i-frame absorbed, armour hits]:",JSON.stringify(arr.slice(0,10)));
// every power type reachable
const s0=C.init(3);const types=new Set();for(let i=0;i<8;i++){s0.t=0;s0.wave=0;s0.rest=0;s0.lives=2;const before=s0.sched.length;}
const t2=C.init(5);const order=[];for(let w=0;w<24;w++){t2.lives=2;t2.armour=0;const x=C.POWERS.length;} 
// direct: drive startWave via stepping nospawn off
const q=C.init(11);let seenT={};let ticks=0;while(q.wave<22&&ticks<200000){q.lives=3;q.armour=0;q.shots.length=0;C.step(q,false);ticks++;for(const e of q.sched)if(C.TYPES[e.type]&&C.TYPES[e.type].power)seenT[e.type]=(seenT[e.type]||0)+1;}
console.log("power types scheduled over 22 waves:",JSON.stringify(Object.fromEntries(Object.entries(seenT).map(([k,v])=>[k,v]))));
// timer freeze
const f=C.init(2);f.pw.wide=500;f.shots.length=0;f.nospawn=true;for(let i=0;i<120;i++)C.step(f,false);console.log("wide after 120 ticks with no enemies (expect 500):",f.pw.wide);
f.shots.push({type:"dart",a:1,r:200,v:1,t0:0,size:7});for(let i=0;i<120;i++)C.step(f,false);console.log("after 120 ticks with an enemy on screen (expect 380):",f.pw.wide);
// armour + i-frames: three simultaneous hits
const g=C.init(4);g.nospawn=true;g.armour=2;for(let k=0;k<4;k++)g.shots.push({type:"dart",a:k*1.5,r:30,v:20,t0:0,size:7});for(let i=0;i<30;i++)C.step(g,false);console.log("4 darts at core with armour 2: lives",g.lives,"armour",g.armour,"(expect 3 lives, armour 1 then absorbed by i-frames)");
