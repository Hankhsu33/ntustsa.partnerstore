const assert=require('node:assert/strict');const m=require('./rally-mock.cjs')();
const code=()=>m.mails.at(-1).subject.match(/\d{6}/)[0],fail=(p,re)=>{const r=m.post(p);assert.equal(r.ok,false);assert.match(r.error,re);return r;};
const A='B11312345',B='M11552001',ask=id=>m.post({action:'requestCode',studentId:id,name:'測試',consent:true});
fail({action:'constructor'},/不支援/);
// 測試模式：學號＋姓名即可，結果寫進資料表
{const t=require('./rally-mock.cjs')(),reg=(studentId,name)=>t.post({action:'register',studentId,name,consent:true}),x=reg('B11300001','=王小明');assert.equal(x.ok,true);assert.equal(t.tables['集點名單'][1][5],"'=王小明");assert.equal(reg('B11300001','=王小明').ok,true);assert.equal(t.tables['集點名單'].length,2);assert.match(reg('B11300001','別人').error,/別的姓名/);assert.match(reg('B11300002','').error,/姓名/);
const d={action:'stamp',token:x.token,storeId:'sheet-oo-14',secret:'demo'};assert.equal(t.post({action:'info'}).requireLocation,true);assert.match(t.post(d).error,/開啟定位/);
assert.equal(t.post({...d,lat:25.0137,lng:121.5406,accuracy:900}).ok,true); // 測試模式要有定位，但不限制距離
const log=t.tables['集點紀錄'][1];assert.ok(log[0]);assert.deepEqual(log.slice(1,5),['B11300001',"'=王小明",'義麵寶寶','sheet-oo-14']);assert.ok(log[5]>200);assert.equal(log[7],'ok');
t.set('testMode','no');t.set('enabled','yes');assert.match(t.post({action:'stamp',token:x.token,storeId:'sheet-oo-15',secret:'demo'}).error,/無效/);assert.match(reg('B11300003','乙').error,/驗證碼/);}
m.set('testMode','no');fail({action:'requestCode',name:'測試',studentId:A,consent:true},/尚未開放/);m.set('enabled','yes');
m.set('startDate','2999-01-01');fail({action:'requestCode',name:'測試',studentId:A,consent:true},/還沒開始/);m.set('startDate','');m.set('endDate','2000-01-01');fail({action:'requestCode',name:'測試',studentId:A,consent:true},/已結束/);m.set('endDate','');
fail({action:'requestCode',name:'測試',studentId:A},/同意/);fail({action:'requestCode',name:'測試',studentId:'123',consent:true},/格式/);
assert.equal(ask(' b11312345 ').sentTo,'b11312345@mail.ntust.edu.tw');fail({action:'requestCode',name:'測試',studentId:A,consent:true},/一分鐘/);
const c=code(),wrong=c==='000000'?'000001':'000000';fail({action:'verify',name:'測試',studentId:A,code:wrong},/不正確/);
const a=m.post({action:'verify',name:'測試',studentId:A,code:c});assert.equal(a.ok,true);fail({action:'verify',name:'測試',studentId:A,code:c},/過期/);
// 同一學號再登入：仍是同一帳號，舊手機也還能用
m.cache.delete('wait:'+A);ask(A);const a2=m.post({action:'verify',name:'測試',studentId:A,code:code()});assert.equal(m.tables['集點名單'].length,2);assert.equal(m.post({action:'me',token:a.token}).ok,true);
assert.ok(!JSON.stringify(m.tables['集點名單']).includes(a.token),'token 不得明文存放');
// 驗證碼猜 5 次就失效
ask(B);const good=code(),bad=good==='111111'?'222222':'111111';for(let i=0;i<5;i++)fail({action:'verify',name:'測試',studentId:B,code:bad},/不正確/);fail({action:'verify',name:'測試',studentId:B,code:good},/次數過多/);
m.cache.delete('wait:'+B);ask(B);const b=m.post({action:'verify',name:'測試',studentId:B,code:code()});
const S=m.tables['集點店家'].slice(1),scan=(t,s,x={})=>({action:'stamp',token:t,storeId:s[0],secret:s[4],lat:s[2],lng:s[3],accuracy:20,...x});
assert.equal(fail(scan('x',S[0]),/登入/).login,true);fail(scan(a.token,S[0],{secret:'x'}),/無效/);fail(scan(a.token,S[0],{lat:undefined}),/定位/);fail(scan(a.token,S[0],{accuracy:5000}),/不夠準確/);
fail(scan(a.token,S[0],{lat:25.0137,lng:121.5406}),/公尺/); // 翻拍後在別處掃
assert.deepEqual(m.post(scan(a.token,S[0])).stamps,[S[0][0]]);assert.equal(m.post(scan(a2.token,S[0])).already,true);assert.equal(m.tables['集點紀錄'].length,2);
S[1][5]='0420';fail(scan(a.token,S[1]),/店員/);fail(scan(a.token,S[1],{pin:'1'}),/不正確/);assert.equal(m.post(scan(a.token,S[1],{pin:'0420'})).ok,true);
assert.throws(()=>m.ctx.drawWinner('x'),/資格/);
for(const s of S.slice(2,5))m.post(scan(a.token,s));assert.equal(m.post({action:'me',token:a.token}).tickets,1);
m.post(scan(b.token,S[0]));assert.equal(m.ctx.drawWinner('頭獎'),A);assert.throws(()=>m.ctx.drawWinner('二獎'),/資格/); // 得獎者不重複中
m.tables['集點名單'][1][4]='blocked';fail({action:'me',token:a.token},/停用/);
m.setQuota(0);fail({action:'requestCode',name:'測試',studentId:'B11300000',consent:true},/已寄完/);
console.log('PASS: rally login, one account per student, anti-copy distance, duplicate stamps, staff code, draw');
// 沒手動初始化也能用，而且只初始化一次
{const t=require('./rally-mock.cjs')({setup:false});assert.equal(t.post({action:'info'}).stores.length,14);const key=t.tables['集點店家'][1][4];t.post({action:'info'});assert.equal(t.tables['集點店家'].length,15);assert.equal(t.tables['集點店家'][1][4],key);}
console.log('PASS: rally auto setup');
