function canManageCourseFiles(){
 return auth&&!db.signedOut&&staffPreview===null&&page===7&&(!editor||!!editor.courseFiles)
}

function courseFileRows(indices){
 if(!canManageCourseFiles())return []
 return indices.filter(i=>canCourse(i)&&!meta(i).cancel).map(i=>{
  const [date,title,,scope]=db.courses[i],x=meta(i)
  return {values:[date,title,groupLabel(scope),teacherNames(x.teacherIds),lessonFrom(i),lessonTo(i),defaultRoom(i),
   courseType(i),x.tentative?'暫定':'已確認',x.practice||''],links:(x.links||[]).filter(([,url])=>linkSafe(url))}
 })
}
function exportCourses(indices){
 if(!canManageCourseFiles())return
 const rows=courseFileRows(indices)
 if(!rows.length)return flowNotice('請選擇未取消的課程。',true)
 window.studio.downloadCourses(rows).then(()=>{
  flowNotice('已匯出 '+rows.length+' 堂課程'+(rows.length<indices.length?'，已略過取消的課程。':'。'),false,true)
 }).catch(()=>flowNotice('匯出失敗，請再試一次。',true))
}
function openCourseFiles(){
 if(!canManageCourseFiles()||editor)return
 const state={title:'匯入 Excel 課程',page,scroll:app.scrollTop,dirty:false}
 function returnToCourses(){
  returnToParent(false,state.scroll)
  app.ownerDocument.querySelector('.adminFab .fabTrigger')?.focus({preventScroll:true})
 }
 state.courseFiles={
  kind:'courseFiles',
  groups:db.codes.map((id,i)=>({id,label:db.labels[i]})),
  teachers:db.teachers.filter(t=>t.active&&!t.removed).map(({id,name})=>({id,name})),
  range:demoConfig.calendar,
  preview(records){
   if(editor!==state)throw Error('請重新開啟匯入頁面。')
   const result=previewCourseFile(records)
   state.dirty=true
   return result
  },
  close(){
   if(editor===state&&leaveEditor(false,returnToCourses))returnToCourses()
  }
 }
 editor=state
 render()
 app.scrollTop=0
}

