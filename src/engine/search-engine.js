import {familyTerms,familyFor} from '../guide.js';
import { boundedDistance, normalizeArabicSearch, stripDiacritics } from './arabic-normalize.js';

export function buildSearchIndex(curriculum, findModuleFn, getCoverageFn) {
  const { R, lessons } = curriculum;
  const variantsByLesson = new Map();
  const prereqsByTag = new Map();
  const nextByTag = new Map();
  const ambiguities = [];

  for (const [id, rec] of Object.entries(R)) {
    if (rec.kind === 'variant') {
      if (!variantsByLesson.has(rec.lessonRef)) variantsByLesson.set(rec.lessonRef, []);
      variantsByLesson.get(rec.lessonRef).push(rec.label);
    } else if (rec.kind === 'progression') {
      if (!prereqsByTag.has(rec.toRef)) prereqsByTag.set(rec.toRef, []);
      prereqsByTag.get(rec.toRef).push(rec);
      if (!nextByTag.has(rec.fromRef)) nextByTag.set(rec.fromRef, []);
      nextByTag.get(rec.fromRef).push(rec);
    } else if (rec.kind === 'ambiguity') {
      ambiguities.push({
        id,
        label: rec.label,
        norm: normalizeArabicSearch(rec.label),
        alternatives: rec.alternatives,
        evidence: rec.decision?.evidence || '',
        tagRefs: rec.tagRefs || []
      });
    }
  }

  const docs = lessons.map(lesson => {
    const unit = R[lesson.unitRef];
    const grade = R[unit.gradeRef];
    const strand = R[lesson.strandRef];
    const tags = (lesson.tagRefs || []).map(t => R[t]?.label || t);
    const ops = (lesson.operationRefs || []).map(o => R[o]?.label || o);
    const unitAliases = unit.aliases || [];
    const variants = curriculum.variantsByLesson?.get(lesson.id)?.map(v=>v.label) ?? variantsByLesson.get(lesson.id) ?? [];
    const mod = findModuleFn(lesson.id);
    const cov = getCoverageFn ? getCoverageFn(lesson.id) : null;

    const prereqs = (lesson.tagRefs || [])
      .flatMap(t => prereqsByTag.get(t) || [])
      .map(e => ({ id: e.fromRef, label: R[e.fromRef]?.label || e.fromRef }));

    const nextConcepts = (lesson.tagRefs || [])
      .flatMap(t => nextByTag.get(t) || [])
      .map(e => ({ id: e.toRef, label: R[e.toRef]?.label || e.toRef }));

    const exampleText = mod
      ? [
          mod.lessonData?.note || '',
          ...(mod.observe?.words || []).map(w => w.text),
          ...(mod.discover || []).flatMap(s => (s.words || []).map(w => w.text))
        ].join(' ')
      : '';

    return {
      id: lesson.id,
      lesson,
      gradeId: unit.gradeRef,
      gradeLabel: grade.label,
      unitId: lesson.unitRef,
      unitLabel: unit.label,
      strandId: lesson.strandRef,
      strandLabel: strand.label,
      coverageStatus: cov?.status || (mod ? 'ready-review' : 'guided-practice'),
      moduleTitle: mod?.title || null,
      members:(familyFor(lesson.label)||[]).map(x=>stripDiacritics(x.name)),
      exactTitle: lesson.label.trim(),
      plainTitle: stripDiacritics(lesson.label),
      normTitle: normalizeArabicSearch(lesson.label),
      normMeta: normalizeArabicSearch([grade.label, unit.label, ...unitAliases, strand.label, ...tags, ...ops, ...variants, familyTerms(lesson.label), mod?.title || ''].join(' ')),
      normExamples: normalizeArabicSearch(exampleText),
      tokens: Array.from(new Set(
        normalizeArabicSearch([lesson.label, ...tags, ...variants, unit.label].join(' '))
          .split(' ')
          .filter(t => t.length >= 3)
      )),
      tags,
      variants,
      prereqs,
      nextConcepts
    };
  });

  return { docs, ambiguities };
}

export function searchCurriculum(index, query, filters = {}, studentLessons = {}) {
  const raw = String(query ?? '').trim();
  const plain = stripDiacritics(raw);
  const norm = normalizeArabicSearch(raw);
  const queryTokens = norm.split(' ').filter(Boolean);

  const ambiguityNotices = norm
    ? index.ambiguities.filter(a => a.norm === norm || queryTokens.includes(a.norm))
    : [];

  const filteredDocs = index.docs.filter(d => {
    if (filters.gradeId && d.gradeId !== filters.gradeId) return false;
    if (filters.unitId && d.unitId !== filters.unitId) return false;
    if (filters.strandId && d.strandId !== filters.strandId) return false;
    if (filters.coverageStatus && d.coverageStatus !== filters.coverageStatus) return false;
    if (filters.masteryStatus) {
      const m = studentLessons[d.id]?.status || 'new';
      if (m !== filters.masteryStatus) return false;
    }
    return true;
  });

  if (raw && !norm) return { results: [], ambiguityNotices: [], total: 0 };
  if (!raw) {
    return {
      results: filteredDocs.map(d => ({ doc: d, score: 0, reasons: [], fuzzy: false })),
      ambiguityNotices: [],
      total: filteredDocs.length
    };
  }

  const strict = [];
  const fuzzy = [];

  for (const doc of filteredDocs) {
    let score = 0;
    const reasons = [];

    if(doc.members.includes(plain)){
      score+=150;
      reasons.push('من أخوات الناسخ');
    }
    if (doc.exactTitle.includes(raw)) {
      score += doc.exactTitle === raw ? 120 : 90;
      reasons.push('تطابق مباشر في العنوان');
    } else if (doc.plainTitle.includes(plain)) {
      score += 75;
      reasons.push('تطابق في العنوان دون تشكيل');
    } else if (doc.normTitle.includes(norm)) {
      score += 62;
      reasons.push('تطابق بعد توحيد الهمزات/الألف/التاء');
    }

    if (doc.normMeta.includes(norm)) {
      score += 40;
      reasons.push('تطابق في المفهوم أو المقطع أو الطبعات البديلة');
    } else if (queryTokens.length > 1 && queryTokens.every(t => (doc.normTitle + ' ' + doc.normMeta).includes(t))) {
      score += 36;
      reasons.push('تطابق جميع كلمات البحث في بيانات الدرس');
    }

    if (doc.normExamples && doc.normExamples.includes(norm)) {
      score += 24;
      reasons.push('تطابق في أمثلة الشرح التفاعلي');
    }

    if (score > 0) {
      strict.push({ doc, score, reasons, fuzzy: false });
      continue;
    }

    // Cautious edit-distance-1 fallback for tokens >= 4 chars only.
    const longTokens = queryTokens.filter(t => t.length >= 4);
    if (longTokens.length > 0 && longTokens.every(qt => doc.tokens.some(dt => boundedDistance(qt, dt, 1) <= 1))) {
      fuzzy.push({ doc, score: 12, reasons: ['تطابق تقريبي (تحقّق من الإملاء)'], fuzzy: true });
    }
  }

  strict.sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id));
  const combined = strict.length >= 8 ? strict : [...strict, ...fuzzy];

  return { results: combined, ambiguityNotices, total: combined.length };
}
