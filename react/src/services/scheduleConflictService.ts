export type Slot={
  id:string,title:string,date:string,from:string,to:string,place:string,scope:string,teacherIds:string[]
}
const key=(value:string)=>value.normalize('NFKC').replace(/\s+/g,'').toLowerCase()

// Compare half-open intervals, including pairs within a batch restore.
export function conflicts(candidates:Slot[],existing:Slot[]){
  const results=[]
  const ids=new Set(candidates.map(item=>item.id))
  const others=existing.filter(item=>!ids.has(item.id))
  for(const slot of candidates){
    for(const other of others){
      if(slot.date!==other.date||slot.to<=other.from||other.to<=slot.from)continue
      const teachers=slot.teacherIds.filter(id=>other.teacherIds.includes(id))
      const room=!!key(slot.place)&&key(slot.place)===key(other.place)
      const group=slot.scope===other.scope||slot.scope==='all'||other.scope==='all'
      const duplicate=slot.from===other.from&&slot.to===other.to&&!!key(slot.title)&&key(slot.title)===key(other.title)
      if(teachers.length||room||group||duplicate)results.push({slot,other,teachers,room,group,duplicate})
    }
    others.push(slot)
  }
  return results
}
