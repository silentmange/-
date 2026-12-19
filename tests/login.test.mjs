import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {emailLogin,sendEmail,finishInvitation,mailConfigured} from '../lib/admin-mail.mjs'
import handler from '../api/workspace.mjs'
const host='https://moarge.ge'
process.env.MOARGE_ANALYTICS_BRIDGE_KEY=randomBytes(32).toString('hex')
process.env.VERCEL_ENV='production'
process.env.PRICES_STORE_ID='fixture'
process.env.RESEND_API_KEY='fixture'
process.env.RESEND_EMAIL_DOMAIN='auth.moarge.ge'
const stub=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(s){this.code=s;return this},json(body){this.data=body},end(text){this.text=text}})
const req=(body={},cookies={})=>({method:'POST',body,cookies,headers:{'content-type':'application/x-www-form-urlencoded',origin:host,host:'moarge.ge','sec-fetch-site':'same-origin'}})
test('secure POST only, login with no user data in initial page',async()=>{
 const a=stub()
 await handler({...req(),method:'GET',query:{__work:'login'}},a)
 assert.equal(a.code,200)
 assert.match(a.text,/action="\/admin\/send-code"/)
 assert.ok(!a.text.includes('ChatGPT')&&!a.text.includes('RESEND_API_KEY'))
 for(const action of ['send-code','verify-code']){
  const b=stub(),x=req()
  x.headers.origin='https://other.example'
  await handler({...x,query:{__work:action}},b)
  assert.equal(b.code,403)
 }
})
test('email login with mock mailbox, privacy and session rotation',async()=>{
 let proof,ticket,delivered,issued=0,requests=0
 const gateway=async({action,session,host},body)=>{
  requests++
  const payload=JSON.parse(body)
  assert.equal(host,'https://moarge.ge')
  if(action==='mail-request'){
   issued++
   if(payload.email==='sample@example.org'){proof=payload.proof;ticket=payload.ticket;return Response.json({send:true})}
   return Response.json({send:false})
  }
  assert.equal(action,'mail-verify')
  if(proof!==payload.proof||ticket!==payload.ticket)return Response.json({ok:false},{status:401})
  assert.match(session,/^[0-9a-f]{64}$/)
  return Response.json({ok:true})
 }
 const deliver=async(to,kind,id,code)=>{assert.equal(to,'sample@example.org');assert.equal(kind,'code');assert.match(code,/^\d{8}$/);delivered=code;return true}
 const a=stub(),unknown=stub()
 await Promise.all([emailLogin(req({email:'SAMPLE@example.org'}),a,host,'send-code',gateway,deliver),emailLogin(req({email:'unknown@example.org'}),unknown,host,'send-code',gateway,deliver)])
 assert.equal(issued,2)
 assert.equal(a.code,303)
 assert.equal(a.headers.Location,'/admin/verify')
 assert.equal(unknown.headers.Location,a.headers.Location)
 const raw=a.headers['Set-Cookie']
 assert.match(raw,/Secure; HttpOnly; SameSite=Lax/)
 assert.ok(!JSON.stringify(a).includes(proof))
 const binder=raw.split('=')[1].split(';')[0]
 const good=stub(),bad=stub(),noCookie=stub()
 await emailLogin(req({code:delivered}),noCookie,host,'verify-code',gateway,deliver)
 assert.equal(noCookie.code,401)
 await emailLogin(req({code:delivered},{'__Host-moa_mail':randomBytes(32).toString('hex')}),bad,host,'verify-code',gateway,deliver)
 assert.equal(bad.code,401)
 await emailLogin(req({code:delivered},{'__Host-moa_mail':binder}),good,host,'verify-code',gateway,deliver)
 assert.equal(good.headers.Location,'/admin')
 assert.ok(good.headers['Set-Cookie'].some(v=>v.includes('__Host-moa_session=')&&v.includes('HttpOnly')))
 assert.equal(requests,4)
})
test('mail dispatch only uses production, fixed endpoint and no browser receipt secrets',async t=>{
 assert.equal(mailConfigured(),true)
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 let sent=0
 globalThis.fetch=async (url,opts)=>{
  assert.equal(url,'https://api.resend.com/emails')
  assert.equal(opts.redirect,'error')
  assert.ok(opts.headers['Idempotency-Key'])
  const letter=JSON.parse(opts.body)
  assert.deepEqual(letter.to,['example@example.org'])
  assert.match(letter.text,/https:\/\/moarge.ge\/admin/)
  sent++
  return Response.json({id:'fake'})
 }
 const res=stub()
 await finishInvitation(Response.json({invitation:{email:'example@example.org',id:'one'}}),res)
 assert.deepEqual(res.data,{ok:true,sent:true})
 assert.equal(await sendEmail('bad@example.org,another@example.org','invite','blocked'),false)
 process.env.VERCEL_ENV='preview'
 assert.equal(await sendEmail('example@example.org','invite','blocked'),false)
 assert.equal(sent,1)
})

