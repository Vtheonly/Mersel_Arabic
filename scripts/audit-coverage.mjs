import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { INTERACTIVE_LESSONS } from '../src/lessons.js';
import { evaluateCoverage } from '../src/engine/coverage-registry.js';

const ROOT = process.cwd();
const sortKeysDeep = v => Array.isArray(v)
  ? v.map(sortKeysDeep)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeysDeep(v[k])]))
    : v;

const sha256Compact = obj => crypto.createHash('sha256')
  .update(JSON.stringify(sortKeysDeep(obj)), 'utf8')
  .digest('hex');

const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'data/manifest.json'), 'utf8'));
const R = {};
const hashMismatches = [];

for (const entry of manifest.files) {
  const full = JSON.parse(await fs.readFile(path.join(ROOT, 'data', entry.file), 'utf8'));
  const count = Object.keys(full.records).length;
  const hash = sha256Compact(full);
  if (count !== entry.records || hash !== entry.sha256) {
    hashMismatches.push({ file: entry.file, expectedCount: entry.records, actualCount: count, expectedHash: entry.sha256, actualHash: hash });
  }
  for (const [id, rec] of Object.entries(full.records)) R[id] = rec;
}

const lessons = Object.entries(R).filter(([, r]) => r.kind === 'lesson').map(([id, r]) => ({ id, ...r }));
const { summary, rows } = evaluateCoverage({ R, lessons }, INTERACTIVE_LESSONS);

// Verify every asset listed in sw.js exists on disk so cache.addAll() never aborts.
const swSrc = await fs.readFile(path.join(ROOT, 'sw.js'), 'utf8');
const assetMatches = [...swSrc.matchAll(/'(\.\/[^']+)'/g)].map(m => m[1]);
for (const {file} of manifest.files) assetMatches.push('./data/' + file);
const missingSwAssets = [];
for (const rel of assetMatches) {
  if (rel === './') continue;
  try { await fs.access(path.join(ROOT, rel)); }
  catch { missingSwAssets.push(rel); }
}

await fs.mkdir(path.join(ROOT, 'docs'), { recursive: true });
await fs.writeFile(
  path.join(ROOT, 'docs/coverage-report.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), hashMismatches, missingSwAssets, summary, rows }, null, 2)
);

console.log('Coverage:', summary);
console.log('Manifest mismatches:', hashMismatches.length);
console.log('Missing SW assets:', missingSwAssets);
if (summary.needsPedagogyFix || summary.brokenRefs.length || summary.duplicates.length || missingSwAssets.length || hashMismatches.length) {
  process.exitCode = 1;
}
