const button = document.getElementById('installAppBtn');
const help = document.getElementById('installHelp');
const standalone = matchMedia('(display-mode: standalone)');
let pending = null;
let installed = false;

function refresh() {
  button.hidden = installed || standalone.matches || navigator.standalone === true;
  if (button.hidden && help.open) help.close();
}

function showHelp() {
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  document.getElementById('installSteps').textContent = apple
    ? 'افتح «مُرسَل» في سفاري، ثم اضغط على «مشاركة» واختر «إضافة إلى الشاشة الرئيسية»، ثم «إضافة».'
    : 'افتح قائمة المتصفّح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». إذا لم يظهر الخيار، جرّب فتح الموقع في كروم أو إيدج وتحقّق من أنّ التطبيق غير مثبّت بالفعل.';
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
