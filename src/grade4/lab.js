import {icon, withIcons} from '../icons.js';
import {familyTerms} from '../guide.js';
import {framesFor} from './contrasts.js';
import {governorChange, wordPrompt, examplesFor, fieldsFor, labels} from './analysis.js';
import {normalizeArabicSearch as normalize} from '../engine/arabic-normalize.js';

const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const button = (attr,label,active=false) => `<button type="button" class="btn sm ${active?'active':''}" ${attr}>${withIcons(esc(label))}</button>`;

const filters = new Map();
export function mountIndex(root,data,progress,grade='g4',interactive=false) {
  const grades=data.grades.filter(g=>interactive||['g4','g5'].includes(g.id));
  const lessons=data.lessons.filter(l=>data.R[l.unitRef].gradeRef===grade);
  const units=data.unitsByGrade.get(grade);
  const strands=data.strands.filter(s=>lessons.some(l=>l.strandRef===s.id));
  const options=items=>items.map(item=>`<option value="${item.id}">${esc(item.label)}</option>`).join('');
  const route=interactive?'lessons':'irab';
  const key=route+'/'+grade;
  const saved=filters.get(key)||{};
  root.innerHTML=`<nav class="lab-tabs" aria-label="نوع النشاط">
    <a href="#labs/irab/${['g4','g5'].includes(grade)?grade:'g4'}" ${interactive?'':'aria-current="page"'}>${icon('search')} مختبر الإعراب</a>
    <a href="#labs/lessons/${grade}" ${interactive?'aria-current="page"':''}>${icon('play')} الدروس التفاعلية</a>
  </nav>
  <section class="card g4-filter">
    <header><div><h1>${interactive?'أستكشف دروسي':'أعرب الجملة خطوةً خطوة'}</h1>
    <p>${interactive?'اختر درسًا لمشاهدة شرحه وتجربة نشاطه.':'اختر درسًا، ثمّ جرّب أربع جمل. اضغط على أيّ كلمة لتعرف وظيفتها وعلامتها.'}</p></div>
    <label>السنة الدراسية<select class="lab-year">${options(grades)}</select></label></header>
    <section class="lab-fields">
      <label class="lab-search">${icon('search')}<input type="search" aria-label="البحث في المختبر" placeholder="${interactive?'ابحث عن درس…':'ابحث عن درس أو كلمة أو وظيفة…'}"></label>
      <select aria-label="المقطع"><option value="">كل المقاطع</option>${options(units)}</select>
      <select aria-label="المجال"><option value="">كل المجالات</option>${options(strands)}</select>
    </section>
    <footer><strong role="status"></strong><button class="btn sm" type="button" hidden>مسح التصفية</button></footer>
  </section><div class="g4-index"></div>`;
  const [year,unit,strand]=root.querySelectorAll('select');
  const search=root.querySelector('input'),clear=root.querySelector('footer button');
  year.value=grade;
  unit.value=saved.unit||'';strand.value=saved.strand||'';search.value=saved.term||'';
  year.onchange=()=>{location.hash='#labs/'+route+'/'+year.value;};
  const docs=lessons.map(l=>{
    const examples=interactive?[]:examplesFor(l.id);
    const names=[l.label,familyTerms(l.label),...(data.variantsByLesson.get(l.id)||[]).map(v=>v.label),
      data.R[l.strandRef].label,data.R[l.unitRef].label,...(l.tagRefs||[]).map(t=>data.R[t]?.label)];
    return {l,examples,names:normalize(names.join(' ')),texts:examples.map(x=>normalize([x.sentence,...x.words.map(w=>w.role)].join(' ')))};
  });
  function paint(){
    const term=normalize(search.value);
    filters.set(key,{unit:unit.value,strand:strand.value,term:search.value});
    const list=docs.filter(({l,names,texts})=>(!unit.value||unit.value===l.unitRef)&&(!strand.value||strand.value===l.strandRef)
      &&(names.includes(term)||texts.some(text=>text.includes(term))));
    clear.hidden=!(term||unit.value||strand.value);
    root.querySelector('[role=status]').textContent=list.length+' من '+lessons.length+' درسًا';
    root.lastElementChild.innerHTML=units.map(u=>{
      const selected=list.filter(({l})=>l.unitRef===u.id);
      if(!selected.length)return '';
      return `<details class="lab-unit" ${!clear.hidden||u.order===1?'open':''}>
        <summary>${u.order} · ${esc(u.label)} <small>${selected.length}</small></summary>
        <div class="lab-grid">${selected.map(({l,examples,texts,names})=>{
          const sample=names.includes(term)?0:Math.max(0,texts.findIndex(text=>text.includes(term)));
          const href=interactive?'#lesson/'+l.id:'#labs/irab/'+l.id+(sample?'/'+sample:'');
          return `<a class="g4-link" href="${href}"><span class="lab-symbol">${icon(interactive?'play':'books')}</span>
            <span><small>${esc(data.R[l.strandRef].label)}</small><b>${esc(l.label)} ${progress[l.id]?.status==='mastered'?icon('check'):''}</b>
            ${interactive?'':'<span class="lab-preview">'+esc(examples[sample].sentence)+'</span>'}</span><span aria-hidden="true">←</span></a>`;
        }).join('')}</div></details>`;
    }).join('') || '<p>لا توجد نتائج. جرّب كلمة أخرى أو غيّر المقطع.</p>';
  }
  search.oninput=unit.onchange=strand.onchange=paint;
  clear.onclick=()=>{unit.value=strand.value=search.value='';paint();search.focus();};
  paint();
}
export function mountIrab(root,id,settings,initial=0) {
  const examples=examplesFor(id);
  const title=examples[0].title;
  let selected=Number.isInteger(initial)&&examples[initial]?initial:0;
  const frames=framesFor(id,title);
  let frame=0,lastExample;
  const isCorrect=(answer,w)=>answer.checked && [w.role,w.state,w.mark].every((value,i)=>answer.picks[i]===value);
  const drafts=examples.map(e=>e.words.map(()=>({picks:[],checked:false})));
  let index=0, step=0, timer;
  const stop=()=>{clearTimeout(timer);timer=null;};
  const reduced=()=>settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    const {words,id:source,title:sourceTitle,shared}=examples[selected];
    const answers=drafts[selected];
    const word=words[index];
    const fields=fieldsFor(word,index+parseInt(id.slice(-3),16));
    const current=answers[index];
    const solved=fields.every((f,i)=>f.answer===current.picks[i]);
    const values=[word.role,word.state,word.mark];
    const done=answers.map((a,i)=>isCorrect(a,words[i]));
    const count=done.filter(Boolean).length;
    const complete=count===words.length;
    const recap=root.querySelector('.ir-recap')?.open && lastExample===selected;
    const compare=root.querySelector('.g4-compare')?.open && lastExample===selected;
    lastExample=selected;
    const change=governorChange(examples[selected]);
    const prompt=wordPrompt(words,index);
    const remaining=fields.filter((f,i)=>f.answer!==current.picks[i]);
    const progress=examples.map((ex,i)=>drafts[i].every((a,k)=>isCorrect(a,ex.words[k])));
    root.innerHTML=`<section class="card g4-lab">
      <div class="ir-top">
        <h2>${icon('books')} أُعرب الجملة</h2>
        <div class="lab-samples" role="group" aria-label="اختر الجملة">${examples.map((ex,i)=>
          button('data-example="'+i+'" aria-pressed="'+(i===selected)+'"','مثال '+(i+1)+(progress[i]?' · تمّ':''),i===selected)).join('')}</div>
      </div>
      <div class="ir-stage">
        <div class="g4-sentence" aria-label="كلمات الجملة">${words.map((w,i)=>
          `<button type="button" data-token="${i}" class="btn ${i===index?'active':''}" aria-pressed="${i===index}">${esc(w.text)}${done[i]?icon('check'):''}</button>`).join('')}</div>
        <div class="ir-meter"><span>اختر كلمة من الجملة</span><progress value="${count}" max="${words.length}" aria-label="الكلمات الصحيحة"></progress><span role="status">${complete?'أتممت الجملة!':count+' من '+words.length+' صحيحة'}</span></div>
      </div>
      ${source===id?'':'<p class="lab-source">من درس <a href="#lesson/'+esc(source)+'">'+esc(sourceTitle)+'</a></p>'}
      ${shared?'<p class="lab-clue">في الجملة الأولى «'+esc(shared.text)+'» '+esc(shared.role)+'. أين تجد الوظيفة نفسها هنا؟</p>':''}
      ${change?`<div class="ir-change"><div><small>قبل دخول ${esc(words[0].text)}</small><b>${esc(change.before)}</b></div>
        <span>${icon('spark')} ${esc(change.message)}</span></div>`:''}
      <div class="ir-work">
        <section class="ir-learn">
          <h3>${icon('eye')} ألاحظ «${esc(word.text)}»</h3>
          <p class="ir-question">${esc(prompt)}</p>
          <div class="g4-steps" aria-live="polite">${labels.map((label,i)=>`<div class="${i<step?'revealed':''}"><small>${i+1} · ${label}</small><strong>${i<step?esc(values[i]):'؟'}</strong></div>`).join('')}</div>
          ${step===3?`<p class="g4-proof">${esc(word.reason)}${change?.similarity && index===0?' وجه الشبه: '+esc(change.similarity)+'.':''}</p>`:''}
          <div class="chip-row">
            ${button('data-act="next"',step===3?'الكلمة التالية ←':'اكشف '+labels[step])}
            ${reduced()?'':button('data-act="play"',timer?'إيقاف':'[play] تشغيل')}
            ${button('data-act="reset"','إعادة الشرح')}
            ${button('data-act="try"','أجرّب بنفسي')}</div>
        </section>
        <section class="g4-try"><h3>${icon('target')} أعرب «${esc(word.text)}»</h3>
        ${fields.map((f,i)=>`<div class="skel-row"><strong>${f.label}</strong><div class="skel-opts">
          ${f.options.map((option,j)=>{
            const chosen=current.picks[i]===option;
            const style=chosen?(current.checked?(option===f.answer?'ok':'bad'):'picked'):'';
            return `<button type="button" class="skel-opt ${style}" data-field="${i}" data-option="${j}" aria-pressed="${chosen}">${esc(option)}</button>`;
          }).join('')}</div></div>`).join('')}
        <div class="chip-row">
          ${done[index]?button('data-act="advance"',complete?(progress.every(Boolean)?'أراجع الجملة':'المثال التالي ←'):'أتابع الإعراب ←'):
            `<button class="btn primary" data-act="check" ${fields.every((f,i)=>current.picks[i])?'':'disabled'}>تحقّق من إعرابي</button>`}
          ${button('data-act="clear"','مسح الإجابة')}</div>
        <div role="status">${current.checked?`<div class="fb-box ${solved?'ok':'bad'}">${solved?icon('check')+' أحسنت! '+esc(word.reason):'راجع '+remaining.map(f=>f.label).join(' و')+' فقط.'}</div>`:''}</div>
        </section>
      </div>
      <details class="ir-recap" ${recap?'open':''}><summary>الإعراب الكامل للجملة</summary>
        ${words.map((w,i)=>`<div><button class="btn sm" data-review="${i}">${esc(w.text)}</button>
          <div><b>${esc(w.role)} · ${esc(w.state)} · ${esc(w.mark)}</b><p>${esc(w.reason)}</p></div></div>`).join('')}
      </details>
      ${frames?`<details class="g4-compare" ${compare?'open':''}><summary>أقارن أمثلة الدرس · ${esc(title)}</summary>
        <div class="chip-row">${frames.map(([label],i)=>button('data-frame="'+i+'" aria-pressed="'+(frame===i)+'"',label,frame===i)).join('')}</div>
        <div class="g4-example" aria-live="polite">${esc(frames[frame][1])}</div>
      </details>`:''}
    </section>`;
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b) return;
      if(b.dataset.frame!=null){
        frame=Number(b.dataset.frame);
        root.querySelectorAll('[data-frame]').forEach((btn,i)=>{
          btn.classList.toggle('active',frame===i);
          btn.setAttribute('aria-pressed',String(frame===i));
        });
        const example=root.querySelector('.g4-example');
        example.textContent=frames[frame][1];
        if (!reduced()) example.animate([{opacity:0.35,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:380*Number(settings.speed||1)});
        return;
      }
      const {token,act,field,option}=b.dataset;
      const running=Boolean(timer);
      stop();
      if(b.dataset.example!=null){
        selected=Number(b.dataset.example);
        index=step=0;
        paint();
        root.querySelector('[data-example="'+selected+'"]').focus({preventScroll:true});
        if(!reduced()) root.querySelector('.g4-sentence').animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240});
        return;
      }
      if(b.dataset.review!=null || act==='advance'){
        if(b.dataset.review!=null){
          index=Number(b.dataset.review);
          step=3;
        } else if(progress.every(Boolean)){
          const recap=root.querySelector('.ir-recap');
          recap.open=true;
          recap.scrollIntoView({block:'start'});
          return;
        } else {
          const nextMissing=(flags,start)=>Array.from({length:flags.length},(_,i)=>(i+start+1)%flags.length).find(i=>!flags[i]);
          if(complete){
            selected=nextMissing(progress,selected);
            index=0;
          }else index=nextMissing(done,index);
          step=0;
        }
        paint();
        root.querySelector('[data-token="'+index+'"]').focus({preventScroll:true});
        root.querySelector('.ir-top').scrollIntoView({block:'start'});
        return;
      }
      if(token!=null){index=Number(token);step=0;}
      if(act==='next'){
        if(step<3) step++;
        else {index=(index+1)%words.length;step=0;}
      }
      if(act==='play'&&!running){
        if(step===3) step=0;
        const tick=()=>{
          step++;
          timer=step<3?setTimeout(tick,1600*Number(settings.speed||1)):null;
          paint();
        };
        timer=setTimeout(tick,500);
      }
      if(act==='try'||act==='reset')step=0;
      if(field!=null){
        const keepFeedback=current.checked&&!solved;
        current.picks[field]=fields[field].options[option];
        current.checked=keepFeedback && fields.some((f,i)=>f.answer!==current.picks[i]);
        step=0;
      }
      if(act==='check')current.checked=true;
      if(act==='clear'){current.picks=[];current.checked=false;}
      paint();
      if(act==='try'){
        root.querySelector('.g4-try').scrollIntoView({block:'center'});
        root.querySelector('[data-field]').focus({preventScroll:true});
        return;
      }
      if(act==='check'&&solved){
        root.querySelector('[data-act="advance"]').focus({preventScroll:true});
        return;
      }
      const selector=field!=null?`[data-field="${field}"][data-option="${option}"]`:token!=null?`[data-token="${token}"]`:`[data-act="${act}"]`;
      root.querySelector(selector)?.focus({preventScroll:true});
    };
  }
  paint();
  return ()=>{stop();root.onclick=null;};
}

