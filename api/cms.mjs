import {authenticate,acceptChunk,publish,inbox} from '../lib/production.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Vary','Origin')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(req.headers.origin!=='https://orders.moarge.ge')return res.status(403).end()
 res.setHeader('Access-Control-Allow-Origin','https://orders.moarge.ge')
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
 if(req.method==='OPTIONS')return res.status(204).end()
 if(req.method!=='POST'||!/^application\/json\b/.test(req.headers['content-type']||''))return res.status(405).end()
 try{
  const x=authenticate(req.body)
  if(!x)return res.status(403).end()
  if(x.mode==='inbox')return res.status(200).json(await inbox(x.cursor))
  if(x.mode==='chunk')return res.status(200).json(await acceptChunk(x))
  if(x.mode==='publish')return res.status(200).json(await publish(x))
  return res.status(400).end()
 }catch(e){return res.status(e.message==='conflict'?409:503).end()}
}

