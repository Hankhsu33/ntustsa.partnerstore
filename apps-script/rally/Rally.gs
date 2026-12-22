// 臺科特約集點：Google 試算表後端
// 貼到「新建、不公開」的試算表：擴充功能 → Apps Script。步驟見 README.md。
const RALLY_STORES = [
  ["sheet-oo-14","義麵寶寶",24.982823,121.509708],
  ["sheet-oo-15","卜乘滷味",25.013415,121.535456],
  ["sheet1-029","純愛小吃",25.013816,121.533437],
  ["sheet-oo-31","敘方",25.013889,121.533763],
  ["sheet-oo-38","誠品書局",25.016997,121.533042],
  ["jian-yi-mian-huaxin","見一面",24.982563,121.507698],
  ["sheet-oo-57","山摺山甜點",25.016838,121.532478],
  ["sheet-oo-65","肉骨潘",25.015695,121.532812],
  ["sheet-oo-67","蓋厚茶",25.015682,121.532263],
  ["sheet-oo-69","鼎豐加熱滷味",25.012047,121.535523],
  ["sheet-oo-71","泰好早",25.014468,121.534272],
  ["sheet-oo-76","umai我賣車輪餅(公館夜市)",25.013868,121.534762],
  ["oo-tower-lucky","Tower Lucky",24.997056,121.515148],
  ["oo-one-tingzhou","One桌遊 汀州店",25.027192,121.510458]
];
const SHEETS = {
  Settings: ['key','value','說明'],
  Stores: ['storeId','name','lat','lng','secret','staffPin','enabled','qrUrl'],
  Players: ['studentId','joinedAt','consentAt','tokenHashes','status','name'],
  Stamps: ['time','studentId','storeId','storeName','distanceM','accuracyM','status','name'],
  Draws: ['drawnAt','prize','studentId','ticketsAtDraw','poolTickets']
};
const DEFAULT_SETTINGS = [
  ['testMode','yes','yes：展示測試用，只填學號姓名、不核對定位、接受測試 QR。正式開跑前改 no'],
  ['enabled','no','testMode 為 no 時，yes 才開放報名與集點'],
  ['startDate','','YYYY-MM-DD，空白不限'],
  ['endDate','','YYYY-MM-DD（含當日），空白不限'],
  ['ticketSteps','5,10,14','集滿幾家各得一張抽獎券'],
  ['requireLocation','yes','yes：掃碼時核對人在店家附近'],
  ['radiusM','200','允許距離（公尺）'],
  ['mailDomain','mail.ntust.edu.tw','驗證碼寄到 學號@此網域，啟用前請先用自己的學號測試'],
  ['siteUrl','https://hankhsu33.github.io/ntustsa.partnerstore','QR code 使用的網站網址']
];

function onOpen(){SpreadsheetApp.getUi().createMenu('集點活動').addItem('1. 初始化資料表','setupRally').addItem('2. 更新 QR 網址','refreshQrUrls').addSeparator().addItem('抽出一位得獎者','drawWinnerMenu').addToUi();}

function setupRally(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SHEET_ID',ss.getId());
  Object.keys(SHEETS).forEach(name=>{
    const head=SHEETS[name];let s=ss.getSheetByName(name);if(!s)s=ss.insertSheet(name);
    if(!s.getLastRow()){s.appendRow(head);s.setFrozenRows(1);}
    else if(JSON.stringify(s.getRange(1,1,1,head.length).getValues()[0])!==JSON.stringify(head))throw Error(name+' 欄位不符，為避免覆蓋已停止');
  });
  const set=ss.getSheetByName('Settings');set.getRange('B2:B100').setNumberFormat('@');
  const have=rows_('Settings').map(r=>String(r[0]));
  DEFAULT_SETTINGS.filter(r=>!have.includes(r[0])).forEach(r=>set.appendRow(r));
  const st=ss.getSheetByName('Stores');st.getRange('F2:F200').setNumberFormat('@');
  const ids=rows_('Stores').map(r=>String(r[0]));
  RALLY_STORES.filter(r=>!ids.includes(r[0])).forEach(r=>st.appendRow([r[0],r[1],r[2],r[3],secret_(),'','yes','']));
  refreshQrUrls();
}
function secret_(){return 'k'+Utilities.getUuid().replace(/-/g,'').slice(0,20);}
function refreshQrUrls(){const site=settings_().siteUrl.replace(/\/$/,''),s=sheet_('Stores');rows_('Stores').forEach((r,i)=>s.getRange(i+2,8).setValue(site+'/rally/#s='+r[0]+'&k='+r[4]));}

