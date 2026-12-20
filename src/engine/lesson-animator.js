import {icon, withIcons} from '../icons.js';
import { createStepController, mountArcSync } from './animation-controller.js';
import { buildLetterPairAnimation } from './letter-pairs-data.js';
import { CONCEPT_ANIMATIONS, buildStrandAnimation, vocabularyFor, exampleFor } from './concept-animations.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

/**
 * Resolves a multi-step animated sequence for ANY of the 746 canonical lessons.
 * Priority:
 *  1) Bespoke 28-letter pair phonics (covers all 14 G1 letter-pair lessons)
 *  2) Canonical concept tags (`tag.*` from core.json — all 62 covered!)
 *  3) Strand-specific guided animation journey (covers remaining lessons)
 */
export function resolveLessonAnimation(canonicalLesson, R) {
  // 1) Letter pair detection (e.g., "م ب", "ص ض", "ف ا", "و ي")
  if (canonicalLesson.strandRef === 'strand.spelling') {
    const pair = buildLetterPairAnimation(canonicalLesson.label);
    if (pair) return pair;
  }

  const specific = vocabularyFor(canonicalLesson) || exampleFor(canonicalLesson);
  if (specific) return specific;
  // 2) Concept-driven animations (all 62 canonical tags in core.json)
  const tagSteps = [];
  const matchedTags = [];
  for (const tagId of canonicalLesson.tagRefs || []) {
    // Avoid false كان matches in المكان and أركانها.
    if (tagId === 'tag.kana' && !/(^| )و?(كان|ليس|صار|أصبح|ظل)/.test(canonicalLesson.label)) continue;
    if (CONCEPT_ANIMATIONS[tagId]) {
      matchedTags.push(R[tagId]?.label || tagId);
      for (const st of CONCEPT_ANIMATIONS[tagId]) tagSteps.push({ ...st });
    }
  }
  if (tagSteps.length > 0) {
    // Cap cleanly at 6 steps so learners aren't overwhelmed; keep G1-G2 brief.
    const maxSteps = canonicalLesson.delivery?.mode === 'implicit' ? 4 : 6;
    return {
      source: 'concept-animated',
      provenance: `مثال مفهومي متحرّك (${matchedTags.slice(0, 3).join(' · ')})`,
      steps: tagSteps.slice(0, maxSteps)
    };
  }

  // 3) Strand-guided animated fallback
  return {
    source: 'strand-guided',
    provenance: 'سيناريو تدريبي موجّه (وليس نص الكتاب الرسمي)',
    steps: buildStrandAnimation(canonicalLesson, R)
  };
}

/**
 * Mounts the universal interactive animated stage onto any container element.
 * Returns a cleanup dispose() callback (stops timers, ResizeObserver, speechSynthesis).
 */
