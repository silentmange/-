import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomBytes} from 'node:crypto'
import {registerHooks} from 'node:module'

// Use a synthetic cache. No real analytics, user session or external connection.
const url=new URL('../api/cabinet-site-statistics.mjs',import.meta.url).href
const mock=`
 export async function readJson(){
  return {body:Object.fromEntries([1,7,30].map(n=>[n,{visits:n,pageViews:2*n}]))}
 }
 export async function saveWindow(){throw Error('not expected')}
`
const hook=registerHooks({
 resolve(specifier,context,next){
  if(context.parentURL===url&&specifier==='../lib/production.mjs'){
   return {url:'data:text/javascript,'+encodeURIComponent(mock),shortCircuit:true}
  }
  return next(specifier,context)
 }
})
const {default:handler}=await import(url)
hook.deregister()
const key=randomBytes(32)
process.env.MOARGE_ANALYTICS_BRIDGE_KEY=key.toString('hex')
process.env.MOARGE_WEB_ANALYTICS_READ_TOKEN='fixture'
function ticket(days,ttl=60){
 const value=days+'.'+(Math.floor(Date.now()/1000)+ttl)
 return 'Bearer '+value+'.'+createHmac('sha256',key).update('moarge-site-stats-v1:'+value).digest('hex')
}
const local={host:'www.moarge.ge','sec-fetch-site':'same-origin','sec-fetch-mode':'cors'}
async function call(days,headers,method='GET'){
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(body){this.body=body},end(){}}
 await handler({method,headers,url:'/api/cabinet-site-statistics?days='+days},res)
 assert.equal(res.headers['Cache-Control'],'private, no-store')
 return res
}
test('www dashboard and all three visitor periods work without an Origin on same-origin GET',async()=>{
 for(const days of [1,7,30]){
  const r=await call(days,{...local,authorization:ticket(days)})
  assert.equal(r.code,200)
  assert.deepEqual(r.body,{visits:days,pageViews:days*2})
  assert.equal(r.headers['Access-Control-Allow-Origin'],undefined)
 }
})
test('cross-origin admin still requires an allowed Origin and supports preflight',async()=>{
 for(const origin of ['https://moarge.ge','https://www.moarge.ge']){
  const headers={host:local.host,origin,'sec-fetch-site':'same-site'}
  const preflight=await call(7,headers,'OPTIONS')
  assert.equal(preflight.code,204)
  assert.equal(preflight.headers['Access-Control-Allow-Origin'],origin)
  assert.equal(preflight.headers['Access-Control-Allow-Headers'],'Authorization')
  assert.equal((await call(7,{...headers,authorization:ticket(7)})).code,200)
  assert.equal((await call(7,headers)).code,403)
 }
})
test('missing, expired, malformed and wrong-period permissions are denied',async()=>{
 for(const authorization of [undefined,'Bearer invalid',ticket(1),ticket(7,-1),ticket(7,240)]){
  assert.equal((await call(7,{...local,authorization})).code,403)
 }
 assert.equal((await call(9,{...local,authorization:ticket(7)})).code,400)
})
test('no Origin fallback for foreign origins or ambiguous and non-GET requests',async()=>{
 for(const hints of [{origin:'null'},{origin:''},{origin:'https://other.example'},{host:'other.example'},
  {'sec-fetch-site':'same-site'},{'sec-fetch-site':'cross-site'},{'sec-fetch-site':undefined}]){
  const r=await call(7,{...local,authorization:ticket(7),...hints})
  assert.equal(r.code,403)
  assert.equal(r.headers['Access-Control-Allow-Origin'],undefined)
 }
 for(const method of ['OPTIONS','POST'])assert.equal((await call(7,{...local,authorization:ticket(7)},method)).code,403)
})
