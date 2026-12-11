/* ---------- the ride: bus motion, bingo card, fares, depot ---------- */
let mode='title',paused=false,T=0,titleT0=0,cam=0,vel=0,routeIdx=0,hintStage=0,endT=0;
const rings=[];
const ptrs=new Map();
const kb={keys:{},x:0,y:0,on:false};
let wipeSpeed=0;
const ride={seed:1,card:[],marked:{},lines:{},signWord:'CHIPS',fares:0,rares:[],hudBottom:150,wait:0,stats:{}};

/* save (this browser only) */
const SAVEKEY='glasshouse.save';
let save={seen:{},rare:{},routes:{},unlocked:1,fares:0,upg:{},styles:['night'],style:'night',rides:0};
try{const o=JSON.parse(localStorage.getItem(SAVEKEY)||'{}');Object.assign(save,o);save.upg=save.upg||{};save.styles=save.styles||['night'];if(!save.styles.includes('night'))save.styles.push('night')}catch(e){}
function saveGame(){try{localStorage.setItem(SAVEKEY,JSON.stringify(save))}catch(e){}}
function upg(k){return save.upg[k]||0}

const UPGRADES=[
  {k:'sleeve',name:'Woolly sleeve',desc:'Wipe a wider patch with every stroke.',costs:[12,30,60]},
  {k:'warmer',name:'Hand warmer',desc:'The fog creeps back more slowly.',costs:[15,35,70]},
  {k:'thermos',name:'Flask of tea',desc:'Calmer breathing: fewer clouds of breath on the glass.',costs:[10,25,50]},
  {k:'slow',name:'Chatty driver',desc:'The bus drives a little slower between stops.',costs:[15,35,70]},
  {k:'lucky',name:'Lucky ticket',desc:'More rare sightings on every route.',costs:[20,45]}
];
const STYLES=[
  {k:'night',name:'Night bus',cost:0,desc:'Dark panels, warm lights.'},
  {k:'heritage',name:'Heritage red',cost:30,desc:'Red paint and chrome rivets.'},
  {k:'tram',name:'Old tram',cost:45,desc:'Varnished wood and brass.'},
  {k:'neon',name:'Neon liner',cost:60,desc:'A glowing pink and blue frame.'}
];

/* anonymous play data: the Claude test artifact's database, and the hub's opt-in kit on the website */
let DB=null;
(async()=>{try{if(window.claude&&typeof claude.use==='function')DB=await claude.use('db')}catch(e){DB=null}})();
const inputs={touch:0,mouse:0,key:0};
let run=null;
function newRun(){return {id:Math.random().toString(36).slice(2,10)+Date.now().toString(36),v:VERSION,route:ROUTES[routeIdx].id,started:new Date().toISOString(),
  screen:[W,H],coarse:matchMedia('(pointer:coarse)').matches,upg:Object.assign({},save.upg),style:save.style,card:ride.card.slice(),marks:[],wrong:0,foggy:0,taps:0,wipe:0,reacts:0,rares:[],done:false,quit:false}}
function logRun(){
  if(!run)return;run.inputs=Object.assign({},inputs);run.saved=new Date().toISOString();
  if(DB){try{DB.collection('runs').doc(run.id).set(JSON.parse(JSON.stringify(run))).catch(()=>{})}catch(e){}}
  if(window.cgKit&&cgKit.usage){try{cgKit.usage({route:run.route,squares:run.marks.length,lines:Object.keys(ride.lines).length,wrong:run.wrong,foggy:run.foggy,rares:run.rares.length,done:run.done,quit:run.quit,secs:Math.round((T-run.t0)||0)})}catch(e){}}
}

