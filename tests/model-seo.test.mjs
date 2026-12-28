import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {render} from '../api/site.mjs'
const read=p=>readFileSync(p,'utf8')
const base='https://www.moarge.ge'
const slugs=['toyota-chr','bmw-f30','ford-fusion','honda-civic','toyota-prius-c','lexus-ct200']
test('model pages use canonical routes, unique title, copy, hero, breadcrumb and existing local assets',()=>{
 const seen=new Set()
 const routes=JSON.parse(read('vercel.json')).routes
 for(const slug of slugs){
  const path='/models/'+slug, url=base+path, html=read(path.slice(1)+'/index.html')
  for(const [key,rx] of Object.entries({title:/<title>([^<]+)<\/title>/,description:/<meta name="description" content="([^"]+)"/,intro:/<p class="intro">([^<]+)<\/p>/,hero:/<figure class="hero-image"><img src="([^"]+)"/})){
   const value=html.match(rx)?.[1];assert.ok(value,key);assert.ok(!seen.has(value),key+' duplicates');seen.add(value)
  }
  assert.ok(html.includes('<link rel="canonical" href="'+url+'">'))
  assert.ok(html.includes('<meta property="og:url" content="'+url+'">'))
  assert.equal((html.match(/<h1>/g)||[]).length,1)
  assert.doesNotMatch(html,/noindex|aggregateRating|Offer\/|priceCurrency/)
  assert.ok(html.includes('href="/#quote"'));assert.ok(html.includes('href="/tbilisi"'));assert.ok(html.includes('href="/gori"'))
  assert.ok(html.includes('href="/eva"'));assert.ok(html.includes('href="/#work"'))
  assert.ok(html.includes('href="tel:+995599979565"'));assert.ok(html.includes('href="tel:+995599412115"'))
  for(const img of html.matchAll(/<img src="(\/[^"]+)"[^>]*alt="([^"]*)"/g))assert.ok(existsSync(img[1].slice(1)),img[1])
  for(const link of html.matchAll(/href="(\/models\/[^"]+)"/g))assert.ok(existsSync(link[1].slice(1))||existsSync(link[1].slice(1)+'/index.html'))
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
  assert.equal(schema['@graph'][0].url,url);assert.equal(schema['@graph'][1].itemListElement.at(-1).item,url)
  const clean=routes.find(r=>r.dest==='/models/$1/index.html');assert.ok(new RegExp('^'+clean.src+'$').test(path))
  const redirect=routes.find(r=>r.status===308&&r.headers.Location==='/models/$1');assert.ok(new RegExp('^'+redirect.src+'$').test(path+'/'));assert.ok(new RegExp('^'+redirect.src+'$').test(path+'/index.html'))
  assert.ok(read('sitemap.xml').includes('<loc>'+url+'</loc>'))
  for(const file of ['index.html','fit/sections.js','eva/index.html'])assert.ok(read(file).includes('href="'+path+'" data-no-edit'),file)
 }
})
test('CMS release canonicals match the public canonical URLs without trailing slash',()=>{
 const data=JSON.parse(read('lib/presentation.json'))
 for(const section of ['home','eva','business','classic','rubber','gallery','contact']){
   const html=render(section,'ka','tbilisi',{[section]:{body:data[section]}})
   assert.equal((html.match(/rel="canonical"/g)||[]).length,1)
   assert.ok(html.includes('rel="canonical" href="'+base+'/'+(section==='home'?'':section)+'"'))
 }
})
test('existing configurator quote deep link and seasonal offer stay intact',()=>{
 assert.match(read('fit/studio.js'),/const designLinks=\['#design','#quote'/)
 for(const path of ['index.html','fit/sections.js','fit/holiday-offer.js'])assert.ok(existsSync(path))
 assert.match(read('index.html'),/fit\/holiday-offer\.js/)
 const config=JSON.parse(read('vercel.json'))
 assert.ok(config.routes.some(r=>r.src==='/admin/(.+)'&&r.dest==='/api/workspace?__work=$1'))
})
