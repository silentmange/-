import {createCipheriv,createDecipheriv,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {readJson,write,sign} from './production.mjs'
const endpoint='https://moarge.ge/admin/inbound'
const storeKey='mail-work/transport/v1.json'
const key=()=>sign('webhook','moarge-mail/resend/v1')
export function protect(secret){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv)
 cipher.setAAD(Buffer.from(endpoint))
 const data=Buffer.concat([cipher.update(secret),cipher.final(),cipher.getAuthTag()])
 return {iv:iv.toString('base64'),data:data.toString('base64')}
}
function unprotect(item){
 const data=Buffer.from(item.data,'base64')
 const decipher=createDecipheriv('aes-256-gcm',key(),Buffer.from(item.iv,'base64'))
 decipher.setAAD(Buffer.from(endpoint))
 decipher.setAuthTag(data.subarray(-16))
 return Buffer.concat([decipher.update(data.subarray(0,-16)),decipher.final()]).toString()
}
async function remote(path='',body){
 const res=await fetch('https://api.resend.com/webhooks'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000),redirect:'error'})
 if(!res.ok)throw Error('webhook')
 return res.json()
}
export async function connect(){
 if(await readJson(storeKey))return
 const all=await remote()
 if(!Array.isArray(all.data))throw Error('webhook')
 const existing=all.data.find(w=>w.endpoint===endpoint)
 const created=existing?await remote('/'+encodeURIComponent(existing.id)):await remote('',{endpoint,events:['email.received']})
 if(!created.id||!created.signing_secret?.startsWith('whsec_'))throw Error('webhook')
 await write(storeKey,{id:created.id,...protect(created.signing_secret)})
}
export function validateEvent(raw,h,sealed){
 const id=h['svix-id'],ts=h['svix-timestamp'],sig=h['svix-signature']
 if(!id||!sig||!/^\d{10}$/.test(ts)||Math.abs(Date.now()-Number(ts)*1000)>300000)return false
 const secret=unprotect(sealed)
 const digest=createHmac('sha256',Buffer.from(secret.slice(6),'base64')).update(id+'.'+ts+'.').update(raw).digest()
 return sig.split(' ').some(v=>{
  const [version,value]=v.split(',')
  if(version!=='v1'||!value)return false
  const incoming=Buffer.from(value,'base64')
  return digest.length===incoming.length&&timingSafeEqual(digest,incoming)
 })
}
export async function webhook(req,res,importMessage){
 if(req.method!=='POST'||Number(req.headers['content-length'])>350000||!req.headers['svix-signature'])return res.status(403).end()
 const chunks=[]
 let n=0
 for await(const c of req){
  n+=c.length
  if(n>350000)return res.status(413).end()
  chunks.push(Buffer.from(c))
 }
 const raw=Buffer.concat(chunks)
 const config=await readJson(storeKey)
 if(!config||!validateEvent(raw,req.headers,config.body))return res.status(403).end()
 const ev=JSON.parse(raw.toString())
 if(ev.type==='email.received')await importMessage(ev.data)
 return res.status(200).end()
}
