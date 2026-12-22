// 本機試玩：npm run build && npm run rally:dev。不寄信，驗證碼顯示在終端機。
const http=require('http'),fs=require('fs'),path=require('path');
const m=require('./rally-mock.cjs')(),root=path.resolve(__dirname,'../dist'),port=8766;
m.set('enabled','yes');m.set('requireLocation','no');m.set('siteUrl','http://localhost:'+port);m.ctx.refreshQrUrls();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
http.createServer((q,r)=>{
 if(q.url==='/rally-api'&&q.method==='POST'){let b='';q.on('data',d=>b+=d).on('end',()=>{const n=m.mails.length,o=m.ctx.doPost({postData:{contents:b}});if(m.mails.length>n)console.log(m.mails.at(-1).subject);r.setHeader('Content-Type','application/json');r.end(o);});return;}
 let f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(f!==root&&!f.startsWith(root+path.sep)){r.writeHead(403).end();return;}
 if(!path.extname(f))f=path.join(f,'index.html');fs.readFile(f,(e,d)=>{if(e){r.writeHead(404).end('Not found');return;}r.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');r.end(d);});
}).listen(port,'127.0.0.1',()=>{console.log('http://localhost:'+port+'/rally/');m.tables.Stores.slice(1).forEach(s=>console.log(s[1],s[7]));});
