import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',css:'text/css',mjs:'text/javascript',js:'text/javascript',svg:'image/svg+xml',json:'application/json',webmanifest:'application/manifest+json'}
const port=Number(process.env.PORT||4173)
createServer(async (req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1).replace(/\/$/,'/index.html')||'index.html'
  const type=types[path.split('.').pop()]
  if(!type || !/^(index\.html|sw\.js|src\/[\w.-]+|interactive\/[\w./-]+|data\/(engine\.mjs|parts\/[\w-]+\.json))$/.test(path)){
    res.writeHead(404).end();return
  }
  try{
    const body=await readFile(new URL(path,import.meta.url))
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache'}).end(body)
  }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
