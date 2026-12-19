import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

if(process.argv.includes('--dev')) await import('./build.mjs')
const files = new Map(['index.html','ui.js','club.js'].map(file=>['/'+file,readFileSync('dist/'+file)]))
const port=Number(process.env.PORT || 5173)
createServer((req,res)=>{
  const path=req.url.split('?')[0]
  const file=files.get(path==='/'?'/index.html':path)
  if(!file){res.writeHead(404);res.end();return}
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type',(path.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8')
  res.end(file)
}).listen(port,'127.0.0.1',()=>console.log('ASUSING http://127.0.0.1:'+port))

