// Reuse the same edges as the relation picker, including an event's primary links.
function deletionPlan(kind,list){
 const items=relationItems()
 const roots=new Set(list.filter(Number.isInteger).map(i=>kind==='form'&&i<0?'poll:'+(-i-1):kind+':'+i).filter(key=>items.has(key)))
 if(!roots.size)return
 const links=new Map()
 for(const [a,b] of [...intrinsicRelations(),...db.relations]){
  if(!items.has(a)||!items.has(b))continue
  for(const [from,to] of [[a,b],[b,a]]){
   if(!links.has(from))links.set(from,new Set())
   links.get(from).add(to)
  }
 }
 const neighbors=key=>[...(links.get(key)||[])]
 const level={course:1,event:2,form:3,poll:3}
 const names={...relationKinds,poll:'舊投票'}
 const unit={course:'堂課程',event:'場活動',form:'份表單'}
 const leaves=new Map(),replies=new Map()
 for(const [,i] of Object.values(db.leave))leaves.set(i,(leaves.get(i)||0)+1)
 for(const {i} of db.answers)replies.set(i,(replies.get(i)||0)+1)
 function row(key){
  const {kind,index:i,title,date,group}=items.get(key)
  const info=[names[kind],kind==='form'?meta(i).until&&'截止 '+meta(i).until:date,group].filter(Boolean)
  return {key,title,meta:info.join(' · ')}
 }
 function effect(key){
  const {kind,index:i}=items.get(key)
  if(kind==='course')return '保留 '+(leaves.get(i)||0)+' 筆請假紀錄'
  if(kind==='event')return '保留 '+(db.rsvp[i]?.length||0)+' 筆報名紀錄'
  if(kind==='poll')return '隱藏舊投票，已投的票會保留'
  return '刪除題目與 '+(replies.get(i)||0)+' 份回覆'
 }
 function preview(chosen){
  const selected=new Set(roots),options=new Set()
  // Set iteration visits newly selected children. Dropping the last parent drops its choices too.
  for(const parent of selected){
   for(const child of neighbors(parent)){
    if(roots.has(child)||level[items.get(child).kind]<=level[items.get(parent).kind])continue
    options.add(child)
    if(chosen.has(child))selected.add(child)
   }
  }
  const choices=[...options].sort((a,b)=>level[items.get(a).kind]-level[items.get(b).kind]).map(key=>{
   const others=neighbors(key).filter(k=>!selected.has(k)&&level[items.get(k).kind]<=level[items.get(key).kind])
   const parents=neighbors(key).filter(k=>selected.has(k)&&level[items.get(k).kind]<level[items.get(key).kind])
   const shared=others.map(k=>names[items.get(k).kind]+'「'+items.get(k).title+'」')
   return {...row(key),detail:effect(key),source:parents.map(k=>items.get(k).title).join('、'),shared}
  })
  // A retained primary link keeps its original audience constraint, even after archiving.
  const effects=new Map(),unavailable=new Set()
  function affect(key,message){
   if(!effects.has(key))effects.set(key,[])
   effects.get(key).push(message)
  }
  const kept=new Set()
  for(const key of selected)for(const other of neighbors(key))if(!selected.has(other))kept.add(other)
  for(const key of kept){
   const {index,kind}=items.get(key)
   const cut=neighbors(key).filter(k=>selected.has(k)).map(k=>'「'+items.get(k).title+'」')
   if(kind==='poll'&&shows.some((s,i)=>selected.has('event:'+i)&&s[3]===index)){
    unavailable.add(key)
    affect(key,'保留舊投票與票數。主要活動刪除後，學員將無法開啟')
   }else if(kind==='form'&&shows.some((s,i)=>selected.has('event:'+i)&&s[11]===index)){
    const remaining=shows.filter((s,i)=>!s[10]&&s[11]===index&&!selected.has('event:'+i))
    if(!remaining.length)unavailable.add(key)
    affect(key,remaining.length?'保留回覆，仍綁定「'+remaining.map(s=>s[1]).join('、')+'」'
     :'保留表單與回覆。最後一場綁定活動刪除後，學員將無法開啟')
   }else affect(key,'僅解除與'+cut.join('、')+'的連結')
  }
  for(const key of unavailable){
   for(const other of neighbors(key)){
    if(!selected.has(other))affect(other,'學員將看不到「'+items.get(key).title+'」的入口')
   }
  }
  const impact=Array.from(effects,([key,messages])=>({...row(key),detail:messages.join('。')}))
  db.news.forEach(([date,,title,,,target],i)=>{
   if(!selected.has(target)&&!unavailable.has(target))return
   const name='「'+items.get(target).title+'」'
   const detail=selected.has(target)?'保留公告，移除'+name+'的連結':'保留公告，學員將看不到'+name+'的入口'
   impact.push({key:'notice:'+i,title,meta:'公告 · '+date,detail})
  })
  const deleted=[...selected].map(key=>({...row(key),detail:effect(key)}))
  const lost=[...selected].reduce((sum,k)=>sum+(items.get(k).kind==='form'?replies.get(items.get(k).index)||0:0),0)
  return {choices,deleted,impact,lost}
 }
 return {title:'刪除 '+roots.size+' '+unit[kind],roots:[...roots].map(row),preview}
}

function requestDeletion(kind,list){
 if(!auth||db.signedOut)return
 const plan=deletionPlan(kind,list)
 if(!plan)return
 const snapshot=JSON.stringify(db)
 window.studio.showDeletion(plan,chosen=>{
  if(!auth||db.signedOut)return
  if(snapshot!==JSON.stringify(db))return flowNotice('資料已變更，請重新確認刪除範圍。',true)
  const {deleted}=plan.preview(chosen)
  runAdminEdit(()=>{
   const forms=new Set()
   for(const {key} of deleted){
    const [type,id]=key.split(':'),i=Number(id)
    if(type==='course')meta(i).removed=true
    if(type==='event')shows[i][10]=true
    if(type==='poll')db.polls[i][8]=true
    if(type==='form'){
     forms.add(i)
     db.courses[i][5]=[]
     if(meta(i).standalone)meta(i).removed=true
    }
   }
   db.answers=db.answers.filter(r=>!forms.has(r.i))
   pruneDeletedLinks(db)
   commit('已刪除 '+deleted.length+' 項')
  })
 })
}
