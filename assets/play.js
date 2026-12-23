// 首頁互動：餐桌插畫、優惠跑馬燈、滑卡選店、今日好店籤、收藏愛心。不連線、不傳送資料。
(()=>{
'use strict';
const q=(s,r=document)=>r.querySelector(s),all=window.PERKS_DATA||[];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calm=()=>WheelFX.reduced();
const ICONS={'sheet-oo-14':'🍝','sheet-oo-15':'🍢','sheet1-029':'🥘','sheet-oo-31':'🍵','sheet-oo-38':'📚','jian-yi-mian-huaxin':'🍗','sheet-oo-57':'🥐','sheet-oo-65':'🍲','sheet-oo-67':'🧋','sheet-oo-69':'🍢','sheet-oo-71':'🍳','sheet-oo-76':'🥞','oo-tower-lucky':'🎂','oo-one-tingzhou':'🎲'};
const BY_CATEGORY={'日常餐食':'🍽️','咖啡甜點':'🍰','休閒娛樂':'🎲','生活選物':'🛍️'};
const icon=s=>ICONS[s.id]||BY_CATEGORY[s.category]||'🏠';
const name=s=>String(s.name).replace(/[（(].*?[)）]/g,'').trim();
const offer=s=>String(s.offer).split('\n')[0].replace(/^\d+\.\s*/,'');
const byId=id=>all.find(s=>s.id===id);
const open=id=>openStore(stores.findIndex(s=>s.id===id));
const random=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return Math.floor(a[0]/4294967296*n);};
const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}};
/* ---------- 結帳時給店員看：大字優惠與走動的時間 ---------- */
{
 const card=document.createElement('dialog');card.id='counter';card.setAttribute('aria-labelledby','counter-title');document.body.append(card);let timer=0;
 const clock=()=>{const t=q('time',card);if(t)t.textContent=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date());};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-counter]'),s=b&&stores.find(x=>x.id===b.dataset.counter);if(!s)return;
  card.innerHTML=`<p>臺科大學生特約優惠</p><h2 id="counter-title">${esc(name(s))}</h2><strong>${esc(s.offer)}</strong><p>請和學生證一起出示。實際優惠以店家公告為準。</p><time></time><button type="button" autofocus>關閉</button>`;
  clock();clearInterval(timer);timer=setInterval(clock,1000);card.showModal();});
 card.addEventListener('click',e=>{if(e.target.closest('button'))card.close();});card.addEventListener('close',()=>clearInterval(timer));
}

if(!all.length)return;
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)open(b.dataset.open);});

