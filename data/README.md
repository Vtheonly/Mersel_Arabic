# Arabic grammar and curriculum data for Algeria

Read curriculum-ar.md first. Run npm run build:data from the repository root first. Use arabic-dz.json alone or the eight JSON files under parts/. Both forms have the same 1,034 records. The application can import engine.mjs from a static site. It performs no network calls. No npm dependency, accounts or API keys are involved.

## Scope and evidence

The baseline is September 2022. Five publicly mirrored annual plans are the main sources. Ministry material, textbook guides, university analyses, reading lists and listening indexes supplement them. Source IDs reference URLs inside the data. Some pages can require login. A 2026 ministry announcement explains the need to track editions. A teacher-uploaded plan with a newer year is supporting evidence only. This is a research map, not a certified 2026–27 timetable. No original reading passages, exercise bank, teacher answer key, audio or personal data are included.

The nine strands are an editorial navigation scheme. A row can represent a title, grouped oral expressions, one grammar skill, or a writing task. Rows are not class periods or unique national lessons. Repetition across grades is intentional. The first unit of year 1 is preparatory. Its empty strands are left unfilled. Textbook and plan contents sometimes disagree. Check variants, supplements and review rows before publishing. Scan quality and reused editions can also affect unflagged titles. The year 1 letter pairing ف ا uses the supplementary timetable. Recitation titles and oral order, especially year 3, merit a textbook check. The final unit may have fewer readings.

- indexed means a title from a plan or secondary index, sometimes normalized.
- synthesis means a topic or grouped skill reconstructed from the unit.
- review flags an uncertain title, alignment or alternate edition.
- suggested marks editorial practice. No entry here is certified by a teacher. Reserve verified for reviewed local editions.
- Source links give unit-level context. Tag assignments, progression, operations, level modes and rules are editorial. They do not imply that teachers formally teach all linked analyses. In years 1 and 2 use oral examples and recognition, in year 3 guide classification and in years 4–5 introduce formal labels only where appropriate.

## Stable references and incremental generation

Each object has dataset, version and records. A record's key is its immutable ID. A lesson points to unitRef, the unit to gradeRef. Resolve strandRef, tagRefs, sourceRefs and operationRefs in the same dictionary. Follow a tag back through links() to find related lessons, exceptions and rules. Strand IDs provide a fallback tag. Order is presentation order inside a unit and strand. Sort by grade.number, unit.order, strand, lesson.order then ID. Never use array position as identity.

Generate the envelope once for a complete set, or repeat the exact envelope for each job and emit only the records that job owns. Use the same shared vocabulary and master ID list. Existing lesson keys use gN.uNN.strand plus the first 12 lowercase hex digits of SHA-256 of the initial UTF-8 title. Preserve the allocated ID after a correction. For new content allocate a stable external key before starting, such as schoolA.item.00001. Never deduplicate by unvocalized text. Separate editions with new IDs and variant references. Do not put raw user input into identifiers.

A grade can load with core.json alone. Add analysis.json for rules. Add variants.json only with its referenced grades, or filter to the loaded grade. Keep the sample separate. The identifier in demo.k is one test word. The bank of 200 sentences is left for the author.

## Commands

Run in this directory with Node 22+ and Python 3 plus jsonschema. Write a new output path each time.
    
    python check.py
    node test.mjs
    node join.mjs > combined.json
    node split.mjs combined.json by-unit unit
    python check.py by-unit/*.json
    node join.mjs by-unit/*.json > roundtrip.json
    node split.mjs combined.json by-year grade
    node join.mjs parts/core.json parts/grade5.json parts/analysis.json > year5.json
    node join.mjs parts/*.json example.json > with-demo.json

Use python check.py file1.json file2.json before importing generated JSON. It detects repeated keys in a single file and enforces the schema. JavaScript JSON.parse alone loses repeated keys. Node join checks names, versions and references, including feature vocabulary, cycles, span boundaries and decision IDs. Run both checks. For a new package run node test.mjs --seal only after reviewing intentional changes to the original fixture. The manifest checks content integrity, not authorship.

## Browser example

```js
import {join, links, infer, reconcile, sha256} from './engine.mjs'
const get = async path => {
  const r = await fetch(path)
  if (!r.ok) throw Error(path)
  return r.json()
}
const db = join(await Promise.all(['core','grade5','analysis'].map(x=>get('parts/'+x+'.json'))))
const byTarget = links(db)
const related = byTarget['tag.fpl'].map(x=>db.records[x.id])
const checked = infer(db,{pos:'noun',role:'object',declension:'inflected',number:'soundFPlural'})
console.log(checked.features.marker,checked.trace) // kasra
```

join(parts) is order-independent for disjoint or identical records and rejects a conflicting ID. For a staging merge only, join(parts,{partial:true}) permits temporarily missing links. Validate the final join before use. reconcile(base,left,right) takes three COMPLETE snapshots with a known common ancestor. It combines disjoint field edits and returns value:null plus conflicting paths if both sides change the same field differently. Arrays are atomic. Never treat a missing part as deletion. Persist the previous snapshot until schema, hash and reference checks pass. Hashing uses UTF-8, compact ECMAScript JSON with recursively sorted object keys. Arrays retain order. The digest is not a signature.

## Future sentence records

Use the analysis and activity definitions in schema.json. example.json demonstrates three competing readings of كتب. Each reading owns its own ordered segments, feature bundles, dependency pointers, clauses, evidence and unresolved ambiguities. Use Unicode code points, zero-based, end exclusive, counted on the untouched original. For example, use Array.from(text).slice(start,end).join(''). Keep combining marks. Never use UTF-16 offsets from a DOM selection without conversion. Clauses can nest with parentId. Distinguish syntactic localCase from an ending's visible marker. Use null confidence unless a score is calibrated. Omit unknown feature keys. Preserve ambiguity with selectedId:null and state unresolved. Treat generated answers as proposals until reviewed. Keep reviewer identifiers pseudonymous.

infer() is a small, explicit forward-chaining checker for declared features. It cannot parse raw text. A missing premise prevents inference. Conflicting facts are reported instead of overwritten. Ambiguity entries describe questions for a human or a future parser. Operation records describe intended learning actions, not runnable assessment tools. No automatic student grading is implemented. Never auto-mark an unresolved reading wrong. For a future offline cache key include the exact text, grade, dataset version and rule digest.
