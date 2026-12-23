const adminNames={0:'總覽',1:'行事曆',2:'群組管理',3:'活動管理',4:'投票結果',5:'公告管理',7:'課程管理',8:'學員管理',9:'表單管理',10:'請假管理',11:'設定'}
const adminPages={2:groups,3:eventAdmin,5:bulletins,6:dashboard,7:lessonAdmin,8:students,9:formsPage,10:leaveAdmin,11:settings}
const extraIcons={8:'M3 5H21V19H3ZM7 10H11M7 14H17',9:'M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13',10:'M4 5H20V21H4ZM8 3V7M16 3V7M8 14L11 17L16 11',11:'M4 6H20M4 12H20M4 18H20M9 4V8M16 10V14M8 16V20'}
function btn(label,click,cls=''){return '<button class="'+cls+'" onclick="'+click+'">'+label+'</button>'}
function adminHeading(title,tools=''){return '<div class="barTop"><div>'+heading('ASUSING　/　'+esc(db.term),title)+'</div><div class="tools">'+tools+'</div></div>'}
function table(head,rows){
 return '<div class="sheet"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+ (rows.map(cols=>'<tr>'+cols.map((v,j)=>'<td data-label="'+head[j]+'">'+v+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="'+head.length+'">目前沒有資料</td></tr>')+'</tbody></table></div>'
}
function field(label,name,value='',type='text',extra=''){
 return '<label>'+label+'<input type="'+type+'" name="'+name+'" value="'+esc(value)+'" '+extra+'></label>'
}
function picker(g){return '<label>適用群組<select name="scope">'+scopeOpts(g)+'</select></label>'}
function ask(title,body,fn,label='確認'){
 if(!auth)return
 panel(title,'<p>'+esc(body)+'</p>',()=>{if(auth){fn();commit()}},label)
}
function csv(name,rows){
 if(!auth)return
 const cell=x=>{let t=String(x??'');if(/^\s*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function ids(){return db.courses.map((_,i)=>i).filter(i=>!meta(i).removed).sort((a,b)=>db.courses[a][0].localeCompare(db.courses[b][0]))}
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
 const coming=ids().filter(i=>canCourse(i)&&endTime(db.courses[i][0])>Date.now())
 const forms=ids().filter(i=>questions(i).length&&!formClosed(i)&&!meta(i).cancel)
 const todo=forms.reduce((n,i)=>n+missing(i).length,0)
 const metrics=[['在籍學員',db.groups.flat().filter(u=>!db.off.includes(u)).length,8,'共 '+db.groups.length+' 組'],['近期課程',coming.length,7,coming.length?esc(db.courses[coming[0]][0]+' · '+db.courses[coming[0]][1]):'目前沒有課程'],['待確認請假',pendingLeaves().length,10,'查看紀錄'],['未填人次',todo,9,'共 '+forms.length+' 份進行中']]
 return adminHeading('管理總覽',btn('學員視角','previewMember()')+btn('發布公告','edit()')+btn('＋ 新增課程','build()','btn'))+
 '<div class="metrics">'+metrics.map(([t,n,p,h])=>btn(t+'<strong>'+n+'</strong><small>'+h+'</small>','go('+p+')')).join('')+'</div>'+
 '<div class="barTop"><h3>近期課程</h3>'+btn('全部課程','go(7)')+'</div>'+courseTable(coming.slice(0,5),true)+
 '<div class="pair"><section class="card"><h3>表單追蹤</h3>'+forms.slice(0,4).map(formProgress).join('')+'</section><section class="card"><h3>最近公告</h3>'+rows(3)+'</section></div>'
}
function courseTable(list,short=false){
 if(!list.length)return '<p class="flowEmpty">沒有符合條件的課程。'+(short?'':btn('清除篩選','clearLessonSearch()'))+'</p>'
 return table(['日期','課程','班別','請假','回覆','操作'],list.map(i=>{
 const [d,t]=db.courses[i],n=Object.values(db.leave).filter(r=>r[1]===i).length
 return [d,btn(esc(t),'course('+i+')')+(meta(i).cancel?' 已取消':''),courseTags(i),n,questions(i).length?btn(submissions(i).length+'/'+enrolled(i).length,'survey('+i+')'):'—',short?btn('編輯','build('+i+')'):btn('編輯','build('+i+')')+btn('改期','moveLesson('+i+')')+btn('複製','build('+i+',true)')+btn('更多','moreCourse('+i+')')]
 }))
}
function lessonAdmin(){
 return adminHeading('課程管理',btn('批次排課','build(-1,false,false,true)')+btn('＋ 新增課程','build()','btn'))+'<div class="filters"><input id="query" aria-label="搜尋課程" placeholder="搜尋課程名稱" oninput="filterCourses()"><select id="groupFilter" aria-label="篩選群組" onchange="filterCourses()"><option value="">所有群組</option>'+scopeOpts('')+'</select><select id="statusFilter" aria-label="篩選狀態" onchange="filterCourses()"><option value="">所有狀態</option><option>未結束</option><option>已結束</option><option>已取消</option></select><select id="kindFilter" aria-label="課程類型" onchange="filterCourses()"><option value="">所有類型</option><option>大班課</option><option>小班課</option></select></div><div id="courseTable">'+courseTable(ids().filter(canCourse))+'</div>'
}
function filterCourses(){
 adminFilters.courses=courseFilterIds.map(id=>$(id).value)
 const q=$('query').value.trim().toLowerCase(),g=$('groupFilter').value,state=$('statusFilter').value,k=$('kindFilter').value
 $('courseTable').innerHTML=courseTable(ids().filter(i=>{const [d,t,,scope]=db.courses[i];return !meta(i).standalone&&t.toLowerCase().includes(q)&&(!g||g===(scope||'all'))&&(!k||courseType(i)===k)&&(!state||state===(meta(i).cancel?'已取消':endTime(d)>Date.now()?'未結束':'已結束'))}))
}
function moreCourse(i){
 if(!auth)return
 pop(esc(db.courses[i][1]),'<div class="tools">'+btn(meta(i).cancel?'恢復課程':'取消課程','courseState('+i+',false)')+btn('刪除課程','courseState('+i+',true)')+'</div>')
}
function courseState(i,del){ask(del?'刪除課程':'變更開課狀態',db.courses[i][1]+'。歷史資料會保留。',()=>{if(del)meta(i).removed=true;else meta(i).cancel=!meta(i).cancel})}

function clearLessonSearch(){
 for(const id of ['query','groupFilter','statusFilter','kindFilter'])$(id).value=''
 filterCourses()
}
function moveLesson(i){
 if(!auth||!canCourse(i))return
 const [date,title]=db.courses[i]
 panel('快速改期','<h3>'+esc(title)+'</h3><p>原日期 '+date+' · 19:00 – 21:00</p>'+
 field('新日期','day',date,'date','required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"')+
 '<p>請假與回覆會保留，表單開放及截止日期維持原設定。</p>',data=>{
  if(!auth||!canCourse(i)||db.courses[i][0]!==date)return fail('課程已變更，請重新開啟。')
  const next=data.get('day')
  if(!validLessonDay(next)||next===date)return fail('請選擇行事曆範圍內的其他日期。')
  db.courses[i][0]=next
  if(!save()){db.courses[i][0]=date;return fail('無法儲存，仍保留原日期。')}
  day=next;m=monthIndex(next)
  modal.close();render();flowNotice('課程已改至 '+next)
 },'確認改期')
}
function settings(){
 return adminHeading('系統設定')+'<section class="card"><h3>'+esc(db.term)+'</h3>'+btn('修改學期名稱','termEdit()')+btn('以學員視角查看','previewMember()')+btn('切換帳號','account()')+btn('重設示範','resetDemo()')+'<p>本機示範資料只存於此瀏覽器。請勿填寫真實個資。</p></section>'
}
function termEdit(){if(auth)panel('學期名稱',field('名稱','term',db.term,'text','required maxlength="30"'),f=>{db.term=f.get('term').trim()||db.term;commit()})}
function students(){
 const users=db.groups.flat()
 return adminHeading('學員管理',btn('匯出 CSV','exportMembers()')+btn('＋ 批次新增','bulkAdd()','btn'))+
 '<div class="tools memberSearch"><input id="memberQuery" type="search" placeholder="搜尋姓名、帳號或班別" aria-label="搜尋學員" oninput="findStudents(this.value)">'+btn('全選結果','selectMembers()','selectVisible')+'</div>'+
 '<p id="memberEmpty" class="flowEmpty" hidden>沒有符合的學員。'+btn('清除搜尋','clearMemberSearch()')+'</p>'+
 table(['選取','學員','帳號','分組','狀態','角色'],users.map((u,i)=>{const j=db.groups.findIndex(g=>g.includes(u));return ['<label class="pickTarget"><input type="checkbox" class="pick" aria-label="選取 '+esc(u)+'" value="'+esc(u)+'" onchange="memberCount()"></label>',esc(memberName(u)),esc(u),badge(db.codes[j]),db.off.includes(u)?'停用':'啟用',db.groups[j][0]===u?'班長':btn('設為班長','leader('+i+')')]}))+
 '<section id="memberActions" hidden aria-label="已選學員操作"><div class="selectionHead"><strong id="selection" role="status"></strong>'+
 btn('取消選取','clearMembers()')+'</div><div class="selectionTools">'+
 btn('編輯','batchEdit()','btn')+'<button id="enableMembers" onclick="toggleStudents(true)">啟用</button>'+
 '<button id="disableMembers" onclick="toggleStudents(false)">停用</button>'+
 btn('移除','removeStudents()','removeSelected')+'</div></section>'
}
function selected(){return [...document.querySelectorAll('.pick:checked')].map(x=>x.value)}
function memberCount(){
 const bar=$('memberActions')
 if(!bar)return
 const picks=[...app.querySelectorAll('.pick')]
 const marked=picks.filter(x=>x.checked),visible=picks.filter(x=>!x.closest('tr').hidden)
 const hidden=marked.filter(x=>x.closest('tr').hidden).length
 const disabled=marked.filter(x=>db.off.includes(x.value)).length
 const all=app.querySelector('.selectVisible')
 all.disabled=!visible.length
 all.textContent=visible.length&&visible.every(x=>x.checked)?'取消全選結果':'全選結果'
 $('selection').textContent='已選 '+marked.length+' 人'+(hidden?'（含未顯示 '+hidden+' 人）':'')
 $('enableMembers').disabled=!disabled
 $('disableMembers').disabled=disabled===marked.length
 const opening=bar.hidden&&marked.length>0
 bar.hidden=!marked.length
 if(opening)flowAnimate(bar)
}
function clearMembers(){
 for(const el of app.querySelectorAll('.pick'))el.checked=false
 memberCount()
 $('memberQuery').focus({preventScroll:true})
}
function selectMembers(){
 const all=[...app.querySelectorAll('tr:not([hidden]) .pick')],check=all.some(x=>!x.checked)
 all.forEach(x=>x.checked=check)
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
 ask(action+' '+targets.length+' 位學員',targets.map(u=>memberName(u)+' ('+u+')').join('、'),()=>{
  db.off=enable?db.off.filter(u=>!targets.includes(u)):[...new Set(db.off.concat(targets))]
 },action)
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
 if(!auth)return ''
 const pending=new Set(pendingLeaves())
 const entries=Object.entries(db.leave).sort(([,a],[,b])=>
  (db.courses[a[1]]?.[0]||'').localeCompare(db.courses[b[1]]?.[0]||''))
 const rows=items=>table(['學員','課程','原因','代課聯絡','確認'],items.map(([k,[u,i,r,c]])=>{
  const lesson=db.courses[i]
  const action=pending.has(k)
   ?'<button class="btn leaveReview" data-entry="'+esc(k)+'" aria-label="確認收到 '+esc(memberName(u))+' '+esc(lesson[0]+' '+lesson[1])+' 的請假" onclick="reviewLeave(this)">確認收到</button>'
   :db.review[k]?'已確認':'課程已移除'
  return [esc(memberName(u)),lesson?esc(lesson[0]+' '+lesson[1]):'課程已移除',esc(r),esc(c),action]
 }))
 const archive=entries.filter(([k])=>!pending.has(k))
 return adminHeading('請假管理')+'<h3 id="leaveQueue" tabindex="-1">待確認 · '+pending.size+'</h3>'+
  '<div id="reviewStatus" role="status"></div>'+
  (pending.size?rows(entries.filter(([k])=>pending.has(k))):'<p>目前沒有待確認的請假。</p>')+
  (archive.length?'<details class="leaveArchive"><summary>其他紀錄 · '+archive.length+'</summary>'+rows(archive.reverse())+'</details>':'')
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
 $('reviewStatus').textContent='已確認 '+memberName(user)+' '+db.courses[i][0]+' 的請假。'
 ;(app.querySelector('.leaveReview')||$('leaveQueue')).focus()
}

function clearMemberSearch(){
 $('memberQuery').value=''
 findStudents('')
 $('memberQuery').focus()
}
function findStudents(q){
 adminFilters.member=q
 let matches=0
 for(const tr of app.querySelectorAll('.sheet tbody tr')){
  const fields=Array.from(tr.cells).slice(1,4).map(cell=>cell.textContent)
  tr.hidden=!fields.join(' ').toLowerCase().includes(q.trim().toLowerCase())
  if(!tr.hidden)matches++
 }
 $('memberEmpty').hidden=matches>0||!q.trim()
 memberCount()
}
