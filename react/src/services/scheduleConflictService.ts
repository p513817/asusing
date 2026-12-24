export type Slot={
  id:string,title:string,date:string,from:string,to:string,place:string,scope:string,teacherIds:string[]
}
const key=(value:string)=>value.normalize('NFKC').replace(/\s+/g,'').toLowerCase()

const venue=(value:string)=>key(value).replace(/^(\d+)音樂教室$/,'$1')

// Compare half-open intervals, including pairs within a batch restore.
export function conflicts(candidates:Slot[],existing:Slot[]){
  const results=[]
  const ids=new Set(candidates.map(item=>item.id))
  const buckets=new Map<string,Slot[]>()
  function forDate(date:string){
    if(!buckets.has(date))buckets.set(date,[])
    return buckets.get(date)!
  }
  for(const item of existing)if(!ids.has(item.id))forDate(item.date).push(item)
  for(const slot of candidates){
    const others=forDate(slot.date)
    for(const other of others){
      if(slot.to<=other.from||other.to<=slot.from)continue
      const teachers=slot.teacherIds.filter(id=>other.teacherIds.includes(id))
      const room=!!venue(slot.place)&&venue(slot.place)===venue(other.place)
      const group=slot.scope===other.scope||slot.scope==='all'||other.scope==='all'
      const duplicate=slot.from===other.from&&slot.to===other.to&&!!key(slot.title)&&key(slot.title)===key(other.title)
      if(teachers.length||room||group||duplicate)results.push({slot,other,teachers,room,group,duplicate})
    }
    others.push(slot)
  }
  return results
}
