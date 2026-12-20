import {icon, withIcons} from './icons.js';
import {governors,mountGuide,mountApplication} from './guide.js';
import {mountIrab, mountWorkshop} from './grade4/lab.js';
import { renderActivePassiveLab, renderPrepPhraseLab, renderFiveVerbsMoodLab, renderRootWidgetV2, renderMatchWidgetV2 } from './visualizations/domain-labs.js';
import { PAST_PRONOUNS } from './lessons.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export const STAGES = [
  { key: 'observe',    label: 'ألاحظ',  ico: icon('eye') },
  { key: 'discover',   label: 'أكتشف',  ico: icon('spark') },
  { key: 'understand', label: 'أفهم',   ico: icon('bulb') },
  { key: 'apply',      label: 'أطبّق',  ico: icon('puzzle') },
  { key: 'quiz',       label: 'أتدرّب', ico: icon('target') },
  { key: 'master',     label: 'أتقن',   ico: icon('star') }
];

export function drawArrows(svgEl, canvasEl, arrows = [], reduceMotion = false) {
  if (!svgEl || !canvasEl) return;
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  let defs = '<defs>';
  const colors = ['#a65f06', '#1565c0', '#c42955', '#6b41b3', '#127d5a', '#9b3074'];
  colors.forEach((hex, idx) => {
    defs += `<marker id="arr-${idx}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${hex}"/>
    </marker>`;
  });
  defs += '</defs>';
  let paths = '';
  for (const a of arrows) {
    const f = canvasEl.querySelector(a.from);
    const t = canvasEl.querySelector(a.to);
    if (!f || !t) continue;
    const fr = f.getBoundingClientRect(), tr = t.getBoundingClientRect();
    const x1 = fr.left + fr.width / 2 - rect.left;
    const y1 = fr.top - rect.top + 4;
    const x2 = tr.left + tr.width / 2 - rect.left;
    const y2 = tr.top - rect.top + 4;
    const mx = (x1 + x2) / 2;
    const lift = Math.max(26, Math.min(48, Math.abs(x1 - x2) * 0.25));
    const my = Math.min(y1, y2) - lift;
    const ci = Math.max(0, colors.indexOf(a.color || '#a65f06'));
    const hex = colors[ci];
    paths += `<path d="M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}" fill="none" stroke="${hex}" stroke-width="2.8" stroke-linecap="round" marker-end="url(#arr-${ci})"/>`;
    if (a.label) {
      const ly = Math.max(38, my + 6);
      paths += `<g transform="translate(${mx},${ly})">
        <rect x="-46" y="-11" width="92" height="22" rx="11" fill="#fff" stroke="${hex}" stroke-width="1.6"/>
        <text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="${hex}">${esc(a.label)}</text>
      </g>`;
    }
  }
  svgEl.innerHTML = defs + paths;
}

const NOUN_FORMS = {
  m: {
    sg: ['التِّلْمِيذُ', 'التِّلْمِيذَ', 'مُجْتَهِدٌ', 'مُجْتَهِدًا'],
    du: ['التِّلْمِيذَانِ', 'التِّلْمِيذَيْنِ', 'مُجْتَهِدَانِ', 'مُجْتَهِدَيْنِ'],
    pl: ['التَّلَامِيذُ', 'التَّلَامِيذَ', 'مُجْتَهِدُونَ', 'مُجْتَهِدِينَ']
  },
  f: {
    sg: ['التِّلْمِيذَةُ', 'التِّلْمِيذَةَ', 'مُجْتَهِدَةٌ', 'مُجْتَهِدَةً'],
    du: ['التِّلْمِيذَتَانِ', 'التِّلْمِيذَتَيْنِ', 'مُجْتَهِدَتَانِ', 'مُجْتَهِدَتَيْنِ'],
    pl: ['التِّلْمِيذَاتُ', 'التِّلْمِيذَاتِ', 'مُجْتَهِدَاتٌ', 'مُجْتَهِدَاتٍ']
  }
};

export const SKEL_SPECS = {
  tilmidh: {
    word: 'التِّلْمِيذُ', sent: 'كَتَبَ التِّلْمِيذُ الدَّرْسَ',
    fields: [
      { k: 'role', label: 'الوظيفة النحوية', opts: ['فاعل', 'مفعول به', 'مبتدأ'], ans: 'فاعل' },
      { k: 'state', label: 'الحالة الإعرابية', opts: ['مرفوع', 'منصوب', 'مجرور'], ans: 'مرفوع' },
      { k: 'marker', label: 'علامة الإعراب', opts: ['الضمة', 'الفتحة', 'الألف', 'الكسرة'], ans: 'الضمة' }
    ]
  },
  tilmidhan: {
    word: 'التِّلْمِيذَانِ', sent: 'كَتَبَ التِّلْمِيذَانِ الدَّرْسَ',
    fields: [
      { k: 'role', label: 'الوظيفة النحوية', opts: ['فاعل', 'مفعول به', 'خبر'], ans: 'فاعل' },
      { k: 'state', label: 'الحالة الإعرابية', opts: ['مرفوع', 'منصوب', 'مجرور'], ans: 'مرفوع' },
      { k: 'marker', label: 'علامة الإعراب', opts: ['الضمة', 'الألف', 'الياء'], ans: 'الألف' }
    ]
  },
  wajibat: {
    word: 'وَاجِبَاتِ', sent: 'لَنْ يُهْمِلَا وَاجِبَاتِهِمَا',
    fields: [
      { k: 'role', label: 'الوظيفة النحوية', opts: ['مفعول به', 'فاعل', 'مجرور'], ans: 'مفعول به' },
      { k: 'state', label: 'الحالة الإعرابية', opts: ['منصوب', 'مرفوع', 'مجرور'], ans: 'منصوب' },
      { k: 'marker', label: 'علامة الإعراب', opts: ['الكسرة', 'الفتحة', 'الياء'], ans: 'الكسرة' }
    ]
  }
};

