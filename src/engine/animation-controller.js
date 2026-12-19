let svgSeq = 0;

export function createStepController({ total, initialStep = 0, speed = 1, reduceMotion = false, onChange }) {
  let step = Math.max(0, Math.min(total - 1, initialStep));
  let playing = false;
  let timer = null;
  let curSpeed = Number(speed) || 1;

  const stop = () => {
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
  };

  const emit = () => onChange({ step, total, playing, speed: curSpeed });

  const play = () => {
    if (reduceMotion || total <= 1) { stop(); emit(); return; }
    stop();
    if (step === total - 1) step = 0;
    playing = true;
    const ms = Math.max(700, Math.round(2800 * curSpeed));
    timer = setInterval(() => {
      if (step < total - 1) { step++; emit(); }
      else { stop(); emit(); }
    }, ms);
    emit();
  };

  return {
    play,
    pause() { stop(); emit(); },
    toggle() { playing ? this.pause() : play(); },
    next() { stop(); if (step < total - 1) step++; emit(); },
    prev() { stop(); if (step > 0) step--; emit(); },
    replay() { stop(); step = 0; emit(); },
    jump(i) { stop(); step = Math.max(0, Math.min(total - 1, Number(i) || 0)); emit(); },
    setSpeed(s) {
      curSpeed = Number(s) || 1;
      if (playing) play(); else emit();
    },
    setReduceMotion(rm) {
      reduceMotion = Boolean(rm);
      if (reduceMotion) stop();
      emit();
    },
    dispose: stop
  };
}

export function drawDependencyArcs(svgEl, canvasEl, arrows = [], reduceMotion = false) {
  if (!svgEl || !canvasEl) return;
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const banner = canvasEl.querySelector('.q-banner');
  const minLabelY = banner
    ? Math.max(40, banner.getBoundingClientRect().bottom - rect.top + 16)
    : 32;

  const uid = svgEl.dataset.uid || (svgEl.dataset.uid = `mersel-svg-${++svgSeq}`);
  const palette = ['#a65f06', '#1565c0', '#c42955', '#6b41b3', '#127d5a', '#9b3074'];
  const defs = `<defs>${palette.map((hex, i) => `
    <marker id="${uid}-m${i}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${hex}"/>
    </marker>`).join('')}</defs>`;

  let body = '';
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
    const lift = Math.max(24, Math.min(48, Math.abs(x1 - x2) * 0.24));
    const my = Math.max(minLabelY, Math.min(y1, y2) - lift);
    const ci = Math.max(0, palette.indexOf(a.color || '#a65f06'));
    const hex = palette[ci];
    const len = Math.max(100, Math.hypot(x2 - x1, y2 - y1) + lift * 1.4);

    body += `<path d="M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}" fill="none" stroke="${hex}"
      stroke-width="2.8" stroke-linecap="round" marker-end="url(#${uid}-m${ci})"
      ${reduceMotion ? '' : `stroke-dasharray="${len}" stroke-dashoffset="${len}"`}>
      ${reduceMotion ? '' : `<animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="0.45s" fill="freeze"/>`}
    </path>`;

    if (a.label) {
      const ly = Math.max(minLabelY, my - 2);
      const safeLabel = String(a.label).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));
      body += `<g transform="translate(${mx},${ly})">
        <rect x="-48" y="-11" width="96" height="22" rx="11" fill="#fff" stroke="${hex}" stroke-width="1.6"/>
        <text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="${hex}">${safeLabel}</text>
      </g>`;
    }
  }
  svgEl.innerHTML = defs + body;
}

export function mountArcSync(svgEl, canvasEl, getArrows, getReduceMotion) {
  const redraw = () => requestAnimationFrame(() => drawDependencyArcs(svgEl, canvasEl, getArrows(), getReduceMotion()));
  let ro = null;
  if ('ResizeObserver' in window) {
    ro = new ResizeObserver(redraw);
    ro.observe(canvasEl);
  }
  window.addEventListener('resize', redraw);
  document.fonts?.ready?.then(redraw);
  redraw();
  return () => {
    ro?.disconnect();
    window.removeEventListener('resize', redraw);
  };
}
