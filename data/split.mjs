import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {validate,join,canonical,sha256} from './engine.mjs'
const [file='arabic-dz.json',dir='split',scope='unit']=process.argv.slice(2)
if(!['grade','unit','all'].includes(scope))throw Error('Use grade, unit or all')
const p=JSON.parse(await readFile(file,'utf8'))
validate(p)
const parts=new Map()
for(const [id,r] of Object.entries(p.records)){
 const unit=r.kind==='unit'?id:r.unitRef
 const grade=r.kind==='grade'?id:unit?p.records[unit].gradeRef:null
 const name=scope==='all'?'all':(scope==='unit'&&unit)||grade||'shared'
 if(!parts.has(name))parts.set(name,{...p,records:Object.create(null)})
 parts.get(name).records[id]=r
}
if(await sha256(join([...parts.values()]))!==await sha256(p))throw Error('Round trip failed')
await mkdir(dir)
for(const [key,value] of parts)await writeFile(dir+'/'+key+'.json',canonical(value)+'\n',{flag:'wx'})
console.error(parts.size+' files created')
