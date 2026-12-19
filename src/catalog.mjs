import { join, links } from '../data/engine.mjs';

export const names = ['core', 'analysis', 'variants', 'grade1', 'grade2', 'grade3', 'grade4', 'grade5'];

export async function loadCurriculum(partsBase = './data/parts') {
  const parts = await Promise.all(
    names.map(async n => {
      const res = await fetch(`${partsBase}/${n}.json`);
      if (!res.ok) throw new Error(`Failed loading ${n}.json (${res.status})`);
      return res.json();
    })
  );
  const db = join(parts);
  const R = db.records;
  const rev = links(db);

  const grades = Object.entries(R)
    .filter(([, r]) => r.kind === 'grade')
    .map(([id, r]) => ({ id, ...r }))
    .sort((a, b) => a.number - b.number);

  const unitsByGrade = new Map();
  const units = Object.entries(R)
    .filter(([, r]) => r.kind === 'unit')
    .map(([id, r]) => ({ id, ...r }))
    .sort((a, b) => R[a.gradeRef].number - R[b.gradeRef].number || a.order - b.order || a.id.localeCompare(b.id));

  for (const u of units) {
    if (!unitsByGrade.has(u.gradeRef)) unitsByGrade.set(u.gradeRef, []);
    unitsByGrade.get(u.gradeRef).push(u);
  }

  const strandOrder = [
    'strand.reading', 'strand.listening', 'strand.oral',
    'strand.syntax', 'strand.morphology', 'strand.spelling',
    'strand.vocabulary', 'strand.recitation', 'strand.writing'
  ];
  const strands = strandOrder
    .filter(id => R[id])
    .map(id => ({ id, ...R[id] }));

  const lessons = Object.entries(R)
    .filter(([, r]) => r.kind === 'lesson')
    .map(([id, r]) => ({ id, ...r }))
    .sort((a, b) =>
      R[R[a.unitRef].gradeRef].number - R[R[b.unitRef].gradeRef].number ||
      R[a.unitRef].order - R[b.unitRef].order ||
      strandOrder.indexOf(a.strandRef) - strandOrder.indexOf(b.strandRef) ||
      a.order - b.order ||
      a.id.localeCompare(b.id)
    );

  const variantsByLesson = new Map();
  const supplementsByUnit = new Map();
  for (const [id, r] of Object.entries(R)) {
    if (r.kind === 'variant') {
      if (!variantsByLesson.has(r.lessonRef)) variantsByLesson.set(r.lessonRef, []);
      variantsByLesson.get(r.lessonRef).push({ id, ...r });
    }
    if (r.kind === 'supplement') {
      if (!supplementsByUnit.has(r.unitRef)) supplementsByUnit.set(r.unitRef, []);
      supplementsByUnit.get(r.unitRef).push({ id, ...r });
    }
  }

  // Preserve stable curriculum IDs across editions.
  for (const [id,label] of [
    ['g5.u01.reading.495a220718f2','علّمتني الحياة'],
    ['g5.u05.reading.e7341386ad65','أحسن الأطباء: عصير الخضروات والفاكهة']
  ]) {
    const variants=variantsByLesson.get(id)||[];
    if(R[id]&&!variants.some(v=>v.label===label)) variantsByLesson.set(id,[...variants,{label}]);
  }
  const prereqsByTag = new Map();
  const nextByTag = new Map();
  for (const [id, r] of Object.entries(R)) {
    if (r.kind !== 'progression') continue;
    if (!prereqsByTag.has(r.toRef)) prereqsByTag.set(r.toRef, []);
    prereqsByTag.get(r.toRef).push({ id, ref: r.fromRef, label: R[r.fromRef]?.label || r.fromRef });
    if (!nextByTag.has(r.fromRef)) nextByTag.set(r.fromRef, []);
    nextByTag.get(r.fromRef).push({ id, ref: r.toRef, label: R[r.toRef]?.label || r.toRef });
  }

  return {
    db, R, rev, grades, units, unitsByGrade, strands, lessons,
    variantsByLesson, supplementsByUnit, prereqsByTag, nextByTag
  };
}


export const normalize = s => s.normalize('NFC').replace(/[ـً-ٰٟ]/gu, '').replace(/[أإآٱ]/gu, 'ا').trim();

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