export function renderConjugationWidget(container, { onInteract } = {}) {
  let idx = 0, showMore = false;
  function paint() {
    const list = PAST_PRONOUNS.filter(x => showMore || !x.extra);
    const cur = PAST_PRONOUNS[idx];
    container.innerHTML = `
      <div class="widget-box">
        <p class="muted" style="margin-bottom:8px"><strong>اضغط على أي ضمير</strong> وشاهد الفعل الماضي يتغيّر فوراً:</p>
        <div class="conj-stage">
          <div class="conj-phrase">${esc(cur.p.split(' ')[0])} ${esc(cur.v)}</div>
          <div class="chip-row" style="justify-content:center;margin-top:6px">
            <span class="chip topic">${esc(cur.g)}</span>
            <span class="chip mark">${esc(cur.tag)} (${esc(cur.mark)})</span>
          </div>
          <p class="conj-note">${esc(cur.note)}</p>
        </div>
        <div class="pronoun-grid">
          ${list.map(item => {
            const realIdx = PAST_PRONOUNS.indexOf(item);
            return `<button type="button" class="btn sm ${realIdx === idx ? 'active' : ''}" data-pidx="${realIdx}">${esc(item.p)}</button>`;
          }).join('')}
        </div>
        <button type="button" class="btn sm block" id="conjMoreBtn">${showMore ? 'إظهار الضمائر الأساسية (4)' : 'باقي ضمائر المخاطب والغائب (11)'}</button>
      </div>`;
    container.querySelectorAll('[data-pidx]').forEach(b => b.addEventListener('click', () => {
      idx = Number(b.dataset.pidx); onInteract?.(); paint();
    }));
    container.querySelector('#conjMoreBtn').addEventListener('click', () => { showMore = !showMore; paint(); });
  }
  paint();
}

export function renderTransformWidget(container, opts = {}) {
  let state = { gov: opts.initialGov || 'none', num: opts.initialNum || 'sg', gen: opts.initialGen || 'm' };
  let hist = [state], pos = 0;
  const push = patch => {
    state = { ...state, ...patch };
    hist = hist.slice(0, pos + 1); hist.push(state); pos = hist.length - 1; paint();
  };
  function paint() {
    const [sN, sA, pN, pA] = NOUN_FORMS[state.gen][state.num];
    let tiles = [], msg = '';
    const gov=governors.find(item=>item.id===state.gov);
    if (gov?.verb) {
      const kv=state.gen==='f'?gov.fem:gov.name;
      tiles = [
        { t: kv, r: '[star] ناسخ', c: 'role-part' },
        { t: sN, r: '◆ اسم الناسخ', c: 'role-topic' },
        { t: pA, r: '◈ خبر منصوب', c: 'role-pred spotlight' }
      ];
      msg = `دخلت «${kv}» فبقي الاسم مرفوعاً ونُصب الخبر: ${pA}`;
    } else if (gov) {
      tiles = [
        { t: gov.name, r: '[star] ناسخ', c: 'role-part' },
        { t: sA, r: '◆ اسم منصوب', c: 'role-topic spotlight' },
        { t: pN, r: '◈ خبر مرفوع', c: 'role-pred' }
      ];
      msg = `دخلت «${gov.name}» فنصبت اسمها الأول وبقي الخبر مرفوعاً!`;
    } else {
      tiles = [
        { t: sN, r: '◆ مبتدأ مرفوع', c: 'role-topic' },
        { t: pN, r: '◈ خبر مرفوع', c: 'role-pred' }
      ];
      msg = 'جملة اسمية أصلية: كلا الركنين مرفوع.';
    }
    if(gov) {
      const context={anna:'عَلِمْتُ',lakinna:'الدَّرْسُ صَعْبٌ،',dama:'أَفْرَحُ'}[gov.id];
      if(context)tiles.unshift({t:context,r:'سياق الجملة',c:'role-part'});
      msg=gov.meaning+' · '+msg+' '+gov.condition;
    }
    if (state.gen === 'f' && state.num === 'pl' && state.gov !== 'none') {
      msg += ' (لاحظ الكسرة في جمع المؤنث السالم بدل الفتحة!)';
    }
    container.innerHTML = `
      <div class="widget-box">
        <div class="word-track" style="margin-bottom:10px">
          ${tiles.map(w => `<div class="wtile ${w.c}"><span class="w-text">${esc(w.t)}</span><span class="w-badge">${withIcons(esc(w.r))}</span></div>`).join('')}
        </div>
        <div class="fb-box hint" style="margin-bottom:10px">${withIcons(esc(msg))}</div>
        <div style="display:grid;gap:8px">
          <div class="chip-row">
            ${[['none', 'بلا أداة'], ...governors.map(g=>[g.id,g.name])].map(([v, l]) => `<button type="button" class="btn sm ${state.gov === v ? 'active' : ''}" data-tg="${v}">${l}</button>`).join('')}
          </div>
          <div class="chip-row">
            ${[['sg', 'مفرد'], ['du', 'مثنى'], ['pl', 'جمع']].map(([v, l]) => `<button type="button" class="btn sm ${state.num === v ? 'active' : ''}" data-tn="${v}">${l}</button>`).join('')}
            ${[['m', 'مذكّر'], ['f', 'مؤنّث']].map(([v, l]) => `<button type="button" class="btn sm ${state.gen === v ? 'active' : ''}" data-tx="${v}">${l}</button>`).join('')}
          </div>
          <div class="chip-row">
            <button type="button" class="btn sm" id="tfUndo" ${pos === 0 ? 'disabled' : ''}>${icon('undo')} تراجع</button>
            <button type="button" class="btn sm" id="tfRedo" ${pos >= hist.length - 1 ? 'disabled' : ''}>${icon('redo')} إعادة</button>
          </div>
        </div>
      </div>`;
    container.querySelectorAll('[data-tg]').forEach(b => b.addEventListener('click', () => push({ gov: b.dataset.tg })));
    container.querySelectorAll('[data-tn]').forEach(b => b.addEventListener('click', () => push({ num: b.dataset.tn })));
    container.querySelectorAll('[data-tx]').forEach(b => b.addEventListener('click', () => push({ gen: b.dataset.tx })));
    container.querySelector('#tfUndo').addEventListener('click', () => { if (pos > 0) { pos--; state = hist[pos]; paint(); } });
    container.querySelector('#tfRedo').addEventListener('click', () => { if (pos < hist.length - 1) { pos++; state = hist[pos]; paint(); } });
  }
  paint();
}

