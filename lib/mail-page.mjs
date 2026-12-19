import {workspacePanel} from './panel.mjs'
export const mailPage=res=>workspacePanel(res,'ფოსტა',mailClient,`
.mailhead{margin-bottom:14px}.mailhead small{display:block}.mailhead .pill{margin-left:6px}
#mailgrid{display:grid;grid-template-columns:minmax(280px,35%) 1fr;gap:15px;align-items:start}
#folders button{white-space:normal;overflow-wrap:normal}
#list button{display:grid;text-align:left;justify-content:stretch;width:100%;gap:7px;padding:15px}
#list .picked{border-color:#638ef7;box-shadow:0 0 0 2px #e1eaff}
#list .summary{font-weight:400;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#list .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#1251ef;margin-right:6px}
#detail .out{background:#f3f7ff;border-color:#cbd9fc}
#detail .letter{line-height:1.75;white-space:pre-wrap}
#detail .back{display:none}#detail .choice{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#tools{margin-top:18px}summary{cursor:pointer;min-height:40px;font-weight:600;color:#2545a1}
.attachment{display:inline-flex;padding:10px;border:1px solid #c6d8f7;border-radius:11px;gap:6px;background:#f4f8ff;font-size:14px}
#picker{width:1px;height:1px;opacity:0;position:absolute;left:1px}
@media(max-width:740px){#folders{display:grid;grid-template-columns:1fr 1fr}#mailgrid{display:block}.opened #column,.opened #folders,.opened .mailhead,.opened #tools,#app:not(.opened) #detail{display:none}#detail .back{display:inline-flex}#detail .choice{grid-template-columns:1fr}.mailhead{align-items:start}.mailhead .row{flex:1 1 100%}.mailhead button{flex:1}.attachment{max-width:100%}#detail select{font-size:16px}}
`)
function mailClient({$,app,esc,when,toast,request}){
 const folders={in:'შემოსული',sent:'გაგზავნილი',draft:'მონახაზები',archive:'არქივი'}
 const statuses={new:'ახალი',waiting:'პასუხის მოლოდინში',done:'დასრულებული'}
 const api=(op,p)=>request('mail/'+op,p)
 const strip=s=>s.trim().toLocaleLowerCase()
 let box,folder='in',current='',draft=null,busy=false,q='',refreshing=false
 const byId=id=>box.threads.find(t=>t.id===id)
 const person=k=>box.names[k]||'არ არის არჩეული'
 const people=()=>Object.keys(box.names).filter(k=>!box.disabled.includes(k))
 const option=(k,v,p)=>`<option value="${esc(k)}" ${p===k?'selected':''}>${esc(v)}</option>`
 const button=(act,text,style='')=>`<button type="button" data-do="${act}" class="${style}">${text}</button>`
 const stamp=s=>esc(when(s))
 const back=()=>button('back','← წერილები','back')
 const files=(arr,editable=false)=>arr.map(f=>`<div class="row wrap"><a class="attachment" download href="/admin/mail/file?id=${f.id}">↧ ${esc(f.name)} · ${Math.ceil(f.size/1024)} კბ</a>${editable?button('remove/'+f.id,'მოხსნა'):''}</div>`).join('')
 function layout(){
  $('#back').hidden=false
  app.className=current||draft?'opened':''
  app.innerHTML=`<div class="between wrap mailhead"><div><b>${esc(box.businessEmail)}</b><span class="pill">${box.sendEnabled?'საერთო ფოსტა':'შემოწმება'}</span><small>${box.sendEnabled?'MOARGE · '+person(box.who):'გაგზავნა მხოლოდ MOARGE-ის საცდელ მისამართებზე'}</small></div><div class="row">${button('sync','განახლება')+button('new','＋ ახალი წერილი','primary')}</div></div>
  <nav id="folders">${Object.entries(folders).map(([k,v])=>button('folder/'+k,v+(k==='in'?' · '+box.count:k==='draft'?' · '+box.drafts.length:''),k===folder?'active':'')).join('')}</nav>
  <div id="mailgrid"><section id="column" class="stack"><input type="search" aria-label="ძებნა" placeholder="ძებნა მიმოწერაში" value="${esc(q)}" id="query"><div id="list" class="stack"></div>${box.more?button('older','წინა წერილები'):''}</section>
  <section id="detail" class="stack">${draft?editor():byId(current)?conversation(byId(current)):'<div class="card empty"><b>აირჩიე მიმოწერა</b><small>აქ გამოჩნდება წერილები და გუნდის პასუხები.</small></div>'}</section></div>
  <div class="stack" id="tools">
  ${box.who==='alex'&&!box.connected?button('connect','ავტომატური მიღების ჩართვა','soft'):''}
  ${box.who==='alex'&&!box.sendEnabled?button('sample','სატესტო წერილის მიღება','soft'):''}
  ${box.who==='alex'?`<details class="card"><summary>ფოსტაზე წვდომა</summary>${Object.keys(box.names).map(k=>`<div class="between" style="padding:8px 0"><b>${person(k)}</b>${k==='alex'?'<small>მმართველი</small>':button('access/'+k,box.disabled.includes(k)?'ჩართვა':'გათიშვა')}</div>`).join('')}</details>`:''}</div>`
  list()
 }
 function list(){
  const items=folder==='draft'?box.drafts:box.threads.filter(t=>folder==='archive'?t.archived:folder==='in'?!t.archived&&t.messages.some(m=>!m.by):t.messages.some(m=>m.by))
  const last=t=>t.messages?.at(-1)||t
  const matched=items.filter(t=>!q||[t.subject,...(t.messages||[t]).flatMap(m=>[m.from,m.to,m.body,...m.files.map(f=>f.name)])].join(' ').toLocaleLowerCase().includes(strip(q)))
  $('#list').innerHTML=matched.sort((a,b)=>last(b).at.localeCompare(last(a).at)).map(t=>{
   const m=last(t),unread=t.unread?.includes(box.who)
   return `<button data-do="open/${t.id}" class="${current===t.id?'picked':''}"><div class="between wrap"><small>${unread?'<span class="dot"></span>':''}${m.by?person(m.by):esc(m.from||m.to)}</small><small>${stamp(m.at)}</small></div><h3>${esc(t.subject||'უსათაურო')}</h3><div class="summary muted">${esc(m.body)}</div>
    <div class="between wrap"><span class="pill">${t.status?statuses[t.status]:t.lock?'გადასამოწმებელი':'მონახაზი'}</span><small>${t.messages?person(t.owner)+' · '+t.messages.length:''}</small></div></button>`
  }).join('')||'<div class="card empty">'+(q?'ვერაფერი მოიძებნა.':'აქ წერილები ჯერ არ არის.')+'</div>'
 }
 function conversation(t){
  const replied=t.messages.findLast(m=>m.by&&m.by!==box.who)
  const other=replied&&t.messages.at(-1).by&&t.messages.at(-1).by!==box.who
  return `<div class="between wrap">${back()}${button('unread','წაუკითხავად მონიშვნა')+button('archive',t.archived?'არქივიდან დაბრუნება':'არქივში გადატანა')}</div>
  <section class="card stack"><h2>${esc(t.subject)}</h2>
  <div class="choice"><label>პასუხისმგებელი<select id="owner">${option('','არ არის არჩეული',t.owner)+people().map(k=>option(k,person(k),t.owner)).join('')}</select></label>
  <label>სტატუსი<select id="status">${Object.entries(statuses).map(([k,v])=>option(k,v,t.status)).join('')}</select></label></div>
  ${other?`<b class="ok">უკვე უპასუხა · ${person(t.messages.at(-1).by)} · ${stamp(t.messages.at(-1).at)}</b>`:''}</section>
  ${t.messages.map(m=>`<article class="card stack ${m.by?'out':''}"><div class="between wrap"><b>${m.by?person(m.by)+' · MOARGE':esc(m.from)}</b><small>${stamp(m.at)}</small></div><small>ვის · ${esc(m.to)}</small>
   <p class="letter">${esc(m.body)}</p>${files(m.files)}
   ${m.skipped?.length?'<small class="danger">დანართი აღემატება დასაშვებ ზომას · '+esc(m.skipped.join(', '))+'</small>':''}
   ${m.automatic?'<small>ავტომატურად მიღებული</small>':''}
   ${m.by&&m.auth?'<small>'+Object.entries(m.auth).map(([k,v])=>k.toUpperCase()+' '+esc(v)).join(' · ')+(m.signed?' · ხელმოწერა დადასტურდა':'')+'</small>':''}
   ${m.by?`<small class="ok">${m.status==='received'?'საცდელ ყუთში მიღებულია · დანართები '+m.confirmedFiles.length+(m.replyLinked?' · პასუხი დაკავშირებულია':''):'პროვაიდერმა გასაგზავნად მიიღო'}</small>`:`<small>${Object.entries(m.auth||{}).map(([k,v])=>k.toUpperCase()+' '+esc(v)).join(' · ')}</small>`}
   <div class="row wrap">${button('reply','პასუხი','primary')+button('forward/'+m.id,'გადაგზავნა')}</div></article>`).join('')}`
 }
 function signText(d){return box.signature[d.lang&&d.lang!=='auto'?d.lang:/[ა-ჰᲐ-Ჿ]/.test(d.body.split('——')[0])?'ka':'en']}
 function editor(){
  const d=draft
  return `<div class="between wrap">${button('back','← შენახვა და დაბრუნება')}<span class="pill">მონახაზი</span></div>
  <section class="card stack"><h2>${d.thread?'პასუხი':d.source?'გადაგზავნა':'ახალი წერილი'}</h2>
  ${d.lock?'<small class="danger">გაგზავნის შედეგი გადასამოწმებელია. იგივე წერილის ხელახლა ცდა უსაფრთხოა.</small>':''}
  <label>მიმღები${box.sendEnabled?'<input type="email" id="to" inputmode="email" autocapitalize="none" maxlength="254" value="'+esc(d.to)+'" '+(d.lock||d.thread?'readonly':'')+'>':'<select id="to" '+(d.lock||d.thread?'disabled':'')+'>'+box.recipients.map(v=>option(v,v,d.to)).join('')+'</select>'}</label>
  <label>თემა<input id="subject" maxlength="200" value="${esc(d.subject)}" ${d.lock?'readonly':''}></label>
  <label>წერილი<textarea id="body" rows="7" maxlength="32000" ${d.lock?'readonly':''}>${esc(d.body)}</textarea></label>
  <label>ხელმოწერა<select id="language" ${d.lock?'disabled':''}>${option('auto','ავტომატურად',d.lang)+option('ka','ქართული',d.lang)+option('en','English',d.lang)}</select></label>
  <p id="sign" style="border-left:3px solid #1a57e7;padding-left:12px" class="muted">${esc(signText(d))}</p>${files(d.files,!d.lock)}
  ${d.lock?'':`<input type="file" multiple id="picker" aria-label="ფოტოს ან ფაილის მიმაგრება">${button('attach','＋ ფოტო ან ფაილი','soft')}<small>5 დანართამდე · თითო 3 მბ · ჯამში 8 მბ</small>`}
  <div class="between wrap">${d.lock?'':button('save','შენახვა') }${button('send',d.lock?'ხელახლა ცდა':'გაგზავნა','primary')}</div>
  </section>`
 }
 function openDraft(action,id){
  const t=byId(current),last=t?.messages.at(-1),src=t?.messages.find(m=>m.id===id)
  const reply=action==='reply'
  draft={id:crypto.randomUUID(),rev:0,lang:'auto',to:reply?last.replyTo||last.to:box.sendEnabled?'':src?box.recipients[1]:box.recipients[0],thread:reply?t.id:'',parent:reply?last.id:'',source:src?.id||'',
    subject:(reply?'Re: '+t.subject.replace(/^Re: /i,''):src?'Fwd: '+src.subject:'').slice(0,200),
    body:src?'\n\n—— გადაგზავნილი წერილი ——\n'+src.from+'\n'+src.body:'',files:src?.files||[]}
  layout()
  requestAnimationFrame(()=>$(reply?'#body':'#to')?.focus())
 }
 function collect(){
  if(!draft||draft.lock||!$('#body'))return
  Object.assign(draft,{subject:$('#subject').value,body:$('#body').value,to:$('#to').value.trim(),lang:$('#language').value})
  $('#sign').textContent=signText(draft)
 }
 async function save(){
  if(!draft||draft.lock)return
  collect()
  box=await api('edit',{action:'save',id:draft.id,rev:draft.rev,lang:draft.lang,to:draft.to,subject:draft.subject,body:draft.body,thread:draft.thread,parent:draft.parent,source:draft.source,files:draft.files.map(f=>f.id)})
  draft=structuredClone(box.drafts.find(d=>d.id===draft.id))
 }
 const clear=()=>{draft=null;current=''}
 async function update(x){box=await api('edit',{action:'thread',thread:current,...x})}
 async function act(command,value){
  const [a,id]=command.split('/')
  if(a==='attach')return $('#picker').click()
  if(busy)return
  busy=true
  collect()
  app.inert=true
  try{
   if(draft&&(draft.rev||draft.subject||draft.body||draft.to||draft.files.length)&&['folder','new','open','sync','back','sample','access'].includes(a))await save()
   if(a==='older'){
    const next=await api('state?after='+box.threads.at(-1).id);box.threads.push(...next.threads);box.more=next.more
   }else if(a==='folder'){clear();q='';folder=id}
   else if(a==='open'){
    clear()
    if(folder==='draft')draft=structuredClone(box.drafts.find(d=>d.id===id))
    else{current=id;if(byId(id).unread.includes(box.who))await update({unread:false})}
   }else if(a==='back'){clear()}
   else if(['reply','new','forward'].includes(a))return openDraft(a,id)
   else if(a==='owner'||a==='status')await update({[a]:value})
   else if(a==='unread'){await update({unread:true});clear()}
   else if(a==='archive'){await update({archive:!byId(current).archived});clear()}
   else if(a==='access'){
    if(!confirm(person(id)+' · შევცვალოთ ფოსტაზე წვდომა?'))return
    box=await api('edit',{action:'access',member:id,on:box.disabled.includes(id)})
   }else if(a==='connect'){
    box=await api('connect',{});toast('ავტომატური მიღება ჩართულია.')
   }else if(a==='sample'){
    box=await api('sample',{});toast('ნიმუში მიღებულია გასაგზავნად. რამდენიმე წამში განაახლე სია.',6200)
   }else if(a==='sync'){box=await api('sync',{});toast('ფოსტა განახლდა.')}
   else if(a==='remove'){draft.files=draft.files.filter(f=>f.id!==id);await save()}
   else if(a==='save'){await save();toast('მონახაზი შენახულია.')}
   else if(a==='upload'){
    await save()
    for(const file of value){
     const p=new URLSearchParams({draft:draft.id,rev:draft.rev,name:file.name.slice(0,100)})
     box=await api('attach?'+p,file)
     draft=structuredClone(box.drafts.find(d=>d.id===draft.id))
    }
    toast('დანართი შენახულია.')
   }else if(a==='send'){
    const sending=draft.id
    if(!draft.to||!$('#to').checkValidity())return toast('შეიყვანე მიმღების ელფოსტა.')
    if(!draft.body.trim()||!draft.subject.trim())return toast('შეავსე წერილის თემა და ტექსტი.')
    await save()
    try{box=await api('send',{id:draft.id,rev:draft.rev})}
    catch(e){
     const fresh=await api('state').catch(()=>null)
     if(fresh){box=fresh;draft=structuredClone(box.drafts.find(d=>d.id===draft.id))}
     if(draft||!box.threads.some(t=>t.messages.some(m=>m.id===sending)))throw Error('გაგზავნა არ დადასტურდა. მონახაზი შენახულია. '+e.message)
    }
    const sent=box.threads.find(t=>t.messages.some(m=>m.id===sending))
    clear();current=sent?.id||'';folder='sent';toast('პროვაიდერმა წერილი გასაგზავნად მიიღო.')
   }
   layout()
   if(['reply','open','back','send','new','folder'].includes(a))window.scrollTo(0,0)
  }catch(e){if(box&&$('#list'))layout();toast(e.message,7500)}
  finally{app.inert=false;busy=false}
 }
 app.onclick=e=>{const cmd=e.target.closest('[data-do]')?.dataset.do;if(cmd)act(cmd)}
 app.oninput=e=>{if(e.target.id==='query'){q=e.target.value;list()}else collect()}
 app.onchange=e=>{
  const el=e.target
  if(['status','owner'].includes(el.id))act(el.id,el.value)
  if(el.id==='picker'&&el.files.length)act('upload',[...el.files])
 }
 async function refresh(){
  if(document.hidden||busy||refreshing||draft)return
  refreshing=true
  try{const original=box;const fresh=await api('sync',{});if(!busy&&!draft&&!current&&!q&&box===original&&$('#list')&&JSON.stringify(box)!==JSON.stringify(fresh)){box=fresh;layout()}}
  catch(e){toast(e.message,6500)}
  finally{refreshing=false}
 }
 api('state').then(data=>{box=data;layout();refresh();setInterval(refresh,60000)}).catch(e=>toast(e.message,7000))
}
