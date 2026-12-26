// Preview and server validation use the same payment rules. The server always
// rebuilds the change from its own copy of the order.
function planChange(order, operation, destination) {
  const {paid,price,payment,cardTerminal} = order
  const explicit=['bog30','tbc51','bog36','tbc46']
  const business=['bog36','tbc46']
  if (!Number.isSafeInteger(price) || price<=0 || !['unpaid','partial','paid'].includes(paid))
    return {skip:'invalid'}
  const received=paid==='paid'?price:paid==='partial'?order.received:0
  if (paid==='partial' && (!Number.isSafeInteger(received)||received<=0||received>=price)) return {skip:'invalid'}
  const mixed=payment==='mixed'
  const oldCash=mixed&&received?order.cashReceived:0
  const oldCard=mixed&&received?order.cardReceived:0
  if(mixed&&(!Number.isSafeInteger(oldCash)||oldCash<0||!Number.isSafeInteger(oldCard)||oldCard<0||
      oldCash+oldCard!==received||(oldCard>0&&![...explicit,'business'].includes(cardTerminal)))) return {skip:'invalid'}
  if (operation==='undo') {
    if (destination!==null) return {skip:'invalid'}
    return received ? {amount:received,state:'unpaid',method:payment,account:payment==='terminal'?'tbc46':cardTerminal} : {skip:'unpaid'}
  }
  if (!['settle','move'].includes(operation) || !['cash',...explicit,'business'].includes(destination))
    return {skip:'invalid'}
  const settle=operation==='settle'
  if (settle && paid==='paid') return {skip:'paid'}
  if (!settle && !received) return {skip:'unpaid'}
  // The legacy anonymous account can only be retained on a row already
  // assigned there, never selected as a new destination.
  if(destination==='business'&&cardTerminal!=='business')return {skip:'legacy'}
  if(payment==='terminal'){
    if(destination!=='tbc46')return {skip:'terminal'}
    if(!settle)return {skip:'same'}
    return {amount:price-received,state:'paid',method:'terminal',account:'tbc46'}
  }
  // Mixed receipts retain the actual cash and bank amounts. A settlement
  // allocates the outstanding amount to the selected destination; a move
  // reassigns only the existing bank portion, never the cash portion.
  if(mixed){
    if(!settle){
      if(destination==='cash'||!oldCard)return {skip:'mixed'}
      if(destination===cardTerminal)return {skip:'same'}
      return {amount:oldCard,state:paid,method:'mixed',account:destination,cashReceived:oldCash,cardReceived:oldCard}
    }
    const remaining=price-received
    if(destination==='cash')return {amount:remaining,state:'paid',method:'mixed',account:oldCard?cardTerminal:undefined,cashReceived:oldCash+remaining,cardReceived:oldCard}
    if(oldCard&&destination!==cardTerminal)return {skip:'partial'}
    if(destination==='business'&&!oldCard)return {skip:'legacy'}
    return {amount:remaining,state:'paid',method:'mixed',account:destination,cashReceived:oldCash,cardReceived:oldCard+remaining}
  }
  // A company transfer carries company fields and is only assigned to the
  // explicit business accounts. Older destinations may be kept unchanged.
  if (payment==='business' && !business.includes(destination)&&!(settle&&destination===cardTerminal&&[...explicit,'business'].includes(destination)))
    return {skip:'company'}
  if (payment==='tbc_split' && destination==='cash') return {skip:'tbc_split'}
  const method=destination==='cash'?'cash':['business','tbc_split'].includes(payment)?payment:'card'
  if(destination==='business'&&(method!==payment||destination!==cardTerminal))return {skip:'legacy'}
  const account=method==='cash'?undefined:destination
  const unchanged=method===payment && account===(cardTerminal??undefined)
  if (!settle && unchanged) return {skip:'same'}
  if (settle && paid==='partial' && !unchanged) return {skip:'partial'}
  if (order.branch==='gori' && method==='cash' && payment==='cash' && !order.cashBucket)
    return {skip:'legacy'}
  return {amount:settle?price-received:received,state:settle?'paid':paid,method,account}
}

const error=(status,code)=>Response.json({error:code},{status})
const validItem=x=>x && typeof x.id==='string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x.id)
  && Number.isSafeInteger(x.revision) && x.revision>=0 && Number.isSafeInteger(x.amount) && x.amount>0

