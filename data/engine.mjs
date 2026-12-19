// Browser and Node. Only data objects, no executable expressions in JSON.
const check=(test,msg)=>{if(!test)throw Error(msg)}
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const sorted=x=>Array.isArray(x)?x.map(sorted):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x
export const canonical=x=>JSON.stringify(sorted(x))
export async function sha256(x){
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(x)))
 return [...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')
}
function header(p){
 check(p?.dataset==='dz.ar.primary.2022-map'&&p.version==='1.0.0'&&plain(p.records),'Wrong dataset or version')
 for(const k of Object.keys(p.records))check(/^[a-z][a-zA-Z0-9_.-]*$/.test(k)&&!['constructor','prototype'].includes(k),'Unsafe ID '+k)
}
export function join(parts,{partial=false}={}){
 check(parts.length,'No inputs')
 const records=Object.create(null)
 for(const p of parts){
  header(p)
  for(const [id,r] of Object.entries(p.records)){
   if(Object.hasOwn(records,id))check(canonical(records[id])===canonical(r),'Conflicting ID '+id)
   records[id]=r
  }
 }
 const p=sorted({dataset:parts[0].dataset,version:parts[0].version,records})
 if(!partial)validate(p)
 return p
}
export function reconcile(base,left,right){
 // Three complete snapshots. Arrays are atomic. Never apply to partial patches.
 for(const p of [base,left,right])validate(p)
 const conflicts=[]
 function visit(b,l,r,path){
  if(canonical(l)===canonical(r))return l
  if(canonical(b)===canonical(l))return r
  if(canonical(b)===canonical(r))return l
  if([b,l,r].every(plain))return Object.fromEntries([...new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])].sort().map(k=>[k,visit(b[k],l[k],r[k],path+'/'+k)]).filter(([,v])=>v!==undefined))
  conflicts.push({path,base:b??null,left:l??null,right:r??null,missing:[b,l,r].map(x=>x===undefined)})
 }
 const value=visit(base,left,right,'')
 if(conflicts.length)return {conflicts,value:null}
 validate(value);return {conflicts,value}
}
const expected={sourceRefs:['source'],gradeRef:['grade'],unitRef:['unit'],strandRef:['strand'],tagRefs:['concept','strand'],operationRefs:['operation'],lessonRefs:['lesson'],lessonRef:['lesson'],fromRef:['concept'],toRef:['concept'],ruleRefs:['rule'],ambiguityRefs:['ambiguity'],analysisRefs:['analysis']}
function refs(x,cb){
 if(!plain(x)&&!Array.isArray(x))return
 for(const [k,v] of Object.entries(x))if(Object.hasOwn(expected,k)){for(const id of [].concat(v))cb(id,k)}
 else if(typeof v==='object')refs(v,cb)
}
export function validate(p){
 header(p);const R=p.records
 const next=new Map()
 const has=(key,v)=>R['feature.'+key]?.values.includes(v)
 function feats(f){for(const [k,v] of Object.entries(f))check(has(k,v),'Unknown feature '+k+'='+v)}
 for(const [id,r] of Object.entries(R)){
  check(r.kind&&r.label,'Invalid '+id)
  refs(r,(t,k)=>check(Object.hasOwn(R,t)&&expected[k].includes(R[t].kind),id+' → '+t+' ('+k+')'))
  if(r.kind==='rule'){feats(r.when);feats(r.infer)}
  if(r.kind==='progression')next.set(r.fromRef,[...(next.get(r.fromRef)||[]),r.toRef])
  if(r.kind==='activity'&&r.grading.mode==='accepted-set')check(r.grading.accepted.length,'Empty solution set')
  if(r.kind!=='analysis')continue
  const d=r.decision, ids=new Set(r.readings.map(a=>a.id))
  check(ids.size===r.readings.length&&ids.size>0,'Reading IDs')
  check(d.state==='unresolved'?d.selectedId===null:ids.has(d.selectedId),'Decision mismatch')
  if(d.state==='reviewed')check(d.reviewer?.trim(),'Reviewer missing')
  for(const a of r.readings){
   const nodes=new Map(a.segments.map(s=>[s.id,s])),clauses=new Map(a.clauses.map(c=>[c.id,c]))
   check(nodes.size===a.segments.length&&clauses.size===a.clauses.length,'Repeated node ID')
   let end=0
   for(const s of a.segments){
    const z=s.span
    check(z.start>=end&&z.end>z.start&&z.end<=[...r.text].length&&[...r.text].slice(z.start,z.end).join('')===z.surface,'Span mismatch '+s.id)
    end=z.end;feats(s.features)
   }
   for(const c of a.clauses)check(c.memberIds.every(m=>nodes.has(m)),'Missing clause member')
   for(const [map,field] of [[nodes,'governorId'],[clauses,'parentId']])for(const k of map.keys()){
    const seen=new Set()
    for(let t=k;t!==null;t=map.get(t)[field]){check(map.has(t)&&!seen.has(t),'Broken or cyclic '+field);seen.add(t)}
   }
  }
 }
 const done=new Set(),stack=new Set()
 function visit(id){if(done.has(id))return;check(!stack.has(id),'Progression cycle '+id);stack.add(id);for(const t of next.get(id)||[])visit(t);stack.delete(id);done.add(id)}
 for(const k of next.keys())visit(k)
 return true
}
export function links(p){
 const result=Object.create(null)
 for(const [id,r] of Object.entries(p.records))refs(r,(t,k)=>(result[t]??=[]).push({id,via:k}))
 return result
}
export function infer(p,input){
 const features={...input},trace=[],conflicts=[]
 for(const [k,v] of Object.entries(features))check(p.records['feature.'+k]?.values.includes(v),'Unknown '+k)
 const rules=Object.entries(p.records).filter(([,r])=>r.kind==='rule')
 for(;;){
  const suggestions=new Map()
  for(const [id,r] of rules)if(Object.entries(r.when).every(([k,v])=>features[k]===v))
   for(const [k,v] of Object.entries(r.infer))if(features[k]!==v)suggestions.set(k,[...(suggestions.get(k)||[]),{id,v}])
  if(!suggestions.size)break
  for(const [key,s] of suggestions)if(Object.hasOwn(features,key)||new Set(s.map(x=>x.v)).size>1)conflicts.push({key,existing:features[key],suggestions:s})
  if(conflicts.length)break
  for(const [key,s] of suggestions){features[key]=s[0].v;trace.push({key,value:s[0].v,ruleRefs:s.map(x=>x.id)})}
 }
 return {features,trace,conflicts}
}
