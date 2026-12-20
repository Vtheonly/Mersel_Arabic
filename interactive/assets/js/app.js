(() => {
  'use strict';

  /* =========================================================
     A. LOCAL PROGRESS PERSISTENCE (HONEST — STARTS AT ZERO!)
     ========================================================= */
  const STORE_KEY = 'mersel_ar_student_v1';
  let state = { stars: 0, completedLessons: [], solvedQuizzes: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved.stars === 'number') state = saved;
  } catch {}
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    updateProgressUI();
  }
  function addStar(id, isLesson = false) {
    if (isLesson && !state.completedLessons.includes(id)) {
      state.completedLessons.push(id);
      state.stars += 2;
      saveState();
    } else if (!isLesson && !state.solvedQuizzes.includes(id)) {
      state.solvedQuizzes.push(id);
      state.stars += 1;
      saveState();
    }
  }
  function updateProgressUI() {
    document.querySelector('#starCounter span').textContent = state.stars;
    document.getElementById('progStars').textContent = state.stars;
    document.getElementById('progLessons').textContent = state.completedLessons.length;
    document.getElementById('progQuiz').textContent = `${state.solvedQuizzes.length} / 5`;
  }
  document.getElementById('resetProgBtn').addEventListener('click', () => {
    state = { stars: 0, completedLessons: [], solvedQuizzes: [] };
    saveState();
    renderQuizzes();
  });

  /* =========================================================
     B. ORIGINAL MASCOT SVG ("مُرسَل الصغير")
     ========================================================= */
  function mascot(mood = 'happy', size = 56) {
    const faces = {
      happy: '<circle cx="21" cy="24" r="2.4" fill="#143a37"/><circle cx="33" cy="24" r="2.4" fill="#143a37"/><path d="M23 30 Q27 34 31 30" fill="none" stroke="#143a37" stroke-width="2.1" stroke-linecap="round"/>',
      look:  '<circle cx="23" cy="23.5" r="2.6" fill="#143a37"/><circle cx="35" cy="23.5" r="2.6" fill="#143a37"/><circle cx="27" cy="30.5" r="2" fill="#c97a26"/>',
      think: '<circle cx="21" cy="24" r="2.3" fill="#143a37"/><circle cx="33" cy="22.5" r="2.3" fill="#143a37"/><path d="M23 30.5 L31 29" stroke="#143a37" stroke-width="2" stroke-linecap="round"/>',
      cheer: '<path d="M18.5 24 Q21 20.5 23.5 24" fill="none" stroke="#12695e" stroke-width="2.3" stroke-linecap="round"/><path d="M30.5 24 Q33 20.5 35.5 24" fill="none" stroke="#12695e" stroke-width="2.3" stroke-linecap="round"/><path d="M22 29.5 Q27 35 32 29.5 Z" fill="#12805c"/>',
      help:  '<circle cx="21" cy="24" r="2.3" fill="#804704"/><circle cx="33" cy="24" r="2.3" fill="#804704"/><path d="M23.5 31 Q27 29 30.5 31" fill="none" stroke="#804704" stroke-width="2" stroke-linecap="round"/>'
    };
    const bg = mood === 'help' ? '#fff3dd' : mood === 'look' ? '#fef5e6' : '#dff1ea';
    const bd = mood === 'help' ? '#b46908' : '#12695e';
    return `<svg width="${size}" height="${size}" viewBox="0 0 54 54" aria-hidden="true" style="flex:0 0 ${size}px">
      <circle cx="27" cy="27" r="25" fill="${bg}" stroke="${bd}" stroke-width="2"/>
      <path d="M14 27 Q14 14 27 12 Q40 14 40 27 Q40 39 27 42 Q14 39 14 27 Z" fill="#fff" stroke="${bd}" stroke-width="2"/>
      <path d="M27 12 L33 6 L29 14 Z" fill="#f3be61"/>
      <circle cx="17" cy="28" r="2.2" fill="#f4b6a8" opacity="0.72"/>
      <circle cx="37" cy="28" r="2.2" fill="#f4b6a8" opacity="0.72"/>
      ${faces[mood] || faces.happy}
      <path d="M10 27 L3 24 L8 31 Z" fill="${bd}" opacity="${mood === 'look' ? '1' : '0.4'}"/>
    </svg>`;
  }
  document.getElementById('homeMascot').innerHTML = mascot('happy', 52);
  document.getElementById('pracMascot').innerHTML = mascot('cheer', 62);

  /* =========================================================
     C. NAVIGATION, REDUCED MOTION & SPEED CONTROLS
     ========================================================= */
  let reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionBtn = document.getElementById('motionBtn');
  function applyMotion() {
    document.body.classList.toggle('reduce-motion', reduceMotion);
    motionBtn.setAttribute('aria-pressed', String(reduceMotion));
  }
  applyMotion();
  motionBtn.addEventListener('click', () => { reduceMotion = !reduceMotion; applyMotion(); });

  document.querySelectorAll('.speed-box button').forEach(btn => {
    btn.addEventListener('click', () => {
      const spd = btn.dataset.spd;
      document.documentElement.style.setProperty('--speed', spd);
      document.querySelectorAll('.speed-box button').forEach(b => b.classList.toggle('active', b.dataset.spd === spd));
    });
  });

  let activeView = 'home';
  function navigate(viewId) {
    activeView = viewId;
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + viewId));
    document.querySelectorAll('.nav-pill').forEach(p => p.classList.toggle('active', p.dataset.nav === viewId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Recalculate SVG arrows cleanly once visible!
    requestAnimationFrame(() => {
      if (viewId === 'irab') drawIrabArrows();
      if (viewId === 'lessons') drawLessonArrows();
    });
  }
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.nav));
  });

  /* Home interactive sentence preview */
  const hpData = {
    v: ['active-v', 'var(--c-verb)', 'var(--bg-verb)', '▲ «كَتَبَ» فعل ماضٍ — يدلّ على حدث وقع في الماضي!'],
    s: ['active-s', 'var(--c-subj)', 'var(--bg-subj)', '● «التِّلْمِيذُ» فاعل مرفوع — هو الذي قام بالكتابة (انظر الضمة!).'],
    o: ['active-o', 'var(--c-obj)',  'var(--bg-obj)',  '■ «الدَّرْسَ» مفعول به منصوب — وقع عليه فعل الكتابة (انظر الفتحة!).']
  };
  document.querySelectorAll('[data-hp]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-hp]').forEach(b => b.classList.remove('active-v', 'active-s', 'active-o'));
      const d = hpData[btn.dataset.hp];
      btn.classList.add(d[0]);
      const ex = document.getElementById('hpExplain');
      ex.style.color = d[1]; ex.style.background = d[2]; ex.textContent = d[3];
    });
  });

  /* =========================================================
     D. SVG DEPENDENCY ARROW HELPER (ALWAYS ACCURATE!)
     ========================================================= */
  function renderCurvedArrows(svgEl, containerEl, arrows) {
    if (!svgEl || !containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    let defs = `<defs>
      <marker id="${svgEl.id}-arr-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#b46908"/>
      </marker>
      <marker id="${svgEl.id}-arr-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#1565c0"/>
      </marker>
      <marker id="${svgEl.id}-arr-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#c42955"/>
      </marker>
    </defs>`;
    let out = '';
    arrows.forEach(a => {
      const fromEl = containerEl.querySelector(a.from);
      const toEl = containerEl.querySelector(a.to);
      if (!fromEl || !toEl) return;
      const fr = fromEl.getBoundingClientRect();
      const tr = toEl.getBoundingClientRect();
      const x1 = fr.left + fr.width / 2 - rect.left;
      const y1 = fr.top - rect.top + 4;
      const x2 = tr.left + tr.width / 2 - rect.left;
      const y2 = tr.top - rect.top + 4;
      const midX = (x1 + x2) / 2;
      const lift = Math.max(28, Math.min(58, Math.abs(x1 - x2) * 0.24));
      const midY = Math.min(y1, y2) - lift;
      const colorKey = a.color || 'amber';
      const hex = colorKey === 'blue' ? '#1565c0' : colorKey === 'red' ? '#c42955' : '#b46908';
      const pathLen = Math.max(120, Math.abs(x1 - x2) + lift * 2.2);
      out += `<path d="M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}" fill="none" stroke="${hex}" stroke-width="3.2" stroke-linecap="round"
        stroke-dasharray="${pathLen}" stroke-dashoffset="${reduceMotion ? 0 : pathLen}"
        marker-end="url(#${svgEl.id}-arr-${colorKey})">
        <animate attributeName="stroke-dashoffset" from="${pathLen}" to="0" dur="${reduceMotion ? '0.01s' : (0.55 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--speed') || 1)) + 's'}" fill="freeze"/>
      </path>`;
      if (a.label) {
        const ly = Math.max(18, midY + 8);
        out += `<g transform="translate(${midX}, ${ly})">
          <rect x="-54" y="-12" width="108" height="23" rx="11.5" fill="#fff" stroke="${hex}" stroke-width="1.8"/>
          <text x="0" y="4" text-anchor="middle" font-family="Noto Sans Arabic, sans-serif" font-size="11.5" font-weight="800" fill="${hex}">${a.label}</text>
        </g>`;
      }
    });
    svgEl.innerHTML = defs + out;
  }

  /* =========================================================
     E. REUSABLE STEP-BY-STEP COACH & FOOTER RENDERER
     ========================================================= */
  function renderCoach(coachEl, footerEl, steps, idx, handlers, showWhyState) {
    const s = steps[idx];
    coachEl.innerHTML = `
      ${mascot(s.mood || 'happy', 54)}
      <div class="coach-content">
        <div class="coach-head">
          <span class="step-tag">الخطوة ${idx + 1} من ${steps.length}</span>
          ${s.look ? `<span class="look-here"><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#eye"/></svg> انظر هنا: ${s.look}</span>` : ''}
        </div>
        <p class="coach-explain">${s.explain}</p>
        ${s.why && showWhyState ? `<div class="coach-why"><strong>لماذا حدث هذا؟</strong> ${s.why}</div>` : ''}
      </div>
    `;
    const dots = steps.map((_, i) =>
      `<button type="button" class="sdot ${i < idx ? 'done' : i === idx ? 'active' : ''}" data-jump="${i}" aria-label="الخطوة ${i + 1}"></button>`
    ).join('');
    footerEl.innerHTML = `
      <div class="step-dots">${dots}</div>
      <div class="ctrl-group">
        ${s.why ? `<button type="button" class="btn sm warm" data-cact="why">${showWhyState ? 'إخفاء لماذا' : 'لماذا؟'}</button>` : ''}
        <button type="button" class="btn sm" data-cact="replay">↺ إعادة الخطوة</button>
        <button type="button" class="btn sm" data-cact="restart" ${idx === 0 ? 'disabled' : ''}>⟲ إعادة الدرس</button>
        <button type="button" class="btn sm" data-cact="prev" ${idx === 0 ? 'disabled' : ''}>→ السابق</button>
        <button type="button" class="btn sm primary" data-cact="next" ${idx === steps.length - 1 ? 'disabled' : ''}>${idx === steps.length - 1 ? 'أتممت الخطوات <svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#check"/></svg>' : 'التالي ←'}</button>
      </div>
    `;
    footerEl.querySelectorAll('[data-jump]').forEach(d => d.addEventListener('click', () => handlers.go(Number(d.dataset.jump))));
    footerEl.querySelectorAll('[data-cact]').forEach(b => b.addEventListener('click', () => handlers.act(b.dataset.cact)));
  }

  /* =========================================================
     F. VIEW 2: 5 GRADES & ALL 40 REAL ALGERIAN CHAPTERS
     ========================================================= */
  const gradesData = [
    { n: 1, title: 'السنة الأولى', color: '#127d5a', bg: '#e6f6f0', mode: 'استكشاف شفهي ومبسّط',
      focus: 'أصوات وحروف وفهم شفهي وبناء جمل قصيرة.',
      units: [
        ['عائلتي', [{ t: 'الحركات والأصوات', nav: 'early' }]],
        ['المدرسة', [{ t: 'الجملة الاسمية البسيطة', nav: 'lessons', l: 'nominal' }, { t: 'مواضع الحرف', nav: 'early' }]],
        ['الحي والقرية', [{ t: 'الفعل والفاعل', nav: 'irab' }]],
        ['الرياضة والتسلية', [{ t: 'مطابقة النعت للمنعوت', nav: 'lessons', l: 'naat' }]],
        ['البيئة والطبيعة', [{ t: 'الأمر والنهي', nav: 'early' }]],
        ['التغذية والصحة', [{ t: 'كان وصار', nav: 'lessons', l: 'kana' }]],
        ['التواصل', [{ t: 'اللام الشمسية والقمرية', nav: 'early' }]],
        ['الموروث الحضاري', [{ t: 'جمع المذكر والمؤنث', nav: 'lessons', l: 'plural' }]]
      ]
    },
    { n: 2, title: 'السنة الثانية', color: '#0a7d84', bg: '#e5f5f6', mode: 'تثبيت وتطبيق لطيف',
      focus: 'تثبيت القراءة والتواصل وكتابة فقرة قصيرة.',
      units: [
        ['الحياة المدرسية', [{ t: 'الجملة الاسمية والخبر', nav: 'lessons', l: 'nominal' }]],
        ['العائلة', [{ t: 'الجملة الفعلية والمفعول به', nav: 'irab' }]],
        ['الحي والقرية', [{ t: 'حروف الجر', nav: 'lessons', l: 'prep' }]],
        ['الرياضة والتسلية', [{ t: 'الجار والمجرور', nav: 'lessons', l: 'prep' }]],
        ['البيئة والطبيعة', [{ t: 'اللام الشمسية والقمرية', nav: 'early' }]],
        ['التغذية والصحة', [{ t: 'التاء المفتوحة والمربوطة', nav: 'early' }]],
        ['التواصل', [{ t: 'الحال والمدود', nav: 'early' }]],
        ['الموروث الحضاري', [{ t: 'العدد والمعدود', nav: 'lessons', l: 'dual' }]]
      ]
    },
    { n: 3, title: 'السنة الثالثة', color: '#1565c0', bg: '#e9f2fd', mode: 'تصنيف موجّه',
      focus: 'قراءة وسرد منظم وبداية التصنيف الصريح (اسم / فعل / حرف).',
      units: [
        ['القيم الإنسانية', [{ t: 'الاسم والفعل والحرف', nav: 'irab' }]],
        ['الحياة الاجتماعية', [{ t: 'المذكر والمؤنث والجموع', nav: 'lessons', l: 'plural' }]],
        ['الهوية الوطنية', [{ t: 'الماضي والمضارع والأمر', nav: 'irab' }]],
        ['الطبيعة والبيئة', [{ t: 'الجملة الفعلية والاسمية', nav: 'lessons', l: 'nominal' }]],
        ['الصحة والرياضة', [{ t: 'المثنى وكان وأخواتها', nav: 'lessons', l: 'kana' }]],
        ['الحياة الثقافية', [{ t: 'الجار والمجرور', nav: 'lessons', l: 'prep' }]],
        ['عالم الابتكار والاختراع', [{ t: 'الصفة في الجملة', nav: 'lessons', l: 'naat' }]],
        ['الأسفار والرحلات', [{ t: 'مراجعة التراكيب', nav: 'playground' }]]
      ]
    },
    { n: 4, title: 'السنة الرابعة', color: '#6b41b3', bg: '#f1ebfc', mode: 'توسيع التحليل النحوي',
      focus: 'وصف وسرد وتوسيع التحليل النحوي (الفاعل، المفعول به، إنّ، كان).',
      units: [
        ['القيم الإنسانية', [{ t: 'أنواع الكلمة والفعل', nav: 'irab' }]],
        ['الحياة الاجتماعية', [{ t: 'تصريف الماضي مع المخاطب والغائب', nav: 'lessons', l: 'past' }, { t: 'الفاعل والمفعول به', nav: 'irab' }]],
        ['الهوية الوطنية', [{ t: 'الجملة الاسمية والصفة', nav: 'lessons', l: 'naat' }]],
        ['الطبيعة والبيئة', [{ t: 'حروف الجر والمضاف إليه', nav: 'lessons', l: 'prep' }]],
        ['الصحة والرياضة', [{ t: 'كان وأخواتها', nav: 'lessons', l: 'kana' }]],
        ['الحياة الثقافية', [{ t: 'إنّ وأخواتها والجموع', nav: 'lessons', l: 'inna' }]],
        ['الإبداع والابتكار', [{ t: 'علامات الرفع والنصب والجر', nav: 'lessons', l: 'dual' }]],
        ['الرحلات والأسفار', [{ t: 'جمع المذكر السالم', nav: 'lessons', l: 'plural' }]]
      ]
    },
    { n: 5, title: 'السنة الخامسة', color: '#b46908', bg: '#fff4df', mode: 'إعراب وتحويل صريح',
      focus: 'تفسير وحجاج وإعراب وتحويل (المجهول، المؤنث السالم، الأفعال الخمسة).',
      units: [
        ['القيم الإنسانية', [{ t: 'الجملة الفعلية وأركانها', nav: 'irab' }]],
        ['الحياة الاجتماعية والخدمات', [{ t: 'كان وإنّ والأفعال الخمسة', nav: 'lessons', l: 'inna' }]],
        ['الهوية الوطنية', [{ t: 'المبني للمجهول ونائب الفاعل', nav: 'lessons', l: 'passive' }]],
        ['التنمية المستدامة', [{ t: 'جمع المذكر السالم وإعرابه', nav: 'lessons', l: 'plural' }]],
        ['التغذية والصحة', [{ t: 'جمع المؤنث السالم والمثنى', nav: 'lessons', l: 'fpl' }]],
        ['عالم العلوم والاكتشاف', [{ t: 'تحويل الماضي للمجهول', nav: 'lessons', l: 'passive' }]],
        ['قصص وحكايات من التراث', [{ t: 'علامات الإعراب الأصلية والفرعية', nav: 'irab' }]],
        ['الأسفار والرحلات', [{ t: 'الجذر والمصدر', nav: 'lessons', l: 'root' }]]
      ]
    }
  ];
  let selGrade = 0;
  function renderGrades() {
    document.getElementById('gradeWorlds').innerHTML = gradesData.map((g, i) => `
      <button type="button" class="grade-world ${i === selGrade ? 'selected' : ''}" data-gi="${i}" style="--gw-color:${g.color};--gw-bg:${g.bg}">
        <span class="gw-badge">${g.n}</span>
        <strong style="font-size:0.95rem">${g.title}</strong>
        <small style="color:var(--muted);font-size:0.74rem">٨ مقاطع تعليمية</small>
      </button>
    `).join('');
    document.querySelectorAll('[data-gi]').forEach(b => b.addEventListener('click', () => { selGrade = Number(b.dataset.gi); renderGrades(); }));
    const g = gradesData[selGrade];
    document.getElementById('gwTitle').textContent = `${g.title} ابتدائي`;
    document.getElementById('gwFocus').textContent = g.focus;
    document.getElementById('gwModeBadge').textContent = g.mode;
    document.getElementById('chapterGrid').innerHTML = g.units.map(([uName, links], idx) => `
      <div class="chapter-card">
        <div class="chapter-head-row">
          <span class="ch-num">${idx + 1}</span>
          <strong style="font-size:0.98rem">${uName}</strong>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${links.map(lk => `<button type="button" class="lesson-link-chip" data-open="${lk.nav}" data-lid="${lk.l || ''}"><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#play"/></svg> ${lk.t}</button>`).join('')}
        </div>
      </div>
    `).join('');
    document.querySelectorAll('[data-open]').forEach(b => {
      b.addEventListener('click', () => {
        if (b.dataset.open === 'lessons' && b.dataset.lid) selectLesson(b.dataset.lid);
        navigate(b.dataset.open);
      });
    });
  }
  renderGrades();

  /* =========================================================
     G. VIEW 3: FLAGSHIP 10-STEP INTERACTIVE I'RAB LAB
     ========================================================= */
  const katabaSteps = [
    {
      q: 'ماذا حدث في هذه الجملة؟', look: 'اقرأ الجملة كاملةً', mood: 'happy',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '', cls: '', sub: '' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '', cls: '', sub: '' },
        { id: 'w2', text: 'الدَّرْسَ', role: '', cls: '', sub: '' }
      ],
      arrows: [], loupe: null, explain: 'هذه جملة فعلية كاملة وواضحة. اضغط <strong>«التالي»</strong> لنكتشف معاً وظيفة كل كلمةٍ فيها واحدةً بواحدة!'
    },
    {
      q: 'ما الكلمة التي تدلّ على حدثٍ؟', look: 'كلمة «كَتَبَ»', mood: 'look',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb spotlight show-end', sub: 'حدث في الماضي' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '', cls: 'dim', sub: '' },
        { id: 'w2', text: 'الدَّرْسَ', role: '', cls: 'dim', sub: '' }
      ],
      arrows: [], loupe: null,
      explain: 'كلمة <strong>«كَتَبَ»</strong> تدلّ على حدثٍ (الكتابة) وقع وانتهى في الزمن الماضي، لذلك فهي <strong>فعل ماضٍ</strong>!',
      why: 'الفعل هو الكلمة التي تدلّ على عملٍ مرتبطٍ بزمن (ماضٍ أو مضارع أو أمر).'
    },
    {
      q: 'مَنْ كَتَبَ؟', look: 'السهم من الفعل إلى «التِّلْمِيذُ»', mood: 'look',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb', sub: 'الحدث' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '● فاعل', cls: 'role-subj spotlight', sub: 'هو من قام بالفعل' },
        { id: 'w2', text: 'الدَّرْسَ', role: '', cls: 'dim', sub: '' }
      ],
      arrows: [{ from: '#w0', to: '#w1', label: 'مَنْ كَتَبَ؟', color: 'amber' }], loupe: null,
      explain: 'التلميذ هو الذي قام بفعل الكتابة، لذلك نسمّيه <strong>فاعلاً</strong>! شاهد السهم يربط الفعل بمن قام به.',
      why: 'نسأل دائماً قبل الفعل «مَنْ؟» فالجواب هو الفاعل.'
    },
    {
      q: 'ما حركة آخر الفاعل؟', look: 'العدسة المكبّرة للحرف الأخير (ذُ)', mood: 'look',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb dim', sub: '' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '● فاعل مرفوع', cls: 'role-subj spotlight show-end', sub: 'انظر إلى آخره' },
        { id: 'w2', text: 'الدَّرْسَ', role: '', cls: 'dim', sub: '' }
      ],
      arrows: [], loupe: { glyph: 'ذُ', title: 'ضَمَّة ظاهرة (ـُ)', desc: 'علامة الرفع الأصلية في الاسم المفرد.' },
      explain: 'نكبّر آخر الكلمة (مع بقاء الكلمة متّصلةً سليمةً!): الفاعل هنا اسم مفرد، وعلامة رفعه <strong>الضمّة الظاهرة</strong>.',
      why: 'الفاعل دائماً مرفوع! وبما أنّ «التلميذ» مفرد، تظهر الضمة فوق الذال.'
    },
    {
      q: 'ماذا كَتَبَ التِّلْمِيذُ؟', look: 'السهم نحو «الدَّرْسَ»', mood: 'look',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb', sub: 'الحدث' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '● فاعل مرفوع', cls: 'role-subj', sub: 'الفاعل' },
        { id: 'w2', text: 'الدَّرْسَ', role: '■ مفعول به', cls: 'role-obj spotlight', sub: 'وقع عليه الفعل' }
      ],
      arrows: [{ from: '#w0', to: '#w2', label: 'ماذا كتب؟', color: 'blue' }], loupe: null,
      explain: '<strong>«الدَّرْسَ»</strong> هو الشيء الذي وقع عليه فعل الكتابة، لذلك فهو <strong>مفعول به</strong>!',
      why: 'لنعرف المفعول به نسأل: «ماذا فعل الفاعل؟» ← كتب الدرسَ.'
    },
    {
      q: 'ما حركة آخر المفعول به؟', look: 'العدسة المكبّرة للحرف الأخير (سَ)', mood: 'look',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '', cls: 'dim', sub: '' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '', cls: 'dim', sub: '' },
        { id: 'w2', text: 'الدَّرْسَ', role: '■ مفعول به منصوب', cls: 'role-obj spotlight show-end', sub: 'انظر إلى آخره' }
      ],
      arrows: [], loupe: { glyph: 'سَ', title: 'فَتْحَة ظاهرة (ـَ)', desc: 'علامة النصب الأصلية في الاسم المفرد.' },
      explain: 'المفعول به يكون <strong>منصوباً</strong> دائماً، وعلامة نصبه هنا <strong>الفتحة الظاهرة</strong> فوق السين.',
      why: 'النصب يعني في الاسم المفرد أن تظهر فتحة في آخره.'
    },
    {
      q: 'الهيكل النحوي للجملة الفعلية', look: 'شجرة الجملة المترابطة', mood: 'happy',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb', sub: '' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '● فاعل مرفوع', cls: 'role-subj', sub: '' },
        { id: 'w2', text: 'الدَّرْسَ', role: '■ مفعول به منصوب', cls: 'role-obj', sub: '' }
      ],
      arrows: [], loupe: null,
      tree: [
        { word: 'كَتَبَ', role: 'فعل ماضٍ', c: 'مبني على الفتح', color: 'var(--c-verb)' },
        { word: 'التِّلْمِيذُ', role: 'فاعل', c: 'مرفوع بالضمة', color: 'var(--c-subj)' },
        { word: 'الدَّرْسَ', role: 'مفعول به', c: 'منصوب بالفتحة', color: 'var(--c-obj)' }
      ],
      explain: 'انظر كيف تتكوّن الجملة الفعلية من ثلاثة أركان واضحة متصلة ببعضها!'
    },
    {
      q: 'بناء الإعراب الكامل قطعةً قطعة', look: 'أسطر الإعراب الثلاثة', mood: 'cheer',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb', sub: '' },
        { id: 'w1', text: 'التِّلْمِيذُ', role: '● فاعل', cls: 'role-subj', sub: '' },
        { id: 'w2', text: 'الدَّرْسَ', role: '■ مفعول به', cls: 'role-obj', sub: '' }
      ],
      arrows: [], loupe: null,
      rows: [
        { w: 'كَتَبَ', border: 'var(--c-verb)', parts: ['فعل ماضٍ', 'مبني', 'على الفتح'] },
        { w: 'التِّلْمِيذُ', border: 'var(--c-subj)', parts: ['فاعل', 'مرفوع', 'وعلامة رفعه الضمة الظاهرة على آخره'] },
        { w: 'الدَّرْسَ', border: 'var(--c-obj)', parts: ['مفعول به', 'منصوب', 'وعلامة نصبه الفتحة الظاهرة على آخره'] }
      ],
      explain: 'الآن نجمع كل ما اكتشفناه في صياغة إعراب كاملة وسهلة الفهم!'
    },
    {
      q: 'ماذا لو صار الفاعلُ اثنين (مثنى)؟', look: '«التِّلْمِيذَانِ» — تغيّرت العلامة وبقي الدور!', mood: 'cheer',
      words: [
        { id: 'w0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb', sub: 'لم يتغيّر الفعل!' },
        { id: 'w1', text: 'التِّلْمِيذَانِ', role: '● فاعل مرفوع', cls: 'role-subj spotlight show-end', sub: 'الألف بدل الضمة!' },
        { id: 'w2', text: 'الدَّرْسَ', role: '■ مفعول به منصوب', cls: 'role-obj', sub: 'لم يتغيّر!' }
      ],
      arrows: [{ from: '#w0', to: '#w1', label: 'ما زال فاعلاً!', color: 'amber' }],
      loupe: { glyph: 'انِ', title: 'الألف (علامة رفع المثنى)', desc: 'بقي الدور «فاعل مرفوع»، وتبدّلت العلامة فقط!' },
      explain: '<strong>أهم فكرة في النحو!</strong> الفاعل هنا ما زال <strong>فاعلاً مرفوعاً</strong>، لكن لأنّه صار <strong>مثنى</strong> تحوّلت علامة رفعه من <strong>الضمة</strong> إلى <strong>الألف</strong>!',
      why: 'الوظيفة النحوية شيء ثابت (من فعل؟)، أما علامة الإعراب فتتبع نوع الاسم (مفرد / مثنى / جمع).'
    }
  ];

  const inna2Steps = [
    {
      q: 'جملة غنية بالعلامات الفرعية!', look: 'اقرأ الجملة كاملةً', mood: 'happy',
      words: [
        { id: 'w0', text: 'إِنَّ', role: '', cls: '', sub: '' },
        { id: 'w1', text: 'الطَّالِبَيْنِ', role: '', cls: '', sub: '' },
        { id: 'w2', text: 'لَنْ', role: '', cls: '', sub: '' },
        { id: 'w3', text: 'يُهْمِلَا', role: '', cls: '', sub: '' },
        { id: 'w4', text: 'وَاجِبَاتِهِمَا', role: '', cls: '', sub: '' }
      ],
      arrows: [], loupe: null, explain: 'في هذه الجملة ثلاث علامات فرعية رائعة! لنكتشفها خطوةً بخطوة.'
    },
    {
      q: 'ماذا تفعل «إِنَّ»؟', look: 'السهم من «إِنَّ» إلى «الطَّالِبَيْنِ»', mood: 'look',
      words: [
        { id: 'w0', text: 'إِنَّ', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> حرف توكيد ونصب', cls: 'role-part spotlight', sub: 'ناسخ' },
        { id: 'w1', text: 'الطَّالِبَيْنِ', role: '● اسم إنّ منصوب', cls: 'role-subj spotlight show-end', sub: 'مثنى!' },
        { id: 'w2', text: 'لَنْ', role: '', cls: 'dim', sub: '' },
        { id: 'w3', text: 'يُهْمِلَا', role: '', cls: 'dim', sub: '' },
        { id: 'w4', text: 'وَاجِبَاتِهِمَا', role: '', cls: 'dim', sub: '' }
      ],
      arrows: [{ from: '#w0', to: '#w1', label: 'تنصب اسمها!', color: 'amber' }],
      loupe: { glyph: 'يْنِ', title: 'الياء (علامة نصب المثنى)', desc: 'فُتح ما قبل الياء لأنّه مثنى (اثنان)!' },
      explain: '<strong>«الطَّالِبَيْنِ»</strong> اسم إنّ منصوب، ولأنّه <strong>مثنى</strong> فعلامة نصبه <strong>الياء</strong> لا الفتحة!',
      why: 'انتبه: المثنى يُنصب بالياء المفتوح ما قبلها (ـَيْنِ).'
    },
    {
      q: 'أين ذهبت نون «يُهْمِلَانِ»؟', look: 'السهم من «لَنْ» إلى «يُهْمِلَا»', mood: 'look',
      words: [
        { id: 'w0', text: 'إِنَّ', role: '', cls: 'dim', sub: '' },
        { id: 'w1', text: 'الطَّالِبَيْنِ', role: '', cls: 'dim', sub: '' },
        { id: 'w2', text: 'لَنْ', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> أداة نصب', cls: 'role-part spotlight', sub: 'نفي المستقبل' },
        { id: 'w3', text: 'يُهْمِلَا', role: '▲ مضارع منصوب', cls: 'role-verb spotlight show-end', sub: 'الأفعال الخمسة' },
        { id: 'w4', text: 'وَاجِبَاتِهِمَا', role: '', cls: 'dim', sub: '' }
      ],
      arrows: [{ from: '#w2', to: '#w3', label: 'حذفت النون!', color: 'red' }],
      loupe: { glyph: 'لَا', title: 'حذف النون (كان: يهملانِ)', desc: 'الأفعال الخمسة تُنصب بحذف النون، وألف الاثنين فاعل!' },
      explain: 'سبقت «لَنْ» الفعل المضارع <strong>يُهْمِلَانِ</strong> فحُذفت نونه وأصبح <strong>«يُهْمِلَا»</strong>!',
      why: 'ألف الاثنين ضمير متصل في محل رفع فاعل — فلا نضيف فاعلاً مستتراً.'
    },
    {
      q: 'لماذا تحت «وَاجِبَاتِ» كسرة وهي مفعول به؟', look: 'الكسرة نيابةً عن الفتحة!', mood: 'cheer',
      words: [
        { id: 'w0', text: 'إِنَّ', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> ناسخ', cls: 'role-part dim', sub: '' },
        { id: 'w1', text: 'الطَّالِبَيْنِ', role: '● اسم إنّ', cls: 'role-subj dim', sub: '' },
        { id: 'w2', text: 'لَنْ', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> نصب', cls: 'role-part dim', sub: '' },
        { id: 'w3', text: 'يُهْمِلَا', role: '▲ مضارع منصوب', cls: 'role-verb', sub: 'ماذا يهملا؟' },
        { id: 'w4', text: 'وَاجِبَاتِهِمَا', role: '■ مفعول به + مضاف إليه', cls: 'role-obj spotlight show-end', sub: 'وَاجِبَاتِ + هِمَا' }
      ],
      arrows: [{ from: '#w3', to: '#w4', label: 'مفعول به!', color: 'blue' }],
      loupe: { glyph: 'تِ', title: 'الكسرة نيابةً عن الفتحة!', desc: 'جمع المؤنث السالم يُنصب بالكسرة!' },
      explain: '<strong>«وَاجِبَاتِ»</strong> جمع مؤنث سالم وقع مفعولاً به منصوباً، وعلامة نصبه <strong>الكسرة نيابةً عن الفتحة</strong>! والضمير <strong>«هِمَا»</strong> مضاف إليه يعود على الطالبَين.',
      why: 'قاعدة مهمة جداً: جمع المؤنث السالم لا يقبل الفتحة أبداً في النصب، بل يأخذ الكسرة!'
    }
  ];

  const irabSents = { kataba: katabaSteps, inna2: inna2Steps };
  let curSentKey = 'kataba';
  let irabIdx = 0;
  let irabShowWhy = false;

  function drawIrabArrows() {
    const s = irabSents[curSentKey][irabIdx];
    renderCurvedArrows(document.getElementById('irabSvg'), document.getElementById('irabCanvas'), s.arrows || []);
  }
  function renderIrabStage() {
    const steps = irabSents[curSentKey];
    const s = steps[irabIdx];
    const qEl = document.getElementById('irabQuestion');
    qEl.hidden = !s.q;
    qEl.textContent = s.q || '';

    document.getElementById('irabTrack').innerHTML = s.words.map(w => `
      <div class="wtile ${w.cls}" id="${w.id}">
        <span class="w-text">${w.text}</span>
        <span class="ending-underline"></span>
        <span class="w-badge ${w.role ? 'show' : ''}">${w.role || ' '}</span>
        <span class="w-sub">${w.sub || ''}</span>
      </div>
    `).join('');

    const extra = document.getElementById('irabExtra');
    let extraHTML = '';
    if (s.loupe) {
      extraHTML += `<div class="loupe-tray"><div class="loupe">
        <div class="loupe-circle">${s.loupe.glyph}</div>
        <div class="loupe-info"><strong>${s.loupe.title}</strong><span>${s.loupe.desc}</span></div>
      </div></div>`;
    }
    if (s.tree) {
      extraHTML += `<div style="display:flex;flex-direction:column;align-items:center;width:100%;margin-top:6px">
        <div class="tree-root-pill">جملة فعلية</div>
        <div class="tree-board">${s.tree.map(n => `
          <div class="tree-node" style="border-color:${n.color}">
            <div class="tn-word" style="color:${n.color}">${n.word}</div>
            <span class="tn-role" style="color:${n.color}">${n.role}</span>
            <span class="tn-case">${n.c}</span>
          </div>`).join('')}
        </div></div>`;
    }
    if (s.rows) {
      extraHTML += `<div class="irab-rows">${s.rows.map(r => `
        <div class="irab-row" style="border-right-color:${r.border}">
          <strong class="ir-w">${r.w}</strong>
          ${r.parts.map((p, pi) => `<span class="irab-piece ${pi === r.parts.length - 1 ? 'hl' : ''}">${p}</span>`).join('')}
        </div>`).join('')}</div>`;
    }
    extra.innerHTML = extraHTML;

    renderCoach(document.getElementById('irabCoach'), document.getElementById('irabFooter'), steps, irabIdx, {
      go(i) { irabIdx = i; irabShowWhy = false; renderIrabStage(); },
      act(a) {
        if (a === 'next' && irabIdx < steps.length - 1) {
          irabIdx++; irabShowWhy = false;
          if (irabIdx === steps.length - 1) addStar('irab_' + curSentKey, true);
        } else if (a === 'prev' && irabIdx > 0) { irabIdx--; irabShowWhy = false; }
        else if (a === 'restart') { irabIdx = 0; irabShowWhy = false; }
        else if (a === 'why') { irabShowWhy = !irabShowWhy; }
        renderIrabStage();
      }
    }, irabShowWhy);

    requestAnimationFrame(drawIrabArrows);
  }
  document.querySelectorAll('[data-sent]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sent]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      curSentKey = btn.dataset.sent;
      irabIdx = 0; irabShowWhy = false;
      renderIrabStage();
    });
  });
  document.getElementById('toggleSkelBtn').addEventListener('click', () => {
    document.getElementById('irabSkelSection').scrollIntoView({ behavior: 'smooth' });
  });

  /* Interactive I'rab Skeleton (Smart Partial-Credit Feedback!) */
  const skelSpecs = {
    tilmidh: {
      word: 'التِّلْمِيذُ', sent: 'كَتَبَ التِّلْمِيذُ الدَّرْسَ',
      fields: [
        { k: 'role', label: 'الوظيفة النحوية', opts: ['فاعل', 'مفعول به', 'مبتدأ'], ans: 'فاعل', prefill: true },
        { k: 'state', label: 'الحالة الإعرابية', opts: ['مرفوع', 'منصوب', 'مجرور'], ans: 'مرفوع', prefill: false },
        { k: 'marker', label: 'علامة الإعراب', opts: ['الضمة', 'الفتحة', 'الألف', 'الكسرة'], ans: 'الضمة', prefill: false },
        { k: 'reason', label: 'سبب العلامة', opts: ['اسم مفرد', 'مثنى', 'جمع مؤنث سالم'], ans: 'اسم مفرد', prefill: true }
      ],
      hint: 'اسأل: مَنْ كتب؟ ثم انظر إلى عدد التلاميذ (واحد مفرد!).'
    },
    tilmidhan: {
      word: 'التِّلْمِيذَانِ', sent: 'كَتَبَ التِّلْمِيذَانِ الدَّرْسَ',
      fields: [
        { k: 'role', label: 'الوظيفة النحوية', opts: ['فاعل', 'مفعول به', 'خبر'], ans: 'فاعل', prefill: true },
        { k: 'state', label: 'الحالة الإعرابية', opts: ['مرفوع', 'منصوب', 'مجرور'], ans: 'مرفوع', prefill: false },
        { k: 'marker', label: 'علامة الإعراب', opts: ['الضمة', 'الألف', 'الياء', 'الواو'], ans: 'الألف', prefill: false },
        { k: 'reason', label: 'سبب العلامة', opts: ['مثنى', 'اسم مفرد', 'جمع مذكر سالم'], ans: 'مثنى', prefill: false }
      ],
      hint: 'بقي الفاعل فاعلاً مرفوعاً — لكن كم تلميذاً كتب الدرس؟ اثنان!'
    },
    dars: {
      word: 'الدَّرْسَ', sent: 'كَتَبَ التِّلْمِيذُ الدَّرْسَ',
      fields: [
        { k: 'role', label: 'الوظيفة النحوية', opts: ['فاعل', 'مفعول به', 'مضاف إليه'], ans: 'مفعول به', prefill: false },
        { k: 'state', label: 'الحالة الإعرابية', opts: ['مرفوع', 'منصوب', 'مجرور'], ans: 'منصوب', prefill: true },
        { k: 'marker', label: 'علامة الإعراب', opts: ['الفتحة', 'الضمة', 'الكسرة', 'الياء'], ans: 'الفتحة', prefill: false },
        { k: 'reason', label: 'سبب العلامة', opts: ['اسم مفرد', 'مثنى', 'جمع مؤنث سالم'], ans: 'اسم مفرد', prefill: true }
      ],
      hint: 'اسأل: ماذا كتب التلميذ؟ وانظر إلى الحرف الأخير «سَ».'
    },
    wajibat: {
      word: 'وَاجِبَاتِ', sent: 'لَنْ يُهْمِلَا وَاجِبَاتِهِمَا',
      fields: [
        { k: 'role', label: 'الوظيفة النحوية', opts: ['مفعول به', 'فاعل', 'مجرور'], ans: 'مفعول به', prefill: true },
        { k: 'state', label: 'الحالة الإعرابية', opts: ['منصوب', 'مرفوع', 'مجرور'], ans: 'منصوب', prefill: false },
        { k: 'marker', label: 'علامة الإعراب', opts: ['الكسرة', 'الفتحة', 'الياء'], ans: 'الكسرة', prefill: false },
        { k: 'reason', label: 'سبب العلامة', opts: ['جمع مؤنث سالم', 'اسم مفرد', 'مثنى'], ans: 'جمع مؤنث سالم', prefill: false }
      ],
      hint: 'انتبه للفخ الشهير! جمع المؤنث السالم لا يقبل الفتحة أبداً في النصب.'
    }
  };
  let skMode = 'assist';
  let skWord = 'tilmidh';
  let skPicks = {};

  function initSkel() {
    skPicks = {};
    const spec = skelSpecs[skWord];
    spec.fields.forEach(f => {
      if (skMode === 'assist' && f.prefill) skPicks[f.k] = f.ans;
    });
    document.getElementById('skelFb').innerHTML = '';
    renderSkel();
  }
  function renderSkel(checked = false) {
    const spec = skelSpecs[skWord];
    let html = `<div style="margin-bottom:10px;text-align:center">
      <span style="font-size:0.84rem;color:var(--muted)">في جملة: «${spec.sent}» — نحلّل كلمة </span>
      <strong style="font-family:var(--font-script);font-size:1.45rem;color:var(--brand)">${spec.word}</strong>
    </div>`;
    spec.fields.forEach(f => {
      const locked = skMode === 'assist' && f.prefill;
      html += `<div class="skel-row"><div class="skel-label">${f.label}</div><div class="skel-opts">`;
      if (locked) {
        html += `<span class="skel-locked"><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#check"/></svg> ${f.ans} (مُعطاة)</span>`;
      } else {
        f.opts.forEach(o => {
          let cls = skPicks[f.k] === o ? 'picked' : '';
          if (checked && skPicks[f.k] === o) cls = (o === f.ans ? 'ok' : 'bad');
          html += `<button type="button" class="skel-opt ${cls}" data-sf="${f.k}" data-sv="${o}">${o}</button>`;
        });
      }
      html += `</div></div>`;
    });
    html += `<div class="skel-chain">
      <span>${spec.word}</span><span>←</span>
      <span style="color:var(--c-subj)">${skPicks.role || '؟'}</span><span>←</span>
      <span style="color:var(--c-pred)">${skPicks.state || '؟'}</span><span>←</span>
      <span style="color:var(--c-mark)">${skPicks.marker || '؟'}</span>
      <span style="color:var(--muted);font-size:0.78rem">(${skPicks.reason || '؟'})</span>
    </div>`;
    document.getElementById('skelBody').innerHTML = html;
    document.querySelectorAll('[data-sf]').forEach(btn => {
      btn.addEventListener('click', () => {
        skPicks[btn.dataset.sf] = btn.dataset.sv;
        document.getElementById('skelFb').innerHTML = '';
        renderSkel(false);
      });
    });
  }
  document.querySelectorAll('[data-skmode]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-skmode]').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); skMode = b.dataset.skmode; initSkel();
  }));
  document.getElementById('skelWordSel').addEventListener('change', e => { skWord = e.target.value; initSkel(); });
  document.getElementById('skelResetBtn').addEventListener('click', initSkel);
  document.getElementById('skelHintBtn').addEventListener('click', () => {
    document.getElementById('skelFb').innerHTML = `<div class="fb-box hint"><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#bulb"/></svg> تلميح: ${skelSpecs[skWord].hint}</div>`;
  });
  document.getElementById('skelCheckBtn').addEventListener('click', () => {
    const spec = skelSpecs[skWord];
    const right = [], wrong = [];
    spec.fields.forEach(f => {
      if (skPicks[f.k] === f.ans) right.push(f.label);
      else wrong.push(`${f.label} (اخترتَ «${skPicks[f.k] || 'فراغ'}» والصواب «${f.ans}»)`);
    });
    renderSkel(true);
    const fb = document.getElementById('skelFb');
    if (wrong.length === 0) {
      addStar('skel_' + skWord, false);
      fb.innerHTML = `<div class="fb-box ok"><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#trophy"/></svg> أحسنت يا بطل! أصبتَ في كلّ الحقول لكلمة «${spec.word}» وربطتَ الوظيفة بالعلامة والسبب!</div>`;
    } else {
      fb.innerHTML = `<div class="fb-box bad">
        ${right.length ? `<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#check"/></svg> <strong>حافظنا على إجاباتك الصحيحة:</strong> ${right.join('، ')}.<br>` : ''}
        <svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#search"/></svg> <strong>راجع هذا الجزء فقط:</strong> ${wrong.join(' · ')}.
      </div>`;
    }
  });
  initSkel();

  /* =========================================================
     H. VIEW 4: 8 DEEPLY ANIMATED REFERENCE LESSONS
     ========================================================= */
  const lessons = {
    past: {
      title: 'تصريف الماضي مع المخاطب والغائب', grades: 'السنة الرابعة',
      rule: 'الفعل الماضي يتغيّر آخره بحسب الضمير: هُوَ كَتَبَ، هِيَ كَتَبَتْ، أَنْتَ كَتَبْتَ، أَنْتِ كَتَبْتِ. انتبه إلى التاء: تاء التأنيث الساكنة مع «هي»، وتاء الفاعل المتحركة مع «أنتَ/أنتِ».',
      steps: [
        {banner:'شاهد الفعل قبل التحويل',look:'الضمير هو الذي يحدد الصيغة',mood:'happy',words:[{id:'p0',text:'هُوَ',role:'غائب مذكر',cls:'role-topic'},{id:'p1',text:'كَتَبَ',role:'فعل ماضٍ',cls:'role-verb'}],explain:'نقول: <strong>هُوَ كَتَبَ</strong>. نتحدث عن شخص غير حاضر معنا. لاحظ آخر الفعل: بَ.'},
        {banner:'نحوّل من «هو» إلى «هي»',look:'ظهرت تاء التأنيث الساكنة',mood:'look',words:[{id:'p0',text:'هِيَ',role:'غائبة مؤنثة',cls:'role-topic spotlight'},{id:'p1',text:'كَتَبَتْ',role:'تاء التأنيث الساكنة',cls:'role-verb spotlight show-end'}],explain:'عندما يصبح الضمير <strong>هي</strong> نقول <strong>كَتَبَتْ</strong>. أضفنا تاءً ساكنة في نهاية الفعل.',why:'تاء التأنيث الساكنة لا تدل على الفاعل بنفسها؛ الفاعل هنا ضمير مستتر تقديره «هي».'},
        {banner:'نخاطب ولداً: «أنتَ»',look:'التاء هنا تاء الفاعل',mood:'look',words:[{id:'p0',text:'أَنْتَ',role:'مخاطب مذكر',cls:'role-topic spotlight'},{id:'p1',text:'كَتَبْتَ',role:'تاء الفاعل المفتوحة',cls:'role-verb spotlight show-end'}],explain:'نقول <strong>أَنْتَ كَتَبْتَ</strong>. انتقلت السكون إلى الباء، وأصبحت التاء متحركة بالفتحة.',why:'التاء في «كَتَبْتَ» ضمير متصل مبني في محل رفع فاعل.'},
        {banner:'نخاطب بنتاً: «أنتِ»',look:'تغيّرت حركة التاء فقط',mood:'look',words:[{id:'p0',text:'أَنْتِ',role:'مخاطبة مؤنثة',cls:'role-topic spotlight'},{id:'p1',text:'كَتَبْتِ',role:'تاء الفاعل المكسورة',cls:'role-verb spotlight show-end'}],explain:'نقول <strong>أَنْتِ كَتَبْتِ</strong>. الفرق بين كَتَبْتَ وكَتَبْتِ هو حركة التاء: فتحة للمذكر وكسرة للمؤنث.'},
        {banner:'تحدّي المقارنة: من قام بالكتابة؟',look:'اقرأ الضمير ثم نهاية الفعل',mood:'think',words:[{id:'p0',text:'هُوَ كَتَبَ',role:'غائب مذكر',cls:'role-topic'},{id:'p1',text:'هِيَ كَتَبَتْ',role:'غائبة مؤنثة',cls:'role-pred spotlight'}],explain:'قارن الصيغتين. في «كَتَبَتْ» تاء التأنيث ساكنة، أما «كَتَبْتَ/كَتَبْتِ» فتاؤهما تاء الفاعل. جرّب تغيير الضمير بنفسك في التمرين أدناه.'},
        {banner:'ملخص الدرس',look:'أربع صيغ، أربعة ضمائر',mood:'cheer',words:[{id:'p0',text:'كَتَبَ',role:'هُوَ',cls:'role-verb'},{id:'p1',text:'كَتَبَتْ',role:'هِيَ',cls:'role-pred'},{id:'p2',text:'كَتَبْتَ',role:'أَنْتَ',cls:'role-topic'},{id:'p3',text:'كَتَبْتِ',role:'أَنْتِ',cls:'role-part'}],explain:'أحسنت! اقرأ كل صيغة بصوت عالٍ، ثم انتقل إلى التمرين التفاعلي أسفل الدرس.'}
      ]
    },
    nominal: {
      title: 'الجملة الاسمية (المبتدأ والخبر)', grades: 'س١ – س٤',
      rule: 'تتكون الجملة الاسمية من ركنين أساسيين: <strong>المبتدأ</strong> (نبدأ به الجملة) و<strong>الخبر</strong> (يُتمّ المعنى). كلاهما مرفوع!',
      steps: [
        { banner: 'نبدأ بجملة اسمية كاملة', look: 'الركنان معاً', mood: 'happy',
          words: [{ id: 'n0', text: 'الطَّالِبُ', role: '◆ مبتدأ مرفوع', cls: 'role-topic' }, { id: 'n1', text: 'مُجْتَهِدٌ', role: '◈ خبر مرفوع', cls: 'role-pred' }],
          explain: '<strong>«الطَّالِبُ مُجْتَهِدٌ»</strong> جملة اسمية كاملة: المبتدأ أخبرنا عمّن نتحدّث، والخبر أتمّ الفائدة.' },
        { banner: 'ماذا يحدث لو حذفنا الخبر؟', look: 'المعنى صار ناقصاً!', mood: 'think',
          words: [{ id: 'n0', text: 'الطَّالِبُ', role: '◆ مبتدأ فقط…', cls: 'role-topic spotlight' }, { id: 'n1', text: 'مُجْتَهِدٌ', role: '', cls: 'removed' }],
          explain: 'انظر! عندما اختفى الخبر بقينا نتساءل: <em>ما به الطالب؟</em> الجملة لم تعد مفيدة!' ,
          why: 'الخبر هو الذي يحمل المعلومة الجديدة التي تُكمل المعنى.' },
        { banner: 'نُعيد الخبر فيكتمل المعنى!', look: 'الضمتان على الركنين', mood: 'cheer',
          words: [{ id: 'n0', text: 'الطَّالِبُ', role: '◆ مبتدأ مرفوع (ـُ)', cls: 'role-topic show-end' }, { id: 'n1', text: 'مُجْتَهِدٌ', role: '◈ خبر مرفوع (ـٌ)', cls: 'role-pred spotlight show-end' }],
          arrows: [{ from: '#n0', to: '#n1', label: 'يُتمّ المعنى', color: 'amber' }],
          explain: 'بعودة <strong>«مُجْتَهِدٌ»</strong> عاد المعنى تامّاً! وتذكّر: الاثنان هنا مرفوعان بالضمة.' }
      ]
    },
    kana: {
      title: 'كان وأخواتها', grades: 'س١ – س٥',
      rule: 'تدخل <strong>كان وأخواتها</strong> على الجملة الاسمية: تبقى <strong>اسمها مرفوعاً</strong> وتجعل <strong>خبرها منصوباً</strong>!',
      steps: [
        { banner: 'الجملة الاسمية قبل دخول «كَانَ»', look: 'كلاهما مرفوع', mood: 'happy',
          words: [{ id: 'k0', text: 'الطَّالِبُ', role: '◆ مبتدأ مرفوع', cls: 'role-topic' }, { id: 'k1', text: 'مُجْتَهِدٌ', role: '◈ خبر مرفوع', cls: 'role-pred show-end' }],
          explain: 'في الأصل: <strong>الطَّالِبُ</strong> مبتدأ مرفوع، و<strong>مُجْتَهِدٌ</strong> خبر مرفوع بالضمة.' },
        { banner: 'دخول «كَانَ» على الجملة!', look: 'راقب الخبر «مُجْتَهِداً»!', mood: 'look',
          words: [
            { id: 'kp', text: 'كَانَ', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> فعل ماضٍ ناقص', cls: 'role-part spotlight' },
            { id: 'k0', text: 'الطَّالِبُ', role: '◆ اسم كان مرفوع', cls: 'role-topic' },
            { id: 'k1', text: 'مُجْتَهِدًا', role: '◈ خبر كان منصوب!', cls: 'role-pred spotlight show-end' }
          ],
          arrows: [{ from: '#kp', to: '#k1', label: 'ينصب الخبر!', color: 'red' }],
          loupe: { glyph: 'دًا', title: 'من الضمّ (دٌ) ← الفتح (دًا)', desc: 'دخلت «كانَ» فنصبت الخبر فقط وبقي المبتدأ مرفوعاً!' },
          explain: 'تحوّلت الجملة إلى <strong>«كَانَ الطَّالِبُ مُجْتَهِدًا»</strong>! بقي <strong>الطَّالِبُ</strong> مرفوعاً وتغيّر الخبر إلى منصوب.',
          why: 'كان وأخواتها (صار، أصبح، ظلّ، ليس…) ترفع الاسم وتنصب الخبر.' },
        { banner: 'نزيل «كَانَ» فتعود الجملة لأصلها!', look: 'عاد «مُجْتَهِدٌ» مرفوعاً', mood: 'cheer',
          words: [{ id: 'k0', text: 'الطَّالِبُ', role: '◆ مبتدأ مرفوع', cls: 'role-topic' }, { id: 'k1', text: 'مُجْتَهِدٌ', role: '◈ خبر مرفوع', cls: 'role-pred spotlight show-end' }],
          explain: 'بمجرّد إزالة «كَانَ»، يعود الخبر إلى الضمّ فوراً! جرّب ذلك بنفسك في مختبر الجمل.' }
      ]
    },
    inna: {
      title: 'إنّ وأخواتها (ومقارنة مع كان)', grades: 'س٤ – س٥',
      rule: '<strong>إنّ وأخواتها</strong> عكس «كانَ»! تنصب <strong>اسمها</strong> وترفع <strong>خبرها</strong>.',
      steps: [
        { banner: 'قبل دخول «إِنَّ»', look: 'الطَّالِبُ مرفوع بالضمة', mood: 'happy',
          words: [{ id: 'i0', text: 'الطَّالِبُ', role: '◆ مبتدأ مرفوع', cls: 'role-topic show-end' }, { id: 'i1', text: 'مُجْتَهِدٌ', role: '◈ خبر مرفوع', cls: 'role-pred' }],
          explain: 'نفس الجملة الأصلية: <strong>الطَّالِبُ مُجْتَهِدٌ</strong>.' },
        { banner: 'دخول «إِنَّ» للتوكيد!', look: 'هذه المرّة تغيّر الاسم الأول!', mood: 'look',
          words: [
            { id: 'ip', text: 'إِنَّ', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> حرف ناسخ', cls: 'role-part spotlight' },
            { id: 'i0', text: 'الطَّالِبَ', role: '◆ اسم إنّ منصوب!', cls: 'role-topic spotlight show-end' },
            { id: 'i1', text: 'مُجْتَهِدٌ', role: '◈ خبر إنّ مرفوع', cls: 'role-pred' }
          ],
          arrows: [{ from: '#ip', to: '#i0', label: 'تنصب اسمها!', color: 'red' }],
          loupe: { glyph: 'بَ', title: 'من الضمة (بُ) ← الفتحة (بَ)', desc: '«إِنَّ» عكس «كَانَ»: تنصب الاسم الأوّل وتترك الخبر مرفوعاً!' },
          explain: 'صارت: <strong>«إِنَّ الطَّالِبَ مُجْتَهِدٌ»</strong>! راقب الفرق مع كانَ:<br><strong>كَانَ</strong> الطَّالِبُ مُجْتَهِدًا &nbsp;|&nbsp; <strong>إِنَّ</strong> الطَّالِبَ مُجْتَهِدٌ.' }
      ]
    },
    prep: {
      title: 'حروف الجر', grades: 'س٢ – س٥',
      rule: 'حرف الجر يدخل على <strong>الاسم فقط</strong> فيجعله مجروراً (وعلامة جرّ المفرد الكسرة).',
      steps: [
        { banner: 'اسم وحده قبل حرف الجر', look: 'الْـبَيْتُ (ضمة)', mood: 'happy',
          words: [{ id: 'p1', text: 'الْبَيْتُ', role: 'اسم مرفوع', cls: 'role-topic show-end' }],
          explain: 'كلمة <strong>«الْبَيْتُ»</strong> وحدها مرفوعة بالضمة.' },
        { banner: 'أدخلنا حرف الجر «فِي»!', look: 'الكسرة ظهرت تحت التاء (تِ)', mood: 'look',
          words: [
            { id: 'p0', text: 'فِي', role: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> حرف جر', cls: 'role-part spotlight' },
            { id: 'p1', text: 'الْبَيْتِ', role: 'اسم مجرور بـ«فِي»', cls: 'role-topic spotlight show-end' }
          ],
          arrows: [{ from: '#p0', to: '#p1', label: 'يجرّ الاسم!', color: 'amber' }],
          loupe: { glyph: 'تِ', title: 'ضمة (تُ) ← كسرة (تِ)', desc: 'كل اسمٍ بعد حرف الجر يصبح مجروراً!' },
          explain: 'حرف الجر <strong>«فِي»</strong> سحب الحركة من الضمّة إلى <strong>الكسرة</strong>: <strong>«فِي الْبَيْتِ»</strong>!',
          why: 'حروف الجر المشهورة: مِن، إلى، عَن، على، فِي، الباء، الكاف، اللام.' }
      ]
    },
    dual: {
      title: 'المثنى (الرفع والنصب والجر)', grades: 'س٣ – س٥',
      rule: 'المثنى ما دلّ على اثنين: يُرفع <strong>بالألف (ـانِ)</strong>، ويُنصب ويُجرّ <strong>بالياء (ـَيْنِ)</strong>.',
      steps: [
        { banner: 'مفرد ← مثنى مرفوع', look: 'زيادة الألف والنون (ـانِ)', mood: 'happy',
          words: [{ id: 'd0', text: 'تِلْمِيذٌ', role: 'مفرد', cls: 'dim' }, { id: 'd1', text: 'تِلْمِيذَانِ', role: '● مثنى مرفوع بالألف', cls: 'role-subj spotlight show-end' }],
          explain: 'في الرفع نقول: <strong>«جاءَ تِلْمِيذَانِ»</strong> — العلامة هي <strong>الألف</strong>.' },
        { banner: 'مثنى منصوب أو مجرور!', look: 'تحوّلت الألف إلى ياء (ـَيْنِ)', mood: 'look',
          words: [{ id: 'd1', text: 'تِلْمِيذَانِ', role: 'في الرفع', cls: 'dim' }, { id: 'd2', text: 'تِلْمِيذَيْنِ', role: '■ مثنى منصوب/مجرور بالياء', cls: 'role-obj spotlight show-end' }],
          loupe: { glyph: 'يْنِ', title: 'ياء مفتوح ما قبلها', desc: 'رأيتُ تِلْمِيذَيْنِ · سلّمتُ على تِلْمِيذَيْنِ' },
          explain: 'في النصب والجر نستبدل الألف بالياء: <strong>«تِلْمِيذَيْنِ»</strong>!' }
      ]
    },
    plural: {
      title: 'جمع المذكر السالم', grades: 'س٣ – س٥',
      rule: 'يدل على أكثر من اثنين بزيادة <strong>ونَ</strong> في الرفع أو <strong>ينَ</strong> في النصب والجر (مكسور ما قبل الياء!).',
      steps: [
        { banner: 'المفرد ← جمع المذكر المرفوع', look: 'بقي أصل الكلمة سالماً!', mood: 'happy',
          words: [{ id: 'm0', text: 'مُعَلِّمٌ', role: 'مفرد', cls: 'dim' }, { id: 'm1', text: 'مُعَلِّمُونَ', role: '● مرفوع بالواو', cls: 'role-subj spotlight show-end' }],
          explain: 'حضرَ <strong>الْمُعَلِّمُونَ</strong> — علامة الرفع هي <strong>الواو</strong>.' },
        { banner: 'النصب والجر بالياء', look: 'انتبه للكسر قبل الياء (ـِينَ)', mood: 'look',
          words: [{ id: 'm1', text: 'مُعَلِّمُونَ', role: 'رفع بالواو', cls: 'dim' }, { id: 'm2', text: 'مُعَلِّمِينَ', role: '■ نصب/جر بالياء', cls: 'role-obj spotlight show-end' }],
          loupe: { glyph: 'ِينَ', title: 'ياء مكسور ما قبلها!', desc: 'الفرق عن المثنى: مُعَلِّمَيْنِ (مثنى) ≠ مُعَلِّمِينَ (جمع)!' },
          explain: 'شكرتُ <strong>الْمُعَلِّمِينَ</strong> · تحدّثتُ مع <strong>الْمُعَلِّمِينَ</strong>!' }
      ]
    },
    fpl: {
      title: 'جمع المؤنث السالم (سرّ الكسرة!)', grades: 'س٣ – س٥',
      rule: 'جمع المؤنث السالم يُرفع <strong>بالضمة</strong>، ويُنصب <strong>بالكسرة نيابةً عن الفتحة</strong>، ويُجرّ <strong>بالكسرة</strong>!',
      steps: [
        { banner: 'مفرد ← جمع مؤنث مرفوع', look: 'ـاتٌ بالضمة', mood: 'happy',
          words: [{ id: 'f0', text: 'مُعَلِّمَةٌ', role: 'مفرد مؤنث', cls: 'dim' }, { id: 'f1', text: 'مُعَلِّمَاتٌ', role: '● مرفوع بالضمة', cls: 'role-subj spotlight show-end' }],
          explain: 'جاءتِ <strong>الْمُعَلِّمَاتُ</strong> — في الرفع يأخذ الضمّة كالمفرد تماماً.' },
        { banner: 'الفخّ الشهير: حالة النصب!', look: 'كسرة تحت التاء لا فتحة!', mood: 'look',
          words: [{ id: 'f2', text: 'شَكَرْتُ', role: '▲ فعل وفاعل', cls: 'role-verb' }, { id: 'f3', text: 'الْمُعَلِّمَاتِ', role: '■ مفعول به منصوب بالكسرة!', cls: 'role-obj spotlight show-end' }],
          loupe: { glyph: 'تِ', title: 'الكسرة نيابةً عن الفتحة!', desc: 'جمع المؤنث السالم يرفض الفتحة في النصب!' },
          explain: 'نقول <strong>«شَكَرْتُ الْمُعَلِّمَاتِ»</strong> (بالكسرة)، وليس <em>المعلماتَ</em>!',
          why: 'هذه من أكثر الأخطاء شيوعاً في السنة الخامسة — الكسرة هنا علامة نصبٍ فرعية.' }
      ]
    },
    passive: {
      title: 'المبني للمعلوم ← المبني للمجهول', grades: 'س٥',
      rule: 'عند البناء للمجهول: <strong>نحذف الفاعل</strong>، ونغيّر حركات الفعل (<strong>ضُمّ أوله وكُسر ما قبل آخره</strong>)، ويصبح المفعول به <strong>نائب فاعل مرفوعاً</strong>!',
      steps: [
        { banner: 'جملة مبنية للمعلوم (الفاعل معروف)', look: 'من كتب؟ التلميذُ', mood: 'happy',
          words: [
            { id: 'pv0', text: 'كَتَبَ', role: '▲ فعل معلوم', cls: 'role-verb' },
            { id: 'pv1', text: 'التِّلْمِيذُ', role: '● فاعل مرفوع', cls: 'role-subj' },
            { id: 'pv2', text: 'الدَّرْسَ', role: '■ مفعول به منصوب', cls: 'role-obj' }
          ],
          explain: 'نبدأ بجملتنا المألوفة: <strong>كَتَبَ التِّلْمِيذُ الدَّرْسَ</strong>.' },
        { banner: '١. نحذف الفاعل «التِّلْمِيذُ»', look: 'اختفى الفاعل وبقي مكانه فارغاً!', mood: 'look',
          words: [
            { id: 'pv0', text: 'كَتَبَ', role: '▲ فعل ماضٍ', cls: 'role-verb' },
            { id: 'pv1', text: 'التِّلْمِيذُ', role: 'حُذف!', cls: 'removed' },
            { id: 'pv2', text: 'الدَّرْسَ', role: '■ ينتظر الترقية…', cls: 'role-obj spotlight' }
          ],
          explain: 'نحذف الفاعل لأننا نريد التركيز على وقوع الكتابة لا على شخص الكاتب.' },
        { banner: '٢. نغيّر حركات الفعل: كَتَبَ ← كُتِبَ', look: 'ضمّة على الكاف وكسرة تحت التاء!', mood: 'think',
          words: [
            { id: 'pv0', text: 'كُتِبَ', role: '▲ فعل مبني للمجهول!', cls: 'role-verb spotlight show-end' },
            { id: 'pv2', text: 'الدَّرْسَ', role: '■ يقترب من مكان الفاعل', cls: 'role-obj' }
          ],
          loupe: { glyph: 'كُـتِـبَ', title: 'ضُمّ أوله وكُسر ما قبل آخره', desc: 'هكذا نعرف أن الفعل الماضي مبنيّ للمجهول!' },
          explain: 'تغيّر صوت الفعل من <strong>كَتَبَ</strong> إلى <strong>كُتِبَ</strong>!' },
        { banner: '٣. ينوب المفعول به عن الفاعل ويُرفع!', look: 'الدَّرْسَ ← الدَّرْسُ (ضمة!)', mood: 'cheer',
          words: [
            { id: 'pv0', text: 'كُتِبَ', role: '▲ فعل ماضٍ للمجهول', cls: 'role-verb' },
            { id: 'pv2', text: 'الدَّرْسُ', role: '● نائب فاعل مرفوع!', cls: 'role-subj spotlight show-end' }
          ],
          arrows: [{ from: '#pv0', to: '#pv2', label: 'نائب الفاعل!', color: 'amber' }],
          loupe: { glyph: 'سُ', title: 'من الفتحة (سَ) ← الضمة (سُ)!', desc: 'لأنّه أخذ مقعد الفاعل فأخذ علامة رفعه!' },
          explain: 'النتيجة: <strong>«كُتِبَ الدَّرْسُ»</strong>! نفس كلمة «الدرس» انتقلت من مفعول به منصوب إلى <strong>نائب فاعل مرفوع</strong>!' }
      ]
    },
    naat: {
      title: 'النعت والمنعوت (المطابقة)', grades: 'س١ – س٤',
      rule: 'النعت (الصفة) يلبس نفس «زيّ» المنعوت في أربعة أشياء: <strong>التعريف/التنكير، التذكير/التأنيث، العدد، والإعراب!</strong>',
      steps: [
        { banner: 'مفرد مذكر نكرة مرفوع', look: 'تطابق ٤ من ٤!', mood: 'happy',
          words: [{ id: 'na0', text: 'تِلْمِيذٌ', role: 'منعوت', cls: 'role-topic' }, { id: 'na1', text: 'مُجْتَهِدٌ', role: '✿ نعت مطابق (٤/٤)', cls: 'role-adj spotlight show-end' }],
          explain: '<strong>تِلْمِيذٌ مُجْتَهِدٌ</strong>: كلاهما نكرة، مذكّر، مفرد، مرفوع بالضمة!' },
        { banner: 'أدخلنا «الـ» على المنعوت… فتبعَه النعت!', look: 'المعرفة تلزم المعرفة', mood: 'look',
          words: [{ id: 'na0', text: 'التِّلْمِيذُ', role: 'منعوت معرّف', cls: 'role-topic' }, { id: 'na1', text: 'الْمُجْتَهِدُ', role: '✿ نعت معرّف!', cls: 'role-adj spotlight' }],
          arrows: [{ from: '#na0', to: '#na1', label: 'يقلّده في الـ!', color: 'amber' }],
          explain: 'أصبح <strong>«التِّلْمِيذُ الْمُجْتَهِدُ»</strong>. النعت يتبع منعوته كالظل!' },
        { banner: 'حوّلنا المنعوت لمؤنّث مثنّى!', look: 'انظر التطابق الكامل', mood: 'cheer',
          words: [{ id: 'na0', text: 'التِّلْمِيذَتَانِ', role: 'مؤنّث مثنّى مرفوع', cls: 'role-topic' }, { id: 'na1', text: 'الْمُجْتَهِدَتَانِ', role: '✿ نعت بالألف!', cls: 'role-adj spotlight show-end' }],
          explain: 'حتى التثنية والتأنيث والرفع بالألف تبِعَته: <strong>«التِّلْمِيذَتَانِ الْمُجْتَهِدَتَانِ»</strong>!' }
      ]
    },
    root: {
      title: 'الجذر والوزن الصرفي (ك ت ب)', grades: 'س٣ – س٥',
      rule: 'أكثر الكلمات العربية تولد من <strong>جذر ثلاثي</strong> (ف ع ل). نحتفظ بحروف الجذر ونزيد حروفاً لنصنع معاني جديدة!',
      steps: [
        { banner: 'الجذر الثلاثي: ك — ت — ب', look: 'هذا هو أصل العائلة كلها!', mood: 'happy', custom: 'root', activePat: 0,
          explain: 'كل كلمات الكتابة والمكتبة والكُتُب تأتي من ثلاثة حروف فقط: <strong>ك، ت، ب</strong> (تقابل <strong>ف، ع، ل</strong>)!' },
        { banner: 'نستخرج اسم الفاعل: فاعِل ← كاتِب', look: 'أضفنا ألفاً بعد الحرف الأول!', mood: 'look', custom: 'root', activePat: 1,
          explain: 'بإضافة ألفٍ واحدة على وزن <strong>فَاعِل</strong> نحصل على الشخص الذي يكتب: <strong>كَاتِبٌ</strong>!' },
        { banner: 'اسم المفعول واسم المكان!', look: 'ميم في الأول = معنى جديد', mood: 'cheer', custom: 'root', activePat: 2,
          explain: 'على وزن <strong>مَفْعُول</strong> = <strong>مَكْتُوبٌ</strong> (الشيء المكتوب)، وعلى وزن <strong>مَفْعَل</strong> = <strong>مَكْتَبٌ</strong> (مكان الكتابة)!' }
      ]
    }
  };

  let curLessonKey = 'nominal';
  let lessonIdx = 0;
  let lessonWhy = false;

  const lessonTabsEl = document.getElementById('lessonTabs');
  lessonTabsEl.innerHTML = Object.entries(lessons).map(([k, l]) =>
    `<button type="button" class="btn sm tab ${k === curLessonKey ? 'active' : ''}" data-lk="${k}">${l.title}</button>`
  ).join('');
  lessonTabsEl.querySelectorAll('[data-lk]').forEach(b => b.addEventListener('click', () => selectLesson(b.dataset.lk)));

  function selectLesson(k) {
    if (!lessons[k]) return;
    curLessonKey = k; lessonIdx = 0; lessonWhy = false;
    lessonTabsEl.querySelectorAll('[data-lk]').forEach(b => b.classList.toggle('active', b.dataset.lk === k));
    renderLessonStage();
  }
  function drawLessonArrows() {
    const s = lessons[curLessonKey].steps[lessonIdx];
    renderCurvedArrows(document.getElementById('lessonSvg'), document.getElementById('lessonCanvas'), s.arrows || []);
  }
  const rootCards = [
    ['كَتَبَ', 'فَعَلَ', 'الفعل الماضي'],
    ['كَاتِبٌ', 'فَاعِلٌ', 'اسم الفاعل (من كتب)'],
    ['مَكْتُوبٌ', 'مَفْعُولٌ', 'اسم المفعول (ما كُتب)'],
    ['كِتَابٌ', 'فِعَالٌ', 'الشيء المقروء'],
    ['مَكْتَبٌ', 'مَفْعَلٌ', 'مكان الكتابة'],
    ['مَكْتَبَةٌ', 'مَفْعَلَةٌ', 'مكان حفظ الكتب']
  ];
  function renderLessonStage() {
    const l = lessons[curLessonKey];
    const s = l.steps[lessonIdx];
    document.getElementById('lessonTitleBar').innerHTML = '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#spark"/></svg> ';
    document.getElementById('lessonTitleBar').append(l.title);
    document.getElementById('lessonGradeBadge').textContent = 'مناسب لـ: ' + l.grades;
    const banner = document.getElementById('lessonBanner');
    banner.hidden = !s.banner; banner.textContent = s.banner || '';

    const body = document.getElementById('lessonStageBody');
    if (s.custom === 'root') {
      body.innerHTML = `
        <div class="root-strip"><div class="root-tile">ك</div><div class="root-tile">ت</div><div class="root-tile">ب</div></div>
        <div class="pattern-grid">${rootCards.map((r, i) => `
          <div class="pat-card ${i === s.activePat || (s.activePat === 2 && i >= 2 && i <= 4) ? 'active' : ''}">
            <div class="p-word">${r[0]}</div>
            <div class="p-wazan">${r[1]}</div>
            <small>${r[2]}</small>
          </div>`).join('')}
        </div>`;
    } else {
      let h = `<div class="sentence-track">${s.words.map(w => `
        <div class="wtile ${w.cls}" id="${w.id}">
          <span class="w-text">${w.text}</span>
          <span class="ending-underline"></span>
          <span class="w-badge ${w.role ? 'show' : ''}">${w.role || ' '}</span>
        </div>`).join('')}</div>`;
      if (s.loupe) {
        h += `<div class="loupe-tray"><div class="loupe">
          <div class="loupe-circle">${s.loupe.glyph}</div>
          <div class="loupe-info"><strong>${s.loupe.title}</strong><span>${s.loupe.desc}</span></div>
        </div></div>`;
      }
      body.innerHTML = h;
    }

    document.getElementById('lessonRuleBox').innerHTML = `<strong><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#pin"/></svg> القاعدة المبسّطة:</strong> ${l.rule}`;

    renderCoach(document.getElementById('lessonCoach'), document.getElementById('lessonFooter'), l.steps, lessonIdx, {
      go(i) { lessonIdx = i; lessonWhy = false; renderLessonStage(); },
      act(a) {
        if (a === 'next' && lessonIdx < l.steps.length - 1) {
          lessonIdx++; lessonWhy = false;
          if (lessonIdx === l.steps.length - 1) addStar('lesson_' + curLessonKey, true);
        } else if (a === 'prev' && lessonIdx > 0) { lessonIdx--; lessonWhy = false; }
        else if (a === 'restart') { lessonIdx = 0; lessonWhy = false; }
        else if (a === 'why') { lessonWhy = !lessonWhy; }
        renderLessonStage();
      }
    }, lessonWhy);

    requestAnimationFrame(drawLessonArrows);
  }

  /* =========================================================
     I. VIEW 5: EARLY GRADES (LETTERS, MADD, SUN/MOON)
     ========================================================= */
  document.querySelectorAll('#vowelBtns button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#vowelBtns button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const [g, desc, pct, tlabel, col] = btn.dataset.v.split('|');
      const gl = document.getElementById('earlyVowelGlyph');
      gl.textContent = g; gl.style.color = col;
      gl.style.transform = 'scale(1.12)';
      setTimeout(() => { gl.style.transform = 'scale(1)'; }, 220);
      document.getElementById('earlyVowelDesc').textContent = desc;
      const fill = document.getElementById('maddFill');
      fill.style.width = pct + '%'; fill.style.background = col;
      document.getElementById('maddTimeLabel').textContent = 'الزمن: ' + tlabel;
    });
  });

  const letterShapes = {
    'ب': [['منفرد','ب','أَبٌ'],['أول الكلمة','بـ','بَيْتٌ'],['وسط الكلمة','ـبـ','جَبَلٌ'],['آخر الكلمة','ـب','كَتَبَ']],
    'م': [['منفرد','م','أُمٌّ'],['أول الكلمة','مـ','مَدْرَسَةٌ'],['وسط الكلمة','ـمـ','قَمَرٌ'],['آخر الكلمة','ـم','قَلَمٌ']],
    'ع': [['منفرد','ع','شَارِعٌ'],['أول الكلمة','عـ','عَلَمٌ'],['وسط الكلمة','ـعـ','مَلْعَبٌ'],['آخر الكلمة','ـع','رَبِيعٌ']],
    'ك': [['منفرد','ك','سَمَكٌ'],['أول الكلمة','كـ','كِتَابٌ'],['وسط الكلمة','ـكـ','مَكْتَبٌ'],['آخر الكلمة','ـك','مَلِكٌ']]
  };
  let curLtr = 'ب', curPos = 1;
  function renderLetterPos() {
    const arr = letterShapes[curLtr];
    document.getElementById('letterPosGrid').innerHTML = arr.map((p, i) => `
      <button type="button" class="lpos-box ${i === curPos ? 'active' : ''}" data-lp="${i}">
        <span class="glyph">${p[1]}</span>
        <small>${p[0]}</small>
      </button>`).join('');
    document.getElementById('letterExampleBox').innerHTML = `مثال (${arr[curPos][0]}): <span style="font-family:var(--font-script);font-size:1.7rem;color:var(--brand)">${arr[curPos][2]}</span>`;
    document.querySelectorAll('[data-lp]').forEach(b => b.addEventListener('click', () => { curPos = Number(b.dataset.lp); renderLetterPos(); }));
  }
  document.querySelectorAll('#letterChoice button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#letterChoice button').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); curLtr = b.dataset.ltr; renderLetterPos();
  }));
  renderLetterPos();

  function renderSunMoon(raw) {
    const [kind, word, badge, desc] = raw.split('|');
    const isSun = kind === 'sun';
    document.getElementById('sunMoonStage').innerHTML = `
      <div style="text-align:center">
        <div style="font-family:var(--font-script);font-size:2.9rem;font-weight:700;color:${isSun ? '#b46908' : '#1565c0'};line-height:1.5">${word}</div>
        <span class="chip ${isSun ? 'part' : 'verb'}">${isSun ? '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#sun"/></svg> لام شمسية (تُكتب ولا تُنطق)' : '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#moon"/></svg> لام قمرية (تُكتب وتُنطق)'}</span>
      </div>
      <div class="loupe" style="border-color:${isSun ? '#b46908' : '#1565c0'}">
        <div class="loupe-circle" style="background:${isSun ? 'var(--bg-part)' : 'var(--bg-verb)'};border-color:${isSun ? '#b46908' : '#1565c0'};color:${isSun ? '#b46908' : '#1565c0'}">${badge}</div>
        <div class="loupe-info"><strong style="color:${isSun ? '#b46908' : '#1565c0'}">${isSun ? 'ظهرت الشدّة!' : 'ظهرت السكون على اللام!'}</strong><span>${desc}</span></div>
      </div>`;
  }
  document.querySelectorAll('#sunMoonBtns button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#sunMoonBtns button').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); renderSunMoon(b.dataset.sm);
  }));
  renderSunMoon(document.querySelector('#sunMoonBtns button').dataset.sm);

  /* =========================================================
     J. VIEW 6: SENTENCE PLAYGROUND (UNDO/REDO) + كتب AMBIGUITY
     ========================================================= */
  const nounForms = {
    m: { sg: ['التِّلْمِيذُ','التِّلْمِيذَ','مُجْتَهِدٌ','مُجْتَهِدًا'], du: ['التِّلْمِيذَانِ','التِّلْمِيذَيْنِ','مُجْتَهِدَانِ','مُجْتَهِدَيْنِ'], pl: ['التَّلَامِيذُ','التَّلَامِيذَ','مُجْتَهِدُونَ','مُجْتَهِدِينَ'] },
    f: { sg: ['التِّلْمِيذَةُ','التِّلْمِيذَةَ','مُجْتَهِدَةٌ','مُجْتَهِدَةً'], du: ['التِّلْمِيذَتَانِ','التِّلْمِيذَتَيْنِ','مُجْتَهِدَتَانِ','مُجْتَهِدَتَيْنِ'], pl: ['التِّلْمِيذَاتُ','التِّلْمِيذَاتِ','مُجْتَهِدَاتٌ','مُجْتَهِدَاتٍ'] }
  };
  let pgHist = [{ gov: 'none', num: 'sg', gen: 'm' }];
  let pgPos = 0;
  function curPg() { return pgHist[pgPos]; }
  function pushPg(patch) {
    const next = { ...curPg(), ...patch };
    pgHist = pgHist.slice(0, pgPos + 1);
    pgHist.push(next);
    pgPos = pgHist.length - 1;
    renderPg();
  }
  function renderPg() {
    const st = curPg();
    document.querySelectorAll('#pgGov button').forEach(b => b.classList.toggle('active', b.dataset.gov === st.gov));
    document.querySelectorAll('#pgNum button').forEach(b => b.classList.toggle('active', b.dataset.num === st.num));
    document.querySelectorAll('#pgGen button').forEach(b => b.classList.toggle('active', b.dataset.gen === st.gen));
    document.getElementById('pgUndo').disabled = pgPos === 0;
    document.getElementById('pgRedo').disabled = pgPos >= pgHist.length - 1;

    const [sNom, sAcc, pNom, pAcc] = nounForms[st.gen][st.num];
    const tiles = [];
    let exp = '';
    if (st.gov === 'kana') {
      const kv = st.gen === 'f' ? 'كَانَتِ' : 'كَانَ';
      tiles.push({ t: kv, r: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> فعل ناسخ', c: 'role-part' });
      tiles.push({ t: sNom, r: '◆ اسم كان مرفوع', c: 'role-topic' });
      tiles.push({ t: pAcc, r: '◈ خبر كان منصوب!', c: 'role-pred spotlight show-end' });
      exp = `دخلت <strong>«${kv}»</strong> فبقي <strong>${sNom}</strong> مرفوعاً وتغيّر الخبر إلى منصوب: <strong>${pAcc}</strong>!`;
    } else if (st.gov === 'inna') {
      tiles.push({ t: 'إِنَّ', r: '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#star"/></svg> حرف ناسخ', c: 'role-part' });
      tiles.push({ t: sAcc, r: '◆ اسم إنّ منصوب!', c: 'role-topic spotlight show-end' });
      tiles.push({ t: pNom, r: '◈ خبر إنّ مرفوع', c: 'role-pred' });
      exp = `دخلت <strong>«إِنَّ»</strong> فنصبت اسمها الأول (<strong>${sAcc}</strong>) وبقي الخبر مرفوعاً (<strong>${pNom}</strong>)!`;
    } else {
      tiles.push({ t: sNom, r: '◆ مبتدأ مرفوع', c: 'role-topic' });
      tiles.push({ t: pNom, r: '◈ خبر مرفوع', c: 'role-pred' });
      exp = `جملة اسمية أصلية: المبتدأ <strong>${sNom}</strong> والخبر <strong>${pNom}</strong> كلاهما مرفوع!`;
    }
    if (st.gen === 'f' && st.num === 'pl' && (st.gov === 'inna' || st.gov === 'kana')) {
      exp += ' <strong>لاحظ الكسرة في جمع المؤنث السالم بدل الفتحة!</strong>';
    }
    document.getElementById('pgTrack').innerHTML = tiles.map(w => `
      <div class="wtile ${w.c}"><span class="w-text">${w.t}</span><span class="ending-underline"></span><span class="w-badge show">${w.r}</span></div>
    `).join('');
    document.getElementById('pgExplain').innerHTML = '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#spark"/></svg> ' + exp;
  }
  document.querySelectorAll('#pgGov button').forEach(b => b.addEventListener('click', () => pushPg({ gov: b.dataset.gov })));
  document.querySelectorAll('#pgNum button').forEach(b => b.addEventListener('click', () => pushPg({ num: b.dataset.num })));
  document.querySelectorAll('#pgGen button').forEach(b => b.addEventListener('click', () => pushPg({ gen: b.dataset.gen })));
  document.getElementById('pgUndo').addEventListener('click', () => { if (pgPos > 0) { pgPos--; renderPg(); } });
  document.getElementById('pgRedo').addEventListener('click', () => { if (pgPos < pgHist.length - 1) { pgPos++; renderPg(); } });
  document.getElementById('pgReset').addEventListener('click', () => pushPg({ gov: 'none', num: 'sg', gen: 'm' }));
  renderPg();

  const ambInfo = {
    none: ['كتب', 'بلا سياق وبلا حركات، تبقى <strong>القراءات الثلاث كلّها صحيحةً!</strong> لا نخمّن أبداً عند غياب القرينة.'],
    r0:   ['كَتَبَ التِّلْمِيذُ الدَّرْسَ', 'وجود الفاعل «التِّلْمِيذُ» والمفعول به «الدَّرْسَ» حسم القراءة: <strong>كَتَبَ</strong> (فعل ماضٍ للمعلوم)!'],
    r1:   ['كُتِبَ الدَّرْسُ بِخَطٍّ جَمِيلٍ', 'الفاعل محذوف وبعدها «الدَّرْسُ» مرفوعاً (نائب فاعل)، إذن القراءة هي <strong>كُتِبَ</strong> (مبني للمجهول)!'],
    r2:   ['هٰذِهِ كُتُبٌ مُفِيدَةٌ', 'وجود اسم الإشارة للمفرد المؤنث «هٰذِهِ» ووصفها «مُفِيدَةٌ» يثبت أنها اسم جمع غير عاقل: <strong>كُتُبٌ</strong>!']
  };
  document.querySelectorAll('#ambCtxBtns button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#ambCtxBtns button').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const c = b.dataset.ctx;
    document.getElementById('ambSentShow').textContent = ambInfo[c][0];
    document.getElementById('ambResultNote').innerHTML = ambInfo[c][1];
    document.querySelectorAll('[data-br]').forEach(card => {
      card.classList.toggle('winner', c === card.dataset.br);
      card.classList.toggle('loser', c !== 'none' && c !== card.dataset.br);
    });
  }));
  document.getElementById('ambResultNote').innerHTML = ambInfo.none[1];

  /* =========================================================
     K. VIEW 7: DIAGNOSTIC QUIZZES (EXPLAINS WHY!)
     ========================================================= */
  const quizzes = [
    { id: 'q1', q: 'في جملة «كَتَبَ التِّلْمِيذَانِ الدَّرْسَ»، ما علامة رفع الفاعل «التِّلْمِيذَانِ»؟',
      opts: ['الضمة', 'الألف', 'الياء'], ans: 'الألف',
      ok: 'ممتاز! «التِّلْمِيذَانِ» مثنى، والمثنى يُرفع بالألف بدلاً من الضمة.',
      bad: 'الفاعل هنا يدلّ على اثنين (مثنى) لا مفرد — وتذكّر أن علامة رفع المثنى هي <strong>الألف</strong>!' },
    { id: 'q2', q: 'أدخل «كَانَ» على «الطَّالِبُ مُجْتَهِدٌ». ما الصياغة الصحيحة؟',
      opts: ['كَانَ الطَّالِبَ مُجْتَهِدٌ', 'كَانَ الطَّالِبُ مُجْتَهِدًا', 'كَانَ الطَّالِبَ مُجْتَهِدًا'], ans: 'كَانَ الطَّالِبُ مُجْتَهِدًا',
      ok: 'رائع! «كَانَ» ترفع اسمها الأول وتنصب خبرها الثاني.',
      bad: 'انتبه: أنت خلطت بين «كانَ» و«إنّ»! <strong>كَانَ</strong> تُبقي الاسم مرفوعاً وتنصب الخبر: <strong>كَانَ الطَّالِبُ مُجْتَهِدًا</strong>.' },
    { id: 'q3', q: 'في جملة «شَكَرْتُ الْمُعَلِّمَاتِ»، لماذا وُضعت الكسرة تحت التاء؟',
      opts: ['لأنّها مجرورة بحرف جر', 'لأنّها مفعول به جمع مؤنث سالم', 'لأنّها فعل ماضٍ'], ans: 'لأنّها مفعول به جمع مؤنث سالم',
      ok: 'عبقري! جمع المؤنث السالم يُنصب بالكسرة نيابةً عن الفتحة.',
      bad: 'لا يوجد حرف جر قبلها! بل وقع عليها فعل الشكر فهي مفعول به منصوب، وجمع المؤنث السالم يأخذ <strong>الكسرة نيابةً عن الفتحة</strong>.' },
    { id: 'q4', q: 'عند بناء «كَتَبَ التِّلْمِيذُ الدَّرْسَ» للمجهول، ماذا يصبح «الدَّرْسُ»؟',
      opts: ['مفعول به منصوب', 'نائب فاعل مرفوع', 'مبتدأ'], ans: 'نائب فاعل مرفوع',
      ok: 'صحيح! بعد حذف الفاعل ينوب عنه المفعول به ويُرفع بالضمة: «كُتِبَ الدَّرْسُ».',
      bad: 'عندما يُحذف الفاعل يتحوّل المفعول به من منصوب إلى مرفوع لأنّه يأخذ مكانه ويُسمّى <strong>نائب فاعل مرفوعاً</strong>!' },
    { id: 'q5', q: 'أيّ كلمةٍ لامُها شمسية (تُكتب ولا تُنطق وتظهر بعدها شدّة)؟',
      opts: ['الْقَمَرُ', 'الشَّمْسُ', 'الْبَيْتُ'], ans: 'الشَّمْسُ',
      ok: 'أحسنت! اللام في «الشَّمْسُ» شمسية، لا تُنطق وتظهر شدّة على الشين.',
      bad: 'في «الْقَمَرُ» و«الْبَيْتُ» ننطق اللام واضحةً بالسكون (قمرية). أما <strong>«الشَّمْسُ»</strong> فتختفي لامها صوتاً وتظهر شدّة!' }
  ];
  function renderQuizzes() {
    document.getElementById('quizContainer').innerHTML = quizzes.map((q, qi) => `
      <div style="border:1.5px solid var(--line);border-radius:16px;padding:14px;background:var(--surface-soft)">
        <div style="font-weight:800;margin-bottom:10px">${qi + 1}. ${q.q} ${state.solvedQuizzes.includes(q.id) ? '<span class="chip subj"><svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#check"/></svg> متقن</span>' : ''}</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${q.opts.map(o => `<button type="button" class="btn sm" data-qid="${q.id}" data-qo="${o}">${o}</button>`).join('')}
        </div>
        <div id="qfb-${q.id}"></div>
      </div>`).join('');
    document.querySelectorAll('[data-qid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = quizzes.find(x => x.id === btn.dataset.qid);
        const ok = btn.dataset.qo === q.ans;
        document.getElementById('qfb-' + q.id).innerHTML = `<div class="fb-box ${ok ? 'ok' : 'bad'}">${ok ? '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#trophy"/></svg> ' + q.ok : '<svg class="ui-icon" aria-hidden="true"><use href="/icons/ui.svg#bulb"/></svg> ' + q.bad}</div>`;
        if (ok) { addStar(q.id, false); }
      });
    });
  }

  /* =========================================================
     L. BOOT & RESIZE / FONT-READY GEOMETRY SYNC
     ========================================================= */
  updateProgressUI();
  renderIrabStage();
  renderLessonStage();
  renderQuizzes();

  window.addEventListener('resize', () => {
    if (activeView === 'irab') drawIrabArrows();
    if (activeView === 'lessons') drawLessonArrows();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (activeView === 'irab') drawIrabArrows();
      if (activeView === 'lessons') drawLessonArrows();
    });
  }
})();
