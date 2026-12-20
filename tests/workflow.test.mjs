import test from 'node:test'
import assert from 'node:assert/strict'
import {periodsOf} from '../api/cabinet-site-statistics.mjs'
import {screen} from '../lib/login-view.mjs'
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
test('six-character minimum for login and enrollment, recovery code unchanged',async()=>{
 process.env.MOARGE_ANALYTICS_BRIDGE_KEY=randomBytes(32).toString('hex')
 const res={setHeader(){},status(n){this.code=n;return this},end(html){this.html=html}}
 for(const mode of ['email','setup','code']){
  screen(res,mode)
  assert.equal((res.html.match(/minlength="6"/g)||[]).length,mode==='setup'?2:mode==='email'?1:0)
  if(mode==='code')assert.ok(res.html.includes('pattern="[0-9]{8}"'))
 }
 const req={body:{email:'member@example.test'},headers:{'content-type':'application/x-www-form-urlencoded'},cookies:{'__Host-moa_session':randomBytes(32).toString('hex')}}
 let saved
 const gateway=async({action},bytes)=>{
  const data=JSON.parse(bytes)
  if(action==='password-set')saved=data
  else if(action==='password-salt')return Response.json({salt:saved.salt})
  else {assert.equal(action,'password-login');assert.equal(data.proof,saved.proof)}
  return Response.json({ok:true})
 }
 for(const mode of ['set-password','password']){
  for(const short of ['აბგდე','abcd🔑','      ']){
   req.body.password=req.body.repeat=short
   await passwordLogin(req,res,'https://moarge.ge',mode,()=>assert.fail('invalid password forwarded'))
   assert.equal(res.code,400)
  }
  req.body.password=req.body.repeat='აბგდ12'
  await passwordLogin(req,res,'https://moarge.ge',mode,gateway)
  assert.equal(res.code,303)
 }
 req.body.password=req.body.repeat='111111'
 await passwordLogin(req,res,'https://moarge.ge','set-password',()=>assert.fail('uniform password forwarded'))
 assert.equal(res.code,400)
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
