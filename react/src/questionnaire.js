function questions(i){return db.courses[i]?.[5]||[]}
function submissions(i){return db.answers.filter(r=>r.i===i)}
function answerOf(i){return submissions(i).find(r=>r.u===db.user)}
function surveyBtn(i){
 const qs=questions(i)
 if(!auth&&qs.length&&formClosed(i))return answerOf(i)?btn('查看我的回答','readReply('+i+')'):'<p>表單未開放</p>'
 if(!auth&&!qs.length)return ''
 return '<div class="survey">'+(qs.length?'<button class="btn" onclick="survey('+i+')">'+(auth?'查看回覆（'+submissions(i).length+'）':answerOf(i)?'查看我的回答':'填寫表單 · '+qs.length+' 題')+'</button>':'')+(auth?'<button onclick="build('+i+')">編輯課程與表單</button>':'')+'</div>'
}
function qBox(q={title:'',kind:'單選',opts:[],must:true}){
 return '<fieldset class="qbox"><legend>問題</legend><div class="questionFields"><label>題目<input class="qt" required maxlength="150" value="'+esc(q.title)+'"></label><label>題型<select class="qk" onchange="this.closest(&quot;fieldset&quot;).querySelector(&quot;.opts&quot;).hidden=![&quot;單選&quot;,&quot;複選&quot;,&quot;下拉&quot;].includes(this.value)">'+['單選','複選','簡答','短文字','日期','連結','下拉','評分'].map(k=>'<option '+(q.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><div class="opts" '+(!['單選','複選','下拉'].includes(q.kind)?'hidden':'')+'><label>選項（每行一個）<textarea rows="2" placeholder="選項一&#10;選項二">'+esc(q.opts.join('\n'))+'</textarea></label></div><div class="flex"><label><input type="checkbox" class="must" '+(q.must?'checked':'')+'> 必填</label><button type="button" onclick="this.closest(&quot;fieldset&quot;).remove()">移除題目</button></div></div></fieldset>'
}
function build(i=-1,copy=false,standalone=false,batch=false){
 if(!auth)return
 const [d,t,kind,g,plan]=db.courses[i]||[taipeiDay(),'','小班課','all','']
 const x=i<0?{}:meta(i)
 standalone=standalone||x.standalone||false
 const locked=!copy&&submissions(i).length>0
 panel(batch?'批次排課':standalone?'表單設計':copy?'複製課程':i<0?'新增課程':'編輯課程','<small id="draftStatus" role="status"></small><label>名稱<input required maxlength="60" name="title" value="'+esc(t)+'"></label><label '+(standalone?'hidden':'')+'>日期<input required type="date" name="day" min="'+demoConfig.calendar.start+'" max="'+demoConfig.calendar.end+'" value="'+d+'"></label><label>群組<select name="scope">'+scopeOpts(g)+'</select></label><div '+(standalone?'hidden':'')+'><label>課程類型<select name="kind"><option>小班課</option><option '+(courseTypeSafe(i)==='大班課'?'selected':'')+'>大班課</option></select></label><label>課綱<textarea name="plan" placeholder="留空套用預設課綱">'+esc(plan||'')+'</textarea></label>'+
  '<label>回家作業<textarea name="practice" rows="2" placeholder="留空套用預設作業">'+esc(x.practice||'')+'</textarea></label>'+
  '<small>上課時間 19:00 – 21:00</small>'+field('老師','teacher',x.teacher||demoConfig.teacher)+field('教室','place',i<0?demoConfig.room:defaultRoom(i))+(!standalone&&(i<0||copy)?field('連續週數','weeks',batch?4:1,'number','min="1" max="52" required')+'<p id="lessonPreview" role="status"></p>':'')+'<h3>課程資源</h3><div id="resources">'+(x.links||[]).map(resourceField).join('')+'</div><button type="button" class="addQ" onclick="addResource()">＋ 新增資源</button></div><h3>表單題目</h3>'+formSettings({...x,lock:locked})+(locked?'<p>已有回覆，保留原始題目。可在課程頁查看統計。</p>':'<div id="questions">'+questions(i).map(qBox).join('')+'</div><button type="button" class="addQ" onclick="addQ()">＋ 新增問題</button>'),f=>{
 const qs=locked?questions(i):[]
 if(!locked)for(const el of $('questions').children){
 const title=el.querySelector('.qt').value.trim(),kind=el.querySelector('.qk').value,must=el.querySelector('.must').checked
 const opts=kind==='評分'?['1','2','3','4','5']:!['單選','複選','下拉'].includes(kind)?[]:el.querySelector('textarea').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(!title||['單選','複選','下拉'].includes(kind)&&(opts.length<2||opts.length!==new Set(opts).size))return fail('第 '+(qs.length+1)+' 題需要題目及至少兩個不同的選項。')
 qs.push({title,kind,must,opts})
 }
 const name=f.get('title').trim()
 if(!name)return fail('請輸入課程名稱')
 schedule(i,[f.get('day'),name,f.get('kind'),f.get('scope'),f.get('plan').trim(),qs],f,copy,standalone,locked)
 },standalone?'儲存表單':i<0||copy?'發布課程':'儲存課程')
 bindLessonDraft(i,copy,standalone,locked)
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
function survey(i){
 if(!db.courses[i]||!allowed(db.courses[i][3])||(!auth&&formClosed(i)))return
 const qs=questions(i),title=esc(db.courses[i][1]),rows=submissions(i)
 if(auth){
 const eligible=enrolled(i)
 const pending=eligible.filter(u=>!rows.some(r=>r.u===u))
 return pop('表單回覆','<h3>'+title+'</h3><p>已回覆 '+rows.length+' 人 · 尚未填寫 '+pending.length+' 人</p><details><summary>查看未填名單</summary>'+pending.map(u=>esc(memberName(u))).join('、')+'</details>'+qs.map((q,j)=>'<section class="qbox"><strong>'+(j+1)+'．'+esc(q.title)+'</strong>'+q.opts.map(o=>'<div class="row">'+esc(o)+'<b>'+rows.filter(r=>r.values[j].includes(o)).length+' 票</b></div>').join('')+rows.map(r=>'<p><b>'+(meta(i).anon?'匿名':esc(memberName(r.u)))+'</b>　'+esc(r.values[j].join('、')||'未填')+'</p>').join('')+'</section>').join(''))
 }
 const old=answerOf(i)
 if(old&&meta(i).once)return pop('已送出',qs.map((q,j)=>'<p>'+esc(q.title)+' · '+esc(old.values[j].join('、'))+'</p>').join(''))
 panel('填寫表單','<h3>'+title+'</h3><p>'+(meta(i).anon?'回覆統計不顯示姓名。':'具名回覆。')+(meta(i).once?'送出後不得修改。':'可再次修改。')+'</p>'+qs.map((q,j)=>{
 const a=old?.values[j]||[]
 return '<fieldset class="qbox"><legend>'+(j+1)+'．'+esc(q.title)+'</legend><small>'+q.kind+(q.must?' · 必填':' · 選填')+'</small>'+answerInput(q,j,a)+'</fieldset>'
 }).join(''),f=>{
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
 const controls=()=>Array.from(form.querySelectorAll('input,textarea,select')).filter(el=>el!==practice)
 const read=()=>JSON.stringify({
  questions:form.querySelectorAll('.qbox').length,resources:form.querySelectorAll('.resource').length,
  practice:practice?.value,values:controls().map(el=>el.type==='checkbox'?el.checked:el.value)
 })
 function preview(){
  if(!hint)return
  const dates=lessonDates(form.elements.day.value,Number(form.elements.weeks?.value||1))
  hint.textContent=!dates.length?'請檢查日期與週數。':dates.length===1?'上課日期 '+dates[0]:
   '共 '+dates.length+' 堂 · 每週'+'日一二三四五六'[new Date(dates[0]).getUTCDay()]+' · '+dates[0]+' 至 '+dates.at(-1)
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
    if(!locked)$('questions').innerHTML=Array.from({length:data.questions},()=>qBox()).join('')
    $('resources').innerHTML=Array.from({length:data.resources},()=>resourceField()).join('')
    if(practice&&typeof data.practice==='string')practice.value=data.practice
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
   ?'草稿已存於此分頁，尚未發布。':'無法暫存，請勿關閉編輯視窗。'
 }
 function warn(e){if(draft.dirty&&modal.open){e.preventDefault();e.returnValue=''}}
 const observer=new MutationObserver(record)
 for(const node of form.querySelectorAll('#questions,#resources'))observer.observe(node,{childList:true})
 const draft=lessonDraft={key:storageKey,dirty:false,detach(){
  observer.disconnect()
  form.removeEventListener('input',record)
  window.removeEventListener('beforeunload',warn)
  modal.removeEventListener('close',closed)
 }}
 function closed(){if(!modal.open&&lessonDraft===draft)finishLessonDraft()}
 modal.addEventListener('close',closed)
 window.addEventListener('beforeunload',warn)
 form.addEventListener('input',record)
 preview()
}
function allowEditorClose(){
 if(!lessonDraft?.dirty||!modal.querySelector?.('#draftStatus'))return true
 return window.confirm('變更尚未發布。確定離開編輯？')
}

