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
 const [d,t]=db.courses[i]
 const key=db.user+':'+i,absent=!auth&&db.leave[key]
 const slot=leaveSlot(db.user,i),invite=absent?.[4]
 const deadline=leaveDeadline(absent||[db.user,i])
 const message=absent?(invite?esc(exchangeSummary(absent))+' · '+(leaveEffective(absent)?'已生效':leaveStatusText(absent)+'，原課不變'):'請假已送出')+
  (leaveEffective(absent)?' · '+(db.review[key]?'管理員已確認':'等待管理員確認'):''):slot
 const status=message?'<p class="leaveStatus'+(leaveSubmitted?' flowSuccess':'')+'" role="status"'+
  (leaveSubmitted?' id="leaveConfirmation" tabindex="-1"':'')+'>'+message+'</p>':''
 const retry=invite&&['rejected','expired'].includes(leaveState(absent))&&!leaveClosed(d)
 const action=auth||(!absent&&slot)?'':absent?
  (retry?'<button onclick="leaveForm('+i+')">重新安排</button>':'')+
  (invite&&leaveClosed(leaveDates(absent)[0])?'':'<button onclick="cancelLeave('+i+')">撤回請假</button>'):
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
  relationSection('course',i)+surveyBtn(i)+'<div class="lessonLeave detailActions"><div><p>'+(invite?'調課':'請假')+'截止　'+deadline+' 12:00</p>'+status+'</div>'+action+'</div></section>'
}
function leaveSummary(i){
 const [date,title]=db.courses[i]
 return '<h3>'+esc(title)+'</h3><p>'+esc(date)+'　'+lessonFrom(i)+' – '+lessonTo(i)+' · '+esc(db.user)+'</p>'
}
function leaveForm(i){
 if(auth||!canCourse(i))return
 const user=db.user,k=user+':'+i,prior=db.leave[k]
 if(leaveClosed(db.courses[i][0])||(prior?!['rejected','expired'].includes(leaveState(prior)):leaveSlot(user,i)))return course(i)
 pop('請假與調課',leaveSummary(i)+
  '<form id="lf"><label>申請方式<select name="kind" onchange="inviteFields('+i+')"><option value="plain">單純請假</option><option value="cover">同學代課</option><option value="swap">交換課程</option></select></label>'+
  '<div id="inviteFields"></div><label>請假原因<textarea required maxlength="500" name="why" placeholder="例如出差">'+esc(prior?.[2]||'')+'</textarea></label>'+
  '<p>邀請不顯示原因，試用請勿輸入真實個資。</p><p id="leaveError" role="alert"></p>'+
  '<div class="leaveActions dialogActions"><button type="button" onclick="course('+i+')">返回課程</button><button class="btn">確認送出</button></div></form>')
 $('lf').elements?.namedItem('why')?.focus()
 $('lf').onsubmit=e=>{
  e.preventDefault()
  if(auth||db.user!==user||!canCourse(i)||db.leave[k]!==prior||(!prior&&leaveSlot(user,i)))return
  const fail=msg=>{$('leaveError').textContent=msg}
  if(leaveClosed(db.courses[i][0]))return fail('已超過請假截止時間，請聯絡管理員。')
  const data=new FormData(e.target),why=String(data.get('why')??'').trim()
  if(!why)return fail('請填寫請假原因。')
  const kind=data.get('kind')||'plain',peer=data.get('peer'),other=kind==='swap'?Number(data.get('other')??NaN):null
  const entry=[user,i,why,'']
  if(kind!=='plain'){
   if(!canArrange(user,i,kind,peer,other))return fail('同學或課程無法配合，請重新選擇。')
   entry.push({kind,peer,other,state:'waiting'})
  }
  if(prior)(db.leaveLog??=[]).push(prior)
  const previous=db.review[k]
  delete db.review[k]
  db.leave[k]=entry
  if(!save()){
   if(prior)db.leave[k]=db.leaveLog.pop()
   else delete db.leave[k]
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
 if(!entry||entry[4]&&leaveClosed(leaveDates(entry)[0]))return course(i)
 const warning=leaveClosed(db.courses[i][0])?'已過請假截止時間，撤回後無法再次申請。':'撤回後恢復原課表，保留撤回紀錄。'
 pop('撤回請假？',leaveSummary(i)+'<p>'+warning+'</p><p id="withdrawError" role="alert"></p>'+
  '<div class="leaveActions dialogActions"><button class="btn" onclick="course('+i+')">保留請假</button><button id="withdrawLeave">確認撤回</button></div>')
 $('withdrawLeave').previousElementSibling?.focus()
 $('withdrawLeave').onclick=()=>{
  if(auth||!canCourse(i)||k!==db.user+':'+i||db.leave[k]!==entry)return
  if(entry[4]&&leaveClosed(leaveDates(entry)[0]))return $('withdrawError').textContent='已過調課期限。'
  const review=db.review[k]
  ;(db.leaveLog??=[]).push([...entry.slice(0,3),'',{kind:'plain',...entry[4],state:'withdrawn'}])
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

