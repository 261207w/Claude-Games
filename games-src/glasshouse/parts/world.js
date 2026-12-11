/* ---------- the street outside: one long world that scrolls past the window ---------- */
const THEMES={
  high:{name:'High Street',words:['CHIPS','NOODLES','LAUNDRY','PIZZA','BOOKS','KEBAB','CAFE','SALON','VIDEO','BAKERY','FLORIST','BAR'],
    neon:['#ff4f6d','#4fd8ff','#7dff9a','#ffd24f','#c98bff','#ff9a4f'],brick:['#2a2330','#222a3a','#2c2a2b','#1f2b2f','#31262b','#2a2f25'],
    glow:['#ffd99a','#bfe6ff','#ffc6d3','#d9ffd2','#fff0c0','#ffe0b0'],names:['Albert Road','Mill Lane','Oak Parade','Kingsway','Elm Grove','Station Hill']},
  market:{name:'Night Market',words:['FRUIT','FISH','FLOWERS','CHEESE','BREAD','TEA','SPICES','RECORDS','DUMPLINGS'],
    neon:['#ffd24f','#ff9a4f','#7dff9a','#ff4f6d'],brick:['#2b2620','#2a2a22','#30282a','#24282e'],
    glow:['#ffe2a0','#ffd08a','#fff0c8','#ffd9b0'],names:['Market Row','Corn Exchange','Cheapside','Hay Lane'],stalls:true,bulbs:true},
  theatre:{name:'Theatre Row',words:['THEATRE','CINEMA','TICKETS','JAZZ','OPERA','COMEDY','BALLET','MUSICAL'],
    neon:['#ffcf4f','#ff6f8f','#ffffff','#ff9a4f','#c98bff'],brick:['#2a1f26','#2b2232','#24202c','#30242a'],
    glow:['#ffd9a0','#ffc8b0','#ffe8c0'],names:['Drury Street','Palace Square','Gaiety Lane','Royal Parade'],marquee:true},
  seafront:{name:'Seafront',words:['ARCADE','ICE CREAM','ROCK','CHIPS','DONUTS','PIER','TEA HUT'],
    neon:['#4fd8ff','#ff6fd0','#7dff9a','#ffd24f'],brick:['#2c3b48'],glow:['#bfe6ff','#ffd6f0','#d0fff0','#fff0c0'],
    names:['Marine Parade','The Promenade','Pier Approach','Esplanade'],sea:true}
};
// a route is a list of legs: [theme, weather, segments]
const ROUTES=[
  {id:'n1',name:'N1',sub:'Town Centre',legs:[['high','drizzle',5],['market','rain',5],['theatre','rain',5],['high','downpour',4]]},
  {id:'n2',name:'N2',sub:'Seafront',legs:[['high','rain',4],['seafront','drizzle',6],['market','downpour',5],['theatre','rain',5]]},
  {id:'n3',name:'N3',sub:'First Snow',legs:[['market','snow',5],['high','snow',5],['seafront','snow',5],['theatre','snow',5]]}
];
const WX={drizzle:{rain:3,lines:40},rain:{rain:6,lines:80},downpour:{rain:11,lines:150},snow:{rain:0,lines:0,snow:true}};
const COATS=['#3c4a5c','#5a3d4a','#2f4f4f','#6b5b4b','#41395c','#767b84','#244055','#5c3030','#4a5a3a','#5b4b6b'];
const SKINS=['#f1c9a5','#d9a47a','#a86f45','#7a4a2c','#e8b896','#5a3820'];
const HAIRS=['#17110c','#3a2a1a','#6a4a2a','#c9b27a','#8a8a8a','#2a1a12','#a0522d'];

