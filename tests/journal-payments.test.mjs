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
  const edited={...pay,price:7,make:'different',paid:'paid',amount:5525,payment:'card',account:'bog36'}
  const attempts=await Promise.all([recordPayment(edited,request),recordPayment(edited,request)])
  assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409])
  assert.equal(writes.length,1)
  assert.equal(writes[0].price,row.price)
  assert.equal(writes[0].make,row.make)
  assert.equal(writes[0].paid,'partial')
  assert.equal(writes[0].received,5525)
  assert.equal(writes[0].cardTerminal,'bog36')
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
      const el={tag,style:{},options:[],add(o){this.options.push(o)},focus(){},setAttribute(){},showModal(){},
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
  assert.deepEqual(bank.options.map(o=>o.value),['','bog30','tbc51','bog36','tbc46'])
  bank.value='tbc51';bank.onchange()
  assert.equal(save.disabled,false)
})


test('explicit business account routing, fixed terminal, and historical destinations',async()=>{
  for(const method of ['card','tbc_split']) {
    for(const account of ['bog30','tbc51','bog36','tbc46']){
      const {request,writes}=service()
      const result=await recordPayment({...pay,payment:method,account},request)
      assert.equal(result.status,200);assert.equal(writes[0].cardTerminal,account)
    }
    const normal=service()
    assert.equal((await recordPayment({...pay,payment:method,account:'business'},normal.request)).status,400)
    assert.equal(normal.writes.length,0)
    const legacy=service({...row,payment:method,cardTerminal:'business'})
    assert.equal((await recordPayment({...pay,payment:method,account:'business'},legacy.request)).status,200)
    assert.equal(legacy.writes[0].cardTerminal,'business')
  }
  for(const account of ['bog36','tbc46']){
    const s=service({...row,payment:'business'})
    assert.equal((await recordPayment({...pay,payment:'business',account},s.request)).status,200)
    assert.equal(s.writes[0].cardTerminal,account)
  }
  for(const account of ['business','bog30','tbc51']){
    const s=service({...row,payment:'business'})
    assert.equal((await recordPayment({...pay,payment:'business',account},s.request)).status,400)
    assert.equal(s.writes.length,0)
    const legacy=service({...row,payment:'business',cardTerminal:account})
    assert.equal((await recordPayment({...pay,payment:'business',account},legacy.request)).status,200)
    assert.equal(legacy.writes[0].cardTerminal,account)
  }
  const s=service()
  assert.equal((await recordPayment({...pay,payment:'terminal',account:'bog36'},s.request)).status,400)
  assert.equal((await recordPayment({...pay,payment:'terminal',amount:5000},s.request)).status,200)
  assert.equal(s.writes[0].payment,'terminal');assert.equal(s.writes[0].cardTerminal,'tbc46')
  assert.equal((await recordPayment({...pay,payment:'card',account:'tbc46',amount:16000,revision:4},s.request)).status,409)
  assert.equal((await recordPayment({...pay,payment:'terminal',account:'tbc46',amount:16000,revision:4},s.request)).status,200)
  assert.equal(s.writes[1].paid,'paid');assert.equal(s.writes[1].cardTerminal,'tbc46')
})

test('mixed receipt increments exact actual cash/bank portions and locks allocated bank',async()=>{
  const s=service({...row,payment:'mixed'})
  const request=(x)=>recordPayment({...pay,payment:'mixed',...x},s.request)
  for(const invalid of [{amount:3000,cashAmount:1000,cardAmount:1000,account:'bog36'},
    {amount:2000,cashAmount:0,cardAmount:2000,account:'business'},
    {amount:2000,cashAmount:0,cardAmount:2000},
    {amount:2000,cashAmount:2000,cardAmount:0,account:'tbc46'}])
    assert.equal((await request(invalid)).status,400)
  assert.equal(s.writes.length,0)
  assert.equal((await request({amount:3000,cashAmount:3000,cardAmount:0})).status,200)
  assert.equal(s.writes[0].cashReceived,3000);assert.equal(s.writes[0].cardReceived,0)
  assert.ok(!('cardTerminal' in s.writes[0]))
  assert.equal((await request({revision:4,amount:6000,cashAmount:1000,cardAmount:5000,account:'bog36'})).status,200)
  assert.equal(s.writes[1].received,9000);assert.equal(s.writes[1].cashReceived,4000);assert.equal(s.writes[1].cardReceived,5000)
  assert.equal((await request({revision:5,amount:12000,cashAmount:0,cardAmount:12000,account:'tbc46'})).status,409)
  assert.equal((await request({revision:5,amount:12000,cashAmount:2000,cardAmount:10000,account:'bog36'})).status,200)
  assert.equal(s.writes[2].paid,'paid');assert.equal(s.writes[2].cashReceived,6000);assert.equal(s.writes[2].cardReceived,15000)
  assert.equal(s.writes[2].cardTerminal,'bog36');assert.ok(!('received' in s.writes[2]))
  const historical=service({...row,paid:'partial',payment:'mixed',received:4000,cashReceived:2000,cardReceived:2000,cardTerminal:'business'})
  assert.equal((await recordPayment({...pay,payment:'mixed',amount:17000,cashAmount:8000,cardAmount:9000,account:'business'},historical.request)).status,200)
  assert.equal(historical.writes[0].cardTerminal,'business')
})