export function renderSkeletonWidget(container, initialWord = 'tilmidh') {
  let wKey = initialWord, picks = {}, checked = false;
  function paint() {
    const spec = SKEL_SPECS[wKey];
    container.innerHTML = `
      <div class="widget-box">
        <div class="chip-row" style="margin-bottom:8px">
          ${Object.entries(SKEL_SPECS).map(([k, v]) => `<button type="button" class="btn sm ${k === wKey ? 'active' : ''}" data-skw="${k}">${esc(v.word)}</button>`).join('')}
        </div>
        <p class="muted">في جملة «<strong>${esc(spec.sent)}</strong>» — حلّل كلمة <strong>${esc(spec.word)}</strong>:</p>
        ${spec.fields.map(f => `
          <div class="skel-row">
            <strong>${esc(f.label)}</strong>
            <div class="skel-opts">
              ${f.opts.map(o => {
                let c = picks[f.k] === o ? 'picked' : '';
                if (checked && picks[f.k] === o) c = o === f.ans ? 'ok' : 'bad';
                return `<button type="button" class="skel-opt ${c}" data-sf="${f.k}" data-sv="${esc(o)}">${esc(o)}</button>`;
              }).join('')}
            </div>
          </div>`).join('')}
        <div class="chip-row" style="margin-top:10px">
          <button type="button" class="btn primary sm" id="skCheck">تحقّق من إعرابي</button>
          <button type="button" class="btn sm" id="skReset">مسح</button>
        </div>
        <div id="skFb"></div>
      </div>`;
    if (checked) {
      const right = spec.fields.filter(f => picks[f.k] === f.ans).map(f => f.label);
      const wrong = spec.fields.filter(f => picks[f.k] !== f.ans).map(f => `${f.label}: الصواب «${f.ans}»`);
      container.querySelector('#skFb').innerHTML = wrong.length === 0
        ? `<div class="fb-box ok">${icon('trophy')} أحسنت! أصبتَ في جميع الحقول!</div>`
        : `<div class="fb-box bad">${right.length ? `${icon('check')} إجاباتك الصحيحة: ${right.join('، ')}<br>` : ''}${icon('search')} راجع فقط: ${wrong.join(' · ')}</div>`;
    }
    container.querySelectorAll('[data-skw]').forEach(b => b.addEventListener('click', () => { wKey = b.dataset.skw; picks = {}; checked = false; paint(); }));
    container.querySelectorAll('[data-sf]').forEach(b => b.addEventListener('click', () => { picks[b.dataset.sf] = b.dataset.sv; checked = false; paint(); }));
    container.querySelector('#skCheck').addEventListener('click', () => { checked = true; paint(); });
    container.querySelector('#skReset').addEventListener('click', () => { picks = {}; checked = false; paint(); });
  }
  paint();
}

export function renderVowelsWidget(container) {
  const items = [
    ['بَ', 'فتحة قصيرة (١)', 28, '#1565c0'],
    ['بَا', 'مدّ بالألف (٢)', 80, '#127d5a'],
    ['بُ', 'ضمة قصيرة (١)', 28, '#1565c0'],
    ['بُو', 'مدّ بالواو (٢)', 80, '#127d5a'],
    ['بِ', 'كسرة قصيرة (١)', 28, '#1565c0'],
    ['بِي', 'مدّ بالياء (٢)', 80, '#127d5a'],
    ['بْ', 'سكون (وقفة)', 12, '#5d736f'],
    ['بَّ', 'شدّة (بْ + بَ)', 96, '#c42955']
  ];
  let idx = 0;
  function paint() {
    const [g, d, p, c] = items[idx];
    container.innerHTML = `<div class="widget-box">
      <div class="conj-stage">
        <div class="conj-phrase" style="color:${c}">${esc(g)}</div>
        <strong style="color:${c}">${esc(d)}</strong>
        <div class="madd-bar"><span style="width:${p}%;background:${c}"></span></div>
      </div>
      <div class="chip-row" style="justify-content:center">
        ${items.map(([gl], i) => `<button type="button" class="btn sm ${i === idx ? 'active' : ''}" data-vi="${i}">${esc(gl)}</button>`).join('')}
      </div>
    </div>`;
    container.querySelectorAll('[data-vi]').forEach(b => b.addEventListener('click', () => { idx = Number(b.dataset.vi); paint(); }));
  }
  paint();
}

