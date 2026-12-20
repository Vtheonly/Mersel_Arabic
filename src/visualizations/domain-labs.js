import {icon, withIcons} from '../icons.js';
import { inspectCodePoints } from '../engine/arabic-normalize.js';
import { inferFeatures } from '../engine/infer-engine.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

/* 1. FIXES `passive` — Step-by-step Active → Passive Transformation Lab */
export function renderActivePassiveLab(container) {
  const examples = [
    { actV: 'كَتَبَ', agent: 'التِّلْمِيذُ', objAcc: 'الدَّرْسَ', pasV: 'كُتِبَ', objNom: 'الدَّرْسُ', endOld: 'سَ', endNew: 'سُ' },
    { actV: 'فَتَحَ', agent: 'الْوَلَدُ', objAcc: 'الْبَابَ', pasV: 'فُتِحَ', objNom: 'الْبَابُ', endOld: 'بَ', endNew: 'بُ' },
    { actV: 'شَرِبَ', agent: 'الطِّفْلُ', objAcc: 'الْحَلِيبَ', pasV: 'شُرِبَ', objNom: 'الْحَلِيبُ', endOld: 'بَ', endNew: 'بُ' },
    { actV: 'رَسَمَ', agent: 'التِّلْمِيذُ', objAcc: 'الْبَيْتَ', pasV: 'رُسِمَ', objNom: 'الْبَيْتُ', endOld: 'تَ', endNew: 'تُ' },
    { actV: 'قَطَفَ', agent: 'الْفَلَّاحُ', objAcc: 'الْعِنَبَ', pasV: 'قُطِفَ', objNom: 'الْعِنَبُ', endOld: 'بَ', endNew: 'بُ' }
  ];
  let ei = 0, step = 0;

  function paint() {
    const ex = examples[ei];
    const msgs = [
      `جملة مبنية للمعلوم: الفاعل (${ex.agent}) معروف والمفعول به (${ex.objAcc}) منصوب.`,
      `الخطوة 1: حذفنا الفاعل (${ex.agent}) لأننا نركّز على وقوع الحدث نفسه.`,
      `الخطوة 2: غيّرنا حركات الفعل الماضي ← ضُمّ أوّله وكُسر ما قبل آخره: ${ex.actV} ← ${ex.pasV}.`,
      `الخطوة 3: ناب المفعول به عن الفاعل فأصبح مرفوعاً (${ex.endOld} ← ${ex.endNew}): ${ex.pasV} ${ex.objNom}!`
    ];
    container.innerHTML = `
      <div class="widget-box">
        <div class="chip-row" style="margin-bottom:8px">
          ${examples.map((x, i) => `<button type="button" class="btn sm ${i === ei ? 'active' : ''}" data-ap-ex="${i}">${esc(x.actV)}</button>`).join('')}
        </div>
        <div class="word-track" style="margin:12px 0">
          <div class="wtile role-verb ${step === 2 ? 'spotlight' : ''}">
            <span class="w-text">${esc(step >= 2 ? ex.pasV : ex.actV)}</span>
            <span class="w-badge">${step >= 2 ? 'فعل للمجهول' : 'فعل للمعلوم'}</span>
          </div>
          ${step === 0 ? `<div class="wtile role-subj"><span class="w-text">${esc(ex.agent)}</span><span class="w-badge">فاعل</span></div>` : ''}
          ${step === 1 ? `<div class="wtile removed"><span class="w-text">${esc(ex.agent)}</span><span class="w-badge">حُذف</span></div>` : ''}
          <div class="wtile ${step === 3 ? 'role-subj spotlight' : 'role-obj'}">
            <span class="w-text">${esc(step === 3 ? ex.objNom : ex.objAcc)}</span>
            <span class="w-badge">${step === 3 ? 'نائب فاعل مرفوع' : 'مفعول به منصوب'}</span>
          </div>
        </div>
        <div class="fb-box hint">${esc(msgs[step])}</div>
        <div class="chip-row" style="margin-top:10px">
          <button type="button" class="btn sm" id="apPrev" ${step === 0 ? 'disabled' : ''}>→ الخطوة السابقة</button>
          <button type="button" class="btn sm" id="apReset">↺ البداية</button>
          <button type="button" class="btn primary sm" id="apNext" ${step === 3 ? 'disabled' : ''}>الخطوة التالية ←</button>
        </div>
        <p class="muted" style="margin-top:8px">ملاحظة متقدّمة: إذا كان نائب الفاعل مؤنثاً ألحقنا تاء التأنيث بالفعل (قُرِئَتِ الْقِصَّةُ)، وتُكتب الهمزة على النبرة بعد الكسرة في «قُرِئَ».</p>
      </div>`;
    container.querySelectorAll('[data-ap-ex]').forEach(b => b.addEventListener('click', () => { ei = Number(b.dataset.apEx); step = 0; paint(); }));
    container.querySelector('#apPrev').addEventListener('click', () => { if (step > 0) step--; paint(); });
    container.querySelector('#apReset').addEventListener('click', () => { step = 0; paint(); });
    container.querySelector('#apNext').addEventListener('click', () => { if (step < 3) step++; paint(); });
  }
  paint();
}

