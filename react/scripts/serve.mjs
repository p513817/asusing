import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

const mode=process.argv[2]
if(mode && !['--dev','--demo'].includes(mode))throw Error('Unknown preview mode')
const directory=mode==='--demo'?'dist-demo':'dist'
const names=mode==='--demo'?['index.html','ui.js','club.js']:['index.html']
const assets=mode==='--dev'?await (await import('./demo.mjs')).demoFiles():
  Object.fromEntries(names.map(name=>[name,readFileSync(directory+'/'+name)]))
const files=new Map(Object.entries(assets).map(([name,content])=>['/'+name,content]))
const port=Number(process.env.PORT || (mode==='--dev'?5173:mode==='--demo'?4174:4173))
export const server=createServer((req,res)=>{
  const path=req.url.split('?')[0]
  const file=files.get(path==='/'?'/index.html':path)
  if(!file){res.writeHead(404);res.end();return}
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type',(path.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8')
  res.end(file)
}).listen(port,'127.0.0.1',()=>console.log('ASUSING http://127.0.0.1:'+server.address().port))

