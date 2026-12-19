"""Optional smoke test. Start npm start in a separate terminal."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    for width in (1280,360):
        ctx=browser.new_context(viewport={'width':width,'height':850})
        p=ctx.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto('http://127.0.0.1:4173/')
        p.wait_for_selector('#status.ready',timeout=8000)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert p.locator("#units button").first.inner_text().endswith("عائلتي")
        assert p.locator("#units button").nth(1).inner_text().endswith("المدرسة")
        p.click('#grades button:last-child')
        p.fill('#search','الأفعال الخمسة')
        p.click('.row')
        assert p.locator('dialog details').count()>1
        p.keyboard.press('Escape')
        p.select_option('#strand','strand.listening')
        assert p.locator('.row').count()==0
        ctx.set_offline(True)
        p.reload()
        p.wait_for_selector('.row')
        assert p.locator('#units button').count()==8
        assert not errors,errors
        print(width,'OK')
        ctx.close()
    browser.close()