const TARGETS={
  redumb:{label:'Red umbrella',where:'pave',ok:(t,w)=>w!=='snow',make:()=>({type:'person',umb:'#e8363b'}),
    decoys:[[{umb:'#3c7be6'},'That umbrella is blue.'],[{umb:'#e8c23a'},'That umbrella is yellow.'],[{umb:'#25292f'},'That umbrella is black.'],[{umb:'#2fae6a'},'That umbrella is green.']]},
  yellowcoat:{label:'Yellow raincoat',where:'pave',make:()=>({type:'person',coat:'#f2c12e',hood:true}),
    decoys:[[{coat:'#e8792e',hood:true},'That raincoat is orange.'],[{coat:'#9fd13b',hood:true},'That raincoat is green.']]},
  dog:{label:'Dog on a walk',where:'pave',make:r=>({type:'person',dog:pick(r,['#c58a4a','#e8e0d0','#3a2a20','#8a6a4a'])}),decoys:[[{bag:'#d9d2c3'},'Just shopping bags.']]},
  balloon:{label:'Red balloon',where:'pave',make:()=>({type:'person',kid:true,balloon:'#ff3b4f'}),
    decoys:[[{kid:true,balloon:'#46a3ff'},'That balloon is blue.'],[{kid:true,balloon:'#ffd23b'},'That balloon is yellow.']]},
  wave:{label:'Someone waving',where:'pave',make:()=>({type:'person',wave:true}),decoys:[]},
  tophat:{label:'Top hat',where:'pave',make:()=>({type:'person',hat:'top'}),decoys:[[{hat:'beanie'},'That is a woolly hat.'],[{hat:'cap'},'That is a flat cap.']]},
  cat:{label:'Cat in a window',where:'window',ok:t=>t!=='seafront',make:()=>({type:'cat'}),decoys:[[{type:'plant'},'That is a pot plant.'],[{type:'tlamp'},'That is a lamp.']]},
  bike:{label:'Parked bike',where:'pave',make:r=>({type:'bike',col:pick(r,['#4fd1c5','#ff6b6b','#f5f5f5','#ffcf4a'])}),decoys:[]},
  sign:{label:'Neon sign',where:'sign'},
  fox:{label:'A fox',where:'pave',move:0.5,make:()=>({type:'fox'}),decoys:[[{type:'pcat'},'That is a cat.']]},
  busker:{label:'Busker with a guitar',where:'pave',make:()=>({type:'person',guitar:true}),decoys:[]},
  phone:{label:'Someone on their phone',where:'pave',make:()=>({type:'person',phone:true}),decoys:[]},
  couple:{label:'Two under one umbrella',where:'pave',ok:(t,w)=>w!=='snow',make:r=>({type:'couple',umb:pick(r,['#e8e0d0','#8a5ad0','#2fae6a'])}),decoys:[]},
  taxi:{label:'Taxi with its light on',where:'road',move:1,make:()=>({type:'car',taxi:true,col:'#f2c12e'}),decoys:[[{type:'car',col:'#b9bec4'},'Just a car.'],[{type:'car',col:'#f2c12e',taxi:false},'That taxi has no light on.']]},
  cyclist:{label:'Cyclist',where:'road',move:1.2,make:r=>({type:'cyclist',coat:pick(r,['#ff6b3d','#3dd6ff','#c9ff3d'])}),decoys:[]},
  gull:{label:'Seagull',where:'rail',ok:t=>t==='seafront',make:()=>({type:'gull'}),decoys:[[{type:'pigeon'},'That is a pigeon.']]},
  snowman:{label:'Snowman',where:'pave',ok:(t,w)=>w==='snow',make:()=>({type:'snowman'}),decoys:[]},
  paper:{label:'Reading a newspaper',where:'pave',make:()=>({type:'person',paper:true}),decoys:[]}
};
const TKEYS=Object.keys(TARGETS);
const RARES={
  owl:{label:'Owl on a lamppost',ok:()=>true},
  ghost:{label:'Ghost in a window',ok:t=>t!=='seafront'},
  dancer:{label:'Dancing in the rain',ok:(t,w)=>w!=='snow'},
  lostballoon:{label:'Runaway balloon',ok:()=>true},
  dolphin:{label:'Leaping dolphin',ok:t=>t==='seafront'},
  robin:{label:'Robin in the snow',ok:(t,w)=>w==='snow'}
};

const L={};let SEGW=600;
const world={blocks:[],endX:0,segs:new Map(),things:[],legs:[],len:0,stops:[],sched:{},r:null,signWords:{}};
function layoutLines(){L.shopTop=H*0.47;L.pav0=H*0.655;L.kerb=H*0.715;L.lane1=lerp(L.kerb+U,H,0.3);L.lane2=lerp(L.kerb+U,H,0.72);L.horizon=H*0.40}
function legAt(x){let a=0;for(const lg of world.legs){a+=lg.n*SEGW;if(x<a)return lg}return world.legs[world.legs.length-1]}
function segIndexLeg(i){return legAt(i*SEGW+1)}

function personBase(r,wx){
  return {type:'person',coat:pick(r,COATS),skin:pick(r,SKINS),hair:pick(r,HAIRS),ph:r()*6.28,
    umb:(wx!=='snow'&&r()<0.28)?pick(r,['#25292f','#3a3f48','#1d2c44']):null,hat:r()<(wx==='snow'?0.4:0.18)?pick(r,['beanie','cap']):null,bag:r()<0.15?'#cfc6b3':null};
}

