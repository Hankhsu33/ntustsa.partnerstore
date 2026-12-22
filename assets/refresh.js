(()=>{
'use strict';
const q=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const type=s=>/折/.test(s.offer)?'discount':/送|贈|免費/.test(s.offer)?'gift':'other';
// 轉盤分類：美食（餐食、甜點飲品）與娛樂（休閒娛樂、生活選物）
const WHEELS={
 food:{categories:['日常餐食','咖啡甜點'],hub:'今天<br>吃什麼？',button:'轉一下，決定今天吃什麼',busy:'正在挑選今天的好味道…',picked:'今天就吃這一家',empty:'目前沒有符合條件的美食店家，試著放寬上方篩選。'},
 fun:{categories:['休閒娛樂','生活選物'],hub:'今天<br>玩什麼？',button:'轉一下，決定今天去哪玩',busy:'正在挑選今天的好去處…',picked:'今天就去這一家',empty:'目前沒有符合條件的娛樂店家，試著放寬上方篩選。'}
};
const COLORS=['#c74729','#f4c56e','#7e8b60','#e99873','#d6ac7a','#835b46','#b9583a','#e8b45a'];
let mode='food',filtered=[],candidates=[],spinning=false,angle=0,drawnKey=null,excluded=new Set(),history=[];
const shortName=n=>String(n).replace(/[（(].*?[)）]/g,'').trim();
function matches(s){const price=q('#price-filter').value,offer=q('#offer-filter').value,service=q('#service-filter').value;const known=Number.isFinite(s.pricePerPerson)&&s.pricePerPerson>0,services=Array.isArray(s.serviceModes)?s.serviceModes:[];return (!price||(price==='unknown'?!known:known&&(price==='150'?s.pricePerPerson<=150:price==='300'?s.pricePerPerson>150&&s.pricePerPerson<=300:s.pricePerPerson>300)))&&(!offer||type(s)===offer)&&(!service||(service==='unknown'?!services.length:services.includes(service)));}
function drawWheel(){
 const wheel=q('#food-wheel'),n=candidates.length,cfg=WHEELS[mode];
 q('.wheel-hub').innerHTML=cfg.hub;
 if(!n){wheel.style.background='#eadfcd';wheel.querySelector('.wheel-highlight').style.background='';wheel.querySelector('.wheel-labels').replaceChildren();return;}
 const step=360/n;
 wheel.querySelector('.wheel-highlight').style.background='';
 wheel.style.background=n===1?COLORS[0]:`conic-gradient(${candidates.map((_,i)=>`${COLORS[i%COLORS.length]} ${i*step}deg ${(i+1)*step}deg`).join(',')})`;
 wheel.querySelector('.wheel-labels').innerHTML=candidates.map((s,i)=>`<span style="transform:rotate(${(i+.5)*step-90}deg)"><b>${esc(shortName(s.name))}</b></span>`).join('');
}
function update(list){
 if(list)filtered=list;
 const cfg=WHEELS[mode],pool=filtered.filter(s=>cfg.categories.includes(s.category)),next=pool.filter(s=>!excluded.has(s.id));
 candidates=next;
 const key=mode+':'+next.map(s=>s.id).join();
 const skipped=pool.length-next.length;
 q('#roulette-count').textContent=candidates.length?`目前有 ${candidates.length} 間店在轉盤上${skipped?`（已排除 ${skipped} 間）`:''}`:skipped?'符合條件的店家都被排除了，按「放回排除的店」重新開始。':cfg.empty;
 q('#restore-excluded').hidden=!excluded.size;q('#restore-excluded').disabled=spinning;
 const btn=q('#spin-store');btn.textContent=cfg.button;btn.disabled=spinning||!candidates.length;
 q('.wheel-hub').disabled=btn.disabled;
 if(key!==drawnKey&&!spinning){drawWheel();drawnKey=key;}
}
function reset(){for(const id of ['price-filter','offer-filter','service-filter'])q('#'+id).value='';}
window.PerksRefresh={matches,update,reset};
for(const id of ['price-filter','offer-filter','service-filter'])q('#'+id).addEventListener('change',()=>{q('#roulette-result').replaceChildren();render();});
q('#apply-filters').addEventListener('click',()=>{render();q('#result-count').scrollIntoView({behavior:'smooth',block:'center'});});
for(const tab of document.querySelectorAll('[data-wheel]'))tab.addEventListener('click',()=>{
 if(spinning||tab.dataset.wheel===mode)return;mode=tab.dataset.wheel;
 for(const t of document.querySelectorAll('[data-wheel]'))t.setAttribute('aria-selected',String(t===tab));
 q('.wheel-stage').classList.remove('is-win');
 q('#roulette-result').replaceChildren();update();
});
const stage=q('.wheel-stage'),pointer=q('.wheel-pointer');
const win=document.createElement('dialog');win.className='win-dialog';win.setAttribute('aria-labelledby','win-title');document.body.append(win);
const openInfo=id=>openStore(stores.findIndex(s=>s.id===id));
function mapUrl(s){return safeUrl(s.googleDirectionsUrl||'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(s.address||s.name));}
function renderHistory(){const box=q('#spin-history');box.hidden=!history.length;box.querySelector('ol').innerHTML=history.map(s=>`<li><button type="button" data-history="${esc(s.id)}">${esc(shortName(s.name))}</button></li>`).join('');}
function celebrate(selected,picked){
 history=[selected,...history.filter(s=>s.id!==selected.id)].slice(0,5);renderHistory();
 q('#roulette-result').innerHTML=`<p class="eyebrow">${picked}</p><h3>${esc(selected.name)}</h3><p>${esc(selected.offer)}</p><button class="button" type="button">店家資訊 ↗</button>`;
 q('#roulette-result button').addEventListener('click',()=>openInfo(selected.id));
 win.innerHTML=`<div class="win-card"><button type="button" class="win-close" data-act="close" aria-label="關閉">✕</button><p class="win-eyebrow">🎉 ${picked}</p><h3 id="win-title">${esc(selected.name)}</h3><p class="win-area">${esc(selected.area)}・${esc(selected.category)}</p><p class="win-offer">${esc(selected.offer)}</p><div class="win-actions"><button type="button" class="button" data-act="info">店家資訊</button><a class="button ghost" href="${esc(mapUrl(selected))}" target="_blank" rel="noopener noreferrer">導航過去 ↗</a><button type="button" data-act="again">再轉一次</button><button type="button" data-act="skip">不想要這間，排除再轉</button></div></div>`;
 win.onclick=e=>{const act=e.target===win?'close':e.target.closest('[data-act]')?.dataset.act;if(!act)return;win.close();if(act==='info')openInfo(selected.id);if(act==='skip'){excluded.add(selected.id);q('#roulette-result').replaceChildren();update();}if(act==='again'||act==='skip')startSpin();};
 win.showModal();WheelFX.confetti(win);WheelFX.fanfare();
}
function startSpin(){
 if(spinning||!candidates.length)return;
 const pool=[...candidates],random=new Uint32Array(2);crypto.getRandomValues(random);
 // 結果先抽好，動畫只負責轉到那一格
 const index=Math.floor(random[0]/4294967296*pool.length),selected=pool[index],step=360/pool.length,wheel=q('#food-wheel'),picked=WHEELS[mode].picked;
 const jitter=(random[1]/4294967296-.5)*step*.6,target=(360-((index+.5)*step+jitter))%360;
 const from=angle,to=from+2160+((target-from%360)+360)%360;angle=to;
 spinning=true;update();stage.classList.add('is-spinning');stage.classList.remove('is-win');
 wheel.querySelector('.wheel-highlight').style.background='';
 q('#roulette-result').textContent=WHEELS[mode].busy;
 let under=null;
 WheelFX.spin(from,to,5200,deg=>{
  wheel.style.transform=`rotate(${deg}deg)`;
  const at=Math.floor((((360-deg)%360+360)%360)/step);
  if(under!==null&&at!==under){WheelFX.tick();pointer.animate?.([{transform:'translateX(-50%) rotate(-24deg)'},{transform:'translateX(-50%) rotate(0)'}],{duration:110,easing:'ease-out'});}
  under=at;
 },()=>{
  spinning=false;stage.classList.remove('is-spinning');stage.classList.add('is-win');
  if(pool.length>1)wheel.querySelector('.wheel-highlight').style.background=`conic-gradient(#1a0f0ab3 0deg ${index*step}deg,#0000 ${index*step}deg ${(index+1)*step}deg,#1a0f0ab3 ${(index+1)*step}deg 360deg)`;
  update();setTimeout(()=>celebrate(selected,picked),WheelFX.reduced()?0:450);
 });
}
q('#spin-store').addEventListener('click',startSpin);
q('.wheel-hub').addEventListener('click',startSpin);
q('#restore-excluded').addEventListener('click',()=>{excluded.clear();q('#roulette-result').replaceChildren();update();});
q('#spin-history').addEventListener('click',e=>{const b=e.target.closest('[data-history]');if(b)openInfo(b.dataset.history);});
const sound=q('#wheel-sound');
function soundLabel(){sound.textContent=WheelFX.muted?'🔇 音效關':'🔊 音效開';sound.setAttribute('aria-pressed',String(!WheelFX.muted));}
sound.addEventListener('click',()=>{WheelFX.toggleMute();soundLabel();});soundLabel();
const list=window.PERKS_DATA||[];const picks=['sheet-oo-14','sheet-oo-65','oo-one-tingzhou'].map(id=>list.find(s=>s.id===id)).filter(Boolean);
q('#weekly-cards').innerHTML=picks.map(s=>`<article class="feature-card"><div class="feature-photo${s.image?'':' no-photo'}">${s.image?`<img src="${esc(s.image)}" alt="${esc(s.imageAlt||s.name)}" loading="lazy">`:`<div class="photo-placeholder" aria-hidden="true"><span>${esc(s.category)}</span><b>${esc(shortName(s.name))}</b><small>店家實拍照片準備中</small></div>`}</div><div class="feature-copy"><p class="eyebrow">${esc(s.area)}・${esc(s.category)}</p><h3>${esc(s.name)}</h3>${s.description?`<p>${esc(s.description)}</p>`:''}<p class="feature-offer">${esc(s.offer.split('\n')[0].replace(/^\d+\.\s*/,''))}</p><button type="button" data-feature="${esc(s.id)}">店家資訊 ↗</button></div></article>`).join('');
q('#weekly-cards').addEventListener('click',e=>{const b=e.target.closest('[data-feature]');if(b)openStore(stores.findIndex(s=>s.id===b.dataset.feature));});
for(const a of document.querySelectorAll('[data-guide]'))a.addEventListener('click',()=>{q('#reset-filters').click();const target=a.dataset.guide;category=stores.some(s=>s.category===target)?target:'全部';if(category==='全部'&&target==='甜點飲品')q('#search').value='甜';renderCategories();render();});
render();
})();
