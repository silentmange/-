'use strict';
(()=>{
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
  Fit:'ფიტი', Leaf:'ლიფი', Niro:'ნირო', Coolray:'ქულრეი კულრეი', Song:'სონგი', Aqua:'აქვა აკვა',Camry:'კამრი ქამრი',Prius:'პრიუსი',Corolla:'კოროლა',Civic:'სივიკი',Accord:'აკორდი',Sonata:'სონატა',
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

const controls=document.querySelector('.catalog-controls');
const search=document.querySelector('#catalog-search');
const output=document.querySelector('#catalog-count');
const empty=document.querySelector('#catalog-empty');
const sections=Array.from(document.querySelectorAll('[data-brand-section]'));
let region='all';
const groups=Array.from(document.querySelectorAll('.brand-group'),group=>{
 const make=group.dataset.brand;
 const makeKeys=vehicleKeys(make,true);
 const rows=Array.from(group.querySelectorAll('li'),row=>{
   const name=row.querySelector('.model-name').textContent;
   const keys=[...makeKeys,...vehicleKeys(name,false),searchKey(make+' '+name)];
   const quote=document.createElement('a');
   quote.className='catalog-quote';
   quote.textContent='ფასი';
   quote.setAttribute('aria-label',make+' '+name+' · მოითხოვე ფასი');
   quote.rel='nofollow';
   quote.href='/?'+new URLSearchParams({catalog_make:make,catalog_model:name})+'#quote';
   row.append(quote);
   return {row,keys};
 });
 return {group,rows};
});
function update(){
 const words=search.value.trim().split(/\s+/).map(searchKey).filter(Boolean);
 const joined=searchKey(search.value);
 let visible=0,brands=0;
 for(const {group,rows} of groups){
   const regionMatch=region==='all'||region===group.dataset.region;
   let count=0;
   for(const {row,keys} of rows){
     const match=regionMatch&&(!words.length||keys.some(k=>k.includes(joined))||words.every(word=>keys.some(k=>k.includes(word))));
     row.hidden=!match;
     if(match)count++;
   }
   group.hidden=!count;
   if(count){brands++;visible+=count;}
   if(words.length)group.open=!!count;
   else group.open=false;
 }
 for(const sec of sections)sec.hidden=!Array.from(sec.querySelectorAll('.brand-group')).some(g=>!g.hidden);
 empty.hidden=visible>0;
 output.textContent=brands+' მარკა · '+visible.toLocaleString('ka-GE')+' მოდელის არჩევანი';
}
search.addEventListener('input',update);
for(const el of controls.querySelectorAll('[data-region-filter]'))el.addEventListener('click',()=>{
 region=el.dataset.regionFilter;
 for(const button of controls.querySelectorAll('[data-region-filter]'))button.setAttribute('aria-pressed',String(button===el));
 update();
});
controls.hidden=false;update();
window.moargeMetrics?.refreshLinks();
})();
