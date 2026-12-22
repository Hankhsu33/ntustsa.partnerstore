// 在本機用記憶體假試算表執行真正的 Rally.gs，供測試與預覽
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
module.exports=({setup=true}={})=>{
 const tables={},cache=new Map(),mails=[],props={};let quota=100;
 const sheet=n=>({getLastRow:()=>tables[n].length,appendRow:r=>tables[n].push([...r]),setFrozenRows(){},getRange:(r,c,h=1,w=1)=>typeof r==='string'?{setNumberFormat(){}}:{getValues:()=>tables[n].slice(r-1,r-1+h).map(x=>Array.from({length:w},(_,i)=>x[c-1+i]??'')),setValue:v=>{tables[n][r-1][c-1]=v;}}});
 const ss={getId:()=>'mock',getSheetByName:n=>tables[n]?sheet(n):null,insertSheet:n=>{tables[n]=[];return sheet(n);}};
 const ctx=vm.createContext({console,SpreadsheetApp:{getActiveSpreadsheet:()=>ss,openById:()=>ss,flush(){}},PropertiesService:{getScriptProperties:()=>({setProperty:(k,v)=>props[k]=v,getProperty:k=>props[k]})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},CacheService:{getScriptCache:()=>({get:k=>cache.get(k)??null,put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
  MailApp:{getRemainingDailyQuota:()=>quota,sendEmail:m=>{quota--;mails.push(m);}},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},
  Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b),formatDate:d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei'}).format(d)}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../apps-script/rally/Rally.gs'),'utf8'),ctx);
 if(setup)ctx.setupRally();
 return {ctx,tables,cache,mails,set:(k,v)=>{tables['集點設定'].find(r=>r[0]===k)[1]=v;},setQuota:n=>quota=n,post:p=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(p)}}))};
};
