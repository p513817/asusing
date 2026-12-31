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
 if(playMode&&!playScene.annual&&state.courses.length&&state.events.length){
  const id=register('林晴','和聲')
  state.events[0][12]=[id]
  state.details[0].teacherIds.push(id)
 }
}
function teacherNames(ids=[]){
 return ids.map(id=>db.teachers.find(t=>t.id===id)?.name).filter(Boolean).join('、')
}
function teacherButton(ids=[]){
 const indices=ids.map(id=>db.teachers.findIndex(t=>t.id===id)).filter(i=>i>=0)
 return indices.length?'<button class="teacherLink" type="button" aria-haspopup="dialog" onclick="window.studio.showTeachers(['+indices.map(i=>'db.teachers['+i+']').join(',')+'])">查看師資介紹 <span aria-hidden="true">›</span></button>':''
}
function teacherAgenda(id,slots=activeSlots()){
 const now=clubNow(),upcoming=[],past=[]
 for(const slot of slots){
  if(!slot.teacherIds.includes(id))continue
  const [kind,key]=slot.id.split(':'),index=Number(key)
  const lesson=kind==='course'
  const end=lesson?lessonEnd(index):Date.parse(slot.date+'T'+slot.to+':00+08:00')
  const list=end>now?upcoming:past
  list.push({id:slot.id,title:slot.title,type:relationKinds[kind],when:slot.date+' '+slot.from+'–'+slot.to,
   open:()=>{if(auth)lesson?course(index):openEventDetails(shows[index])}})
 }
 const chronological=(a,b)=>a.when.localeCompare(b.when)
 return {upcoming:upcoming.sort(chronological),past:past.sort(chronological).reverse()}
}
function updateTeacher({id,name,specialty,active,biography='',experience='',avatarPath=''}){
 if(!auth||staffPreview!==null)return '請先切換至管理員。'
 name=name.trim()
 if(!name)return '請輸入老師姓名。'
 if(db.teachers.some(t=>!t.removed&&t.id!==id&&scheduleKey(t.name)===scheduleKey(name)))return '已有同名老師，請檢查名單或加上識別字。'
 const teacher={id:id||'t'+(db.teachers.length+1),name,specialty:specialty.trim(),active,biography:biography.trim(),experience:experience.trim(),avatarPath}
 db.teachers=id?db.teachers.map(t=>t.id===id?teacher:t):[...db.teachers,teacher]
 return {teachers:db.teachers,id:teacher.id}
}
// Quick additions must keep the current scheduling form mounted.
function quickAddTeacher(teacher){
 const before=db.teachers
 const result=updateTeacher(teacher)
 if(typeof result==='string'||save())return result
 db.teachers=before
 return services.state.isStale()?staleMessage:'老師資料未儲存，請再試一次。'
}
function bindSchedule(kind,i,copy=false){
 const host=$('desk')?.querySelector?.('.scheduleFields')
 if(!host)return
 const event=kind==='event',row=event&&shows[i]
 const ids=(event?row?.[12]:db.details[i]?.teacherIds)||[]
 const rooms=db.courses.flatMap((_,j)=>meta(j).standalone||meta(j).removed?[]:[defaultRoom(j)])
 const places=[...new Set([...rooms,...shows.filter(s=>!s[10]).map(s=>s[8])].filter(Boolean))]
 const check=data=>{
  if(!event&&!copy&&db.details[i]?.cancel)return []
  const date=data.get(event?'d':'day'),from=data.get('a'),to=data.get('b')
  if(!validLessonDay(date)||!validTimes(from,to))return []
  return scheduleWarnings([{id:kind+':'+(copy?-1:i),date,from,to,
   title:data.get(event?'name':'title').trim(),scope:data.get('scope'),
   place:data.get(event?'where':'place').trim(),teacherIds:data.getAll('teacherIds')}])
 }
 editor.check=check
 window.studio.mountSchedule(host,{teachers:db.teachers,store:quickAddTeacher,fields:{
  check,teachersNow:()=>db.teachers,
  previous:i<0||copy?null:event?{date:row[0],scope:row[2],count:db.rsvp[i]?.length||0}:
   {date:db.courses[i][0],scope:db.courses[i][3],count:Object.values(db.leave).filter(r=>r[1]===i).length},
  event,places,selected:ids.filter(id=>!copy||db.teachers.some(t=>t.id===id&&t.active)),
  from:i<0?'19:00':event?row[6]:lessonFrom(i),to:i<0?'21:00':event?row[7]:lessonTo(i),
  place:event?row?.[8]||'':i<0?demoConfig.room:defaultRoom(i)
 }})
}
function courseSlot(i){
 const [date,title,,scope]=db.courses[i]
 return {id:'course:'+i,date,title,scope,from:lessonFrom(i),to:lessonTo(i),place:defaultRoom(i),teacherIds:meta(i).teacherIds||[]}
}
function activeSlots(){
 const slots=db.courses.flatMap((_,i)=>{
  const x=meta(i)
  return x.standalone||x.removed||x.cancel?[]:[courseSlot(i)]
 })
 return slots.concat(services.activities.slots(shows))
}
function conflictIds(prefix=''){
 const slots=activeSlots().filter(s=>s.date.startsWith(prefix))
 return new Set(ClubServices.conflicts(slots,[]).flatMap(({slot,other})=>[slot.id,other.id]))
}
function scheduleWarnings(candidates,addedTeachers=[]){
 const slots=activeSlots()
 const names=new Map([...db.teachers,...addedTeachers].map(t=>[t.id,t.name]))
 const group=code=>code==='all'?'全社':db.labels[db.codes.indexOf(code)]||code
 return ClubServices.conflicts(candidates,slots).map(({slot,other,teachers,room,group:shared,duplicate})=>{
  const reasons=[]
  if(shared)reasons.push('班級重疊（'+group(other.scope)+'）')
  if(room)reasons.push('同一地點（'+other.place+'）')
  if(teachers.length)reasons.push('同一老師（'+teachers.map(id=>names.get(id)).join('、')+'）')
  if(duplicate)reasons.push('同名同時段')
  const prefix=candidates.length>1?'「'+slot.title+'」與':''
  return prefix+(other.id.startsWith('event:')?'活動':'課程')+'「'+other.title+'」 '+other.date+' '+other.from+'–'+other.to+' · '+reasons.join('、')
 })
}

function matchesSchedule({group,teacher},scope,ids=[]){
 return (!group||group===scope)&&(!teacher||ids.includes(teacher))
}
function calendarCourse(i){
 return canCourse(i)&&(!auth||matchesSchedule(adminFilters.calendar,db.courses[i][3],meta(i).teacherIds))
}
function calendarEvents(){
 return visibleShows().filter(row=>!auth||matchesSchedule(adminFilters.calendar,row[2],row[12]))
}
function scheduleFilters(view){
 const groups=[{id:'all',name:'全社'},...db.codes.map((id,i)=>({id,name:db.labels[i]}))]
 const teachers=db.teachers.filter(t=>!t.removed).map(({id,name})=>({id,name}))
 const initial=adminFilters[view]
 if(!groups.some(g=>g.id===initial.group))delete initial.group
 return {groups,teachers,initial,change:value=>{adminFilters[view]=value;render()}}
}
