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
async function load(){
  current?.abort()
  current=new AbortController()
  const previous=el('period').value
  el('view').hidden=true
  put('status','იტვირთება…')
  try{
    const r=await fetch('/api/cabinet?month='+encodeURIComponent(el('month').value),{cache:'no-store',signal:current.signal})
    if(r.status===401){el('login').hidden=false;put('status','');return}
    if(!r.ok)throw Error()
    show(await r.json())
    if(previous.startsWith(data.period)){el('period').value=previous;render()}
    el('exit').hidden=false
    put('status','განახლდა '+new Date().toLocaleTimeString('ka-GE'))
  }catch(e){if(e.name!=='AbortError')put('status','მონაცემები ვერ ჩაიტვირთა. გადაამოწმე კავშირი და ავტორიზაცია.')}
}
el('exit').onclick=async()=>{current?.abort();el('view').remove();await fetch('/api/cabinet?action=logout',{method:'POST'});location.replace('/cabinet/')}
el('month').onchange=el('refresh').onclick=load
el('period').onchange=render
window.onpageshow=e=>{if(e.persisted)location.reload()}
load()
