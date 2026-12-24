function scheduleKey(value){
 return value.normalize('NFKC').replace(/\s+/g,'').toLowerCase()
}
function initTeachers(state){
 state.teachers??=[]
 const register=(name,specialty='')=>{
  const teachers=state.teachers
  const found=teachers.find(t=>scheduleKey(t.name)===scheduleKey(name))
  if(found)return found.id
  const id='t'+(teachers.length+1)
  teachers.push({id,name,specialty,active:true})
  return id
 }
 // An empty ID list explicitly means no teacher. Only migrate legacy rows.
 state.courses.forEach((_,i)=>{
  const x=state.details[i]??={}
  if(x.standalone||Array.isArray(x.teacherIds))return
  x.teacherIds=[register(x.teacher||demoConfig.teacher)]
  delete x.teacher
 })
 for(const row of state.events)row[12]??=[]
 if(playMode&&state.courses.length&&state.events.length){
  const id=register('林晴','和聲')
  state.events[0][12]=[id]
  state.details[0].teacherIds.push(id)
 }
}
function teacherNames(ids=[]){
 return ids.map(id=>db.teachers.find(t=>t.id===id)?.name).filter(Boolean).join('、')
}
function teacherProps(){
 return {teachers:db.teachers,store({id,name,specialty,active}){
  if(!auth||staffPreview!==null)return '請先切換至管理員。'
  const before=db.teachers
  name=name.trim()
  if(!name)return '請輸入老師姓名。'
  if(before.some(t=>t.id!==id&&scheduleKey(t.name)===scheduleKey(name)))return '已有同名老師，請檢查名單或加上識別字。'
  const teacher={id:id||'t'+(before.length+1),name,specialty:specialty.trim(),active}
  db.teachers=id?before.map(t=>t.id===id?teacher:t):[...before,teacher]
  if(save())return {teachers:db.teachers,id:teacher.id}
  db.teachers=before
  return '老師資料未儲存，請再試一次。'
 }}
}
function bindSchedule(kind,i,copy=false){
 const host=$('desk')?.querySelector?.('.scheduleFields')
 if(!host)return
 const event=kind==='event',row=event&&shows[i]
 const ids=(event?row?.[12]:db.details[i]?.teacherIds)||[]
 const rooms=db.courses.flatMap((_,j)=>meta(j).standalone||meta(j).removed?[]:[defaultRoom(j)])
 const places=[...new Set([...rooms,...shows.filter(s=>!s[10]).map(s=>s[8])].filter(Boolean))]
 window.studio.mountSchedule(host,{...teacherProps(),fields:{
  event,places,selected:ids.filter(id=>!copy||db.teachers.some(t=>t.id===id&&t.active)),
  from:i<0?'19:00':event?row[6]:lessonFrom(i),to:i<0?'21:00':event?row[7]:lessonTo(i),
  place:event?row?.[8]||'':i<0?demoConfig.room:defaultRoom(i)
 }})
}
