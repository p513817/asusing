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
  jsx:'automatic',bundle:true,write:false,platform:'node',format:'cjs',packages:'external'
})
const mod={exports:{}}
new Function('require','module',renderer.outputFiles[0].text)(createRequire(import.meta.url),mod)
const ui=mod.exports
// END SSR
const reserved = /^(?:function|const|let|var)\s+(?:top|window|document|location|self|parent|frames|history|navigator|closed)\b/m
if(reserved.test(app)) throw Error('Conflicting browser global: '+app.match(reserved)[0])
const elements={},picks=[],storage={}
const document={body:{classList:{toggle(){},contains(){return false}}},getElementById:id=>elements[id]??={setAttribute(){},showModal(){this.open=true},close(){this.open=false},children:[]},addEventListener(){},querySelectorAll:()=>picks}
const window={scrollTo(){}},matchMedia=()=>({addEventListener(){}}),setInterval=()=>{},localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}
const formData=class{constructor(t){this.get=k=>t[k]??'';this.getAll=k=>t[k]??[]}}
window.studio={
 ...ui,
 paint(screen){
  document.getElementById('app').innerHTML=ui.page(screen.view)
  document.getElementById('nav').innerHTML=ui.nav(screen)
 }
}
const run=new Function('document','window','localStorage','matchMedia','setInterval','FormData','picks',app+'\n'+String.raw`Date.now=()=>Date.parse('2026-12-18T16:00:00+08:00')
const checks=[]
function check(value,label){if(!value)throw Error(label);checks.push(label)}
function submit(target,id='desk'){$(id).onsubmit({preventDefault(){},target})}
function login(user){return authenticate(user,user)}
const home=()=>window.studio.page(homeModel())
const events=()=>window.studio.page(eventModel())
login('DemoStaff')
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
submit({d:'2027-01-02',a:'19:00',b:'21:00',name:'Event',scope:db.codes[0],primaryPoll:String(eventPoll),related:String(audienceForm),extraRelation:['course:0']})
check(shows[0][3]===eventPoll&&peers(db.relations,'course:0').has('event:0'),'save primary and additional event links')
check(enrolled(audienceForm).length===db.groups[0].length&&missing(audienceForm).every(u=>db.groups[0].includes(u)),'restrict missing roster to linked event audience')
removeShow(0)
check(modal.innerHTML.includes('Event poll')&&modal.innerHTML.includes('Audience')&&modal.innerHTML.includes('僅解除'),'explain deletion effects')
submit({})
check(!canPoll(eventPoll)&&!peers(db.relations,'course:0').has('event:0')&&enrolled(audienceForm).length===0,'apply deletion effects')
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
const input={title:'資源測試',practice:'練習第一段',scope:'jp',day:'2026-12-22',kind:'小班課',weeks:'3',resourceName:['note'],resourceUrl:['javascript:alert(1)']}
const count=db.courses.length
submit(input);check(db.courses.length===count,'invalid link')
input.resourceUrl=['https://example.org/file']
input.courseRelation=['event:0','poll:0','form:2']
const beforeBatch=JSON.stringify([db.courses,db.details,db.relations])
const saveBatch=localStorage.setItem
localStorage.setItem=()=>{throw Error('quota')}
submit(input)
check(JSON.stringify([db.courses,db.details,db.relations])===beforeBatch,'restore all course and relation changes on failed batch')
localStorage.setItem=saveBatch
submit(input);check(db.courses.length===count+3,'repeat')
for(let i=count;i<count+3;i++)check(input.courseRelation.every(target=>peers(db.relations,'course:'+i).has(target)),'share batch relations '+i)
check(db.courses[count+2][0]==='2027-01-05','year rollover')
login('Demo01');check(!canCourse(count),'scope')
login('Demo19');course(count);check(modal.innerHTML.includes('練習第一段')&&meta(count+2).practice==='練習第一段','batch practice visible');check(modal.innerHTML.includes('https://example.org/file'),'resource')
survey(2);submit({});check(!answerOf(2),'required')
submit({a0:['音準'],a1:['合唱']});check(submissions(2).length===1,'submit')
login('DemoStaff');survey(2);check(modal.innerHTML.includes('Demo19'),'report')
eventEdit();submit({d:'2027-01-12',a:'18:00',b:'19:00',name:'new',scope:'jp',where:'test',desc:'test'})
login('Demo19');check(events().includes('new'),'new event')
login('Demo01');check(!events().includes('>new<'),'event scope')
login('DemoStaff')
manageGroup();submit({name:'測試組'})
bulkAdd();submit({group:'4',names:'Ada,小艾\nBen,小班'})
check(db.groups[4].length===2,'bulk')
picks.push({value:'Ada'},{value:'Ben'});batchEdit();submit({dest:'2',n0:'小艾',n1:'小班'})
check(db.groups[2].includes('Ada'),'move')
const priorTerm=db.term,priorPage=page
previewMember()
check(!auth&&page===0,'open member preview')
db.term='preview-only';save()
check(services.state.load().term===priorTerm,'preview does not persist')
returnToAdmin()
check(auth&&page===priorPage&&db.term===priorTerm&&shows===db.events,'restore admin view')
const write=localStorage.setItem
localStorage.setItem=()=>{throw Error('storage unavailable')}
toggleStudents(false);submit({})
check(modal.open&&!db.off.includes('Ada')&&$('err').textContent.includes('儲存失敗'),'failed edit can retry')
localStorage.setItem=write
submit({});login('Ada');check(auth,'disabled login')
toggleStudents(true);submit({});login('Ada');check(myClass()==='en','enabled login')
login('DemoStaff');newPoll();submit({q:'new vote',scope:'jp',opts:'yes\nno',max:1,end:'2027-01-05'})
login('Demo01');check(!canPoll(3),'poll visibility')
login('Demo19');check(canPoll(3),'poll access')
signup(demoData.events.length);check(db.rsvp[demoData.events.length].includes('Demo19'),'registration')
signup(demoData.events.length);check(!db.rsvp[demoData.events.length].length,'withdraw')
login('DemoStaff')
build(-1,false,true)
$('questions').children=[{querySelector:s=>({value:({'.qt':'選擇一項','.qk':'單選','textarea':'甲\n乙'})[s],checked:true})}]
submit({title:'活動調查',day:'2026-12-18',scope:'jp',kind:'小班課',plan:'',once:'on'})
const fid=db.courses.length-1
check(meta(fid).standalone&&!canCourse(fid),'standalone isolation')
eventEdit(demoData.events.length);submit({d:'2027-01-12',a:'18:00',b:'19:00',name:'new',scope:'jp',where:'test',desc:'test',related:String(fid)})
login('Demo19');check(events().includes('survey('+fid+')'),'linked survey')
check(!onlineItems().some(t=>t.run==='survey('+fid+')'),'no separate linked survey')
survey(fid);submit({a0:['甲']});check(answerOf(fid).values[0][0]==='甲','standalone submission')
check(!modal.innerHTML.includes('我的表單')&&events().includes('查看我的回答'),'correct confirmation and review')
survey(fid);check(modal.innerHTML.includes('已送出'),'locked answers')
check(!linkSafe('data:text/html,abc')&&!linkSafe('https://a:b@example.org'),'url policy')
login('DemoStaff');courseState(count,true);submit({})
check(!canCourse(count)&&canCourse(count+1),'soft delete')
check(JSON.parse(localStorage.getItem(key)).answers.length===2,'saved responses')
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
check(!onlineItems().some(r=>r.run==='openPoll(0)')&&events().split('openPoll(0)').length===2,'single embedded vote')
const originalNow=Date.now
Date.now=()=>Date.parse('2026-12-23T10:00:00+08:00')
check(!onlineItems().some(r=>r.run==='openPoll(0)')&&events().includes('查看結果'),'closed poll stays attached')
filterEvents(1)
check(!events().includes('冬日小唱會')&&events().includes('下期想加開'),'independent poll history')
Date.now=()=>Date.parse('2026-12-25T20:00:00+08:00')
filterEvents(0);check(events().includes('冬日小唱會')&&events().includes('進行中'),'in progress')
Date.now=()=>Date.parse('2027-01-10T20:00:00+08:00')
filterEvents(1);check(events().indexOf('獨唱練習夜')<events().indexOf('冬日小唱會')&&events().includes('查看歌單'),'past order and songs')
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
check(app.innerHTML.includes('gigRow')&&app.innerHTML.includes('2026/12/25')&&!app.innerHTML.includes('12.25'),'compact cards')
Object.assign($('rail'),{children:[{},{}],scrollWidth:692,clientWidth:340,scrollLeft:352})
signup(1)
check(eventIndex()===1&&app.innerHTML.includes('class="withdraw"'),'registration on card two')
signup(1)
check($('rail').scrollLeft===352&&eventIndex()===1,'withdraw on card two')
$('rail').scrollLeft=0;restoreRail(352)
check(eventIndex()===1&&$('rail').scrollLeft===352,'song and poll scroll restoration')
go(0);signup(0);check(homework().some(j=>j.label==='填寫歌曲'&&j.title===shows[0][1]),'song task added')
db.songs.push({day:shows[0][0],user:db.user,title:'Test',artist:''})
check(!homework().some(j=>j.label==='填寫歌曲'&&j.title===shows[0][1]),'song task removed')
db.polls.forEach((p,i)=>db.votes[db.user+':'+i]=[0])
survey(2);submit({a0:['音準'],a1:['暖聲']})
check(!home().includes('class="tasks"'),'hide empty tasks')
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
check(nodes.length===17&&!layer.hidden&&flags.has('loginArrival'),'mobile login')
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
check(nodes.length===31,'desktop admin notes')
signOut()
check(!nodes.length&&layer.hidden,'logout cleanup')
delete window.gsap
login('Demo01')
check(nodes.length===31&&frame,'offline login')
frame(performance.now()+4000)
check(layer.hidden&&!nodes.length,'offline completion')
return checks.length`)
console.log(run(document,window,localStorage,matchMedia,setInterval,formData,picks),'checks passed')
