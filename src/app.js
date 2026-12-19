import {mountIndex, mountIrab} from './grade4/lab.js';
import { buildSearchIndex, searchCurriculum } from './engine/search-engine.js';
import { mountAnimatedLessonStage, resolveLessonAnimation } from './engine/lesson-animator.js';
import { mountPractice } from './engine/practice.js';
let searchIndex;
const activityLabels = {
  'concept-animated': 'مثال تفاعلي',
  'letter-pair-custom': 'مختبر الحروف',
  'strand-guided': 'تدريب موجّه'
};
import { loadCurriculum } from './catalog.mjs';
import { loadState, recordLessonResult, saveState, touchRecent } from './store.js';
import { INTERACTIVE_LESSONS, findInteractiveLessonForCanonicalId } from './lessons.js';
import { esc, mountLessonPlayer, renderLetterPosWidget, renderSkeletonWidget, renderSunMoonWidget, renderTransformWidget, renderVowelsWidget } from './player.js';

const mainEl = document.getElementById('appMain');
const backBtn = document.getElementById('backBtn');
const headerTitle = document.getElementById('headerTitle');
const headerSub = document.getElementById('headerSub');
const starPillSpan = document.querySelector('#starPill span');
const netBadge = document.getElementById('netBadge');

const GRADE_COLORS = { g1: '#127d5a', g2: '#0a7d84', g3: '#1565c0', g4: '#6b41b3', g5: '#a65f06' };
const SOURCE_STATUS_LABEL = {
  indexed: 'مفهرس من المخطط',
  synthesis: 'مركّب تحريرياً',
  suggested: 'نشاط مقترح',
  review: 'قيد تدقيق الطبعة',
  verified: 'متحقق منه محلياً'
};

let data = null;
let state = null;
let cleanupActive = null;
let deferredInstall = null;
let swRegistration = null;

function applyMotionAndSpeed() {
  document.body.classList.toggle('reduce-motion', Boolean(state.settings.reduceMotion));
  document.documentElement.style.setProperty('--speed', String(state.settings.speed || '1'));
  starPillSpan.textContent = String(state.stars || 0);
}

async function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  applyMotionAndSpeed();
  await saveState(state);
}

function setHeader({ title = 'مُرسَل', sub = 'الابتدائي الجزائري', backHash = null }) {
  headerTitle.textContent = title;
  headerSub.textContent = sub;
  if (backHash) {
    backBtn.hidden = false;
    backBtn.onclick = () => { location.hash = backHash; };
  } else {
    backBtn.hidden = true;
    backBtn.onclick = null;
  }
}

function setActiveTab(tab) {
  document.querySelectorAll('#bottomNav .bnav-item').forEach(a => {
    a.classList.toggle('active', a.dataset.tab === tab);
  });
}

function gradeStats(gradeId) {
  const units = data.unitsByGrade.get(gradeId) || [];
  let total = 0, ready = 0, mastered = 0;
  for (const l of data.lessons) {
    if (data.R[l.unitRef].gradeRef !== gradeId) continue;
    total++;
    if (findInteractiveLessonForCanonicalId(l.id)) ready++;
    if (state.lessons[l.id]?.status === 'mastered') mastered++;
  }
  return { units: units.length, total, ready, mastered };
}

