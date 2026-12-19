import {readFileSync} from 'node:fs'
import {serviceBundle} from '../scripts/services.mjs'
const src=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')
const extract=(name,start,end)=>{
 const source=src(name)
 const a=source.indexOf('function '+start+'('),b=source.indexOf('function '+end+'(',a)
 if(a<0||b<0)throw Error('Missing function in '+name)
 return source.slice(a,b)
}
const setup=`
let count=0,ok=true,error='',rendered='',callback,opened='',week='3'
const check=(v,n)=>{if(!v)throw Error(n);count++}
const db={courses:[],details:{},polls:[],leave:{},rsvp:{},user:'Demo01',groups:[['Demo01']],codes:['A'],answers:[]}
const demoConfig={calendar:{start:'2026-12-01',end:'2028-12-31'}},finalMonth=24
const taipeiDay=()=> '2026-12-22',monthIndex=d=>Number(d.slice(5,7))-12+12*(Number(d.slice(0,4))-2026)
const Date=class extends globalThis.Date{static now(){return globalThis.Date.parse('2026-12-22T09:00:00+08:00')}}
const endTime=d=>Date.parse(d+'T21:00:00+08:00')
const localStorage={setItem(){if(!ok)throw Error()}},key='test'
const fail=t=>error=t,flowNotice=t=>rendered=t,modal={close(){}},render=()=>{}
const panel=(title,body,cb)=>callback=cb,esc=String,field=()=>'',courseType=i=>db.courses[i][2]
const ids=()=>db.courses.map((_,i)=>i),linkedVisible=()=>true
const data={get:k=>k==='weeks'?week:k==='start'?'2026-12-21':'',getAll:()=>[]}
const row=['2026-12-22','Chorus','小班課','A','',[]]
`
const cases=`
auth=true
check(!lessonDates('2027-02-29',1).length,'invalid date')
check(lessonDates('2028-02-29',1).length===1,'leap date')
check(!lessonDates('2028-12-30',2).length,'limit')
check(!lessonDates('2027-01-01',53).length,'week cap')
check(!lessonDates('2027-01-01',1.5).length,'fraction')
schedule(-1,row,data,false,false,false)
check(db.courses.length===3&&db.courses[2][0]==='2027-01-05','weekly rollover')
check(db.details[2].start==='2027-01-04','shift questions')
ok=false
schedule(0,row,data,true,false,false)
check(db.courses.length===3&&Object.keys(db.details).length===3,'rollback')
moveLesson(0);callback({get:()=> '2026-12-23'})
check(db.courses[0][0]===row[0],'rollback move')
ok=true
callback({get:()=> '2026-12-23'})
check(db.courses[0][0]==='2026-12-23'&&db.details[0].start==='2026-12-21','move')
week='1'
schedule(0,row,data,true,false,false)
check(db.courses.length===4&&db.courses[0][0]==='2026-12-23','copy')
auth=false
db.courses[1][3]='B'
check(!agendaCourses('2026-12-29').length,'group restriction')
agendaType='活動'
check(!agendaCourses('2026-12-23').length,'events only')
agendaType='小班課'
check(agendaCourses('2026-12-23')[0]===0,'class filter')
const shows=[['2027-01-03','Concert','A',null,null,null,'19:00']]
const visibleShows=()=>shows,showPhase=()=>1,hasSong=()=>false,$=id=>id==='rail'?null:({desk:form,draftStatus:status,resources:{},questions:{}})[id],restoreRail=()=>{},pop=(t,b)=>opened=t+b,btn=label=>label
signup(0)
check(db.rsvp[0].includes('Demo01')&&opened.includes('填寫歌曲'),'follow-up')
ok=false;signup(0)
check(db.rsvp[0].includes('Demo01'),'rsvp save failure')
ok=true;signup(0)
check(!db.rsvp[0].length,'withdraw')
const canPoll=i=>i!==1,ended=()=>false,voted=()=>false,deadlineFor=i=>i?'2026-12-21':'2026-12-23'
db.polls=[1,2,3];db.courses[0][5]=[{}];db.courses[1][5]=[{}]
const openPoll=i=>opened=i,surveyTarget=dashboardLinks()
check(surveyTarget[1][1]==='2 項'&&surveyTarget[2][1]==='1 份','dashboard scope')
surveyTarget[1][2]();check(opened===2,'earliest poll')
const memory=new Map(),sessionStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
let record,resume
const status={before(node){resume=node}},title={value:'Original',type:'text'}
const form={elements:{},isConnected:true,querySelector(){return null},querySelectorAll:s=>s==='input,textarea,select'?[title]:[],addEventListener(k,f){record=f},removeEventListener(){}}
const document={createElement:()=>({dataset:{},remove(){}})}
const window={addEventListener(){},removeEventListener(){},confirm:()=>false}
Object.assign(modal,{addEventListener(){},removeEventListener(){},querySelector:()=>status})
class MutationObserver{observe(){}disconnect(){}}
auth=true
bindLessonDraft(-1,false,true,false)
title.value='New song';record()
check(memory.size===1&&!allowEditorClose(),'draft written and exit warning')
finishLessonDraft()
title.value='Original'
bindLessonDraft(-1,false,true,false)
resume.onclick()
check(title.value==='New song','restore draft')
finishLessonDraft(true)
check(memory.size===0&&allowEditorClose(),'discard on publish')
return count`
const run=new Function([setup,serviceBundle,"const services=ClubServices.create(ClubServices.mockProvider(key,{user:'test-admin',password:'fixture'},()=>localStorage,()=>sessionStorage))",src('domain'),src('admin/forms'),src('questionnaire'),
 extract('admin/overview','courseTable','settings'),extract('admin/activities','signup','eventIntro'),cases].join('\n'))
console.log(run(),'workflow checks passed')