/* ---------- 餐桌插畫：拖曳或按按鈕捲麵 ---------- */
async function table(){
 const img=q('#hero-image');if(!img||!/\.svg/.test(img.getAttribute('src')))return;
 let text;try{const r=await fetch(img.src);if(!r.ok)return;text=await r.text();}catch{return;}
 const svg=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
 if(svg.nodeName!=='svg')return;
 const NS='http://www.w3.org/2000/svg',noodles=[...svg.children].find(n=>n.nodeName==='g'&&n.children.length>60);
 if(!noodles)return;
 svg.setAttribute('role','img');svg.setAttribute('aria-label',img.alt);svg.classList.add('table-art');
 noodles.classList.add('noodles');
 const steam=document.createElementNS(NS,'g');steam.setAttribute('class','steam');
 steam.innerHTML='<path d="M270 178q-16-22 0-44t0-44"/><path d="M308 168q-16-22 0-44t0-44"/><path d="M346 178q-16-22 0-44t0-44"/>';svg.append(steam);
 img.replaceWith(svg);
 const tag=q('.hero-caption-tag'),btn=document.createElement('button');btn.type='button';btn.className='twirl';btn.textContent='🍴 捲一口，看今天吃哪家';q('.hero-visual').append(btn);
 let angle=0,speed=0,frame=0,last=0,drag=null,moved=0,lastPick='';
 const paint=()=>noodles.setAttribute('transform',`rotate(${angle.toFixed(2)} 308 239)`);
 const loop=now=>{const k=Math.min(3,(now-last)/16.7);last=now;if(!drag){angle+=speed*k;speed*=Math.pow(.965,k);}paint();if(drag||Math.abs(speed)>.05)frame=requestAnimationFrame(loop);else{frame=0;svg.classList.remove('is-hot');}};
 const run=()=>{if(!frame){last=performance.now();frame=requestAnimationFrame(loop);}};
 const spin=v=>{if(calm())return;speed=v;svg.classList.add('is-hot');run();};
 const suggest=()=>{const foods=all.filter(s=>['日常餐食','咖啡甜點'].includes(s.category)&&s.id!==lastPick),s=foods[random(foods.length)];lastPick=s.id;
  tag.innerHTML=`<span>${icon(s)} 這一口的靈感</span><b>${esc(name(s))}</b><button type="button" data-open="${esc(s.id)}">看優惠 →</button>`;tag.setAttribute('role','status');tag.classList.remove('is-new');void tag.offsetWidth;tag.classList.add('is-new');};
 btn.addEventListener('click',()=>{spin(16);suggest();});
 const at=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*640-308,y=(e.clientY-r.top)/r.height*480-239;return {deg:Math.atan2(y,x)*180/Math.PI,dist:Math.hypot(x,y)};};
 svg.addEventListener('pointerdown',e=>{const p=at(e);if(p.dist>162||calm())return;drag=p.deg;moved=0;speed=0;svg.setPointerCapture(e.pointerId);svg.classList.add('is-hot','is-held');run();});
 svg.addEventListener('pointermove',e=>{if(drag===null)return;const d=at(e).deg,step=((d-drag+540)%360)-180;drag=d;angle+=step;moved+=Math.abs(step);speed=speed*.6+step*.4;});
 const drop=()=>{if(drag===null)return;drag=null;svg.classList.remove('is-held');speed=Math.max(-22,Math.min(22,speed));if(moved>200)suggest();run();};
 svg.addEventListener('pointerup',drop);svg.addEventListener('pointercancel',drop);
 if(!calm())spin(9);
}
table();

/* ---------- 優惠跑馬燈 ---------- */
const ticker=q('#ticker');
{
 const items=all.map(s=>`<li><button type="button" data-open="${esc(s.id)}"><i aria-hidden="true">${icon(s)}</i><b>${esc(name(s))}</b>${esc(offer(s))}</button></li>`).join('');
 ticker.innerHTML=`<div class="ticker-window"><ul>${items}</ul><ul aria-hidden="true">${items.replaceAll('<button ','<button tabindex="-1" ')}</ul></div><button type="button" class="ticker-pause" aria-pressed="false" aria-label="暫停跑馬燈">❚❚</button>`;ticker.hidden=false;
 q('.ticker-pause').addEventListener('click',e=>{const stop=ticker.classList.toggle('is-paused');e.currentTarget.textContent=stop?'▶':'❚❚';e.currentTarget.setAttribute('aria-pressed',String(stop));});
}

