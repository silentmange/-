import {mailIdentity} from './mail-preview.mjs'
import {readJson,write} from './production.mjs'
import {page} from './sms-page.mjs'
const key='sms/marketing-v1.json'
export function audience(db,ids){return Object.keys(db.people).filter(p=>ids.includes(p)&&db.people[p].status==='yes')}
export function change(db,x,user){
 const at=new Date().toISOString(),log={at,user,action:x.action}
 const check=v=>{if(!v)throw Error('invalid')}
 const clean=(v,n=80)=>{check(typeof v==='string'&&v.length<=n);return v.trim()}
 if(x.action==='import'){
  const rows=clean(x.rows,180000).split(/\r?\n/).filter(s=>s.trim())
  check(rows.length&&rows.length<=2000)
  for(const row of rows){
   const [phone,city='',car='',date='',review='',extra]=row.split(/[,;\t]/)
   const p=phone.replace(/[ ()-]/g,'').replace(/^\+?995/,'')
   check(/^5\d{8}$/.test(p)&&extra===undefined&&['','review'].includes(review)&&(!date||/^\d{4}-\d\d-\d\d$/.test(date)))
   const old=db.people[p]||{status:'unknown'}
   db.people[p]={...old,review:!!(old.review||review),city:clean(city)||old.city||'',car:clean(car)||old.car||'',date:date||old.date||''}
  }
  log.count=rows.length
 }else if(x.action==='consent'){
  check(Object.hasOwn(db.people,x.phone)&&['yes','off'].includes(x.status))
  const proof=clean(x.proof,240)
  check(x.status==='off'||proof.length>=5)
  Object.assign(db.people[x.phone],{status:x.status,proof,at,user})
  Object.assign(log,{phone:x.phone,status:x.status,proof})
 }else if(x.action==='draft'){
  const body=clean(x.body,800),when=clean(x.when,16)
  check(body&&Array.isArray(x.ids)&&x.ids.length<=2000)
  const ids=audience(db,x.ids)
  check(ids.length===x.ids.length)
  check(!when||ids.length&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(when)&&Date.parse(when+':00+04:00')>Date.now())
  db.drafts.unshift({body,when,ids,at,user})
  log.count=ids.length
 }else check(false)
 db.audit.unshift(log)
 db.rev++
 check(Buffer.byteLength(JSON.stringify(db))<2500000)
 return db
}
export async function sms(req,res,path,auth,request,store={readJson,write}){
 const profile=await request('/studio/me')
 const user=!auth.lens&&profile.ok&&mailIdentity(await profile.json(),store.pins)
 if(path==='sms/access')return res.status(200).json({enabled:!!user})
 if(!user)return res.status(403).json({error:'forbidden'})
 if(path==='sms'&&req.method==='GET'){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'")
  return res.end(page())
 }
 if(path!=='sms/data'||!['GET','POST'].includes(req.method))return res.status(404).json({})
 const file=await store.readJson(key)
 const db=file?.body||{rev:0,people:{},drafts:[],audit:[]}
 if(req.method==='POST'){
  if(req.body?.rev!==db.rev)return res.status(409).json({})
  try{change(db,req.body,user)}catch{return res.status(400).json({})}
  try{await store.write(key,db,file?.etag)}catch{return res.status(409).json({})}
 }
 return res.status(200).json(db)
}