function sheet_(name){const s=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getSheetByName(name);if(!s)throw Error('資料表尚未初始化');return s;}
function rows_(name){const s=sheet_(name),n=s.getLastRow();return n<2?[]:s.getRange(2,1,n-1,SHEETS[name].length).getValues();}
function day_(v){return v instanceof Date?Utilities.formatDate(v,'Asia/Taipei','yyyy-MM-dd'):String(v).trim();}
function settings_(){const o={};DEFAULT_SETTINGS.forEach(r=>o[r[0]]=r[1]);rows_('Settings').forEach(r=>o[String(r[0])]=day_(r[1]));return o;}
function user_(m){const e=Error(m);e.user=true;return e;}
function hash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('');}
function steps_(c){return c.ticketSteps.split(',').map(Number).filter(n=>n>0).sort((a,b)=>a-b);}
function test_(c){return c.testMode==='yes';}
function phase_(c){if(test_(c))return 'open';const t=day_(new Date());if(c.enabled!=='yes')return 'off';if(c.startDate&&t<c.startDate)return 'before';if(c.endDate&&t>c.endDate)return 'ended';return 'open';}
function assertOpen_(c){const p=phase_(c);if(p!=='open')throw user_({off:'集點活動尚未開放',before:'集點活動還沒開始',ended:'集點活動已結束'}[p]);}
function studentId_(v){const id=String(v||'').trim().toUpperCase();if(!/^[A-Z][0-9A-Z]{8}$/.test(id))throw user_('學號格式不正確，例如 B11312345');return id;}

function name_(v){const s=String(v||'').trim();if(!s||s.length>30)throw user_('請填寫姓名（30 字以內）');return /^[=+\-@\t\r]/.test(s)?"'"+s:s;}

function doPost(e){
  let out;
  try{
    const p=JSON.parse(e.postData.contents);
    const actions={info:info_,register:register_,requestCode:requestCode_,verify:verify_,me:me_,stamp:stamp_};
    if(!Object.prototype.hasOwnProperty.call(actions,p.action))throw user_('不支援的操作');
    out=Object.assign({ok:true},actions[p.action](p));
  }catch(err){if(!err.user)console.error(err);out={ok:false,error:err.user?err.message:'系統忙碌中，請稍後再試',login:!!err.login};}
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(){return ContentService.createTextOutput('臺科特約集點服務運作中');}

function info_(){
  const c=settings_();
  return {phase:phase_(c),startDate:c.startDate,endDate:c.endDate,steps:steps_(c),testMode:test_(c),requireLocation:!test_(c)&&c.requireLocation==='yes',mailDomain:c.mailDomain,
    stores:rows_('Stores').filter(r=>r[6]==='yes').map(r=>({id:String(r[0]),name:String(r[1]),pin:!test_(c)&&!!String(r[5])}))};
}

// 測試模式：學號＋姓名直接報名。同學號再次登入時姓名要相同。
function register_(p){
  const c=settings_();if(!test_(c))throw user_('正式活動請用學校信箱驗證碼登入');
  if(p.consent!==true)throw user_('請先勾選同意個資使用說明');
  const id=studentId_(p.studentId),name=name_(p.name),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const old=rows_('Players').find(r=>r[0]===id);if(old&&String(old[5]).replace(/^'/,'')!==name.replace(/^'/,''))throw user_('這個學號已經用別的姓名報名了');
    return login_(id,name,c);
  }finally{lock.releaseLock();}
}
function login_(id,name,c){
  const token=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,''),h=hash_(token),list=rows_('Players'),i=list.findIndex(r=>r[0]===id),s=sheet_('Players');
  if(i<0)s.appendRow([id,new Date(),new Date(),h,'active',name]);
  else{if(list[i][4]!=='active')throw user_('此帳號已停用，請洽學生會');s.getRange(i+2,4).setValue([h].concat(String(list[i][3]).split(',').filter(Boolean)).slice(0,3).join(','));}
  return Object.assign({token:token},progress_(id,c));
}

function requestCode_(p){
  const c=settings_();assertOpen_(c);if(test_(c))throw user_('測試模式不寄驗證碼');name_(p.name);
  if(p.consent!==true)throw user_('請先勾選同意個資使用說明');
  const id=studentId_(p.studentId),cache=CacheService.getScriptCache(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    if(cache.get('wait:'+id))throw user_('驗證碼剛寄出，請等一分鐘再重寄');
    const n=Number(cache.get('sent:'+id)||0);if(n>=4)throw user_('今天寄送次數已達上限，請稍後再試');
    if(MailApp.getRemainingDailyQuota()<1)throw user_('今天的驗證信已寄完，請明天再試');
    const code=String(parseInt(hash_(Utilities.getUuid()+Utilities.getUuid()).slice(0,10),16)%1000000).padStart(6,'0');
    MailApp.sendEmail({to:id.toLowerCase()+'@'+c.mailDomain,subject:'臺科特約集點驗證碼 '+code,name:'臺科大學生會特約商店',body:'你的驗證碼是 '+code+'，10 分鐘內有效。\n\n如果不是你本人操作，請忽略這封信，也不要把驗證碼告訴別人。'});
    cache.put('code:'+id,hash_(id+code),600);cache.remove('tries:'+id);cache.put('wait:'+id,'1',60);cache.put('sent:'+id,String(n+1),21600);
  }finally{lock.releaseLock();}
  return {sentTo:id.toLowerCase()+'@'+c.mailDomain};
}