/* 2. FIXES `prep` — Prepositional Phrase Case-Ending Lab */
export function renderPrepPhraseLab(container) {
  const cases = [
    { prep: 'فِي', joinedPrep: 'فِي', bare: 'الْبَيْتُ', gen: 'الْبَيْتِ', end: 'تِ', note: 'اسم مفرد: ضمة (تُ) ← كسرة (تِ).' },
    { prep: 'إِلَى', joinedPrep: 'إِلَى', bare: 'الْمَدْرَسَةُ', gen: 'الْمَدْرَسَةِ', end: 'ةِ', note: 'اسم مفرد مؤنث: مجرور بالكسرة الظاهرة.' },
    { prep: 'عَلَى', joinedPrep: 'عَلَى', bare: 'الْمَكْتَبُ', gen: 'الْمَكْتَبِ', end: 'بِ', note: 'حرف الجر يجرّ الاسم المفرد بالكسرة.' },
    { prep: 'مِنْ', joinedPrep: 'مِنَ', bare: 'الْمُعَلِّمَانِ', gen: 'الْمُعَلِّمَيْنِ', end: 'يْنِ', note: 'مثنى مجرور بالياء! وفُتحت نون «مِنَ» لمنع التقاء الساكنين.' },
    { prep: 'عَنْ', joinedPrep: 'عَنِ', bare: 'الْمُعَلِّمُونَ', gen: 'الْمُعَلِّمِينَ', end: 'ِينَ', note: 'جمع مذكر سالم مجرور بالياء المكسور ما قبلها! وكُسرت نون «عَنِ» لمنع التقاء الساكنين.' },
    { prep: 'بِـ', joinedPrep: '', bare: 'الْقَلَمُ', gen: 'بِالْقَلَمِ', end: 'مِ', note: 'باء الجر لاصقة تتصل بأوّل الكلمة دون حذف «الـ»!' }
  ];
  let idx = 0, withPrep = true;

  function paint() {
    const c = cases[idx];
    const phrase = !withPrep ? c.bare : (c.joinedPrep ? `${c.joinedPrep} ${c.gen}` : c.gen);
    container.innerHTML = `
      <div class="widget-box">
        <div class="chip-row" style="margin-bottom:8px">
          ${cases.map((x, i) => `<button type="button" class="btn sm ${i === idx ? 'active' : ''}" data-pr="${i}">${esc(x.prep)}</button>`).join('')}
        </div>
        <div class="conj-stage">
          <div class="conj-phrase" style="color:${withPrep ? 'var(--c-mark)' : 'var(--c-topic)'}">${esc(phrase)}</div>
          <span class="chip ${withPrep ? 'mark' : 'topic'}">${withPrep ? `مجرور ← (${esc(c.end)})` : 'الاسم قبل دخول حرف الجر'}</span>
          <p class="conj-note">${withPrep ? esc(c.note) : 'اضغط «أدخل حرف الجر» وشاهد نهاية الاسم تتبدّل!'}</p>
        </div>
        <div class="chip-row">
          <button type="button" class="btn sm ${!withPrep ? 'active' : ''}" id="prOff">قبل حرف الجر</button>
          <button type="button" class="btn primary sm ${withPrep ? 'active' : ''}" id="prOn">أدخل حرف الجر (${esc(c.prep)})</button>
        </div>
      </div>`;
    container.querySelectorAll('[data-pr]').forEach(b => b.addEventListener('click', () => { idx = Number(b.dataset.pr); withPrep = true; paint(); }));
    container.querySelector('#prOff').addEventListener('click', () => { withPrep = false; paint(); });
    container.querySelector('#prOn').addEventListener('click', () => { withPrep = true; paint(); });
  }
  paint();
}

