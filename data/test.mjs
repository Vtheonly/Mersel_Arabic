import assert from 'node:assert/strict'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {validate,join,links,sha256,infer,reconcile,canonical} from './engine.mjs'
const read=async f=>JSON.parse(await readFile(f,'utf8'))
const paths=(await readdir('parts')).filter(x=>x.endsWith('.json')).sort().map(x=>'parts/'+x)
const [a,...parts]=await Promise.all(['arabic-dz.json',...paths].map(read))
const b=join(parts)
assert.equal(canonical(a),canonical(b))
assert.equal(await sha256(join([...parts.reverse(),...parts])),await sha256(a))
parts.reverse()
const id=Object.keys(a.records).find(k=>k.startsWith('g5.u05.syntax.'))
const alt=structuredClone(a);alt.records[id].label+='!'
assert.throws(()=>join([a,alt]),/Conflicting ID/)
const right=structuredClone(a);right.records[id].status='verified'
assert.equal(reconcile(a,alt,right).value.records[id].status,'verified')
right.records[id].label+='?'
assert.equal(reconcile(a,alt,right).value,null)
assert.throws(()=>join([{...a,version:'2'}]))
assert.throws(()=>join([{...a,records:{[id]:a.records[id]}}]))
const link=links(a)
const sample={pos:'noun',role:'object',number:'soundFPlural',declension:'inflected'}
assert.equal(infer(a,sample).features.marker,'kasra')
assert.ok(infer(a,{...sample,marker:'fatha'}).conflicts.length)
assert.equal(infer(a,{pos:'verb',tense:'present',declension:'inflected',governor:'lan',form:'fiveVerbs'}).features.marker,'dropNun')
assert.equal(infer(a,{}).trace.length,0)
const demo=await read('example.json')
validate(join([demo,a]))
const bad=structuredClone(demo);bad.records['demo.k'].readings[0].segments[0].span.end=9
assert.throws(()=>join([bad,a]),/Span mismatch/)
const manifest={fingerprint:'SHA-256 over recursively key-sorted, compact UTF-8 JSON. Arrays preserve order.',combined:await sha256(a),files:await Promise.all(paths.map(async (file,i)=>({file,records:Object.keys(parts[i].records).length,sha256:await sha256(parts[i])})))}
if(process.argv.includes('--seal'))await writeFile('manifest.json',JSON.stringify(manifest,null,2))
else assert.deepEqual(await read('manifest.json'),manifest)
console.log('OK',manifest.combined,link['tag.dual'].length,'links to dual')
