const adminNames={0:'總覽',1:'行事曆',3:'活動管理',5:'公告管理',7:'課程管理',8:'學員管理',9:'表單管理',10:'請假管理',11:'設定',12:'老師管理'}
const adminPages={3:activityAdmin,5:bulletins,7:lessonAdmin,8:students,9:formsPage,10:leaveAdmin,11:settings,12:teacherAdmin}
const extraIcons={8:'M3 5H21V19H3ZM7 10H11M7 14H17',9:'M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13',10:'M4 5H20V21H4ZM8 3V7M16 3V7M8 14L11 17L16 11',11:'M4 6H20M4 12H20M4 18H20M9 4V8M16 10V14M8 16V20',12:'M2 9L12 4L22 9L12 14ZM6 11V16Q12 21 18 16V11M22 9V16'}
function btn(label,click,cls=''){return '<button class="'+cls+'" onclick="'+click+'">'+label+'</button>'}
const gridIcons={
 '編輯':'M15 5l4 4M4 20l4-1L20 7a2.83 2.83 0 0 0-4-4L4 15Z',
 '名單':'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4',
 '查看結果':'M3 3v18h18M8 16v-5M13 16V5M18 16V9',
 '查看回覆':'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2ZM8 9h8M8 13h5'
}
function gridAction(label,click,name=label,reason=''){
 const attrs='onclick="'+click+'" title="'+esc(reason||name)+'"'+(reason?' aria-disabled="true"':'')
 return '<button type="button" class="gridAction" aria-label="'+esc(name)+'" '+attrs+'><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+gridIcons[label]+'"/></svg><span>'+label+'</span></button>'
}
function adminHeading(title,tools=''){
 return '<div class="barTop adminHeading"><div>'+heading(title)+'</div><div class="tools">'+tools+'</div></div>'
}
function adminHeader(page,editor){
 if(editor)return {title:editor.title,actions:[]}
 if(page===6)return {title:'管理總覽',actions:[]}
 if(page===11)return {title:'系統設定',actions:[]}
 const action=(label,run,icon='add')=>({label,run,icon})
 let actions,menuLabel
 switch(page){
  case 3: actions=[action('新增活動',()=>eventEdit())];break
  case 5: actions=[action('發布公告',()=>edit())];break
  case 7:
   actions=[action('新增課程',()=>build()),action('匯入 Excel',openCourseFiles,'import')]
   if(db.courses.some((_,i)=>canCourse(i)&&!meta(i).cancel))actions.push(action('匯出篩選結果',()=>{
    const list=window.studio.gridActions.filteredCourseIds?.()
    if(!list?.length)return flowNotice('沒有符合條件的課程可匯出。',true)
    exportCourses(list)
   },'export'))
   menuLabel=actions.length===3?'新增、匯入或匯出課程':'新增或匯入課程'
   break
  case 8:
   if(!db.groups.length){
    actions=[action('建立第一個群組',()=>manageGroup(),'group')]
    break
   }
   menuLabel='新增學員或群組'
   actions=[action('批次新增學員',bulkAdd,'users'),action('新增群組',()=>manageGroup(),'group')]
   break
  case 9: actions=[action('新增表單',()=>build(-1,false,true))];break
  case 1:case 10: actions=[];break
  case 12: actions=[action('新增老師',()=>editTeacher())];break
  default:return
 }
 return {title:adminNames[page],actions,menuLabel}
}
// Read-only student preview of one item. opens[r] is the click expression of row r (see openCall).
const openCall=(kind,i)=>"previewItem('"+kind+"',"+i+")"
function rowClick(e,tr){
 if(e.target.closest('button,a,input,select,textarea,label,summary'))return
 tr.querySelector('.rowOpen')?.click()
}
// Dialog pickers keep the lightweight renderer.
let pendingSheet=null
function mountAdminSheet(){
 const host=$('adminTable')
 window.studio?.mountGrid?.(host,pendingSheet)
 pendingSheet=null
}
function table(head,rows,opens=null,months=[],attributes=[]){
 if(!rows.length){
  const hints={
   學員:db.groups.length?'此群組尚無學員。可使用「批次新增學員」加入學員。':'請先建立第一個群組，儲存後即可批次新增學員。',
   表單:auth?'尚未建立表單。可從右下角「新增表單」建立問卷或投票。':'目前沒有可填寫的表單。',
   標題:'尚未發布公告。可從右下角「發布公告」撰寫第一則公告。'
  }
  const field=head.find(name=>Object.hasOwn(hints,name))
  return '<p class="flowEmpty" role="status">'+(field?hints[field]:'目前沒有資料。')+'</p>'
 }
 // Header cells may hold markup (a select-all checkbox); the mobile card label uses the text only.
 const label=x=>String(x).replace(/<[^>]*>/g,'')
 // The first identifying column becomes the card title on phones.
 const primary=head.findIndex(x=>['學員','老師','課程','活動','表單','標題','名稱'].includes(label(x)))
 if(window.studio?.mountGrid&&auth&&(head[0]===pickHead||head[0]===pickHeadMembers||page===10&&opens)){
  const member=page===8
  const kind=({3:'events',7:'courses',8:'members',10:'leaves',12:'teachers'})[page]
  const preferences=adminFilters.tables[page]??={}
  const roster=member?{groups:db.labels,active:activeGroup,change:filterGroup,manage:manageGroup}:undefined
  const remove=({3:removeShows,5:removeNews,9:removeForms})[page]
  const extraActions=member?studentActions:page===12?teacherActions:kind==='courses'?courseActions:
   remove?id=>[{label:'刪除',icon:'remove',run:()=>remove([Number(id)])}]:undefined
  pendingSheet={nearest:kind==='courses'?openNearest:undefined,
   extraActions,roster,attributes,head,rows,opens,months,primary,kind,preferences,sync:member?memberCount:bulkChange}
  return '<div id="adminTable"></div>'
 }
 return '<div class="sheet"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((cols,r)=>'<tr'+(months[r]?' data-month="'+esc(months[r])+'"':'')+(opens?' class="openable" onclick="rowClick(event,this)"':'')+'>'+cols.map((v,j)=>'<td '+(j===primary?'class="primary" ':'')+'data-label="'+label(head[j])+'">'+(opens&&j===primary?'<button type="button" class="rowOpen" onclick="'+opens[r]+'">'+v+'</button>':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
// Row overflow menu: an icon button that opens a small popup next to it (top layer, so tables never clip it).
// Management lists share a checkbox column and a sticky batch action bar.
function pickCell(name,id){
 return '<label class="pickTarget"><input type="checkbox" class="pickRow" aria-label="選取 '+esc(name)+'" value="'+id+'" onchange="bulkChange()"></label>'
}
// Student table: the header box selects the rows currently shown (respects search and group filter).
const pickHeadMembers='<label class="pickTarget"><input type="checkbox" class="pickAllMembers" aria-label="全選" onchange="selectMembers(this)"></label>'
const pickHead='<label class="pickTarget"><input type="checkbox" class="pickAllRows" aria-label="全選本頁" onchange="bulkAll(this.checked)"></label>'
// One bulk bar for every admin table. actions: [label, handler name, extra class, 'one' = needs exactly one selected row].
function bulkBar(kind,actions=[]){
 return '<section id="bulkBar" class="bulkBar" data-kind="'+kind+'" hidden aria-label="已選項目操作"><div class="selectionHead"><strong id="bulkCount" role="status"></strong>'+
  '<button type="button" id="bulkAll" onclick="bulkAll(true)">全選本頁</button><button type="button" onclick="bulkAll(false)">取消選取</button></div><div class="bulkTools">'+
  actions.map(([label,fn,cls,only])=>'<button type="button" class="bulkAct '+(cls||'')+'" data-fn="'+fn+'"'+(only?' data-only="'+only+'"':'')+' onclick="bulkRun(this)">'+label+'</button>').join('')+'</div></section>'
}
function bulkRun(button){
 const list=bulkIds()
 if(!auth||!list.length)return
 // Resolved at click time so every page's handler can live in its own file.
 ;({enableTeachers,disableTeachers,removeTeachers,removeCourses,copyCourse,exportCourses,cancelCourses,restoreCourses,removeForms,copyForm,exportForm,removeShows,pinNews,unpinNews,removeNews,reviewLeaves})[button.dataset.fn](list)
}
function bulkIds(){return [...app.querySelectorAll('.pickRow:checked')].map(x=>+x.value)}
// Header controls reflect visible rows only. Hidden checks stay in the batch.
function syncSelection(rows,head){
 const marked=[],visible=[]
 let checked=0
 for(const row of rows){
  if(row.checked)marked.push(row)
  if(row.closest('tr')?.hidden)continue
  visible.push(row)
  if(row.checked)checked++
 }
 if(head){
  head.disabled=!visible.length
  head.checked=!!visible.length&&checked===visible.length
  head.indeterminate=!!checked&&checked<visible.length
 }
 return {marked,visible,hidden:marked.length-checked}
}
function updateSelectionBar(bar,count){
 const opening=bar.hidden&&count>0
 bar.hidden=!count
 if(opening)flowAnimate(bar)
}
function bulkChange(){
 window.studio?.gridActions?.capture?.()
 const bar=$('bulkBar')
 if(!bar)return
 const rows=app.querySelectorAll('.pickRow')
 const {marked}=syncSelection(rows,app.querySelector('.pickAllRows'))
 $('bulkCount').textContent='已選 '+marked.length+' 項'
 const all=$('bulkAll')
 const selectedAll=marked.length===rows.length
 if(selectedAll&&document.activeElement===all)all.nextElementSibling.focus()
 all.hidden=selectedAll
 const actions={
  exportCourses:i=>!meta(i).cancel,cancelCourses:i=>!meta(i).cancel,restoreCourses:i=>meta(i).cancel,
  enableTeachers:i=>!db.teachers[i].active,disableTeachers:i=>db.teachers[i].active,
  pinNews:i=>!db.news[i][4],unpinNews:i=>db.news[i][4]
 }
 for(const button of bar.querySelectorAll('.bulkAct')){
  if(button.dataset.fn==='exportForm')button.textContent=marked[0]?.value<0?'匯出票數':'匯出回覆'
  const applies=actions[button.dataset.fn]
  button.hidden=button.dataset.only==='one'?marked.length!==1:!!applies&&!marked.some(row=>applies(+row.value))
 }
 updateSelectionBar(bar,marked.length)
}
function bulkAll(checked){
 for(const row of app.querySelectorAll('.pickRow'))row.checked=checked
 bulkChange()
}

function sampleMember(scope){
 const j=scope&&scope!=='all'?db.codes.indexOf(scope):-1
 const pool=j>=0?db.groups[j]:db.groups.flat()
 return pool.find(u=>!db.off.includes(u))||pool[0]||''
}
// Render a member-facing view with auth switched off, then restore the admin session. Nothing is saved.
function previewAs(scope,show){
 if(!auth)return
 const user=db.user,who=sampleMember(scope),before=modal.open?modal.innerHTML:''
 auth=false;db.user=who;previewWho=memberName(who)||who
 try{
  show()
 }finally{
  auth=true;db.user=user
 }
 try{
  if(!modal.open||modal.innerHTML===before)pop('學員預覽','<p>學員看不到這個項目，可能已取消，或不在對象群組內。</p>')
 }finally{
  previewWho=''
 }
}
function previewItem(kind,i){
 if(!auth)return
 if(kind==='course')return previewAs(db.courses[i]?.[3],()=>course(i))
 if(kind==='event'&&shows[i])return previewAs(shows[i][2],()=>openEventDetails(shows[i]))
 if(kind==='poll'&&db.polls[i])return previewAs(db.polls[i][5],()=>openPoll(i))
 if(kind==='news'&&db.news[i])return previewAs('all',()=>noticeView(i))
 if(kind==='form'&&db.courses[i])return previewQuestions(i)
}
function nameList(list,label){
 const names=list.slice(0,5).map(label).join('、')
 return names+(list.length>5?' 等 '+list.length+' 項':'')
}
function field(label,name,value='',type='text',extra=''){
 if(type==='date'){
  type='text'
  extra+=' data-date inputmode="none" aria-haspopup="dialog" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}"'
 }
 return '<label>'+label+'<input type="'+type+'" name="'+name+'" value="'+esc(value)+'" '+extra+'></label>'
}
function picker(g){return '<label>適用群組<select name="scope">'+scopeOpts(g)+'</select></label>'}
function ask(title,body,fn,label='確認'){
 if(!auth)return
 window.studio.confirmAction({title,body,label},()=>{if(auth)runAdminEdit(()=>{fn();commit()})})
}
function csv(name,rows){
 if(!auth)return
 const cell=x=>{let t=String(x??'');if(/^\s*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function ids(){return db.courses.map((_,i)=>i).filter(i=>!meta(i).removed).sort((a,b)=>lessonStart(a)-lessonStart(b))}
function enrolled(i){
 return db.groups.flatMap((users,k)=>{
  const scope=g=>!g||g==='all'||db.codes[k]===g
  if(!scope(db.courses[i][3])||!linkedVisible(i,scope))return []
  return users.filter(user=>!db.off.includes(user))
 })
}
function missing(i){return enrolled(i).filter(u=>!submissions(i).some(r=>r.u===u))}
function pendingLeaves(){return Object.keys(db.leave).filter(k=>!db.review[k]&&canCourse(db.leave[k][1]))}
function loginTime(timestamp){
 if(!timestamp)return '<span data-value="0">尚無紀錄</span>'
 const iso=new Date(timestamp).toISOString()
 const local=new Date(timestamp+28800000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/')
 return '<time datetime="'+iso+'" data-value="'+timestamp+'">'+local+'</time>'
}
function openUpcomingCourses(){
 if(!auth)return
 const {pageSize,columnVisibility}=adminFilters.tables[7]||{}
 adminFilters.tables[7]={pageSize,columnVisibility,filters:[{id:'狀態',value:['未結束']}]}
 go(7)
}
function openStatusList(section,status){
 const {pageSize,columnVisibility}=adminFilters.tables[section]||{}
 adminFilters.tables[section]={pageSize,columnVisibility,fromOverview:true,filters:[{id:'狀態',value:[status]}]}
 go(section)
}
function dashboard(leaveCount=pendingLeaves().length){
 if(!auth)return
 const {start,end}=db.termRange
 const now=clubNow(),today=taipeiDay(),all=ids()
 const upcoming=all.filter(i=>canCourse(i)&&!meta(i).cancel&&lessonEnd(i)>now)
 const scoped=all.filter(i=>canCourse(i)&&db.courses[i][0]>=start&&db.courses[i][0]<=end)
 const scheduled=scoped.filter(i=>!meta(i).cancel)
 let completed=0
 const groups=db.groups.map((users,k)=>({
  name:db.labels[k],code:db.codes[k],people:users.filter(u=>!db.off.includes(u)).length,
  total:0,done:0
 }))
 const byCode=new Map(groups.map(g=>[g.code,g]))
 const teachers=db.teachers.flatMap((t,i)=>t.removed?[]:[{name:t.name,id:t.id,total:0,done:0,minutes:0,open:()=>teacherProfile(i)}])
 const byTeacher=new Map(teachers.map(t=>[t.id,t]))
 const months=[]
 for(let i=monthIndex(start);i<=monthIndex(end);i++){
  const month=new Date(Date.UTC(firstYear,firstMonth-1+i,1)).toISOString().slice(0,7)
  months.push({month,total:0,done:0})
 }
 const conflicts=conflictIds()
 const issues=['排程衝突','未指定老師','地點未定','日期暫定'].map(label=>({label,count:0,open:()=>openTermCourses([label])}))
 let minutes=0
 for(const i of scheduled){
  const [date,,,scope]=db.courses[i],x=meta(i)
  const finished=Number(lessonEnd(i)<=now)
  const duration=(lessonEnd(i)-lessonStart(i))/60000
  if(finished){minutes+=duration;completed++}
  const month=months[monthIndex(date)-monthIndex(start)]
  month.total++
  month.done+=finished
  for(const group of !scope||scope==='all'?groups:[byCode.get(scope)]){
   if(group){group.total++;group.done+=finished}
  }
  for(const id of new Set(x.teacherIds)){
   const teacher=byTeacher.get(id)
   if(teacher){teacher.total++;teacher.done+=finished;teacher.minutes+=duration*finished}
  }
  for(const status of courseIssues(i,conflicts,now)){
   issues.find(item=>item.label===status).count++
  }
 }
 const forms=all.filter(i=>questions(i).length&&!formClosed(i)&&linkedVisible(i))
 const tasks=forms.map(i=>{
  const total=enrolled(i).length
  return {kind:'表單',name:db.courses[i][1],total,count:total-missing(i).length,date:meta(i).until,open:()=>survey(i)}
 })
 db.polls.forEach(([name],i)=>{
  if(canPoll(i,false)&&!ended(i))tasks.push({kind:'表單',name,...pollProgress(i),date:deadlineFor(i),open:()=>openPoll(i)})
 })
 const formCount=tasks.length,pendingForms=tasks.filter(item=>item.count<item.total)
 const pending=pendingForms.reduce((sum,item)=>sum+item.total-item.count,0)
 shows.forEach((s,i)=>{
  if(s[10]||showPhase(s)!==1)return
  const eligible=new Set(db.groups.flatMap((users,k)=>!s[2]||s[2]==='all'||s[2]===db.codes[k]?users:[]).filter(u=>!db.off.includes(u)))
  const count=(db.rsvp[i]||[]).filter(u=>eligible.has(u)).length
  tasks.push({kind:'活動',name:s[1],total:eligible.size,count,date:s[0],time:s[6],open:()=>participants(i)})
 })
 const registrations=tasks.slice(formCount).reduce((total,event)=>total+event.count,0)
 const when=t=>(t.date||'9999')+'T'+(t.time||'23:59')
 tasks.sort((a,b)=>when(a).localeCompare(when(b)))
 return {kind:'overview',term:db.term,start,end,today,edit:termEdit,
  total:scheduled.length,done:completed,cancelled:scoped.length-scheduled.length,minutes,
  months,groups,teachers,issues,tasks,openTerm:()=>openTermCourses(['已結束','未結束']),
  upcoming:{count:upcoming.length,next:upcoming.length?db.courses[upcoming[0]][0]:'',open:openUpcomingCourses},
  students:{count:groups.reduce((n,g)=>n+g.people,0),open:()=>{activeGroup=-1;adminFilters.tables[8]={};go(8)}},
  metrics:[
   {title:'開放報名場次',value:tasks.length-formCount,note:'累計 '+registrations+' 人次',open:()=>openStatusList(3,'開放報名')},
   {title:'表單未填人次',value:pending,note:pendingForms.length+' 份表單待填',open:()=>openStatusList(9,'待填寫')},
   {title:'待確認請假',value:leaveCount,attention:leaveCount>0,note:leaveCount?'查看待確認紀錄':'目前無待確認紀錄',open:()=>openStatusList(10,'待確認')},
   {title:'公告管理',value:db.news.length,note:db.news.filter(row=>row[4]).length+' 則置頂',open:()=>{adminFilters.tables[5]={};go(5)}}
  ]}
}
function courseIssues(i,conflicts,now=clubNow()){
 const x=meta(i)
 if(x.cancel||lessonEnd(i)<=now)return []
 return [conflicts.has('course:'+i)&&'排程衝突',!x.teacherIds?.length&&'未指定老師',
  !defaultRoom(i)?.trim()&&'地點未定',x.tentative&&'日期暫定'].filter(Boolean)
}
function openTermCourses(states){
 const {pageSize,columnVisibility}=adminFilters.tables[7]||{}
 adminFilters.tables[7]={pageSize,columnVisibility,filters:[{id:'日期',value:{...db.termRange}},{id:'狀態',value:states}]}
 go(7)
}
function courseActions(id){
 const i=Number(id)
 const actions=[]
 if(!meta(i).cancel)actions.push({label:'匯出',icon:'download',run:()=>exportCourses([i])})
 actions.push({label:'刪除',icon:'remove',run:()=>removeCourses([i])})
 return actions
}
function courseTable(list){
 if(!list.length)return '<p class="flowEmpty" role="status">尚未新增課程。點右下角「＋」新增課程或匯入 Excel。</p>'
 const conflicts=conflictIds()
 const year=taipeiDay().slice(0,4)
 const head=['日期','課程','班別','請假','回覆','操作']
 return table([pickHead,...head],list.map(i=>{
 const [d,t]=db.courses[i],n=Object.values(db.leave).filter(r=>r[1]===i).length
 const when='<span class="courseWhen">'+scheduleDate(d,d.startsWith(year))+'<small>'+esc(lessonFrom(i)+'–'+lessonTo(i))+'</small></span>'
 const leaves=n?'<button type="button" class="courseLeaveCount" aria-haspopup="dialog" aria-label="'+esc(t)+'，'+n+' 人請假，查看課程名單" onclick="openClassRoster('+i+')">'+n+'</button>':0
 const row=[when,esc(t)+(conflicts.has('course:'+i)?' <span class="statusPill conflictKey">排程衝突</span>':'')+(meta(i).cancel?' <span class="statusPill done">已取消</span>':''),courseTags(i),leaves,questions(i).length?btn(submissions(i).length+'/'+enrolled(i).length,'survey('+i+')'):'—',gridAction('編輯','build('+i+')')]
 return [pickCell(t,i),...row]
 }),list.map(i=>openCall('course',i)),list.map((i,n)=>{
  const key=db.courses[i][0].slice(0,7)
  return n&&db.courses[list[n-1]][0].startsWith(key)?'':monthName(monthIndex(key))
 }),list.map(i=>{
  const [date,,,group]=db.courses[i],x=meta(i)
  return {'月份':[date.slice(0,7)],'群組':[groupLabel(group)],'類型':[courseType(i)],
   '老師':(x.teacherIds||[]).map(id=>teacherNames([id])).filter(Boolean),
   '狀態':x.cancel?['已取消']:[x.tentative?'暫定':'已確認',lessonEnd(i)>clubNow()?'未結束':'已結束',...courseIssues(i,conflicts)]}
 }))
}
function lessonAdmin(){
 return '<div id="courseTable">'+courseTable(ids().filter(canCourse))+'</div>'+bulkBar('courses',[['複製','copyCourse','','one'],['匯出所選','exportCourses'],['取消課程','cancelCourses'],['恢復課程','restoreCourses'],['刪除所選','removeCourses','removeSelected']])
}
function courseState(i){
 cancelCourses([i],!!meta(i).cancel)
}
function copyCourse(list){build(list[0],true)}
// Cancel keeps the lesson and its history; delete hides it. Both act on the whole selection.
function cancelCourses(list,restore=false){
 const hit=list.filter(i=>!!meta(i).cancel===restore)
 if(restore&&auth&&hit.length){
  const warnings=scheduleWarnings(hit.filter(i=>!meta(i).standalone&&!meta(i).removed).map(courseSlot))
  if(warnings.length)return window.studio.confirmConflicts(warnings,()=>runAdminEdit(()=>{
   for(const i of hit)meta(i).cancel=false
   commit()
  }),'恢復 '+hit.length+' 堂課程')
 }
 if(!hit.length)return flowNotice(restore?'所選課程都沒有被取消':'所選課程都已取消',true)
 ask((restore?'恢復 ':'取消 ')+hit.length+' 堂課程',nameList(hit,i=>db.courses[i][1])+'。歷史資料會保留。',()=>{for(const i of hit)meta(i).cancel=!restore},restore?'確認恢復':'確認取消')
}
function restoreCourses(list){cancelCourses(list,true)}
function removeCourses(list){requestDeletion('course',list)}

function editTeacher(index=-1){
 if(!auth)return
 const teacher=index<0?{active:true}:db.teachers[index]
 if(!teacher)return
 const basics=editorSection('基本資訊',
  field('老師姓名','teacherName',teacher.name,'text','required maxlength="32"')+
  field('專長（選填）','specialty',teacher.specialty,'text','maxlength="60"')+
  '<label class="teacherChoice"><input type="checkbox" name="active" '+(teacher.active?'checked':'')+'>啟用</label>'+
  '<p>停用後，既有課程和活動仍保留老師姓名。</p>')
 const profile=editorSection('師資介紹',
  '<p>學員可從課程或活動詳情查看以下內容。</p>'+
  '<label>個人簡介<textarea name="biography" rows="3" maxlength="600">'+esc(teacher.biography||'')+'</textarea></label>'+
  '<label>教學與演出經歷<textarea name="experience" rows="4" maxlength="1000">'+esc(teacher.experience||'')+'</textarea></label>')
 editorPage(index<0?'新增老師':'編輯老師',basics+profile,data=>{
  const result=updateTeacher({...teacher,name:data.get('teacherName'),specialty:data.get('specialty'),
   biography:data.get('biography'),experience:data.get('experience'),active:!!data.get('active')})
  if(typeof result==='string')return editorError('teacherName',result)
  commit(index<0?'已新增老師':'已更新老師資料',{saved:{label:'老師',keys:[index<0?db.teachers.length-1:index]}})
 },'儲存老師')
}
function accountStatus(enabled){
 return '<span class="statusPill '+(enabled?'live':'done')+'">'+(enabled?'啟用':'停用')+'</span>'
}
function teacherAdmin(){
 return '<div id="teacherManager">'+teacherTable()+'</div>'+
  bulkBar('teachers',[['啟用','enableTeachers'],['停用','disableTeachers'],['刪除所選','removeTeachers','removeSelected']])
}
function teacherTable(){
 const indices=db.teachers.flatMap((t,i)=>t.removed?[]:[i])
 if(!indices.length)return '<p class="flowEmpty">新增第一位老師後，即可在課程與活動中指派。</p>'
 const slots=activeSlots()
 return table([pickHead,'老師','專長','近期安排','狀態','操作'],indices.map(i=>{
  const t=db.teachers[i]
  return [pickCell(t.name,i),esc(t.name),esc(t.specialty)||'—',teacherAgenda(t.id,slots).upcoming.length+' 場',accountStatus(t.active),
   gridAction('編輯','editTeacher('+i+')','編輯 '+t.name)]
 }),indices.map(i=>'teacherProfile('+i+')'))
}
function teacherProfile(i){
 const t=db.teachers[i]
 if(auth&&t)window.studio.showTeachers([t],teacherAgenda(t.id))
}
function enableTeachers(list){setTeachersActive(list,true)}
function disableTeachers(list){setTeachersActive(list,false)}
function setTeachersActive(list,active){
 if(!auth)return
 const targets=list.filter(i=>db.teachers[i]&&db.teachers[i].active!==active)
 const action=active?'啟用':'停用'
 if(!targets.length)return flowNotice('所選老師皆已'+action,true)
 undoable('已'+action+' '+targets.length+' 位老師',()=>{
  for(const i of targets)db.teachers[i].active=active
 })
}
function settings(){
 return '<section class="card"><h2>'+esc(db.term)+'</h2><p class="termHelp">'+esc(db.termRange.start.replaceAll('-','/'))+' – '+esc(db.termRange.end.replaceAll('-','/'))+'</p><div class="settingList">'+btn('學期設定','termEdit()')+(playMode?btn('Demo 體驗中心','openPlayControls()'):btn('以學員視角查看','previewMember()')+btn('切換帳號','account()'))+btn(playMode?'重設體驗':'重設示範','resetDemo()')+'</div><p>'+(playMode?'體驗資料只保留至重新整理或關閉分頁。':'本機示範資料只存於此瀏覽器。')+'請勿填寫真實個資。</p></section>'+
  '<section class="card aboutClub"><h3>關於 ASUSING</h3>'+versionInfo()+'</section>'
}
function termEdit(){
 if(!auth)return
 const {start,end}=db.termRange
 const bounds='required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"'
 panel('學期設定',field('學期名稱','term',db.term,'text','required maxlength="30"')+
  '<div class="lessonPair termDates">'+field('開始日期','start',start,'date',bounds)+field('結束日期','end',end,'date',bounds)+'</div>'+
  '<p class="termHelp">含起訖當日。只調整總覽的統計範圍，保留所有課程與學員資料。</p>',f=>{
   const term=f.get('term').trim(),start=f.get('start'),end=f.get('end')
   const fields=$('desk').elements
   if(!term)return fieldError(fields.namedItem('term'),'請填寫學期名稱')
   if(!validLessonDay(start)||!validLessonDay(end))return fail('請選擇行事曆範圍內的有效日期。')
   if(end<start)return fieldError(fields.namedItem('end'),'結束日期不能早於開始日期')
   db.term=term
   db.termRange={start,end}
   commit('學期設定已更新')
  })
}
function filterGroup(i){
 activeGroup=i
 render()
 const picker=app.querySelector?.('.groupPicker')
 const target=picker?.getClientRects().length?picker:app.querySelector?.('.gridMenuButton')
 target?.focus({preventScroll:true})
}
function removeTeachers(list){
 if(!auth)return
 const targets=list.map(i=>db.teachers[i]).filter(t=>t&&!t.removed)
 if(!targets.length)return
 const names=nameList(targets,t=>t.name)
 window.studio.confirmAction({title:'刪除 '+targets.length+' 位老師',body:names+'。刪除後無法再指派，既有課程與活動仍保留老師資料。',label:'確認刪除'},()=>{
  undoable('已刪除 '+targets.length+' 位老師',()=>{
   for(const teacher of targets){
    teacher.active=false
    teacher.removed=true
   }
  })
 })
}
function teacherActions(id){
 const active=db.teachers[Number(id)].active
 return [{label:active?'停用':'啟用',icon:active?'disable':'enable',run:()=>setTeachersActive([Number(id)],!active)},
  {label:'刪除',icon:'remove',run:()=>removeTeachers([Number(id)])}]
}
function studentActions(user){
 const enable=db.off.includes(user)
 const actions=[{label:'編輯',icon:'edit',run:()=>batchEdit([user])}]
 if(db.groups.some(group=>group.indexOf(user)>0))actions.push({label:'設為班長',icon:'leader',run:()=>leader([user])})
 actions.push({label:enable?'啟用':'停用',icon:enable?'enable':'disable',run:()=>toggleStudents(enable,[user])},
  {label:'移除',icon:'remove',run:()=>removeStudents([user])})
 return actions
}
function students(){
 const {last}=services.state.loginStats()
 const rows=db.groups.flatMap((g,j)=>activeGroup>=0&&activeGroup!==j?[]:g.map(u=>{
  const pick='<label class="pickTarget"><input type="checkbox" class="pick" aria-label="選取 '+esc(u)+'" value="'+esc(u)+'" onchange="memberCount()"></label>'
  const role=g[0]===u?'<span class="leaderPill">班長</span>':'<span data-value="學員"></span>'
  return [pick,esc(memberName(u)),esc(u),badge(db.codes[j]),accountStatus(!db.off.includes(u)),role,loginTime(last.get(u))]
 }))
 return (activeGroup>=0&&!db.groups[activeGroup].length?btn('返回全部學員','filterGroup(-1)','groupPicker')+btn('重新命名群組','manageGroup(activeGroup)')+btn('刪除並移轉學員','manageGroup(activeGroup,true)'):'')+
 table([pickHeadMembers,'學員','帳號','分組','狀態','角色','最近登入'],rows)+
 '<section id="memberActions" hidden aria-label="已選學員操作"><div class="selectionHead"><strong id="selection" role="status"></strong>'+
 '<button type="button" id="selectFiltered" onclick="studio.gridActions.selectFiltered()">全選</button><button type="button" id="dropHidden" hidden onclick="dropHiddenMembers()">排除未顯示</button>'+btn('取消選取','clearMembers()')+'</div><div class="selectionTools">'+
 '<button id="assignLeader" hidden onclick="leader()">設為班長</button>'+
 '<select id="moveTo" class="moveGroup" aria-label="將所選學員移至群組" onchange="moveStudents(this)"><option value="">移至群組…</option>'+groupOpts(-1)+'</select>'+
 btn('編輯','batchEdit()','btn')+
 '<button id="enableMembers" onclick="toggleStudents(true)">啟用</button>'+
 '<button id="disableMembers" onclick="toggleStudents(false)">停用</button>'+
 btn('匯出 CSV','exportMembers()')+
 btn('移除','removeStudents()','removeSelected')+'</div></section>'
}
function selected(){return [...document.querySelectorAll('.pick:checked')].map(x=>x.value)}
function memberCount(){
 window.studio?.gridActions?.capture?.()
 const bar=$('memberActions')
 if(!bar)return
 const head=app.querySelector('.pickAllMembers')
 const {marked,hidden}=syncSelection(app.querySelectorAll('.pick'),head)
 const disabled=marked.filter(x=>db.off.includes(x.value)).length
 if(!head){
  bar.hidden=true
  return
 }
 $('dropHidden').hidden=!hidden
 $('selection').textContent='已選 '+marked.length+' 人'+(hidden?'（含未顯示 '+hidden+' 人）':'')
 $('assignLeader').hidden=marked.length!==1||!!hidden||db.groups.some(g=>g[0]===marked[0].value)
 $('enableMembers').hidden=!disabled
 $('disableMembers').hidden=disabled===marked.length
 const move=$('moveTo')
 move.hidden=db.groups.length<2
 for(const option of move.options){
  if(option.value!=='')option.disabled=marked.every(row=>db.groups[+option.value].includes(row.value))
 }
 updateSelectionBar(bar,marked.length)
}
function dropHiddenMembers(){
 for(const el of app.querySelectorAll('tr[hidden] .pick:checked'))el.checked=false
 memberCount()
 $('memberQuery').focus({preventScroll:true})
}
function clearMembers(){
 for(const el of app.querySelectorAll('.pick'))el.checked=false
 memberCount()
 $('memberQuery').focus({preventScroll:true})
}
function selectMembers(box){
 for(const x of app.querySelectorAll('tr:not([hidden]) .pick'))x.checked=box.checked
 memberCount()
}
function leader(users=selected()){
 const [u,...others]=users
 if(!auth||!u||others.length||!db.groups.some(g=>g.indexOf(u)>0))return
 ask('更換班長',memberName(u),()=>{
  const g=db.groups.find(a=>a.includes(u))
  g.splice(g.indexOf(u),1);g.unshift(u)
 })
}
function toggleStudents(enable,users=selected()){
 if(!auth)return
 if(!users.length)return
 const targets=users.filter(u=>db.off.includes(u)===enable)
 if(!targets.length)return
 const action=enable?'啟用':'停用'
 undoable('已'+action+' '+targets.length+' 位學員',()=>{
  db.off=enable?db.off.filter(u=>!targets.includes(u)):[...new Set(db.off.concat(targets))]
 })
}
// Moving between groups is reversible: apply at once and offer undo instead of asking first.
function moveStudents(select){
 if(!auth)return
 const users=selected(),dest=select.value===''?-1:+select.value
 select.value=''
 if(!users.length||!db.groups[dest])return
 const targets=users.filter(u=>!db.groups[dest].includes(u))
 if(!targets.length)return flowNotice('所選學員已在「'+db.labels[dest]+'」。')
 undoable('已將 '+targets.length+' 位學員移至「'+db.labels[dest]+'」',()=>{
  db.groups=db.groups.map((g,i)=>i===dest?g:g.filter(u=>!targets.includes(u)))
  db.groups[dest].push(...targets)
 })
}
function removeStudents(a=selected()){
 if(!auth)return
 if(!a.length)return
 ask('移除 '+a.length+' 位學員','將保留歷史紀錄。移除後無法重新使用原帳號。'+a.join('、'),()=>{
  db.retired.push(...a)
  db.groups=db.groups.map(g=>g.filter(u=>!a.includes(u)))
 },'確認移除')
}
function exportMembers(){
 const users=new Set(selected())
 if(!auth||!users.size)return
 csv('社員名單',[['帳號','姓名','群組','狀態'],...db.groups.flatMap((g,i)=>g.filter(u=>users.has(u)).map(u=>[u,memberName(u),db.labels[i],db.off.includes(u)?'停用':'啟用']))])
}
function leaveAdmin(){
 return '<section id="leaveQueue" tabindex="-1">'+
  '<p id="reviewStatus" role="alert"></p><div id="leaveTable">'+leaveTable()+'</div></section>'+
  bulkBar('leaves',[['確認收到','reviewLeaves']])
}
function leaveTable(){
 const pending=new Set(pendingLeaves())
 const entries=leaveRecords().map(([key,record],id)=>{
  const [user,i,why]=record
  const [date,title]=db.courses[i]
  return {id,key,user,name:memberName(user),date,title,why,substitute:substituteName(record),state:leaveStatusText(key)}
 })
 entries.sort((a,b)=>Number(pending.has(b.key))-Number(pending.has(a.key))||b.date.localeCompare(a.date))
 if(!entries.length)return '<p class="flowEmpty" role="status">沒有符合條件的請假紀錄。</p>'
 const selectable=entries.some(r=>pending.has(r.key))
 return table([...(selectable?[pickHead]:[]),'學員','日期','課程','代上學員','原因','狀態','操作'],entries.map(({id,key,user,name,date,title,why,substitute,state})=>{
  const active=pending.has(key),label=name+' '+date+' '+title
  const action=active||state==='已確認'?leaveCheck(active,label,key):''
  const badge=leaveBadge(state)
  const row=['<span data-account="'+esc(user)+'">'+esc(name)+'</span>',esc(date),esc(title),substitute?esc(substitute):"—",esc(why.length>24?why.slice(0,24)+'…':why),badge,action]
  return selectable?[active?pickCell(label,id):'',...row]:row
 }),entries.map(r=>'leaveDetail('+r.id+')'))
}
function leaveCheck(active,label,key){
 const text=active?'確認收到':'已確認'
 const icon=active?'<path d="m5 12 4 4L19 6"/>':'<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>'
 const attrs=active?'data-entry="'+esc(key)+'" onclick="reviewLeave(this)"':'disabled'
 return '<button type="button" class="leaveCheck'+(active?' leaveReview':'')+'" title="'+text+'" aria-label="'+text+' '+esc(label)+'" '+attrs+'>'+
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icon+'</svg></button>'
}
function leaveBadge(state){
 return '<span class="statusPill'+(state==='已撤回'?' done':state==='待確認'?' pinned':'')+'">'+state+'</span>'
}
function leaveDetail(id){
 if(!auth)return
 const [key,record]=leaveRecords()[id]
 const [user,i,why]=record,substitute=substituteDetails(record)
 const [date,title]=db.courses[i]
 pop('請假詳情','<section class="leaveDetail">'+
  '<div class="leaveIdentity"><h3>'+esc(memberName(user))+'</h3>'+leaveBadge(leaveStatusText(key))+'</div>'+
  '<p class="leaveCourse">'+esc(title)+'</p>'+
  '<p class="leaveWhen">'+scheduleDate(date)+'<span>'+esc(lessonFrom(i)+'–'+lessonTo(i))+'</span></p>'+
  (substitute?'<p class="leaveSubstitute">'+substitute+'</p>':'')+
  '<div class="leaveReason"><h4>請假原因</h4><p>'+esc(why||'未填寫')+'</p></div></section>')
}
function reviewLeaves(ids){
 if(!auth)return
 const entries=leaveRecords(),pending=new Set(pendingLeaves())
 const requests=ids.map(id=>entries[id]).filter(entry=>entry&&pending.has(entry[0]))
 if(!requests.length)return
 const labels=nameList(requests,([,[user,i]])=>memberName(user)+' '+db.courses[i][0]+' '+db.courses[i][1])
 ask('確認收到 '+requests.length+' 筆請假',labels,()=>{
  const current=new Set(pendingLeaves())
  for(const [key,record] of requests)if(current.has(key)&&db.leave[key]===record)db.review[key]=true
 },'確認收到')
}
function reviewLeave(button){
 if(!auth)return
 const k=button.dataset.entry
 if(!pendingLeaves().includes(k))return
 const [user,i]=db.leave[k]
 const previous=db.review[k]
 db.review[k]=true
 if(!save()){
  if(previous===undefined)delete db.review[k]
  else db.review[k]=previous
  $('reviewStatus').textContent='無法儲存，這筆請假仍在待確認清單。'
  return
 }
 render()
 flowNotice('已確認 '+memberName(user)+' '+db.courses[i][0]+' 的申請。',false,true)
 ;(app.querySelector('.leaveReview')||$('leaveQueue')).focus()
}
