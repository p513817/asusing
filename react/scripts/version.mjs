import {readFileSync} from 'node:fs'

const read = file => JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))
export const version = read('package.json').version
export const tag = 'v'+version
export const revision = process.env.GITHUB_SHA || 'local'
export const validVersion = value => /^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/.test(value)
if(!validVersion(version))throw Error('Invalid package version')
if(!/^(?:local|[a-f0-9]{40})$/.test(revision))throw Error('Invalid build revision')
export const metadata = '<meta name="app-version" content="'+version+'"><meta name="app-revision" content="'+revision+'">'

export function releaseInfo(){
  const lock=read('package-lock.json')
  if(lock.version!==version||lock.packages[''].version!==version)throw Error('Version mismatch in package-lock.json')
  const note=readFileSync(new URL('../releases/'+tag+'.md',import.meta.url),'utf8').replaceAll('\r','')
  const highlights=note.split('\n## 本版重點\n')[1]?.split('\n## ')[0].trim().split('\n')
  if(!note.startsWith('# ASUSING '+tag+'\n')||!highlights?.every(line=>/^- \S/.test(line))||note.includes('TODO')){
    throw Error('Complete the release title and highlights for '+tag)
  }
  return {tag,revision,highlights:highlights.map(line=>line.slice(2))}
}