/* ---------- 滑卡選店 ---------- */
const deck=q('#deck'),controls=q('#deck-controls'),status=q('#deck-status'),result=q('#deck-result'),intro=q('#deck-intro');
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei'}).format(new Date());
const friend=(()=>{const m=location.hash.match(/^#with=([\w,-]+)$/);const ids=m?m[1].split(',').filter(byId):[];return ids.length?new Set(ids):null;})();
let order=[],at=0,likes=[],busy=false,round=0;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
function cardHtml(s,depth){return `<article class="swipe-card" data-id="${esc(s.id)}" style="--depth:${depth}" ${depth?'aria-hidden="true"':''}><div class="swipe-art" data-kind="${esc(s.category)}">${s.image?`<img src="${esc(s.image)}" alt="" draggable="false">`:`<span aria-hidden="true">${icon(s)}</span>`}</div><div class="swipe-copy"><small>${esc(s.area)}・${esc(s.category)}</small><h3>${esc(name(s))}</h3><p>${esc(offer(s))}</p></div><em class="mark yes" aria-hidden="true">想去</em><em class="mark no" aria-hidden="true">跳過</em></article>`;}
function draw(){
 deck.innerHTML=order.slice(at,at+3).map(cardHtml).reverse().join('');
 status.innerHTML=`<span class="sr-only">${esc(name(order[at]))}，${esc(offer(order[at]))}。</span>第 ${at+1} 家，共 ${order.length} 家・已選 ${likes.length} 家`;
 q('[data-swipe="back"]').disabled=!at;
 const top=deck.lastElementChild;if(top)grab(top);
}
function start(){round++;order=shuffle(all);at=0;likes=[];busy=false;result.hidden=true;deck.hidden=controls.hidden=status.hidden=false;draw();}
function choose(yes){
 if(busy||deck.hidden||at>=order.length)return;busy=true;const card=deck.lastElementChild,id=order[at].id;
 likes=likes.filter(x=>x!==id);if(yes)likes.push(id);
 const next=()=>{busy=false;at++;if(at>=order.length)finish();else draw();};
 WheelFX.tick();
 if(calm()||!card.animate){next();return;}
 card.classList.add(yes?'is-yes':'is-no');
 const x=(yes?1:-1)*(deck.offsetWidth+160);
 card.style.transition='none';
 card.animate([{transform:card.style.transform||'none'},{transform:`translate(${x}px,40px) rotate(${yes?24:-24}deg)`}],{duration:300,easing:'ease-in',fill:'forwards'});
 setTimeout(next,260);
}
function grab(card){
 let x0=0,y0=0,x=0,held=false,t0=0,finger=null;
 card.addEventListener('pointerdown',e=>{if(busy||held||e.button)return;held=true;finger=e.pointerId;x=0;x0=e.clientX;y0=e.clientY;t0=e.timeStamp;card.setPointerCapture(e.pointerId);card.style.transition='none';});
 card.addEventListener('pointermove',e=>{if(!held||e.pointerId!==finger)return;x=e.clientX-x0;const y=(e.clientY-y0)*.25;card.style.transform=`translate(${x}px,${y}px) rotate(${x/16}deg)`;card.style.setProperty('--yes',Math.max(0,Math.min(1,x/90)));card.style.setProperty('--no',Math.max(0,Math.min(1,-x/90)));});
 const back=()=>{held=false;card.style.transition='';card.style.transform='';card.style.setProperty('--yes',0);card.style.setProperty('--no',0);};
 card.addEventListener('pointerup',e=>{if(!held||e.pointerId!==finger)return;held=false;const fast=Math.abs(x)>35&&Math.abs(x)/(e.timeStamp-t0)>.55;if(Math.abs(x)>90||fast)choose(x>0);else back();});
 card.addEventListener('pointercancel',e=>{if(e.pointerId===finger)back();});
}
controls.addEventListener('click',e=>{const act=e.target.closest('[data-swipe]')?.dataset.swipe;if(act==='yes'||act==='no')choose(act==='yes');if(act==='back'&&at&&!busy){at--;likes=likes.filter(id=>id!==order[at].id);draw();}});
q('.play-deck').addEventListener('keydown',e=>{if(deck.hidden||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();choose(e.key==='ArrowRight');});
function finish(){
 store.set('perks-picks',{date:today,ids:likes});const typing=q('.play-deck').contains(document.activeElement);
 deck.hidden=controls.hidden=status.hidden=true;result.hidden=false;
 const both=friend?likes.filter(id=>friend.has(id)):likes,list=both.map(byId).filter(Boolean);
 const title=friend?(list.length?`你們都想去這 ${list.length} 家！`:'這次沒有選到同一家'):(list.length?`你的口袋名單，${list.length} 家`:'一家都沒心動？');
 const note=list.length?(list.length>1?'還是選不出來，就讓它幫你決定。':'答案很明顯了，出發吧。'):(friend?'再滑一次，或直接交給轉盤。':'沒關係，交給轉盤或再滑一次。');
 result.innerHTML=`<h3 tabindex="-1">${title}</h3><p id="deck-note" role="status">${note}</p><ul>${list.map(s=>`<li><button type="button" data-open="${esc(s.id)}"><i aria-hidden="true">${icon(s)}</i><span><b>${esc(name(s))}</b>${esc(offer(s))}</span></button></li>`).join('')}</ul><div class="deck-actions">${list.length>1?'<button type="button" class="strong" data-do="decide">幫我決定一家</button>':''}${list.length?'':'<a class="strong" href="#wheel">去轉轉盤</a>'}${likes.length?`<button type="button" data-do="share">${friend?'把我的名單傳回去':'傳給朋友比對'}</button>`:''}${list.length?'<button type="button" data-do="save">全部加入收藏</button>':''}<button type="button" data-do="again">重新滑</button></div>`;
 if(typing)q('h3',result).focus({preventScroll:true});
 if(friend&&list.length){WheelFX.confetti(document.body);WheelFX.fanfare();}
}
function decide(){
 const items=[...result.querySelectorAll('li')],btn=q('[data-do="decide"]'),win=random(items.length),mine=round;btn.disabled=true;
 const mark=i=>items.forEach((n,k)=>n.classList.toggle('is-lit',k===i));
 const end=()=>{mark(win);items[win].classList.add('is-win');btn.disabled=false;const label=items[win].querySelector('b').textContent;q('#deck-note').textContent=`就決定是「${label}」！點店名看優惠。`;WheelFX.confetti(document.body);WheelFX.fanfare();};
 items.forEach(n=>n.classList.remove('is-win'));
 if(calm()){end();return;}
 const total=items.length*Math.max(2,Math.ceil(14/items.length))+win;let i=0;
 const step=()=>{if(mine!==round)return;mark(i%items.length);WheelFX.tick();if(i++===total){end();return;}setTimeout(step,55+Math.pow(i/total,3)*260);};step();
}
async function share(btn){
 const url=location.href.split('#')[0]+'#with='+likes.join(','),text='我選好想去的特約店家了，換你滑，看我們都想去哪一家：';
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text,url});return;}catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(text+url);btn.textContent='已複製連結，貼給朋友吧';}catch{prompt('複製這個連結傳給朋友',url);}
}
result.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;const act=b.dataset.do;
 if(act==='again')start();if(act==='decide')decide();if(act==='share')share(b);
 if(act==='save'){for(const n of result.querySelectorAll('li [data-open]'))saved.add(n.dataset.open);const kept=store.set('perks-saved',[...saved]);render();b.textContent=kept?'已加入收藏 ♥':'瀏覽器不允許儲存，關掉就會消失';b.disabled=true;}});