function renderHome() {
  setActiveTab('home');
  setHeader({ title: 'مُرسَل', sub: 'الابتدائي الجزائري' });
  const masteredCount = Object.values(state.lessons).filter(x => x.status === 'mastered').length;
  const lastId = state.position.lessonId;
  const lastLesson = lastId && data.R[lastId] ? { id: lastId, ...data.R[lastId] } : null;
  const featured = [
    { id: 'g4.u02.morphology.5d92a62031c0', tag: 'س4 · صرف وتحويل' },
    { id: 'g4.u02.syntax.9106650f2c9f', tag: 'س4 · مختبر الإعراب' },
    { id: 'g5.u03.syntax.3ad991c5c2a3', tag: 'س5 · المبني للمجهول' },
    { id: 'g1.u07.spelling.d16f43edbca6', tag: 'س1 · الشمسية والقمرية' }
  ].filter(f => data.R[f.id]);

  mainEl.innerHTML = `
    <section class="hero-card">
      <span class="chip ready">السنوات 1–5 · يعمل دون اتصال</span>
      <h1>تعلّم العربية بالتجربة والحركة، خطوةً بخطوة</h1>
      <p>مسار تعليمي منظّم يتبع منهاج التعليم الابتدائي الجزائري: اختر سنتك ومقطعك، شاهد التحوّلات المتحرّكة، طبّق بيدك، واحفظ تقدّمك على جهازك.</p>
      <div class="chip-row">
        <a class="btn primary" href="#curriculum">استكشف المنهاج (${data.lessons.length})</a>
        <a class="btn" href="#labs/irab">مختبر الإعراب</a>
      </div>
    </section>

    ${lastLesson ? `
      <a class="continue-card" href="#lesson/${esc(lastLesson.id)}">
        <span class="cc-ico" aria-hidden="true">▶</span>
        <span class="cc-meta">
          <small>أكمل من حيث توقفت</small>
          <strong>${esc(lastLesson.label)}</strong>
        </span>
        <span aria-hidden="true">←</span>
      </a>` : ''}

    <div class="section-title"><h2>دروس تفاعلية مقترحة</h2><a href="#curriculum" class="muted">كل الدروس ←</a></div>
    <div class="grid-2">
      ${featured.map(f => {
        const l = data.R[f.id];
        return `<a class="lesson-row is-ready" href="#lesson/${esc(f.id)}">
          <div class="chip-row"><span class="chip ready">تفاعلي</span><span class="chip muted">${esc(f.tag)}</span></div>
          <h3>${esc(l.label)}</h3>
        </a>`;
      }).join('')}
    </div>

    <div class="section-title"><h2>تقدّمك حتى الآن</h2><a href="#progress" class="muted">التفاصيل ←</a></div>
    <div class="grid-3">
      <div class="card" style="margin:0"><strong style="font-size:1.4rem;color:var(--brand)">${masteredCount}</strong><div class="muted">دروس متقنة</div></div>
      <div class="card" style="margin:0"><strong style="font-size:1.4rem;color:var(--c-part)">${Object.keys(INTERACTIVE_LESSONS).length}</strong><div class="muted">وحدات تفاعلية جاهزة</div></div>
      <div class="card" style="margin:0"><strong style="font-size:1.4rem;color:var(--c-verb)">${data.lessons.length}</strong><div class="muted">درساً مفهرساً (1–5)</div></div>
    </div>`;
}

