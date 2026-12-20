import test from 'node:test';
import assert from 'node:assert/strict';
import {content as fourth} from '../src/grade4/content.js';
import {content as fifth} from '../src/grade5/content.js';
import {examplesFor, fieldsFor} from '../src/grade4/analysis.js';

test('Four distinct, fully analysable sentences per lesson with traceable sources',()=>{
  const lessons={...fourth,...fifth};
  for(const [id,[,sentence]] of Object.entries(lessons)){
    const examples=examplesFor(id);
    assert.equal(examples[0].sentence,sentence);
    assert.equal(new Set(examples.map(e=>e.sentence)).size,4,id);
    for(const ex of examples){
      assert.equal(ex.id.slice(0,2),id.slice(0,2));
      assert.equal(lessons[ex.id][0],ex.title);
      if(ex.id!==id)assert(ex.shared && ex.words.some(w=>w.role===ex.shared.role),id);
      if(id.includes('.syntax.'))assert.equal(ex.id,id);
      assert.equal(ex.words.map(w=>w.text).join(' '),ex.sentence);
      ex.words.forEach((w,i)=>{
        assert(w.role && w.state && w.mark && w.reason);
        for(const f of fieldsFor(w,i+parseInt(id.slice(-3),16))){
          assert.equal(new Set(f.options).size,3);
          assert(f.options.includes(f.answer));
        }
      });
    }
  }
});

test('Dual case and sister verbs change the actual analysis',()=>{
  const dual=examplesFor('g5.u05.syntax.1fb4e61cfaef');
  assert.deepEqual(dual.slice(1).map(e=>e.words.at(-1).state),['مرفوع','منصوب','مجرور']);
  const verb=examplesFor('g4.u05.syntax.9c4b3293b036')[1];
  assert.equal(verb.words[1].role,'اسم أَصْبَحَ');
  assert.equal(verb.words[2].state,'منصوب');
});

test('The simile lab compares four matching sentences before and after كأنّ',async()=>{
  const {governorChange,wordPrompt}=await import('../src/grade4/analysis.js');
  const examples=examplesFor('g4.u04.oral.8035f65cc7e9');
  assert.deepEqual(examples.map(e=>governorChange(e).before),
    ['القَمَرُ مِصْبَاحٌ','الثَّلْجُ قُطْنٌ','البَحْرُ مِرْآةٌ','النُّجُومُ مَصَابِيحُ']);
  for(const ex of examples){
    assert(governorChange(ex).similarity);
    assert.match(wordPrompt(ex.words,0),/وجه الشبه/);
    assert.equal(ex.words[1].state,'منصوب');
    assert.equal(ex.words[2].state,'مرفوع');
  }
  assert.equal(governorChange(examplesFor('g4.u05.syntax.9c4b3293b036')[0]).before,'الجِسْمُ قَوِيٌّ');
});
