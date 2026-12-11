// Headless check: node test.js <path to built index.html> <out dir>   (needs puppeteer-core + Chrome)
const puppeteer=require(process.env.PPTR||'puppeteer-core');
const [file,out]=process.argv.slice(2);
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
for(const [w,h] of [[390,844],[844,390],[768,1024],[1280,720]]){
 const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/games.json|Failed to load|CORS/.test(m.text()))errs.push(m.text())});
 await pg.setViewport({width:w,height:h});await pg.goto('file://'+file);await new Promise(r=>setTimeout(r,300));
 await pg.screenshot({path:`${out}/title-${w}.png`});
 await pg.click('#startBtn');await new Promise(r=>setTimeout(r,200));
 const t0=Date.now();await pg.evaluate(()=>GAME._.play());const synthMs=Date.now()-t0;
 await new Promise(r=>setTimeout(r,4400));
 const clar=await pg.evaluate(()=>document.getElementById('clarity').textContent);
 // keyboard paint: move + hold space
 await pg.keyboard.down(' ');for(let i=0;i<10;i++)await pg.keyboard.press('ArrowRight');await pg.keyboard.up(' ');
 // overlap check: toolbar vs panels vs corner buttons
 const ov=await pg.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),bar=r('#bar'),pan=r('#panels'),hub=r('#hubBtn'),gear=r('#gearBtn');
   const hit=(a,b)=>!(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top);
   return {barPanels:hit(bar,pan),hubPanels:hit(hub,pan),gearPanels:hit(gear,pan),barFits:bar.left>=0&&bar.right<=innerWidth,minTool:Math.min(...[...document.querySelectorAll('.tool')].map(b=>Math.min(b.getBoundingClientRect().width,b.getBoundingClientRect().height)))}});
 await pg.screenshot({path:`${out}/play-${w}.png`});
 // secret round trip
 const sec=await pg.evaluate(()=>{const e=GAME._.enc(),d=GAME._.dec(e);let same=true;for(let i=0;i<d.length;i++)if((GAME._.g[i]>.3?1:0)!==d[i])same=false;return {len:e.length,same}});
 console.log(w+'x'+h,'synth',synthMs+'ms',clar,JSON.stringify(ov),'secret',JSON.stringify(sec),errs.length?'ERR '+errs.join(' | '):'no errors');
 await pg.close()}
await br.close()})();
