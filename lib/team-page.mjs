import {workspacePanel} from './panel.mjs'
export const teamPage=res=>workspacePanel(res,'გუნდის სივრცე',teamClient,`
main{max-width:850px}
@media(max-width:390px){nav{display:grid;grid-template-columns:1fr 1fr}nav button{font-size:13px;white-space:normal;overflow-wrap:normal}nav button:first-child{grid-column:1/-1}header .btn{white-space:nowrap}#chat{height:calc(100dvh - 304px - env(safe-area-inset-bottom))!important}}
@media(max-width:340px){header img{width:30px}h1{font-size:16px}header .btn{font-size:12px;padding:8px}}.cols{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}.cols aside{order:2;position:sticky;top:14px}
.fixed{border-color:#adc6ff;background:linear-gradient(145deg,#eef4ff,white 75%)}.selected{color:#0640c7}
#chat{height:calc(100dvh - 282px - env(safe-area-inset-bottom));min-height:176px;overflow:auto;overscroll-behavior:contain;padding:0 3px 12px}.bubble{width:fit-content;max-width:83%;padding:10px 15px;margin-top:11px;border:1px solid var(--line);border-radius:17px 17px 17px 4px;background:white}.bubble.mine{margin-left:auto;background:#164fdc;color:white;border-radius:17px 17px 4px 17px}.mine small{color:#e2ebff}.bubble small{font-size:12px}.composer{display:flex;gap:8px;align-items:end;background:white;padding:8px;border-radius:16px;border:1px solid var(--line)}.composer textarea{border:0;max-height:110px;padding:8px}.composer button{min-width:46px}summary{cursor:pointer;font-weight:650;color:#164fcf;min-height:30px}details[open] summary{margin-bottom:10px}.card select{font-size:16px}.avatar{width:34px;height:34px;border-radius:50%;background:#e5edff;color:#2351d8;display:grid;place-items:center;font-weight:bold;flex:none}.newtask{font-size:13px}#retry{margin:10px auto}.due{font-variant-numeric:tabular-nums}
@media(max-width:710px){.cols{display:flex;flex-direction:column;gap:12px;align-items:stretch}.cols aside{order:0;position:static}#chat{height:calc(100dvh - 256px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}}
`)
function teamClient({$,app,esc,toast,when,request}){
 const labels={news:'განცხადებები',chat:'საერთო ჩათი',task:'ჩემი დავალებები'}
 const states={open:'ახალი',doing:'მიმდინარე',done:'დასრულებული'}
 let kind='news',all=false,data,items=[],loading=false,writing=false,sequence=0
 const name=id=>esc(data.directory.find(x=>x.id===id)?.name||'ყოფილი თანამშრომელი')
 const people=id=>data.directory.map(p=>`<option value="${p.id}" ${p.id===id?'selected':''}>${esc(p.name)}</option>`).join('')
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tbilisi'}).format(new Date())
 const form=()=>`<form class="stack" id="create">
 <label>${kind==='news'?'განცხადების ტექსტი':'დავალება'}<textarea name="body" rows="3" required maxlength="4000" placeholder="${kind==='news'?'რას უზიარებ გუნდს?':'რა არის გასაკეთებელი?'}"></textarea></label>
 ${kind==='task'?`<label>პასუხისმგებელი<select name="assignee" ${data.manage?'':'disabled'}>${people(data.me)}</select></label><label>ვადა · არასავალდებულო<input type="date" name="due"></label>`:''}
 <button class="primary">${kind==='news'?'გამოქვეყნება':'დამატება'}</button></form>`
 function layout(){
  const alone=data.only
  $('#back').hidden=alone
  $('#logout').hidden=!alone
  app.innerHTML=`<nav aria-label="გუნდის სივრცე">${Object.entries(labels).map(([k,v])=>`<button data-tab="${k}" aria-pressed="${k===kind}" class="${k===kind?'active':''}">${v}</button>`).join('')}</nav>
  <div class="between wrap" style="margin-bottom:12px"><small>${kind==='chat'?'ყველასთვის ხილული · ':''}${data.directory.length} წევრი · ${name(data.me)}</small>
  ${data.manage&&kind==='task'?`<button class="soft" data-toggle>${all?'მხოლოდ ჩემი':'ყველა დავალება'}</button>`:'<button data-refresh class="soft">განახლება</button>'}</div>
  ${kind==='chat'?`<div id="chat" role="log" aria-label="საერთო ჩათი"><section id="list"></section></div><form class="composer" id="create"><textarea name="body" aria-label="შეტყობინება" placeholder="მიწერე გუნდს…" maxlength="1800" rows="1" required></textarea><button class="primary" aria-label="გაგზავნა"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12 21 4l-6 17-4-7-7-2Zm7 2 10-10"/></svg></button></form>`:`<div class="${kind==='task'||data.manage?'cols':''}">
  ${kind==='task'||data.manage?`<aside><details class="card" ${innerWidth>710?'open':''}><summary>＋ ${kind==='task'?'ახალი დავალება':'ახალი განცხადება'}</summary>${form()}</details></aside>`:''}
  <section class="stack" id="list"></section></div>`}`
 }
 function item(x){
  if(kind==='chat')return `<article class="bubble ${x.author===data.me?'mine':''}"><small>${name(x.author)} · ${when(x.created)}</small><p>${esc(x.body)}</p></article>`
  if(kind==='news'){
   const seen=x.reads.find(r=>r.person===data.me)
   return `<article class="card stack ${x.pinned?'fixed':''}" data-id="${x.id}">
   <div class="between wrap"><div class="row"><span class="avatar">${name(x.author)[0].toUpperCase()}</span><div><b>${name(x.author)}</b><br><small>${when(x.created)}</small></div></div>${x.pinned?'<span class="pill">დამაგრებული</span>':''}</div>
   <p>${esc(x.body)}</p><div class="between wrap">${seen?'<small class="ok">✓ გავეცანი · '+when(seen.seen)+'</small>':'<button class="primary" data-act="read">გავეცანი</button>'}
   ${data.manage?`<button data-act="pin">${x.pinned?'მოხსნა':'დამაგრება'}</button>`:''}</div>
   ${data.manage?`<details><summary>გაეცნო · ${x.reads.length}</summary>${x.reads.map(r=>'<small>'+name(r.person)+' · '+when(r.seen)+'</small>').join('<br>')}</details>`:''}</article>`
  }
  return `<article class="card stack" data-id="${x.id}"><div class="between wrap"><span class="pill">${states[x.state]}</span><small class="due ${x.due&&x.due<today()&&x.state!=='done'?'danger':''}">${x.due?'ვადა · '+x.due.split('-').reverse().join('.'):'ვადის გარეშე'}</small></div>
  <p>${esc(x.body)}</p><small>დაამატა ${name(x.author)} · ${when(x.created)}</small>
  ${data.manage?`<label>პასუხისმგებელი<select data-change="assign">${data.directory.some(p=>p.id===x.assignee)?'':'<option disabled selected>წვდომა გაუქმებულია</option>'}${people(x.assignee)}</select></label>`:'<small>პასუხისმგებელი · '+name(x.assignee)+'</small>'}
  <label>სტატუსი<select data-change="status">${Object.entries(states).map(([k,v])=>`<option value="${k}" ${k===x.state?'selected':''}>${v}</option>`).join('')}</select></label></article>`
 }
 async function get(reset=false,older=false,background=false){
  if(loading||background&&(writing||document.hidden||kind!=='chat'))return
  const seq=++sequence
  loading=true
  try{
   const result=await request('studio/space?kind='+kind+(all?'&all=1':'')+(older?'&before='+data.items.at(-1).seq:''))
   if(seq!==sequence)return
   if(background&&result.items[0]?.id===items[0]?.id)return
   const wasBottom=!$('#chat')||$('#chat').scrollHeight-$('#chat').clientHeight-$('#chat').scrollTop<75
   const merge=older||background
   const rows=merge?[...items,...result.items]:[...result.pins,...result.items]
   items=[...new Map(rows.map(x=>[x.id,x])).values()].sort((a,b)=>b.pinned-a.pinned||b.seq-a.seq)
   if(!background)data=result
   if(reset||!$('#list'))layout()
   const chat=$('#chat'),height=chat?.scrollHeight
   const order=kind==='chat'?[...items].reverse():items
   const more=data.more?'<button data-older>წინა ჩანაწერები</button>':''
   $('#list').innerHTML=(chat?more:'')+(order.length?order.map(item).join(''):`<div class="card empty"><b>${({chat:'დაიწყე საუბარი',task:'დავალებები ჯერ არ გაქვს',news:'განცხადებები ჯერ არ არის'})[kind]}</b><small>${({chat:'შეტყობინებას გუნდის ყველა წევრი ნახავს.',news:'აქ გუნდის სიახლეები გამოჩნდება.',task:'აქ გამოჩნდება დავალებები და მათი შესრულების ვადები.'})[kind]}</small></div>`)+(chat?'':more)
   if(chat){if(older)chat.scrollTop+=chat.scrollHeight-height;else if(wasBottom||!background)chat.scrollTop=chat.scrollHeight}
  }catch(e){if(!background){toast(e.message);if(!$('#list')&&!app.querySelector('a'))app.innerHTML='<button id="retry" data-refresh>ხელახლა ცდა</button>'}}
  finally{loading=false}
 }
 async function send(body,form){
  if(writing||loading)return
  writing=true
  const el=form?.querySelector('textarea')
  if(el)el.readOnly=true
  try{
   await request('studio/space',body)
   if(form){form.reset();delete form.dataset.id;if(innerWidth<=710&&form.closest('details'))form.closest('details').open=false}
   if(kind==='task'&&body.assignee&&body.assignee!==data.me&&data.manage){all=true;await get(true)}else await get()
  }catch(e){toast(e.message);if(!form)await get()}
  finally{writing=false;if(el)el.readOnly=false}
 }
 app.onsubmit=e=>{
  e.preventDefault()
  const f=e.target,body=f.elements.body.value.trim()
  if(!body||loading||writing)return
  const id=f.dataset.id||=crypto.randomUUID()
  send({action:kind,id,body,...(kind==='task'?{assignee:f.elements.assignee.value,due:f.elements.due.value}:{})},f)
 }
 app.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||writing||loading)return
  const d=b.dataset
  if(d.tab||'toggle' in d){
   if($('#create textarea')?.value&&!confirm('დაუმთავრებელი ტექსტი წაიშლება. გავაგრძელოთ?'))return
   if(d.tab){kind=d.tab;all=false}else all=!all
   return get(true)
  }
  if('refresh' in d)return get()
  if('older' in d)return get(false,true)
  if(d.act){
   const x=items.find(x=>x.id===b.closest('article').dataset.id)
   send({action:d.act,id:x.id,rev:x.rev,pinned:!x.pinned})
  }
 }
 app.onchange=e=>{
  const el=e.target,action=el.dataset.change
  if(!action)return
  const x=items.find(x=>x.id===el.closest('article').dataset.id)
  if(loading||writing){el.value=action==='status'?x.state:x.assignee;return}
  send({action,id:x.id,rev:x.rev,[action==='status'?'state':'assignee']:el.value})
 }
 get(true)
 setInterval(()=>get(false,false,true),6500)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!writing)get(false,false,kind==='chat')})
}