if(!friend&&location.hash.startsWith('#with='))intro.textContent='朋友選的店目前不在名單上，你可以先滑自己的。';
if(friend){intro.textContent=`朋友選好 ${friend.size} 家了。換你滑，滑完就知道你們都想去哪。`;q('.play-deck').classList.add('has-friend');}
start();
// 今天已經滑過、又收到朋友的連結：直接比對
if(friend){const mine=store.get('perks-picks');if(mine?.date===today&&Array.isArray(mine.ids)&&mine.ids.length){likes=mine.ids.filter(byId);finish();}addEventListener('load',()=>q('#play').scrollIntoView({block:'start'}));}
addEventListener('hashchange',()=>{if(location.hash.startsWith('#with='))location.reload();});

/* ---------- 今日好店籤 ---------- */
{
 const box=q('#daily-ticket'),canvas=q('#scratch'),reveal=q('#daily-reveal'),face=q('#daily-face');
 const day=Math.floor(Date.parse(today+'T00:00:00Z')/864e5),dow=new Date(today+'T00:00:00Z').getUTCDay();
 const openToday=all.filter(s=>!s.schedule||s.schedule[dow]),pool=openToday.length?openToday:all,s=pool[day*5%pool.length];
 const luck=['大吉','中吉','小吉','上上籤','食神眷顧'],good=['結帳前先拿出學生證','找同學一起去','今天走路過去','早點出發，避開人潮','拍一張分享給朋友'],bad=['結完帳才想到有優惠','餓到不行才決定','忘記帶學生證','說「都可以」','沒看營業時間就出門'];
 face.innerHTML=`<p class="luck">${luck[day%5]}</p><i aria-hidden="true">${icon(s)}</i><h3>${esc(name(s))}</h3><p class="daily-offer">${esc(offer(s))}</p><dl><dt>宜</dt><dd>${good[day*3%5]}</dd><dt>忌</dt><dd>${bad[day*2%5]}</dd></dl>`;
 const done=(party=true)=>{if(box.classList.contains('is-open'))return;box.classList.add('is-open');face.inert=false;face.removeAttribute('aria-hidden');reveal.textContent='看店家資訊';reveal.dataset.open=s.id;store.set('perks-daily',today);if(party){WheelFX.confetti(document.body);WheelFX.fanfare();}};
 face.inert=true;face.setAttribute('aria-hidden','true');
 reveal.addEventListener('click',e=>{if(!reveal.dataset.open){e.stopPropagation();done();}});
 if(store.get('perks-daily')===today)done(false);
 else{
  const g=canvas.getContext('2d');const small=document.createElement('canvas');small.width=small.height=32;const sg=small.getContext('2d',{willReadFrequently:true});let last=null,moves=0;
  const cover=()=>{const r=canvas.getBoundingClientRect();if(!r.width)return;const d=Math.min(2,devicePixelRatio||1);canvas.width=r.width*d;canvas.height=r.height*d;g.scale(d,d);
   const w=r.width,h=r.height;g.fillStyle='#e3b04b';g.fillRect(0,0,w,h);g.fillStyle='#d39c33';for(let y=0;y<h+30;y+=30)for(let x=(y/30%2)*15;x<w+30;x+=30){g.beginPath();g.arc(x,y,5,0,7);g.fill();}
   g.fillStyle='#3a1d14';g.textAlign='center';g.font='800 24px Arial,"Microsoft JhengHei",sans-serif';g.fillText('刮開今日好店',w/2,h/2);g.font='14px Arial,"Microsoft JhengHei",sans-serif';g.fillText('用手指或滑鼠左右刮',w/2,h/2+28);};
  cover();let width=innerWidth;addEventListener('resize',()=>{if(innerWidth!==width&&!moves&&!box.classList.contains('is-open')){width=innerWidth;cover();}});
  const point=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const rub=e=>{const p=point(e);g.globalCompositeOperation='destination-out';g.lineWidth=46;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...(last||p));g.lineTo(p[0]+.1,p[1]);g.stroke();last=p;if(++moves%6===0)WheelFX.tick();if(moves%10===0)check();};
  const check=()=>{sg.clearRect(0,0,32,32);sg.drawImage(canvas,0,0,32,32);const data=sg.getImageData(0,0,32,32).data;let clear=0;for(let i=3;i<data.length;i+=4)if(data[i]<90)clear++;if(clear/1024>.45)done();};
  canvas.addEventListener('pointerdown',e=>{last=null;canvas.setPointerCapture(e.pointerId);rub(e);});
  canvas.addEventListener('pointermove',e=>{if(last)rub(e);});
  for(const t of ['pointerup','pointercancel'])canvas.addEventListener(t,()=>{if(last){last=null;check();}});
 }
}

