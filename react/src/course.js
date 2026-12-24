function cardTitle(text){
 return '<span class="cardTitle">'+esc(text)+'</span>'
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
 return '<dl class="detailMeta">'+courseMetaRows(i)+'</dl>'+teacherButton(meta(i).teacherIds)
}
function course(i,{leaveSubmitted=false}={}){
 if(!canCourse(i))return
 pop(cardTitle(db.courses[i][1]),courseDetails(i,leaveSubmitted,true),courseTags(i),{detail:'course'})
 if(leaveSubmitted)$('leaveConfirmation')?.focus()
}
function courseDetails(i,leaveSubmitted=false,standalone=false){
 const [d,t]=db.courses[i],deadline=new Date(Date.parse(d)-86400000).toISOString().slice(0,10)
 const key=db.user+':'+i,absent=!auth&&db.leave[key]
 const status=absent?'<p class="leaveStatus'+(leaveSubmitted?' flowSuccess':'')+'" role="status"'+
  (leaveSubmitted?' id="leaveConfirmation" tabindex="-1"':'')+'>請假已送出 · '+(db.review[key]?'管理員已確認':'等待管理員確認')+'</p>':''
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
 return '<h3>'+esc(title)+'</h3><p>'+esc(date)+'　'+lessonFrom(i)+' – '+lessonTo(i)+' · '+esc(db.user)+'</p>'
}
function leaveForm(i){
 if(auth||!canCourse(i))return
 if(leaveClosed(db.courses[i][0])||db.leave[db.user+':'+i])return course(i)
 const user=db.user
 pop('申請請假',leaveSummary(i)+
  '<form id="lf"><label>請假原因<textarea required maxlength="500" name="why" placeholder="例如出差"></textarea></label>'+
  '<label>代課同學聯絡方式<input required name="contact" placeholder="例如 Amy / LINE demo"></label>'+
  '<p>僅供試用，請勿輸入真實個資。</p><p id="leaveError" role="alert"></p>'+
  '<div class="leaveActions dialogActions"><button type="button" onclick="course('+i+')">返回課程</button><button class="btn">確認送出</button></div></form>')
 $('lf').elements?.namedItem('why')?.focus()
 $('lf').onsubmit=e=>{
  e.preventDefault()
  if(auth||db.user!==user||!canCourse(i))return
  const k=user+':'+i,form=e.target
  const fail=msg=>{$('leaveError').textContent=msg}
  if(db.leave[k])return course(i)
  if(leaveClosed(db.courses[i][0]))return fail('已超過請假截止時間，請聯絡管理員。')
  const data=new FormData(form),values=[]
  for(const [name,label] of [['why','請假原因'],['contact','代課同學聯絡方式']]){
   const value=String(data.get(name)??'').trim()
   if(!value){
    fail('請填寫'+label+'。')
    form.elements?.namedItem(name)?.focus()
    return
   }
   values.push(value)
  }
  const previous=db.review[k]
  delete db.review[k]
  db.leave[k]=[user,i,...values]
  if(!save()){
   delete db.leave[k]
   if(previous!==undefined)db.review[k]=previous
   return fail('瀏覽器無法儲存，已保留填寫內容，請再試一次。')
  }
  render()
  course(i,{leaveSubmitted:true})
 }
}
function cancelLeave(i){
 if(auth||!canCourse(i))return
 const k=db.user+':'+i,entry=db.leave[k]
 if(!entry)return course(i)
 const warning=leaveClosed(db.courses[i][0])?'已過請假截止時間，撤回後無法再次申請。':'撤回後，這筆請假紀錄將會移除。'
 pop('撤回請假？',leaveSummary(i)+'<p>'+warning+'</p><p id="withdrawError" role="alert"></p>'+
  '<div class="leaveActions dialogActions"><button class="btn" onclick="course('+i+')">保留請假</button><button id="withdrawLeave">確認撤回</button></div>')
 $('withdrawLeave').previousElementSibling?.focus()
 $('withdrawLeave').onclick=()=>{
  if(auth||!canCourse(i)||k!==db.user+':'+i||db.leave[k]!==entry)return
  const review=db.review[k]
  delete db.leave[k]
  delete db.review[k]
  if(!save()){
   db.leave[k]=entry
   if(review!==undefined)db.review[k]=review
   $('withdrawError').textContent='撤回失敗，原請假紀錄仍保留，請再試一次。'
   return
  }
  render()
  course(i)
 }
}