/* 3. FIXES `five_verbs` — Subjunctive (لَنْ), Jussive (لَمْ) & Weak-Final Contrast */
export function renderFiveVerbsMoodLab(container, analysisRecords = {}) {
  const forms = [
    { label: 'يَكْتُبَانِ (مثنى غائب)', kind: 'fiveVerbs', ind: 'يَكْتُبَانِ', sub: 'يَكْتُبَا', jus: 'يَكْتُبَا', note: 'ألف الاثنين ضمير متصل في محل رفع فاعل.' },
    { label: 'تَكْتُبَانِ (مثنى مخاطب)', kind: 'fiveVerbs', ind: 'تَكْتُبَانِ', sub: 'تَكْتُبَا', jus: 'تَكْتُبَا', note: 'حُذفت النون في النصب والجزم وبقيت الألف.' },
    { label: 'يَكْتُبُونَ (جمع غائب)', kind: 'fiveVerbs', ind: 'يَكْتُبُونَ', sub: 'يَكْتُبُوا', jus: 'يَكْتُبُوا', note: 'بعد حذف النون نكتب «ألف التفريق» بعد واو الجماعة!' },
    { label: 'تَكْتُبُونَ (جمع مخاطب)', kind: 'fiveVerbs', ind: 'تَكْتُبُونَ', sub: 'تَكْتُبُوا', jus: 'تَكْتُبُوا', note: 'تبقى واو الجماعة فاعلاً وتُضاف ألف التفريق.' },
    { label: 'تَكْتُبِينَ (مفردة مخاطبة)', kind: 'fiveVerbs', ind: 'تَكْتُبِينَ', sub: 'تَكْتُبِي', jus: 'تَكْتُبِي', note: 'ياء المخاطبة ضمير متصل في محل رفع فاعل.' },
    { label: 'يَرْمِي (معتل الآخر)', kind: 'weakFinalSimple', ind: 'يَرْمِي', sub: 'يَرْمِيَ', jus: 'يَرْمِ', note: 'مقارنة مهمّة: المعتل بالياء تظهر عليه الفتحة مع «لَنْ»، ويُحذف حرف العلة مع «لَمْ»!' }
  ];
  let fi = 0, gov = 'none';

  function paint() {
    const f = forms[fi];
    const shown = gov === 'lan' ? `لَنْ ${f.sub}` : gov === 'lam' ? `لَمْ ${f.jus}` : f.ind;
    const baseFacts = { pos: 'verb', tense: 'present', form: f.kind, declension: 'inflected' };
    if (gov === 'lan') baseFacts.governor = 'lan';
    else if (gov === 'lam') baseFacts.governor = 'lamNegative';
    else baseFacts.mood = 'indicative';
    const inferred = Object.keys(analysisRecords).length ? inferFeatures(baseFacts, analysisRecords) : null;

    container.innerHTML = `
      <div class="widget-box">
        <div class="chip-row" style="margin-bottom:8px">
          ${forms.map((x, i) => `<button type="button" class="btn sm ${i === fi ? 'active' : ''}" data-fv="${i}">${esc(x.ind)}</button>`).join('')}
        </div>
        <div class="chip-row" style="margin-bottom:10px">
          <button type="button" class="btn sm ${gov === 'none' ? 'active' : ''}" data-fg="none">مرفوع (بلا أداة)</button>
          <button type="button" class="btn sm ${gov === 'lan' ? 'active' : ''}" data-fg="lan">منصوب (لَنْ)</button>
          <button type="button" class="btn sm ${gov === 'lam' ? 'active' : ''}" data-fg="lam">مجزوم (لَمْ)</button>
        </div>
        <div class="conj-stage">
          <div class="conj-phrase">${esc(shown)}</div>
          <span class="chip ${gov === 'none' ? 'verb' : 'mark'}">${esc(f.label)}</span>
          <p class="conj-note">${esc(f.note)}</p>
          ${inferred?.firedRules?.length ? `<div class="chip-row" style="justify-content:center;margin-top:8px">
            ${inferred.firedRules.map(r => `<span class="chip muted">قاعدة: ${esc(r.label)}</span>`).join('')}
          </div>` : ''}
        </div>
      </div>`;
    container.querySelectorAll('[data-fv]').forEach(b => b.addEventListener('click', () => { fi = Number(b.dataset.fv); paint(); }));
    container.querySelectorAll('[data-fg]').forEach(b => b.addEventListener('click', () => { gov = b.dataset.fg; paint(); }));
  }
  paint();
}

