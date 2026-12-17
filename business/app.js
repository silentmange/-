const form=document.querySelector('form')
const review=document.querySelector('#review')
let en=new URLSearchParams(location.search).get('lang')==='en'
function translate(){
  document.documentElement.lang=en?'en':'ka'
  document.title=en?'MOARGE | Business catalogue':'MOARGE | კორპორატიული კატალოგი'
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
