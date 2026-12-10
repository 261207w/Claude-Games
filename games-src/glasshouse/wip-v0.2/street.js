/* ---------- street ---------- */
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
const ROUTES=[
  {id:'n1',name:'N1',sub:'Town Centre',stops:[['high','drizzle'],['market','rain'],['high','rain'],['theatre','downpour']]},
  {id:'n2',name:'N2',sub:'Seafront',stops:[['high','rain'],['seafront','drizzle'],['market','downpour'],['seafront','rain'],['theatre','rain']]},
  {id:'n3',name:'N3',sub:'First Snow',stops:[['market','snow'],['high','snow'],['seafront','snow'],['theatre','snow'],['high','snow']]}
];
const WX={drizzle:{rain:3,lines:40},rain:{rain:6,lines:80},downpour:{rain:11,lines:150},snow:{rain:0,lines:0,snow:true}};
const COATS=['#3c4a5c','#5a3d4a','#2f4f4f','#6b5b4b','#41395c','#767b84','#244055','#5c3030','#4a5a3a','#5b4b6b'];
const SKINS=['#f1c9a5','#d9a47a','#a86f45','#7a4a2c','#e8b896','#5a3820'];
const HAIRS=['#17110c','#3a2a1a','#6a4a2a','#c9b27a','#8a8a8a','#2a1a12','#a0522d'];

// where: pave | window | sign | road | rail ; ok(theme,wx) limits where it can appear
const TARGETS={
  redumb:{label:'Red umbrella',where:'pave',ok:(t,w)=>w!=='snow',make:()=>({type:'person',umb:'#e8363b'}),
    decoys:[[{umb:'#3c7be6'},'That umbrella is blue.'],[{umb:'#e8c23a'},'That umbrella is yellow.'],[{umb:'#25292f'},'That umbrella is black.'],[{umb:'#2fae6a'},'That umbrella is green.']]},
  yellowcoat:{label:'Yellow raincoat',where:'pave',make:()=>({type:'person',coat:'#f2c12e',hood:true}),
    decoys:[[{coat:'#e8792e',hood:true},'That raincoat is orange.'],[{coat:'#9fd13b',hood:true},'That raincoat is green.']]},
  dog:{label:'Dog on a walk',where:'pave',make:r=>({type:'person',dog:pick(r,['#c58a4a','#e8e0d0','#3a2a20','#8a6a4a'])}),
    decoys:[[{bag:'#d9d2c3'},'Just shopping bags.']]},
  balloon:{label:'Red balloon',where:'pave',make:()=>({type:'person',kid:true,balloon:'#ff3b4f'}),
    decoys:[[{kid:true,balloon:'#46a3ff'},'That balloon is blue.'],[{kid:true,balloon:'#ffd23b'},'That balloon is yellow.']]},
  wave:{label:'Someone waving',where:'pave',make:()=>({type:'person',wave:true}),decoys:[]},
  tophat:{label:'Top hat',where:'pave',make:()=>({type:'person',hat:'top'}),
    decoys:[[{hat:'beanie'},'That is a woolly hat.'],[{hat:'cap'},'That is a flat cap.']]},
  cat:{label:'Cat in a window',where:'window',ok:t=>t!=='seafront',make:()=>({type:'cat'}),
    decoys:[[{type:'plant'},'That is a pot plant.'],[{type:'tlamp'},'That is a lamp.']]},
  bike:{label:'Parked bike',where:'pave',make:r=>({type:'bike',col:pick(r,['#4fd1c5','#ff6b6b','#f5f5f5','#ffcf4a'])}),decoys:[]},
  sign:{label:'',where:'sign'},
  fox:{label:'A fox',where:'pave',move:0.55,make:()=>({type:'fox'}),decoys:[[{type:'pcat'},'That is a cat.']]},
  busker:{label:'Busker with a guitar',where:'pave',make:()=>({type:'person',guitar:true}),decoys:[]},
  phone:{label:'Someone on their phone',where:'pave',make:()=>({type:'person',phone:true}),decoys:[]},
  couple:{label:'Two under one umbrella',where:'pave',ok:(t,w)=>w!=='snow',make:r=>({type:'couple',umb:pick(r,['#e8e0d0','#8a5ad0','#2fae6a'])}),decoys:[]},
  taxi:{label:'Taxi with its light on',where:'road',move:1,make:()=>({type:'car',taxi:true,col:'#f2c12e'}),decoys:[[{type:'car',col:'#b9bec4'},'Just a car.'],[{type:'car',col:'#f2c12e',taxi:false},'That taxi has no light on.']]},
  cyclist:{label:'Cyclist',where:'road',move:1.6,make:r=>({type:'cyclist',coat:pick(r,['#ff6b3d','#3dd6ff','#c9ff3d'])}),decoys:[]},
  gull:{label:'Seagull',where:'rail',ok:t=>t==='seafront',make:()=>({type:'gull'}),decoys:[[{type:'pigeon'},'That is a pigeon.']]},
  snowman:{label:'Snowman',where:'pave',ok:(t,w)=>w==='snow',make:()=>({type:'snowman'}),decoys:[]},
  paper:{label:'Reading a newspaper',where:'pave',make:()=>({type:'person',paper:true}),decoys:[]}
};
const TKEYS=Object.keys(TARGETS);
// rare sightings: never on the ticket, sometimes in the street
const RARES={
  owl:{label:'Owl on a lamppost',ok:()=>true},
  ghost:{label:'Ghost in a window',ok:t=>t!=='seafront'},
  dancer:{label:'Dancing in the rain',ok:(t,w)=>w!=='snow'},
  lostballoon:{label:'Runaway balloon',ok:()=>true},
  dolphin:{label:'Leaping dolphin',ok:t=>t==='seafront'},
  robin:{label:'Robin in the snow',ok:(t,w)=>w==='snow'}
};