export function renderLetterPosWidget(container) {
  const map = {
    'ب': [['منفرد', 'ب', 'أَبٌ'], ['أول', 'بـ', 'بَيْتٌ'], ['وسط', 'ـبـ', 'جَبَلٌ'], ['آخر', 'ـب', 'كَتَبَ']],
    'م': [['منفرد', 'م', 'أُمٌّ'], ['أول', 'مـ', 'مَدْرَسَةٌ'], ['وسط', 'ـمـ', 'قَمَرٌ'], ['آخر', 'ـم', 'قَلَمٌ']],
    'ع': [['منفرد', 'ع', 'شَارِعٌ'], ['أول', 'عـ', 'عَلَمٌ'], ['وسط', 'ـعـ', 'مَلْعَبٌ'], ['آخر', 'ـع', 'رَبِيعٌ']],
    'ك': [['منفرد', 'ك', 'سَمَكٌ'], ['أول', 'كـ', 'كِتَابٌ'], ['وسط', 'ـكـ', 'مَكْتَبٌ'], ['آخر', 'ـك', 'مَلِكٌ']]
  };
  let ch = 'ب', pi = 1;
  function paint() {
    const row = map[ch];
    container.innerHTML = `<div class="widget-box">
      <div class="chip-row" style="margin-bottom:8px">
        ${Object.keys(map).map(l => `<button type="button" class="btn sm ${l === ch ? 'active' : ''}" data-lc="${l}">حرف ${l}</button>`).join('')}
      </div>
      <div class="pronoun-grid">
        ${row.map(([lbl, gl], i) => `<button type="button" class="btn sm ${i === pi ? 'active' : ''}" data-lpi="${i}" style="flex-direction:column;min-height:62px"><span style="font-family:var(--font-script);font-size:1.5rem">${gl}</span><small>${lbl}</small></button>`).join('')}
      </div>
      <div class="conj-stage" style="margin-bottom:0">
        <span class="muted">مثال (${row[pi][0]} الكلمة):</span>
        <div class="conj-phrase">${row[pi][2]}</div>
      </div>
    </div>`;
    container.querySelectorAll('[data-lc]').forEach(b => b.addEventListener('click', () => { ch = b.dataset.lc; paint(); }));
    container.querySelectorAll('[data-lpi]').forEach(b => b.addEventListener('click', () => { pi = Number(b.dataset.lpi); paint(); }));
  }
  paint();
}

export function renderSunMoonWidget(container) {
  const words = [
    ['sun', 'الشَّمْسُ', 'شّ', 'تُكتب اللام ولا تُنطق وتظهر شدّة فوق الشين.'],
    ['sun', 'السَّمَكُ', 'سّ', 'اقرأ «أسّمك» لا «ألْسمك»!'],
    ['sun', 'التُّفَّاحُ', 'تّ', 'لام شمسية متبوعة بحرف مشدّد.'],
    ['moon', 'الْقَمَرُ', 'لْ', 'لام قمرية ساكنة ومنطوقة بوضوح.'],
    ['moon', 'الْبَيْتُ', 'لْ', 'نسمع صوت اللام الساكنة: ألْبَيْتُ.'],
    ['moon', 'الْكِتَابُ', 'لْ', 'لام قمرية عليها سكون.']
  ];
  let idx = 0;
  function paint() {
    const [k, w, gl, d] = words[idx];
    const isSun = k === 'sun';
    container.innerHTML = `<div class="widget-box">
      <div class="conj-stage" style="border-color:${isSun ? 'var(--c-part)' : 'var(--c-verb)'}">
        <div class="conj-phrase" style="color:${isSun ? 'var(--c-part)' : 'var(--c-verb)'}">${w}</div>
        <span class="chip ${isSun ? 'part' : 'verb'}">${isSun ? icon('sun') + ' لام شمسية' : icon('moon') + ' لام قمرية'} (${gl})</span>
        <p class="conj-note">${d}</p>
      </div>
      <div class="chip-row" style="justify-content:center">
        ${words.map(([, wd], i) => `<button type="button" class="btn sm ${i === idx ? 'active' : ''}" data-smi="${i}">${wd}</button>`).join('')}
      </div>
    </div>`;
    container.querySelectorAll('[data-smi]').forEach(b => b.addEventListener('click', () => { idx = Number(b.dataset.smi); paint(); }));
  }
  paint();
}

