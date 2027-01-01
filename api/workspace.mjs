import {sms} from '../lib/sms.mjs'
import {webhook} from '../lib/mail-hook.mjs'
import {mailbox,ingestEvent} from '../lib/mail-preview.mjs'
import {teamPage} from '../lib/team-page.mjs'
import {screen} from '../lib/login-view.mjs'
import {emailLogin,finishInvitation,passwordLogin} from '../lib/admin-mail.mjs'
import {randomBytes} from 'node:crypto'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {live,sign} from '../lib/production.mjs'
import {callPrivate,digest,source} from '../lib/workspace-service.mjs'
import {rewriteHTML} from '../lib/workspace-view.mjs'
import {batchPayments,bulkJournalPage} from '../lib/journal-bulk.mjs'
import {journalPage,journalResponse,recordPayment} from '../lib/journal-payments.mjs'

const startCookie='__Host-moa_start',sessionCookie='__Host-moa_session'
const nonce=()=>randomBytes(32).toString('hex')
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const cookie=(name,value,seconds)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds
const fail=(res,status,error)=>res.status(status).json({error})
const go=(res,url)=>{res.setHeader('Location',url);res.status(303).end()}
const pages=['sms','mail','mail-preview','team','home','orders','cashflow','templates','site-statistics','preview','published-view']
const destination=path=>'/admin'+(path==='home'?'':'/'+path)
function notice(res,status,message){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; manifest-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'")
 res.status(status).end('<!doctype html><html lang="ka"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Moarge Workflow</title><meta name="apple-mobile-web-app-title" content="Moarge Workflow"><link rel="icon" type="image/png" sizes="64x64" href="/admin/moarge-workflow-64.png"><link rel="apple-touch-icon" sizes="180x180" href="/admin/moarge-admin-180.png"><link rel="manifest" href="/admin/app.webmanifest"><style>body{font:16px/1.7 system-ui;color:#152445;background:#eff4ff;display:grid;place-items:center;min-height:90vh}main{max-width:390px;padding:32px;background:#fff;border-radius:22px}h1{font-size:22px}a{background:#1954ed;color:white;display:inline-block;text-decoration:none;padding:12px 22px;border-radius:13px}/* MOARGE WHITE */body{background:#F5F7F9;color:#0D192B;--blue:#0D1726;--soft:#FFF8D6;--line:#DEE4EA;--muted:#465569}button.primary,.btn.primary,.primary{background:#FFDA17!important;color:#0D1726!important;border-color:#FFDA17!important}nav .active{background:#0D1726;color:white}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #645500;outline-offset:2px}</style><main><b>MOARGE</b><h1>მართვის პანელი</h1><p>'+message+'</p><a href="/admin">'+(status===403?'პანელზე დაბრუნება':'შესვლა')+'</a></main></html>')
}
function start(res,host,path,query){
 const verifier=nonce(),challenge=digest(verifier),until=Date.now()+600000
 const sig=sign('start',JSON.stringify([host,challenge,until])).toString('hex')
 const dest=Buffer.from(destination(path)+query).toString('base64url')
 res.setHeader('Set-Cookie',[cookie(startCookie,verifier+'.'+dest,600),cookie(sessionCookie,'',0)])
 go(res,source+'/workspace-start?'+new URLSearchParams({web:host,challenge,until,sig}))
}
async function finish(res,host,start,ref){
 const [verifier,next]=(start||'').split('.')
 if(!valid(verifier)||!valid(ref)||!next)return notice(res,401,'შესვლის დრო ამოიწურა. სცადეთ ხელახლა.')
 const dest=Buffer.from(next,'base64url').toString()
 if(!/^\/admin(?:\/(?:home|orders|templates|cashflow|site-statistics|preview|published-view))?(?:\?[^\r\n#]*)?$/.test(dest))return fail(res,400,'invalid')
 const session=nonce()
 const reply=await callPrivate({action:'redeem',host,ticket:ref,verifier,session:digest(session)})
 if(!reply.ok||!(await reply.json()).ok)return notice(res,401,'ანგარიშის დადასტურება ვერ მოხერხდა. სცადეთ ხელახლა.')
 res.setHeader('Set-Cookie',[cookie(startCookie,'',0),cookie(sessionCookie,session,28800),cookie('moarge_test_view','',0)])
 go(res,dest)
}
function payload(req,part){
 if(req.method==='GET')return Buffer.alloc(0)
 const mime=(req.headers['content-type']||'').split(';')[0].trim().toLowerCase()
 if(part)return mime==='application/octet-stream'&&Buffer.isBuffer(req.body)?req.body:null
 if(mime!=='application/json')return null
 return Buffer.from(typeof req.body==='string'?req.body:JSON.stringify(req.body??{}))
}
async function respond(res,upstream,path){
 const type=upstream.headers.get('content-type')||'application/octet-stream'
 const isHtml=type.startsWith('text/html')
 if(isHtml&&!pages.includes(path))return fail(res,502,'unavailable')
 for(const key of ['content-type','content-disposition','content-security-policy','cross-origin-resource-policy']){
  const value=upstream.headers.get(key)
  if(value)res.setHeader(key,key==='content-security-policy'&&isHtml&&pages.includes(path)?value+"; manifest-src 'self'":value)
 }
 if(path==='studio/lens'&&upstream.ok){
  const selected=/^(editor|branch|viewer|off)$/.exec(upstream.headers.get('x-moarge-lens')||'')?.[1]
  if(!selected)return fail(res,502,'lens')
  res.setHeader('Set-Cookie',cookie('moarge_test_view',selected,selected==='off'?0:1800))
 }
 res.statusCode=upstream.status
 if(isHtml){
  if(!upstream.headers.has('content-security-policy'))return notice(res,503,'სერვერთან კავშირი დროებით შეწყდა.')
  const html=journalPage(await upstream.text(),path)
  return res.end(rewriteHTML(path==='orders'?bulkJournalPage(html):html,['preview','published-view'].includes(path)))
 }
 if(upstream.body)await pipeline(Readable.fromWeb(upstream.body),res)
 else res.end()
}
// This one public route exposes a fixed allowlist of card contact fields only.
const publicCardOrigin='https://moarge-cotne.upliftingvole129.chatgpt.site'
const publicCardFields={alex:['name','phone','recipient','personalBog','personalTbc','businessBog','businessTbc','website','facebook','instagram','tiktok','review'],cotne:['name','phone','recipient','bog','tbc','website','facebook','instagram','tiktok','review'],giorgi:['name','role','phone','email','website','facebook','instagram','tiktok','review','corporate']}
const vcfEscape=value=>String(value).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,')
function vcfFold(line){
 let chunks=[],part='',bytes=0
 for(const ch of line){
  const n=Buffer.byteLength(ch)
  if(bytes+n>75){chunks.push(part);part=' ';bytes=1}
  part+=ch;bytes+=n
 }
 chunks.push(part)
 return chunks.join('\r\n')
}
// The projection is deliberately explicit: even if the private server added fields later,
// no internal IDs, metadata, credentials or other data can escape through this route.
export async function publicCard(req,res,host,params,read=callPrivate){
 const origin=req.headers.origin
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Vary','Origin')
 res.setHeader('Cross-Origin-Resource-Policy','cross-origin')
 if(origin!==undefined&&origin!==publicCardOrigin)return fail(res,403,'forbidden')
 if(origin===publicCardOrigin){
  res.setHeader('Access-Control-Allow-Origin',publicCardOrigin)
  res.setHeader('Access-Control-Allow-Methods','GET, HEAD, OPTIONS')
 }
 if(req.method==='OPTIONS')return origin===publicCardOrigin?res.status(204).end():fail(res,403,'forbidden')
 if(!['GET','HEAD'].includes(req.method))return fail(res,405,'method')
 if(Object.keys(params).some(k=>!['format','card'].includes(k))||params.format!==undefined&&!['json','vcf'].includes(params.format)||params.card!==undefined&&!['cotne','giorgi','alex'].includes(params.card))return fail(res,400,'invalid')
 try{
  const kind=params.card||'cotne',fields=publicCardFields[kind]
  const reply=await read({host,action:'public-card',...(kind!=='cotne'?{card:kind}:{})})
  if(!reply.ok)throw Error('unavailable')
  const value=await reply.json(),card=Object.fromEntries(fields.map(k=>[k,value?.[k]]))
  if(fields.some(k=>typeof card[k]!=='string'||!card[k]||card[k].length>500||/[\x00-\x1f\x7f]/.test(card[k]))||!/^\+[1-9]\d{7,14}$/.test(card.phone))throw Error('invalid')
  if(params.format==='vcf'){
   const names=card.name.trim().split(/ +/),family=names.length>1?names.pop():'',given=names.join(' ')
   const body=['BEGIN:VCARD','VERSION:3.0','N:'+vcfEscape(family)+';'+vcfEscape(given)+';;;','FN:'+vcfEscape(card.name),'ORG:MOARGE',...(kind==='giorgi'?['TITLE:'+vcfEscape(card.role),'EMAIL;TYPE=INTERNET,WORK:'+vcfEscape(card.email)]:[]),'TEL;TYPE=CELL,VOICE:'+vcfEscape(card.phone),'URL:'+vcfEscape(card.website),'END:VCARD'].map(vcfFold).join('\r\n')+'\r\n'
   res.setHeader('Content-Type','text/vcard; charset=utf-8')
   res.setHeader('Content-Disposition','attachment; filename="moarge.vcf"')
   return res.status(200).end(req.method==='HEAD'?undefined:body)
  }
  if(req.method==='HEAD'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.status(200).end()}
  return res.status(200).json(card)
 }catch{return fail(res,503,'unavailable')}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 res.setHeader('X-Content-Type-Options','nosniff')
 const host='https://'+req.headers.host
 if(!live()||!['https://moarge.ge','https://www.moarge.ge'].includes(host))return fail(res,404,'missing')
 const {__work:route,...params}=req.query
 if(typeof route!=='string'||!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(route)||route.includes('..')||route.length>160)return fail(res,404,'missing')
 const get=req.method==='GET',path=route
 if(path==='card-public')return publicCard(req,res,host,params)
 if(path==='inbound'){
  if(req.headers.origin||req.headers['sec-fetch-site'])return fail(res,403,'forbidden')
  try{return await webhook(req,res,ingestEvent)}catch{return fail(res,503,'retry')}
 }
 const headers=req.headers,jar=req.cookies||{}
 if(!get&&(headers.origin!==host||(headers['sec-fetch-site']&&headers['sec-fetch-site']!=='same-origin')))return fail(res,403,'forbidden')
 const query=new URLSearchParams()
 for(const [key,value] of Object.entries(params))for(const item of [].concat(value))query.append(key,item)
 const search=query.size?'?'+query:''
 if(search.length>1700)return fail(res,400,'invalid')
 const page=get&&pages.includes(path)
 try{
  if(get&&path==='register')return screen(res,'request')
  if(get&&path==='set-password')return screen(res,valid(jar[sessionCookie])?'setup':'request')
  if(req.method==='POST'&&['password','set-password'].includes(path))return await passwordLogin(req,res,host,path)
  if(get&&path==='login')return screen(res)
  if(get&&path==='verify')return screen(res,jar['__Host-moa_mail']?'code':'email')
  if(req.method==='POST'&&['send-code','verify-code'].includes(path))return await emailLogin(req,res,host,path)
  if(get&&path==='recovery')return start(res,host,'home','')
  if(get&&path==='finish')return await finish(res,host,jar[startCookie],params.ref)
  if(get&&path==='signed-out')return screen(res,'logout')
  if(get&&path==='site'){
   const section=['classic','rubber','business','eva','gallery','contact'].includes(params.page)?params.page:''
   query.delete('page')
   return go(res,'https://www.moarge.ge/'+(section?section+'/':'')+(query.size?'?'+query:''))
  }
  if(!valid(jar[sessionCookie]))return page?screen(res):fail(res,401,'expired')
  const auth={host,session:digest(jar[sessionCookie]),lens:jar.moarge_test_view||''}
  if(req.method==='POST'&&path==='logout'){
   const result=await callPrivate({...auth,action:'logout'})
   if(!result.ok)return fail(res,503,'unavailable')
   res.setHeader('Set-Cookie',[cookie(startCookie,'',0),cookie(sessionCookie,'',0),cookie('moarge_test_view','',0),cookie('__Host-moa_mail','',0)])
   return res.status(200).json({ok:true})
  }
  if(path==='mail-preview'&&get)return go(res,'/admin/mail')
  if(path==='mail'||path.startsWith('mail/'))return await mailbox(req,res,path,auth,params,{screen,notice})
  if(get&&path==='team'){
   const who=await callPrivate({...auth,action:'request',path:'/studio/me',method:'GET'})
   if(who.status===401)return screen(res)
   if(!who.ok||!(await who.json()).a?.space)return notice(res,403,'გუნდის სივრცეზე წვდომა არ გაქვს.')
   return teamPage(res)
  }
  const part=path==='media-part'&&req.method==='POST',body=payload(req,part)
  if(!body)return fail(res,415,'invalid')
  if(body.length>3200000)return fail(res,413,'large')
  if(path==='studio/confirm')return fail(res,410,'retired')
  const request=(route,method='GET',data)=>callPrivate({...auth,action:'request',path:route,method},data)
  if(['sms','sms/data','sms/access'].includes(path))return await sms(req,res,path,auth,request)
  if(path==='order-payment'||path==='order-payments'){
   if(req.method!=='POST')return fail(res,405,'method')
   if(body.length>(path==='order-payments'?2048:1024))return fail(res,413,'large')
   let data
   try{data=JSON.parse(body.toString())}catch{return fail(res,400,'invalid')}
   const save=path==='order-payments'?batchPayments:recordPayment
   return await respond(res,await save(data,request),path)
  }
  const job=part?{action:'part',file:params.file,mime:params.mime,index:Number(params.index),total:Number(params.total)}:
   {action:'request',path:(path==='home'?'/admin':'/'+path)+search,method:req.method}
  const reply=await callPrivate({...job,...auth},body)
  if(path==='home'&&get&&reply.ok&&reply.headers.get('x-team-only')==='1')return go(res,'/admin/team')
  if(page&&[401,403].includes(reply.status)){
   await reply.body?.cancel()
   if(reply.status===401)return screen(res)
   return notice(res,403,'ამ განყოფილებაზე წვდომა არ გაქვთ. ხელმისაწვდომი ფუნქციების სანახავად დაბრუნდით პანელში.')
  }
  if(req.method==='POST'&&path==='studio/team'&&reply.ok)return await finishInvitation(reply,res)
  return await respond(res,get?await journalResponse(path,reply,request):reply,path)
 }catch{
  if(res.headersSent)return res.end()
  return page||['finish','send-code','verify-code','password','set-password'].includes(path)?notice(res,503,'სერვერი დროებით მიუწვდომელია. სცადეთ ხელახლა.'):fail(res,503,'unavailable')
 }
}
