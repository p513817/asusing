// Keep one record for both sides so a withdrawal restores both schedules.
function leaveKind(r){return r[4]?.kind==='swap'?'交換課程':r[4]?.kind==='cover'?'同學代課':'單純請假'}
function leaveDates(r){return [r[1],r[4]?.other].filter(Number.isInteger).map(i=>db.courses[i]?.[0]||'').sort()}
function leaveDeadline(r){return new Date(Date.parse(leaveDates(r)[0])-86400000).toISOString().slice(0,10)}
function leaveState(r){
 const a=r[4]
 if(!a)return 'plain'
 if(a.state==='waiting'&&leaveClosed(leaveDates(r)[0]))return 'expired'
 return a.state
}
function leaveEffective(r){return ['plain','accepted'].includes(leaveState(r))}
function leaveStatusText(r){
 return ({waiting:'待回覆',expired:'已逾期',rejected:'已婉拒',withdrawn:'已撤回'})[leaveState(r)]||
  (db.review[r[0]+':'+r[1]]?'已確認':'待確認')
}
function leaveSlot(u,i){
 if(auth)return ''
 for(const r of Object.values(db.leave)){
  const [owner,n,,,a]=r
  if(owner===u&&n===i)return !a?'已請假':leaveEffective(r)?a.kind==='swap'?'已換出':'已請假':leaveStatusText(r)
  if(a?.state!=='accepted')continue
  if(a.peer===u&&a.other===i)return '已換出'
  if(a.peer===u&&n===i)return a.kind==='swap'?'換課':'代課'
  if(owner===u&&a.other===i)return '換課'
 }
 return ''
}
function leaveClass(user){
 if(db.off.includes(user)||db.retired.includes(user))return
 return db.codes[db.groups.findIndex(group=>group.includes(user))]
}
function canArrange(user,i,kind,peer,j){
 const a=leaveClass(user),b=leaveClass(peer)
 if(!a||!b||user===peer||!(a===b||[a,b].every(g=>['A','B'].includes(g))))return false
 const lesson=n=>Number.isInteger(n)&&db.courses[n]&&!meta(n).standalone&&!meta(n).removed&&!meta(n).cancel
 const own=(n,g)=>lesson(n)&&db.courses[n][3]===g&&!leaveClosed(db.courses[n][0])
 const free=(u,g,n)=>!db.courses.some((c,m)=>lesson(m)&&lessonStart(m)<lessonEnd(n)&&lessonStart(n)<lessonEnd(m)&&
  (c[3]===g||c[3]==='all'||['代課','換課'].includes(leaveSlot(u,m))))
 if(kind==='swap'&&(!own(j,b)||leaveSlot(peer,j)))return false
 if(!own(i,a)||['換課','已換出','代課'].includes(leaveSlot(user,i))||!free(peer,b,i))return false
 if(kind==='cover')return j===null
 return kind==='swap'&&free(user,a,j)
}
function exchangeSummary(r){
 const [u,i,,,a]=r
 const slot=n=>db.courses[n][0]+' '+lessonFrom(n)+' '+db.courses[n][1]
 return memberName(a.peer)+' 上 '+slot(i)+(a.kind==='swap'?'，'+memberName(u)+' 上 '+slot(a.other):'')
}
function replyLeave(k){
 const r=db.leave[k],a=r?.[4]
 if(auth||!a||a.peer!==db.user||leaveState(r)!=='waiting')return
 pop(esc(memberName(r[0]))+' 邀請你'+leaveKind(r),'<p>'+esc(exchangeSummary(r))+'</p><p>請在 '+leaveDeadline(r)+' 12:00 前回覆。接受後立即更新雙方課表。</p><p id="replyError" role="alert"></p><div class="dialogActions"><button id="declineLeave">婉拒</button><button id="acceptLeave" class="btn">接受</button></div>')
 function reply(state){
  if(auth||a.peer!==db.user||db.leave[k]!==r||leaveState(r)!=='waiting')return $('replyError').textContent='邀請已失效。'
  if(state==='accepted'&&!canArrange(r[0],r[1],a.kind,a.peer,a.other))return $('replyError').textContent='課程或時段有衝突，無法接受。'
  a.state=state
  if(!save()){a.state='waiting';$('replyError').textContent='儲存失敗，請重試。';return}
  modal.close()
  render()
  flowNotice(state==='accepted'?'已接受，課表已更新。':'已婉拒。',false,true)
 }
 $('acceptLeave').onclick=()=>reply('accepted')
 $('declineLeave').onclick=()=>reply('rejected')
}
function inviteFields(i,selected=''){
 const kind=$('lf').elements.kind.value,area=$('inviteFields')
 const submit=$('lf').querySelector('.btn')
 submit.disabled=false
 submit.textContent=kind==='plain'?'確認送出':'送出邀請'
 if(kind==='plain'){area.innerHTML='';return}
 const swap=kind==='swap',options=[]
 let choices=[]
 for(const peer of db.groups.flat()){
  const slots=swap?db.courses.map((_,j)=>j).filter(j=>canArrange(db.user,i,kind,peer,j)):canArrange(db.user,i,kind,peer,null)?[null]:[]
  if(!slots.length)continue
  options.push('<option value="'+esc(peer)+'"'+(peer===selected?' selected':'')+'>'+esc(memberName(peer)+' · '+db.labels[db.codes.indexOf(leaveClass(peer))]+' · '+peer)+'</option>')
  if(peer===selected)choices=slots
 }
 if(!options.length){
  area.innerHTML='<p role="status">目前沒有同語言且時段合適的同學，可改選單純請假。</p>'
  submit.disabled=true
  return
 }
 area.innerHTML='<label>同學<select name="peer" required><option value="">選擇同語言、時段不衝突的同學</option>'+options.join('')+'</select></label>'+
  (swap&&choices.length?'<label>你要上的課<select name="other" required>'+choices.map(j=>'<option value="'+j+'">'+esc(db.courses[j][0]+' '+lessonFrom(j)+' '+db.courses[j][1])+'</option>').join('')+'</select></label>':'')+
  '<p id="invitePreview"></p><p>同學接受才生效，未接受仍須上原課。</p>'
 const fields=$('lf').elements
 fields.peer.onchange=()=>{inviteFields(i,fields.peer.value);$('lf').elements.peer.focus()}
 const preview=()=>{
  if(!selected)return
  const r=[db.user,i,'','',{peer:selected,kind,other:swap?Number(fields.other.value):null}]
  $('invitePreview').textContent=exchangeSummary(r)+'。回覆期限 '+leaveDeadline(r)+' 12:00'
 }
 if(fields.other)fields.other.onchange=preview
 preview()
}
function personalLeaves(){
 return [...Object.values(db.leave),...(db.leaveLog||[])].filter(r=>r[0]===db.user||r[4]?.peer===db.user)
}
