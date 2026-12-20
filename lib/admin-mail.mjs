import {scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import {randomBytes,randomInt} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {live,sign} from './production.mjs'
import {callPrivate,digest} from './workspace-service.mjs'
import {screen,passwordMinimum} from './login-view.mjs'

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
  subject='Moarge Workflow — შესვლის კოდი'
  text='შენი ერთჯერადი კოდია '+code+'\n\nგამოიყენე კოდი იმავე მოწყობილობაზე, რომელზეც მოითხოვე. კოდი მოქმედებს 10 წუთი.\n\nარავის გაუზიარო კოდი. თუ შესვლა არ მოგითხოვია, უგულებელყავი ეს წერილი.\n\nMoarge Workflow'
 }else if(kind==='invite'){
  subject='მოწვევა Moarge Workflow-ში'
  text='გამარჯობა!\n\nმიგიწვიეს Moarge Workflow-ში.\n\n1. გახსენი https://moarge.ge/admin/register\n2. მიუთითე ელფოსტა, რომელზეც ეს მოწვევა მიიღე.\n3. შეიყვანე იმავე მისამართზე მიღებული ერთჯერადი კოდი და დააყენე პირადი პაროლი.\n\nთუ მოწვევას არ ელოდი, უგულებელყავი ეს წერილი.\n\nMOARGE'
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
 return sendTo(res,fields.setup==='yes'?'/admin/set-password':'/admin')
}
// Only derived proofs leave this process. Never log form fields or provider responses.
const derive=promisify(scrypt)
export async function passwordProof(password,salt){
 if(!/^[a-f0-9]{64}$/.test(salt))throw Error('unavailable')
 const hash=await derive(password.normalize('NFC'),Buffer.from(salt,'hex'),32,{N:32768,r:8,p:3,maxmem:64*1024*1024})
 try{return typed('password-v1',hash.toString('hex'))}finally{hash.fill(0)}
}
export async function passwordLogin(req,res,host,mode,invoke=callPrivate){
 const setting=mode==='set-password'
 const form=bodyFields(req),remember=form.remember==='yes'
 const email=entry(form.email).toLowerCase()
 const password=typeof form.password==='string'?form.password.normalize('NFC'):''
 if([...password].length<passwordMinimum||password.length>256||!password.trim())
  return screen(res,setting?'setup':'email',`პაროლი უნდა შეიცავდეს ${passwordMinimum}-დან 256-მდე სიმბოლოს.`,400)
 if(setting&&/^(.)\1+$/u.test(password))return screen(res,'setup','პაროლისთვის გამოიყენე განსხვავებული სიმბოლოები.',400)
 if(setting&&password!==String(form.repeat||'').normalize('NFC'))return screen(res,'setup','პაროლები ერთმანეთს არ ემთხვევა.',400)
 const network=typed('mail-network',entry(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress).split(',')[0].trim())
 const previous=req.cookies?.[sessionCookie],raw=token(),next=digest(raw)
 const send=async(action,data,session=next)=>invoke({host,action,session},Buffer.from(JSON.stringify({network,...data})))
 const limited=()=>screen(res,'email','მცდელობების ლიმიტი ამოიწურა. სცადე 15 წუთში.',429)
 let result
 if(setting){
  if(!/^[a-f0-9]{64}$/.test(previous||''))return screen(res,'email','ახალი პაროლისთვის ჯერ დაადასტურე ელფოსტა.',401)
  const salt=token()
  result=await send('password-set',{next,remember,salt,proof:await passwordProof(password,salt)},digest(previous))
 }else{
  if(!addressOK(email))return screen(res,'email','გადაამოწმე ელფოსტა.',400)
  const prep=await send('password-salt',{email})
  if(prep.status===429)return limited()
  if(!prep.ok)throw Error('unavailable')
  const {salt}=await prep.json()
  result=await send('password-login',{email,salt,proof:await passwordProof(password,salt),remember})
 }
 if(result.status===429)return limited()
 if(result.status===401||result.status===403)return screen(res,'email',setting?'დადასტურების დრო ამოიწურა. მოითხოვე ახალი კოდი.':'ელფოსტა ან პაროლი არასწორია, ან წვდომა შეჩერებულია.',401)
 if(!result.ok||!(await result.json()).ok)throw Error('unavailable')
 res.setHeader('Set-Cookie',[cookie(emailCookie,'',0),cookie(sessionCookie,raw,remember?2592000:28800),cookie('moarge_test_view','',0),cookie('__Host-moa_start','',0)])
 return sendTo(res,'/admin')
}
