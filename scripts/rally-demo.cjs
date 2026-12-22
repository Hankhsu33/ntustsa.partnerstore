// 由 rally/index.html 產生展示版 rally/demo/；url() 供另外製作測試 QR code
const fs=require('fs'),path=require('path');
const SITE=(process.env.SITE_URL||'https://hankhsu33.github.io/ntustsa.partnerstore').replace(/\/$/,'');
const hash=s=>`#s=${s.id}&k=demo`;
module.exports=(root,out)=>{
 const rep=(h,a,b)=>{if(!h.includes(a))throw Error('rally demo: '+a);return h.replace(a,()=>b);};
 let h=fs.readFileSync(path.join(root,'rally/index.html'),'utf8').replaceAll('"../','"../../');
 h=rep(h,'<body>','<body data-mode="demo"><p id="demo-note" class="demo-note">展示版：資料只存在這台裝置，請用測試資料。</p>');
 h=rep(h,'<title>','<title>展示版｜');
 h=rep(h,'<script src="../../assets/rally.js','<script src="../../data/public.js?v=20261222f" defer></script><script src="../../assets/rally-demo.js?v=20261222f" defer></script><script src="../../assets/rally.js');
 h=rep(h,'</main>','<section id="admin" class="card"><h2>後台紀錄</h2><p>正式版會寫進 Google 試算表，欄位就像這樣。</p><div id="admin-tables"></div><button id="demo-reset" type="button">清除展示資料</button></section></main>');
 h=rep(h,'領獎時核對學生證。','領獎時核對學生證。');
 fs.mkdirSync(path.join(out,'rally/demo'),{recursive:true});fs.writeFileSync(path.join(out,'rally/demo/index.html'),h);
};
module.exports.url=s=>SITE+'/rally/demo/'+hash(s);