/* ---------- 小動畫 ---------- */
// 收藏時噴愛心（捕捉階段先取位置，清單隨後會重畫）
document.addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(!b||calm()||saved.has(b.dataset.save))return;const r=b.getBoundingClientRect();
 for(let i=0;i<9;i++){const h=document.createElement('span');h.className='heart';h.textContent='♥';h.setAttribute('aria-hidden','true');h.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px`;document.body.append(h);const a=(i/9)*6.28,d=34+Math.random()*30;h.animate([{transform:'translate(-50%,-50%) scale(.4)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d-24}px)) scale(${.8+Math.random()*.7})`,opacity:0}],{duration:650+Math.random()*250,easing:'cubic-bezier(.1,.7,.3,1)'}).onfinish=()=>h.remove();}},true);
// 切換分類時，清單依序滑入
q('#categories').addEventListener('click',()=>{const c=q('#cards');c.classList.remove('is-dealing');void c.offsetWidth;c.classList.add('is-dealing');setTimeout(()=>c.classList.remove('is-dealing'),900);});
// 主打卡片：補上圖示，滑鼠經過時微微傾斜
for(const card of document.querySelectorAll('#weekly .feature-card')){
 const s=byId(q('[data-feature]',card)?.dataset.feature),ph=q('.photo-placeholder',card);if(s&&ph)ph.insertAdjacentHTML('afterbegin',`<i class="placeholder-icon">${icon(s)}</i>`);
 if(matchMedia('(hover:hover)').matches&&!calm()){card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.transform=`perspective(900px) rotateX(${((e.clientY-r.top)/r.height-.5)*-7}deg) rotateY(${((e.clientX-r.left)/r.width-.5)*9}deg)`;});card.addEventListener('pointerleave',()=>card.style.transform='');}
}
})();
