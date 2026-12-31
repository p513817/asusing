function cardTitle(text){
 return '<span class="cardTitle">'+esc(text)+'</span>'
}
function courseDetailTitle(i){
 const title=db.courses[i][1],{tentative,cancel}=meta(i)
 if(!tentative||cancel)return title
 return title.replace(/\s*（暫定）\s*$/,'')||title
}
function swapType(i){
 if(!auth)return
 const prior=db.courses[i][2]
 db.courses[i][2]=courseType(i)==='大班課'?'小班課':'大班課'
 if(!save()){
  db.courses[i][2]=prior
  return pop('儲存失敗','課程類型未變更。'+btn('返回課程','course('+i+')','btn'))
 }
 render();course(i)
}
function metaLabel(icon,label){
 return '<dt title="'+esc(label)+'"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#meta-'+icon+'"/></svg><span>'+esc(label)+'</span></dt>'
}
function scheduleDate(date,short=false){
 const weekday='日一二三四五六'[new Date(date).getUTCDay()]
 const day=short?date.slice(5):date
 return '<time datetime="'+esc(date)+'">'+esc(day.replaceAll('-','/'))+'（'+weekday+'）</time>'
}
function detailMetaRows(date,from,to,place,label,text){
 return metaLabel('clock','時間')+'<dd>'+scheduleDate(date)+' <span>'+esc(from)+' – '+esc(to)+'</span></dd>'+
  metaLabel('pin','地點')+'<dd>'+esc(place)+'</dd>'+
  (text?metaLabel(label==='講師'?'teacher':'note',label)+'<dd>'+esc(text)+'</dd>':'')
}
function courseMetaRows(i){
 return detailMetaRows(db.courses[i][0],lessonFrom(i),lessonTo(i),defaultRoom(i)||'地點待定','講師',teacherNames(meta(i).teacherIds))
}
function courseMeta(i){
 const actions=teacherButton(meta(i).teacherIds)+rosterButton(i)
 return '<dl class="detailMeta">'+courseMetaRows(i)+'</dl>'+
  (actions?'<div class="coursePeople">'+actions+'</div>':'')
}
function course(i,{leaveSubmitted=false}={}){
 if(!canCourse(i))return
 pop(cardTitle(courseDetailTitle(i)),courseDetails(i,leaveSubmitted,true),courseTags(i),{detail:'course'})
 if(leaveSubmitted)$('leaveConfirmation')?.focus()
}
function courseDetails(i,leaveSubmitted=false,standalone=false){
 const [d,t]=db.courses[i],deadline=new Date(Date.parse(d)-86400000).toISOString().slice(0,10)
 const key=db.user+':'+i,absent=!auth&&db.leave[key]
 const substitute=substituteDetails(absent)
 const status=absent?'<p class="leaveStatus'+(leaveSubmitted?' flowSuccess':'')+'" role="status"'+
  (leaveSubmitted?' id="leaveConfirmation" tabindex="-1"':'')+'>請假已送出 · '+(db.review[key]?'管理員已確認':'等待管理員確認')+
  (substitute?'<br>'+substitute:'')+'</p>':''
 const action=auth?'':absent?'<button onclick="cancelLeave('+i+')">撤回請假</button>':
  leaveClosed(d)?'<span class="tag">請假已截止</span>':'<button onclick="leaveForm('+i+')">申請請假</button>'
 const plan=outline(i),{practice,sections=[]}=meta(i)
 const block=(title,text)=>text?'<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p>':''
 const materials=sections.map(([title,text])=>
  '<details class="lessonOutline"><summary>'+esc(title)+'</summary><p>'+esc(text)+'</p></details>').join('')
 const content=block('上課大綱',plan)+block('回家作業',practice)+(materials?'<h3>補充教材</h3>'+materials:'')
 const resources=resourceList(i)
 const sheet=[t,plan,...sections.flat(),practice].filter(Boolean).join('\n\n')
 const download=content?'<a download="練習單.txt" href="data:text/plain;charset=utf-8,'+encodeURIComponent(sheet)+'">下載練習單</a>':''
 return '<section class="courseDetails'+(standalone?' dayContent':'')+'">'+
  (auth&&['小班課','大班課'].includes(courseType(i))?'<button onclick="swapType('+i+')">改為'+(courseType(i)==='大班課'?'小班課':'大班課')+'</button>':'')+
  courseMeta(i)+
  (content?'<div class="lessonPlan">'+content+'</div>':'')+
  (resources||download?'<div class="lessonLinks">'+(resources||'<h3>課程資源</h3>')+download+'</div>':'')+
  relationSection('course',i)+surveyBtn(i)+'<div class="lessonLeave detailActions"><div><p>請假截止　'+deadline+' 12:00</p>'+status+'</div>'+action+'</div></section>'
}
function leaveSummary(i){
 const [date,title]=db.courses[i]
 return '<h3>'+esc(title)+'</h3><p>'+esc(date)+'　'+lessonFrom(i)+' – '+lessonTo(i)+' · '+esc(memberName(db.user))+'</p>'
}
// Keep drafts local to this tab and scoped to the applicant and lesson.
const leaveDrafts=new Map()
function leaveForm(i){
 if(auth||!canCourse(i))return
 const user=db.user,k=user+':'+i
 if(leaveClosed(db.courses[i][0])||db.leave[k])return course(i)
 const draft=leaveDrafts.get(k)
 const options=substituteOptions(i)
 let substitute=draft?.substitute||{user:'',name:'',contact:''}
 pop('申請請假',leaveSummary(i)+
  '<form id="lf"><label>請假原因<textarea required maxlength="500" name="why" placeholder="例如出差"></textarea></label>'+
  '<div id="leavePicker"></div><p class="leaveHint">試用請勿輸入真實個資。</p><p id="leaveError" role="alert"></p>'+
  '<div class="leaveActions dialogActions"><button type="button" onclick="course('+i+')">返回課程</button><button class="btn">確認送出</button></div></form>')
 const reason=$('lf').elements?.namedItem('why')
 reason.value=draft?.why||''
 function updateDraft(){
  if(reason.value||substitute.user||substitute.name.trim())leaveDrafts.set(k,{why:reason.value,substitute})
  else leaveDrafts.delete(k)
 }
 reason.oninput=updateDraft
 if($('leavePicker')?.nodeType){
  disposeDialogPanel=window.studio.mountLeavePicker($('leavePicker'),{options,initial:substitute,match:matchSubstitute,change:value=>{
   substitute=value
   $('leaveError').textContent=''
   updateDraft()
  }})
 }
 reason.focus()
 $('lf').onsubmit=e=>{
  e.preventDefault()
  if(auth||db.user!==user||!canCourse(i)||db.leave[k])return
  const fail=msg=>{$('leaveError').textContent=msg}
  if(leaveClosed(db.courses[i][0]))return fail('已超過請假截止時間，請聯絡管理員。')
  const data=new FormData(e.target),why=String(data.get('why')??'').trim()
  if(!why)return fail('請填寫請假原因。')
  const name=substitute.name.trim(),match=matchSubstitute(substituteOptions(i),substitute)
  if(substitute.user&&!match){
   return fail('這位學員已無法代上，請重新選擇或清除代上學員。')
  }
  if(name&&!match){
   const key=normalizedName(name)
   if(key===normalizedName(memberName(user)))return fail('代上學員不能是自己。')
   if(Object.values(db.leave).some(([u,lesson])=>lesson===i&&normalizedName(memberName(u))===key)){
    return fail('這位學員已請假，請更換代上學員。')
   }
  }
  const previous=db.review[k]
  delete db.review[k]
  db.leave[k]=[user,i,why]
  if(match||name){
   const person=match?{substitute:match.value}:{name}
   const contact=substitute.contact.trim()
   if(!match?.inCourse&&contact)person.contact=contact
   db.leave[k].push(person)
  }
  if(!save()){
   delete db.leave[k]
   if(previous!==undefined)db.review[k]=previous
   return fail('瀏覽器無法儲存，已保留填寫內容，請再試一次。')
  }
  leaveDrafts.delete(k)
  render()
  course(i,{leaveSubmitted:true})
 }
}
function cancelLeave(i){
 if(auth||!canCourse(i))return
 const k=db.user+':'+i,entry=db.leave[k]
 if(!entry)return course(i)
 const warning=leaveClosed(db.courses[i][0])?'已過請假截止時間，撤回後無法再次申請。':'撤回後會保留紀錄。'
 pop('撤回請假？',leaveSummary(i)+'<p>'+warning+'</p><p id="withdrawError" role="alert"></p>'+
  '<div class="leaveActions dialogActions"><button class="btn" onclick="course('+i+')">保留請假</button><button id="withdrawLeave">確認撤回</button></div>')
 $('withdrawLeave').previousElementSibling?.focus()
 $('withdrawLeave').onclick=()=>{
  if(auth||!canCourse(i)||k!==db.user+':'+i||db.leave[k]!==entry)return
  const review=db.review[k]
  ;(db.leaveLog??=[]).push(entry.slice(0,substituteName(entry)?4:3))
  delete db.leave[k]
  delete db.review[k]
  if(!save()){
   db.leaveLog.pop()
   db.leave[k]=entry
   if(review!==undefined)db.review[k]=review
   $('withdrawError').textContent='撤回失敗，原請假紀錄仍保留，請再試一次。'
   return
  }
  render()
  course(i)
 }
}

