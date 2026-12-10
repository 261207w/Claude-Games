// node tools/invariants.js <core.js>  -- properties the design promises, checked over many seeded bot runs
const path=require("path"),B=require("./bots.js");
const C=require(path.resolve(process.argv[2]||"r3/gyre-core.js"));
let fails=0; const ok=(c,m)=>{ if(!c){fails++;console.log("FAIL",m)} };
const half=C.LW/2;
let maxR=0,nan=0,runs=0;
for(let seed=1;seed<=24;seed++){
  const s=C.init(seed*13),pol=B.planner(B.gyrePlan,{D:seed%3*6,sigma:seed%4})(C,seed);
  const held=[]; let n=0;
  while(!s.over&&n<5400){ const h=!!pol(s); held.push(h); C.step(s,h); n++;
    for(const sh of s.shots){ if(sh.r>maxR)maxR=sh.r; if(!isFinite(sh.r)||!isFinite(sh.a))nan++; const x=Math.cos(sh.a)*sh.r,y=Math.sin(sh.a)*sh.r; ok(Math.abs(x)<=half&&Math.abs(y)<=half,"entity outside logical square at seed "+seed); }
    if(!isFinite(s.r)||!isFinite(s.th))nan++;
    if(s.t%600===0){ // clone equivalence: stepping a clone must match stepping the original
      const c=C.clone(s); const o=JSON.stringify([s.shots.length,s.lives,s.score]); C.step(c,true); const s2=C.clone(s); C.step(s2,true);
      ok(JSON.stringify([c.shots.length,c.lives,c.score])===JSON.stringify([s2.shots.length,s2.lives,s2.score]),"clone divergence"); }
  }
  // determinism + replay: same seed + same held sequence => identical result
  const r=C.init(seed*13); for(const h of held) C.step(r,h);
  ok(r.score===s.score&&r.t===s.t&&r.lives===s.lives&&r.wave===s.wave,"replay mismatch seed "+seed);
  runs++;
}
ok(nan===0,"NaN/Infinity found");
ok(maxR<=C.P.SPAWN_R+0.01,"entity beyond spawn radius: "+maxR);
ok(C.P.SPAWN_R<=half-4,"spawn radius must fit inside the logical square (visible on every screen shape)");
console.log(fails?`${fails} FAILURES`:`ALL INVARIANTS HOLD  (${runs} runs, max entity radius ${maxR.toFixed(1)} <= half-width ${half}, deterministic replay, clone-equivalent, no NaN)`);
process.exit(fails?1:0);
