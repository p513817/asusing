const relationKinds = {course:'課程', event:'活動', poll:'投票', form:'表單'}

// Only prune deleted targets, never items hidden by role, group, or deadline.
function pruneDeletedLinks(state){
 const removed=new Set()
 state.courses.forEach((course,i)=>{
  if(state.details[i]?.removed)removed.add('course:'+i)
  if(state.details[i]?.removed||!course[5]?.length)removed.add('form:'+i)
 })
 state.polls.forEach((poll,i)=>{if(poll[8])removed.add('poll:'+i)})
 state.events.forEach((event,i)=>{
  if(Number.isInteger(event[11])&&removed.has('form:'+event[11]))event[11]=null
  if(Number.isInteger(event[3])&&state.polls[event[3]]?.[8])event[3]=null
  if(!event[10])return
  removed.add('event:'+i)
  // Retain the archived event's scope so its poll and form don't become public.
  if(Number.isInteger(event[3]))removed.add('poll:'+event[3])
 })
 state.relations=(state.relations||[]).filter(pair=>!pair.some(key=>removed.has(key)))
 for(const notice of state.news)if(removed.has(notice[5]))notice[5]=''
}

function deletionImpact(kind,list){
 const keys=new Set(list.map(i=>kind+':'+i))
 const items=relationItems(),affected=new Set()
 for(const [a,b] of [...intrinsicRelations(),...db.relations]){
  const other=keys.has(a)?b:keys.has(b)?a:null
  const item=items.get(other)
  if(item&&!keys.has(other))affected.add(relationKinds[item.kind]+'「'+item.title+'」')
 }
 for(const notice of db.news)if(keys.has(notice[5]))affected.add('公告「'+notice[2]+'」')
 return affected.size?'\n將解除與下列項目的連結：'+[...affected].join('、')+'。':''
}

function relationItems() {
 const items = new Map()
 function add(kind, index, title, date, group) {
  const key = kind + ':' + index
  items.set(key, {key, kind, index, title, date, group:groupLabel(group)})
 }
 for (const i of ids()) {
  const row = db.courses[i]
  if (canCourse(i)) add('course', i, row[1],row[0],row[3])
  if (formAccessible(i)) add('form', i, row[1],row[0],row[3])
 }
 for (const row of visibleShows()) add('event', shows.indexOf(row), row[1],row[0],row[2])
 db.polls.forEach((row, i) => { if (canPoll(i)) add('poll', i, row[0],row[4],row[5]) })
 return items
}

function intrinsicRelations() {
 const pairs = []
 shows.forEach((row, i) => {
  if(row[10])return
  if (Number.isInteger(row[3])) pairs.push(['event:'+i, 'poll:'+row[3]])
  if (Number.isInteger(row[11])) pairs.push(['event:'+i, 'form:'+row[11]])
 })
 for (const i of ids()) {
  if (!meta(i).standalone && questions(i).length) pairs.push(['course:'+i, 'form:'+i])
 }
 return pairs
}

function peers(pairs, key) {
 return new Set(pairs.filter(pair => pair.includes(key)).map(pair => pair.find(value => value !== key)))
}

function relationLink(item,source) {
 const {kind,index:i,title,date,group}=item
 let context=[date,group].filter(Boolean).join(' · ')
 let action=''
 let run="openRelation('"+item.key+"')"
 if(kind==='poll'){
  context=ended(i)?'已截止':voted(i)?'已投票':deadlineFor(i)?deadlineFor(i).slice(5).replace('-','/')+' 截止':'開放中'
  action=actionFor(i)
  run='openPoll('+i+')'
 }else if(kind==='form'){
  const filled=!auth&&answerOf(i),until=meta(i).until
  context=filled?'已填寫':until?until.slice(5).replace('-','/')+' 截止':questions(i).length+' 題'
  action=auth?'查看回覆（'+submissions(i).length+'）':filled?'查看我的回答':formClosed(i)?'查看投票統計':'填寫表單'
  run=(!auth&&formClosed(i)?'readReply(':'survey(')+i+')'
 }
 return '<button type="button" class="relationLink" data-source="'+source+'" data-target="'+item.key+'" onclick="'+run+'">'+
  '<span><small>'+relationKinds[kind]+(context?' · '+esc(context):'')+'</small><strong>'+esc(title)+'</strong></span>'+
  (action?'<b>'+esc(action)+'</b>':'<i aria-hidden="true">›</i>')+'</button>'
}

