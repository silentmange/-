import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler,{render,withClub} from '../api/site.mjs';
const file=p=>readFileSync(p,'utf8');
test('public storefront renders a single Club CTA on all dynamic routes and languages',()=>{
 for(const section of ['home','business','eva','classic','rubber','contact','gallery'])for(const lang of ['ka','en']){
  const h=withClub(render(section,lang,'tbilisi',{},'2027-01-02T12:00'));
  assert.equal((h.match(/class="moarge-club-float"/g)||[]).length,1,section);
  assert.match(h,/href="\/club"/);assert.match(h,/href="\/club\/floating.css"/);
 }
});
test('public Club is a transparent preview, no actual coupons, login, forms, external scripts or storage',()=>{
 const p=file('club/index.html');
 assert.match(p,/ჯერ არ არის გააქტიურებული/);assert.match(p,/არ გასცემს კოდებს/);
 assert.doesNotMatch(p,/<(?:script|form|input|iframe)\b/i);
 assert.doesNotMatch(p,/localStorage|sessionStorage|fetch\(|\/api\/club|\d+\s*₾/i);
 assert.match(p,/https:\/\/www\.moarge\.ge\/club/);assert.match(p,/brand-ka-dark.svg/);
});
test('route canonical and static assets, admin unchanged',()=>{
 const routes=JSON.parse(file('vercel.json')).routes;
 assert.equal(routes.find(r=>r.src==='/club').dest,'/club/index.html');
 assert.equal(routes.find(r=>r.src==='/club/(?:index[.]html)?').headers.Location,'/club');
 assert.equal(routes.find(r=>r.src==='/admin/?').dest,'/api/workspace?__work=home');
 const css=file('club/floating.css');
 assert.match(css,/position:fixed/);assert.match(css,/safe-area-inset-bottom/);assert.match(css,/dialog\[open\]/);
 assert.match(file('club/style.css'),/@media\(max-width:340px\)/);
});

test('actual server entrypoint decorates public HTML and rejects unsupported sections/methods',async()=>{
 const request=async(section,method='GET')=>{
  const r={code:0,body:'',setHeader(){},status(n){this.code=n;return this},send(b){this.body=b;return this},end(){return this}};
  await handler({query:{section},method},r);return r;
 };
 const r=await request('home');assert.equal(r.code,200);assert.match(r.body,/class="moarge-club-float"/);
 assert.equal((await request('admin')).code,404);assert.equal((await request('home','POST')).code,405);
});