/* build a route's world: legs, bus stops and where each bingo item will turn up */
function buildWorld(ri,seed,card){
  const R0=ROUTES[ri];world.r=rng(seed);const r=world.r;
  world.blocks=[];world.endX=-6*U;world.segs.clear();world.things=[];world.signWords={};world.rare=null;
  world.legs=R0.legs.map(([theme,wx,n])=>({theme,wx,n,name:pick(r,THEMES[theme].names)}));
  world.nseg=world.legs.reduce((a,l)=>a+l.n,0);world.len=world.nseg*SEGW;
  // bus stops: the middle of each leg, plus the end
  world.stops=[];let a=0;
  for(const lg of world.legs){world.stops.push({x:(a+Math.floor(lg.n/2)+0.5)*SEGW,name:lg.name,dur:6,done:false});a+=lg.n}
  // schedule: each card item appears in 2 segments where it fits (never segment 0, so you have a moment)
  world.sched={};
  for(const k of card){
    const ok=[];for(let i=1;i<world.nseg;i++){const lg=segIndexLeg(i);const T=TARGETS[k];if(!T.ok||T.ok(lg.theme,lg.wx))ok.push(i)}
    shuffle(r,ok);const picks=[];for(const i of ok){if(picks.every(p=>Math.abs(p-i)>2))picks.push(i);if(picks.length>=2)break}
    if(picks.length<2&&ok.length)picks.push(ok.find(i=>!picks.includes(i)));
    for(const i of picks)if(i!==undefined)(world.sched[i]=world.sched[i]||[]).push(k);
  }
  // one or two rare sightings
  const nr=1+(r()<0.35+0.15*(upg('lucky'))?1:0);world.rares=[];
  for(let k=0;k<nr;k++){const i=2+Math.floor(r()*(world.nseg-3));const lg=segIndexLeg(i);const rp=Object.keys(RARES).filter(q=>RARES[q].ok(lg.theme,lg.wx)&&!world.rares.some(x=>x.key===q));if(rp.length)world.rares.push({seg:i,key:pick(r,rp)})}
}
function extendBlocks(toX){
  const r=world.r;
  while(world.endX<toX){
    const x=world.endX,lg=legAt(Math.max(0,x)+1),TH=THEMES[lg.theme],segI=Math.floor(Math.max(0,x)/SEGW);
    if(TH.sea){
      const w=(22+r()*14)*U;const b={x,w,sea:true,theme:lg.theme,wx:lg.wx};
      if(r()<0.7){b.kiosk={x:x+(4+r()*(w/U-18))*U,w:(13+r()*4)*U,neon:pick(r,TH.neon),glow:pick(r,TH.glow),stripe:pick(r,['#c9475a','#3a7ac9','#3ab08a','#d9a03a']),word:null}}
      world.blocks.push(b);world.endX+=w;
    }else{
      const bw=(17+r()*13)*U;
      const b={x,w:bw,col:pick(r,TH.brick),top:H*(r()<0.35?0.03+r()*0.12:-0.05),theme:lg.theme,wx:lg.wx,windows:[]};
      const floorH=9*U,ww=3.6*U,wh=5.2*U;const cols=Math.max(1,Math.floor((bw-2.4*U)/(6.2*U)));const gap=(bw-cols*ww)/(cols+1);
      for(let fy=L.shopTop-3*U-wh;fy>b.top+1.5*U;fy-=floorH)for(let c=0;c<cols;c++){const lit=r()<0.58;
        b.windows.push({x:x+gap+c*(ww+gap),y:fy,w:ww,h:wh,lit,col:lit?pick(r,['#f7c77a','#f3b862','#ffe2a8','#e9d29a','#9cc7ff']):'#0e151e',curtain:r()<0.35?pick(r,['#7a2f3a','#2f5a7a','#6a5a2a']):null,used:false})}
      b.shop={x:x+0.6*U,w:bw-1.2*U,neon:pick(r,TH.neon),glow:pick(r,TH.glow),awning:r()<0.5?pick(r,['#7a2f2f','#2f5a4a','#2f3f6a','#6a4a2a']):null,door:r()<0.5?0:1,word:null};
      if(TH.stalls&&r()<0.55)b.stall={x:x+(2+r()*(bw/U-16))*U,w:(12+r()*3)*U,c1:pick(r,['#c9475a','#3a7ac9','#3ab08a','#d9a03a','#8a4ac9']),fruit:[pick(r,['#ff6a3d','#ffd23b','#7ad13b','#d13b5a']),pick(r,['#ff6a3d','#ffd23b','#7ad13b','#8a3bd1'])]};
      world.blocks.push(b);world.endX+=bw;
    }
    const b=world.blocks[world.blocks.length-1];
    // shop words: a scheduled "sign" segment gets the card's word on its first shop
    const s=b.shop||b.kiosk;
    if(s){
      const want=(world.sched[segI]||[]).includes('sign')&&!world.signWords[segI]&&s.x>segI*SEGW+20&&s.x+s.w<(segI+1)*SEGW-20;
      if(want){s.word=ride.signWord;world.signWords[segI]=true;s.isTarget=true}
      else{const ws=TH.words.filter(w=>w!==ride.signWord);s.word=pick(r,ws)}
      g_measure.font='800 '+(3*U)+'px ui-rounded,system-ui,sans-serif';const tw=g_measure.measureText(s.word).width;
      if(b.kiosk){s.top=L.pav0-15*U;s.sw=Math.min(s.w+2*U,tw+2.4*U);s.sx=s.x+(s.w-s.sw)/2;s.sh=4*U;s.sy=s.top-s.sh-0.4*U}
      else{s.sw=Math.min(s.w-1.6*U,tw+3.2*U);s.sx=s.x+(s.w-s.sw)/2;s.sy=L.shopTop+0.6*U;s.sh=(TH.marquee?5.2:4.4)*U}
    }
    if(r()<0.55)b.lamp={x:b.x+(3+r()*(b.w/U-6))*U,y:Math.min(L.kerb-27*U,L.shopTop+2*U),col:pick(r,['#ffcf86','#ffe1b0','#cfe8ff'])};
  }
}
function blocksIn(x0,x1){return world.blocks.filter(b=>b.x<x1&&b.x+b.w>x0)}

