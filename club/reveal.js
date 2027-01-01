(() => {
 'use strict';
 // This is explicitly demo-only progress, local to one browser tab. No identity, tracking, points or redeemable code.
 const key='moarge-club-demo-progress-v2';
 let state={open:false,revealed:false};
 try{const s=JSON.parse(sessionStorage.getItem(key)||'null');if(s&&typeof s.open==='boolean'&&typeof s.revealed==='boolean')state={open:s.open,revealed:s.open&&s.revealed}}catch{}
 const views=[];
 function save(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}}
 function change(next){state=next;save();for(const v of views)v.render()}
 function bind(elements){
  const {open,result,label,share,reset,status,demoCode}=elements;
  if(!open||!result||!label||!share||!reset||!status||!demoCode)return null;
  const v={render(){open.setAttribute('aria-expanded',String(state.open));label.textContent=state.open?'საჩუქარი გახსნილია · დემო':'გახსენი საჩუქარი';result.hidden=!state.open;demoCode.hidden=!state.revealed}};
  views.push(v);v.render();
  open.addEventListener('click',()=>{
   if(state.open)return;change({open:true,revealed:false});share.focus({preventScroll:true});
  });
  reset.addEventListener('click',()=>{
   change({open:false,revealed:false});for(const w of views){w.status.textContent=''}open.focus({preventScroll:true});
  });
  share.addEventListener('click',async()=>{
   if(!state.open)return;
   const url='https://www.moarge.ge/club';
   try{
    if(typeof navigator.share==='function'){
     await navigator.share({title:'MOARGE CLUB',text:'გაიცანი მოარგეს მომავალი კლუბი',url});
     status.textContent='გაზიარების ფანჯარა დასრულდა. მიმღების მიერ მიღება არ დასტურდება.';
    }else if(navigator.clipboard?.writeText){
     await navigator.clipboard.writeText(url);
     status.textContent='ბმული დაკოპირებულია. ეს არ ადასტურებს გაზიარებას ან ქულებს.';
    }else{
     status.textContent='გასაზიარებელი ბმული: '+url+' · გაზიარება არ დადასტურებულა. საჩვენებელი კოდი მხოლოდ დემოა.';
    }
    if(state.open)change({open:true,revealed:true});
   }catch{status.textContent='გაზიარება არ დასრულდა. ბმული: '+url}
  });
  v.status=status;return v;
 }
 const get=id=>document.getElementById(id);
 bind({open:get('club-gift-toggle'),result:get('club-gift-result'),label:get('club-gift-label'),share:get('club-share'),reset:get('club-reset'),status:get('club-share-status'),demoCode:get('club-demo-code')});
 const float=document.querySelector('.moarge-club-float');
 if(!float)return;
 // The original anchor remains a real navigation fallback if a browser lacks native modal dialog support.
 const dialog=document.createElement('dialog');
 if(typeof dialog.showModal!=='function')return;
 dialog.className='moarge-club-dialog';dialog.id='moarge-club-dialog';dialog.setAttribute('aria-labelledby','club-drawer-title');
 dialog.innerHTML='<div class="club-drawer-head"><img src="/business/media/brand-ka-dark.svg" alt="მოარგე"><strong>CLUB</strong><button class="club-drawer-close" type="button" aria-label="დახურვა">×</button></div><div class="club-drawer-body"><h2 id="club-drawer-title">გახსენი საჩუქარი</h2><p>გაიცანი მომავალი კლუბი · საჩვენებელი რეჟიმი.</p><div class="gift-panel"><button type="button" class="gift-button" data-gift-open aria-expanded="false" aria-controls="club-float-result"><span class="gift-icon" aria-hidden="true"><span class="gift-lid"></span><span class="gift-box"></span><span class="gift-ribbon"></span></span><span data-gift-label>გახსენი საჩუქარი</span></button><div class="gift-result" id="club-float-result" data-gift-result hidden><span class="gift-demo-label">დემო · ჯერ არ მოქმედებს</span><strong>20 ₾</strong><p>EVA Standard / Full</p><span>რეალური კოდი გაიცემა მხოლოდ დადასტურებული წევრობის ჩართვის შემდეგ.</span><button type="button" data-gift-share class="share-button">კლუბის ბმულის გაზიარება</button><p class="share-status" data-gift-status role="status"></p><div data-gift-code class="demo-code" hidden><span>საჩვენებელი კოდი · არ მოქმედებს</span><b>DEMO-20</b><small>მაღაზიაში ვერ გამოიყენება.</small></div><button type="button" data-gift-reset class="reset-button">დემოს თავიდან ნახვა</button></div></div><p class="gift-terms">დაგეგმილი: 20 ₾ EVA Standard / Full-ზე, 30 დღე, ერთხელ დადასტურებულ წევრზე. სხვა აქციასთან არ ჯამდება. ჯერ არ მოქმედებს.</p><div class="club-drawer-foot"><a href="/club">კლუბის შესახებ →</a><span>რეგისტრაცია ჯერ გამორთულია</span></div></div>';
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s);
 const view=bind({open:q('[data-gift-open]'),result:q('[data-gift-result]'),label:q('[data-gift-label]'),share:q('[data-gift-share]'),reset:q('[data-gift-reset]'),status:q('[data-gift-status]'),demoCode:q('[data-gift-code]')});
 if(!view){dialog.remove();return}
 float.setAttribute('aria-haspopup','dialog');float.setAttribute('aria-controls',dialog.id);float.setAttribute('aria-expanded','false');
 const close=q('.club-drawer-close');
 float.addEventListener('click',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  try{dialog.showModal();e.preventDefault();float.setAttribute('aria-expanded','true');view.render();(state.open?q('[data-gift-share]'):q('[data-gift-open]')).focus({preventScroll:true})}catch{/* preserve real anchor navigation */}
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{float.setAttribute('aria-expanded','false');float.focus({preventScroll:true})});
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 window.addEventListener('pageshow',()=>{try{const s=JSON.parse(sessionStorage.getItem(key)||'null');if(s&&typeof s.open==='boolean'&&typeof s.revealed==='boolean'){state={open:s.open,revealed:s.open&&s.revealed};for(const v of views)v.render()}}catch{}});
})();
