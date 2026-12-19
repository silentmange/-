const el=id=>document.getElementById(id)
const put=(id,text)=>el(id).textContent=text
const money=n=>n.toLocaleString('ka-GE',{maximumFractionDigits:2})+' ₾'
const labels={cogs:'თვითღირებულება',salary:'ხელფასი',taxes:'გადასახადები',rent:'იჯარა',marketing:'მარკეტინგი',communication:'კომუნიკაცია',fuel:'საწვავი','small capex':'მცირე ინვესტიცია',other:'სხვა',sale:'გაყიდვები'}
let data
function line(id,name,value,share){
  const row=document.createElement('div')
  row.className='line'
  for(const text of [name,value]){
    const span=document.createElement('span')
    span.textContent=text
    row.append(span)
  }
  if(share){const bar=document.createElement('meter');bar.value=share;bar.setAttribute('aria-label',name);row.append(bar)}
  el(id).append(row)
}
function render(){
  const date=el('period').value
  const days=Object.keys(data.days).sort().reverse().filter(d=>!date||d===date)
  const sum=k=>days.reduce((s,d)=>s+data.days[d][k],0)
  put('count',sum('GB')+sum('G2'))
  put('branches','GB '+sum('GB')+'   ·   G2 '+sum('G2'))
  for(const key of ['income','expense','orders'])put(key,money(sum(key)))
  put('net',money(sum('income')-sum('expense')))
  put('balance',money(data.balance))
  put('days','');put('costs','')
  for(const d of days){
    const row=data.days[d]
    if(row.GB+row.G2)line('days',d.slice(5).split('-').reverse().join('.'),(row.GB+row.G2)+' · '+money(row.orders))
  }
  if(!sum('orders'))put('days','შეკვეთა არ არის')
  const costs=Object.entries(data.costs).map(([k,v])=>[k,days.reduce((s,d)=>s+(v[d]||0),0)])
  for(const [k,n] of costs.sort((a,b)=>b[1]-a[1]))if(n)line('costs',Object.hasOwn(labels,k)?labels[k]:k,money(n),n/sum('expense'))
  if(!sum('expense'))put('costs','გასვლა არ არის')
  put('notice',data.missing?'ამ თვეში გადასამოწმებელია '+data.missing+' ჩანაწერი — ჯამი ცარიელია ან თანხებს არ ემთხვევა.':'')
}
function show(result){
  data=result
  el('month').value=data.period
  el('period').length=1
  for(let i=new Date(Date.UTC(2026,+data.period.slice(-2),0)).getUTCDate();i>0;i--){
    const day=String(i).padStart(2,'0')
    el('period').add(new Option(day+'.'+data.period.slice(-2),data.period+'-'+day))
  }
  el('view').hidden=false
  render()
}
let current
const tabs=document.querySelector('.cabinet-tabs')
const editor=el('price-editor')
function showTabs(pricing){
  tabs.hidden=false
  el('login').hidden=true
  el('exit').hidden=false
  el('prices-tab').setAttribute('aria-current',pricing?'page':'false')
  el('overview-tab').setAttribute('aria-current',!pricing?'page':'false')
}
function signIn(){
  tabs.hidden=editor.hidden=el('exit').hidden=true
  editor.replaceChildren()
  el('login').hidden=false
  put('status','')
}
async function load(){
  current?.abort()
  current=new AbortController()
  const previous=el('period').value
  el('view').hidden=true
  editor.hidden=true
  editor.replaceChildren()
  put('status','იტვირთება…')
  const pricing=location.hash==='#prices'
  try{
    const path=pricing?'/api/cabinet?action=prices':'/api/cabinet?month='+encodeURIComponent(el('month').value)
    const signal=current.signal
    const r=await fetch(path,{cache:'no-store',signal})
    if(r.status===401){signIn();return}
    if(!r.ok)throw Error()
    const result=await r.json()
    if(signal.aborted)return
    showTabs(pricing)
    if(pricing){
      put('status','')
      editor.hidden=false
      priceEditor(editor,result,async prices=>{
        const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(prices),signal})
        if(response.status===401){signIn();throw Error()}
        if(!response.ok)throw Error()
        return response.json()
      })
      if(result.storageReady===false){
        put('status','ფასების საცავი ჯერ არ არის დაკავშირებული. საიტზე მოქმედებს ინდივიდუალური შეთავაზება.')
        editor.querySelector('fieldset').disabled=true
        editor.querySelector('.save-rates button').disabled=true
        editor.querySelector('output').textContent='შენახვა შესაძლებელი იქნება საცავის დაკავშირების შემდეგ.'
      }
      return
    }
    show(result)
    if(previous.startsWith(data.period)){el('period').value=previous;render()}
    el('exit').hidden=false
    put('status','განახლდა '+new Date().toLocaleTimeString('ka-GE'))
  }catch(e){if(e.name!=='AbortError')put('status',pricing?'ფასები ვერ ჩაიტვირთა. გადაამოწმეთ ფასების საცავთან კავშირი.':'მონაცემები ვერ ჩაიტვირთა. გადაამოწმე კავშირი და ავტორიზაცია.')}
}
el('exit').onclick=async()=>{current?.abort();el('view').remove();editor.remove();await fetch('/api/cabinet?action=logout',{method:'POST'});location.replace('/cabinet/')}
window.addEventListener('hashchange',load)
el('month').onchange=el('refresh').onclick=load
el('period').onchange=render
window.onpageshow=e=>{if(e.persisted)location.reload()}
load()
