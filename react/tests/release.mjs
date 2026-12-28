import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validVersion,tag,releaseInfo} from '../scripts/version.mjs'

assert.ok(releaseInfo().highlights.length)
for(const bad of ['v0.0.1','0.0.1-beta','01.0.1','0.1','0.1.1+build','a.b.c'])assert.ok(!validVersion(bad))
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
  for(const dir of ['scripts','releases'])mkdirSync(join(cwd,dir))
  for(const file of ['scripts/version.mjs','scripts/release.mjs','package.json','package-lock.json','releases/'+tag+'.md']){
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
  writeFileSync(note,'# ASUSING v'+next+'\n\n## 本版重點\n\n- 更新一項功能。\n')
  commit()
  assert.match(cli('plan'),/create/)
  git('tag','v999999999.0.0')
  assert.throws(()=>cli('plan'))
  writeFileSync(join(cwd,'package-lock.json'),'{}')
  assert.throws(()=>cli('check'))
  console.log('PASS release preparation, tag creation plan, retry, skip and downgrade checks')
}finally{rmSync(cwd,{recursive:true,force:true})}
