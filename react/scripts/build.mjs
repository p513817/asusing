import {build} from 'esbuild'
import {serviceBundle} from './services.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read = name => readFileSync(name,'utf8').trim()
const scripts = [
  "src/seed.js",
  "src/domain.js",
  "src/shell.js",
  "src/member.js",
  "src/calendar.js",
  "src/month-motion.js",
  "src/course.js",
  "src/groups.js",
  "src/questionnaire.js",
  "src/events.js",
  "src/polls.js",
  "src/session.js",
  "src/admin/overview.js",
  "src/admin/forms.js",
  "src/admin/activities.js",
  "src/motion.js",
  "src/login-notes.js",
  "src/presenter.js",
  "src/boot.js"
]
const settings=JSON.parse(read('data/settings.json'))
// Public demo only. No real accounts or credentials are required.
settings.admin ??= {user:'DemoStaff',password:'DemoStaff'}
const data=JSON.parse(read('data/demo.json'))
const groups=new Set(['all',...data.groups.map(g=>g.id)])
const accounts=[settings.admin.user,...data.groups.flatMap(g=>g.members)].map(u=>u.trim().toLowerCase())
if(new Set(accounts).size!==accounts.length||accounts.includes(''))throw Error('Duplicate or empty account')
if(new Set(data.events.map(e=>e.date)).size!==data.events.length)throw Error('Only one event per day is supported')
const polls=new Set(data.polls.map(p=>p.id))
if(!settings.admin.user||!settings.admin.password||settings.calendar.start>settings.calendar.end)throw Error('Invalid demo settings')
if(groups.size!==data.groups.length+1||polls.size!==data.polls.length)throw Error('Duplicate group or poll ID')
for(const row of [...data.events,...data.courses,...data.polls]){
 if(!groups.has(row.group||'all'))throw Error('Unknown group: '+row.group)
 if(row.poll!=null&&!polls.has(row.poll))throw Error('Unknown poll: '+row.poll)
}
for(const p of data.polls)if(p.counts&&p.counts.length!==p.options.length)throw Error('Mismatched poll counts: '+p.id)
for(const row of [...data.courses,...data.events]){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||row.date<settings.calendar.start||row.date>settings.calendar.end)throw Error('Invalid calendar date: '+row.date)
}
for(const event of data.events)if(event.start>=event.end)throw Error('Invalid event time: '+event.title)
const literal=value=>JSON.stringify(value).replaceAll('<','\\u003c')
export const app = serviceBundle+'\nconst demoConfig='+literal(settings)+',demoData='+literal(data)+'\n'+scripts.map(read).join('\n\n')
export const html = read('src/shell.html')
 .replace('/* STYLES */',()=>['src/styles/dottags.css','src/styles/console.css','src/styles/motion.css','src/styles/member.css','src/styles/login.css','src/styles/events.css','src/styles/month.css','src/styles/system.css'].map(read).join('\n'))

mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',html)

await build({entryPoints:['src/index.tsx'],bundle:true,format:'iife',outfile:'dist/ui.js',
  target:'es2022',jsx:'automatic',minify:true,define:{'process.env.NODE_ENV':'"production"'}})
writeFileSync('dist/club.js',app)