function relationSection(kind, index, compact=false) {
 const key = kind + ':' + index
 const items = relationItems()
 if (!items.has(key)) return ''
 // Intrinsic links come first. A manually attached copy must not add a second action.
 const links=[]
 for(const target of peers([...intrinsicRelations(), ...(db.relations || [])],key)){
  const item=items.get(target)
  if(item)links.push(relationLink(item,key))
 }
 if(!links.length&&!auth)return ''
 const manage=auth?'<button type="button" onclick="editRelations(\''+key+'\')">管理關聯</button>':''
 if(compact&&!auth&&links.length>1){
  return '<details class="relationList"><summary>相關項目 · '+links.length+'</summary>'+links.join('')+'</details>'
 }
 const more=links.length>3?'<details><summary>其他 '+(links.length-3)+' 項</summary>'+links.slice(3).join('')+'</details>':''
 return '<section class="relationList"><div class="relationHeading"><h3>相關項目'+
  (links.length?' · '+links.length:'')+'</h3>'+manage+'</div>'+links.slice(0,3).join('')+more+'</section>'
}

function openRelation(key) {
 const item = relationItems().get(key)
 if (!item) return
 const i = item.index
 switch (item.kind) {
  case 'course': return course(i)
  case 'event': return openEventDetails(shows[i])
  case 'poll': return openPoll(i)
  case 'form': return !auth && formClosed(i) ? readReply(i) : survey(i)
 }
}

function relationFields(key, field='related') {
 const items=relationItems()
 const kind=key.split(':')[0]
 const fixed=peers(intrinsicRelations(),key)
 const selected=peers(db.relations||[],key)
 const courseEditor=field==='courseRelation'
 const choices=[...items.values()].filter(item=>item.kind!==kind&&!(courseEditor&&fixed.has(item.key)))
 const sections=new Map()
 for(const item of choices){
  const locked=fixed.has(item.key)
  const checked=locked||selected.has(item.key)
  const section=checked?'已選項目':relationKinds[item.kind]
  if(!sections.has(section))sections.set(section,[])
  const caption=[relationKinds[item.kind],item.title,item.date,item.group].filter(Boolean).join(' · ')
  const option='<label><input type="checkbox" name="'+field+'" value="'+item.key+'" '+(checked?'checked ':'')+(locked?'disabled':'')+'> '+esc(caption)+(locked?'（原設定）':'')+'</label>'
  const preview=courseEditor?relationPreview(item):''
  sections.get(section).push('<div data-relation-option>'+option+preview+'</div>')
 }
 const groups=['已選項目',...Object.values(relationKinds)].filter(label=>sections.has(label))
 return '<div class="relationPicker"><label>搜尋相關項目<input type="search" placeholder="名稱、日期、群組或 @關鍵字" oninput="filterRelationChoices(this)"></label>'+groups.map(label=>'<fieldset><legend>'+label+'</legend>'+sections.get(label).join('')+'</fieldset>').join('')+'<p role="status" hidden>沒有符合的項目</p></div>'
}

