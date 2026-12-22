// 轉盤特效：減速動畫、指針喀喀聲、彩帶。音效以 WebAudio 即時合成，沒有外部素材。
(()=>{
'use strict';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let ctx=null,muted=false,lastTick=0;
try{muted=localStorage.getItem('perks-wheel-muted')==='yes';}catch{}
function audio(){if(muted)return null;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ctx=ctx||new A();if(ctx.state==='suspended')ctx.resume();return ctx;}
function tone(freq,at,length,volume,type){const c=audio();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);o.connect(g).connect(c.destination);o.start(t);o.stop(t+length);}
function tick(){const now=performance.now();if(now-lastTick<45)return;lastTick=now;tone(1500,0,.035,.05,'square');}
function fanfare(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.11,.32,.11,'triangle'));}
// 先向後蓄力一小段，再快速衝出、慢慢減速到 to
function ease(p){const back=.07;if(p<back)return -.006*Math.sin(Math.PI*p/back);const x=(p-back)/(1-back);return 1-Math.pow(1-x,4);}
function spin(from,to,duration,frame,done){
 let finished=false;const finish=()=>{if(finished)return;finished=true;frame(to);done();};
 if(reduced()){finish();return;}
 const start=performance.now();
 const loop=now=>{if(finished)return;const p=Math.min(1,(now-start)/duration);if(p>=1){finish();return;}frame(from+(to-from)*ease(p));requestAnimationFrame(loop);};
 requestAnimationFrame(loop);
 setTimeout(finish,duration+400); // 分頁在背景時 rAF 會暫停
}
function confetti(host){
 if(reduced())return;
 const canvas=document.createElement('canvas');canvas.className='confetti';canvas.setAttribute('aria-hidden','true');host.append(canvas);
 const w=canvas.width=innerWidth,h=canvas.height=innerHeight,g=canvas.getContext('2d');
 const colors=['#f4c56e','#c74729','#fff5e6','#8fb573','#e99873','#6fb7c9'];
 const bits=Array.from({length:Math.min(220,Math.round(w/5))},(_,i)=>{const left=i%2===0;return {x:left?0:w,y:h*.72,vx:(left?1:-1)*(3+Math.random()*w/110),vy:-(8+Math.random()*13),r:Math.random()*6.28,vr:(Math.random()-.5)*.35,s:6+Math.random()*7,c:colors[i%colors.length]};});
 const start=performance.now();let last=start;
 const loop=now=>{const k=Math.min(3,(now-last)/16.7);last=now;g.clearRect(0,0,w,h);
  for(const b of bits){b.vx*=Math.pow(.985,k);b.vy=Math.min(b.vy+.32*k,4);b.x+=b.vx*k;b.y+=b.vy*k;b.r+=b.vr*k;g.save();g.translate(b.x,b.y);g.rotate(b.r);g.fillStyle=b.c;g.fillRect(-b.s/2,-b.s/4,b.s,b.s/2*Math.abs(Math.cos(b.r*2))+1);g.restore();}
  if(now-start<3600&&canvas.isConnected)requestAnimationFrame(loop);else canvas.remove();};
 requestAnimationFrame(loop);
 setTimeout(()=>canvas.remove(),4200);
}
window.WheelFX={tick,fanfare,confetti,spin,reduced,get muted(){return muted;},toggleMute(){muted=!muted;try{localStorage.setItem('perks-wheel-muted',muted?'yes':'no')}catch{}return muted;}};
})();
