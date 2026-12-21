// Preserve the existing order and finance clients. Only local workspace routes change.
function installWorkspace(){
 window.addEventListener('DOMContentLoaded',async()=>{
  const anchor=document.getElementById('moarge-logout')
  if(!anchor)return
  try{
   const r=await fetch('/admin/sms/access')
   if(r.ok&&(await r.json()).enabled){
    const a=document.createElement('a')
    a.href='/admin/sms';a.textContent='SMS მარკეტინგი';a.className='btn';a.style.cssText='display:block;margin-bottom:10px;text-align:center'
    anchor.before(a)
   }
  }catch{}
 })
 const original=window.fetch.bind(window)
 window.fetch=async (input,init)=>{
  if(typeof input==='string'&&/^\/(?:api|studio)\//.test(input))input='/admin'+input
  const file=init?.body
  if(input==='/admin/studio/media'&&file instanceof File){
   const id=crypto.randomUUID()
   let result
   for(let offset=0,index=0;offset<file.size;offset+=2100000,index++){
    const query=new URLSearchParams({file:id,total:file.size,index,mime:file.type})
    result=await original('/admin/media-part?'+query,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file.slice(offset,offset+2100000)})
    if(!result.ok)break
   }
   return result
  }
  const response=await original(input,init)
  if(response.status===401&&typeof input==='string'&&input.startsWith('/admin/')&&!document.getElementById('reauth')){
   const notice=document.createElement('a')
   notice.id='reauth'
   notice.style.cssText='position:fixed;z-index:2147483647;left:12px;bottom:16px;padding:14px;background:#153fd7;color:white;border-radius:12px'
   notice.textContent='სესია დასრულდა · ხელახლა შესვლა'
   notice.href='/admin'
   document.body.append(notice)
  }
  return response
 }

 // Render only the server-authorized badge. The order pages host their menu in a shadow root.
 let badge
 function attachBadge(){
  const root=document.getElementById('workspace-frame')?.shadowRoot||document
  const nav=root.querySelector('#rail nav')
  if(!nav||!badge?.enabled||nav.querySelector('[data-mail]'))return
  const a=document.createElement('a')
  a.className='nav';a.href='/admin/mail';a.dataset.mail='yes'
  a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="M3 6l9 7 9-7"/></svg>ფოსტა <span class="pill">'+Number(badge.count)+'</span>'
  nav.insertBefore(a,nav.children[1]||null)
 }
 document.addEventListener('DOMContentLoaded',()=>{
  original('/admin/mail/badge',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(b=>{badge=b;attachBadge()}).catch(()=>{})
 })
 // Uploaded draft images are private until publication. Leave the saved URL intact.
 const map=el=>{
  if(!el.matches?.('img,video,source'))return
  for(const a of ['src','poster']){
   const val=el.getAttribute(a)
   if(val&&/^\/(?:uploads|media)\//.test(val))el.setAttribute(a,'/admin'+val)
  }
 }
 new MutationObserver(records=>{
  if(badge?.enabled)attachBadge()
  for(const r of records){
   if(r.type==='attributes')map(r.target)
   for(const n of r.addedNodes){map(n);n.querySelectorAll?.('img,video,source').forEach(map)}
  }
 }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','poster']})
 document.addEventListener('click',async e=>{
  const button=e.composedPath().find(el=>el.id==='moarge-logout')
  if(!button)return
  e.preventDefault()
  button.disabled=true
  try{
   const res=await original('/admin/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
   if(res.ok)return location.replace('/admin/signed-out')
   throw Error()
  }catch{button.disabled=false;button.textContent='გამოსვლა ხელახლა'}
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
export function rewriteHTML(html,preview){
 // Do not modify paths inside user-edited JSON, public site URLs, or external API calls.
 if(preview)return html.replace(/(["'])\/(uploads|media|fit|business\/media|eva\/assets)\//g,'$1/admin/$2/')
  .replace(/<base href="\/([^"]*)"/g,'<base href="/admin/$1"')
 return html.replace(/(["'\x60(=])\/(orders|cashflow|templates|site-statistics|preview|media|api|studio|moarge-home\.png|site)(?=[/?"'#\x60&\s<>)]|$)/g,'$1/admin/$2')
  .replaceAll('href="/admin/moarge-home.png"', 'href="/admin/moarge-admin-180.png"')
  .replace('</head>', '<link rel="manifest" href="/admin/app.webmanifest"></head>')
  .replace('<div class="person">','<div class="person"><button id="moarge-logout" type="button" class="btn" style="width:100%;margin-bottom:10px">გასვლა</button>')
  .replace(/<head[^>]*>/i,head=>head+'<script>('+installWorkspace.toString()+')()</script>')
}
