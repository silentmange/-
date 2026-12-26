import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {batchPayments,bulkJournalPage} from '../lib/journal-bulk.mjs'

const base={date:'2026-09-08',branch:'gori'}
const order=extra=>({...base,id:randomUUID(),revision:2,price:9900,paid:'unpaid',payment:'cash',cashBucket:true,...extra})
function payload(rows,operation='settle',destination='cash') {
  const items=rows.map(o=>({id:o.id,revision:o.revision,amount:operation==='settle'?o.price-(o.received||0):o.received||o.price}))
  return {...base,operation,destination,items,confirm:true,acknowledge:true}
}
function service(rows,{write=2,lens=false,reply}={}) {
  const writes=[]
  const request=async(path,method,body)=>{
    if(path==='/studio/me')return Response.json({a:{gori:write,tbilisi:2},lens})
    if(path==='/api/orders?branch=gori&date='+base.date)return Response.json({orders:rows})
    assert.equal(method,'PATCH')
    const row=rows.find(o=>path==='/api/orders/'+o.id)
    const data=JSON.parse(body)
    assert.equal(data.revision,row.revision)
    writes.push(data)
    if(reply)return reply(row)
    return Response.json({id:row.id,revision:row.revision+1})
  }
  return {writes,send:input=>batchPayments(input,request)}
}
test('writes only selected orders and settles the remaining balance',async()=>{
  const a=order({payment:'gb'}), b=order({paid:'partial',received:3300,payment:'card',cardTerminal:'bog36'})
  const {writes,send}=service([order(),a,b])
  const input=payload([a,b],'settle','bog36')
  input.items[0].price=1
  const result=await (await send(input)).json()
  assert.deepEqual(result.results,[{id:a.id,state:'saved'},{id:b.id,state:'saved'}])
  assert.equal(writes.length,2)
  for(const x of writes) {
    assert.equal(x.paid,'paid')
    assert.equal(x.price,9900)
    assert.equal(x.cardTerminal,'bog36')
    assert.ok(!('received' in x))
  }
})
test('moves existing receipts without adding income, undo leaves both orders unpaid',async()=>{
  const rows=[order({paid:'paid'}),order({paid:'partial',received:1025})]
  const {writes,send}=service(rows)
  const move=payload(rows,'move','tbc51')
  assert.equal((await send({...move,acknowledge:false})).status,400)
  await send(move)
  assert.equal(writes[0].paid,'paid')
  assert.equal(writes[1].paid,'partial')
  assert.equal(writes[1].received,1025)
  assert.ok(writes.every(o=>o.payment==='card' && o.cardTerminal==='tbc51'))
  const undo=payload(rows,'undo',null)
  assert.equal((await send({...undo,acknowledge:false})).status,400)
  await send(undo)
  assert.equal(writes.length,4)
  assert.ok(writes.slice(2).every(o=>o.paid==='unpaid' && !('received' in o)))
})
test('review scope is checked before any writes',async()=>{
  const rows=[order(),order()]
  const data=payload(rows)
  for (const flags of [{write:1},{write:0},{lens:true}]) {
    const {send,writes}=service(rows,flags)
    assert.equal((await send(data)).status,403)
    assert.equal(writes.length,0)
  }
  const {send,writes}=service(rows)
  for(const change of [{confirm:false},{destination:'bad'},{items:[]},{operation:'bad'},
    {items:[data.items[0],data.items[0]]},{items:payload(Array.from({length:9},()=>order())).items}])
    assert.equal((await send({...data,...change})).status,400)
  for(const mismatch of [{revision:0},{amount:10},{id:randomUUID()}]) {
    const copy=structuredClone(data)
    Object.assign(copy.items[1],mismatch)
    assert.equal((await send(copy)).status,409)
  }
  rows[1].branch='tbilisi'
  assert.equal((await send(data)).status,409)
  assert.equal(writes.length,0)
})
test('wrong status, account and partial payment conflicts do not move existing money',async()=>{
  for(const [o,op,account] of [[order({paid:'partial',received:3000}),'settle','bog30'],
    [order({paid:'paid'}),'settle','cash'],[order(),'move','tbc51'],[order(),'undo',null],
    [order({paid:'paid',payment:'business',cardTerminal:'business'}),'move','cash']]){
    const {send,writes}=service([o])
    assert.equal((await send(payload([o],op,account))).status,409)
    assert.equal(writes.length,0)
  }
})
test('partial success and uncertain responses never turn into automatic retries',async()=>{
  const rows=[order(),order(),order(),order()]
  const {send,writes}=service(rows,{reply:o=>{
    if(o===rows[0])return Response.json({error:'invoice_linked'},{status:409})
    if(o===rows[1])throw Error('offline')
    return Response.json({id:o.id,revision:o.revision+1})
  }})
  const out=await (await send(payload(rows))).json()
  assert.deepEqual(out.results.map(o=>o.state),['invoice','unknown','saved','stopped'])
  assert.equal(writes.length,3)
})
test('mount only on the filtered journal, once',()=>{
  const slot="const host=$('orders');host.replaceChildren();li.append(head);"
  const html=bulkJournalPage(slot)
  assert.match(html,/ready\?list:\[\]/)
  assert.ok(html.includes('addBulkChoice(o,head,li)'))
  assert.equal(bulkJournalPage(html),html)
  assert.equal(bulkJournalPage('other page'),'other page')
})
test('bulk settlement and bank reassignment preserve TBC installment instead of turning it into generic card or cash',async()=>{
  const unpaid=order({payment:'tbc_split',cardTerminal:undefined})
  const paid=order({paid:'paid',payment:'tbc_split',cardTerminal:'tbc51'})
  const partial=order({paid:'partial',received:3000,payment:'tbc_split',cardTerminal:'bog36'})
  const {send,writes}=service([unpaid,paid,partial])
  assert.equal((await send(payload([unpaid],'settle','cash'))).status,409)
  assert.equal((await send(payload([paid],'move','cash'))).status,409)
  assert.equal((await send(payload([partial],'settle','tbc51'))).status,409)
  assert.equal(writes.length,0)
  const settled=await (await send(payload([unpaid,partial],'settle','bog36'))).json()
  assert.ok(settled.results.every(r=>r.state==='saved'))
  assert.ok(writes.slice(0,2).every(o=>o.payment==='tbc_split'&&o.cardTerminal==='bog36'&&o.paid==='paid'))
  await send(payload([paid],'move','tbc46'))
  assert.equal(writes[2].payment,'tbc_split');assert.equal(writes[2].cardTerminal,'tbc46')
  await send(payload([paid],'undo',null))
  assert.equal(writes[3].payment,'tbc_split');assert.equal(writes[3].cardTerminal,'tbc51');assert.equal(writes[3].paid,'unpaid')
})


