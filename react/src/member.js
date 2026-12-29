function homework(){
 const jobs=[]
 const add=(id,title,label,action,due='')=>jobs.push({id,title,label,action,due})
 // Keep a shared questionnaire visible once the member joins any linked event.
 const awaitingSignup=new Set(shows.map(event=>event[11]).filter(Number.isInteger))
 if(!auth)for(const event of visibleShows()){
  if(enrolledShow(event)){
   awaitingSignup.delete(event[11])
   continue
  }
  if(showPhase(event)!==1)continue
  const i=shows.indexOf(event)
  jobs.push({id:'event:'+i,title:event[1],label:'參加活動',due:event[0],start:event[6],
   details:()=>openEventDetails(event),
   action:()=>{if(shows[i]===event)signup(i,true)}})
 }
 for(const i of ids()){
  const c=db.courses[i],x=meta(i)
  if(!allowed(c[3])||!questions(i).length||formClosed(i)||answerOf(i))continue
  if(!x.standalone&&(!canCourse(i)||(lessonEnd(i)<=clubNow()&&!x.until)))continue
  if(x.standalone&&awaitingSignup.has(i))continue
  add('form:'+i,c[1],'填寫表單',()=>survey(i),x.until||'')
 }
 for(const [i,p] of db.polls.entries()){
  if(canPoll(i)&&!ended(i)&&!voted(i))add('poll:'+i,p[0],'填寫表單',()=>openPoll(i),deadlineFor(i))
 }
 const when=job=>(job.due||'9999')+'T'+(job.start||'23:59')
 return jobs.sort((a,b)=>when(a).localeCompare(when(b)))
}
// Use the same pending items and deadlines as the home page, including legacy ballots.
function pendingSignupForms(i){
 const event=shows[i]
 if(auth||db.signedOut||!event||!enrolledShow(event)||!visibleShows().includes(event))return []
 const related=peers([...intrinsicRelations(),...(db.relations||[])],'event:'+i)
 return homework().filter(job=>related.has(job.id)&&
  (job.id.startsWith('poll:')||job.id.startsWith('form:')&&formAccessible(Number(job.id.slice(5)))))
}
function signupForms(i,undo){
 const event=shows[i],pending=pendingSignupForms(i)
 if(!pending.length)return false
 // Give the native dialog a surviving return target, preferring the newly unlocked questionnaire.
 if(page===0&&!modal.open){
  const target=id=>app.querySelector?.('[data-task="'+id+'"]')
  const job=pending.find(item=>item.id==='form:'+event[11])||pending[0]
  ;(target(job.id)||$('taskSummary'))?.focus?.()
 }
 const links=pending.map(({id,title,due})=>
  '<button type="button" class="relationLink" data-source="signup:'+i+'" data-target="'+id+'">'+
  '<span><strong>'+esc(title)+'</strong><small>'+(due?esc(due.replaceAll('-','/'))+' 截止':'未設截止日')+'</small></span>'+
  '<b>填寫表單</b></button>').join('')
 const mark='<span class="signupMark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none">'+
  '<path d="M5 12.5 10 17.5 19 7" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="24"/></svg></span>'
 pop(mark+(undo?'報名成功':'回答已送出'),'<section class="dayContent signupForms"><h3>'+esc(event[1])+'</h3>'+
  '<p>還有 <strong class="signupCount">'+pending.length+' 份表單</strong> 待填寫。可稍後從首頁「待辦事項」繼續。</p>'+
  '<div class="relationList">'+links+'</div><div class="dialogActions">'+
  (undo?'<button type="button" class="undoSignup">復原報名</button>':'')+
  '<button type="button" onclick="studioMotion.dismiss()">稍後填寫</button></div></section>',null,{detail:'event'})
 const reset=modal.querySelector?.('.undoSignup')
 if(reset)reset.onclick=undo
 modal.querySelector?.('.signupForms .relationLink')?.focus({preventScroll:true})
 return true
}
function allNotices(){pop('全部公告',rows(db.news.length))}
function rows(n){return db.news.slice(0,n).map(([d,k,t],i)=>'<button class="row" onclick="notice('+i+')"><time>'+d+'</time><span class="tag">'+esc(k)+'</span><strong>'+esc(t)+'</strong></button>').join('')}
function news(){return heading('公告欄')+rows(db.news.length)}
function noticeTarget(link){
 if(link==='class')return {label:'我的班級',title:'',open:i=>ownClass(()=>{noticeView(i);modal.querySelector('.noticeLink')?.focus()},'返回公告')}
 const match=/^(course|event|poll|form):(\d+)$/.exec(link)
 if(!match)return null
 const [,kind,id]=match,j=Number(id)
 if(kind==='course'&&canCourse(j)&&!meta(j).cancel){
  const [date,title]=db.courses[j]
  return {label:'課程',title,date,open:()=>course(j)}
 }
 if(kind==='event'&&visibleShows().includes(shows[j])){
  const s=shows[j]
  return {label:'活動',title:s[1],date:s[0],open:()=>openEventDetails(s)}
 }
 if(kind==='form'&&formAccessible(j))return {label:'表單',title:db.courses[j][1],date:meta(j).until,open:()=>openRelation(link)}
 if(kind==='poll'&&db.polls[j]&&canPoll(j))return {label:'投票',title:db.polls[j][0],open:()=>openPoll(j)}
 return null
}
function openNoticeTarget(i){
 const target=noticeTarget(db.news[i]?.[5])
 if(target&&db.news[i][5]!=='class'&&!auth)followDetail('notice:'+i,db.news[i][5],modal.querySelector('.noticeLink'),()=>target.open(i))
 else if(target)target.open(i)
 else notice(i)
}
function noticeReadKey(i){
 const [date,category,title,body]=db.news[i]
 return JSON.stringify([db.user,date,category,title,body])
}
function notice(i){
 if(!auth){
  const key=noticeReadKey(i)
  const reads=db.noticeReads??=[]
  if(!reads.includes(key)){
   reads.push(key)
   if(!save())reads.pop()
   else if(page===0)render()
  }
 }
 noticeView(i)
}
// Rendering only: admin previews call this directly so no member is marked as having read the notice.
function noticeView(i){
 const [date,category,title,body,pinned,link]=db.news[i]
 const target=noticeTarget(link)
 const action=target?btn('<span><strong>查看'+target.label+'</strong>'+esc(target.title)+'</span>'+profileIcon('next'),'openNoticeTarget('+i+')','noticeLink'):''
 const tags='<div class="noticeMeta">'+(pinned?'置頂 · ':'')+esc(category)+' · '+esc(date)+'</div>'
 pop(cardTitle(title),'<section class="noticeDetail dayContent"><p>'+esc(body)+'</p>'+action+'</section>',tags,{detail:'notice'})
}
