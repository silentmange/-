import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {journalPage,journalResponse,recordPayment} from '../lib/journal-payments.mjs'
import {rewriteHTML} from '../lib/workspace-view.mjs'

const base={id:'00000000-0000-4000-b000-000000000000',branch:'gori',date:'2026-04-01',revision:3}
const pay={...base,confirm:true,payment:'cash',amount:21000}
const row={...base,price:21000,paid:'unpaid',payment:'cash',make:'Sample',model:'Car'}
const json=value=>Response.json(value)

function service(order=row,a={gori:2}){
  let saved={...order}
  const writes=[]
  async function request(path,method,body){
    if(path==='/studio/me')return json({a})
    if(path==='/api/orders?branch=gori&date='+base.date)return json({orders:[saved]})
    assert.equal(path,'/api/orders/'+base.id)
    assert.equal(method,'PATCH')
    const data=JSON.parse(body)
    if(data.revision!==saved.revision)return Response.json({error:'order_changed'},{status:409})
    writes.push(data)
    saved={...saved,...data,revision:saved.revision+1}
    return json({id:base.id,revision:saved.revision})
  }
  return {request,writes}
}
test('the server uses authoritative totals, stops stale writes and keeps unrelated fields',async()=>{
  const {request,writes}=service()
  const edited={...pay,price:7,make:'different',paid:'paid',amount:5525,payment:'card',account:'business'}
  const attempts=await Promise.all([recordPayment(edited,request),recordPayment(edited,request)])
  assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409])
  assert.equal(writes.length,1)
  assert.equal(writes[0].price,row.price)
  assert.equal(writes[0].make,row.make)
  assert.equal(writes[0].paid,'partial')
  assert.equal(writes[0].received,5525)
  assert.equal(writes[0].cardTerminal,'business')
  assert.equal((await recordPayment({...pay,revision:4,amount:15475},request)).status,409)
  assert.equal((await recordPayment({...edited,revision:4,amount:15476},request)).status,400)
  assert.equal((await recordPayment({...edited,revision:4,amount:15475},request)).status,200)
  assert.equal(writes[1].paid,'paid')
  assert.ok(!('received' in writes[1]))
  assert.equal((await recordPayment({...pay,revision:5},request)).status,409)
  assert.equal(writes.length,2)
})
test('access, amount, method, intent and revision are mandatory',async()=>{
  const {request,writes}=service()
  const view=service(row,{gori:1,tbilisi:2})
  assert.equal((await recordPayment(pay,view.request)).status,403)
  assert.equal(view.writes.length,0)
  for(const x of [{amount:0},{amount:0.5},{amount:21001},{amount:-1},{amount:'1'},{confirm:false},
    {account:'tbc51'},{payment:'card'},{payment:'business',account:'bog30'},{date:'2026-02-31'},{id:'not-an-id'}])
    assert.equal((await recordPayment({...pay,...x},request)).status,400)
  assert.equal((await recordPayment({...pay,revision:2},request)).status,409)
  assert.equal(writes.length,0)
  assert.equal((await recordPayment(pay,request)).status,200)
  assert.equal(writes[0].paid,'paid')
  assert.ok(!('cardTerminal' in writes[0]))
})
test('only fully paid orders in the allowed branches count, including paginated orders',async()=>{
  const orders=[{...row,confirmed:true},{...row,id:'b',paid:'partial',confirmed:true},{...row,id:'c',paid:'paid',confirmed:false}]
  const result=await journalResponse('api/orders',json({orders}),null)
  assert.deepEqual((await result.json()).orders.map(o=>o.confirmed),[false,false,true])
  const request=async path=>{
    if(path==='/api/session')return json({branches:['gori']})
    const q=new URL(path,'https://example.test').searchParams
    assert.equal(q.get('branch'),'gori')
    if(q.get('from')!=='2026-01-01')return json({orders:[]})
    return q.has('cursor')?json({orders:orders.slice(2)}):json({orders:orders.slice(0,2),nextCursor:'more'})
  }
  const read=async (obj,fn)=>(await journalResponse('studio/stats',json(obj),fn)).json()
  assert.deepEqual(await read({leads:3,orders:10},request),{leads:3,orders:1})
  assert.deepEqual(await read({leads:3},null),{leads:3})
  assert.deepEqual(await read({orders:10},async()=>new Response(null,{status:403})),{orders:'—'})
})
test('mobile payment dialog shows the projected balance and never opens on a paid or view-only row',()=>{
  const slot='function journalConfirmation(o){/* /studio/confirm */}\nfunction actionBar(o){}'
  const js=journalPage(slot,'orders')
  assert.ok(!rewriteHTML(js,false).includes('/studio/confirm'))
  assert.equal(journalPage(slot,'preview'),slot)
  const elements=[]
  const document={
    createDocumentFragment:()=>null,
    createElement:tag=>{
      const el={tag,style:{},add(){},focus(){},setAttribute(){},showModal(){},
        append(...kids){for(const child of kids)child.parentElement=this}}
      elements.push(el)
      return el
    },body:{append(){}}
  }
  const ui=runInNewContext(js+';journalConfirmation',{document,Option:class {},canWriteBranch:b=>b==='gori',refresh:async()=>{}})
  assert.equal(ui({...row,paid:'paid'}),null)
  assert.equal(ui({...row,branch:'tbilisi'}),null)
  ui(row).onclick()
  const input=elements.find(e=>e.tag==='input')
  const note=elements.find(e=>e.tag==='p')
  const save=elements.find(e=>e.textContent==='გადახდის შენახვა')
  assert.equal(input.value,'210.00')
  input.value='55,25';input.oninput()
  assert.ok(note.textContent.includes('154,75'))
  assert.equal(save.disabled,false)
  input.value='210.01';input.oninput()
  assert.equal(save.disabled,true)
})
test('TBC installment stays distinct, requires a receipt account, and locks partial order routing',async()=>{
  const pending={...row,payment:'tbc_split'}
  const {request,writes}=service(pending)
  const choice={...pay,payment:'tbc_split',account:'tbc51'}
  for(const input of [{...choice,account:undefined},{...choice,account:'unknown'},pay])
    assert.equal((await recordPayment(input,request)).status,400)
  assert.equal(writes.length,0)
  assert.equal((await recordPayment({...choice,amount:5000},request)).status,200)
  assert.equal(writes[0].payment,'tbc_split')
  assert.equal(writes[0].cardTerminal,'tbc51')
  assert.equal(writes[0].received,5000)
  assert.equal((await recordPayment({...choice,revision:4,account:'business',amount:16000},request)).status,409)
  assert.equal((await recordPayment({...choice,revision:4,payment:'card',amount:16000},request)).status,409)
  assert.equal((await recordPayment({...choice,revision:4,amount:16000},request)).status,200)
  assert.equal(writes[1].paid,'paid')
  assert.equal(writes[1].payment,'tbc_split')
  assert.ok(!('received' in writes[1]))
  const normal=service()
  assert.equal((await recordPayment(choice,normal.request)).status,200)
  assert.equal(normal.writes[0].payment,'tbc_split')
})
test('TBC option is visible and its payment dialog requires a bank; existing method is selected and locked',()=>{
  const slot='function journalConfirmation(o){/* /studio/confirm */}\nfunction actionBar(o){}'
  const js=journalPage(slot,'orders')
  const elements=[]
  const document={
    createDocumentFragment:()=>null,
    createElement:tag=>{
      const el={tag,style:{},options:[],add(o){this.options.push(o)},focus(){},setAttribute(){},showModal(){},
        append(...kids){for(const child of kids)child.parentElement=this}}
      elements.push(el);return el},
    body:{append(){}}
  }
  const ui=runInNewContext(js+';journalConfirmation',{document,Option:class {constructor(text,value){this.text=text;this.value=value}},canWriteBranch:()=>true,refresh:async()=>{}})
  ui({...row,payment:'tbc_split'}).onclick()
  const [method,bank]=elements.filter(e=>e.tag==='select')
  const save=elements.find(e=>e.textContent==='გადახდის შენახვა')
  assert.ok(method.options.some(o=>o.value==='tbc_split'&&o.text==='TBC განაწილება'))
  assert.equal(method.value,'tbc_split')
  assert.equal(method.disabled,true)
  assert.equal(save.disabled,true)
  assert.equal(bank.parentElement.style.display,'block')
  bank.value='tbc51';bank.onchange()
  assert.equal(save.disabled,false)
})
