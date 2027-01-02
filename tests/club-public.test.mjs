import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler from '../api/site.mjs';
const file=p=>readFileSync(p,'utf8');
const clean=h=>{
 assert.doesNotMatch(h,/moarge-club-float|\/club\/floating\.css|ძველი ფანჯარა აღარ გამოიყენება/);
};
const request=async(section,method='GET',lang='ka',city='tbilisi')=>{
 const r={code:0,body:'',setHeader(){},status(n){this.code=n;return this},send(b){this.body=b;return this},end(){return this}};
 await handler({query:{section,lang,city},method},r);return r;
};
test('no retired floating notice on public routes, languages or branches',async()=>{
 for(const section of ['home','business','eva','classic','rubber','contact','gallery'])for(const lang of ['ka','en'])for(const city of ['tbilisi','gori']){
  const r=await request(section,'GET',lang,city);
  assert.equal(r.code,200,section);clean(r.body);assert.match(r.body,/<html\b/i);
 }
});
test('retired legacy Club route remains neutral and issues no codes',()=>{
 const p=file('club/index.html');
 assert.match(p,/ეს გვერდი აღარ გამოიყენება/);
 assert.match(p,/noindex,nofollow/);
 assert.doesNotMatch(p,/<(?:script|form|input|iframe)\b/i);
 assert.doesNotMatch(p,/localStorage|sessionStorage|fetch\(|\/api\/club|\d+\s*₾/i);
});
test('existing route mapping and rejected requests are unchanged',async()=>{
 const routes=JSON.parse(file('vercel.json')).routes;
 assert.equal(routes.find(r=>r.src==='/club').dest,'/club/index.html');
 assert.equal(routes.find(r=>r.src==='/club/(?:index[.]html)?').headers.Location,'/club');
 assert.equal(routes.find(r=>r.src==='/admin/?').dest,'/api/workspace?__work=home');
 assert.equal((await request('admin')).code,404);
 assert.equal((await request('home','POST')).code,405);
});
