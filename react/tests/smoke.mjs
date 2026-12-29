import {app} from '../scripts/demo.mjs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
const renderer=buildSync({
  stdin:{contents:`
    import {renderToStaticMarkup as html} from 'react-dom/server'
    import {Page,Navigation,DayTags} from './src/Views'
    export const page=view=>view.kind==='admin'?view.html:html(<Page view={view}/>)
    export const nav=screen=>html(<Navigation {...screen}/>)
    export const tags=tags=>html(<DayTags tags={tags}/>)
  `,loader:'tsx',resolveDir:process.cwd()},
  jsx:'automatic',bundle:true,write:false,platform:'node',format:'cjs',external:['react','react-dom','gsap']
})
const mod={exports:{}}
new Function('require','module',renderer.outputFiles[0].text)(createRequire(import.meta.url),mod)
const ui=mod.exports
// END SSR
const reserved = /^(?:function|const|let|var)\s+(?:top|window|document|location|self|parent|frames|history|navigator|closed)\b/m
if(reserved.test(app)) throw Error('Conflicting browser global: '+app.match(reserved)[0])
const elements={},picks=[],storage={}
const document={body:{classList:{toggle(){},contains(){return false}}},getElementById:id=>elements[id]??={setAttribute(){},showModal(){this.open=true},close(){this.open=false},children:[]},addEventListener(){},querySelectorAll:()=>picks}
const previewAction={}
document.getElementById('modal').querySelectorAll=()=>[previewAction]
const window={scrollTo(){}},matchMedia=()=>({addEventListener(){}}),setInterval=()=>{},localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}
const formData=class{constructor(t){this.get=k=>t[k]??'';this.getAll=k=>t[k]??[]}}
window.studio={
 ...ui,
 paint(screen){
  document.getElementById('adminPage').textContent=screen.header?.title??''
  document.getElementById('app').innerHTML=ui.page(screen.view)
  document.getElementById('nav').innerHTML=ui.nav(screen)
 }
}
const run=new Function('document','window','localStorage','matchMedia','setInterval','FormData','picks','previewAction',app+'\n'+String.raw`Date.now=()=>Date.parse('2026-12-18T16:00:00+08:00')
const checks=[]
function check(value,label){if(!value)throw Error(label);checks.push(label)}
function submit(target,id='desk'){$(id).onsubmit({preventDefault(){},target})}
function login(user){return authenticate(user,user)}
const home=()=>window.studio.page(homeModel())
const events=()=>window.studio.page(eventModel())
login('DemoStaff')
window.studio.confirmAction=({title,body,label},accept)=>panel(title,body,accept,label)
window.studio.showDeletion=(plan,accept)=>{
 const selected=new Set()
 const {deleted,impact}=plan.preview(selected)
 panel(plan.title,JSON.stringify([...deleted,...impact]),()=>accept(selected),'確認刪除')
}
window.studio.confirmConflicts=(warnings,publish)=>panel('確認排程衝突',warnings.join('、'),publish)
const annual=initialData(annualData)
check(annual.courses.length===41&&annual.courses[0][2]==='體驗課','annual program includes trial and 40 scheduled lessons')
for(const code of annual.codes){
 const own=annual.courses.filter(([d,,,g])=>d.startsWith('2027')&&(g===code||g==='all'))
 check(own.length===13&&own.filter(c=>c[2]==='小班課').length===9,'one small class per month for '+code)
}
check(annual.courses.filter(c=>['en','jp'].includes(c[3])).every(c=>!c[4]),'language curricula remain blank')
check(Object.values(annual.details).every(x=>x.teacherIds.every(id=>annual.teachers.some(t=>t.id===id))),'teacher references resolve')
// Lesson questionnaires are migrated into linked forms; verify, then start the relation tests from a clean slate.
const migratedForms=db.relations.filter(([c,f])=>c.startsWith('course:')&&f.startsWith('form:'))
check(migratedForms.length===3&&migratedForms.every(([c,f])=>{const course=Number(c.slice(7)),form=Number(f.slice(5));return !questions(course).length&&questions(form).length===3&&meta(form).standalone&&db.courses[form][3]===db.courses[course][3]}),'lesson questionnaires become linked forms')
check(db.surveySplit===1&&!db.courses.some((row,i)=>!meta(i).standalone&&row[5].length),'no course keeps questions')
const legacySurvey={courses:[['2026-12-21','舊課','小班課','all','',[{title:'Q',kind:'簡答',must:false,opts:[]}]]],details:{0:{start:'2026-12-01',until:'2026-12-30',once:true,anon:true}},answers:[{i:0,u:'Demo01',values:[['a']]}],relations:[]}
splitLessonSurveys(legacySurvey)
check(legacySurvey.courses.length===2&&legacySurvey.answers[0].i===1&&legacySurvey.details[1].until==="2026-12-30"&&legacySurvey.details[1].once&&legacySurvey.details[1].anon&&!legacySurvey.courses[0][5].length&&legacySurvey.relations[0].join()==="course:0,form:1",'migrate answers and form settings with the questions')
splitLessonSurveys(legacySurvey)
check(legacySurvey.courses.length===2,'lesson survey migration runs once')
const noDeadline={courses:[['2026-12-21','舊課','小班課','all','',[{title:'Q',kind:'簡答',must:false,opts:[]}]]],details:{},answers:[],relations:[]}
splitLessonSurveys(noDeadline)
check(noDeadline.details[1].until==='2026-12-21'&&noDeadline.details[1].standalone,'form without deadline closes on the lesson day')
const lessonForm=new Map(migratedForms.map(([c,f])=>[Number(c.slice(7)),Number(f.slice(5))]))
db.relations=[]
const relationFixture=JSON.stringify(db)
const candidates=[...relationItems().values()]
const kinds=Object.keys(relationKinds)
for(const [index,kind] of kinds.entries())for(const other of kinds.slice(index+1)){
 const left=candidates.find(a=>a.kind===kind&&candidates.some(b=>b.kind===other&&!peers(intrinsicRelations(),a.key).has(b.key)))
 const right=candidates.find(b=>b.kind===other&&!peers(intrinsicRelations(),left.key).has(b.key))
 editRelations(left.key)
 submit({related:[right.key,right.key]})
 check(peers(db.relations,right.key).has(left.key)&&db.relations.length===1,'bidirectional '+kind+' '+other)
 const originalSave=localStorage.setItem
 localStorage.setItem=()=>{throw Error('full')}
 editRelations(right.key);submit({related:[]})
 localStorage.setItem=originalSave
 check(db.relations.length===1,'failed removal restores pair')
 editRelations(right.key);submit({related:[]})
 check(!db.relations.length,'remove reverse link')
}
const eventFixture=JSON.stringify(db)
const audienceForm=db.courses.push(['2027-01-02','Audience','','all','',[{title:'Song',kind:'短文字',opts:[]}]])-1
db.details[audienceForm]={standalone:true}
const eventPoll=db.polls.push(['Event poll',1,['A','B'],[0,0],'','all'])-1
eventEdit(0)
submit({d:'2027-01-02',a:'19:00',b:'21:00',name:'Event',scope:db.codes[0],extraRelation:['poll:'+eventPoll,'form:'+audienceForm,'course:0']})
check(shows[0][3]===eventPoll&&peers(db.relations,'course:0').has('event:0'),'save primary and additional event links')
check(enrolled(audienceForm).length===db.groups[0].length&&missing(audienceForm).every(u=>db.groups[0].includes(u)),'restrict missing roster to linked event audience')
const linkedFixture=JSON.stringify(db)
const eventKey='event:0',formKey='form:'+audienceForm
const coursePlan=deletionPlan('course',[0,0])
const rootOnly=coursePlan.preview(new Set([formKey,'course:1']))
check(rootOnly.deleted.length===1&&rootOnly.choices.some(c=>c.key===eventKey),'only immediate children are eligible until a parent is selected')
const throughEvent=coursePlan.preview(new Set([eventKey,formKey,'course:1']))
check(throughEvent.deleted.length===3&&throughEvent.choices.some(c=>c.key===formKey),'course can include a selected activity and its form')
const eventOnly=deletionPlan('event',[0]).preview(new Set(['course:0']))
check(eventOnly.deleted.length===1&&eventOnly.impact.some(item=>item.key===formKey&&item.detail.includes('無法開啟')),'event cannot delete a course and explains last audience link')
check(!deletionPlan('form',[audienceForm]).preview(new Set([eventKey,'course:0'])).choices.length,'forms never delete parents')
shows[1][11]=audienceForm
db.answers.push({i:audienceForm,u:'Demo01',values:[['Song']]})
db.relations.push(['form:'+audienceForm,'course:0'])
const shared=deletionPlan('course',[0]).preview(new Set([eventKey,formKey]))
check(shared.choices.filter(c=>c.key===formKey).length===1&&shared.choices.find(c=>c.key===formKey).shared.length===1&&shared.lost===1,'deduplicate shared forms, count lost replies once and identify the remaining parent')
const batchPlan=deletionPlan('event',[0,1]).preview(new Set([formKey]))
check(batchPlan.deleted.length===3&&batchPlan.impact.some(item=>item.key==='course:0'),'bulk removal lists remaining course once')
const showDeletionUI=window.studio.showDeletion,saveDeletion=localStorage.setItem
let acceptDeletion
window.studio.showDeletion=(_,accept)=>{acceptDeletion=accept}
removeCourses([0])
const snapshotDeletion=JSON.stringify(db)
localStorage.setItem=()=>{throw Error('storage unavailable')}
acceptDeletion(new Set([eventKey,formKey]))
localStorage.setItem=saveDeletion
check(JSON.stringify(db)===snapshotDeletion&&db.events===shows,'failed cascade restores parents, responses and links')
removeCourses([0])
db.news[0][5]=formKey
acceptDeletion(new Set([eventKey,formKey]))
check(!meta(0).removed&&!shows[0][10]&&submissions(audienceForm).length===1,'changed data invalidates a pending deletion')
window.studio.showDeletion=showDeletionUI
removeForms([audienceForm])
check(modal.innerHTML.includes('1 份回覆')&&modal.innerHTML.includes('Event')&&modal.innerHTML.includes(shows[1][1])&&modal.innerHTML.includes(db.courses[0][1]),'confirm linked form deletion with count and affected items')
check(shows[0][11]===audienceForm&&submissions(audienceForm).length===1,'nothing changes before confirmation')
submit({})
check(shows[0][11]===null&&shows[1][11]===null&&!submissions(audienceForm).length&&!peers(db.relations,'form:'+audienceForm).size,'delete form unlinks every event and clears its replies')
check(shows[0][3]===eventPoll&&peers(db.relations,'course:0').has('event:0'),'keep unrelated event links')
removeShow(0)
check(!modal.innerHTML.includes('Audience'),'deleted form absent in later confirmation')
modal.close()
const legacyLinks=JSON.parse(JSON.stringify(db))
legacyLinks.events[1][11]=audienceForm
legacyLinks.relations.push(['course:0','form:'+audienceForm])
loadState(demoData,legacyLinks)
check(legacyLinks.events[1][11]===null&&!peers(legacyLinks.relations,'form:'+audienceForm).size,'repair stale form references on load')
restoreClubState(linkedFixture)
db.news[0][5]='course:0'
removeCourses([0]);submit({})
check(!peers(db.relations,'course:0').size&&!db.news[0][5]&&shows[0][11]===audienceForm,'remove course links without deleting related content')
restoreClubState(linkedFixture)
db.news[0][5]='poll:'+eventPoll
removeForms([-eventPoll-1]);submit({})
check(shows[0][3]===null&&!db.news[0][5]&&shows[0][11]===audienceForm,'remove primary poll and announcement links only')
restoreClubState(linkedFixture)
db.news[0][5]='event:0'
removeShow(0)
check(modal.innerHTML.includes('Event poll')&&modal.innerHTML.includes('Audience')&&modal.innerHTML.includes('僅解除'),'explain deletion effects')
submit({})
check(canPoll(eventPoll)&&!canPoll(eventPoll,false)&&!peers(db.relations,'course:0').has('event:0')&&enrolled(audienceForm).length===0,'apply deletion effects')
check(!db.news[0][5]&&!peers(intrinsicRelations(),'event:0').size,'deleted event has no active links')
const editablePoll=db.polls.length
db.polls.push(['改前問題',2,['甲','乙','丙'],[0,0,0],'2099-01-01','all'])
go(4);check(pollEditable(editablePoll)&&!pollEditable(0)&&app.innerHTML.includes('editLegacyPoll('+editablePoll+')')&&app.innerHTML.includes('aria-disabled="true"'),'only untouched open polls are editable')
editLegacyPoll(editablePoll);check(editor&&$('adminPage').textContent==='編輯投票'&&app.innerHTML.includes('改前問題')&&app.innerHTML.includes('丙'),'poll editor prefilled')
const datePoll={q:'成果發表日期',scope:'jp',opts:'2027/12/02,\n2027/12/09,\n2027/12/15,\n2027/12/23',max:5,end:'2027-04-10'}
check(app.innerHTML.includes('共 3 個選項')&&app.innerHTML.includes('name="max" value="2"'),'show the initial count and saved limit')
submit({...datePoll,q:'  '})
check(editor&&$('err').textContent.includes('投票問題'),'blank poll question')
submit({...datePoll,opts:'甲\n  \n'})
check(editor&&$('err').textContent.includes('至少填寫 2 個選項'),'empty lines are not options')
submit({...datePoll,opts:'甲\n 甲 \n乙'})
check(editor&&$('err').textContent.includes('重複'),'duplicate options after trimming')
check(db.polls[editablePoll][0]==='改前問題','invalid edits preserve the original poll')
submit({q:'改後問題',scope:'jp',opts:'一\n二',max:1,end:'2099-02-02'})
check(db.polls[editablePoll][0]==='改後問題'&&db.polls[editablePoll][1]===1&&db.polls[editablePoll][2].length===2&&db.polls[editablePoll][5]==='jp'&&db.polls[editablePoll][3].length===2&&!editor,'save edited poll in place and update its limit')
db.votes[db.groups[0][0]+':'+editablePoll]=[0];check(!pollEditable(editablePoll),'poll with votes is locked')
editLegacyPoll(editablePoll);check(!editor,'locked poll opens no editor')
const voter=db.groups[0][0],originalScope=db.polls[editablePoll][5]
db.polls[editablePoll][5]=db.codes[0]
check(pollProgress(editablePoll).count===1,'eligible vote counts towards progress')
db.off.push(voter)
check(pollProgress(editablePoll).count===0&&pollTotal(editablePoll)===1,'disabled voters retain historical votes only')
db.off.pop()
db.groups[1].push(db.groups[0].shift())
check(pollProgress(editablePoll).count===0&&pollCounts(editablePoll)[0][1]===1,'changing groups preserves the ballot')
db.retired.push(db.groups[1].pop())
check(pollTotal(editablePoll)===1&&!pollEditable(editablePoll),'removing the sole voter keeps the edit lock')
db.groups[0].unshift(db.retired.pop())
db.polls[editablePoll][5]=originalScope
db.polls.splice(editablePoll,1);delete db.votes[db.groups[0][0]+':'+editablePoll]
const removablePoll=db.polls.length
db.polls.push(['可刪投票',1,['甲','乙'],[0,0],'','all']);db.relations.push(['poll:'+removablePoll,'course:0'])
go(4);check(app.innerHTML.includes('可刪投票')&&app.innerHTML.includes('pickAllRows')&&app.innerHTML.includes('id="bulkBar"'),'poll table has selection and bulk bar')
removeForms([-removablePoll-1]);check(modal.innerHTML.includes('可刪投票')&&modal.innerHTML.includes('已投的票會保留'),'explain poll deletion')
submit({})
check(!canPoll(removablePoll)&&!app.innerHTML.includes('可刪投票')&&!peers(db.relations,'course:0').has('poll:'+removablePoll)&&!relationItems().has('poll:'+removablePoll),'delete poll hides it and clears its links')
// Every admin table shares the row preview and the bulk bar; extra actions live in the bar, not on the row.
const previewCourse=ids().find(i=>!meta(i).standalone&&canCourse(i)&&!meta(i).cancel)
go(7);check(app.innerHTML.includes('class="rowOpen"')&&app.innerHTML.includes("previewItem('course',")&&!app.innerHTML.split('id="courseTable"')[1].includes('moreBtn')&&app.innerHTML.includes('data-fn="copyCourse"')&&app.innerHTML.includes('data-fn="cancelCourses"'),'course rows keep edit only and bulk bar holds copy and cancel')
const adminUser=db.user,readsBefore=JSON.stringify(db.noticeReads||[])
previewItem('course',previewCourse)
check(modal.innerHTML.includes('previewBody')&&!modal.innerHTML.includes('學員預覽 ·')&&previewAction.inert&&modal.innerHTML.includes(db.courses[previewCourse][1])&&auth&&db.user===adminUser,'course preview is read-only and restores the admin session')
previewItem('news',0);check(modal.innerHTML.includes('previewBody')&&!modal.innerHTML.includes('學員預覽 ·')&&JSON.stringify(db.noticeReads||[])===readsBefore,'announcement preview does not mark anything as read')
previewItem('event',shows.findIndex(x=>!x[10]));check(modal.innerHTML.includes('previewBody')&&!modal.innerHTML.includes('學員預覽 ·')&&auth,'event preview opens as a member')
previewItem('poll',0);check(modal.innerHTML.includes('previewBody')&&!modal.innerHTML.includes('學員預覽 ·')&&auth,'poll preview opens as a member')
const previewForm=ids().find(i=>meta(i).standalone&&questions(i).length)
previewItem('form',previewForm);check(modal.innerHTML.includes('previewBody')&&!modal.innerHTML.includes('學員預覽 ·')&&modal.innerHTML.includes(db.courses[previewForm][1]),'form preview shows the questions')
previewItem('course',previewCourse+9999);check(auth,'unknown item preview is ignored')
modal.close()
cancelCourses([previewCourse]);check(modal.innerHTML.includes('取消 1 堂課程'),'bulk cancel asks first')
submit({});check(meta(previewCourse).cancel,'bulk cancel applies')
restoreCourses([previewCourse]);check(meta(previewCourse).cancel&&modal.innerHTML.includes('確認排程衝突'),'conflicting restore waits for confirmation');submit({});check(!meta(previewCourse).cancel,'bulk restore applies')
copyCourse([previewCourse]);check(editor&&$('adminPage').textContent==='複製課程','bulk copy opens the copy editor');closeEditor()
copyForm([previewForm]);check(editor&&$('adminPage').textContent==='複製表單','bulk copy opens the form editor');closeEditor()
go(9);check(app.innerHTML.includes('data-fn="copyForm"')&&app.innerHTML.includes('data-fn="exportForm"')&&!app.innerHTML.includes('moreBtn')&&!app.innerHTML.includes('學員預覽'),'form rows keep reply and edit only')
const liveShows=shows.flatMap((x,i)=>x[10]?[]:[i])
go(3);check(app.innerHTML.includes('pickAllRows')&&app.innerHTML.includes('data-fn="removeShows"')&&app.innerHTML.includes('previewItem(\'event\','),'event table has selection, preview and bulk delete')
removeShows(liveShows.slice(0,2));check(modal.innerHTML.includes('刪除 2 場活動'),'bulk event delete lists every event')
submit({});check(liveShows.slice(0,2).every(i=>shows[i][10]),'bulk event delete applies')
go(5);check(app.innerHTML.includes('pickAllRows')&&app.innerHTML.includes('data-fn="pinNews"')&&app.innerHTML.includes('previewItem(\'news\','),'announcement table has selection, preview and bulk actions')
const newsCount=db.news.length,pinnedBefore=db.news.filter(n=>n[4]).length
pinNews([0,1,2]);check(db.news.filter(n=>n[4]).length>=Math.min(3,newsCount)&&db.news.slice(0,3).every(n=>n[4]),'bulk pin marks announcements')
unpinNews(db.news.flatMap((n,i)=>n[4]?[i]:[]));check(!db.news.some(n=>n[4]),'bulk unpin clears pins')
removeNews([0,1]);check(modal.innerHTML.includes('刪除 2 則公告'),'bulk announcement delete asks first')
submit({});check(db.news.length===newsCount-2,'bulk announcement delete applies')
restoreClubState(eventFixture)
login('Demo01')
const hiddenCourse=db.courses.findIndex((row,i)=>!canCourse(i))
if(hiddenCourse>=0)check(!relationItems().has('course:'+hiddenCourse),'hidden course excluded from relations')
restoreClubState(relationFixture)
signOut()
const fixture=JSON.parse(JSON.stringify(demoData))
fixture.polls.reverse()
const sorted=initialData(fixture)
check(sorted.polls[sorted.events[0][3]][0]===demoData.polls[0].title,'stable poll linkage')
const empty=loadState({...fixture,courses:[],events:[],polls:[],announcements:[]},null)
check(!empty.courses.length&&!empty.events.length&&!empty.polls.length&&!empty.news.length,'empty data stays empty')
check(loadState(fixture,empty)===empty,'saved edits take precedence')
const oldDemo=initialData(demoData)
oldDemo.eventSeed=true
oldDemo.events.splice(3,2,['2026-12-26','Custom'])
oldDemo.rsvp[3]=['Demo01']
const updated=loadState(demoData,oldDemo)
check(updated.events.filter(e=>e[0]==='2026-12-25').length===3,'add two demo events')
check(updated.events[3][1]==='Custom'&&updated.rsvp[3][0]==='Demo01','keep existing event indices')
updated.events[4][1]='Renamed'
check(loadState(demoData,updated).events.length===6,'do not re-add renamed events')
const legacy=initialData(demoData)
delete legacy.dataVersion
legacy.polls[0].length=4
legacy.courses[2][2]=null
legacy.rsvp[0]=['Demo01']
legacy.courses[0][1]='Custom'
const migrated=loadState(demoData,legacy)
check(migrated.polls[0][4]===demoData.polls[0].deadline&&migrated.courses[2][2]==='大班課','legacy metadata')
check(migrated.rsvp[0][0]==='Demo01'&&migrated.courses[0][1]==='Custom','preserve saved user edits')
check(db.signedOut&&app.innerHTML.includes('id="sign"')&&!modal.open,'inline login')
check(authenticate('Demo01','wrong').includes('不正確')&&db.signedOut,'invalid credentials')
check(app.innerHTML.includes('type="password"')&&app.innerHTML.includes('revealPass'),'masked password and reveal control')
const tag={type:'小班課',scope:scopeInfo('A')}
const tags=window.studio.tags
check(tags([tag]).includes('中文 A')&&tags([tag]).includes('>小班<'),'responsive small class')
check(tags([{...tag,type:'大班課'},{...tag,type:'活動'}]).includes('>大班<'),'responsive type labels')
check(tags([tag,tag])===tags([tag])+tags([tag]),'two visible labels')
check(tags([tag,tag,tag]).includes('>+2<')&&tags([tag,tag,tag]).split('calPill').length===5,'compact count with full desktop tags')
for(const u of ['Demo01','Demo15','Demo17','Demo19','DemoStaff']){
 login(u)
 if(!auth){check(($('nav').innerHTML.match(/<button/g)||[]).length===4,'four tabs');check(!home().includes('class="tile"'),'no shortcuts');check(home().includes('最近課程')&&!home().includes('hero welcome'),'compact dashboard');check(home().includes('待辦事項'),'tasks')}
 for(const p of (auth?[6,1,7,8,2,3,9,4,10,5,11]:[0,1,7,3])){
 go(p);check(app.innerHTML.length>20,u+' page '+p)
 }
}
check(auth,'admin')
check(noticeTarget('course:2')?.title===db.courses[2][1]&&!noticeTarget('course:99999'),'announcement course target')
login('Demo15')
check(!noticeTarget('course:0')&&!noticeTarget('event:99999')&&!noticeTarget('poll:99999'),'unavailable announcement links')
login('DemoStaff')
build()
const input={title:'資源測試',practice:'練習第一段',scope:'jp',day:'2026-12-22',kind:'成果發表',a:'18:30',b:'20:15',resourceName:['note'],resourceUrl:['javascript:alert(1)']}
const count=db.courses.length
submit(input);check(db.courses.length===count,'invalid link')
input.resourceUrl=['https://example.org/file']
input.courseRelation=['event:0','poll:0','form:'+lessonForm.get(2)]
const beforeBatch=JSON.stringify([db.courses,db.details,db.relations])
const saveBatch=localStorage.setItem
localStorage.setItem=()=>{throw Error('quota')}
submit(input)
check(JSON.stringify([db.courses,db.details,db.relations])===beforeBatch,'restore all course and relation changes on failed batch')
localStorage.setItem=saveBatch
submit(input);check(db.courses.length===count+1,'single lesson')
check(input.courseRelation.every(target=>peers(db.relations,'course:'+count).has(target)),'course relations')
build(count);check(app.innerHTML.includes('<option selected>成果發表</option>'),'edit preserves showcase course type')
build(count,true);submit({...input,day:'2027-01-05'})
check(db.courses[count+1][0]==='2027-01-05','copy course')
login('Demo01');check(!canCourse(count),'scope')
login('Demo19');course(count);check(modal.innerHTML.includes('練習第一段')&&meta(count+1).practice==='練習第一段','copied practice visible');check(modal.innerHTML.includes('https://example.org/file'),'resource')
survey(lessonForm.get(2));submit({});check(!answerOf(lessonForm.get(2)),'required')
submit({a0:['音準'],a1:['合唱']});check(submissions(lessonForm.get(2)).length===1,'submit')
login('DemoStaff');survey(lessonForm.get(2));check(modal.innerHTML.includes('Demo19'),'report')
eventEdit();check(editor&&app.innerHTML.includes('class="editorPage"')&&!modal.open,'event editor is a page')
closeEditor();check(!editor,'cancel leaves the editor page')
build();check(editor&&!app.innerHTML.includes('<details')&&app.innerHTML.includes('課程資源'),'course editor shows every section')
closeEditor()
eventEdit();submit({d:'2027-01-12',a:'18:00',b:'19:00',name:'new',scope:'jp',where:'test',desc:'test'})
check(!editor,'saving returns to the list')
login('Demo19');check(events().includes('new'),'new event')
login('Demo01');check(!events().includes('>new<'),'event scope')
login('DemoStaff')
manageGroup();submit({name:'測試組'})
bulkAdd();submit({group:'4',names:'Ada,小艾\nBen,小班'})
check(db.groups[4].length===2,'bulk')
picks.push({value:'Ada'},{value:'Ben'});batchEdit();submit({dest:'2',n0:'小艾',n1:'小班'})
check(db.groups[2].includes('Ada'),'move')
let toast;const realNotice=flowNotice;flowNotice=(t,e,ok,a)=>{toast=a;return realNotice(t,e,ok,a)}
moveStudents({value:'3'});check(db.groups[3].includes('Ada')&&db.groups[3].includes('Ben')&&!db.groups[2].includes('Ada')&&toast?.label==='復原','move to group offers undo')
toast.run();check(db.groups[2].includes('Ada')&&!db.groups[3].includes('Ada'),'undo restores the group')
moveStudents({value:'3'});const stale=toast
moveStudents({value:'2'});stale.run()
check(db.groups[2].includes('Ada')&&!db.groups[3].includes('Ada'),'stale undo is refused')
flowNotice=realNotice
activeGroup=2;check(students().includes('Ada')&&!students().includes('Demo01')&&adminHeader(8).actions.some(a=>a.label==='新增群組'),'group chips filter the roster')
activeGroup=-1;check(!(2 in adminPages)&&!adminNames[2],'group page merged into students')
const priorTerm=db.term,priorPage=page
previewMember()
check(!auth&&page===0,'open member preview')
db.term='preview-only';save()
check(services.state.load().term===priorTerm,'preview does not persist')
returnToAdmin()
check(auth&&page===priorPage&&db.term===priorTerm&&shows===db.events,'restore admin view')
const write=localStorage.setItem
localStorage.setItem=()=>{throw Error('storage unavailable')}
toggleStudents(false)
check(!db.off.includes('Ada'),'failed edit keeps data')
localStorage.setItem=write
toggleStudents(false);check(db.off.includes('Ada'),'retry disables');login('Ada');check(auth,'disabled login')
toggleStudents(true);login('Ada');check(myClass()==='en','enabled login')
login('DemoStaff');build(-1,false,true)
const beforePollCount=db.polls.length,sharedForm=db.courses.length
let limit='5'
const sharedQuestion=(kind,title,opts='')=>({querySelector:s=>({value:({'.qt':title,'.qk':kind,'textarea':opts,'.choiceLimit':limit})[s],checked:true})})
$('questions').children=[sharedQuestion('複選','成果發表日期',datePoll.opts),sharedQuestion('短文字','留言')]
const surveySettings={title:'日期調查',day:'2026-12-18',shareResults:'on',scope:'jp',once:'on',anon:'on'}
submit(surveySettings)
check(editor&&db.courses.length===sharedForm&&$('err').textContent.includes('最多可選 4 項'),'explain the maximum instead of reporting missing options')
for(limit of ['0','-1','1.5']){
 submit(surveySettings)
 check(editor&&$('err').textContent.includes('整數'),'invalid form limit '+limit)
}
limit='2'
submit(surveySettings)
check(!editor&&db.polls.length===beforePollCount&&questions(sharedForm)[0].max===2,'new votes use forms')
login('Demo01');check(!formAccessible(sharedForm)&&!formStats(sharedForm).length,'form group restriction')
login('Demo19');check(formAccessible(sharedForm)&&!formStats(sharedForm).length,'wait for submission before revealing counts')
const choices=datePoll.opts.split('\n')
survey(sharedForm)
submit({a0:choices,a1:['secret']})
check(!answerOf(sharedForm)&&$('err').textContent.includes('最多可選 2'),'recheck limit on submission')
submit({a0:[choices[0],choices[0]],a1:['secret']})
check(!answerOf(sharedForm),'reject duplicate choices')
submit({a0:choices.slice(0,2),a1:['secret']})
const publicCounts=formStats(sharedForm)
check(publicCounts.length===1&&publicCounts[0].options[0].count===1&&!/secret|Demo19|留言/.test(JSON.stringify(publicCounts)),'share only choice totals')
meta(sharedForm).shareResults=false
check(!formStats(sharedForm).length,'opt out of sharing')
meta(sharedForm).shareResults=true
meta(sharedForm).until='2026-12-17'
login('Demo01');check(!formStats(sharedForm).length,'closed results remain group restricted')
login('Demo19')
signup(demoData.events.length);check(db.rsvp[demoData.events.length].includes('Demo19'),'registration')
signup(demoData.events.length);check(!db.rsvp[demoData.events.length].length,'withdraw')
login('DemoStaff')
build(-1,false,true)
$('questions').children=[{querySelector:s=>({value:({'.qt':'選擇一項','.qk':'單選','textarea':'甲\n乙'})[s],checked:true})}]
submit({title:'活動調查',day:'2026-12-18',scope:'jp',kind:'小班課',plan:'',once:'on'})
const fid=db.courses.length-1
check(meta(fid).standalone&&!canCourse(fid),'standalone isolation')
eventEdit(demoData.events.length);submit({d:'2027-01-12',a:'18:00',b:'19:00',name:'new',scope:'jp',where:'test',desc:'test',extraRelation:['form:'+fid]})
login('Demo19');check(showBody(shows[demoData.events.length]).split('survey('+fid+')').length===2,'single linked survey')
check(!onlineItems().some(t=>t.id==='form:'+fid),'no separate linked survey')
survey(fid);submit({a0:['甲']});check(answerOf(fid).values[0][0]==='甲','standalone submission')
check(!modal.innerHTML.includes('我的表單')&&showBody(shows[demoData.events.length]).includes('查看我的回答'),'correct confirmation and review')
survey(fid);check(modal.innerHTML.includes('已送出'),'locked answers')
check(!linkSafe('data:text/html,abc')&&!linkSafe('https://a:b@example.org'),'url policy')
login('DemoStaff');removeCourses([count]);submit({})
check(!canCourse(count)&&canCourse(count+1),'soft delete')
courseState(count+1);submit({})
check(meta(count+1).cancel&&canCourse(count+1),'cancel keeps the course')
courseState(count+1);submit({})
check(!meta(count+1).cancel,'restore a cancelled course')
check(JSON.parse(localStorage.getItem(key)).answers.length===3,'saved responses including the shared form')
const flags=new Set()
app.classList={toggle(k,on){if(on)flags.add(k);else flags.delete(k)},remove(k){flags.delete(k)},add(k){flags.add(k)}}
app.querySelectorAll=()=>[{}]
go(1)
check(flags.has('fresh')&&!flags.has('sequenced'),'offline fallback')
render()
check(!flags.has('fresh'),'no repeat on data refresh')
let cleanups=0,steps=0
window.gsap={timeline(){return {from(){steps++},revert(){cleanups++}}}}
go(0)
check(flags.has('sequenced')&&steps===3,'home motion')
go(7)
check(cleanups===1,'previous timeline removed')
login('Demo01')
profileMenu();check(modal.innerHTML.includes('請假紀錄'),'profile menu')
ownClass();check(modal.innerHTML.includes('Demo01')&&!modal.innerHTML.includes('Demo15'),'only own group')
allNotices();check(modal.innerHTML.includes('全部公告'),'news modal')
go(1);change(0)
check(app.innerHTML.includes('aria-current="date"')&&app.innerHTML.includes('2026 年 12 月'),'today and localized month')
check(swipeMonth(-85,7,390)===1&&swipeMonth(85,5,390)===-1,'both swipe directions')
check(!swipeMonth(-18,3,390)&&!swipeMonth(79,92,390),'tap and vertical movement')
const listeners={},savedQuery=app.querySelector
app.querySelector=q=>q==='.monthFrame'?{clientWidth:360,addEventListener(k,cb){listeners[k]=cb}}:null
bindMonth()
const touch={target:{},pointerId:8,button:0,isPrimary:true,clientX:260,clientY:110}
listeners.pointerdown(touch);listeners.pointerup({...touch,clientX:152})
check(m===1,'actual left swipe handler')
listeners.pointerdown(touch);listeners.pointercancel();listeners.pointerup({...touch,clientX:152})
check(m===1,'cancelled pointer')
listeners.pointerdown(touch);listeners.pointerup({...touch,clientX:343})
check(m===0,'actual right swipe handler')
app.querySelector=savedQuery
change(-1);check(m===0,'first month bound')
change(1);check(!day&&app.innerHTML.includes('2027 年 1 月'),'new year with no automatic selection')
change(14);check(app.innerHTML.includes('data-day="29"')&&!app.innerHTML.includes('data-day="30"'),'leap year')
change(24);change(25);check(m===24,'last month bound')
change(monthIndex(taipeiDay()));check(day===taipeiDay(),'today navigation')
go(3);filterEvents(0);check(app.innerHTML.includes('下期想加開'),'unlinked polls')
check(app.innerHTML.includes('近期活動')&&app.innerHTML.includes('歷史活動')&&!app.innerHTML.includes('即將開始'),'two activity tabs')
check(app.innerHTML.includes('冬日小唱會')&&app.innerHTML.indexOf('下期想加開')<app.innerHTML.indexOf('冬日小唱會'),'recent mixed ordering')
check(!onlineItems().some(r=>r.id==='poll:0')&&showBody(shows[0]).split('openPoll(0)').length===2&&!showBody(shows[0]).includes("openRelation('poll:0')"),'single embedded vote')
const locked=onlineCard({label:'問卷',title:'未開放測試',id:'form:future',group:'all',phase:1,due:'2027-03-17',state:'未開放',open:null})
for(const count of [1,6,7]){
 const cards=Array.from({length:count},(_,i)=>({...locked,id:'form:'+i}))
 const markup=window.studio.page({...eventModel(),cards,counts:[count,0],tab:0})
 check(markup.split('class="dayStamp"').length===2,'same date shares one stamp '+count)
 check(markup.split('class="scheduleRow"').length===count+1&&markup.includes('未開放')&&!markup.includes('aria-haspopup="dialog"'),'unavailable forms remain visible '+count)
}
const originalNow=Date.now
Date.now=()=>Date.parse('2026-12-23T10:00:00+08:00')
check(!onlineItems().some(r=>r.id==='poll:0')&&showBody(shows[0]).includes('查看結果'),'closed poll stays attached')
filterEvents(1)
check(!events().includes('冬日小唱會')&&events().includes('下期想加開'),'independent poll history')
Date.now=()=>Date.parse('2026-12-25T20:00:00+08:00')
filterEvents(0);check(events().includes('冬日小唱會')&&events().includes('進行中'),'in progress')
Date.now=()=>Date.parse('2027-01-10T20:00:00+08:00')
filterEvents(1);check(events().indexOf('獨唱練習夜')<events().indexOf('冬日小唱會')&&!events().includes('查看歌單'),'past order without song list')
filterEvents(0);check(events().includes('近期沒有活動'),'empty activity state')
Date.now=originalNow;filterEvents(0)
const oldStart=shows[0][6]
shows[0][6]='19:30'
Date.now=()=>Date.parse('2026-12-25T19:29:00+08:00')
const stamp=activityClock()
Date.now=()=>Date.parse('2026-12-25T19:30:00+08:00')
check(activityClock()!==stamp&&showPhase(shows[0])===0,'half-hour start')
shows[0][6]=oldStart
Date.now=originalNow;filterEvents(0)
check(app.innerHTML.includes('cardOpen')&&/datetime="2026-12-25"/i.test(app.innerHTML)&&app.innerHTML.includes('週五'),'timeline weekdays')
signup(1)
check(app.innerHTML.includes('isEnrolled')&&app.innerHTML.includes('已報名')&&!app.innerHTML.includes('取消報名'),'registration on schedule row')
signup(1)
check(!enrolledShow(shows[1])&&app.innerHTML.includes('開放報名'),'withdraw on schedule row')
go(0);signup(0);check(!homework().some(j=>j.label==='填寫歌曲'),'no song task after signup')
db.polls.forEach((p,i)=>db.votes[db.user+':'+i]=[0])
survey(lessonForm.get(2));submit({a0:['音準'],a1:['暖聲']})
const invites=homework()
check(invites.length>0&&invites.every(job=>job.label==='參加活動'&&job.id!=='event:0'),'only pending registrations remain after form and poll completion')
for(const invite of invites)invite.action()
check(!home().includes('class="tasks"')&&!home().includes('待投票')&&!home().includes('待填表單'),'hide empty tasks and duplicate summary actions')
check(courseDetails(2).includes('lessonLeave')&&!courseDetails(2).includes('dayContent'),'agenda slides reuse the lesson details without a nested scroller')
signOut();check(db.signedOut&&!$('nav').innerHTML,'logout')
const layer=$('loginNotes'),nodes=[]
layer.append=n=>nodes.push(n)
layer.replaceChildren=()=>{nodes.length=0}
document.createElementNS=()=>({style:{},setAttribute(){}})
let advance,frame
Object.assign(window,{innerWidth:390,innerHeight:840,setTimeout(){},clearTimeout(){},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null}})
window.gsap.to=(a,opt)=>{advance=t=>{a.progress=t;opt.onUpdate();if(t===1)opt.onComplete()};return {kill(){}}}
authenticate('Demo01','bad')
check(!nodes.length&&db.signedOut,'no notes for failed login')
login('Demo01')
check(nodes.length===10&&!layer.hidden&&flags.has('loginArrival'),'mobile login')
advance(.3)
const pos=()=>Number(nodes[0].style.transform.split(',')[1].replace('px',''))
const y=pos()
advance(.6)
check(pos()<y,'rising notes')
advance(1)
check(!nodes.length&&layer.hidden,'completion cleanup')
go(1);go(0);login('Demo17')
check(!nodes.length,'no replay on navigation or account switch')
signOut()
window.innerWidth=1300
login('DemoStaff');check(auth&&$('nav').innerHTML.includes('表單管理'),'admin re-login')
check(nodes.length===18,'desktop admin notes')
go(7)
{
 const before=JSON.stringify(db)
 const record=(line,title,group,teacher,from='19:00',to='21:00')=>({
  line,values:['2028-02-29',title,group,teacher,from,to,'','','','','']
 })
 const a=record(2,'春季合唱','A','林晴')
 const b=record(3,'和聲練習','B','林 晴')
 const pendingTeachers=previewCourseFile([a,b,{...a,line:4}])
 check(!pendingTeachers.publish&&pendingTeachers.teacherChoices.length===1&&pendingTeachers.teacherChoices[0].lines.join()==='2,3','unmatched names require a decision, once per normalized name')
 check(!pendingTeachers.changeTeacher('林晴','missing').publish,'reject unknown teacher IDs')
 const batch=pendingTeachers.changeTeacher('林晴','new')
 const unknown=previewCourseFile([a,record(3,'春季合唱','中文甲','林晴'),record(4,'和聲練習','中文 甲','林晴')])
 check(!unknown.publish&&unknown.corrections.length===1&&unknown.corrections[0].lines.join()==='3,4','collect unresolved group rows without guessing the audience')
 const groupKey=unknown.corrections[0].key
 check(!unknown.changeGroup(groupKey,'missing').publish,'invalid group IDs cannot be used for import')
 const fixed=unknown.changeGroup(groupKey,'A').changeTeacher('林晴','new')
 check(fixed.lessons.length===2&&fixed.skipped.length===1&&fixed.warnings.length===1,'group correction rechecks duplicates and collisions')
 const remapped=fixed.changeGroup(groupKey,'B')
 check(remapped.lessons.length===3&&remapped.lessons[1].slot.scope==='B'&&!remapped.skipped.length,'changing the correction restores previously skipped rows')
 const blank=previewCourseFile([{...record(2,'空白班級','',''),hasGroupColumn:true}])
 check(!blank.publish&&blank.changeGroup('','A').lessons[0].slot.scope==='A','empty cells in the group column must be confirmed')
 check(batch.lessons.length===2&&batch.skipped.length===1&&batch.added.length===1,'deduplicate workbook rows and teacher names')
 check(batch.warnings.length===1&&batch.warnings[0].includes('同一老師（林晴）'),'new teachers participate in batch conflict detection')
 check(batch.publish(false)&&before===JSON.stringify(db),'require conflict approval before saving')
 const invalid=previewCourseFile([a,record(3,'時段測試','A','','21:00','19:00')])
 check(invalid.errors[0].includes('第 3 列')&&!invalid.publish&&before===JSON.stringify(db),'reject the whole batch on one bad time')
 const teacher=db.teachers.find(t=>t.active)
 const reassigned=batch.changeTeacher('林晴',teacher.id)
 check(!reassigned.added.length&&reassigned.lessons.every(l=>l.slot.teacherIds[0]===teacher.id),'replace all occurrences without creating a new teacher')
 const omitted=reassigned.changeTeacher('林晴','skip')
 check(!omitted.warnings.length&&!omitted.added.length&&omitted.lessons.every(l=>!l.slot.teacherIds.length),'unassign teacher and recheck conflicts')
 const lesson=previewCourseFile([record(2,'小班測試',db.labels[0],teacher.name)])
 check(!lesson.added.length&&lesson.lessons[0].slot.teacherIds[0]===teacher.id,'reuse existing teacher and group')
 teacher.active=false
 check(lesson.publish(true)&&db.courses.length===JSON.parse(before).courses.length,'changed state invalidates preview')
 teacher.active=true
 const event=shows.find(s=>!s[10])
 const eventOverlap=record(2,'活動同時段','全社','',event[6],event[7])
 eventOverlap.values[0]=event[0]
 check(previewCourseFile([eventOverlap]).warnings.some(w=>w.includes('活動「'+event[1]+'」')),'check workbook against scheduled events')
 check(courseFileRows(ids()).length===ids().filter(i=>canCourse(i)&&!meta(i).cancel).length,'exclude forms and cancelled classes from exports')
 check(!lesson.publish(false)&&db.courses.at(-1)[3]===db.codes[0],'append a single group lesson')
 check(previewCourseFile([record(2,'小班測試','A','')]).skipped.length===1,'reimport preserves the existing assignment')
}
signOut()
check(!courseFileRows([0]).length&&!canManageCourseFiles(),'no workbook access after sign-out')
check(!nodes.length&&layer.hidden,'logout cleanup')
delete window.gsap
login('Demo01')
check(nodes.length===18&&frame,'offline login')
frame(performance.now()+4000)
check(layer.hidden&&!nodes.length,'offline completion')
return checks.length`)
console.log(run(document,window,localStorage,matchMedia,setInterval,formData,picks,previewAction),'checks passed')
