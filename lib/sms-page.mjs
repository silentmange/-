export function estimate(text,count){
 const latin=/^[a-zA-Z0-9 .,!?\r\n:()/'"+-]*$/.test(text)
 const segments=!text?0:text.length<=(latin?160:70)?1:Math.ceil(text.length/(latin?153:67))
 const n=count*segments
 const rate=n<=5000?.0115:n<=10000?.0092:n<=30000?.0074:.0057
 return [segments,(n*rate).toFixed(2)]
}
function start(){
 const el=id=>document.getElementById(id),val=id=>el(id).value.trim()
 let db,selected=new Set(),busy=false
 const visible=()=>Object.keys(db.people).filter(p=>{
  const c=db.people[p]
  return [p,c.city,c.car].join(' ').toLowerCase().includes(val('q').toLowerCase())&&(!val('date')||c.date===val('date'))
 })
 function cost(){
  const [parts,total]=estimate(val('body'),selected.size)
  el('cost').textContent=selected.size+' მიმღები · '+parts+' სეგმენტი თითოეულზე · ≈ '+total+' ₾'
 }
 function button(label,fn){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b
 }
 function row(id,text,...children){
  const r=document.createElement('article');r.textContent=text;r.append(...children);el(id).append(r)
 }
 function render(){
  for(const id of ['people','drafts','audit'])el(id).replaceChildren()
  for(const p of visible()){
   const c=db.people[p],yes=c.status==='yes'
   const box=document.createElement('input');box.type='checkbox';box.disabled=!yes;box.checked=selected.has(p)
   box.onchange=()=>{box.checked?selected.add(p):selected.delete(p);cost()}
   row('people',[p,c.city,c.car,c.date,c.review?"გადასამოწმებელი":"",yes?'თანხმობა':c.status==='off'?'უარი':'დაუდასტურებელი'].filter(Boolean).join(' · '),box,
    button(yes?'უარის აღრიცხვა':'თანხმობის აღრიცხვა',()=>{
     const proof=yes?'':prompt('მიუთითე თანხმობის თარიღი და წყარო')
     if(yes||proof)save({action:'consent',phone:p,status:yes?'off':'yes',proof})
    }))
  }
  for(const d of db.drafts)row('drafts',(d.when?d.when.replace('T',' ')+' · ':'')+'მონახაზი · '+d.ids.length+' მიმღები\n'+d.body,button('გახსნა',()=>{
   selected=new Set(d.ids.filter(p=>db.people[p]?.status==='yes'))
   el('body').value=d.body;el('when').value=d.when;render();el('body').focus()
  }))
  for(const a of db.audit.slice(0,100))row('audit',new Date(a.at).toLocaleString('ka-GE',{timeZone:'Asia/Tbilisi'})+' · '+a.user+' · '+({draft:'მონახაზი',import:'იმპორტი',consent:a.status==='off'?'უარი':'თანხმობა'})[a.action]+' · '+(a.phone||a.count)+' '+(a.proof||''))
  el('summary').textContent=Object.keys(db.people).length+' ნომერი · '+Object.values(db.people).filter(c=>c.review).length+' გადასამოწმებელი · '+Object.values(db.people).filter(c=>c.status==='yes').length+' თანხმობა'
  cost()
 }
 async function save(x){
  if(busy||x&&!db)return
  busy=true
  try{
   const r=await fetch('/admin/sms/data',x?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...x,rev:db.rev})}:{})
   if(!r.ok)throw Error(r.status)
   db=await r.json()
   selected=new Set([...selected].filter(p=>db.people[p]?.status==='yes'))
   if(x?.action==='import')el('rows').value=''
   render();el('notice').textContent=x?'შენახულია':''
  }catch(e){alert(e.message==='400'?'შეამოწმე ველები, ნომრები და დაგეგმვის დრო.':'მონაცემები ვერ განახლდა. გადაამოწმე წვდომა და განაახლე გვერდი.')}
  finally{busy=false}
 }
 el('import').onclick=()=>save({action:'import',rows:val('rows')})
 el('q').oninput=el('date').onchange=()=>{selected.clear();render()}
 el('all').onclick=()=>{selected=new Set(visible().filter(p=>db.people[p].status==='yes'));render()}
 el('clear').onclick=()=>{selected.clear();render()}
 el('body').oninput=cost
 el('template').onchange=()=>{el('body').value=val('template');cost()}
 el('save').onclick=()=>save({action:'draft',ids:[...selected],body:val('body'),when:val('when')})
 save()
}
export const page=()=>`<!doctype html><html lang="ka"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SMS მარკეტინგი · Moarge Workflow</title>
<style>*{box-sizing:border-box}body{margin:24px auto;padding:0 14px;max-width:1050px;color:#132441;background:#f3f6fc;font:15px/1.55 system-ui}main{display:grid;gap:16px;align-items:start}section,details{background:white;border:1px solid #dbe3f2;border-radius:20px;padding:18px;min-width:0}h1{font-size:25px}h2{margin:0;font-size:19px}a,summary,b{color:#2053d4;cursor:pointer}input,select,textarea,button{border:1px solid #d5deed;background:white;color:inherit;padding:11px;border-radius:12px;font:inherit;margin:5px 2px;max-width:100%}input:not([type=checkbox]),textarea,select{width:100%;font-size:16px}button{cursor:pointer;color:#194aca}button.primary{background:#2157e8;color:white}input[type=checkbox]{width:22px;height:22px;vertical-align:middle}article{padding:12px 0;border-bottom:1px solid #eee;white-space:pre-wrap;overflow-wrap:anywhere}#people,#audit,#drafts{max-height:360px;overflow:auto}small{display:block;color:#526482}aside{background:#fff1d5;padding:12px;border-radius:12px;margin-bottom:16px}#notice{position:sticky;top:0;background:#e0f5eb;color:#106549;text-align:center}@media(min-width:800px){main{grid-template-columns:1fr 1fr}}</style>
<a href="/admin">← Moarge Workflow</a><h1>SMS მარკეტინგი</h1><aside>TNET ჯერ არ არის დაკავშირებული. დაგეგმილი ტექსტიც მონახაზად რჩება და ავტომატურად არ გაიგზავნება.</aside><div id="notice" role="status"></div>
<main><section><h2>მიმღებები</h2><b id="summary"></b><details><summary>ნომრების დამატება</summary>ჩასვი თითო ჩანაწერი ახალ ხაზზე, სათაურის გარეშე. მხოლოდ ნომერია აუცილებელი.<textarea id="rows" placeholder="ნომერი,ქალაქი,მანქანა,YYYY-MM-DD"></textarea><button id="import">დამატება</button></details>
<input id="q" placeholder="ნომერი, ქალაქი ან მანქანა"><label>შეძენის თარიღი<input id="date" type="date"></label><button id="all">ყველა თანხმობის მქონე</button><button id="clear">მონიშვნის მოხსნა</button><div id="people"></div></section>
<section><h2>ახალი კამპანია</h2><select id="template"><option value="">აირჩიე შაბლონი</option><option>MOARGE · გაეცანი სეზონურ შეთავაზებებს moarge.ge</option><option>MOARGE · აღმოაჩინე EVA ხალიჩების ახალი ფერები moarge.ge</option></select><textarea rows="5" maxlength="800" id="body" placeholder="შეტყობინების ტექსტი"></textarea><b id="cost"></b><small>შეფასება მიმდინარე კამპანიისთვის. SMS OFF ტექსტი ჯერ არ შედის.</small><label>სასურველი დრო · თბილისი<input id="when" type="datetime-local"></label><button class="primary" id="save">მონახაზის შენახვა</button></section>
<details><summary>კამპანიები</summary><div id="drafts"></div></details><details><summary>ბოლო მოქმედებები</summary><div id="audit"></div></details></main><script>${estimate.toString()};(${start.toString()})()</script></html>`
