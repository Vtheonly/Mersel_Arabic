import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJSON, infer, join, links, reconcile, sha256 } from './engine.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(HERE, 'manifest.json');
const seal = process.argv.includes('--seal');

const partNames = (await fs.readdir(path.join(HERE, 'parts'))).filter(f => f.endsWith('.json')).sort();
const fileStats = [];
const parts = [];
for (const name of partNames) {
  const rel = `parts/${name}`;
  const raw = await fs.readFile(path.join(HERE, rel), 'utf8');
  const parsed = JSON.parse(raw);
  parts.push(parsed);
  fileStats.push({ file: rel, records: Object.keys(parsed.records).length, sha256: await sha256(canonicalJSON(parsed)) });
}

const db = join(parts);
const combinedHash = await sha256(canonicalJSON(db));

if (seal) {
  await fs.writeFile(manifestPath, JSON.stringify({
    fingerprint: 'SHA-256 over recursively key-sorted, compact UTF-8 JSON. Arrays preserve order.',
    combined: combinedHash,
    files: fileStats
  }, null, 2) + '\n');
  console.log('Manifest sealed:', combinedHash);
} else {
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  assert.equal(combinedHash, manifest.combined, 'Combined SHA-256 mismatch');
  for (const expected of manifest.files) {
    const got = fileStats.find(f => f.file === expected.file);
    assert.ok(got, `Missing file in parts/: ${expected.file}`);
    assert.equal(got.records, expected.records, `Record count mismatch for ${expected.file}`);
    assert.equal(got.sha256, expected.sha256, `SHA-256 mismatch for ${expected.file}`);
  }
}

const example = JSON.parse(await fs.readFile(path.join(HERE, 'example.json'), 'utf8'));
const withDemo = join([...parts, example]);
assert.equal(Object.keys(withDemo.records).length, Object.keys(db.records).length + 1);

const rev = links(db);
assert.ok(rev['tag.fpl'].length >= 4, 'tag.fpl should link across grades');

const demoFpl = infer(db, { pos: 'noun', role: 'object', declension: 'inflected', number: 'soundFPlural' });
assert.equal(demoFpl.features.case, 'acc');
assert.equal(demoFpl.features.marker, 'kasra');
assert.equal(demoFpl.features.reason, 'substitute');
assert.equal(demoFpl.conflicts.length, 0);

const conflictCheck = infer(db, { pos: 'noun', role: 'object', declension: 'inflected', number: 'soundFPlural', marker: 'fatha' });
assert.equal(conflictCheck.features.marker, 'fatha', 'Conflict must not overwrite existing fact');
assert.equal(conflictCheck.conflicts.length, 1);

const missingCheck = infer(db, { pos: 'noun', number: 'soundFPlural' });
assert.equal(missingCheck.features.marker, undefined, 'Missing premise must block inference');

const merged = reconcile({ a: 1, b: 2 }, { a: 10, b: 2 }, { a: 1, b: 20 });
assert.deepEqual(merged, { value: { a: 10, b: 20 }, conflicts: [] });
const clash = reconcile({ a: 1 }, { a: 2 }, { a: 3 });
assert.equal(clash.value, null);
assert.deepEqual(clash.conflicts, ['a']);

console.log(`OK data tests — ${Object.keys(db.records).length} records, manifest verified.`);
