const adminNames={0:'總覽',1:'行事曆',3:'活動管理',4:'投票管理',5:'公告管理',7:'課程管理',8:'學員管理',9:'表單管理',10:'請假管理',11:'設定',12:'老師管理'}
const adminPages={5:bulletins,6:dashboard,7:lessonAdmin,8:students,9:formsPage,10:leaveAdmin,11:settings,12:teacherAdmin}
const extraIcons={8:'M3 5H21V19H3ZM7 10H11M7 14H17',9:'M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13',10:'M4 5H20V21H4ZM8 3V7M16 3V7M8 14L11 17L16 11',11:'M4 6H20M4 12H20M4 18H20M9 4V8M16 10V14M8 16V20',12:'M2 9L12 4L22 9L12 14ZM6 11V16Q12 21 18 16V11M22 9V16'}
function btn(label,click,cls=''){return '<button class="'+cls+'" onclick="'+click+'">'+label+'</button>'}
function adminHeading(title,tools=''){return '<div class="barTop"><div>'+heading('ASUSING　/　'+esc(db.term),title)+'</div><div class="tools">'+tools+'</div></div>'}
// Read-only student preview of one item. opens[r] is the click expression of row r (see openCall).
const openCall=(kind,i)=>"previewItem('"+kind+"',"+i+")"
function rowClick(e,tr){
 if(e.target.closest('button,a,input,select,textarea,label,summary'))return
 tr.querySelector('.rowOpen')?.click()
}
// Dashboard summaries and dialog pickers keep the lightweight renderer.
let pendingSheet=null
function mountAdminSheet(){
 const host=$('adminTable')
 window.studio?.mountGrid?.(host,pendingSheet)
 pendingSheet=null
}
function table(head,rows,opens=null,months=[]){
 if(!rows.length){
  const hints={
   學員:db.groups.length?'此群組尚無學員。可使用「批次新增」加入學員。':'請先新增群組，再加入學員。',
   投票:'尚未建立投票。可從上方「新增投票」設定題目及選項。',
   表單:auth?'尚未建立表單。可從上方「獨立表單」新增問卷。':'目前沒有可填寫的表單。',
   標題:'尚未發布公告。可從上方「發布公告」撰寫第一則公告。'
  }
  const field=head.find(name=>Object.hasOwn(hints,name))
  return '<p class="flowEmpty" role="status">'+(field?hints[field]:'目前沒有資料。')+'</p>'
 }
 // Header cells may hold markup (a select-all checkbox); the mobile card label uses the text only.
 const label=x=>String(x).replace(/<[^>]*>/g,'')
 // The first identifying column becomes the card title on phones.
 const primary=head.findIndex(x=>['學員','老師','課程','活動','表單','投票','標題','名稱'].includes(label(x)))
 if(window.studio?.mountGrid&&auth&&(head[0]===pickHead||head[0]===pickHeadMembers||page===10&&opens)){
  const member=page===8
  const search=member?adminFilters.member:[7,10,12].includes(page)?'':undefined
  const preferences=adminFilters.tables[page]??={}
  pendingSheet={head,rows,opens,months,primary,member,search,preferences,sync:member?memberCount:bulkChange}
  return '<div id="adminTable"></div>'
 }
 return '<div class="sheet"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((cols,r)=>'<tr'+(months[r]?' data-month="'+esc(months[r])+'"':'')+(opens?' class="openable" onclick="rowClick(event,this)"':'')+'>'+cols.map((v,j)=>'<td '+(j===primary?'class="primary" ':'')+'data-label="'+label(head[j])+'">'+(opens&&j===primary?'<button type="button" class="rowOpen" onclick="'+opens[r]+'">'+v+'</button>':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
// Row overflow menu: an icon button that opens a small popup next to it (top layer, so tables never clip it).
let moreSerial=0
const dotsIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>'
function moreMenu(name,items){
 const id='more'+(++moreSerial),label=esc(name)+'的更多操作'
 return '<span class="moreMenu"><button type="button" class="moreBtn" aria-label="'+label+'" aria-haspopup="menu" aria-expanded="false" aria-controls="'+id+'" onkeydown="openMoreWithKey(event)" popovertarget="'+id+'">'+dotsIcon+'</button>'+
  '<div id="'+id+'" class="moreList" role="menu" aria-label="'+label+'" popover ontoggle="moreToggle(this,event)" onkeydown="moreKey(event)">'+
  items.map(([text,click])=>'<button type="button" role="menuitem" tabindex="-1" onclick="this.closest(\'.moreList\').hidePopover();'+click+'">'+text+'</button>').join('')+'</div></span>'
}
function openMoreWithKey(e){
 if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
 e.preventDefault()
 const button=e.currentTarget,menu=$(button.getAttribute('popovertarget'))
 menu.dataset.edge=e.key==='ArrowUp'?'last':'first'
 button.click()
}
function moreToggle(menu,e){
 const trigger=document.querySelector('[popovertarget="'+menu.id+'"]')
 trigger?.setAttribute('aria-expanded',String(e.newState==='open'))
 if(e.newState==='closed'){
  // Give focus back to the trigger unless the chosen action already moved it (for example into a dialog).
  const active=document.activeElement
  if(trigger&&(active===document.body||menu.contains(active)))trigger.focus({preventScroll:true})
  return
 }
 if(!trigger)return
 menu.dataset.openScroll=String(app.scrollTop)
 const at=trigger.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight
 const below=at.bottom+6
 menu.style.left=Math.max(8,Math.min(innerWidth-w-8,at.right-w))+'px'
 menu.style.top=(below+h>innerHeight-8?Math.max(8,at.top-h-6):below)+'px'
 menu.querySelector(menu.dataset.edge==='last'?'button:last-child':'button')?.focus({preventScroll:true})
 delete menu.dataset.edge
}
function dismissOpenMenu(event){
 const menu=app.querySelector?.('.moreList:popover-open')
 // Ignore queued scroll events from a previous render when the anchor has not moved.
 if(event?.type==='scroll'&&menu?.dataset.openScroll===String(app.scrollTop))return
 menu?.hidePopover()
}
app.addEventListener?.('scroll',dismissOpenMenu)
window.addEventListener?.('resize',dismissOpenMenu)
function moreKey(e){
 if(e.key==='Escape'){
  e.preventDefault()
  e.currentTarget.hidePopover()
  return
 }
 if(e.key==='Tab'){
  const menu=e.currentTarget
  requestAnimationFrame(()=>{if(menu.matches(':popover-open')&&!menu.contains(document.activeElement))menu.hidePopover()})
  return
 }
 const items=[...e.currentTarget.querySelectorAll('button')],k=items.indexOf(document.activeElement)
 const next={ArrowDown:(k+1)%items.length,ArrowUp:(k-1+items.length)%items.length,Home:0,End:items.length-1}[e.key]
 if(next===undefined)return
 e.preventDefault();items[next].focus()
}
// Management lists share a checkbox column and a sticky batch action bar.
function pickCell(name,id){
 return '<label class="pickTarget"><input type="checkbox" class="pickRow" aria-label="選取 '+esc(name)+'" value="'+id+'" onchange="bulkChange()"></label>'
}
// Student table: the header box selects the rows currently shown (respects search and group filter).
const pickHeadMembers='<label class="pickTarget"><input type="checkbox" class="pickAllMembers" aria-label="全選" onchange="selectMembers(this)"></label>'
const pickHead='<label class="pickTarget"><input type="checkbox" class="pickAllRows" aria-label="全選" onchange="bulkAll(this.checked)"></label>'
// One bulk bar for every admin table. actions: [label, handler name, extra class, 'one' = needs exactly one selected row].
function bulkBar(kind,actions=[]){
 return '<section id="bulkBar" class="bulkBar" data-kind="'+kind+'" hidden aria-label="已選項目操作"><div class="selectionHead"><strong id="bulkCount" role="status"></strong>'+
  '<button type="button" id="bulkAll" onclick="bulkAll(true)">全選</button><button type="button" onclick="bulkAll(false)">取消選取</button></div><div class="bulkTools">'+
  actions.map(([label,fn,cls,only])=>'<button type="button" class="bulkAct '+(cls||'')+'" data-fn="'+fn+'"'+(only?' data-only="'+only+'"':'')+' onclick="bulkRun(this)">'+label+'</button>').join('')+'</div></section>'
}
function bulkRun(button){
 const list=bulkIds()
 if(!auth||!list.length)return
 // Resolved at click time so every page's handler can live in its own file.
 ;({enableTeachers,disableTeachers,removeCourses,copyCourse,cancelCourses,restoreCourses,removeForms,copyForm,exportForm,removePolls,removeShows,pinNews,unpinNews,removeNews,reviewLeaves})[button.dataset.fn](list)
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
  cancelCourses:i=>!meta(i).cancel,restoreCourses:i=>meta(i).cancel,
  enableTeachers:i=>!db.teachers[i].active,disableTeachers:i=>db.teachers[i].active,
  pinNews:i=>!db.news[i][4],unpinNews:i=>db.news[i][4]
 }
 for(const button of bar.querySelectorAll('.bulkAct')){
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
function formProgress(i){
 const total=enrolled(i).length,pending=missing(i).length,done=total-pending
 const status=!total?'無填寫對象':pending?'待填 '+pending+' 人':'全數填完'
 const track=total?'<span class="formTrack" aria-hidden="true"><span style="width:'+done/total*100+'%"></span></span>'+
  '<span class="formCount">已填 '+done+' / '+total+'</span>':''
 return btn('<span>'+esc(db.courses[i][1])+'</span><b>'+status+'</b>'+track,'survey('+i+')','row formProgress'+(pending?'':' settled'))
}
function pendingLeaves(){return Object.keys(db.leave).filter(k=>!db.review[k]&&canCourse(db.leave[k][1]))}
function dashboard(){
 if(!auth)return ''
 const coming=ids().filter(i=>canCourse(i)&&!meta(i).cancel&&lessonEnd(i)>clubNow())
 const forms=ids().filter(i=>questions(i).length&&!formClosed(i)&&!meta(i).cancel)
 const todo=forms.reduce((n,i)=>n+missing(i).length,0)
 const metrics=[['在籍學員',db.groups.flat().filter(u=>!db.off.includes(u)).length,8,'共 '+db.groups.length+' 組'],['近期課程',coming.length,7,coming.length?'下一堂 '+scheduleDate(db.courses[coming[0]][0],true):'目前沒有課程'],['待確認請假',pendingLeaves().length,10,'查看紀錄'],['未填人次',todo,9,'共 '+forms.length+' 份進行中']]
 return adminHeading('管理總覽')+
 '<div class="metrics">'+metrics.map(([t,n,p,h])=>btn(t+'<strong>'+n+'</strong><small>'+h+'</small>','go('+p+')')).join('')+'</div>'+
 '<div class="barTop"><h3>近期課程</h3>'+btn('全部課程','go(7)')+'</div>'+courseTable(coming.slice(0,5),true)+
 '<div class="pair"><section class="card"><h3>表單追蹤</h3>'+forms.slice(0,4).map(formProgress).join('')+'</section><section class="card"><h3>最近公告</h3>'+rows(3)+'</section></div>'
}
function courseTable(list,short=false){
 if(!list.length)return '<p class="flowEmpty" role="status">'+(short?'目前沒有近期課程。':Object.values(adminFilters.courses).some(Boolean)?'沒有符合條件的課程。':'尚未新增課程。')+'</p>'
 const conflicts=conflictIds()
 const year=taipeiDay().slice(0,4)
 const head=['日期','課程','班別','請假','回覆','操作']
 return table(short?head:[pickHead,...head],list.map(i=>{
 const [d,t]=db.courses[i],n=Object.values(db.leave).filter(r=>r[1]===i).length
 const when='<span class="courseWhen">'+scheduleDate(d,d.startsWith(year))+'<small>'+esc(lessonFrom(i)+'–'+lessonTo(i))+'</small></span>'
 const row=[when,esc(t)+(conflicts.has('course:'+i)?' <span class="statusPill conflictKey">排程衝突</span>':'')+(meta(i).cancel?' <span class="statusPill done">已取消</span>':''),courseTags(i),n,questions(i).length?btn(submissions(i).length+'/'+enrolled(i).length,'survey('+i+')'):'—',btn('編輯','build('+i+')')]
 return short?row:[pickCell(t,i),...row]
 }),list.map(i=>openCall('course',i)),short?[]:list.map((i,n)=>{
  const key=db.courses[i][0].slice(0,7)
  return n&&db.courses[list[n-1]][0].startsWith(key)?'':monthName(monthIndex(key))
 }))
}
function lessonAdmin(){
 return adminHeading('課程管理',btn('＋ 新增課程','build()','btn'))+'<div id="courseFilters"></div><div id="courseTable">'+courseTable(ids().filter(canCourse))+'</div>'+bulkBar('courses',[['複製','copyCourse','','one'],['取消課程','cancelCourses'],['恢復課程','restoreCourses'],['刪除所選','removeCourses','removeSelected']])
}
function filterCourses(){
 const {query='',month='',start,end,kind,status}=adminFilters.courses
 const list=ids().filter(i=>{
  const [date,title,,scope]=db.courses[i],x=meta(i)
  if(x.standalone||!matchesSchedule(adminFilters.courses,scope,x.teacherIds))return false
  if(!date.startsWith(month)||start&&date<start||end&&date>end)return false
  if(kind&&courseType(i)!==kind||!title.toLowerCase().includes(query.trim().toLowerCase()))return false
  const states=x.cancel?['已取消']:[x.tentative?'暫定':'已確認',lessonEnd(i)>clubNow()?'未結束':'已結束']
  return !status||states.includes(status)
 })
 $('courseTable').innerHTML=courseTable(list)
 mountAdminSheet()
 bulkChange()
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
function removeCourses(list){
 ask('刪除 '+list.length+' 堂課程',nameList(list,i=>db.courses[i][1])+'。歷史資料會保留。',()=>{for(const i of list)meta(i).removed=true},'確認刪除')
}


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
  if(typeof result==='string')return fail(result)
  if(index<0)adminFilters.teacher={query:'',status:-1}
  commit(index<0?'已新增老師':'已更新老師資料')
 },'儲存老師')
}
function accountStatus(enabled){
 return '<span class="statusPill '+(enabled?'live':'done')+'">'+(enabled?'啟用':'停用')+'</span>'
}
function filterChip(label,count,selected,action){
 return '<button class="'+(selected?'selected':'')+'" aria-pressed="'+selected+'" onclick="'+action+'">'+esc(label)+' <small>'+count+'</small></button>'
}
function teacherAdmin(){
 const {status,query}=adminFilters.teacher
 const enabled=db.teachers.filter(t=>t.active).length
 const chips=[['全部',-1,db.teachers.length],['啟用中',1,enabled],['已停用',0,db.teachers.length-enabled]]
 return adminHeading('老師管理',btn('＋ 新增老師','editTeacher()','btn'))+
  '<div class="actions staff groupTabs" role="group" aria-label="老師狀態">'+
  chips.map(([label,value,n])=>filterChip(label,n,status===value,'filterTeacherStatus('+value+')')).join('')+'</div>'+
  '<div class="tools memberSearch"><input id="teacherQuery" type="search" value="'+esc(query)+'" placeholder="搜尋姓名或專長" aria-label="搜尋姓名或專長" oninput="findTeachers(this.value)"></div>'+
  '<div id="teacherManager">'+teacherTable()+'</div>'+
  bulkBar('teachers',[['啟用','enableTeachers'],['停用','disableTeachers']])
}
function teacherTable(){
 const {status,query}=adminFilters.teacher
 const key=scheduleKey(query)
 const indices=db.teachers.flatMap((t,i)=>(status<0||Number(t.active)===status)&&
  (scheduleKey(t.name).includes(key)||scheduleKey(t.specialty).includes(key))?[i]:[])
 if(!db.teachers.length)return '<p class="flowEmpty">新增第一位老師後，即可在課程與活動中指派。</p>'
 if(!indices.length)return '<p class="flowEmpty">找不到符合條件的老師。'+btn('清除篩選','filterTeacherStatus(-1,true)')+'</p>'
 return table([pickHead,'老師','專長','近期安排','狀態','操作'],indices.map(i=>{
  const t=db.teachers[i]
  return [pickCell(t.name,i),esc(t.name),esc(t.specialty)||'—',teacherAgenda(t.id).length+' 場',accountStatus(t.active),
   '<button type="button" aria-label="編輯 '+esc(t.name)+'" onclick="editTeacher('+i+')">編輯</button>']
 }),indices.map(i=>'teacherProfile('+i+')'))
}
function teacherProfile(i){
 const t=db.teachers[i]
 if(auth&&t)window.studio.showTeachers([t],teacherAgenda(t.id))
}
function findTeachers(query){
 adminFilters.teacher.query=query
 $('teacherManager').innerHTML=teacherTable()
 mountAdminSheet()
 bulkChange()
}
function filterTeacherStatus(status,clear=false){
 adminFilters.teacher.status=status
 if(clear)adminFilters.teacher.query=''
 render()
 app.querySelector?.(clear?'#teacherQuery':'.groupTabs [aria-pressed=true]')?.focus({preventScroll:true})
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
 return adminHeading('系統設定')+'<section class="card"><h3>'+esc(db.term)+'</h3><div class="settingList">'+btn('修改學期名稱','termEdit()')+(playMode?btn('切換體驗身分','openPlayControls()'):btn('以學員視角查看','previewMember()')+btn('切換帳號','account()'))+btn('重設示範','resetDemo()')+'</div><p>'+(playMode?'體驗資料只保留至重新整理或關閉分頁。':'本機示範資料只存於此瀏覽器。')+'請勿填寫真實個資。</p></section>'
}
function termEdit(){if(auth)panel('學期名稱',field('名稱','term',db.term,'text','required maxlength="30"'),f=>{db.term=f.get('term').trim()||db.term;commit()})}
// Group chips replace the old standalone roster page: filter, create, rename and delete groups here.
function filterGroup(i){
 activeGroup=i
 render()
 app.querySelector?.('.groupTabs [aria-pressed=true]')?.focus({preventScroll:true})
}
function groupChips(){
 const size=i=>i<0?db.groups.flat().length:db.groups[i].length
 const chip=(label,i)=>filterChip(label,size(i),activeGroup===i,'filterGroup('+i+')')
 const more=activeGroup>=0?moreMenu(db.labels[activeGroup]+' 群組',[['重新命名','manageGroup('+activeGroup+')'],['刪除並移轉學員','manageGroup('+activeGroup+',true)']]):''
 return '<div class="actions staff groupTabs" role="group" aria-label="群組篩選">'+chip('全部',-1)+db.labels.map((l,i)=>chip(l,i)).join('')+btn('＋ 新增群組','manageGroup()','chipAdd')+more+'</div>'
}
function students(){
 let k=-1
 const rows=db.groups.flatMap((g,j)=>g.map(u=>{k++;return activeGroup>=0&&activeGroup!==j?null:['<label class="pickTarget"><input type="checkbox" class="pick" aria-label="選取 '+esc(u)+'" value="'+esc(u)+'" onchange="memberCount()"></label>',esc(memberName(u)),esc(u),badge(db.codes[j]),accountStatus(!db.off.includes(u)),g[0]===u?'班長':btn('設為班長','leader('+k+')')]})).filter(Boolean)
 return adminHeading('學員管理',btn('匯出 CSV','exportMembers()')+btn('＋ 批次新增','bulkAdd()','btn'))+
 groupChips()+
 '<div class="tools memberSearch"><input id="memberQuery" type="search" placeholder="搜尋姓名、帳號或班別" aria-label="搜尋學員" oninput="findStudents(this.value)">'+
 '<button type="button" id="pickShown" onclick="toggleShownMembers()"></button></div>'+
 '<p id="memberEmpty" class="flowEmpty" hidden>沒有符合的學員。'+btn('清除搜尋','clearMemberSearch()')+'</p>'+
 table([pickHeadMembers,'學員','帳號','分組','狀態','角色'],rows)+
 '<section id="memberActions" hidden aria-label="已選學員操作"><div class="selectionHead"><strong id="selection" role="status"></strong>'+
 '<button type="button" id="dropHidden" hidden onclick="dropHiddenMembers()">排除未顯示</button>'+btn('取消選取','clearMembers()')+'</div><div class="selectionTools">'+
 btn('編輯','batchEdit()','btn')+'<select id="moveTo" class="moveGroup" aria-label="將所選學員移至群組" onchange="moveStudents(this)"><option value="">移至群組…</option>'+groupOpts(-1)+'</select>'+
 '<button id="enableMembers" onclick="toggleStudents(true)">啟用</button>'+
 '<button id="disableMembers" onclick="toggleStudents(false)">停用</button>'+
 btn('移除','removeStudents()','removeSelected')+'</div></section>'
}
function selected(){return [...document.querySelectorAll('.pick:checked')].map(x=>x.value)}
function memberCount(){
 window.studio?.gridActions?.capture?.()
 const bar=$('memberActions')
 if(!bar)return
 const head=app.querySelector('.pickAllMembers')
 const {marked,visible,hidden}=syncSelection(app.querySelectorAll('.pick'),head)
 const disabled=marked.filter(x=>db.off.includes(x.value)).length
 if(!head){
  $('pickShown').hidden=true
  bar.hidden=true
  return
 }
 const toggle=$('pickShown')
 toggle.hidden=!visible.length
 toggle.textContent=(head.checked?'取消全選':'全選')+' '+visible.length+' 人'
 toggle.setAttribute('aria-label',toggle.textContent+'，只影響目前顯示的學員')
 $('dropHidden').hidden=!hidden
 $('selection').textContent='已選 '+marked.length+' 人'+(hidden?'（含未顯示 '+hidden+' 人）':'')
 $('enableMembers').hidden=!disabled
 $('disableMembers').hidden=disabled===marked.length
 const move=$('moveTo')
 move.hidden=db.groups.length<2
 for(const option of move.options){
  if(option.value!=='')option.disabled=marked.every(row=>db.groups[+option.value].includes(row.value))
 }
 updateSelectionBar(bar,marked.length)
}
function toggleShownMembers(){
 selectMembers({checked:!app.querySelector('.pickAllMembers').checked})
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
function leader(i){
 const u=db.groups.flat()[i]
 ask('更換班長',memberName(u),()=>{
  const g=db.groups.find(a=>a.includes(u))
  g.splice(g.indexOf(u),1);g.unshift(u)
 })
}
function toggleStudents(enable){
 if(!auth)return
 const users=selected()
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
function removeStudents(){
 if(!auth)return
 const a=selected()
 if(!a.length)return
 ask('移除 '+a.length+' 位學員','將保留歷史紀錄。移除後無法重新使用原帳號。'+a.join('、'),()=>{
  db.retired.push(...a)
  db.groups=db.groups.map(g=>g.filter(u=>!a.includes(u)))
 },'確認移除')
}
function exportMembers(){csv('社員名單',[['帳號','姓名','群組','狀態'],...db.groups.flatMap((g,i)=>g.map(u=>[u,memberName(u),db.labels[i],db.off.includes(u)?'停用':'啟用']))])}
function leaveAdmin(){
 const {tab=0,month='',query=''}=adminFilters.leave
 const entries=leaveRecords()
 const tabs=leaveTabs.map((label,n)=>
  filterChip(label,entries.filter(([k])=>!n||leaveStatusText(k)===label).length,tab===n,'filterLeaves('+n+')'))
 const months=[...new Set(entries.map(([,r])=>db.courses[r[1]][0].slice(0,7)))].sort()
 return adminHeading('請假管理')+'<section id="leaveQueue" tabindex="-1">'+
  '<div class="actions staff groupTabs" role="group" aria-label="請假狀態">'+tabs.join('')+'</div>'+
  '<div class="tools memberSearch"><input id="leaveQuery" aria-label="搜尋學員或課程" type="search" value="'+esc(query)+'" placeholder="搜尋學員或課程" oninput="filterLeaves()">'+
  '<select id="leaveMonth" aria-label="月份" onchange="filterLeaves()"><option value="">全部月份</option>'+
  months.map(m=>'<option'+(m===month?' selected':'')+'>'+esc(m)+'</option>').join('')+'</select></div>'+
  '<p id="reviewStatus" role="alert"></p><div id="leaveTable">'+leaveTable()+'</div></section>'+
  bulkBar('leaves',[['確認收到','reviewLeaves']])
}
const leaveTabs=['全部','待確認','已確認','已撤回']
function leaveTable(){
 const {tab=0,month='',query=''}=adminFilters.leave
 const pending=new Set(pendingLeaves())
 const entries=leaveRecords().map(([key,[user,i,why]],id)=>{
  const [date,title]=db.courses[i]
  return {id,key,user,name:memberName(user),date,title,why,state:leaveStatusText(key)}
 }).filter(r=>(!tab||r.state===leaveTabs[tab])&&r.date.startsWith(month)&&
  [r.user,r.name,r.title].some(s=>s.toLowerCase().includes(query.trim().toLowerCase())))
 entries.sort((a,b)=>Number(pending.has(b.key))-Number(pending.has(a.key))||b.date.localeCompare(a.date))
 if(!entries.length)return '<p class="flowEmpty" role="status">沒有符合條件的請假紀錄。</p>'
 const selectable=entries.some(r=>pending.has(r.key))
 return table([...(selectable?[pickHead]:[]),'學員','日期','課程','原因','狀態','操作'],entries.map(({id,key,name,date,title,why,state})=>{
  const active=pending.has(key),label=name+' '+date+' '+title
  const action=active?'<button class="leaveReview" aria-label="確認收到 '+esc(label)+'" data-entry="'+esc(key)+'" onclick="reviewLeave(this)">確認收到</button>':btn('查看','leaveDetail('+id+')')
  const badge='<span class="statusPill'+(state==='已撤回'?' done':state==='待確認'?' pinned':'')+'">'+state+'</span>'
  const row=[esc(name),esc(date),esc(title),esc(why.length>24?why.slice(0,24)+'…':why),badge,action]
  return selectable?[active?pickCell(label,id):'',...row]:row
 }),entries.map(r=>'leaveDetail('+r.id+')'))
}
function leaveDetail(id){
 if(!auth)return
 const [key,[user,i,why]]=leaveRecords()[id]
 const [date,title]=db.courses[i]
 pop('請假詳情','<p>'+esc(memberName(user))+' · '+leaveStatusText(key)+'</p><p>'+esc(date+' '+title)+'</p><h3>請假原因</h3><p>'+esc(why)+'</p>')
}
function filterLeaves(tab=adminFilters.leave.tab||0){
 adminFilters.leave={tab,query:$('leaveQuery').value,month:$('leaveMonth').value}
 $('leaveQueue').querySelectorAll('.groupTabs button').forEach((button,i)=>{
  button.classList.toggle('selected',i===tab)
  button.setAttribute('aria-pressed',String(i===tab))
 })
 $('leaveTable').innerHTML=leaveTable()
 mountAdminSheet()
 bulkChange()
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

function clearMemberSearch(){
 $('memberQuery').value=''
 findStudents('')
 $('memberQuery').focus()
}
function findStudents(q){
 adminFilters.member=q
 if(window.studio?.gridActions?.search)return window.studio.gridActions.search(q)
 let matches=0
 const query=q.trim().toLowerCase()
 for(const tr of app.querySelectorAll('.sheet tbody tr')){
  if(!tr.querySelector('.pick'))continue
  tr.dataset.search??=Array.from(tr.cells).slice(1,4).map(cell=>cell.textContent).join(' ').toLowerCase()
  tr.hidden=!tr.dataset.search.includes(query)
  if(!tr.hidden)matches++
 }
 $('memberEmpty').hidden=matches>0||!q.trim()||!app.querySelector('.pickAllMembers')
 memberCount()
}
