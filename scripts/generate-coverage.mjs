import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJSON, join, sha256 } from '../data/engine.mjs';
import { INTERACTIVE_LESSONS } from '../src/lessons.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const partsDir = path.join(ROOT, 'data', 'parts');
const files = (await fs.readdir(partsDir)).filter(f => f.endsWith('.json')).sort();
const parts = await Promise.all(files.map(async f => JSON.parse(await fs.readFile(path.join(partsDir, f), 'utf8'))));
const db = join(parts);
const R = db.records;

const linkedIds = new Set();
for (const lesson of Object.values(INTERACTIVE_LESSONS)) {
  for (const id of lesson.canonicalIds || []) {
    if (!R[id]) throw new Error(`Interactive lesson "${lesson.id}" links to unknown ID "${id}"`);
    linkedIds.add(id);
  }
}

const byGrade = {};
const byStrand = {};
const byStatus = {};
let totalLessons = 0, totalUnits = 0, totalVariants = 0, totalSupplements = 0;

for (const [id, r] of Object.entries(R)) {
  if (r.kind === 'unit') totalUnits++;
  if (r.kind === 'variant') totalVariants++;
  if (r.kind === 'supplement') totalSupplements++;
  if (r.kind === 'lesson') {
    totalLessons++;
    const g = R[r.unitRef].gradeRef;
    byGrade[g] = (byGrade[g] || { total: 0, interactive: 0 });
    byGrade[g].total++;
    if (linkedIds.has(id)) byGrade[g].interactive++;
    byStrand[r.strandRef] = (byStrand[r.strandRef] || { total: 0, interactive: 0 });
    byStrand[r.strandRef].total++;
    if (linkedIds.has(id)) byStrand[r.strandRef].interactive++;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  dataset: db.dataset,
  version: db.version,
  combinedSha256: await sha256(canonicalJSON(db)),
  totals: {
    records: Object.keys(R).length,
    grades: Object.values(R).filter(r => r.kind === 'grade').length,
    units: totalUnits,
    lessons: totalLessons,
    interactiveModules: Object.keys(INTERACTIVE_LESSONS).length,
    lessonsLinkedToInteractiveModule: linkedIds.size,
    lessonsIndexedOnly: totalLessons - linkedIds.size,
    variants: totalVariants,
    supplements: totalSupplements,
    ambiguities: Object.values(R).filter(r => r.kind === 'ambiguity').length,
    rules: Object.values(R).filter(r => r.kind === 'rule').length,
    progressions: Object.values(R).filter(r => r.kind === 'progression').length
  },
  bySourceStatus: byStatus,
  byGrade,
  byStrand,
  note: 'Interactive modules are marked ready-for-review (not Ministry-certified).'
};

await fs.mkdir(path.join(ROOT, 'docs'), { recursive: true });
await fs.writeFile(path.join(ROOT, 'docs', 'coverage-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('Wrote docs/coverage-report.json:', report.totals);