export function renderRootWidget(container) {
  const cards = [
    ['كَتَبَ', 'فَعَلَ', 'فعل ماضٍ'],
    ['كَاتِبٌ', 'فَاعِلٌ', 'اسم الفاعل'],
    ['مَكْتُوبٌ', 'مَفْعُولٌ', 'اسم المفعول'],
    ['كِتَابٌ', 'فِعَالٌ', 'الشيء المقروء'],
    ['مَكْتَبٌ', 'مَفْعَلٌ', 'مكان الكتابة'],
    ['مَكْتَبَةٌ', 'مَفْعَلَةٌ', 'مكان الكتب']
  ];
  container.innerHTML = `<div class="widget-box">
    <div class="root-strip"><span class="root-tile">ك</span><span class="root-tile">ت</span><span class="root-tile">ب</span></div>
    <div class="grid-3">
      ${cards.map(([w, p, m]) => `<div class="compare-card"><div class="cc-big">${w}</div><span class="chip part">${p}</span><div class="muted">${m}</div></div>`).join('')}
    </div>
  </div>`;
}

export function renderMatchWidget(container) {
  const pairs = [
    ['سَعِيدٌ', 'فَرِحٌ', 'ترادف'],
    ['بَيْتٌ', 'مَنْزِلٌ', 'ترادف'],
    ['كَبِيرٌ', 'صَغِيرٌ', 'تضاد'],
    ['سَرِيعٌ', 'بَطِيءٌ', 'تضاد']
  ];
  let selected = null, solved = new Set(), msg = 'اختر كلمة من اليمين ثم ما يطابقها من اليسار:';
  const left = ['بَيْتٌ', 'سَعِيدٌ', 'سَرِيعٌ', 'كَبِيرٌ'];
  const right = ['صَغِيرٌ', 'فَرِحٌ', 'مَنْزِلٌ', 'بَطِيءٌ'];
  function paint() {
    container.innerHTML = `<div class="widget-box">
      <p class="muted" style="margin-bottom:8px">${withIcons(esc(msg))}</p>
      <div class="match-grid">
        <div style="display:grid;gap:6px">${left.map(w => `<button type="button" class="btn sm ${solved.has(w) ? 'active' : selected === w ? 'warm' : ''}" data-ml="${w}" ${solved.has(w) ? 'disabled' : ''}>${w}</button>`).join('')}</div>
        <div style="display:grid;gap:6px">${right.map(w => `<button type="button" class="btn sm" data-mr="${w}">${w}</button>`).join('')}</div>
      </div>
    </div>`;
    container.querySelectorAll('[data-ml]').forEach(b => b.addEventListener('click', () => { selected = b.dataset.ml; paint(); }));
    container.querySelectorAll('[data-mr]').forEach(b => b.addEventListener('click', () => {
      if (!selected) { msg = 'ابدأ باختيار كلمة من العمود الأيمن.'; paint(); return; }
      const hit = pairs.find(p => p[0] === selected && p[1] === b.dataset.mr);
      if (hit) { solved.add(selected); msg = `[check] أحسنت! (${hit[0]} / ${hit[1]}: ${hit[2]})`; selected = null; }
      else { msg = '[bulb] ليست مطابقة. جرّب التفكير في المعنى.'; }
      paint();
    }));
  }
  paint();
}

export function renderSequenceWidget(container) {
  const goal = [
    'فِي الصَّبَاحِ خَرَجَ سَامِي إِلَى الْحَدِيقَةِ.',
    'فَجْأَةً وَجَدَ عُصْفُوراً صَغِيراً سَاقِطاً.',
    'سَاعَدَهُ وَأَعَادَهُ إِلَى عُشِّهِ بِرِفْقٍ.',
    'وَفِي الْمَسَاءِ عَادَ سَعِيداً بِعَمَلِهِ.'
  ];
  let items = [goal[2], goal[0], goal[3], goal[1]];
  let fb = '';
  function paint() {
    container.innerHTML = `<div class="widget-box">
      <p class="muted" style="margin-bottom:8px">رتّب الجمل بالأسهم لتكوّن قصةً متسلسلة:</p>
      <div class="order-list">
        ${items.map((txt, i) => `
          <div class="order-item">
            <span class="chip topic">${i + 1}</span>
            <span class="oi-txt">${esc(txt)}</span>
            <button type="button" class="btn sm" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="للأعلى">↑</button>
            <button type="button" class="btn sm" data-dn="${i}" ${i === items.length - 1 ? 'disabled' : ''} aria-label="للأسفل">↓</button>
          </div>`).join('')}
      </div>
      <button type="button" class="btn primary sm block" style="margin-top:10px" id="seqCheck">تحقّق من الترتيب</button>
      ${fb}
    </div>`;
    container.querySelectorAll('[data-up]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.up); [items[i - 1], items[i]] = [items[i], items[i - 1]]; fb = ''; paint();
    }));
    container.querySelectorAll('[data-dn]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.dn); [items[i + 1], items[i]] = [items[i], items[i + 1]]; fb = ''; paint();
    }));
    container.querySelector('#seqCheck').addEventListener('click', () => {
      const ok = items.every((t, i) => t === goal[i]);
      fb = ok ? `<div class="fb-box ok">${icon('trophy')} ممتاز! القصة الآن مترابطة من البداية إلى النهاية.</div>`
        : `<div class="fb-box bad">${icon('bulb')} تلميح: ابدأ بـ «في الصباح»، ثم «فجأةً»، ثم «ساعده»، واختم بـ «وفي المساء».</div>`;
      paint();
    });
  }
  paint();
}

