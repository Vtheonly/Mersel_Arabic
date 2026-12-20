const button = document.getElementById('installAppBtn');
const help = document.getElementById('installHelp');
const standalone = matchMedia('(display-mode: standalone)');
let pending = null;
let installed = false;

const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const embedded = /FBAN|FBAV|FB_IAB|Messenger|Instagram|; wv\)/i.test(navigator.userAgent);
const hint = document.getElementById('installHint');
const openBrowser = 'اضغط على قائمة الخيارات (⋯ أو ⋮)، ثم اختر «فتح في المتصفّح».';
const install = apple
  ? 'في سفاري، اضغط على «مشاركة»، ثم «إضافة إلى الشاشة الرئيسية»، ثم «إضافة».'
  : 'افتح الرابط في كروم (Chrome)، ثم اضغط على «تثبيت» أعلى صفحة مُرسَل.';
if (embedded && hint) hint.textContent = openBrowser + ' ' + install;

function refresh() {
  button.hidden = installed || standalone.matches || navigator.standalone === true;
  if (hint) hint.hidden = !embedded || button.hidden || Boolean(pending);
  if (button.hidden && help.open) help.close();
}

function showHelp() {
  const intro = 'إذا فتحت الرابط داخل ماسنجر أو تطبيق آخر، ' + openBrowser;
  const fallback = apple ? '' : ' إن لم يظهر طلب التثبيت، اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» من قائمة كروم.';
  document.getElementById('installSteps').textContent = intro + ' ' + install + fallback;
  help.showModal();
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pending = event;
  refresh();
});
window.addEventListener('appinstalled', () => {
  installed = true;
  pending = null;
  refresh();
});
standalone.addEventListener('change', refresh);
button.addEventListener('click', async () => {
  if (!pending) return showHelp();
  const request = pending;
  pending = null;
  button.disabled = true;
  try {
    await request.prompt();
    await request.userChoice;
  } catch {
    if (!button.hidden) showHelp();
  } finally {
    button.disabled = false;
  }
});
refresh();
