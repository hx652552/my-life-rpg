'use strict';
const $=id=>document.getElementById(id), show=(id,on=true)=>$(id).hidden=!on;
const videos=[$('v0'),$('v1')], poster=$('poster'), stage=$('stage'), cap=$('caption');
const texts=[
 [[0,'去年，我们终于一起去了迪士尼。'],[3.5,'那个说了好多年的愿望，\n我才陪你实现。']],
 [[0,'其实，我知道这一年，\n你过得并不容易。'],[4,'有些辛苦，你未必都会说出口。']],
 [[0,'今晚，先把那些事情放一放。'],[4,'在这里，你不用那么懂事，\n也不用一直坚强。']],
 [[0,'白马悄悄带来一颗星星。'],[4,'它说：你的愿望，也值得被认真对待。']],
 [[0,'你不必成为别人期待的样子。'],[4,'做你自己，就已经是故事的主角。']],
 [[0,'红马给你勇气，黑马陪你走过低谷。'],[4,'白马带着星光，陪你奔向喜欢的生活。']],
 [[0,'三匹小马，把祝福变成了生日蜡烛。'],[4,'今年的愿望，要留给你自己。']],
 [[0,'愿你不止今天快乐。'],[4,'往后每一个平凡的日子，\n都有人懂你的辛苦，分享你的快乐。']],
 [[0,'如果那晚的烟花，可以留下来……'],[3.5,'我想把它们变成能陪着你的星光。'],[7,'今天，我们在新的乐园，\n故事还在继续。']]
];
let active=0,chapter=-1,mode='cover',epoch=0,muted=false,advanceBusy=false,spinProgress=0,spinDegrees=0,lastAngle=null,stream=null,context=null,micFrame=0,micBusy=false,blown=false,voiceToken=0,burstUntil=0,raf=0;
const bars=texts.map(()=>{const e=document.createElement('i');$('progress').append(e);return e});
const src=(i,suffix='')=>'assets/'+String(i+1).padStart(2,'0')+suffix+(suffix?'.jpg':'.mp4');
const bg=new Audio('assets/score.m4a');bg.loop=true;bg.volume=.38;bg.preload='auto';
function music(){if(!muted)bg.play().catch(()=>{});}
function mute(){muted=!muted;$('sound').textContent=muted?'×':'♫';$('sound').setAttribute('aria-pressed',String(muted));if(muted)bg.pause();else music();}
$('sound').onclick=mute;
function progress(i,u){bars.forEach((b,j)=>b.style.setProperty('--p',j<i?'100%':j===i?Math.min(100,Math.max(0,u*100))+'%':'0%'))}
function setCaption(i,t){const line=texts[i].filter(a=>a[0]<=t).at(-1);cap.textContent=line?line[1]:''}
function assign(v,i){if(v.dataset.chapter!==String(i)){v.dataset.chapter=i;v.src=src(i);v.load();}v.muted=true;v.playsInline=true;}
function preload(i){if(i<texts.length)assign(videos[1-active],i)}
function clearScenes(){for(const id of ['cover','spin','wish','ending','flames','loading','skip'])show(id,false)}
function holdPoster(i){poster.src=src(i,'-end');}
function setLoading(on){show('loading',on);}
function showFallback(i){setLoading(false);show('skip');$('skip').textContent='影片未加载 · 轻触继续';$('skip').onclick=()=>{show('skip',false);mode='play';complete(i,epoch);};}
async function play(i,seek=null) {
 const task=++epoch;stopMic();clearScenes();mode='play';chapter=i;advanceBusy=false;cap.textContent='';progress(i,0);
 const old=videos[active];let next=videos[1-active];
 if(old.dataset.chapter===String(i))next=old;
 else if(next!==old)assign(next,i);
 if(i>0)holdPoster(i-1);
 let timer=setTimeout(()=>{if(task===epoch&&mode==='play')setLoading(true)},700);
 try{
  if(seek!==null)next.currentTime=seek;
  await Promise.race([next.play(),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),11000))]);
  if(task!==epoch){next.pause();return}
  clearTimeout(timer);setLoading(false);
  if(next!==old){next.classList.add('active');old.classList.remove('active');old.pause();active=videos.indexOf(next);}
  else next.classList.add('active');
  setCaption(i,next.currentTime);
  setTimeout(()=>{if(task===epoch&&mode==='play')preload(i+1)},420);music();
 }catch(e){clearTimeout(timer);if(task===epoch){next.pause();poster.src=src(i,'-start');videos.forEach(v=>v.classList.remove('active'));showFallback(i)}}
}
function complete(i,token){
 if(token!==epoch||mode!=='play'||i!==chapter||advanceBusy)return;
 advanceBusy=true;progress(i,1);holdPoster(i);cap.textContent='';
 if(i===4){beginSpin();return}
 if(i===6){beginWish();return}
 if(i===8){finish();return}
 play(i+1);
}
for(const v of videos){
 v.addEventListener('timeupdate',()=>{if(mode!=='play'||v!==videos[active]||Number(v.dataset.chapter)!==chapter)return;progress(chapter,v.currentTime/(v.duration||8));setCaption(chapter,v.currentTime);});
 v.addEventListener('ended',()=>{if(v===videos[active])complete(Number(v.dataset.chapter),epoch)});
 v.addEventListener('error',()=>{if(mode==='play'&&v===videos[active]&&Number(v.dataset.chapter)===chapter)showFallback(chapter)});
}
function beginSpin(){
 mode='spin';spinProgress=0;spinDegrees=0;lastAngle=null;const next=videos[1-active];assign(next,5);
 poster.src=src(5,'-start');videos.forEach(v=>v.classList.remove('active'));videos[active].pause();
 show('spin');spinUpdate(0);progress(5,0);
}
function spinUpdate(increment){
 if(mode!=='spin')return;
 spinProgress=Math.min(100,spinProgress+increment);
 spinDegrees+=increment*3.6;
 $('wheelDisk').style.transform='rotate('+spinDegrees+'deg)';$('spinBar').style.width=spinProgress+'%';$('wheel').setAttribute('aria-valuenow',String(Math.round(spinProgress)));
 const next=videos[1-active];const t=spinProgress/100*3.8;
 if(next.readyState>=2){try{if(Math.abs(next.currentTime-t)>.13 && !next.seeking)next.currentTime=t;next.classList.add('active')}catch{}}
 if(spinProgress>=100){show('spin',false);burstUntil=performance.now()+1500;play(5,Math.min(t,3.8));}
}
function angle(e){const r=$('wheel').getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)}
$('wheel').addEventListener('pointerdown',e=>{if(mode!=='spin')return;lastAngle=angle(e);$('wheel').setPointerCapture(e.pointerId);});
$('wheel').addEventListener('pointermove',e=>{if(lastAngle===null||mode!=='spin')return;const a=angle(e);let d=a-lastAngle;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;lastAngle=a;spinUpdate(Math.min(15,Math.abs(d)*100/(Math.PI*2)));});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('wheel').addEventListener(type,()=>{lastAngle=null});
$('wheel').addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown',' '].includes(e.key)){e.preventDefault();spinUpdate(20)}});
$('spinTap').onclick=()=>spinUpdate(25);
function beginWish(){
 mode='wish';blown=false;cap.textContent='';poster.src=src(6,'-end');videos.forEach(v=>v.classList.remove('active'));videos[active].pause();
 document.querySelectorAll('.flame').forEach(f=>f.classList.remove('out'));$('micStatus').textContent='';$('mic').disabled=false;$('mic').textContent='准备好了，吹蜡烛';show('flames');show('wish');
}
function stopMic(){voiceToken++;cancelAnimationFrame(micFrame);micFrame=0;stream?.getTracks().forEach(t=>t.stop());stream=null;if(context){context.close().catch(()=>{});context=null;}micBusy=false;if(mode!=='cover'&&!muted)music();}
async function enableMic(){
 if(mode!=='wish'||micBusy||blown)return;
 if(!navigator.mediaDevices?.getUserMedia){$('micStatus').textContent='当前需要 HTTPS 使用麦克风，轻触也能许愿。';return}
 micBusy=true;const token=++voiceToken;$('mic').disabled=true;$('micStatus').textContent='请允许麦克风访问（只在本机检测，不录音）。';
 try{
  const m=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
  if(token!==voiceToken||mode!=='wish'){m.getTracks().forEach(t=>t.stop());return}
  stream=m;context=new (window.AudioContext||window.webkitAudioContext)();await context.resume();if(token!==voiceToken)return;
  const an=context.createAnalyser();an.fftSize=1024;context.createMediaStreamSource(stream).connect(an);
  const bins=new Float32Array(an.fftSize);const spec=new Uint8Array(an.frequencyBinCount);let base=.010,n=0,start=performance.now(),hits=0;
  bg.pause();$('micStatus').textContent='安静一秒，让星光听见你的愿望。';
  function tick(now){
   if(mode!=='wish'||token!==voiceToken)return;
   an.getFloatTimeDomainData(bins);let sum=0;for(let x of bins)sum+=x*x;let rms=Math.sqrt(sum/bins.length);
   if(now-start<1100){base=(base*n+rms)/(++n);micFrame=requestAnimationFrame(tick);return}
   $('micStatus').textContent='向手机轻轻吹气，或轻触吹灭。';
   an.getByteFrequencyData(spec);let lows=0,highs=0;for(let j=1;j<24;j++)lows+=spec[j];for(let j=24;j<100;j++)highs+=spec[j];lows/=23;highs/=76;
   const yes=rms>Math.max(.033,base*2.3+.012)&&highs>12&&highs>lows*.30;
   hits=yes?hits+1:Math.max(0,hits-2);
   if(hits>=8){blow();return}
   micFrame=requestAnimationFrame(tick);
  }
  micFrame=requestAnimationFrame(tick);
 }catch(e){if(token===voiceToken&&mode==='wish'){$('micStatus').textContent='没关系，轻触也能吹灭蜡烛。';$('mic').disabled=false;stopMic();}}
}
$('mic').onclick=enableMic;$('blowTap').onclick=blow;
function blow(){if(mode!=='wish'||blown)return;blown=true;stopMic();document.querySelectorAll('.flame').forEach((f,i)=>setTimeout(()=>f.classList.add('out'),i*100));show('wish',false);burstUntil=performance.now()+1900;setTimeout(()=>{if(mode==='wish'){show('flames',false);play(7)}},1250);}
function finish(){mode='end';progress(8,1);cap.textContent='';show('ending');burstUntil=performance.now()+2500;}
$('reveal').onclick=()=>{const h=$('ending').querySelector('h2');h.textContent='生日快乐，我的星光公主';$('ending').querySelector('.end-card > p:not(.eyebrow)').innerHTML='这是你的三匹小马。<br>愿你走的每一段路，都有你喜欢的风景。';$('reveal').hidden=true;burstUntil=performance.now()+2800;};
function start(){if(mode!=='cover'&&mode!=='end')return;$('reveal').hidden=false;$('ending').querySelector('h2').textContent='愿你一直有做梦的勇气';$('ending').querySelector('.end-card > p:not(.eyebrow)').innerHTML='那晚没带走的星光，这一次，<br>我想让它一直陪着你。';bg.currentTime=0;music();play(0);}
$('start').onclick=start;$('replay').onclick=()=>{videos.forEach(v=>{v.pause();v.classList.remove('active')});mode='cover';clearScenes();poster.src='assets/memory.jpg';progress(0,0);show('cover');bg.pause();bg.currentTime=0;};
assign(videos[1],0);
const canvas=$('stardust'),ctx=canvas.getContext('2d');let W=0,H=0,stars=[];
function resize(){const r=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);stars=Array.from({length:45},()=>({x:Math.random()*W,y:Math.random()*H,r:.5+Math.random()*1.4,s:Math.random()*1.7+.5,phase:Math.random()*6.28}));}
resize();window.addEventListener('resize',resize);
function render(t){ctx.clearRect(0,0,W,H);if(!document.hidden&&(mode==='cover'||mode==='spin'||mode==='wish'||t<burstUntil||mode==='end')){
 const burst=t<burstUntil;ctx.globalCompositeOperation='screen';for(const s of stars){const a=(.15+.4*Math.pow(.5+.5*Math.sin(t*.001*s.s+s.phase),3))*(burst?1.5:.55);const y=((s.y-t*.009*s.s)%H+H)%H;ctx.fillStyle='rgba(255,215,135,'+Math.min(1,a)+')';ctx.shadowBlur=burst?10:5;ctx.shadowColor='#f6bf5c';ctx.beginPath();ctx.arc(s.x,y,s.r*(burst?1.7:1),0,Math.PI*2);ctx.fill();}
 ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';}
 raf=requestAnimationFrame(render);
}raf=requestAnimationFrame(render);
window.addEventListener('pagehide',()=>{stopMic();bg.pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='wish'){stopMic();$('mic').disabled=false;$('micStatus').textContent='可再次启用麦克风，或轻触吹灭。'}});