let street=null,stop=null,route=null,run=null;
const L={}; // layout lines

function newStop(ri,si){
  const R0=ROUTES[ri],[theme,wx]=R0.stops[si];
  const seed=(Math.random()*1e9)|0,r=rng(seed);
  const n=Math.min(5,3+Math.floor(si*0.75+(ri>0?0.5:0)));
  const pool=shuffle(r,TKEYS.filter(k=>!TARGETS[k].ok||TARGETS[k].ok(theme,wx)));
  // prefer things you have not seen yet, a little
  const keys=pool.slice(0,n);
  const th=THEMES[theme];const words=shuffle(r,th.words.slice());
  const rp=Object.keys(RARES).filter(k=>RARES[k].ok(theme,wx));
  const rare=r()<0.45?pick(r,rp):null;
  const time=Math.round(26+n*8+(settings.gentle?14:0));
  return {seed,ri,si,n:si+1,theme,wx,name:pick(r,th.names),keys,signWord:words[0],words,time,left:time,found:{},rare,rareFound:false,
    stats:{taps:0,wrong:0,foggy:0,wipe:0,t0:0}};
}

function personBase(r){
  return {type:'person',coat:pick(r,COATS),skin:pick(r,SKINS),hair:pick(r,HAIRS),ph:r()*6.28,
    umb:(stop.wx!=='snow'&&r()<0.28)?pick(r,['#25292f','#3a3f48','#1d2c44']):null,hat:r()<(stop.wx==='snow'?0.4:0.18)?pick(r,['beanie','cap']):null,bag:r()<0.15?'#cfc6b3':null};
}

