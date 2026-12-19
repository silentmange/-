// Store all amounts in tetri. A missing amount is different from a free option.
export const materials=['EVA','Classic','Rubber']
export const kits=['cabin','boot','both']
const extras=['emblem','company','heel']
export function emptyPrices(){
  const prices={enabled:false,vat:'confirm',products:{}}
  for(const material of materials){
    prices.products[material]={
      visible:material!=='Rubber',
      tiers:[{min:1,cabin:null,boot:null,both:null}],
      sample:{cabin:null,boot:null,both:null}
    }
  }
  Object.assign(prices.products.EVA,{emblem:null,company:null,heel:null})
  return prices
}
function requireValue(ok){
  if(!ok)throw new TypeError('Invalid corporate pricing data')
}
function amount(value,allowZero=false){
  requireValue(value===null||Number.isSafeInteger(value)&&value>=(allowZero?0:1)&&value<=99999999)
  return value
}
function kitPrices(row){
  return Object.fromEntries(kits.map(key=>[key,amount(row[key])]))
}
export function validatePrices(input){
  requireValue(typeof input.enabled==='boolean'&&['included','excluded','confirm'].includes(input.vat))
  const result={enabled:input.enabled,vat:input.vat,products:{}}
  for(const material of materials){
    const product=input.products[material]
    requireValue(typeof product.visible==='boolean'&&Array.isArray(product.tiers)&&product.tiers.length>=1&&product.tiers.length<=50)
    const tiers=product.tiers.map(row=>{
      requireValue(Number.isInteger(row.min)&&row.min>0&&row.min<=99999)
      return {min:row.min,...kitPrices(row)}
    }).sort((a,b)=>a.min-b.min)
    requireValue(tiers[0].min===1&&tiers.every((v,i)=>!i||tiers[i-1].min!==v.min))
    const next=result.products[material]={visible:product.visible,tiers,sample:kitPrices(product.sample)}
    if(material==='EVA')for(const key of extras)next[key]=amount(product[key],true)
  }
  return result
}
export function validateRequest(input){
  requireValue(typeof input.name==='string'&&input.name.trim().length>=1&&input.name.length<=100)
  requireValue(typeof input.phone==='string'&&/^[+()0-9 .-]{7,32}$/.test(input.phone)&&/^[0-9]{7,15}$/.test(input.phone.replace(/\D/g,'')))
  requireValue(typeof input.sample==='boolean'&&Array.isArray(input.rows)&&input.rows.length>=1&&input.rows.length<=(input.sample?1:50))
  const rows=input.rows.map(({model,year,material,kit,logo,heel,qty})=>{
    requireValue(typeof model==='string'&&model.length<=75&&typeof year==='string'&&(!year||/^\d{4}$/.test(year)&&+year>=1900&&+year<=new Date().getFullYear()+1))
    requireValue(materials.includes(material)&&kits.includes(kit)&&['none','emblem','company'].includes(logo))
    requireValue(typeof heel==='boolean'&&(!heel||kit!=='boot')&&(material==='EVA'||!heel&&logo==='none'))
    requireValue(Number.isInteger(qty)&&qty>0&&qty<=(input.sample?1:99999))
    return {model:model.trim().replace(/\s+/g,' ').toLowerCase(),year,material,kit,logo,heel,qty}
  })
  // Only order attributes are needed after validation. Do not store contact details.
  return {sample:input.sample,rows}
}
export function estimate(prices,request){
  if(!prices.enabled)return null
  const {sample,rows}=request
  const counts=new Map()
  const keys=rows.map(({model,year,material,kit,logo,heel,qty},i)=>{
    // Unspecified models may represent unrelated vehicles, so keep them separate.
    const key=JSON.stringify([model||i,year,material,kit,logo,heel])
    counts.set(key,(counts.get(key)||0)+qty)
    return key
  })
  let total=0
  const lines=[]
  for(const [i,row] of rows.entries()){
    const product=prices.products[row.material]
    if(!product.visible)return null
    const tier=sample?product.sample:product.tiers.filter(t=>t.min<=counts.get(keys[i])).at(-1)
    let unit=tier[row.kit]
    if(unit===null)return null
    for(const option of [row.logo!=='none'&&row.logo,row.heel&&'heel']){
      if(!option)continue
      if(product[option]===null)return null
      unit+=product[option]
    }
    const subtotal=unit*row.qty
    lines.push({unit,subtotal})
    total+=subtotal
  }
  return {lines,total,vat:prices.vat}
}