/* 4. UNLOCKS `strand.listening` (118 lessons) — Honest Audio-First Player */
export function renderListeningLab(container, { title, sentences, characters = [], question, provenanceLabel }) {
  const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  let activeSent = -1, rate = 1, answered = null, seqOrder = sentences.map((_, i) => i).reverse();
  let seqFeedback = '';

  const pickArabicVoice = () => {
    if (!synth) return null;
    const voices = synth.getVoices().filter(v => v.localService);
    return voices.find(v => v.lang.toLowerCase().startsWith('ar-dz'))
      || voices.find(v => v.lang.toLowerCase().startsWith('ar'))
      || null;
  };
  const stopAudio = () => { try { synth?.cancel(); } catch {} activeSent = -1; };

  function speakAt(idx) {
    if (!synth || idx >= sentences.length) { stopAudio(); paint(); return; }
    activeSent = idx;
    paint();
    const u = new SpeechSynthesisUtterance(sentences[idx]);
    const v = pickArabicVoice();
    if (v) u.voice = v;
    u.lang = v?.lang || 'ar-DZ';
    u.rate = rate;
    u.onend = () => { if (activeSent === idx) speakAt(idx + 1); };
    u.onerror = () => { stopAudio(); paint(); };
    synth.speak(u);
  }

  function paint() {
    const arVoiceReady = Boolean(pickArabicVoice());
    container.innerHTML = `
      <div class="widget-box">
        <div class="chip-row" style="margin-bottom:8px">
          <span class="chip part">${esc(provenanceLabel || 'مثال تدريبي أصلي — ليس تسجيلاً رسمياً من الكتاب')}</span>
          <span class="chip ${arVoiceReady ? 'ready' : 'muted'}">${arVoiceReady ? icon('sound') + ' صوت المتصفّح متاح' : icon('books') + ' قراءة بصوت المعلّم أو وليّ الأمر'}</span>
        </div>
        <h3 style="margin-bottom:8px">${esc(title)}</h3>
        <div class="chip-row" style="margin-bottom:10px">
          <button type="button" class="btn primary sm" id="lsPlay" ${arVoiceReady ? '' : 'disabled'}>${icon('play')} تشغيل النص</button>
          <button type="button" class="btn sm" id="lsSlow" ${arVoiceReady ? '' : 'disabled'}>${icon('speed')} بطيء (0.65×)</button>
          <button type="button" class="btn sm" id="lsStop" ${arVoiceReady ? '' : 'disabled'}>${icon('stop')} إيقاف</button>
        </div>
        <div style="display:grid;gap:6px;margin-bottom:12px">
          ${sentences.map((s, i) => `
            <button type="button" class="btn sm" data-ls-sent="${i}"
              style="justify-content:flex-start;text-align:right;background:${activeSent === i ? 'var(--bg-part)' : '#fff'};border-color:${activeSent === i ? 'var(--c-part)' : 'var(--line)'}">
              <strong>${i + 1}.</strong> <span>${esc(s)}</span>
            </button>`).join('')}
        </div>
        ${characters.length ? `<div class="chip-row" style="margin-bottom:10px"><strong>الشخصيات:</strong> ${characters.map(c => `<span class="chip topic">${esc(c)}</span>`).join('')}</div>` : ''}
        ${question ? `<div class="quiz-card" style="margin-bottom:10px">
          <strong>سؤال الفهم: ${esc(question.q)}</strong>
          <div class="quiz-opts">
            ${question.opts.map(o => `<button type="button" class="btn sm ${answered === o ? (o === question.ans ? 'q-ok' : 'q-bad') : ''}" data-ls-q="${esc(o)}">${esc(o)}</button>`).join('')}
          </div>
          ${answered ? `<div class="fb-box ${answered === question.ans ? 'ok' : 'bad'}">${esc(answered === question.ans ? question.ok : question.bad)}</div>` : ''}
        </div>` : ''}
        <details class="info-box" open style="margin-bottom:0">
          <summary>نشاط ترتيب الأحداث (اضغط الأسهم)</summary>
          <div class="order-list">
            ${seqOrder.map((si, pos) => `<div class="order-item">
              <span class="chip topic">${pos + 1}</span>
              <span class="oi-txt">${esc(sentences[si])}</span>
              <button type="button" class="btn sm" data-lu="${pos}" ${pos === 0 ? 'disabled' : ''}>↑</button>
              <button type="button" class="btn sm" data-ld="${pos}" ${pos === seqOrder.length - 1 ? 'disabled' : ''}>↓</button>
            </div>`).join('')}
          </div>
          <button type="button" class="btn primary sm block" style="margin-top:8px" id="lsSeqCheck">تحقّق من الترتيب</button>
          ${seqFeedback}
        </details>
      </div>`;

    container.querySelector('#lsPlay')?.addEventListener('click', () => { stopAudio(); rate = 1; speakAt(0); });
    container.querySelector('#lsSlow')?.addEventListener('click', () => { stopAudio(); rate = 0.65; speakAt(0); });
    container.querySelector('#lsStop')?.addEventListener('click', () => { stopAudio(); paint(); });
    container.querySelectorAll('[data-ls-sent]').forEach(b => b.addEventListener('click', () => {
      if (pickArabicVoice()) { stopAudio(); speakAt(Number(b.dataset.lsSent)); }
      else { activeSent = Number(b.dataset.lsSent); paint(); }
    }));
    container.querySelectorAll('[data-ls-q]').forEach(b => b.addEventListener('click', () => { answered = b.dataset.lsQ; paint(); }));
    container.querySelectorAll('[data-lu]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.lu); [seqOrder[i - 1], seqOrder[i]] = [seqOrder[i], seqOrder[i - 1]]; seqFeedback = ''; paint();
    }));
    container.querySelectorAll('[data-ld]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.ld); [seqOrder[i + 1], seqOrder[i]] = [seqOrder[i], seqOrder[i + 1]]; seqFeedback = ''; paint();
    }));
    container.querySelector('#lsSeqCheck')?.addEventListener('click', () => {
      const ok = seqOrder.every((si, pos) => si === pos);
      seqFeedback = ok
        ? `<div class="fb-box ok">${icon('trophy')} أحسنت! رتّبتَ الأحداث كما سمعتَها!</div>`
        : `<div class="fb-box bad">${icon('bulb')} أعد الاستماع ثم راجع ترتيب الجملة الأولى والأخيرة.</div>`;
      paint();
    });
  }

  paint();
  synth?.addEventListener('voiceschanged', paint);
  return () => { synth?.removeEventListener('voiceschanged', paint); stopAudio(); };
}

