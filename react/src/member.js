function homework(){
 const jobs=[]
 const add=(title,label,action,due='')=>jobs.push({title,label,action,due})
 for(const i of ids()){
  const c=db.courses[i],x=meta(i)
  if(!allowed(c[3])||!questions(i).length||formClosed(i)||answerOf(i))continue
  if(!x.standalone&&endTime(c[0])<=Date.now()&&!x.until)continue
  if(x.standalone&&!linkedVisible(i))continue
  add(c[1],x.standalone?'填寫問卷':'課程問題',()=>survey(i),x.until||'')
 }
 for(const [i,p] of db.polls.entries()){
  if(canPoll(i)&&!ended(i)&&!voted(i))add(p[0],'前往投票',()=>openPoll(i),deadlineFor(i))
 }
 for(const s of visibleShows()){
  const i=shows.indexOf(s)
  if(enrolledShow(s)&&showPhase(s)===1&&!hasSong(s))add(s[1],'填寫歌曲',()=>songs(i),s[0])
 }
 return jobs.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
}
function allNotices(){pop('全部公告',rows(db.news.length))}
function rows(n){return db.news.slice(0,n).map(([d,k,t],i)=>'<button class="row" onclick="notice('+i+')"><time>'+d+'</time><span class="tag">'+esc(k)+'</span><strong>'+esc(t)+'</strong></button>').join('')}
function news(){return heading('NEWS','公告欄')+rows(db.news.length)}
function notice(i){let [d,k,t,b]=db.news[i];pop('公告欄','<small>'+d+'　'+k+'</small><h3>'+esc(t)+'</h3><p>'+esc(b.replace('請至分組頁確認自己的組別。','請從個人資訊查看我的班級。'))+'</p>'+(k==='活動'&&canPoll(0)?poll(0):k==='課程'?courseCard(2):k==='社務'?'<button class="btn" onclick="ownClass()">查看分組</button>':''))}
function courseCard(i,showTitle=true){if(!canCourse(i))return '';let [d,t]=db.courses[i];return '<div class="card"><div class="flex"><span class="date">'+d.slice(5).replace('-',' / ')+'</span><span class="tag">'+(!auth&&db.leave[db.user+':'+i]?'已請假':'19:00 – 21:00')+'</span></div>'+courseTags(i)+(showTitle?'<h3>'+esc(t)+'</h3>':'')+'<p>'+esc(meta(i).teacher||demoConfig.teacher)+'　·　'+(room(i))+' 音樂教室</p><button class="btn" onclick="course('+i+')">查看課程規劃</button></div>'}

