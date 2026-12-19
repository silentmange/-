'use strict';
let slide = 0, offset = 0, expanded = false, view = 0, reference = null;
let galleryIds = [];
const sequence = atelier ? [9,8,4,2,10,0,1,6,3,11,7,5] : drive ? [2,0,1,4,3,10,7,5,6,8,11,9] : [1,2,3,4,0,5,6,7,8,9,10,11];
const value = name => $('#order').elements.namedItem(name).value;
const field = name => $('#order').elements.namedItem(name);
function mount() {
  document.documentElement.lang = t('ka','en');
  page.innerHTML = header()+'<main>'+fitHero()+benefits()+carStudio()+gallery()+compare()+faq()+'</main>'+footer()+'<dialog id="modal" aria-labelledby="modalTitle"></dialog>';
  refreshGallery();
  window.moargeMetrics?.refreshLinks();
  document.title=t('ავტოხალიჩები მანქანის მოდელის მიხედვით | მოარგე','Custom car mats for your vehicle | MOARGE');
  preview();
}
function refreshGallery() {
  const make = $('#filter')?.value;
  galleryIds = sequence.filter(id=>!make || installs[id][0].split(' ')[0] === make);
  const limit = fit ? 4 : 3;
  const showing = expanded ? galleryIds : [...galleryIds.slice(offset),...galleryIds.slice(0,offset)].slice(0,limit);
  $('.gallery-grid').innerHTML = showing.map(id=>{
    const [title,img] = installs[id];
    return `<button type="button" class="work" data-entry="${id}" aria-label="${t('გახსენი','Open')} ${title}"><img src="${asset(img)}" alt="${title}"><span><strong>${title}</strong>${icon('link',20)}</span></button>`;
  }).join('');
  $('#work .more').hidden = galleryIds.length <= limit;
  $('#work .more').setAttribute('aria-expanded',expanded);
  $('#work .more').innerHTML = expanded ? icon('up',17)+t('აკეცვა','Show less') : icon('tiles',17)+t('ყველა ნამუშევარი','View all')+` (${galleryIds.length})`;
  if(drive) $('#work .slide-nav').hidden = expanded;
}
function refreshModels(make) {
  const key = Object.keys(cars).find(k=>k.toLowerCase()===make.trim().toLowerCase());
  $('#models').innerHTML = (cars[key]||[]).map(s=>`<option value="${s}"></option>`).join('');
}
function syncVehicle(source) {
  if(!fit || standalone) return;
  const other = source.id==='order' ? $('#find') : $('#order');
  for(const key of ['make','model','year']) {
    const input = other.elements.namedItem(key);
    input.value = source.elements.namedItem(key).value;
    input.setCustomValidity(input.value && !input.value.trim()? t('შეავსე ველი','Enter a value'):'');
  }
}
function preview(){refreshStudio()}
function openDialog(content, type) {
  const modal = $('#modal');
  modal.className = type;
  modal.innerHTML = round('close','close',closeLabel())+content;
  if (!modal.open) modal.showModal();
  $('button', modal).focus({preventScroll:true});
}
function viewPhoto(id) {
  view = id;
  const [title,img] = installs[id];
  openDialog(`<div class="lightbox"><img src="${asset(img)}" alt="${title}">
    ${round('prev','prev',previous())}${round('next','arrow',next())}</div>
    <div class="photo-bar"><div><small>${nth(galleryIds.indexOf(id)+1)} / ${nth(galleryIds.length)}</small><h2 id="modalTitle">${title}</h2></div>
    <button class="cta" data-do="pick">${t('მსურს მსგავსი','Use this design')}${icon('arrow')}</button></div>`,'photo-modal');
  $$('.lightbox button').forEach(b=>b.hidden = galleryIds.length===1);
}
function navigate(step) {
  viewPhoto(galleryIds[(galleryIds.indexOf(view)+step+galleryIds.length)%galleryIds.length]);
}
function selectWork() {
  reference = view;
  if(fit) field('material').value='EVA';
  const [name,,mat,trim] = installs[view];
  if(!value('make')&&!value('model')) {
    const [make,...model] = name.split(' ');
    field('make').value = make;
    field('model').value = model.join(' ');
    for(const key of ['make','model']) field(key).setCustomValidity('');
    refreshModels(make);
    syncVehicle($('#order'));
  }
  field('kit').value = view===6?'1':'0';
  field('mat').value = mat;
  field('trim').value = trim;
  field('heel').checked = [0,1,3].includes(view);
  $('#modal').close();
  preview();
  $('#design').scrollIntoView();
}
function reviewMessage() {
  const material = fit ? value('material') : 'EVA';
  const lines = [
    t(`გამარჯობა, მაინტერესებს MOARGE ${material} ხალიჩების ფასი.`,`Hello, please quote me for MOARGE ${material} mats.`),
    `${value('make').trim()} ${value('model').trim()} · ${value('year')}`,
    t('კომპლექტი','Coverage')+' — '+$('#kitName').textContent
  ];
  if(material==='EVA') {
    lines.push(t('ხალიჩა','Mat')+' — '+color(value('mat')),t('კანტი','Edging')+' — '+color(value('trim')));
    if (value('kit')!=='1') lines.push(t('საქუსლე','Heel pad')+' — '+(field('heel').checked?t('კი','Yes'):t('არა','No')),t('ლოგო','Logo')+' — '+field('logo').selectedOptions[0].textContent);
    if(reference!==null) lines.push(t('ნიმუში','Reference')+' — '+installs[reference][0]+' · https://www.moarge.ge/works/'+installs[reference][1]+'.jpg');
  } else lines.push(t('სტანდარტული შესრულება','Standard finish'));
  openDialog(`<h2 id="modalTitle">${t('ფასის მოთხოვნა','Your quote request')}</h2>
    <p>${t('გადახედე ტექსტს. შეტყობინებას WhatsApp-ში თავად გაგზავნი.','Review the details. You send the message in WhatsApp.')}</p>
    <textarea rows="9" aria-label="${t('შეტყობინება','Message')}"></textarea>
    <a class="cta full" id="whatsapp" target="_blank" rel="noopener noreferrer">${icon('chat')}${t('გახსენი WhatsApp','Open WhatsApp')}${icon('link',18)}</a>`,'review');
  $('.review textarea').value = lines.join('\n');
  updateLink();
}
function updateLink() {
  const message = $('.review textarea').value.trim();
  if (message) $('#whatsapp').href = wa+'?text='+encodeURIComponent(message);
  else $('#whatsapp').removeAttribute('href');
}
function setMenu(open) {
  if(standalone) return;
  $('#smallNav').hidden = !open;
  $('.hamburger').setAttribute('aria-expanded',open);
  $('.hamburger').innerHTML = icon(open?'close':'menu',25);
}
function togglePoint(button) {
  const show = button?.getAttribute('aria-expanded')==='false';
  $$('.point').forEach(el=>{
    const active = el===button && show;
    el.setAttribute('aria-expanded',active);
    $('#'+el.getAttribute('aria-controls')).hidden = !active;
  });
}
function changeLanguage() {
  const old = ['#find','#order'].map(id=>$(id)?new FormData($(id)):null);
  const filter = $('#filter')?.value, split = $('.compare-photo input')?.value;
  const details = $$('details').map(el=>el.open);
  english = !english;
  if(location.protocol!=='file:'){
    const url=new URL(location.href);
    if(english)url.searchParams.set('lang','en');else url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  mount();
  old.forEach((data,i)=>{
    if(!data) return;
    const form = $(i?'#order':'#find');
    for(const [name,v] of data) form.elements.namedItem(name).value=v;
    if(i) form.elements.heel.checked = data.has('heel');
  });
  if(fit && !standalone) $('#filter').value = filter;
  if(!standalone) {
    $('.compare-photo input').value=split;
    $('.compare-photo').style.setProperty('--split',split+'%');
  }
  $$('details').forEach((el,i)=>el.open=details[i]);
  refreshModels(value('make'));
  preview();
  if(!standalone) refreshGallery();
  $('.language').focus({preventScroll:true});
}
page.addEventListener('click',event=>{
  const target = event.target;
  const button = target.closest('[data-do]');
  const action = button?.dataset.do;
  if (fit) togglePoint(action==='point'?button:null);
  if(action!=='menu') setMenu(false);
  const project = target.closest('[data-entry]');
  if (project) return viewPhoto(Number(project.dataset.entry));
  if (target===$('#modal')) {
    const {left,top,right,bottom} = target.getBoundingClientRect();
    if(event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) target.close();
  }
  switch(action) {
    case 'language': changeLanguage(); break;
    case 'menu': setMenu($('#smallNav').hidden); break;
    case 'close': $('#modal').close(); break;
    case 'enlarge-car': showCarDetail(); break;
    case 'material-photo': {
      const mat=value('material');
      openDialog(`<img src="${textures[mat]}" alt="${materialText()[mat]}"><h2 id="modalTitle">${mat} · ${materialText()[mat]}</h2>`,'texture-view');
      break;
    }
    case 'reset-finish': resetFinish(); break;
    case 'prev': navigate(-1); break;
    case 'next': navigate(1); break;
    case 'pick': selectWork(); break;
    case 'unpick': reference = null; preview(); break;
    case 'more':
      expanded = !expanded;
      offset=0;
      refreshGallery();
      if(!expanded) $('#work').scrollIntoView();
      break;
    case 'galleryPrev':
    case 'galleryNext':
      offset=(offset+(action==='galleryPrev'?-1:1)+sequence.length)%sequence.length;
      refreshGallery(); break;
  }
});
page.addEventListener('input',({target})=>{
  if(target.matches('.compare-photo input')) $('.compare-photo').style.setProperty('--split',target.value+'%');
  if(target.matches('.review textarea')) updateLink();
  if(target.name==='make') refreshModels(target.value);
  if(['make','model','year'].includes(target.name)) syncVehicle(target.form);
  if(fit && ['make','model','year'].includes(target.name)) refreshStudio();
  if(['make','model'].includes(target.name)) target.setCustomValidity(target.value.trim()?'':t('შეავსე ველი','Enter a value'));
});
page.addEventListener('focusin',({target})=>{
  if(target.name==='model') refreshModels(target.form.elements.make.value);
});
page.addEventListener('change',({target})=>{
  if (target.name==='tone') {
    const old = value('mat');
    field('mat').value = target.value;
    if(value('trim')===old) field('trim').value=target.value;
  }
  if (target.closest('#order') || target.name==='tone') preview();
  if (target.id==='filter') { expanded=false; refreshGallery(); }
});
page.addEventListener('submit',event=>{
  event.preventDefault();
  if(event.target.id==='find'){
    syncVehicle(event.target);
    refreshModels(value('make'));
    refreshStudio();
    $('#design').scrollIntoView();
  } else reviewMessage();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(fit) togglePoint();
    setMenu(false);
  }
  if($('#modal.photo-modal[open]') && ['ArrowLeft','ArrowRight'].includes(e.key)) navigate(e.key==='ArrowLeft'?-1:1);
});
mount();

function restoreSection(){
  const id=location.hash.slice(1);
  const aliases={quote:'design',materials:'design',products:'design',catalog:'work',reviews:'contact',corporate:'business', 'warranty-faq':'faq'};
  if(id==='corporate')document.querySelector('.for-teams').scrollIntoView();
  else if(id)document.getElementById(Object.hasOwn(aliases,id)?aliases[id]:id)?.scrollIntoView({behavior:'instant'});
}
window.addEventListener('hashchange',restoreSection);
document.fonts.ready.then(restoreSection);
