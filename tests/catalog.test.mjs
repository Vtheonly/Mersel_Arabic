import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {catalog,names} from '../src/catalog.mjs'
import {join} from '../data/engine.mjs'
const db=join(await Promise.all(names.map(async n=>JSON.parse(await readFile(new URL('../data/parts/'+n+'.json',import.meta.url),'utf8')))))
const {grades,units,search}=catalog(db)
test('every lesson is reachable once across the 40 units',()=>{
  assert.equal(grades.length,5)
  const ids=new Set()
  for(const [grade] of grades){
    assert.equal(units(grade).length,8)
    for(const [unit] of units(grade)){
      const rows=search({grade,unit,query:''})
      assert.ok(rows.length)
      for(const [id] of rows)ids.add(id)
    }
  }
  assert.equal(ids.size,746)
})
test('search ignores harakat, respects grade and strand, and indexes variants',()=>{
  assert.equal(search({grade:'g5',query:'الْأَفْعَال الخمسة',strand:'strand.syntax'}).length,1)
  assert.equal(search({grade:'g1',query:'الأفعال الخمسة'}).length,0)
  assert.equal(search({grade:'g4',query:'حفنة نقود'})[0][1].label,'جدتي')
})
