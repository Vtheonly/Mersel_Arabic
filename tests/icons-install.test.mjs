import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {withIcons} from '../src/icons.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('app views use local icons and the PWA caches them', () => {
  const sprite = read('icons/ui.svg');
  const files = ['index.html', 'blueprint/index.html', ...['src','interactive','data'].flatMap(dir =>
    readdirSync(new URL('../' + dir, import.meta.url), {recursive:true})
      .filter(path => /\.(html|css|m?js|json)$/.test(path)).map(path => dir + '/' + path))];
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u, file);
    for (const [, name] of source.matchAll(/(?:ui\.svg#|icon\(')([a-z]+)/g))
      assert.ok(sprite.includes('id="' + name + '"'), file + ': ' + name);
  }
  for (const file of ['icons/ui.svg','src/icons.css','src/icons.js','src/install.js'])
    assert.ok(read('sw.js').includes('./' + file));
  assert.match(withIcons('[star] ناسخ'), /ui.svg#star/);
});

function setup(navigator = {}) {
  const window = new EventTarget();
  const installAppBtn = new EventTarget();
  const installHelp = {showModal(){this.open=true}, close(){this.open=false}};
  const elements = {installAppBtn,installHelp,installHint:{},installSteps:{}};
  runInNewContext(read('src/install.js'), {
    window, navigator, matchMedia: () => new EventTarget(),
    document: {getElementById: id => elements[id]}
  });
  return {...elements, window};
}

test('install prompt is used once and the control hides after installation', async () => {
  const {window,installAppBtn,installHelp} = setup();
  let calls = 0;
  window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), {
    prompt(){ calls++ }, userChoice: Promise.resolve({outcome:'dismissed'})
  }));
  installAppBtn.dispatchEvent(new Event('click'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls,1);
  assert.equal(installAppBtn.disabled,false);
  installAppBtn.dispatchEvent(new Event('click'));
  assert.ok(installHelp.open);
  window.dispatchEvent(new Event('appinstalled'));
  assert.ok(installAppBtn.hidden);
  assert.equal(installHelp.open,false);
});

test('iPhone users get Arabic instructions and standalone users see no install button', () => {
  const {installAppBtn,installSteps} = setup({userAgent:'iPhone'});
  installAppBtn.dispatchEvent(new Event('click'));
  assert.match(installSteps.textContent,/مشاركة/);
  assert.ok(setup({standalone:true}).installAppBtn.hidden);
});

test('An already waiting update is offered without interrupting practice',async()=>{
  const messages=[];
  const registration=Object.assign(new EventTarget(),{
    waiting:{postMessage:m=>messages.push(m)}
  });
  const toast={hidden:true},button={};
  runInNewContext(read('src/update.js'),{
    location:{protocol:'https:'},
    navigator:{serviceWorker:{controller:{},ready:Promise.resolve(registration)}},
    document:{querySelector:q=>q==='#updateToast'?toast:button}
  });
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(toast.hidden,false);
  assert.equal(messages.length,0);
  button.onclick();
  assert.equal(messages[0].type,'SKIP_WAITING');
});

test('Messenger shows browser instructions before installation',()=>{
  const {installAppBtn,installHint,installSteps}=setup({userAgent:'Android [FBAN/Messenger;FBAV/1]'});
  assert.equal(installHint.hidden,false);
  assert.match(installHint.textContent,/الخيارات.*فتح في المتصفّح.*Chrome.*تثبيت/);
  installAppBtn.dispatchEvent(new Event('click'));
  assert.match(installSteps.textContent,/ماسنجر/);
  assert.equal(setup({userAgent:'Android Chrome/140'}).installHint.hidden,true);
  assert.match(setup({userAgent:'iPhone FBAN/Messenger'}).installHint.textContent,/سفاري/);
});