// Observation can be revisited without losing a pupil's draft in this lesson.
export function mountWorkshop(root, lesson, draft) {
  const {id,sentence,note,question,answer,other}=lesson;
  const text=sentence+'. '+note;
  const writing=id.includes('.writing.');
  const listen=id.includes('.listening.');
  const recall=id.includes('.recitation.');
  const choices=parseInt(id.slice(-1),16)%2?[answer,other]:[other,answer];
  const synth=window.speechSynthesis;
  let utterance=null;
  const voice=()=>synth?.getVoices().find(v=>v.localService&&v.lang.startsWith('ar'));
  const stop=()=>{if(utterance){utterance=null;synth.cancel();}};
  root.innerHTML=`<div class="card g4-workshop">
    <div class="chip-row"><strong>${listen?'أستمع وأفهم':recall?'أحفظ وأسترجع':writing?'أكتب وأراجع':'أقرأ وأجرّب'}</strong>
    ${button('data-hide','أخفي النصّ')}
    ${button('data-speak','استماع')}${button('data-slow','استماع بطيء')}</div>
    <small class="muted" data-audio></small>
    <p class="g4-note">${esc(note)}</p>
    ${writing?`<label>محاولتي<textarea rows="4" placeholder="أكتب هنا ثم أقارن بالمثال…"></textarea></label>
      <small class="muted">تبقى المسوّدة حتّى مغادرة الدرس.</small>
      <div class="chip-row">${button('data-review','أراجع كتابتي')}</div><p role="status"></p>`:''}
    <h3>${esc(question)}</h3><div class="chip-row">${choices.map((choice,i)=>button('data-predict="'+i+'"',choice)).join('')}</div>
    <div data-feedback aria-live="polite"></div></div>`;
  const q=s=>root.querySelector(s);
  const update=()=>{
    const available=Boolean(voice());
    q('[data-speak]').hidden=q('[data-slow]').hidden=!available;
    q('[data-audio]').textContent=available?'بصوت عربي من الجهاز':listen?'اقرأ النصّ مع معلّمك أو أحد أفراد أسرتك. لا يتوفّر صوت عربي محلّي.':'';
  };
  update();
  synth?.addEventListener('voiceschanged',update);
  const toggle=()=>{
    const hidden=q('.g4-note').hidden=!q('.g4-note').hidden;
    q('[data-hide]').textContent=hidden?'أكشف النصّ':'أخفي النصّ';
  };
  q('[data-hide]').onclick=toggle;
  if(listen&&voice())toggle();
  for(const [selector,rate] of [['[data-speak]',1],['[data-slow]',0.7]]){
    q(selector).onclick=()=>{
      stop();
      if(!voice()) return;
      utterance=new SpeechSynthesisUtterance(text);
      utterance.voice=voice(); utterance.lang=utterance.voice.lang; utterance.rate=rate;
      utterance.onerror=e=>{if(e.utterance===utterance)q('[data-audio]').textContent='تعذّر تشغيل الصوت. اقرأ النصّ الظاهر.';};
      synth.speak(utterance);
    };
  }
  if(writing){
    const area=q('textarea');
    area.value=draft.text||'';
    area.oninput=()=>{draft.text=area.value;};
    q('[data-review]').onclick=()=>{
      const value=area.value.trim();
      q('[role=status]').textContent=!value?'اكتب محاولتك أوّلًا.':!/[.!؟…]$/.test(value)?'راجع علامة الوقف في النهاية.':
        'وجدت علامة وقف. قارن مضمون كتابتك بالخطوات أعلاه ثم اقرأها لزميلك.';
    };
  }
  root.querySelectorAll('[data-predict]').forEach(b=>b.onclick=()=>{
    const ok=choices[b.dataset.predict]===answer;
    q('[data-feedback]').innerHTML=`<p class="fb-box ${ok?'ok':'bad'}">${ok?'أحسنت! '+esc(answer):'حاول مرّة أخرى. '+esc(note)}</p>`;
  });
  return ()=>{stop();synth?.removeEventListener('voiceschanged',update);};
}