// One branch and date per request, bounded to keep the existing API responsive.
// Each saved row has its own revision, authorization check and audit entry.
export async function batchPayments(data,request) {
  const {branch,date,operation,destination,items}=data||{}
  if (data?.confirm!==true || !['tbilisi','gori'].includes(branch)
      || typeof date!=='string' || !/^20\d\d-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))
      || new Date(date).toISOString().slice(0,10)!==date
      || !['settle','move','undo'].includes(operation)
      || (operation==='undo'?destination!==null:!['cash','bog30','tbc51','bog36','tbc46','business'].includes(destination))
      || (operation!=='settle' && data.acknowledge!==true)
      || !Array.isArray(items) || !items.length || items.length>8 || !items.every(validItem)
      || new Set(items.map(x=>x.id)).size!==items.length) return error(400,'invalid')

  const permission=await request('/studio/me')
  if (!permission.ok) return permission
  const user=await permission.json()
  if (user.lens || user.a?.[branch]!==2) return error(403,'forbidden')
  const source=await request('/api/orders?'+new URLSearchParams({branch,date}))
  if (!source.ok) return source
  const byId=new Map((await source.json()).orders.map(o=>[o.id,o]))
  const planned=[]
  for (const {id,revision,amount} of items) {
    const row=byId.get(id)
    if (!row || row.branch!==branch || row.date!==date || row.revision!==revision)
      return error(409,'order_changed')
    const change=planChange(row,operation,destination)
    if (change.skip || amount!==change.amount) return error(409,'order_changed')
    const next={...row,paid:change.state,payment:change.method}
    for (const key of ['id','orderNo','confirmed','confirmationRev','dispatch','invoiceLinked','cardTerminal','collection','cashReceived','cardReceived']) delete next[key]
    if (change.account) next.cardTerminal=change.account
    if (next.paid!=='partial') delete next.received
    if (change.method==='mixed'&&change.state!=='unpaid') {
      next.cashReceived=change.cashReceived;next.cardReceived=change.cardReceived
    }
    planned.push({id,revision,next})
  }
  // This service supports single-order writes. Never replay an ambiguous
  // response. Report each row so the user can inspect partial completion.
  const results=[]
  async function save({id,revision,next}) {
    try {
      const result=await request('/api/orders/'+id,'PATCH',Buffer.from(JSON.stringify(next)))
      const body=await result.json()
      if (result.ok && body.id===id && body.revision===revision+1) return {id,state:'saved'}
      const state=result.status===403?'forbidden':result.status===409?
        (body.error==='invoice_linked'?'invoice':'conflict'):result.status===400?'invalid':'unknown'
      return {id,state}
    } catch { return {id,state:'unknown'} }
  }
  for (let i=0;i<planned.length;i+=3) {
    const resultsSoFar=await Promise.all(planned.slice(i,i+3).map(save))
    results.push(...resultsSoFar)
    if (resultsSoFar.some(x=>x.state==='unknown'||x.state==='forbidden')) {
      for (const {id} of planned.slice(i+3)) results.push({id,state:'stopped'})
      break
    }
  }
  return Response.json({results})
}

export function bulkJournalPage(html) {
  const reset="const host=$('orders');host.replaceChildren();"
  const insert='li.append(head);'
  const hook=html.indexOf(reset)
  const card=html.indexOf(insert,hook)
  if (hook<0 || card<hook || card-hook>3000 || html.includes('data-moarge-batch')) return html
  const mount='const addBulkChoice=('+bulkToolbar.toString()+')(host,ready?list:[],canWriteBranch,refresh,'+planChange.toString()+');'
  return html.slice(0,hook)+reset+mount+html.slice(hook+reset.length,card)+insert+
    'addBulkChoice(o,head,li);'+html.slice(card+insert.length)
}

