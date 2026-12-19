import {closing,outgoing,languageOf} from './signature.mjs'
import {connect} from './mail-hook.mjs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {randomUUID,createHash} from 'node:crypto'
import {readJson,write,openFile,pilotLatest} from './production.mjs'
import {callPrivate} from './workspace-service.mjs'
import {mailPage} from './mail-page.mjs'
import {businessEmail} from './contact-address.mjs'

// Verified identity is supplied by the same server-side staff session on every request.
// No client-provided names, branch grants or finance permissions can confer mailbox access.
const pins={"cotne":"57eb179e404ea7284fd0b68debd8f99c6a1d0c3b58d251a6c7ce1100acb5d4db","giorgi":"ddf19d4032eb6f239394af5bc13e7fe267a5707f914d24504f4093273cf3a64d","alex":"aa37de423699950fbe8d73932331d0cc26ecc3e6cb1715aa85b9b665e939bee4"}
const names={alex:'ალექსი',giorgi:'გიორგი',cotne:'ცოტნე'}
const root='mail-work/v1/',statePath=root+'state.json'
const inbox=businessEmail,customer='customer@ianoantoi.resend.app',forward='forward@ianoantoi.resend.app'
const sender=businessEmail,testFrom='contact-test@auth.moarge.ge'
export const sendEnabled=false
const signature={ka:closing('ka').text,en:closing('en').text}
const recipients=[customer,forward]
const validEmail=x=>typeof x==='string'&&x.length<=254&&/^[a-z0-9_+.'%-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(x)&&!x.includes('..')
const canSend=x=>validEmail(x)&&(sendEnabled||recipients.includes(x))
const uuid=s=>typeof s==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(s)
const now=()=>new Date().toISOString()
const fault=(status,message)=>{throw Object.assign(new Error(message),{statusCode:status,httpSafe:true})}
function check(ok,status=400,message='გადაამოწმე წერილის მონაცემები.'){if(!ok)fault(status,message)}
const conflict=()=>fault(409,'წერილი შეიცვალა. განაახლე სია.')
const fileName=s=>String(s||'file').replace(/[\x00-\x1f"\\/<>:\u202a-\u202e]/g,'_').slice(0,100).trim()||'file'
export function mailIdentity(p,known=pins){
 if(!p?.email||!p?.a||p.lens||p.a.space&&!Object.keys(p.a).some(k=>k!=='space'&&p.a[k]))return
 const hash=createHash('sha256').update('moarge-mail/v1/'+p.email.trim().toLowerCase()).digest('hex')
 const id=Object.keys(names).find(k=>known[k]===hash)
 if(id==='alex'&&!p.owner)return
 return id
}
export const emptyBox=()=>({disabled:[],threads:[],drafts:[],audit:[],sent:[],version:0})
export const allowed=(s,who)=>!!who&&Object.hasOwn(names,who)&&!s.disabled.includes(who)
const unread=(t,w)=>t.unread.includes(w)
const view=(s,w)=>({who:w,names,sendEnabled,connected:s.connected,disabled:s.disabled,signature,recipients,sender,inbox,businessEmail,threads:s.threads,
 drafts:s.drafts.filter(d=>d.who===w),count:s.threads.filter(t=>!t.archived&&unread(t,w)).length})
function mustAllow(s,who){check(allowed(s,who),403,'ფოსტაზე წვდომა არ გაქვს.')}
export function edit(s,w,x){
 mustAllow(s,w)
 const t=s.threads.find(i=>i.id===x.thread)
 switch(x.action){
  case 'access':{
   check(w==='alex'&&['giorgi','cotne'].includes(x.member)&&typeof x.on==='boolean',403,'წვდომას მხოლოდ ალექსი მართავს.')
   s.disabled=s.disabled.filter(k=>k!==x.member)
   if(!x.on)s.disabled.push(x.member)
   s.audit.push({by:w,at:now(),member:x.member,enabled:x.on})
   return
  }
  case 'thread':{
   check(t)
   if(typeof x.archive==='boolean')t.archived=x.archive
   if(typeof x.unread==='boolean'){
    t.unread=t.unread.filter(v=>v!==w)
    if(x.unread)t.unread.push(w)
   }
   if(x.owner!==undefined){
    check(x.owner===''||allowed(s,x.owner))
    t.owner=x.owner
   }
   if(x.status!==undefined){
    check(['new','waiting','done'].includes(x.status))
    t.status=x.status
   }
   return
  }
  case 'save':{
   check(uuid(x.id)&&typeof x.to==='string'&&x.to.length<=254&&!/[\r\n]/.test(x.to)&&(sendEnabled||recipients.includes(x.to))&&typeof x.subject==='string'&&x.subject.length<=200&&!/[\r\n]/.test(x.subject)&&typeof x.body==='string'&&x.body.length<=32000)
   const old=s.drafts.find(d=>d.id===x.id)
   if((old?.rev||0)!==x.rev||old&&(old.who!==w||old.lock)||s.sent.some(m=>m.id===x.id))conflict()
   if(x.thread)check(t&&t.messages.some(m=>m.id===x.parent))
   if(x.source)check(s.threads.some(q=>q.messages.some(m=>m.id===x.source)))
   const candidates=[...(old?.files||[]),...(s.threads.flatMap(q=>q.messages).find(m=>m.id===x.source)?.files||[])]
   check(Array.isArray(x.files)&&x.files.length<=5&&x.files.every(id=>candidates.some(f=>f.id===id)))
   const files=[...new Set(x.files)].map(id=>candidates.find(f=>f.id===id))
   const updated={lang:['ka','en'].includes(x.lang)?x.lang:'auto',who:w,id:x.id,rev:x.rev+1,at:now(),to:x.to,subject:x.subject,body:x.body,files,thread:t?.id||'',parent:t?x.parent:''}
   if(old)Object.assign(old,updated)
   else s.drafts.push(updated)
   return
  }
  default:fault(400,'უცნობი მოქმედება.')
 }
}
const byId=(s,w,id)=>{
 const d=s.drafts.find(v=>v.id===id&&v.who===w)
 check(d,404,'მონახაზი ვერ მოიძებნა.')
 return d
}
export function reserve(s,w,x,time=Date.now()){
 mustAllow(s,w)
 if(s.sent.some(r=>r.id===x.id&&r.who===w))return {accepted:true}
 const d=byId(s,w,x.id)
 if(d.rev!==x.rev)conflict()
 check(d.subject.trim()&&d.body.trim()&&canSend(d.to),400,'შეავსე მიმღების ელფოსტა, თემა და ტექსტი.')
 const t=s.threads.find(q=>q.id===d.thread)
 if(d.lock){
  check(time-d.lock<23*3600000,409,'გაგზავნა ხელით უნდა გადამოწმდეს. მეორე ასლი არ გაიგზავნება.')
 }else{
  if(d.thread&&(!t||t.messages.at(-1).id!==d.parent||s.drafts.some(v=>v.thread===d.thread&&v.lock)))fault(409,'ამ მიმოწერაზე უკვე პასუხობენ ან ახალი წერილია. მონახაზი შენახულია.')
  if(!sendEnabled)check(s.sent.filter(v=>time-v.time<86400000).length+s.drafts.filter(v=>v.lock).length<10,429,'საცდელი გაგზავნის დღიური ლიმიტი ამოიწურა.')
  d.closing=closing(d.lang==='auto'?languageOf(d.body):d.lang)
  d.marker=true
  d.lock=time
  d.refs=t?.messages.map(m=>m.mid).filter(Boolean).slice(-10)||[]
 }
 return structuredClone(d)
}
export function accept(s,w,d,result){
 if(s.sent.some(i=>i.id===d.id&&i.who===w))return
 const saved=byId(s,w,d.id)
 check(saved.lock&&saved.lock===d.lock&&result?.id)
 let thread=s.threads.find(t=>t.id===d.thread)
 if(!thread){
  thread={id:randomUUID(),messages:[],subject:d.subject,unread:[],owner:w,archived:false}
  s.threads.push(thread)
 }
 thread.messages.push({id:d.id,by:w,at:now(),from:sender,to:d.to,subject:d.subject,body:outgoing(d).text,files:d.files,provider:result.id,mid:result.mid||'',status:'accepted'})
 thread.status='waiting'
 thread.archived=false
 thread.unread=thread.unread.filter(k=>k!==w)
 s.sent.push({who:w,id:d.id,time:Date.now()})
 s.drafts=s.drafts.filter(v=>v.id!==d.id)
}
// Each mailbox revision is a create-only object. Concurrent writers race on the
// same next pathname. Never overwrite or trust a cached object for an ACL.
export const revisionPath=n=>root+'revisions/'+String(9999999999-n).padStart(10,'0')+'.json'
async function readSnapshot(path){
 const file=await openFile(path)
 if(!file)return null
 return {body:JSON.parse(gunzipSync(Buffer.from(await new Response(file.stream).arrayBuffer())).toString())}
}
async function latestMailbox(){
 const path=await pilotLatest('mail-work/v1')
 let entry=path?await readSnapshot(path):null
 if(path&&!entry)fault(503,'ინფორმაცია ახლდება. სცადე ხელახლა.')
 if(!entry){
  const prior=await pilotLatest('mail-pilot/v1')
  const snapshot=prior?await readJson(prior):null
  if(prior&&!snapshot)fault(503,'უფლებები ვერ დადასტურდა.')
  return {body:{...emptyBox(),disabled:snapshot?.body?.disabled||[]},etag:'0'}
 }
 for(let retries=0;retries<5;retries++){
  const next=await readSnapshot(revisionPath(entry.body.version+1))
  if(!next)return {body:entry.body,etag:String(entry.body.version)}
  entry=next
 }
 fault(503,'ინფორმაცია ახლდება. სცადე ხელახლა.')
}
async function appendMailbox(path,s,etag){
 check(Number(etag||0)+1===s.version,409)
 await write(revisionPath(s.version),gzipSync(JSON.stringify(s)))
}
export function storeWith(read=latestMailbox,put=appendMailbox){
 const load=async()=>await read(statePath)||{body:emptyBox()}
 async function change(w,mutate,commitReceipt=false){
  for(let n=0;n<5;n++){
   const {body:s,etag}=await load()
   if(!commitReceipt)mustAllow(s,w)
   const result=mutate(s)
   if(result?.accepted)return {s,result}
   s.version++
   check(Buffer.byteLength(JSON.stringify(s))<18000000,507,'ფოსტის საცავი შეივსო. დაუკავშირდი ადმინისტრატორს.')
   try{await put(statePath,s,etag);return {s,result}}
   catch(e){if(n===4||(await load()).etag===etag)fault(503,'ახალი ვერსია ვერ შეინახა. სცადე ხელახლა.')}
  }
 }
 return {load,change}
}
const fileKey=id=>{check(uuid(id));return root+'files/'+id}
async function getBytes(id){
 const stream=await openFile(fileKey(id))
 check(stream,404,'დანართი ვერ მოიძებნა.')
 return Buffer.from(await new Response(stream.stream).arrayBuffer())
}
async function saveFile(name,bytes){
 check(bytes.length>0&&bytes.length<=3000000,413,'ერთი დანართის მაქსიმალური ზომაა 3 მბ.')
 const id=randomUUID()
 await write(fileKey(id),bytes)
 return {id,name:fileName(name),size:bytes.length}
}
async function provider(path,body,key){
 const token=process.env.RESEND_API_KEY
 check(token,503,'ფოსტის სერვისი ჯერ არ არის დაკავშირებული.')
 const res=await fetch('https://api.resend.com/emails'+path,{method:body?'POST':'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000),
 headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json','Idempotency-Key':key}:{})},body:body?JSON.stringify(body):undefined})
 if(!res.ok)fault(502,[401,403].includes(res.status)?'სერვისმა წვდომა არ დაადასტურა. შეამოწმე მიღების უფლება.':res.status===429?'სერვისის ლიმიტი ამოიწურა. სცადე მოგვიანებით.':'სერვისის პასუხი ვერ დადასტურდა. კოდი '+res.status)
 return res.json()
}
const safeMid=s=>typeof s==='string'&&/^<[^<>\s]{1,300}>$/.test(s)?s:typeof s==='string'&&/^[^<>\s]{1,150}@[^<>\s]{1,145}$/.test(s)?'<'+s+'>':''
export async function deliver(d,call=provider,read=getBytes){
 check(canSend(d.to)&&uuid(d.id))
 const data={from:'MOARGE <'+sender+'>',to:[d.to],reply_to:inbox,subject:d.subject.trim(),...outgoing(d)}
 if(d.refs.length)data.headers={'In-Reply-To':d.refs.at(-1),References:d.refs.join(' ')}
 if(d.marker)data.headers={...data.headers,'X-Moarge-Workflow':d.id}
 if(d.files.length)data.attachments=await Promise.all(d.files.map(async f=>({filename:f.name,content:(await read(f.id)).toString('base64')})))
 const result=await call('',data,'moarge-business/'+d.id)
 check(uuid(result?.id),502,'მიღება არ დადასტურდა. მონახაზი შენახულია.')
 const mid=await call('/'+result.id).then(m=>safeMid(m.message_id)).catch(()=>'')
 return {id:result.id,mid}
}
async function sample(){
 const id=new Date(Date.now()+14400000).toISOString().slice(0,10)
 const result=await provider('',{from:'MOARGE Test <'+testFrom+'>',to:[inbox],reply_to:customer,subject:'შემოწმება · MOARGE · '+id,
 text:'გამარჯობა! შესაძლებელია EVA ხალიჩის ნიმუშის ნახვა? გიგზავნით საცდელ ფაილს.\n\nMOARGE · სატესტო წერილი',
 attachments:[{filename:'moarge-test.txt',content:Buffer.from('MOARGE Workflow · synthetic receiving test').toString('base64')}]},'moarge-roundtrip/'+id)
 check(uuid(result?.id),502,'გაგზავნა ჯერ არ დადასტურდა.')
}

const sleep=ms=>new Promise(done=>setTimeout(done,ms))
const address=s=>String(s).replace(/^.*<([^< >]+)>.*$/,'$1').trim().toLowerCase()
async function download(path,part){
 const meta=await provider(path+'/attachments/'+part.id)
 check(meta.size<=3000000,413,'საცდელი დანართი 3 მბ-ზე დიდია.')
 const url=new URL(meta.download_url)
 check(url.protocol==='https:'&&url.hostname==='cdn.resend.app',502,'დანართის წყარო ვერ დადასტურდა.')
 const file=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9000)})
 check(file.ok&&Number(file.headers.get('content-length'))<=3000000,502,'დანართი დროებით მიუწვდომელია.')
 const bytes=Buffer.from(await file.arrayBuffer())
 check(bytes.length===meta.size,502,'დანართის ზომა არ ემთხვევა.')
 return saveFile(meta.filename,bytes)
}
const incoming=(s,m)=>s.threads.some(t=>t.messages.some(v=>v.provider===m.provider||m.mid&&v.mid===m.mid&&!v.by&&v.from===m.from))
export function receive(s,m,refs){
 if(incoming(s,m))return {accepted:true}
 let t=s.threads.find(i=>i.messages.some(v=>v.mid&&refs.includes(v.mid)&&(v.from===m.from||v.to===m.from||v.replyTo===m.from)))
 if(!t){
  t={id:randomUUID(),subject:m.subject,messages:[],owner:''}
  s.threads.push(t)
 }
 t.messages.push(m)
 t.unread=Object.keys(names)
 t.status='new'
 t.archived=false
}
function mailView(s,w,params){
 const x=view(s,w)
 // Keep each HTTP response within the serverless size limit, including on
 // long-lived accounts. Older conversations have a stable cursor.
 const sorted=[...x.threads].sort((a,b)=>b.messages.at(-1).at.localeCompare(a.messages.at(-1).at)||b.id.localeCompare(a.id))
 const pos=params.after?sorted.findIndex(t=>t.id===params.after)+1:0
 let size=Buffer.byteLength(JSON.stringify(x.drafts))
 x.threads=[]
 for(const t of sorted.slice(pos)){
  const n=Buffer.byteLength(JSON.stringify(t))
  if(x.threads.length&&(size+n>2900000||x.threads.length>=100))break
  x.threads.push(t)
  size+=n
 }
 x.more=pos+x.threads.length<sorted.length
 return x
}
const addressedToUs=m=>[...(m.to||[]),...(m.received_for||[])].some(x=>address(x)===inbox)
const authResults=rec=>Object.fromEntries(['spf','dkim','dmarc'].map(k=>[k,['pass','fail','none','neutral','softfail'].includes(rec.authentication?.[k])?rec.authentication[k]:'unknown']))
const extractReply=(rec,h)=>{
 const value=address([].concat(rec.reply_to||[])[0]||h['reply-to']||rec.from)
 return validEmail(value)?value:address(rec.from)
}
async function importOne(store,w,s,id,automated=false){
 if(!uuid(id)||incoming(s,{provider:id}))return s
 const path='/receiving/'+id
 const rec=await provider(path)
 if(!addressedToUs(rec)||rec.id!==id)return s
 const files=[],skipped=[]
 for(const a of (rec.attachments||[])){
  if(!uuid(a.id)||files.length>=5||a.size>3000000){skipped.push(fileName(a.filename));continue}
  await sleep(530)
  try{files.push(await download(path,a))}catch(e){if(e.statusCode===413)skipped.push(fileName(a.filename));else throw e}
 }
 const h=Object.fromEntries(Object.entries(rec.headers||{}).map(([k,v])=>[k.toLowerCase(),v]))
 const refs=(String(h['in-reply-to']||'')+' '+String(h.references||'')).match(/<[^<>\s]{1,300}>/g)||[]
 const from=address(rec.from).slice(0,254)
 const text=String(rec.text||String(rec.html||'').replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' '))
 const m={id:randomUUID(),mid:safeMid(rec.message_id),provider:id,at:new Date(rec.created_at).toISOString(),from,to:inbox,replyTo:extractReply(rec,h),
  subject:String(rec.subject||'უსათაურო').replace(/[\r\n]/g,' ').slice(0,200),body:text.slice(0,48000)+(text.length>48000?'\n[… წერილი ძალიან გრძელია …]':''),files,skipped,auth:authResults(rec),automatic:automated}
 return (await store.change(w,box=>receive(box,m,refs),automated)).s
}
export async function ingestEvent(data){
 if(!data||!uuid(data.email_id)||!addressedToUs(data))return
 const store=storeWith()
 await importOne(store,null,(await store.load()).body,data.email_id,true)
}
async function sync(store,w,s){
 const read=async to=>(await provider('/receiving?limit=100&to='+encodeURIComponent(to))).data.filter(m=>uuid(m.id)&&m.to?.some(x=>address(x)===to))
 const headers=await read(inbox)
 const todo=headers.filter(m=>!incoming(s,{provider:m.id})).reverse().slice(0,4)
 for(const head of todo){
  await sleep(540)
  s=await importOne(store,w,s,head.id)
 }
 // Validate a test reply at the actual recipient. Never import this copy into the inbox.
 const pending=s.threads.flatMap(t=>t.messages).filter(m=>m.by&&m.status!=='received'&&recipients.includes(m.to)&&Date.now()-Date.parse(m.at)<86400000)
 for(const to of new Set(pending.map(m=>m.to))){
  if(!recipients.includes(to))continue
  await sleep(550)
  const received=await read(to)
  for(const p of pending.filter(m=>m.to===to)){
   const candidates=received.filter(m=>address(m.from)===sender&&m.subject===p.subject&&Math.abs(Date.parse(m.created_at)-Date.parse(p.at))<900000)
   const match=candidates.find(m=>p.mid&&safeMid(m.message_id)===p.mid)||(candidates.length===1?candidates[0]:null)
   if(!match)continue
   await sleep(550)
   const proof=await provider('/receiving/'+match.id)
   if(!proofOfReceipt(p,proof))continue
   s=(await store.change(w,box=>{
    const sent=box.threads.flatMap(t=>t.messages).find(m=>m.id===p.id)
    if(!sent||sent.status==='received')return
    sent.mid=safeMid(proof.message_id)||sent.mid
    sent.status='received'
    sent.confirmedFiles=(proof.attachments||[]).map(f=>fileName(f.filename))
    sent.auth=authResults(proof)
    sent.signed=String(proof.text||'').includes(businessEmail)&&String(proof.text||'').includes('599 72 60 06')
    sent.replyLinked=Object.entries(proof.headers||{}).some(([k,v])=>k.toLowerCase()==='in-reply-to'&&safeMid(v))
   })).s
  }
 }
 return s
}
export function proofOfReceipt(p,proof){
 if(address(proof.from)!==sender||!proof.to?.some(x=>address(x)===p.to)||proof.subject!==p.subject)return false
 const normalize=s=>String(s||'').replace(/\r\n/g,'\n').trim()
 const stamp=Object.entries(proof.headers||{}).find(([k])=>k.toLowerCase()==='x-moarge-workflow')?.[1]
 if(stamp)return stamp===p.id
 if(p.mid&&safeMid(proof.message_id)===p.mid)return true
 // Pilot receipts generated before correlation headers. Require a unique near-time
 // candidate and exact content/filenames. This is never used as an authorization check.
 return normalize(p.body)===normalize(proof.text)&&p.files.length===(proof.attachments||[]).length&&
  p.files.every(f=>proof.attachments.some(a=>a.filename===f.name))&&Math.abs(Date.parse(proof.created_at)-Date.parse(p.at))<900000
}
export function visibleFile(s,w,id){
 mustAllow(s,w)
 return [...s.threads.flatMap(t=>t.messages),...s.drafts.filter(d=>d.who===w)].flatMap(m=>m.files).find(f=>f.id===id)
}
export async function mailbox(req,res,path,auth,params,services={}){
 const op=path.split('/').slice(1).join('/'),get=req.method==='GET'
 try{
  const profile=await (services.profile||callPrivate)({...auth,action:'request',method:'GET',path:'/studio/me'})
  check(profile.ok,profile.status===401?401:403,'ფოსტაზე წვდომა შეწყდა.')
  const w=mailIdentity(await profile.json(),services.pins)
  if(!w&&op==='badge'&&get)return res.status(200).json({enabled:false})
  check(w&&!auth.lens,403,'ფოსტაზე წვდომა არ გაქვს.')
  const store=services.store||storeWith()
  let {body:s}=await store.load()
  if(op==='badge'&&get)return res.status(200).json(allowed(s,w)?{enabled:true,count:view(s,w).count}:{enabled:false})
  mustAllow(s,w)
  if(!op&&get)return mailPage(res)
  if(op==='file'&&get){
   const f=visibleFile(s,w,params.id)
   check(f,404,'ფაილი ვერ მოიძებნა.')
   const data=await getBytes(f.id)
   res.setHeader('Content-Type','application/octet-stream')
   res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox")
   res.setHeader('Cross-Origin-Resource-Policy','same-origin')
   res.setHeader('Content-Disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(f.name).replace(/'/g,'%27'))
   return res.status(200).end(data)
  }
  const result=()=>{mustAllow(s,w);return res.status(200).json(mailView(s,w,params))}
  if(op==='state'&&get)return result()
  check(req.method==='POST',405,'დაუშვებელი მოქმედება.')
  const type=req.headers['content-type']?.split(';')[0]
  if(op==='attach'){
   check(type==='application/octet-stream'&&Buffer.isBuffer(req.body))
   const validate=box=>{
    const d=byId(box,w,params.draft)
    if(d.lock||d.rev!==Number(params.rev))conflict()
    check(d.files.length<5&&d.files.reduce((n,f)=>n+f.size,0)+req.body.length<=8000000,413,'მაქსიმუმ 5 დანართი, ჯამში 8 მბ.')
    return d
   }
   validate(s)
   const f=await saveFile(params.name,req.body)
   s=(await store.change(w,box=>{const d=validate(box);d.files.push(f);d.rev++})).s
   return result()
  }
  check(type==='application/json'&&req.body&&typeof req.body==='object'&&!Array.isArray(req.body))
  const x=req.body
  if(op==='edit')s=(await store.change(w,box=>edit(box,w,x))).s
  else if(op==='connect'){
   check(w==='alex',403,'მხოლოდ ალექსისთვის.')
   await connect()
   s=(await store.change(w,box=>{box.connected=true})).s
  }else if(op==='sample'&&!sendEnabled){
   check(w==='alex',403,'მხოლოდ ალექსისთვის.')
   await sample()
  }else if(op==='sync')s=await sync(store,w,s)
  else if(op==='send'){
   const lock=await store.change(w,box=>reserve(box,w,x))
   s=lock.s
   if(!lock.result.accepted){
    const receipt=await (services.deliver||deliver)(lock.result)
    s=(await store.change(w,box=>accept(box,w,lock.result,receipt),true)).s
   }
  }else fault(404,'უცნობი მოქმედება.')
  return result()
 }catch(e){
  const status=[400,401,403,404,405,409,413,429,502,503,507].includes(e.statusCode)?e.statusCode:503
  if(!op&&get&&status===401&&services.screen)return services.screen(res)
  if(!op&&get&&services.notice)return services.notice(res,status,status===403?'ფოსტაზე წვდომა არ გაქვს.':'ფოსტა დროებით მიუწვდომელია.')
  const message=e.statusCode&&e.httpSafe?e.message:'სერვისი დროებით მიუწვდომელია. სცადე ხელახლა.'
  return res.status(status).json({message})
 }
}
