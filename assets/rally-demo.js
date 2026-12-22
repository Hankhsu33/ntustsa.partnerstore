// 展示版：沒有接試算表時，用瀏覽器本機資料模擬後端，並顯示「後台紀錄」
(()=>{
'use strict';
const KEY='perks-rally-demo-db',$=s=>document.querySelector(s),steps=[5,10,14];
const stores=(window.PERKS_DATA||[]).map(s=>({id:s.id,name:s.name,pin:false}));
let db={players:[],stamps:[]};
const load=()=>{try{db=JSON.parse(localStorage.getItem(KEY))||db;}catch{}},save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));}catch{}};
const fail=(error,login)=>({ok:false,error,login});
const progress=p=>{const mine=db.stamps.filter(s=>s.studentId===p.studentId);return {ok:true,studentId:p.studentId,stamps:mine.map(s=>s.storeId),tickets:steps.filter(n=>mine.length>=n).length};};
function call(p){
 load();
 if(p.action==='info')return {ok:true,phase:'open',testMode:true,requireLocation:true,steps,stores,startDate:'',endDate:''};
 if(p.action==='register'){
  const id=String(p.studentId||'').trim().toUpperCase(),name=String(p.name||'').trim();
  if(!/^[A-Z][0-9A-Z]{8}$/.test(id))return fail('學號格式不正確，例如 B11312345');if(!name)return fail('請填寫姓名');
  let x=db.players.find(y=>y.studentId===id);if(x&&x.name!==name)return fail('這個學號已經用別的姓名報名了');
  if(!x){x={studentId:id,name,joinedAt:Date.now()};db.players.push(x);save();}
  return {token:id,...progress(x)};
 }
 const x=db.players.find(y=>y.studentId===p.token);if(!x)return fail('請先報名',true);
 if(p.action==='me')return progress(x);
 const s=stores.find(y=>y.id===p.storeId);if(!s||p.secret!=='demo')return fail('這個 QR code 無效，請掃店內的集點 QR code');
 const already=db.stamps.some(y=>y.studentId===x.studentId&&y.storeId===s.id);
 if(!already){db.stamps.push({time:Date.now(),studentId:x.studentId,name:x.name,storeId:s.id,storeName:s.name});save();}
 return {already,storeName:s.name,...progress(x)};
}
function table(head,rows){const t=document.createElement('table'),add=(cells,tag)=>{const tr=t.insertRow();cells.forEach(c=>{const e=document.createElement(tag);e.textContent=c;tr.append(e);});};add(head,'th');rows.forEach(r=>add(r,'td'));if(!rows.length)add(['還沒有資料',...head.slice(1).map(()=>'')],'td');return t;}
const time=t=>new Date(t).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
function paint(){load();const box=$('#admin-tables');if(!box)return;const h=t=>{const e=document.createElement('h3');e.textContent=t;return e;};
 box.replaceChildren(h('報名名單'),table(['學號','姓名','報名時間','集點'],db.players.map(p=>[p.studentId,p.name,time(p.joinedAt),db.stamps.filter(s=>s.studentId===p.studentId).length+' 家'])),h('集點紀錄'),table(['時間','學號','姓名','店家'],db.stamps.slice().reverse().map(s=>[time(s.time),s.studentId,s.name,s.storeName])));}
window.RallyDemo={call,paint};
addEventListener('DOMContentLoaded',()=>{
 if(window.PERKS_CONFIG?.rallyDemoUrl){$('#admin').hidden=true;$('#demo-note').textContent='展示版：資料會寫進試算表，請填假學號、假姓名，不要填真實個資。';return;}
 paint();
 $('#demo-reset').addEventListener('click',()=>{if(!confirm('清除這台裝置上的展示資料？'))return;for(const k of ['db','token','scan'])localStorage.removeItem('perks-rally-demo-'+k);location.reload();});
});
})();
