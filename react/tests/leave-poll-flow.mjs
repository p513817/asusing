import { readFileSync } from 'node:fs'
const source=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')
const admin=source('admin/overview')
const functions=[
 admin.slice(admin.indexOf('function pickCell('),admin.indexOf('function bulkRun(')),
 source('leave'),source('course'),
 admin.slice(admin.indexOf('function pendingLeaves('),admin.indexOf('function dashboard(')),
 admin.slice(admin.indexOf('function leaveAdmin(')),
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
const btn=String,flowNotice=()=>{},adminHeading=String,table=(_,rows)=>rows.flat().join(' ')
const relationSection=()=>''
const courseTags=()=>'',surveyBtn=()=>'',resourceList=()=>'',meta=()=>({}),demoConfig={},outline=()=>'',defaultRoom=()=>''
const FormData=class{constructor(data){this.get=k=>data[k]}}
const check=(value,label)=>{if(!value)throw Error(label);count++}
const send=why=>$('lf').onsubmit({preventDefault(){},target:{why,contact:' Amy '}})
const reason={focus(){}}
$('lf').elements={namedItem:()=>reason}
leaveForm(0)
check(html.includes('Chorus'),'course context')
send('  ')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('原因'),'blank reason')
closed=true
send('work')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('截止'),'deadline during input')
closed=false
ok=false
reason.value='work'
reason.oninput()
send('work')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('保留'),'rollback failed save')
leaveForm(0)
check(reason.value==='work','restore the draft after a failed save')
ok=true
send('work')
check(!leaveDrafts.size,'successful submission clears the draft')
check(db.leave['Demo01:0'].length===3&&html.includes('等待管理員確認'),'pending')
const button={dataset:{entry:'Demo01:0'}}
reviewLeave(button)
check(!db.review['Demo01:0'],'member cannot review')
auth=true
db.leave['Alex:0']=['Alex',0,'work','Amy']
check(pendingLeaves().length===2,'queue count')
ok=false
reviewLeave(button)
check(!db.review['Demo01:0'],'review rollback')
ok=true
reviewLeave(button)
check(db.review['Demo01:0']&&!db.review['Alex:0']&&pendingLeaves().length===1,'stable review identity')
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
check(personalLeaves().length===1&&leaveStatusText(personalLeaves()[0][0])==='已撤回','withdrawal history')
db.leave['Demo01:0']=['Demo01',0,'legacy','',{state:'accepted'}]
db.review['Demo01:0']=true
normalizeLeaves(db)
check(!db.leave['Demo01:0']&&!db.review['Demo01:0']&&db.leave['Alex:0'],'isolate old requests')
check(!leaveAdmin().includes('Amy')&&!html.includes('name="contact"'),'no contact fields')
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
