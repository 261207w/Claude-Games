"""Render Glimmerkin's hub art (cover, banner, label, spine) from the game's own pixel art.
Run: python3 -I games-src/glimmerkin/tools/art.py  (needs playwright + chrome)"""
import asyncio, base64, os
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..','..'))
OUT=os.path.join(ROOT,'public','games','glimmerkin')
JS=r'''
(spec)=>{
 const [w,h,kind]=spec; const S=kind==='spine'?4:kind==='cover'?6:5; const lw=Math.ceil(w/S), lh=Math.ceil(h/S);
 const c=document.createElement('canvas'); c.width=lw; c.height=lh; const g=c.getContext('2d'); g.imageSmoothingEnabled=false;
 if(kind==='back'){} const grd=g.createLinearGradient(0,0,0,lh); grd.addColorStop(0,'#1a1440'); grd.addColorStop(0.7,'#4a2a6a'); grd.addColorStop(1,'#6a3a7a'); g.fillStyle=grd; g.fillRect(0,0,lw,lh);
 let seed=7; const R=()=>{seed=(seed*1664525+1013904223)>>>0; return seed/4294967296;};
 for(let i=0;i<lw*lh/60;i++){ g.fillStyle=R()<0.5?'#fff6c0':'#8a7ab8'; g.fillRect(R()*lw|0,R()*lh*0.7|0,1,1); }
 const hills=(y)=>{ g.fillStyle='#2a6a4a'; g.beginPath(); g.ellipse(lw*0.25,y+lh*0.25,lw*0.6,lh*0.3,0,0,7); g.fill(); g.fillStyle='#1c4a3a'; g.beginPath(); g.ellipse(lw*0.85,y+lh*0.3,lw*0.6,lh*0.3,0,0,7); g.fill(); };
 const glow=(x,y,r)=>{ const rg=g.createRadialGradient(x,y,1,x,y,r); rg.addColorStop(0,'rgba(255,230,140,.55)'); rg.addColorStop(1,'rgba(255,230,140,0)'); g.fillStyle=rg; g.fillRect(x-r,y-r,r*2,r*2); };
 const lantern=(x,y)=>{ glow(x+4,y+6,14); g.fillStyle='#202838'; g.fillRect(x,y,9,11); g.fillStyle='#ffd86a'; g.fillRect(x+1,y+1,7,9); g.fillStyle='#fff6c0'; g.fillRect(x+2,y+2,2,4); g.fillStyle='#8a6a3a'; g.fillRect(x+2,y-2,5,2); };
 const logo=(cx,y,sc)=>{ const t='GLIMMERKIN'; const x=Math.round(cx-textWidth(t,sc)/2); drawText(g,t,x+sc,y+sc,'#1a0c2a',sc); drawText(g,t,x,y,'#ffd86a',sc); };
 const kin=(id,x,y,sz,back)=>{ g.drawImage(kinSprite(id,sz,back),Math.round(x),Math.round(y)); };
 if(kind==='cover'){ hills(lh*0.55); logo(lw/2,14,2); glow(lw/2,lh*0.6,60); kin('sprigg',lw*0.08,lh*0.5,48); kin('puddlit',lw*0.62,lh*0.5,48); kin('cindle',lw/2-28,lh*0.38,56); lantern(lw/2-4,lh*0.82); }
 if(kind==='banner'){ hills(lh*0.5); logo(lw/2,16,3); drawText(g,'CATCH THE LIGHT',Math.round(lw/2-textWidth('CATCH THE LIGHT')/2),42,'#e4a8ff');
   kin('sprigg',lw*0.2,lh*0.45,48); kin('cindle',lw/2-28,lh*0.4,56); kin('puddlit',lw*0.68,lh*0.45,48); kin('zapple',lw*0.06,lh*0.62,32); kin('fluffin',lw*0.86,lh*0.6,32); lantern(lw/2-4,lh*0.86); }
 if(kind==='label'){ hills(lh*0.5); logo(lw/2,22,3); drawText(g,'CATCH THE LIGHT',Math.round(lw/2-textWidth('CATCH THE LIGHT')/2),48,'#e4a8ff');
   kin('sprigg',lw*0.16,lh*0.48,44); kin('cindle',lw/2-28,lh*0.42,56); kin('puddlit',lw*0.64,lh*0.48,44); lantern(lw/2-4,lh*0.82); kin('lumira',lw*0.8,lh*0.34,24); }
 if(kind==='back'){ // plain cartridge back with a faint star-and-lantern pattern
   g.fillStyle='#2a2246'; g.fillRect(0,0,lw,lh);
   for(let y=6;y<lh;y+=16) for(let x=((y/16)%2)*12+6;x<lw;x+=24){ const st=(x+y)%3===0; g.fillStyle='rgba(255,216,106,0.10)'; if(st){ g.fillRect(x,y-1,1,3); g.fillRect(x-1,y,3,1);} else { g.fillRect(x-1,y-1,3,4); g.fillRect(x,y-3,1,2);} }
   g.fillStyle='rgba(255,216,106,0.25)'; g.fillRect(4,4,lw-8,1); g.fillRect(4,lh-5,lw-8,1);
 }
 if(kind==='spine'){ // name bottom-to-top, art square near top
   g.fillStyle='#ffd86a'; g.fillRect(0,0,lw,3); g.fillRect(0,lh-3,lw,3);
   kin('cindle',lw/2-15,21,30);
   g.save(); g.translate(lw/2+7,lh-24); g.rotate(-Math.PI/2); drawText(g,'GLIMMERKIN',0+1,0+1,'#1a0c2a',2); drawText(g,'GLIMMERKIN',0,0,'#ffd86a',2); g.restore();
 }
 const o=document.createElement('canvas'); o.width=w; o.height=h; const og=o.getContext('2d'); og.imageSmoothingEnabled=false; og.drawImage(c,0,0,lw*S,lh*S);
 return o.toDataURL(kind==='spine'?'image/png':'image/png');
}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page()
        await pg.goto('file://'+os.path.join(OUT,'index.html')); await pg.wait_for_timeout(400)
        from PIL import Image; import io
        for w,h,kind in [(900,900,'cover'),(1200,630,'banner'),(1000,800,'label'),(160,800,'spine'),(1000,800,'back')]:
            d=await pg.evaluate(JS,[w,h,kind])
            im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
            im.save(os.path.join(OUT,kind+'.jpg'),quality=90)
            print(kind,im.size)
        await b.close()
asyncio.run(main())
