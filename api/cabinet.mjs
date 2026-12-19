import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto'
import {overview,ranges} from '../lib/overview.mjs'
import {hasPriceStorage,loadPrices,savePrices} from '../lib/price-store.mjs'
import {emptyPrices,validatePrices} from '../lib/corporate-prices.mjs'
const origin='https://www.moarge.ge'
const callback=origin+'/api/cabinet'
const {GOOGLE_CLIENT_ID:client_id, GOOGLE_CLIENT_SECRET:client_secret, OWNER_EMAIL, ORDERS_ID, MAIN_ID}=process.env
const bytes=()=>randomBytes(32).toString('base64url')
const hash=x=>createHash('sha256').update(x).digest()
function seal(value){
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',hash('session:'+client_secret),iv)
  const data=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url')
}
function unseal(cookie){
  try{
    const data=Buffer.from(cookie,'base64url')
    const cipher=createDecipheriv('aes-256-gcm',hash('session:'+client_secret),data.subarray(0,12))
    cipher.setAuthTag(data.subarray(12,28))
    const value=JSON.parse(Buffer.concat([cipher.update(data.subarray(28)),cipher.final()]))
    return value.until>Date.now()?value:null
  }catch{return null}
}
async function google(url,opts){
  const result=await fetch(url,{...opts,signal:AbortSignal.timeout(10000),redirect:'error'})
  if(!result.ok)throw Error('Google request failed')
  return result.json()
}
async function sheets(id,requested,headers){
  const params=new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE',dateTimeRenderOption:'SERIAL_NUMBER'})
  for(const range of requested)params.append('ranges',range)
  const response=await google('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(id)+'/values:batchGet?'+params,{headers})
  return response.valueRanges.map(v=>v.values)
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Robots-Tag','noindex')
  const cookie=(v,ttl)=>res.setHeader('Set-Cookie','__Host-moarge='+v+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+ttl)
  const redirect=to=>{res.writeHead(302,{Location:to});res.end()}
  const fail=code=>res.status(code).json({error:code})
  const params=new URL(req.url,origin).searchParams
  if(req.method==='POST'&&params.get('action')==='logout'&&req.headers.origin===origin){
    cookie('',0);return res.status(204).end()
  }
  const pricing=params.get('action')==='prices'
  if(req.method!=='GET'&&!(pricing&&req.method==='POST'))return fail(405)
  if(![client_id,client_secret,OWNER_EMAIL,ORDERS_ID,MAIN_ID].every(Boolean))return fail(503)
  const state=unseal(req.headers.cookie?.match(/(?:^|; )__Host-moarge=([^;]+)/)?.[1])
  try{
    if(pricing){
      if(!state?.token||state.email?.toLowerCase()!==OWNER_EMAIL.toLowerCase())return fail(401)
      if(req.method==='GET')return res.status(200).json(hasPriceStorage()?await loadPrices():{...emptyPrices(),storageReady:false})
      if(req.headers.origin!==origin)return fail(403)
      if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return fail(415)
      let prices
      try{prices=validatePrices(req.body)}catch{return fail(400)}
      await savePrices(prices)
      return res.status(200).json(prices)
    }
    if(params.get('action')==='login'){
      const nonce=bytes(),verifier=bytes()
      cookie(seal({nonce,verifier,until:Date.now()+600000}),600)
      return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({
        client_id,redirect_uri:callback,response_type:'code',state:nonce,
        code_challenge:hash(verifier).toString('base64url'),code_challenge_method:'S256',
        scope:'openid email https://www.googleapis.com/auth/spreadsheets.readonly',prompt:'select_account'
      }))
    }
    if(params.has('code')){
      if(!state?.nonce||params.get('state')!==state.nonce)return fail(403)
      cookie('',0)
      const token=await google('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
        client_id,client_secret,grant_type:'authorization_code',redirect_uri:callback,code:params.get('code'),code_verifier:state.verifier
      })})
      const user=await google('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token}})
      if(user.email_verified!==true||user.email?.toLowerCase()!==OWNER_EMAIL.toLowerCase())return fail(403)
      const ttl=Math.min(3000,token.expires_in-60)
      cookie(seal({email:user.email,token:token.access_token,until:Date.now()+ttl*1000}),ttl)
      return redirect('/cabinet/')
    }
    if(!state?.token||state.email?.toLowerCase()!==OWNER_EMAIL.toLowerCase())return fail(401)
    const month=params.get('month')||'2026-12'
    if(!/^2026-(0[1-9]|1[012])$/.test(month))return fail(400)
    const headers={Authorization:'Bearer '+state.token}
    const [orders,cash]=await Promise.all([
      sheets(ORDERS_ID,ranges(+month.slice(-2)),headers),
      sheets(MAIN_ID,["'2025-2026'!B2:L","'2025-2026'!H1:H2"],headers)
    ])
    res.status(200).json(overview(month,...orders,...cash))
  }catch{return fail(502)}
}
