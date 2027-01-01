import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {render} from '../api/site.mjs';import {closing} from '../lib/signature.mjs';import {rewriteHTML} from '../lib/workspace-view.mjs';
const read=p=>readFileSync(p,'utf8'),png=(p,n)=>{const b=readFileSync(p);assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n)};
test('all public pages and CMS rendering include branded style, local official assets, preserved canonical metadata',()=>{
 const pages=['index.html','business/index.html','eva/index.html','tbilisi/index.html','gori/index.html','models/index.html',...readdirSync('models',{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>'models/'+x.name+'/index.html')];
 for(const p of pages){const s=read(p);assert.match(s,/brand-white\.css\?v=20270101-white/);assert.match(s,/brand-favicon\.png/);assert.match(s,/rel="canonical" href="https:\/\/www\.moarge\.ge\//);}
 for(const page of ['home','business','eva','classic','rubber','contact','gallery'])for(const lang of ['ka','en']){const html=render(page,lang,'tbilisi',{});assert.match(html,/brand-white\.css/);assert.match(html,/brand-favicon\.png/);}
 const css=read('business/media/brand-white.css');for(const c of ['#0D1726','#FFDA17','#F5F7F9','#DEE4EA','#645500'])assert.ok(css.includes(c));
 for(const lang of ['ka','en'])for(const mode of ['light','dark'])for(const ext of ['png','svg'])assert.ok(readFileSync('business/media/brand-'+lang+'-'+mode+'.'+ext).length>100);
 for(const lang of ['ka','en'])assert.match(closing(lang).html,new RegExp('brand-'+lang+'-light\\.png'));
});
test('distinct favicon, Apple touch and standalone icon assets without installation identity change',()=>{
 const x=JSON.parse(read('admin-app/app.webmanifest'));assert.equal(x.id,'/admin');assert.equal(x.start_url,'/admin');assert.equal(x.scope,'/admin');assert.equal(x.name,'Moarge Workflow');assert.equal(x.short_name,x.name);assert.equal(x.display,'standalone');
 const route=JSON.parse(read('vercel.json')).routes.find(x=>x.dest==='/admin-app/$1');for(const [name,size] of [['moarge-workflow-64',64],['moarge-admin-180',180],['moarge-workflow-192',192],['moarge-workflow-512',512]]){png('admin-app/'+name+'.png',size);assert.ok(new RegExp('^'+route.src+'$').test('/admin/'+name+'.png'));}
 const html=rewriteHTML('<html><head><link rel="icon" href="/media/brand-favicon.png"><link rel="apple-touch-icon" href="/moarge-home.png"></head></html>',false);assert.match(html,/href="\/admin\/media\/brand-favicon.png"/);assert.match(html,/href="\/admin\/moarge-admin-180.png"/);assert.match(html,/href="\/admin\/app.webmanifest"/);
});