// Runs inside the journal renderer. A new filter, period or refresh creates
// a fresh selection, so hidden rows cannot be carried into the next change.
function bulkToolbar(host,list,canEdit,refresh,plan) {
  const doc=host.ownerDocument
  const old=doc.querySelector('[data-moarge-batch]')
  old?.remove()
  const eligible=list.filter(o=>canEdit(o.branch))
  if (!eligible.length) return ()=>{}
  const el=(type,text='',style='')=>{
    const item=doc.createElement(type)
    item.textContent=text
    item.style.cssText=style
    if(type==='button') item.type='button'
    return item
  }
  const cash=n=>(n/100).toFixed(2).replace('.',',')+'\u00a0₾'
  const choices={cash:'ქეში',bog30:'BOG30',tbc51:'TBC51',bog36:'BOG36 · ბიზნეს ანგარიში',tbc46:'TBC46 · ბიზნეს ანგარიში'}
  const accountLabel=key=>choices[key]||(key==='business'?'ბიზნეს ანგარიში (ძველი ჩანაწერი)':'')
  const account=o=>o.payment==='terminal'?'ტერმინალი · TBC46':
    o.payment==='mixed'?['ქეში + ბანკი',accountLabel(o.cardTerminal)].filter(Boolean).join(' · '):
    o.payment==='tbc_split'?['TBC განაწილება',accountLabel(o.cardTerminal)].filter(Boolean).join(' · '):
    accountLabel(o.cardTerminal)||(o.payment==='cash'?choices.cash:null)||({gb:'GB (ძველი)',split:'განაწილება',card:'ბანკი',business:'ბიზნეს ჩარიცხვა'})[o.payment]||'მითითებული არ არის'
  const reasons={paid:'უკვე გადახდილია',unpaid:'თანხა არ არის მიღებული',same:'ანგარიში უცვლელია',
    partial:'ნაშთი იმავე ანგარიშზე დაფარე ან ჯერ შეცვალე ანგარიში',company:'კომპანიის ჩარიცხვა — აირჩიე BOG36 ან TBC46',tbc_split:'TBC განაწილება — აირჩიე საბანკო ანგარიში',terminal:'ტერმინალი — მხოლოდ TBC46',mixed:'ქეში + ბანკი — ანგარიშის შეცვლა მხოლოდ ბანკის ნაწილზეა შესაძლებელი',
    legacy:'ძველი ჩანაწერი — შეამოწმე ცალკე',invalid:'მონაცემები გადასამოწმებელია',
    conflict:'შეკვეთა შეიცვალა',invoice:'ანგარიში მიბმულია ინვოისზე',forbidden:'წვდომა შეზღუდულია',
    unknown:'შენახვა ვერ დადასტურდა',stopped:'არ დამუშავებულა'}
  const blue='background:#2055da;color:white;border:0;border-radius:12px;padding:10px 14px;font:700 15px/1.4 system-ui;white-space:normal;height:auto;min-height:44px;'
  const check=label=>{
    const box=el('input','','width:22px;height:22px;min-height:0;flex:none;accent-color:#2055da;cursor:pointer;margin:0')
    box.type='checkbox'
    box.setAttribute('aria-label',label)
    return box
  }
  const bar=el('section','','margin:10px 0;border:1px solid #cfdaee;padding:8px 12px;border-radius:16px;background:#fff;box-shadow:0 4px 12px #152e5e0a;z-index:4;top:68px')
  bar.setAttribute('data-moarge-batch','')
  bar.setAttribute('aria-label','შეკვეთების მონიშვნა')
  const row=el('div','','display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap')
  const label=el('label','','display:flex;flex-direction:row;align-items:center;gap:10px;cursor:pointer;min-height:44px;margin:0;color:#192c50;font:650 15px system-ui')
  const all=check('ყველას მონიშვნა')
  const title=el('span')
  label.append(all,title)
  const toggle=el('button','გაუქმება','font:600 14px system-ui;background:none;border:0;color:#204fc7;width:auto;height:auto;min-height:44px;padding:6px')
  row.append(label,toggle)
  const hint=el('div','','font:14px/1.55 system-ui;color:#485c78;padding-bottom:4px')
  hint.setAttribute('aria-live','polite')
  const open=el('button','ჯგუფური ცვლილება',blue+'width:100%;margin-top:6px')
  bar.append(row,hint,open)
  host.before(bar)
  const selected=new Map(), boxes=[]
  const paint=(entry,on)=>{
    entry.box.checked=on
    if (on) selected.set(entry.order.id,entry.order)
    else selected.delete(entry.order.id)
    entry.li.style.outline=on?'2px solid #2c60dd':''
    entry.li.style.outlineOffset=on?'-1px':''
  }
  function update(){
    const n=selected.size
    all.checked=n===eligible.length
    all.indeterminate=n>0&&!all.checked
    title.textContent=n?'მონიშნულია '+n+' / '+eligible.length:'ყველას მონიშვნა ('+eligible.length+')'
    toggle.style.display=open.style.display=n?'block':'none'
    bar.style.position=n?'sticky':'static'
    hint.textContent=n?'შეკვეთების ჯამი '+cash(Array.from(selected.values()).reduce((sum,o)=>sum+o.price,0)):
      eligible.length===list.length?'მხოლოდ ამ სიაში ნაჩვენები შეკვეთები':'მხოლოდ შეკვეთები, რომელთა რედაქტირებაც შეგიძლია'
  }
  const chooseAll=on=>{for (const entry of boxes) paint(entry,on);update()}
  all.onchange=()=>chooseAll(all.checked)
  toggle.onclick=()=>chooseAll(false)
  open.onclick=()=>{if(selected.size) show(Array.from(selected.values()))}
  update()
  function show(orders) {
    const modal=el('dialog','','margin:auto;width:min(94vw,465px);max-height:90dvh;overflow:auto;padding:18px;border:1px solid #d4e0f4;border-radius:20px;box-sizing:border-box;color:#162541;background:white;box-shadow:0 15px 80px #15244844;font:15px/1.55 system-ui')
    modal.setAttribute('aria-label','ჯგუფური ცვლილება')
    const heading=el('h2','ჯგუფური ცვლილება','margin:0 0 4px;font-size:20px')
    const context=el('div',orders.length+' შეკვეთა მონიშნულია','color:#516888')
    modal.append(heading,context)
    function select(name,options){
      const wrap=el('label',name,'display:block;margin:12px 0;color:#1b3155;font:600 15px/1.5 system-ui')
      const box=el('select','','display:block;width:100%;height:auto;min-height:46px;font-size:16px;margin:5px 0 0;padding:9px;border-radius:11px;border:1px solid #bdcbe2;background:#fff;color:#182c50;box-sizing:border-box')
      for (const [key,value] of options) box.add(new Option(value,key))
      wrap.append(box);modal.append(wrap);return box
    }
    const op=select('მოქმედება',[['','აირჩიე მოქმედება'],['settle','გადახდილად მონიშვნა'],['move','ანგარიშის შეცვლა'],['undo','გადახდის გაუქმება']])
    const target=select('სად ჩაირიცხა თანხა?',[['','აირჩიე ქეში ან ანგარიში'],...Object.entries(choices)])
    const summary=el('div','','background:#eff5ff;color:#173e91;border-radius:12px;padding:12px;margin:12px 0;font-weight:650;overflow-wrap:anywhere')
    summary.setAttribute('role','status')
    const review=el('div','','max-height:25dvh;overflow:auto;padding:0 3px;font-size:14px;overflow-wrap:anywhere')
    const ack=el('label','','display:flex;flex-direction:row;gap:10px;align-items:center;min-height:48px;margin:12px 0;cursor:pointer;color:#88321f;font-weight:600')
    const agree=check('ვადასტურებ ცვლილებას')
    const warning=el('span')
    ack.append(agree,warning)
    const save=el('button','შენახვა',blue+'width:100%;margin-top:10px')
    const cancel=el('button','დახურვა','width:100%;margin-top:6px;min-height:44px;background:white;color:#304966;border:0')
    modal.append(summary,review,ack,save,cancel)
    let busy=false,completed=false,changes=[],skipped=[]
    const detail=(o,message,skip=false)=>el('div',(o.orderNo||o.id.slice(0,8))+' · '+message,
      'padding:7px 0;border-bottom:1px solid #e6eaf1;color:'+(skip?'#8e4115':'#233d61'))
    function canSave(){
      save.disabled=busy||!changes.length||(op.value!=='settle'&&!agree.checked)
      save.style.opacity=save.disabled?'0.5':'1'
    }
    function preview(){
      agree.checked=false
      changes=[];skipped=[];review.replaceChildren()
      const undo=op.value==='undo',settle=op.value==='settle'
      target.parentElement.style.display=!op.value||undo?'none':'block'
      const ready=op.value&&(undo||target.value)
      ack.style.display='none'
      save.textContent='შენახვა'
      save.style.background=undo?'#ad2841':'#2055da'
      summary.style.background=undo?'#fff1ed':'#eff5ff'
      summary.style.color=undo?'#92263c':'#173e91'
      if(!ready){
        summary.textContent=op.value?'ანგარიშის არჩევის შემდეგ გადაამოწმე თანხები.':'გადაამოწმე ცვლილებები შენახვამდე.'
        return canSave()
      }
      let total=0,collections=0
      for (const order of orders){
        const result=plan(order,op.value,undo?null:target.value)
        if (result.skip) {skipped.push({order,reason:result.skip});continue}
        changes.push({order,amount:result.amount});total+=result.amount
        if(settle&&order.collection>0) collections++
        const route=undo?account(order)+' → გადაუხდელი':settle?choices[target.value]:
          (order.payment==='mixed'?'ბანკის ნაწილი · '+accountLabel(order.cardTerminal):account(order))+' → '+choices[target.value]
        review.append(detail(order,route+' · '+cash(result.amount)))
      }
      for(const {order,reason} of skipped) review.append(detail(order,'გამოტოვებულია · '+reasons[reason],true))
      const text=settle?'მიღებული თანხა':undo?'შემოსავალს გამოაკლდება':'სხვა ანგარიშზე აღირიცხება'
      summary.textContent=changes.length+' შეკვეთა · '+text+' '+cash(total)
      if(skipped.length) summary.append(el('div','გამოტოვებულია '+skipped.length+' შეკვეთა. მიზეზები იხილე სიაში.','font-weight:500;margin-top:5px'))
      if(collections)summary.append(el('div','კურიერის ასაღები თანხა განულდება '+collections+' შეკვეთაზე.'))
      if(!settle&&changes.length){
        ack.style.display='flex'
        warning.textContent=undo?'ვადასტურებ გადახდის გაუქმებას. შეკვეთები დარჩება ჟურნალში.':'ვადასტურებ ანგარიშის შეცვლას. თანხა მხოლოდ ჟურნალსა და Cashflow-ში გადაანგარიშდება.'
      }
      save.textContent=(undo?'გადახდის გაუქმება':'შენახვა')+' ('+changes.length+')'
      canSave()
    }
    agree.onchange=canSave
    op.onchange=()=>{target.value='';preview()}
    target.onchange=preview
    preview()
    cancel.onclick=()=>modal.close()
    modal.oncancel=e=>{if(busy)e.preventDefault()}
    modal.onclose=()=>{modal.remove();if(completed) refresh().catch(()=>location.reload())}
    save.onclick=async()=>{
      if(busy||save.disabled||completed)return
      if(!bar.isConnected||!host.isConnected){
        summary.textContent='სია შეიცვალა. დახურე ფანჯარა და ხელახლა მონიშნე შეკვეთები.'
        save.disabled=true;return
      }
      busy=true
      for(const item of [op,target,agree,cancel,save])item.disabled=true
      const groups=new Map()
      for(const change of changes){
        const key=change.order.branch+change.order.date
        if(!groups.has(key)) groups.set(key,[])
        groups.get(key).push(change)
      }
      const outcomes=new Map()
      let stop=false
      for(const group of groups.values()){
        for(let i=0;i<group.length&&!stop;i+=8){
          const slice=group.slice(i,i+8)
          const {branch,date}=slice[0].order
          const items=slice.map(({order,amount})=>({id:order.id,revision:order.revision,amount}))
          save.textContent='ინახება · '+outcomes.size+' / '+changes.length
          try {
            const response=await fetch('/admin/order-payments',{method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({confirm:true,acknowledge:agree.checked,branch,date,items,operation:op.value,destination:op.value==='undo'?null:target.value})})
            const data=await response.json()
            for(const {id} of items) {
              const state=response.ok?data.results?.find(r=>r.id===id)?.state:
                response.status===409?'conflict':response.status===403?'forbidden':response.status===400?'invalid':'unknown'
              outcomes.set(id,state||'unknown')
              if(!state||['forbidden','unknown','stopped'].includes(state))stop=true
            }
          }catch{
            stop=true
            for(const {id} of items)outcomes.set(id,'unknown')
          }
        }
        if(stop)break
      }
      completed=true
      let count=0,value=0
      review.replaceChildren()
      for(const {order,amount} of changes){
        const state=outcomes.get(order.id)||'stopped'
        if(state==='saved'){count++;value+=amount}
        else review.append(detail(order,reasons[state]||reasons.unknown,true))
      }
      for(const {order,reason} of skipped)review.append(detail(order,'გამოტოვებულია · '+reasons[reason],true))
      op.parentElement.remove();target.parentElement.remove();ack.remove();save.remove()
      context.textContent=op.options[op.selectedIndex].text+(op.value==='undo'?'':' · '+choices[target.value])
      heading.textContent='ცვლილების შედეგი'
      summary.textContent='შენახულია '+count+' / '+changes.length+' · '+cash(value)
      if(count<changes.length)summary.append(el('div','გადაამოწმე დარჩენილი შეკვეთები განახლებულ ჟურნალში.'))
      if(skipped.length)summary.append(el('div','გამოტოვებულია '+skipped.length+' შეკვეთა.'))
      cancel.disabled=false
      cancel.textContent='ჟურნალში დაბრუნება'
      busy=false
      modal.scrollTop=0
    }
    doc.body.append(modal)
    modal.showModal()
  }
  return (order,head,li)=>{
    if (!canEdit(order.branch)) return
    const box=check('მონიშვნა · '+order.orderNo)
    const entry={box,order,li}
    const name=head.firstElementChild
    const wrap=el('label','','display:flex;flex-direction:row;align-items:center;gap:9px;min-height:44px;flex:1;min-width:130px;margin:0;cursor:pointer;overflow-wrap:anywhere')
    head.style.alignItems='center'
    head.prepend(wrap)
    wrap.append(box,name)
    boxes.push(entry)
    box.onchange=()=>{paint(entry,box.checked);update()}
  }
}