// Editor pages show linked items as chips; each kind opens a table dialog to choose from or to create one.
function relationCaption(item){return [item.title,item.date,item.group].filter(Boolean).join(' · ')}
function relationChip(item,field){
 const standalone=item.kind==='form'&&meta(item.index).standalone?' data-standalone="1"':''
 return '<span class="relationChip" data-kind="'+item.kind+'"'+standalone+'><span>'+esc(relationKinds[item.kind]+' · '+relationCaption(item))+'</span>'+
  '<input type="checkbox" name="'+field+'" value="'+item.key+'" data-caption="'+esc(relationKinds[item.kind]+' · '+item.title)+'" checked hidden>'+
  '<button type="button" aria-label="移除 '+esc(item.title)+'" onclick="removeRelation(this)">×</button></span>'
}
// Course and event editors share this component. An event's primary poll and linked form show up as ordinary chips.
function relationGroup(kind){return kind==='poll'?'form':kind}
function relationBox(key,field){
 const items=relationItems(),kind=key.split(':')[0]
 const fixed=peers(intrinsicRelations(),key),selected=peers(db.relations||[],key),courseEditor=field==='courseRelation'
 const linked=[...new Set([...(kind==='event'?fixed:[]),...selected])].map(k=>items.get(k)).filter(item=>item&&item.kind!==kind&&!(courseEditor&&fixed.has(item.key)))
 const count=k=>linked.filter(item=>relationGroup(item.kind)===k).length
 return '<div class="relationBox" data-key="'+key+'" data-field="'+field+'"'+(kind==='event'?' data-primary="1"':'')+'><div class="relationChips" aria-live="polite">'+linked.map(item=>relationChip(item,field)).join('')+'</div>'+
  '<div class="relationActions">'+Object.keys(relationKinds).filter(k=>k!==kind&&k!=='poll').map(k=>'<button type="button" onclick="openRelationDialog(this,&quot;'+k+'&quot;)">＋ '+relationKinds[k]+'<span data-count="'+k+'">'+(count(k)?' · '+count(k):'')+'</span></button>').join('')+'</div></div>'
}
function relationValues(box){return Array.from(box.querySelectorAll('.relationChip input:checked'),x=>x.value)}
// In an event editor the first poll is its primary poll and the first standalone form its linked form.
function markPrimary(box){
 if(!box.dataset.primary)return
 for(const tag of Array.from(box.querySelectorAll('.primaryTag')))tag.remove()
 for(const chip of [box.querySelector('.relationChip[data-kind="poll"]'),box.querySelector('.relationChip[data-kind="form"][data-standalone]')]){
  chip?.querySelector('span').insertAdjacentHTML('afterend','<em class="primaryTag">'+(chip.dataset.kind==='poll'?'主要投票':'連結表單')+'</em>')
 }
}
function refreshRelationBox(box){
 for(const span of box.querySelectorAll('[data-count]')){
  const n=Array.from(box.querySelectorAll('.relationChip')).filter(chip=>relationGroup(chip.dataset.kind)===span.dataset.count).length
  span.textContent=n?' · '+n:''
 }
 markPrimary(box)
 box.closest('form')?.dispatchEvent(new Event('input',{bubbles:true}))
}
function setRelationChips(box,kind,values){
 const items=relationItems()
 for(const chip of Array.from(box.querySelectorAll('.relationChip')))if(relationGroup(chip.dataset.kind)===kind)chip.remove()
 box.querySelector('.relationChips').insertAdjacentHTML('beforeend',values.filter(v=>items.has(v)).map(v=>relationChip(items.get(v),box.dataset.field)).join(''))
 refreshRelationBox(box)
}
// Draft restore: rebuild the chips of every kind from saved keys.
function setRelations(form,field,values){
 const box=form.querySelector('.relationBox[data-field="'+field+'"]')
 if(!box)return
 for(const k of new Set(Object.keys(relationKinds).map(relationGroup)))setRelationChips(box,k,values.filter(v=>relationGroup(v.split(':')[0])===k))
}
function removeRelation(button){
 const box=button.closest('.relationBox')
 button.closest('.relationChip').remove()
 refreshRelationBox(box)
}
function searchableItems(label,head,rows){
 return '<div class="tools memberSearch"><input type="search" aria-label="搜尋'+label+'" placeholder="搜尋名稱、日期或群組" oninput="findRelations(this.value)"></div>'+
  '<p id="relationEmpty" class="flowEmpty" role="status"'+(rows.length?' hidden':'')+'>'+(rows.length?'沒有符合的項目。':'目前沒有可選的'+esc(label)+'。')+'</p>'+(rows.length?table(head,rows):'')
}
function pickSchedule(date){
 if(!auth||!validLessonDay(date))return
 const items=[...relationItems().values()].filter(item=>item.kind==='event'||item.kind==='course'&&!meta(item.index).cancel)
 const rows=items.sort((a,b)=>a.date.localeCompare(b.date)).map(item=>{
  const action=copy=>'scheduleFrom(&quot;'+item.key+'&quot;,&quot;'+date+'&quot;,'+copy+')'
  return [esc(item.title),relationKinds[item.kind],esc(item.date),esc(item.group),
   btn('複製',action(true))+(item.date===date?'':btn('改期',action(false)))]
 })
 pop('排至 '+esc(date.replaceAll('-','/')),'<p>複製會建立新排程，改期會調整原排程。確認內容並儲存後才生效。</p>'+
  searchableItems('排程',['名稱','類型','日期','群組','操作'],rows))
 modal.className='wide schedulePicker'
}
function scheduleFrom(key,date,copy){
 if(!auth||!validLessonDay(date))return
 const item=relationItems().get(key)
 if(item?.kind==='course'&&!meta(item.index).cancel)build(item.index,copy,false,date)
 if(item?.kind==='event')eventEdit(item.index,date,copy)
}
let relationPick=null
function relationRowBoxes(){return Array.from(modal.querySelectorAll('.pickRel'))}
function openRelationDialog(button,kind){
 const box=button.closest('.relationBox'),key=box.dataset.key
 const fixed=peers(intrinsicRelations(),key),chosen=new Set(relationValues(box)),courseEditor=box.dataset.field==='courseRelation'
 const list=[...relationItems().values()].filter(item=>relationGroup(item.kind)===kind&&!(courseEditor&&fixed.has(item.key)))
 relationPick={box,kind}
 const head=['<label class="pickTarget"><input type="checkbox" class="pickAllRel" aria-label="全選" onchange="relationAll(this)"></label>','名稱','日期','群組']
 const rows=list.map(item=>['<label class="pickTarget"><input type="checkbox" class="pickRel" aria-label="選取 '+esc(item.title)+'" value="'+item.key+'" '+(chosen.has(item.key)?'checked':'')+' onchange="relationChange()"></label>',
  esc(item.title)+(item.kind==='poll'?'（舊投票）':'')+(courseEditor?relationPreview(item):''),esc(item.date||'—'),esc(item.group||'—')])
 pop('選擇'+relationKinds[kind],searchableItems(relationKinds[kind],head,rows)+
  '<div class="relationDialogFooter"><button id="createRelated" type="button" onclick="newRelated(&quot;'+kind+'&quot;)">＋ 新增'+relationKinds[kind]+'</button><span id="relationTotal" role="status"></span><button type="button" onclick="studioMotion.dismiss()">取消</button><button type="button" class="btn" onclick="applyRelationPick()">完成</button></div>')
 modal.className='wide'
 relationChange()
}
function relationChange(){
 const {marked,hidden}=syncSelection(relationRowBoxes(),modal.querySelector('.pickAllRel'))
 modal.querySelector('#relationTotal').textContent='已選 '+marked.length+' 項'+(hidden?'（含未顯示 '+hidden+' 項）':'')
}
function relationAll(head){
 for(const x of relationRowBoxes())if(!x.closest('tr').hidden)x.checked=head.checked
 relationChange()
}
function findRelations(q){
 const needle=q.trim().replace(/^[@＠]/,'').trim().toLocaleLowerCase()
 let matches=0
 for(const tr of modal.querySelectorAll('.sheet tbody tr')){
  tr.hidden=!tr.textContent.toLocaleLowerCase().includes(needle)
  if(!tr.hidden)matches++
 }
 modal.querySelector('#relationEmpty').hidden=matches>0
 const create=modal.querySelector('#createRelated')
 if(create&&relationPick){
  const name=q.trim().replace(/^[@＠]/,'').trim()
  create.textContent=name?'＋ 建立「'+name+'」':'＋ 新增'+relationKinds[relationPick.kind]
 }
 if(modal.querySelector('.pickAllRel'))relationChange()
}
function applyRelationPick(){
 if(!relationPick?.box.isConnected)return modal.close()
 setRelationChips(relationPick.box,relationPick.kind,relationRowBoxes().filter(x=>x.checked).map(x=>x.value))
 relationPick=null
 modal.close()
}
// Jump to the creation page for the missing item; the parent editor returns afterwards with the new item linked.
function newRelated(kind){
 const pick=relationPick
 const name=modal.querySelector('input[type=search]')?.value.trim().replace(/^[@＠]/,'').trim()
 if(!pick?.box.isConnected)return modal.close()
 setRelationChips(pick.box,pick.kind,relationRowBoxes().filter(x=>x.checked).map(x=>x.value))
 relationPick=null
 modal.close()
 openChildEditor({course:()=>build(),event:()=>eventEdit(),form:()=>build(-1,false,true)}[kind],kind)
 const field=$('desk')?.querySelector('[name="'+({event:'name'}[kind]||'title')+'"]')
 if(field&&name){
  field.value=name
  field.dispatchEvent(new Event('input',{bubbles:true}))
  field.focus()
 }
}
function linkNewRelated(box,kind,before){
 const added=[...relationItems().values()].filter(item=>item.kind===kind&&!before.has(item.key)).map(item=>item.key)
 if(!added.length)return
 setRelationChips(box,kind,[...relationValues(box).filter(v=>relationGroup(v.split(':')[0])===kind),...added])
 box.querySelector('.pendingRelation')?.remove()
 box.insertAdjacentHTML('beforeend','<p class="pendingRelation" role="status">'+relationKinds[kind]+'已建立，儲存此頁後才會連結。</p>')
}

