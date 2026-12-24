function homework(){
 const jobs=[]
 const add=(title,label,action,due='')=>jobs.push({title,label,action,due})
 for(const [k,r] of Object.entries(db.leave)){
  if(r[4]?.peer===db.user&&leaveState(r)==='waiting')add(memberName(r[0])+' 邀請你'+leaveKind(r)+' · '+db.courses[r[1]][0]+' '+db.courses[r[1]][1],'回覆邀請',()=>replyLeave(k),leaveDeadline(r))
  if(r[0]===db.user&&['rejected','expired'].includes(leaveState(r))&&!leaveClosed(db.courses[r[1]][0]))add(db.courses[r[1]][1]+' · '+leaveStatusText(r),'重新安排',()=>course(r[1]))
 }
 for(const i of ids()){
  const c=db.courses[i],x=meta(i)
  if(!allowed(c[3])||!questions(i).length||formClosed(i)||answerOf(i))continue
  if(!x.standalone&&(!canCourse(i)||(lessonEnd(i)<=clubNow()&&!x.until)))continue
  if(x.standalone&&!linkedVisible(i))continue
  add(c[1],x.standalone?'填寫問卷':'課程問題',()=>survey(i),x.until||'')
 }
 for(const [i,p] of db.polls.entries()){
  if(canPoll(i)&&!ended(i)&&!voted(i))add(p[0],'前往投票',()=>openPoll(i),deadlineFor(i))
 }
 return jobs.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
}
function allNotices(){pop('全部公告',rows(db.news.length))}
function rows(n){return db.news.slice(0,n).map(([d,k,t],i)=>'<button class="row" onclick="notice('+i+')"><time>'+d+'</time><span class="tag">'+esc(k)+'</span><strong>'+esc(t)+'</strong></button>').join('')}
function news(){return heading('NEWS','公告欄')+rows(db.news.length)}
function noticeTarget(link){
 if(link==='class')return {label:'我的班級',title:'',open:i=>ownClass(()=>{noticeView(i);modal.querySelector('.noticeLink')?.focus()},'返回公告')}
 const match=/^(course|event|poll):(\d+)$/.exec(link)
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