function pickCard(ri,r){
  const legs=ROUTES[ri].legs;
  const okCount=k=>legs.filter(([t,w])=>!TARGETS[k].ok||TARGETS[k].ok(t,w)).length;
  const pool=shuffle(r,TKEYS.filter(k=>okCount(k)>=1));
  // prefer things that fit most of the route; keep one road thing and the sign often
  pool.sort((a,b)=>okCount(b)-okCount(a)+(r()-0.5)*1.5);
  return shuffle(r,pool.slice(0,9));
}
function setupRide(ri,forTitle){
  routeIdx=ri;ride.seed=(Math.random()*1e9)|0;const r=rng(ride.seed);
  const words=[];for(const [t] of ROUTES[ri].legs)for(const w of THEMES[t].words)if(!words.includes(w))words.push(w);
  ride.signWord=pick(r,words);world.moments=[];ride.req=null;ride.moments=[];ride.helped=0;ride.reqDone=[];ride.card=forTitle?[]:pickCard(ri,r);ride.marked={};ride.lines={};ride.fares=0;ride.rares=[];ride.wait=0;
  ride.hudBottom=hudBottom();
  SEGW=Math.round(clamp(W,420,1500));
  layoutLines();
  buildWorld(ri,ride.seed,ride.card);segCache.clear();
  cam=0;vel=0;rings.length=0;
}
function hudBottom(){
  const h=$('#hud');
  if(!h.classList.contains('hidden')){const b=$('#card').getBoundingClientRect();if(b.height>0)return b.bottom}
  return 0;
}

