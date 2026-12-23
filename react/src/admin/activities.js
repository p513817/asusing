function eventAdmin(){
 return adminHeading('活動管理',btn('＋ 建立活動','eventEdit()','btn'))+table(['日期','活動','群組','報名','操作'],shows.flatMap((s,i)=>s[10]?[]:[[s[0],esc(s[1]),badge(s[2]),(db.rsvp[i]||[]).length,btn('編輯','eventEdit('+i+')')+btn('歌單','songs('+i+')')+btn('名單','participants('+i+')')+btn('刪除','removeShow('+i+')')]]))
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
function csvSongs(i){csv('活動歌單',[['填寫人','歌曲','原唱'],...db.songs.filter(r=>songFor(r,shows[i])).map(r=>[r.user,r.title,r.artist])])}
function removeShow(i){
 if(!auth||!shows[i]||shows[i][10])return
 const event=shows[i],key='event:'+i
 const lines=['刪除「'+event[1]+'」後，活動會從行事曆和活動列表移除。']
 if(Number.isInteger(event[3]))lines.push('主要投票「'+db.polls[event[3]][0]+'」也將隱藏。')
 if(Number.isInteger(event[11])){
  const other=shows.some((row,j)=>j!==i&&!row[10]&&row[11]===event[11])
  lines.push('獨立表單「'+db.courses[event[11]][1]+'」'+(other?'仍可由其他已連結活動進入。':'將不再對學員顯示，已收回覆保留。'))
 }
 const items=relationItems()
 const extra=[...peers(db.relations||[],key)].map(target=>items.get(target)).filter(Boolean)
 if(extra.length)lines.push('僅解除與此活動的關聯：'+extra.map(item=>relationKinds[item.kind]+'「'+item.title+'」').join('、')+'。')
 panel('刪除活動',lines.map(line=>'<p>'+esc(line)+'</p>').join(''),()=>{
  if(!auth)return
  shows[i][10]=true
  db.relations=(db.relations||[]).filter(pair=>!pair.includes(key))
  commit('活動已刪除')
 },'刪除活動')
}
function eventEdit(i=-1){
 if(!auth)return
 const s=shows[i]||[taipeiDay(),'','all',null,2,'CLUB LIVE','19:00','21:00']
 const eventIndex=i<0?shows.length:i
 const primaryPolls=db.polls.flatMap((p,k)=>shows.some((row,j)=>j!==i&&row[3]===k)?[]:['<option value="'+k+'" '+(s[3]===k?'selected':'')+'>'+esc(p[0])+'</option>'])
 const relatedFields='<details><summary>相關項目</summary><p>主要投票與連結獨立表單會套用活動群組限制；其他關聯提供雙向入口。</p><label>主要投票<select name="primaryPoll"><option value="">無</option>'+primaryPolls.join('')+'</select></label>'
 panel(i<0?'新增活動' :'編輯活動',field('名稱','name',s[1],'text','required maxlength="40"')+field('日期','d',s[0],'date','required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"')+field('開始','a',s[6],'time','required')+field('結束','b',s[7],'time','required')+picker(s[2])+relatedFields+'<label>連結獨立表單<select name="related"><option value="">不連結</option>'+ids().filter(k=>meta(k).standalone).map(k=>'<option value="'+k+'" '+(s[11]===k?'selected':'')+'>'+esc(db.courses[k][1])+'</option>').join('')+'</select></label>'+relationFields('event:'+eventIndex,'extraRelation')+'</details>'+field('地點','where',s[8]||'')+'<label>說明<textarea name="desc">'+esc(s[9]||'')+'</textarea></label>',f=>{
 const d=f.get('d'),a=f.get('a'),b=f.get('b'),name=f.get('name').trim()
 if(!name||a>=b)return fail('請確認名稱、起訖時間。')
 if(i>=0)for(const r of db.songs)if(songFor(r,s))r.day=d
 shows[i<0?shows.length:i]=[d,name,f.get('scope'),f.get('primaryPoll')===''?null:Number(f.get('primaryPoll')),s[4],s[5],a,b,f.get('where'),f.get('desc'),false,f.get('related')===''?null:+f.get('related')];
 replaceRelations('event:'+eventIndex,f.getAll('extraRelation'))
 commit()
 })
}
function signup(i){
 const s=shows[i];if(auth||!visibleShows().includes(s))return
 if(showPhase(s)!==1){render();return pop('報名已截止','活動已開始，無法再變更報名狀態。')}
 const result=services.activities.toggle(db.rsvp,i,db.user,save)
 if(result==='failed')return pop('無法儲存','報名狀態沒有變更，請再試一次。')
 const wasJoined=result==='withdrawn'
 const pos=$('rail')?.scrollLeft
 modal.close();render();restoreRail(pos)
 if(!wasJoined&&!hasSong(s)){
  pop('<span class="flowSuccess">報名成功</span>','<h3>'+esc(s[1])+'</h3><p>'+esc(s[0])+' · '+esc(s[6])+'</p><p>現在可以填寫歌曲，也能稍後從首頁待辦繼續。</p><div class="flowActions">'+
   btn('稍後填寫','studioMotion.dismiss()')+btn('填寫歌曲','songs('+i+')','btn')+'</div>')
 }else flowNotice(wasJoined?'已取消報名':'報名成功',false,true)
}
function eventIntro(s){
 const i=shows.indexOf(s),live=showPhase(s)===1
 const joined=db.rsvp[i]?.includes(db.user)
 const registration=!auth&&live
  ?joined?'<div class="joinedRow"><strong>已報名</strong>'+btn('取消報名','signup('+i+')','secondary')+'</div>':btn('我要報名','signup('+i+')','btn')
  :enrolledShow(s)?'已報名':'報名已截止'
 return '<div class="info">'+eventMeta(s,s[9])+registration+'</div>'
}
function bulletins(){
 return adminHeading('公告管理',btn('＋ 發布公告','edit()','btn'))+table(['日期','標題','操作'],db.news.map(([d,k,t,b,p],i)=>[d,esc(t),btn(p?'取消置頂':'置頂','pin('+i+')')+btn('編輯','edit(false,'+i+')')+btn('刪除','dropNews('+i+')')]))
}
function pin(i){if(auth)runAdminEdit(()=>{db.news[i][4]=!db.news[i][4];orderNews();commit()})}
function orderNews(){db.news.sort((a,b)=>Number(!!b[4])-Number(!!a[4]))}
function dropNews(i){ask('刪除公告',db.news[i][2],()=>db.news.splice(i,1))}
function noticeFields(row){
 const categories=[...new Set(['公告','課程','活動','投票','社務',row[1]])]
 const options=categories.map(k=>'<option'+(k===row[1]?' selected':'')+'>'+esc(k)+'</option>').join('')
 const groups=[['課程',ids().map(j=>'course:'+j)],['活動',shows.map((_,j)=>'event:'+j)],['投票',db.polls.map((_,j)=>'poll:'+j)],['個人資訊',['class']]]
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
 panel('公告內容',field('標題','t',n[2],'text','required maxlength="60"')+'<label>內容<textarea required name="b">'+esc(n[3])+'</textarea></label>'+noticeFields(n),f=>{
 const t=f.get('t').trim(),b=f.get('b').trim()
 if(!t||!b)return fail('請填寫標題及內容')
 const link=f.get('link')||''
 if(link&&!noticeTarget(link))return fail('連結已失效，請重新選擇。')
 const row=[taipeiDay().slice(5).replace('-','/'),f.get('category')||n[1],t,b,n[4],link]
 if(i<0)db.news.unshift(row);else db.news[i]=row
 orderNews();commit()
 })
}

function newPoll(){
 if(!auth)return
 panel('新增投票',field('問題','q','','text','required')+picker('all')+'<label>選項，每行一個<textarea required name="opts"></textarea></label>'+field('可選項數','max',1,'number','required min="1"')+field('截止日','end',taipeiDay(),'date','required min="'+taipeiDay()+'"'),f=>{
 const opts=f.get('opts').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),n=+f.get('max'),t=f.get('q').trim()
 if(!t||opts.length<2||new Set(opts).size!==opts.length||n>opts.length)return fail('請至少提供兩個不同選項，並確認可選數量。')
 db.polls.push([t,n,opts,opts.map(()=>0),f.get('end'),f.get('scope')]);commit()
 })
}

