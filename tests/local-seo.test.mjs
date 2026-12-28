import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'

const read=p=>readFileSync(p,'utf8')
const host='https://www.moarge.ge'
const cities={
 tbilisi:{phone:'+995599979565',other:'+995599412115',street:'აღმაშენებლის ხეივანი 172',place:'ChIJtZXR8M5tREARi57DP0bSyIE',locality:'Tbilisi'},
 gori:{phone:'+995599412115',other:'+995599979565',street:'მიხეილ ლომონოსოვის ქუჩა 5',place:'ChIJ-dSzTAyfREARL8-7lpb_owU',locality:'Gori'}
}
test('static city pages have unique canonical metadata and their own branch NAP',()=>{
 const titles=[]
 for(const [city,c] of Object.entries(cities)){
  const html=read(city+'/index.html')
  titles.push(html.match(/<title>(.*?)<\/title>/)[1])
  assert.ok(html.includes('href="'+host+'/'+city+'"'))
  assert.ok(html.includes(c.street))
  assert.ok(html.includes('href="tel:'+c.phone+'"'))
  assert.ok(!html.includes(c.other),'wrong branch phone must not appear')
  assert.ok(html.includes(c.place))
  assert.equal((html.match(/<h1>/g)||[]).length,1)
  assert.doesNotMatch(html,/noindex|aggregateRating|ReviewAction/)
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
  const store=schema['@graph'][0];assert.equal(store['@type'],'AutoPartsStore')
  assert.equal(store.telephone,c.phone);assert.equal(store.address.addressLocality,c.locality)
  assert.equal(store.url,host+'/'+city)
  assert.equal(new URL(store.hasMap).searchParams.get('destination_place_id'),c.place)
  for(const img of html.matchAll(/<img src="(\/[^"]+)"/g))assert.ok(existsSync(img[1].slice(1)),img[1])
 }
 assert.notEqual(titles[0],titles[1])
})
test('both static and rendered homepage navigation link EVA and both active branches',()=>{
 for(const f of ['index.html','fit/sections.js'])for(const p of ['/eva','/tbilisi','/gori'])assert.ok(read(f).includes('href="'+p+'"'),f+' '+p)
 assert.ok(read('fit/sections.js').includes('href="/eva" data-no-edit'))
 for(const p of ['/tbilisi','/gori'])assert.ok(read('eva/index.html').includes('href="'+p+'" data-no-edit'))
 const map=read('sitemap.xml')
 const urls=Array.from(map.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
 assert.deepEqual(urls,[host+'/',host+'/eva',host+'/business',host+'/tbilisi',host+'/gori',...['toyota-chr','bmw-f30','ford-fusion','honda-civic','toyota-prius-c','lexus-ct200'].map(s=>host+'/models/'+s),host+'/models',...['toyota-prius','honda-fit','nissan-leaf','kia-niro','subaru-xv','byd-song-plus','geely-coolray','hongqi-hs5'].map(s=>host+'/models/'+s)])
 assert.equal(new Set(urls).size,urls.length)
 const routes=JSON.parse(read('vercel.json')).routes
 assert.ok(routes.some(r=>r.src==='/(tbilisi|gori)'&&r.dest==='/$1/index.html'))
 assert.ok(routes.some(r=>r.src==='/(tbilisi|gori)/(?:index[.]html)?'&&r.status===308))
 assert.ok(read('robots.txt').includes('Sitemap: '+host+'/sitemap.xml'))
 assert.ok(read('site-metrics.js').includes("'/tbilisi', '/gori'"))
})
