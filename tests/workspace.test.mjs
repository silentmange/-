import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import handler from '../api/workspace.mjs'
import {source} from '../lib/workspace-service.mjs'
import {rewriteHTML} from '../lib/workspace-view.mjs'
import {readFileSync} from 'node:fs'
const run=async(path,overrides={})=>{
 const headers={}
 const res={setHeader:(k,v)=>headers[k]=v,status(n){this.code=n;return this},json(x){this.data=x},end(){}}
 await handler({method:'GET',headers:{host:'moarge.ge'},query:{__work:path},...overrides},res)
 assert.equal(headers['Cache-Control'],'private, no-store')
 return {...res,headers}
}
test('session is bound to production, starts with non-secret challenge and refuses cross-origin changes',async()=>{
 process.env.MOARGE_ANALYTICS_BRIDGE_KEY=randomBytes(32).toString('hex')
 process.env.PRICES_STORE_ID='fixture'
 process.env.VERCEL_ENV='preview'
 assert.equal((await run('home')).code,404)
 process.env.VERCEL_ENV='production'
 assert.equal((await run('home',{headers:{host:'other.example'}})).code,404)
 assert.equal((await run('api/orders')).code,401)
 assert.equal((await run('studio/team',{method:'POST',headers:{host:'moarge.ge',origin:'https://www.moarge.ge'}})).code,403)
 assert.equal((await run('../api/telegram-pull')).code,404)
 assert.equal((await run('finish')).code,401)
 assert.equal((await run('home')).code,200)
 assert.equal((await run('orders')).code,200)
 const first=await run('recovery')
 assert.equal(first.code,303)
 assert.equal(new URL(first.headers.Location).origin,source)
 const jar=first.headers['Set-Cookie'][0]
 assert.match(jar,/Secure; HttpOnly; SameSite=Lax/)
 assert.ok(!first.headers.Location.includes(jar.split('=')[1].split('.')[0]))
})
test('workspace route mapping preserves public URLs, JSON and signed CMS destination',()=>{
 const html=rewriteHTML(`<head></head><a href="/orders?view=journal">journal</a><script>fetch('/api/session');fetch('https://www.moarge.ge/api/cms');fetch('/studio/me')</script><div class="person">`)
 for(const val of ['/admin/orders?view=journal','/admin/api/session','/admin/studio/me','https://www.moarge.ge/api/cms','moarge-logout'])assert.ok(html.includes(val))
 assert.ok(!html.includes('/admin/admin/'))
 assert.ok(!readFileSync('vercel.json','utf8').includes('orders.moarge.ge'))
})
test('Home Screen resources do not require account cookies or match private API routes',()=>{
 const path='/admin/moarge-admin-180.png'
 const markup=rewriteHTML('<html><head><link rel="apple-touch-icon" href="/moarge-home.png"></head></html>')
 assert.ok(markup.includes('href="'+path+'"'))
 assert.ok(markup.includes('href="/admin/app.webmanifest"'))
 const routes=JSON.parse(readFileSync('vercel.json')).routes
 const asset=routes.find(r=>new RegExp('^'+r.src+'$').test(path))
 assert.equal(asset.dest,'/admin-app/$1')
 assert.equal(new RegExp('^'+asset.src+'$').test('/admin/orders'),false)
 assert.equal(new RegExp('^'+asset.src+'$').test('/admin/app.webmanifest'),true)
 const manifest=JSON.parse(readFileSync('admin-app/app.webmanifest'))
 assert.equal(manifest.name,'Moarge Workflow')
 assert.equal(manifest.short_name,manifest.name)
 assert.equal(manifest.icons[0].src,path)
 assert.equal(manifest.start_url,'/admin')
 const png=readFileSync('admin-app/moarge-admin-180.png')
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[180,180])
})
