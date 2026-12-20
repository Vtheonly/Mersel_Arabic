"""Start node server.mjs before running this integration test."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width":320,"height":740})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(8000)
    page.goto("http://127.0.0.1:4173/", wait_until="networkidle")
    page.wait_for_selector(".hero-card")
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    page.context.set_offline(True)
    page.reload(wait_until="networkidle")
    page.wait_for_selector(".hero-card")
    page.fill('#globalSearch','ما فتئ')
    page.select_option('#findGrade','g5')
    page.select_option('#findUnit','g5.u02')
    page.select_option('#findStrand','strand.syntax')
    assert page.locator('#findResults .lesson-row').count()==1
    page.click('#findResults .lesson-row')
    page.wait_for_selector('[data-sister]')
    assert page.locator('[data-sister]').count()==13
    page.click('[data-sister="2"]')
    page.fill('#globalSearch','كَأَنَّ')
    page.select_option('#findGrade','g4')
    page.select_option('#findUnit','g4.u06')
    assert 'إن وأخواتها' in page.locator('#findResults h3').first.inner_text()
    page.click('#clearFind')
    assert page.locator('[data-sister="2"]').get_attribute('aria-pressed')=='true'
    ids = page.evaluate("""async () => (await (await import('/src/catalog.mjs')).loadCurriculum()).lessons.map(l=>l.id)""")
    assert len(ids) == 746
    for start in range(0,len(ids),40):
        page.evaluate("""ids => {
          for (const id of ids) {
            history.replaceState(null,'','#lesson/'+id);
            window.dispatchEvent(new HashChangeEvent('hashchange'));
            const q = sel => document.querySelector(sel);
            if (q('#aNext')) {
              if(q('#aNext').disabled || !q('#appMain section button')) throw Error(id);
              q('#aNext').click();
              q('#aReplay').click();
            } else {
              q('[data-st="3"]').click();
              if (!q('#applyMount button')) throw Error(id);
              q('[data-st="4"]').click();
              if(!q('#checkQuizBtn').disabled) throw Error(id);
            }
            if(document.documentElement.scrollWidth > innerWidth) throw Error('overflow '+id);
          }
        }""",ids[start:start+40])
        assert not errors, errors[:3]
    print("746 routes opened offline")
    for width in [320,360,768,1366]:
        page.set_viewport_size({"width":width,"height":780})
        page.evaluate("location.hash='#curriculum'")
        page.fill("#globalSearch","الأَفْعَال الخمسة")
        assert page.locator(".lesson-row").count()
        page.fill("#globalSearch","كتب")
        page.wait_for_selector('a[href="#labs/irab/g5.u03.syntax.3ad991c5c2a3/1"]')
        page.click('a[href="#labs/irab/g5.u03.syntax.3ad991c5c2a3/1"]')
        page.wait_for_selector('[data-example="1"][aria-pressed="true"]')
        assert page.locator('[data-token]').first.inner_text()=='كُتِبَ'
        page.emulate_media(reduced_motion="reduce")
        page.evaluate("id=>location.hash='#lesson/'+id",ids[0])
        page.wait_for_selector("#aNext")
        assert page.locator("#aPlayBtn").is_hidden()
        page.click("#aNext")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    def apply_lesson(cid):
        page.evaluate("""id=>new Promise(resolve=>{window.addEventListener('hashchange',()=>resolve(true),{once:true}); location.hash='#lesson/'+id})""",cid)
        page.click('[data-st="3"]')

    apply_lesson('g5.u03.syntax.3ad991c5c2a3')
    for _ in range(3):
        page.click('#apNext')
    assert 'نائب فاعل' in page.inner_text('#applyMount')
    apply_lesson('g5.u03.syntax.5bae5e7a56f5')
    page.click('[data-fv="5"]')
    page.click('[data-fg="lam"]')
    assert 'لَمْ يَرْمِ' == page.inner_text('#applyMount .conj-phrase')
    assert not errors, errors[:3]
    browser.close()
