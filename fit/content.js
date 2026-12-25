// Native page bindings. Only data entries are editable. Templates, JS and field names stay in source.
(()=>{
 const cfg=window.__moargeSite
 const ka=()=>document.documentElement.lang==='ka'
 const $=(q,root=document)=>root.querySelector(q)
 const all=(q,root=document)=>Array.from(root.querySelectorAll(q))
 const page=cfg.page
 const escape=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const titles={home:[['.fit-hero','მთავარი ბანერი'],['.benefits','უპირატესობები'],['#work','გალერეის სათაური'],['#detail','EVA და შედარება'],['#faq','ხშირი კითხვები'],['header','მენიუ'],['footer','გვერდის ქვედა ნაწილი']],
 business:[['section.hero','მთავარი ბანერი'],['.capacity','წარმოება, გამოცდილება და გარანტია'],['.audiences','კლიენტების ტიპები'],['#products','პროდუქტები'],['#specs','მახასიათებლები და ცხრილი'],['#partnership','თანამშრომლობა და პარტნიორები'],['#faq','ხშირი კითხვები'],['#request','შეთავაზება და სოციალური ქსელები'],['header','მენიუ'],['footer','გვერდის ქვედა ნაწილი']],
 eva:[['section.hero','მთავარი ბანერი'],['section[aria-labelledby="details-title"]','მახასიათებლები'],['#work','ნამუშევრები'],['#order','შეკვეთის პირობები'],['header','მენიუ'],['footer','გვერდის ქვედა ნაწილი']]}
 const sections=titles[page]||[]
 const banned='script,style,svg,form,template,option,.gallery-grid,.more,.language,#lang,#partner-play,.slide-buttons,.clients li[aria-hidden=true],.hamburger,.round,.keyboard-done,.point,.phone,#smallNav'
 const firstBanner={home:['h1','.hero-text>p','.hero-text .cta','.product>img'],business:['h1','.intro>p','.intro .primary','figure img'],eva:['h1','.intro','.actions .button','.hero-image img']}
 function scan(block,selector,lang){
  const fields=[],r=$(selector)
  if(!r)return []
  const ignore=block===0?firstBanner[page].join(','):'[data-no-edit]'
  function disallowed(el){
   if(el.closest(banned+','+ignore))return true
   if(page==='home'&&el.closest('#contact-tbilisi,#contact-gori,.profile,.socials'))return true
   if(page==='business'&&el.closest('a[href^="tel:"],a[href*="wa.me/"]'))return true
   if(el.closest('[lang]')&&!el.closest('[lang]').matches('html')&&el.closest('[lang]').lang!==lang)return true
   return false
  }
  const walker=document.createTreeWalker(r,NodeFilter.SHOW_TEXT)
  while(walker.nextNode()){
   const node=walker.currentNode,el=node.parentElement,v=node.nodeValue.trim()
   if(!v||disallowed(el))continue
   const label=el.closest('a,button')?'ღილაკის ტექსტი':el.closest('h1,h2,h3,h4')?'სათაური':el.closest('summary')?'კითხვა':el.closest('td,th')?'ცხრილი':'ტექსტი'
   fields.push({kind:'text',label,value:v,apply:t=>{node.nodeValue=node.nodeValue.replace(v,()=>t)}})
  }
  for(const el of all('img,a[href]',r)){
   if(disallowed(el))continue
   if(el.tagName==='IMG'){
    const u=new URL(el.src)
    fields.push({kind:'image',label:el.alt.slice(0,60)||'ფოტო',value:u.pathname,apply:v=>{el.src=v;el.removeAttribute('srcset')}})
   }else{
    const u=el.getAttribute('href')
    if(el.origin===location.origin||!/^https:\/\//.test(u)||el.id==='print')continue
    fields.push({kind:'link',label:'ბმული · '+el.textContent.trim().slice(0,38),value:u,apply:v=>{el.href=v}})
   }
  }
  return fields
 }
 const internal=(url,l)=>{
  if(!url)return ''
  if(url.startsWith('#'))return url
  const [path,hash]=url.split('#')
  if(!['/home','/eva','/business','/classic','/rubber','/contact','/gallery'].includes(path))return url
  return (path==='/home'?'/':path+'/')+'?lang='+l+'&city='+cfg.city+(hash?'#'+hash:'')
 }
 const text=(el,v)=>{if(el)el.textContent=v||''}
 function hero(root,b,l){
  const [heading,body,btn,img]=firstBanner[page].map(q=>$(q,root))
  const w=b[l],parts=w.title.split('\n')
  if(heading){
   text(heading,parts.shift())
   if(parts.length){const em=document.createElement('em');text(em,parts.join(' '));heading.append(document.createElement('br'),em)}
  }
  text(body,w.text)
  if(btn){
   const icon=$('svg,i',btn)
   text(btn,w.label);if(icon)btn.append(icon)
   btn.hidden=!w.label||!w.url
   if(w.url)btn.href=w.url.startsWith('#')?location.href.split('#')[0]+w.url:internal(w.url,l)
   if(w.url!=='#request')btn.removeAttribute('data-order')
  }
  if(img){
   img.hidden=!b.image
   if(b.image)img.src=b.image
   if(b.video){
    const video=document.createElement('video');video.controls=true;video.preload='metadata';video.src=b.video;video.poster=b.image;video.style.width='100%'
    img.replaceWith(video)
   }
  }
 }
 function contact(l){
  const picks=cfg.contacts||[]
  if(page!=='home')return
  for(const city of ['tbilisi','gori']){
   const card=$('#contact-'+city)
   if(!card)continue
   const b=picks.find(x=>x.city===city)
   if(!b||b.hidden){card.hidden=true;continue}
   const w=b[l]
   text($('h3',card),w.title);text($('address',card),w.text)
   if(w.hours){const note=document.createElement('p');text(note,w.hours);$('address',card).after(note)}
   for(const anchor of all(city==='tbilisi'?'header a.phone,#contact-tbilisi a.phone':'#contact-gori a.phone')){
    anchor.href='tel:'+b.phone.replace(/[^+\d]/g,'')
    const raw=b.phone.replace(/^\+995(\d{3})(\d\d)(\d\d)(\d\d)$/,'+995 $1 $2 $3 $4')
    text($('span',anchor),raw);anchor.hidden=!b.phone
   }
   for(const [selector,v] of [['a[href*="/maps/"],a[href*="maps.app.goo.gl/"]',b.map],['a[href*="wa.me"]',b.whatsapp]]){
    const a=$(selector,card)
    if(a){if(v){a.href=v;if(selector.includes("maps/")&&city==="tbilisi"&&v.includes("172%20Davit%20Aghmashenebeli"))a.href="https://maps.app.goo.gl/L1RBS76tz64ihZfaA"}else a.hidden=true}
    else if(v){const link=document.createElement('a');link.href=v;link.textContent='WhatsApp';card.append(link)}
   }
  }
  const social=picks.find(b=>b.city===cfg.city&&!b.hidden)||picks.find(b=>!b.hidden)
  for(const b of cfg.contactSections)$('footer').before(extra(b,l))
  for(const name of ['facebook','instagram','tiktok']){
   const a=$('footer a[href*="'+name+'.com"]')
   if(a&&social){if(social[name])a.href=social[name];else a.hidden=true}
  }
 }
 function extra(b,l){
  const v=b[l],el=document.createElement('section')
  el.className='studio-extra '+(b.type==='promo'?'is-offer':'')
  el.innerHTML=`<div><h2>${escape(v.title)}</h2><p>${escape(v.text)}</p>${v.label&&v.url?'<a href="'+escape(internal(v.url,l))+'">'+escape(v.label)+'</a>':''}</div>${b.video?'<video controls preload="metadata" src="'+escape(b.video)+'" poster="'+escape(b.image)+'"></video>':b.image?'<img src="'+escape(b.image)+'" alt="">':''}`
  return el
 }
 function mount(){
  const l=ka()?'ka':'en'
  const binding=sections.map(([sel,label],i)=>({label,fields:scan(i,sel,l),node:$(sel)}))
  if(cfg.collect){window.siteCatalog=binding.map(({label,fields})=>({label,fields:fields.map(({kind,label,value})=>({kind,label,value}))}));return}
  const main=$('main')
  const fragment=document.createDocumentFragment()
  for(const b of cfg.blocks){
   if(b.native===undefined){if(!b.hidden)fragment.append(extra(b,l));continue}
   const ref=binding[b.native]
   if(!ref?.node)continue
   const node=ref.node
   if(b.hidden){node.setAttribute('data-suppressed','true');continue}
   if(b.native===0)hero(node,b,l)
   for(const [index,updated] of Object.entries(b[l].changes||{})){
    const f=ref.fields[Number(index)]
    if(f)f.apply(updated)
   }
   if(node.parentElement===main)fragment.append(node)
  }
  if(main&&fragment.childNodes.length)main.prepend(fragment)
  for(const b of [...cfg.promos].reverse())main.prepend(extra(b,l))
  contact(l)
  if(page==='home'){
   // Native sections may be reordered by CMS releases; keep the approved
   // non-CMS EVA process video directly before the gallery.
   const process=$('#eva-process'),gallery=$('#work')
   if(process&&gallery&&process.parentElement===main&&gallery.parentElement===main)gallery.before(process)
   for(const a of all('a[href^="/business"]'))a.href=internal('/business'+(a.hash||''),l)
   for(const a of all('header nav a'))if(a.hash){
    const other=$('#smallNav a[href="'+a.hash+'"]')
    if(other&&other!==a)other.textContent=a.textContent.trim()
   }
   if(!cfg.gallery.length)$('#work').setAttribute('data-suppressed','true')
  }
  if(page==='eva')for(const a of all('a[href^="/"]'))if(a.pathname==='/')a.href=internal('/home'+a.hash,l)
  if(page==='business'){
   const corp=cfg.corporate
   for(const {name,changed,content} of cfg.productPages){
    const card=$('#'+name)
    const first=content.blocks.find(x=>x.type==='hero')
    if(changed&&card&&first){
     if(first.hidden){card.setAttribute('data-suppressed','true');continue}
     text($('h3',card),first[l].title)
     text($('p',card),first[l].text)
     if(first.image)$('img',card).src=first.image
    }
    if(cfg.product===name){
     for(const el of all('main>section.hero,.capacity,.audiences,#products'))el.setAttribute('data-suppressed','true')
     const part=document.createDocumentFragment()
     for(const b of content.blocks)if(!b.hidden)part.append(extra(b,l))
     const firstNode=part.firstElementChild
     if(firstNode)firstNode.id='product-intro'
     main.prepend(part)
     for(const link of all('#menu a'))if(link.hash==='#products')link.href=location.href.split('#')[0]+'#product-intro'
    }
   }
   for(const list of all('.clients ul')){
    const originals=all('li:not([aria-hidden=true])',list)
    all('li[aria-hidden=true]',list).forEach((copy,i)=>{if(originals[i])copy.replaceChildren(...[...originals[i].childNodes].map(n=>n.cloneNode(true)))})
   }
   for(const a of all('a[href^="tel:"]')){
    a.href='tel:'+corp.phone.replace(/[^\d+]/g,'')
    a.setAttribute('aria-label',corp[l].title+' · '+corp.phone)
    for(const el of [a,...all('span,b',a)])for(const n of el.childNodes)if(n.nodeType===3&&n.nodeValue.includes('+995'))n.nodeValue=n.nodeValue.replace(/\+995[\d ]+/,corp.phone.replace(/^\+995(\d{3})(\d\d)(\d\d)(\d\d)$/,'+995 $1 $2 $3 $4'))
    for(const el of all('[lang]',a))text(el,corp[el.lang]?.title||corp[l].title)
   }
   for(const a of all('a[href*="wa.me/"]')){
    a.href=corp.whatsapp
    for(const el of all('span[lang]',a))el.textContent=el.textContent.replace(/გიორგი|Giorgi/,corp[el.lang].title)
   }
  }
  document.title=cfg.meta[l].title
  document.querySelector('meta[name=description]')?.setAttribute('content',cfg.meta[l].description)
  if(cfg.focus)requestAnimationFrame(()=>document.getElementById(cfg.focus)?.scrollIntoView())
 }
 function setupGallery(en=!ka()){
  // Titles are interpolated by Fit into HTML, keep the original plain vehicle labels separate.
  return cfg.gallery.map(b=>[escape(b[en?'en':'ka'].title||[b.make,b.model].filter(Boolean).join(' ')),escape(b.image),b.mat||0,b.trim||0])
 }
 window.MoargeSkin={mount,setupGallery,internal}
 if(page!=='home')document.addEventListener('DOMContentLoaded',mount)
 if(cfg.preview){
  document.addEventListener('click',e=>{const el=e.target.closest('a');if(el&&!el.getAttribute('href')?.startsWith('#')){e.preventDefault();e.stopImmediatePropagation()}},true)
  document.addEventListener('submit',e=>{if(e.target.id==='quote'){e.preventDefault();e.stopImmediatePropagation()}},true)
 }
})()
