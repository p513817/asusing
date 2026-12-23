function groupLabel(id){return !id||id==='all'?'全社':db.labels[db.codes.indexOf(id)]||'已刪除群組'}
function memberName(u){return db.nick.find(x=>x[0]===u)?.[1]||u}
function groupOpts(v){return db.labels.map((n,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+esc(n)+'</option>').join('')}
function scopeOpts(v){return '<option value="all">全社</option>'+db.codes.map((g,j)=>'<option value="'+g+'" '+(g===v?'selected':'')+'>'+esc(db.labels[j])+'</option>').join('')}
let flowTimer
const flowTweens=new WeakMap()
function flowAnimate(node){
 if(!node||!window.gsap?.from)return
 flowTweens.get(node)?.revert()
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 if(media.matches)return
 let tween
 const clear=()=>{media.removeEventListener?.('change',stop);flowTweens.delete(node)}
 const stop=()=>{tween?.revert();clear()}
 try{
  tween=window.gsap.from(node,{opacity:0,y:5,ease:'power3.out',
   duration:.18,overwrite:'auto',
   clearProps:'opacity,transform',onComplete:clear,onInterrupt:clear})
  flowTweens.set(node,tween)
  media.addEventListener?.('change',stop)
  return tween
 }catch{clear()}
}
function flowNotice(text,error=false,success=false){
 if(!document.createElement||!document.body.append)return
 let node=$('flowNotice')
 if(!node){
  node=document.createElement('div')
  node.id='flowNotice'
  document.body.append(node)
 }
 clearTimeout(flowTimer)
 node.hidden=false
 node.className=error?'flowError':success?'flowSuccess':''
 node.setAttribute('role',error?'alert':'status')
 node.textContent=text
 flowAnimate(node)
 if(!error)flowTimer=setTimeout(()=>{node.hidden=true},3400)
 else {
  const close=document.createElement('button')
  close.type='button';close.textContent='關閉提示';close.onclick=()=>{node.hidden=true}
  node.append(close)
 }
}
function fail(t){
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
function commit(msg){
 if(!save()){
  if(pendingAdminEdit){
   restoreClubState(pendingAdminEdit.data)
   activeGroup=pendingAdminEdit.group
   const warning='儲存失敗，原有資料已保留。請再試一次。'
   if(modal.open&&$('err'))return fail(warning)
   return flowNotice(warning,true)
  }
  modal.close();render()
  return pop('儲存提醒','目前瀏覽器不支援儲存，重新整理將會遺失變更。')
 }
 modal.close();render()
 flowNotice(msg||'變更已儲存',false,true)
}
function panel(title,body,submit,button='儲存'){
 pop(title,'<form id="desk">'+body+'<div class="editorFooter"><p id="err" role="alert" class="feedback"></p><button class="btn" type="submit">'+button+'</button></div></form>')
 modal.scrollTop=0
 if(auth)modal.className="editor"
 $('desk').onsubmit=e=>{
  e.preventDefault()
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
 panel(i<0?'新增群組':'編輯群組','<label>群組名稱<input name="name" required maxlength="24" value="'+esc(label)+'"></label>',f=>{
 const n=f.get('name').trim()
 if(!n||n==='全社'||db.labels.some((l,j)=>j!==i&&l===n))return fail('請使用未重複的群組名稱')
 if(i<0){db.labels.push(n);db.codes.push('g'+db.serial++);db.groups.push([]);activeGroup=-1}else db.labels[i]=n
 commit()
 })
}
// Same header contract as every other admin page: title left, actions right, primary action last.
function rosterHeading(){
 return adminHeading('群組管理',btn('批次新增學員','bulkAdd()')+'<button id="bulk" disabled onclick="batchEdit()">編輯已選學員</button>'+btn('＋ 新增群組','manageGroup()','btn'))
}
function updateCount(){
 const n=document.querySelectorAll('.pick:checked').length
 $('bulk').disabled=!n;$('bulk').textContent='編輯已選學員（'+n+'）'
 for(const box of document.querySelectorAll('.pickAll')){
 const inputs=[...box.closest('article').querySelectorAll('.pick')]
 box.checked=inputs.every(x=>x.checked);box.indeterminate=!box.checked&&inputs.some(x=>x.checked)
 }
}
function markGroup(b){for(const el of b.closest('article').querySelectorAll('.pick'))el.checked=b.checked;updateCount()}
function groups(){
 return (auth?rosterHeading():heading('GROUPS','我的分組'))+'<div class="actions staff groupTabs" role="group" aria-label="群組篩選">'+['全部',...db.labels].map((n,i)=>'<button class="'+(activeGroup===i-1?'selected':'')+'" onclick="activeGroup='+(i-1)+';render()">'+esc(n)+'</button>').join('')+'</div><div class="roster">'+db.groups.map((g,i)=>activeGroup<0||activeGroup===i?'<article><h3>'+esc(db.labels[i])+' · '+g.length+' 人'+(!auth&&g.includes(db.user)?'　我的班級':'')+'</h3>'+(auth?'<div class="flex teamtools"><label><input type="checkbox" class="pickAll" '+(!g.length?'disabled':'')+' onchange="markGroup(this)"> 全選</label><div><button onclick="manageGroup('+i+')">編輯</button><button onclick="manageGroup('+i+',true)">刪除</button></div></div>':'')+g.map((u,j)=>'<div class="row">'+(auth?'<input type="checkbox" class="pick" aria-label="選取 '+esc(u)+'" value="'+esc(u)+'" onchange="updateCount()">':'')+'<b class="initial">'+esc(memberName(u)[0])+'</b><strong>'+esc(memberName(u))+(auth&&u!==memberName(u)?'<br><small>'+esc(u)+'</small>':'')+'</strong>'+(j===0?'<span>班長</span>':'')+(!auth&&db.user===u?'<span class="tag">我</span>':'')+'</div>').join('')+'</article>':'').join('')+'</div>'
}
async function readRoster(input){
 const file=input.files[0];if(!auth||!file)return
 const rows=(await file.text()).replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split(',').map(v=>v.trim().replace(/^"|"$/g,'').replaceAll('""','"')))
 if(rows[0]?.[0]==='帳號')rows.shift()
 if(!input.isConnected)return
 $('desk').elements.names.value=rows.map(parts=>parts.join(',')).join('\n')
 previewRoster($('desk').elements.names)
}
function previewRoster(input){
 const rows=input.value.split(/\r?\n/).filter(line=>line.trim())
 const preview=$('rosterPreview')
 preview.textContent=rows.length?'預計新增 '+rows.length+' 人 · '+rows.slice(0,5).map(line=>line.split(/[,，\t]/)[0].trim()).join('、')+(rows.length>5?'…':''):''
}
function bulkAdd(){
 if(!auth)return
 panel('批次新增學員','<label>加入群組<select name="group">'+groupOpts(activeGroup)+'</select></label><label>匯入 CSV（帳號、顯示名稱）<input type="file" accept=".csv,text/csv" onchange="readRoster(this)"></label><label>每行一位，填入帳號或「帳號,顯示名稱」<textarea rows="6" name="names" oninput="previewRoster(this)" required placeholder="Luna,小月&#10;Kei,小圭"></textarea></label><small>示範帳密相同，請使用虛構帳號。</small><p id="rosterPreview" role="status"></p>',f=>{
 const seen=new Set([services.auth.reservedUser.toLowerCase(),...db.retired.map(x=>x.toLowerCase()),...db.groups.flat().map(x=>x.toLowerCase())]),list=[]
 for(const [index,line] of f.get('names').split(/\r?\n/).entries()){
 if(!line.trim())continue
 const [u,name,...rest]=line.split(/[,，\t]/).map(x=>x.trim())
 if(!/^[\p{L}][\p{L}\p{N} ._-]{0,39}$/u.test(u)||rest.length||name?.length>40||seen.has(u.toLowerCase()))return fail('第 '+(index+1)+' 列帳號重複或格式錯誤：'+line)
 seen.add(u.toLowerCase());list.push([u,name||u])
 }
 if(!list.length)return fail('請填寫學員資料')
 activeGroup=+f.get('group');db.groups[activeGroup].push(...list.map(x=>x[0]));db.nick.push(...list);commit('已新增 '+list.length+' 位學員。')
 })
}
function batchEdit(){
 if(!auth)return
 const users=selected()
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
 activeGroup=-1;commit()
 })
}

