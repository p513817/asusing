function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
// Name of the member a read-only preview is rendered for; empty for ordinary dialogs.
let previewWho=''
let previewTimer
function clearPreviewToast(){
 clearTimeout(previewTimer)
 modal.querySelector?.('.previewToast')?.remove()
}
function showPreviewToast(who){
 if(!modal.nodeType)return
 // A document-level toast sits behind a native modal. Keep this one in its top layer.
 const toast=document.createElement('div')
 toast.className='previewToast'
 toast.popover='manual'
 toast.innerHTML='<b aria-hidden="true">i</b><span role="status"></span><button type="button" aria-label="關閉提示">×</button>'
 toast.querySelector('button').onclick=clearPreviewToast
 modal.append(toast)
 toast.showPopover?.()
 toast.querySelector('span').textContent='學員預覽 · 以「'+who+'」的視角顯示，操作已停用'
 previewTimer=setTimeout(clearPreviewToast,4000)
}
// Keep live controls and pager handlers while reading related items.
const detailTrail=[]
let detailStep=null
function clearTrail(){
 for(const frame of detailTrail)frame.pager?.destroy()
 detailTrail.length=0
}
let disposeDialogPanel
function clearDialogPanel(){
 disposeDialogPanel?.()
 disposeDialogPanel=undefined
}
modal.addEventListener?.('close',()=>{if(!modal.open){clearDialogPanel();clearPreviewToast();clearTrail()}})
function followRelationClick(event){
 const link=event.target.closest('.relationLink[data-target]')
 if(auth||!link||!modal.contains(link)||event.defaultPrevented)return
 event.preventDefault()
 event.stopPropagation()
 const {source,target}=link.dataset
 followDetail(source,target,link,()=>openRelation(target))
}
function followDetail(source,target,link,open){
 const index=detailTrail.findIndex(frame=>frame.source===target)
 if(index>=0)return returnDetail(index)
 detailStep={source,link}
 try{open()}finally{detailStep=null}
}
function rememberDetail(){
 const content=modal.querySelector('.dayContent')
 detailTrail.push({...detailStep,nodes:[...modal.childNodes],classes:modal.className,
  pager:studioMotion.takePager(),top:modal.scrollTop,content,offset:content?.scrollTop})
}
function returnDetail(index=detailTrail.length-1){
 const [frame,...discard]=detailTrail.splice(index)
 if(!frame)return
 for(const item of discard)item.pager?.destroy()
 studioMotion.cancelExit()
 studioMotion.resetDialog()
 modal.className=frame.classes
 modal.replaceChildren(...frame.nodes)
 studioMotion.restorePager(frame.pager)
 modal.scrollTop=frame.top
 if(frame.content)frame.content.scrollTop=frame.offset
 if(frame.source.startsWith('signup:')){
  const i=Number(frame.source.slice(7))
  if(frame.link.dataset.target.startsWith('poll:')&&voted(Number(frame.link.dataset.target.slice(5)))){
   if(!signupForms(i))studioMotion.dismiss()
   return
  }
 }else if(/^(poll|form):/.test(frame.link.dataset.target)){
  const item=relationItems().get(frame.link.dataset.target)
  if(item){
   const template=document.createElement('template')
   template.innerHTML=relationLink(item,frame.source)
   frame.link.replaceChildren(...template.content.firstElementChild.childNodes)
  }
 }
 frame.link.focus({preventScroll:true})
 studioMotion.shiftDetail(frame.content,-1)
}
function pop(title,body,tags=null,{detail=''}={}){
 clearDialogPanel()
 if(detailStep&&modal.open)rememberDetail()
 else clearTrail()
 studioMotion.cancelExit()
 studioMotion.resetDialog()
 clearPreviewToast()
 const previewDetail=previewWho&&detail
 modal.className=[previewWho&&'studentPreview',detail&&'memberDetail'].filter(Boolean).join(' ')
 modal.scrollTop=0
 const labels=tags===null?'':'<div class="dayTags">'+tags+'</div>'
 modal.innerHTML='<div class="flex"><h2 id="dialogTitle">'+title+'</h2><button aria-label="關閉" onclick="studioMotion.dismiss()">✕</button>'+labels+'</div>'+(previewWho?'<div class="previewBody"'+(previewDetail?' tabindex="0"':' inert')+'>'+body+'</div>':body)
 // Handle links inside the pager so its swipe guard runs first.
 if(!auth&&!previewDetail){
  const links=modal.querySelector?.('.dayContent,.relationList')
  links?.addEventListener?.('click',followRelationClick,true)
 }
 if(detailTrail.length){
  const kind=detailStep.source.split(':')[0]
  const label=kind==='notice'?'公告':kind==='signup'?'待填表單':relationKinds[kind]
  const header=modal.firstElementChild
  header.insertAdjacentHTML('afterbegin','<button type="button" class="profileBack" aria-label="返回'+label+'" onclick="returnDetail()">'+profileIcon('back')+'</button>')
 }
 if(previewDetail){
  // Keep scrolling and native disclosures available in read-only details.
  for(const action of modal.querySelectorAll('.previewBody :is(button,a,input,select,textarea,[onclick])')){
   if(!action.matches?.('.coursePeople > button[aria-haspopup="dialog"]'))action.inert=true
  }
 }
 if(!modal.open)modal.showModal()
 else {
  modal.querySelector?.('.profileBack,button[aria-label="關閉"]')?.focus({preventScroll:true})
  if(detailStep){studioMotion.shiftDetail(modal.querySelector('.dayContent'),1);studioMotion.pollResults(modal)}
  else studioMotion.reveal()
 }
 if(previewWho)showPreviewToast(previewWho)
}
const narrow=matchMedia('(max-width:760px)')
let menuMotion=null
const menuPreference=matchMedia('(prefers-reduced-motion: reduce)')
menuPreference.addEventListener?.('change',()=>{menuMotion?.revert();menuMotion=null})
function toggleSide(open=!document.body.classList.contains('expanded'),restoreFocus=true){
 open=auth&&narrow.matches&&open
 if(open)dismissLeaveNotice?.()
 document.body.classList.toggle('expanded',open)
 menuMotion?.revert()
 menuMotion=null
 const preference=menuPreference
 const nav=$('nav')
 nav.classList?.remove?.('menuSequence')
 if(open&&!preference.matches&&window.gsap?.from){
  const labels=nav.querySelectorAll('button span')
  if(labels.length){
   nav.classList.add('menuSequence')
   menuMotion=window.gsap.from(labels,{opacity:0,x:-6,delay:.055,duration:.24,
    ease:'power2.out',stagger:{amount:.14},clearProps:'opacity,transform'})
  }
 }
 $('mobile').setAttribute('aria-expanded',String(open))
 {
 for(const el of document.querySelectorAll('header,main'))el.inert=open
 if(auth&&narrow.matches&&(open||restoreFocus))$(open?'collapse':'mobile').focus({preventScroll:true})
 }
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&document.body.classList.contains('expanded'))toggleSide(false)})
narrow.addEventListener('change',()=>{
 if(!closeVersionPage&&document.body.classList.contains('expanded'))toggleSide(false,false)
})
const paths=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7','M4 21V18Q4 13 10 13T16 18V21M10 4a3 3 0 1 0 .01 0M16 6Q22 9 16 12M18 14Q22 15 21 21','M9 17V5L20 3V15M9 17a3 3 0 1 1-3-3H9M20 15a3 3 0 1 1-3-3H20','M4 4H20V20H4ZM8 12L11 15L17 8','M3 9H8L20 4V19L8 14H3ZM6 14L8 21H12L10 15']
const routeScroll = new Map()
let drawerTouch
document.addEventListener('touchstart',e=>{
 drawerTouch=document.body.classList.contains('expanded') && e.touches.length===1 ? e.touches[0] : null
},{passive:true})
document.addEventListener('touchend',e=>{
 const start=drawerTouch
 drawerTouch=null
 if(!start || !document.body.classList.contains('expanded'))return
 const end=e.changedTouches[0]
 if(start.clientX-end.clientX>64 && Math.abs(start.clientY-end.clientY)<32)toggleSide(false)
},{passive:true})
document.addEventListener('touchcancel',()=>{drawerTouch=null},{passive:true})
function go(i,fromNav=false){
 if(db.signedOut)return account()
 if(auth&&!leaveEditor(true,()=>go(i,fromNav)))return
 if(!auth&&![0,1,7,3].includes(i))i=0
 if(auth&&i===2)i=8
 if(auth&&i===4)i=9
 if(auth&&fromNav&&adminFilters.tables[i]?.fromOverview){
  const {pageSize,columnVisibility}=adminFilters.tables[i]
  adminFilters.tables[i]={pageSize,columnVisibility}
 }
 if(i===3&&page!==3)eventTab=null
 studioMotion.cancelExit()
 if(!auth&&(db.off.includes(db.user)||db.retired.includes(db.user)))return signOut()
 if(document.body.classList.contains('expanded'))toggleSide(false,false)
 routeScroll.set(page,app.scrollTop)
 modal.close()
 page=auth&&i===0?6:!auth&&i===6?0:i
 render()
 app.scrollTop=routeScroll.get(page)||0
 // Navigation moves reading and tab order to the destination. Dismissal returns to the trigger.
 if(fromNav)app.focus?.({preventScroll:true})
}
const adminFilters={tables:{},calendar:{}}
function clearAdminFilters(){
 routeScroll.clear()
 adminFilters.tables={}
 adminFilters.calendar={}
}
function restoreAdminView(){
 if(!app.nodeType)return
 const banner=$('previewBanner')
 if(!staffPreview)banner?.remove()
 else if(!banner){
  // Lives inside the header so the preview keeps the exact member layout below it.
  const bar=document.createElement('div')
  bar.id='previewBanner'
  bar.innerHTML='<button type="button" onclick="returnToAdmin()">取消預覽</button>'
  $('profile').before(bar)
  flowAnimate(bar)
 }
 // Member view entry lives in the header next to the account button; the preview swaps it for the return control.
 const asMember=$('memberView')
 if(playMode||!auth||staffPreview)asMember?.remove()
 else if(!asMember){
  const open=document.createElement('button')
  open.id='memberView';open.type='button';open.textContent='學員視角';open.onclick=()=>previewMember()
  $('profile').before(open)
 }
 // The editor page replaces the list, so its search and filter fields are absent.
 if(!auth||editor)return
 mountAdminSheet()
 if(page===8&&!$('adminTable'))memberCount()

}
let managing=false,dismissLeaveNotice
function syncLeaveReminder(count){
 const entering=auth&&!managing&&!db.signedOut
 // Returning from a member preview continues the same admin session.
 managing=!db.signedOut&&(auth||!!staffPreview)
 $('mobile').ariaDescription=count?count+' 筆請假待確認':null
 dismissLeaveNotice?.()
 dismissLeaveNotice=undefined
 if(!entering||!count||page!==6||window.location?.hash==='#versions')return
 dismissLeaveNotice=window.studio.showNotice?.('有 '+count+' 筆請假待確認','info',{
  label:'查看',run:()=>{
   if(!auth||db.signedOut||page!==6)return
   openStatusList(10,'待確認')
   $('leaveQueue')?.focus()
  }
 },'bottom-center')
}
function render(){
 if(!db.signedOut&&!auth&&(!db.user||db.off.includes(db.user)||db.retired.includes(db.user)))return signOut()
 if(db.signedOut){loginNotes.finish();modal.innerHTML=''}
 document.body.classList.toggle('signedOut',db.signedOut)
 document.body.classList.toggle('staffMode',auth)
 studioMotion.beforePaint()
 const leaveCount=auth&&!db.signedOut?pendingLeaves().length:0
 window.studio.paint(present(leaveCount),editorStack.map(item=>item.node).concat(editor?.node))
 restoreAdminView()
 syncLeaveReminder(leaveCount)
 studioMotion.enter()
}
function heading(t){return '<h2>'+t+'</h2>'}

