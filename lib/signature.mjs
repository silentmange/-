import {businessEmail} from './contact-address.mjs'
const site='https://www.moarge.ge/'
const georgian=s=>/[\u10A0-\u10FF\u1C90-\u1CBF]/.test(String(s).split('——')[0])
const phones=[
 ['თბილისი','Tbilisi','+995 599 97 95 65','https://maps.app.goo.gl/L1RBS76tz64ihZfaA'],
 ['გორი','Gori','+995 599 41 21 15','https://www.google.com/maps/dir/?api=1&destination=Moarge%2C%205%20Mikheil%20Lomonosov%20Street%2C%20Gori&destination_place_id=ChIJ-dSzTAyfREARL8-7lpb_owU'],
 ['კორპორატიული გაყიდვები · გიორგი','Corporate sales · Giorgi','+995 599 72 60 06',site+'business/']
]
const html=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const link=(url,text)=>'<a style="color:#0D1726;text-decoration:none" href="'+html(url)+'">'+html(text)+'</a>'
const social=[['Facebook','https://www.facebook.com/moargeauto'],['Instagram','https://www.instagram.com/moargemoarge/'],['TikTok','https://www.tiktok.com/@moargemoarge']]
export const languageOf=text=>georgian(text)?'ka':'en'
export function closing(language){
 const ka=language==='ka',i=ka?0:1
 const greeting=ka?'პატივისცემით,':'Best regards,'
 const brand=ka?'MOARGE · მოარგე':'MOARGE · Custom car mats'
 const text=[greeting,brand,businessEmail+'  ·  '+site,...phones.map(p=>p[i]+'  '+p[2])].join('\n')
 const block='<div style="font:14px/1.6 Arial,sans-serif;color:#0D192B;margin-top:22px;max-width:495px"><div>'+greeting+'</div><div style="border-left:3px solid #FFDA17;padding:4px 0 3px 14px;margin-top:10px"><img src="'+site+'business/media/brand-'+(ka?'ka':'en')+'-light.png" width="180" alt="MOARGE" style="display:block;margin-bottom:6px"><strong style="font-size:17px">'+brand+'</strong><br>'+link('mailto:'+businessEmail,businessEmail)+' &nbsp;·&nbsp; '+link(site,'moarge.ge')+'<div style="margin:10px 0">'+phones.map(p=>link(p[3],p[i])+' &nbsp;'+link('tel:'+p[2].replaceAll(' ',''),p[2])).join('<br>')+'</div>'+social.map(([label,url])=>link(url,label)).join(' &nbsp;·&nbsp; ')+'</div></div>'
 return {text,html:block}
}
export function outgoing(d){
 const body=d.body.trim(),sign=d.closing||closing(d.lang==='ka'||d.lang==='en'?d.lang:languageOf(body))
 const [message,...parts]=body.split('—— გადაგზავნილი წერილი ——')
 const quote=parts.length?'\n\n—— გადაგზავნილი წერილი ——'+parts.join('—— გადაგზავნილი წერილი ——'):''
 const part=s=>'<div style="font:16px/1.6 Arial,sans-serif;color:#0D192B">'+html(s).replace(/\n/g,'<br>')+'</div>'
 return {text:message.trim()+'\n\n'+sign.text+quote,html:part(message.trim())+sign.html+(quote?part(quote):'')}
}
