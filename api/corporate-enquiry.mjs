import {claimLead,live} from '../lib/production.mjs'
import {checkBotId} from 'botid/server'
import {validateRequest} from '../lib/corporate-prices.mjs'

const hosts = new Set(['moarge.ge','www.moarge.ge'])
const methods = {invoice:'ინვოისი',vat:'დღგ-ის ანგარიშ-ფაქტურა',deferred:'გადახდის გადავადება'}
const coverage = {cabin:'სალონი',boot:'საბარგული',both:'სალონი და საბარგული'}
const logo = {emblem:'ავტომარკის ემბლემა',company:'კომპანიის ლოგო'}
const clean = s => s.replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim()

function config(env) {
  const token = env.MOARGE_CORPORATE_BOT_TOKEN?.trim()
  const chat = env.MOARGE_CORPORATE_CHAT_ID?.trim()
  const topic = env.MOARGE_CORPORATE_TOPIC_ID?.trim()
  if (!/^\d{5,20}:[\w-]{20,100}$/.test(token || '') || !/^-\d{5,19}$/.test(chat || '') ||
      (topic && (!/^\d+$/.test(topic) || !Number.isSafeInteger(Number(topic))))) return null
  return {token,chat,topic}
}

function payload(body) {
  if (typeof body === 'string') {
    if (body.length > 20000) throw Error('size')
    body = JSON.parse(body)
  }
  if (!body || JSON.stringify(body).length > 20000 ||
      typeof body.notes !== 'string' || body.notes.length > 650 ||
      !Array.isArray(body.options) || body.options.length > 3 ||
      body.options.some(o => !Object.hasOwn(methods,o))) throw Error('fields')
  const v = validateRequest(body)
  const name = clean(body.name)
  if (!name) throw Error('name')
  const lines = [
    '📩 ახალი კორპორატიული მოთხოვნა · moarge.ge',
    v.sample ? 'ტიპი: საცდელი კომპლექტი' : 'ტიპი: პარტიის ფასი',
    'სახელი: '+name, 'ტელეფონი: '+body.phone.trim(), '',
    ...v.rows.map((row,i) => (i+1)+'. '+[
      clean(body.rows[i].model),row.year,row.material,coverage[row.kit],
      row.qty+' ც.',logo[row.logo],row.heel && 'მძღოლის საქუსლე'
    ].filter(Boolean).join(' · ')),
    'სულ: '+v.rows.reduce((n,row)=>n+row.qty,0)+' კომპლექტი'
  ]
  if (body.options.length) lines.push('გადახდა: '+[...new Set(body.options)].map(o=>methods[o]).join(', '))
  if (clean(body.notes)) lines.push('შენიშვნა: '+clean(body.notes))
  return {message:lines.join('\n')}
}

const verifyClient=req=>checkBotId({developmentOptions:{isDevelopment:false},advancedOptions:{headers:req.headers,checkLevel:'basic',extraAllowedHosts:[...hosts]}})

export function createHandler({env=process.env, send=globalThis.fetch, verify=verifyClient}={}) {
  return async (req,res)=>{
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Robots-Tag','noindex')
    const cfg = config(env)
    if(req.method==='GET')return res.status(200).json({enabled:!!cfg})
    if(req.method!=='POST')return res.status(405).end()
    const origin = req.headers.origin
    if(![...hosts].some(host=>'https://'+host===origin) ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin'))return res.status(403).end()
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(415).end()
    if(Number(req.headers['content-length'])>64000)return res.status(413).end()
    if(!cfg)return res.status(503).json({status:'unavailable'})
    let data
    try{data=payload(req.body)}catch{return res.status(400).json({status:'invalid'})}
    try{
      const verdict = await verify(req)
      if(verdict.isBot!==false || verdict.isHuman!==true || verdict.isVerifiedBot || verdict.bypassed)
        return res.status(422).json({status:'verification_required'})
    }catch{return res.status(503).json({status:'unavailable'})}
    const id=req.headers['x-moarge-submission']
    let claim
    if(live()&&typeof id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)){
      try{
        claim=await claimLead(id,typeof req.body==='string'?JSON.parse(req.body):req.body,data.message)
        if(claim.previous)return claim.previous==='sent'?res.status(200).json({status:'sent'}):res.status(409).json({status:'not_confirmed'})
      }catch{return res.status(503).json({status:'unavailable'})}
    }
    const finish=async(code,status)=>{
      if(claim)try{await claim.finish(status)}catch{console.error('Corporate inbox write failed')}
      return res.status(code).json({status})
    }
    const address={chat_id:cfg.chat}
    if(cfg.topic)address.message_thread_id=Number(cfg.topic)
    let method='sendMessage', headers={'Content-Type':'application/json'}
    let body=JSON.stringify({...address,text:data.message,protect_content:true,link_preview_options:{is_disabled:true}})
    if(data.message.length>3800){
      method='sendDocument'
      headers=undefined
      body=new FormData()
      for(const [key,value] of Object.entries(address))body.set(key,String(value))
      body.set('caption','📩 ახალი კორპორატიული მოთხოვნა · moarge.ge')
      body.set('protect_content','true')
      body.set('document',new Blob([data.message],{type:'text/plain;charset=UTF-8'}),'moarge-corporate-enquiry.txt')
    }
    try{
      const response=await send('https://api.telegram.org/bot'+cfg.token+'/'+method,{
        method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(6500)
      })
      const result=await response.json()
      if(!response.ok || !result.ok)return finish(response.status===429?429:502,'not_confirmed')
      if(String(result.result?.chat?.id)!==cfg.chat || !Number.isSafeInteger(result.result?.message_id))
        return finish(502,'not_confirmed')
      return finish(200,'sent')
    }catch{return finish(502,'not_confirmed')}
  }
}
export default createHandler()
