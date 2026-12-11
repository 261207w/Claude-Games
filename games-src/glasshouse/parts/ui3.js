/* ---------- UI ---------- */
let toastTimer=0;
function toast(msg,ms,gold){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastTimer);t.classList.toggle('gold',!!gold);toastTimer=setTimeout(()=>t.classList.remove('on'),ms||1700)}
function anyModal(){return [...document.querySelectorAll('.modal')].some(m=>!m.classList.contains('hidden'))}
let lastFocus=null;
function openModal(id){lastFocus=document.activeElement;$(id).classList.remove('hidden');const b=$(id).querySelector('.btn.big')||$(id).querySelector('button');if(b)b.focus({preventScroll:true})}
function closeModal(id){$(id).classList.add('hidden')}
function openSettings(){paused=true;syncToggles();$('#quitBtn').classList.toggle('hidden',mode==='title');$('#resumeBtn').textContent=mode==='title'?'Close':'Back to the window';openModal('#settings');sfx.duck(true)}
function closeSettings(){closeModal('#settings');if(!anyModal())paused=false;sfx.duck(false);cv.focus({preventScroll:true})}
function openLog(){
  const ul=$('#logList');ul.innerHTML='';
  for(const e of CHANGELOG){const li=document.createElement('li');li.className='ent';li.innerHTML='<span class="vv">v'+e.v+'</span><span class="dd">'+e.d+'</span>';const u2=document.createElement('ul');for(const it of e.items){const x=document.createElement('li');x.textContent=it;u2.appendChild(x)}li.appendChild(u2);ul.appendChild(li)}
  paused=true;openModal('#logPanel');$('#logPanel .card2').scrollTop=0;
}
function closeLog(){closeModal('#logPanel');if(!anyModal())paused=false;else{const b=$('#settings .tog');if(b)b.focus()}}
function closeBook(){closeModal('#book');if(!anyModal())paused=false;if(mode==='title')$('#bookBtn').focus({preventScroll:true})}
function syncToggles(){document.querySelectorAll('.tog').forEach(b=>b.setAttribute('aria-checked',settings[b.dataset.k]?'true':'false'))}
document.querySelectorAll('.tog').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.k;settings[k]=!settings[k];saveSettings();syncToggles();sfx.apply()}));
$('#verTxt').textContent=$('#verTxt2').textContent='v'+VERSION;
$('#verBtn').onclick=openLog;$('#verBtn2').onclick=openLog;$('#logClose').onclick=closeLog;
$('#menuBtn').onclick=()=>{if($('#settings').classList.contains('hidden'))openSettings();else closeSettings()};
$('#resumeBtn').onclick=closeSettings;
$('#quitBtn').onclick=()=>{closeModal('#settings');paused=false;sfx.duck(false);startTitle()};
$('#playBtn').onclick=()=>startRoute(routeIdx);
$('#resTitle').onclick=()=>{closeModal('#result');startTitle()};
$('#bookBtn').onclick=openBook;
$('#depotBtn').onclick=openDepot;$('#resDepot').onclick=openDepot;$('#depClose').onclick=closeDepot;
function closeDepot(){closeModal('#depot');$('#result').classList.remove('under');if(!anyModal())paused=false;if(mode==='title'){buildRoutes();$('#depotBtn').focus({preventScroll:true})}}$('#bookClose').onclick=closeBook;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!paused)openSettings();sfx.suspend(document.hidden)});

