import {openFile,readJson,releasePath,chunkName} from '../lib/production.mjs'
export default async function handler(req,res){
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end()
 const id=req.query.mediaId
 if(typeof id!=='string'||!/^[\da-f-]{36}$/.test(id))return res.status(404).end()
 try{
  const file=(await readJson(releasePath))?.body._media?.[id]
  if(!file)return res.status(404).end()
  res.setHeader('Cache-Control','public,max-age=300,s-maxage=3600')
  res.setHeader('Content-Type',file.mime)
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Accept-Ranges','bytes')
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  const from=m?Number(m[1]):0,end=m?.[2]?Math.min(+m[2]+1,file.size):file.size
  if(end<=from)return res.status(416).end()
  if(m){res.status(206);res.setHeader('Content-Range','bytes '+from+'-'+(end-1)+'/'+file.size)}
  res.setHeader('Content-Length',end-from)
  if(req.method==='HEAD')return res.end()
  for(let i=Math.floor(from/2100000);i*2100000<end;i++){
   const chunk=await openFile(chunkName(id,i))
   const data=Buffer.from(await new Response(chunk.stream).arrayBuffer())
   res.write(data.subarray(Math.max(0,from-i*2100000),end-i*2100000))
  }
  res.end()
 }catch{if(!res.headersSent)res.status(503);res.end()}
}
