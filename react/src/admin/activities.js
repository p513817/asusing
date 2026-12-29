function activityAdmin(){
 const list=shows.flatMap((s,i)=>s[10]?[]:[i])
 if(!list.length)return '<p class="flowEmpty" role="status">尚未建立活動。可從右下角「新增活動」安排第一場活動。</p>'
 return table([pickHead,'活動','日期','地點','對象','報名人數','狀態','操作'],list.map(i=>{
  const event=shows[i],[date,title,scope]=event
  const phase=showPhase(event),state=['進行中','開放報名','已結束'][phase]
  const when='<span class="courseWhen" data-value="'+esc(date+' '+event[6])+'">'+scheduleDate(date,date.startsWith(taipeiDay().slice(0,4)))+'<small>'+esc(event[6]+'–'+event[7])+'</small></span>'
  const status='<span class="statusPill '+(phase===2?'done':'live')+'">'+state+'</span>'
  return [pickCell(title,i),esc(title),when,esc(event[8]||'地點待定'),badge(scope||'all'),(db.rsvp[i]||[]).length+' 人',status,
   '<span class="activityRowActions">'+gridAction('編輯','eventEdit('+i+')')+gridAction('名單','participants('+i+')')+'</span>']
 }),list.map(i=>openCall('event',i)))+bulkBar('events',[['刪除所選','removeShows','removeSelected']])
}
function participants(i){
 if(!auth)return
 pop('報名名單','<p>'+((db.rsvp[i]||[]).map(u=>esc(memberName(u))).join('、')||'尚無報名')+'</p>'+btn('匯出報名名單','csvParticipants('+i+')'))
}
function csvParticipants(i){
 if(!auth||!shows[i]||shows[i][10])return
 const rows=(db.rsvp[i]||[]).map(user=>[user,memberName(user)])
 csv(shows[i][0]+' '+shows[i][1]+' 報名名單',[['帳號','姓名'],...rows])
}
function removeShow(i){removeShows([i])}
function removeShows(list){
 list=list.filter(i=>auth&&shows[i]&&!shows[i][10])
 if(!list.length)return
 const lines=[list.length===1?'刪除「'+shows[list[0]][1]+'」後，活動會從行事曆和活動列表移除。':'刪除 '+nameList(list,i=>shows[i][1])+' 後，活動會從行事曆和活動列表移除。']
 const items=relationItems()
 for(const i of list){
  const event=shows[i],key='event:'+i,label=list.length>1?'「'+event[1]+'」的':''
  if(Number.isInteger(event[3]))lines.push(label+'主要投票「'+db.polls[event[3]][0]+'」也將隱藏。')
  if(Number.isInteger(event[11])&&items.has('form:'+event[11])){
   const other=shows.some((row,j)=>!list.includes(j)&&!row[10]&&row[11]===event[11])
   lines.push(label+'獨立表單「'+db.courses[event[11]][1]+'」'+(other?'仍可由其他已連結活動進入。':'將不再對學員顯示，已收回覆保留。'))
  }
  const extra=[...peers(db.relations||[],key)].map(target=>items.get(target)).filter(Boolean)
  const names=extra.map(item=>relationKinds[item.kind]+'「'+item.title+'」')
  for(const notice of db.news)if(notice[5]===key)names.push('公告「'+notice[2]+'」')
  if(names.length)lines.push('僅解除'+(list.length>1?'「'+event[1]+'」':'與此活動')+'的關聯：'+names.join('、')+'。')
 }
 window.studio.confirmAction({title:list.length===1?'刪除活動':'刪除 '+list.length+' 場活動',body:lines.join('\n'),label:'刪除活動'},()=>runAdminEdit(()=>{
  if(!auth)return
  for(const i of list)shows[i][10]=true
  pruneDeletedLinks(db)
  commit(list.length===1?'活動已刪除':'已刪除 '+list.length+' 場活動')
 }))
}
function eventEdit(i=-1,date=shows[i]?.[0]||taipeiDay(),copy=false){
 if(!auth)return
 const s=shows[i]||[date,'','all',null,2,'CLUB LIVE','19:00','21:00']
 const eventIndex=i<0||copy?shows.length:i
 const info=editorSection('活動資訊',field('名稱','name',s[1],'text','required maxlength="40"')+'<div class="lessonPair">'+field('日期','d',date,'date','required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"')+picker(s[2])+'</div><div class="scheduleFields"></div><label>說明<textarea name="desc" rows="4">'+esc(s[9]||'')+'</textarea></label>')
 const related=editorSection('相關項目','<p>第一份表單會連結到活動，學員須同時符合活動與表單的群組。其餘項目為一般關聯，提供雙向入口。</p>'+relationBox('event:'+eventIndex,'extraRelation'))
 editorPage(copy?'複製活動':i<0?'新增活動':'編輯活動',info+related,f=>{
 const d=f.get('d'),a=f.get('a'),b=f.get('b'),name=f.get('name').trim()
 if(!name)return editorError('name','請填寫活動名稱。')
 if(!validLessonDay(d))return editorError('d','請選擇行事曆範圍內的活動日期。')
 if(!validTimes(a,b))return timeError(a,b)
 const picked=f.getAll('extraRelation')
 const ofKind=k=>picked.filter(x=>x.startsWith(k+':')).map(x=>+x.slice(k.length+1))
 const primary=ofKind('poll').find(p=>!shows.some((row,j)=>j!==eventIndex&&row[3]===p))??null
 const linked=ofKind('form').find(k=>meta(k).standalone)??null
 shows[eventIndex]=[d,name,f.get('scope'),primary,s[4],s[5],a,b,f.get('where').trim(),f.get('desc'),false,linked,f.getAll('teacherIds')]
 replaceRelations('event:'+eventIndex,picked)
 commit('活動已儲存',{saved:{label:'活動',keys:[eventIndex]}})
 },i<0||copy?'發布活動':'儲存活動')
 bindSchedule('event',i,copy)
}
function signup(i){
 const s=shows[i];if(auth||!visibleShows().includes(s))return
 if(showPhase(s)!==1){render();return pop('報名已截止','活動已開始，無法再變更報名狀態。')}
 const result=services.activities.toggle(db.rsvp,i,db.user,save)
 if(result==='failed')return pop('無法儲存','報名狀態沒有變更，請再試一次。')
 const wasJoined=result==='withdrawn'
 modal.close();render()
 const user=db.user
 flowNotice(wasJoined?'已取消報名':'報名成功',false,true,wasJoined&&{label:'復原',run(){
  if(auth||db.signedOut||db.user!==user||shows[i]!==s||!visibleShows().includes(s)||showPhase(s)!==1||db.rsvp[i]?.includes(user))
   return flowNotice('活動或身分已變更，無法復原。',true)
  signup(i)
 }})
}
function bulletins(){
 return table([pickHead,'日期','標題','分類','置頂','操作'],db.news.map(([d,k,t,b,p],i)=>[pickCell(t,i),esc(d),esc(t),esc(k),p?'置頂':'一般',gridAction('編輯','edit(false,'+i+')')]),db.news.map((_,i)=>openCall('news',i)))+
  bulkBar('news',[['置頂','pinNews'],['取消置頂','unpinNews'],['刪除所選','removeNews','removeSelected']])
}
function pinNews(list,on=true){
 const hit=list.filter(i=>!!db.news[i][4]!==on)
 if(!hit.length)return flowNotice(on?'所選公告都已置頂':'所選公告都沒有置頂',true)
 if(auth)runAdminEdit(()=>{for(const i of hit)db.news[i][4]=on;orderNews();commit()})
}
function unpinNews(list){pinNews(list,false)}
function orderNews(){db.news.sort((a,b)=>Number(!!b[4])-Number(!!a[4]))}
function removeNews(list){
 ask('刪除 '+list.length+' 則公告',nameList(list,i=>db.news[i][2])+'。',()=>{for(const i of [...list].sort((a,b)=>b-a))db.news.splice(i,1)},'確認刪除')
}
function noticeFields(row){
 const categories=[...new Set(['公告','課程','活動','投票','社務',row[1]])]
 const options=categories.map(k=>'<option'+(k===row[1]?' selected':'')+'>'+esc(k)+'</option>').join('')
 const groups=[['課程',ids().map(j=>'course:'+j)],['活動',shows.map((_,j)=>'event:'+j)],['表單',[...ids().filter(i=>questions(i).length).map(i=>'form:'+i),...db.polls.map((_,j)=>'poll:'+j)]],['個人資訊',['class']]]
 const links=groups.map(([label,keys])=>{
  const items=keys.map(key=>{
   const target=noticeTarget(key)
   if(!target)return ''
   return '<option value="'+key+'"'+(row[5]===key?' selected':'')+'>'+esc((target.date?target.date+' · ':'')+(target.title||target.label))+'</option>'
  }).join('')
  return items?'<optgroup label="'+label+'">'+items+'</optgroup>':''
 }).join('')
 return '<label>分類<select name="category">'+options+'</select></label>'+
  '<label>相關連結（選填）<select name="link"><option value="">不附連結</option>'+links+'</select></label>'+
  '<small>公告內容對所有社員公開，只有符合權限的社員看得到連結。</small>'
}
function edit(c=false,i=-1){
 if(!auth)return
 const n=db.news[i]||['','公告','','',false]
 editorPage(i<0?'發布公告':'編輯公告','<section class="editorSection wide"><h3>公告內容</h3>'+field('標題','t',n[2],'text','required maxlength="60"')+'<label>內容<textarea required name="b" rows="6">'+esc(n[3])+'</textarea></label>'+noticeFields(n)+'</section>',f=>{
 const t=f.get('t').trim(),b=f.get('b').trim()
 if(!t)return editorError('t','請填寫公告標題。')
 if(!b)return editorError('b','請填寫公告內容。')
 const link=f.get('link')||''
 if(link&&!noticeTarget(link))return editorError('link','相關連結已失效，請重新選擇或改為「不附連結」。')
 const row=[taipeiDay().slice(5).replace('-','/'),f.get('category')||n[1],t,b,n[4],link]
 if(i<0)db.news.unshift(row);else db.news[i]=row
 orderNews();commit('公告已儲存',{saved:{label:'標題',keys:[db.news.indexOf(row)]}})
 },i<0?'發布公告':'儲存公告')
}

