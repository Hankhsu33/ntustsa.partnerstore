// 小籠包陪選、中選光帶、水滴愛心。構想參考 libraries.dev 的 bot-avatars、border-beam、liquid-gooey；
// 小籠包使用 bot-avatars 的繪圖核心（assets/vendor/bot-avatars.js，MIT），另外兩個是自行實作。
(()=>{
'use strict';
const calm=()=>WheelFX.reduced(),NS='http://www.w3.org/2000/svg';

/* ---------- 小籠包：看著手指、選了會跳、沒人理會睡著 ---------- */
const BUN='M50 7C54 7 55 12 59 16C74 21 93 38 93 62C93 80 80 88 50 88C20 88 7 80 7 62C7 38 26 21 41 16C45 12 46 7 50 7Z';
const buddy=(()=>{
 const silent={say(){},cheer(){},pass(){},think(){},rest(){}};
 const host=document.querySelector('#buddy');if(!host||!('IntersectionObserver' in window)||!window.Path2D)return silent;
 const canvas=host.querySelector('canvas'),bubble=host.querySelector('span');
 let B=null,sim=null,cfg=null,visible=false,frame=0,last=0,quiet=0,glance=0,hush=0;const mouse={x:NaN,y:NaN};
 const paint=()=>{const box=canvas.clientWidth/B.OVERSCAN;if(!box)return;const d=Math.min(2,devicePixelRatio||1),want=Math.round(box*B.OVERSCAN*d);if(canvas.width!==want)canvas.width=canvas.height=want;
  const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);cfg.dpr=d;B.draw(g,box,calm()?B.restPose('default'):sim.pose,cfg);};
 const loop=now=>{frame=0;if(!visible||calm())return;const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
  quiet+=dt;if(quiet>25&&sim.state==='default'){sim.setState('sleeping');say('Zzz…',0);}
  if(glance>0){glance-=dt;sim.setPointer(-1,.15,1);}
  else if(isNaN(mouse.x))sim.setPointer(0,0,0);
  else{const r=canvas.getBoundingClientRect(),w=r.width/B.OVERSCAN,x=(mouse.x-r.left-r.width/2)/w,y=(mouse.y-r.top-r.height/2)/w,far=Math.hypot(x,y);sim.setPointer(x/Math.max(1,far),y/Math.max(1,far),far>6?0:1);}
  sim.update(dt);paint();frame=requestAnimationFrame(loop);};
 const run=()=>{if(B&&visible&&!frame&&!calm()){last=0;frame=requestAnimationFrame(loop);}};
 const wake=()=>{quiet=0;if(sim?.state==='sleeping'){sim.setState('default');say('');}};
 function say(text,ms=1800){clearTimeout(hush);bubble.textContent=text;host.classList.toggle('is-talking',!!text);if(text&&ms)hush=setTimeout(()=>say(''),ms);}
 function load(){const s=document.createElement('script');s.src='assets/vendor/bot-avatars.js?v=0.2.2';s.onerror=()=>host.remove();
  s.onload=()=>{B=window.BotAvatar;sim=new B.Sim(.4,'default');cfg={path:new Path2D(BUN),face:'mouth',faceX:50,faceY:57,faceScale:1.05,color:'#FFF1DC',ink:'#2b1712',shading:'plastic',...B.LIGHT_DEFAULTS.other,depth:.65,roundness:1,vivid:0,typeKey:'bun',still:calm(),theme:'light'};
   paint();host.classList.add('is-ready');run();};document.head.append(s);}
 const near=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){near.disconnect();load();}},{rootMargin:'500px'});near.observe(host);
 new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;run();}).observe(host);
 for(const t of ['pointermove','pointerdown'])document.addEventListener(t,e=>{mouse.x=e.clientX;mouse.y=e.clientY;if(visible)wake();},{passive:true});
 for(const t of ['pointerup','pointercancel'])document.addEventListener(t,e=>{if(e.pointerType!=='mouse')mouse.x=NaN;},{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>mouse.x=NaN);
 addEventListener('resize',()=>{if(B)paint();});
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const jump=()=>{wake();if(sim&&!calm())sim.poke();};
 host.addEventListener('click',()=>{jump();say(pick(['嗨！','肚子餓了嗎？','我是小籠包']));});
 return {say,
  cheer(text){jump();say(text||pick(['好眼光！','記下來了','這家我也想去']));},
  pass(){wake();glance=.6;say(pick(['好，下一家','先跳過']));},
  think(){wake();sim?.setState('working');say('我想想…',0);},
  rest(){if(sim?.state==='working')sim.setState('default');say('');}};
})();

/* ---------- 光帶：沿著圓角外框跑兩圈後淡出（旋轉的扇形漸層，用遮罩只露出邊框） ---------- */
function beam(box){
 if(calm()||!box)return;box.querySelector(':scope>.beam')?.remove();
 const el=document.createElement('span');el.className='beam';el.setAttribute('aria-hidden','true');el.innerHTML='<span class="beam-soft"><i class="beam-glow"><b></b></i></span><i class="beam-line"><b></b></i>';box.append(el);
 el.addEventListener('animationend',e=>{if(e.target===el)el.remove();});
}

/* ---------- 愛心：水滴散開再融合成一顆 ---------- */
const HEART='M0 13C-5 9-15 2-15-6C-15-12-11-15-7.500-15C-4-15-1-13 0-9C1-13 4-15 7.500-15C11-15 15-12 15-6C15 2 5 9 0 13Z';
const out=t=>1-Math.pow(1-t,3),clamp=t=>Math.max(0,Math.min(1,t));
// t：0 到 1。前半水滴拉出去，後半被吸回來融成愛心
function heartFrame(svg,t){
 const reach=t<.38?out(t/.38):1-Math.pow(clamp((t-.38)/.34),2);
 svg.querySelectorAll('circle').forEach((c,i)=>{const a=i/7*6.283+t*1.4,d=reach*(19+i%2*8);c.setAttribute('cx',Math.cos(a)*d);c.setAttribute('cy',Math.sin(a)*d);c.setAttribute('r',7.5-2.5*reach);});
 const g=clamp((t-.42)/.58);svg.querySelector('path').setAttribute('transform',`scale(${.5+.1*g+Math.sin(g*Math.PI)*.75})`);
}
function heart(button){
 if(calm()||!button)return;const r=button.getBoundingClientRect(),svg=document.createElementNS(NS,'svg');if(!r.width)return;
 svg.setAttribute('class','goo');svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','-60 -60 120 120');svg.style.left=r.left+r.width/2-60+'px';svg.style.top=r.top+r.height/2-60+'px';
 // 濾鏡只套在 SVG 圖形上：Safari 對 HTML 套用 SVG 濾鏡會出錯
 svg.innerHTML=`<filter id="goo" x="-60" y="-60" width="120" height="120" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="3"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7"/></filter><g filter="url(#goo)" fill="#c74729">${'<circle r="6"/>'.repeat(7)}<path d="${HEART}"/></g>`;
 (button.closest('dialog')||document.body).append(svg);button.classList.add('is-merging');
 const start=performance.now(),end=()=>{svg.remove();button.classList.remove('is-merging');};
 const loop=now=>{const t=(now-start)/800;if(t>=1||!svg.isConnected){end();return;}heartFrame(svg,t);requestAnimationFrame(loop);};
 heartFrame(svg,0);requestAnimationFrame(loop);setTimeout(end,1300);
}
window.PlayFX={buddy,beam,heart,heartFrame};
})();
