import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {content} from '../src/grade5/content.js';
import {analyse,fieldsFor} from '../src/grade4/analysis.js';
import {findInteractiveLessonForCanonicalId as lookup} from '../src/lessons.js';

test('Every fifth-year entry has an authored lesson, word analyses and a scored quiz',()=>{
  const {records} = JSON.parse(fs.readFileSync(new URL('../data/parts/grade5.json',import.meta.url)));
  const ids=Object.keys(records).filter(id=>records[id].kind==='lesson');
  assert.deepEqual(Object.keys(content).sort(),ids.sort());
  assert.equal(ids.length,144);
  const endings={'الضمّة الظاهرة':/[ٌُ](نَا)?$/,'الفتحة الظاهرة':/[ًَ]ا?$|[َ][كه][َُ]$/,'الكسرة الظاهرة':/[ٍِ]$/};
  let total=0;
  for (const id of ids){
    const lesson=lookup(id);
    const {title,words,sentence,note}=analyse(id);
    assert.equal(title,records[id].label);
    assert.equal(words.length,content[id][2].length);
    assert.equal(words.map(w=>w.text).join(' '),sentence);
    assert(note && lesson.discover.length>=words.length && lesson.quiz.length>=4,id);
    for(const q of lesson.quiz) assert(q.opts.includes(q.ans)&&q.ok&&q.bad,id);
    for(const w of words){
      total++;
      assert(w.role && w.state && w.mark && w.reason);
      if(endings[w.mark])assert(endings[w.mark].test(w.text),w.text);
      for(const f of fieldsFor(w,total))assert(new Set(f.options).size===3&&f.options.includes(f.answer));
    }
  }
  assert.equal(total,352);
});

test('Every oral, syntax, spelling and morphology topic has three comparison frames',()=>{
  for(const [id] of Object.entries(content)){
    if(!/\.(oral|syntax|spelling|morphology)\./.test(id))continue;
    const frames=lookup(id).lessonData.frames;
    assert.equal(frames?.length,3,id);
    for(const frame of frames) assert(frame.length===2 && frame.every(Boolean),id);
  }
});

test('Distinct fifth-year endings and passive subjects',()=>{
  const words=Object.keys(content).flatMap(id=>analyse(id).words);
  for(const [text,state,mark] of [
    ['يَرْمِ','مجزوم','حذف حرف العلّة'],
    ['يَكْتُبُوا','مجزوم','حذف النون'],
    ['نَنْسَى','منصوب','الفتحة المقدّرة'],
    ['أَبُوكَ','مرفوع','الواو'],
    ['المُمَرِّضَاتِ','منصوب','الكسرة الظاهرة']
  ]) assert(words.some(w=>w.text===text&&w.state===state&&w.mark===mark),text);
  assert(words.some(w=>w.role==='نائب فاعل'&&w.text==='العَلَمُ'));
});
