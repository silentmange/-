'use strict'
function priceEditor(root,prices,save){
  const materials=['EVA','Classic','Rubber']
  const coverage={cabin:'სალონი',boot:'საბარგული',both:'სრული კომპლექტი'}
  const extras={emblem:'ავტომარკის ემბლემა',company:'კომპანიის ლოგო',heel:'მძღოლის საქუსლე'}
  const field=(label,key,value,qty=false,extra=false)=>`<label>${label}
    <input name="${key}" type="number" inputmode="${qty?'numeric':'decimal'}" step="${qty?1:0.01}"
      min="${qty?1:extra?0:0.01}" max="${qty?99999:999999.99}" ${qty?'required':''}
      value="${value===null?'':qty?value:value/100}" placeholder="${qty?'ცალი':'—'}">
    </label>`
  const tier=(item,sample=false)=>`<div class="rate-row ${sample?'sample-rate':'tier'}">
    ${sample?'<span>ნიმუში</span>':field('რაოდენობა ≥','min',item.min,true)}
    ${Object.entries(coverage).map(([key,label])=>field(label,key,item[key])).join('')}
    ${!sample&&item.min!==1?'<button type="button" class="drop-rate" aria-label="საფეხურის წაშლა">×</button>':''}
    </div>`
  function product(name){
    const item=prices.products[name]
    return `<section data-material="${name}">
      <div class="rate-heading"><h3>${name}</h3>
        <label class="visibility"><input name="visible" type="checkbox" ${item.visible?'checked':''}>ფასის ჩვენება</label></div>
      <div class="tiers">${item.tiers.map(row=>tier(row)).join('')}</div>
      <button type="button" class="new-rate">+ რაოდენობრივი საფეხური</button>
      ${tier(item.sample,true)}
      ${name==='EVA'?`<h4>დანამატი ერთ კომპლექტზე · ₾</h4>
      <div class="supplements">${Object.entries(extras).map(([key,label])=>field(label,key,item[key],false,true)).join('')}</div>`:''}
    </section>`
  }
  root.innerHTML=`<form>
    <fieldset>
    <div class="rate-heading"><h2>კორპორატიული ფასები</h2>
    <label class="visibility master"><input type="checkbox" name="enabled" ${prices.enabled?'checked':''}>საიტზე ჩვენება</label></div>
    <p>მიუთითეთ ერთი კომპლექტის ფასი ლარში. თითოეული საფეხური მოქმედებს მითითებული რაოდენობიდან შემდეგ საფეხურამდე. სხვადასხვა მოდელისა და კომპლექტაციის რაოდენობა ცალ-ცალკე ითვლება.</p>
    <p>ცარიელი ველი ნიშნავს ინდივიდუალურ შეთავაზებას. უფასო დანამატისთვის ჩაწერეთ 0. თუ შეკვეთაში რომელიმე ფასი აკლია, თანხა არ გამოჩნდება.</p>
    <fieldset class="tax">
      <legend>დღგ</legend>
      <div>
        <label><input type="radio" name="vat" value="confirm"><span>დაზუსტდება შეთავაზებაში</span></label>
        <label><input type="radio" name="vat" value="included"><span>შედის ფასში</span></label>
        <label><input type="radio" name="vat" value="excluded"><span>არ შედის ფასში</span></label>
      </div>
    </fieldset>
    ${materials.map(product).join('')}
    </fieldset>
    <div class="save-rates"><output role="status"></output><button type="submit">ცვლილებების შენახვა</button></div>
  </form>`
  const form=root.querySelector('form'), output=form.querySelector('output')
  form.elements.vat.value=prices.vat
  const status=()=>prices.enabled?'ფასი გამოჩნდება ფორმის შევსების შემდეგ.':'ფასები საიტზე დამალულია.'
  const changed=()=>{
    for(const field of form.querySelectorAll('[name=min]'))field.setCustomValidity('')
    output.textContent='ცვლილებები ჯერ არ შეგინახავთ.'
  }
  output.textContent=status()
  form.oninput=event=>{
    event.target.setCustomValidity('')
    changed()
  }
  for(const section of form.querySelectorAll('[data-material]')){
    const tiers=section.querySelector('.tiers')
    tiers.querySelector('[name=min]').readOnly=true
    const add=section.querySelector('.new-rate')
    add.disabled=tiers.children.length>=50
    add.onclick=()=>{
      const min=Math.max(...Array.from(tiers.querySelectorAll('input[name=min]'),input=>Number(input.value)))+1
      tiers.insertAdjacentHTML('beforeend',tier({min,cabin:null,boot:null,both:null}))
      const input=tiers.lastElementChild.querySelector('input')
      input.focus()
      input.select()
      add.disabled=tiers.children.length>=50
      changed()
    }
    tiers.onclick=event=>{
      if(event.target.matches('.drop-rate')){
        event.target.parentElement.remove()
        add.disabled=false
        changed()
      }
    }
  }
  function readAmounts(parent,labels){
    return Object.fromEntries(Object.keys(labels).map(key=>{
      const input=parent.querySelector('[name='+key+']')
      return [key,input.value===''?null:Math.round(Number(input.value)*100)]
    }))
  }
  form.onsubmit=async event=>{
    event.preventDefault()
    const next={enabled:form.elements.enabled.checked,vat:form.elements.vat.value,products:{}}
    for(const section of form.querySelectorAll('[data-material]')){
      const material=section.dataset.material
      const tiers=[]
      for(const row of section.querySelectorAll('.tier')){
        const input=row.querySelector('[name=min]')
        const min=Number(input.value)
        if(tiers.some(t=>t.min===min)){
          input.setCustomValidity('ეს რაოდენობა უკვე მითითებულია.')
          input.reportValidity()
          return
        }
        tiers.push({min,...readAmounts(row,coverage)})
      }
      const product=next.products[material]={
        visible:section.querySelector('[name=visible]').checked,
        tiers:tiers.sort((a,b)=>a.min-b.min),
        sample:readAmounts(section.querySelector('.sample-rate'),coverage)
      }
      if(material==='EVA')Object.assign(product,readAmounts(section,extras))
    }
    const submit=form.querySelector('[type=submit]'), fields=form.querySelector('fieldset')
    submit.disabled=fields.disabled=true
    output.textContent='ინახება…'
    try{
      const saved=await save(next)
      if(!root.contains(form))return
      priceEditor(root,saved,save)
      const result=root.querySelector('output')
      result.textContent='შენახულია. '+result.textContent
    }catch{
      submit.disabled=fields.disabled=false
      output.textContent='ვერ შევინახეთ. გადაამოწმეთ კავშირი და სცადეთ ხელახლა.'
    }
  }
}
