// Archive obsolete requests without turning them into absences.
function normalizeLeaves(state){
 for(const [k,r] of Object.entries(state.leave)){
  if(!r[4])continue
  ;(state.legacyLeaves??=[]).push({record:r,reviewed:!!state.review[k]})
  delete state.leave[k]
  delete state.review[k]
 }
}
function leaveRecords(){
 const history=(db.leaveLog||[]).filter(r=>!r[4]||r[4].kind==='plain')
 return [...Object.entries(db.leave),...history.map(r=>['',r])]
}
function leaveStatusText(k){
 if(!k)return '已撤回'
 if(db.review[k])return '已確認'
 return auth&&!canCourse(db.leave[k][1])?'課程已移除':'待確認'
}
function personalLeaves(){return leaveRecords().filter(([,r])=>r[0]===db.user)}

// Ignore legacy free text in slot 3. A guest name is never an account ID.
function substituteUser(record){
 const user=record?.[3]?.substitute
 return typeof user==='string'?user:''
}
function substituteName(record){
 const user=substituteUser(record),name=record?.[3]?.name
 return user?memberName(user):typeof name==='string'?name:''
}
function substituteDetails(record){
 const name=substituteName(record),contact=record?.[3]?.contact
 if(!name)return ''
 return '代上學員：'+esc(name)+(typeof contact==='string'&&contact?'<br>聯絡方式：'+esc(contact):'')
}
function activeClassMembers(group){
 return group.filter(u=>!db.off.includes(u)&&!db.retired.includes(u))
}
function courseIncludesGroup(i,index){
 const scope=db.courses[i][3]
 return !scope||scope==='all'||scope===db.codes[index]
}
function substituteOptions(i){
 return db.groups.flatMap((group,index)=>activeClassMembers(group)
  .filter(u=>u!==db.user&&!db.leave[u+':'+i])
  .map(value=>({value,name:memberName(value),label:memberName(value)+' · '+groupLabel(db.codes[index]),inCourse:courseIncludesGroup(i,index)})))
}
function normalizedName(name){
 return name.trim().normalize('NFKC').toLowerCase()
}
function matchSubstitute(options,{user,name,manual}){
 if(user)return options.find(o=>o.value===user)
 if(manual||!name.trim())return
 const key=normalizedName(name)
 const matches=options.filter(o=>normalizedName(o.name)===key)
 // Never silently choose an account when several people have the same name.
 if(matches.length===1)return matches[0]
}
function classRoster(i,viewer=auth?null:db.user){
 const away=[],others=[]
 const admin=auth&&viewer===null
 // Keep the admin roster consistent with the leave count after a change of class.
 const outside=admin?new Map(Object.values(db.leave).filter(r=>r[1]===i).map(r=>[r[0],r])):null
 for(const [index,group] of db.groups.entries()){
  const included=viewer===null?courseIncludesGroup(i,index):group.includes(viewer)
  if(!included)continue
  const label=groupLabel(db.codes[index])
  for(const user of activeClassMembers(group)){
   const record=db.leave[user+':'+i]
   const person={name:memberName(user),group:label,me:user===viewer,absent:!!record}
   // Member views (including previews) never receive substitute or contact data.
   if(admin&&record){
    person.substitute=substituteName(record)
    outside.delete(user)
   }
   const list=record?away:others
   list.push(person)
  }
 }
 outside?.forEach((record,user)=>away.push({
  name:memberName(user),group:'名單外',me:false,absent:true,substitute:substituteName(record)
 }))
 if(!away.length&&!others.length)return null
 const scope=admin?groupLabel(db.courses[i][3]):(away[0]||others[0]).group
 return {title:admin?'課程名單':'本班名單',scope,members:away.concat(others),absent:away.length}
}
function rosterButton(i){
 const roster=classRoster(i)
 if(!roster)return ''
 const count=roster.absent?'<span class="rosterCount">'+roster.absent+' 人請假</span>':''
 return '<button type="button" class="rosterLink" aria-haspopup="dialog" onclick="openClassRoster('+i+')">'+
  roster.title+count+' <span aria-hidden="true">›</span></button>'
}
function openClassRoster(i){
 if(!canCourse(i))return
 // A read-only course preview restores admin state before the button is clicked.
 const preview=auth&&modal.open&&modal.classList.contains('studentPreview')
 const roster=classRoster(i,preview?sampleMember(db.courses[i][3]):undefined)
 if(roster)window.studio.showClassRoster(roster)
}
