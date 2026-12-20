import {icon, withIcons} from '../icons.js';
import {familyTerms} from '../guide.js';
import {framesFor} from './contrasts.js';
import {analyse, fieldsFor, labels} from './analysis.js';
import {normalizeArabicSearch as normalize} from '../engine/arabic-normalize.js';

const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const button = (attr,label,active=false) => `<button type="button" class="btn sm ${active?'active':''}" ${attr}>${withIcons(esc(label))}</button>`;

export function mountIndex(root,data,progress,grade='g4') {
  const year=grade==='g5'?'الخامسة':'الرابعة';
  const lessons=data.lessons.filter(l=>l.id.startsWith(grade+'.'));
  const units=data.unitsByGrade.get(grade);
  const strands=data.strands.filter(s=>lessons.some(l=>l.strandRef===s.id));
  const options=items=>items.map(item=>`<option value="${item.id}">${esc(item.label)}</option>`).join('');
  root.innerHTML=`<div class="card g4-filter"><div class="chip-row">
    <a class="btn sm ${grade==='g4'?'primary':''}" href="#labs/irab">الرابعة</a>
    <a class="btn sm ${grade==='g5'?'primary':''}" href="#labs/irab/g5">الخامسة</a></div>
    <h1>إعراب السنة ${year}</h1>
    ${grade==='g5'?'<details><summary>عن الدروس والنصوص</summary>نتّبع مخطّطات سبتمبر ٢٠٢٢ ودليل الأستاذ للسنة الخامسة ابتدائي. النصوص والأمثلة تدريبية من إعدادنا، وقد تختلف بعض العناوين بين المراجع.</details>':''}
    <p>اختر درسًا، ثم اضغط على أيّ كلمة في مثاله لتكتشف إعرابها وتتدرّب عليه.</p>
    <input type="search" aria-label="البحث في دروس ${year}" placeholder="ابحث عن درس أو كلمة…">
    <div><select aria-label="المقطع"><option value="">كل المقاطع</option>${options(units)}</select>
    <select aria-label="المجال"><option value="">كل المجالات</option>${options(strands)}</select></div>
    <strong role="status"></strong></div><div class="g4-index"></div>`;
  const [unit,strand]=root.querySelectorAll('select');
  const search=root.querySelector('input');
  const paint=()=>{
    const term=normalize(search.value);
    const list=lessons.filter(l=>(!unit.value||unit.value===l.unitRef)&&(!strand.value||strand.value===l.strandRef)
      &&normalize([l.label,familyTerms(l.label),...(data.variantsByLesson.get(l.id)||[]).map(v=>v.label),analyse(l.id).sentence,data.R[l.strandRef].label,data.R[l.unitRef].label].join(' ')).includes(term));
    root.querySelector('[role=status]').textContent=list.length+' من '+lessons.length+' درسًا';
    root.lastElementChild.innerHTML=units.map(u=>{
      const selected=list.filter(l=>l.unitRef===u.id);
      if(!selected.length) return '';
      return `<details class="info-box" ${term||unit.value||strand.value||u.order===1?'open':''}>
        <summary>${u.order} · ${esc(u.label)} (${selected.length})</summary>
        ${selected.map(l=>`<a class="g4-link" href="#labs/irab/${l.id}"><span>${esc(l.label)} ${progress[l.id]?.status==='mastered'?icon('check'):''}</span><small>${esc(data.R[l.strandRef].label)} ←</small></a>`).join('')}
      </details>`;
    }).join('') || '<p>لا توجد نتائج. جرّب كلمة أخرى.</p>';
  };
  root.oninput=paint;
  paint();
}

export function mountIrab(root,id,settings) {
  const {words,title}=analyse(id);
  const frames=framesFor(id,title);
  let frame=0;
  const answers=words.map(()=>({picks:[],checked:false}));
  let index=0, step=0, timer;
  const stop=()=>{clearTimeout(timer);timer=null;};
  const reduced=()=>settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    const word=words[index];
    const fields=fieldsFor(word,index+parseInt(id.slice(-3),16));
    const current=answers[index];
    const solved=fields.every((f,i)=>f.answer===current.picks[i]);
    const values=[word.role,word.state,word.mark];
    root.innerHTML=`<section class="card g4-lab">
      ${frames?`<div class="g4-compare">
        <h3>أقارن الأمثلة</h3>
        <div class="chip-row">${frames.map(([label],i)=>button('data-frame="'+i+'" aria-pressed="'+(frame===i)+'"',label,frame===i)).join('')}</div>
        <div class="g4-example" aria-live="polite">${esc(frames[frame][1])}</div>
        </div>`:''}
      <h2>أفكّك الجملة</h2><p class="muted">اختر كلمة ثم اكشف التحليل خطوةً خطوة أو جرّب بنفسك.</p>
      <div class="g4-sentence">${words.map((w,i)=>button('data-token="'+i+'" aria-pressed="'+(i===index)+'"',w.text,i===index)).join('')}</div>
      <div class="g4-steps" aria-live="polite">${labels.map((label,i)=>`<div class="${i<step?'revealed':''}"><small>${label}</small><strong>${i<step?values[i]:'؟'}</strong></div>`).join('')}</div>
      ${step===3?`<p class="g4-proof">${word.reason}</p>`:''}
      <div class="chip-row">
        ${button('data-act="next"',step===3?'الكلمة التالية ←':'اكشف '+labels[step])}
        ${reduced()?'':button('data-act="play"',timer?'إيقاف':'[play] تشغيل')}
        ${button('data-act="reset"','↺ إعادة الشرح')}
        ${button('data-act="try"','أجرّب بنفسي')}</div>
      <div class="g4-try"><h3>أعرب «${word.text}»</h3>
      ${fields.map((f,i)=>`<div class="skel-row"><strong>${f.label}</strong><div class="skel-opts">
        ${f.options.map((option,j)=>{
          const chosen=current.picks[i]===option;
          const style=chosen?(current.checked?(option===f.answer?'ok':'bad'):'picked'):'';
          return `<button type="button" class="skel-opt ${style}" data-field="${i}" data-option="${j}" aria-pressed="${chosen}">${option}</button>`;
        }).join('')}</div></div>`).join('')}
      <div class="chip-row"><button class="btn primary" data-act="check" ${fields.every((f,i)=>current.picks[i])?'':'disabled'}>تحقّق من إعرابي</button>
      ${button('data-act="clear"','مسح الإجابة')}</div>
      <div role="status">${current.checked?`<div class="fb-box ${solved?'ok':'bad'}">${solved?'أحسنت! '+word.reason:'راجع '+fields.filter((f,i)=>f.answer!==current.picks[i]).map(f=>f.label).join(' و')+' فقط. '+word.reason}</div>`:''}</div></div>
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
      if(field!=null){current.picks[field]=fields[field].options[option];current.checked=false;step=0;}
      if(act==='check')current.checked=true;
      if(act==='clear'){current.picks=[];current.checked=false;}
      paint();
      if(act==='try')root.querySelector('.g4-try').scrollIntoView({block:'center'});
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