/* 5. UNLOCKS `strand.spelling` (85 lessons) — Intact Tracing Canvas + Code-Point Ruler */
export function renderSpellingPhoneticsLab(container, { glyph = 'ب', pairWords = ['بَيْتٌ', 'مَدْرَسَةٌ'], inspectWord = 'فَبِالْكِتَابِ' }) {
  const cps = inspectCodePoints(inspectWord);
  container.innerHTML = `
    <div class="widget-box">
      <p class="muted" style="margin-bottom:8px"><strong>ارسم الحرف «${esc(glyph)}» بإصبعك أو بالفأرة:</strong></p>
      <div style="position:relative;max-width:340px;margin:0 auto 10px;border:2px dashed var(--line-strong);border-radius:16px;background:#fff;overflow:hidden">
        <canvas id="traceCanvas" width="340" height="170" style="display:block;width:100%;height:170px;touch-action:none;cursor:crosshair"></canvas>
      </div>
      <div class="chip-row" style="justify-content:center;margin-bottom:12px">
        <button type="button" class="btn sm" id="traceClear">مسح الرسم</button>
        ${pairWords.map(w => `<span class="chip topic" style="font-family:var(--font-script);font-size:1.15rem">${esc(w)}</span>`).join('')}
      </div>
      <div style="text-align:center;padding:10px;background:#fff;border-radius:14px;border:1px solid var(--line)">
        <small class="muted">الكلمة متّصلةً سليمة (لا تُقسّم أبداً داخل العرض):</small>
        <div style="font-family:var(--font-script);font-size:2rem;font-weight:700">${esc(inspectWord)}</div>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:8px">
          ${cps.map(c => `<div style="border:1px solid ${c.isMark ? '#e5b86f' : 'var(--line)'};background:${c.isMark ? 'var(--bg-part)' : 'var(--surface-soft)'};border-radius:8px;padding:4px 7px;min-width:44px">
            <div style="font-family:var(--font-script);font-size:1.2rem">${esc(c.isMark ? 'ـ' + c.char : c.char)}</div>
            <small style="font-size:0.65rem;color:var(--muted)">${c.index}</small>
          </div>`).join('')}
        </div>
      </div>
    </div>`;

  const canvas = container.querySelector('#traceCanvas');
  const ctx = canvas.getContext('2d');
  const drawGuide = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#e8efeb';
    ctx.font = 'bold 116px "Noto Naskh Arabic", Tahoma, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, canvas.width / 2, canvas.height / 2 + 6);
  };
  drawGuide();

  let drawing = false;
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('pointerdown', e => {
    drawing = true; canvas.setPointerCapture(e.pointerId);
    const p = pos(e); ctx.strokeStyle = '#12695e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke();
  });
  canvas.addEventListener('pointerup', () => { drawing = false; });
  canvas.addEventListener('pointercancel', () => { drawing = false; });
  container.querySelector('#traceClear').addEventListener('click', drawGuide);
}

