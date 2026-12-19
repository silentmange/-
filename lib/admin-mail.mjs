import {randomBytes,randomInt} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {live,sign} from './production.mjs'
import {callPrivate,digest} from './workspace-service.mjs'
import {screen} from './login-view.mjs'

const token=()=>randomBytes(32).toString('hex')
const emailCookie='__Host-moa_mail',sessionCookie='__Host-moa_session'
const cookie=(name,value,age)=>name+'='+value+'; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax; Path=/'
const typed=(type,data)=>sign(type,JSON.stringify(data)).toString('hex')
const sendTo=async(res,path)=>{res.setHeader('Location',path);res.status(303).end()}
const entry=value=>typeof value==='string'?value.trim():''
const addressOK=v=>v.length<=254&&/^[a-z0-9_+.'%-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(v)&&!v.includes('..')
const bodyFields=req=>{
 const type=(req.headers['content-type']||'').split(';')[0]
 if(type!=='application/x-www-form-urlencoded'||Number(req.headers['content-length'])>2000)return {}
 const data=req.body
 if(typeof data==='string'||Buffer.isBuffer(data))return Object.fromEntries(new URLSearchParams(data.toString()))
 return data||{}
}
export const mailConfigured=()=>live()&&!!process.env.RESEND_API_KEY&&process.env.RESEND_EMAIL_DOMAIN==='auth.moarge.ge'
const timeout=()=>AbortSignal.timeout(7500)
// Only pre-defined transactional emails to addresses approved by staff checks.
export async function sendEmail(to,kind,id,code){
 if(!mailConfigured()||!addressOK(to)||!id)return false
 let subject,text
 if(kind==='code'&&/^\d{8}$/.test(code)){
  subject='Moarge Admin — შესვლის კოდი'
  text='შენი ერთჯერადი კოდია '+code+'\n\nგამოიყენე კოდი იმავე მოწყობილობაზე, რომელზეც მოითხოვე. კოდი მოქმედებს 10 წუთი.\n\nარავის გაუზიარო კოდი. თუ შესვლა არ მოგითხოვია, უგულებელყავი ეს წერილი.\n\nMoarge Admin'
 }else if(kind==='invite'){
  subject='მოწვევა Moarge Admin-ში'
  text='გამარჯობა!\n\nმიგიწვიეს MOARGE-ის მართვის პანელში.\n\n1. გახსენი https://moarge.ge/admin\n2. მიუთითე ელფოსტა, რომელზეც ეს მოწვევა მიიღე.\n3. შეიყვანე იმავე მისამართზე მიღებული ერთჯერადი კოდი.\n\nთუ მოწვევას არ ელოდი, უგულებელყავი ეს წერილი.\n\nMOARGE'
 }else if(kind==='check'){
  subject='Moarge Admin — ფოსტის შემოწმება'
  text='ეს არის MOARGE-ის მართვის პანელის სატესტო წერილი. გაგზავნა მოწმდება ელფოსტით შესვლის ჩართვამდე. პასუხი საჭირო არ არის.'
 }else return false
 try{
  const response=await fetch('https://api.resend.com/emails',{
   method:'POST',redirect:'error',cache:'no-store',signal:timeout(),
   headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'moarge-'+kind+'-'+id},
   body:JSON.stringify({from:'Moarge Admin <admin@auth.moarge.ge>',to:[to],subject,text})})
  return response.ok&&!!(await response.json()).id
 }catch{return false}
}
export async function finishInvitation(response,res){
 const info=await response.json()
 if(!info.invitation)return res.status(200).json({ok:!!info.ok})
 const {email,id}=info.invitation
 const sent=await sendEmail(email,'invite',id)
 return res.status(200).json({ok:true,sent})
}
export async function emailLogin(req,res,host,action,invoke=callPrivate,deliver=sendEmail){
 const started=Date.now()
 if(!mailConfigured())return screen(res,'email','ელფოსტით შესვლა დროებით მიუწვდომელია. სცადე მოგვიანებით.',503)
 const network=typed('mail-network',entry(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress).split(',')[0].trim())
 const fields=bodyFields(req)
 const issue=action==='send-code'
 const raw=issue?token():req.cookies?.[emailCookie]
 if(!raw||!/^[a-f0-9]{64}$/.test(raw))return screen(res,'email','შესვლის დრო ამოიწურა. მოითხოვე ახალი კოდი.',401)
 const ticket=digest(raw)
 const code=issue?String(randomInt(100000000)).padStart(8,'0'):entry(fields.code)
 const proof=typed('login-code',[host,ticket,code])
 const request=async(op,details,session)=>{
  const result=await invoke({host,session,action:op},Buffer.from(JSON.stringify({ticket,network,...details})))
  if(result.status===401)return {ok:false}
  if(!result.ok)throw Error('unavailable')
  return result.json()
 }
 if(issue){
  const email=entry(fields.email).toLowerCase()
  if(!addressOK(email))return screen(res,'email','შეიყვანე ელფოსტა სწორად.',400)
  const issued=await request('mail-request',{email,proof})
  if(issued.send&&!await deliver(email,'code',ticket,code))await request('mail-delivery-failed',{})
  // Same status, destination, minimum delay and cookie shape for unknown, disabled or rate-limited accounts.
  await wait(Math.max(0,1500+randomInt(300)-(Date.now()-started)))
  res.setHeader('Set-Cookie',cookie(emailCookie,raw,600))
  return sendTo(res,'/admin/verify')
 }
 if(!/^\d{8}$/.test(code))return screen(res,'code','შეიყვანე რვანიშნა კოდი.',400)
 const session=token()
 const checked=await request('mail-verify',{proof},digest(session))
 if(!checked.ok)return screen(res,'code','კოდი არასწორია ან ვადა გაუვიდა. ხუთი მცდელობის შემდეგ მოითხოვე ახალი კოდი.',401)
 res.setHeader('Set-Cookie',[cookie(emailCookie,'',0),cookie(sessionCookie,session,28800),cookie('moarge_test_view','',0),cookie('__Host-moa_start','',0)])
 return sendTo(res,'/admin')
}
