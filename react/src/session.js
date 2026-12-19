function signFields(){
 return `<form id="sign" method="post">
 <label for="loginUser">帳號</label>
 <input id="loginUser" name="user" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="請輸入帳號">
 <label for="loginPass">密碼</label>
 <div class="passwordBox"><input id="loginPass" name="pass" required type="password" autocomplete="current-password" placeholder="請輸入密碼" aria-describedby="signError">
 <button id="revealPass" type="button" aria-label="顯示密碼" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/><path class="slash" d="M3 3L21 21"/></svg></button></div>
 <div id="signError" role="alert"></div>
 <button type="submit" class="signSubmit">登入<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12H21M14 5L21 12L14 19"/></svg></button></form>`
}
function account(){
 if(db.signedOut){$('loginUser').focus?.();return}
 pop('切換帳號',signFields())
 $('profile').setAttribute('aria-expanded','true')
 modal.onclose=()=>{$('profile').setAttribute('aria-expanded','false')}
 bindSign()
}
function bindSign(){
 const pass=$('loginPass'),eye=$('revealPass')
 eye.onclick=()=>{
  const show=pass.type==='password'
  pass.type=show?'text':'password'
  eye.setAttribute('aria-pressed',String(show))
 }
 $('sign').oninput=()=>{$('signError').textContent=''}
 $('sign').onsubmit=e=>{
 e.preventDefault()
 const f=new FormData(e.target),u=f.get('user').trim(),p=f.get('pass')
 $('signError').textContent=authenticate(u,p)
 }
}
function previewMember(){
 if(!auth||db.signedOut||staffPreview)return
 const available=db.groups.flat().filter(u=>!db.off.includes(u)&&!db.retired.includes(u))
 if(!available.length)return flowNotice('目前沒有可預覽的啟用學員。',true)
 staffPreview={state:JSON.stringify(db),page,month:m,day,group:activeGroup}
 db.user=available.includes(db.user)?db.user:available[0]
 auth=false;activeGroup=-1;eventTab=null
 go(0)
}
function endMemberPreview(){
 if(!staffPreview)return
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
 const identity=services.auth.login(db,u,p)
 if(!identity)return '帳號或密碼不正確，請重新輸入。'
 endMemberPreview()
 clearAdminFilters()
 const initialLogin=db.signedOut
 auth=identity.role==='admin';activeGroup=-1;eventTab=null;db.signedOut=false
 if(!auth)db.user=identity.user
 save()
 go(auth?6:0)
 if(initialLogin)loginNotes.play()
 if(!auth&&!db.signedOut){
  const note=$('welcomeNote'),i=nearest()
  if(note?.showPopover){
   note.innerHTML='<strong>嗨，'+esc(memberName(db.user))+'！</strong><button aria-label="關閉問候" popovertarget="welcomeNote" popovertargetaction="hide">✕</button>'+
    (i<0?'<p>目前沒有下一堂課</p>':btn('下一堂課 · '+esc(db.courses[i][0])+' 19:00<br><b>'+esc(db.courses[i][1])+' ›</b>',"$('welcomeNote').hidePopover();course("+i+")",'welcomeLesson'))
   note.showPopover()
  }
 }
 return ''
}

function profileMenu(){
 if(db.signedOut)return account()
 if(auth)return pop('管理員',btn('系統設定','go(11)','row')+btn('切換帳號','account()','row')+btn('登出','signOut()','row'))
 const g=myClass()
 pop('個人資訊','<h3>'+esc(memberName(db.user))+' '+badge(g)+'</h3><p>帳號　'+esc(db.user)+'　·　'+(db.groups.some(a=>a[0]===db.user)?'班長':'學員')+'</p>'+btn('我的班級','ownClass()','row')+btn('請假紀錄','leaveHistory()','row')+btn('切換帳號','account()','row')+btn('登出','signOut()','row'))
 $('profile').setAttribute('aria-expanded','true')
 modal.onclose=()=>$('profile').setAttribute('aria-expanded','false')
}
function ownClass(){
 const list=db.groups.find(g=>g.includes(db.user))||[]
 pop(esc(groupLabel(myClass())),list.map((u,i)=>'<div class="row"><strong>'+esc(memberName(u))+'</strong>'+(!i?'班長':'')+(u===db.user?'　我':'')+'</div>').join('')||'尚未分班')
}
function leaveHistory(){
 const list=Object.entries(db.leave).filter(([,r])=>r[0]===db.user).sort((a,b)=>db.courses[b[1][1]][0].localeCompare(db.courses[a[1][1]][0]))
 pop('請假紀錄',list.map(([k,[,i]])=>{
 const t=esc(db.courses[i][0]+'　'+db.courses[i][1])+' · '+(db.review[k]?'已確認':'已送出')
 return canCourse(i)?btn(t,'course('+i+')','row'):'<p>'+t+'</p>'
 }).join('')||'<p>目前沒有請假紀錄。</p>')
}
function signOut(){
 endMemberPreview()
 clearAdminFilters()
 if(document.body.classList.contains('expanded'))toggleSide(false);auth=false;db.signedOut=true;activeGroup=-1;page=0;save();modal.close();render()
}


