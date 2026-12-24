function questions(i){return db.courses[i]?.[5]||[]}
function submissions(i){return db.answers.filter(r=>r.i===i)}
function answerOf(i){return submissions(i).find(r=>r.u===db.user)}
function surveyBtn(i){
 const qs=questions(i)
 if(!auth&&qs.length&&formClosed(i))return answerOf(i)?btn('查看我的回答','readReply('+i+')'):'<p>表單未開放</p>'
 if(!auth&&!qs.length)return ''
 return '<div class="survey">'+(qs.length?'<button class="btn" onclick="survey('+i+')">'+(auth?'查看回覆（'+submissions(i).length+'）':answerOf(i)?'查看我的回答':'填寫表單 · '+qs.length+' 題')+'</button>':'')+(auth?'<button onclick="build('+i+')">'+(meta(i).standalone?'編輯表單':'編輯課程')+'</button>':'')+'</div>'
}
function changeQuestion(button,action){
 const box=button.closest('.qbox')
 if(action==='copy'){
  const data={title:box.querySelector('.qt').value,kind:box.querySelector('.qk').value,
   opts:box.querySelector('textarea').value.split('\n'),must:box.querySelector('.must').checked}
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
// Question cards work like Google Forms: only the active card shows options and tools; the others fold to a summary.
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
  '<label>題型<select class="qk" onchange="syncQuestion(this.closest(&quot;fieldset&quot;))">'+['單選','複選','簡答','短文字','日期','連結','下拉','評分'].map(k=>'<option '+(q.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
  '<div class="opts" '+(choice?'':'hidden')+'><label>選項（每行一個）<textarea rows="3" placeholder="選項一&#10;選項二" oninput="syncQuestion(this.closest(&quot;fieldset&quot;))">'+esc(q.opts.join('\n'))+'</textarea></label></div>'+
  '<p class="optSummary" '+(choice&&q.opts.length?'':'hidden')+'>'+esc(q.opts.join('、'))+'</p>'+
  '<div class="qTools"><label class="qMust"><input type="checkbox" class="must" '+(q.must?'checked':'')+'> 必填</label><span class="qActions">'+questionTool('up','上移')+questionTool('down','下移')+questionTool('copy','複製題目')+questionTool('remove','移除題目')+'</span></div></div></fieldset>'
}
// Keep the folded summary and the option box in step with the type and the typed options.
function syncQuestion(box){
 const choice=['單選','複選','下拉'].includes(box.querySelector('.qk').value)
 const opts=box.querySelector('textarea').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 box.querySelector('.opts').hidden=!choice
 const summary=box.querySelector('.optSummary')
 summary.textContent=opts.join('、');summary.hidden=!choice||!opts.length
}
function build(i=-1,copy=false,standalone=false,batch=false){
 if(!auth)return
 const [d,t,kind,g,plan]=db.courses[i]||[taipeiDay(),'','小班課','all','']
 const x=i<0?{}:meta(i)
 standalone=standalone||x.standalone||false
 const locked=!copy&&submissions(i).length>0
 const repeat=!standalone&&(i<0||copy)
 const weeks=repeat?'<div><label for="lessonWeeks">連續週數</label><div class="weekStepper"><button type="button" aria-label="減少一週" onclick="stepWeeks(-1)">−</button>'+
  '<input id="lessonWeeks" name="weeks" type="number" inputmode="numeric" min="1" max="52" required value="'+(batch?4:1)+'">'+
  '<button type="button" aria-label="增加一週" onclick="stepWeeks(1)">＋</button></div></div>':''
 const types=['小班課','大班課'].map(type=>'<label><input type="radio" name="kind" value="'+type+'" '+(courseTypeSafe(i)===type?'checked':'')+'><span>'+type+'</span></label>').join('')
 const links=x.links||[],items=questions(i)
 // Every part of the editor is a visible section; nothing is folded away.
 const section=(title,body,{id='',cls='',hide=false,count=''}={})=>'<section class="editorSection '+cls+'" '+(id?'id="'+id+'" ':'')+(hide?'hidden':'')+'><h3>'+title+count+'</h3>'+body+'</section>'
 const basics=section(standalone?'表單資訊':'基本資訊','<small id="draftStatus" role="status"></small>'+field(standalone?'表單名稱':'課程名稱','title',t,'text','required maxlength="60"')+
  '<div class="lessonPair" '+(standalone?'hidden':'')+'>'+field('上課日期','day',d,'date','required min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'"')+weeks+'</div>'+
  '<div class="lessonPair"><label>群組<select name="scope">'+scopeOpts(g)+'</select></label>'+
  '<fieldset class="lessonKinds" '+(standalone?'hidden':'')+'><legend>課程類型</legend><div>'+types+'</div></fieldset></div>'+
  '<div '+(standalone?'hidden':'')+'><div class="lessonPair">'+field('老師','teacher',x.teacher||demoConfig.teacher)+field('教室','place',i<0?demoConfig.room:defaultRoom(i))+'</div>'+
  (standalone?'':'<div id="lessonPreview" role="status"></div>')+'</div>')
 const content=section('課程內容','<label>課綱<textarea name="plan" rows="3" placeholder="留空套用預設課綱">'+esc(plan||'')+'</textarea></label>'+
  '<label>回家作業<textarea name="practice" rows="3" placeholder="留空套用預設作業">'+esc(x.practice||'')+'</textarea></label>',{hide:standalone})
 const resources=section('課程資源','<div id="resources">'+links.map(resourceField).join('')+'</div><button type="button" class="addQ" onclick="addResource()">＋ 新增資源</button>',{hide:standalone,count:'<span id="resourceCount" class="count">'+links.length+' 筆</span>'})
 const related=standalone?'':section('相關項目','<p>連結既有的活動、表單或投票，取消連結只會移除關聯。連結既有表單會共用同一份回覆。</p>'+relationBox('course:'+i,'courseRelation')+'<p id="relationSummary" aria-live="polite"></p>',{id:'courseRelations',count:'<span id="relationCount" class="count">'+(i<0?0:peers(db.relations||[],'course:'+i).size)+' 項</span>'})
 const assessment=!standalone?'':section('表單題目',formSettings({...x,lock:locked})+
  (locked?'<p>已有回覆，保留原始題目。可在課程頁查看統計。</p>':'<div id="questions">'+items.map(qBox).join('')+'</div><button type="button" class="addQ" onclick="addQ()">＋ 新增問題</button>'),{cls:'wide',count:'<span id="questionCount" class="count">'+items.length+' 題</span>'})
 editorPage(batch?'批次排課':standalone?'表單設計':copy?'複製課程':i<0?'新增課程':'編輯課程',basics+content+resources+related+assessment,f=>{
 // Courses no longer own questions; linked forms carry them. Keep any legacy rows untouched.
 const qs=locked||!standalone?(copy?[]:questions(i)):[]
 if(!locked&&standalone)for(const el of $('questions').children){
 const title=el.querySelector('.qt').value.trim(),kind=el.querySelector('.qk').value,must=el.querySelector('.must').checked
 const opts=kind==='評分'?['1','2','3','4','5']:!['單選','複選','下拉'].includes(kind)?[]:el.querySelector('textarea').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(!title||['單選','複選','下拉'].includes(kind)&&(opts.length<2||opts.length!==new Set(opts).size))return fail('第 '+(qs.length+1)+' 題需要題目及至少兩個不同的選項。')
 qs.push({title,kind,must,opts})
 }
 const name=f.get('title').trim()
 if(!name)return fail('請輸入課程名稱')
 schedule(i,[f.get('day'),name,f.get('kind'),f.get('scope'),f.get('plan').trim(),qs],f,copy,standalone,locked)
 },standalone?'儲存表單':i<0||copy?'發布課程':'儲存課程')
 if(editor)editor.rebind=()=>bindLessonDraft(i,copy,standalone,locked)
 bindLessonDraft(i,copy,standalone,locked)
}
function stepWeeks(delta){
 const input=$('desk').elements.weeks
 input.value=Math.min(52,Math.max(1,(Number(input.value)||1)+delta))
 input.dispatchEvent(new Event('input',{bubbles:true}))
}
function courseTypeSafe(i){return i<0?'小班課':courseType(i)}
function addResource(){$('resources').insertAdjacentHTML('beforeend',resourceField());$('resources').lastElementChild.querySelector('input').focus()}
function addQ(){
 const list=$('questions')
 list.insertAdjacentHTML('beforeend',qBox())
 const question=list.lastElementChild
 question.scrollIntoView({block:'center',behavior:'instant'})
 question.querySelector('.qt').focus()
}
function surveyFields(i,answers=[]){
 const {anon,once}=meta(i)
 return relationSection('form',i)+'<h3>'+esc(db.courses[i][1])+'</h3><p>'+
  (anon?'回覆統計不顯示姓名。':'具名回覆。')+(once?'送出後不得修改。':'可再次修改。')+'</p>'+
  questions(i).map((q,j)=>'<fieldset class="qbox"><legend>'+(j+1)+'．'+esc(q.title)+
   '</legend><small>'+q.kind+(q.must?' · 必填':' · 選填')+'</small>'+answerInput(q,j,answers[j]||[])+'</fieldset>').join('')
}
function survey(i){
 if(!db.courses[i]||!allowed(db.courses[i][3])||(!auth&&(formClosed(i)||!linkedVisible(i))))return
 const qs=questions(i),title=esc(db.courses[i][1]),related=relationSection('form',i),rows=submissions(i)
 if(auth){
 const eligible=enrolled(i)
 const pending=eligible.filter(u=>!rows.some(r=>r.u===u))
 return pop('表單回覆',related+'<h3>'+title+'</h3><p>已回覆 '+rows.length+' 人 · 尚未填寫 '+pending.length+' 人</p><details><summary>查看未填名單</summary>'+pending.map(u=>esc(memberName(u))).join('、')+'</details>'+qs.map((q,j)=>'<section class="qbox"><strong>'+(j+1)+'．'+esc(q.title)+'</strong>'+q.opts.map(o=>'<div class="row">'+esc(o)+'<b>'+rows.filter(r=>r.values[j].includes(o)).length+' 票</b></div>').join('')+rows.map(r=>'<p><b>'+(meta(i).anon?'匿名':esc(memberName(r.u)))+'</b>　'+esc(r.values[j].join('、')||'未填')+'</p>').join('')+'</section>').join(''))
 }
 const old=answerOf(i)
 if(old&&meta(i).once)return pop('已送出',related+qs.map((q,j)=>'<p>'+esc(q.title)+' · '+esc(old.values[j].join('、'))+'</p>').join(''))
 panel('填寫表單',surveyFields(i,old?.values),f=>{
 if(formClosed(i))return fail('表單已截止')
 const values=qs.map((q,j)=>f.getAll('a'+j).map(x=>x.trim()).filter(Boolean))
 const missing=qs.findIndex((q,j)=>q.must&&!values[j].length)
 if(missing>=0)return fail('請回答第 '+(missing+1)+' 題。')
 if(old)old.values=values;else db.answers.push({i,u:db.user,values})
 const pos=$('rail')?.scrollLeft
 commit('回答已儲存。'+(meta(i).once?'本次回答已鎖定。':'可在截止前修改。'))
 restoreRail(pos)
 },old?'更新回答':'送出回答')
}

let lessonDraft=null
function finishLessonDraft(saved=false){
 if(!lessonDraft)return
 const draft=lessonDraft
 lessonDraft=null
 draft.detach()
 if(saved)services.drafts.remove(draft.key)
}
function bindLessonDraft(i,copy,standalone,locked){
 finishLessonDraft()
 const form=$('desk')
 if(!form?.elements||!form.querySelector)return
 const storageKey=key+':editor:'+JSON.stringify([db.term,i,copy,standalone,locked,db.courses[i]?.[1]])
 const status=$('draftStatus'),hint=$('lessonPreview')
 // Keep the positional list compatible with drafts saved before the practice field.
 const practice=form.elements.practice
 // Preserve the old field order and serialize the radio group as one value.
 const controls=()=>{
  const fixed=['title','day','scope','kind','plan','teacher','place','weeks']
  const rest=Array.from(form.querySelectorAll('input,textarea,select')).filter(el=>el!==practice&&!el.closest?.('.relationBox,.relationPicker,[data-template-picker]')&&!fixed.includes(el.name))
  return [...fixed.map(name=>form.elements[name]).filter(Boolean),...rest]
 }
 const read=()=>JSON.stringify({
  questions:form.querySelectorAll('.qbox').length,resources:form.querySelectorAll('.resource').length,
  related:Array.from(form.querySelectorAll('[name=courseRelation]:checked'),el=>el.value),
  practice:practice?.value,values:controls().map(el=>el.type==='checkbox'?el.checked:el.value)
 })
 function preview(){
  const resources=form.querySelector('#resourceCount'),questions=form.querySelector('#questionCount')
  if(resources)resources.textContent=form.querySelectorAll('.resource').length+' 筆'
  if(questions&&!locked)questions.textContent=form.querySelectorAll('.qbox').length+' 題'
  const selected=Array.from(form.querySelectorAll('[name=courseRelation]:checked'))
  const summary=form.querySelector('#relationSummary')
  if(summary){
   form.querySelector('#relationCount').textContent=selected.length+' 項'
   const count=Number(form.elements.weeks?.value||1)
   summary.textContent=selected.length?(count>1?'以下項目將連結到全部 '+count+' 堂課：':'已選：')+selected.map(el=>el.dataset.caption||el.parentElement.textContent.trim()).join('、'):''
  }
  if(!hint)return
  const weeks=form.elements.weeks,count=weeks?Number(weeks.value):1
  const dates=lessonDates(form.elements.day.value,count)
  const submit=form.querySelector('[type=submit]')
  if(weeks){
   submit.textContent=dates.length>1?'發布 '+dates.length+' 堂課程':'發布課程'
   const buttons=weeks.parentElement.querySelectorAll('button')
   buttons[0].disabled=count<=1
   buttons[1].disabled=count>=52
  }
  hint.classList.toggle('invalid',!dates.length)
  if(!dates.length){
   hint.textContent='請選擇 1 至 52 週，日期須在 '+demoConfig.calendar.start+' 至 '+demoConfig.calendar.end+' 之間。'
   return
  }
  const weekday='日一二三四五六'[new Date(dates[0]).getUTCDay()]
  hint.textContent=(dates.length>1?'每週'+weekday+' · 共 '+count+' 堂':dates[0].replaceAll('-','/')+'（'+weekday+'）')+' · 19:00 – 21:00'
  if(dates.length>1){
   const list=document.createElement('div')
   list.className='lessonDates'
   for(const date of dates){
    const chip=document.createElement('time')
    chip.dateTime=date
    chip.textContent=date.slice(0,4)===dates[0].slice(0,4)?date.slice(5).replace('-','/'):date.replaceAll('-','/')
    const conflict=ids().some(j=>(j!==i||copy)&&!meta(j).standalone&&!meta(j).cancel&&db.courses[j][0]===date&&defaultRoom(j)===form.elements.place.value.trim())
    if(conflict)chip.textContent+=' · 同教室已有課程'
    list.append(chip)
   }
   hint.append(list)
  }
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
    if(practice&&typeof data.practice==='string')practice.value=data.practice
    if(Array.isArray(data.related)){
     setRelations(form,'courseRelation',data.related)
    }
    controls().forEach((el,j)=>{
     if(el.disabled)return
     if(el.type==='checkbox')el.checked=data.values[j]===true
     else el.value=data.values[j]??''
    })
    for(const q of form.querySelectorAll('.qbox'))q.querySelector('.opts').hidden=!['單選','複選','下拉'].includes(q.querySelector('.qk').value)
    preview();prior=read();draft.dirty=true;status.textContent='已還原草稿，尚未發布。';resume.remove()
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
function allowEditorClose(){
 if(!lessonDraft?.dirty)return true
 return window.confirm('變更尚未發布。確定離開編輯？')
}

