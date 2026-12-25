import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomBytes} from 'node:crypto'
import {authenticate,receipt} from '../lib/production.mjs'
import {render} from '../api/site.mjs'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('lib/presentation.json'))
test('published blocks and escaped SEO, time and city scoping',()=>{
 const home=structuredClone(data.home)
 home.ka.title='MOARGE </title><script>alert(1)</script>'
 const promo={blocks:[{city:'tbilisi',ka:{title:'SALE'},start:'2026-12-01T10:00',end:'2026-12-01T11:00'}]}
 const releases={home:{body:home},promo:{body:promo}}
 const get=(city='tbilisi',now='2026-12-01T10:30')=>render('home','ka',city,releases,now)
 assert.match(get(),/SALE/)
 assert.doesNotMatch(get('gori'),/SALE/)
 assert.doesNotMatch(get('tbilisi','2026-12-01T11:00'),/SALE/)
 assert.doesNotMatch(get(),/<script>alert/)
 assert.equal(render('home','ka','tbilisi',{}),readFileSync('index.html','utf8'))
 for(const section of ['home','business','eva','classic','rubber','gallery','contact'])assert.match(render(section,'en','gori',releases),/window.__moargeSite/)
 assert.match(render('business','ka','tbilisi',{}),/moarge-web-analytics/)
})
test('only active, unmodified requests are valid',()=>{
 const raw=randomBytes(32)
 process.env.MOARGE_ANALYTICS_BRIDGE_KEY=raw.toString('hex')
 const create=until=>{
  const payload=JSON.stringify({mode:'inbox',until})
  return {payload,signature:createHmac('sha256',raw).update('moarge-content-v1:request:'+payload).digest('hex')}
 }
 const msg=create(Date.now()+120000)
 assert.equal(authenticate(msg).mode,'inbox')
 assert.ok(!authenticate({...msg,payload:msg.payload+' '}))
 assert.ok(!authenticate(create(Date.now()-300)))
 assert.ok(!authenticate(receipt({mode:'inbox'})))
})


test('enhanced homepage and aliases load both CMS scripts exactly once, retaining EVA and holiday assets',()=>{
 const release={home:{body:structuredClone(data.home)}}
 for(const section of ['home','contact','gallery']){
  const html=render(section,'ka','tbilisi',section==='home'?release:{})
  for(const name of ['ui','storefront']){
   assert.equal((html.match(new RegExp('src="/fit/content-'+name+'\\.js(?:\\?[^"]*)?"','g'))||[]).length,1,section+' '+name)
   assert.doesNotMatch(html,new RegExp('src="/?fit/'+name+'\\.js(?:\\?[^"]*)?"'))
  }
  assert.match(html,/window\.__moargeSite=/)
  assert.match(html,/src="\/?fit\/holiday-offer\.js"/)
  assert.match(html,/src="\/?fit\/sections\.js\?v=/)
 }
 // Match the existing order in the normal storefront; do not remove the video.
 const mount=readFileSync('fit/content-storefront.js','utf8')
 assert.match(mount,/fitHero\(\)\+benefits\(\)\+evaProcess\(\)\+gallery\(\)/)
 assert.match(mount,/window\.MoargeSkin\.mount\(\)/)
 assert.match(readFileSync('fit/content.js','utf8'),/gallery\.before\(process\)/)
})
