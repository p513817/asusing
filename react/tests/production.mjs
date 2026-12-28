import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {metadata,tag} from '../scripts/version.mjs'

const cwd=mkdtempSync(join(tmpdir(),'asusing-build-'))
try {
  // Reproduce an upgrade from the old demo build, without any fixture files.
  mkdirSync(join(cwd,'src'))
  mkdirSync(join(cwd,'dist'))
  for(const file of ['ready.html','shell.html'])copyFileSync('src/'+file,join(cwd,'src',file))
  for(const file of ['index.html','club.js','ui.js'])writeFileSync(join(cwd,'dist',file),'DemoStaff')
  execFileSync(process.execPath,[resolve('scripts/build.mjs')],{cwd})
  assert.deepEqual(readdirSync(join(cwd,'dist')),['index.html'])
  const page=readFileSync(join(cwd,'dist/index.html'),'utf8')
  assert.ok(page.includes(metadata)&&page.includes('<small>'+tag+'</small>'))
  assert.match(page,/<h1>服務準備中<\/h1>/)
  assert.match(page,/<svg\b/)
  assert.doesNotMatch(page,/DemoStaff|Demo\d+|示範|localStorage|sessionStorage|<script|<form|<input|club\.js|ui\.js/i)
  console.log('Production isolation passed')
} finally {
  rmSync(cwd,{recursive:true,force:true})
}
