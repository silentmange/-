'use strict';
const layout='Studio';
const textures={EVA:'materials/eva.jpg',Classic:'business/classic-surface.webp',Rubber:'business/rubber-backing.webp'};
const materials = ['EVA','Classic','Rubber'];
function materialText() {
  return {
    EVA: t('ფიჭისებრი ზედაპირი','Honeycomb surface'),
    Classic: t('შავი ტექსტილი','Black textile'),
    Rubber: t('რელიეფური რეზინი','Textured rubber')
  };
}

// All five pieces share the coordinate system of the overhead cutaway.
function vehicleArtwork(prefix) {
  const silhouette = 'M178 274 Q190 45 360 20 Q509 -16 664 20 Q827 47 846 274 Q868 274 904 302 Q941 351 886 349 L850 343 L869 881 Q887 888 885 937 L896 1181 Q902 1426 823 1482 Q784 1531 514 1530 Q242 1531 202 1483 Q123 1434 129 1181 L138 933 Q138 897 153 882 L170 345 Q93 361 106 324 Q119 286 178 274Z';
  const pieces = [
    'M278 507 L283 406 Q285 390 302 390 L314 390 Q368 425 425 389 L448 389 Q460 389 460 405 L464 506 Q464 520 450 520 Q350 512 290 521 Q278 521 278 507Z',
    'M569 504 L579 358 Q581 337 606 337 L723 332 Q740 332 743 352 L757 501 Q758 522 743 522 Q667 511 585 520 Q569 520 569 504Z',
    'M258 920 L259 817 Q259 804 274 804 H437 Q450 804 451 819 L455 921 Q455 936 441 936 Q353 931 273 940 Q257 940 258 920Z',
    'M570 920 L574 817 Q574 804 589 804 H753 Q767 804 767 820 L768 924 Q768 939 753 939 Q660 930 585 936 Q570 936 570 920Z',
    'M277 1370 L283 1213 Q283 1194 300 1194 H725 Q743 1194 743 1214 L749 1370 Q749 1390 724 1397 Q522 1431 299 1397 Q277 1393 277 1370Z'
  ];
  const id = key=>prefix+'-'+key;
  const url = key=>`url(#${id(key)})`;
  const shape = path=>`<g stroke-linejoin="round"><path d="${path}" fill="var(--mat)" stroke="var(--trim)" stroke-width="12"/>
    <path d="${path}" class="surface" fill="${url('honey')}"/>
    <path d="${path}" class="tuft" fill="${url('fabric')}"/>
    <path d="${path}" fill="${url('depth')}" stroke="rgba(255,255,255,.44)" stroke-dasharray="4 3" stroke-width="1.4"/></g>`;
  const badge = (x,y)=>`<g transform="translate(${x} ${y})"><rect width="74" height="17" rx="4" fill="#1a1b1d" stroke="#ddd"/><text x="37" y="12" text-anchor="middle" font-size="10" font-weight="800" letter-spacing="2" fill="white">MOARGE</text></g>`;
  const vertical = prefix==='large';
  return `<svg class="auto" viewBox="${vertical?'75 -9 874 1550':'-9 0 1550 874'}" role="img" aria-label="${t('ხალიჩების განლაგება მანქანაში, ზედხედი','Mat placement, viewed from above')}">
    <defs>
      <clipPath id="${id('car')}"><path d="${silhouette}"/></clipPath>
      <pattern id="${id('honey')}" width="11" height="19.05" patternUnits="userSpaceOnUse">
        <path d="M0 3.175 5.5 0 11 3.175v6.35L5.5 12.7 0 9.525ZM0 9.525l5.5 3.175v6.35l-5.5 3.175-5.5-3.175V12.7ZM11 9.525l5.5 3.175v6.35l-5.5 3.175-5.5-3.175V12.7Z" stroke="#ffffff69" stroke-width="1.2" fill="#0003"/>
      </pattern>
      <pattern id="${id('fabric')}" width="7" height="7" patternUnits="userSpaceOnUse">
        <path d="m1 1 1 2m3-3 1 2M3 5l-1 2m4-4 1 2" stroke="#7c7c7c" stroke-opacity=".5" stroke-width="1.2"/>
      </pattern>
      <linearGradient id="${id('depth')}" x2=".15" y2="1"><stop stop-opacity=".36"/><stop offset=".48" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-opacity=".31"/></linearGradient>
    </defs>
    <g transform="${vertical?'':'translate(0 949) rotate(-90)'}">
      <image href="fit/assets/cabin.webp" width="1024" height="1536" clip-path="${url('car')}"/>
      <g class="cabin">${pieces.slice(0,4).map(shape).join('')}
        <g class="plate"><rect x="323" y="422" rx="6" width="98" height="55" stroke="#999" stroke-width="2" fill="#2a2c30"/>
        ${[0,1,2,3,4].map(n=>`<path d="M331 ${432+n*9}h82" stroke="#86888a" stroke-width="4"/>`).join('')}</g>
        <g class="driver-tag">${badge(335,490)}</g><g class="passenger-tag">${badge(625,490)}</g>
        ${[300,439,591,731].map(x=>`<circle cx="${x}" cy="497" r="8" fill="#17181d" stroke="#aaa" stroke-width="2"/>`).join('')}
      </g><g class="trunk">${shape(pieces[4])}</g>
    </g>
  </svg>`;
}
function trimIcon(heel,logoCount){
  const tile=(x,pad,badge)=>`<g transform="translate(${x} 2)">
    <path d="M5 2H43Q46 2 46 6L49 36Q49 40 45 40H4Q0 40 0 36L2 6Q2 2 5 2Z" fill="var(--mat)" stroke="var(--trim)" stroke-width="2.6"/>
    <path d="M6 5H42L45 36H4Z" fill="none" stroke="white" stroke-dasharray="1 2" opacity=".52"/>
    ${pad?`<rect x="9" y="9" width="31" height="19" rx="3" fill="#121822" stroke="#f3f6fb" stroke-width=".9"/>
    <path d="M13 13h22m-22 3.6h22m-22 3.6h22m-22 3.6h22" stroke="#88939f" stroke-width="1.4"/>`:''}
    ${badge?`<rect x="3" y="12" width="43" height="16" rx="3" fill="#111924" stroke="#f2f6ff"/>
      <text x="24.5" y="22.7" font-size="8" text-anchor="middle" font-weight="800" fill="white" class="mark-name">LOGO</text>`:''}</g>`;
  return `<svg class="accessory-icon" viewBox="0 0 110 46" aria-hidden="true">${logoCount===undefined?tile(31,heel,false):tile(3,false,logoCount>0)+tile(58,false,logoCount>1)}</svg>`;
}
function logoNames(){
  return [t('ლოგოს გარეშე','No logo'),t('მძღოლის მხარეს','Driver’s side'),t('ორივე მხარეს','Both sides')];
}
function accessoryChoices(name,title,labels){
  return `<fieldset class="accessory"><legend>${title}</legend><div>
  ${labels.map((label,i)=>`<label><input type="radio" name="${name}" value="${i}" ${i===(name==='heel'?1:0)?'checked':''}>
    <span>${name==='heel'?trimIcon(i===1):trimIcon(false,i)}${label}${icon('check',14)}</span></label>`).join('')}</div></fieldset>`;
}
function carStudio() {
  const kit = [t('სალონი','Cabin'),t('საბარგული','Boot'),t('ორივე','Both')];
  return `<dialog id="design" data-layout="${layout}" aria-labelledby="studio-title">
    <form id="order" class="console" autocomplete="off" novalidate>
      <div class="studio-bar"><h2 id="studio-title">${t('შეარჩიე ხალიჩა','Choose your mats')}</h2>
        ${round('exit-studio','close',closeLabel())}</div>
      <div class="stage">
        <div class="stage-title"><span><b id="chosenName"></b><small id="kitName"></small></span>
          <div>${round('reset-finish','reset',t('საწყისი დიზაინი','Reset design'))}${round('enlarge-car','zoom',t('ზედხედის გადიდება','Enlarge overhead view'))}</div></div>
        <div class="overhead">${vehicleArtwork('main')}</div>
        <div class="art-note"><span id="carName"></span><span>${t('საილუსტრაციო ზედხედი','Illustrative top view')}</span></div>
      </div>
      <div class="studio-progress"><div class="track" aria-hidden="true"></div>
        <div class="step-heading" tabindex="-1" aria-live="polite"><h3></h3><span></span></div>
      </div>
      <div class="steps">
        <div data-step="vehicle">
          <div class="vehicle-fields">${vehicleFields()}
            <button class="keyboard-done" type="button" aria-label="${t('მოდელის არჩევა','Choose model')}">${icon('arrow',20)}</button>
          </div>
          <a class="for-teams" href="${businessLink()}#request">${icon('business',19)}${t('კორპორატიული შეთავაზება','Business quote')} ${icon('link',16)}</a>
        </div>
        <div data-step="material" hidden>
          <fieldset><legend class="material-heading">${t('მასალა','Material')}<button type="button" data-do="material-photo">${icon('zoom',16)}${t('გადიდება','Enlarge')}</button></legend><div class="material-options">
            ${materials.map((name,i)=>`<label><input type="radio" name="material" value="${name}" ${i===0?'checked':''}><span><img alt="" src="${textures[name]}"><b>${name}</b>${icon('check',17)}</span></label>`).join('')}
          </div></fieldset>
          <p id="finish-note"></p>
          <fieldset class="sets"><legend>${t('კომპლექტი','Coverage')}</legend><div>${kit.map((s,i)=>`<label><input type="radio" name="kit" value="${i}" ${i===2?'checked':''}><span>${s}</span></label>`).join('')}</div></fieldset>
        </div>
        <div data-step="colors" hidden>
          <div class="options">
            ${swatches('mat',t('ხალიჩის ფერი','Mat colour'),[0,1,2,3,4],0)}
            ${swatches('trim',t('კანტის ფერი','Edging colour'),[0,1,2,3,4,5,6],4)}
          </div>
          <div id="reference" hidden><img alt=""><span></span>${round('unpick','close',t('ნიმუშის ამოშლა','Remove reference'))}</div>
        </div>
        <div data-step="extras" hidden>
          ${accessoryChoices('heel',t('საქუსლე','Heel pad'),[t('საქუსლის გარეშე','Without heel pad'),t('საქუსლით','With heel pad')])}
          ${accessoryChoices('logo',t('ლოგო','Logo'),logoNames())}
        </div>
        <div data-step="request" hidden>
          <dl id="selection"></dl>
          ${window.moargeRetailMessenger?.affected(wa) ? `<p>${t('დააკოპირე შერჩეული მონაცემები, გახსენი Messenger და ჩასვი შეტყობინებაში.','Copy your selection, open Messenger and paste it in a message.')}</p>
          <button type="button" class="text-link" id="retail-copy-quote">${t('მონაცემების კოპირება','Copy quote details')}</button>
          <p id="retail-copy-status" role="status" aria-live="polite"></p>
          <textarea id="retail-quote-text" rows="5" readonly hidden aria-label="${t('მოთხოვნის ტექსტი','Quote text')}"></textarea>` : `<p>${t('ფასის მისაღებად გაგზავნე შერჩეული მონაცემები WhatsApp-ში.','Send your selection in WhatsApp to request a quote.')}</p>`}
        </div>
      </div>
      <div class="studio-actions">
        <button type="button" class="text-link" data-do="back">${icon('prev',18)}${t('უკან','Back')}</button>
        <button type="submit" class="cta" id="continue">${t('გაგრძელება','Continue')}${icon('arrow')}</button>
        <a class="cta" id="whatsapp" target="_blank" rel="noopener noreferrer" hidden>${icon('chat')}${window.moargeRetailMessenger?.affected(wa)?t('გახსენი Messenger','Open Messenger'):t('ფასის მოთხოვნა','Request a quote')}</a>
      </div>
      <div id="car-list" role="listbox" aria-label="${t('ვარიანტები','Suggestions')}" hidden></div>
    </form>
  </dialog>`;
}
const stepTitles=()=>({
  vehicle:t('ავტომობილი','Your vehicle'),material:t('მასალა და კომპლექტი','Material and coverage'),
  colors:t('ხალიჩა და კანტი','Mat and edging colours'),extras:t('საქუსლე და ლოგო','Heel pad and logo'),
  request:t('შენი არჩევანი','Your selection')
});
function studioSteps(){
  const eva=value('material')==='EVA';
  return ['vehicle','material',...(eva?['colors']:[]),...(eva&&value('kit')!=='1'?['extras']:[]),'request'];
}
function showStep(step,moveFocus=true){
  const form=$('#order'),steps=studioSteps(),index=steps.indexOf(step);
  form.dataset.step=step;
  for(const panel of $$('.steps>[data-step]'))panel.hidden=panel.dataset.step!==step;
  $('.track').innerHTML=steps.map((_,i)=>`<i class="${i<=index?'active':''}"></i>`).join('');
  $('.step-heading h3').textContent=stepTitles()[step];
  $('.step-heading span').textContent=nth(index+1)+' / '+nth(steps.length);
  $('[data-do=back]').hidden=index===0;
  $('#continue').hidden=step==='request';
  $('#whatsapp').hidden=step!=='request';
  $('[data-do=reset-finish]').hidden=!['colors','extras'].includes(step);
  if(step==='request')reviewMessage();
  if(moveFocus){
    $('.steps').scrollTop=0;
    $('.step-heading').focus({preventScroll:true});
  }
}
function moveStep(direction){
  const form=$('#order'),steps=studioSteps();
  if(form.dataset.step==='vehicle'&&!form.checkCar())return;
  const step=steps[steps.indexOf(form.dataset.step)+direction];
  if(step){refreshStudio();showStep(step)}
}
const designLinks=['#design','#quote','#materials','#products'];
function openStudio(){
  const dialog=$('#design');
  if(dialog.open)return;
  const query=new URLSearchParams(location.search);
  const catalogMake=query.get('catalog_make'),catalogModel=query.get('catalog_model');
  if(location.hash==='#quote'&&query.getAll('catalog_make').length===1&&query.getAll('catalog_model').length===1&&Object.hasOwn(cars,catalogMake)&&cars[catalogMake].includes(catalogModel)&&!value('make')&&!value('model')){
    field('make').value=catalogMake;field('model').value=catalogModel;
    query.delete('catalog_make');query.delete('catalog_model');
    history.replaceState(null,'',location.pathname+(query.size?'?'+query.toString():'')+location.hash);
  }
  refreshStudio();
  showStep('vehicle',false);
  dialog.showModal();
  $('#order').prepareCar();
  $('.steps').scrollTop=0;
  $('.step-heading').focus({preventScroll:true});
}
function refreshStudio(){
  const mat=value('material'),eva=mat==='EVA';
  const form=$('#order');
  form.dataset.material=mat;
  form.dataset.kit=value('kit');
  form.style.setProperty('--mat',eva?paint[value('mat')][2]:mat==='Classic'?'#101010':'#212224');
  form.style.setProperty('--trim',eva?paint[value('trim')][2]:'#090909');
  $('#finish-note').textContent=eva?t('ფიჭისებრი ზედაპირი. ხალიჩისა და კანტის ფერებს შემდეგ ეტაპზე აირჩევ.','Honeycomb surface. Choose mat and edging colours next.'):
    mat==='Classic'?t('შავი ქსოვილი შავი კანტით სალონს ქარხნულ იერს უნარჩუნებს.','Black fabric and edging preserve the original interior look.'):
    t('რელიეფური რეზინი, სისქე 6 მმ. ფორმას ავტომობილის მიხედვით ვჭრით.','Textured 6 mm rubber, cut to the shape of the vehicle.');
  $('#chosenName').textContent='MOARGE '+mat;
  $('#carName').textContent=[value('make'),value('model'),value('year')].filter(Boolean).join(' ');
  $('#kitName').textContent=$('.sets input:checked + span').textContent;
  $('#matName').textContent=color(value('mat'));
  $('#trimName').textContent=color(value('trim'));
  const mark=value('make').trim().toUpperCase().split(/[- ]/)[0]||'LOGO';
  for(const el of $$('.mark-name,.driver-tag text,.passenger-tag text',form)){
    el.textContent=mark;
    el.style.letterSpacing='0';
    el.style.fontSize=Math.min(el.classList.contains('mark-name')?9:12,(el.classList.contains('mark-name')?46:78)/mark.length)+'px';
  }
  $('.plate',form).style.display=eva&&value('heel')==='1'?'':'none';
  $('.driver-tag',form).style.display=eva&&value('logo')!=='0'?'':'none';
  $('.passenger-tag',form).style.display=eva&&value('logo')==='2'?'':'none';
  $('#reference').hidden=reference===null||!eva;
  if(eva&&reference!==null) {
    $('#reference img').src=asset(installs[reference][1]);
    $('#reference span').textContent=t('ნიმუში · ','Reference · ')+installs[reference][0];
  }
  if(form.dataset.step)showStep(form.dataset.step,false);
}
function showCarDetail(){
  const form=$('#order');
  const svg=$('.auto',form).cloneNode(true);
  svg.setAttribute('viewBox','75 -9 874 1550');
  $(':scope > g',svg).removeAttribute('transform');
  const art=svg.outerHTML.replaceAll('main-','detail-');
  openDialog(`<div class="large-auto" data-material="${value('material')}" data-kit="${value('kit')}" style="${form.style.cssText}"><h2 id="modalTitle">MOARGE ${value('material')}</h2>${art}</div>`,'full-car');
}
function resetFinish(){
  field('mat').value='0';
  field('trim').value='4';
  field('logo').value='0';field('heel').value='1';
  reference=null;refreshStudio();
}
paths.reset='M3 4v6h6M4 9a9 9 0 1 1 0 7';
paths.business='M2 21h20M4 21V4h10v17m0-12h6v12M8 8h2m-2 4h2m-2 4h2';
