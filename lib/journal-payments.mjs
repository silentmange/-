// Use the caller's existing workspace session for every read and write.
// Never accept a replacement order, a payment status or a total from this dialog.
const branches = ['gori','tbilisi']
const accounts = ['bog30','tbc51','business']
const failure = (status,error) => Response.json({error},{status})
const dateOK = value => typeof value==='string' && /^20\d\d-\d\d-\d\d$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value

export async function recordPayment(input, request) {
  const {id,branch,date,revision,amount,payment,account} = input || {}
  if (input?.confirm!==true || typeof id!=='string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
    || !branches.includes(branch) || !dateOK(date) || !Number.isSafeInteger(revision) || revision<0
    || !Number.isSafeInteger(amount) || amount<=0) return failure(400,'invalid')
  const bank = ['card','business','tbc_split'].includes(payment)
  if (bank ? !accounts.includes(account) : !['cash','gb','split'].includes(payment) || account!=null)
    return failure(400,'method')

  const access = await request('/studio/me')
  if (!access.ok) return access
  const user = await access.json()
  if (user.lens || user.a?.[branch]!==2) return failure(403,'forbidden')
  const day = await request('/api/orders?'+new URLSearchParams({branch,date}))
  if (!day.ok) return day
  const order = (await day.json()).orders.find(row=>row.id===id)
  if (!order || order.branch!==branch || order.date!==date || order.revision!==revision
    || !['unpaid','partial'].includes(order.paid)) return failure(409,'order_changed')

  const partial = order.paid==='partial'
  const received = partial ? order.received : 0
  if (!Number.isSafeInteger(received) || received<0 || !Number.isSafeInteger(order.price)
    || amount>order.price-received) return failure(400,'amount')
  const total = received+amount
  const full = total===order.price
  if (partial && (payment!==order.payment || (account??null)!==(order.cardTerminal??null)))
    return failure(409,'method_locked')
  if ((payment==='business')!==(order.payment==='business')
    || (order.payment==='tbc_split' && payment!=='tbc_split')
    || (['gb','split'].includes(payment) && (!full || payment!==order.payment))) return failure(400,'method')

  // The order service checks branch permissions, invoice locks and revision
  // again at write time. Its own accounting rules handle the amount once.
  const next = {...order,paid:full?'paid':'partial',payment,collection:0}
  for (const key of ['id','orderNo','confirmed','confirmationRev','dispatch','invoiceLinked','received','cardTerminal']) delete next[key]
  if (!full) next.received=total
  if (bank) next.cardTerminal=account
  return request('/api/orders/'+id,'PATCH',Buffer.from(JSON.stringify(next)))
}

// The journal accepts at most 366 days per query. Include launch year,
// all following years and forward bookings through the next calendar year.
const firstYear = 2026
const lastYear = () => Math.max(firstYear, new Date(Date.now()+14400000).getUTCFullYear())+1
async function paidCount(request) {
  const session = await request('/api/session')
  if (!session.ok) throw Error('scope')
  const allowed = (await session.json()).branches
  if (!Array.isArray(allowed) || !allowed.length || !allowed.every(b=>branches.includes(b))) throw Error('scope')
  const branch = branches.every(b=>allowed.includes(b)) ? 'all' : allowed[0]
  const seen = new Set()
  let count = 0
  for (let year=firstYear;year<=lastYear();year++) {
    const query = new URLSearchParams({branch,from:year+'-01-01',to:year+'-12-31'})
    for (;;) {
      const page = await request('/api/orders?'+query)
      if (!page.ok) throw Error('journal')
      const {orders,nextCursor} = await page.json()
      if (!Array.isArray(orders)) throw Error('journal')
      for (const item of orders) {
        if (!allowed.includes(item.branch) || !item.id || seen.has(item.id)) throw Error('inconsistent')
        seen.add(item.id)
        if (item.paid==='paid') count++
      }
      if (nextCursor==null) break
      if (!orders.length || typeof nextCursor!=='string' || nextCursor===query.get('cursor')) throw Error('cursor')
      query.set('cursor',nextCursor)
    }
  }
  return count
}

