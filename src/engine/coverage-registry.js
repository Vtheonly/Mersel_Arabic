import { resolveLessonAnimation } from './lesson-animator.js';

const expectedActivities = {
  passive:'active-passive', prep:'prep-phrase', five_verbs:'five-verbs-mood',
  synonyms:'match', root:'root', present:'contrast', plural:'contrast', change:'contrast'
};

export function evaluateCoverage(curriculum, interactiveLessons) {
  const mapById = new Map();
  const duplicates = [];

  for (const [modKey, mod] of Object.entries(interactiveLessons)) {
    for (const cid of mod.canonicalIds || []) {
      if (mapById.has(cid)) duplicates.push({ canonicalId: cid, first: mapById.get(cid).modKey, duplicate: modKey });
      else mapById.set(cid, { modKey, mod });
    }
  }

  const rows = curriculum.lessons.map(lesson => {
    const entry = mapById.get(lesson.id);
    const mod = entry?.mod || null;
    const source = mod ? 'curated-custom' : resolveLessonAnimation(lesson, curriculum.R).source;
    const expected = expectedActivities[entry?.modKey];
    const mismatch = expected && mod.apply?.type !== expected ? 'Expected ' + expected :
      mod && (!mod.apply?.type || !mod.quiz?.length || !mod.discover?.length)
      ? 'Incomplete player' : null;
    const checks = {
      hasInteractiveDef: Boolean(mod),
      hasObjective: Boolean(mod?.objective),
      hasVisualActivity: !mod || Boolean(mod.discover?.length),
      hasMeaningfulInteraction: Boolean(mod?.apply?.type && !mismatch),
      hasPractice: !mod || Boolean(mod.apply?.type),
      hasFeedback: Boolean(mod?.quiz?.every(q => q.ok && q.bad)),
      hasAssessment: Boolean(mod?.quiz?.length >= 1),
      hasProvenance: Boolean(mod?.status && lesson.sourceRefs?.length),
      a11yChecked: false,     // Must be flipped only by automated/manual QA
      mobileChecked: false,
      offlineChecked: false,
      reviewStatus: mod?.status || 'unlinked'
    };

    const status = !mod
      ? 'guided-practice'
      : mismatch
        ? 'needs-pedagogy-fix'
        : 'ready-review';

    return {
      id: lesson.id,
      label: lesson.label,
      gradeId: curriculum.R[lesson.unitRef].gradeRef,
      unitId: lesson.unitRef,
      strandId: lesson.strandRef,
      moduleKey: entry?.modKey || null,
      source, status,
      mismatch,
      checks
    };
  });

  const brokenRefs = [];
  for (const cid of mapById.keys()) {
    if (!curriculum.R[cid] || curriculum.R[cid].kind !== 'lesson') brokenRefs.push(cid);
  }

  const summary = {
    total: rows.length,
    readyReview: rows.filter(r => r.status === 'ready-review').length,
    needsPedagogyFix: rows.filter(r => r.status === 'needs-pedagogy-fix').length,
    guidedPractice: rows.filter(r => r.status === 'guided-practice').length,
    bySource: rows.reduce((counts, {source}) => {
      counts[source] = (counts[source] || 0) + 1;
      return counts;
    }, {}),
    brokenRefs,
    duplicates
  };

  return { summary, rows };
}
