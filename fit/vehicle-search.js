'use strict';
const makeAliases={
  Acura:'აკურა',AION:'აიონი აეონი','Alfa Romeo':'ალფა-რომეო',Audi:'აუდი',Avatr:'ავატარი ავატრ',
  BMW:'ბმვ ბეემვე ბეემვ',BYD:'ბიაიდი ბიდ ბიდი',Cadillac:'კადილაკი',Changan:'ჩანგანი ჩანგან',Chery:'ჩერი',
  Chevrolet:'შევროლე შევროლეტი',Chrysler:'კრაისლერი',Citroën:'სიტროენი',Dacia:'დაჩია დასია',Daewoo:'დაევუ დეუ',Daihatsu:'დაიჰაცუ',
  Deepal:'დიპალი',Denza:'დენზა',Dodge:'დოჯი',Fiat:'ფიატი',Ford:'ფორდი',GAC:'გაკი გაკ ჯიეისი',Geely:'ჯილი გილი',
  Genesis:'ჯენესისი გენეზისი',GMC:'ჯიემსი',GWM:'გრეიტ-ვოლი',Haval:'ჰავალი',Honda:'ჰონდა',Hongqi:'ჰონგჩი',
  Hyundai:'ჰიუნდაი ჰუნდაი ხიუნდაი',Infiniti:'ინფინიტი',Isuzu:'ისუზუ',Jaguar:'იაგუარი ჯაგუარი',Jeep:'ჯიპი',
  Jetour:'ჯეტური',Kia:'კია',Lada:'ლადა','Land Rover':'ლენდ-როვერი ლანდ-როვერი',Lexus:'ლექსუსი','Li Auto':'ლი-ავტო ლიაოტო',
  Lincoln:'ლინკოლნი','Lynk & Co':'ლინკ-ენდ-კო',Maserati:'მაზერატი მასერატი',Mazda:'მაზდა','Mercedes-Benz':'მერსედეს-ბენცი მერსედესი მერსედესბენზი',
  MG:'ემჯი',MINI:'მინი',Mitsubishi:'მიცუბიში მიტსუბიში',NIO:'ნიო',Nissan:'ნისანი ნისსანი',Opel:'ოპელი',Ora:'ორა',
  Peugeot:'პეჟო',Polestar:'პოლესტარი',Porsche:'პორშე პორშეი',Ram:'რამი',Renault:'რენო',ROX:'როქსი','Samsung Motors':'სამსუნგი',
  Seat:'სეატი',Smart:'სმარტი',SsangYong:'სანგიონგი',Subaru:'სუბარუ',Suzuki:'სუზუკი',Tank:'ტანკი',Tesla:'ტესლა',Toyota:'ტოიოტა ტოიტა',
  Volkswagen:'ფოლკსვაგენი ვოლკსვაგენი ფოლცვაგენი ვოლცვაგენი vw',Volvo:'ვოლვო',XPeng:'იქსპენგი',Zeekr:'ზიკრი',Škoda:'შკოდა'
};
const modelAliases={
  Aqua:'აქვა აკვა',Camry:'კამრი ქამრი',Prius:'პრიუსი',Corolla:'კოროლა',Civic:'სივიკი',Accord:'აკორდი',Sonata:'სონატა',
  Elantra:'ელანტრა',Tucson:'ტუსონი ტუქსონი',Fusion:'ფიუჟენი ფუჟენი',Focus:'ფოკუსი',Passat:'პასატი',Golf:'გოლფი',
  'Land Cruiser':'ლენდ-კრუიზერი', 'Model':'მოდელ', 'e-tron':'ეტრონი', Forester:'ფორესტერი',Outback:'აუთბექი',
  'RAV4':'რავ4 რავ-4', 'X':'იქს ხ', 'Q':'ქიუ ქ კუ', 'C':'სი ც', 'E':'ი', 'S':'ეს', 'A':'ეი', 'G':'ჯი გ'
};
const georgianLetters={ა:'a',ბ:'b',გ:'g',დ:'d',ე:'e',ვ:'v',ზ:'z',თ:'t',ი:'i',კ:'k',ლ:'l',მ:'m',ნ:'n',ო:'o',პ:'p',ჟ:'zh',რ:'r',ს:'s',ტ:'t',უ:'u',ფ:'f',ქ:'k',ღ:'gh',ყ:'q',შ:'sh',ჩ:'ch',ც:'ts',ძ:'dz',წ:'ts',ჭ:'ch',ხ:'kh',ჯ:'j',ჰ:'h'};
function searchKey(text){
  return text.toLowerCase().normalize('NFD').replace(/[ა-ჰ]/g,ch=>georgianLetters[ch]).replace(/[^a-z0-9]/g,'');
}
function vehicleKeys(name,isMake){
  const keys=[searchKey(name)];
  if(isMake){
    for(const alias of (makeAliases[name]||'').split(' '))if(alias)keys.push(searchKey(alias));
  }else{
    keys.push(keys[0].replace(/^c(?=[aou])/,'k').replace(/y$/,'i').replace(/([a-z])\1/g,'$1'));
    for(const [prefix,aliases] of Object.entries(modelAliases)){
      if(name.startsWith(prefix)&&(prefix.length>1||/^[A-Z](?:\d|[- ])/i.test(name))){
        for(const alias of aliases.split(' '))keys.push(searchKey(alias+name.slice(prefix.length)));
      }
    }
  }
  return keys;
}
const makes=Object.keys(cars);
function exactChoice(list,query,isMake){
  const key=searchKey(query);
  return key&&(list.find(option=>searchKey(option)===key)||list.find(option=>vehicleKeys(option,isMake).includes(key)));
}
function initVehicleSearch(){
  const form=$('#order'),list=$('#car-list'),dialog=$('#design'),scroller=$('.steps');
  const {make,model,year}=form.elements;
  const keyboardOpen=()=>document.documentElement.dataset.keyboard==='studio';
  const action=$('.keyboard-done',form);
  const vehicleInputs=[make,model,year];
  action.onpointerdown=event=>event.preventDefault();
  action.onmousedown=event=>event.preventDefault();
  action.onclick=()=>confirmEntry(document.activeElement);
  const maxYear=new Date().getFullYear()+1;
  const years=Array.from({length:maxYear-1899},(_,i)=>String(maxYear-i));
  let current=null,active=-1;
  const options=input=>input===year?years:input===make?makes:cars[exactChoice(makes,make.value,true)]||[];
  function close(){
    if(current){
      current.setAttribute('aria-expanded','false');
      current.removeAttribute('aria-activedescendant');
    }
    current=null;active=-1;list.hidden=true;
  }
  function position(){
    if(!current)return;
    if(keyboardOpen()){
      list.removeAttribute('style');
      return;
    }
    const r=current.getBoundingClientRect(),box=dialog.getBoundingClientRect();
    const view=window.visualViewport;
    const bottom=Math.min(box.bottom,view?view.height+view.offsetTop:innerHeight);
    const top=Math.max(box.top,view?.offsetTop||0);
    const below=bottom-r.bottom-12,above=r.top-top-12;
    const up=below<185&&above>below;
    Object.assign(list.style,{width:r.width+'px',left:r.left-box.left+'px',
      top:up?'auto':r.bottom-box.top+5+'px',bottom:up?box.bottom-r.top+5+'px':'auto',
      maxHeight:Math.max(52,Math.min(240,up?above:below))+'px'});
  }
  function open(input,all=false){
    close();
    const query=all?'':searchKey(input.value);
    const found=options(input).filter(name=>vehicleKeys(name,input===make).some(key=>key.startsWith(query)));
    if(!found.length)return;
    current=input;
    list.replaceChildren();
    for(const [i,name] of found.entries()){
      const option=document.createElement('div');
      option.id='vehicle-option-'+i;
      option.setAttribute('role','option');
      option.setAttribute('aria-selected','false');
      option.dataset.value=name;
      option.textContent=name;
      if(input===make&&!english&&makeAliases[name]){
        const alias=document.createElement('small');
        alias.textContent=makeAliases[name].split(' ')[0].replaceAll('-',' ');
        option.append(alias);
      }
      list.append(option);
    }
    input.setAttribute('aria-expanded','true');
    list.hidden=false;list.scrollTop=0;position();
  }
  function validate(input){
    const badYear=input===year&&(!/^\d{4}$/.test(input.value)||+input.value<1900||+input.value>maxYear);
    input.setCustomValidity(!input.value.trim()?t('შეავსე ველი','Enter a value'):badYear?
      t('მიუთითე წელი 1900-დან '+maxYear+'-მდე','Enter a year between 1900 and '+maxYear):'');
  }
  function confirmEntry(input,option){
    if(!vehicleInputs.includes(input))return;
    if(!option&&current===input){
      if(active>=0)option=list.children[active];
      else if(list.children.length===1)option=list.firstElementChild;
    }
    if(option){
      if(input===make&&make.value!==option.dataset.value)model.value='';
      input.value=option.dataset.value;
    }
    validate(input);
    if(!input.reportValidity())return;
    close();
    // Transfer focus inside the tap or key event so mobile browsers keep the keyboard open.
    const next=vehicleInputs[vehicleInputs.indexOf(input)+1];
    if(next)next.focus({preventScroll:keyboardOpen()});
    else input.blur();
  }
  for(const input of vehicleInputs){
    input.onfocus=()=>{
      action.innerHTML=icon(input===year?'check':'arrow',20);
      action.setAttribute('aria-label',input===year?t('წლის დადასტურება','Confirm year'):
        input===make?t('მოდელის არჩევა','Choose model'):t('წლის არჩევა','Choose year'));
      open(input,true);
    };
    input.onclick=()=>{if(current!==input)open(input,true)};
    input.oninput=()=>{
      if(input===make){model.value='';model.setCustomValidity('')}
      validate(input);open(input);refreshStudio();
    };
    input.onblur=()=>{
      if(current===input)close();
      input.value=exactChoice(options(input),input.value,input===make)||input.value.trim();
      validate(input);refreshStudio();
    };
    input.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'&&current){e.preventDefault();e.stopPropagation();close();return}
      if(e.key==='Enter'){
        e.preventDefault();
        confirmEntry(input);
        return;
      }
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      if(current!==input)open(input);
      if(!current)return;
      list.children[active]?.setAttribute('aria-selected','false');
      active=active<0?(e.key==='ArrowDown'?0:list.children.length-1):(active+(e.key==='ArrowDown'?1:-1)+list.children.length)%list.children.length;
      const item=list.children[active];
      input.setAttribute('aria-activedescendant',item.id);
      item.setAttribute('aria-selected','true');item.scrollIntoView({block:'nearest'});
    };
  }
  list.onpointerdown=e=>{if(e.target.closest('[role=option]'))e.preventDefault()};
  list.onmousedown=e=>e.preventDefault();
  list.onclick=e=>{
    const option=e.target.closest('[role=option]');
    if(option)confirmEntry(current,option);
  };
  scroller.onscroll=position;
  const observe=new ResizeObserver(position);
  dialog.addEventListener('close',()=>{close();observe.disconnect();window.visualViewport?.removeEventListener('resize',position)});
  form.prepareCar=()=>{
    observe.observe(dialog);
    observe.observe(scroller);
    window.visualViewport?.addEventListener('resize',position);
    for(const input of vehicleInputs)validate(input);
  };
  form.checkCar=()=>{
    close();
    for(const input of vehicleInputs){
      input.value=exactChoice(options(input),input.value,input===make)||input.value.trim();
      validate(input);
      if(!input.reportValidity())return false;
    }
    return true;
  };
}