/* 6. UNLOCKS `strand.writing` (59 lessons) — Guided Sentence Builder */
export function renderGuidedCompositionLab(container, { prompt, bank, target, expectedEndings = ['.', '!', '؟'] }) {
  let built = [];
  let fb = '';

  function paint() {
    const text = built.join(' ').replace(/ ([.!؟])/g, '$1');
    container.innerHTML = `
      <div class="widget-box">
        <p style="font-weight:700;margin-bottom:8px">${esc(prompt)}</p>
        <div class="conj-stage" style="min-height:76px">
          <div style="font-family:var(--font-script);font-size:1.55rem;font-weight:700">${esc(text || 'اضغط الكلمات بالأسفل لبناء جملتك…')}</div>
        </div>
        <div class="chip-row" style="margin-bottom:10px">
          ${bank.map((w, i) => `<button type="button" class="btn sm" data-bw="${i}">${esc(w)}</button>`).join('')}
        </div>
        <div class="chip-row">
          <button type="button" class="btn sm" id="bwUndo" ${built.length ? '' : 'disabled'}>${icon('undo')} حذف آخر كلمة</button>
          <button type="button" class="btn sm" id="bwClear" ${built.length ? '' : 'disabled'}>مسح الكل</button>
          <button type="button" class="btn primary sm" id="bwCheck">فحص الجملة</button>
        </div>
        ${fb}
      </div>`;
    container.querySelectorAll('[data-bw]').forEach(b => b.addEventListener('click', () => {
      built.push(bank[Number(b.dataset.bw)]); fb = ''; paint();
    }));
    container.querySelector('#bwUndo').addEventListener('click', () => { built.pop(); fb = ''; paint(); });
    container.querySelector('#bwClear').addEventListener('click', () => { built = []; fb = ''; paint(); });
    container.querySelector('#bwCheck').addEventListener('click', () => {
      const endsOk = expectedEndings.some(e => text.trim().endsWith(e));
      if (built.length < 3) fb = `<div class="fb-box bad">${icon('bulb')} أضف كلمات أخرى لتكوين جملة مفيدة تامة.</div>`;
      else if (target && built.join(' ') !== target.join(' ')) fb = '<div class="fb-box bad">قارن ترتيب الكلمات وعلامة الوقف بالمثال.</div>';
      else if (!endsOk) fb = `<div class="fb-box hint">${icon('check')} بداية جميلة! لا تنسَ علامة الترقيم في آخر الجملة ( . أو ؟ أو ! ).</div>`;
      else fb = `<div class="fb-box ok">${icon('star')} ممتاز! بنيتَ جملة مترابطة ومُرقّمة! اقرأها بصوت واضح وتأكّد من التاء والهمزة.</div>`;
      paint();
    });
  }
  paint();
}

