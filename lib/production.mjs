import {get,put,list} from '@vercel/blob'
import {createHmac,timingSafeEqual} from 'node:crypto'
export const live=()=>!!(process.env.VERCEL_ENV==='production'&&process.env.PRICES_STORE_ID)
const options=()=>{
 if(!live())throw Error('storage')
 return {storeId:process.env.PRICES_STORE_ID,access:'private',abortSignal:AbortSignal.timeout(6500)}
}
export async function saveWindow(key,value){
 return put('studio/'+key,JSON.stringify(value),{...options(),addRandomSuffix:false,allowOverwrite:false,ttlDays:1,contentType:'application/json'})
}
export const openFile=path=>get('studio/'+path,{...options(),useCache:false})
export async function readJson(path){
 const file=await openFile(path)
 if(!file)return null
 return {body:await new Response(file.stream).json(),etag:file.blob.etag}
}
export async function write(path,body,etag){
 const binary=Buffer.isBuffer(body)
 return put('studio/'+path,binary?body:JSON.stringify(body),{
  ...options(),addRandomSuffix:false,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{}),
  contentType:binary?'application/octet-stream':'application/json'
 })
}
export function sign(direction,payload){
 const key=process.env.MOARGE_ANALYTICS_BRIDGE_KEY
 if(!/^[a-f0-9]{64}$/.test(key||''))throw Error('configuration')
 return createHmac('sha256',Buffer.from(key,'hex')).update('moarge-content-v1:'+direction+':'+payload).digest()
}
export function authenticate({payload,signature}={}){
 if(typeof payload!=='string'||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(sign('request',payload),Buffer.from(signature,'hex')))return
 const item=JSON.parse(payload)
 if(item.until>=Date.now()&&item.until<=Date.now()+130000)return item
}
export function receipt(input){
 const payload=JSON.stringify({...input,until:Date.now()+120000})
 return {payload,signature:sign('response',payload).toString('hex')}
}
export const releasePath='published-v1.json'
export const pricesPath='corporate/prices.json'
export const chunkName=(id,i)=>'media/'+id+'/'+i
export async function acceptChunk(x){
 const bytes=Buffer.from(x.data,'base64')
 if(bytes.length!==Math.min(2100000,x.size-x.index*2100000))throw Error('size')
 const path=chunkName(x.id,x.index)
 // Media identifiers are issued by R2 and immutable.
 if(!await openFile(path).then(async f=>{if(f)await f.stream.cancel();return !!f}))await write(path,bytes)
 if((x.index+1)*2100000>=x.size){
  const meta='media/'+x.id+'/meta.json'
  if(!await readJson(meta))await write(meta,{size:x.size,mime:x.mime})
 }
 return {more:(x.index+1)*2100000<x.size}
}
export async function publish({page,rev,body,files}){
 const path=page==='pricing'?pricesPath:releasePath
 const old=await readJson(path)
 const data=old?.body||{}
 if((data[page]?.rev||0)>rev)throw Error('conflict')
 if(data[page]?.rev===rev){
  if(JSON.stringify(data[page].body)!==JSON.stringify(body))throw Error('conflict')
  return receipt({mode:'publish',page,rev})
 }
 const media={...data._media},missing=[]
 for(const id of files){
  if(media[id])continue
  const info=await readJson('media/'+id+'/meta.json')
  if(!info)missing.push(id)
  else media[id]=info.body
 }
 if(missing.length)return {missing}
 data[page]={rev,body,files}
 if(page!=='pricing'){
  const all=new Set(Object.values(data).flatMap(p=>p.files||[]))
  data._media=Object.fromEntries(Object.entries(media).filter(([id])=>all.has(id)))
 }
 await write(path,data,old?.etag)
 return receipt({mode:'publish',page,rev})
}
export async function inbox(cursor){
 let next,entries=[]
 do{
  const batch=await list({...options(),prefix:'studio/inbox/',limit:1000,cursor:next})
  entries.push(...batch.blobs.filter(b=>b.pathname>cursor).map(b=>b.pathname))
  next=batch.hasMore?batch.cursor:null
 }while(next)
 entries.sort()
 const part=entries.slice(0,4)
 const rows=await Promise.all(part.map(async name=>(await readJson(name.slice(7))).body))
 return receipt({mode:'inbox',rows,more:entries.length>part.length,next:part.at(-1)||cursor})
}
export async function claimLead(id,body,message){
 const path='claims/'+id+'.json'
 const key=sign('submission',message).toString('hex')
 try{
  const claim=await write(path,{key,state:'pending'})
  const entry={id,company:body.name.trim(),phone:body.phone.trim(),details:message.split('\n').slice(1).join('\n'),at:new Date().toISOString().slice(0,19).replace('T',' ')}
  return {async finish(state){
   const record=await write('inbox/'+Date.now()+'-'+id+'.json',{...entry,delivery:state})
   if(record)await write(path,{key,state},claim.etag)
  }}
 }catch(e){
  const other=await readJson(path)
  if(!other)throw e
  return {previous:other.body.key===key?other.body.state:'conflict'}
 }
}
export async function pilotLatest(space){
 if(!['mail-work/v1','mail-pilot/v1'].includes(space))throw Error('space')
 const base='studio/'+space+'/revisions/'
 const {blobs}=await list({...options(),prefix:base,limit:1})
 const key=blobs[0]?.pathname
 if(!key)return null
 if(!key.startsWith(base)||!/^\d{10}\.json$/.test(key.slice(base.length)))throw Error('revision')
 return key.slice(7)
}
