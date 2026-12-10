// ===== Pixel rasteriser: shapes -> crisp outlined pixel sprites =====
function hexToRgb(h){ if(h[0]!=='#') return [128,128,128]; if(h.length===4) h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3]; const n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function rgbToHex(r,g,b){ return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''); }
function shade(h,f){ const [r,g,b]=hexToRgb(h); if(f<0) return rgbToHex(r*(1+f),g*(1+f),b*(1+f)); return rgbToHex(r+(255-r)*f,g+(255-g)*f,b+(255-b)*f); }

class PixGrid{
  constructor(w,h){ this.w=w; this.h=h; this.c=new Array(w*h).fill(null); }
  set(x,y,col){ x|=0;y|=0; if(x>=0&&y>=0&&x<this.w&&y<this.h) this.c[y*this.w+x]=col; }
  get(x,y){ if(x<0||y<0||x>=this.w||y>=this.h) return null; return this.c[y*this.w+x]; }
  ell(cx,cy,rx,ry,col,shaded){
    const dk=shaded?shade(col,-0.28):col, lt=shaded?shade(col,0.35):col;
    for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++) for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){
      const nx=(x+0.5-cx)/rx, ny=(y+0.5-cy)/ry, d=nx*nx+ny*ny;
      if(d<=1){ let c=col; if(shaded){ if(nx*0.45+ny*0.85>0.55) c=dk; else if(nx<-0.1&&ny<-0.25&&d<0.5&&d>0.08) c=lt; } this.set(x,y,c); }
    }
  }
  rect(x,y,w,h,col){ for(let j=0;j<h;j++) for(let i=0;i<w;i++) this.set(x+i,y+j,col); }
  poly(pts,col){
    let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
    for(let i=0;i<pts.length;i+=2){ minx=Math.min(minx,pts[i]);maxx=Math.max(maxx,pts[i]);miny=Math.min(miny,pts[i+1]);maxy=Math.max(maxy,pts[i+1]); }
    for(let y=Math.floor(miny);y<=Math.ceil(maxy);y++) for(let x=Math.floor(minx);x<=Math.ceil(maxx);x++){
      const px=x+0.5, py=y+0.5; let ins=false;
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        const xi=pts[i],yi=pts[i+1],xj=pts[j],yj=pts[j+1];
        if(((yi>py)!==(yj>py)) && (px < (xj-xi)*(py-yi)/(yj-yi)+xi)) ins=!ins;
      }
      if(ins) this.set(x,y,col);
    }
  }
  outline(col){
    const add=[];
    for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){
      if(this.get(x,y)) continue;
      if(this.get(x-1,y)||this.get(x+1,y)||this.get(x,y-1)||this.get(x,y+1)) add.push([x,y]);
    }
    for(const [x,y] of add) this.set(x,y,col);
  }
  toCanvas(flip){
    const cv=document.createElement('canvas'); cv.width=this.w; cv.height=this.h;
    const g=cv.getContext('2d');
    for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const c=this.get(x,y); if(c){ g.fillStyle=c; g.fillRect(flip?this.w-1-x:x,y,1,1);} }
    return cv;
  }
}
const OUTLINE='#1c1424';

