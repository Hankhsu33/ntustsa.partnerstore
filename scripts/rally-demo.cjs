// 由 rally/index.html 產生展示版 rally/demo/ 與測試 QR 頁 rally/demo/qr/
const fs=require('fs'),path=require('path'),qrcode=require('../assets/vendor/qrcode.js');
const SITE=(process.env.SITE_URL||'https://hankhsu33.github.io/ntustsa.partnerstore').replace(/\/$/,'');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hash=s=>`#s=${s.id}&k=demo`;
module.exports=(root,out,stores)=>{
 const rep=(h,a,b)=>{if(!h.includes(a))throw Error('rally demo: '+a);return h.replace(a,()=>b);};
 let h=fs.readFileSync(path.join(root,'rally/index.html'),'utf8').replaceAll('"../','"../../');
 h=rep(h,'<body>','<body data-mode="demo"><p id="demo-note" class="demo-note">展示版：資料只存在這台裝置，請用測試資料。</p>');
 h=rep(h,'<title>','<title>展示版｜');
 h=rep(h,'<script src="../../assets/rally.js','<script src="../../data/public.js?v=20261222e" defer></script><script src="../../assets/rally-demo.js?v=20261222e" defer></script><script src="../../assets/rally.js');
 h=rep(h,'</main>','<section class="card"><h2>測試 QR code</h2><p>用另一支手機掃，或直接點 QR code。</p><a class="primary link" href="qr/">打開 14 家店的 QR code</a></section><section id="admin" class="card"><h2>後台紀錄</h2><p>正式版會寫進 Google 試算表，欄位就像這樣。</p><div id="admin-tables"></div><button id="demo-reset" type="button">清除展示資料</button></section></main>');
 h=rep(h,'領獎時核對學生證。','領獎時核對學生證。');
 fs.mkdirSync(path.join(out,'rally/demo/qr'),{recursive:true});fs.writeFileSync(path.join(out,'rally/demo/index.html'),h);
 const svg=u=>{const q=qrcode(0,'M');q.addData(u);q.make();return q.createSvgTag({cellSize:4,margin:16,scalable:true});};
 fs.writeFileSync(path.join(out,'rally/demo/qr/index.html'),`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>測試 QR code｜特約集點展示版</title><style>*{box-sizing:border-box}body{margin:0;padding:20px;font:16px/1.5 Arial,"Microsoft JhengHei",sans-serif;color:#3a1d14;background:#fffaf0}h1{margin:0;font-size:24px}ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:14px;margin:18px 0;padding:0;list-style:none}li{break-inside:avoid}li a{display:block;height:100%;padding:12px;border:2px solid #c74729;border-radius:14px;background:#fff;color:inherit;text-align:center;text-decoration:none;font-weight:700}svg{display:block;width:100%;height:auto}@page{size:A4;margin:10mm}@media print{body{padding:0;background:none}ul{grid-template-columns:repeat(3,1fr);gap:5mm}li a{padding:3mm}nav{display:none}}</style></head><body><nav><a href="../">← 回展示版</a></nav><h1>特約集點 測試 QR code</h1><p>展示測試用，不是正式活動的 QR code。用手機相機掃描，也可以直接點。</p><ul>${stores.map(s=>`<li><a href="../${esc(hash(s))}">${svg(SITE+'/rally/demo/'+hash(s))}${esc(s.name)}</a></li>`).join('')}</ul></body></html>`);
};
module.exports.url=s=>SITE+'/rally/demo/'+hash(s);