test('GB is only available for a saved historical GB row, with full settlement',async()=>{
  const normal=service()
  assert.equal((await recordPayment({...pay,payment:'gb'},normal.request)).status,400)
  const old=service({...row,payment:'gb'})
  assert.equal((await recordPayment({...pay,payment:'gb',amount:5000},old.request)).status,400)
  assert.equal((await recordPayment({...pay,payment:'gb'},old.request)).status,200)
  assert.equal(old.writes[0].payment,'gb')
})

function dialogFor(order) {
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
  ui(order).onclick()
  const [method,bank]=elements.filter(e=>e.tag==='select')
  const [amount,cashPart,cardPart]=elements.filter(e=>e.tag==='input')
  const save=elements.find(e=>e.textContent==='გადახდის შენახვა')
  return {method,bank,amount,cashPart,cardPart,save}
}

test('mobile account choices are explicit by method; terminal cannot change destination',()=>{
  const normal=dialogFor(row)
  assert.ok(!normal.method.options.some(o=>o.value==='gb'))
  normal.method.value='card';normal.method.onchange()
  assert.deepEqual(normal.bank.options.map(o=>o.value),['','bog30','tbc51','bog36','tbc46'])
  assert.equal(normal.save.disabled,true)
  normal.bank.value='bog36';normal.bank.onchange();assert.equal(normal.save.disabled,false)
  normal.method.value='terminal';normal.method.onchange()
  assert.equal(normal.bank.value,'tbc46');assert.equal(normal.bank.disabled,true)
  assert.equal(normal.bank.parentElement.style.display,'none');assert.equal(normal.save.disabled,false)
  normal.method.value='mixed';normal.method.onchange()
  assert.equal(normal.bank.value,'','a forced terminal destination must not become an unconfirmed bank choice')
  const business=dialogFor({...row,payment:'business'})
  assert.deepEqual(business.bank.options.map(o=>o.value),['','bog36','tbc46'])
  assert.equal(business.save.disabled,true)
  const legacy=dialogFor({...row,payment:'business',cardTerminal:'business'})
  assert.deepEqual(legacy.bank.options.map(o=>o.value),['','bog36','tbc46','business'])
  assert.equal(legacy.bank.value,'business');assert.equal(legacy.save.disabled,false)
  const gb=dialogFor({...row,payment:'gb'})
  assert.ok(gb.method.options.some(o=>o.value==='gb'))
})

test('mobile mixed inputs hide total input and only require bank destination for actual bank receipts',()=>{
  const d=dialogFor({...row,payment:'mixed'})
  assert.equal(d.amount.parentElement.style.display,'none')
  assert.equal(d.cashPart.parentElement.style.display,'block')
  assert.equal(d.cardPart.parentElement.style.display,'block')
  d.cashPart.value='100';d.cashPart.oninput()
  assert.equal(d.bank.parentElement.style.display,'none');assert.equal(d.save.disabled,false)
  d.cardPart.value='110';d.cardPart.oninput()
  assert.equal(d.bank.parentElement.style.display,'block');assert.equal(d.save.disabled,true)
  d.bank.value='tbc46';d.bank.onchange();assert.equal(d.save.disabled,false)
  d.cardPart.value='111';d.cardPart.oninput();assert.equal(d.save.disabled,true)
})
