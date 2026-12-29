import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validVersion,tag,releaseInfo,compareTags} from '../scripts/version.mjs'

assert.ok(releaseInfo().highlights.length)
for(const bad of ['v0.0.1','0.0.1-beta','0.0.1-beta.0','0.0.1-beta.01','0.0.1-rc.1','01.0.1','0.1','0.1.1+build','a.b.c'])assert.ok(!validVersion(bad))
const versions=['v0.0.2','v0.0.3-beta.1','v0.0.3-beta.2','v0.0.3-beta.10','v0.0.3','v0.0.4-beta.1','v0.1.0']
assert.deepEqual([...versions].reverse().sort(compareTags),versions)
const cwd=mkdtempSync(join(tmpdir(),'asusing-release-'))
const env={...process.env,GITHUB_OUTPUT:'',GITHUB_SHA:'a'.repeat(40)}
const run=(program,...args)=>execFileSync(program,args,{cwd,env,encoding:'utf8',stdio:'pipe'})
const cli=(...args)=>run(process.execPath,'scripts/release.mjs',...args)
const git=(...args)=>run('git',...args)
const commit=()=>{
  git('add','.')
  git('-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','--allow-empty','-m','test')
}
try{
  mkdirSync(join(cwd,'scripts'))
  cpSync('releases',join(cwd,'releases'),{recursive:true})
  for(const file of ['scripts/version.mjs','scripts/release.mjs','package.json','package-lock.json']){
    copyFileSync(file,join(cwd,file))
  }
  git('init','-q')
  commit()
  assert.match(cli('plan'),/create/)
  git('tag',tag)
  assert.match(cli('plan'),/retry/)
  commit()
  assert.match(cli('plan'),/skip/)
  assert.throws(()=>cli('prepare','invalid'))
  cli('prepare','patch')
  assert.throws(()=>cli('check'))
  const next=JSON.parse(readFileSync(join(cwd,'package.json'))).version
  const note=join(cwd,'releases/v'+next+'.md')
  const template=readFileSync(note,'utf8')
  assert.match(template,/發布日期：\d{4}-\d{2}-\d{2}/)
  const testNote=(name,date)=>'# ASUSING v'+name+'\n\n發布日期：'+date+'\n\n## 本版重點\n\n- [體驗改善] **查詢** 方便找課。\n\n## 管理員更新\n\n- [問題修正] 調整排程。\n\n## 內部說明\n\n不得顯示\n'
  writeFileSync(note,testNote(next,'2099-02-30'))
  assert.throws(()=>cli('check'))
  writeFileSync(note,testNote(next,'2099-12-31'))
  const history=()=>JSON.parse(run(process.execPath,'--input-type=module','-e',"import {releaseInfo} from './scripts/version.mjs';console.log(JSON.stringify(releaseInfo().history))"))
  const records=history()
  assert.equal(records[0].tag,'v'+next)
  assert.equal(records[1].tag,tag)
  assert.deepEqual(records[0].members,[{category:'體驗改善',title:'查詢',text:'方便找課。'}])
  assert.equal(records[0].staff[0].category,'問題修正')
  assert.ok(!JSON.stringify(records).includes('不得顯示'))
  commit()
  assert.match(cli('plan'),/create/)
  git('tag','v'+next)
  assert.throws(()=>cli('prepare','stable'))
  const base=next.replace(/\d+$/,n=>String(Number(n)+1))
  const prepare=(mode,expected)=>{
    cli('prepare',mode)
    assert.equal(JSON.parse(readFileSync(join(cwd,'package.json'))).version,expected)
    writeFileSync(join(cwd,'releases/v'+expected+'.md'),testNote(expected,'2099-12-31'))
    commit()
    assert.match(cli('plan'),/create/)
    git('tag','v'+expected)
    assert.match(cli('plan'),/retry/)
    assert.equal(history()[0].tag,'v'+expected)
  }
  prepare('beta',base+'-beta.1')
  prepare('beta',base+'-beta.2')
  prepare('stable',base)
  assert.deepEqual(history().slice(0,3).map(r=>r.tag),['v'+base,'v'+base+'-beta.2','v'+base+'-beta.1'])
  git('tag','v999999999.0.0')
  assert.throws(()=>cli('plan'))
  writeFileSync(join(cwd,'package-lock.json'),'{}')
  assert.throws(()=>cli('check'))
  console.log('PASS release preparation, tag creation plan, retry, skip and downgrade checks')
}finally{rmSync(cwd,{recursive:true,force:true})}