// ===== Kin sprites =====
const KIN_CACHE={};
function kinSprite(id,size,back){
  const key=id+'|'+size+'|'+(back?1:0);
  if(KIN_CACHE[key]) return KIN_CACHE[key];
  const sp=SPECIES[id], s=(size-2)/32, g=new PixGrid(size,size);
  const P=k=>sp.pal[k]||k;
  for(const sh of sp.art){
    const t=sh[0];
    if(t==='e') g.ell(1+sh[1]*s,1+sh[2]*s,Math.max(0.8,sh[3]*s),Math.max(0.8,sh[4]*s),P(sh[5]),true);
    else if(t==='r') g.rect(Math.round(1+sh[1]*s),Math.round(1+sh[2]*s),Math.max(1,Math.round(sh[3]*s)),Math.max(1,Math.round(sh[4]*s)),P(sh[5]));
    else if(t==='t') g.poly([1+sh[1]*s,1+sh[2]*s,1+sh[3]*s,1+sh[4]*s,1+sh[5]*s,1+sh[6]*s],P(sh[7]));
    else if(t==='eye' && !back){
      const x=Math.round(1+sh[1]*s), y=Math.round(1+sh[2]*s);
      if(size>=28){ g.rect(x,y,2,3,'#1c1424'); g.set(x,y,'#ffffff'); }
      else { g.set(x,y,'#1c1424'); if(size>=20) g.set(x,y+1,'#1c1424'); }
    }
  }
  if(back){ // back view: darken top a bit, no face
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){ const c=g.get(x,y); if(c && c[0]==='#' && y<size*0.5) g.set(x,y,shade(c,-0.08)); }
  }
  g.outline(OUTLINE);
  const cv=g.toCanvas(!back); // fronts face left (toward player), backs face right
  KIN_CACHE[key]=cv; return cv;
}
// silhouette for unseen kin
function kinSilhouette(id,size,col){
  const key='sil|'+id+'|'+size+'|'+(col||''); if(KIN_CACHE[key]) return KIN_CACHE[key];
  const src=kinSprite(id,size,false); const cv=document.createElement('canvas'); cv.width=size; cv.height=size;
  const g=cv.getContext('2d'); g.drawImage(src,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=col||'#3a3448'; g.fillRect(0,0,size,size);
  KIN_CACHE[key]=cv; return cv;
}

// ===== People =====
const LOOKS = {
  player:{hair:'#2a2438',cap:'#2ab0a0',skin:'#f4c8a0',shirt:'#f0b030',pants:'#3a4a7a'},
  juno:  {hair:'#7a3ab0',skin:'#e8b890',shirt:'#e84a6a',pants:'#2a2a3a'},
  wren:  {hair:'#d8d8e0',skin:'#e8c0a0',shirt:'#f4f4f8',pants:'#6a5a4a'},
  mum:   {hair:'#a0522d',skin:'#f4c8a0',shirt:'#6ab04a',pants:'#5a4a7a'},
  kid:   {hair:'#e0a020',skin:'#f4c8a0',shirt:'#4a8ae0',pants:'#5a3a2a'},
  girl:  {hair:'#e04a2a',skin:'#c8906a',shirt:'#f0e060',pants:'#3a6a3a'},
  old:   {hair:'#b0b0b0',skin:'#e0b090',shirt:'#8a6a4a',pants:'#4a4a4a'},
  hiker: {hair:'#4a3020',cap:'#6a8a3a',skin:'#d09870',shirt:'#c06a2a',pants:'#5a4a3a'},
  keeper:{hair:'#f08ab0',skin:'#f4c8a0',shirt:'#ffffff',pants:'#e05a7a'},
  clerk: {hair:'#3a3a3a',cap:'#3a6ae0',skin:'#e8b890',shirt:'#3a6ae0',pants:'#2a2a3a'},
  maple: {hair:'#3a8a3a',skin:'#c8906a',shirt:'#2f6a3a',pants:'#e0c070'},
  moth:  {hair:'#5a4a2a',cap:'#e0e070',skin:'#f0c8a0',shirt:'#8ad04a',pants:'#4a5a2a'},
  sailor:{hair:'#1a1a2a',cap:'#ffffff',skin:'#d09870',shirt:'#3a5ae0',pants:'#ffffff'},
};
const PERSON_CACHE={};
function personSprite(look,dir,frame){
  const key=look+dir+frame; if(PERSON_CACHE[key]) return PERSON_CACHE[key];
  const L=LOOKS[look]||LOOKS.kid, g=new PixGrid(16,16);
  const hair=L.hair, cap=L.cap;
  // legs
  const lf=frame===1, rf=frame===3;
  if(dir==='left'||dir==='right'){
    g.rect(6,12,2,lf?2:3,L.pants); g.rect(8,12,2,rf?2:3,L.pants);
    if(lf){ g.rect(5,13,2,2,L.pants); } if(rf){ g.rect(9,13,2,2,L.pants); }
  } else {
    g.rect(5,12,2,lf?2:3,L.pants); g.rect(9,12,2,rf?2:3,L.pants);
  }
  // body
  g.rect(4,8,8,5,L.shirt); g.rect(4,8,8,1,shade(L.shirt,0.2)); g.rect(4,12,8,1,shade(L.shirt,-0.2));
  if(dir==='down'||dir==='up'){ g.rect(3,9,1,3,L.shirt); g.rect(12,9,1,3,L.shirt); g.set(3,12,L.skin); g.set(12,12,L.skin); }
  else { const ax=dir==='left'?(frame%2?6:8):(frame%2?9:7); g.rect(ax,9,1,3,shade(L.shirt,-0.15)); g.set(ax,12,L.skin); }
  // head
  g.rect(4,1,8,7,L.skin);
  if(dir==='down'){
    g.rect(4,1,8,2,hair); g.set(4,3,hair); g.set(11,3,hair); g.set(4,4,hair); g.set(11,4,hair);
    if(cap){ g.rect(4,0,8,3,cap); g.rect(3,3,10,1,shade(cap,-0.25)); }
    g.rect(6,4,1,2,'#1c1424'); g.rect(9,4,1,2,'#1c1424'); g.set(5,6,shade(L.skin,-0.12)); g.set(10,6,shade(L.skin,-0.12));
  } else if(dir==='up'){
    g.rect(4,1,8,6,hair); g.rect(5,7,6,1,hair);
    if(cap){ g.rect(4,0,8,4,cap); }
  } else {
    const f=dir==='left';
    g.rect(4,1,8,3,hair); if(f){ g.rect(9,1,3,6,hair);} else { g.rect(4,1,3,6,hair); }
    if(cap){ g.rect(4,0,8,3,cap); if(f) g.rect(2,3,4,1,shade(cap,-0.25)); else g.rect(10,3,4,1,shade(cap,-0.25)); }
    g.rect(f?5:10,4,1,2,'#1c1424');
  }
  g.outline(OUTLINE);
  const cv=g.toCanvas(false); PERSON_CACHE[key]=cv; return cv;
}

// ===== Stickers =====
const STICKER_ART = {
  star:   g=>g.poly(star(8,8,7,3,5),'#ffd23d'),
  lantern:g=>{ g.rect(6,2,4,1,'#5a4a3a'); g.rect(5,3,6,2,'#8a6a3a'); g.ell(8,9,4.5,4.5,'#ffd86a',true); g.rect(5,13,6,1,'#8a6a3a'); g.ell(8,9,1.8,2.2,'#fff6c0'); },
  flame:  g=>{ g.poly([8,1,13,9,12,13,4,13,3,9],'#ff6a3d'); g.poly([8,6,10,10,9,13,7,13,6,10],'#ffd23d'); },
  leaf:   g=>{ g.ell(8,8,4,6.5,'#4cc25a',true); g.rect(8,3,1,11,'#2c7a3a'); },
  drop:   g=>{ g.poly([8,1,12,9,4,9],'#3d9bff'); g.ell(8,10,4,4,'#3d9bff',true); g.rect(6,9,1,2,'#ffffff'); },
  bolt:   g=>g.poly([9,1,4,9,8,9,6,15,12,6,8,6],'#ffd23d'),
  rock:   g=>{ g.poly([3,12,4,6,8,3,12,5,13,12],'#a09080'); g.rect(6,6,2,1,'#d0c8b8'); },
  heart:  g=>{ g.ell(5.5,6,3,3,'#ff4a6a'); g.ell(10.5,6,3,3,'#ff4a6a'); g.poly([2.6,7,13.4,7,8,13.5],'#ff4a6a'); g.set(4,5,'#ffc0d0'); },
  oops:   g=>{ g.ell(8,8,6,6,'#8ac8ff',true); g.rect(5,6,1,2,'#1c1424'); g.rect(10,6,1,2,'#1c1424'); g.rect(6,11,4,1,'#1c1424'); g.set(5,10,'#1c1424'); g.set(10,10,'#1c1424'); g.rect(11,8,1,2,'#3d9bff'); },
  paw:    g=>{ g.ell(8,10,3.5,3,'#c89a6a'); g.ell(4,6,1.6,2,'#c89a6a'); g.ell(7,4,1.6,2,'#c89a6a'); g.ell(10,4,1.6,2,'#c89a6a'); g.ell(12.5,6.5,1.6,2,'#c89a6a'); },
  crown:  g=>{ g.poly([2,12,2,4,5,8,8,3,11,8,14,4,14,12],'#e8b830'); g.set(8,8,'#ff4a6a'); g.set(5,10,'#3d9bff'); g.set(11,10,'#4cc25a'); },
  moon:   g=>{ g.ell(8,8,6,6,'#f0e8a0'); for(let y=0;y<16;y++)for(let x=0;x<16;x++){ const dx=x+0.5-10.5, dy=y+0.5-6; if(dx*dx+dy*dy<20) g.set(x,y,null);} },
  fish:   g=>{ g.ell(7,8,5,3.5,'#ff9a3d',true); g.poly([11,8,15,4,15,12],'#ff9a3d'); g.set(4,7,'#1c1424'); },
  shroom: g=>{ g.rect(6,9,4,5,'#fff0e0'); g.ell(8,7,6,4,'#e84a5a'); g.rect(2,7,12,2,'#e84a5a'); g.set(5,5,'#fff'); g.set(10,4,'#fff'); g.set(11,7,'#fff'); },
  ghost:  g=>{ g.ell(8,7,5,5,'#f0f0ff'); g.rect(3,7,10,6,'#f0f0ff'); g.set(4,13,'#f0f0ff'); g.set(7,13,'#f0f0ff'); g.set(10,13,'#f0f0ff'); g.rect(6,6,1,2,'#1c1424'); g.rect(9,6,1,2,'#1c1424'); },
  cat:    g=>{ g.ell(8,9,5.5,4.5,'#f0a040',true); g.poly([3,7,4,2,7,5],'#f0a040'); g.poly([9,5,12,2,13,7],'#f0a040'); g.set(6,9,'#1c1424'); g.set(10,9,'#1c1424'); g.set(8,10,'#ff7a9a'); },
  sparkle:g=>{ g.poly(star(8,8,7,1.6,4),'#e4a8ff'); g.poly(star(12,3,2.5,0.8,4),'#fff6c0'); g.poly(star(3,12,2,0.7,4),'#fff6c0'); },
};
function star(cx,cy,ro,ri,n){ const p=[]; for(let i=0;i<n*2;i++){ const r=i%2?ri:ro, a=-Math.PI/2+i*Math.PI/n; p.push(cx+Math.cos(a)*r, cy+Math.sin(a)*r);} return p; }
const STICKER_CACHE={};
function stickerURL(id){
  if(STICKER_CACHE[id]) return STICKER_CACHE[id];
  const g=new PixGrid(18,18), inner=new PixGrid(16,16);
  STICKER_ART[id](inner);
  for(let y=0;y<16;y++) for(let x=0;x<16;x++){ const c=inner.get(x,y); if(c) g.set(x+1,y+1,c); }
  g.outline('#ffffff');
  const url=g.toCanvas(false).toDataURL(); STICKER_CACHE[id]=url; return url;
}

// ===== Tiles =====
const TILE=16;
const SOLID = new Set('TmM~FSRBXYHWklv#cbpthoqjiGPKUu'.split(''));
function rnd(seed){ let s=seed>>>0; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
const TILE_CACHE={};
function tileCanvas(ch, variant, frame){
  const key=ch+'|'+(variant||0)+'|'+(frame||0); if(TILE_CACHE[key]) return TILE_CACHE[key];
  const cv=document.createElement('canvas'); cv.width=16; cv.height=16; const g=cv.getContext('2d');
  const R=rnd(ch.charCodeAt(0)*977+(variant||0)*131+7);
  const P=(x,y,c)=>{g.fillStyle=c;g.fillRect(x,y,1,1);}, F=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const grass=(base,d1,d2)=>{ F(0,0,16,16,base); for(let i=0;i<10;i++){ const x=R()*16|0,y=R()*16|0; P(x,y,d1); P(x,y-1,d1);} for(let i=0;i<4;i++) P(R()*16|0,R()*16|0,d2); };
  const G1='#7cc850',G2='#5ea83a',G3='#a8e070';
  const DG1='#3a6a3a',DG2='#2a502c',DG3='#5a8a4a';
  switch(ch){
    case '.': grass(G1,G2,G3); break;
    case ',': case ';': {
      const dark=ch===';'; F(0,0,16,16,dark?DG2:G2);
      const bl=dark?'#1c3a20':'#3a7a2a', hi=dark?'#4a7a4a':'#8ad860';
      for(let r=0;r<2;r++) for(let c=0;c<2;c++){ const ox=c*8+(frame&&r===0?1:0), oy=r*8; P(ox+1,oy+6,bl);P(ox+2,oy+5,bl);P(ox+2,oy+4,hi);P(ox+3,oy+3,hi);P(ox+4,oy+5,bl);P(ox+5,oy+3,hi);P(ox+5,oy+4,bl);P(ox+6,oy+6,bl);P(ox+3,oy+6,bl);P(ox+4,oy+4,hi); }
      break; }
    case 'g': grass(DG1,DG2,DG3); break;
    case 'T': case 'm': {
      const dk=ch==='m'; F(0,0,16,16,dk?DG1:G1);
      F(6,11,4,5,dk?'#3a2a1a':'#7a4a2a'); F(7,11,1,5,dk?'#5a3a2a':'#9a6a3a');
      const c1=dk?'#1c4024':'#2a8a3a', c2=dk?'#2a5a30':'#3cb04a', c3=dk?'#4a7a3a':'#7ad860', c0=dk?'#0c2014':'#1c5a2a';
      g.fillStyle=c0; g.beginPath(); g.arc(8,7,7.4,0,7); g.fill();
      g.fillStyle=c1; g.beginPath(); g.arc(8,7,6.5,0,7); g.fill();
      g.fillStyle=c2; g.beginPath(); g.arc(7,6,5,0,7); g.fill();
      g.fillStyle=c3; F(4,3,2,1,c3); F(3,4,1,2,c3); F(8,2,2,1,c3);
      break; }
    case '~': {
      F(0,0,16,16,'#3d8ce0'); const o=(frame||0)*2;
      for(let i=0;i<3;i++){ const y=(i*6+3)%16, x=(i*5+o)%16; F(x,y,4,1,'#8ac8ff'); F((x+8)%16,y+3,3,1,'#2a6ab8'); }
      break; }
    case '=': { F(0,0,16,16,'#e8d0a0'); for(let i=0;i<6;i++){ P(R()*16|0,R()*16|0,'#c8a878'); } for(let i=0;i<3;i++) P(R()*16|0,R()*16|0,'#fff0d0'); break; }
    case 's': { F(0,0,16,16,'#f0e0a8'); for(let i=0;i<8;i++) P(R()*16|0,R()*16|0,'#d8c088'); break; }
    case '*': { grass(G1,G2,G3); const sw=frame?1:0; const cols=['#ff5a6a','#ffd23d','#ffffff','#ff8ac8'];
      for(const [x,y] of [[3,3],[11,5],[5,11],[12,12]]){ const c=cols[(x+y+variant)%4]; P(x+sw,y-1,c);P(x-1+sw,y,c);P(x+1+sw,y,c);P(x+sw,y+1,c);P(x+sw,y,'#ffe060'); P(x,y+2,G2); }
      break; }
    case 'F': { grass(G1,G2,G3); F(0,5,16,2,'#f4f0e8'); F(0,10,16,2,'#f4f0e8'); F(2,3,3,11,'#ffffff'); F(11,3,3,11,'#ffffff'); F(2,13,3,1,'#b0a898'); F(11,13,3,1,'#b0a898'); F(0,7,16,1,'#b0a898'); break; }
    case 'S': { grass(G1,G2,G3); F(7,9,2,6,'#6a4a2a'); F(2,3,12,7,'#3a2a1a'); F(3,4,10,5,'#c8945a'); F(4,5,8,1,'#8a5a2a'); F(4,7,6,1,'#8a5a2a'); break; }
    case 'k': { grass(G1,G2,G3); g.fillStyle='#4a4038'; g.beginPath(); g.ellipse(8,9,7,6,0,0,7); g.fill(); g.fillStyle='#8a8070'; g.beginPath(); g.ellipse(7.5,8.5,6,5,0,0,7); g.fill(); F(5,6,3,2,'#b8b0a0'); break; }
    case 'l': { F(0,0,16,16,DG1); F(0,5,16,8,'#3a2410'); F(0,6,16,6,'#7a5030'); F(0,7,16,1,'#9a6a40'); g.fillStyle='#c8a070'; g.beginPath(); g.arc(13,9,3,0,7); g.fill(); P(13,9,'#7a5030'); break; }
    case 'R': case 'B': case 'X': case 'Y': {
      const pal={R:['#c84a3a','#8a2a24','#e87a5a'],B:['#f08a3a','#a8501a','#ffc070'],X:['#3a8a5a','#1c5a3a','#6ac88a'],Y:['#5a6aa8','#343c78','#8a9ad8']}[ch];
      F(0,0,16,16,pal[0]); for(let y=0;y<16;y+=4){ F(0,y+3,16,1,pal[1]); for(let x=(y/4%2)*4;x<16;x+=8) F(x,y,1,3,pal[1]); }
      F(0,0,16,1,pal[2]);
      if(variant&1) F(0,0,1,16,pal[1]); if(variant&2) F(15,0,1,16,pal[1]);
      if(variant&4){ F(0,13,16,3,shade(pal[1],-0.2)); }
      break; }
    case 'H': case 'W': case 'D': {
      F(0,0,16,16,'#f4ead0'); F(0,0,16,2,'#d8c8a8'); F(0,15,16,1,'#b8a888');
      if(ch==='W'){ F(3,4,10,8,'#5a4a3a'); F(4,5,8,6,'#8ac8f0'); F(4,5,3,2,'#d0f0ff'); F(8,5,1,6,'#5a4a3a'); }
      if(ch==='D'){ F(3,3,10,13,'#5a3a1a'); F(4,4,8,12,'#9a6a3a'); F(4,4,8,1,'#b88a4a'); P(10,10,'#ffd23d'); }
      break; }
    case 'f': { F(0,0,16,16,'#d8a868'); for(let y=0;y<16;y+=4){ F(0,y,16,1,'#b88848'); F((y*3)%16,y,1,4,'#b88848'); } break; }
    case 'n': { F(0,0,16,16,'#a8d8a0'); F(0,0,16,1,'#88b880'); F(0,0,1,16,'#88b880'); P(8,8,'#c8f0c0'); break; }
    case '#': { F(0,0,16,16,'#e8d8b8'); F(0,0,16,12,'#c87a5a'); for(let x=2;x<16;x+=4) F(x,0,1,12,'#b86a4a'); F(0,12,16,2,'#8a5a3a'); F(0,14,16,2,'#6a4a2a'); break; }
    case 'G': { F(0,0,16,16,'#d8e8d8'); F(0,0,16,12,'#4a8a5a'); for(let x=0;x<16;x+=4) F(x,2,2,8,'#3a7a4a'); F(0,12,16,2,'#2a5a3a'); F(0,14,16,2,'#1c3a24'); break; }
    case 'c': { F(0,0,16,16,'#d8a868'); F(0,2,16,12,'#8a5a3a'); F(0,2,16,3,'#c89a6a'); F(0,13,16,1,'#5a3a1a'); break; }
    case 'b': { F(0,0,16,16,'#d8a868'); F(1,1,14,15,'#5a3a1a'); F(2,2,12,13,'#ffffff'); F(2,8,12,7,'#4a8ae0'); F(2,8,12,1,'#8ac0ff'); F(4,3,8,3,'#f0f0f8'); break; }
    case 'p': { F(0,0,16,16,'#d8a868'); F(4,10,8,5,'#b85a3a'); F(4,10,8,1,'#d87a5a'); g.fillStyle='#2a8a3a'; g.beginPath(); g.arc(8,7,5,0,7); g.fill(); F(6,4,2,2,'#5ac86a'); break; }
    case 't': { F(0,0,16,16,'#d8a868'); F(1,3,14,10,'#7a4a2a'); F(2,4,12,8,'#b8804a'); F(2,4,12,1,'#d8a06a'); F(2,13,2,3,'#5a3a1a'); F(12,13,2,3,'#5a3a1a'); break; }
    case 'h': { F(0,0,16,16,'#6a4a2a'); for(let y=1;y<16;y+=5){ F(1,y,14,4,'#3a2a1a'); for(let x=1;x<15;x+=2) F(x,y+(x%3?1:0),2,4-(x%3?1:0),['#c84a3a','#3a6ae0','#e8b830','#4cc25a'][(x+y)%4]); } break; }
    case 'v': { F(0,0,16,16,'#d8a868'); F(2,2,12,10,'#3a3a4a'); F(3,3,10,7,'#6ad8c8'); F(4,4,3,2,'#c8fff8'); F(6,12,4,3,'#3a3a4a'); break; }
    case 'o': { F(0,0,16,16,'#d8a868'); F(3,9,10,6,'#7a4a2a'); F(3,9,10,1,'#b8804a'); g.fillStyle='#ffd86a'; g.beginPath(); g.arc(8,6,4,0,7); g.fill(); F(6,1,4,2,'#5a4a3a'); F(7,5,2,2,'#fff6c0'); break; }
    case 'q': { F(0,0,16,16,'#d8a868'); F(1,2,14,12,'#e8e8f0'); F(1,2,14,2,'#f08ab0'); F(5,6,6,6,'#ff6a8a'); F(7,5,2,8,'#ffffff'); F(4,8,8,2,'#ffffff'); break; } // heal machine
    case 'e': { F(0,0,16,16,'#d8a868'); F(2,4,12,10,'#c84a3a'); F(3,5,10,8,'#e86a5a'); break; }
    case 'j': { F(0,0,16,16,'#a8d8a0'); F(2,6,12,9,'#5a3a1a'); F(3,7,10,7,'#8a5a3a'); F(1,4,14,3,'#e8b830'); break; } // podium
    case 'i': { F(0,0,16,16,'#a8d8a0'); F(6,10,4,6,'#5a3a1a'); g.fillStyle='#2a8a3a'; g.beginPath(); g.arc(8,7,6,0,7); g.fill(); F(5,4,2,2,'#5ac86a'); break; } // indoor tree
    case 'P': { grass(G1,G2,G3); F(5,13,6,2,'#3a3028'); F(6,2,4,12,'#6a5a48'); F(6,2,4,1,'#a89878'); F(5,1,6,2,'#ffd86a'); break; } // lamp post
    case 'K': { F(0,0,16,16,'#3a2a1a'); F(1,1,14,14,'#5a4030'); F(1,1,14,2,'#8a6a4a'); break; } // crate
    case 'U': { F(0,0,16,16,'#d8a868'); F(1,1,14,14,'#e8e0d0'); F(2,2,12,12,'#4a8ae0'); F(3,3,10,1,'#8ac0ff'); break; } // rug-ish solid (bookstand)
    case 'u': { F(0,0,16,16,'#3d8ce0'); F(0,0,16,4,'#c8a878'); F(0,4,16,1,'#8a6a4a'); break; } // pier edge
    case 'M': { F(0,0,16,16,'#4a4440'); F(0,0,16,2,'#6a6058'); for(let i=0;i<6;i++) F(R()*14|0,R()*14|0,3,2,'#3a3430'); break; } // cliff
    default: F(0,0,16,16,'#ff00ff');
  }
  TILE_CACHE[key]=cv; return cv;
}