function renderCurriculum(parts) {
  setActiveTab('curriculum');
  const [, gId, uId, stId] = parts;

  const renderSearchResults = q => {
    searchIndex ??= buildSearchIndex(data, findInteractiveLessonForCanonicalId);
    const { results, ambiguityNotices, total } = searchCurriculum(searchIndex, q);
    return ambiguityNotices.map(a => `<div class="card warn">«${esc(a.label)}» لها أكثر من قراءة. ${esc(a.evidence)}
      ${a.label === 'كتب' ? '<a href="#labs/ambiguity">جرّب القراءات</a>' : ''}</div>`).join('') +
      `<p class="muted">عدد النتائج: ${total}</p><div class="grade-list">${results.map(({doc, fuzzy}) =>
        (fuzzy ? '<small>نتيجة تقريبية</small>' : '') + lessonCardHTML(doc.lesson)).join('') || 'لا توجد دروس مطابقة.'}</div>`;
  };

  if (!gId) {
    setHeader({ title: 'المنهاج الكامل', sub: `${data.grades.length} سنوات · ${data.units.length} مقطعاً` });
    mainEl.innerHTML = `
      <div class="search-bar">
        <input id="globalSearch" type="search" placeholder="ابحث في كل الدروس (${data.lessons.length})…" aria-label="بحث في المنهاج">
      </div>
      <div id="currBody">
        <p class="muted" style="margin-bottom:10px">اختر سنتك الدراسية لاتباع التسلسل التربوي (السنة ← المقطع ← المجال ← الدرس):</p>
        <div class="grade-list">
          ${data.grades.map(g => {
            const s = gradeStats(g.id);
            const pct = s.total ? Math.round((s.mastered / s.total) * 100) : 0;
            return `<a class="nav-card" href="#curriculum/${esc(g.id)}" style="--nc-color:${GRADE_COLORS[g.id] || '#12695e'}">
              <span class="nc-badge">${g.number}</span>
              <span class="nc-body">
                <strong>${esc(g.label)}</strong>
                <small>${s.units} مقاطع · ${s.total} درساً (${s.ready} بشرح كامل)</small>
                <div class="prog-bar"><span style="width:${pct}%"></span></div>
              </span>
              <span aria-hidden="true">←</span>
            </a>`;
          }).join('')}
        </div>
      </div>`;
    const body = mainEl.querySelector('#currBody');
    const orig = body.innerHTML;
    mainEl.querySelector('#globalSearch').addEventListener('input', e => {
      body.innerHTML = e.target.value.trim() ? renderSearchResults(e.target.value) : orig;
    });
    return;
  }

  const grade = data.R[gId];
  if (!grade || grade.kind !== 'grade') { location.hash = '#curriculum'; return; }

  if (!uId) {
    setHeader({ title: grade.label, sub: grade.focus, backHash: '#curriculum' });
    const units = data.unitsByGrade.get(gId) || [];
    mainEl.innerHTML = `
      <div class="breadcrumb"><a href="#curriculum">المنهاج</a> / <span>${esc(grade.label)}</span></div>
      <p class="muted" style="margin-bottom:10px">${esc(grade.focus)}</p>
      ${gId==='g4'?'<a class="btn primary block g4-heading" href="#labs/irab">كلّ دروس الرابعة في مختبر الإعراب ←</a>':''}
      ${gId==='g5'?'<a class="btn primary block g4-heading" href="#labs/irab/g5">كلّ دروس الخامسة في مختبر الإعراب ←</a>':''}
      <div class="grade-list">
        ${units.map(u => {
          const uLessons = data.lessons.filter(l => l.unitRef === u.id);
          const ready = uLessons.filter(l => findInteractiveLessonForCanonicalId(l.id)).length;
          const sups = data.supplementsByUnit.get(u.id) || [];
          return `<a class="nav-card" href="#curriculum/${esc(gId)}/${esc(u.id)}" style="--nc-color:${GRADE_COLORS[gId] || '#12695e'}">
            <span class="nc-badge">${u.order}</span>
            <span class="nc-body">
              <strong>${esc(u.label)}</strong>
              <small>${uLessons.length} مدخلاً · ${ready} بشرح كامل${sups.length ? ` · +${sups.length} ملحق دليل` : ''}</small>
            </span>
            <span aria-hidden="true">←</span>
          </a>`;
        }).join('')}
      </div>`;
    return;
  }

  const unit = data.R[uId];
  if (!unit || unit.kind !== 'unit') { location.hash = `#curriculum/${gId}`; return; }

  const unitLessons = data.lessons.filter(l => l.unitRef === uId);
  if (!stId) {
    setHeader({ title: unit.label, sub: grade.label, backHash: `#curriculum/${gId}` });
    const sups = data.supplementsByUnit.get(uId) || [];
    const presentStrands = data.strands.filter(st => unitLessons.some(l => l.strandRef === st.id));
    mainEl.innerHTML = `
      <div class="breadcrumb"><a href="#curriculum">المنهاج</a> / <a href="#curriculum/${esc(gId)}">${esc(grade.label)}</a> / <span>${esc(unit.label)}</span></div>
      ${unit.gaps?.length ? `<div class="card warn" style="font-size:0.84rem"><strong>ملاحظة:</strong> هذا المقطع تمهيدي؛ لا تتوفّر عناصر مفهرسة في: ${esc(unit.gaps.join('، '))}.</div>` : ''}
      <div class="grade-list">
        ${presentStrands.map(st => {
          const sl = unitLessons.filter(l => l.strandRef === st.id);
          const ready = sl.filter(l => findInteractiveLessonForCanonicalId(l.id)).length;
          return `<a class="nav-card" href="#curriculum/${esc(gId)}/${esc(uId)}/${esc(st.id)}" style="--nc-color:${GRADE_COLORS[gId] || '#12695e'}">
            <span class="nc-badge" style="font-size:0.9rem">${sl.length}</span>
            <span class="nc-body">
              <strong>${esc(st.label)}</strong>
              <small>${ready===sl.length ? 'جميع الدروس تفاعلية' : ready ? `${ready} بشرح كامل والباقي تدريبات` : 'أمثلة وتدريبات تفاعلية'}</small>
            </span>
            <span aria-hidden="true">←</span>
          </a>`;
        }).join('')}
      </div>
      ${sups.length ? `<details class="info-box" style="margin-top:12px"><summary>ملاحق أدلّة أخرى لهذا المقطع (${sups.length})</summary>
        <ul style="margin:0;padding-inline-start:20px">${sups.map(s => `<li><strong>${esc(s.label)}</strong> <small class="muted">(${esc(s.resolution)})</small></li>`).join('')}</ul>
      </details>` : ''}`;
    return;
  }

  const strand = data.R[stId];
  const filtered = unitLessons.filter(l => l.strandRef === stId);
  setHeader({ title: strand?.label || stId, sub: `${grade.label} · ${unit.label}`, backHash: `#curriculum/${gId}/${uId}` });
  mainEl.innerHTML = `
    <div class="breadcrumb"><a href="#curriculum">المنهاج</a> / <a href="#curriculum/${esc(gId)}">${esc(grade.label)}</a> / <a href="#curriculum/${esc(gId)}/${esc(uId)}">${esc(unit.label)}</a> / <span>${esc(strand?.label || '')}</span></div>
    <div class="grade-list">${filtered.map(l => lessonCardHTML(l)).join('') || '<div class="card">لا توجد دروس في هذا المجال.</div>'}</div>`;
}

