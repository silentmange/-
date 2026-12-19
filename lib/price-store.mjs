import {emptyPrices,validatePrices} from './corporate-prices.mjs'

const key='moarge:business:prices:v1'
export function hasPriceStorage(){
  const url=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL
  const token=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN
  return Boolean(url?.startsWith('https://')&&token)
}
async function command(...args){
  const url=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL
  const token=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN
  if(!url?.startsWith('https://')||!token)throw Error('Missing price storage')
  const response=await fetch(url,{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(args),signal:AbortSignal.timeout(4500),redirect:'error',cache:'no-store'
  })
  if(!response.ok)throw Error('Price storage unavailable')
  const data=await response.json()
  if(data.error||!Object.hasOwn(data,'result'))throw Error('Storage command failed')
  return data.result
}
export async function loadPrices(){
  const value=await command('GET',key)
  return value===null?emptyPrices():validatePrices(JSON.parse(value))
}
export async function savePrices(prices){
  const result=await command('SET',key,JSON.stringify(prices))
  if(result!=='OK')throw Error('Price update failed')
}
