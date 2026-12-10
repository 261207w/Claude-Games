// How much does the best bot actually use the radius dimension?  node tools/stance.js <runs>
const path=require("path"),B=require("./bots.js");
const core=require(path.resolve(process.env.LAB_DIR||".","gyre-core.js"));
const n=+process.argv[2]||6; let tot={tight:0,mid:0,wide:0,ticks:0,kills:0,far:0},rs=[];
for(let i=1;i<=n;i++){
  const s=core.init(i*101),act=B.planner(B.gyrePlan,{D:0,sigma:0})(core,i*101);
  while(!s.over&&s.t<14400){core.step(s,act(s));tot.ticks++;rs.push(s.r);if(s.r<75)tot.tight++;else if(s.r<125)tot.mid++;else tot.wide++;}
  tot.kills+=s.ev.kills;tot.far+=s.ev.far;
}
const m=rs.reduce((a,b)=>a+b,0)/rs.length,sd=Math.sqrt(rs.reduce((a,b)=>a+(b-m)**2,0)/rs.length);
console.log(`perfect bot radius: mean ${m.toFixed(0)}, sd ${sd.toFixed(0)}  | time tight(<75) ${(100*tot.tight/tot.ticks).toFixed(0)}%  mid ${(100*tot.mid/tot.ticks).toFixed(0)}%  wide(>125) ${(100*tot.wide/tot.ticks).toFixed(0)}%  | far-kill share ${(100*tot.far/tot.kills).toFixed(0)}%`);
