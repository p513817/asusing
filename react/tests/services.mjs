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
console.log(count,'service checks passed')
