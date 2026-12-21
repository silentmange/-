import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {sms,change} from '../lib/sms.mjs'
import {estimate,page} from '../lib/sms-page.mjs'
test('SMS access',async()=>{
 const pins={}
 for(const name of ['alex','giorgi','cotne','fourth']){
 const email=name+'@example.invalid'
 if(name!=='fourth')pins[name]=createHash('sha256').update('moarge-mail/v1/'+email).digest('hex')
 for(const path of ['sms','sms/data']){
 const res={status(n){this.code=n;return this},json(){},setHeader(){},end(){}}
 await sms({method:'GET'},res,path,{},async()=>Response.json({email,owner:true,a:{orders:true}}),{pins,readJson:async()=>null})
 assert.equal(res.code||200,name==='fourth'?403:200)
 }
 }
})
test('SMS suppression',()=>{
 const db={people:{},audit:[],drafts:[],rev:0},phone='500000000'
 const add=()=>change(db,{action:'import',rows:'+995'+phone},'alex')
 const draft=()=>change(db,{action:'draft',ids:[phone],body:'test',when:''},'alex')
 add();assert.throws(draft)
 for(const status of ['yes','off']){
 change(db,{action:'consent',phone,status,proof:'fixture'},'cotne')
 add()
 if(status==='yes')draft();else assert.throws(draft)
 }
 assert.equal(db.drafts.length,1)
 assert.deepEqual(estimate('ა'.repeat(70),353),[1,'4.06'])
 assert.deepEqual(estimate('ა'.repeat(71),353),[2,'8.12'])
 new Function(page().split('<script>')[1].split('</script>')[0])
})
