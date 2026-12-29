import {execFileSync} from 'node:child_process'
import {appendFileSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {releaseInfo,version,tag,revision,metadata,validVersion,compareTags} from './version.mjs'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const notes='releases/'+tag+'.md'
const command=process.argv[2]

function prepare(kind){
  const [base,beta]=version.split('-beta.')
  const index=['major','minor','patch'].indexOf(kind)
  if(process.argv.length!==4||index<0&&kind!=='beta'&&kind!=='stable'){
    throw Error('Use npm run release:prepare -- beta|stable|patch|minor|major')
  }
  releaseInfo()
  if(kind==='stable'&&!beta)throw Error('Only a beta can be promoted to stable')
  const bump=level=>base.split('.').map((v,i)=>i<level?v:i===level?Number(v)+1:0).join('.')
  let next
  if(kind==='beta')next=beta?base+'-beta.'+(Number(beta)+1):bump(2)+'-beta.1'
  else if(kind==='stable'||kind==='patch'&&beta)next=base
  else next=bump(index)
  const path='releases/v'+next+'.md'
  if(!validVersion(next)||existsSync(path))throw Error('Cannot prepare '+path)
  execFileSync(process.execPath,[process.env.npm_execpath,'version',next,'--no-git-tag-version','--ignore-scripts'],{stdio:'inherit'})
  const date=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
  writeFileSync(path,'# ASUSING v'+next+'\n\n發布日期：'+date+'\n\n## 本版重點\n\n- [新增功能] **TODO 功能名稱** 請填寫使用者可以感受到的變更。\n\n## 使用注意事項\n\nTODO 請說明影響、限制或移除本節。\n',{flag:'wx'})
  console.log('請編輯 '+path+'，再執行 npm run release:check。')
}

function plan(){
  releaseInfo()
  const tags=git('tag','--list','v*').split('\n').filter(t=>validVersion(t.slice(1))).sort(compareTags)
  const latest=tags.at(-1)
  let mode='create'
  if(latest===tag){
    const target=git('rev-parse','refs/tags/'+tag+'^{commit}')
    git('diff','--exit-code',target,'HEAD','--',notes)
    mode=target===git('rev-parse','HEAD')?'retry':'skip'
  }else if(latest&&compareTags(tag,latest)<0){
    throw Error('Cannot publish '+tag+' after '+latest)
  }
  console.log(tag+' · '+mode+' · '+(latest||'first release'))
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,
    'tag='+tag+'\nmode='+mode+'\npublish='+(mode!=='skip')+'\n')
}

async function checkSite(){
  const site='https://asusing-demo.web.app/'
  if(revision==='local')throw Error('Set GITHUB_SHA to the deployed commit')
  const files=['index.html','club.js','ui.js'].map(file=>[file,readFileSync('dist-demo/'+file)])
  if(!files[0][1].includes(metadata))throw Error('Artifact version or revision mismatch')
  for(let attempt=1;attempt<=8;attempt++){
    try{
      for(const [file,content] of files){
        const url=site+(file==='index.html'?'':file)+'?build='+tag+'-'+revision
        const response=await fetch(url,{signal:AbortSignal.timeout(15000),cache:'no-store'})
        if(!response.ok||!content.equals(Buffer.from(await response.arrayBuffer())))throw Error('Unexpected live file: '+file)
      }
      console.log('Verified '+site+' '+tag+' '+revision)
      return
    }catch(error){
      if(attempt===8)throw error
      console.warn(error.message)
      await delay(5000)
    }
  }
}

switch(command){
  case 'prepare':prepare(process.argv[3]);break
  case 'plan':plan();break
  case 'check':releaseInfo();console.log('Release notes and package versions match '+tag);break
  case 'live':await checkSite();break
  default:throw Error('Expected prepare, plan, check or live')
}
