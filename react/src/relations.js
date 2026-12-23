const relationKinds = {course:'課程', event:'活動', poll:'投票', form:'表單'}

function relationItems() {
 const items = new Map()
 function add(kind, index, title) {
  const key = kind + ':' + index
  items.set(key, {key, kind, index, title})
 }
 for (const i of ids()) {
  const row = db.courses[i]
  if (canCourse(i)) add('course', i, row[1])
  if (questions(i).length && allowed(row[3]) && (auth || (!meta(i).cancel && linkedVisible(i) && (!formClosed(i) || answerOf(i))))) add('form', i, row[1])
 }
 for (const row of visibleShows()) add('event', shows.indexOf(row), row[1])
 db.polls.forEach((row, i) => { if (canPoll(i)) add('poll', i, row[0]) })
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
 return Object.entries(relationKinds).filter(([other])=>other!==kind).map(([other,label])=>{
  const choices=[...items.values()].filter(item=>item.kind===other).map(item=>
   '<label><input type="checkbox" name="'+field+'" value="'+item.key+'" '+(fixed.has(item.key)?'checked disabled':selected.has(item.key)?'checked':'')+'> '+esc(item.title)+(fixed.has(item.key)?'（原設定）':'')+'</label>')
  return choices.length?'<fieldset><legend>'+label+'</legend>'+choices.join('')+'</fieldset>':''
 }).join('')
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
