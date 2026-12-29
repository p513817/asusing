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
