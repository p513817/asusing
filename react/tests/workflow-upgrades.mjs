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
let count=0,ok=true,error='',rendered='',callback,opened=''
const check=(v,n)=>{if(!v)throw Error(n);count++}
const db={courses:[],details:{},polls:[],leave:{},rsvp:{},user:'Demo01',groups:[['Demo01']],codes:['A'],answers:[]}
const demoConfig={calendar:{start:'2026-12-01',end:'2028-12-31'}},finalMonth=24
const taipeiDay=()=> '2026-12-22',monthIndex=d=>Number(d.slice(5,7))-12+12*(Number(d.slice(0,4))-2026)
const Date=class extends globalThis.Date{static now(){return globalThis.Date.parse('2026-12-22T09:00:00+08:00')}}
const clubNow=()=>Date.now(),playMode=false
const endTime=d=>Date.parse(d+'T21:00:00+08:00')
const localStorage={getItem(){return this.value},setItem(_,v){if(!ok)throw Error();this.value=v}},key='test'
const fail=t=>error=t,flowNotice=t=>rendered=t,modal={close(){}},render=()=>{}
const panel=(title,body,cb)=>callback=cb,editorPage=panel,esc=String,field=()=>'',courseType=i=>db.courses[i][2]
const ids=()=>db.courses.map((_,i)=>i),linkedVisible=()=>true
const data={get:k=>k==='a'?'17:30':k==='b'?'18:40':k==='start'?'2026-12-21':'',getAll:()=>[]}
const row=['2026-12-22','Chorus','小班課','A','',[]]
`
const cases=`
auth=true
check(!validLessonDay('2027-02-29')&&validLessonDay('2028-02-29'),'leap date')
check(!validTimes('20:00','19:00')&&!validTimes('19:00','19:00'),'invalid times')
schedule(-1,row,data,false,false,false)
check(db.courses.length===1&&lessonFrom(0)==='17:30'&&lessonTo(0)==='18:40','custom times')
ok=false
schedule(0,row,data,true,false,false)
check(db.courses.length===1&&Object.keys(db.details).length===1,'rollback')
ok=true
schedule(0,['2026-12-23',...row.slice(1)],data,false,false,false)
check(db.courses[0][0]==='2026-12-23'&&db.details[0].start==='2026-12-21','edit moves the lesson date in place')

schedule(0,row,data,true,false,false)
check(db.courses.length===2&&db.courses[0][0]==='2026-12-23','copy')
auth=false
db.courses[1][3]='B'
check(!agendaCourses('2026-12-22').length,'group restriction')
check(agendaCourses('2026-12-23')[0]===0,'visible course')
const shows=[['2027-01-03','Concert','A',null,null,null,'19:00']]
const enrolledShow=s=>!!db.rsvp[shows.indexOf(s)]?.includes(db.user),openEventDetails=s=>opened=s[1]
const visibleShows=()=>shows.filter(s=>!s[10]&&allowed(s[2])),showPhase=s=>s[0]>taipeiDay()?1:2,$=id=>({desk:form,draftStatus:status,resources:{},questions:{}})[id],pop=(t,b)=>opened=t+b,btn=label=>label
signup(0)
check(db.rsvp[0].includes('Demo01')&&rendered==='報名成功'&&opened==='','signup notice without song prompt')
ok=false;signup(0)
check(db.rsvp[0].includes('Demo01'),'rsvp save failure')
ok=true;signup(0)
check(!db.rsvp[0].length,'withdraw')
const canPoll=i=>i!==1,ended=()=>false,voted=()=>false,deadlineFor=i=>i?'2026-12-21':'2026-12-23'
db.polls=[1,2,3];db.courses[0][5]=[{}];db.courses[1][5]=[{}]
const openPoll=i=>opened=i,jobs=homework()
check(jobs.length===4&&jobs.filter(job=>job.id.startsWith('poll:')&&job.label==='填寫表單').length===2,'dashboard scope')
jobs[0].action();check(opened===2,'earliest poll')
const invite=jobs.find(j=>j.id==='event:0')
invite.details();check(opened==='Concert'&&invite.start==='19:00','home event details')
invite.action();invite.action()
check(enrolledShow(shows[0])&&!homework().some(j=>j.id===invite.id),'joined event leaves home without toggling twice')
signup(0)
check(homework().some(j=>j.id===invite.id),'withdrawn event returns to home')
const formJobs=()=>homework().filter(job=>job.id==='form:0').length
db.details[0].standalone=true
check(formJobs()===1,'standalone form remains available')
shows[0][11]=0
shows.push([...shows[0]])
check(formJobs()===0,'hide linked form before signup')
signup(1)
check(formJobs()===1,'joining either of two events reveals the shared form')
signup(0)
check(formJobs()===1,'two registrations produce one form task')
db.answers.push({u:db.user,i:0,values:[['Yes']]})
check(formJobs()===0,'completed questionnaire stays hidden')
db.answers.pop()
signup(0);signup(1)
check(formJobs()===0,'withdrawing from the last event hides the questionnaire')
shows[0][0]=shows[1][0]='2026-12-20'
check(formJobs()===0,'an unjoined event ending does not reveal the questionnaire')
shows.pop();shows[0][11]=null;db.details[0].standalone=false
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
const run=new Function([setup,serviceBundle,"const services=ClubServices.create(ClubServices.mockProvider(key,{user:'test-admin',password:'fixture'},()=>localStorage,()=>sessionStorage))",src('domain'),src('member'),src('relations'),src('admin/forms'),src('questionnaire'),
 extract('admin/overview','courseTable','settings'),extract('admin/activities','signup','bulletins'),cases].join('\n'))
console.log(run(),'workflow checks passed')
