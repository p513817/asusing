function questions(i){return services.courses.questions(db.courses[i])}
function submissions(i){return db.answers.filter(r=>r.i===i)}
function answerOf(i){return submissions(i).find(r=>r.u===db.user)}
function votingQuestion(q){return q.kind==='單選'||q.kind==='複選'}
function canSeeResults(i){
 const row=db.courses[i],x=db.details[i]
 if(!row||!x||x.removed||x.cancel||!questions(i).some(votingQuestion))return false
 if(auth)return true
 if(db.signedOut||!x.shareResults||!allowed(row[3])||!linkedVisible(i))return false
 const today=taipeiDay()
 return !(x.start>today)&&!!(answerOf(i)||x.until&&x.until<today)
}
function formAccessible(i){
 const row=db.courses[i]
 return !!row&&!!questions(i).length&&!meta(i).removed&&allowed(row[3])&&
  (auth||!meta(i).cancel&&linkedVisible(i)&&(!formClosed(i)||!!answerOf(i)||canSeeResults(i)))
}
function formStats(i){
 if(!canSeeResults(i))return []
 const rows=submissions(i)
 // Pass only aggregate counts and author-defined choices into the public view.
 return questions(i).flatMap((q,j)=>{
  if(!votingQuestion(q))return []
  const responses=rows.map(row=>row.values[j]).filter(values=>values?.length)
  return [{title:q.title,multiple:q.kind==='複選',total:responses.length,
   options:q.opts.map(label=>({label,count:responses.filter(values=>values.includes(label)).length}))}]
 })
}
function viewFormStats(i){
 const items=formStats(i)
 if(items.length)window.studio?.showFormResults?.(db.courses[i][1],items)
}
function statsButton(i){
 return canSeeResults(i)?'<button type="button" class="resultButton" onclick="viewFormStats('+i+')">查看投票統計</button>':''
}
function syncChoices(box){
 const inputs=Array.from(box.querySelectorAll('input[type=checkbox]'))
 const count=inputs.filter(el=>el.checked).length,max=Number(box.dataset.limit)
 for(const input of inputs)input.disabled=!input.checked&&count>=max
 box.querySelector('.choiceProgress').textContent='已選 '+count+' / '+max+' 項'+(count>=max?'，取消一項即可改選。':'')
}
function surveyBtn(i){
 if(auth)return '<div class="survey">'+btn(meta(i).standalone?'編輯表單':'編輯課程','build('+i+')')+'</div>'
 if(!questions(i).length||!formClosed(i)||answerOf(i))return ''
 const start=meta(i).start
 return '<p class="formState">表單 · '+(start>taipeiDay()?esc(start)+' 開放':'已截止')+'</p>'
}
function changeQuestion(button,action){
 const box=button.closest('.qbox')
 if(action==='copy'){
  const data={title:box.querySelector('.qt').value,kind:box.querySelector('.qk').value,
   opts:box.querySelector('textarea').value.split('\n'),must:box.querySelector('.must').checked,max:box.querySelector('.choiceLimit').value}
  box.insertAdjacentHTML('afterend',qBox(data))
  box.nextElementSibling.querySelector('.qt').focus()
 }else if(action==='up' && box.previousElementSibling){
  box.parentElement.insertBefore(box,box.previousElementSibling)
  button.focus()
 }else if(action==='down' && box.nextElementSibling){
  box.parentElement.insertBefore(box.nextElementSibling,box)
  button.focus()
 }
}
// Desktop cards summarize inactive options. Touch layouts keep the fields and controls in place.
const questionIcons={
 up:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
 down:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
 copy:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
 remove:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
}
function questionTool(action,label){
 return '<button type="button" class="qIcon" aria-label="'+label+'" title="'+label+'" onclick="'+(action==='remove'?'this.closest(&quot;fieldset&quot;).remove()':'changeQuestion(this,&quot;'+action+'&quot;)')+'">'+questionIcons[action]+'</button>'
}
function qBox(q={title:'',kind:'單選',opts:[],must:true}){
 const choice=['單選','複選','下拉'].includes(q.kind)
 return '<fieldset class="qbox"><legend>問題</legend><div class="questionFields"><label>題目<input class="qt" required maxlength="150" value="'+esc(q.title)+'"></label>'+
  '<label>題型<select class="qk" onchange="syncQuestion(this.closest(&quot;fieldset&quot;));window.studio.bounceQuestionType(this)">'+['單選','複選','簡答','短文字','日期','連結','下拉','評分'].map(k=>'<option '+(q.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
  '<div class="opts" '+(choice?'':'hidden')+'><label><span class="flex">選項，每行一個<span class="count" role="status" aria-atomic="true">'+pollOptions(q.opts.join('\n')).summary+'</span></span><textarea rows="3" placeholder="選項一&#10;選項二" oninput="syncQuestion(this.closest(&quot;fieldset&quot;))">'+esc(q.opts.join('\n'))+'</textarea></label>'+
  '<div class="limitPanel" '+(q.kind==='複選'?'':'inert')+'><div><label>每人最多可選幾項<input class="choiceLimit" type="number" min="1" placeholder="不限" value="'+esc(q.max??'')+'" '+(q.kind==='複選'?'':'disabled')+'></label></div></div></div>'+
  '<p class="optSummary" '+(choice&&q.opts.length?'':'hidden')+'>'+esc(q.opts.join('、'))+'</p>'+
  '<div class="qTools"><label class="qMust"><input type="checkbox" class="must" '+(q.must?'checked':'')+'> 必填</label><span class="qActions">'+questionTool('up','上移')+questionTool('down','下移')+questionTool('copy','複製題目')+questionTool('remove','移除題目')+'</span></div></div></fieldset>'
}
// Keep the folded summary and the option box in step with the type and the typed options.
function syncQuestion(box){
 const type=box.querySelector('.qk').value,choice=['單選','複選','下拉'].includes(type)
 const {options:opts,summary:count}=pollOptions(box.querySelector('textarea').value)
 const live=box.querySelector('.count')
 if(live.textContent!==count)live.textContent=count
 box.querySelector('.limitPanel').inert=type!=='複選'
 box.querySelector('.choiceLimit').disabled=type!=='複選'
 box.querySelector('.opts').hidden=!choice
 const summary=box.querySelector('.optSummary')
 summary.textContent=opts.join('、');summary.hidden=!choice||!opts.length
}
function build(i=-1,copy=false,standalone=false,date=db.courses[i]?.[0]||taipeiDay(),source=null){
 if(!auth)return
 const [,t,kind,g,plan]=db.courses[i]||[date,source?.title||'','小班課',source?.scope||'all','']
 const x=source?{once:true,anon:true,shareResults:true}:i<0?{}:meta(i)
 standalone=standalone||x.standalone||false
 const locked=!copy&&submissions(i).length>0
 const types=lessonKinds.map(type=>'<option'+(courseTypeSafe(i)===type?' selected':'')+'>'+type+'</option>').join('')
 const links=x.links||[],items=source?[source.question]:questions(i)
 // Every part of the editor is a visible section; nothing is folded away.
 const basics=editorSection(standalone?'表單資訊':'基本資訊','<small id="draftStatus" role="status"></small>'+field(standalone?'表單名稱':'課程名稱','title',t,'text','required maxlength="60"')+
  '<div class="lessonPair" '+(standalone?'hidden':'')+'>'+field('上課日期','day',date,'date','required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"')+'<label>課程類型<select name="kind">'+types+'</select></label></div>'+
  '<div class="lessonPair"><label>群組<select name="scope">'+scopeOpts(g)+'</select></label>'+
  (standalone?'':'<label>日期狀態<select name="tentative"><option value="">已確認</option><option value="1" '+(x.tentative?'selected':'')+'>暫定</option></select></label>')+'</div>'+
  (standalone?(locked?'':'<button type="button" class="addQ" id="firstChoice" onclick="addQ()">新增第一道單選題</button>'):
   '<div class="scheduleFields"></div><div id="lessonPreview" role="status"></div>'))
 const content=editorSection('課程內容','<label>課綱<textarea name="plan" rows="3" placeholder="選填，留空不顯示">'+esc(plan||'')+'</textarea></label>'+
  '<label>回家作業<textarea name="practice" rows="3" placeholder="選填，留空不顯示">'+esc(x.practice||'')+'</textarea></label><div class="sectionEditor"></div>',{hide:standalone})
 const resources=editorSection('課程資源','<div id="resources">'+links.map(resourceField).join('')+'</div><button type="button" class="addQ" onclick="addResource()">＋ 新增資源</button>',{hide:standalone,count:'<span id="resourceCount" class="count">'+links.length+' 筆</span>'})
 const related=standalone?'':editorSection('相關項目','<p>連結既有的活動或表單，取消連結只會移除關聯。連結既有表單會共用同一份回覆。</p>'+relationBox('course:'+(copy?-1:i),'courseRelation')+'<p id="relationSummary" aria-live="polite"></p>',{id:'courseRelations',count:'<span id="relationCount" class="count">'+(i<0||copy?0:peers(db.relations||[],'course:'+i).size)+' 項</span>'})
 const assessment=!standalone?'':editorSection('表單題目',formSettings({...x,lock:locked})+
  (locked?'<p>已有回覆，保留原始題目。可在「查看回覆」查看統計。</p>':'<div id="questions">'+items.map(qBox).join('')+'</div><button type="button" class="addQ" onclick="addQ()">＋ 新增問題</button>'),{cls:'wide',count:'<span id="questionCount" class="count">'+items.length+' 題</span>'})
 const title=(copy?'複製':i<0?'新增':'編輯')+(standalone?'表單':'課程')
 editorPage(title,basics+content+resources+related+assessment,f=>{
 const name=f.get('title').trim()
 if(!name)return editorError('title',standalone?'請填寫表單名稱。':'請填寫課程名稱。')
 // Courses no longer own questions; linked forms carry them. Keep any legacy rows untouched.
 const qs=locked||!standalone?(copy?[]:questions(i)):[]
 if(!locked&&standalone)for(const el of $('questions').children){
 const title=el.querySelector('.qt').value.trim(),kind=el.querySelector('.qk').value,must=el.querySelector('.must').checked
 const choice=['單選','複選','下拉'].includes(kind)
 const {options,duplicate}=pollOptions(choice?el.querySelector('textarea').value:'')
 const opts=kind==='評分'?['1','2','3','4','5']:options
 const number='第 '+(qs.length+1)+' 題'
 if(!title)return fieldError(el.querySelector('.qt'),'請填寫'+number+'的題目。')
 if(choice){
  if(duplicate)return fieldError(el.querySelector('textarea'),number+'有重複的選項，請修改或刪除。')
  if(opts.length<2)return fieldError(el.querySelector('textarea'),number+'至少需要 2 個選項，每行一個。')
 }
 const limit=kind==='複選'?el.querySelector('.choiceLimit'):null
 const max=limit?.value?Number(limit.value):undefined
 if(max!==undefined){
  if(!Number.isInteger(max)||max<1)return fieldError(limit,number+'的可選項數須為正整數，留空則不限。')
  if(max>opts.length)return fieldError(limit,number+'目前只有 '+opts.length+' 個選項，每人最多可選 '+opts.length+' 項。',el.querySelector('textarea'))
 }
 qs.push({title,kind,must,opts,...(max?{max}:{})})
 }
 schedule(i,[f.get('day'),name,f.get('kind'),f.get('scope'),f.get('plan').trim(),qs],f,copy,standalone,locked)
 },standalone?'儲存表單':i<0||copy?'發布課程':'儲存課程')
 if(!standalone){
  bindSchedule('course',i,copy)
  const host=$('desk')?.querySelector?.('.sectionEditor')
  if(host)window.studio.mountSections(host,x.sections||[])
 }
 if(editor)editor.rebind=()=>bindLessonDraft(i,copy,standalone,locked,source)
 bindLessonDraft(i,copy,standalone,locked,source)
}
function courseTypeSafe(i){return i<0?'小班課':courseType(i)}
function addResource(){$('resources').insertAdjacentHTML('beforeend',resourceField());$('resources').lastElementChild.querySelector('input').focus()}
function addQ(){
 const list=$('questions')
 if(!list.children.length)$('desk').clearError?.()
 list.insertAdjacentHTML('beforeend',qBox())
 const question=list.lastElementChild
 question.querySelector('.qt').focus({preventScroll:true})
 question.scrollIntoView({block:'center',behavior:'instant'})
}
function surveyFields(i,answers=[]){
 const {anon,once}=meta(i)
 return '<h3>'+esc(db.courses[i][1])+'</h3><p>'+
  (anon?'回覆統計不顯示姓名。':'具名回覆。')+(once?'送出後不得修改。':'可再次修改。')+
  (meta(i).shareResults&&questions(i).some(votingQuestion)?'送出後或截止後可查看選項票數。':'')+'</p>'+statsButton(i)+relationSection('form',i,true)+
  questions(i).map((q,j)=>{
   const limit=q.kind==='複選'&&q.max
   return '<fieldset class="qbox" '+(limit?'data-limit="'+q.max+'" onchange="syncChoices(this)"':'')+' aria-describedby="hint-'+j+'"><legend id="question-'+j+'">'+(j+1)+'．'+esc(q.title)+
    '</legend><small id="hint-'+j+'">'+q.kind+(q.must?' · 必填':' · 選填')+(limit?' · 最多選 '+q.max+' 項':'')+'</small>'+answerInput(q,j,answers[j]||[])+
    (limit?'<p class="choiceProgress" role="status"></p>':'')+'</fieldset>'
  }).join('')
}
const surveyDrafts=new Map()
function survey(i){
 if(!formAccessible(i))return
 if(!auth&&formClosed(i))return readReply(i)
 const qs=questions(i),title=esc(db.courses[i][1]),rows=submissions(i)
 if(auth){
 const eligible=enrolled(i)
 const pending=eligible.filter(u=>!rows.some(r=>r.u===u))
 return pop('表單回覆','<h3>'+title+'</h3><p>已回覆 '+rows.length+' 人 · 尚未填寫 '+pending.length+' 人</p>' +statsButton(i)+relationSection('form',i)+'<details><summary>查看未填名單</summary>'+pending.map(u=>esc(memberName(u))).join('、')+'</details>'+qs.map((q,j)=>'<section class="qbox"><strong>'+(j+1)+'．'+esc(q.title)+'</strong>'+q.opts.map(o=>'<div class="row">'+esc(o)+'<b>'+rows.filter(r=>r.values[j].includes(o)).length+' 票</b></div>').join('')+rows.map(r=>'<p><b>'+(meta(i).anon?'匿名':esc(memberName(r.u)))+'</b>　'+esc(r.values[j].join('、')||'未填')+'</p>').join('')+'</section>').join(''))
 }
 const old=answerOf(i)
 if(old&&meta(i).once)return pop('已送出','<h3>'+title+'</h3>'+statsButton(i)+qs.map((q,j)=>'<p>'+esc(q.title)+' · '+esc(old.values[j].join('、'))+'</p>').join('')+relationSection('form',i))
 const key=JSON.stringify([db.user,i,db.courses[i][1],qs])
 const draft=surveyDrafts.get(key)
 const hint=draft?'已還原未送出的回答。':'關閉視窗後會暫存回答，重新整理後清除。'
 panel('填寫表單','<small class="surveyHint">'+hint+'</small>'+surveyFields(i,draft||old?.values),f=>{
 if(auth||db.signedOut||!formAccessible(i)||formClosed(i))return fail('表單已截止或不在填寫範圍內。')
 const values=qs.map((q,j)=>f.getAll('a'+j).map(x=>x.trim()).filter(Boolean))
 const missing=qs.findIndex((q,j)=>q.must&&!values[j].length)
 if(missing>=0)return fieldError($('desk').querySelector?.('[name=a'+missing+']'),'請回答第 '+(missing+1)+' 題。')
 for(const [j,q] of qs.entries()){
  if(!votingQuestion(q))continue
  const choices=values[j],max=q.kind==='單選'?1:q.max||q.opts.length
  const input=$('desk').querySelector?.('[name=a'+j+']')
  if(choices.length>max)return fieldError(input,'第 '+(j+1)+' 題最多可選 '+max+' 項。')
  if(choices.some(value=>!q.opts.includes(value))||new Set(choices).size!==choices.length)return fieldError(input,'第 '+(j+1)+' 題的選項無效，請重新選擇。')
 }
 const previous=old?.values
 if(old)old.values=values;else db.answers.push({i,u:db.user,values})
 if(!save()){
  if(old)old.values=previous
  else db.answers.pop()
  return fail(services.state.isStale()?staleMessage:'回答尚未儲存，請保留此頁再試一次。')
 }
 surveyDrafts.delete(key)
 const source=detailTrail.at(-1)?.source
 finishCommit('回答已儲存。'+(meta(i).once?'本次回答已鎖定。':'可在截止前修改。'))
 if(source?.startsWith('signup:')&&signupForms(Number(source.slice(7))))return
 if(canSeeResults(i))viewFormStats(i)
 },old?'更新回答':'送出回答','form')
 const form=$('desk')
 for(const box of form.querySelectorAll?.('[data-limit]')||[])syncChoices(box)
 const remember=()=>{
  const data=new FormData(form)
  surveyDrafts.set(key,qs.map((_,j)=>data.getAll('a'+j)))
 }
 form.addEventListener?.('input',remember)
 form.addEventListener?.('change',remember)
}

let lessonDraft=null
function finishLessonDraft(saved=false){
 if(!lessonDraft)return
 const draft=lessonDraft
 lessonDraft=null
 draft.detach()
 if(saved)services.drafts.remove(draft.key)
}
function bindLessonDraft(i,copy,standalone,locked,source){
 finishLessonDraft()
 const form=$('desk')
 if(!form?.elements||!form.querySelector)return
 const storageKey=key+':editor:'+JSON.stringify([db.term,i,copy,standalone,locked,source?.id??db.courses[i]?.[1]])
 const status=$('draftStatus'),hint=$('lessonPreview')
 // Keep the positional list compatible with drafts saved before the practice field.
 const practice=form.elements.practice
 // Preserve the old field order and serialize the radio group as one value.
 const controls=()=>{
  const fixed=['title','day','scope','kind','plan','place','a','b']
  const rest=Array.from(form.querySelectorAll('input,textarea,select')).filter(el=>el!==practice&&el.name!=='tentative'&&!el.closest?.('.relationBox,.relationPicker,[data-template-picker],.scheduleFields,.sectionEditor,.choiceLimit,[name=shareResults]')&&!fixed.includes(el.name))
  return [...fixed.map(name=>form.elements[name]).filter(Boolean),...rest]
 }
 const read=()=>JSON.stringify({
  questions:form.querySelectorAll('.qbox').length,resources:form.querySelectorAll('.resource').length,
  related:Array.from(form.querySelectorAll('[name=courseRelation]:checked'),el=>el.value),
  sections:Array.from(form.querySelectorAll('.lessonSection'),row=>[row.querySelector('input').value,row.querySelector('textarea').value]),
  limits:Array.from(form.querySelectorAll('.choiceLimit'),el=>el.value),shareResults:form.elements.shareResults?.checked,
  version:3,tentative:form.elements.tentative?.value,teacherIds:Array.from(form.querySelectorAll('[name=teacherIds]:checked'),el=>el.value),practice:practice?.value,values:controls().map(el=>el.type==='checkbox'?el.checked:el.value)
 })
 function preview(){
  const resources=form.querySelector('#resourceCount'),questions=form.querySelector('#questionCount')
  if(resources)resources.textContent=form.querySelectorAll('.resource').length+' 筆'
  if(questions&&!locked){
   const count=form.querySelectorAll('.qbox').length
   questions.textContent=count+' 題'
   form.querySelector('#firstChoice').hidden=count>0
  }
  const selected=Array.from(form.querySelectorAll('[name=courseRelation]:checked'))
  const summary=form.querySelector('#relationSummary')
  if(summary){
   form.querySelector('#relationCount').textContent=selected.length+' 項'
   summary.textContent=selected.length?'已選：'+selected.map(el=>el.dataset.caption||el.parentElement.textContent.trim()).join('、'):''
  }
  if(!hint)return
  const {day,a,b}=form.elements
  const issue=validLessonDay(day.value)?timeIssue(a.value,b.value):'請選擇行事曆範圍內的上課日期。'
  hint.hidden=!issue
  hint.textContent=issue
 }
 let prior=read(),existing
 existing=services.drafts.read(storageKey)
 if(existing&&existing!==prior){
  const resume=document.createElement('button')
  resume.type='button';resume.dataset.resume='1';resume.textContent='繼續上次的草稿'
  status.before(resume)
  resume.onclick=()=>{
   try{
    const data=JSON.parse(existing)
    if(!Array.isArray(data.values)||![data.resources,data.questions].every(n=>Number.isInteger(n)&&n>=0&&n<=data.values.length))throw Error()
    if(!locked&&$('questions'))$('questions').innerHTML=Array.from({length:data.questions},()=>qBox()).join('')
    $('resources').innerHTML=Array.from({length:data.resources},()=>resourceField()).join('')
    const host=form.querySelector('.sectionEditor')
    if(host&&Array.isArray(data.sections))window.studio.mountSections(host,data.sections)
    if(form.elements.tentative&&data.tentative!=null)form.elements.tentative.value=data.tentative
    if(practice&&typeof data.practice==='string')practice.value=data.practice
    if(Array.isArray(data.related)){
     setRelations(form,'courseRelation',data.related)
    }
    let missing=''
    if(!data.version)data.values.splice(7,!standalone&&(i<0||copy)?1:0,'19:00','21:00')
    if(!data.version||data.version<3){
     const [name]=data.values.splice(5,standalone?4:1)
     data.teacherIds=db.teachers.filter(t=>t.name===name).map(t=>t.id)
     if(!standalone&&name&&!data.teacherIds.length)missing='名單中找不到「'+name+'」，請重新指定老師。'
    }
    for(const el of form.querySelectorAll('[name=teacherIds]'))el.checked=data.teacherIds?.includes(el.value)
    if(data.teacherIds?.length>form.querySelectorAll('[name=teacherIds]:checked').length)missing='草稿有已停用或找不到的老師，請重新確認。'
    controls().forEach((el,j)=>{
     if(el.disabled)return
     if(el.type==='checkbox')el.checked=data.values[j]===true
     else el.value=data.values[j]??''
    })
    if(form.elements.shareResults)form.elements.shareResults.checked=!!data.shareResults
    form.querySelectorAll('.qbox').forEach((q,j)=>{
     q.querySelector('.choiceLimit').value=data.limits?.[j]??''
     syncQuestion(q)
    })
    form.dispatchEvent?.(new Event('schedule-refresh'))
    preview();prior=read();draft.dirty=true;status.textContent='已還原草稿，尚未發布。'+missing;resume.remove()
   }catch{status.textContent='無法讀取草稿，請重新開啟編輯。'}
  }
 }
 function record(){
  if(lessonDraft!==draft||!form.isConnected)return
  preview()
  const data=read()
  if(data===prior)return
  prior=data;draft.dirty=true
  form.querySelector('[data-resume]')?.remove()
  status.textContent=services.drafts.write(storageKey,data)
   ?'草稿已存於此分頁，尚未發布。'+new Intl.DateTimeFormat('zh-TW',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Taipei'}).format(Date.now()):'無法暫存，請勿關閉編輯視窗。'
 }
 function warn(e){if(draft.dirty&&editor){e.preventDefault();e.returnValue=''}}
 const observer=new MutationObserver(record)
 for(const node of form.querySelectorAll('#questions,#resources'))observer.observe(node,{childList:true})
 const draft=lessonDraft={key:storageKey,dirty:false,detach(){
  observer.disconnect()
  form.removeEventListener('input',record)
  window.removeEventListener('beforeunload',warn)
 }}
 window.addEventListener('beforeunload',warn)
 form.addEventListener('input',record)
 preview()
}
function allowEditorClose(){return !lessonDraft?.dirty}

