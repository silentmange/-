import test from 'node:test'
import assert from 'node:assert/strict'
import {emptyPrices,estimate,validatePrices,validateRequest} from '../lib/corporate-prices.mjs'

function fixture(){
  const data=emptyPrices()
  data.enabled=true
  const eva=data.products.EVA
  eva.tiers[0].cabin=10050
  eva.tiers[0].boot=6000
  eva.tiers[0].both=15000
  eva.tiers.push({min:10,cabin:9025,boot:null,both:13000})
  eva.sample.cabin=12500
  Object.assign(eva,{company:2050,emblem:1000,heel:0})
  data.products.Classic.tiers[0].cabin=8000
  return validatePrices(data)
}
const row={model:'BYD Seal',year:'2025',material:'EVA',kit:'cabin',logo:'none',heel:false,qty:6}
function quote(rows,prices=fixture(),sample=false){
  return estimate(prices,validateRequest({name:'Demo',phone:'555000000',rows,sample}))
}
test('Only identical orders for a specified model share a threshold',()=>{
  const more={...row,model:' BYD   SEAL ',qty:4}
  assert.equal(quote([row,more]).total,90250)
  for(const config of [{model:'BYD Yuan'},{year:'2024'},{heel:true},{logo:'company'},{kit:'both'},{material:'Classic'}]){
    assert.equal(quote([row,{...more,...config}]).lines[0].unit,10050)
  }
  assert.equal(quote([{...row,model:''},{...more,model:''}]).total,100500)
  assert.equal(quote([row,{...row,qty:4,material:'Classic'}]).total,92300)
})
test('Per-set extras, a free heel pad, kit and independent trial pricing',()=>{
  assert.equal(quote([{...row,qty:10,logo:'company',heel:true}]).total,110750)
  assert.equal(quote([{...row,qty:10,logo:'emblem'}]).total,100250)
  assert.equal(quote([{...row,kit:'both'}]).total,90000)
  assert.equal(quote([{...row,qty:1}],fixture(),true).total,12500)
})
test('No partial sums, accidental free items or public data when disabled',()=>{
  const prices=fixture()
  assert.equal(quote([row],emptyPrices()),null)
  assert.equal(quote([row,{...row,material:'Rubber'}]),null)
  assert.equal(quote([{...row,kit:'boot',qty:11}]),null)
  prices.products.EVA.company=null
  assert.equal(quote([{...row,logo:'company'}],prices),null)
  prices.products.EVA.visible=false
  assert.equal(quote([row],prices),null)
  prices.enabled=false
  assert.equal(quote([{...row,material:'Classic'}],prices),null)
})
test('Reject invalid options and order quantities, and require contact details',()=>{
  for(const override of [{qty:0},{qty:1.25},{qty:999999},{logo:'other'},{year:'2500'},{material:'Classic',logo:'emblem'},{kit:'boot',heel:true},{material:'unknown'}]){
    assert.throws(()=>quote([{...row,...override}]))
  }
  assert.throws(()=>quote([row],fixture(),true))
  assert.throws(()=>validateRequest({sample:false,name:'  ',phone:'555000000',rows:[row]}))
  assert.throws(()=>validateRequest({sample:false,name:'A',phone:'not a phone',rows:[row]}))
  const checked=validateRequest({sample:false,name:'A',phone:'555000000',rows:[row]})
  assert.deepEqual(Object.keys(checked),['sample','rows'])
})
test('Reject duplicate thresholds and non-integer or negative tetri',()=>{
  const prices=fixture()
  prices.products.EVA.tiers[1].min=1
  assert.throws(()=>validatePrices(prices))
  for(const amount of [0,-1,9.2,'50',NaN]){
    const prices=fixture()
    prices.products.EVA.tiers[0].cabin=amount
    assert.throws(()=>validatePrices(prices))
  }
})
