import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomBytes,randomUUID} from 'node:crypto'
import {protect,validateEvent,webhook} from '../lib/mail-hook.mjs'
import {outgoing,closing} from '../lib/signature.mjs'
import {deliver,sendEnabled} from '../lib/mail-preview.mjs'
import {businessEmail} from '../lib/contact-address.mjs'
test('mail event authentication binds original bytes, ID and timestamp',()=>{
 process.env.MOARGE_ANALYTICS_BRIDGE_KEY=randomBytes(32).toString('hex')
 const key=randomBytes(32),sealed=protect('whsec_'+key.toString('base64'))
 const ts=Math.floor(Date.now()/1000),raw=Buffer.from('{"type":"email.received"}')
 const h={'svix-id':'test','svix-timestamp':String(ts),'svix-signature':'v1,'+createHmac('sha256',key).update('test.'+ts+'.').update(raw).digest('base64')}
 assert.ok(validateEvent(raw,h,sealed))
 assert.ok(!validateEvent(Buffer.from('{}'),h,sealed))
 assert.ok(!validateEvent(raw,{...h,'svix-id':'different'},sealed))
 assert.ok(!validateEvent(raw,{...h,'svix-timestamp':String(ts-301)},sealed))
})
test('both signature languages use fixed contacts and inert message text',()=>{
 for(const [lang,str] of [['ka','გამარჯობა'],['en','Thank you']]){
  const {text,html}=outgoing({body:str+' <b>test</b>'})
  assert.match(text,/info@moarge\.ge/)
  assert.ok(text.endsWith(closing(lang).text))
  assert.ok(!html.includes('<b>test'))
  for(const x of ['L1RBS76tz64ihZfaA','ChIJ-dSzTAyfREARL8-7lpb_owU','+995599726006','+995599979565','+995599412115','TikTok','Instagram','Facebook'])assert.ok(html.includes(x))
 }
})
test('real From, recipient, signature and attachment only sent after validation',async()=>{
 const draft={id:randomUUID(),body:'Thank you',subject:'Re: Demo',files:[{name:'test.txt',id:randomUUID()}],refs:['<a@test.org>'],marker:true,to:'customer@ianoantoi.resend.app'}
 const send=async(path,data)=>{
  if(path)return {message_id:'<demo@mail.test>'}
  assert.equal(data.from,'MOARGE <'+businessEmail+'>')
  assert.equal(data.reply_to,businessEmail)
  assert.ok(data.html.includes('mailto:'+businessEmail))
  assert.equal(data.attachments[0].content,Buffer.from('hello').toString('base64'))
  assert.equal(data.headers['In-Reply-To'],draft.refs[0])
  return {id:randomUUID()}
 }
 await deliver(draft,send,async()=>Buffer.from('hello'))
 await assert.rejects(deliver({...draft,to:'test@test.org,other@test.org'},send))
 if(!sendEnabled)await assert.rejects(deliver({...draft,to:'test@test.org'},send))
})
