// Disabled until the owner approves the public contact switch after a real domain test.
// This server-side gate is not a query parameter or a CMS edit.
export const businessEmail='info@moarge.ge'
export const publicContactApproved=false
export function withBusinessContact(html,enabled=publicContactApproved){
 if(!enabled)return html
 const link='<a href="mailto:'+businessEmail+'" data-business-email style="display:inline-flex;align-items:center;min-height:44px;max-width:100%;overflow-wrap:anywhere">'+businessEmail+'</a>'
 const data={'@context':'https://schema.org','@type':'Organization','@id':'https://www.moarge.ge/#organization',name:'MOARGE',url:'https://www.moarge.ge/',email:businessEmail,contactPoint:{'@type':'ContactPoint',contactType:'customer support',email:businessEmail,availableLanguage:['ka','en']}}
 // Home contacts are rendered again by the language switcher.
 function mount(email){
  const target=document.getElementById('site')
  if(!target)return
  const update=()=>{
   const contact=target.querySelector('footer .foot-main>div')
   if(!contact||contact.querySelector('[data-business-email]'))return
   const a=document.createElement('a')
   a.href='mailto:'+email
   a.dataset.businessEmail=''
   a.textContent=email
   a.style.cssText='display:inline-flex;align-items:center;min-height:44px;max-width:100%;overflow-wrap:anywhere'
   contact.append(a)
  }
  update()
  new MutationObserver(update).observe(target,{childList:true,subtree:true})
 }
 return html.replace('</head>','<script type="application/ld+json">'+JSON.stringify(data)+'</script></head>')
  .replace(/(<footer\b[^>]*><div class="wrap">[\s\S]*?)(<\/div><\/footer>)/,(_,body,end)=>body+link+end)
  .replace(/<a [^>]*class="contact-call"[^>]*>[\s\S]*?<\/a>/,a=>a+link)
  .replace(/(<div id="site">[\s\S]*?)(<\/main>)/,(_,body,end)=>body+link+end)
  .replace('</body>','<script>('+mount.toString()+')('+JSON.stringify(businessEmail)+')</script></body>')
}
