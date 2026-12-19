import test from 'node:test'
import assert from 'node:assert/strict'
import {periodsOf} from '../api/cabinet-site-statistics.mjs'
import {passwordLogin} from '../lib/admin-mail.mjs'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
test('analytics rollup shares a cutoff, sums duplicate routes and includes product pages',()=>{
 const one=(requestPath,count)=>({dimensions:{requestPath},count,sum:{visits:count-1}})
 const p=periodsOf({window0:[one('/business',11),one('/business/',4)],window1:[one('/gallery/',7),one('/business/index.html',2)],window2:[one('/',6)]},Date.now())
 assert.equal(p[7].pages[0].pageViews,17)
 assert.equal(p[30].pageViews,30)
 assert.equal(p[30].visits,25)
 assert.equal(p[1].until,p[30].until)
 assert.throws(()=>periodsOf({window0:[]},Date.now()))
})
test('only Tbilisi uses the requested pin, Gori keeps its location',()=>{
 for(const name of ['fit/ui.js','fit/content-ui.js','business/index.html','lib/presentation.json'])assert.match(readFileSync(name,'utf8'),/maps\.app\.goo\.gl\/L1RBS76tz64ihZfaA/)
 assert.match(readFileSync('fit/sections.js','utf8'),/ChIJ-dSzTAyfREARL8-7lpb_owU/)
})
test('password creation and remembering device, raw secrets never leave web server',async()=>{
 process.env.MOARGE_ANALYTICS_BRIDGE_KEY=randomBytes(32).toString('hex')
 const res={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},end(){}}
 const x={email:'fixture@example.test',password:'a long phrase for a fixture',remember:'yes'}
 const req={body:{...x,repeat:x.password},headers:{'content-type':'application/x-www-form-urlencoded'},cookies:{'__Host-moa_session':randomBytes(32).toString('hex')}}
 let saved
 const gateway=async({action},bytes)=>{
  const data=JSON.parse(bytes)
  assert.ok(!bytes.toString().includes(x.password))
  if(action==='password-set')saved=data
  if(action==='password-salt')return Response.json({salt:saved.salt})
  if(action==='password-login'&&data.proof!==saved.proof)return Response.json({}, {status:401})
  return Response.json({ok:true})
 }
 for(const mode of ['set-password','password']){
  await passwordLogin(req,res,'https://moarge.ge',mode,gateway)
  assert.equal(res.code,303)
  assert.ok(res['Set-Cookie'][1].includes('Max-Age=2592000; Secure; HttpOnly; SameSite=Lax'))
 }
 req.body.password+='bad'
 await passwordLogin(req,res,'https://moarge.ge','password',gateway)
 assert.equal(res.code,401)
})