function verify_(p){
  const c=settings_();assertOpen_(c);const id=studentId_(p.studentId),name=name_(p.name),cache=CacheService.getScriptCache(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const saved=cache.get('code:'+id),tries=Number(cache.get('tries:'+id)||0);
    if(!saved)throw user_('驗證碼已過期，請重新寄送');
    if(tries>=5){cache.remove('code:'+id);throw user_('錯誤次數過多，請重新寄送驗證碼');}
    if(hash_(id+String(p.code||'').trim())!==saved){cache.put('tries:'+id,String(tries+1),600);throw user_('驗證碼不正確');}
    cache.remove('code:'+id);
    return login_(id,name,c);
  }finally{lock.releaseLock();}
}

function player_(p){
  const h=hash_(String(p.token||'')),r=rows_('Players').find(x=>String(x[3]).split(',').includes(h));
  if(!r){const e=user_('請先用學號登入');e.login=true;throw e;}
  if(r[4]!=='active')throw user_('此帳號已停用，請洽學生會');
  return String(r[0]);
}
function valid_(){const seen={},out=[];rows_('Stamps').forEach(r=>{const k=r[1]+'|'+r[2];if(r[6]==='ok'&&!seen[k]){seen[k]=1;out.push(r);}});return out;}
function progress_(id,c){const mine=valid_().filter(r=>r[1]===id),st=steps_(c);return {studentId:id,stamps:mine.map(r=>String(r[2])),tickets:st.filter(n=>mine.length>=n).length};}
function me_(p){return progress_(player_(p),settings_());}

function distance_(a,b,c,d){const r=Math.PI/180,x=Math.sin((c-a)*r/2),y=Math.sin((d-b)*r/2);return 12742000*Math.asin(Math.sqrt(x*x+Math.cos(a*r)*Math.cos(c*r)*y*y));}
function stamp_(p){
  const c=settings_();assertOpen_(c);const id=player_(p),store=rows_('Stores').find(r=>r[0]===p.storeId);
  const demoQr=test_(c)&&p.secret==='demo';
  if(!store||store[6]!=='yes'||!p.secret||(!demoQr&&String(store[4])!==String(p.secret)))throw user_('這個 QR code 無效，請掃店內的集點 QR code');
  let dist='',acc='';
  if(!test_(c)&&c.requireLocation==='yes'){
    if(![p.lat,p.lng,p.accuracy].every(n=>typeof n==='number'&&isFinite(n)))throw user_('需要開啟定位，才能確認你在店裡');
    if(p.accuracy>500)throw user_('定位不夠準確，請打開手機的精確位置，或到門口再試');
    dist=Math.round(distance_(p.lat,p.lng,Number(store[2]),Number(store[3])));acc=Math.round(p.accuracy);
    if(dist>Number(c.radiusM)+Math.min(acc,100))throw user_('你目前離「'+store[1]+'」約 '+dist+' 公尺，請到店裡再掃一次');
  }
  const cache=CacheService.getScriptCache(),pin=test_(c)?'':String(store[5]),lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    if(valid_().some(r=>r[1]===id&&r[2]===p.storeId))return Object.assign({already:true,storeName:store[1]},progress_(id,c));
    if(pin){
      const k='pin:'+id,bad=Number(cache.get(k)||0);if(bad>=5)throw user_('店員碼錯誤太多次，請十分鐘後再試');
      if(String(p.pin||'').trim()!==pin){if(p.pin)cache.put(k,String(bad+1),600);throw user_(p.pin?'店員碼不正確':'請店員輸入店員碼');}
    }
    sheet_('Stamps').appendRow([new Date(),id,store[0],store[1],dist,acc,'ok',(rows_('Players').find(r=>r[0]===id)||[])[5]||'']);
    SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
  return Object.assign({already:false,storeName:store[1]},progress_(id,c));
}

// 抽獎：每張券機會相同，抽過的人不再中獎，結果寫入 Draws
function drawWinner(prize){
  const c=settings_(),lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    const won=rows_('Draws').map(r=>r[2]),counts={},pool=[],active=rows_('Players').filter(r=>r[4]==='active').map(r=>r[0]);
    valid_().forEach(r=>counts[r[1]]=(counts[r[1]]||0)+1);
    Object.keys(counts).filter(id=>active.includes(id)&&!won.includes(id)).forEach(id=>steps_(c).forEach(n=>{if(counts[id]>=n)pool.push(id);}));
    if(!pool.length)throw Error('目前沒有符合抽獎資格的人');
    const id=pool[parseInt(hash_(Utilities.getUuid()+Utilities.getUuid()).slice(0,12),16)%pool.length];
    sheet_('Draws').appendRow([new Date(),prize,id,pool.filter(x=>x===id).length,pool.length]);
    return id;
  }finally{lock.releaseLock();}
}
function drawWinnerMenu(){const ui=SpreadsheetApp.getUi(),r=ui.prompt('抽獎','這次抽的獎項名稱：',ui.ButtonSet.OK_CANCEL);if(r.getSelectedButton()!==ui.Button.OK||!r.getResponseText().trim())return;ui.alert('得獎學號：'+drawWinner(r.getResponseText().trim())+'\n\n領獎時請核對實體學生證。');}
