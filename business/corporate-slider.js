'use strict';
(() => {
 const root=document.querySelector('.hero-gallery');
 if(!root)return;
 const slides=[...root.querySelectorAll('.hero-slide')],dots=[...root.querySelectorAll('[data-hero-slide]')];
 const controls=root.querySelector('.hero-gallery-controls'),toggle=root.querySelector('[data-hero-play]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let current=0,paused=reduced.matches,inView=false,hover=false,focused=false,timer;
 const playing=()=>!paused&&inView&&!document.hidden&&!hover&&!focused;
 function refresh(){
  toggle.setAttribute('aria-label',paused?'სლაიდერის ჩართვა / Play slideshow':'სლაიდერის შეჩერება / Pause slideshow');
  toggle.querySelector('path').setAttribute('d',paused?'M8 5l12 7-12 7z':'M8 5v14m8-14v14');
 }
 function stop(){clearTimeout(timer);slides[current].querySelector('video')?.pause()}
 function schedule(){
  clearTimeout(timer);
  if(!playing()){slides[current].querySelector('video')?.pause();return}
  const clip=slides[current].querySelector('video');
  if(clip){clip.muted=true;clip.play().catch(()=>{})}
  timer=setTimeout(()=>show(current+1),5000);
 }
 function show(next,manual=false){
  stop();
  current=(next+slides.length)%slides.length;
  slides.forEach((slide,i)=>slide.hidden=i!==current);
  dots.forEach((dot,i)=>dot.setAttribute('aria-current',i===current?'true':'false'));
  const clip=slides[current].querySelector('video');
  if(clip){
   clip.muted=true;
   if(clip.readyState>0)clip.currentTime=0;
  }
  schedule();
  if(clip&&manual&&!document.hidden)clip.play().catch(()=>{});
 }
 root.querySelectorAll('[data-hero-step]').forEach(b=>b.addEventListener('click',()=>show(current+Number(b.dataset.heroStep),true)));
 dots.forEach(b=>b.addEventListener('click',()=>show(Number(b.dataset.heroSlide),true)));
 toggle.addEventListener('click',()=>{
  paused=!paused;focused=false;hover=false;refresh();schedule();
 });
 root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
 root.addEventListener('pointerleave',()=>{hover=false;schedule()});
 root.addEventListener('focusin',()=>{focused=true;schedule()});
 root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;schedule()}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(current+(e.key==='ArrowLeft'?-1:1),true)}});
 const motion=()=>{paused=reduced.matches;refresh();schedule()};
 reduced.addEventListener?.('change',motion);
 document.addEventListener('visibilitychange',schedule);
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()},{threshold:.25}).observe(root);
 }else inView=true;
 controls.hidden=false;refresh();schedule();
})();
