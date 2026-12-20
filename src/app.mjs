import {icon} from './icons.js';

(() => {
  'use strict';

  /* =========================================================
     1. MASCOT SVG GENERATOR (Little Mersel — friendly scroll-bird)
     ========================================================= */
  function mascotSVG(mood = 'happy', size = 56) {
    const eyes = {
      happy: '<circle cx="21" cy="24" r="2.4" fill="#153d3a"/><circle cx="33" cy="24" r="2.4" fill="#153d3a"/><path d="M23.5 30 Q27 33.5 30.5 30" fill="none" stroke="#153d3a" stroke-width="2" stroke-linecap="round"/>',
      look: '<circle cx="22.5" cy="23.5" r="2.7" fill="#153d3a"/><circle cx="34.5" cy="23.5" r="2.7" fill="#153d3a"/><circle cx="27" cy="30.5" r="2" fill="#c97a26"/>',
      think: '<circle cx="21" cy="24" r="2.3" fill="#153d3a"/><circle cx="33" cy="22.5" r="2.3" fill="#153d3a"/><path d="M23 30.5 L30.5 29.5" stroke="#153d3a" stroke-width="2" stroke-linecap="round"/>',
      warn: '<circle cx="21" cy="24" r="2.3" fill="#80480c"/><circle cx="33" cy="24" r="2.3" fill="#80480c"/><path d="M23 31.5 Q27 28.5 31 31.5" fill="none" stroke="#80480c" stroke-width="2" stroke-linecap="round"/>',
      cheer: '<path d="M18.5 24 Q21 21 23.5 24" fill="none" stroke="#12675c" stroke-width="2.2" stroke-linecap="round"/><path d="M30.5 24 Q33 21 35.5 24" fill="none" stroke="#12675c" stroke-width="2.2" stroke-linecap="round"/><path d="M22 29.5 Q27 35 32 29.5 Z" fill="#138663"/>'
    };
    const halo = mood === 'warn' ? '#fff2dc' : mood === 'look' ? '#fef3e0' : '#dff0e9';
    const ring = mood === 'warn' ? '#c97a26' : '#12675c';
    return `<svg width="${size}" height="${size}" viewBox="0 0 54 54" aria-hidden="true" style="flex:0 0 ${size}px">
      <circle cx="27" cy="27" r="25" fill="${halo}" stroke="${ring}" stroke-width="2"/>
      <path d="M14 27 Q14 14 27 12 Q40 14 40 27 Q40 39 27 42 Q14 39 14 27 Z" fill="#fff" stroke="${ring}" stroke-width="2"/>
      <path d="M27 12 L33 6 L29 14 Z" fill="#f2b85c"/>
      <circle cx="17" cy="28" r="2.2" fill="#f4b6a8" opacity="0.7"/>
      <circle cx="37" cy="28" r="2.2" fill="#f4b6a8" opacity="0.7"/>
      ${eyes[mood] || eyes.happy}
      <path d="M40 27 L47 24 L43 32 Z" fill="#12675c" opacity="${mood === 'look' ? '1' : '0.45'}"/>
    </svg>`;
  }
  document.getElementById('heroMascot').innerHTML = mascotSVG('happy', 58);

  /* =========================================================
     2. REDUCED MOTION & SCROLL PROGRESS + ACTIVE TOC
     ========================================================= */
  const motionBtn = document.getElementById('motionToggle');
  let reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function syncMotion() {
    document.body.classList.toggle('reduce-motion', reduceMotion);
    motionBtn.setAttribute('aria-pressed', String(reduceMotion));
    motionBtn.textContent = reduceMotion ? 'Motion: Reduced' : 'Motion: On';
  }
  syncMotion();
  motionBtn.addEventListener('click', () => { reduceMotion = !reduceMotion; syncMotion(); });

  const progressFill = document.getElementById('scrollProgress');
  const tocLinks = Array.from(document.querySelectorAll('.toc-scroll a'));
  const chapters = tocLinks.map(a => document.querySelector(a.getAttribute('href')));
  function onScroll() {
    const h = document.documentElement;
    const pct = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100;
    progressFill.style.width = Math.min(100, Math.max(0, pct)) + '%';
    let cur = 0;
    chapters.forEach((sec, idx) => {
      if (sec && sec.getBoundingClientRect().top < 160) cur = idx;
    });
    tocLinks.forEach((a, idx) => a.classList.toggle('active', idx === cur));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* =========================================================
     3. REUSABLE STEP-BY-STEP CONTROLLER (NO AUTO-PLAY!)
     ========================================================= */
  function createStepper(containerEl, steps, onChange) {
    let idx = 0;
    function render() {
      const s = steps[idx];
      const dots = steps.map((_, i) =>
        `<button type="button" class="step-dot ${i < idx ? 'done' : i === idx ? 'active' : ''}" data-go="${i}" aria-label="Go to step ${i + 1}"></button>`
      ).join('');
      containerEl.innerHTML = `
        ${mascotSVG(s.mood || 'explain', 50)}
        <div class="coach-body">
          <div class="coach-meta">
            <span class="step-badge">Step ${idx + 1} of ${steps.length}</span>
            ${s.look ? `<span class="look-pill">${icon('eye')} Look here: ${s.look}</span>` : ''}
          </div>
          <p class="coach-text">${s.text}</p>
          <div class="step-dots">${dots}</div>
        </div>
        <div class="coach-controls">
          <button type="button" class="btn sm" data-act="reset" ${idx === 0 ? 'disabled' : ''}>↺ Reset</button>
          <button type="button" class="btn sm" data-act="prev" ${idx === 0 ? 'disabled' : ''}>← Prev</button>
          <button type="button" class="btn sm primary" data-act="next" ${idx === steps.length - 1 ? 'disabled' : ''}>${idx === steps.length - 1 ? 'Done ' + icon('check') : 'Next →'}</button>
        </div>
      `;
      containerEl.querySelectorAll('[data-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.act;
          if (act === 'next' && idx < steps.length - 1) idx++;
          if (act === 'prev' && idx > 0) idx--;
          if (act === 'reset') idx = 0;
          render();
        });
      });
      containerEl.querySelectorAll('[data-go]').forEach(dot => {
        dot.addEventListener('click', () => {
          idx = Number(dot.dataset.go);
          render();
        });
      });
      if (onChange) onChange(idx, s);
    }
    render();
    return {
      setSteps(newSteps, startIdx = 0) {
        steps = newSteps;
        idx = Math.max(0, Math.min(startIdx, steps.length - 1));
        render();
      },
      go(i) {
        idx = Math.max(0, Math.min(i, steps.length - 1));
        render();
      },
      getIndex() { return idx; }
    };
  }

  /* =========================================================
     4. CHAPTER 1 — ARCHITECTURE STEPPER & 8-PACK CHART
     ========================================================= */
  const archIds = ['arch-data', 'arch-guard', 'arch-shell', 'arch-missing', 'arch-next'];
  createStepper(document.getElementById('archCoach'), [
    {
      target: 'arch-data', mood: 'look', look: 'Left green box (8 data packs)',
      text: 'Everything starts inside <strong>data/parts/</strong>. All 1,034 records are split cleanly into 8 JSON files so a Year 5 page only has to load <em>core + grade5 + analysis</em> instead of downloading the whole country.'
    },
    {
      target: 'arch-guard', mood: 'happy', look: 'Blue box (Rulebooks & Proof)',
      text: 'Before any pack is trusted, <strong>schema.json</strong> checks every field, <strong>check.py</strong> catches duplicate keys that JavaScript loses, and <strong>manifest.json</strong> stamps a SHA-256 fingerprint on every file.'
    },
    {
      target: 'arch-shell', mood: 'explain', look: 'Top mint box (Current Web Shell)',
      text: 'The repo already includes a clean right-to-left <strong>index.html</strong>, <strong>app.css</strong>, offline Service Worker <strong>sw.js (v2)</strong>, and a Playwright smoke test (<strong>tests/browser.py</strong>).'
    },
    {
      target: 'arch-missing', mood: 'warn', look: 'Dashed amber box (Missing from Export!)',
      text: '<strong>Honest audit!</strong> Nine files referenced by <code>README.md</code> and <code>sw.js</code> were <em>not</em> inside the 20-file export (like <code>data/engine.mjs</code>, <code>src/app.mjs</code>, and <code>package.json</code>). Importing or recreating them comes first.'
    },
    {
      target: 'arch-next', mood: 'cheer', look: 'Purple box (Full Master Blueprint)',
      text: 'On top of the preserved catalog, the blueprint builds the flagship animated <strong>I\'rab Lab</strong>, Morphology/Spelling studios, <strong>Schema v2</strong>, real installable PWA persistence, Teacher Mode, and optional AI.'
    }
  ], (_, step) => {
    archIds.forEach(id => {
      const el = document.getElementById(id);
      el.classList.toggle('svg-spotlight', id === step.target);
      el.classList.toggle('svg-dim', id !== step.target);
    });
  });

  // Pack breakdown data (verified exact numbers from data/manifest.json)
  const packs = [
    { name: 'core.json', count: 167, color: '#12675c', hash: 'b4e6adac9445aae12ceaa0decd2d1a9aa9f7ff999a9551dc547744e0803d8465',
      summary: 'Shared vocabulary & skeleton loaded by every grade.',
      parts: ['29 sources', '62 concept tags', '26 progression edges', '20 operations', '20 linguistic features', '9 strands', '1 scope'] },
    { name: 'grade1.json', count: 167, color: '#1d6fa5', hash: '4fb774273247a759ada711bc8c64d4db7b09b7ac23b3b2c4f4fb9c6a28900525',
      summary: 'Year 1 (implicit oral mode). Unit 1 «عائلتي» is preparatory with empty reading/morphology gaps by design.',
      parts: ['1 grade', '8 units', '158 lessons'] },
    { name: 'grade3.json', count: 165, color: '#0f8b8d', hash: '14f3aeb732317da9eedf5218a5e69875da4c04c45e40eb3ecf58bb44d62a2c8a',
      summary: 'Year 3 (guided mode). Introduces explicit Noun/Verb/Harf classification and 2 recitations per unit.',
      parts: ['1 grade', '8 units', '156 lessons'] },
    { name: 'grade4.json', count: 163, color: '#6c4cb0', hash: '81680aaa338ecdf5c4b6e6dfdef2bc09e2f251bfc16ef20a50b6506e25615799',
      summary: 'Year 4 (guided mode). Expands grammar analysis (كان/إن, المضاف إليه, case markers).',
      parts: ['1 grade', '8 units', '154 lessons'] },
    { name: 'grade5.json', count: 153, color: '#c97a26', hash: 'b4e2ae93c8412a64e34a79f97691d76637857b821cbd5c4e2096944b2480385a',
      summary: 'Year 5 (explicit mode). Adds explanation, argumentation, passive voice, and Five Verbs/Nouns parsing.',
      parts: ['1 grade', '8 units', '144 lessons'] },
    { name: 'grade2.json', count: 143, color: '#3b8c6e', hash: 'c17f5a4c09aa301f762effb9c47ab0e81796f27fd7bf8bc24f69b6f60c0f0123',
      summary: 'Year 2 (implicit mode). Fewer separate letter-pair spelling entries than Year 1 because letters are reviewed as groups.',
      parts: ['1 grade', '8 units', '134 lessons'] },
    { name: 'analysis.json', count: 63, color: '#c9463c', hash: '46529af6dbf369e628fc1f9caf4acd8d3cc08f87ae930ec6819e70561dccc2ca',
      summary: 'Linguistic reasoning core — flags tricky Arabic words and runs forward-chaining checks.',
      parts: ['42 ambiguity cases', '21 inference rules'] },
    { name: 'variants.json', count: 13, color: '#8a6b2e', hash: '16e1748a83bfbc1685669fb853c459d00d95b1463e36c80d78d21e37ade50e97',
      summary: 'Edition differences kept separate instead of overwriting primary titles.',
      parts: ['8 title variants', '5 guide supplements'] }
  ];
  const packBarsEl = document.getElementById('packBars');
  const packDetailEl = document.getElementById('packDetail');
  function selectPack(i) {
    const p = packs[i];
    packBarsEl.querySelectorAll('.bar-row').forEach((r, idx) => r.classList.toggle('selected', idx === i));
    packDetailEl.innerHTML = `
      <h4><span class="mono">${p.name}</span> — ${p.count} records</h4>
      <p class="note" style="margin:0 0 8px">${p.summary}</p>
      <div class="pill-list">${p.parts.map(t => `<span class="pill green">${t}</span>`).join('')}</div>
      <div class="hash-box">SHA-256: ${p.hash}</div>
    `;
  }
  packBarsEl.innerHTML = packs.map((p, i) => `
    <button type="button" class="bar-row" role="listitem" data-pi="${i}">
      <span class="mono" style="font-size:0.78rem;font-weight:700">${p.name}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${(p.count / 167 * 100).toFixed(1)}%;background:${p.color};display:block"></span></span>
      <strong style="text-align:right;font-size:0.86rem">${p.count}</strong>
    </button>
  `).join('');
  packBarsEl.querySelectorAll('.bar-row').forEach(btn => {
    btn.addEventListener('click', () => selectPack(Number(btn.dataset.pi)));
  });
  selectPack(0);

  /* =========================================================
     5. CHAPTER 2 — ID ANATOMY, KG STEPPER & 26 EDGES
     ========================================================= */
  const idParts = {
    g: '<b>g5 — Grade 5:</b> Tells you immediately which school year owns this lesson (<span class="ar">السنة الخامسة ابتدائي</span>). Valid grades in this dataset: <code>g1</code> through <code>g5</code>.',
    u: '<b>u03 — Unit 3:</b> The official chapter inside that grade (<span class="ar">الهوية الوطنية</span>). Kept padded to 2 digits (<code>u01–u08</code>) so sorting alphabetically matches curriculum order!',
    s: '<b>syntax — Strand:</b> One of the 9 navigation strands (<code>reading</code>, <code>listening</code>, <code>oral</code>, <code>syntax</code>, <code>morphology</code>, <code>spelling</code>, <code>vocabulary</code>, <code>recitation</code>, <code>writing</code>).',
    h: '<b>3ad991c5c2a3 — Title Fingerprint:</b> The first 12 lowercase hex digits of the SHA-256 hash of the initial UTF-8 Arabic title. <b>Crucial rule:</b> once assigned, <em>never</em> change this ID even if you fix a typo in the title later!'
  };
  const idExplainEl = document.getElementById('idPartExplain');
  function setIdPart(k) {
    document.querySelectorAll('[data-idpart]').forEach(b => b.classList.toggle('active', b.dataset.idpart === k));
    idExplainEl.innerHTML = idParts[k];
  }
  document.querySelectorAll('[data-idpart]').forEach(b => b.addEventListener('click', () => setIdPart(b.dataset.idpart)));
  setIdPart('g');

  // KG Step-by-Step
  const kgNodes = ['kg-hub', 'kg-g1', 'kg-g3', 'kg-g4', 'kg-g5', 'kg-edge', 'kg-amb', 'kg-rule'];
  createStepper(document.getElementById('kgCoach'), [
    { lit: ['kg-hub'], focus: 'kg-hub', mood: 'look', look: 'tag.fpl Concept Hub',
      text: 'Start at the hub tag <code>tag.fpl</code> (<span class="ar">جمع المؤنث السالم</span> — Sound Feminine Plural). Because every related item references this same ID, we can trace the topic from age 6 all the way to grammar parsing!' },
    { lit: ['kg-hub', 'kg-g1', 'kg-g3', 'kg-g4'], focus: 'kg-g3', mood: 'explain', look: 'Years 1, 3 & 4 lessons',
      text: 'Repetition is <strong>intentional</strong>! In Year 1 kids only recognize it orally (<code>implicit</code>). In Years 3 &amp; 4 they classify it with guidance (<code>guided</code>). All 3 share the suffix <code>20fe12a0b0a5</code>.' },
    { lit: ['kg-hub', 'kg-g1', 'kg-g3', 'kg-g4', 'kg-g5'], focus: 'kg-g5', mood: 'happy', look: 'Year 5 explicit parsing',
      text: 'By Year 5 (<code>g5.u05</code>), the mode flips to <code>explicit</code> — kids formally parse its ending (<span class="ar">إعراب</span>). That same underlying concept now connects to formal rules!' },
    { lit: ['kg-hub', 'kg-g5', 'kg-edge'], focus: 'kg-edge', mood: 'think', look: 'edge.dual.fpl',
      text: 'The prerequisite edge <code>edge.dual.fpl</code> links <b>المثنى (dual)</b> → <b>جمع المؤنث السالم</b>, helping a learning map recommend what to review first.' },
    { lit: ['kg-hub', 'kg-g5', 'kg-edge', 'kg-amb', 'kg-rule'], focus: 'kg-rule', mood: 'cheer', look: 'Ambiguity + Rule fired!',
      text: 'Finally, <code>case.fd09465442cb</code> warns teachers that words ending in <span class="ar">ـات</span> might be singular nouns, not plurals — and <code>rule.fplAcc</code> states that a direct-object feminine plural takes a <strong>kasra</strong> (substitute marker) instead of fatha!' }
  ], (_, step) => {
    kgNodes.forEach(id => {
      const el = document.getElementById(id);
      el.classList.remove('spotlight', 'dimmed', 'lit', 'lit-amber', 'lit-violet');
      if (step.lit.includes(id)) {
        el.classList.add(id === 'kg-amb' ? 'lit-amber' : id === 'kg-edge' ? 'lit-violet' : 'lit');
      } else {
        el.classList.add('dimmed');
      }
      if (id === step.focus) el.classList.add('spotlight');
    });
  });

  // 26 Real progression edges from core.json
  const edges = [
    { cat: 'noun', label: 'المثنى ← جمع المذكر السالم' }, { cat: 'noun', label: 'المثنى ← جمع المؤنث السالم' },
    { cat: 'noun', label: 'الاسم ← المثنى' }, { cat: 'noun', label: 'الاسم ← جمع التكسير' },
    { cat: 'noun', label: 'الاسم ← جمع المؤنث السالم' }, { cat: 'noun', label: 'الاسم ← جمع المذكر السالم' },
    { cat: 'noun', label: 'الاسم ← الأسماء الخمسة' },
    { cat: 'verb', label: 'الفعل ← المعتل' }, { cat: 'verb', label: 'الفعل ← البناء للمجهول' },
    { cat: 'verb', label: 'الفعل ← الأفعال الخمسة' }, { cat: 'verb', label: 'الفعل ← نصب المضارع' },
    { cat: 'sent', label: 'الجملة الاسمية ← كان وأخواتها' }, { cat: 'sent', label: 'الجملة الاسمية ← إن وأخواتها' },
    { cat: 'sent', label: 'الجملة الفعلية ← الفاعل' }, { cat: 'sent', label: 'الجملة الفعلية ← المفعول به' },
    { cat: 'sent', label: 'الفاعل ← البناء للمجهول' }, { cat: 'sent', label: 'الضمائر ← الموصول' },
    { cat: 'sent', label: 'الجر ← الإضافة' }, { cat: 'sent', label: 'النعت ← الحال' },
    { cat: 'sent', label: 'علامات الإعراب ← الأسماء الخمسة' }, { cat: 'sent', label: 'علامات الإعراب ← الأفعال الخمسة' },
    { cat: 'spell', label: 'الصوت والحرف ← التاء' }, { cat: 'spell', label: 'الصوت والحرف ← الهمزة' },
    { cat: 'spell', label: 'الصوت والحرف ← الألف' }, { cat: 'spell', label: 'السرد ← الوصف' },
    { cat: 'spell', label: 'السرد ← الحجاج' }
  ];
  const edgeListEl = document.getElementById('edgeList');
  function renderEdges(f) {
    const items = f === 'all' ? edges : edges.filter(e => e.cat === f);
    const clsMap = { noun: 'sky', verb: 'coral', sent: 'teal', spell: 'violet' };
    edgeListEl.innerHTML = items.map(e => `<span class="pill ${clsMap[e.cat]} ar">${e.label}</span>`).join('');
  }
  document.querySelectorAll('[data-efilter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-efilter]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      renderEdges(btn.dataset.efilter);
    });
  });
  renderEdges('all');

  /* =========================================================
     6. CHAPTER 3 — 2026 PACING & 13 VARIANTS DETECTIVE
     ========================================================= */
  const r2022 = document.getElementById('rhythm2022');
  const r2026 = document.getElementById('rhythm2026');
  const rBar = document.getElementById('rhythmBar');
  const rCap = document.getElementById('rhythmCaption');
  function showRhythm(year) {
    r2022.classList.toggle('active-tab', year === 2022);
    r2026.classList.toggle('active-tab', year === 2026);
    if (year === 2022) {
      rBar.style.gridTemplateColumns = '1fr 1fr 1fr 0.6fr';
      rBar.innerHTML = `
        <div class="week-cell learn">Week 1 · Learn</div>
        <div class="week-cell learn">Week 2 · Learn</div>
        <div class="week-cell learn">Week 3 · Learn</div>
        <div class="week-cell integ">0.5 wk</div>
      `;
      rCap.textContent = 'Baseline plans (~2022): 3 weeks of learning followed by a squeezed half-week for integration and remediation.';
    } else {
      rBar.style.gridTemplateColumns = 'repeat(6, 1fr) 1.35fr';
      rBar.innerHTML = `
        <div class="week-cell learn">W1</div>
        <div class="week-cell learn">W2</div>
        <div class="week-cell learn">W3</div>
        <div class="week-cell learn">W4</div>
        <div class="week-cell learn">W5</div>
        <div class="week-cell learn">W6</div>
        <div class="week-cell integ-full">Full W7 · Integrate &amp; Assess</div>
      `;
      rCap.textContent = 'Oct 11, 2026 — Directive No. 501: Expanded to 6 learning weeks + 1 FULL dedicated week for integration, assessment & remediation!';
    }
  }
  r2022.addEventListener('click', () => showRhythm(2022));
  r2026.addEventListener('click', () => showRhythm(2026));
  showRhythm(2022);

  // Exact 13 rows from data/parts/variants.json + web-verified notes!
  const variants = [
    { kind: 'variant', ref: 'g4.u01', main: 'جدتي', alt: 'حفنة نقود', src: 'src.a3', badge: 'cross_verified', note: '2018+ 4AP edition uses جدتي (p. 18); older 2017 printing had حفنة نقود.' },
    { kind: 'variant', ref: 'g4.u04', main: 'البيت البيئي', alt: 'بيوتنا بين الأمس واليوم', src: 'src.a3', badge: 'cross_verified', note: 'Current 4AP textbook includes البيت البيئي (p. 65) instead of بيوتنا بين الأمس واليوم.' },
    { kind: 'variant', ref: 'g3.u03', main: 'عمر الصغير', alt: 'عمر ياسف', src: 'src.c1', badge: 'pending_review', note: 'Refers to the same national hero (Omar Yacef). Keep both searchable.' },
    { kind: 'variant', ref: 'g3.u06', main: 'عادات من الأوراس', alt: 'منطقة الأوراس', src: 'src.b2', badge: 'cross_verified', note: '3AP textbook (p. 102–103) uses عادات من الأوراس.' },
    { kind: 'variant', ref: 'g4.u07', main: 'بهية والقلم', alt: 'ما أعظمك', src: 'src.a6', badge: 'cross_verified', note: '4AP Unit 7 Week 3 reading is widely indexed under both titles.' },
    { kind: 'variant', ref: 'g5.u07', main: 'عزة ومعزوزة', alt: 'عنزة ومعزوزة', src: 'src.a7', badge: 'official_verified', note: '5AP textbook (p. 112–113) confirms عزة ومعزوزة (not عنزة).' },
    { kind: 'variant', ref: 'g3.u01', main: 'الوعد هو الوعد', alt: 'الوعد', src: 'src.b1', badge: 'pending_review', note: 'Shortened vs. full title between guide and plan.' },
    { kind: 'variant', ref: 'g3.u01', main: 'الفراشة والنملة', alt: 'النملة والفراشة', src: 'src.c1', badge: 'pending_review', note: 'Word order flipped between secondary indexes and teacher guide.' },
    { kind: 'supplement', ref: 'g4.u05', main: 'المضارع المنصوب', alt: 'guide-only', src: 'src.a3', badge: 'supplementary', note: 'Listed in 4AP Teacher Guide (src.a3), not in the 2022 annual plan baseline.' },
    { kind: 'supplement', ref: 'g4.u06', main: 'المفعول المطلق', alt: 'guide-only', src: 'src.a3', badge: 'supplementary', note: 'Present in 4AP Teacher Guide; formally taught in 5AP in 2022 plan.' },
    { kind: 'supplement', ref: 'g4.u06', main: 'المضارع المجزوم', alt: 'guide-only', src: 'src.a3', badge: 'supplementary', note: 'Guide-only supplement awaiting local edition confirmation.' },
    { kind: 'supplement', ref: 'g4.u06', main: 'الماضي المبني للمجهول', alt: 'guide-only', src: 'src.a3', badge: 'supplementary', note: 'Guide-only supplement; core plan places passive in 5AP Unit 3 & 6.' },
    { kind: 'supplement', ref: 'g4.u08', main: 'المبني والمعرب', alt: 'guide-only', src: 'src.a3', badge: 'supplementary', note: 'Guide-only supplement; 2022 plan introduces it in 5AP Unit 8.' }
  ];
  const vGrid = document.getElementById('variantGrid');
  function renderVariants(f) {
    const items = f === 'all' ? variants : variants.filter(v => v.kind === f);
    vGrid.innerHTML = items.map(v => {
      const bCls = v.badge === 'official_verified' ? 'green' : v.badge === 'cross_verified' ? 'teal' : v.badge === 'supplementary' ? 'violet' : 'amber';
      return `<div class="variant-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span class="mono" style="font-size:0.74rem;font-weight:700;color:var(--green)">${v.ref}</span>
          <span class="pill ${bCls}" style="font-size:0.68rem">${v.badge}</span>
        </div>
        <div class="variant-compare">
          <span>${v.main}</span>
          <span class="vs">${v.kind === 'variant' ? 'vs' : '·'}</span>
          <span style="color:var(--muted);font-weight:600">${v.alt}</span>
        </div>
        <p class="variant-note">${v.note} <span class="mono" style="font-size:0.7rem;color:var(--muted)">(${v.src})</span></p>
      </div>`;
    }).join('');
  }
  document.querySelectorAll('[data-vfilter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-vfilter]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      renderVariants(btn.dataset.vfilter);
    });
  });
  renderVariants('all');

  /* =========================================================
     7. CHAPTER 4 — INTERACTIVE infer() DOMINO ENGINE
     ========================================================= */
  const inferScenarios = {
    fpl: {
      input: { pos: 'noun', role: 'object', declension: 'inflected', number: 'soundFPlural' },
      rules: [
        { id: 'rule.object', when: 'role:object + declension:inflected', infer: { case: 'acc' } },
        { id: 'rule.fplAcc', when: 'pos:noun + number:soundFPlural + case:acc', infer: { marker: 'kasra', reason: 'substitute' } }
      ],
      steps: [
        { phase: 0, look: 'Column 1 · Supplied Facts', mood: 'look',
          text: 'We place 4 known facts from the README example: <code>pos: noun</code>, <code>role: object</code>, <code>declension: inflected</code>, <code>number: soundFPlural</code>.' },
        { phase: 1, look: 'rule.object lights up!', mood: 'explain',
          text: 'Domino 1 fires! Because <code>role = object</code> AND <code>declension = inflected</code>, <code>rule.object</code> adds a new fact: <strong><code>case: acc</code> (منصوب)</strong>.' },
        { phase: 2, look: 'rule.fplAcc fires next!', mood: 'cheer',
          text: 'That brand-new <code>case: acc</code> wakes up Domino 2! <code>rule.fplAcc</code> fires and concludes: <strong><code>marker: kasra</code></strong> (<code>reason: substitute</code> — الكسرة بدل الفتحة!).' }
      ]
    },
    dual: {
      input: { pos: 'noun', role: 'innaNoun', declension: 'inflected', number: 'dual' },
      rules: [
        { id: 'rule.innaN', when: 'role:innaNoun + declension:inflected', infer: { case: 'acc' } },
        { id: 'rule.dualAcc', when: 'pos:noun + number:dual + case:acc', infer: { marker: 'ya', reason: 'substitute' } }
      ],
      steps: [
        { phase: 0, look: 'Column 1 · Supplied Facts', mood: 'look',
          text: 'Let\'s test <b>الطَّالِبَيْنِ</b> inside our hero sentence! Facts: noun, <code>role: innaNoun</code>, inflected, and <code>number: dual</code> (مثنى).' },
        { phase: 1, look: 'rule.innaN lights up!', mood: 'explain',
          text: 'Domino 1 fires: <span class="ar">إنّ</span> puts its noun in the accusative → <strong><code>case: acc</code></strong>.' },
        { phase: 2, look: 'rule.dualAcc finishes the chain!', mood: 'cheer',
          text: 'Now <code>rule.dualAcc</code> matches and outputs <strong><code>marker: ya</code></strong> (الياء — substitute for fatha!). Notice the exact match with our I\'rab Lab below!' }
      ]
    },
    five: {
      input: { pos: 'verb', tense: 'present', governor: 'lan', declension: 'inflected', form: 'fiveVerbs' },
      rules: [
        { id: 'rule.lan', when: 'verb + present + lan + inflected', infer: { mood: 'subjunctive' } },
        { id: 'rule.fiveSub', when: 'verb + fiveVerbs + subjunctive', infer: { marker: 'dropNun' } }
      ],
      steps: [
        { phase: 0, look: 'Column 1 · Verb Facts', mood: 'look',
          text: 'Now let\'s test <b>يُهْمِلَا</b> after <b>لَنْ</b>: present verb, <code>governor: lan</code>, inflected, and <code>form: fiveVerbs</code> (الأفعال الخمسة).' },
        { phase: 1, look: 'rule.lan fires!', mood: 'explain',
          text: 'Domino 1 triggers: <code>lan</code> (لَنْ) makes a present verb <strong><code>mood: subjunctive</code> (منصوب)</strong>.' },
        { phase: 2, look: 'rule.fiveSub fires!', mood: 'cheer',
          text: 'Domino 2 matches and concludes <strong><code>marker: dropNun</code> (حذف النون)</strong>! That\'s why it is <b>يُهْمِلَا</b>, not <em>يهملانِ</em>.' }
      ]
    },
    conflict: {
      input: { pos: 'noun', role: 'object', declension: 'inflected', number: 'soundFPlural', case: 'nom' },
      conflictKey: 'case',
      rules: [
        { id: 'rule.object', when: 'role:object + declension:inflected', infer: { case: 'acc' }, conflict: true },
        { id: 'rule.fplAcc', when: 'needs case:acc', infer: { marker: 'kasra' }, blocked: true }
      ],
      steps: [
        { phase: 0, look: 'Bad input: case:nom + role:object', mood: 'think',
          text: 'Suppose a student (or AI!) wrongly supplies <code>case: nom</code> (مرفوع) <em>together with</em> <code>role: object</code> (مفعول به).' },
        { phase: 1, look: 'EMERGENCY BRAKE!', mood: 'warn',
          text: '<code>rule.object</code> tries to infer <code>case: acc</code>, but <code>case: nom</code> already exists! Instead of silently overwriting it, <strong><code>infer()</code> flags a conflict</strong> and leaves the contradiction visible for review.' },
        { phase: 2, look: 'Rule 2 safely stays off', mood: 'warn',
          text: 'Because the case is contradicted, <code>rule.fplAcc</code> refuses to claim <code>kasra</code>. Better to pause honestly than teach a wrong answer!' }
      ]
    },
    missing: {
      input: { pos: 'noun', role: 'object', number: 'soundFPlural' },
      rules: [
        { id: 'rule.object', when: 'role:object + declension:inflected', infer: { case: 'acc' }, blocked: true },
        { id: 'rule.fplAcc', when: 'pos:noun + soundFPlural + case:acc', infer: { marker: 'kasra' }, blocked: true }
      ],
      steps: [
        { phase: 0, look: 'declension is missing!', mood: 'think',
          text: 'Here we deliberately forgot to supply <code>declension: inflected</code> (is the word changeable or fixed/مبني?).' },
        { phase: 1, look: 'No domino moves!', mood: 'warn',
          text: 'A <strong>missing premise prevents inference</strong>. <code>rule.object</code> refuses to guess whether the noun is inflected (معرب) or fixed (مبني) — zero hallucinations!' },
        { phase: 2, look: 'Output stays identical to input', mood: 'explain',
          text: 'Result: <code>trace: []</code>. Nothing invented, nothing broken. The UI can ask the teacher or student one clarifying question.' }
      ]
    }
  };

  let curInfKey = 'fpl';
  function renderInfer(phase) {
    const sc = inferScenarios[curInfKey];
    const startEl = document.getElementById('inf-facts-start');
    const rulesEl = document.getElementById('inf-rules-box');
    const outEl = document.getElementById('inf-facts-out');
    const traceEl = document.getElementById('inf-trace');
    const a1 = document.getElementById('inf-arr1');
    const a2 = document.getElementById('inf-arr2');

    startEl.innerHTML = Object.entries(sc.input).map(([k, v]) =>
      `<div class="fact-chip ${sc.conflictKey === k && phase >= 1 ? 'conflict-fact' : ''}"><span>${k}</span><b>${v}</b></div>`
    ).join('');

    const outFacts = { ...sc.input };
    const trace = [];
    let conflicts = [];
    rulesEl.innerHTML = sc.rules.map((r, idx) => {
      let cls = '';
      let status = 'Waiting…';
      if (phase >= idx + 1) {
        if (r.conflict) {
          cls = 'blocked'; status = 'CONFLICT!';
          conflicts.push(`conflict on "case": existing=nom vs rule.object=acc`);
        } else if (r.blocked) {
          cls = 'blocked'; status = 'Premise missing';
        } else {
          cls = 'fired'; status = 'Fired ' + icon('check');
          Object.assign(outFacts, r.infer);
          trace.push(r.id);
        }
      }
      return `<div class="rule-box ${cls}">
        <div style="display:flex;justify-content:space-between;gap:6px"><span class="rid">${r.id}</span><small style="font-weight:700">${status}</small></div>
        <div style="color:var(--muted);margin-top:2px">IF ${r.when}</div>
        <div style="margin-top:2px">THEN ${Object.entries(r.infer).map(([k, v]) => `<b>${k}=${v}</b>`).join(', ')}</div>
      </div>`;
    }).join('');

    outEl.innerHTML = Object.entries(outFacts).map(([k, v]) => {
      const isNew = !(k in sc.input);
      const isConf = sc.conflictKey === k && phase >= 1;
      return `<div class="fact-chip ${isConf ? 'conflict-fact' : isNew ? 'new-fact' : ''}"><span>${k}</span><b>${v}${isNew ? ' ' + icon('star') : ''}</b></div>`;
    }).join('');

    a1.classList.toggle('active', phase >= 1 && !sc.rules[0].blocked);
    a2.classList.toggle('active', phase >= 2 && !sc.rules[1].blocked);
    document.getElementById('inf-in').classList.toggle('spotlight', phase === 0);
    document.getElementById('inf-rules-col').classList.toggle('spotlight', phase === 1);
    document.getElementById('inf-out').classList.toggle('spotlight', phase === 2);

    if (conflicts.length) {
      traceEl.innerHTML = `<span class="err">conflicts: [ "${conflicts[0]}" ]</span>\ntrace: []  // Stopped safely — never overwrote existing fact!`;
    } else {
      traceEl.innerHTML = `<span class="ok">trace: [ ${trace.map(x => `"${x}"`).join(', ')} ]</span>\nconflicts: []  // Clean deterministic check`;
    }
  }
  const inferCoach = createStepper(document.getElementById('inferCoach'), inferScenarios.fpl.steps, (_, s) => renderInfer(s.phase));
  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-preset]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      curInfKey = btn.dataset.preset;
      inferCoach.setSteps(inferScenarios[curInfKey].steps, 0);
    });
  });

  /* =========================================================
     8. CHAPTER 5 — FLAGSHIP I'RAB LAB (مختبر الإعراب)
     ========================================================= */
  const heroSentence = [
    {
      id: 'w0', text: 'إِنَّ', cls: 'cls-part', clsAr: '● حرف', roleAr: 'حرف ناسخ', lemma: 'إِنَّ',
      gov: null, govLabel: '',
      simple: 'كلمة تبدأ بها الجملة للتأكيد، وتغيّر آخر الاسم الذي بعدها.',
      guided: 'حرف توكيد ونصب يدخل على الجملة الاسمية فينصب المبتدأ.',
      mistake: 'Don\'t confuse <b>إِنَّ</b> (emphasis + accusative) with <b>إِنْ</b> (condition or negation) — check the shadda! (<code>case.1287d1f6f131</code>)',
      steps: [
        { ar: 'هذه الكلمة حرف (ليست اسماً ولا فعلاً).', en: 'Word class: Particle (حرف).' },
        { ar: 'تدخل على الجملة الاسمية للتوكيد.', en: 'Meaning: Emphasis particle.' },
        { ar: 'تعمل عمل الناسخ: تنصب اسمها وترفع خبرها.', en: 'Governor effect: assigns acc to its noun.' },
        { ar: 'هي مبنية على الفتح لا محل لها من الإعراب.', en: 'Fixed ending (مبني) — never inflects.' }
      ],
      final: 'إِنَّ: حرفُ توكيدٍ ونصبٍ مبنيٌّ على الفتحِ لا محلَّ لهُ منَ الإعرابِ.'
    },
    {
      id: 'w1', text: 'الطَّالِبَيْنِ', cls: 'cls-noun', clsAr: '■ اسم', roleAr: 'اسم إنّ', lemma: 'طَالِب',
      gov: 'w0', govLabel: 'اسم إنّ (منصوب)',
      simple: 'تدل على تلميذين اثنين، وجاءت بعد «إنّ» فأخذت الياء.',
      guided: 'اسم مثنى سبقته «إنّ»، فهو اسم إنّ منصوب وعلامة نصبه الياء.',
      mistake: 'Watch the <b>fatha before the ya</b> (ـَيْـنِ): that distinguishes Dual (مثنى) from Sound Masculine Plural (ـِـيـنَ)! (<code>case.120f63c9e54d</code>)',
      steps: [
        { ar: 'هذه الكلمة اسم.', en: 'Step 1: Noun (اسم).' },
        { ar: 'تدل على اثنين، فهي مثنى.', en: 'Step 2: Number = Dual (مثنى).' },
        { ar: 'سبقتها «إنّ»، فهي اسم إنّ.', en: 'Step 3: Arc links to governor إِنَّ!' },
        { ar: 'اسم إنّ منصوب.', en: 'Step 4: rule.innaN → case = acc (منصوب).' },
        { ar: 'علامة نصب المثنى الياء.', en: 'Step 5: rule.dualAcc → marker = ya (substitute).' },
        { ar: 'جمعنا كل الخطوات في إعراب واحد واضح!', en: 'Step 6: Full Arabic I\'rab assembled.' }
      ],
      final: 'الطَّالِبَيْنِ: اسمُ إنَّ منصوبٌ وعلامةُ نصبهِ الياءُ لأنَّهُ مثنّى.'
    },
    {
      id: 'w2', text: 'الْمُجْتَهِدَيْنِ', cls: 'cls-noun', clsAr: '■ اسم', roleAr: 'نعت (صفة)', lemma: 'مُجْتَهِد',
      gov: 'w1', govLabel: 'يتبع المنعوت',
      simple: 'كلمة تصف الطالبَينِ، وتلبس نفس الملابس (الـ، مثنى، مذكر، منصوب بالياء)!',
      guided: 'نعت حقيقي يطابق منعوته «الطالبين» في التعريف والتثنية والتذكير والنصب.',
      mistake: 'Because it is definite (<b>الـ</b>) and follows a definite noun, it is <b>نعت (adjective)</b> — NOT حال (circumstantial)! (<code>case.7a1bc65c64a6</code>)',
      steps: [
        { ar: 'هذه الكلمة اسم يصف اسماً قبله.', en: 'Class: Descriptive noun.' },
        { ar: 'تطابق «الطَّالِبَيْنِ» في التعريف والتذكير والتثنية.', en: 'Agreement: matches antecedent!' },
        { ar: 'إذن هي نعت (صفة) تابع لمنعوته في النصب.', en: 'Role: Adjective copying acc from w1.' },
        { ar: 'علامة نصبه الياء لأنه مثنى.', en: 'rule.dualAcc → marker = ya.' }
      ],
      final: 'الْمُجْتَهِدَيْنِ: نعتٌ منصوبٌ وعلامةُ نصبهِ الياءُ لأنَّهُ مثنّى.'
    },
    {
      id: 'w3', text: 'لَنْ', cls: 'cls-part', clsAr: '● حرف', roleAr: 'حرف نصب ونفي', lemma: 'لَنْ',
      gov: null, govLabel: '',
      simple: 'أداة تنفي المستقبل، وتغيّر آخر الفعل المضارع بعدها.',
      guided: 'حرف نفي ونصب واستقبال يدخل على الفعل المضارع.',
      mistake: 'Compare <b>لَنْ</b> (subjunctive / نصب, future negation) vs. <b>لَمْ</b> (jussive / جزم, past negation)! (<code>rule.lan</code> vs <code>rule.lam</code>)',
      steps: [
        { ar: 'هذه الكلمة حرف يدخل على الفعل المضارع.', en: 'Word class: Particle before present verb.' },
        { ar: 'معناه النفي في المستقبل (لن يفعلا أبداً).', en: 'Meaning: Future negation.' },
        { ar: 'ينصب الفعل المضارع بعده.', en: 'Governor: assigns subjunctive mood.' }
      ],
      final: 'لَنْ: حرفُ نصبٍ ونفيٍ واستقبالٍ مبنيٌّ على السكونِ.'
    },
    {
      id: 'w4', text: 'يُهْمِلَا', cls: 'cls-verb', clsAr: '▲ فعل', roleAr: 'فعل مضارع منصوب', lemma: 'أَهْمَلَ',
      gov: 'w3', govLabel: 'منصوب بلن',
      simple: 'فعل يدل على اثنين، وحُذفت نونه لأن «لَنْ» سبقته (كان أصله: يهملانِ).',
      guided: 'فعل مضارع من الأفعال الخمسة، سبقته «لن»، فحُذفت نونه.',
      mistake: '<b>ألف الاثنين (ا)</b> is a pronoun subject — <em>do not</em> add a hidden pronoun (مستتر), and don\'t confuse it with ألف التفريق! (<code>case.1357f0a53cd5</code>)',
      steps: [
        { ar: 'هذه الكلمة فعل مضارع.', en: 'Class: Present verb.' },
        { ar: 'اتصلت به ألف الاثنين، فهو من الأفعال الخمسة.', en: 'Form: fiveVerbs (originally يُهْمِلَانِ).' },
        { ar: 'سبقته أداة النصب «لَنْ».', en: 'Arc connects to governor لَنْ!' },
        { ar: 'rule.lan → مضارع منصوب.', en: 'Mood = subjunctive.' },
        { ar: 'rule.fiveSub → علامة نصبه حذف النون.', en: 'Marker = dropNun!' },
        { ar: 'ألف الاثنين ضمير متصل في محل رفع فاعل.', en: 'Attached pronoun = agent!' }
      ],
      final: 'يُهْمِلَا: فعلٌ مضارعٌ منصوبٌ بـ«لَنْ» وعلامةُ نصبهِ حذفُ النونِ لأنَّهُ منَ الأفعالِ الخمسةِ، وألفُ الاثنينِ ضميرٌ متصلٌ في محلِّ رفعِ فاعلٍ.'
    },
    {
      id: 'w5', text: 'وَاجِبَاتِهِمَا', cls: 'cls-noun', clsAr: '■ اسم', roleAr: 'مفعول به + ضمير', lemma: 'وَاجِب',
      gov: 'w4', govLabel: 'مفعول به (منصوب)',
      simple: 'تتكون من كلمتين متصلتين: «وَاجِبَاتِ» (جمع مؤنث يأخذ الكسرة!) + «هِمَا» (تعود على الطالبين).',
      guided: 'جمع مؤنث سالم وقع عليه الفعل (مفعول به)، منصوب بالكسرة نيابة عن الفتحة، و«هما» مضاف إليه.',
      mistake: '<b>Huge 5th-grade trap!</b> Students want to put a fatha on a direct object — but sound feminine plural takes <b>kasra (ـَاتِ)</b>! (<code>rule.fplAcc</code>)',
      steps: [
        { ar: 'نفصل اللاصق دون كسر الكلمة: وَاجِبَاتِ + هِمَا.', en: '2 clitic segments: host + enclitic pronoun.' },
        { ar: '«وَاجِبَاتِ» اسم جمع مؤنث سالم وقع عليه الفعل.', en: 'Role: Direct object (مفعول به).' },
        { ar: 'rule.object → منصوب، و rule.fplAcc → بالكسرة!', en: 'Marker = kasra (substitute for fatha)!' },
        { ar: '«هِمَا» ضمير متصل في محل جر مضاف إليه.', en: 'Enclitic refers back to الطالبين!' }
      ],
      final: 'وَاجِبَاتِ: مفعولٌ به منصوبٌ وعلامةُ نصبهِ الكسرةُ نيابةً عنِ الفتحةِ لأنَّهُ جمعُ مؤنثٍ سالمٌ، وهو مضافٌ. وَ«هِمَا»: ضميرٌ متصلٌ مبنيٌّ في محلِّ جرٍّ مضافٌ إليهِ.'
    }
  ];

  const irabWordsEl = document.getElementById('irabWords');
  const irabSvg = document.getElementById('irabSvg');
  const irabArena = document.getElementById('irabArena');
  let selectedWordIdx = 1; // Defaults to الطالبين matching the spec!
  let irabStepPhase = 0;

  irabWordsEl.innerHTML = heroSentence.map((w, i) => `
    <button type="button" class="word-btn ${w.cls}" data-wi="${i}">
      <span class="w-ar">${w.text}</span>
      <span class="w-class">${w.clsAr}</span>
      <span class="w-role">${w.roleAr}</span>
    </button>
  `).join('');

  function drawDependencyArcs() {
    const defs = irabSvg.querySelector('defs').outerHTML;
    const arenaRect = irabArena.getBoundingClientRect();
    if (!arenaRect.width) return;
    const btns = Array.from(irabWordsEl.querySelectorAll('.word-btn'));
    const curWord = heroSentence[selectedWordIdx];
    let paths = '';

    heroSentence.forEach((w, i) => {
      if (!w.gov) return;
      const gi = heroSentence.findIndex(x => x.id === w.gov);
      if (gi < 0) return;
      const fromEl = btns[gi].getBoundingClientRect();
      const toEl = btns[i].getBoundingClientRect();
      const x1 = fromEl.left + fromEl.width / 2 - arenaRect.left;
      const y1 = fromEl.top - arenaRect.top;
      const x2 = toEl.left + toEl.width / 2 - arenaRect.left;
      const y2 = toEl.top - arenaRect.top;
      const sameRow = Math.abs(y1 - y2) < 35;
      const isFocused = (i === selectedWordIdx);
      const lift = sameRow ? Math.min(58, Math.max(30, Math.abs(x1 - x2) * 0.25)) : 28;
      const midX = (x1 + x2) / 2;
      const midY = Math.min(y1, y2) - lift;
      const d = `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2 - 2}`;
      const stroke = isFocused ? '#c97a26' : '#7aa99c';
      const sw = isFocused ? 3.2 : 1.7;
      const opacity = isFocused ? 1 : 0.35;
      const dash = isFocused ? '' : 'stroke-dasharray="5 4"';
      const marker = isFocused ? 'url(#arcArrow)' : 'url(#arcArrowSoft)';
      paths += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" ${dash} opacity="${opacity}" marker-end="${marker}" style="transition:all 0.35s"/>`;
      if (isFocused && w.govLabel) {
        paths += `<g transform="translate(${midX}, ${Math.max(18, midY + 8)})">
          <rect x="-56" y="-12" width="112" height="22" rx="11" fill="#fff2dc" stroke="#c97a26" stroke-width="1.5"/>
          <text x="0" y="3" text-anchor="middle" font-family="Noto Sans Arabic, sans-serif" font-size="11" font-weight="700" fill="#80480c">${w.govLabel}</text>
        </g>`;
      }
    });
    irabSvg.innerHTML = defs + paths;
  }

  function updateIrabUI() {
    const w = heroSentence[selectedWordIdx];
    const depth = Number(document.getElementById('gradeDepth').value);
    const depthLabels = {
      1: 'Years 1–2 · Implicit (شفهي ومبسّط)',
      2: 'Years 3–4 · Guided (تصنيف موجّه)',
      3: 'Year 5 · Explicit (إعراب كامل)'
    };
    document.getElementById('gradeDepthLabel').textContent = depthLabels[depth];
    document.getElementById('selWordLabel').textContent = w.text;
    document.getElementById('selWordLemma').textContent = 'lemma: ' + w.lemma;

    irabWordsEl.querySelectorAll('.word-btn').forEach((btn, i) => {
      btn.classList.toggle('selected', i === selectedWordIdx);
      btn.classList.toggle('governor-hl', heroSentence[selectedWordIdx].gov === heroSentence[i].id);
      const isRelated = (i === selectedWordIdx) || (heroSentence[selectedWordIdx].gov === heroSentence[i].id);
      btn.classList.toggle('dimmed', !isRelated);
    });

    const listEl = document.getElementById('irabStepsList');
    const finalEl = document.getElementById('irabFinalLine');
    if (depth === 1) {
      listEl.innerHTML = `<div class="irab-step-item current"><span class="irab-step-num">${icon('star')}</span><div><div class="ar" style="font-weight:700;font-size:1.05rem">${w.simple}</div><small style="color:var(--muted)">Year 1–2 avoids formal grammar labels — same data, gentler words!</small></div></div>`;
      finalEl.hidden = true;
    } else if (depth === 2) {
      listEl.innerHTML = `<div class="irab-step-item current"><span class="irab-step-num">1</span><div><div class="ar" style="font-weight:700">${w.guided}</div><small style="color:var(--muted)">Year 3–4 introduces guided classification before full case formulas.</small></div></div>`;
      finalEl.hidden = true;
    } else {
      listEl.innerHTML = w.steps.map((st, idx) => `
        <div class="irab-step-item ${idx <= irabStepPhase ? 'revealed' : ''} ${idx === irabStepPhase ? 'current' : ''}">
          <span class="irab-step-num">${idx + 1}</span>
          <div>
            <div class="ar" style="font-weight:700;font-size:0.96rem">${st.ar}</div>
            <div style="font-size:0.78rem;color:var(--muted)">${st.en}</div>
          </div>
        </div>
      `).join('');
      finalEl.hidden = irabStepPhase < w.steps.length - 1;
      finalEl.textContent = w.final;
    }

    document.getElementById('irabMetaBody').innerHTML = `
      <p style="margin:0 0 8px"><b>Word class:</b> <span class="ar">${w.clsAr}</span> · <b>Role:</b> <span class="ar">${w.roleAr}</span></p>
      <p style="margin:0 0 8px">${w.gov ? `<b>Governed by:</b> <span class="ar" style="font-weight:700;color:var(--amber-ink)">${heroSentence.find(x => x.id === w.gov).text}</span> (watch the amber arc!)` : '<b>No parent governor:</b> this particle initiates a governing rule.'}</p>
      <div class="card amber" style="margin:10px 0 0;padding:10px 12px;font-size:0.82rem">
        <b>${icon('warning')} Common Mistake / Ambiguity:</b><br>${w.mistake}
      </div>
    `;
    requestAnimationFrame(drawDependencyArcs);
  }

  function makeIrabSteps(w) {
    return w.steps.map((st, idx) => ({
      mood: idx === w.steps.length - 1 ? 'cheer' : idx === 2 ? 'look' : 'explain',
      look: idx === 2 && w.gov ? 'Amber dependency arc!' : w.text,
      text: `<strong><span class="ar">${w.text}</span>:</strong> ${st.en} — <span class="ar" style="font-weight:700">${st.ar}</span>`
    }));
  }

  const irabCoach = createStepper(document.getElementById('irabCoach'), makeIrabSteps(heroSentence[selectedWordIdx]), (idx) => {
    irabStepPhase = idx;
    updateIrabUI();
  });

  irabWordsEl.querySelectorAll('.word-btn').forEach((btn, i) => {
    btn.addEventListener('click', () => {
      selectedWordIdx = i;
      document.getElementById('gradeDepth').value = '3';
      irabCoach.setSteps(makeIrabSteps(heroSentence[i]), 0);
    });
  });
  document.getElementById('gradeDepth').addEventListener('input', updateIrabUI);
  window.addEventListener('resize', drawDependencyArcs);

  // Toggle between Step-by-Step and Blank Skeleton Mode
  const irabStepPane = document.getElementById('irabStepPane');
  const irabSkeletonPane = document.getElementById('irabSkeletonPane');
  document.querySelectorAll('[data-imode]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-imode]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      const isSkel = btn.dataset.imode === 'skeleton';
      irabStepPane.hidden = isSkel;
      irabSkeletonPane.hidden = !isSkel;
      if (!isSkel) requestAnimationFrame(drawDependencyArcs);
    });
  });

  // Blank Skeleton Exercise (Section 9)
  const skelData = {
    talibayn: {
      wordIdx: 1,
      parts: ['الطَّالِبَيْنِ: اسمُ', null, null, 'وعلامةُ نصبهِ', null, 'لأنَّهُ', null, '.'],
      answers: ['إنَّ', 'منصوبٌ', 'الياءُ', 'مثنّى'],
      bank: ['إنَّ', 'كانَ', 'منصوبٌ', 'مرفوعٌ', 'الياءُ', 'الفتحةُ', 'مثنّى', 'مفردٌ']
    },
    yuhmila: {
      wordIdx: 4,
      parts: ['يُهْمِلَا: فعلٌ', null, 'منصوبٌ بـ«لَنْ» وعلامةُ نصبهِ', null, 'لأنَّهُ منَ', null, '.'],
      answers: ['مضارعٌ', 'حذفُ النونِ', 'الأفعالِ الخمسةِ'],
      bank: ['مضارعٌ', 'ماضٍ', 'حذفُ النونِ', 'الفتحةُ', 'الأفعالِ الخمسةِ', 'المعتلِّ الآخرِ']
    },
    wajibat: {
      wordIdx: 5,
      parts: ['وَاجِبَاتِ: مفعولٌ بهِ', null, 'وعلامةُ نصبهِ', null, 'نيابةً عنِ الفتحةِ لأنَّهُ', null, '.'],
      answers: ['منصوبٌ', 'الكسرةُ', 'جمعُ مؤنثٍ سالمٌ'],
      bank: ['منصوبٌ', 'مجرورٌ', 'الكسرةُ', 'الفتحةُ', 'جمعُ مؤنثٍ سالمٌ', 'جمعُ تكسيرٍ']
    }
  };
  let curSkelKey = 'talibayn';
  let skelValues = [];
  let activeSlot = 0;

  function renderSkeleton() {
    const d = skelData[curSkelKey];
    let slotCounter = 0;
    document.getElementById('skelSentence').innerHTML = d.parts.map(p => {
      if (p !== null) return p;
      const si = slotCounter++;
      const val = skelValues[si] || '______';
      return `<button type="button" class="blank-slot ${si === activeSlot ? 'selected-slot' : ''}" data-slot="${si}">${val}</button>`;
    }).join(' ');
    document.querySelectorAll('[data-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSlot = Number(btn.dataset.slot);
        renderSkeleton();
      });
    });
    document.getElementById('skelBank').innerHTML = d.bank.map(word =>
      `<button type="button" class="bank-chip" data-chip="${word}">${word}</button>`
    ).join('');
    document.querySelectorAll('[data-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        skelValues[activeSlot] = btn.dataset.chip;
        if (activeSlot < d.answers.length - 1) activeSlot++;
        document.getElementById('skelFeedback').textContent = '';
        renderSkeleton();
      });
    });
  }
  function loadSkeleton(k) {
    curSkelKey = k;
    skelValues = new Array(skelData[k].answers.length).fill('');
    activeSlot = 0;
    selectedWordIdx = skelData[k].wordIdx;
    document.getElementById('skelFeedback').textContent = '';
    renderSkeleton();
    requestAnimationFrame(drawDependencyArcs);
  }
  document.querySelectorAll('[data-skel]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-skel]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      loadSkeleton(btn.dataset.skel);
    });
  });
  document.getElementById('skelReset').addEventListener('click', () => loadSkeleton(curSkelKey));
  document.getElementById('skelCheck').addEventListener('click', () => {
    const ans = skelData[curSkelKey].answers;
    let right = 0;
    document.querySelectorAll('[data-slot]').forEach((el, i) => {
      const ok = skelValues[i] === ans[i];
      if (ok) right++;
      el.classList.remove('selected-slot', 'correct', 'wrong');
      el.classList.add(ok ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('skelFeedback');
    if (right === ans.length) {
      fb.style.color = 'var(--green)';
      fb.innerHTML = `${icon('trophy')} Excellent! All ${right}/${ans.length} blanks match!`;
    } else {
      fb.style.color = 'var(--coral)';
      fb.textContent = `${right}/${ans.length} right — try clicking any red blank to swap it!`;
    }
  });
  loadSkeleton('talibayn');

  /* =========================================================
     9. CHAPTER 6 — AMBIGUITY LAB (كتب) & UNICODE RULER
     ========================================================= */
  const ambCards = ['amb-r0', 'amb-r1', 'amb-r2'];
  createStepper(document.getElementById('ambCoach'), [
    { surface: 'كتب', focus: null, mood: 'think', look: 'Unvocalized كتب',
      text: 'Without vowel marks (harakat), <b>كتب</b> gives us only 3 bare consonants. Guessing one answer would be wrong 2 out of 3 times!' },
    { surface: 'كَتَبَ', focus: 'amb-r0', mood: 'look', look: 'r0 · كَتَبَ (Active Verb)',
      text: 'Reading <b>r0</b> adds three fathas: <span class="ar">كَتَبَ</span> ("he wrote"). Active past verb — requires an agent (فاعل).' },
    { surface: 'كُتِبَ', focus: 'amb-r1', mood: 'look', look: 'r1 · كُتِبَ (Passive Verb)',
      text: 'Reading <b>r1</b> changes vowels to damma + kasra: <span class="ar">كُتِبَ</span> ("it was written"). Passive past verb — takes a deputy subject (نائب فاعل)!' },
    { surface: 'كُتُب', focus: 'amb-r2', mood: 'cheer', look: 'r2 · كُتُب (Broken Plural Noun)',
      text: 'Reading <b>r2</b> isn\'t even a verb! It\'s <span class="ar">كُتُب</span> ("books", lemma <span class="ar">كِتَاب</span>). Because all 3 are valid, <code>demo.k</code> keeps <code>state: "unresolved"</code> and <code>selectedId: null</code>.' }
  ], (_, step) => {
    document.getElementById('ambSurface').textContent = step.surface;
    ambCards.forEach(id => {
      const el = document.getElementById(id);
      el.classList.toggle('active-reading', id === step.focus);
      el.classList.toggle('spotlight', id === step.focus);
      el.classList.toggle('dimmed', step.focus && id !== step.focus);
    });
  });

  // Live Unicode code-point inspector
  const cpInput = document.getElementById('cpInput');
  const cpWhole = document.getElementById('cpWhole');
  const cpCounts = document.getElementById('cpCounts');
  const cpTray = document.getElementById('cpTray');
  function updateCP(val) {
    const str = val || 'كتب';
    const pts = Array.from(str);
    cpWhole.textContent = str;
    cpCounts.innerHTML = `Unicode code points (<code>Array.from(s).length</code>): <b>${pts.length}</b> &nbsp;·&nbsp; JS UTF-16 units (<code>s.length</code>): <b>${str.length}</b>`;
    cpTray.innerHTML = pts.slice(0, 28).map((ch, idx) => {
      const cp = ch.codePointAt(0);
      const isMark = cp >= 0x064B && cp <= 0x065F;
      const disp = isMark ? '◌' + ch : ch === ' ' ? '␣' : ch;
      return `<div class="cp-tile ${isMark ? 'mark' : ''}">
        <span class="ch">${disp}</span>
        <span class="idx">[${idx}, ${idx + 1})</span><br>
        <span class="hex">U+${cp.toString(16).toUpperCase().padStart(4, '0')}</span>
      </div>`;
    }).join('');
  }
  document.querySelectorAll('[data-cp]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cp]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      cpInput.value = btn.dataset.cp;
      updateCP(btn.dataset.cp);
    });
  });
  cpInput.addEventListener('input', () => updateCP(cpInput.value));
  updateCP(cpInput.value);

  /* =========================================================
     10. CHAPTER 7 — INTERACTIVE TRANSFORMATION STUDIO
     ========================================================= */
  const morphPresets = {
    passive: {
      summary: 'Active voice → Passive voice (المبني للمعلوم ← المبني للمجهول)',
      steps: [
        { boxes: [{ ar: 'كَتَبَ', lbl: 'فعل ماضٍ معلوم', hi: false }, { ar: 'التِّلْمِيذُ', lbl: 'فاعل مرفوع', hi: false }, { ar: 'الدَّرْسَ', lbl: 'مفعول به منصوب', hi: false }],
          mood: 'look', look: 'Full Active Sentence',
          text: 'Start with an active sentence: <b>كَتَبَ التِّلْمِيذُ الدَّرْسَ</b> ("The student wrote the lesson"). We know who did the writing.' },
        { boxes: [{ ar: 'كُتِبَ', lbl: 'ضُمّ أوله وكُسر ما قبل آخره', hi: true }, { ar: 'التِّلْمِيذُ', lbl: 'سيُحذف الفاعل', hi: false }, { ar: 'الدَّرْسَ', lbl: 'ينتظر مكان الفاعل', hi: false }],
          mood: 'explain', look: 'Verb vowels flip!',
          text: 'Step 1: Flip the verb vowels: damma on the 1st letter, kasra before the last → <b>كَتَبَ → كُتِبَ</b>.' },
        { boxes: [{ ar: 'كُتِبَ', lbl: 'فعل مبني للمجهول', hi: false }, { ar: 'التِّلْمِيذُ', lbl: 'حُذف الفاعل', fade: true }, { ar: 'الدَّرْسَ', lbl: 'يتقدّم للرفع…', hi: true }],
          mood: 'think', look: 'Agent disappears!',
          text: 'Step 2: Remove the doer (<b>التِّلْمِيذُ</b>) because we are shifting focus onto the lesson itself.' },
        { boxes: [{ ar: 'كُتِبَ', lbl: 'فعل مبني للمجهول', hi: false }, { ar: 'الدَّرْسُ', lbl: 'نائب فاعل مرفوع (بالضمة!)', hi: true }],
          mood: 'cheer', look: 'الدَّرْسُ becomes نائب فاعل!',
          text: 'Step 3: The object slides into the agent\'s empty seat and switches from <b>fatha</b> to <b>damma</b>: <b>كُتِبَ الدَّرْسُ</b>!' }
      ]
    },
    student: {
      summary: 'Singular → Dual → Broken Plural (جمع تكسير)',
      steps: [
        { boxes: [{ ar: 'الطَّالِبُ', lbl: 'مفرد · ضمة ظاهرة', hi: true }, { ar: 'الطَّالِبَانِ', lbl: 'مثنى', hi: false }, { ar: 'الطُّلَّابُ', lbl: 'جمع تكسير', hi: false }],
          mood: 'look', look: 'Singular noun', text: 'Start with <b>الطَّالِبُ</b> (one student). In nominative position it takes the original <b>damma</b>.' },
        { boxes: [{ ar: 'الطَّالِبُ', lbl: 'مفرد', hi: false }, { ar: 'الطَّالِبَانِ', lbl: 'مثنى · رفع بالألف (+انِ)', hi: true }, { ar: 'الطُّلَّابُ', lbl: 'جمع تكسير', hi: false }],
          mood: 'explain', look: 'Dual adds ـانِ', text: 'Add <b>ـانِ</b> for nominative dual (<b>ـيْنِ</b> for accusative/genitive). Notice the stem stays completely intact!' },
        { boxes: [{ ar: 'الطَّالِبُ', lbl: 'مفرد', hi: false }, { ar: 'الطَّالِبَانِ', lbl: 'مثنى', hi: false }, { ar: 'الطُّلَّابُ', lbl: 'جمع تكسير · ضمة', hi: true }],
          mood: 'cheer', look: 'Stem breaks internally!', text: 'Unlike sound plurals, <b>الطُّلَّابُ</b> rearranges the inside of the word (broken plural) — so it returns to taking normal vowels (<b>damma</b>)!' }
      ]
    },
    teacher: {
      summary: 'Singular → Dual → Sound Masculine Plural (جمع مذكر سالم)',
      steps: [
        { boxes: [{ ar: 'الْمُعَلِّمُ', lbl: 'مفرد · ضمة', hi: true }, { ar: 'الْمُعَلِّمَانِ', lbl: 'مثنى', hi: false }, { ar: 'الْمُعَلِّمُونَ', lbl: 'جمع مذكر سالم', hi: false }],
          mood: 'look', look: 'Singular stem', text: 'Base word: <b>الْمُعَلِّمُ</b> (one male teacher). Watch the stem stay "sound" (unbroken) across all three forms!' },
        { boxes: [{ ar: 'الْمُعَلِّمُ', lbl: 'مفرد', hi: false }, { ar: 'الْمُعَلِّمَانِ', lbl: 'مثنى · بالألف', hi: true }, { ar: 'الْمُعَلِّمُونَ', lbl: 'جمع مذكر سالم', hi: false }],
          mood: 'explain', look: 'Dual · alif', text: 'Two teachers = <b>الْمُعَلِّمَانِ</b>. Substitute marker = <b>alif</b> (<code>rule.dualNom</code>).' },
        { boxes: [{ ar: 'الْمُعَلِّمُ', lbl: 'مفرد', hi: false }, { ar: 'الْمُعَلِّمَانِ', lbl: 'مثنى', hi: false }, { ar: 'الْمُعَلِّمُونَ', lbl: 'جمع مذكر سالم · بالواو', hi: true }],
          mood: 'cheer', look: 'Plural · waw!', text: '3+ teachers = <b>الْمُعَلِّمُونَ</b>! Substitute marker = <b>waw</b> (<code>rule.mplNom</code>). Compare this with feminine <b>المعلمةُ ← المعلمتانِ ← المعلماتُ</b>!' }
      ]
    },
    five: {
      summary: 'Five Verbs Mood Shift (الأفعال الخمسة مع لن ولم)',
      steps: [
        { boxes: [{ ar: 'يَكْتُبَانِ', lbl: 'مرفوع · ثبوت النون', hi: true }, { ar: 'لَنْ يَكْتُبَا', lbl: 'منصوب', hi: false }, { ar: 'لَمْ يَكْتُبَا', lbl: 'مجزوم', hi: false }],
          mood: 'look', look: 'No governor yet', text: 'With no governor before it, <b>يَكْتُبَانِ</b> keeps its nun (<code>rule.fiveInd → retainNun</code>).' },
        { boxes: [{ ar: 'يَكْتُبَانِ', lbl: 'مرفوع', hi: false }, { ar: 'لَنْ يَكْتُبَا', lbl: 'منصوب · حذف النون', hi: true }, { ar: 'لَمْ يَكْتُبَا', lbl: 'مجزوم', hi: false }],
          mood: 'explain', look: 'لَنْ drops the nun!', text: 'Place <b>لَنْ</b> before it → <code>rule.lan</code> + <code>rule.fiveSub</code> → nun vanishes: <b>لَنْ يَكْتُبَا</b>!' },
        { boxes: [{ ar: 'يَكْتُبَانِ', lbl: 'مرفوع', hi: false }, { ar: 'لَنْ يَكْتُبَا', lbl: 'منصوب', hi: false }, { ar: 'لَمْ يَكْتُبَا', lbl: 'مجزوم · حذف النون', hi: true }],
          mood: 'cheer', look: 'لَمْ also drops the nun!', text: 'Place <b>لَمْ</b> before it → <code>rule.lam</code> + <code>rule.fiveJus</code> → nun vanishes too: <b>لَمْ يَكْتُبَا</b>!' }
      ]
    }
  };
  let curMorph = 'passive';
  function renderMorph(s) {
    document.getElementById('morphSummary').textContent = morphPresets[curMorph].summary;
    document.getElementById('morphStage').innerHTML = s.boxes.map((b, i) => `
      ${i > 0 ? '<span class="morph-arrow">←</span>' : ''}
      <div class="morph-box ${b.hi ? 'active-morph spotlight' : ''} ${b.fade ? 'fade-out' : ''}">
        <div class="m-ar">${b.ar}</div>
        <div class="m-label ar">${b.lbl}</div>
      </div>
    `).join('');
  }
  const morphCoach = createStepper(document.getElementById('morphCoach'), morphPresets.passive.steps, (_, s) => renderMorph(s));
  document.querySelectorAll('[data-mp]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mp]').forEach(b => b.classList.remove('active-tab'));
      btn.classList.add('active-tab');
      curMorph = btn.dataset.mp;
      morphCoach.setSteps(morphPresets[curMorph].steps, 0);
    });
  });

  /* =========================================================
     11. CHAPTER 8 — 3-WAY MERGE & OFFLINE SERVICE WORKER
     ========================================================= */
  const mergeScenarios = {
    clean: {
      base: { label: 'المثنى', status: 'synthesis', tagRefs: ['tag.dual'] },
      left: { label: 'المثنى', status: 'verified', tagRefs: ['tag.dual'] },
      right: { label: 'المثنى', status: 'synthesis', tagRefs: ['tag.dual', 'tag.case'] },
      steps: [
        { phase: 0, look: 'Base Snapshot', mood: 'look',
          text: 'Both editors start from the exact same complete ancestor snapshot (<b>Base</b>).' },
        { phase: 1, look: 'Left & Right edits', mood: 'explain',
          text: 'Left upgrades <code>status</code> to <b>"verified"</b>. Right adds <code>"tag.case"</code> to <code>tagRefs</code>. Notice they touched <em>different</em> fields!' },
        { phase: 2, look: 'Automatic clean merge!', mood: 'cheer',
          text: '<code>reconcile()</code> merges both edits safely into one combined record — zero lost work, zero conflicts!' }
      ]
    },
    conflict: {
      base: { label: 'عزة ومعزوزة', status: 'review', tagRefs: ['strand.reading'] },
      left: { label: 'عزة ومعزوزة (p.112)', status: 'review', tagRefs: ['strand.reading'] },
      right: { label: 'عنزة ومعزوزة', status: 'review', tagRefs: ['strand.reading'] },
      steps: [
        { phase: 0, look: 'Base Snapshot', mood: 'look',
          text: 'Both editors start from the same record for <code>g5.u07</code> reading text.' },
        { phase: 1, look: 'Both edited "label" differently!', mood: 'warn',
          text: 'Left fixed the label with page proof; Right pasted the older variant title into the <em>exact same field</em> (<code>label</code>).' },
        { phase: 2, look: 'Conflict safely exposed!', mood: 'warn',
          text: '<code>reconcile()</code> refuses to guess! It returns <code>value: null</code> and <code>conflictingPaths: ["label"]</code> so a human teacher resolves it!' }
      ]
    }
  };
  let curMerge = 'clean';
  function renderMerge(phase) {
    const sc = mergeScenarios[curMerge];
    const fmt = (obj, diffFields, confFields) => Object.entries(obj).map(([k, v]) => {
      const val = JSON.stringify(v);
      const cls = confFields.includes(k) ? 'snap-conf' : diffFields.includes(k) ? 'snap-diff' : '';
      return `<div>${k}: <span class="${cls}">${val}</span></div>`;
    }).join('');
    const leftDiff = curMerge === 'clean' && phase >= 1 ? ['status'] : [];
    const rightDiff = curMerge === 'clean' && phase >= 1 ? ['tagRefs'] : [];
    const conf = curMerge === 'conflict' && phase >= 1 ? ['label'] : [];
    document.getElementById('mergeGrid').innerHTML = `
      <div class="snap-card ${phase === 0 ? 'spotlight' : ''}"><h4>Common Base</h4>${fmt(sc.base, [], [])}</div>
      <div class="snap-card ${phase === 1 ? 'spotlight' : ''}"><h4>Left Snapshot</h4>${fmt(sc.left, leftDiff, conf)}</div>
      <div class="snap-card ${phase === 1 ? 'spotlight' : ''}"><h4>Right Snapshot</h4>${fmt(sc.right, rightDiff, conf)}</div>
    `;
    const out = document.getElementById('mergeOutput');
    if (phase < 2) {
      out.textContent = '// Click "Next →" to run reconcile(base, left, right)…';
    } else if (curMerge === 'clean') {
      out.innerHTML = `<span class="ok">${icon('check')} merged: { label: "المثنى", status: "verified", tagRefs: ["tag.dual","tag.case"] }\nconflictingPaths: []</span>`;
    } else {
      out.innerHTML = `<span class="err">${icon('cross')} value: null\nconflictingPaths: [ "label" ]  // Human review required!</span>`;
    }
  }
  const mergeCoach = createStepper(document.getElementById('mergeCoach'), mergeScenarios.clean.steps, (_, s) => renderMerge(s.phase));
  document.getElementById('mergeCleanBtn').addEventListener('click', (e) => {
    e.target.classList.add('active-tab');
    document.getElementById('mergeConflictBtn').classList.remove('active-tab');
    curMerge = 'clean'; mergeCoach.setSteps(mergeScenarios.clean.steps, 0);
  });
  document.getElementById('mergeConflictBtn').addEventListener('click', (e) => {
    e.target.classList.add('active-tab');
    document.getElementById('mergeCleanBtn').classList.remove('active-tab');
    curMerge = 'conflict'; mergeCoach.setSteps(mergeScenarios.conflict.steps, 0);
  });

  // Service Worker Offline Simulation
  createStepper(document.getElementById('swCoach'), [
    { ver: 'mersel-ar:...:2', vault: [], net: 'online', p1: true, p2: true, badge: 'Online · First Visit', focus: 'sw-worker', mood: 'look', look: 'install event',
      text: 'On the student\'s first visit, <code>sw.js</code> opens cache <code>mersel-ar:...:2</code> and downloads the app shell plus all 8 JSON packs.' },
    { ver: 'mersel-ar:...:2', vault: ['shell', 'core', 'g1–g5', 'analysis', 'variants'], net: 'online', p1: false, p2: false, badge: 'متاح دون اتصال ' + icon('check'), focus: 'sw-worker', mood: 'happy', look: 'Cache Vault filled!',
      text: 'All 8 packs are safely stored inside the browser! The green badge turns on (<span class="ar" style="font-weight:700">متاح دون اتصال</span> — Ready offline).' },
    { ver: 'mersel-ar:...:3', vault: ['shell v3', '8 packs v3'], net: 'online', p1: false, p2: true, badge: 'Cache Upgraded → v3', focus: 'sw-worker', mood: 'explain', look: 'activate event',
      text: 'When a new version releases, bump <code>version</code> in <code>sw.js</code>. On <code>activate</code>, it deletes ONLY old <code>mersel-ar:...:2</code> caches — leaving unrelated apps on the same domain untouched!' },
    { ver: 'mersel-ar:...:3', vault: ['shell v3', '8 packs v3'], net: 'offline', p1: false, p2: false, badge: icon('offline') + ' Offline Mode', focus: 'sw-net', mood: 'warn', look: 'Internet disconnected!',
      text: 'Student loses Wi-Fi (just like <code>ctx.set_offline(True)</code> in <code>tests/browser.py</code>). Origin cloud is unreachable!' },
    { ver: 'mersel-ar:...:3', vault: ['shell v3', '8 packs v3'], net: 'offline', p1: true, p2: false, badge: icon('offline') + ' Loaded from Cache!', focus: 'sw-browser', mood: 'cheer', look: 'Instant offline reload!',
      text: 'Student hits Reload! The Service Worker intercepts the <code>GET</code> request, matches cache with <code>{ignoreSearch: true}</code>, and serves Grade 5 with zero internet!' }
  ], (_, step) => {
    document.getElementById('sw-ver-txt').textContent = step.ver;
    document.getElementById('swStatusPill').innerHTML = step.badge;
    document.getElementById('sw-vault').innerHTML = step.vault.map(x => `<span class="pill green" style="font-size:0.65rem;padding:2px 6px">${x}</span>`).join('');
    const netNode = document.getElementById('sw-net');
    netNode.classList.toggle('offline', step.net === 'offline');
    document.getElementById('sw-net-ico').innerHTML = step.net === 'offline' ? icon('offline') : icon('cloud');
    document.getElementById('sw-net-sub').textContent = step.net === 'offline' ? 'No Internet' : 'Connected';
    document.getElementById('sw-p1').classList.toggle('active', step.p1);
    document.getElementById('sw-p2').classList.toggle('active', step.p2);
    document.getElementById('sw-p2').classList.toggle('blocked', step.net === 'offline');
    ['sw-browser', 'sw-worker', 'sw-net'].forEach(id => {
      document.getElementById(id).classList.toggle('spotlight', id === step.focus);
    });
  });

  /* =========================================================
     12. CHAPTER 9 — 6-PHASE INTERACTIVE ROADMAP
     ========================================================= */
  const phases = [
    { name: 'Phase 1 · Foundation', status: 'Start Here',
      items: ['Restore/import the 9 missing runtime files (<code>engine.mjs</code>, <code>app.mjs</code>, <code>package.json</code>, etc.)', 'Merge Oct 2026 Directive 501 pacing (6+1 weeks) + edition provenance fields', 'Create self-hosted Arabic fonts, design tokens &amp; installable PWA manifest + icons'] },
    { name: 'Phase 2 · Core World', status: 'Student UX',
      items: ['Animated homepage with Little Mersel mascot &amp; offline badge', '5 distinct educational worlds (Years 1–5) with unique palettes &amp; focus', 'Interactive learning map + chapter &amp; progressive lesson viewer (ألاحظ ← أكتشف ← أستنتج ← أتدرب)'] },
    { name: 'Phase 3 · I\'rab Lab', status: 'Flagship',
      items: ['Word-by-word workspace with live SVG dependency arcs', '6-step animated reasoning + Grade Depth Slider', 'Configurable Blank Skeleton exercise engine (masking role, case, marker, reason)'] },
    { name: 'Phase 4 · Labs &amp; Bank', status: 'Practice',
      items: ['Morphology (صرف وتحويل) &amp; Spelling (إملاء) animation studios', 'Complete offline Sentence Bank UI (import, duplicate check, error detection)', 'Keep the 200-sentence bank intentionally empty for the human author'] },
    { name: 'Phase 5 · Teacher &amp; Smart', status: 'Authoring',
      items: ['Separate Teacher Mode for JSON import/export, diffing &amp; conflict resolution', 'Local multi-profile student progress in IndexedDB (XP, streaks, stars)', 'Concept-level spaced repetition (e.g., drills <code>rule.fplAcc</code> when weak)'] },
    { name: 'Phase 6 · QA &amp; Optional AI', status: 'Hardening',
      items: ['Disabled-by-default AI adapter with explicit consent, schema check &amp; Retry-After handling', 'Automated unit, linguistic, offline PWA &amp; RTL visual tests across 320px → 1920px', 'Static deploy guide for GitHub Pages (<code>/Mersel_Arabic/</code>) &amp; Cloudflare Pages'] }
  ];
  const phaseTabsEl = document.getElementById('phaseTabs');
  const phaseDetailEl = document.getElementById('phaseDetail');
  function selectPhase(i) {
    phaseTabsEl.querySelectorAll('button').forEach((b, idx) => b.classList.toggle('active-tab', idx === i));
    const p = phases[i];
    phaseDetailEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <strong style="font-size:1.02rem;color:var(--green)">${p.name}</strong>
        <span class="pill violet">${p.status}</span>
      </div>
      <ul style="margin:0;padding-left:20px;color:var(--ink-soft);font-size:0.92rem;line-height:1.7">
        ${p.items.map(t => `<li>${t}</li>`).join('')}
      </ul>
    `;
  }
  phaseTabsEl.innerHTML = phases.map((p, i) => `<button type="button" class="btn sm" data-phi="${i}">${p.name}</button>`).join('');
  phaseTabsEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => selectPhase(Number(b.dataset.phi))));
  selectPhase(0);

})();
