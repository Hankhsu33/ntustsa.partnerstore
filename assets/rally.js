(()=>{
'use strict';
const $=s=>document.querySelector(s),local=['localhost','127.0.0.1'].includes(location.hostname);
const demo=document.body.dataset.mode==='demo',prefix=demo?'perks-rally-demo-':'perks-rally-';
const api=demo?window.PERKS_CONFIG?.rallyDemoUrl||'':local?'/rally-api':window.PERKS_CONFIG?.rallyUrl||'';
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
let info=null,token=store.get(prefix+'token'),me=null,pending=null,studentId='';
const show=(s,on)=>{$(s).hidden=!on;};
function say(text,kind='error'){const m=$('#message');m.textContent=text;m.className=kind;m.hidden=!text;if(text)m.scrollIntoView({block:'nearest',behavior:'smooth'});}
async function call(action,data={}){
 let r;try{r=demo&&!api?window.RallyDemo.call({action,token,...data}):await (await fetch(api,{method:'POST',body:JSON.stringify({action,token,...data})})).json();}catch{throw Error('連線失敗，請檢查網路後再試一次');}
 if(!r.ok){if(r.login){token=null;me=null;store.set(prefix+'token',null);paint();}throw Error(r.error);}
 return r;
}
async function busy(button,work){button.disabled=true;const old=button.textContent;button.textContent='處理中…';say('');try{await work();}catch(e){say(e.message);}finally{button.disabled=false;button.textContent=old;}}
// QR 內容：#s=店家id&k=店家密鑰。讀完立刻從網址列移除，避免被連同網址分享。
function readScan(){
 const h=new URLSearchParams(location.hash.slice(1));
 if(h.get('s')&&h.get('k')){pending={storeId:h.get('s'),secret:h.get('k'),at:Date.now()};store.set(prefix+'scan',JSON.stringify(pending));history.replaceState(null,'',location.pathname);}
 else{try{const p=JSON.parse(store.get(prefix+'scan'));if(p&&Date.now()-p.at<900000)pending=p;}catch{}}
}
function clearScan(){pending=null;store.set(prefix+'scan',null);}
function paint(){
 const open=info?.phase==='open',scanStore=pending&&info?.stores.find(s=>s.id===pending.storeId);
 show('#login',open&&!me);show('#board',!!me);show('#logout',!!me);show('#scan',open&&!!me&&!!scanStore);
 if(scanStore){$('#scan-store').textContent=scanStore.name;show('#pin-field',scanStore.pin);show('#location-note',info.requireLocation);}
 if(open)$('#lead').textContent=!me&&scanStore?`先登入，就能在「${scanStore.name}」集點。`:'到店掃 QR code 集點，集滿就有抽獎券。';
 if(!me)return;
 const n=me.stamps.length,next=info.steps.find(x=>x>n);
 window.RallyDemo?.paint?.();
 $('#who').textContent=me.studentId;$('#count').textContent=`${n} / ${info.stores.length} 家`;$('#tickets').textContent=`${me.tickets} 張`;
 $('#next').textContent=next?`再 ${next-n} 家就能多一張抽獎券`:'抽獎券全部到手，等開獎！';
 $('#bar').style.width=`${Math.min(100,n/(next||n||1)*100)}%`;
 $('#stamps').replaceChildren(...info.stores.map(s=>{const li=document.createElement('li'),got=me.stamps.includes(s.id);li.className=got?'got':'';const b=document.createElement('b');b.textContent=got?'✓':'';const t=document.createElement('span');t.textContent=s.name;li.append(b,t);if(got)li.setAttribute('aria-label',s.name+'，已集點');return li;}));
}
function enter(r){token=r.token;store.set(prefix+'token',token);me=r;show('#code-form',true);show('#verify-form',false);paint();say(pending?'報名成功！現在可以集點了。':'報名成功！','good');}
function locate(){return new Promise((ok,no)=>{
 if(!navigator.geolocation)return no(Error('這個瀏覽器不支援定位，請改用 Safari 或 Chrome 開啟'));
 navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy}),e=>no(Error(e.code===1?'需要允許定位才能集點。請到瀏覽器設定開啟定位權限後再試':'抓不到定位，請到店門口再試一次')),{enableHighAccuracy:true,timeout:15000,maximumAge:0});});}
$('#code-form').addEventListener('submit',e=>{e.preventDefault();busy(e.submitter,async()=>{studentId=$('#student-id').value;const name=$('#player-name').value,consent=$('#consent').checked;
 if(info.testMode){enter(await call('register',{studentId,name,consent}));return;}
 const r=await call('requestCode',{studentId,name,consent});$('#sent-to').textContent=`驗證碼已寄到 ${r.sentTo}，10 分鐘內有效。`;show('#code-form',false);show('#verify-form',true);$('#code').value='';$('#code').focus();});});
$('#verify-form').addEventListener('submit',e=>{e.preventDefault();busy(e.submitter,async()=>{enter(await call('verify',{studentId,name:$('#player-name').value,code:$('#code').value}));});});
$('#back').addEventListener('click',()=>{show('#code-form',true);show('#verify-form',false);});
$('#logout').addEventListener('click',()=>{token=null;me=null;store.set(prefix+'token',null);say('');paint();});
$('#stamp').addEventListener('click',e=>busy(e.currentTarget,async()=>{
 const place=info.requireLocation?await locate():{},before=me.tickets;
 const r=await call('stamp',{storeId:pending.storeId,secret:pending.secret,pin:$('#pin').value,...place});
 me=r;clearScan();$('#pin').value='';paint();
 if(r.already){say(`「${r.storeName}」已經集過囉，換一家逛逛！`,'good');return;}
 say(r.tickets>before?`🎉 「${r.storeName}」集點成功，獲得一張抽獎券！`:`「${r.storeName}」集點成功！`,'good');
 WheelFX.fanfare();if(r.tickets>before)WheelFX.confetti(document.body);
}));
async function start(){
 readScan();
 if(!api&&!demo){$('#lead').textContent='集點活動準備中，敬請期待。';return;}
 try{
  info=await call('info');
  if(info.testMode)$('#join').textContent='開始集點';
  $('#steps').textContent=`集滿 ${info.steps.join('、')} 家，各得一張抽獎券。`;
  if(info.phase!=='open')$('#lead').textContent={off:'集點活動準備中，敬請期待。',before:`活動 ${info.startDate} 開始，先看看規則。`,ended:'活動已結束，謝謝參加！'}[info.phase];
  if(token)try{me=await call('me');}catch(e){say(e.message);}
  if(pending&&!info.stores.some(s=>s.id===pending.storeId)){clearScan();say('這個 QR code 無效，請掃店內的集點 QR code');}
  paint();
 }catch(e){say(e.message);}
}
addEventListener('hashchange',()=>{readScan();paint();});
start();
})();