test('bulk supports explicit business accounts, historical destination retention and fixed terminal',async()=>{
  const business=order({payment:'business'}), terminal=order({payment:'terminal'}), legacy=order({paid:'partial',received:2000,payment:'business',cardTerminal:'business'})
  const normal=order()
  const {send,writes}=service([business,terminal,legacy,normal])
  for(const [row,destination] of [[business,'bog30'],[business,'business'],[normal,'business'],[terminal,'bog36'],[terminal,'cash']])
    assert.equal((await send(payload([row],'settle',destination))).status,409)
  assert.equal(writes.length,0)
  assert.equal((await send(payload([business],'settle','bog36'))).status,200)
  assert.equal(writes[0].payment,'business');assert.equal(writes[0].cardTerminal,'bog36')
  assert.equal((await send(payload([terminal],'settle','tbc46'))).status,200)
  assert.equal(writes[1].payment,'terminal');assert.equal(writes[1].cardTerminal,'tbc46')
  assert.equal((await send(payload([legacy],'settle','business'))).status,200)
  assert.equal(writes[2].cardTerminal,'business')
  const paidTerminal=order({paid:'paid',payment:'terminal',cardTerminal:'tbc46'})
  const paid=service([paidTerminal])
  assert.equal((await paid.send(payload([paidTerminal],'move','bog36'))).status,409)
  assert.equal((await paid.send(payload([paidTerminal],'undo',null))).status,200)
  assert.equal(paid.writes[0].paid,'unpaid');assert.equal(paid.writes[0].payment,'terminal');assert.equal(paid.writes[0].cardTerminal,'tbc46')
})

test('bulk mixed settlement allocates only outstanding amount and bank moves preserve cash',async()=>{
  const partial=order({paid:'partial',payment:'mixed',received:3000,cashReceived:1000,cardReceived:2000,cardTerminal:'bog36'})
  const unpaid=order({payment:'mixed'})
  const paid=order({paid:'paid',payment:'mixed',cashReceived:2500,cardReceived:7400,cardTerminal:'tbc46'})
  const {send,writes}=service([partial,unpaid,paid])
  assert.equal((await send(payload([partial],'settle','tbc46'))).status,409)
  assert.equal((await send(payload([unpaid],'settle','business'))).status,409)
  assert.equal((await send(payload([partial],'settle','cash'))).status,200)
  assert.equal(writes[0].cashReceived,7900);assert.equal(writes[0].cardReceived,2000);assert.equal(writes[0].cardTerminal,'bog36')
  assert.equal((await send(payload([unpaid],'settle','tbc46'))).status,200)
  assert.equal(writes[1].cashReceived,0);assert.equal(writes[1].cardReceived,9900);assert.equal(writes[1].cardTerminal,'tbc46')
  assert.equal((await send(payload([paid],'move','bog36'))).status,409,'full receipt amount is not the movable bank portion')
  const move=payload([paid],'move','bog36');move.items[0].amount=paid.cardReceived
  assert.equal((await send(move)).status,200)
  assert.equal(writes[2].cashReceived,2500);assert.equal(writes[2].cardReceived,7400)
  assert.equal(writes[2].cardTerminal,'bog36');assert.equal(writes[2].paid,'paid');assert.equal(writes[2].payment,'mixed')
  assert.equal((await send(payload([paid],'undo',null))).status,200)
  assert.equal(writes[3].paid,'unpaid');assert.equal(writes[3].payment,'mixed')
  assert.ok(!('cashReceived'in writes[3]));assert.ok(!('cardReceived'in writes[3]));assert.ok(!('received'in writes[3]))
})

test('bulk picker contains only new explicit account destinations',()=>{
  const slot="const host=$('orders');host.replaceChildren();li.append(head);"
  const html=bulkJournalPage(slot)
  assert.match(html,/choices=\{cash:'ქეში',bog30:'BOG30',tbc51:'TBC51',bog36:/)
  assert.match(html,/tbc46:'TBC46/)
  assert.doesNotMatch(html,/choices=\{[^}]*business:/)
})