function layoutStreet(){
  const r=rng(stop.seed^0x9e37),TH=THEMES[stop.theme];
  L.shopTop=H*0.47;L.pav0=H*0.655;L.kerb=H*0.715;L.rail=L.pav0;
  if(TH.sea){L.horizon=H*0.40;L.shopTop=H*0.56;}
  L.lane1=lerp(L.kerb+U,H,0.3);L.lane2=lerp(L.kerb+U,H,0.72);
  L.hudBottom=hudBottom();
  const S={buildings:[],shops:[],windows:[],lamps:[],stalls:[],things:[],movers:[],targets:{},cars:[],TH};
  const wordsLeft=stop.words.filter(w=>w!==stop.signWord);
  if(!TH.sea){
    let x=-r()*8*U;
    while(x<W+4*U){
      const bw=(17+r()*13)*U;
      const b={x,w:bw,col:pick(r,TH.brick),top:H*(r()<0.35?0.03+r()*0.12:-0.05)};
      S.buildings.push(b);
      const floorH=9*U,ww=3.6*U,wh=5.2*U;const cols=Math.max(1,Math.floor((bw-2.4*U)/(6.2*U)));
      const gap=(bw-cols*ww)/(cols+1);
      for(let fy=L.shopTop-3*U-wh;fy>b.top+1.5*U;fy-=floorH){
        for(let c=0;c<cols;c++){
          const wx=x+gap+c*(ww+gap);const lit=r()<0.58;
          S.windows.push({x:wx,y:fy,w:ww,h:wh,lit,col:lit?pick(r,['#f7c77a','#f3b862','#ffe2a8','#e9d29a','#9cc7ff']):'#0e151e',curtain:r()<0.35?pick(r,['#7a2f3a','#2f5a7a','#6a5a2a']):null,used:false});
        }
      }
      const sw=bw-1.2*U;
      S.shops.push({x:x+0.6*U,w:sw,word:null,neon:pick(r,TH.neon),glow:pick(r,TH.glow),awning:r()<0.5?pick(r,['#7a2f2f','#2f5a4a','#2f3f6a','#6a4a2a']):null,door:r()<0.5?0:1});
      x+=bw;
    }
  }else{
    // seafront: kiosks along the promenade, sea behind
    let x=(4+r()*10)*U;
    while(x<W-10*U){const kw=(13+r()*5)*U;S.shops.push({x,w:kw,kiosk:true,word:null,neon:pick(r,TH.neon),glow:pick(r,TH.glow),stripe:pick(r,['#c9475a','#3a7ac9','#3ab08a','#d9a03a'])});x+=kw+(14+r()*16)*U}
    if(!S.shops.length)S.shops.push({x:W*0.3,w:14*U,kiosk:true,neon:TH.neon[0],glow:TH.glow[0],stripe:'#c9475a'});
  }
  const vis=S.shops.filter(s=>s.x>8&&s.x+s.w<W-8);
  const tshop=(vis.length?pick(r,vis):S.shops[Math.floor(S.shops.length/2)]);
  let wi=0;
  for(const s of S.shops){s.word=(s===tshop)?stop.signWord:wordsLeft[wi++%wordsLeft.length]}
  for(const s of S.shops){
    g_measure.font='800 '+(3*U)+'px ui-rounded,system-ui,sans-serif';
    const tw=g_measure.measureText(s.word).width;
    if(s.kiosk){s.top=L.pav0-15*U;s.sw=Math.min(s.w+2*U,tw+2.4*U);s.sx=s.x+(s.w-s.sw)/2;s.sh=4*U;s.sy=s.top-s.sh-0.4*U}
    else{s.sw=Math.min(s.w-1.6*U,tw+3.2*U);s.sx=s.x+(s.w-s.sw)/2;s.sy=L.shopTop+0.6*U;s.sh=(TH.marquee?5.2:4.4)*U}
  }
  for(let lx=(8+r()*14)*U;lx<W;lx+=(30+r()*12)*U)S.lamps.push({x:lx,y:Math.min(L.kerb-27*U,L.shopTop+2*U),col:pick(r,['#ffcf86','#ffe1b0','#cfe8ff'])});
  if(TH.stalls){for(let sx=(6+r()*10)*U;sx<W-8*U;sx+=(26+r()*14)*U)S.stalls.push({x:sx,w:(12+r()*4)*U,c1:pick(r,['#c9475a','#3a7ac9','#3ab08a','#d9a03a','#8a4ac9']),fruit:[pick(r,['#ff6a3d','#ffd23b','#7ad13b','#d13b5a']),pick(r,['#ff6a3d','#ffd23b','#7ad13b','#8a3bd1'])]})}
  // pavement slots
  const m=Math.max(6*U,44),spacing=6.2*U;
  const slots=[];for(let sx=m;sx<=W-m;sx+=spacing)slots.push(sx+(r()-0.5)*1.6*U);
  shuffle(r,slots);
  const feetY=()=>lerp(L.pav0+0.8*U,L.kerb-0.4*U,r());
  const things=S.things;
  const add=(props,x,y,role,extra)=>{const t=Object.assign(personBase(r),props,{x,y,role,ph:r()*6.28},extra||{});t.s=10*U*lerp(0.94,1.06,(y-L.pav0)/(L.kerb-L.pav0));things.push(t);return t};
  const okWin=S.windows.filter(w=>w.lit&&!w.curtain&&w.y>L.hudBottom+U&&w.x>10&&w.x+w.w<W-10);
  shuffle(r,okWin);
  const keys=stop.keys.slice();
  for(let k=0;k<keys.length;k++)if(keys[k]==='cat'&&okWin.length<2){keys[k]=TKEYS.find(t=>!keys.includes(t)&&TARGETS[t].where==='pave'&&(!TARGETS[t].ok||TARGETS[t].ok(stop.theme,stop.wx)))}
  stop.keys=keys;
  const laneFor=()=>r()<0.5?[L.lane1,1]:[L.lane2,-1];
  for(const key of keys){
    const T=TARGETS[key];
    if(key==='sign'){S.targets[key]={kind:'sign',shop:tshop,x:tshop.sx+tshop.sw/2,y:tshop.sy+tshop.sh,box:[tshop.sx,tshop.sy,tshop.sw,tshop.sh],role:'target',key};continue}
    if(T.where==='window'){
      const w=okWin.pop();w.used=true;
      const t={type:'cat',x:w.x+w.w/2,y:w.y+w.h,win:w,role:'target',key,ph:r()*6.28,s:w.w};things.push(t);S.targets[key]=t;
      for(let d=0;d<2&&okWin.length;d++){const dw=okWin.pop();dw.used=true;const [p,msg]=pick(r,T.decoys);things.push(Object.assign({x:dw.x+dw.w/2,y:dw.y+dw.h,win:dw,role:'decoy',msg,s:dw.w,ph:r()*6.28},p))}
      continue;
    }
    if(T.where==='road'){
      const [ly,dir]=laneFor();const t=Object.assign({x:W*(0.25+r()*0.5),y:ly,role:'target',key,ph:r()*6.28,dir,s:10*U},T.make(r));
      t.vx=dir*W/(16/T.move);things.push(t);S.targets[key]=t;S.movers.push(t);
      for(const [p,msg] of T.decoys.slice(0,2)){if(r()<0.7){const [ly2,d2]=laneFor();const dd=Object.assign({x:r()*W,y:ly2,role:'decoy',msg,dir:d2,s:10*U,ph:r()*6.28},p);dd.vx=d2*W/(9+r()*5);things.push(dd);S.movers.push(dd)}}
      continue;
    }
    if(T.where==='rail'){
      const t=Object.assign({x:lerp(m,W-m,r()),y:L.rail-0.2*U,role:'target',key,ph:r()*6.28,s:10*U},T.make(r));things.push(t);S.targets[key]=t;
      for(let d=0;d<2;d++){const [p,msg]=pick(r,T.decoys);things.push(Object.assign({x:lerp(m,W-m,r()),y:L.rail-0.2*U,role:'decoy',msg,s:10*U,ph:r()*6.28},p))}
      continue;
    }
    const sx=slots.pop();if(sx===undefined)continue;
    const t=add(T.make(r),sx,feetY(),'target',{key});
    if(T.move){t.vx=(r()<0.5?-1:1)*W/(26/T.move);S.movers.push(t)}
    S.targets[key]=t;
    const nd=T.decoys.length?(1+(r()<0.6?1:0)):0;
    for(let d=0;d<nd;d++){const dx=slots.pop();if(dx===undefined)break;const [p,msg]=pick(r,T.decoys);const dd=add(Object.assign({},p),dx,feetY(),'decoy',{msg,umb:p.umb||null,hat:p.hat||null});if(T.move){dd.vx=(r()<0.5?-1:1)*W/(30/T.move);S.movers.push(dd)}}
  }
  // rare sighting
  if(stop.rare&&!stop.rareFound){
    const k=stop.rare;let t=null;
    if(k==='owl'&&S.lamps.length){const l=pick(r,S.lamps.filter(l=>l.x>20&&l.x<W-20).concat([]))||S.lamps[0];t={type:'owl',x:l.x,y:l.y-0.5*U,s:10*U}}
    else if(k==='ghost'&&okWin.length){const w=okWin.pop();w.used=true;t={type:'ghost',x:w.x+w.w/2,y:w.y+w.h,win:w,s:w.w}}
    else if(k==='dancer'){const sx=slots.pop();if(sx!==undefined){t=Object.assign(personBase(r),{type:'person',dance:true,x:sx,y:feetY(),umb:null});t.s=10*U}}
    else if(k==='lostballoon'){t={type:'lostballoon',x:W*(0.2+r()*0.6),y:L.kerb,y0:L.kerb,s:10*U,col:pick(r,['#ff3b4f','#ffd23b','#46a3ff','#c98bff'])}}
    else if(k==='dolphin'&&L.horizon){t={type:'dolphin',x:W*(0.2+r()*0.6),y:lerp(L.horizon,L.shopTop,0.5),s:10*U,ph:r()*6.28}}
    else if(k==='robin'){const sx=slots.pop();if(sx!==undefined)t={type:'robin',x:sx,y:feetY(),s:10*U}}
    if(t){t.role='rare';t.key=k;t.ph=t.ph||r()*6.28;things.push(t);S.rare=t}
  }
  for(const w of okWin){if(r()<0.18){w.used=true;things.push({x:w.x+w.w/2,y:w.y+w.h,win:w,role:'extra',s:w.w,ph:r()*6.28,type:r()<0.5?'plant':'tlamp'})}}
  const nGen=Math.floor(slots.length*(TH.stalls?0.45:0.55));
  for(let i=0;i<nGen;i++){const sx=slots.pop();if(sx===undefined)break;add({},sx,feetY(),'extra')}
  if(stop.wx==='snow'&&!keys.includes('snowman')&&slots.length&&r()<0.5){/* no generic snowmen: avoids confusing the ticket */}
  const nW=Math.max(1,Math.round(W/(60*U)));
  for(let i=0;i<nW;i++){const t=add({},r()*W,feetY(),'walker');t.vx=(r()<0.5?-1:1)*(18+r()*16)*U/10;if(stop.wx!=='snow')t.umb=r()<0.3?'#25292f':null;S.movers.push(t)}
  things.sort((a,b)=>a.y-b.y);
  street=S;
  renderBG();
  for(const k in stop.found)if(S.targets[k])S.targets[k].spotted=true;
}
const g_measure=document.createElement('canvas').getContext('2d');

