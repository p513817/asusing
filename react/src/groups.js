function groupLabel(id){return !id||id==='all'?'全社':db.labels[db.codes.indexOf(id)]||'已刪除群組'}
function memberName(u){
 const name=db.nick.find(x=>x[0]===u)?.[1]||u
 return name===u&&u?.includes('@')?'未設定姓名':name
}
function groupOpts(v){return db.labels.map((n,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+esc(n)+'</option>').join('')}
function scopeOpts(v){return '<option value="all">全社</option>'+db.codes.map((g,j)=>'<option value="'+g+'" '+(g===v?'selected':'')+'>'+esc(db.labels[j])+'</option>').join('')}
const flowTweens=new WeakMap()
function flowAnimate(node,{fadeOnly=false}={}){
 if(!node||!window.gsap?.from)return
 flowTweens.get(node)?.revert()
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 if(media.matches)return
 let tween
 const clear=()=>{media.removeEventListener?.('change',stop);flowTweens.delete(node)}
 const stop=()=>{tween?.revert();clear()}
 try{
  const entrance=fadeOnly?{opacity:.72,duration:.2}:{opacity:0,y:5,duration:.18}
  tween=window.gsap.from(node,{...entrance,ease:'power3.out',overwrite:'auto',
   clearProps:'opacity,transform',onComplete:clear,onInterrupt:clear})
  flowTweens.set(node,tween)
  media.addEventListener?.('change',stop)
  return tween
 }catch{clear()}
}
function flowNotice(text,error=false,success=false,action=null,saved=null){
 if(saved&&window.studio?.gridActions?.saved?.(saved.label,saved.keys))return
 window.studio?.showNotice?.(text,error?'error':success?'success':'info',action)
}
function editorError(name,message,index=0){
 const field=$('desk').querySelectorAll?.('[name="'+name+'"]')[index]
 return fieldError(field,message)
}
// Route native constraints through the same feedback as cross-field validation.
function bindEditorValidation(form){
 form.addEventListener?.('invalid',event=>{
  event.preventDefault()
  const field=event.target
  if(field!==form.querySelector('input:invalid,textarea:invalid,select:invalid'))return
  const {name,validity}=field
  const label=field.labels?.[0]?.firstChild?.textContent.trim()||'此欄位'
  const index=Array.from(form.querySelectorAll('[name="'+name+'"]')).indexOf(field)+1
  let message='請填寫'+label+'。'
  if(name==='opts')message='請至少填寫 2 個選項，每行一個。'
  else if(name==='max')message='每人可選項數須為 1 以上的整數。'
  else if(field.matches('.choiceLimit'))message='複選上限須為正整數，留空則不限。'
  else if(name==='names')message='請輸入學員帳號，每行一位。'
  else if(name==='q')message='請填寫投票問題。'
  else if(name==='name')message='請填寫'+(form.elements.d?'活動名稱':'群組名稱')+'。'
  else if(name==='t')message='請填寫公告標題。'
  else if(name==='b'&&!field.matches('[data-time]'))message='請填寫公告內容。'
  else if(field.matches('.qt'))message='請填寫第 '+(Array.from(form.querySelectorAll('.qt')).indexOf(field)+1)+' 題的題目。'
  else if(name==='resourceName')message='請填寫第 '+index+' 筆資源的名稱。'
  else if(name==='resourceUrl')message='第 '+index+' 筆資源請填寫完整的 HTTP 或 HTTPS 連結。'
  else if(name==='sectionTitle'||name==='sectionBody')message='請填寫第 '+index+' 段教材的'+label+'。'
  else if(field.matches('[data-date]')){
   const range=field.min&&field.max?'（'+field.min+' 至 '+field.max+'）':field.min?'（'+field.min+' 起）':''
   message='請選擇有效的'+label+range+'。'
  }else if(field.matches('[data-time]'))message='請選擇有效的'+label+'，例如 19:00。'
  else if(!validity.valueMissing)message=field.validationMessage
  fieldError(field,message)
 },true)
}
function fieldError(field,message,related){
 if(!field?.closest||!field.form)return fail(message)
 const form=field.form
 const box=field.closest('.qbox')||field.closest('label')||field.parentElement
 form.clearError?.()
 const notify=form.classList.contains('editorPage')||!!form.querySelector('[data-notice-host]')
 const dismiss=notify&&window.studio?.showNotice?.(message,'warning')
 const note=document.createElement('p')
 note.className='fieldError'
 note.id=form.id+'-fieldError'
 const hint=field.getAttribute('aria-describedby')
 if(!notify)note.setAttribute('role','alert')
 note.textContent=message
 box.append(note)
 field.setAttribute('aria-invalid','true')
 field.setAttribute('aria-describedby',[hint,note.id].filter(Boolean).join(' '))
 const clear=()=>{
  if(dismiss)dismiss()
  note.remove()
  field.removeAttribute('aria-invalid')
  if(hint)field.setAttribute('aria-describedby',hint)
  else field.removeAttribute('aria-describedby')
  if(form.clearError===clear)delete form.clearError
  box.removeEventListener('input',clear)
  box.removeEventListener('change',clear)
  related?.removeEventListener('input',clear)
 }
 form.clearError=clear
 box.addEventListener('input',clear)
 box.addEventListener('change',clear)
 related?.addEventListener('input',clear)
 field.focus({preventScroll:true})
 field.scrollIntoView({block:'center'})
}
function fail(t){
 const form=$('desk')
 if(form?.classList?.contains('editorPage')||form?.querySelector?.('[data-notice-host]')){
  form.clearError?.()
  form.clearError=window.studio.showNotice(t,'error')
  return
 }
 const err=$('err')
 err.textContent=t
 err.scrollIntoView?.({block:'nearest'})
 flowAnimate(err)
}
// Preserve the shared events array used by the calendar and activity modules.
function restoreClubState(serialized){
 const state=JSON.parse(serialized)
 shows.splice(0,shows.length,...state.events)
 state.events=shows
 Object.assign(db,state)
}
let pendingAdminEdit=null
function runAdminEdit(change){
 const original={data:JSON.stringify(db),group:activeGroup}
 pendingAdminEdit=original
 try{change()}finally{pendingAdminEdit=null}
}
function commit(msg,{undo=null,saved=null}={}){
 if(!save()){
  if(pendingAdminEdit){
   restoreClubState(pendingAdminEdit.data)
   activeGroup=pendingAdminEdit.group
   const warning=services.state.isStale()?staleMessage:'儲存失敗，原有資料已保留。請再試一次。'
   if((modal.open||editor)&&$('err'))return fail(warning)
   return flowNotice(warning,true)
  }
  resetEditors();modal.close();render()
  return pop('儲存提醒','目前瀏覽器不支援儲存，重新整理將會遺失變更。')
 }
 finishCommit(msg,undo,saved)
 return true
}
function finishCommit(msg,undo=null,saved=null){
 const back=editor?.scroll,nested=editorStack.length>0
 editor=null;modal.close()
 if(nested)resumeEditor()
 else{render();if(back!=null)app.scrollTop=back}
 const after=JSON.stringify(db)
 flowNotice(msg||'變更已儲存',false,true,undo&&{label:'復原',run:()=>undoEdit({...undo,after})},nested?null:saved)
}
// Apply a reversible admin edit at once and offer an undo in the toast.
function undoable(msg,change){
 if(!auth)return
 const before=JSON.stringify(db),group=activeGroup
 runAdminEdit(()=>{change();commit(msg,{undo:{before,group}})})
}
// Undo only while nothing else changed since the edit, so later work is never rolled back by accident.
function undoEdit(snap){
 if(!auth)return
 if(JSON.stringify(db)!==snap.after)return flowNotice('資料已再次變更，無法復原。',true)
 const current=JSON.stringify(db),group=activeGroup
 restoreClubState(snap.before);activeGroup=snap.group
 if(!save()){restoreClubState(current);activeGroup=group;return flowNotice('無法復原，原有資料已保留。',true)}
 render();flowNotice('已復原',false,true)
}
// Create and edit flows are full admin pages, not a side drawer. Short confirmations still use panel().
function resetEditors(){
 finishLessonDraft()
 editor=null
 editorStack.length=0
}
function editorSection(title,body,{id='',cls='',hide=false,count=''}={}){
 return '<section class="editorSection'+(cls?' '+cls:'')+'"'+(id?' id="'+id+'"':'')+(hide?' hidden':'')+'><h3>'+esc(title)+count+'</h3>'+body+'</section>'
}
function editorPage(title,body,submit,button='儲存'){
 if(!auth)return
 if(modal.open)modal.close()
 editor={title,body,button,scroll:app.scrollTop||0,dirty:false,page}
 render()
 const form=$('desk'),state=editor
 bindEditorValidation(form)
 form.onsubmit=e=>{
  e.preventDefault()
  if(editor!==state||state.confirming||form.isConnected===false||form.querySelector?.('[aria-busy=true][type=submit]'))return
  form.clearError?.()
  const data=new FormData(e.target)
  const publish=()=>{
   if(auth&&editor===state&&form.isConnected!==false)runAdminEdit(()=>submit(data))
  }
  const warnings=state.check?.(data)
  if(warnings?.length){
   state.confirming=true
   return window.studio.confirmConflicts(warnings,publish,state.button,()=>{state.confirming=false})
  }
  publish()
 }
 form.addEventListener?.('input',()=>{state.dirty=true})
 markEditorChips()
 app.scrollTop=0
 window.scrollTo?.(0,0)
 if(document.documentElement?.hasAttribute?.('data-pointer'))app.focus?.({preventScroll:true})
 else form.querySelector?.('input:not([hidden]):not([type=hidden]),textarea,select')?.focus?.({preventScroll:true})
}
function markEditorChips(){
 if(typeof markPrimary!=='function')return
 for(const box of app.querySelectorAll?.('.relationBox')||[])markPrimary(box)
}
function editorHtml(){
 return '<form id="desk" class="editorPage">'+editor.body+
  '<div class="editorFooter"><p id="err" role="alert" class="feedback"></p><button type="button" onclick="closeEditor()">取消</button><button class="btn" type="submit">'+esc(editor.button)+'</button></div></form>'
}
// Ask before dropping typed-in work; returns true when the editor page may be left.
// all=true abandons every parent editor too (navigating elsewhere).
function leaveEditor(all,resume){
 if(!editor)return true
 const current=editor
 const discard=()=>{
  $('desk')?.clearError?.()
  editor=null
  finishLessonDraft?.()
  if(all)editorStack.length=0
 }
 if(editor.dirty||!allowEditorClose()||(all&&editorStack.some(e=>e.dirty))){
  const prompt=current.courseFiles?
   {title:'放棄這次匯入？',body:'課程和老師尚未新增。離開後要重新選檔，已調整的群組和老師也會清除。',cancel:'繼續匯入',label:'放棄匯入'}:
   {title:'放棄未儲存的變更？',body:'離開後，這次編輯的內容將會遺失。',cancel:'繼續編輯',label:'放棄變更'}
  window.studio.confirmAction(prompt,()=>{
   if(editor!==current)return
   discard()
   resume()
  })
  return false
 }
 discard()
 return true
}
function closeEditor(){
 const nested=editorStack.length>0,back=editor?.scroll||0
 if(!leaveEditor(false,()=>returnToParent(nested,back)))return
 returnToParent(nested,back)
}
function returnToParent(nested,back){
 if(nested)return resumeEditor()
 render()
 app.scrollTop=back
}
// Create something from inside an editor (for example a new form while editing a course). The parent keeps its
// live form node, so nothing typed is lost; when the child saves or is cancelled the parent comes back.
function openChildEditor(open,kind){
 if(!editor)return open()
 editor.wantKind=kind
 editor.node=$('desk')
 editor.before=new Set(relationItems().keys())
 editorStack.push(editor)
 editor=null
 open()
}
function resumeEditor(){
 const parent=editorStack.pop()
 if(!parent)return render()
 editor=parent;page=parent.page
 render()
 const fresh=$('desk')
 if(parent.node&&fresh?.replaceWith)fresh.replaceWith(parent.node)
 const form=parent.node||fresh
 const box=form?.querySelector?.('.relationBox')
 if(box&&parent.wantKind&&typeof linkNewRelated==='function')linkNewRelated(box,parent.wantKind,parent.before)
 parent.rebind?.()
 form.dispatchEvent?.(new Event('schedule-refresh'))
 markEditorChips()
 app.scrollTop=parent.scroll||0
}
function panelBody(body,button,detail=''){
 if(detail)body='<div class="dayContent">'+body+'</div>'
 return '<form id="desk">'+body+'<div class="editorFooter"><p id="err" role="alert" class="feedback"></p><button class="btn" type="submit">'+button+'</button></div></form>'
}
function panel(title,body,submit,button='儲存',detail=''){
 pop(title,panelBody(body,button,detail),null,{detail})
 modal.scrollTop=0
 if(auth)modal.className="editor"
 const form=$('desk')
 form.onsubmit=e=>{
  e.preventDefault()
  if(!modal.open||form.isConnected===false||modal.contains?.(form)===false)return
  const data=new FormData(e.target)
  if(auth)runAdminEdit(()=>submit(data))
  else submit(data)
 }
}
function manageGroup(i=-1,remove=false){
 if(!auth)return
 const label=db.labels[i]||''
 if(remove){
 if(db.groups.length<2)return pop('無法刪除','請至少保留一個群組。')
 const dest=db.labels.map((n,k)=>i===k?'':'<option value="'+k+'">'+esc(n)+'</option>').join('')
 return panel('刪除群組','<p>刪除「'+esc(label)+'」前，請選擇接收 '+db.groups[i].length+' 位學員、課程、表單與專屬活動的群組。此操作無法復原。</p><label>移轉至<select name="dest">'+dest+'</select></label>',f=>{
 const j=+f.get('dest'),a=db.codes[i],b=db.codes[j]
 if(i===j||!b)return fail('請選擇其他群組')
 db.groups[j].push(...db.groups[i])
 for(const c of db.courses)if(c[3]===a)c[3]=b
 for(const p of db.polls)if(p[5]===a)p[5]=b
 for(const s of shows)if(s[2]===a){s[2]=b;}
 for(const list of [db.groups,db.codes,db.labels])list.splice(i,1)
 activeGroup=-1;commit()
 },'確認移轉並刪除')
 }
 const first=i<0&&!db.groups.length
 panel(first?'建立第一個群組':i<0?'新增群組':'重新命名群組','<div popover="manual" data-notice-host></div><label>群組名稱<input name="name" required maxlength="24" value="'+esc(label)+'"></label>',f=>{
 const n=f.get('name').trim()
 if(!n)return editorError('name','請填寫群組名稱。')
 if(n==='全社')return editorError('name','「全社」是保留名稱，請改用其他群組名稱。')
 if(db.labels.some((l,j)=>j!==i&&l===n))return editorError('name','已有同名群組，請改用其他名稱。')
 if(i<0){db.labels.push(n);db.codes.push('g'+db.serial++);db.groups.push([]);activeGroup=db.groups.length-1}else db.labels[i]=n
 if(commit()===true&&first)bulkAdd()
 },first?'儲存並新增學員':'儲存')
 bindEditorValidation($('desk'))
}
function parseRoster(text){
 const reserved=[services.auth.reservedUser,...db.retired,...db.groups.flat()]
 const seen=new Set(reserved.map(u=>u.toLowerCase())),list=[]
 let start=0
 for(const [index,line] of text.split('\n').entries()){
  if(line.trim()){
   const [u,name,...rest]=line.split(/[,，\t]/).map(x=>x.trim())
   const issue=rest.length?'每列只能填帳號和顯示名稱':
    !/^[\p{L}][\p{L}\p{N} ._-]{0,39}$/u.test(u)?'帳號須以文字開頭，最多 40 字':
    seen.has(u.toLowerCase())?'帳號重複或已保留，請更換帳號':
    name?.length>40?'顯示名稱最多 40 字':''
   if(issue)return {error:'第 '+(index+1)+' 列，'+issue+'。',start,end:start+line.length}
   seen.add(u.toLowerCase())
   list.push([u,name||u])
  }
  start+=line.length+1
 }
 return {list}
}
function previewRoster(input){
 const {list,error}=parseRoster(input.value)
 const preview=$('rosterPreview')
 preview.classList.toggle('invalidRoster',!!error)
 preview.textContent=error||(list.length?'預計新增 '+list.length+' 人 · '+list.slice(0,5).map(([u])=>u).join('、')+(list.length>5?'…':''):'')
}
function bulkAdd(){
 if(!db.groups.length)return manageGroup()
 if(!auth)return
 editorPage('批次新增學員','<section class="editorSection wide"><h3>學員資料</h3><label>加入群組<select name="group">'+groupOpts(activeGroup)+'</select></label><label>每行一位，可直接貼上帳號與顯示名稱兩欄<textarea rows="6" name="names" aria-describedby="rosterPreview" oninput="previewRoster(this)" required placeholder="Luna,小月&#10;Kei,小圭"></textarea></label><small>示範帳密相同，請使用虛構帳號。</small><p id="rosterPreview" role="status"></p></section>',f=>{
 const {list,error,start,end}=parseRoster(f.get('names'))
 const input=$('desk').elements?.names
 if(error||!list.length){
  fieldError(input,error||'請填寫學員資料')
  if(error)input?.setSelectionRange(start,end)
  return
 }
 activeGroup=+f.get('group');db.groups[activeGroup].push(...list.map(x=>x[0]));db.nick.push(...list);commit('已新增 '+list.length+' 位學員。',{saved:{label:'學員',keys:list.map(([u])=>u)}})
 },'新增學員')
}
function batchEdit(users=selected()){
 if(!auth)return
 if(!users.length)return pop('請先勾選學員','')
 panel('編輯 '+users.length+' 位學員','<label>統一轉組<select name="dest"><option value="">維持原群組</option>'+groupOpts(-1)+'</select></label><p>可修改顯示名稱，登入帳號保持不變。</p>'+users.map((u,j)=>'<label>'+esc(u)+'<input name="n'+j+'" required maxlength="40" value="'+esc(memberName(u))+'"></label>').join(''),f=>{
 const values=users.map((u,j)=>[u,f.get('n'+j).trim()])
 if(values.some(x=>!x[1]))return fail('姓名不能空白')
 db.nick=db.nick.filter(x=>!users.includes(x[0])).concat(values)
 const dest=f.get('dest')
 if(dest!==''){
 db.groups=db.groups.map((g,i)=>i===+dest?g:g.filter(u=>!users.includes(u)))
 for(const u of users)if(!db.groups[+dest].includes(u))db.groups[+dest].push(u)
 }
 if(dest!==''&&activeGroup!==+dest)activeGroup=-1
 commit('學員資料已儲存',{saved:{label:'學員',keys:users}})
 })
}

