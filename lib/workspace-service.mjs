import {createHash,createDecipheriv} from 'node:crypto'
import {sign,live,readJson} from './production.mjs'

// Fixed private origin. Never follow redirects with a service credential.
export const source='https://moarge-orders-preview.upliftingvole129.chatgpt.site'
export const digest=x=>createHash('sha256').update(x).digest('hex')
const storage='workspace/service-v1.json'
function unseal({iv,sealed}){
 if(!live()||!/^[0-9a-f]{24}$/.test(iv)||!/^[0-9a-f]{32,8192}$/.test(sealed))throw Error('configuration')
 const box=Buffer.from(sealed,'hex')
 const c=createDecipheriv('aes-256-gcm',sign('server-only','www.moarge.ge'),Buffer.from(iv,'hex'))
 c.setAAD(Buffer.from('moarge-admin/production'))
 c.setAuthTag(box.subarray(-16))
 return Buffer.concat([c.update(box.subarray(0,-16)),c.final()]).toString('utf8')
}
let current
async function credential(){
 if(!live())throw Error('production')
 if(!current)current=unseal((await readJson(storage))?.body||{})
 return current
}
export async function callPrivate(data,body=Buffer.alloc(0),service){
 const raw=encodeURIComponent(JSON.stringify({...data,when:Date.now()}))
 const signature=sign('transport',raw+'.'+digest(body)).toString('hex')
 const key=service||await credential()
 return fetch(source+'/workspace-service',{method:'POST',headers:{
  'OAI-Sites-Authorization':'Bearer '+key,
  'X-Moarge-Request':raw,'X-Moarge-Auth':signature,
  'Content-Type':'application/octet-stream'
 },body,signal:AbortSignal.timeout(23000),redirect:'error',cache:'no-store'})
}
import {storeSealed} from './production.mjs'
export async function provision({iv,sealed}){
 let stage=1
 try{
  const key=unseal({iv,sealed})
  stage=2
  const result=await callPrivate({host:'https://www.moarge.ge',action:'ready'},undefined,key)
  if(!result.ok)return {stage:1000+result.status}
  stage=3
  if((await result.json()).service!=='MOARGE')return {stage}
  stage=4
  if(!await readJson(storage))await storeSealed({iv,sealed})
  stage=5
  return {connected:key===unseal((await readJson(storage)).body)}
 }catch{return {stage}}
}
