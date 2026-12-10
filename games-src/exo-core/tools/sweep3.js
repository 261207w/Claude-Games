// node tools/sweep3.js <preset> <skill> <seeds> [paramsJSON]  -- planner with upgrade presets; reports waves reached
const B=require("./bots.js"),core0=require("../r6/gyre-core.js"); if(process.argv[5])Object.assign(core0.P,JSON.parse(process.argv[5]));
const ids=(k)=>Object.fromEntries(k.split(",").filter(Boolean).map(x=>[x,1]));
const PRESET={none:"", early:"h1,d1,o1", mid:"h1,h2,h3,d1,d2,o1,o2,o3", late:"h1,h2,h3,h4,d1,d2,d3,d4,o1,o2,o3,o4", fullp:"p1,p2,p3,p4,p5,p6,h1,h2,h3,h4,h5,d1,d2,d3,d4,d5,d6,o1,o2,o3,o4,o5,t5,a1,a2,a3,a4,a5",full:"h1,h2,h3,h4,h5,d1,d2,d3,d4,d5,o1,o2,o3,o4,o5,t5"};
const [preset,skill,n]=process.argv.slice(2); const SK={perfect:{D:0,sigma:0},good:{D:9,sigma:2},average:{D:15,sigma:4},novice:{D:24,sigma:8}}[skill];
const core={...core0,init:(sd)=>core0.init(sd,{up:ids(PRESET[preset])})};
const res=[];for(let sd=1;sd<=+n;sd++){res.push(B.run(core,sd*101,B.planner(B.gyrePlan,SK),36000));}
const med=(a)=>a.slice().sort((x,y)=>x-y)[a.length>>1];
console.log(preset.padEnd(6),skill.padEnd(8),"wave med",med(res.map(r=>r.wave||0)),"max",Math.max(...res.map(r=>r.wave||0)),"min",Math.min(...res.map(r=>r.wave||0)),"| time med",(med(res.map(r=>r.ticks))/60).toFixed(0)+"s","| waves:",res.map(r=>r.wave||0).join(","));
