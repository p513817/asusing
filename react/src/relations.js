const relationKinds = {course:'課程', event:'活動', poll:'投票', form:'表單'}

function relationItems() {
 const items = new Map()
 function add(kind, index, title, date, group) {
  const key = kind + ':' + index
  items.set(key, {key, kind, index, title, date, group:groupLabel(group)})
 }
 for (const i of ids()) {
  const row = db.courses[i]
  if (canCourse(i)) add('course', i, row[1],row[0],row[3])
  if (questions(i).length && allowed(row[3]) && (auth || (!meta(i).cancel && linkedVisible(i) && (!formClosed(i) || answerOf(i))))) add('form', i, row[1],row[0],row[3])
 }
 for (const row of visibleShows()) add('event', shows.indexOf(row), row[1],row[0],row[2])
 db.polls.forEach((row, i) => { if (canPoll(i)) add('poll', i, row[0],row[4],row[5]) })
 return items
}

function intrinsicRelations() {
 const pairs = []
 shows.forEach((row, i) => {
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

function relationSection(kind, index) {
 const key = kind + ':' + index
 const items = relationItems()
 if (!items.has(key)) return ''
 const links = []
 for (const target of peers([...intrinsicRelations(), ...(db.relations || [])], key)) {
  const item = items.get(target)
  if (item) links.push('<button type="button" onclick="openRelation(\''+target+'\')">'+relationKinds[item.kind]+' · '+esc(item.title)+'</button>')
 }
 if (auth) links.push('<button type="button" onclick="editRelations(\''+key+'\')">管理關聯</button>')
 return links.length ? '<section class="relationList"><h3>相關項目</h3>'+links.join('')+'</section>' : ''
}

function openRelation(key) {
 const item = relationItems().get(key)
 if (!item) return
 const i = item.index
 switch (item.kind) {
  case 'course': return course(i)
  case 'event': return pop(esc(item.title), calendarEvent(shows[i]))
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

function relationPreview(item){
 let details
 if(item.kind==='form')details=questions(item.index).map(q=>q.title)
 else if(item.kind==='poll')details=db.polls[item.index][2]
 else details=[shows[item.index][6]+' – '+shows[item.index][7],shows[item.index][8],shows[item.index][9]]
 return '<details><summary>預覽</summary>'+details.filter(Boolean).map(text=>'<p>'+esc(text)+'</p>').join('')+'</details>'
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
