export const names=['core','analysis','variants','grade1','grade2','grade3','grade4','grade5']
export const normalize=s=>s.normalize('NFC').replace(/[ـً-ٰٟ]/gu,'').replace(/[أإآٱ]/gu,'ا').trim()
export function catalog(db){
  const R=db.records
  const of=kind=>Object.entries(R).filter(([,r])=>r.kind===kind)
  const grades=of('grade').sort((a,b)=>a[1].number-b[1].number)
  const units=grade=>of('unit').filter(([,r])=>r.gradeRef===grade).sort((a,b)=>a[1].order-b[1].order)
  const strands='reading listening oral syntax morphology spelling vocabulary recitation writing'.split(' ').map(s=>'strand.'+s)
  const lessons=of('lesson').sort(([,a],[,b])=>R[a.unitRef].order-R[b.unitRef].order||
      strands.indexOf(a.strandRef)-strands.indexOf(b.strandRef)||a.order-b.order)
  const variants=of('variant')
  const index=new Map(lessons.map(([id,l])=>[id,normalize([l.label,R[l.unitRef].label,...(R[l.unitRef].aliases??[]),
    ...variants.filter(([,v])=>v.lessonRef===id).map(([,v])=>v.label)].join(' '))]))
  function search({grade,unit,strand,query}){
    const q=normalize(query)
    return lessons.filter(([id,l])=>R[l.unitRef].gradeRef===grade&&(!strand||l.strandRef===strand)
      &&(q?index.get(id).includes(q):l.unitRef===unit))
  }
  return {grades,units,strands,search}
}