function startTitle(){
  if(run&&!run.done&&mode==='play'){run.quit=true;logRun()}
  mode='title';titleT0=T;
  $('#hud').classList.add('hidden');
  setupRide(0,true);vel=SEGW/14;
  for(let i=0;i<dens.length;i++)dens[i]=1;
  drips.length=0;rainRate=5;
  $('#title').classList.remove('hidden');$('#hubTxt').textContent='Games hub';
  buildRoutes();buildTitleMask();
}
function buildRoutes(){
  const box=$('#routes');box.innerHTML='';
  if(routeIdx>=save.unlocked)routeIdx=save.unlocked-1;
  ROUTES.forEach((R0,i)=>{
    const b=document.createElement('button');b.className='rt'+(i===routeIdx?' on':'');const locked=i>=save.unlocked;
    b.disabled=locked;b.setAttribute('aria-pressed',i===routeIdx?'true':'false');
    const best=save.routes[R0.id];
    b.innerHTML='<b></b><small></small>';b.querySelector('b').textContent=R0.name;
    b.querySelector('small').textContent=locked?'Locked':(best&&best.sq!==undefined?best.sq+'/9':R0.sub);
    b.setAttribute('aria-label',R0.name+' '+R0.sub+(locked?', locked: finish '+ROUTES[i-1].name+' first':''));
    b.onclick=()=>{routeIdx=i;buildRoutes()};box.appendChild(b);
  });
  $('#playBtn').textContent='Board the '+ROUTES[routeIdx].name;
  $('#routeSub').textContent=ROUTES[routeIdx].sub+' · '+ROUTES[routeIdx].legs.length+' stops'+(routeIdx>=save.unlocked-1&&routeIdx<ROUTES.length-1?' · finish it to unlock '+ROUTES[routeIdx+1].name:'');
  $('#fareTxt').textContent=save.fares;
}
function buildTitleMask(){
  if(!GW)return;
  const c=document.createElement('canvas');c.width=GW;c.height=GH;const g=c.getContext('2d');
  const tb=$('#title').getBoundingClientRect();
  const topY=(64)/CELL,botY=((tb.top>0?tb.top:H*0.6)-12)/CELL;
  const two=W<H*0.9;const lines=two?['GLASS','HOUSE']:['GLASSHOUSE'];
  const avail=Math.max(6,botY-topY);
  let fs=Math.min(avail/(lines.length*1.05),GW*0.86/(two?3.3:6.4));
  g.font='900 '+fs+'px ui-rounded,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  const mw=Math.max(...lines.map(l=>g.measureText(l).width));if(mw>GW*0.9){fs*=GW*0.9/mw;g.font='900 '+fs+'px ui-rounded,system-ui,sans-serif'}
  g.fillStyle='#fff';const cy=topY+avail/2;
  lines.forEach((l,k)=>g.fillText(l,GW/2,cy+(k-(lines.length-1)/2)*fs*1.02));
  titleTxt={lines,fs:fs*CELL,cx:GW/2*CELL,cy:cy*CELL};
  const d=g.getImageData(0,0,GW,GH).data;titleMask=new Float32Array(GW*GH);
  for(let i=0;i<GW*GH;i++)titleMask[i]=d[i*4+3]/255;
}
function startRoute(ri){
  audioInit();
  $('#title').classList.add('hidden');titleMask=null;
  $('#hud').classList.remove('hidden');$('#hubTxt').textContent='Hub';
  setupRide(ri,false);
  buildCard();
  ride.hudBottom=hudBottom();
  // rebuild now the card's height is known, so window things stay clear of it
  buildWorld(ri,ride.seed,ride.card);segCache.clear();planExtras();
  run=newRun();run.t0=T;mode='play';
  rainRate=WX[legAt(1).wx].rain;
  for(let i=0;i<dens.length;i++)dens[i]=Math.max(dens[i],0.85);
  breathT=3;cv.focus({preventScroll:true});
  if(!kb.x){kb.x=W/2;kb.y=H*0.62}
  if(save.rides===0){hintStage=1;setTimeout(()=>{if(hintStage===1)toast(matchMedia('(pointer:coarse)').matches?'Drag your finger to wipe the glass':'Drag to wipe the glass (or hold Space)',2600)},700)}
  sfx.bell();updateCardHead();
}
function fmtLeg(){const lg=legAt(cam+W/2);return THEMES[lg.theme].name+(lg.wx==='snow'?' · snow':'')}
function buildCard(){
  const box=$('#grid');box.innerHTML='';
  ride.card.forEach((k,i)=>{
    const el=document.createElement('button');el.className='cell';el.dataset.k=k;el.dataset.i=i;el.setAttribute('aria-label',labelOf(k));
    el.appendChild(iconFor(k));const sp=document.createElement('span');sp.textContent=labelOf(k);el.appendChild(sp);
    el.onclick=()=>toast(labelOf(k)+(ride.marked[k]?' ✓':''),1400);
    box.appendChild(el);
  });
}
function updateCardHead(){
  const n=world.stops.length,done=world.stops.filter(s=>s.done).length;
  $('#rname').textContent=ROUTES[routeIdx].name+' · '+fmtLeg();
  const dots=$('#dots');if(dots.childElementCount!==n){dots.innerHTML='';for(let i=0;i<n;i++)dots.appendChild(document.createElement('i'))}
  [...dots.children].forEach((d,i)=>d.className=i<done?'d':(i===done?'n':''));
  $('#fares').textContent=ride.fares;
  const p=clamp(cam/Math.max(1,world.len-W),0,1);$('#prog').style.width=(p*100)+'%';
}
function labelOf(k){return k==='sign'?('“'+ride.signWord+'” sign'):(TARGETS[k]?TARGETS[k].label:RARES[k].label)}
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function markSquare(k){
  ride.marked[k]=true;const i=ride.card.indexOf(k);ride.fares+=1;run.marks.push({k,t:Math.round(T-run.t0)});
  const el=$('#grid .cell[data-k="'+k+'"]');if(el){el.classList.add('got','pop');setTimeout(()=>el.classList.remove('pop'),600)}
  let newLines=0;
  LINES.forEach((ln,li)=>{if(!ride.lines[li]&&ln.every(j=>ride.marked[ride.card[j]])){ride.lines[li]=true;newLines++;ln.forEach(j=>{const c=$('#grid .cell[data-i="'+j+'"]');if(c)c.classList.add('line')})}});
  const full=ride.card.every(q=>ride.marked[q]);
  ride.fares+=3*newLines;
  if(full){ride.fares+=10;toast('FULL HOUSE! +'+(10+3*newLines+1)+' fares',2600,true);sfx.full()}
  else if(newLines){toast((newLines>1?newLines+' lines!':'Line!')+' +'+3*newLines+' fares',2000,true);sfx.line()}
  updateCardHead();
}
function visOf(b){
  const [x,y,w,h]=b;const x0=clamp(Math.floor(x/CELL),0,GW-1),x1=clamp(Math.ceil((x+w)/CELL),0,GW-1),y0=clamp(Math.floor(y/CELL),0,GH-1),y1=clamp(Math.ceil((y+h)/CELL),0,GH-1);
  let s=0,n=0;const st=Math.max(1,Math.floor((x1-x0)/12));for(let cy=y0;cy<=y1;cy+=st)for(let cx=x0;cx<=x1;cx+=st){s+=Math.min(1,dens[cy*GW+cx]);n++}
  return 1-s/Math.max(1,n);
}
function screenBox(t){const b=thingBox(t);return [b[0]-cam,b[1],b[2],b[3]]}
function addRing(b,t){const cx=b[0]+b[2]/2,cy=b[1]+b[3]/2,rad=Math.max(b[2],b[3])*0.62+8;const rg={wx:cx+cam,y:cy,r:rad,t0:T,keep:true,seed:Math.random()*10,t:t&&(t.vx||t.rise)?t:null};rings.push(rg);return rg}
function trySpot(x,y){
  if(mode!=='play'||paused)return;
  run.taps++;if(extrasTap(x,y))return;let best=null,bd=1e9;
  const near=world.things.filter(t=>{const b=screenBox(t);return b[0]<W+40&&b[0]+b[2]>-40});
  const shops=blocksIn(cam-20,cam+W+20).map(b=>b.shop||b.kiosk).filter(s=>s&&!s.isTarget).map(s=>({kind:'sign',box:[s.sx,s.sy,s.sw,s.sh],role:'signdecoy',word:s.word}));
  for(const t of near.concat(shops)){
    if(t.role==='walker'&&!t.react&&false)continue;
    const b=screenBox(t);const pad=Math.max(8,22-Math.min(b[2],b[3])*0.3);
    if(x>=b[0]-pad&&x<=b[0]+b[2]+pad&&y>=b[1]-pad&&y<=b[1]+b[3]+pad){const d=Math.hypot(x-(b[0]+b[2]/2),y-(b[1]+b[3]/2))-(t.role==='target'||t.role==='rare'?8:0);if(d<bd){bd=d;best=t}}
  }
  if(!best)return;
  const b=screenBox(best),v=visOf(b);
  if(best.role==='request'&&!best.found){if(v<0.45){run.foggy++;toast('Too foggy to be sure. Wipe it clearer.');sfx.soft();return}if(ride.req&&ride.req.thing===best)helpRequest(best);return}
  if(best.role==='obus'){const m=world.moments.find(q=>q.bus===best);if(v<0.35)return;best.react=T;best.reactTxt='hi!';if(m&&!m.found)foundMoment(m);else sfx.boop();return}
  if(best.role==='rare'&&!best.found){
    if(v<0.4)return;
    best.found=true;ride.rares.push(best.key);run.rares.push(best.key);ride.fares+=5;save.rare[best.key]=(save.rare[best.key]||0)+1;saveGame();addRing(b,best);
    toast('Rare sighting! '+RARES[best.key].label+' +5',2400);sfx.rare();updateCardHead();return;
  }
  if(best.role==='target'&&!ride.marked[best.key]){
    if(v<0.5){run.foggy++;toast('Too foggy to be sure. Wipe it clearer.');sfx.soft();return}
    const firstTime=!save.seen[best.key];save.seen[best.key]=(save.seen[best.key]||0)+1;saveGame();
    addRing(b,best);markSquare(best.key);sfx.spot(Object.keys(ride.marked).length);
    if(firstTime&&!Object.keys(ride.lines).length)setTimeout(()=>toast('New in your sketchbook: '+(best.key==='sign'?'a neon sign':labelOf(best.key)),1600),900);
    if(hintStage<3)hintStage=3;
    return;
  }
  if(v<0.45)return;
  if(best.role==='decoy'&&best.msg){run.wrong++;toast(best.msg);sfx.nope();best.react=T;best.reactTxt='?';return}
  if(best.role==='signdecoy'){if(ride.card.includes('sign')&&!ride.marked.sign){run.wrong++;toast('That sign says '+best.word+'.');sfx.nope()}return}
  // anything else: say hello. People wave back, animals jump.
  if(best.kind!=='sign'&&(!best.react||T-best.react>1.6)){best.react=T;best.reactTxt=best.type==='person'||best.type==='couple'?pick(Math.random,['hi!','!','oh!','♪']):'!';run.reacts++;sfx.boop()}
}
function ringPts(rg,n){const pts=[];if(rg.t){const b=screenBox(rg.t);rg.wx=b[0]+b[2]/2+cam;rg.y=b[1]+b[3]/2}const x=rg.wx-cam;for(let k=0;k<=n;k++){const a=-Math.PI*0.6+k/n*Math.PI*2.15;const w=1+0.06*Math.sin(a*3+rg.seed)+0.04*Math.sin(a*5+rg.seed*2);pts.push([x+Math.cos(a)*rg.r*w,rg.y+Math.sin(a)*rg.r*w*0.92])}return pts}
function keepRing(rg){if(T-rg.t0>2.5)return;const p=clamp((T-rg.t0)/0.45,0,1);const pts=ringPts(rg,48);const m=Math.floor(p*48);
  for(let k=0;k<=m;k++){const [x,y]=pts[k];const cx=Math.round(x/CELL),cy=Math.round(y/CELL);if(cx>=0&&cx<GW&&cy>=0&&cy<GH){const i=cy*GW+cx;dens[i]=Math.min(dens[i],0.08)}}}

