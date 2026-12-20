import {readJson,saveWindow} from '../lib/production.mjs'
import { createHmac, timingSafeEqual } from 'node:crypto';

const ORIGINS = ['https://moarge-orders-preview.upliftingvole129.chatgpt.site','https://moarge.ge','https://www.moarge.ge'];
const ACCOUNT = '6ce78d8fc6fa67f01eb2a0899189ed6f';
const SITE = 'c65c308a1424468cbfa54cc1b781eae8';
const periods = new Set(['1','7','30']);

function validToken(authorization, days, key, now) {
 const parsed = /^Bearer (1|7|30)\.([0-9]{10})\.([0-9a-f]{64})$/.exec(authorization || '');
 if (!parsed || parsed[1] !== days || +parsed[2] < now || +parsed[2] > now + 90) return false;
 const sig = createHmac('sha256', Buffer.from(key,'hex')).update('moarge-site-stats-v1:' + days + '.' + parsed[2]).digest();
 return timingSafeEqual(sig, Buffer.from(parsed[3], 'hex'));
}
function count(value) {
 if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1e12) throw Error('count');
 return Math.round(value);
}
export default async function handler(req,res) {
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Vary','Origin, Sec-Fetch-Site');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 // Browsers normally omit Origin on a same-origin GET from the www admin.
 // Only that request can skip CORS. The signed period ticket is always required.
 const {origin,host}=req.headers;
 const localRead=req.method==='GET' && origin===undefined && host==='www.moarge.ge' &&
  req.headers['sec-fetch-site']==='same-origin';
 if (!localRead) {
  if (!ORIGINS.includes(origin)) return res.status(403).json({error:'not_authorized'});
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Authorization');
 }
 if (req.method === 'OPTIONS') return res.status(204).end();
 if (req.method !== 'GET') return res.status(405).json({error:'method_not_allowed'});
 const days = new URL(req.url,'https://www.moarge.ge').searchParams.get('days');
 if (!periods.has(days)) return res.status(400).json({error:'invalid_period'});
 const key=process.env.MOARGE_ANALYTICS_BRIDGE_KEY || '', cfToken=process.env.MOARGE_WEB_ANALYTICS_READ_TOKEN || '';
 if (!/^[a-f0-9]{64}$/.test(key) || !cfToken) return res.status(503).json({error:'not_connected'});
 if (!validToken(req.headers.authorization,days,key,Math.floor(Date.now()/1000))) return res.status(403).json({error:'not_authorized'});
 try {
  const end=Math.floor(Date.now()/300000)*300000
  const key='analytics/window-1/'+end+'.json'
  const previous=await readJson(key)
  let periods=previous?.body
  if(!periods){
   const fresh=await fetchPeriods(cfToken,end)
   try{await saveWindow(key,fresh);periods=fresh}
   catch{periods=(await readJson(key))?.body;if(!periods)throw Error('cache')}
  }
  return res.status(200).json(periods[days])
 }catch{return res.status(502).json({error:'analytics_unavailable'})}
}

// Query non-overlapping windows together, then compute the 7 and 30 day
// roll-ups from the very same results for both admin screens.
const slots=[[0,1],[1,7],[7,30]]
const type='AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!'
const query=`query MoargeStats($account:string!,${slots.map((_,i)=>'$w'+i+':'+type).join(',')}){
 viewer { accounts(filter:{accountTag:$account}){
 ${slots.map((_,i)=>`window${i}:rumPageloadEventsAdaptiveGroups(limit:500,orderBy:[count_DESC],filter:$w${i}){count sum{visits} dimensions{requestPath}}`).join('\n')}
 }} }`
function canonical(path){
 const p=String(path||'/').split(/[?#]/)[0].replace(/\/index\.html$/i,'/').replace(/\/+$/,'')||'/'
 return /^\/(?:business|eva|classic|rubber|gallery|contact)?$/.test(p)?p:'/other'
}
export function periodsOf(rows,end){
 const out={},pages=new Map()
 let visits=0
 const d=new Date(end+14400000)
 const until=d.toISOString().slice(0,10).split('-').reverse().join('.')+' '+d.toISOString().slice(11,16)+' (თბილისი)'
 for(const [index,slot] of slots.entries()){
  const period=rows?.['window'+index]
  if(!Array.isArray(period)||period.length>=500)throw Error('window')
  for(const v of period){
   const path=canonical(v.dimensions?.requestPath)
   visits+=count(v.sum?.visits)
   pages.set(path,(pages.get(path)||0)+count(v.count))
  }
  const list=Array.from(pages,([path,pageViews])=>({path,pageViews})).sort((a,b)=>b.pageViews-a.pageViews)
  out[slot[1]]={until,visits,pageViews:list.reduce((n,x)=>n+x.pageViews,0),pages:list}
 }
 return out
}
async function fetchPeriods(token,end){
 const fmt=days=>new Date(end-days*86400000).toISOString().slice(0,19)+'Z'
 const variables={account:ACCOUNT}
 slots.forEach(([to,from],i)=>{variables['w'+i]={siteTag:SITE,datetime_geq:fmt(from),datetime_lt:fmt(to)}})
 const upstream=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(7000),redirect:'error'})
 if(!upstream.ok)throw Error('http')
 const body=await upstream.json()
 if(body?.errors?.length)throw Error('response')
 return periodsOf(body?.data?.viewer?.accounts?.[0],end)
}
