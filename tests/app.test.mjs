import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { join } from '../data/engine.mjs';
import { INTERACTIVE_LESSONS, PAST_PRONOUNS } from '../src/lessons.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadDB() {
  const dir = path.join(ROOT, 'data', 'parts');
  const files = (await fs.readdir(dir)).filter(f => f.endsWith('.json')).sort();
  const parts = await Promise.all(files.map(async f => JSON.parse(await fs.readFile(path.join(dir, f), 'utf8'))));
  return join(parts);
}

test('full curriculum counts are preserved without loss', async () => {
  const db = await loadDB();
  const vals = Object.values(db.records);
  assert.equal(vals.length, 1034);
  assert.equal(vals.filter(r => r.kind === 'grade').length, 5);
  assert.equal(vals.filter(r => r.kind === 'unit').length, 40);
  assert.equal(vals.filter(r => r.kind === 'lesson').length, 746);
  assert.equal(vals.filter(r => r.kind === 'strand').length, 9);
  assert.equal(vals.filter(r => r.kind === 'variant').length, 8);
  assert.equal(vals.filter(r => r.kind === 'supplement').length, 5);
});

test('every interactive lesson maps only to real canonical IDs', async () => {
  const db = await loadDB();
  for (const [key, mod] of Object.entries(INTERACTIVE_LESSONS)) {
    assert.ok(mod.canonicalIds.length > 0, `${key} has no canonicalIds`);
    assert.ok(mod.quiz.length > 0, `${key} has no quiz`);
    for (const id of mod.canonicalIds) {
      assert.equal(db.records[id]?.kind, 'lesson', `${key} links invalid ID: ${id}`);
    }
  }
});

test('past-tense conjugation forms are diacritically accurate', () => {
  const byP = Object.fromEntries(PAST_PRONOUNS.map(x => [x.p, x.v]));
  assert.equal(byP['هُوَ'], 'كَتَبَ');
  assert.equal(byP['هِيَ'], 'كَتَبَتْ');
  assert.equal(byP['أَنْتَ'], 'كَتَبْتَ');
  assert.equal(byP['أَنْتِ'], 'كَتَبْتِ');
  assert.equal(byP['هُمْ'], 'كَتَبُوا');
  assert.equal(byP['هُنَّ'], 'كَتَبْنَ');
});

test('manifest.webmanifest is valid standalone RTL Arabic PWA manifest', async () => {
  const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.dir, 'rtl');
  assert.equal(manifest.lang, 'ar');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.ok(manifest.icons.some(i => i.sizes === '192x192'));
  assert.ok(manifest.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'));
});

test('every precached sw.js asset exists on disk', async () => {
  const swText = await fs.readFile(path.join(ROOT, 'sw.js'), 'utf8');
  const matches = [...swText.matchAll(/'(\.\/[^']+)'/g)].map(m => m[1]);
  for (const rel of matches) {
    if (rel === './' || rel.endsWith('/')) continue;
    await fs.access(path.join(ROOT, rel));
  }
});
