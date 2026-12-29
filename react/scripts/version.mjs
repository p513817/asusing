import {readdirSync,readFileSync} from 'node:fs'

const read = file => JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))
export const version = read('package.json').version
export const tag = 'v'+version
export const revision = process.env.GITHUB_SHA || 'local'
export const validVersion = value => /^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}(?:-beta\.[1-9]\d{0,8})?$/.test(value)
if(!validVersion(version))throw Error('Invalid package version')
if(!/^(?:local|[a-f0-9]{40})$/.test(revision))throw Error('Invalid build revision')
export const metadata = '<meta name="app-version" content="'+version+'"><meta name="app-revision" content="'+revision+'">'

const releases=new URL('../releases/',import.meta.url)
const markdown=name=>readFileSync(new URL(name,releases),'utf8').replaceAll('\r','')
// A stable release follows all numbered betas of the same version.
export function compareTags(a,b){
  const [left,x]=a.split('-beta.')
  const [right,y]=b.split('-beta.')
  return left.localeCompare(right,'en',{numeric:true}) || (x===y?0:x===undefined?1:y===undefined?-1:Number(x)-Number(y))
}

function section(source,heading){
  const parts=source.split('\n## '+heading+'\n')
  if(parts.length===1)return []
  const lines=parts[1].split('\n## ')[0].trim().split('\n').filter(Boolean)
  if(parts.length!==2||!lines.length||lines.some(line=>!/^- \S/.test(line)))throw Error('Invalid section: '+heading)
  return lines.map(line=>line.slice(2))
}

function entry(line){
  const match=line.match(/^(?:\[(新增功能|體驗改善|問題修正)\] )?(?:\*\*(.+?)\*\*\s+)?(.+)$/)
  if(!match||match[3].includes('**')||match[3].startsWith('['))throw Error('Invalid update: '+line)
  return {category:match[1]||'新增功能',title:match[2]||'',text:match[3]}
}

function releaseRecord(name){
  const note=markdown(name+'.md')
  // The first published release predates dated, audience-specific web notes.
  const web=name==='v0.0.1'?markdown(name+'.web.md'):note
  const date=web.match(/^發布日期：(\d{4}-\d{2}-\d{2})$/m)?.[1]
  if(!date||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid release date: '+name)
  const highlights=section(note,'本版重點')
  const admin=section(note,'管理員更新')
  if(!note.startsWith('# ASUSING '+name+'\n')||!highlights.length||note.includes('TODO')||web.includes('TODO')){
    throw Error('Complete the release title and highlights for '+name)
  }
  const memberDetails=section(web,'學員功能')
  const adminDetails=section(web,'管理員功能')
  const members=(memberDetails.length?memberDetails:highlights).map(entry)
  const staff=adminDetails.length?adminDetails.map(entry):admin.length?admin.map(entry):members
  return {tag:name,date,members,staff,highlights:highlights.map(entry)}
}

export function releaseInfo(){
  const lock=read('package-lock.json')
  if(lock.version!==version||lock.packages[''].version!==version)throw Error('Version mismatch in package-lock.json')
  const names=readdirSync(releases).filter(file=>/^v.*\.md$/.test(file)&&validVersion(file.slice(1,-3)))
    .map(file=>file.slice(0,-3)).filter(name=>compareTags(name,tag)<=0)
  const history=names.map(releaseRecord).sort((a,b)=>b.date.localeCompare(a.date)||compareTags(b.tag,a.tag))
  if(history[0]?.tag!==tag)throw Error('Missing release or inconsistent date for '+tag)
  return {tag,highlights:history[0].highlights,history:history.map(({tag,date,members,staff})=>({tag,date,members,staff}))}
}
