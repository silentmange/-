const form=document.querySelector('form')
const review=document.querySelector('#review')
let en=new URLSearchParams(location.search).get('lang')==='en'
const businessTitleKa=document.title
function translate(){
  document.documentElement.lang=en?'en':'ka'
  document.title=en?'Car mats for dealerships and fleets | MOARGE':businessTitleKa
  document.querySelector('#lang').textContent=en?'GE':'EN'
  document.querySelector('#home').href=en?'/?lang=en':'/'
  document.querySelector('#back').href=document.querySelector('#home').href
  for(const option of form.querySelectorAll('[data-ka]'))option.textContent=option.dataset[en?'en':'ka']
  review.hidden=true
}
translate()
document.querySelector('#lang').onclick=()=>{en=!en;translate()}
for(const link of document.querySelectorAll('[data-product]'))link.onclick=()=>{
  form.elements.material.value=link.dataset.product
  review.hidden=true
}
form.oninput=()=>{review.hidden=true}
form.onsubmit=e=>{
  e.preventDefault()
  const lines=[en?'Hello, please provide a sample or a business quote.':'გამარჯობა, მსურს ნიმუში ან კორპორატიული შეთავაზება.']
  for(const field of form.querySelectorAll('input,textarea,select')){
    const value=field.value.trim()
    if((field.required&&!value)||(field.name==='phone'&&!/^[+()0-9 .-]+$/.test(value))||(field.name==='phone'&&value.replace(/\D/g,'').length<7)){
      field.setCustomValidity(en?'Please check this field':'გადაამოწმეთ ეს ველი')
      field.oninput=()=>field.setCustomValidity('')
      field.reportValidity()
      return
    }
    if(value)lines.push(field.parentNode.querySelector('[lang='+(en?'en':'ka')+']').textContent.split(' (')[0]+': '+value)
  }
  const message=lines.join('\n')
  review.querySelector('pre').textContent=message
  review.querySelector('a').href='https://wa.me/995599979565?text='+encodeURIComponent(message)
  review.hidden=false
  review.scrollIntoView({block:'nearest'})
}

function setupGallery(product,photos){
  const modal=product.querySelector('dialog')
  const thumbs=product.querySelector('.thumbs')
  const viewers=product.querySelectorAll('.viewer')
  let current=0
  function displayPhoto(index){
    current=(index+photos.length)%photos.length
    const [src,ka,english]=photos[current]
    for(const viewer of viewers){
      const image=viewer.querySelector('img')
      if (!viewer.closest('dialog') || modal.open) image.src=src
      image.alt=en?english:ka
      viewer.querySelector('output').textContent=(current+1)+' / '+photos.length
    }
    Array.from(thumbs.children).forEach((button,i)=>{
      button.setAttribute('aria-pressed',i===current)
      button.firstChild.alt=photos[i][en?2:1]
    })
  }
  photos.forEach(([src],i)=>{
    const button=document.createElement('button')
    const image=new Image()
    image.loading='lazy'
    image.src=src.endsWith('.webp')?src.replace(/\.webp$/,'-thumb.webp'):src
    button.append(image)
    button.onclick=()=>displayPhoto(i)
    thumbs.append(button)
  })
  for(const viewer of viewers){
    viewer.querySelector('.prev').onclick=()=>displayPhoto(current-1)
    viewer.querySelector('.next').onclick=()=>displayPhoto(current+1)
    let x,y
    viewer.addEventListener('touchstart',e=>{
      x=e.touches[0].clientX
      y=e.touches[0].clientY
    },{passive:true})
    viewer.addEventListener('touchend',e=>{
      const dx=e.changedTouches[0].clientX-x
      if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y)){
        if(e.cancelable)e.preventDefault()
        displayPhoto(current+(dx<0?1:-1))
      }
    },{passive:false})
  }
  product.querySelector('.zoom').onclick=()=>{modal.showModal();displayPhoto(current)}
  modal.querySelector('.close').onclick=()=>modal.close()
  modal.onclick=e=>{if(e.target===modal)modal.close()}
  product.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      displayPhoto(current+(e.key==='ArrowRight'?1:-1))
    }
  }
  document.querySelector('#lang').addEventListener('click',()=>displayPhoto(current))
  displayPhoto(0)
}
setupGallery(document.querySelector('#eva'),[
  ['/business/eva.jpg','წითელი EVA','Red EVA'],
  ['/business/light.jpg','ღია EVA','Light EVA'],
  ['/works/7.jpg','BMW F30','BMW F30'],
  ['/works/25.jpg','BMW X5','BMW X5'],
  ['/works/6.jpg','Lexus CT 200','Lexus CT 200'],
  ['/works/15.jpg','Volkswagen Passat','Volkswagen Passat']
]
)
setupGallery(document.querySelector('#classic'),[
  ['/business/classic-finish.webp','Classic: ქსოვილი, შიპებიანი ძირი და სამაგრი','Classic: textile, studded backing and fastener'],
  ['/business/classic-surface.webp','Classic: ტექსტილის ზედაპირი, კანტი და BYD ლოგო','Classic: textile surface, edging and BYD badge'],
  ['/business/classic-layers.webp','Classic: მასალის ფენები ახლოდან','Classic: close-up of the material layers'],
  ['/business/classic-fastener.webp','Classic: შიპებიანი ძირი და სამაგრი ახლოდან','Classic: close-up of the studded backing and fastener']
])
setupGallery(document.querySelector('#rubber'),[
  ['/business/rubber-backing.webp','Rubber: ფიჭისებრი ზედაპირი და შიპებიანი ძირი','Rubber: honeycomb surface and studded backing'],
  ['/business/rubber-surface.webp','Rubber: ფიჭისებრი რელიეფი ახლოდან','Rubber: close-up of the honeycomb texture'],
  ['/business/rubber-edge.webp','Rubber: ფიჭისებრი რელიეფი და მასალის კიდე','Rubber: honeycomb texture and material edge']
])