/* 7. FIXES `root` — Interactive Root & Pattern Slot Explorer */
export function renderRootWidgetV2(container) {
  const families = {
    'ك ت ب': [['كَتَبَ', 'فَعَلَ', 'فعل ماضٍ'], ['كَاتِبٌ', 'فَاعِلٌ', 'اسم الفاعل'], ['مَكْتُوبٌ', 'مَفْعُولٌ', 'اسم المفعول'], ['مَكْتَبٌ', 'مَفْعَلٌ', 'مكان الكتابة']],
    'ع ل م': [['عَلِمَ', 'فَعِلَ', 'فعل ماضٍ'], ['عَالِمٌ', 'فَاعِلٌ', 'اسم الفاعل'], ['مَعْلُومٌ', 'مَفْعُولٌ', 'اسم المفعول'], ['مَعْلَمٌ', 'مَفْعَلٌ', 'مكان أو أثر']],
    'ل ع ب': [['لَعِبَ', 'فَعِلَ', 'فعل ماضٍ'], ['لَاعِبٌ', 'فَاعِلٌ', 'اسم الفاعل'], ['مَلْعُوبٌ', 'مَفْعُولٌ', 'اسم المفعول'], ['مَلْعَبٌ', 'مَفْعَلٌ', 'مكان اللعب']]
  };
  let rk = 'ك ت ب', pi = 0;

  function paint() {
    const letters = rk.split(' ');
    const list = families[rk];
    container.innerHTML = `<div class="widget-box">
      <div class="chip-row" style="justify-content:center;margin-bottom:8px">
        ${Object.keys(families).map(k => `<button type="button" class="btn sm ${k === rk ? 'active' : ''}" data-rk="${k}">جذر: ${k}</button>`).join('')}
      </div>
      <div class="root-strip">${letters.map(l => `<span class="root-tile">${l}</span>`).join('')}</div>
      <div class="grid-2">
        ${list.map(([w, p, m], i) => `<button type="button" class="compare-card" data-pi="${i}" style="border-color:${i === pi ? 'var(--c-part)' : 'var(--line)'};background:${i === pi ? 'var(--bg-part)' : '#fff'}">
          <div class="cc-big">${w}</div><span class="chip part">${p}</span><div class="muted">${m}</div>
        </button>`).join('')}
      </div>
    </div>`;
    container.querySelectorAll('[data-rk]').forEach(b => b.addEventListener('click', () => { rk = b.dataset.rk; pi = 0; paint(); }));
    container.querySelectorAll('[data-pi]').forEach(b => b.addEventListener('click', () => { pi = Number(b.dataset.pi); paint(); }));
  }
  paint();
}

