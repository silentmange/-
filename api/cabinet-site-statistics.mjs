import { createHmac, timingSafeEqual } from 'node:crypto';

const ORIGINS = ['https://orders.moarge.ge','https://moarge-orders-preview.upliftingvole129.chatgpt.site','https://moarge.ge','https://www.moarge.ge'];
const ACCOUNT = '6ce78d8fc6fa67f01eb2a0899189ed6f';
const SITE = 'c65c308a1424468cbfa54cc1b781eae8';
const periods = new Set(['1','7','30']);
const query = `query MoargeStats($account:string!,$f:AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!){
 viewer { accounts(filter:{accountTag:$account}){
 total:rumPageloadEventsAdaptiveGroups(limit:1,filter:$f){count sum{visits}}
 pages:rumPageloadEventsAdaptiveGroups(limit:6,orderBy:[count_DESC],filter:$f){count dimensions{requestPath}}
 }} }`;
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
 res.setHeader('Vary','Origin');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 if (!ORIGINS.includes(req.headers.origin)) return res.status(403).json({error:'not_authorized'});
 res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
 res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
 res.setHeader('Access-Control-Allow-Headers','Authorization');
 if (req.method === 'OPTIONS') return res.status(204).end();
 if (req.method !== 'GET') return res.status(405).json({error:'method_not_allowed'});
 const days = new URL(req.url,'https://www.moarge.ge').searchParams.get('days');
 if (!periods.has(days)) return res.status(400).json({error:'invalid_period'});
 const key=process.env.MOARGE_ANALYTICS_BRIDGE_KEY || '', cfToken=process.env.MOARGE_WEB_ANALYTICS_READ_TOKEN || '';
 if (!/^[a-f0-9]{64}$/.test(key) || !cfToken) return res.status(503).json({error:'not_connected'});
 if (!validToken(req.headers.authorization,days,key,Math.floor(Date.now()/1000))) return res.status(403).json({error:'not_authorized'});
 try {
  const now=Date.now(), fmt=t=>new Date(t).toISOString().slice(0,19)+'Z';
  const upstream=await fetch('https://api.cloudflare.com/client/v4/graphql',{method:'POST', headers:{'Authorization':'Bearer '+cfToken,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{account:ACCOUNT,f:{siteTag:SITE,datetime_geq:fmt(now-Number(days)*864e5),datetime_lt:fmt(now)}}}),signal:AbortSignal.timeout(7000),redirect:'error'});
  if(!upstream.ok) throw Error('http');
  const body=await upstream.json(),row=body?.data?.viewer?.accounts?.[0];
  if(body?.errors?.length || !Array.isArray(row?.total) || !Array.isArray(row?.pages)) throw Error('response');
  const total=row.total[0];
  return res.status(200).json({visits:total?count(total.sum?.visits):0,pageViews:total?count(total.count):0,pages:row.pages.filter(x=>typeof x.dimensions?.requestPath==='string'&&/^\/(?:eva\/?|business\/?)?$/.test(x.dimensions.requestPath)).map(x=>({path:x.dimensions.requestPath.replace(/\/$/,'')||'/',pageViews:count(x.count)}))});
 } catch { return res.status(502).json({error:'analytics_unavailable'}); }
}