export function mountLessonPlayer(root, { module, records, canonicalLesson, savedProgress, settings, onSaveResult, onUpdateSettings, nextLink }) {
  const draft = {};
  let disposeStage;
  let stageIdx = 0;
  let stepIdx = 0;
  let showWhy = false;
  let playing = false;
  let timer = null;
  const quizAnswers = {};
  let quizChecked = false;
  let resultSaved = null;

  const stopAuto = () => { playing = false; if (timer) { clearInterval(timer); timer = null; } };
  const startAuto = () => {
    stopAuto();
    playing = true;
    const ms = Math.round(2800 * parseFloat(settings.speed || '1'));
    timer = setInterval(() => {
      if (stepIdx < module.discover.length - 1) { stepIdx++; showWhy = false; paint(); }
      else { stopAuto(); paint(); }
    }, ms);
    paint();
  };

  function paint() {
    disposeStage?.();
    disposeStage = null;
    const st = STAGES[stageIdx];
    const htmlTop = `
      <div class="card mint" style="margin-bottom:10px">
        <div class="chip-row" style="margin-bottom:6px">
          <span class="chip ready">درس تفاعلي · جاهز للمراجعة التربوية</span>
          <span class="chip muted">${icon('time')} ${esc(module.duration)}</span>
          ${savedProgress?.status === 'mastered' ? `<span class="chip subj">${icon('check')} متقن</span>` : ''}
        </div>
        <h1 style="font-size:1.18rem;margin-bottom:4px">${esc(canonicalLesson.label)}</h1>
        ${canonicalLesson.label !== module.title ? `<p class="muted">مرتبط بالدرس التفاعلي: <strong>${esc(module.title)}</strong></p>` : ''}
        <p class="muted" style="margin-top:4px"><strong>الهدف:</strong> ${esc(module.objective)}</p>
      </div>
      <div class="stage-stepper" role="tablist" aria-label="مراحل الدرس">
        ${STAGES.map((s, i) => `
          <button type="button" role="tab" aria-selected="${i === stageIdx}" class="st-step ${i < stageIdx ? 'done' : i === stageIdx ? 'active' : ''}" data-st="${i}">
            <span aria-hidden="true">${s.ico}</span>
            <span class="st-lbl">${s.label}</span>
          </button>`).join('')}
      </div>
      <div id="stageBody"></div>`;
    root.innerHTML = htmlTop;
    root.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => {
      stopAuto(); stageIdx = Number(b.dataset.st); paint();
    }));

    const body = root.querySelector('#stageBody');

    if (st.key === 'observe') {
      body.innerHTML = `
        <div class="stage-shell">
           ${module.lessonData?'<div data-intro></div>':''}
          <div class="stage-top"><strong>${icon('eye')} ألاحظ</strong><span class="chip muted">تأمّل المثال</span></div>
          <div class="stage-canvas">
            <div class="q-banner">${esc(module.observe.prompt)}</div>
            <div class="word-track">
              ${module.observe.words.map(w => `<div class="wtile ${w.cls}"><span class="w-text">${esc(w.text)}</span>${w.role ? `<span class="w-badge">${withIcons(esc(w.role))}</span>` : ''}</div>`).join('')}
            </div>
          </div>
          ${module.lessonData?'<div id="g4Workshop"></div>':`<div class="coach-bar"><p class="coach-text">${esc(module.observe.note)}</p></div>`}
          <div class="stage-controls"><button type="button" class="btn primary block" id="goNextSt">أكتشف التغيّر ←</button></div>
        </div>`;
      if(module.lessonData) mountGuide(body.querySelector('[data-intro]'),module.lessonData,settings);
      if(module.lessonData) disposeStage=mountWorkshop(body.querySelector('#g4Workshop'),module.lessonData,draft);
      body.querySelector('#goNextSt').addEventListener('click', () => { stageIdx = 1; stepIdx = 0; paint(); });
    }

    if (st.key === 'discover') {
      const steps = module.discover;
      const cur = steps[stepIdx];
      body.innerHTML = `
        <div class="stage-shell">
          <div class="stage-top">
            <strong>${icon('spark')} أكتشف (${stepIdx + 1}/${steps.length})</strong>
            <div class="stage-tools">
              <div class="speed-box" role="group" aria-label="سرعة الحركة">
                ${[['1.75', 'بطيء'], ['1', 'عادي'], ['0.55', 'سريع']].map(([v, l]) =>
                  `<button type="button" data-spd="${v}" class="${String(settings.speed) === v ? 'active' : ''}">${l}</button>`).join('')}
              </div>
              <button type="button" class="btn sm" id="playPauseBtn" ${settings.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches ? "hidden" : ""}>${playing ? icon('pause') + ' إيقاف' : icon('play') + ' تشغيل'}</button>
            </div>
          </div>
          <div class="stage-canvas" id="discCanvas">
            <div class="q-banner">${esc(cur.q)}</div>
            <svg class="stage-svg" id="discSvg" aria-hidden="true"></svg>
            <div class="word-track">
              ${cur.words.map(w => `<div class="wtile ${w.cls || ''}" id="${esc(w.id)}"><span class="w-text">${esc(w.text)}</span>${w.role ? `<span class="w-badge">${withIcons(esc(w.role))}</span>` : ''}</div>`).join('')}
            </div>
            ${cur.loupe ? `<div class="loupe"><div class="loupe-glyph">${esc(cur.loupe.glyph)}</div><div><strong>${esc(cur.loupe.title)}</strong><span>${esc(cur.loupe.desc)}</span></div></div>` : ''}
          </div>
          <div class="coach-bar">
            <div class="coach-meta"><span class="chip part">${icon('eye')} ${esc(cur.look || '')}</span></div>
            <p class="coach-text">${cur.explain}</p>
            ${cur.why && showWhy ? `<div class="coach-why"><strong>لماذا؟</strong> ${cur.why}</div>` : ''}
          </div>
          <div class="stage-controls">
            <div class="step-dots">${steps.map((_, i) => `<button type="button" class="sdot ${i < stepIdx ? 'done' : i === stepIdx ? 'active' : ''}" data-sj="${i}" aria-label="خطوة ${i + 1}"></button>`).join('')}</div>
            <div class="ctrl-row">
              <button type="button" class="btn sm" id="stPrev" ${stepIdx === 0 ? 'disabled' : ''}>→ السابق</button>
              <button type="button" class="btn sm" id="stReplay">↺ إعادة</button>
              ${cur.why ? `<button type="button" class="btn sm warm" id="stWhy">${showWhy ? 'إخفاء' : 'لماذا؟'}</button>` : ''}
              <button type="button" class="btn sm primary" id="stNext">${stepIdx < steps.length - 1 ? 'التالي ←' : 'أفهم القاعدة ←'}</button>
            </div>
          </div>
        </div>`;
      body.querySelectorAll('[data-spd]').forEach(b => b.addEventListener('click', () => {
        settings.speed = b.dataset.spd; onUpdateSettings({ speed: b.dataset.spd });
        if (playing) startAuto(); else paint();
      }));
      body.querySelector('#playPauseBtn').addEventListener('click', () => playing ? (stopAuto(), paint()) : startAuto());
      body.querySelectorAll('[data-sj]').forEach(b => b.addEventListener('click', () => { stopAuto(); stepIdx = Number(b.dataset.sj); showWhy = false; paint(); }));
      body.querySelector('#stPrev').addEventListener('click', () => { stopAuto(); if (stepIdx > 0) stepIdx--; showWhy = false; paint(); });
      body.querySelector('#stReplay').addEventListener('click', () => { stopAuto(); stepIdx = 0; showWhy = false; paint(); });
      const whyBtn = body.querySelector('#stWhy');
      if (whyBtn) whyBtn.addEventListener('click', () => { showWhy = !showWhy; paint(); });
      body.querySelector('#stNext').addEventListener('click', () => {
        stopAuto();
        if (stepIdx < steps.length - 1) { stepIdx++; showWhy = false; paint(); }
        else { stageIdx = 2; paint(); }
      });
      requestAnimationFrame(() => drawArrows(body.querySelector('#discSvg'), body.querySelector('#discCanvas'), cur.arrows || [], settings.reduceMotion));
    }

    if (st.key === 'understand') {
      body.innerHTML = `
        <div class="card">
          <h2 style="font-size:1.08rem;margin-bottom:8px">${icon('bulb')} أفهم القاعدة</h2>
          <p style="margin-bottom:12px">${module.understand.rule}</p>
          <div class="compare-grid">
            ${module.understand.compare.map(c => `
              <div class="compare-card" style="border-top:4px solid ${c.cls}">
                <strong style="color:${c.cls}">${esc(c.title)}</strong>
                <div class="cc-big">${esc(c.big)}</div>
                <p class="muted">${esc(c.detail)}</p>
              </div>`).join('')}
          </div>
          <button type="button" class="btn primary block" style="margin-top:14px" id="goApply">أطبّق بيدي ←</button>
        </div>`;
      body.querySelector('#goApply').addEventListener('click', () => { stageIdx = 3; paint(); });
    }

    if (st.key === 'apply') {
      body.innerHTML = `<div class="card"><h2 style="font-size:1.08rem;margin-bottom:8px">${icon('puzzle')} أطبّق وأجرّب</h2><div id="applyMount"></div>
        <button type="button" class="btn primary block" style="margin-top:12px" id="goQuiz">أتدرّب بالأسئلة ←</button></div>`;
      const mount = body.querySelector('#applyMount');
      const a = module.apply || {};
      if (a.type === 'contrast') {
        mount.innerHTML = '<div class="chip-row"></div><div class="conj-stage" aria-live="polite"></div>';
        a.rows.forEach(([label,first,second]) => {
          const button = document.createElement('button');
          button.className = 'btn sm';
          button.textContent = label;
          button.onclick = () => {
            mount.lastElementChild.innerHTML = [first,second].map((text,i) =>
              `<small>${esc(a.labels[i])}</small><div class="conj-phrase">${esc(text)}</div>`).join('');
          };
          mount.firstElementChild.append(button);
        });
        mount.querySelector('button').click();
      } else if (a.type === 'conjugation') renderConjugationWidget(mount);
      else if (a.type === 'transform') renderTransformWidget(mount, a);
      else if (a.type === 'skeleton') renderSkeletonWidget(mount, a.initialWord);
      else if (a.type === 'vowels') renderVowelsWidget(mount);
      else if (a.type === 'letter-pos') renderLetterPosWidget(mount);
      else if (a.type === 'sun-moon') renderSunMoonWidget(mount);
      else if (a.type === 'active-passive') renderActivePassiveLab(mount);
      else if (a.type === 'prep-phrase') renderPrepPhraseLab(mount);
      else if (a.type === 'five-verbs-mood') renderFiveVerbsMoodLab(mount, records);
      else if (a.type === 'root') renderRootWidgetV2(mount);
      else if (a.type === 'match') renderMatchWidgetV2(mount);
      else if (a.type === 'sequence') renderSequenceWidget(mount);
      if(module.lessonData){
        const help=document.createElement('details');
        help.className='info-box';
        help.innerHTML='<summary>كيف أطبّق؟ أراجع الشرح خطوةً خطوة</summary><div></div>';
        mount.before(help);
        mountGuide(help.lastElementChild,module.lessonData,settings);
        const round=document.createElement("div");
        mount.before(round);
        mountApplication(round,module.lessonData);
        const lab=document.createElement('div');
        mount.append(lab);
        disposeStage=mountIrab(lab,canonicalLesson.id,settings);
      }
      body.querySelector('#goQuiz').addEventListener('click', () => { stageIdx = 4; paint(); });
    }

    if (st.key === 'quiz') {
      body.innerHTML = `
        <div>
          ${module.quiz.map((q, qi) => `
            <div class="quiz-card">
              <strong>${qi + 1}. ${esc(q.q)}</strong>
              <div class="quiz-opts">
                ${q.opts.map(o => {
                  let cls = quizAnswers[qi] === o ? 'active' : '';
                  if (quizChecked && quizAnswers[qi] === o) cls = o === q.ans ? 'q-ok' : 'q-bad';
                  return `<button type="button" class="btn sm ${cls}" data-qi="${qi}" data-qo="${esc(o)}">${esc(o)}</button>`;
                }).join('')}
              </div>
              ${quizChecked ? `<div class="fb-box ${quizAnswers[qi] === q.ans ? 'ok' : 'bad'}">${quizAnswers[qi] === q.ans ? icon('check') + ' ' + esc(q.ok) : icon('bulb') + ' ' + esc(q.bad)}</div>` : ''}
            </div>`).join('')}
          <button type="button" class="btn primary block" id="checkQuizBtn" ${quizChecked || Object.keys(quizAnswers).length < module.quiz.length ? "disabled" : ""}>تصحيح الإجابات وحفظ التقدّم</button>
          ${quizChecked ? `<button type="button" class="btn warm block" style="margin-top:8px" id="goMasterBtn">عرض نتيجة الإتقان ←</button>` : ''}
        </div>`;
      body.querySelectorAll('[data-qi]').forEach(b => b.addEventListener('click', () => {
        quizAnswers[Number(b.dataset.qi)] = b.dataset.qo; quizChecked = false; resultSaved=null; paint();
        body.querySelectorAll('[data-qi]').forEach(option=>{
          if(option.dataset.qi===b.dataset.qi && option.dataset.qo===b.dataset.qo)option.focus({preventScroll:true});
        });
      }));
      body.querySelector('#checkQuizBtn').addEventListener('click', async () => {
        if (quizChecked || Object.keys(quizAnswers).length < module.quiz.length) return;
        quizChecked = true;
        const total = module.quiz.length;
        const score = module.quiz.filter((q, i) => quizAnswers[i] === q.ans).length;
        resultSaved = await onSaveResult(canonicalLesson.id, { score, total, stage: 5 });
        paint();
      });
      const gm = body.querySelector('#goMasterBtn');
      if (gm) gm.addEventListener('click', () => { stageIdx = 5; paint(); });
    }

    if (st.key === 'master') {
      const total = module.quiz.length;
      const score = module.quiz.filter((q, i) => quizAnswers[i] === q.ans).length;
      const pct = resultSaved ? resultSaved.pct : (savedProgress?.bestScore || 0);
      const mastered = resultSaved ? resultSaved.mastered : savedProgress?.status === 'mastered';
      body.innerHTML = `
        <div class="card ${mastered ? 'mint' : 'warn'}" style="text-align:center">
          <div style="font-size:2.4rem">${mastered ? icon('star') : icon('target')}</div>
          <h2>${mastered ? 'أحسنت! أتقنت هذا الدرس' : 'أحسنت المحاولة! نوصي بمراجعة خفيفة'}</h2>
          <p class="muted" style="margin:6px 0 12px">
            ${resultSaved ? `نتيجتك في هذه المحاولة: <strong>${score} / ${total} (${pct}%)</strong>` : `أفضل نتيجة محفوظة: <strong>${pct}%</strong>`}
            · يُعدّ الدرس متقناً عند تحقيق <strong>75% فأكثر</strong>.
          </p>
          <div class="chip-row" style="justify-content:center;margin-bottom:12px">
            <span class="chip ${mastered ? 'subj' : 'part'}">${mastered ? icon('check') + ' متقن' : '↺ يحتاج مراجعة'}</span>
          </div>
          <div style="display:grid;gap:8px">
            ${!mastered ? '<button type="button" class="btn primary block" id="retryQuizBtn">إعادة التدريب الآن</button>' : ''}
            ${nextLink ? `<a href="${esc(nextLink.href)}" class="btn ${mastered ? 'primary' : ''} block">الدرس التالي: ${esc(nextLink.label)} ←</a>` : ''}
            <a href="#curriculum" class="btn block">العودة إلى المنهاج</a>
          </div>
        </div>`;
      const rt = body.querySelector('#retryQuizBtn');
      if (rt) rt.addEventListener('click', () => { stageIdx = 4; quizChecked = false; paint(); });
    }
  }

  paint();
  return () => { stopAuto(); disposeStage?.(); };
}
