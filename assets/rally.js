(()=>{
'use strict';
const decoderUrl=new URL('vendor/jsQR.js?v=1.4.0',document.currentScript.src).href,siteUrl=new URL('../',document.currentScript.src).href;
const $=s=>document.querySelector(s),local=['localhost','127.0.0.1'].includes(location.hostname);
const demo=document.body.dataset.mode==='demo',prefix=demo?'perks-rally-demo-':'perks-rally-';
const api=demo?window.PERKS_CONFIG?.rallyDemoUrl||'':local?'/rally-api':window.PERKS_CONFIG?.rallyUrl||'';
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
const {bun,beam,beamOnce,stamp}=PlayFX,guide=bun($('#guide'),['加油！','掃 QR 就能集點','我也想去']),mate=bun($('#result-bun'),['好耶！','走吧！']);let fresh=null,greeted=false;
let info=null,token=store.get(prefix+'token'),me=null,pending=null,studentId='';
const show=(s,on)=>{$(s).hidden=!on;};
function say(text,kind='error'){const m=$('#message');m.textContent=text;m.className=kind;m.hidden=!text;if(text)m.scrollIntoView({block:'nearest',behavior:'smooth'});}
async function call(action,data={}){
 let r;try{r=demo&&!api?window.RallyDemo.call({action,token,...data}):await (await fetch(api,{method:'POST',body:JSON.stringify({action,token,...data})})).json();}catch{throw Error('連線失敗，請檢查網路後再試一次');}
 if(!r.ok){if(r.login){token=null;me=null;store.set(prefix+'token',null);paint();}throw Error(r.error);}
 return r;
}
// 結果視窗：不會自動消失，要自己按才關。
let popupMain=null,popupBusy=false;
function popup({icon,title,text='',stores=false,main,close='關閉',wait=false}){
 $('#result-icon').textContent=icon;$('#result-title').textContent=title;$('#result-text').textContent=text;popupBusy=wait;popupMain=main?.[1]||null;
 const left=stores&&me?info.stores.filter(s=>!me.stamps.includes(s.id)):[];show('#result-stores',left.length>0);
 $('#result-stores ul').replaceChildren(...left.map(s=>{const li=document.createElement('li'),a=document.createElement('a');a.href=siteUrl+'stores/'+encodeURIComponent(s.id)+'/';a.target='_blank';a.rel='noopener';a.textContent=s.name;li.append(a);return li;}));
 show('#result-main',!!main);$('#result-main').textContent=main?.[0]||'';show('#result-close',!wait);$('#result-close').textContent=close;
 const d=$('#result');if(!d.open)d.showModal();d.scrollTop=0;
 mate.rest();if(wait)mate.think('');else if('✅🎉👋🔑'.includes(icon))mate.cheer('');else mate.pass('');
}
function closePopup(){popupBusy=false;if($('#result').open)$('#result').close();}
// 關掉結果視窗後，才在集點卡上蓋章
$('#result').addEventListener('close',()=>{const b=$('#fresh-stamp');fresh=null;if(!b)return;b.removeAttribute('id');if(WheelFX.reduced()||$('#camera').open)return;b.scrollIntoView({block:'center',behavior:'smooth'});b.classList.add('is-waiting');
 setTimeout(()=>{b.classList.remove('is-waiting');stamp(b);b.classList.add('is-new');setTimeout(()=>{WheelFX.tick();beam($('.summary'));guide.cheer('又一家！');},480);},420);});
function popupDuplicate(name){const all=me.stamps.length>=info.stores.length;popup({icon:'👀',title:'這家已經掃過囉',text:all?`「${name}」已經集過點了，而且你已經走完全部店家，太厲害了！`:`「${name}」已經集過點了，不會重複計算。換一家特約店家，掃新的 QR code 吧！`,stores:true,main:all?null:['📷 掃下一家',openCamera],close:'看我的集點卡'});}
function popupLocation(message){popup({icon:'📍',title:'需要開啟定位才能參加',text:message+'\n\niPhone：設定 → 隱私權與安全性 → 定位服務，打開後在 Safari 選「允許」。\nAndroid：打開手機定位，再點網址列左邊的圖示允許「位置」。',main:['我開好了，再試一次',openCamera]});}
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
 $('#stamps').replaceChildren(...info.stores.map(s=>{const li=document.createElement('li'),got=me.stamps.includes(s.id);li.className=got?'got':'';const b=document.createElement('b');b.textContent=got?'✓':'';if(s.id===fresh)b.id='fresh-stamp';const t=document.createElement('span');t.textContent=s.name;li.append(b,t);if(got)li.setAttribute('aria-label',s.name+'，已集點');return li;}));
}
function enter(r){token=r.token;store.set(prefix+'token',token);me=r;show('#code-form',true);show('#verify-form',false);paint();
 const s=pendingStore();if(s&&!s.pin)collect();else say(s?'報名成功！請店員輸入店員碼後集點。':'報名成功！可以開始掃 QR code 了。','good');}
function pendingStore(){return pending&&info?.stores.find(s=>s.id===pending.storeId);}
let place=null;
function locate(){if(place&&Date.now()-place.at<60000)return Promise.resolve(place);return new Promise((ok,no)=>{
 const bad=m=>no(Object.assign(Error(m),{location:true}));
 if(!navigator.geolocation)return bad('這個瀏覽器不支援定位，請改用 Safari 或 Chrome 開啟。');
 navigator.geolocation.getCurrentPosition(p=>{place={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,at:Date.now()};ok(place);},e=>bad(e.code===1?'你還沒有允許這個網頁使用定位，所以不能集點。':'目前抓不到你的位置，請確認手機定位已開啟，或走到店門口再試。'),{enableHighAccuracy:true,timeout:15000,maximumAge:0});});}
$('#code-form').addEventListener('submit',e=>{e.preventDefault();busy(e.submitter,async()=>{studentId=$('#student-id').value;const name=$('#player-name').value,consent=$('#consent').checked;
 if(info.testMode){enter(await call('register',{studentId,name,consent}));return;}
 const r=await call('requestCode',{studentId,name,consent});$('#sent-to').textContent=`驗證碼已寄到 ${r.sentTo}，10 分鐘內有效。`;show('#code-form',false);show('#verify-form',true);$('#code').value='';$('#code').focus();});});
$('#verify-form').addEventListener('submit',e=>{e.preventDefault();busy(e.submitter,async()=>{enter(await call('verify',{studentId,name:$('#player-name').value,code:$('#code').value}));});});
$('#back').addEventListener('click',()=>{show('#code-form',true);show('#verify-form',false);});
$('#logout').addEventListener('click',()=>{token=null;me=null;store.set(prefix+'token',null);say('');paint();});
let collecting=false;
async function collect(){
 const s=pendingStore();if(!s||collecting)return;collecting=true;say('');
 try{
  if(me.stamps.includes(s.id)){clearScan();paint();popupDuplicate(s.name);return;}
  popup({icon:'⏳',title:'正在集點…',text:`正在記錄「${s.name}」，請不要關閉畫面。`,wait:true});
  const p=info.requireLocation?await locate():{},before=me.tickets;
  const r=await call('stamp',{storeId:pending.storeId,secret:pending.secret,pin:$('#pin').value,lat:p.lat,lng:p.lng,accuracy:p.accuracy});
  me=r;fresh=r.already?null:s.id;clearScan();$('#pin').value='';paint();
  if(r.already){popupDuplicate(r.storeName);return;}
  const n=r.stamps.length,next=info.steps.find(x=>x>n),won=r.tickets>before;
  popup({icon:won?'🎉':'✅',title:won?'集點成功，獲得一張抽獎券！':'集點成功！',text:`「${r.storeName}」已經記錄。\n目前集了 ${n} / ${info.stores.length} 家，有 ${r.tickets} 張抽獎券。${next?`\n再 ${next-n} 家就能多一張抽獎券。`:''}`,main:n<info.stores.length?['📷 掃下一家',openCamera]:null,close:'看我的集點卡'});
  WheelFX.fanfare();if(won){WheelFX.confetti($('#result'));beam($('#result'));}
 }catch(e){
  if(e.location)popupLocation(e.message);
  else popup({icon:'⚠️',title:'這次沒有集到點',text:e.message,main:pendingStore()&&me?['再試一次',collect]:null});
 }finally{collecting=false;}
}
$('#stamp').addEventListener('click',collect);
$('#result-main').addEventListener('click',()=>{const f=popupMain;closePopup();f?.();});
$('#result-close').addEventListener('click',closePopup);
$('#result').addEventListener('cancel',e=>{if(popupBusy)e.preventDefault();});
// 網頁內相機掃碼：只取出店家 id 與密鑰，不會開啟掃到的網址。
let stream=null,cameraRun=0,decoder=null;
const cameraStatus=t=>{$('#camera-status').textContent=t;};
function loadDecoder(){return decoder||=new Promise((ok,no)=>{const s=document.createElement('script');s.src=decoderUrl;s.onload=()=>ok(window.jsQR);s.onerror=()=>{decoder=null;s.remove();no(Error('掃碼功能載入失敗，請檢查網路後再試一次'));};document.head.append(s);});}
function stopCamera(){cameraRun++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('#camera-video').srcObject=null;}
function cameraError(e){return {NotAllowedError:'沒有相機權限。請到瀏覽器設定允許使用相機，或改用手機內建相機掃描',NotFoundError:'這台裝置找不到相機，請改用手機掃描',NotReadableError:'相機正被其他 App 使用，請關閉後再試一次'}[e.name]||(e instanceof DOMException?'相機無法開啟，請改用手機內建相機掃描':e.message);}
function readQr(text){try{const u=new URL(text),scan=parseScan(u.hash);return scan&&/\/rally\//.test(u.pathname)&&info.stores.some(s=>s.id===scan.storeId)?scan:null;}catch{return null;}}
async function openCamera(){
 say('');const noCamera=text=>popup({icon:'📷',title:'相機打不開',text,main:['再試一次',openCamera]});
 if(!navigator.mediaDevices?.getUserMedia){noCamera('這個瀏覽器不能開相機。請改用 Safari 或 Chrome 開啟本頁，或用手機內建相機掃描。');return;}
 if(info.requireLocation){
  popup({icon:'📍',title:'先確認定位',text:'集點需要定位來確認你在店裡。\n手機跳出詢問時，請按「允許」。',wait:true});
  try{await locate();}catch(e){popupLocation(e.message);return;}
  closePopup();
 }
 // 從手機相機掃進來、還沒集到點的：定位好了就直接集點
 const waiting=pendingStore();if(waiting&&me&&!waiting.pin){collect();return;}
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
 }catch(e){if(run!==cameraRun)return;$('#camera').close();noCamera(cameraError(e));}
}
function scanned(scan){
 $('#camera').close();navigator.vibrate?.(60);savePending(scan);paint();
 const s=pendingStore();
 if(!me)popup({icon:'👋',title:`掃到「${s.name}」了！`,text:'先填學號和姓名，送出後就會自動幫你集這一點。',main:['去填資料',()=>$('#student-id').focus()]});
 else if(!s.pin||me.stamps.includes(s.id))collect();
 else popup({icon:'🔑',title:`掃到「${s.name}」了！`,text:'這家店需要店員輸入店員碼，請把手機交給店員。',main:['輸入店員碼',()=>$('#pin').focus()]});
}
$('#camera-open').addEventListener('click',openCamera);
$('#camera-close').addEventListener('click',()=>$('#camera').close());
$('#camera').addEventListener('close',stopCamera);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)$('#camera').close();});
async function start(){
 readScan();
 if(!api&&!demo){guide.sleep('準備中，先睡一下');$('#lead').textContent='集點活動準備中，敬請期待。';return;}
 try{
  info=await call('info');
  if(info.testMode)$('#join').textContent='開始集點';
  $('#steps').textContent=`集滿 ${info.steps.join('、')} 家，各得一張抽獎券。`;
  if(info.phase!=='open')$('#lead').textContent={off:'集點活動準備中，敬請期待。',before:`活動 ${info.startDate} 開始，先看看規則。`,ended:'活動已結束，謝謝參加！'}[info.phase];
  if(info.phase!=='open')guide.sleep();
  if(token)try{me=await call('me');}catch(e){say(e.message);}
  checkPending();
  if(info.phase==='open'){const n=me?.stamps.length||0,next=info.steps.find(x=>x>n);guide.say(!me?'一起去集點吧！':next?`再 ${next-n} 家就能抽獎`:'你全部走完了！',5000);beamOnce($('#camera-open'));}
 }catch(e){say(e.message);}
}
function checkPending(){
 if(pending&&info&&!pendingStore()){clearScan();popup({icon:'⚠️',title:'這個 QR code 不能用',text:'請掃特約店家店內的集點 QR code。'});}
 paint();const s=pendingStore();if(s&&me?.stamps.includes(s.id))collect();
}
addEventListener('hashchange',()=>{readScan();checkPending();});
start();
})();
