function managedEventModel(){
 const list=shows.flatMap((s,i)=>s[10]?[]:[i])
 return {kind:'managedEvents',
  header:adminHeading('活動管理',btn('＋ 建立活動','eventEdit()','btn'))+
   (list.length?'<label class="managedEventSelect"><input type="checkbox" class="pickAllRows" onchange="bulkAll(this)">全選活動</label>':''),
  cards:list.map(i=>liveCard(shows[i],{
   info:'<div>已報名 '+(db.rsvp[i]||[]).length+' 人</div>',
   links:'<div class="managedEventActions">'+pickCell(shows[i][1],i)+
    btn('學員預覽',openCall('event',i))+btn('編輯','eventEdit('+i+')')+btn('名單','participants('+i+')')+'</div>'
  })),
  bulk:bulkBar('events',[['刪除所選','removeShows','removeSelected']])
 }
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
  if(Number.isInteger(event[11])){
   const other=shows.some((row,j)=>!list.includes(j)&&!row[10]&&row[11]===event[11])
   lines.push(label+'獨立表單「'+db.courses[event[11]][1]+'」'+(other?'仍可由其他已連結活動進入。':'將不再對學員顯示，已收回覆保留。'))
  }
  const extra=[...peers(db.relations||[],key)].map(target=>items.get(target)).filter(Boolean)
  if(extra.length)lines.push('僅解除'+(list.length>1?'「'+event[1]+'」':'與此活動')+'的關聯：'+extra.map(item=>relationKinds[item.kind]+'「'+item.title+'」').join('、')+'。')
 }
 panel(list.length===1?'刪除活動':'刪除 '+list.length+' 場活動',lines.map(line=>'<p>'+esc(line)+'</p>').join(''),()=>{
  if(!auth)return
  for(const i of list){
   shows[i][10]=true
   db.relations=(db.relations||[]).filter(pair=>!pair.includes('event:'+i))
  }
  commit(list.length===1?'活動已刪除':'已刪除 '+list.length+' 場活動')
 },'刪除活動')
}
function eventEdit(i=-1){
 if(!auth)return
 const s=shows[i]||[taipeiDay(),'','all',null,2,'CLUB LIVE','19:00','21:00']
 const eventIndex=i<0?shows.length:i
 const section=(title,body)=>'<section class="editorSection"><h3>'+title+'</h3>'+body+'</section>'
 const info=section('活動資訊',field('名稱','name',s[1],'text','required maxlength="40"')+'<div class="lessonPair">'+field('日期','d',s[0],'date','required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"')+picker(s[2])+'</div><div class="lessonPair">'+field('開始','a',s[6],'time','required')+field('結束','b',s[7],'time','required')+'</div>'+field('地點','where',s[8]||'')+'<label>說明<textarea name="desc" rows="4">'+esc(s[9]||'')+'</textarea></label>')
 const related=section('相關項目','<p>第一個投票是活動的主要投票（一個投票只能當一場活動的主要投票），第一份獨立表單是連結表單，學員須同時符合活動與表單的群組。其餘項目為一般關聯，提供雙向入口。</p>'+relationBox('event:'+eventIndex,'extraRelation'))
 editorPage(i<0?'新增活動':'編輯活動',info+related,f=>{
 const d=f.get('d'),a=f.get('a'),b=f.get('b'),name=f.get('name').trim()
 if(!name||a>=b)return fail('請確認名稱、起訖時間。')
 const picked=f.getAll('extraRelation')
 const ofKind=k=>picked.filter(x=>x.startsWith(k+':')).map(x=>+x.slice(k.length+1))
 const primary=ofKind('poll').find(p=>!shows.some((row,j)=>j!==i&&row[3]===p))??null
 const linked=ofKind('form').find(k=>meta(k).standalone)??null
 shows[i<0?shows.length:i]=[d,name,f.get('scope'),primary,s[4],s[5],a,b,f.get('where'),f.get('desc'),false,linked]
 replaceRelations('event:'+eventIndex,picked)
 commit()
 },i<0?'發布活動':'儲存活動')
}
function signup(i){
 const s=shows[i];if(auth||!visibleShows().includes(s))return
 if(showPhase(s)!==1){render();return pop('報名已截止','活動已開始，無法再變更報名狀態。')}
 const result=services.activities.toggle(db.rsvp,i,db.user,save)
 if(result==='failed')return pop('無法儲存','報名狀態沒有變更，請再試一次。')
 const wasJoined=result==='withdrawn'
 const pos=$('rail')?.scrollLeft
 modal.close();render();restoreRail(pos)
 flowNotice(wasJoined?'已取消報名':'報名成功',false,true)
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
 return adminHeading('公告管理',btn('＋ 發布公告','edit()','btn'))+table([pickHead,'日期','標題','操作'],db.news.map(([d,k,t,b,p],i)=>[pickCell(t,i),d,esc(t)+(p?' <span class="statusPill pinned">置頂</span>':''),btn('編輯','edit(false,'+i+')')]),db.news.map((_,i)=>openCall('news',i)))+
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
 editorPage(i<0?'發布公告':'編輯公告','<section class="editorSection wide"><h3>公告內容</h3>'+field('標題','t',n[2],'text','required maxlength="60"')+'<label>內容<textarea required name="b" rows="6">'+esc(n[3])+'</textarea></label>'+noticeFields(n)+'</section>',f=>{
 const t=f.get('t').trim(),b=f.get('b').trim()
 if(!t||!b)return fail('請填寫標題及內容')
 const link=f.get('link')||''
 if(link&&!noticeTarget(link))return fail('連結已失效，請重新選擇。')
 const row=[taipeiDay().slice(5).replace('-','/'),f.get('category')||n[1],t,b,n[4],link]
 if(i<0)db.news.unshift(row);else db.news[i]=row
 orderNews();commit()
 },i<0?'發布公告':'儲存公告')
}

// A poll can change only before anyone has voted and before it closes, because stored counts follow the option order.
function pollEditable(i){return !!db.polls[i]&&!db.polls[i][8]&&!ended(i)&&pollTotal(i)===0&&!db.polls[i][3].some(Boolean)}
function newPoll(i=-1){
 if(!auth||i>=0&&!pollEditable(i))return
 const x=i<0?null:db.polls[i]
 editorPage(x?'編輯投票':'新增投票','<section class="editorSection wide"><h3>投票內容</h3>'+field('問題','q',x?x[0]:'','text','required')+'<label>選項，每行一個<textarea required name="opts" rows="5">'+(x?esc(x[2].join('\n')):'')+'</textarea></label><div class="lessonPair">'+picker(x?x[5]||'all':'all')+field('可選項數','max',x?x[1]:1,'number','required min="1"')+'</div>'+field('截止日','end',x?x[4]||taipeiDay():taipeiDay(),'date','required min="'+taipeiDay()+'"')+'</section>',f=>{
 if(i>=0&&!pollEditable(i))return fail('投票已有人參與或已截止，無法編輯。')
 const opts=f.get('opts').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),n=+f.get('max'),t=f.get('q').trim()
 if(!t||opts.length<2||new Set(opts).size!==opts.length||n>opts.length)return fail('請至少提供兩個不同選項，並確認可選數量。')
 const row=[t,n,opts,opts.map(()=>0),f.get('end'),f.get('scope')]
 if(x)db.polls[i]=[...row,...x.slice(6)];else db.polls.push(row)
 commit()
 },x?'儲存投票':'建立投票')
}

