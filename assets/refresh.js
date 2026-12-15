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
let mode='food',filtered=[],candidates=[],spinning=false,angle=0,drawnKey=null;
const shortName=n=>String(n).replace(/[（(].*?[)）]/g,'').trim();
function matches(s){const price=q('#price-filter').value,offer=q('#offer-filter').value,service=q('#service-filter').value;const known=Number.isFinite(s.pricePerPerson)&&s.pricePerPerson>0,services=Array.isArray(s.serviceModes)?s.serviceModes:[];return (!price||(price==='unknown'?!known:known&&(price==='150'?s.pricePerPerson<=150:price==='300'?s.pricePerPerson>150&&s.pricePerPerson<=300:s.pricePerPerson>300)))&&(!offer||type(s)===offer)&&(!service||(service==='unknown'?!services.length:services.includes(service)));}
function drawWheel(){
 const wheel=q('#food-wheel'),n=candidates.length,cfg=WHEELS[mode];
 q('.wheel-hub').innerHTML=cfg.hub;
 if(!n){wheel.style.background='#eadfcd';wheel.querySelector('.wheel-labels').replaceChildren();return;}
 const step=360/n;
 wheel.style.background=n===1?COLORS[0]:`conic-gradient(${candidates.map((_,i)=>`${COLORS[i%COLORS.length]} ${i*step}deg ${(i+1)*step}deg`).join(',')})`;
 wheel.querySelector('.wheel-labels').innerHTML=candidates.map((s,i)=>`<span style="transform:rotate(${(i+.5)*step-90}deg)"><b>${esc(shortName(s.name))}</b></span>`).join('');
}
function update(list){
 if(list)filtered=list;
 const cfg=WHEELS[mode],next=filtered.filter(s=>cfg.categories.includes(s.category));
 candidates=next;
 const key=mode+':'+next.map(s=>s.id).join();
 q('#roulette-count').textContent=candidates.length?`目前有 ${candidates.length} 間店符合條件`:cfg.empty;
 const btn=q('#spin-store');btn.textContent=cfg.button;btn.disabled=spinning||!candidates.length;
 if(key!==drawnKey&&!spinning){drawWheel();drawnKey=key;}
}
function reset(){for(const id of ['price-filter','offer-filter','service-filter'])q('#'+id).value='';}
window.PerksRefresh={matches,update,reset};
for(const id of ['price-filter','offer-filter','service-filter'])q('#'+id).addEventListener('change',()=>{q('#roulette-result').replaceChildren();render();});
q('#apply-filters').addEventListener('click',()=>{render();q('#result-count').scrollIntoView({behavior:'smooth',block:'center'});});
for(const tab of document.querySelectorAll('[data-wheel]'))tab.addEventListener('click',()=>{
 if(spinning||tab.dataset.wheel===mode)return;mode=tab.dataset.wheel;
 for(const t of document.querySelectorAll('[data-wheel]'))t.setAttribute('aria-selected',String(t===tab));
 q('#roulette-result').replaceChildren();update();
});
q('#spin-store').addEventListener('click',()=>{
 if(spinning||!candidates.length)return;
 const pool=[...candidates],random=new Uint32Array(2);crypto.getRandomValues(random);
 const index=Math.floor(random[0]/4294967296*pool.length),selected=pool[index],step=360/pool.length;
 // 讓選中的扇形停在上方指針，並在扇形內稍微偏移
 const jitter=(random[1]/4294967296-.5)*step*.6,target=(360-((index+.5)*step+jitter))%360;
 angle+=1440+((target-angle%360)+360)%360;
 spinning=true;update();q('#roulette-result').textContent=WHEELS[mode].busy;q('#food-wheel').style.transform=`rotate(${angle}deg)`;
 setTimeout(()=>{spinning=false;update();const box=q('#roulette-result');box.innerHTML=`<p class="eyebrow">${WHEELS[mode].picked}</p><h3>${esc(selected.name)}</h3><p>${esc(selected.offer)}</p><button class="button" type="button">店家資訊 ↗</button>`;box.querySelector('button').addEventListener('click',()=>openStore(stores.findIndex(s=>s.id===selected.id)));},matchMedia('(prefers-reduced-motion: reduce)').matches?0:1800);
});
const list=window.PERKS_DATA||[];const picks=['sheet-oo-14','sheet-oo-65','oo-one-tingzhou'].map(id=>list.find(s=>s.id===id)).filter(Boolean);
q('#weekly-cards').innerHTML=picks.map(s=>`<article class="feature-card"><div class="feature-photo${s.image?'':' no-photo'}">${s.image?`<img src="${esc(s.image)}" alt="${esc(s.imageAlt||s.name)}" loading="lazy">`:`<div class="photo-placeholder" aria-hidden="true"><span>${esc(s.category)}</span><b>${esc(shortName(s.name))}</b><small>店家實拍照片準備中</small></div>`}</div><div class="feature-copy"><p class="eyebrow">${esc(s.area)}・${esc(s.category)}</p><h3>${esc(s.name)}</h3>${s.description?`<p>${esc(s.description)}</p>`:''}<p class="feature-offer">${esc(s.offer.split('\n')[0].replace(/^\d+\.\s*/,''))}</p><button type="button" data-feature="${esc(s.id)}">店家資訊 ↗</button></div></article>`).join('');
q('#weekly-cards').addEventListener('click',e=>{const b=e.target.closest('[data-feature]');if(b)openStore(stores.findIndex(s=>s.id===b.dataset.feature));});
for(const a of document.querySelectorAll('[data-guide]'))a.addEventListener('click',()=>{q('#reset-filters').click();const target=a.dataset.guide;category=stores.some(s=>s.category===target)?target:'全部';if(category==='全部'&&target==='甜點飲品')q('#search').value='甜';renderCategories();render();});
render();
})();
