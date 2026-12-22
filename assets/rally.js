(()=>{
'use strict';
const decoderUrl=new URL('vendor/jsQR.js?v=1.4.0',document.currentScript.src).href;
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
function parseScan(hash){const h=new URLSearchParams(hash.slice(1)),s=h.get('s'),k=h.get('k');return s&&k?{storeId:s,secret:k}:null;}
function savePending(scan){pending={...scan,at:Date.now()};store.set(prefix+'scan',JSON.stringify(pending));}
// QR 內容：#s=店家id&k=店家密鑰。讀完立刻從網址列移除，避免被連同網址分享。
function readScan(){
 const h=parseScan(location.hash);
 if(h){savePending(h);history.replaceState(null,'',location.pathname);}
 else{try{const p=JSON.parse(store.get(prefix+'scan'));if(p&&Date.now()-p.at<900000)pending=p;}catch{}}
}
function clearScan(){pending=null;store.set(prefix+'scan',null);}
function paint(){
 const open=info?.phase==='open',scanStore=pending&&info?.stores.find(s=>s.id===pending.storeId);
 show('#login',open&&!me);show('#board',!!me);show('#logout',!!me);show('#scan',open&&!!me&&!!scanStore);show('#camera-entry',open&&!scanStore);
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
// 網頁內相機掃碼：只取出店家 id 與密鑰，不會開啟掃到的網址。
let stream=null,cameraRun=0,decoder=null;
const cameraStatus=t=>{$('#camera-status').textContent=t;};
function loadDecoder(){return decoder||=new Promise((ok,no)=>{const s=document.createElement('script');s.src=decoderUrl;s.onload=()=>ok(window.jsQR);s.onerror=()=>{decoder=null;s.remove();no(Error('掃碼功能載入失敗，請檢查網路後再試一次'));};document.head.append(s);});}
function stopCamera(){cameraRun++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('#camera-video').srcObject=null;}
function cameraError(e){return {NotAllowedError:'沒有相機權限。請到瀏覽器設定允許使用相機，或改用手機內建相機掃描',NotFoundError:'這台裝置找不到相機，請改用手機掃描',NotReadableError:'相機正被其他 App 使用，請關閉後再試一次'}[e.name]||(e instanceof DOMException?'相機無法開啟，請改用手機內建相機掃描':e.message);}
function readQr(text){try{const u=new URL(text),scan=parseScan(u.hash);return scan&&/\/rally\//.test(u.pathname)&&info.stores.some(s=>s.id===scan.storeId)?scan:null;}catch{return null;}}
async function openCamera(){
 say('');
 if(!navigator.mediaDevices?.getUserMedia){say('這個瀏覽器不能開相機。請改用 Safari 或 Chrome 開啟本頁，或用手機內建相機掃描');return;}
 const run=++cameraRun,video=$('#camera-video');cameraStatus('正在開啟相機…');$('#camera').showModal();
 try{
  const [s,decode]=await Promise.all([navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}}).then(x=>{if(run!==cameraRun)x.getTracks().forEach(t=>t.stop());else stream=x;return x;}),loadDecoder()]);
  if(run!==cameraRun)return;
  video.srcObject=s;await video.play();if(run!==cameraRun)return;cameraStatus('把 QR code 放進框框裡');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  const tick=()=>{
   if(run!==cameraRun)return;
   if(video.readyState>=2&&video.videoWidth){
    const k=Math.min(1,800/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.round(video.videoWidth*k);canvas.height=Math.round(video.videoHeight*k);
    ctx.drawImage(video,0,0,canvas.width,canvas.height);const f=ctx.getImageData(0,0,canvas.width,canvas.height),qr=decode(f.data,f.width,f.height,{inversionAttempts:'dontInvert'});
    if(qr?.data){const scan=readQr(qr.data);if(scan){scanned(scan);return;}cameraStatus('這不是特約集點的 QR code，換一張試試');}
   }
   setTimeout(tick,120);
  };tick();
 }catch(e){if(run!==cameraRun)return;$('#camera').close();say(cameraError(e));}
}
function scanned(scan){
 $('#camera').close();navigator.vibrate?.(60);savePending(scan);paint();
 const s=info.stores.find(x=>x.id===scan.storeId);
 if(!me){say(`掃到「${s.name}」了！填好資料就能集點。`,'good');$('#student-id').focus();}
 else if(!s.pin)$('#stamp').click();
}
$('#camera-open').addEventListener('click',openCamera);
$('#camera-close').addEventListener('click',()=>$('#camera').close());
$('#camera').addEventListener('close',stopCamera);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)$('#camera').close();});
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
