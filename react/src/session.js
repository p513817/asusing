function signFields(){
 return `<form id="sign" method="post">
 <label for="loginUser">帳號</label>
 <input id="loginUser" name="user" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="請輸入帳號">
 <label for="loginPass">密碼</label>
 <div class="passwordBox"><input id="loginPass" name="pass" required type="password" autocomplete="current-password" placeholder="請輸入密碼" aria-describedby="signError">
 <button id="revealPass" type="button" aria-label="顯示密碼" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/><path class="slash" d="M3 3L21 21"/></svg></button></div>
 <div id="signError" role="alert"></div>
 <button type="submit" class="signSubmit">登入</button></form>`
}
function openProfileDialog(title,body){
 pop(title,body)
 $('profile').setAttribute('aria-expanded','true')
}
modal.addEventListener?.('close',()=>{
 if(!modal.open)$('profile').setAttribute('aria-expanded','false')
})
function account(){
 if(playMode)return openPlayControls()
 if(db.signedOut){$('loginUser').focus?.();return}
 openProfileDialog('切換帳號',signFields())
 bindSign()
}
function bindSign(){
 const pass=$('loginPass'),eye=$('revealPass')
 eye.onclick=()=>{
  const show=pass.type==='password'
  pass.type=show?'text':'password'
  eye.setAttribute('aria-pressed',String(show))
  eye.setAttribute('aria-label',show?'隱藏密碼':'顯示密碼')
 }
 $('sign').oninput=()=>{$('signError').textContent=''}
 $('sign').onsubmit=e=>{
 e.preventDefault()
 const f=new FormData(e.target),u=f.get('user').trim(),p=f.get('pass')
 $('signError').textContent=authenticate(u,p)
 }
}
let dismissMemberNotice
function previewMember(){
 if(playMode)return openPlayControls()
 if(!auth||db.signedOut||staffPreview)return
 if(!leaveEditor(true,previewMember))return
 const available=db.groups.flat().filter(u=>!db.off.includes(u)&&!db.retired.includes(u))
 if(!available.length)return flowNotice('目前沒有可預覽的啟用學員。',true)
 staffPreview={state:JSON.stringify(db),page,month:m,day,group:activeGroup}
 db.user=available.includes(db.user)?db.user:available[0]
 auth=false;activeGroup=-1;eventTab=null
 go(0)
 dismissMemberNotice=window.studio?.showNotice?.('學員預覽 · 以「'+memberName(db.user)+'」的視角顯示，變更不會儲存','info',undefined,'bottom-center')
}
function endMemberPreview(){
 if(!staffPreview)return
 dismissMemberNotice?.()
 dismissMemberNotice=undefined
 surveyDrafts.clear()
 leaveDrafts.clear()
 const saved=staffPreview
 staffPreview=null
 restoreClubState(saved.state)
 m=saved.month;day=saved.day;activeGroup=saved.group;eventTab=null
 return saved.page
}
function returnToAdmin(){
 if(!staffPreview||db.signedOut)return
 const destination=endMemberPreview()
 auth=true
 go(destination)
}
function authenticate(u,p){
 if(services.state.isStale())return staleMessage
 const identity=services.auth.login(db,u,p)
 if(!identity)return '帳號或密碼不正確，請重新輸入。'
 if(auth&&!leaveEditor(true,()=>applyIdentity(identity))){
  modal.close()
  return ''
 }
 applyIdentity(identity)
 return ''
}
function applyIdentity(identity){
 if(services.state.isStale())return flowNotice(staleMessage,true)
 endMemberPreview()
 leaveDrafts.clear()
 clearAdminFilters()
 const initialLogin=db.signedOut
 auth=identity.role==='admin';activeGroup=-1;eventTab=null;resetEditors();db.signedOut=false
 if(!auth){
  db.user=identity.user
  if(!playMode)services.state.recordLogin(db.user,clubNow())
 }
 go(auth?6:0)
 if(initialLogin)loginNotes.play()
}