/* 8. FIXES `match` — Tracks Solved Items on Both Columns + Completion State */
export function renderMatchWidgetV2(container, pairs = [
  ['سَعِيدٌ', 'فَرِحٌ', 'ترادف'],
  ['بَيْتٌ', 'مَنْزِلٌ', 'ترادف'],
  ['كَبِيرٌ', 'صَغِيرٌ', 'تضاد'],
  ['سَرِيعٌ', 'بَطِيءٌ', 'تضاد']
]) {
  const left = pairs.map(p => p[0]);
  const right = pairs.map(p => p[1]).reverse();
  let selL = null, solvedL = new Set(), solvedR = new Set();
  let msg = 'اختر كلمة من اليمين ثم ما يطابقها من اليسار:';

  function paint() {
    const done = solvedL.size === pairs.length;
    container.innerHTML = `<div class="widget-box">
      <div class="fb-box ${done ? 'ok' : 'hint'}" style="margin:0 0 10px">${withIcons(esc(done ? '[trophy] ممتاز! طابقتَ جميع الأزواج بنجاح!' : msg))}</div>
      <div class="match-grid">
        <div style="display:grid;gap:6px">
          ${left.map(w => `<button type="button" class="btn sm ${solvedL.has(w) ? 'active' : selL === w ? 'warm' : ''}" data-ml="${esc(w)}" ${solvedL.has(w) ? 'disabled' : ''}>${esc(w)}</button>`).join('')}
        </div>
        <div style="display:grid;gap:6px">
          ${right.map(w => `<button type="button" class="btn sm ${solvedR.has(w) ? 'active' : ''}" data-mr="${esc(w)}" ${solvedR.has(w) ? 'disabled' : ''}>${esc(w)}</button>`).join('')}
        </div>
      </div>
      ${done ? '<button type="button" class="btn sm block" style="margin-top:10px" id="mReset">إعادة التمرين</button>' : ''}
    </div>`;
    container.querySelectorAll('[data-ml]').forEach(b => b.addEventListener('click', () => { selL = b.dataset.ml; paint(); }));
    container.querySelectorAll('[data-mr]').forEach(b => b.addEventListener('click', () => {
      if (!selL) { msg = 'ابدأ باختيار كلمة من العمود الأيمن.'; paint(); return; }
      const hit = pairs.find(p => p[0] === selL && p[1] === b.dataset.mr);
      if (hit) { solvedL.add(hit[0]); solvedR.add(hit[1]); msg = `[check] أحسنت! (${hit[0]} / ${hit[1]}: ${hit[2]})`; selL = null; }
      else { msg = '[bulb] ليست مطابقة. فكّر في العلاقة بين البطاقتين..'; }
      paint();
    }));
    container.querySelector('#mReset')?.addEventListener('click', () => {
      solvedL.clear(); solvedR.clear(); selL = null; msg = 'اختر كلمة من اليمين ثم ما يطابقها من اليسار:'; paint();
    });
  }
  paint();
}
