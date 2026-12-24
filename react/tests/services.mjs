import {serviceBundle} from '../scripts/services.mjs'

const api = new Function(serviceBundle+'\nreturn ClubServices')()
const admin = {user:'staff',password:'test-only'}
const accounts = {groups:[['staff','Member','Disabled','Retired']],off:['Disabled'],retired:['Retired']}
const makeStore = () => {
  const data = new Map()
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
}
const disk = makeStore(), tab = makeStore()
const service = api.create(api.mockProvider('test',admin,()=>disk,()=>tab))
let count=0
function check(ok,label){if(!ok)throw Error(label);count++}
const login=(name,password=name)=>service.auth.login(accounts,name,password)
check(login('staff','test-only')?.role==='admin','admin login')
check(login('staff')===null,'admin cannot fall back to member')
check(login(' Member ','Member')?.role==='member','trim user')
for(const u of ['Disabled','Retired','Unknown',''])check(login(u)===null,'deny '+u)
check(login('Member','wrong')===null,'wrong password')
check(service.state.save({value:1})&&service.state.load().value===1,'save state')
const other=api.mockProvider('test',admin,()=>disk,()=>tab)
other.load()
check(service.state.save({value:2})&&other.isStale(),'detect a newer snapshot')
check(!other.save({value:3})&&!other.reset()&&other.load().value===2,'reject stale writes and resets')
check(!other.isStale()&&other.save({value:4})&&service.state.load().value===4,'refresh snapshot')
check(service.drafts.write('test','draft')&&service.drafts.read('test')==='draft','draft saved')
check(service.state.reset()&&service.state.load()===null&&service.drafts.read('test')==='draft','separate stores')
check(service.drafts.remove('test')&&service.drafts.read('test')===null,'draft cleanup')
disk.setItem('test','bad JSON')
check(service.state.load()===null,'invalid JSON')
const deny=()=>{throw Error('storage blocked')}
const blocked=api.create(api.mockProvider('test',admin,deny,deny))
check(blocked.state.load()===null&&!blocked.state.save({})&&!blocked.state.reset(),'blocked persistence')
check(blocked.drafts.read('key')===null&&!blocked.drafts.write('key','x')&&!blocked.drafts.remove('key'),'blocked drafts')
const allowed=g=>g==='A'
const lesson=['2026-12-23','Music','small','A']
check(service.courses.visible(lesson,{},false,allowed),'visible course')
check(!service.courses.visible(lesson,{cancel:true},false,allowed),'cancelled course')
check(!service.courses.visible(lesson,{removed:true},true,allowed),'removed course')
check(service.courses.nearest([['2'],['1']],()=>true,i=>[2,1][i],1,i=>[2,1][i])===0,'exclude ended courses')
const entries=[['2027','B','B'],['2027','A','A'],['2026','C','A']]
check(service.activities.visible(entries,allowed)[0]===entries[2]&&entries[0][1]==='B','sorted view')
const registrations={}
check(service.activities.toggle(registrations,0,'User',()=>false)==='failed'&&!(0 in registrations),'rollback new RSVP')
check(service.activities.toggle(registrations,0,'User',()=>true)==='joined','join')
check(service.activities.toggle(registrations,0,'User',()=>false)==='failed'&&registrations[0][0]==='User','rollback withdrawal')
check(service.activities.toggle(registrations,0,'User',()=>true)==='withdrawn'&&!registrations[0].length,'withdraw')
const slot={id:'course:0',title:'A',date:'2026-12-30',from:'19:00',to:'21:00',place:'２０１ 教室',scope:'A',teacherIds:['1','2']}
const parallel={...slot,id:'event:0',title:'B',place:'202',scope:'en',teacherIds:[]}
const compare=other=>api.conflicts([slot],[{...parallel,...other}])
check(!compare({}).length,'independent simultaneous classes')
check(!compare(slot).length,'ignore self')
check(!compare({from:'21:00',to:'22:00',scope:'all'}).length,'adjacent time slots')
check(!compare({date:'2026-12-31',scope:'all'}).length,'different dates')
check(compare({scope:'all'})[0].group&&compare({scope:'A'})[0].group,'club and class scopes')
check(api.conflicts([{...slot,place:'201'}],[{...parallel,place:'201 音樂教室'}])[0].room,'numeric and long demo room names')
check(compare({place:'201教室'})[0].room,'normalize venue')
check(compare({from:'20:15',teacherIds:['2']})[0].teachers.join()==='2','shared co-teacher')
check(compare({title:'Ａ'})[0].duplicate,'duplicate name and time')
check(api.conflicts([slot,{...parallel,scope:'all'}],[slot]).length===1,'count batch pairs once')
console.log(count,'service checks passed')