function profileIcon(key){
 const paths={
  group:'M15 21v-2a6 5 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4a4 4 0 0 1 0 7M18 15q4 1 4 5',
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8h.01',
  preview:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  settings:extraIcons[11],
  switchUser:'M4 7h16l-4-4M20 17H4l4 4',
  exit:'M10 4H4v16h6M10 12h11m-5-5 5 5-5 5',
  next:'M9 6l6 6-6 6',back:'M19 12H5m6-6-6 6 6 6'
 }
 return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>'
}
function profileMenu(restore){
 if(db.signedOut)return account()
 const link=(icon,title,value,action)=>btn(profileIcon(icon)+title+'<span>'+esc(value)+'</span>'+profileIcon('next'),action,'profileLink '+icon)
 const exit=btn(profileIcon('exit')+(playMode?'結束體驗':'登出'),'signOut()','profileExit')
 if(auth){
  openProfileDialog('管理員','<section class="profilePanel">'+
   (playMode?'':link('preview','學員視角','','previewMember()'))+
   link('settings','系統設定','','go(11)')+
   link('switchUser',playMode?'Demo 體驗中心':'切換帳號','','account()')+versionInfo(true)+exit+'</section>')
 }else{
  const g=myClass(),name=memberName(db.user)
  const role=db.groups.some(a=>a[0]===db.user)?'班長':'學員'
  const count=personalLeaves().length
  openProfileDialog('個人資訊','<section class="profilePanel"><div class="profileIdentity"><span aria-hidden="true">'+esc(Array.from(name)[0])+'</span>'+
   '<div><strong>'+esc(name)+'</strong>'+(playMode||name===db.user?'':'<small>帳號 '+esc(db.user)+'</small>')+'</div><b>'+role+'</b></div>'+
   link('group','我的班級',g?groupLabel(g):'尚未分班','ownClass()')+
   link('history','請假紀錄',count+' 筆','leaveHistory()')+versionInfo(true)+exit+'</section>')
 }
 if(restore)modal.querySelector('.profileLink.'+restore).focus()
}
function profileDetail(title,body,backLabel,onBack){
 pop(title,'<section class="profileDetail">'+body+'</section>')
 const header=modal.querySelector?.('.flex')
 if(!header)return
 header.insertAdjacentHTML('afterbegin','<button class="profileBack" aria-label="'+esc(backLabel)+'">'+profileIcon('back')+'</button>')
 const back=header.querySelector('.profileBack')
 back.onclick=onBack
 back.focus()
}
function ownClass(onBack=()=>profileMenu('group'),backLabel='返回個人資訊'){
 const list=db.groups.find(g=>g.includes(db.user))||[]
 profileDetail(list.length?esc(groupLabel(myClass())):'我的班級',list.map((u,i)=>'<div class="profileMember"><strong>'+esc(memberName(u))+'</strong>'+(!i?'<span>班長</span>':'')+(u===db.user?'<span>我</span>':'')+'</div>').join('')||'<p>尚未分班</p>',backLabel,onBack)
}
function leaveHistory(){
 const list=personalLeaves().sort((a,b)=>db.courses[b[1][1]][0].localeCompare(db.courses[a[1][1]][0]))
 profileDetail('請假紀錄',list.map(([k,record])=>{
  const i=record[1],substitute=substituteDetails(record)
  const [date,title]=db.courses[i]
  const t='<strong><small>'+esc(date.replaceAll('-','/'))+'</small>'+esc(title)+
   (substitute?'<small>'+substitute+'</small>':'')+'</strong><span>'+leaveStatusText(k)+'</span>'
  return k&&canCourse(i)?btn(t+profileIcon('next'),'course('+i+')','profileMember'):'<div class="profileMember">'+t+'</div>'
 }).join('')||'<p>目前沒有請假紀錄。</p>','返回個人資訊',()=>profileMenu('history'))
}
function signOut(){
 if(playMode)return restartPlay(null)
 if(auth&&!leaveEditor(true,signOut)){
  modal.close()
  return
 }
 surveyDrafts.clear()
 leaveDrafts.clear()
 endMemberPreview()
 clearAdminFilters()
 if(document.body.classList.contains('expanded'))toggleSide(false)
 auth=false
 db.signedOut=true
 activeGroup=-1
 page=0
 resetEditors()
 modal.close()
 render()
}