function lessonCardHTML(l) {
  const mod = findInteractiveLessonForCanonicalId(l.id);
  const prog = state.lessons[l.id];
  const unit = data.R[l.unitRef];
  const grade = data.R[unit.gradeRef];
  const strand = data.R[l.strandRef];
  return `<a class="lesson-row ${mod ? 'is-ready' : ''}" href="#lesson/${esc(l.id)}">
    <div class="lesson-row-head">
      <h3>${esc(l.label)}</h3>
      ${prog?.status === 'mastered' ? '<span class="chip subj">✓ متقن</span>' : ''}
    </div>
    <div class="chip-row">
      <span class="chip ${mod ? 'ready' : 'muted'}">${mod ? '✨ شرح تفاعلي' : activityLabels[resolveLessonAnimation(l, data.R).source]}</span>
      <span class="chip muted">${esc(grade.label)} · ${esc(unit.label)} · ${esc(strand.label)}</span>
    </div>
  </a>`;
}

function renderLesson(lessonId) {
  setActiveTab('curriculum');
  const rec = data.R[lessonId];
  if (!rec || rec.kind !== 'lesson') { location.hash = '#curriculum'; return; }
  const unit = data.R[rec.unitRef];
  const grade = data.R[unit.gradeRef];
  const strand = data.R[rec.strandRef];
  touchRecent(state, lessonId);
  state.position.gradeId = unit.gradeRef;
  state.position.unitId = rec.unitRef;
  state.position.strandId = rec.strandRef;
  saveState(state);

  setHeader({
    title: rec.label,
    sub: `${grade.label} · ${unit.label}`,
    backHash: `#curriculum/${unit.gradeRef}/${rec.unitRef}/${rec.strandRef}`
  });

  const siblings = data.lessons.filter(l => l.unitRef === rec.unitRef && l.strandRef === rec.strandRef);
  const pos = siblings.findIndex(l => l.id === lessonId);
  const nextSibling = pos >= 0 && pos < siblings.length - 1 ? siblings[pos + 1] : null;
  const nextLink = nextSibling ? { href: `#lesson/${nextSibling.id}`, label: nextSibling.label } : null;

  const variants = data.variantsByLesson.get(lessonId) || [];
  const prereqs = rec.tagRefs.flatMap(t => data.prereqsByTag.get(t) || []);
  const mod = findInteractiveLessonForCanonicalId(lessonId);

  const playerSlot = document.createElement('div');
  const metaSlot = document.createElement('div');
  mainEl.innerHTML = `<div class="breadcrumb"><a href="#curriculum/${esc(unit.gradeRef)}">${esc(grade.label)}</a> / <a href="#curriculum/${esc(unit.gradeRef)}/${esc(rec.unitRef)}">${esc(unit.label)}</a> / <span>${esc(strand.label)}</span></div>`;
  if (mod?.lessonData) {
    mainEl.insertAdjacentHTML('beforeend', `<a class="btn block g4-heading" href="#labs/irab/${esc(lessonId)}">مختبر الإعراب · حلّل كلمات الدرس ←</a>`);
    playerSlot.className = 'g4-player';
  }
  mainEl.appendChild(playerSlot);
  mainEl.appendChild(metaSlot);

  if (mod) {
    cleanupActive = mountLessonPlayer(playerSlot, {
      module: mod, records: data.R,
      canonicalLesson: { id: lessonId, ...rec },
      savedProgress: state.lessons[lessonId],
      settings: state.settings,
      nextLink,
      onUpdateSettings: updateSettings,
      onSaveResult: async (cid, res) => {
        const out = recordLessonResult(state, cid, res);
        starPillSpan.textContent = String(state.stars);
        await saveState(state);
        return out;
      }
    });
  } else {
    const lesson = { id: lessonId, ...rec };
    const animation = resolveLessonAnimation(lesson, data.R);
    playerSlot.innerHTML = `<div></div><section class="card"></section>
      ${nextLink ? `<a href="${esc(nextLink.href)}" class="btn primary block">الدرس التالي: ${esc(nextLink.label)} ←</a>` : ''}`;
    const dispose = mountAnimatedLessonStage(playerSlot.firstElementChild, {
      canonicalLesson: lesson, R: data.R, customAnimation: animation,
      speed: state.settings.speed, reduceMotion: state.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches,
      onSpeedChange: speed => updateSettings({ speed })
    });
    const stop = mountPractice(playerSlot.querySelector('section'), lesson, data.R, animation);
    cleanupActive = () => { dispose(); stop?.(); };
  }

  metaSlot.innerHTML = `
    <details class="info-box">
      <summary>معلومات المنهاج والمصادر والمتعلّقات</summary>
      <div class="chip-row" style="margin-bottom:8px">
        <span class="chip muted">المعرّف: ${esc(lessonId)}</span>
        <span class="chip muted">الحالة في البيانات: ${esc(SOURCE_STATUS_LABEL[rec.status] || rec.status)}</span>
        <span class="chip muted">المستوى: ${esc(rec.delivery.mode)}</span>
      </div>
      ${prereqs.length ? `<p class="muted" style="margin-bottom:6px"><strong>مفاهيم سابقة مقترحة:</strong> ${prereqs.map(p => esc(p.label)).join(' · ')}</p>` : ''}
      ${variants.length ? `<p class="muted" style="margin-bottom:6px"><strong>عناوين بديلة في طبعات أخرى:</strong> ${variants.map(v => esc(v.label)).join(' / ')}</p>` : ''}
      <p class="muted" style="margin-bottom:6px"><strong>العمليات التعليمية المقترحة:</strong> ${rec.operationRefs.map(id => esc(data.R[id]?.label || id)).join(' · ')}</p>
      <p class="muted"><strong>المراجع:</strong> ${rec.sourceRefs.map(id => {
        const s = data.R[id];
        return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>` : esc(id);
      }).join(' · ')}</p>
    </details>`;
}

function renderLabs(sub = 'menu', id) {
  setActiveTab('labs');
  if (sub === 'irab') {
    const fifth = id==='g5' || id?.startsWith('g5.');
    const year = fifth ? 'الخامسة' : 'الرابعة';
    const indexHash = fifth ? '#labs/irab/g5' : '#labs/irab';
    const lesson = (id?.startsWith('g4.') || id?.startsWith('g5.')) && data.R[id]?.kind === 'lesson' ? data.R[id] : null;
    if (lesson) {
      setHeader({title: lesson.label, sub: 'مختبر الإعراب · '+year, backHash:indexHash});
      mainEl.innerHTML = `<div class="chip-row g4-heading"><a class="btn sm" href="${indexHash}">كلّ دروس ${year}</a>
        <a class="btn sm primary" href="#lesson/${esc(id)}">الشرح والتدريب ←</a></div>
        <h1>${esc(lesson.label)}</h1><p class="muted">${esc(data.R[lesson.unitRef].label)} · ${esc(data.R[lesson.strandRef].label)} · مثال تدريبي</p>
        <div id="labMount"></div>`;
      cleanupActive=mountIrab(mainEl.querySelector('#labMount'),id,state.settings);
    } else {
      setHeader({ title: 'مختبر الإعراب', sub: 'دروس السنة '+year, backHash: '#labs' });
      mainEl.innerHTML = '<div id="gradeLab"></div><details class="info-box"><summary>تمارين إضافية · التلميذ والتلميذان وواجبات</summary><div id="labMount"></div></details>';
      mountIndex(mainEl.querySelector('#gradeLab'),data,state.lessons,fifth?'g5':'g4');
      renderSkeletonWidget(mainEl.querySelector('#labMount'), 'tilmidh');
    }
    return;
  }
  if (sub === 'playground') {
    setHeader({ title: 'مختبر الجمل', sub: 'كان وإنّ والمثنى والجمع', backHash: '#labs' });
    mainEl.innerHTML = `<div id="labMount"></div>`;
    renderTransformWidget(mainEl.querySelector('#labMount'));
    return;
  }
  if (sub === 'ambiguity') {
    setHeader({ title: 'الغموض وتعدّد القراءات', sub: 'مثال حقيقي: كلمة «كتب»', backHash: '#labs' });
    const ctxs = {
      none: ['كتب', 'بلا سياق وبلا حركات تبقى القراءات الثلاث كلّها ممكنة؛ لا نخمّن أبداً.'],
      r0: ['كَتَبَ التِّلْمِيذُ الدَّرْسَ', 'وجود الفاعل والمفعول به حسم القراءة: كَتَبَ (مبني للمعلوم).'],
      r1: ['كُتِبَ الدَّرْسُ بِخَطٍّ جَمِيلٍ', 'الفاعل محذوف وبعده نائب فاعل مرفوع: كُتِبَ (مبني للمجهول).'],
      r2: ['هٰذِهِ كُتُبٌ مُفِيدَةٌ', 'اسم الإشارة للمؤنث غير العاقل يثبت أنها جمع تكسير: كُتُبٌ.']
    };
    let cur = 'none';
    const paint = () => {
      mainEl.innerHTML = `
        <div class="card">
          <div class="chip-row" style="margin-bottom:10px">
            ${[['none', 'بلا سياق'], ['r0', 'معلوم'], ['r1', 'مجهول'], ['r2', 'اسم جمع']].map(([k, l]) =>
              `<button type="button" class="btn sm ${cur === k ? 'active' : ''}" data-ctx="${k}">${l}</button>`).join('')}
          </div>
          <div class="conj-stage"><div class="conj-phrase">${esc(ctxs[cur][0])}</div><p class="conj-note">${esc(ctxs[cur][1])}</p></div>
          <div class="grid-3">
            ${[['r0', 'كَتَبَ', 'فعل ماضٍ للمعلوم'], ['r1', 'كُتِبَ', 'فعل ماضٍ للمجهول'], ['r2', 'كُتُبٌ', 'جمع تكسير (مفرده كتاب)']].map(([k, w, d]) => `
              <div class="compare-card" style="opacity:${cur === 'none' || cur === k ? 1 : 0.35};border-color:${cur === k ? 'var(--brand)' : 'var(--line)'}">
                <div class="cc-big">${w}</div><span class="muted">${d}</span>
              </div>`).join('')}
          </div>
        </div>`;
      mainEl.querySelectorAll('[data-ctx]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.ctx; paint(); }));
    };
    paint();
    return;
  }
  if (sub === 'early') {
    setHeader({ title: 'الحروف والصغار', sub: 'المدود · مواضع الحرف · الشمسية والقمرية', backHash: '#labs' });
    mainEl.innerHTML = `<div id="lV"></div><div style="height:10px"></div><div id="lP"></div><div style="height:10px"></div><div id="lS"></div>`;
    renderVowelsWidget(mainEl.querySelector('#lV'));
    renderLetterPosWidget(mainEl.querySelector('#lP'));
    renderSunMoonWidget(mainEl.querySelector('#lS'));
    return;
  }

  setHeader({ title: 'المختبر التفاعلي', sub: 'تعلّم بالتجربة المباشرة' });
  mainEl.innerHTML = `
    <div class="grid-2">
      <a class="nav-card" href="#labs/irab"><span class="nc-badge" style="background:#1565c0">🔍</span><span class="nc-body"><strong>مختبر الإعراب · السنة الرابعة</strong><small>اختر الدرس ثم حلّل كلّ كلمة خطوة بخطوة</small></span></a>
      <a class="nav-card" href="#labs/irab/g5"><span class="nc-badge" style="background:#a65f06">🔍</span><span class="nc-body"><strong>مختبر الإعراب · السنة الخامسة</strong><small>اختر الدرس ثم حلّل كلّ كلمة خطوة بخطوة</small></span></a>
      <a class="nav-card" href="#labs/playground"><span class="nc-badge" style="background:#6b41b3">🧪</span><span class="nc-body"><strong>مختبر الجمل والنسخ</strong><small>كان وإنّ · مفرد ومثنى وجمع · تراجع وإعادة</small></span></a>
      <a class="nav-card" href="#labs/ambiguity"><span class="nc-badge" style="background:#a65f06">🌳</span><span class="nc-body"><strong>مختبر الغموض («كتب»)</strong><small>كيف يحسم السياق القراءة دون تخمين</small></span></a>
      <a class="nav-card" href="#labs/early"><span class="nc-badge" style="background:#127d5a">🔤</span><span class="nc-body"><strong>الحروف والصغار (س1–س2)</strong><small>المدود · مواضع الحرف · الشمسية والقمرية</small></span></a>
    </div>`;
}

function renderProgress() {
  setActiveTab('progress');
  setHeader({ title: 'تقدّمي والإعدادات', sub: 'محفوظ محلياً على جهازك فقط' });
  const mastered = Object.entries(state.lessons).filter(([, v]) => v.status === 'mastered');
  const reviewList = Object.entries(state.lessons).filter(([, v]) => v.reviewNeeded);
  const readyIds = new Set();
  Object.values(INTERACTIVE_LESSONS).forEach(m => m.canonicalIds.forEach(id => readyIds.add(id)));

  mainEl.innerHTML = `
    <div class="grid-3">
      <div class="card"><strong style="font-size:1.5rem;color:#a65f06">${state.stars}</strong><div class="muted">⭐ نجوم مكتسبة</div></div>
      <div class="card"><strong style="font-size:1.5rem;color:var(--brand)">${mastered.length}</strong><div class="muted">✓ دروس متقنة</div></div>
      <div class="card"><strong style="font-size:1.5rem;color:var(--c-obj)">${reviewList.length}</strong><div class="muted">↺ للمراجعة</div></div>
    </div>

    ${reviewList.length ? `<div class="card warn"><h2 style="font-size:1rem;margin-bottom:6px">دروس يُنصح بمراجعتها</h2>
      <div class="grade-list">${reviewList.map(([id, v]) => data.R[id]
        ? `<a class="lesson-row" href="#lesson/${esc(id)}"><h3>${esc(data.R[id].label)}</h3><small class="muted">أفضل نتيجة: ${v.bestScore || 0}%</small></a>`
        : '').join('')}</div></div>` : ''}

    <div class="card">
      <h2 style="font-size:1rem;margin-bottom:8px">إعدادات العرض وإمكانية الوصول</h2>
      <div class="chip-row" style="margin-bottom:10px">
        <button type="button" class="btn sm ${state.settings.reduceMotion ? 'active' : ''}" id="toggleMotionBtn">
          ${state.settings.reduceMotion ? 'تقليل الحركة: مفعّل' : 'تقليل الحركة: مطفأ'}
        </button>
        ${[['1.75', 'بطيء'], ['1', 'عادي'], ['0.55', 'سريع']].map(([v, l]) =>
          `<button type="button" class="btn sm ${String(state.settings.speed) === v ? 'active' : ''}" data-pspd="${v}">السرعة: ${l}</button>`).join('')}
      </div>
      <button type="button" class="btn sm" id="resetProgBtn">تصفير التقدّم المحفوظ</button>
    </div>

    <details class="info-box">
      <summary>حالة المنهاج وتدقيق البيانات (2022–2026)</summary>
      <p class="muted" style="margin-bottom:6px">
        <strong>البيانات الأساسية:</strong> خريطة سبتمبر 2022 (1,034 سجلاً · 746 درساً · 40 مقطعاً · 13 فرقاً وملحقاً).
        منها <strong>${readyIds.size}</strong> درساً مرتبطاً بـ <strong>${Object.keys(INTERACTIVE_LESSONS).length}</strong> وحدة تفاعلية (بانتظار مراجعة تربوية)، و<strong>${data.lessons.length - readyIds.size}</strong> درساً مع أمثلة أو تدريبات موجّهة.
      </p>
      <p class="muted" style="margin-bottom:6px">
        <strong>ملاحظة 2026–2027:</strong> وفق الترتيبات البيداغوجية المعلنة في يوليو 2026 والمذكرة الوزارية رقم <strong>501</strong> (أكتوبر 2026)، تُنظّم مقاطع العربية في الابتدائي إلى <strong>6 أسابيع للتعلّم + أسبوع كامل للإدماج والتقويم والمعالجة</strong>. هذه الملاحظة معروضة للتوعية دون تعديل معرفات بيانات 2022 أو اختلاق عناوين رسمية غير موثّقة.
      </p>
      <p class="muted"><strong>التخزين دون اتصال:</strong> يعمل التطبيق عبر IndexedDB و Service Worker محلياً دون جمع أي بيانات شخصية من التلميذ.</p>
    </details>`;

  mainEl.querySelector('#toggleMotionBtn').addEventListener('click', () => {
    updateSettings({ reduceMotion: !state.settings.reduceMotion }).then(renderProgress);
  });
  mainEl.querySelectorAll('[data-pspd]').forEach(b => b.addEventListener('click', () => {
    updateSettings({ speed: b.dataset.pspd }).then(renderProgress);
  }));
  mainEl.querySelector('#resetProgBtn').addEventListener('click', async () => {
    if (!confirm('هل تريد فعلاً تصفير جميع النجوم والدروس المتقنة المحفوظة على هذا الجهاز؟')) return;
    state = { stars: 0, lessons: {}, quizzes: [], recent: [], position: { gradeId: 'g4', unitId: null, strandId: null, lessonId: null }, settings: state.settings };
    await saveState(state);
    applyMotionAndSpeed();
    renderProgress();
  });
}

function route() {
  // Hash navigation may fire while curriculum and progress are still loading.
  if (!data || !state) return;
  if (cleanupActive) { cleanupActive(); cleanupActive = null; }
  const hash = (location.hash || '#home').replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);
  const head = parts[0] || 'home';
  if (head === 'home') renderHome();
  else if (head === 'curriculum') renderCurriculum(parts);
  else if (head === 'lesson' && parts[1]) renderLesson(decodeURIComponent(parts[1]));
  else if (head === 'labs') renderLabs(parts[1] || 'menu', parts[2]);
  else if (head === 'progress') renderProgress();
  else renderHome();
  window.scrollTo({ top: 0 });
}

function refreshNetBadge() {
  if (!navigator.onLine) {
    netBadge.textContent = 'دون اتصال';
    netBadge.className = 'offline-dot off';
  } else if (swRegistration?.active) {
    netBadge.textContent = 'متاح دون اتصال';
    netBadge.className = 'offline-dot ok';
  } else {
    netBadge.textContent = 'متصل';
    netBadge.className = 'offline-dot';
  }
}

async function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  try {
    swRegistration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    refreshNetBadge();
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    swRegistration.addEventListener('updatefound', () => {
      const nw = swRegistration.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          const toast = document.getElementById('updateToast');
          toast.hidden = false;
          document.getElementById('reloadUpdateBtn').onclick = () => nw.postMessage({ type: 'SKIP_WAITING' });
        }
        refreshNetBadge();
      });
    });
  } catch (err) {
    console.warn('SW registration failed:', err);
  }
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  if (localStorage.getItem('mersel_install_dismissed')) return;
  const toast = document.getElementById('installToast');
  toast.hidden = false;
  document.getElementById('installAppBtn').onclick = async () => {
    toast.hidden = true;
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
  };
  document.getElementById('dismissInstallBtn').onclick = () => {
    toast.hidden = true;
    localStorage.setItem('mersel_install_dismissed', '1');
  };
});

window.addEventListener('hashchange', route);
window.addEventListener('online', refreshNetBadge);
window.addEventListener('offline', refreshNetBadge);

(async () => {
  try {
    [data, state] = await Promise.all([loadCurriculum('./data/parts'), loadState()]);
    applyMotionAndSpeed();
    route();
    await registerSW();
    refreshNetBadge();
  } catch (err) {
    mainEl.innerHTML = `<div class="card warn" role="alert"><h1>تعذّر تحميل المنهاج</h1><p class="muted">${esc(err.message)}</p><p class="muted">تحقّق من الاتصال بالإنترنت وإمكانية الوصول إلى ملفات المنهاج، ثم أعد المحاولة.</p><button type="button" class="btn primary" id="retryCurriculum">إعادة المحاولة</button></div>`;
    mainEl.querySelector('#retryCurriculum')?.addEventListener('click', () => location.reload());
    console.error(err);
  }
})();
