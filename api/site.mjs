import {withBusinessContact} from '../lib/contact-address.mjs'
import {readFileSync} from 'node:fs'
import {live,readJson,releasePath} from '../lib/production.mjs'
const templates={
 home:readFileSync('index.html','utf8'),
 business:readFileSync('business/index.html','utf8'),
 eva:readFileSync('eva/index.html','utf8')
}
const fallback=JSON.parse(readFileSync('lib/presentation.json','utf8'))
const escape=s=>String(s||'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const protect=obj=>JSON.stringify(obj).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026')
const clubLink='<a class="moarge-club-float" href="/club" aria-label="MOARGE CLUB · გახსენი საჩუქარი"><span class="moarge-club-mini-gift" aria-hidden="true"><i></i><b></b></span><span>გახსენი საჩუქარი<small>MOARGE CLUB · დემო</small></span></a>'
export const withClub=html=>html.replace('</head>','<link rel="stylesheet" href="/club/floating.css"><link rel="stylesheet" href="/club/reveal.css"><script defer src="/club/reveal.js"></script></head>').replace('</body>',clubLink+'</body>')
const publicBody=data=>({...data,blocks:data.blocks.map(b=>b.hidden?{type:b.type,native:b.native,hidden:true,city:b.city,ka:{},en:{}}:b)})
export function render(section,lang,city,releases,now=new Date(Date.now()+14400000).toISOString().slice(0,16)){
 const product=['classic','rubber'].includes(section)
 const page=product?'business':['contact','gallery'].includes(section)?'home':section
 let html=templates[page]
 if(!html)throw Error('section')
 if(page==='business')html=html.replace('<base href="../business/">','<base href="/business/">').replace('app.js?v=corporate-enquiry-2','app.js?v=moarge-live-1')
 if(page==='home'&&section!=='home')html=html.replace(/(href|src)="(fit\/|mobile-fields|site-metrics|moarge-web-analytics|logo)/g,'$1="/$2')
 const load=p=>publicBody(releases[p]?.body||fallback[p])
 const contact=load('contact'),gallery=load('gallery'),content=load(page),meta=load(section)
 const data={page,city,productPages:page==='business'?['classic','rubber'].map(name=>({name,changed:!!releases[name],content:load(name)})):[],
 product:product?section:null,focus:({contact:'contact',gallery:'work'})[section],
 contactSections:contact.blocks.filter(b=>b.type!=='branch'&&!b.hidden),blocks:content.blocks,
 meta:{ka:meta.ka,en:meta.en},contacts:contact.blocks.filter(b=>b.type==='branch'),
 corporate:contact.blocks.find(b=>!b.hidden&&b.city==='corporate')||fallback.contact.blocks.find(b=>b.city==='corporate'),
 promos:load('promo').blocks.filter(b=>!b.hidden&&(b.city===city||b.city==='all')&&b.start<=now&&now<b.end),
 gallery:gallery.blocks.filter(b=>!b.hidden&&b.image)}
 const enhanced=product||page!==section||[page,'contact','promo',...(page==='business'?['classic','rubber']:[]),...(page==='home'?['gallery']:[])].some(n=>releases[n])
 if(!enhanced)return html
 const m=meta[lang]
 if(releases[section]||product||section!==page){
  html=html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(m.title)+'</title>').replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+escape(m.description)+'">').replace(/<meta property="og:(?:image|title|description|url)"[^>]*>/g,'').replace(/<link rel="canonical"[^>]*>/g,'')
  const canonical='https://www.moarge.ge/'+(section==='home'?'':section)
  const share=m.image?new URL(m.image,canonical).href:'https://www.moarge.ge/logo.png'
  html=html.replace('</head>',()=>'<link rel="canonical" href="'+canonical+'"><meta property="og:url" content="'+canonical+'"><meta property="og:title" content="'+escape(m.title)+'"><meta property="og:description" content="'+escape(m.description)+'"><meta property="og:image" content="'+escape(share)+'"></head>')
 }
 return html.replace(/src="\/?fit\/(ui|storefront)\.js(?:\?[^"]*)?"/g,(_,name)=>'src="/fit/content-'+name+'.js?v=20261229-messenger"').replace('</head>',()=>'<link rel="stylesheet" href="/fit/content.css"><script>window.__moargeSite='+protect(data)+'</script><script src="/fit/content.js?v=20261225-cms"></script></head>')
}
export default async function handler(req,res){
 const {section='home',lang,city}=req.query
 if(typeof section!=='string'||!['home','business','eva','classic','rubber','contact','gallery'].includes(section))return res.status(404).end()
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end()
 let data={},state='standard'
 if(live())try{data=(await readJson(releasePath))?.body||{};state='connected'}catch{state='fallback'}
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control',state==='fallback'?'no-store':'public,s-maxage=15,max-age=0,must-revalidate')
 res.setHeader('X-Moarge-Content',state)
 try{return res.status(200).send(withBusinessContact(withClub(render(section,lang==='en'?'en':'ka',city==='gori'?'gori':'tbilisi',data))))}
 catch{return res.status(200).send(withBusinessContact(withClub(templates[section]||templates.home)))}
}

