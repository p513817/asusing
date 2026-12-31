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
const db={user:'Demo01',groups:[['Demo01','Alex'],['Kim','Joe','Lee']],codes:['A','B'],off:['Joe'],retired:['Lee'],courses:[['2027-01-05','Chorus']],leave:{},review:{},polls:[['Song',2]]}
let auth=false,closed=false,ok=true,html='',count=0
const elements={},$=id=>elements[id]??={focus(){}}
const app={querySelector:()=>null}
const groupLabel=String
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
let picker,disposeDialogPanel
const window={studio:{mountLeavePicker(host,props){picker=props}}}
$('leavePicker').nodeType=1
leaveForm(0)
check(html.includes('Chorus'),'course context')
check(picker.options.map(o=>o.value).join(',')==='Alex,Kim','cross-class selection excludes applicant, disabled and retired users')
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
check(!leaveAdmin().includes('Amy')&&!substituteDetails(db.leave['Alex:0']),'ignore legacy free text')
closed=false
leaveForm(0)
check(picker.options.length===1&&picker.options[0].value==='Kim','exclude applicants on leave')
picker.change({user:'Kim',name:'',contact:''})
reason.value='private'
reason.oninput()
db.off.push('Kim')
send('private')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('重新選擇'),'revalidate selection at submit')
db.off.pop()
ok=false
send('private')
leaveForm(0)
check(!db.leave['Demo01:0']&&picker.initial.user==='Kim'&&reason.value==='private','restore both draft fields on failure')
ok=true
send('private')
normalizeLeaves(db)
check(substituteUser(db.leave['Demo01:0'])==='Kim'&&!leaveDrafts.size,'keep substitute on reload')
db.user='Alex'
const roster=classRoster(0)
check(roster.absent===2&&roster.members.length===2&&!JSON.stringify(roster).match(/private|Kim/),'class sees only names and leave status')
db.user='Kim'
check(classRoster(0).members.every(m=>m.name==='Kim')&&classRoster(0).absent===0,'all-club course isolates classes')
db.user='#guest'
check(!classRoster(0),'no class roster for unassigned members')
db.user='Demo01'
auth=true
reviewLeave(button)
check(leaveAdmin().includes('Kim')&&db.review['Demo01:0'],'administrator can review substitute')
check(classRoster(0).members.find(m=>m.name==='Demo01').substitute==='Kim','admin roster resolves the substitute after review')
check(!JSON.stringify(classRoster(0,'Demo01')).includes('Kim'),'student preview hides the substitute')
auth=false
cancelLeave(0)
$('withdrawLeave').onclick()
check(classRoster(0).absent===1&&substituteUser(db.leaveLog.at(-1))==='Kim','withdrawal clears active leave but preserves substitute history')
const request=name=>picker.change({user:'',name,contact:' line-test '})
leaveForm(0)
request(' Demo01 ')
send('work')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('自己'),'cannot enter own name')
request('alex')
send('work')
check(!db.leave['Demo01:0']&&$('leaveError').textContent.includes('已請假'),'cannot enter absent member')
request(' Ｋｉｍ ')
send('work')
check(substituteUser(db.leave['Demo01:0'])==='Kim'&&!db.leave['Demo01:0'][3].contact,'typed full name matches the all-club roster and drops hidden contact')
cancelLeave(0)
$('withdrawLeave').onclick()
leaveForm(0)
picker.change({user:'',name:' Kim ',contact:' guest-contact ',manual:true})
send('work')
check(!substituteUser(db.leave['Demo01:0'])&&substituteName(db.leave['Demo01:0'])==='Kim'&&db.leave['Demo01:0'][3].contact==='guest-contact','explicit guest name remains distinct from a matching member')
cancelLeave(0)
$('withdrawLeave').onclick()
db.courses[0][3]='A'
leaveForm(0)
check(!picker.options[0].inCourse,'a member of a different class is outside a class-specific lesson')
picker.change({user:'Kim',name:'',contact:' line-test '})
send('work')
check(db.leave['Demo01:0'][3].contact==='line-test'&&substituteUser(db.leave['Demo01:0'])==='Kim','cross-class contact')
cancelLeave(0)
$('withdrawLeave').onclick()
db.off.push('Kim')
leaveForm(0)
check(!picker.options.length,'no available members')
request(' Guest ')
ok=false
send('work')
leaveForm(0)
check(picker.initial.name===' Guest '&&picker.initial.contact===' line-test ','preserve guest and contact after failure')
ok=true
send('work')
normalizeLeaves(db)
const guest=db.leave['Demo01:0']
check(!substituteUser(guest)&&substituteName(guest)==='Guest'&&html.includes('聯絡方式：line-test'),'guest is recorded separately from an account')
check(!JSON.stringify(classRoster(0)).match(/Guest|line-test/),'guest details stay private')
auth=true
check(leaveAdmin().includes('Guest')&&!leaveAdmin().includes('line-test'),'admin table shows just the guest name')
check(classRoster(0).members[0].substitute==='Guest'&&!JSON.stringify(classRoster(0)).includes('line-test'),'admin roster shows guest without contact')
db.groups[0].shift()
check(classRoster(0).members.some(m=>m.group==='名單外'&&m.substitute==='Guest'),'preserve absences after class changes')
db.groups[0].unshift('Demo01')
leaveDetail(leaveRecords().findIndex(([,record])=>record===guest))
check(html.includes('Guest')&&html.includes('line-test'),'admin detail includes contact')
auth=false
cancelLeave(0)
$('withdrawLeave').onclick()
check(substituteDetails(db.leaveLog.at(-1)).includes('line-test'),'preserve guest details on withdrawal')
leaveForm(0)
picker.change({user:'',name:'Guest',contact:' '})
send('work')
check(db.leave['Demo01:0'][3].name==='Guest'&&!('contact' in db.leave['Demo01:0'][3]),'contact is optional without any available members')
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
