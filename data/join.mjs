import {readFile,writeFile,readdir} from 'node:fs/promises'
import {join,sha256,canonical} from './engine.mjs'
const files=process.argv.slice(2)
if(!files.length)files.push(...(await readdir('parts')).filter(f=>f.endsWith('.json')).sort().map(f=>'parts/'+f))
const packs=await Promise.all(files.map(async f=>JSON.parse(await readFile(f,'utf8'))))
const value=join(packs)
console.log(canonical(value))
console.error(Object.keys(value.records).length,'records',await sha256(value))