/* people and things for one segment, made the first time it comes near the window */
function populate(i){
  const seg={i,x0:i*SEGW,things:[]};world.segs.set(i,seg);
  const lg=segIndexLeg(i),TH=THEMES[lg.theme],r=rng((ride.seed^(i*7919))>>>0),wx=lg.wx;
  extendBlocks((i+2)*SEGW);
  const bl=blocksIn(seg.x0,seg.x0+SEGW);
  const things=seg.things,x0=seg.x0;
  const feetY=()=>lerp(L.pav0+0.8*U,L.kerb-0.4*U,r());
  const add=(props,x,y,role,extra)=>{const t=Object.assign(personBase(r,wx),props,{x,y,role,ph:r()*6.28},extra||{});t.s=10*U*lerp(0.94,1.06,(y-L.pav0)/(L.kerb-L.pav0));things.push(t);return t};
  const spacing=6.4*U,m=3*U;const slots=[];for(let sx=x0+m;sx<x0+SEGW-m;sx+=spacing)slots.push(sx+(r()-0.5)*1.6*U);shuffle(r,slots);
  const wins=[];for(const b of bl)if(b.windows)for(const w of b.windows)if(w.lit&&!w.curtain&&!w.used&&w.x>=x0&&w.x+w.w<=x0+SEGW&&w.y>ride.hudBottom+U)wins.push(w);shuffle(r,wins);
  const laneFor=()=>r()<0.5?[L.lane1,1]:[L.lane2,-1];
  const rail=L.pav0-4.2*U;
  for(const key of (world.sched[i]||[])){
    const T=TARGETS[key];
    if(key==='sign'){const s=bl.map(b=>b.shop||b.kiosk).find(s=>s&&s.isTarget&&s.x>=x0-1&&s.x<x0+SEGW);if(s)things.push({kind:'sign',shop:s,box:[s.sx,s.sy,s.sw,s.sh],x:s.sx+s.sw/2,y:s.sy+s.sh,role:'target',key,static:true});continue}
    if(T.where==='window'){const w=wins.pop();if(!w)continue;w.used=true;things.push({type:'cat',x:w.x+w.w/2,y:w.y+w.h,win:w,role:'target',key,ph:r()*6.28,s:w.w});
      for(let d=0;d<2&&wins.length;d++){const dw=wins.pop();dw.used=true;const [p,msg]=pick(r,T.decoys);things.push(Object.assign({x:dw.x+dw.w/2,y:dw.y+dw.h,win:dw,role:'decoy',msg,s:dw.w,ph:r()*6.28},p))}continue}
    if(T.where==='road'){const [ly,dir]=laneFor();const t=Object.assign({x:x0+SEGW*(0.3+r()*0.5),y:ly,role:'target',key,ph:r()*6.28,dir,s:10*U},T.make(r));t.vx=-dir*SEGW/(14/T.move)*0.4;if(t.type==='cyclist'){t.vx=SEGW/9;t.dir=1}things.push(t);
      for(const [p,msg] of T.decoys.slice(0,2))if(r()<0.6){const [ly2,d2]=laneFor();const dd=Object.assign({x:x0+r()*SEGW,y:ly2,role:'decoy',msg,dir:d2,s:10*U,ph:r()*6.28},p);dd.vx=-d2*SEGW/10;things.push(dd)}continue}
    if(T.where==='rail'){things.push(Object.assign({x:x0+lerp(m,SEGW-m,r()),y:rail-0.2*U,role:'target',key,ph:r()*6.28,s:10*U},T.make(r)));
      for(let d=0;d<2;d++){const [p,msg]=pick(r,T.decoys);things.push(Object.assign({x:x0+lerp(m,SEGW-m,r()),y:rail-0.2*U,role:'decoy',msg,s:10*U,ph:r()*6.28},p))}continue}
    const sx=slots.pop();if(sx===undefined)continue;
    const t=add(T.make(r),sx,feetY(),'target',{key});if(T.move)t.vx=(r()<0.5?-1:1)*SEGW/(22/T.move);
    const nd=T.decoys.length?(1+(r()<0.5?1:0)):0;
    for(let d=0;d<nd;d++){const dx=slots.pop();if(dx===undefined)break;const [p,msg]=pick(r,T.decoys);add(Object.assign({},p),dx,feetY(),'decoy',{msg,umb:p.umb||null,hat:p.hat||null})}
  }
  // decoys for card items even where the real one isn't (keeps you honest)
  for(const k of ride.card){const T=TARGETS[k];if(T.decoys&&T.decoys.length&&T.where==='pave'&&r()<0.25){const dx=slots.pop();if(dx!==undefined){const [p,msg]=pick(r,T.decoys);add(Object.assign({},p),dx,feetY(),'decoy',{msg,umb:p.umb||null,hat:p.hat||null})}}}
  // rare sighting
  for(const rr of world.rares)if(rr.seg===i){
    const k=rr.key;let t=null;const lamp=bl.map(b=>b.lamp).find(l=>l&&l.x>x0&&l.x<x0+SEGW);
    if(k==='owl'&&lamp)t={type:'owl',x:lamp.x,y:lamp.y-0.5*U,s:10*U};
    else if(k==='ghost'&&wins.length){const w=wins.pop();w.used=true;t={type:'ghost',x:w.x+w.w/2,y:w.y+w.h,win:w,s:w.w}}
    else if(k==='dancer'){const sx=slots.pop();if(sx!==undefined){t=Object.assign(personBase(r,wx),{type:'person',dance:true,x:sx,y:feetY(),umb:null});t.s=10*U}}
    else if(k==='lostballoon')t={type:'lostballoon',x:x0+SEGW*(0.3+r()*0.4),y:L.kerb,y0:L.kerb,s:10*U,col:pick(r,['#ff3b4f','#ffd23b','#46a3ff','#c98bff']),rise:true};
    else if(k==='dolphin')t={type:'dolphin',x:x0+SEGW*(0.3+r()*0.4),y:lerp(L.horizon,L.pav0-4*U,0.55),s:10*U};
    else if(k==='robin'){const sx=slots.pop();if(sx!==undefined)t={type:'robin',x:sx,y:feetY(),s:10*U}}
    if(t){t.role='rare';t.key=k;t.ph=t.ph||r()*6.28;things.push(t)}
  }
  // window life
  for(const w of wins)if(r()<0.16){w.used=true;things.push({x:w.x+w.w/2,y:w.y+w.h,win:w,role:'extra',s:w.w,ph:r()*6.28,type:r()<0.5?'plant':'tlamp'})}
  // bus stop crowd
  const st=world.stops.find(s=>s.x>=x0&&s.x<x0+SEGW);
  if(st){seg.stop=st;for(let k=0;k<3;k++){const sx=st.x+(k-1)*4.5*U+(r()-0.5)*U;add({},sx,lerp(L.pav0,L.kerb,0.6),'extra',{waiting:true})}}
  const nGen=Math.floor(slots.length*(TH.stalls?0.42:0.5));
  for(let k=0;k<nGen;k++){const sx=slots.pop();if(sx===undefined)break;add({},sx,feetY(),'extra')}
  const nW=1+(r()<0.5?1:0);for(let k=0;k<nW;k++){const t=add({},x0+r()*SEGW,feetY(),'walker');t.vx=(r()<0.5?-1:1)*(18+r()*16)*U/10;if(wx!=='snow')t.umb=r()<0.3?'#25292f':null}
  // ambient traffic
  if(r()<0.5){const [ly,dir]=laneFor();const c=Object.assign({type:'car',col:pick(r,['#b9bec4','#3a4a6a','#7a2a2a','#2a5a4a','#d0d0c8']),x:x0+r()*SEGW,y:ly,dir,s:10*U,ph:0,role:'extra'});c.vx=-dir*SEGW/9;things.push(c)}
  things.sort((a,b)=>a.y-b.y);
  for(const t of things)world.things.push(t);
  world.things.sort((a,b)=>a.y-b.y);
  return seg;
}

