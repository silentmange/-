import {live,readJson,pricesPath} from '../lib/production.mjs'
import {hasPriceStorage,loadPrices} from '../lib/price-store.mjs'
import {validateRequest,estimate} from '../lib/corporate-prices.mjs'

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Robots-Tag','noindex')
  if(req.method!=='POST')return res.status(405).end()
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(415).end()
  let request
  try{
    request=validateRequest(req.body)
  }catch{return res.status(400).json({error:'invalid-order'})}
  if(live()){
    try{
      const prices=(await readJson(pricesPath))?.body.pricing?.body
      if(prices)return res.status(200).json({quote:estimate(prices,request)})
    }catch{if(!hasPriceStorage())return res.status(200).json({quote:null,mode:'manual'})}
  }
  if(!hasPriceStorage())return res.status(200).json({quote:null,mode:'manual'})
  try{
    const quote=estimate(await loadPrices(),request)
    return res.status(200).json({quote})
  }catch{return res.status(503).json({quote:null})}
}
