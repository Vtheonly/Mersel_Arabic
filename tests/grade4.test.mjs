import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {content} from '../src/grade4/content.js';
import {analyse,fieldsFor} from '../src/grade4/analysis.js';
import {findInteractiveLessonForCanonicalId as lookup} from '../src/lessons.js';

test('Every fourth-year entry has an authored lesson, word analyses and a scored quiz',()=>{
  const {records} = JSON.parse(fs.readFileSync(new URL('../data/parts/grade4.json',import.meta.url)));
  const ids=Object.keys(records).filter(id=>records[id].kind==='lesson');
  assert.deepEqual(Object.keys(content).sort(),ids.sort());
  assert.equal(ids.length,154);
  const endings={'الضمّة الظاهرة':/[ٌُ]$/,'الفتحة الظاهرة':/[ًَ]ا?$|[َ][كه][َُ]$/,'الكسرة الظاهرة':/[ٍِ]$/};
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
  assert.equal(total,410);
});

test('Every oral, syntax, spelling and morphology topic has three comparison frames',()=>{
  for(const [id] of Object.entries(content)){
    if(!/\.(oral|syntax|spelling|morphology)\./.test(id))continue;
    const frames=lookup(id).lessonData.frames;
    assert.equal(frames?.length,3,id);
    for(const frame of frames) assert(frame.length===2 && frame.every(Boolean),id);
  }
});

test('The vowel on the feminine suffix does not replace the past-tense mark',()=>{
  const id='g4.u07.reading.e9c1d1120e6b';
  const [verb]=analyse(id).words;
  assert.equal(verb.mark,'الفتح');
  assert.match(verb.reason,/صَ قبل التاء/);
  assert.match(verb.reason,/التقاء الساكنين/);
  assert.deepEqual(lookup(id).lessonData.frames.map(f=>f[1]),['غَاصَ','غَاصَتْ','غَاصَتِ المَرْكَبَةُ']);
});
