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
function carStudio() {
  const kit = [t('სალონი','Cabin'),t('საბარგული','Boot'),t('ორივე','Both')];
  const title = t('შეარჩიე ხალიჩა','Choose your mats');
  const tag = standalone?'h1':'h2';
  const options = [t('ლოგოს გარეშე','No logo'),t('ლოგო მძღოლის მხარეს','Driver logo'),t('ლოგო ორივე მხარეს','Both front logos')];
  return `<section id="design" data-layout="${layout}"><div class="wrap">
    <div class="design-title"><${tag}>${title}</${tag}>
    </div>
    <form id="order" class="console" autocomplete="off">
      <div class="stage">
        <div class="stage-title"><span><b id="chosenName"></b><small id="kitName"></small></span>
          <div>${round('reset-finish','reset',t('საწყისი დიზაინი','Reset design'))}${round('enlarge-car','zoom',t('ზედხედის გადიდება','Enlarge overhead view'))}</div></div>
        <div class="overhead">${vehicleArtwork('main')}</div>
        <div class="art-note"><span id="carName"></span><span>${t('საილუსტრაციო ზედხედი','Illustrative top view')}</span></div>
      </div>
      <div class="stock">
        <fieldset><legend class="material-heading">${t('მასალა','Material')}<button type="button" data-do="material-photo">${icon('zoom',16)}${t('გადიდება','Enlarge')}</button></legend><div class="material-options">
          ${materials.map((name,i)=>`<label><input type="radio" name="material" value="${name}" ${i===0?'checked':''}><span><img alt="" src="${textures[name]}"><span><b>${name}</b><small>${materialText()[name]}</small></span>${icon('check',17)}</span></label>`).join('')}
        </div></fieldset>
        <fieldset class="sets"><legend>${t('კომპლექტი','Coverage')}</legend><div>${kit.map((s,i)=>`<label><input type="radio" name="kit" value="${i}" ${i===2?'checked':''}><span>${s}</span></label>`).join('')}</div></fieldset>
      </div>
      <div class="finish">
        <div class="options">
          ${swatches('mat',t('ხალიჩის ფერი','Mat colour'),[0,1,2,3,4],0)}
          ${swatches('trim',t('კანტის ფერი','Edging colour'),[0,1,2,3,4,5,6],4)}
          <div class="extras"><label class="toggle"><input type="checkbox" name="heel" checked><span></span>${t('საქუსლე','Heel pad')}</label>
            <label class="logo-select"><select name="logo" aria-label="${t('ლოგო','Logo')}">${options.map((o,i)=>`<option value="${i}">${o}</option>`).join('')}</select>${icon('down',16)}</label>
          </div>
        </div>
        <div id="fixed" hidden><img alt=""><div><b></b><p></p></div></div>
        <div id="reference" hidden><img alt=""><span></span>${round('unpick','close',t('ნიმუშის ამოშლა','Remove reference'))}</div>
      </div>
      <div class="vehicle-row">
        <fieldset class="vehicle"><legend>${t('ავტომობილი','Vehicle')}</legend><div>${vehicleFields()}</div></fieldset>
        <button type="submit" class="cta">${icon('chat')}${t('ფასის მოთხოვნა','Request a quote')} ${icon('arrow',18)}</button>
      </div>
    </form>
    <a class="for-teams" href="${businessLink()}#request">${icon('business',21)}<span>${t('რამდენიმე ავტომობილისთვის არჩევთ?','Shopping for multiple vehicles?')}</span><strong>${t('კორპორატიული შეთავაზება','Business quote')} ${icon('link',16)}</strong></a>
    <datalist id="makes">${Object.keys(cars).map(c=>`<option value="${c}"></option>`).join('')}</datalist>
    <datalist id="models"></datalist>
  </div></section>`;
}
function refreshStudio(){
  const mat = value('material'), eva = mat==='EVA', bootOnly=value('kit')==='1';
  const form=$('#order');
  form.dataset.material=mat;
  form.dataset.kit=value('kit');
  form.style.setProperty('--mat',eva?paint[value('mat')][2]:mat==='Classic'?'#101010':'#212224');
  form.style.setProperty('--trim',eva?paint[value('trim')][2]:'#090909');
  $('.options').hidden=!eva;
  $('.extras').hidden=bootOnly || !eva;
  $('#fixed').hidden=eva;
  if(!eva) {
    $('#fixed img').src=textures[mat];
    $('#fixed b').textContent=mat+t(' · სტანდარტული მოდელი',' · Standard finish');
    $('#fixed p').textContent=mat==='Classic'?
      t('შავი ქსოვილი შავი კანტით სალონს ქარხნულ იერს უნარჩუნებს.','Black fabric and edging preserve the original interior look.'):
      t('რელიეფური რეზინი, სისქე 6 მმ. ფორმას ავტომობილის მიხედვით ვჭრით.','Textured 6 mm rubber, cut to the shape of the vehicle.');
  }
  $('#chosenName').textContent='MOARGE '+mat;
  $('#carName').textContent=[value('make'),value('model'),value('year')].filter(Boolean).join(' ') || t('ზუსტი ფორმა მოდელზეა დამოკიდებული','Final fit depends on the model');
  $('#kitName').textContent=$('.sets input:checked + span').textContent;
  $('#matName').textContent=color(value('mat'));
  $('#trimName').textContent=color(value('trim'));
  $$('.plate',form).forEach(el=>el.style.display=eva&&field('heel').checked?'':'none');
  $('.driver-tag',form).style.display=eva&&value('logo')!=='0'?'':'none';
  $('.passenger-tag',form).style.display=eva&&value('logo')==='2'?'':'none';
  $('#reference').hidden=reference===null||!eva;
  if(eva&&reference!==null) {
    $('#reference img').src=asset(installs[reference][1]);
    $('#reference span').textContent=t('ნიმუში · ','Reference · ')+installs[reference][0];
  }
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
  field('kit').value='2';field('logo').value='0';field('heel').checked=true;
  reference=null;refreshStudio();
}
paths.reset='M3 4v6h6M4 9a9 9 0 1 1 0 7';
paths.business='M2 21h20M4 21V4h10v17m0-12h6v12M8 8h2m-2 4h2m-2 4h2';
