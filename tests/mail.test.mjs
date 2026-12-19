import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {proofOfReceipt,mailbox,mailIdentity,emptyBox,edit,receive,visibleFile,reserve,deliver,accept,allowed,storeWith} from '../lib/mail-preview.mjs'
import {teamPage} from '../lib/team-page.mjs'
import {mailPage} from '../lib/mail-page.mjs'
const profile=(who,extra={})=>({email:who+'@example.test',owner:who==='alex',a:{},...extra})
const pins=Object.fromEntries(['alex','giorgi','cotne'].map(k=>[k,createHash('sha256').update('moarge-mail/v1/'+profile(k).email).digest('hex')]))
const data=()=>({action:'save',id:randomUUID(),to:'customer@ianoantoi.resend.app',subject:'trial',body:'Letter',files:[],rev:0})
const mock=()=>({setHeader(){},status(n){this.code=n;return this},end(v){this.html=v},json(o){this.response=o}})
test('mail grants independent of branch/finance, never available via another owner or role preview',async()=>{
 for(const who of Object.keys(pins))assert.equal(mailIdentity(profile(who),pins),who)
 assert.equal(mailIdentity(profile('alex',{owner:false}),pins),undefined)
 assert.equal(mailIdentity(profile('giorgi',{lens:'viewer'}),pins),undefined)
 assert.equal(mailIdentity(profile('cotne',{a:{space:true}}),pins),undefined)
 for(const [op,method] of [['','GET'],['state','GET'],['file','GET'],['send','POST'],['edit','POST'],['attach','POST'],['sync','POST']]){
  const res=mock()
  await mailbox({method,body:{who:'alex'}},res,'mail-preview'+(op?'/'+op:''),{},{id:randomUUID()},{profile:async()=>Response.json(profile('other',{owner:true,a:{finance:2,users:true,gori:2}})),pins,store:{load(){throw Error('storage must not be touched')}}})
  assert.equal(res.code,403,op)
 }
})
test('staff access check also protects files, private drafts and reuses live staff revocations',async()=>{
 const s=emptyBox(),d=data()
 edit(s,'giorgi',d)
 const f={id:randomUUID()}
 s.drafts[0].files.push(f)
 assert.equal(visibleFile(s,'giorgi',f.id),f)
 assert.equal(visibleFile(s,'cotne',f.id),undefined)
 const action={action:'access',member:'giorgi',on:false}
 assert.throws(()=>edit(s,'cotne',action))
 assert.throws(()=>edit(s,'alex',{...action,member:'other',on:true}))
 edit(s,'alex',action)
 assert.throws(()=>visibleFile(s,'giorgi',f.id))
 assert.equal(allowed(s,'giorgi'),false)
 edit(s,'alex',{...action,on:true})
 assert.equal(allowed(s,'giorgi'),true)
 const res=mock()
 await mailbox({method:'GET'},res,'mail-preview/file',{},{id:f.id},{profile:async()=>new Response(null,{status:401}),pins})
 assert.equal(res.code,401)
})
test('failed provider call keeps immutable draft and retries reuse one exact idempotency key',async()=>{
 const s=emptyBox(),d=data()
 assert.throws(()=>edit(s,'alex',{...d,to:'outside@example.test'}))
 edit(s,'alex',d)
 const x={id:d.id,rev:1},a=reserve(s,'alex',x),keys=new Set()
 await assert.rejects(deliver(a,async(path,payload,key)=>{keys.add(key);throw Error('network')}))
 assert.equal(s.sent.length,0);assert.equal(s.drafts.length,1)
 assert.throws(()=>edit(s,'alex',{...d,rev:1,body:'changed'}))
 assert.throws(()=>reserve(s,'alex',x,Date.now()+86400000))
 const b=reserve(s,'alex',x)
 assert.deepEqual(a,b)
 await assert.rejects(deliver(b,async()=>({})))
 const r=await deliver(b,async(path,payload,key)=>{
  if(path)return {message_id:'<demo@example.test>'}
  assert.match(payload.text,/MOARGE/)
  keys.add(key);return {id:randomUUID()}
 })
 accept(s,'alex',a,r);accept(s,'alex',b,r)
 assert.equal(keys.size,1);assert.equal(s.sent.length,1);assert.equal(s.drafts.length,0)
 assert.deepEqual(reserve(s,'alex',x),{accepted:true})
})
test('incoming deduplication, reply locking, assignment and per-user unread status',()=>{
 const s=emptyBox(),message={id:randomUUID(),provider:randomUUID(),mid:'<test@example.test>',subject:'test',files:[]}
 receive(s,message,[]);receive(s,message,[])
 assert.equal(s.threads.length,1)
 const t=s.threads[0]
 edit(s,'cotne',{action:'thread',thread:t.id,owner:'giorgi',unread:false,status:'done',archive:true})
 assert.deepEqual(t.unread,['alex','giorgi']);assert.equal(t.owner,'giorgi');assert.ok(t.archived)
 const d={...data(),thread:t.id,parent:message.id},e={...d,id:randomUUID()}
 edit(s,'giorgi',d);edit(s,'alex',e)
 const ready=reserve(s,'giorgi',{...d,rev:1})
 assert.deepEqual(ready.refs,[message.mid])
 assert.throws(()=>reserve(s,'alex',{...e,rev:1}))
 accept(s,'giorgi',ready,{id:randomUUID(),mid:'<second@example.test>'})
 assert.equal(t.messages[1].by,'giorgi')
 assert.throws(()=>reserve(s,'alex',{...e,rev:1}))
 receive(s,{...message,id:randomUUID(),provider:randomUUID(),mid:'<third@example.test>'},['<second@example.test>'])
 assert.equal(t.messages.length,3);assert.equal(t.status,'new')
})
test('concurrent writes compare versions, both edits survive',async()=>{
 let etag='',body=emptyBox()
 const store=storeWith(async()=>({etag,body:structuredClone(body)}),async(k,data,prev)=>{if(prev!==etag)throw Error('stale');etag=randomUUID();body=data})
 await Promise.all(['alex','giorgi'].map(w=>store.change(w,s=>edit(s,w,data()))))
 assert.equal(body.drafts.length,2)
})
test('browser scripts contain no provider key and both use Workflow, parse without build-time globals',()=>{
 for(const page of [teamPage,mailPage]){
  const res=mock();page(res)
  assert.match(res.html,/apple-mobile-web-app-title" content="Moarge Workflow/)
  assert.doesNotMatch(res.html,/RESEND_API_KEY|@gmail.com/)
  new Function(res.html.match(/<script nonce="[^"]+">([\s\S]*)<\/script>/)[1])
 }
})
import {render} from '../api/site.mjs'
import {businessEmail,withBusinessContact} from '../lib/contact-address.mjs'
test('public email stays off, approved variant includes schema and contact links across all pages',()=>{
 for(const lang of ['ka','en'])for(const page of ['home','gallery','contact','eva','rubber','classic','business']){
  const html=render(page,lang,'tbilisi',{})
  assert.equal(withBusinessContact(html),html)
  assert.ok(!html.includes(businessEmail))
  const ready=withBusinessContact(html,true)
  assert.ok(ready.includes('mailto:'+businessEmail),page)
  assert.ok(ready.includes('application/ld+json'))
  if(page==='business')assert.ok(ready.split('mailto:'+businessEmail).length>=3)
 }
})
test('receipt must be at the test recipient and match the same outgoing message',()=>{
 const p={id:randomUUID(),to:'customer@ianoantoi.resend.app',subject:'Re: demo',body:'hello',files:[],at:new Date().toISOString()}
 const proof={from:'pilot@auth.moarge.ge',to:[p.to],text:p.body,subject:p.subject,created_at:p.at}
 assert.equal(proofOfReceipt(p,proof),true)
 assert.equal(proofOfReceipt(p,{...proof,to:['outsider@example.test']}),false)
 assert.equal(proofOfReceipt(p,{...proof,headers:{'x-moarge-workflow':randomUUID()}}),false)
 assert.equal(proofOfReceipt(p,{...proof,text:'another message'}),false)
})