export function mountAnimatedLessonStage(container, {
  canonicalLesson,
  R,
  speed = 1,
  reduceMotion = false,
  customAnimation = null,
  onSpeedChange = () => {}
}) {
  const animData = customAnimation || resolveLessonAnimation(canonicalLesson, R);
  const steps = [...animData.steps];
  if (steps.length === 1) {
    const s = steps[0];
    if (s.verses) {
      steps.splice(0, 1, ...s.verses.map(line => ({ ...s, explain: line })));
    } else if (s.bubbles) {
      steps.unshift({ ...s, bubbles: s.bubbles.slice(0,1), explain: 'فكّر في إجابتك قبل الانتقال إلى الخطوة التالية.' });
    } else {
      steps.unshift({ q: canonicalLesson.label, look: 'ألاحظ', anim: 'slide',
        words: s.words?.map(({text,id}) => ({text,id})) || [{id:'prompt', text: canonicalLesson.label}],
        explain: 'اقرأ المثال وحاول تحديد ما يربطه بعنوان الدرس، ثم اكشف الشرح.' });
    }
  }
  let showWhy = false;
  let stopArcs = null;
  let curState = { step: 0, total: steps.length, playing: false, speed: Number(speed) || 1 };

  const render = () => {
    const s = steps[curState.step];
    const animClass = `anim-${s.anim || 'pop'}`;

    container.innerHTML = `
      <div class="anim-shell">
        <div class="anim-topbar">
          <strong>${icon('spark')} ${esc(canonicalLesson.label)} (${curState.step + 1}/${steps.length})</strong>
          <div class="stage-tools">
            <span class="anim-provenance">${esc(animData.provenance)}</span>
            <div class="speed-box" role="group" aria-label="سرعة الحركة">
              ${[['1.75', 'بطيء'], ['1', 'عادي'], ['0.55', 'سريع']].map(([v, l]) =>
                `<button type="button" data-aspd="${v}" class="${String(curState.speed) === v ? 'active' : ''}">${l}</button>`).join('')}
            </div>
            <button type="button" class="btn sm" id="aPlayBtn" ${reduceMotion ? "hidden" : ""}>${curState.playing ? icon('pause') + ' إيقاف' : icon('play') + ' تشغيل'}</button>
          </div>
        </div>

        <div class="anim-stage ${animClass}" id="aCanvas">
          ${s.q ? `<div class="q-banner">${esc(s.q)}</div>` : ''}
          <svg class="anim-svg" id="aSvg" aria-hidden="true"></svg>

          ${s.letterGrid ? `<div class="aletter-grid">
            ${['منفرد', 'أول', 'وسط', 'آخر'].map((posLbl, i) => `
              <div class="aletter-box ${i === s.letterGrid.activeIdx ? 'active' : ''}">
                <span class="g">${esc(s.letterGrid.forms[i])}</span>
                <small>${posLbl}</small>
              </div>`).join('')}
          </div>` : ''}

          ${s.bubbles ? `<div class="anim-bubbles">
            ${s.bubbles.map(b => `<div class="abubble ${b.side === 'left' ? 'left' : 'right'}">
              <small>${esc(b.who)}</small>${esc(b.text)}
            </div>`).join('')}
          </div>` : ''}

          ${s.verses ? `<div class="anim-verses">
            ${s.verses.map((v, i) => `<div class="averse ${i === curState.step % s.verses.length ? 'active' : ''}">${esc(v)}</div>`).join('')}
          </div>` : ''}

          ${s.words?.length ? `<div class="anim-track">
            ${s.words.map(w => `<div class="atile ${esc(w.cls || '')}" id="${esc(w.id)}">
              <span class="a-word">${esc(w.text)}</span>
              ${w.role ? `<span class="a-role">${withIcons(esc(w.role))}</span>` : ''}
              ${w.sub ? `<span class="a-sub">${esc(w.sub)}</span>` : ''}
            </div>`).join('')}
          </div>` : ''}

          ${s.beats?.length ? `<div class="abeat-wrap">
            ${s.beats.map(b => `<div class="abeat-item">
              <strong style="font-size:0.8rem">${esc(b.label)}</strong>
              <div class="abeat-track"><span class="abeat-fill" style="width:${b.pct}%;background:${esc(b.color)}"></span></div>
            </div>`).join('')}
          </div>` : ''}

          ${s.loupe ? `<div class="aloupe">
            <div class="aloupe-circle">${esc(s.loupe.glyph)}</div>
            <div><strong>${esc(s.loupe.title)}</strong><span>${esc(s.loupe.desc)}</span></div>
          </div>` : ''}
        </div>

        <div class="coach-bar">
          <div class="coach-meta">
            <span class="chip part">${icon('eye')} ${esc(s.look || 'تأمّل الحركة')}</span>
          </div>
          <p class="coach-text">${s.explain}</p>
          ${s.why && showWhy ? `<div class="coach-why"><strong>لماذا؟</strong> ${esc(s.why)}</div>` : ''}
        </div>

        <div class="stage-controls">
          <div class="step-dots">
            ${steps.map((_, i) => `<button type="button" class="sdot ${i < curState.step ? 'done' : i === curState.step ? 'active' : ''}" data-aj="${i}" aria-label="الخطوة ${i + 1}"></button>`).join('')}
          </div>
          <div class="ctrl-row">
            <button type="button" class="btn sm" id="aPrev" ${curState.step === 0 ? 'disabled' : ''}>→ السابق</button>
            <button type="button" class="btn sm" id="aReplay">↺ إعادة</button>
            ${s.why ? `<button type="button" class="btn sm warm" id="aWhy">${showWhy ? 'إخفاء' : 'لماذا؟'}</button>` : ''}
            <button type="button" class="btn sm primary" id="aNext" ${curState.step === steps.length - 1 ? 'disabled' : ''}>التالي ←</button>
          </div>
        </div>
      </div>`;

    container.querySelectorAll('[data-aspd]').forEach(b => b.addEventListener('click', () => {
      const spd = b.dataset.aspd;
      document.documentElement.style.setProperty('--speed', spd);
      onSpeedChange(spd);
      ctrl.setSpeed(spd);
    }));
    container.querySelector('#aPlayBtn').addEventListener('click', () => ctrl.toggle());
    container.querySelector('#aPrev').addEventListener('click', () => { showWhy = false; ctrl.prev(); });
    container.querySelector('#aNext').addEventListener('click', () => { showWhy = false; ctrl.next(); });
    container.querySelector('#aReplay').addEventListener('click', () => { showWhy = false; ctrl.replay(); });
    container.querySelector('#aWhy')?.addEventListener('click', () => { showWhy = !showWhy; render(); });
    container.querySelectorAll('[data-aj]').forEach(b => b.addEventListener('click', () => {
      showWhy = false; ctrl.jump(Number(b.dataset.aj));
    }));

    stopArcs?.();
    stopArcs = mountArcSync(
      container.querySelector('#aSvg'),
      container.querySelector('#aCanvas'),
      () => s.arrows || [],
      () => reduceMotion
    );
  };

  const ctrl = createStepController({
    total: steps.length,
    speed,
    reduceMotion,
    onChange(next) { if (next.step !== curState.step) showWhy = false; curState = next; render(); }
  });

  render();

  return () => {
    ctrl.dispose();
    stopArcs?.();
  };
}