export async function journalResponse(path, response, request) {
  if (!response.ok) return response
  if (path==='api/orders') {
    const data = await response.json()
    for (const item of data.orders) item.confirmed=item.paid==='paid'
    return Response.json(data)
  }
  if (path==='studio/stats') {
    const stats = await response.json()
    if (Object.hasOwn(stats,'orders')) {
      try { stats.orders=await paidCount(request) }
      catch { stats.orders='—' }
    }
    return Response.json(stats)
  }
  return response
}

export function journalPage(html,path) {
  if (path==='home') return html.replace("'დადასტურებული შეკვეთები','confirmed'",()=>"'გადახდილი შეკვეთები · "+firstYear+"–"+lastYear()+"','confirmed'")
  if (path!=='orders') return html
  // Only replace the legacy journal slot. Leave a native payment UI intact.
  const start=html.indexOf('function journalConfirmation(o){')
  const end=html.indexOf('function actionBar(o){',start)
  if (start<0 || end<start || end-start>3200 || !html.slice(start,end).includes('/studio/confirm')) return html
  const fn='function journalConfirmation(o){return ('+paymentButton.toString()+')(o,canWriteBranch,refresh)}\n'
  return html.slice(0,start)+fn+html.slice(end)
}

// Self-contained browser component included only in authenticated journal HTML.
function paymentButton(order,canEdit,reload) {
  if (!['unpaid','partial'].includes(order.paid) || !canEdit(order.branch)) return document.createDocumentFragment()
  const el=(tag,text,css='')=>{
    const item=document.createElement(tag)
    item.textContent=text
    item.style.cssText=css
    return item
  }
  const primary='border:0;border-radius:12px;background:#2055db;color:white;font-weight:700;padding:11px 18px;min-height:46px;height:auto;white-space:normal;'
  const open=el('button','გადახდა',primary+'width:auto;margin-top:10px')
  open.type='button'
  open.onclick=()=>{
    const partial=order.paid==='partial'
    const paid=partial?order.received:0
    const left=order.price-paid
    const format=n=>(n/100).toFixed(2).replace('.',',')+' ₾'
    const dialog=el('dialog','','margin:auto;width:min(92vw,400px);box-sizing:border-box;max-height:88dvh;overflow:auto;color:#132544;background:white;padding:20px;border:1px solid #dae3f2;border-radius:22px;box-shadow:0 18px 80px #0a214a55;font:16px/1.55 system-ui')
    dialog.setAttribute('aria-label','გადახდა '+order.orderNo)
    dialog.append(el('small',order.orderNo+'  ·  '+order.make+' '+order.model,'color:#516686;overflow-wrap:anywhere'),
      el('h2','გადახდა','margin:2px 0 12px;font-size:23px'))
    const panel=el('div','','background:#eef4ff;padding:11px 14px;border-radius:14px')
    for (const [label,n] of [['სულ',order.price],['მიღებულია',paid],['დარჩენილია',left]]) {
      const row=el('div',label,'display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;'+(label==='დარჩენილია'?'font-weight:bold;color:#1747ba':'font-size:14px'))
      row.append(el('span',format(n)))
      panel.append(row)
    }
    dialog.append(panel)
    const field=(name,choices)=>{
      const label=el('label',name,'display:block;color:#152848;font-weight:600;margin:12px 0 0;font-size:15px')
      const box=el(choices?'select':'input','','display:block;margin:4px 0 0;width:100%;height:48px;border:1px solid #becce0;border-radius:10px;background:white;color:#152848;padding:8px 10px;font-size:16px;box-sizing:border-box')
      if (choices) for (const [value,text] of choices) box.add(new Option(text,value))
      label.append(box)
      dialog.append(label)
      return box
    }
    const amount=field('ახლა მიღებული თანხა (₾)')
    amount.inputMode='decimal'
    amount.value=(left/100).toFixed(2)
    amount.onfocus=()=>amount.select()
    const choices=[['','აირჩიე მეთოდი'],['cash','ქეში'],['card','ბანკი'],['tbc_split','TBC განაწილება']]
    if (order.payment==='business') choices.push(['business','ბიზნეს ჩარიცხვა'])
    if (order.payment==='gb') choices.push(['gb','GB'])
    if (order.payment==='split') choices.push(['split','განაწილება'])
    const method=field('გადახდის მეთოდი',choices)
    method.value=order.payment||''
    method.disabled=partial||['business','tbc_split'].includes(order.payment)
    const bank=field('ანგარიში',[['','აირჩიე ანგარიში'],['bog30','BOG30'],['tbc51','TBC51'],['business','ბიზნეს ანგარიში']])
    bank.value=order.cardTerminal||''
    bank.disabled=partial
    if (order.collection>0) dialog.append(el('p','შენახვისას საკურიერო ამოსაღები თანხა განულდება.','font-size:14px;color:#865011'))
    const note=el('p','','margin:12px 0;font-size:14px')
    note.setAttribute('aria-live','polite')
    const save=el('button','გადახდის შენახვა',primary+'width:100%')
    const cancel=el('button','გაუქმება','margin-top:6px;background:white;color:#334c6c;border:0;width:100%;min-height:44px')
    save.type=cancel.type='button'
    dialog.append(note,save,cancel)
    let busy=false
    function validate(){
      const raw=amount.value.trim().replace(',','.')
      const [units,cents='']=raw.split('.')
      const n=/^\d{1,8}(?:\.\d{1,2})?$/.test(raw)?Number(units)*100+Number(cents.padEnd(2,'0')):0
      const wire=['card','business','tbc_split'].includes(method.value)
      bank.parentElement.style.display=wire?'block':'none'
      const issue=(!n||n>left)?'თანხა ნულზე მეტი უნდა იყოს და ნაშთს არ უნდა აღემატებოდეს.':
        !method.value?'აირჩიე გადახდის მეთოდი.':
        wire&&!bank.value?(partial?'ანგარიშის დასაზუსტებლად გახსენი რედაქტირება.':'აირჩიე ანგარიში.'):
        n!==left&&!wire&&method.value!=='cash'?'ნაწილობრივი გადახდისთვის აირჩიე ქეში, ბანკი ან TBC განაწილება.':''
      note.textContent=issue||(n===left?'შეკვეთა ავტომატურად დადასტურდება.':'დარჩება გადასახდელი '+format(left-n))
      note.style.color=issue?'#91440f':'#075f4b'
      save.disabled=busy||!!issue
      save.style.opacity=save.disabled?'0.55':'1'
      return {amount:n,payment:method.value,account:wire?bank.value:undefined}
    }
    amount.oninput=method.onchange=bank.onchange=validate
    validate()
    dialog.oncancel=e=>{if (busy) e.preventDefault()}
    cancel.onclick=()=>dialog.close()
    dialog.onclose=()=>dialog.remove()
    save.onclick=async()=>{
      if (busy||save.disabled) return
      const data=validate()
      if (save.disabled) return
      busy=true
      for (const item of [cancel,save,amount,method,bank]) item.disabled=true
      save.textContent='ინახება…'
      let error=''
      try {
        const {id,revision,date,branch}=order
        const r=await fetch('/admin/order-payment',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id,revision,date,branch,...data,confirm:true})})
        const reply=await r.json()
        if (r.ok&&reply.id===id&&reply.revision===revision+1) {
          dialog.close()
          open.disabled=true
          try {await reload()} catch {location.reload()}
          return
        }
        if (reply.error==='invoice_linked') error='გადახდის მეთოდი და ანგარიში ინვოისს უნდა ემთხვეოდეს.'
        else if (r.status===409) error='შეკვეთა შეიცვალა. გადაამოწმე განახლებული ნაშთი.'
        else if (r.status===403) error='ამ ფილიალში გადახდის ჩაწერის უფლება არ გაქვს.'
        else if (r.status===400) error='გადაამოწმე თანხა, გადახდის მეთოდი და შეკვეთის დეტალები.'
      } catch {}
      busy=false
      note.textContent=error||'შენახვა ვერ დადასტურდა. ხელახლა ცდამდე შეამოწმე ნაშთი.'
      note.style.color='#ae293d'
      save.remove()
      cancel.disabled=false
      cancel.textContent='ჟურნალის განახლება'
      dialog.onclose=()=>{dialog.remove();reload().catch(()=>location.reload())}
    }
    document.body.append(dialog)
    dialog.showModal()
    cancel.focus({preventScroll:true})
  }
  return open
}
