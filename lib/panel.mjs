import {randomBytes} from 'node:crypto'
export function workspacePanel(res,title,client,extra=''){
 const nonce=randomBytes(18).toString('base64')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; img-src 'self'; manifest-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-"+nonce+"'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
 res.status(200).end(`<!doctype html><html lang="ka"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><meta name="apple-mobile-web-app-title" content="Moarge Workflow"><meta name="theme-color" content="#0D1726"><link rel="icon" type="image/png" sizes="64x64" href="/admin/moarge-workflow-64.png"><link rel="apple-touch-icon" href="/admin/moarge-admin-180.png"><link rel="manifest" href="/admin/app.webmanifest"><title>${title} · Moarge Workflow</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f7fd;color:#102447;font:15px/1.6 system-ui,sans-serif;--blue:#1954ed;--soft:#eaf1ff;--line:#dce4f0;--muted:#536682}
body{padding:env(safe-area-inset-top) max(12px,env(safe-area-inset-right)) calc(34px + env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
main{margin:auto;max-width:1040px}header,.row,nav,.between,.btn,button{display:flex;align-items:center;gap:10px}.between,header{justify-content:space-between}
header{padding:22px 0 16px}img{border-radius:13px;width:47px}h1,h2,h3,p{margin:0;overflow-wrap:anywhere}h1{font-size:23px;letter-spacing:-.7px;line-height:1.35}h2{font-size:18px;letter-spacing:-.4px}h3{font-size:15px}p{white-space:pre-wrap}small,.muted{color:var(--muted);font-size:13px}label{display:grid;gap:5px;font-weight:600;font-size:13px}
a{color:var(--blue);text-decoration:none}button,.btn,select,input,textarea{padding:10px 14px;font:inherit;border:1px solid var(--line);background:white;color:inherit;border-radius:13px;min-height:44px;min-width:0}button,.btn{cursor:pointer;font-weight:650;justify-content:center;font-size:14px;line-height:1.4;text-align:center}button:disabled{cursor:wait;opacity:.6}button:hover,.btn:hover{border-color:#aac2ff}.soft,.active{color:#1246c7;background:var(--soft);border-color:transparent}
.primary{background:var(--blue);border-color:var(--blue);color:white}input,select,textarea{font-size:16px;width:100%;font-weight:400}textarea{resize:vertical;line-height:1.55;display:block}
nav,.card{border:1px solid var(--line);background:#fff;border-radius:19px;padding:18px;box-shadow:0 4px 15px #192b5704}nav{padding:5px;gap:4px;margin-bottom:16px}nav button{flex:1;border:0;color:#526582}nav .active{background:#124fea;color:white}.pill{font-size:12px;background:var(--soft);color:#1447bf;padding:3px 9px;font-weight:650;border-radius:10px;display:inline-block}.stack{display:grid;gap:13px;align-content:start}.wrap{flex-wrap:wrap}.grow{flex:1;min-width:0}.empty{text-align:center;padding:44px 16px}.empty b{display:block;margin-bottom:6px}.danger{color:#ae323c}.ok{color:#047859}
section,article,div,form,span,small{min-width:0;overflow-wrap:anywhere}#toast{position:fixed;z-index:10;bottom:calc(env(safe-area-inset-bottom) + 16px);left:50%;transform:translateX(-50%);width:max-content;max-width:93vw;padding:13px 18px;background:#112449;color:white;border-radius:15px;box-shadow:0 6px 16px #16265d20}#toast:empty,[hidden]{display:none!important}svg{flex:none;width:19px;height:19px}button:focus-visible,a:focus-visible,input:focus,select:focus,textarea:focus{outline:3px solid #82adff;outline-offset:1px}
@media(max-width:630px){header{padding:16px 0;gap:6px}header .row{gap:8px}header img{width:35px}h1{font-size:18px}h2{font-size:16px}header small{font-size:11px}button,.btn{padding:9px 11px;font-size:13px;gap:6px}nav button{font-size:12px;padding:8px 3px}nav{margin-bottom:12px}.card{padding:14px;border-radius:16px}.stack{gap:11px}.row,.between{gap:8px}}
${extra}/* MOARGE WHITE */body{background:#F5F7F9;color:#0D192B;--blue:#0D1726;--soft:#FFF8D6;--line:#DEE4EA;--muted:#465569}button.primary,.btn.primary,.primary{background:#FFDA17!important;color:#0D1726!important;border-color:#FFDA17!important}nav .active{background:#0D1726;color:white}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #645500;outline-offset:2px}</style></head><body><main><header><div class="row"><img src="/admin/moarge-admin-180.png" alt=""><div><small>MOARGE WORKFLOW</small><h1>${title}</h1></div></div><div class="row"><a id="back" class="btn" href="/admin" hidden>← პანელი</a><button id="logout" type="button" hidden>გასვლა</button></div></header><div id="app"><div class="card">იტვირთება…</div></div></main><div role="status" id="toast"></div><script nonce="${nonce}">(${bootstrap.toString()})(${client.toString()})</script></body></html>`)
}
function bootstrap(client){
 const $=s=>document.querySelector(s),app=$('#app')
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 let timer
 const toast=(s,ms=4000)=>{clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',ms)}
 const when=s=>{
  const d=new Date(new Date(s.includes('T')?s:s.replace(' ','T')+'Z').getTime()+14400000)
  const f=n=>String(n).padStart(2,'0')
  return f(d.getUTCDate())+'.'+f(d.getUTCMonth()+1)+'.'+d.getUTCFullYear()+' · '+f(d.getUTCHours())+':'+f(d.getUTCMinutes())
 }
 async function request(url,data){
  const res=await fetch('/admin/'+url,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':data instanceof Blob?'application/octet-stream':'application/json'},body:data instanceof Blob?data:JSON.stringify(data)})
  const x=await res.json().catch(()=>({}))
  if([401,403].includes(res.status)){
   app.innerHTML='<div class="card">წვდომა აღარ არის ხელმისაწვდომი. <a href="/admin">პანელზე დაბრუნება</a></div>'
   if(res.status===401)location.replace('/admin')
   throw Error('წვდომა შეწყდა')
  }
  if(!res.ok)throw Error(x.message||({409:'მონაცემები შეიცვალა. განაახლე გვერდი.',413:'ფაილი ძალიან დიდია.',400:'გადაამოწმე შეყვანილი მონაცემები.'})[res.status]||'კავშირი ვერ დამყარდა. სცადე ხელახლა.')
  return x
 }
 $('#logout').onclick=async()=>{try{await request('logout',{});location.replace('/admin/signed-out')}catch(e){toast(e.message)}}
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 client({$,app,esc,toast,when,request})
}
