'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const params = new URLSearchParams(location.search);
let english = params.get('lang')==='en';
const t = (ka,en)=>english?en:ka;
const kaTitle = document.title;
const icons = {
  zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6',
  minus:'M5 12h14',
  seat:'M8 8 7 3H4l1 5Zm-3 3 2 8h12a2 2 0 0 0 0-4h-8l-1-4a2.6 2.6 0 0 0-5 0ZM8 22h10',
  boot:'M3 12l2-7c.2-1 1-1.5 2-1.5h10q1.5 0 2 1.5l2 7v7H3Zm0 0h18M3 15h4m10 0h4M5 19v2m14-2v2M10 15h4',
  play:'M7 4l12 8-12 8z',pause:'M8 5v14m8-14v14',
  check:'M4 12l5 5L20 6',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20',
  office:'M2 21h20M4 21V4h10v17m0-12h6v12M8 8h2m-2 4h2m-2 4h2',
  phone:'M5.1 3.2c.9-.4 2-.3 2.5.7l1.8 3.8c.3.7.2 1.4-.4 2l-1.5 1.4a15 15 0 0 0 5.4 5.4l1.4-1.5c.6-.6 1.3-.7 2-.4l3.8 1.8c1 .5 1.1 1.6.7 2.5l-.7 1.4c-.4.8-1.3 1.3-2.2 1.2A18 18 0 0 1 2.5 6.1c-.1-.9.4-1.8 1.2-2.2Z',
  menu:'M3 8h18M3 16h18',close:'m5 5 14 14m0-14L5 19',arrow:'M3 12h18m-7-7 7 7-7 7',back:'M21 12H3m7-7-7 7 7 7',external:'M5 19 19 5M5 5h14v14',
  box:'m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10m-4-17 9 5',
  store:'M4 11v10h16V11M2 9l2-6h16l2 6M2 9a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2M9 21v-6h6v6',
  ship:'m2 12 10-4 10 4-3 6M2 12l3 6M6 10V5h12v5M10 5V2h4v3m-2 3v9M2 20q2 2 5 0t5 0q2 2 5 0t5 0',
  cars:'M3 18v2h3v-2m10 0v2h3v-2M3 17.5h16V13l-2-2-2-5H7l-2 5-2 2ZM5 11h12M2 10l3 1m12 0 3-1M6 14h2m6 0h2M10 3h8l3 6',
  down:'M12 3v18m-7-7 7 7 7-7',photo:'M3 4h18v16H3ZM3 17l6-6 6 6m-3-3 4-4 5 5M8 8h.1',
  print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 12h1',plus:'M12 4v16M4 12h16',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
};
function addIcons(root){
  for(const el of all('[data-icon]',root)) el.innerHTML=`<svg viewBox="0 0 24 24"><path d="${icons[el.dataset.icon]}"/></svg>`;
}
addIcons(document);
addIcons($('#vehicle').content);
function partnerSlider(){
  const root=$('.clients'), list=$('ul',root), toggle=$('#partner-play');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const originals=[...list.children];
  let paused=false, timer, wrapTimer, inView=false, dragging=false;
  // A second copy lets the last window scroll forward into the first one.
  for(const slide of originals){
    const copy=slide.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    list.append(copy);
  }
  $('.slide-buttons',root).hidden=false;
  for(const img of all('.mark img',root)){
    const fallback=()=>{img.parentElement.textContent=img.closest('li').querySelector('[lang=en]').textContent};
    if(img.complete&&!img.naturalWidth)fallback();
    else img.onerror=fallback;
  }
  const stride=()=>list.children[originals.length].offsetLeft-list.children[0].offsetLeft;
  function wrap(){
    const loop=stride();
    if(loop&&list.scrollLeft>=loop-1)list.scrollTo({left:Math.max(0,list.scrollLeft-loop),behavior:'instant'});
  }
  function move(step){
    wrap();
    const loop=stride();
    if(!loop)return;
    const width=loop/originals.length;
    let next=Math.round(list.scrollLeft/width)+step;
    if(next<0){
      list.scrollTo({left:loop,behavior:'instant'});
      next=originals.length-1;
    }
    list.scrollTo({left:next*width,behavior:reduced.matches?'instant':'smooth'});
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(!paused&&inView&&!document.hidden&&!dragging){
      timer=setTimeout(()=>move(1),reduced.matches?5000:3000);
    }
  }
  function pause(value){
    paused=value;
    $('path',toggle).setAttribute('d',icons[paused?'play':'pause']);
    toggle.setAttribute('aria-label',paused?'სლაიდერის ჩართვა / Play':'სლაიდერის შეჩერება / Pause');
    schedule();
  }
  toggle.onclick=()=>pause(!paused);
  $('#partner-prev').onclick=()=>move(-1);
  $('#partner-next').onclick=()=>move(1);
  list.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();move(e.key==='ArrowLeft'?-1:1);
    }
  };
  // Let the backwards transition finish before normalising the duplicate window.
  list.addEventListener('scroll',()=>{
    clearTimeout(wrapTimer);
    wrapTimer=setTimeout(()=>{if(!dragging)wrap()},180);
    schedule();
  },{passive:true});
  list.addEventListener('pointerdown',()=>{dragging=true;schedule()});
  for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,()=>{
    if(dragging){dragging=false;schedule()}
  });
  reduced.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()}).observe(root);
  pause(false);
}
partnerSlider();
const form=$('#quote');
const group=$('#rows');
const sample=()=>form.elements.type.value==='sample';
const visibleRows=()=>all('.vehicle:not([hidden])',group);
function localise(root) {
  for(const node of all('[data-ka]',root)){
    node.placeholder=t(node.dataset.ka,node.dataset.en);
  }
}
let vehicleID=0;
const selected=(row,key)=>$('[data-choice="'+key+'"] input:checked',row);
function syncRows(){
  const rows=all('.vehicle',group);
  group.classList.toggle('trial',sample());
  let total=0;
  rows.forEach((row,i)=>{
    row.hidden=row.disabled=sample()&&i>0;
    $('.remove',row).hidden=rows.length===1||sample();
    const qty=$('[name=qty]',row);
    qty.disabled=sample();
    $('[data-step="-1"]',row).disabled=qty.valueAsNumber<=1;
    $('[data-step="1"]',row).disabled=qty.valueAsNumber>=99999;
    const eva=selected(row,'material')?.value==='EVA';
    const extras=$('.eva-options',row);
    extras.hidden=extras.disabled=!eva;
    const heel=$('[name=heel]',row);
    heel.disabled=heel.closest('.preferences').hidden=!eva||selected(row,'kit').value==='boot';
    if(!row.hidden)total+=sample()?1:qty.validity.valid?Number(qty.value):0;
  });
  $('#add').hidden=sample()||rows.length>=50;
  $('#count').textContent=sample()?t('ერთი საცდელი კომპლექტი','One trial set'):t(`სულ ${total} კომპლექტი`,`${total} set${total===1?'':'s'} in total`);
}
function addVehicle(){
  const row=$('.vehicle',$('#vehicle').content).cloneNode(true);
  const id=++vehicleID;
  for(const set of all('[data-choice]',row)){
    for(const radio of all('input',set))radio.name=set.dataset.choice+'-'+id;
  }
  const qty=$('[name=qty]',row);
  $('.qty label',row).htmlFor=qty.id='quantity-'+id;
  for(const button of all('[data-step]',row))button.onclick=()=>{
    if(button.dataset.step==='1')qty.stepUp();
    else qty.stepDown();
    qty.dispatchEvent(new Event('input',{bubbles:true}));
  };
  localise(row);
  $('[name=year]',row).max=new Date().getFullYear()+1;
  $('.remove',row).onclick=()=>{row.remove();syncRows()};
  group.append(row);
  syncRows();
  return row;
}
function translate(){
  document.documentElement.lang=t('ka','en');
  document.title=t(kaTitle,'Car mats for dealerships, importers and fleets | MOARGE');
  $('#print').href='output/pdf/moarge-'+t('ka','en')+'.pdf';
  for(const link of all('.home')){
    link.href=(location.protocol==='file:'?'../index.html':'/')+t('','?lang=en');
  }
  localise(document);
  syncRows();
  for(const el of all('input',form))el.setCustomValidity('');
}
addVehicle();
translate();
$('#lang').onclick=()=>{if(window.MoargeSkin){const u=new URL(location.href);u.searchParams.set('lang',english?'ka':'en');location.assign(u)}else{english=!english;translate()}};
function toggleMenu(open){
  $('#menu').classList.toggle('shown',open);
  $('#menuButton').setAttribute('aria-expanded',open);
  $('#menuButton path').setAttribute('d',icons[open?'close':'menu']);
}
$('#menuButton').onclick=()=>toggleMenu(!$('#menu').classList.contains('shown'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
for(const link of all('a[href^="#"]')){
  // Keep fragment navigation on the current document even when served as /business.
  if(document.querySelector('base'))link.href=location.href.split('#')[0]+link.getAttribute('href');
  link.addEventListener('click',()=>{
    toggleMenu(false);
    if(link.dataset.order){
      form.elements.type.value=link.dataset.order;
      if(link.dataset.product)$('.materials input[value="'+link.dataset.product+'"]',group).checked=true;
      syncRows();
    }
  });
}
function openHash(){
  if(location.hash==='#chinese-cars')$('#chinese-cars').open=true;
}
openHash();
window.addEventListener('hashchange',openHash);
$('#add').onclick=()=>{
  const row=addVehicle();
  for(const item of visibleRows())$('.vehicle-info',item).open=true;
  $('.materials input',row).focus();
};
form.oninput=event=>{
  if(event.target.setCustomValidity)event.target.setCustomValidity('');
  if(event.target.type==='radio'||event.target.name==='qty')syncRows();
};
form.addEventListener('invalid',e=>{
  const details=e.target.closest('details');
  if(details)details.open=true;
},true);
function updateMessage(){
  const value=$('#review textarea').value.trim();
  if(value)$('#send').href=$('.guide a[href^="https://wa.me/"]').href+'?text='+encodeURIComponent(value);
  else $('#send').removeAttribute('href');
}
$('#review textarea').oninput=updateMessage;
function readRows(){
  return visibleRows().map(row=>{
    const field=name=>$('[name="'+name+'"]',row);
    const heel=field('heel');
    return {
      model:field('model').value.trim(),year:field('year').value,
      material:selected(row,'material').value,kit:selected(row,'kit').value,
      qty:sample()?1:Number(field('qty').value),
      logo:$('.eva-options',row).disabled?'none':selected(row,'logo').value,
      heel:!heel.disabled&&heel.checked
    };
  });
}
async function requestPrice(order,signal){
  if(location.protocol==='file:')return null;
  const response=await fetch('/api/quote',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(order),signal
  });
  if(!response.ok)return null;
  return (await response.json()).quote;
}
function money(tetri){
  return (tetri/100).toLocaleString(t('ka-GE','en-GB'),{minimumFractionDigits:tetri%100?2:0,maximumFractionDigits:2})+' ₾';
}
function renderEstimate(quote,order,labels){
  const box=$('#estimate');
  box.replaceChildren();
  function add(tag,text){
    const el=document.createElement(tag);
    el.textContent=text;
    box.append(el);
  }
  if(!quote){
    add('b',t('ინდივიდუალური შეთავაზება','Personalised quote'));
    add('small',t('მოთხოვნის მიღების შემდეგ ფასს გიორგი დაგიდასტურებთ.','Giorgi will confirm pricing once he receives your enquiry.'));
    return '';
  }
  const vat={
    included:t('დღგ შედის ფასში.','VAT included.'),
    excluded:t('დღგ არ შედის ფასში.','VAT excluded.'),
    confirm:t('დღგ-ის საკითხს გიორგი დააზუსტებს.','Giorgi will clarify VAT with you.')
  }[quote.vat];
  const summary=t('სავარაუდო ღირებულება','Estimated total')+' · '+money(quote.total);
  add('strong',summary);
  quote.lines.forEach((line,i)=>{
    add('span',labels[i]);
    add('b',money(line.unit)+' × '+order.rows[i].qty+' = '+money(line.subtotal));
  });
  add('small',vat+' '+t('საბოლოო ფასს გიორგი დაგიდასტურებთ.','Giorgi will confirm the final price.'));
  return summary+' · '+vat;
}
const corporate={enabled:false,pending:false,sentKey:null,unconfirmedKey:null};
const manualHint=$('#corporate-whatsapp-hint');
const deliveryStatus=$('#corporate-delivery-status');
function setDelivery(kind){
  deliveryStatus.hidden=!kind;
  deliveryStatus.textContent={
    pending:t('მოთხოვნას ვაგზავნით…','Sending your enquiry…'),
    sent:t('✓ მოთხოვნა გაიგზავნა. შეთავაზებაზე დაგიკავშირდებით.','✓ Enquiry sent. We’ll be in touch about your quote.'),
    unconfirmed:t('გაგზავნა ვერ დადასტურდა. საჭიროების შემთხვევაში დაგვიკავშირდით WhatsApp-ში.','Delivery could not be confirmed. Contact us on WhatsApp if needed.')
  }[kind]||'';
  manualHint.hidden=kind==='sent'||kind==='pending';
  $('#review textarea').hidden=$('#send').hidden=kind==='sent'||kind==='pending';
}
function applyCorporateLabel(){
  const button=$('button[type=submit]',form);
  for(const code of ['ka','en'])$('span[lang="'+code+'"]',button).textContent=
    corporate.enabled?(code==='ka'?'მოთხოვნის გაგზავნა და შეთავაზების ნახვა':'Send enquiry and view quote'):
      (code==='ka'?'შეთავაზების ნახვა':'View quote');
  $('#corporate-manual-note').hidden=corporate.enabled;
  $('#corporate-send-note').hidden=!corporate.enabled;
}
if(location.protocol==='https:'&&['www.moarge.ge','moarge.ge'].includes(location.hostname)){
  fetch('/api/corporate-enquiry',{cache:'no-store',signal:AbortSignal.timeout(5000)})
    .then(res=>res.ok?res.json():null)
    .then(async cfg=>{
      if(!cfg?.enabled)return;
      const protection=await import(new URL('corporate-client.js?v=1',document.baseURI));
      protection.enable();
      corporate.enabled=true;
      applyCorporateLabel();
    }).catch(()=>{});
}
function fullEnquiry(){
  return {name:form.elements.name.value.trim(),phone:form.elements.phone.value.trim(),
    sample:sample(),rows:readRows(),notes:form.elements.notes.value.trim(),
    options:all('[name=option]:checked:enabled',form).map(i=>i.value)};
}
async function requestId(key){
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),n=>n.toString(16).padStart(2,'0')).join('')
 const slot='quote:'+hash
 try{const id=sessionStorage.getItem(slot)||crypto.randomUUID();sessionStorage.setItem(slot,id);return id}catch{return crypto.randomUUID()}
}
function submissionKey(){return JSON.stringify(fullEnquiry())}
async function deliverCorporate(key){
  corporate.pending=true;
  setDelivery('pending');
  const button=$('button[type=submit]',form);
  button.disabled=true;
  try{
    const response=await fetch('/api/corporate-enquiry',{
      method:'POST',headers:{'Content-Type':'application/json','X-Moarge-Submission':await requestId(key)},signal:AbortSignal.timeout(26000),
      body:key
    });
    const result=await response.json();
    if(response.ok&&result.status==='sent'){
      corporate.sentKey=key;setDelivery('sent');
    }else{
      if(result.status==='not_confirmed')corporate.unconfirmedKey=key;
      setDelivery('unconfirmed');
    }
  }catch{corporate.unconfirmedKey=key;setDelivery('unconfirmed')}
  finally{
    corporate.pending=false;
    button.disabled=false;
  }
}
let priceRequest;
$('#review').onclose=()=>priceRequest?.abort();
form.onsubmit=async e=>{
  e.preventDefault();
  if(corporate.pending)return;
  const name=form.elements.namedItem('name'),{phone,notes}=form.elements;
  if(!name.value.trim()||!/^[+()0-9 .-]+$/.test(phone.value)||!/^\d{7,15}$/.test(phone.value.replace(/\D/g,''))){
    const field=name.value.trim()?phone:name;
    field.setCustomValidity(t('გთხოვთ, გადაამოწმოთ ეს ველი.','Please check this entry.'));
    field.reportValidity();
    return;
  }
  const order={name:name.value.trim(),phone:phone.value.trim(),sample:sample(),rows:readRows()};
  const key=submissionKey();
  const alreadySent=corporate.sentKey===key;
  const unknown=corporate.unconfirmedKey===key;
  const deliver=corporate.enabled&&!alreadySent&&!unknown;
  const lines=[
    sample()?t('გამარჯობა, გიორგი. მსურს საცდელი კომპლექტის შეკვეთა.','Hello Giorgi, I’d like to request a trial set.'):t('გამარჯობა, გიორგი. გთხოვთ, მომიმზადოთ კორპორატიული შეთავაზება.','Hello Giorgi, please prepare a business quote.'),
    order.name+' · '+order.phone
  ];
  const labels=[];
  visibleRows().forEach((row,i)=>{
    const item=order.rows[i];
    const selection=name=>$('span[lang="'+document.documentElement.lang+'"]',selected(row,name).parentNode).textContent;
    const kit=item.kit==='both'?t('სალონი და საბარგული','Cabin and boot'):selection('kit');
    const label=[item.model,item.year,item.material,kit].filter(Boolean).join(' · ');
    const features=[item.logo!=='none'&&selection('logo'),item.heel&&t('მძღოლის საქუსლე','Driver’s heel pad')].filter(Boolean);
    const description=[label,...features].join(' · ');
    labels.push(description);
    lines.push((i+1)+'. '+description+' × '+item.qty);
  });
  if(!sample())lines.push($('#count').textContent);
  const options=all('[name=option]:checked:enabled',form).map(input=>
    $('span[lang="'+document.documentElement.lang+'"]',input.parentNode).textContent
  );
  if(options.length)lines.push(t('გთხოვთ, გაითვალისწინოთ','Please include')+' — '+options.join(', '));
  if(notes.value.trim())lines.push(notes.value.trim());
  const textarea=$('#review textarea');
  const review=$('#review');
  $('#estimate').textContent=t('ფასს ვითვლით…','Calculating…');
  textarea.value=lines.join('\n');
  textarea.readOnly=true;
  $('#send').removeAttribute('href');
  setDelivery(alreadySent?'sent':unknown?'unconfirmed':null);
  review.showModal();
  if(deliver)void deliverCorporate(key);
  review.scrollTop=0;
  const controller=priceRequest=new AbortController();
  const timer=setTimeout(()=>controller.abort(),6500);
  let quote=null;
  try{quote=await requestPrice(order,controller.signal)}catch{/* Keep the manual enquiry available offline. */}
  finally{clearTimeout(timer)}
  if(controller!==priceRequest||!review.open)return;
  const summary=renderEstimate(quote,order,labels);
  if(summary)textarea.value+='\n'+summary;
  textarea.readOnly=false;
  updateMessage();
};
const albums={
 EVA:[
  ['../materials/eva.jpg','EVA · ფიჭისებრი ზედაპირი','EVA · Honeycomb texture'],
  ['eva.jpg','წითელი EVA','Red EVA'],['light.jpg','ღია ფერის EVA','Light EVA'],['../works/7.jpg','BMW F30'],
  ['../works/25.jpg','BMW X5'],['../works/6.jpg','Lexus CT 200'],['../works/15.jpg','Volkswagen Passat']
 ],
 Classic:[
  ['classic-surface.webp','Classic · შავი ქსოვილი და კანტი','Classic · Textile and edging'],
  ['classic-finish.webp','Classic · ზედაპირი და ძირი','Classic · Face and backing'],
  ['classic-layers.webp','Classic · მასალის ფენები','Classic · Layers'],
  ['classic-fastener.webp','Classic · სამაგრი','Classic · Fastener']
 ],
 Rubber:[
  ['rubber-backing.webp','Rubber · ზედაპირი და ძირი','Rubber · Face and backing'],
  ['rubber-surface.webp','Rubber · რელიეფი','Rubber · Texture'],
  ['rubber-edge.webp','Rubber · კიდე','Rubber · Edge']
 ]
};
let pictures=albums.EVA;
let index=0;
function showImage(n){
  index=(n+pictures.length)%pictures.length;
  const [src,ka,en=ka]=pictures[index];
  $('#galleryImage').src=src;
  $('#galleryImage').alt=t(ka,en);
  const buttons=all('.gallery-strip button');
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
  buttons[index].scrollIntoView({block:'nearest',inline:'nearest'});
  $('.gallery-bar span').textContent=t(ka,en)+' · '+(index+1)+' / '+pictures.length;
}
function openAlbum(name,n=0){
  pictures=albums[name];
  const modal=$('#gallery');
  modal.setAttribute('aria-label','MOARGE '+name);
  $('.gallery-strip').replaceChildren(...pictures.map(([src,ka,en=ka],i)=>{
    const button=document.createElement('button');
    const image=new Image();
    image.alt=t(ka,en);
    image.src=src.replace(/\.webp$/,'-thumb.webp');
    button.append(image);
    button.onclick=()=>showImage(i);
    return button;
  }));
  modal.showModal();
  showImage(n);
}
$('#galleryOpen').onclick=()=>openAlbum('EVA',1);
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-gallery]');
  if(button)openAlbum(button.dataset.gallery);
});
$('#next').onclick=()=>showImage(index+1);
$('#prev').onclick=()=>showImage(index-1);
$('#gallery').onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')showImage(index+(e.key==='ArrowLeft'?-1:1));
};
let start;
$('#galleryImage').ontouchstart=e=>{start=e.touches[0].clientX};
$('#galleryImage').ontouchend=e=>{
  const delta=e.changedTouches[0].clientX-start;
  if(Math.abs(delta)>50) showImage(index+(delta<0?1:-1));
};
for(const dialog of all('dialog')){
  $('.close',dialog).onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
}