/* segment backgrounds: each SEGW wide strip is painted once into its own canvas */
const segCache=new Map();
function segCanvas(i){
  let c=segCache.get(i);if(c)return c;
  if(!world.segs.has(i))populate(i);
  extendBlocks((i+2)*SEGW);
  c=document.createElement('canvas');c.width=Math.ceil(SEGW*DPR);c.height=Math.round(H*DPR);
  renderSeg(c.getContext('2d'),i);segCache.set(i,c);
  for(const k of segCache.keys())if(k<i-2||k>i+3)segCache.delete(k);
  return c;
}
function renderSeg(g,i){
  const x0=i*SEGW,lg=segIndexLeg(i),TH=THEMES[lg.theme],snow=lg.wx==='snow',rr=rng((ride.seed^(i*104729))>>>0);
  g.setTransform(DPR,0,0,DPR,-x0*DPR,0);
  let gr=g.createLinearGradient(0,0,0,L.shopTop);gr.addColorStop(0,'#0a1322');gr.addColorStop(1,'#16263a');g.fillStyle=gr;g.fillRect(x0,0,SEGW,H);
  const bl=blocksIn(x0-2,x0+SEGW+2);
  for(const b of bl){
    if(!b.sea)continue;
    gr=g.createLinearGradient(0,0,0,L.horizon);gr.addColorStop(0,'#0a1322');gr.addColorStop(1,'#1d3048');g.fillStyle=gr;g.fillRect(b.x,0,b.w,L.horizon);
    g.fillStyle='rgba(255,255,255,.7)';for(let k=0;k<b.w/(12*U);k++){g.globalAlpha=0.3+rr()*0.6;g.fillRect(b.x+rr()*b.w,rr()*L.horizon*0.9,1.2,1.2)}g.globalAlpha=1;
    gr=g.createLinearGradient(0,L.horizon,0,L.pav0);gr.addColorStop(0,'#0c1a2c');gr.addColorStop(1,'#08121e');g.fillStyle=gr;g.fillRect(b.x,L.horizon,b.w,L.pav0-L.horizon);
    g.save();g.globalCompositeOperation='lighter';
    for(let k=0;k<b.w/(3*U);k++){const y=lerp(L.horizon,L.pav0,Math.pow(rr(),0.8));const near=(y-L.horizon)/(L.pav0-L.horizon);g.fillStyle='rgba(255,240,200,'+(0.08+rr()*0.18)+')';g.fillRect(b.x+rr()*b.w,y,(1.5+near*5)*U*rr(),Math.max(1,0.25*U))}
    g.restore();
    if(rr()<0.35){const px=b.x+rr()*b.w*0.4,pw=b.w*0.55,py=L.horizon+(L.pav0-L.horizon)*0.25;g.fillStyle='#05080d';g.fillRect(px,py,pw,1.2*U);for(let k=0;k<=pw;k+=3*U)g.fillRect(px+k,py,0.5*U,(L.pav0-L.horizon)*0.25);
      g.save();g.globalCompositeOperation='lighter';const bc=['#ffd24f','#ff6fd0','#4fd8ff','#7dff9a'];for(let k=0;k<pw;k+=1.6*U){const c=bc[(k/(1.6*U)|0)%4];bulb(g,px+k,py-0.4*U-Math.sin(k/pw*Math.PI*4)*0.6*U,0.32*U,c)}g.restore()}
    g.fillStyle='#2a3440';g.fillRect(b.x,L.pav0-4.2*U,b.w,0.45*U);g.fillRect(b.x,L.pav0-2.2*U,b.w,0.3*U);for(let k=b.x;k<b.x+b.w;k+=4*U)g.fillRect(k,L.pav0-4.2*U,0.35*U,4.2*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(b.x,L.pav0-4.5*U,b.w,0.35*U)}
    if(b.kiosk){const s=b.kiosk,top=s.top,bot=L.pav0;
      g.fillStyle='#10161e';g.fillRect(s.x,top,s.w,bot-top);gr=g.createLinearGradient(0,top+2*U,0,bot);gr.addColorStop(0,s.glow);gr.addColorStop(1,shade(s.glow,-0.5));g.fillStyle=gr;g.fillRect(s.x+1.2*U,top+3*U,s.w-2.4*U,(bot-top)*0.45);
      g.fillStyle=s.stripe;g.beginPath();g.moveTo(s.x-U,top+2.6*U);g.lineTo(s.x+s.w/2,top-0.6*U);g.lineTo(s.x+s.w+U,top+2.6*U);g.closePath();g.fill();
      if(snow){g.fillStyle='#e8eef4';g.beginPath();g.moveTo(s.x-U,top+2.2*U);g.lineTo(s.x+s.w/2,top-1.1*U);g.lineTo(s.x+s.w+U,top+2.2*U);g.lineTo(s.x+s.w/2,top-0.4*U);g.fill()}
      g.fillStyle='#121820';g.fillRect(s.sx,s.sy,s.sw,s.sh);neonText(g,s.word,s.sx+s.sw/2,s.sy+s.sh/2,2.8*U,s.neon,s.sw-U)}
  }
  for(const b of bl){
    if(b.sea)continue;const BT=THEMES[b.theme];
    gr=g.createLinearGradient(0,b.top,0,L.shopTop);gr.addColorStop(0,shade(b.col,-0.35));gr.addColorStop(1,b.col);g.fillStyle=gr;g.fillRect(b.x,b.top,b.w,L.pav0-b.top);
    g.fillStyle='rgba(0,0,0,0.35)';g.fillRect(b.x+b.w-1,b.top,1.5,L.pav0-b.top);
    g.fillStyle=shade(b.col,0.15);g.fillRect(b.x,b.top,b.w,0.9*U);g.fillRect(b.x,L.shopTop-1.2*U,b.w,0.8*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(b.x,b.top-0.5*U,b.w,0.6*U);g.fillRect(b.x,L.shopTop-1.6*U,b.w,0.45*U)}
    for(const w of b.windows){
      g.fillStyle='rgba(0,0,0,.4)';g.fillRect(w.x-0.35*U,w.y-0.35*U,w.w+0.7*U,w.h+0.9*U);
      if(w.lit){gr=g.createLinearGradient(0,w.y,0,w.y+w.h);gr.addColorStop(0,w.col);gr.addColorStop(1,shade(w.col,-0.35));g.fillStyle=gr;g.fillRect(w.x,w.y,w.w,w.h);
        g.save();g.globalCompositeOperation='lighter';g.globalAlpha=0.18;gr=g.createRadialGradient(w.x+w.w/2,w.y+w.h/2,0,w.x+w.w/2,w.y+w.h/2,w.w*1.6);gr.addColorStop(0,w.col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(w.x-w.w,w.y-w.h,w.w*3,w.h*3);g.restore();
        if(w.curtain){g.fillStyle=w.curtain;g.fillRect(w.x,w.y,w.w*0.32,w.h);g.fillRect(w.x+w.w*0.68,w.y,w.w*0.32,w.h)}}
      else{g.fillStyle=w.col;g.fillRect(w.x,w.y,w.w,w.h);g.fillStyle='rgba(120,150,190,0.08)';g.fillRect(w.x,w.y,w.w*0.45,w.h)}
      g.fillStyle='rgba(0,0,0,.35)';g.fillRect(w.x+w.w/2-0.15*U,w.y,0.3*U,w.h);g.fillRect(w.x,w.y+w.h*0.45,w.w,0.3*U);
      if(snow){g.fillStyle='#e8eef4';g.fillRect(w.x-0.4*U,w.y+w.h+0.2*U,w.w+0.8*U,0.4*U)}
    }
    const s=b.shop,top=L.shopTop+(BT.marquee?6.4:5.6)*U,bot=L.pav0;
    g.fillStyle='#0b0f14';g.fillRect(s.x,L.shopTop-0.4*U,s.w,bot-L.shopTop+0.4*U);
    gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,s.glow);gr.addColorStop(1,shade(s.glow,-0.45));
    const dw=s.w*0.24,dx=s.door?s.x+s.w-dw-0.8*U:s.x+0.8*U,wx2=s.door?s.x+0.8*U:s.x+dw+1.6*U,ww=s.w-dw-2.4*U;
    g.fillStyle=gr;g.fillRect(wx2,top,ww,bot-top-0.6*U);
    if(BT.marquee){for(let k=0;k<2;k++){const pw=ww*0.28,px=wx2+ww*(0.12+k*0.48),py=top+1.2*U;g.fillStyle=pick(rr,['#7a2f3a','#2f3f7a','#7a6a2f','#2f6a5a']);g.fillRect(px,py,pw,pw*1.4);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(px+pw*0.15,py+pw*0.2,pw*0.7,pw*0.5);g.fillRect(px+pw*0.15,py+pw*1.0,pw*0.7,pw*0.12)}}
    else{g.fillStyle='rgba(0,0,0,0.18)';for(let yy=top+2.5*U;yy<bot-2*U;yy+=2.8*U)g.fillRect(wx2+0.4*U,yy,ww-0.8*U,0.35*U)}
    g.fillStyle='rgba(0,0,0,0.4)';for(let k=1;k<3;k++)g.fillRect(wx2+ww*k/3-0.15*U,top,0.3*U,bot-top);
    g.fillStyle=shade(s.glow,-0.55);g.fillRect(dx,top+0.4*U,dw,bot-top-0.4*U);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(dx+dw*0.1,top+1.2*U,dw*0.8,bot-top-2*U);
    if(s.awning&&!BT.marquee){const ay=top-0.4*U;g.fillStyle=s.awning;g.beginPath();g.moveTo(s.x,ay);g.lineTo(s.x+s.w,ay);g.lineTo(s.x+s.w+0.6*U,ay+3*U);g.lineTo(s.x-0.6*U,ay+3*U);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.18)';for(let k=0;k<s.w;k+=2.4*U){g.beginPath();g.moveTo(s.x+k,ay);g.lineTo(s.x+k+1.2*U,ay);g.lineTo(s.x+k+1.5*U,ay+3*U);g.lineTo(s.x+k+0.3*U,ay+3*U);g.fill()}
      if(snow){g.fillStyle='#e8eef4';g.fillRect(s.x,ay-0.3*U,s.w,0.45*U)}}
    g.fillStyle='#121820';g.fillRect(s.sx,s.sy,s.sw,s.sh);g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=1;g.strokeRect(s.sx+0.5,s.sy+0.5,s.sw-1,s.sh-1);
    if(BT.marquee){g.save();g.globalCompositeOperation='lighter';const step=1.25*U;for(let k=0;k<=s.sw;k+=step){bulb(g,s.sx+k,s.sy,0.28*U,'#ffd98a');bulb(g,s.sx+k,s.sy+s.sh,0.28*U,'#ffd98a')}for(let k=step;k<s.sh;k+=step){bulb(g,s.sx,s.sy+k,0.28*U,'#ffd98a');bulb(g,s.sx+s.sw,s.sy+k,0.28*U,'#ffd98a')}g.restore()}
    neonText(g,s.word,s.sx+s.sw/2,s.sy+s.sh/2,3*U,s.neon,s.sw-1.2*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(s.sx-0.2*U,s.sy-0.45*U,s.sw+0.4*U,0.45*U)}
    if(BT.bulbs){g.save();g.globalCompositeOperation='lighter';const cols=['#ffd24f','#ff6a3d','#7dff9a','#4fd8ff','#ff4f9a'];const y0=L.shopTop-2.5*U;for(let k=0;k<=10;k++){const t=k/10;bulb(g,b.x+t*b.w,y0+Math.sin(t*Math.PI)*3*U,0.32*U,cols[k%5])}g.restore()}
  }
  // pavement
  gr=g.createLinearGradient(0,L.pav0,0,L.kerb);gr.addColorStop(0,snow?'#3a4450':'#222a33');gr.addColorStop(1,snow?'#2c343e':'#1a2028');g.fillStyle=gr;g.fillRect(x0,L.pav0,SEGW,L.kerb-L.pav0);
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;for(let px=Math.ceil(x0/(5*U))*5*U;px<x0+SEGW+2*U;px+=5*U){g.beginPath();g.moveTo(px,L.pav0);g.lineTo(px-1.5*U,L.kerb);g.stroke()}
  if(snow){g.fillStyle='rgba(235,242,248,.35)';for(let k=0;k<SEGW/(10*U);k++){g.beginPath();g.ellipse(x0+rr()*SEGW,lerp(L.pav0,L.kerb,rr()),(1+rr()*3)*U,0.3*U,0,0,7);g.fill()}}
  g.save();g.globalCompositeOperation='lighter';
  for(const b of bl){const s=b.shop||b.kiosk;if(!s)continue;gr=g.createLinearGradient(0,L.pav0,0,L.kerb);gr.addColorStop(0,hexA(s.glow,0.22));gr.addColorStop(1,hexA(s.glow,0));g.fillStyle=gr;g.fillRect(s.x+U,L.pav0,s.w-2*U,L.kerb-L.pav0)}
  g.restore();
  for(const b of bl){const st=b.stall;if(!st)continue;const y=L.pav0+0.6*U,top=y-9*U;
    g.fillStyle='#1a1410';g.fillRect(st.x,top,0.4*U,9*U);g.fillRect(st.x+st.w-0.4*U,top,0.4*U,9*U);g.fillStyle='#3a2a1e';g.fillRect(st.x-0.5*U,y-3.2*U,st.w+U,0.6*U);g.fillStyle='#2a1e15';g.fillRect(st.x,y-2.6*U,st.w,2.6*U);
    for(let k=0;k<st.w-U;k+=0.9*U){g.fillStyle=st.fruit[(k/(0.9*U)|0)%2];g.beginPath();g.arc(st.x+0.8*U+k,y-3.5*U,0.45*U,0,7);g.fill()}
    for(let k=0;k<st.w;k+=2*U){g.fillStyle=(k/(2*U)|0)%2?st.c1:'#e8e0d0';g.fillRect(st.x+k,top-0.4*U,Math.min(2*U,st.w-k),2.2*U)}
    if(snow){g.fillStyle='#e8eef4';g.fillRect(st.x,top-0.7*U,st.w,0.4*U)}
    g.save();g.globalCompositeOperation='lighter';bulb(g,st.x+st.w/2,top+2.4*U,0.5*U,'#ffe0a0');g.restore()}
  // bus stop shelter
  const st=world.stops.find(s=>s.x>=x0-10*U&&s.x<x0+SEGW+10*U);
  if(st){const sx=st.x-8*U,sw=16*U,top=L.pav0-12*U;g.fillStyle='rgba(160,200,230,.12)';g.fillRect(sx,top,sw,12*U);g.fillStyle='#1a222c';g.fillRect(sx-0.3*U,top-0.8*U,sw+0.6*U,0.9*U);g.fillRect(sx,top,0.4*U,12*U);g.fillRect(sx+sw-0.4*U,top,0.4*U,12*U);
    g.fillStyle='#c8323a';g.beginPath();g.arc(sx+sw+2*U,top-2*U,1.6*U,0,7);g.fill();g.fillStyle='#fff';g.font='800 '+(1.3*U)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('BUS',sx+sw+2*U,top-2*U);g.fillStyle='#1a222c';g.fillRect(sx+sw+1.8*U,top-0.4*U,0.4*U,12.4*U);
    g.save();g.globalCompositeOperation='lighter';bulb(g,sx+sw/2,top+0.6*U,0.5*U,'#d8f0ff');g.restore()}
  g.fillStyle=snow?'#d8e0e8':'#4a5560';g.fillRect(x0,L.kerb,SEGW,0.5*U);g.fillStyle='#2a323a';g.fillRect(x0,L.kerb+0.5*U,SEGW,0.5*U);
  const rt=L.kerb+U;gr=g.createLinearGradient(0,rt,0,H);gr.addColorStop(0,'#10161d');gr.addColorStop(1,'#0a0e13');g.fillStyle=gr;g.fillRect(x0,rt,SEGW,H-rt);
  {const rc=document.createElement('canvas');rc.width=Math.ceil((SEGW+40*U)/5);rc.height=Math.ceil(H/5);const q=rc.getContext('2d');q.setTransform(0.2,0,0,0.2,(-x0+20*U)*0.2,0);q.globalCompositeOperation='lighter';
    const a=snow?0.55:1;
    for(const b of bl){const s=b.shop||b.kiosk;if(s){refl(q,s.sx+s.sw/2,rt,s.sw*0.8,H-rt,s.neon,0.34*a,rr);refl(q,s.x+s.w/2,rt,s.w*0.7,(H-rt)*0.6,s.glow,0.1*a,rr)}if(b.lamp)refl(q,b.lamp.x,rt,3*U,H-rt,b.lamp.col,0.38*a,rr)}
    g.save();g.globalCompositeOperation='lighter';g.drawImage(rc,x0-20*U,0,SEGW+40*U,H);g.restore();
    if(!snow){g.strokeStyle='rgba(200,220,240,0.10)';g.lineWidth=1;for(let k=0;k<SEGW/(20*U);k++){g.beginPath();g.ellipse(x0+rr()*SEGW,lerp(rt+2*U,H,rr()),(1+rr()*2.5)*U,(0.25+rr()*0.4)*U,0,0,7);g.stroke()}}
    else{g.fillStyle='rgba(230,238,246,.18)';for(let k=0;k<SEGW/(16*U);k++){g.beginPath();g.ellipse(x0+rr()*SEGW,lerp(rt,H,rr()),(3+rr()*8)*U,(0.5+rr())*U,0,0,7);g.fill()}}}
  g.fillStyle='rgba(230,230,200,0.35)';const ly=lerp(rt,H,0.52);for(let px=Math.floor(x0/(12*U))*12*U;px<x0+SEGW;px+=12*U)g.fillRect(px,ly,6*U,0.55*U);
  for(const b of bl){const l=b.lamp;if(!l)continue;
    g.fillStyle='#0d1116';g.fillRect(l.x-0.35*U,l.y,0.7*U,L.kerb-l.y);g.fillRect(l.x-0.7*U,L.kerb-1.2*U,1.4*U,1.2*U);g.fillRect(l.x-2.2*U,l.y-0.5*U,2.6*U,0.6*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(l.x-2.3*U,l.y-0.85*U,2.8*U,0.35*U)}
    g.fillStyle=l.col;g.beginPath();g.ellipse(l.x-2.4*U,l.y+0.25*U,1.3*U,0.5*U,0,0,7);g.fill()}
}
function bulb(g,x,y,r,c){g.fillStyle=hexA(c,0.25);g.beginPath();g.arc(x,y,r*3,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function refl(g,cx,y0,w,h,col,a,r){for(let k=0;k<5;k++){const ww=w*(0.25+r()*0.5),xx=cx+(r()-0.5)*w*0.5-ww/2;const gr=g.createLinearGradient(0,y0,0,y0+h);gr.addColorStop(0,hexA(col,a));gr.addColorStop(0.6,hexA(col,a*0.35));gr.addColorStop(1,hexA(col,0));g.fillStyle=gr;g.fillRect(xx,y0,ww,h)}}
function neonText(g,word,x,y,size,col,maxW){
  g.save();g.font='800 '+size+'px ui-rounded,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  let tw=g.measureText(word).width;if(maxW&&tw>maxW){g.font='800 '+(size*maxW/tw)+'px ui-rounded,system-ui,sans-serif'}
  g.shadowColor=col;g.shadowBlur=size*0.9;g.fillStyle=col;g.fillText(word,x,y);g.shadowBlur=size*0.3;g.fillText(word,x,y);
  g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.85)';g.globalAlpha=0.7;g.fillText(word,x,y);g.restore();
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;if(amt<0){r*=1+amt;g*=1+amt;b*=1+amt}else{r+=(255-r)*amt;g+=(255-g)*amt;b+=(255-b)*amt}return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
const g_measure=document.createElement('canvas').getContext('2d');
