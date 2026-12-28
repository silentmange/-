import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=p=>readFileSync(p,'utf8')
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>')
const cars=JSON.parse(read('fit/ui.js').match(/const cars = (\{.+\});/)[1])
const cms=JSON.parse(read('fit/content-ui.js').match(/const cars = (\{.+\});/)[1])
const src=read('models/index.html')
const examples=[
 ['Toyota','Prius','toyota-prius'],['Honda','Fit','honda-fit'],['Nissan','Leaf','nissan-leaf'],['Kia','Niro','kia-niro'],['Subaru','XV','subaru-xv'],['BYD','Song Plus','byd-song-plus'],['Geely','Coolray','geely-coolray'],['Hongqi','HS5','hongqi-hs5']
]
test('directory lists exact verified public configurator choices, no missing/duplicate models, one group per make',()=>{
 assert.deepEqual(cars,cms)
 const groups=[...src.matchAll(/<details class="brand-group" data-brand="([^"]+)" data-region="(china|other)">([\s\S]*?)<\/details>/g)]
 assert.equal(groups.length,Object.keys(cars).length)
 const observed={}
 for(const [,brand,region,html] of groups){
  const make=decode(brand);assert.ok(!Object.hasOwn(observed,make))
  observed[make]=[...html.matchAll(/<span class="model-name">([^<]+)<\/span>/g)].map(x=>decode(x[1]))
  assert.deepEqual(observed[make],cars[make])
  if(['BYD','Geely','Hongqi','AION','Changan','Zeekr','Li Auto'].includes(make))assert.equal(region,'china')
 }
 assert.equal(Object.values(observed).flat().length,1989);assert.equal(groups.filter(g=>g[2]==='china').length,21)
 assert.match(src,/თარგი და დამზადების პირობები დასაზუსტებელია/)
 assert.equal((src.match(/data-brand-section="china"/g)||[]).length,1)
 assert.equal((src.match(/data-brand-section="other"/g)||[]).length,1)
 assert.equal((src.match(/>რეალური ნამუშევარი<\/a>/g)||[]).length,6)
 assert.equal((src.match(/>მოდელის დეტალები<\/a>/g)||[]).length,8)
 assert.equal((src.match(/rel="canonical"/g)||[]).length,1)
 assert.ok(src.includes('href="https://www.moarge.ge/models"'))
})
test('eight coverage pages make explicit uncertainty, no portfolio photos, exact prefill and canonical route',()=>{
 const all=new Set()
 for(const [make,model,slug] of examples){
  assert.ok(cars[make].includes(model))
  const path='/models/'+slug, html=read(path.slice(1)+'/index.html')
  assert.ok(html.includes('href="https://www.moarge.ge'+path+'"'))
  const title=html.match(/<title>([^<]+)<\/title>/)[1];assert.ok(!all.has(title));all.add(title)
  assert.match(html,/თარგი და დამზადების პირობები დასაზუსტებელია/)
  assert.match(html,/ამ გვერდზე ნამუშევრის ფოტო არ არის/)
  assert.doesNotMatch(html,/src="\/works\/|src="\/fit\/assets\/|og:image|priceCurrency|aggregateRating/)
  const qr=decode(html.match(/href="(\/\?catalog_make=[^"]+)"/)[1])
  const url=new URL(qr,'https://www.moarge.ge')
  assert.equal(url.searchParams.get('catalog_make'),make);assert.equal(url.searchParams.get('catalog_model'),model);assert.equal(url.hash,'#quote')
  assert.ok(read('sitemap.xml').includes('<loc>https://www.moarge.ge'+path+'</loc>'))
  assert.ok(html.includes('href="/models"'))
  assert.ok(existsSync(path.slice(1)+'/index.html'))
 }
 assert.match(read('models/subaru-xv/index.html'),/თარგის არსებობას ამ ეტაპზე არ ვადასტურებთ/)
 const entries=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
 assert.equal(entries.length,20);assert.equal(new Set(entries).size,20)
 for(const f of ['index.html','fit/sections.js','eva/index.html'])assert.match(read(f),/href="\/models"/)
 const routes=JSON.parse(read('vercel.json')).routes
 assert.ok(routes.some(r=>r.src==='/models'&&r.dest==='/models/index.html'))
 assert.ok(routes.some(r=>r.src==='/models/(?:index[.]html)?'&&r.status===308))
})
test('quote deep-link prefill accepts exact existing choice only, preserves year and other query, does not overwrite, no auto-submit',()=>{
 const code=read('fit/studio.js').match(/function openStudio\(\)\{[\s\S]*?\n\}/)[0]
 function run(search,hash='#quote',prevMake='',prevModel=''){
  const fields={make:{value:prevMake},model:{value:prevModel},year:{value:''}};let cleaned=null,modal=0,sync=0
  const dialog={open:false,showModal(){modal++}},order={prepareCar(){}}
  const context={cars,URLSearchParams,location:{search,hash,pathname:'/'},history:{replaceState(a,b,c){cleaned=c}},$:q=>q==='#design'?dialog:q==='#order'?order:q==='.steps'?{}:{focus(){}},field:n=>fields[n],value:n=>fields[n].value,refreshStudio(){sync++},showStep(){}}
  runInNewContext(code+'\nopenStudio()',context)
  return {make:fields.make.value,model:fields.model.value,year:fields.year.value,cleaned,modal,sync}
 }
 assert.deepEqual(run('?catalog_make=BYD&catalog_model=Song+Plus&from=meta-paid'),{make:'BYD',model:'Song Plus',year:'',cleaned:'/?from=meta-paid#quote',modal:1,sync:1})
 for(const search of ['?catalog_make=BYD&catalog_model=Unknown','?catalog_make=constructor&catalog_model=x','?catalog_make=BYD&catalog_make=Toyota&catalog_model=Song+Plus','?catalog_make=Honda&catalog_model=Prius'])assert.equal(run(search).make,'')
 assert.equal(run('?catalog_make=Honda&catalog_model=Fit','#design').make,'')
 assert.equal(run('?catalog_make=Honda&catalog_model=Fit','#quote','Toyota','Prius').make,'Toyota')
})
test('directory controls and search script are isolated from storefront, no template inventory data',()=>{
 const js=read('models/directory.js');assert.match(js,/catalog-search/);assert.match(js,/catalog_make:make,catalog_model:name/);assert.match(js,/regionFilter/)
 assert.doesNotMatch(js,/fetch\(|localStorage|XMLHttpRequest|\.innerHTML/)
 assert.match(read('index.html'),/fit\/holiday-offer\.js/)
})
test('search matches English, Georgian, Chinese filter, missing-model fallback, catalog links preserve source refresh',()=>{
 const makeRow=name=>{const link=[];return {name,hidden:false,querySelector(){return {textContent:name}},append(el){link.push(el)},get links(){return link}}}
 const makeGroup=(brand,region,models)=>{const rows=models.map(makeRow);return {dataset:{brand,region},rows,hidden:false,open:false,querySelectorAll(){return rows}}}
 const groups=[makeGroup('Toyota','other',['Prius','Prius C','C-HR']),makeGroup('BMW','other',['F30']),makeGroup('BYD','china',['Song Plus','Han']),makeGroup('Geely','china',['Coolray'])]
 const makeFilter=region=>({dataset:{regionFilter:region},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.fire=v}})
 const buttons=['all','china'].map(makeFilter), search={value:'',addEventListener(k,v){this.fire=v}}, controls={hidden:true,querySelectorAll(){return buttons}}, output={}, empty={}
 const sections=['china','other'].map(region=>({hidden:false,querySelectorAll(){return groups.filter(g=>g.dataset.region===region)}}))
 let refreshed=0
 const els={'.catalog-controls':controls,'#catalog-search':search,'#catalog-count':output,'#catalog-empty':empty}
 runInNewContext(read('models/directory.js'),{URLSearchParams,window:{moargeMetrics:{refreshLinks(){refreshed++}}},document:{querySelector:q=>els[q],querySelectorAll:q=>q==='[data-brand-section]'?sections:groups,createElement(){return {setAttribute(){}}}}})
 assert.equal(refreshed,1);assert.equal(controls.hidden,false)
 const visible=()=>groups.flatMap(g=>g.rows.filter(r=>!r.hidden).map(r=>g.dataset.brand+' '+r.name))
 assert.equal(visible().length,7)
 search.value='ტოიოტა პრიუსი';search.fire();assert.deepEqual(visible(),['Toyota Prius','Toyota Prius C'])
 search.value='BMW F30';search.fire();assert.deepEqual(visible(),['BMW F30'])
 search.value='';search.fire();buttons[1].fire();assert.deepEqual(visible(),['BYD Song Plus','BYD Han','Geely Coolray'])
 search.value='nonexistent';search.fire();assert.equal(empty.hidden,false);assert.equal(visible().length,0)
 assert.equal(groups[2].rows[0].links[0].href,'/?catalog_make=BYD&catalog_model=Song+Plus#quote')
})
