function meta(i){return db.details[i]??={}}
function formClosed(i){const x=meta(i);return x.removed||x.cancel||x.until&&x.until<taipeiDay()||x.start&&x.start>taipeiDay()}
function linkSafe(s){if(typeof URL!=="undefined"){try{const url=new URL(s);if(!url.hostname||url.username||url.password)return false}catch{return false}}return /^https?:\/\/[^\s/?#<>"]+(?:[/?#][^\s<>"]*)?$/i.test(s)&&!s.split('/')[2].includes('@')&&!s.includes('\\')}
function resourceField([name='',url=''] = []){
 return '<fieldset class="resource">'+field('資源名稱','resourceName',name,'text','maxlength="80" required')+field('資源連結','resourceUrl',url,'url','placeholder="https://…" required')+'<button type="button" onclick="this.parentElement.remove()">移除資源</button></fieldset>'
}
function resourceList(i){
 const list=(meta(i).links||[]).filter(x=>linkSafe(x[1]))
 return list.length?'<h3>課程資源</h3>'+list.map(([n,url])=>'<a class="resourceLink" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(n)+'</a>').join(''):''
}
function readResources(f){
 const urls=f.getAll('resourceUrl')
 return f.getAll('resourceName').map((n,j)=>[n.trim(),urls[j].trim()])
}
function formGridProgress(i,closed){
 const total=enrolled(i).length,remaining=missing(i).length,filled=total-remaining
 const state=closed||(remaining?'待填寫':'已填齊')
 const summary=closed?state:submissions(i).length+' 份 · 待填 '+remaining
 const label='已填 '+filled+' 人，應填 '+total+' 人'
 return '<span data-value="'+state+'" title="'+label+'"><span class="formCounts">'+summary+'</span><span class="responseRatio" role="img" aria-label="'+label+'">已填 '+filled+'/'+total+' 人</span></span>'
}
// Negative IDs only exist in the combined grid. Persisted poll and course indices stay untouched.
function formsPage(){
 const list=ids().filter(i=>questions(i).length&&allowed(db.courses[i][3])&&!meta(i).cancel)
 if(auth){
  const legacy=db.polls.map((_,i)=>i).filter(i=>canPoll(i)).sort((a,b)=>Number(ended(a))-Number(ended(b))||deadlineFor(a).localeCompare(deadlineFor(b)))
  list.push(...legacy.map(i=>-i-1))
 }
 return (auth?'':adminHeading('我的表單'))+table(auth?[pickHead,'表單','對象','期限','狀態','操作']:['表單','對象','期限','狀態','操作'],list.map(i=>{
  if(i<0){
   const p=-i-1,[title,,,,until,scope]=db.polls[p],total=pollAudience(p).size,count=pollTotal(p)
   const state=ended(p)?'已截止':'進行中'
   const progress='<span data-value="'+state+'"><span class="formCounts">'+state+' · '+count+' 人已投</span><span class="responseRatio" aria-label="已投 '+count+' 人，符合資格 '+total+' 人">已投 '+count+'/'+total+' 人</span></span>'
   return [pickCell(title,i),esc(title),badge(scope||'all'),until||'不限',progress,gridAction('查看結果','openPoll('+p+')')+gridAction('編輯','editLegacyPoll('+p+')','編輯',pollLockReason(p))]
  }
  const a=meta(i),t=db.courses[i][1]
  const closed=formClosed(i)?(a.until&&a.until<taipeiDay()?'已截止':'未開放'):''
  const response=auth?formGridProgress(i,closed):closed||(answerOf(i)?'已填寫':'待填寫')
  const row=[esc(t),badge(db.courses[i][3]),a.until||'不限',response,auth?gridAction('查看回覆','survey('+i+')')+gridAction('編輯','build('+i+')'):formClosed(i)?'—':btn(answerOf(i)?'查看回答':'填寫','survey('+i+')','btn')]
  return auth?[pickCell(t,i),...row]:row
 }),auth?list.map(i=>i<0?openCall('poll',-i-1):openCall('form',i)):null)+(auth?bulkBar('forms',[['複製','copyForm','','one'],['匯出回覆','exportForm','','one'],['刪除所選','removeForms','removeSelected']]):'')
}
function copyForm([i]){
 if(i>=0)return build(i,true)
 const [title,max,opts,,,scope]=db.polls[-i-1]
 const question={title,kind:max===1?'單選':'複選',opts,must:true,...(max>1?{max}:{})}
 build(-1,true,true,taipeiDay(),{id:'poll:'+(-i-1),title,scope,question})
}
function exportForm([i]){
 if(i>=0)return exportAnswers(i)
 const p=-i-1
 csv('投票統計',[['選項','票數'],...pollCounts(p)])
}
function removeForms(list){
 const forms=list.filter(i=>i>=0),polls=list.filter(i=>i<0).map(i=>-i-1)
 const replies=forms.reduce((n,i)=>n+submissions(i).length,0)
 const body=nameList(list,i=>i<0?db.polls[-i-1][0]:db.courses[i][1])+'。'+
  (forms.length?'將移除題目與 '+replies+' 份回覆。課程本身會保留。':'')+
  (polls.length?'舊投票將隱藏，已投的票會保留。':'')+deletionImpact('form',forms)+deletionImpact('poll',polls)
 ask('移除 '+list.length+' 份表單',body,()=>{
  const selected=new Set(forms)
  db.answers=db.answers.filter(x=>!selected.has(x.i))
  for(const i of forms){
   db.courses[i][5]=[]
   if(meta(i).standalone)meta(i).removed=true
  }
  for(const p of polls)db.polls[p][8]=true
  pruneDeletedLinks(db)
 },'確認移除')
}
function exportAnswers(i){csv('表單回覆',[['填寫人',...questions(i).map(q=>q.title)],...submissions(i).map(r=>[meta(i).anon?'匿名':memberName(r.u),...r.values.map(v=>v.join('、'))])])}
function formSettings(x){
 return '<fieldset class="formSettings"><legend>開放時間與填寫設定</legend>'+field('開始日','start',x.start,'date')+field('截止日（含當天）','until',x.until,'date')+'<label><input type="checkbox" name="once" '+(x.once?'checked':'')+'> 送出後鎖定回答</label><label><input type="checkbox" name="anon" '+(x.anon?'checked':'')+' '+(x.lock?'disabled':'')+'> 統計及匯出隱藏姓名</label>'+
  '<label><input type="checkbox" name="shareResults" '+(x.shareResults?'checked':'')+'>允許學員查看投票統計</label><small class="shareHelp">送出後或截止後可查看單選、複選票數。其他回答與姓名不公開。</small></fieldset>'
}
function validDateValue(value){
 return typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&
  new Date(value).toISOString().slice(0,10)===value
}
function validLessonDay(value){
 return validDateValue(value)&&value>=demoConfig.calendar.start&&value<=demoConfig.calendar.end
}
function validTime(value){return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)}
function validTimes(from,to){
 return !timeIssue(from,to)
}
function timeIssue(from,to){
 if(!validTime(from))return '請選擇有效的開始時間。'
 if(!validTime(to))return '請選擇有效的結束時間。'
 return from>=to?'結束時間須晚於開始時間 '+from+'。':''
}
function timeError(from,to){
 const fields=$('desk').elements
 return fieldError(validTime(from)?fields?.b:fields?.a,timeIssue(from,to),fields?.a)
}
function schedule(i,row,f,copy,standalone,locked){
 const bodies=f.getAll('sectionBody')
 const sections=f.getAll('sectionTitle').map((title,j)=>[title.trim(),bodies[j]?.trim()])
 for(const [j,[title,body]] of sections.entries()){
  if(!title)return editorError('sectionTitle','請填寫第 '+(j+1)+' 段教材的標題。',j)
  if(!body)return editorError('sectionBody','請填寫第 '+(j+1)+' 段教材的內容。',j)
 }
 const links=readResources(f)
 for(const [j,[name,url]] of links.entries()){
  if(!name)return editorError('resourceName','請填寫第 '+(j+1)+' 筆資源的名稱。',j)
  if(!linkSafe(url))return editorError('resourceUrl','第 '+(j+1)+' 筆資源請填寫完整的 HTTP 或 HTTPS 連結。',j)
 }
 const start=f.get('start'),until=f.get('until')
 if(start&&!validDateValue(start))return editorError('start','請選擇有效的開始日。')
 if(until&&!validDateValue(until))return editorError('until','請選擇有效的截止日。')
 if(start&&until&&start>until)return fieldError($('desk').elements?.until,'截止日不能早於開始日 '+start+'。',$('desk').elements?.start)
 if(standalone&&!row[5].length)return fieldError($('desk').querySelector?.('#questions + .addQ'),'請至少新增一道題目。')
 if(!auth)return
 const from=f.get('a')??'19:00',to=f.get('b')??'21:00'
 if(!validLessonDay(row[0])){
  if(standalone)return fail('表單日期超出行事曆範圍，請確認目前的學期設定。')
  return editorError('day','請選擇行事曆範圍內的上課日期。')
 }
 if(!standalone&&!validTimes(from,to))return timeError(from,to)
 const previous={courses:db.courses.slice(),details:{...db.details},relations:db.relations}
 const targets=f.getAll('courseRelation')
 const idx=i<0||copy?db.courses.length:i
 db.courses[idx]=row
 db.details[idx]={...db.details[idx],links,standalone,sections,practice:f.get('practice')?.trim()||'',start,until,
  shareResults:standalone&&!!f.get('shareResults'),once:!!f.get('once'),anon:locked?meta(i).anon:!!f.get('anon'),from,to,teacherIds:f.getAll('teacherIds'),tentative:f.get('tentative')==='1',place:f.get('place')?.trim()||''}
 if(!standalone&&(targets.length||peers(db.relations||[],'course:'+idx).size))replaceRelations('course:'+idx,targets)
 if(!save()){
  db.courses=previous.courses
  db.details=previous.details
  db.relations=previous.relations
  return fail(services.state.isStale()?staleMessage:'儲存失敗，請保留此頁再試一次。')
 }
 finishLessonDraft(true)
 const nested=editorStack.length>0
 day=row[0];m=monthIndex(day)
 if(!nested&&page!==1)page=standalone?9:7
 editor=null;modal.close()
 if(nested)resumeEditor();else render()
 flowNotice(standalone?'表單已儲存':i>=0&&!copy?'課程已更新':'課程已發布',false,true,null,
  nested?null:{label:standalone?'表單':'課程',keys:[idx]})
}
function answerInput(q,j,a){
 const id='a'+j,attr=' aria-labelledby="question-'+j+'" name="'+id+'"'+(q.must?' aria-required="true"':'')
 if(q.kind==='下拉'||q.kind==='評分')return '<select '+attr+'><option value="">請選擇</option>'+q.opts.map(o=>'<option '+(a.includes(o)?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>'
 if(q.kind==='日期')return '<input type="text" data-date inputmode="none" aria-haspopup="dialog" '+attr+' value="'+esc(a[0]||'')+'">'
 if(['連結','短文字'].includes(q.kind))return '<input type="'+(q.kind==='連結'?'url':'text')+'" '+attr+' value="'+esc(a[0]||'')+'">'
 if(q.kind==='簡答')return '<textarea '+attr+' maxlength="1000">'+esc(a[0]||'')+'</textarea>'
 return q.opts.map(o=>'<label class="option"><input name="'+id+'" type="'+(q.kind==='單選'?'radio':'checkbox')+'" value="'+esc(o)+'" '+(a.includes(o)?'checked':'')+'>'+esc(o)+'</label>').join('')
}


function previewQuestions(i){
 if(!auth || !questions(i).length)return
 previewAs(db.courses[i][3],()=>pop('填寫表單',panelBody(surveyFields(i),'送出回答','form'),null,{detail:'form'}))
}