// Keep the workbook separate from live state until the entire batch can be saved.
function previewCourseFile(records,choices=new Map(),assignments=new Map()){
 if(!canManageCourseFiles())throw Error('請先切換至管理員的課程管理頁。')
 const errors=[],teacherErrors=[],lessons=[],skipped=[],added=[]
 const teachers=new Map(db.teachers.filter(t=>!t.removed).map(t=>[scheduleKey(t.name),t]))
 const groups=[['all','全社'],...db.codes.map((id,i)=>[id,db.labels[i]])]
 const corrections=new Map(),unknownTeachers=new Map()
 function resolveGroup(name,line,hasGroupColumn){
  const key=scheduleKey(name)
  const matches=groups.filter(([id,label])=>scheduleKey(id)===key||scheduleKey(label)===key)
  if(key&&matches.length===1)return matches[0]
  if(!corrections.has(key)){
   // A merged cell can look filled in Excel but arrive blank on subsequent rows.
   const selected=choices.get(key)??(hasGroupColumn||key?'':'all')
   const target=groups.find(([id])=>id===selected)
   corrections.set(key,{key,name,ambiguous:matches.length>1,lines:[],selected:target?.[0]||''})
  }
  const correction=corrections.get(key)
  correction.lines.push(line)
  return groups.find(([id])=>id===correction.selected)
 }
 const identity=({date,title,scope,from,to})=>JSON.stringify([date,scheduleKey(title),scope,from,to])
 const known=new Set(ids().filter(canCourse).map(i=>identity(courseSlot(i))))
 const {start,end}=demoConfig.calendar
 for(const {line,values,hasGroupColumn,resources=[],legacyOutline=''} of records){
  const [date,title,group,names,a,b,place,kind,status,practice,code]=values
  const from=a||'19:00',to=b||'21:00'
  const target=resolveGroup(group,line,hasGroupColumn)
  const issue=message=>errors.push('第 '+line+' 列，'+message)
  const before=errors.length
  if(!validLessonDay(date))issue('請填寫 '+start+' 至 '+end+' 之間的有效日期。')
  if(!title||title.length>60)issue('課程名稱需為 1 到 60 個字。')
  if(!!a!==!!b)issue('請補上'+(a?'結束':'開始')+'時間，或將兩個時間欄位都留空。')
  else if(!validTimes(from,to))issue(timeIssue(from,to))
  if(kind&&!lessonKinds.includes(kind))issue('課程類型請填 '+lessonKinds.join('、')+'。')
  if(status&&!['暫定','已確認'].includes(status))issue('日期狀態請填「暫定」或「已確認」。')
  const links=[]
  for(const {sheet,line:source,name,url} of resources){
   const prefix='「'+sheet+'」第 '+source+' 列（'+code+'），'
   if(!name||name.length>80||/[\r\n]/.test(name))errors.push(prefix+'資源名稱需為 1 到 80 個字，請勿換行。')
   if(!linkSafe(url))errors.push(prefix+'請填寫完整的 HTTP 或 HTTPS 連結。')
   links.push([name,url])
  }
  if(errors.length>before||!target)continue
  const [scope,label]=target
  const slot={id:'import:'+line,date,title,scope,from,to,place,teacherIds:[]}
  const key=identity(slot)
  if(known.has(key)){skipped.push('第 '+line+' 列「'+title+'」'+(links.length?'（含 '+links.length+' 筆資源）':''));continue}
  const assigned=[]
  for(const name of names.split(/[、,，;；\n]/).map(s=>s.trim()).filter(Boolean)){
   const teacherKey=scheduleKey(name)
   let teacher=teachers.get(teacherKey)
   if(name.length>32){teacherErrors.push('第 '+line+' 列，老師姓名最多 32 個字。');continue}
   if(teacher&&!teacher.active){teacherErrors.push('第 '+line+' 列，「'+teacher.name+'」已停用，請先啟用或移除姓名。');continue}
   if(!teacher){
    if(!unknownTeachers.has(teacherKey)){
     const choice=assignments.get(teacherKey)
     let match=db.teachers.find(t=>t.id===choice&&t.active&&!t.removed)
     if(choice==='new'){
      match={id:'t'+(db.teachers.length+added.length+1),name,specialty:'',active:true}
      added.push(match)
     }
     const selected=match||choice==='skip'?choice:''
     unknownTeachers.set(teacherKey,{key:teacherKey,name,lines:[],selected,match})
    }
    const item=unknownTeachers.get(teacherKey)
    if(item.lines.at(-1)!==line)item.lines.push(line)
    teacher=item.match
    if(!teacher)continue
   }
   if(!slot.teacherIds.includes(teacher.id)){
    slot.teacherIds.push(teacher.id)
    assigned.push(teacher.name)
   }
  }
  known.add(key)
  lessons.push({line,slot,group:label,teachers:assigned,kind:kind||'小班課',tentative:status==='暫定',legacyOutline,practice,code,links})
 }
 // Resolve by stable ID, then rebuild duplicates, assignments and conflicts from the original rows.
 const titles=new Map(records.map(({line,values})=>[line,values[1]]))
 const describe=item=>({...item,titles:item.lines.map(line=>titles.get(line))})
 const mapping={
  errors,teacherErrors,lessons,skipped,
  corrections:[...corrections.values()].map(describe),
  teacherChoices:[...unknownTeachers.values()].map(describe),
  changeGroup:(key,id)=>previewCourseFile(records,new Map(choices).set(key,id),assignments),
  changeTeacher:(key,id)=>previewCourseFile(records,choices,new Map(assignments).set(key,id))
 }
 if(errors.length||teacherErrors.length||mapping.corrections.some(item=>!item.selected)||mapping.teacherChoices.some(item=>!item.selected))return mapping
 const warnings=scheduleWarnings(lessons.map(x=>x.slot),added)
 const snapshot=JSON.stringify(db),session=editor
 function publish(approveConflicts){
  if(editor!==session||!canManageCourseFiles()||snapshot!==JSON.stringify(db))return '資料已變更，請重新選檔確認。'
  if(!lessons.length||warnings.length&&!approveConflicts)return '請先確認匯入內容。'
  const courses=db.courses.slice(),details={...db.details}
  const keys=lessons.map(({slot,kind,legacyOutline,practice,tentative,links})=>{
   const {date,title,scope,from,to,place,teacherIds}=slot
   const i=courses.push([date,title,kind,scope,legacyOutline,[]])-1
   details[i]={from,to,place,teacherIds,tentative,practice,sections:[],links}
   return i
  })
  const changes={courses,details,teachers:[...db.teachers,...added]}
  if(!services.state.save({...db,...changes}))return services.state.isStale()?staleMessage:'儲存失敗，課程和老師都未新增。請再試一次。'
  Object.assign(db,changes)
  // The commit redraws the grid. Avoid a second refresh that would clear new selections.
  lastActivity=activityClock()
  finishCommit('已匯入 '+lessons.length+' 堂課程'+(added.length?'，新增 '+added.length+' 位老師':'')+'。',null,{label:'課程',keys})
 }
 return {...mapping,added:added.map(t=>t.name),warnings,publish}
}
