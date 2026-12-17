const months = 'იანვარი თებერვალი მარტი აპრილი მაისი ივნისი ივლისი აგვისტო სექტემბერი ოქტომბერი ნოემბერი დეკემბერი'.split(' ')
export function ranges(month){
  const m = months[month-1]
  return ["'GB "+(month===11?'ნოებმერი':m)+"'!A2:F","'G2 "+m+"'!A2:E"]
}
function dateKey(value){
  if(typeof value==='number')return new Date((value-25569)*86400000).toISOString().slice(0,10)
  if(!value)return ''
  const time=Date.parse(value)
  return Number.isFinite(time)?new Date(time).toISOString().slice(0,10):''
}
function number(v){
  if(v==null||v==='')return 0
  const n=Number(v)
  if(!Number.isFinite(n))throw Error('Invalid amount')
  return n
}
export function overview(period,gb,g2,ledger,balances){
  const days={}, costs=Object.create(null)
  let missing=0
  const day=key=>days[key]??={GB:0,G2:0,orders:0,income:0,expense:0}
  for(const [branch,rows,col] of [['GB',gb,5],['G2',g2,4]]){
    if(rows[0]?.[col]?.trim()!=='თანხა')throw Error('Unexpected orders layout')
    for(const row of rows.slice(1)){
      const key=dateKey(row[0])
      if(!key.startsWith(period))continue
      const value=number(row[col])
      if(value<=0||!row[col-2])continue
      day(key)[branch]++
      day(key).orders+=value
    }
  }
  if(ledger[0]?.[3]!=='category'||balances[0]?.[0]!=='Sum')throw Error('Unexpected ledger layout')
  for(const row of ledger.slice(1)){
    const key=dateKey(row[0])
    if(!key.startsWith(period))continue
    const split=row.slice(7,11).reduce((s,n)=>s+number(n),0)
    const empty=row[6]==null||row[6]===''
    const total=empty?split:number(row[6])
    if(Math.abs(total-split)>.01||(empty&&split))missing++
    if(total>0)day(key).income+=total
    if(total<0){
      const category=String(row[3]||'other').trim().toLowerCase()
      day(key).expense-=total
      const entry=costs[category]??={}
      entry[key]=(entry[key]||0)-total
    }
  }
  return {period,days,costs,missing,balance:number(balances[1][0])}
}

