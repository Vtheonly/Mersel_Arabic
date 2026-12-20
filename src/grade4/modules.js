import {familyQuiz} from '../guide.js';
import {framesFor} from './contrasts.js';
import {content} from './content.js';
import {analyse, fieldsFor} from './analysis.js';

const coach = {
  reading:'أقرأ النصّ التدريبي وأستدلّ من عباراته على الجواب.',
  listening:'أستمع إلى المثال ثم أسترجع التفصيل المطلوب.',
  recitation:'أردّد العبارات التدريبية وأسترجعها بعد إخفائها.',
  oral:'أقرأ المثال ثم أستعمل التركيب في جملة من عندي.',
  writing:'ألاحظ طريقة بناء النصّ ثم أكتب محاولتي وأراجعها.',
  vocabulary:'أربط الكلمات بمعانيها ثم أوظّفها في سياق جديد.',
  syntax:'أحدّد وظيفة كلّ كلمة وما يفسّر حركة آخرها.',
  morphology:'ألاحظ بنية الكلمة وأقارن بين الصيغ.',
  spelling:'أفسّر طريقة الكتابة ثم أختار الرسم المناسب.'
};

import {content as fifth} from '../grade5/content.js';
export function addUpperYears(registry) {
  for (const id of Object.keys({...content,...fifth})) {
    const data = analyse(id);
    const {title,sentence,words,note,question,answer,other} = data;
    const strand = id.split('.')[2];
    const previous = Object.values(registry).find(m=>m.canonicalIds.includes(id));
    const frames=framesFor(id,title);
    data.frames=frames;
    // Keep the existing subject-specific lab as an extra activity.
    if (previous) previous.canonicalIds = previous.canonicalIds.filter(cid=>cid!==id);
    const seed = parseInt(id.slice(-4),16);
    const quiz = [{q:question,opts:seed%2 ? [answer,other] : [other,answer],ans:answer,
      ok:'أحسنت! '+answer,bad:note}];
    const target = strand==='syntax' &&
      words.find(w=>['مجزوم','منصوب'].includes(w.state) && w.role.includes('فعل') || /نائب فاعل|معطوف|فاعل|مستثنى|مفعول مطلق/.test(w.role) && /حذف|الألف|الواو/.test(w.mark));
    const focus = target || words.findLast(w=>w.state !== 'مبنيّ') || words[0];
    fieldsFor(focus,seed).forEach(({label,options,answer}) => quiz.push({
      q:label+' لكلمة «'+focus.text+'» في «'+sentence+'»؟',
      ans:answer,opts:options,ok:focus.reason,bad:answer+' · '+focus.reason
    }));
    const discover = words.map((word,i)=>({
      q:'ما موقع «'+word.text+'»؟',look:word.role+' · '+word.state,
      words:words.map((w,j)=>({...w,role:j<=i?w.role:'',cls:j===i?w.cls+' spotlight':j<i?w.cls:'dim'})),
      loupe:{glyph:word.text,title:word.mark,desc:word.state+' · '+word.role},
      explain:word.reason,why:word.text+' — '+word.role+'، '+word.state+'، وعلامة '+(word.state==='مبنيّ'?'بنائه ':'إعرابه ')+word.mark+'. '+word.reason
    }));
    const module = {
      id, title,canonicalIds:[id],status:'ready-review',duration:'٦ دقائق',lessonData:data,
      objective:coach[strand],
      observe:{prompt:'مثال تدريبي من إعدادنا',words:words.map(w=>({text:w.text,cls:''})),note},
      discover, understand:{rule:note,compare:words.map(w=>({title:w.role,big:w.text,detail:w.state+' · '+w.mark,cls:'var(--brand)'}))},
      apply: previous?.id==='root' ? {type:'irab-four'} : previous?.apply || {type:'irab-four'}, quiz
    };
    if (frames) {
      const scenes = frames.map(([role,text],index)=>({
        q:title,look:role,explain:index===2?note:'اقرأ المثال ثم لاحظ ما يتغيّر في البطاقة التالية.',
        words:frames.slice(0,index+1).map(([label,example],j)=>({
          id:'frame'+j,text:example,role:label,cls:j===index?'role-topic spotlight':'dim'
        }))
      }));
      module.discover.unshift(...scenes);
    }
    if (previous && previous.id !== 'root') {
      module.discover = previous.id==='past' ? [...previous.discover,...module.discover] :
        [...module.discover,...previous.discover];
      module.understand = {rule:note,compare:[...previous.understand.compare,...module.understand.compare]};
      module.quiz = [...previous.quiz,...quiz.filter(item=>!previous.quiz.some(q=>q.q===item.q))];
      // Preserve the four established conjugation questions and their saved score scale.
      if(previous.id==='past') module.quiz=previous.quiz;
    }
    module.quiz.push(...familyQuiz(title));
    registry[id]=module;
    // Retire a template only after its final lesson has absorbed its activities.
    if(previous && !previous.canonicalIds.length) {
      for(const key of Object.keys(registry)) if(registry[key]===previous) delete registry[key];
    }
  }
}