function hudBottom(){
  const h=$('#hud');
  if(!h.classList.contains('hidden')){const b=$('#ticket').getBoundingClientRect();if(b.height>0)return b.top+Math.max(b.height,84)}
  return W>=760?96:150;
}

function renderBG(){
  const g=bctx,S=street,TH=S.TH,snow=stop.wx==='snow';g.setTransform(DPR,0,0,DPR,0,0);
  let gr=g.createLinearGradient(0,0,0,L.shopTop);gr.addColorStop(0,'#0a1322');gr.addColorStop(1,TH.sea?'#1d3048':'#16263a');g.fillStyle=gr;g.fillRect(0,0,W,H);
  gr=g.createRadialGradient(W*0.6,0,0,W*0.6,0,W*0.8);gr.addColorStop(0,'rgba(120,90,140,0.25)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,L.shopTop);
  const rr=rng(stop.seed^77);
  if(TH.sea){
    // stars + moon
    g.fillStyle='rgba(255,255,255,.7)';for(let k=0;k<60;k++){g.globalAlpha=0.3+rr()*0.6;g.fillRect(rr()*W,rr()*L.horizon*0.9,1.2,1.2)}g.globalAlpha=1;
    const mx=W*0.72,my=L.horizon*0.42,mr=4.5*U;
    gr=g.createRadialGradient(mx,my,0,mx,my,mr*5);gr.addColorStop(0,'rgba(255,245,220,.35)');gr.addColorStop(1,'rgba(255,245,220,0)');g.fillStyle=gr;g.fillRect(mx-mr*5,my-mr*5,mr*10,mr*10);
    g.fillStyle='#f6efd8';g.beginPath();g.arc(mx,my,mr,0,7);g.fill();g.fillStyle='rgba(0,0,0,.08)';g.beginPath();g.arc(mx-mr*0.3,my-mr*0.2,mr*0.25,0,7);g.arc(mx+mr*0.35,my+mr*0.3,mr*0.18,0,7);g.fill();
    // sea
    gr=g.createLinearGradient(0,L.horizon,0,L.shopTop);gr.addColorStop(0,'#0c1a2c');gr.addColorStop(1,'#08121e');g.fillStyle=gr;g.fillRect(0,L.horizon,W,L.pav0-L.horizon);
    g.save();g.globalCompositeOperation='lighter';
    for(let k=0;k<70;k++){const y=lerp(L.horizon,L.pav0,Math.pow(rr(),0.8));const near=(y-L.horizon)/(L.pav0-L.horizon);const x=mx+(rr()-0.5)*W*0.25*(0.3+near);
      g.fillStyle='rgba(255,240,200,'+(0.15+rr()*0.25)+')';g.fillRect(x,y,(1.5+near*5)*U*rr(),Math.max(1,0.25*U))}
    g.strokeStyle='rgba(150,190,230,.12)';g.lineWidth=1;for(let k=0;k<30;k++){const y=lerp(L.horizon,L.pav0,rr());const x=rr()*W;g.beginPath();g.moveTo(x,y);g.lineTo(x+(2+rr()*6)*U,y);g.stroke()}
    g.restore();
    // pier
    const px=W*(rr()<0.5?0.12:0.55),pw=Math.min(W*0.38,60*U),py=L.horizon+(L.pav0-L.horizon)*0.25;
    g.fillStyle='#05080d';g.fillRect(px,py,pw,1.2*U);for(let k=0;k<=pw;k+=3*U)g.fillRect(px+k,py,0.5*U,(L.pav0-L.horizon)*0.25);
    g.fillRect(px+pw-10*U,py-5*U,9*U,5*U);g.beginPath();g.moveTo(px+pw-11*U,py-5*U);g.lineTo(px+pw-5.5*U,py-8*U);g.lineTo(px+pw,py-5*U);g.fill();
    g.save();g.globalCompositeOperation='lighter';const bc=['#ffd24f','#ff6fd0','#4fd8ff','#7dff9a'];
    for(let k=0;k<pw;k+=1.6*U){const c=bc[(k/(1.6*U)|0)%4];g.fillStyle=c;g.beginPath();g.arc(px+k,py-0.4*U-Math.sin(k/pw*Math.PI*6)*0.6*U,0.32*U,0,7);g.fill();
      g.fillStyle=hexA(c,0.15);g.fillRect(px+k-0.3*U,py+1.2*U,0.6*U,(L.pav0-py)*0.6)}
    g.restore();
    // railing along the promenade
    g.fillStyle='#2a3440';g.fillRect(0,L.pav0-4.2*U,W,0.45*U);g.fillRect(0,L.pav0-2.2*U,W,0.3*U);
    for(let k=0;k<W;k+=4*U)g.fillRect(k,L.pav0-4.2*U,0.35*U,4.2*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(0,L.pav0-4.5*U,W,0.35*U)}
    L.rail=L.pav0-4.2*U;
  }
  for(const b of S.buildings){
    gr=g.createLinearGradient(0,b.top,0,L.shopTop);gr.addColorStop(0,shade(b.col,-0.35));gr.addColorStop(1,b.col);
    g.fillStyle=gr;g.fillRect(b.x,b.top,b.w,L.pav0-b.top);
    g.fillStyle='rgba(0,0,0,0.35)';g.fillRect(b.x+b.w-1,b.top,1.5,L.pav0-b.top);
    g.fillStyle=shade(b.col,0.15);g.fillRect(b.x,b.top,b.w,0.9*U);g.fillRect(b.x,L.shopTop-1.2*U,b.w,0.8*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(b.x,b.top-0.5*U,b.w,0.6*U);g.fillRect(b.x,L.shopTop-1.6*U,b.w,0.45*U)}
  }
  for(const w of S.windows){
    g.fillStyle='rgba(0,0,0,.4)';g.fillRect(w.x-0.35*U,w.y-0.35*U,w.w+0.7*U,w.h+0.9*U);
    if(w.lit){
      gr=g.createLinearGradient(0,w.y,0,w.y+w.h);gr.addColorStop(0,w.col);gr.addColorStop(1,shade(w.col,-0.35));
      g.fillStyle=gr;g.fillRect(w.x,w.y,w.w,w.h);
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha=0.18;
      gr=g.createRadialGradient(w.x+w.w/2,w.y+w.h/2,0,w.x+w.w/2,w.y+w.h/2,w.w*1.6);gr.addColorStop(0,w.col);gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.fillRect(w.x-w.w,w.y-w.h,w.w*3,w.h*3);g.restore();
      if(w.curtain){g.fillStyle=w.curtain;g.fillRect(w.x,w.y,w.w*0.32,w.h);g.fillRect(w.x+w.w*0.68,w.y,w.w*0.32,w.h)}
    }else{g.fillStyle=w.col;g.fillRect(w.x,w.y,w.w,w.h);g.fillStyle='rgba(120,150,190,0.08)';g.fillRect(w.x,w.y,w.w*0.45,w.h)}
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(w.x+w.w/2-0.15*U,w.y,0.3*U,w.h);g.fillRect(w.x,w.y+w.h*0.45,w.w,0.3*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(w.x-0.4*U,w.y+w.h+0.2*U,w.w+0.8*U,0.4*U)}
  }
  for(const s of S.shops){
    if(s.kiosk){
      const top=s.top,bot=L.pav0;
      g.fillStyle='#10161e';g.fillRect(s.x,top,s.w,bot-top);
      gr=g.createLinearGradient(0,top+2*U,0,bot);gr.addColorStop(0,s.glow);gr.addColorStop(1,shade(s.glow,-0.5));g.fillStyle=gr;g.fillRect(s.x+1.2*U,top+3*U,s.w-2.4*U,(bot-top)*0.45);
      g.fillStyle='rgba(0,0,0,.35)';g.fillRect(s.x+1.2*U,top+3*U+(bot-top)*0.45,s.w-2.4*U,0.6*U);
      g.fillStyle=s.stripe;g.beginPath();g.moveTo(s.x-1*U,top+2.6*U);g.lineTo(s.x+s.w/2,top-0.6*U);g.lineTo(s.x+s.w+1*U,top+2.6*U);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.25)';for(let k=0;k<s.w+2*U;k+=2.4*U){g.fillRect(s.x-1*U+k,top+2*U,1.2*U,0.6*U)}
      if(snow){g.fillStyle='#e8eef4';g.beginPath();g.moveTo(s.x-1*U,top+2.2*U);g.lineTo(s.x+s.w/2,top-1.1*U);g.lineTo(s.x+s.w+1*U,top+2.2*U);g.lineTo(s.x+s.w/2,top-0.4*U);g.fill()}
      g.fillStyle='#121820';g.fillRect(s.sx,s.sy,s.sw,s.sh);
      neonText(g,s.word,s.sx+s.sw/2,s.sy+s.sh/2,2.8*U,s.neon,s.sw-1*U);
      continue;
    }
    const top=L.shopTop+(TH.marquee?6.4:5.6)*U,bot=L.pav0;
    g.fillStyle='#0b0f14';g.fillRect(s.x,L.shopTop-0.4*U,s.w,bot-L.shopTop+0.4*U);
    gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,s.glow);gr.addColorStop(1,shade(s.glow,-0.45));
    const dw=s.w*0.24,dx=s.door?s.x+s.w-dw-0.8*U:s.x+0.8*U;
    const wx=s.door?s.x+0.8*U:s.x+dw+1.6*U,ww=s.w-dw-2.4*U;
    g.fillStyle=gr;g.fillRect(wx,top,ww,bot-top-0.6*U);
    if(TH.marquee){ // posters
      for(let k=0;k<2;k++){const pw=ww*0.28,px=wx+ww*(0.12+k*0.48),py=top+1.2*U;g.fillStyle=pick(rr,['#7a2f3a','#2f3f7a','#7a6a2f','#2f6a5a']);g.fillRect(px,py,pw,pw*1.4);
        g.fillStyle='rgba(255,255,255,.55)';g.fillRect(px+pw*0.15,py+pw*0.2,pw*0.7,pw*0.5);g.fillRect(px+pw*0.15,py+pw*1.0,pw*0.7,pw*0.12)}
    }else{
      g.fillStyle='rgba(0,0,0,0.18)';for(let yy=top+2.5*U;yy<bot-2*U;yy+=2.8*U)g.fillRect(wx+0.4*U,yy,ww-0.8*U,0.35*U);
    }
    g.fillStyle='rgba(0,0,0,0.4)';for(let k=1;k<3;k++)g.fillRect(wx+ww*k/3-0.15*U,top,0.3*U,bot-top);
    g.fillStyle=shade(s.glow,-0.55);g.fillRect(dx,top+0.4*U,dw,bot-top-0.4*U);
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(dx+dw*0.1,top+1.2*U,dw*0.8,bot-top-2*U);
    if(s.awning&&!TH.marquee){
      const ay=top-0.4*U;g.fillStyle=s.awning;g.beginPath();g.moveTo(s.x,ay);g.lineTo(s.x+s.w,ay);g.lineTo(s.x+s.w+0.6*U,ay+3*U);g.lineTo(s.x-0.6*U,ay+3*U);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.18)';for(let k=0;k<s.w;k+=2.4*U){g.beginPath();g.moveTo(s.x+k,ay);g.lineTo(s.x+k+1.2*U,ay);g.lineTo(s.x+k+1.2*U+0.3*U,ay+3*U);g.lineTo(s.x+k+0.3*U,ay+3*U);g.fill()}
      if(snow){g.fillStyle='#e8eef4';g.fillRect(s.x,ay-0.3*U,s.w,0.45*U)}
    }
    g.fillStyle='#121820';g.fillRect(s.sx,s.sy,s.sw,s.sh);g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=1;g.strokeRect(s.sx+0.5,s.sy+0.5,s.sw-1,s.sh-1);
    if(TH.marquee){g.save();g.globalCompositeOperation='lighter';const step=1.25*U;
      for(let k=0;k<=s.sw;k+=step){bulb(g,s.sx+k,s.sy,0.28*U,'#ffd98a');bulb(g,s.sx+k,s.sy+s.sh,0.28*U,'#ffd98a')}
      for(let k=step;k<s.sh;k+=step){bulb(g,s.sx,s.sy+k,0.28*U,'#ffd98a');bulb(g,s.sx+s.sw,s.sy+k,0.28*U,'#ffd98a')}g.restore()}
    neonText(g,s.word,s.sx+s.sw/2,s.sy+s.sh/2,3*U,s.neon,s.sw-1.2*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(s.sx-0.2*U,s.sy-0.45*U,s.sw+0.4*U,0.45*U)}
  }
  if(TH.bulbs){g.save();g.globalCompositeOperation='lighter';const cols=['#ffd24f','#ff6a3d','#7dff9a','#4fd8ff','#ff4f9a'];
    const y0=L.shopTop-2.5*U;let ci=0;for(let x=-4*U;x<W;x+=22*U){for(let k=0;k<=12;k++){const t=k/12,x1=x+t*22*U,y1=y0+Math.sin(t*Math.PI)*3.2*U;bulb(g,x1,y1,0.32*U,cols[ci++%5])}}g.restore()}
  // pavement
  gr=g.createLinearGradient(0,L.pav0,0,L.kerb);gr.addColorStop(0,snow?'#3a4450':'#222a33');gr.addColorStop(1,snow?'#2c343e':'#1a2028');g.fillStyle=gr;g.fillRect(0,L.pav0,W,L.kerb-L.pav0);
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;for(let px=0;px<W;px+=5*U){g.beginPath();g.moveTo(px,L.pav0);g.lineTo(px-1.5*U,L.kerb);g.stroke()}
  if(snow){g.fillStyle='rgba(235,242,248,.35)';for(let k=0;k<40;k++){g.beginPath();g.ellipse(rr()*W,lerp(L.pav0,L.kerb,rr()),(1+rr()*3)*U,0.3*U,0,0,7);g.fill()}}
  g.save();g.globalCompositeOperation='lighter';
  for(const s of S.shops){gr=g.createLinearGradient(0,L.pav0,0,L.kerb);gr.addColorStop(0,hexA(s.glow,0.22));gr.addColorStop(1,hexA(s.glow,0));g.fillStyle=gr;g.fillRect(s.x+U,L.pav0,s.w-2*U,L.kerb-L.pav0)}
  g.restore();
  // market stalls stand on the back of the pavement
  for(const st of S.stalls){
    const y=L.pav0+0.6*U,top=y-9*U;g.fillStyle='#1a1410';g.fillRect(st.x,top,0.4*U,9*U);g.fillRect(st.x+st.w-0.4*U,top,0.4*U,9*U);
    g.fillStyle='#3a2a1e';g.fillRect(st.x-0.5*U,y-3.2*U,st.w+U,0.6*U);g.fillStyle='#2a1e15';g.fillRect(st.x,y-2.6*U,st.w,2.6*U);
    for(let k=0;k<st.w-U;k+=0.9*U){g.fillStyle=st.fruit[(k/(0.9*U)|0)%2];g.beginPath();g.arc(st.x+0.8*U+k,y-3.5*U,0.45*U,0,7);g.fill()}
    for(let k=0;k<st.w;k+=2*U){g.fillStyle=(k/(2*U)|0)%2?st.c1:'#e8e0d0';g.fillRect(st.x+k,top-0.4*U,Math.min(2*U,st.w-k),2.2*U)}
    g.fillStyle='rgba(0,0,0,.25)';g.fillRect(st.x,top+1.6*U,st.w,0.3*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(st.x,top-0.7*U,st.w,0.4*U)}
    g.save();g.globalCompositeOperation='lighter';bulb(g,st.x+st.w/2,top+2.4*U,0.5*U,'#ffe0a0');g.restore();
  }
  g.fillStyle=snow?'#d8e0e8':'#4a5560';g.fillRect(0,L.kerb,W,0.5*U);g.fillStyle='#2a323a';g.fillRect(0,L.kerb+0.5*U,W,0.5*U);
  const rt=L.kerb+U;gr=g.createLinearGradient(0,rt,0,H);gr.addColorStop(0,'#10161d');gr.addColorStop(1,'#0a0e13');g.fillStyle=gr;g.fillRect(0,rt,W,H-rt);
  {const rc=document.createElement('canvas');rc.width=Math.ceil(W/5);rc.height=Math.ceil(H/5);const q=rc.getContext('2d');q.setTransform(0.2,0,0,0.2,0,0);q.globalCompositeOperation='lighter';
   const a=snow?0.55:1;
   for(const s of S.shops){refl(q,s.sx+s.sw/2,rt,s.sw*0.8,H-rt,s.neon,0.34*a,rr);refl(q,s.x+s.w/2,rt,s.w*0.7,(H-rt)*0.6,s.glow,0.1*a,rr)}
   for(const l of S.lamps)refl(q,l.x,rt,3*U,H-rt,l.col,0.38*a,rr);
   g.save();g.globalCompositeOperation='lighter';g.drawImage(rc,0,0,W,H);g.restore();
   if(!snow){g.strokeStyle='rgba(200,220,240,0.10)';g.lineWidth=1;for(let k=0;k<26;k++){const x=rr()*W,y=lerp(rt+2*U,H,rr());g.beginPath();g.ellipse(x,y,(1+rr()*2.5)*U,(0.25+rr()*0.4)*U,0,0,7);g.stroke()}}
   else{g.fillStyle='rgba(230,238,246,.18)';for(let k=0;k<30;k++){g.beginPath();g.ellipse(rr()*W,lerp(rt,H,rr()),(3+rr()*8)*U,(0.5+rr())*U,0,0,7);g.fill()}}}
  g.fillStyle='rgba(230,230,200,0.35)';const ly=lerp(rt,H,0.52);for(let px=(rr()*10)*U;px<W;px+=12*U)g.fillRect(px,ly,6*U,0.55*U);
  for(const l of S.lamps){
    g.fillStyle='#0d1116';g.fillRect(l.x-0.35*U,l.y,0.7*U,L.kerb-l.y);g.fillRect(l.x-0.7*U,L.kerb-1.2*U,1.4*U,1.2*U);
    g.fillRect(l.x-2.2*U,l.y-0.5*U,2.6*U,0.6*U);
    if(snow){g.fillStyle='#e8eef4';g.fillRect(l.x-2.3*U,l.y-0.85*U,2.8*U,0.35*U)}
    g.fillStyle=l.col;g.beginPath();g.ellipse(l.x-2.4*U,l.y+0.25*U,1.3*U,0.5*U,0,0,7);g.fill();
  }
}
function bulb(g,x,y,r,c){g.fillStyle=hexA(c,0.25);g.beginPath();g.arc(x,y,r*3,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function refl(g,cx,y0,w,h,col,a,r){
  for(let k=0;k<5;k++){
    const ww=w*(0.25+r()*0.5),xx=cx+(r()-0.5)*w*0.5-ww/2;
    const gr=g.createLinearGradient(0,y0,0,y0+h);gr.addColorStop(0,hexA(col,a));gr.addColorStop(0.6,hexA(col,a*0.35));gr.addColorStop(1,hexA(col,0));
    g.fillStyle=gr;g.fillRect(xx,y0,ww,h);
  }
}
function neonText(g,word,x,y,size,col,maxW){
  g.save();g.font='800 '+size+'px ui-rounded,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  let tw=g.measureText(word).width;if(maxW&&tw>maxW){g.font='800 '+(size*maxW/tw)+'px ui-rounded,system-ui,sans-serif'}
  g.shadowColor=col;g.shadowBlur=size*0.9;g.fillStyle=col;g.fillText(word,x,y);g.shadowBlur=size*0.3;g.fillText(word,x,y);
  g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.85)';g.globalAlpha=0.7;g.fillText(word,x,y);g.restore();
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
  if(amt<0){r*=1+amt;g*=1+amt;b*=1+amt}else{r+=(255-r)*amt;g+=(255-g)*amt;b+=(255-b)*amt}
  return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
