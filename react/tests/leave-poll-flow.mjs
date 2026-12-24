import { readFileSync } from 'node:fs'
const source=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')
const admin=source('admin/overview')
const functions=[
 source('leave'),source('course'),
 admin.slice(admin.indexOf('function pendingLeaves('),admin.indexOf('function dashboard(')),
 admin.slice(admin.indexOf('function leaveAdmin('),admin.indexOf('function findStudents(')),
 source('polls')
]
const cases=`
const db={user:'Demo01',courses:[['2027-01-05','Chorus']],leave:{},review:{},polls:[['Song',2]]}
let auth=false,closed=false,ok=true,html='',count=0
const elements={},$=id=>elements[id]??={focus(){}}
const app={querySelector:()=>null}
const teacherNames=()=>'',teacherButton=()=>''
const lessonFrom=()=>'19:00',lessonTo=()=>'21:00'
const save=()=>ok,leaveClosed=()=>closed,canCourse=i=>i===0
const esc=String,memberName=String,render=()=>{},pop=(title,body)=>{html=body}
const flowNotice=()=>{},adminFilters={leave:{}},adminHeading=String,table=(_,rows)=>rows.flat().join(' ')
const relationSection=()=>''
const courseTags=()=>'',surveyBtn=()=>'',resourceList=()=>'',meta=()=>({}),demoConfig={},outline=()=>'',defaultRoom=()=>''
const FormData=class{constructor(data){this.get=k=>data[k]}}
const check=(value,label)=>{if(!value)throw Error(label);count++}
const send=why=>$('lf').onsubmit({preventDefault(){},target:{why,contact:' Amy '}})
leaveForm(0)
check(html.includes('Chorus'),'course context')
send('  ')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('原因'),'blank reason')
closed=true
send('work')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('截止'),'deadline during input')
closed=false
ok=false
send('work')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('保留'),'rollback failed save')
ok=true
send('work')
check(db.leave['Demo01:0'][3]===''&&html.includes('等待管理員確認'),'pending')
const button={dataset:{entry:'Demo01:0'}}
reviewLeave(button)
check(!db.review['Demo01:0'],'member cannot review')
auth=true
db.leave['Alex:0']=['Alex',0,'work','Amy']
check(leaveAdmin().includes('待確認 · 2'),'queue count')
ok=false
reviewLeave(button)
check(!db.review['Demo01:0'],'review rollback')
ok=true
reviewLeave(button)
check(db.review['Demo01:0']&&!db.review['Alex:0']&&leaveAdmin().includes('待確認 · 1'),'stable review identity')
auth=false
course(0)
check(html.includes('管理員已確認'),'member confirmation')
closed=true
cancelLeave(0)
check(html.includes('無法再次申請')&&db.leave['Demo01:0'],'withdrawal warning')
ok=false
$('withdrawLeave').onclick()
check(db.review['Demo01:0']&&db.leave['Demo01:0'],'withdrawal rollback')
ok=true
$('withdrawLeave').onclick()
check(!db.review['Demo01:0']&&!db.leave['Demo01:0'],'withdrawal cleanup')
Object.assign(db,{groups:[['Demo01','Alex'],['Bee'],['Charlie']],codes:['A','B','en'],off:[],retired:[]})
db.courses[0][3]='A'
db.courses.push(['2027-01-04','Other','','B'])
const lessonStart=i=>Date.parse(db.courses[i][0]),lessonEnd=i=>lessonStart(i)+7200000
closed=false
check(canArrange('Demo01',0,'cover','Bee',null),'eligible cover')
check(!canArrange('Demo01',0,'cover','Alex',null),'already in class')
check(!canArrange('Demo01',0,'cover','Charlie',null),'language scope')
db.off.push('Bee')
check(!canArrange('Demo01',0,'cover','Bee',null),'inactive peer')
db.off=[]
check(canArrange('Demo01',0,'swap','Bee',1),'valid swap')
const request=['Demo01',0,'private','',{kind:'cover',peer:'Bee',state:'waiting',other:null}]
db.leave['Demo01:0']=request
check(!pendingLeaves().includes('Demo01:0'),'no premature review')
closed=true
check(leaveState(request)==='expired'&&!leaveEffective(request),'expired invitation')
closed=false
db.user='Bee'
const modal={close(){}}
replyLeave('Demo01:0')
ok=false
$('acceptLeave').onclick()
check(leaveState(request)==='waiting','reply rollback')
ok=true
db.courses[1][0]=db.courses[0][0]
$('acceptLeave').onclick()
check(leaveState(request)==='waiting','conflict on reply')
db.courses[1][0]='2027-01-04'
$('acceptLeave').onclick()
check(leaveSlot('Bee',0)==='代課'&&leaveSlot('Demo01',0)==='已請假','cover applied')
check(!canArrange('Alex',0,'cover','Bee',null),'double booking')
const inputs=[{checked:true},{checked:true},{checked:false}]
const msg={},submit={dataset:{confirm:'0,1'},previousElementSibling:{}}
const card={dataset:{poll:'0'},querySelector:s=>s==='.btn'?submit:msg,querySelectorAll:()=>inputs}
const option={closest:()=>card}
reviewReset(option)
check(inputs[2].disabled&&!inputs[0].disabled&&msg.textContent.includes('2 / 2'),'limit reached')
inputs[0].checked=false
reviewReset(option)
check(!inputs[2].disabled&&!submit.dataset.confirm,'change vote')
return count
`
console.log(new Function([...functions,cases].join('\n'))(),'workflow checks passed')