function updateBus(dt){
  const ACC=SEGW/5;
  if(mode==='title'){cam+=vel*dt;return}
  if(mode==='play'){
    const cruise=SEGW/6.5*(1-0.1*upg('slow'))*(settings.gentle?0.85:1);
    const st=world.stops.find(s=>!s.done);
    if(ride.wait>0){ride.wait-=dt;vel=0;if(ride.wait<=0){st.done=true;sfx.bell();updateCardHead()}}
    else{
      let target=cruise;
      if(st){const d=st.x-W/2-cam;target=d<0?cruise:Math.min(cruise,Math.sqrt(2*ACC*Math.max(0,d))+4);
        if(d<-SEGW*0.5){st.done=true;updateCardHead()}else if(d<=2){cam=st.x-W/2;vel=0;ride.wait=st.dur;sfx.ding();sfx.doors();toast('Stop: '+st.name,1500);updateCardHead();return}}
      vel+=clamp(target-vel,-ACC*dt*1.4,ACC*dt);
    }
    cam+=vel*dt;
    if(cam>=world.len-W){endRide()}
  }
  if(mode==='ending'){cam+=vel*dt;vel=Math.max(0,vel-SEGW*0.3*dt);endT+=dt;if(endT>1.4)showResults()}
}
function endRide(){mode='ending';ride.req=null;showReq();endT=0;sfx.bell();for(const rg of rings)rg.keep=false}
function showResults(){
  mode='result';run.done=true;
  const R0=ROUTES[routeIdx];const sq=Object.keys(ride.marked).length,ln=Object.keys(ride.lines).length;
  save.fares+=ride.fares;save.rides=(save.rides||0)+1;
  const prev=save.routes[R0.id];if(!prev||prev.sq===undefined||sq>prev.sq)save.routes[R0.id]={sq,lines:ln};
  const unlockedNew=routeIdx+1<ROUTES.length&&save.unlocked<routeIdx+2;if(unlockedNew)save.unlocked=routeIdx+2;
  saveGame();logRun();
  $('#resH').textContent=sq===9?'Full house!':(ln?'End of the line':'End of the line');
  $('#resSub').textContent=R0.name+' '+R0.sub+' · '+sq+' of 9 squares · '+ln+' line'+(ln===1?'':'s')+(ride.rares.length?' · '+ride.rares.length+' rare':'')+(unlockedNew?' · '+ROUTES[routeIdx+1].name+' unlocked!':'');
  const g=$('#resGrid');g.innerHTML='';
  ride.card.forEach((k,i)=>{const d=document.createElement('div');d.className='cell'+(ride.marked[k]?' got':'');const inLine=LINES.some((ln2,li)=>ride.lines[li]&&ln2.includes(i));if(inLine)d.classList.add('line');d.appendChild(iconFor(k));const s=document.createElement('span');s.textContent=labelOf(k);d.appendChild(s);g.appendChild(d)});
  const nrare=ride.rares.length;
  $('#resTally').innerHTML='';const row=(a,b)=>{const d=document.createElement('div');const s=document.createElement('span');s.textContent=a;const v=document.createElement('b');v.textContent=b;d.appendChild(s);d.appendChild(v);$('#resTally').appendChild(d)};
  row('Squares stamped ('+sq+' × 1)','+'+sq);if(ln)row('Lines ('+ln+' × 3)','+'+ln*3);if(sq===9)row('Full house','+10');if(nrare)row('Rare sighting'+(nrare>1?'s':'')+' ('+nrare+' × 5)','+'+nrare*5);if(ride.moments.length)row('Moments caught ('+ride.moments.length+')','+'+ride.moments.reduce((a,k)=>a+MOMENTS[k].fares,0));if(ride.helped)row('Passengers helped ('+ride.helped+' × 4)','+'+ride.helped*4);
  $('#resCoin').textContent='+'+ride.fares+' fares · you have '+save.fares;
  $('#hud').classList.add('hidden');
  $('#resAgain').textContent=unlockedNew?'Ride the '+ROUTES[routeIdx+1].name:'Ride again';
  $('#resAgain').onclick=()=>{closeModal('#result');startRoute(unlockedNew?routeIdx+1:routeIdx)};
  openModal('#result');
}
function openBook(){
  const grid=$('#bookGrid');grid.innerHTML='';let seen=0;
  const mkCard=(k,count,label)=>{const d=document.createElement('div');d.className='bk'+(count?'':' unk');d.appendChild(iconFor(k,!count));
    const s=document.createElement('span');s.textContent=count?label:'???';d.appendChild(s);const c=document.createElement('small');c.textContent=count?('Seen '+count+(count>1?' times':' time')):'Not spotted yet';d.appendChild(c);return d};
  for(const k of TKEYS){const n=save.seen[k]||0;if(n)seen++;grid.appendChild(mkCard(k,n,k==='sign'?'Neon sign':TARGETS[k].label))}
  const rg=$('#rareGrid');rg.innerHTML='';let rs=0;
  for(const k in RARES){const n=save.rare[k]||0;if(n)rs++;rg.appendChild(mkCard(k,n,RARES[k].label))}
  const mg=$('#momGrid');mg.innerHTML='';const sm=save.moments||{};
  for(const k in MOMENTS){const n=sm[k]||0;const d=document.createElement('div');d.className='bk'+(n?'':' unk');d.appendChild(momentIcon(k,!n));const s=document.createElement('span');s.textContent=n?MOMENTS[k].label:'???';d.appendChild(s);const c=document.createElement('small');c.textContent=n?('Seen '+n+(n>1?' times':' time')):'Not caught yet';d.appendChild(c);mg.appendChild(d)}
  $('#helpedTxt').textContent=(save.helped?'You have helped '+save.helped+' passenger'+(save.helped>1?'s':'')+' find someone.':'Passengers behind you sometimes ask you to look out for someone. Help them for extra fares.');
  $('#bookSub').textContent=seen+' of '+TKEYS.length+' things · '+rs+' of '+Object.keys(RARES).length+' rare sightings';
  paused=true;openModal('#book');$('#book .card2').scrollTop=0;
}
function openDepot(){
  $('#depFares').textContent=save.fares;
  const ul=$('#upList');ul.innerHTML='';
  for(const u of UPGRADES){const lv=upg(u.k),max=u.costs.length;const row=document.createElement('div');row.className='shop';
    const info=document.createElement('div');info.innerHTML='<b></b><small></small><i class="pips"></i>';info.querySelector('b').textContent=u.name;info.querySelector('small').textContent=u.desc;
    const pips=info.querySelector('.pips');for(let i=0;i<max;i++){const p=document.createElement('u');if(i<lv)p.className='on';pips.appendChild(p)}
    const b=document.createElement('button');b.className='btn buy';
    if(lv>=max){b.textContent='Maxed';b.disabled=true}else{const c=u.costs[lv];b.textContent=c+' fares';b.disabled=save.fares<c;b.onclick=()=>{if(save.fares<c)return;save.fares-=c;save.upg[u.k]=lv+1;saveGame();sfx.buy();applyUpgrades();openDepot()}}
    row.appendChild(info);row.appendChild(b);ul.appendChild(row)}
  const sl=$('#styleList');sl.innerHTML='';
  for(const s of STYLES){const own=save.styles.includes(s.k),on=save.style===s.k;const row=document.createElement('div');row.className='shop';
    const sw=document.createElement('span');sw.className='swatch sw-'+s.k;
    const info=document.createElement('div');info.innerHTML='<b></b><small></small>';info.querySelector('b').textContent=s.name;info.querySelector('small').textContent=s.desc;
    const b=document.createElement('button');b.className='btn buy';
    if(on){b.textContent='Using';b.disabled=true}else if(own){b.textContent='Use';b.onclick=()=>{save.style=s.k;saveGame();applyStyle();openDepot()}}
    else{b.textContent=s.cost+' fares';b.disabled=save.fares<s.cost;b.onclick=()=>{if(save.fares<s.cost)return;save.fares-=s.cost;save.styles.push(s.k);save.style=s.k;saveGame();sfx.buy();applyStyle();openDepot()}}
    row.appendChild(sw);row.appendChild(info);row.appendChild(b);sl.appendChild(row)}
  if(mode==='title')$('#fareTxt').textContent=save.fares;
  paused=true;if(!$('#result').classList.contains('hidden'))$('#result').classList.add('under');if($('#depot').classList.contains('hidden'))openModal('#depot');
}
function applyUpgrades(){resize()}
function applyStyle(){document.documentElement.dataset.style=save.style;buildFrame()}
