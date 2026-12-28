import {mkdirSync, readdirSync, unlinkSync, writeFileSync} from 'node:fs'
import {productionPage} from './production.mjs'
import {tag,revision} from './version.mjs'

const args=process.argv.slice(2)
if(args.length && (args.length!==1 || args[0]!=='--demo'))throw Error('Expected no arguments or --demo')
const demo=args[0]==='--demo'
const directory=demo?'dist-demo':'dist'
const files=demo?await (await import('./demo.mjs')).demoFiles():{'index.html':productionPage()}
mkdirSync(directory,{recursive:true})
// Stop on unexpected files instead of publishing or deleting unrelated content.
const previous=readdirSync(directory,{withFileTypes:true})
for(const file of previous){
  if(!file.isFile()||!['index.html','ui.js','club.js','ui.js.LEGAL.txt'].includes(file.name)){
    throw Error('Unexpected build output: '+directory+'/'+file.name)
  }
}
for(const file of previous){
  if(!Object.hasOwn(files,file.name))unlinkSync(directory+'/'+file.name)
}
for(const [name,contents] of Object.entries(files))writeFileSync(directory+'/'+name,contents)
console.log(tag+' · '+revision+' · '+directory+' / '+Object.keys(files).join(', '))