function relationPreview(item){
 let details
 if(item.kind==='form')details=questions(item.index).map(q=>q.title)
 else if(item.kind==='poll')details=db.polls[item.index][2]
 else details=[shows[item.index][6]+' – '+shows[item.index][7],shows[item.index][8],shows[item.index][9]]
 return '<small class="relationPreview">'+details.filter(Boolean).map(esc).join('、')+'</small>'
}

function filterRelationChoices(input){
 const root=input.closest('.relationPicker')
 const query=input.value.trim().replace(/^[@＠]/,'').trim().toLocaleLowerCase()
 let matches=0
 for(const group of root.querySelectorAll('fieldset')){
  let count=0
  for(const label of group.querySelectorAll('[data-relation-option]')){
   label.hidden=!label.querySelector('label').textContent.toLocaleLowerCase().includes(query)
   if(!label.hidden)count++
  }
  group.hidden=!count
  matches+=count
 }
 root.querySelector('[role=status]').hidden=matches>0
}

function replaceRelations(key, targets) {
 const items=relationItems()
 if(!auth || !items.has(key))return
 const fixed=peers(intrinsicRelations(),key)
 const kept=(db.relations||[]).filter(pair=>!pair.includes(key))
 for(const target of new Set(targets)){
  if(items.has(target)&&items.get(target).kind!==items.get(key).kind&&!fixed.has(target))kept.push([key,target])
 }
 db.relations=kept
}

function editRelations(key) {
 const item=relationItems().get(key)
 if(!auth || !item)return
 panel('管理關聯','<h3>'+esc(item.title)+'</h3>'+relationFields(key),data=>{
  replaceRelations(key,data.getAll('related'))
  commit('關聯已儲存')
 })
}