// A poll can change only before anyone has voted and before it closes, because stored counts follow the option order.
function pollLockReason(i){
 const poll=db.polls[i]
 if(!poll||poll[8])return '找不到這份投票。'
 if(pollTotal(i)>0||poll[3].some(Boolean))return '已有人投票，無法編輯。'
 return ended(i)?'投票已截止，無法編輯。':''
}
function pollEditable(i){return !pollLockReason(i)}
function pollOptions(text){
 const lines=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
 const options=[...new Set(lines)]
 const duplicate=options.length!==lines.length
 return {options,duplicate,summary:'共 '+options.length+' 個選項'+(duplicate?'（有重複）':'')}
}
function editLegacyPoll(i){
 if(!auth)return
 const reason=pollLockReason(i)
 if(reason)return window.studio?.showNotice?.(reason,'warning')
 const x=db.polls[i]
 const initial=x[2].join('\n')
 editorPage('編輯投票','<section class="editorSection wide"><h3>投票內容</h3>'+field('問題','q',x[0],'text','required')+
 '<label><span class="flex"><span id="pollOptionsLabel">選項，每行一個</span><span id="pollCount" class="count" role="status" aria-atomic="true">'+pollOptions(initial).summary+'</span></span>'+
 '<textarea required name="opts" rows="5" aria-labelledby="pollOptionsLabel" aria-describedby="pollCount">'+esc(initial)+'</textarea></label>'+
 '<div class="lessonPair">'+picker(x[5]||'all')+field('每人最多可選幾項','max',x[1],'number','required min="1"')+'</div>'+
 field('截止日','end',x[4]||taipeiDay(),'date','required min="'+taipeiDay()+'"')+'</section>',f=>{
 if(!pollEditable(i))return fail('投票已有人參與或已截止，無法編輯。')
 const {options:opts,duplicate}=pollOptions(f.get('opts'))
 const t=f.get('q').trim(),fields=$('desk').elements
 if(!t)return fieldError(fields?.q,'請填寫投票問題。')
 if(duplicate)return fieldError(fields?.opts,'請修改或刪除重複的選項。')
 if(opts.length<2)return fieldError(fields?.opts,'請至少填寫 2 個選項，每行一個。')
 const max=Number(f.get('max'))
 if(!Number.isInteger(max)||max<1)return fieldError(fields?.max,'每人可選項數須為 1 以上的整數。')
 if(max>opts.length)return fieldError(fields?.max,'目前只有 '+opts.length+' 個選項，每人最多可選 '+opts.length+' 項。',fields?.opts)
 if(!validDateValue(f.get('end'))||f.get('end')<taipeiDay())return fieldError(fields?.end,'投票截止日請選擇今天或之後的日期。')
 const row=[t,max,opts,opts.map(()=>0),f.get('end'),f.get('scope')]
 db.polls[i]=[...row,...x.slice(6)]
 commit('投票已儲存',{saved:{label:'表單',keys:[-i-1]}})
 },'儲存投票')
 const count=$('pollCount')
 $('desk').elements?.opts.addEventListener('input',event=>{
  const {summary}=pollOptions(event.target.value)
  if(count.textContent!==summary)count.textContent=summary
 })
}

