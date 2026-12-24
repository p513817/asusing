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
function leaveStatusText(k){return !k?'已撤回':db.review[k]?'已確認':'待確認'}
function personalLeaves(){return leaveRecords().filter(([,r])=>r[0]===db.user)}
