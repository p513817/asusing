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
function formsPage(){
 const list=ids().filter(i=>questions(i).length&&allowed(db.courses[i][3])&&!meta(i).cancel)
 return adminHeading(auth?'表單管理':'我的表單',auth?btn('＋ 獨立表單','build(-1,false,true)','btn'):'')+table(auth?[pickHead,'表單','對象','期限','狀態','操作']:['表單','對象','期限','狀態','操作'],list.map(i=>{
 const a=meta(i),t=db.courses[i][1],state=formClosed(i)?'未開放':auth?submissions(i).length+' 份 · 待填 '+missing(i).length:answerOf(i)?'已填寫':'待填寫'
 const row=[esc(t),badge(db.courses[i][3]),a.until||'不限',state,auth?btn('查看回覆','survey('+i+')')+btn('編輯','build('+i+')'):formClosed(i)?'—':btn(answerOf(i)?'查看回答':'填寫','survey('+i+')','btn')]
 return auth?[pickCell(t,i),...row]:row
 }),auth?list.map(i=>openCall('form',i)):null)+(auth?bulkBar('forms',[['複製','copyForm','','one'],['匯出回覆','exportForm','','one'],['刪除所選','removeForms','removeSelected']]):'')
}
function copyForm(list){build(list[0],true)}
function exportForm(list){exportAnswers(list[0])}
function dropForm(i){db.answers=db.answers.filter(x=>x.i!==i);db.courses[i][5]=[];db.relations=(db.relations||[]).filter(pair=>!pair.includes('form:'+i));if(meta(i).standalone)meta(i).removed=true}
function removeForms(list){
 const replies=list.reduce((n,i)=>n+submissions(i).length,0),kept=list.some(i=>!meta(i).standalone)
 ask('移除 '+list.length+' 份表單',nameList(list,i=>db.courses[i][1])+'。將移除題目與 '+replies+' 份回覆。'+(kept?'課程問卷的原課程會保留。':''),()=>{for(const i of list)dropForm(i)},'確認移除')
}
function exportAnswers(i){csv('課程回覆',[['填寫人',...questions(i).map(q=>q.title)],...submissions(i).map(r=>[meta(i).anon?'匿名':memberName(r.u),...r.values.map(v=>v.join('、'))])])}
function formSettings(x){
 return '<fieldset class="formSettings"><legend>開放時間與填寫設定</legend>'+field('開始日','start',x.start,'date')+field('截止日（含當天）','until',x.until,'date')+'<label><input type="checkbox" name="once" '+(x.once?'checked':'')+'> 送出後鎖定回答</label><label><input type="checkbox" name="anon" '+(x.anon?'checked':'')+' '+(x.lock?'disabled':'')+'> 統計及匯出隱藏姓名</label></fieldset>'
}
function validLessonDay(value){
 return typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&
  new Date(value).toISOString().slice(0,10)===value&&value>=demoConfig.calendar.start&&value<=demoConfig.calendar.end
}
function lessonDates(date,count){
 if(!validLessonDay(date)||!Number.isInteger(count)||count<1||count>52)return []
 const dates=Array.from({length:count},(_,j)=>new Date(Date.parse(date)+j*604800000).toISOString().slice(0,10))
 return dates.at(-1)>demoConfig.calendar.end?[]:dates
}
function schedule(i,row,f,copy,standalone,locked){
 const links=readResources(f)
 if(links.some(([n,u])=>!n||!linkSafe(u)))return fail('請填寫完整資源名稱及 HTTP 或 HTTPS 連結。')
 const start=f.get('start'),until=f.get('until')
 if(start&&until&&start>until)return fail('截止日需晚於或等於開始日')
 if(standalone&&!row[5].length)return fail('請至少新增一道題目')
 if(!auth)return
 const count=standalone||i>=0&&!copy?1:Number(f.get('weeks')||1)
 const dates=lessonDates(row[0],count)
 if(!dates.length)return fail('請選擇 1 至 52 週，所有日期須在行事曆範圍內。')
 const previous={courses:db.courses.slice(),details:{...db.details},relations:db.relations}
 const targets=f.getAll('courseRelation')
 dates.forEach((d,k)=>{
 const idx=i<0||copy?db.courses.length:i
 db.courses[idx]=[d,...row.slice(1)]
 const shift=date=>date?new Date(Date.parse(date)+k*604800000).toISOString().slice(0,10):''
 db.details[idx]={...db.details[idx],links,standalone,practice:f.get('practice')?.trim()||'',start:shift(start),until:shift(until),once:!!f.get('once'),anon:locked?meta(i).anon:!!f.get('anon'),teacher:f.get('teacher')?.trim()||demoConfig.teacher,place:f.get('place')?.trim()||demoConfig.room}
 if(!standalone&&(targets.length||peers(db.relations||[],'course:'+idx).size))replaceRelations('course:'+idx,targets)
 })
 if(!save()){
  db.courses=previous.courses
  db.details=previous.details
  db.relations=previous.relations
  return fail('儲存失敗，請保留此頁再試一次。')
 }
 finishLessonDraft(true)
 const nested=editorStack.length>0
 day=row[0];m=monthIndex(day)
 if(!nested)page=standalone?9:7
 editor=null;modal.close()
 if(nested)resumeEditor();else render()
 flowNotice(standalone?'表單已儲存':i>=0&&!copy?'課程已更新':'已發布 '+count+' 堂課')
}
function answerInput(q,j,a){
 const id='a'+j,attr=' aria-label="回答第 '+(j+1)+' 題" name="'+id+'"'
 if(q.kind==='下拉'||q.kind==='評分')return '<select '+attr+'><option value="">請選擇</option>'+q.opts.map(o=>'<option '+(a.includes(o)?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>'
 if(['日期','連結','短文字'].includes(q.kind))return '<input type="'+(q.kind==='日期'?'date':q.kind==='連結'?'url':'text')+'" '+attr+' value="'+esc(a[0]||'')+'">'
 if(q.kind==='簡答')return '<textarea '+attr+' maxlength="1000">'+esc(a[0]||'')+'</textarea>'
 return q.opts.map(o=>'<label class="option"><input name="'+id+'" type="'+(q.kind==='單選'?'radio':'checkbox')+'" value="'+esc(o)+'" '+(a.includes(o)?'checked':'')+'>'+esc(o)+'</label>').join('')
}


function previewQuestions(i){
 if(!auth || !questions(i).length)return
 const fields=questions(i).map((q,j)=>'<fieldset><legend>'+esc(q.title)+(q.must?' · 必填':'')+'</legend>'+answerInput(q,j,[])+'</fieldset>').join('')
 pop(esc(db.courses[i][1]),fields)
}
