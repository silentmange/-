'use strict';
let slide = 0, offset = 0, expanded = false, view = 0, reference = null;
let galleryIds = [];
const sequence=installs.map((_,i)=>i);
const value = name => $('#order').elements.namedItem(name).value;
const field = name => $('#order').elements.namedItem(name);
function mount() {
  document.documentElement.lang = t('ka','en');
  page.innerHTML = header()+'<main>'+fitHero()+benefits()+evaProcess()+gallery()+compare()+faq()+'</main>'+footer()+carStudio()+'<dialog id="modal" aria-labelledby="modalTitle"></dialog>';
  window.MoargeSkin.mount();
  initVehicleSearch();
  $('#design').addEventListener('close',()=>{
    if(designLinks.includes(location.hash))history.replaceState(null,'',location.pathname+location.search);
  });
  for(const link of $$('a[href="#design"]'))link.setAttribute('aria-haspopup','dialog');
  refreshGallery();
  window.moargeMetrics?.refreshLinks();
  window.moargeRetailMessenger?.refresh();
  document.title=window.__moargeSite.meta[english?"en":"ka"].title;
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
  const item=window.__moargeSite.gallery[view];
  if(item.material)field('material').value=item.material;
  if(!value('make')&&!value('model')) {
    const [make,...model] = name.split(' ');
    field('make').value=item.make||make;
    field('model').value=item.model||model.join(' ');if(item.year)field('year').value=item.year;
    for(const key of ['make','model']) field(key).setCustomValidity('');
  }
  field('kit').value = item.trunk?'1':'0';
  field('mat').value = mat;
  field('trim').value = trim;
  field('heel').value = item.heel?'1':'0';
  $('#modal').close();
  openStudio();
}
function reviewMessage() {
  const material=value('material');
  const rows=[
    [t('ავტომობილი','Vehicle'),$('#carName').textContent],
    [t('მასალა','Material'),material],
    [t('კომპლექტი','Coverage'),$('#kitName').textContent]
  ];
  if(material==='EVA'){
    rows.push([t('ხალიჩა','Mat'),color(value('mat')),paint[value('mat')][2]],[t('კანტი','Edging'),color(value('trim')),paint[value('trim')][2]]);
    if(value('kit')!=='1')rows.push([t('საქუსლე','Heel pad'),value('heel')==='1'?t('კი','Yes'):t('არა','No')],[t('ლოგო','Logo'),logoNames()[value('logo')]]);
    if(reference!==null)rows.push([t('ნიმუში','Reference'),installs[reference][0]]);
  }else rows.push([t('შესრულება','Finish'),material==='Classic'?t('შავი ქსოვილი და შავი კანტი','Black fabric and edging'):t('სტანდარტული','Standard')]);
  const summary=$('#selection');
  summary.replaceChildren();
  for(const [label,answer,shade] of rows){
    const term=document.createElement('dt'),description=document.createElement('dd');
    term.textContent=label;
    description.textContent=answer;
    if(shade)description.style.setProperty('--shade',shade);
    summary.append(term,description);
  }
  const lines=[t('გამარჯობა, მაინტერესებს ავტოხალიჩების ფასი.','Hello, please quote me for these car mats.'),...rows.map(([label,answer])=>label+' — '+answer)];
  if(material==='EVA'&&reference!==null)lines.push(new URL(window.__moargeSite.gallery[reference].image,location.origin).href);
  if(!wa){$('#whatsapp').hidden=true;return}if(window.moargeRetailMessenger?.affected(wa))window.moargeRetailMessenger.prepareQuote($('#whatsapp'),lines.join('\n'),english);
  else $('#whatsapp').href=wa+'?text='+encodeURIComponent(lines.join('\n'));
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
  const old = new FormData($('#order'));
  const filter = $('#filter')?.value, split = $('.compare-photo input')?.value;
  const details = $$('details').map(el=>el.open);
  english = !english;installs=window.MoargeSkin.setupGallery(english);
  if(location.protocol!=='file:'){
    const url=new URL(location.href);
    if(english)url.searchParams.set('lang','en');else url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  mount();
  for(const [name,v] of old) field(name).value=v;
  if(fit && !standalone) $('#filter').value = filter;
  if(!standalone) {
    $('.compare-photo input').value=split;
    $('.compare-photo').style.setProperty('--split',split+'%');
  }
  $$('details').forEach((el,i)=>el.open=details[i]);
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
  if(target.closest('a[href="#design"]')&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey){
    event.preventDefault();
    openStudio();
    return;
  }
  const project = target.closest('[data-entry]');
  if (project) return viewPhoto(Number(project.dataset.entry));
  if (target===$('#modal')||target===$('#design')) {
    const {left,top,right,bottom} = target.getBoundingClientRect();
    if(event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) target.close();
  }
  switch(action) {
    case 'back': moveStep(-1);break;
    case 'exit-studio': $('#design').close();break;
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
});
page.addEventListener('change',({target})=>{
  if (target.closest('#order')&&!target.matches('[role=combobox]')) preview();
  if (target.id==='filter') { expanded=false; refreshGallery(); }
});
page.addEventListener('submit',event=>{
  event.preventDefault();
  if(event.target.id==='order')moveStep(1);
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
  if(designLinks.includes(location.hash))return openStudio();
  const aliases={catalog:'work',reviews:'contact','warranty-faq':'faq'};
  if(id==='corporate')location.replace(businessLink());
  else if(id)document.getElementById(Object.hasOwn(aliases,id)?aliases[id]:id)?.scrollIntoView({behavior:'instant'});
}
window.addEventListener('hashchange',restoreSection);
if(designLinks.includes(location.hash))openStudio();else document.fonts.ready.then(restoreSection);
