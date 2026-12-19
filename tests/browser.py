"""Playwright E2E test for unified Mersel Arabic PWA.
Run `npm start` in another terminal, then `python tests/browser.py`.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

SHOTS = Path("tests/screenshots")
SHOTS.mkdir(parents=True, exist_ok=True)
BASE = "http://127.0.0.1:4173/"
WIDTHS = [(320, 640), (360, 740), (390, 844), (430, 932), (768, 1024), (1024, 768), (1280, 850)]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    for w, h in WIDTHS:
        ctx = browser.new_context(viewport={"width": w, "height": h})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

        page.goto(BASE, wait_until="networkidle")
        page.wait_for_selector(".hero-card", timeout=10000)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), f"Horizontal overflow at {w}px"

        if w in (390, 1280):
            page.screenshot(path=str(SHOTS / f"home-{w}.png"), full_page=True)

        # Full student journey on 390px and 1280px
        if w in (390, 1280):
            page.click('a[href="#curriculum"]')
            page.click('a[href="#curriculum/g4"]')
            page.click('a[href="#curriculum/g4/g4.u02"]')
            page.click('a[href="#curriculum/g4/g4.u02/strand.morphology"]')
            page.click('a[href="#lesson/g4.u02.morphology.5d92a62031c0"]')
            page.wait_for_selector(".stage-stepper")
            page.screenshot(path=str(SHOTS / f"lesson-observe-{w}.png"))

            # Step to Discover -> Apply -> test live pronoun switcher
            page.click('button[data-st="1"]')
            page.click('#stNext')
            assert "كَتَبَتْ" in page.content()
            page.click('button[data-st="3"]')
            page.get_by_role("button", name="أَنْتِ", exact=True).click()
            assert "أَنْتِ كَتَبْتِ" in page.locator(".conj-phrase").inner_text()
            page.screenshot(path=str(SHOTS / f"lesson-conjugation-{w}.png"))

            # Answer quiz correctly & persist across reload
            page.click('button[data-st="4"]')
            page.get_by_role("button", name="كَتَبَتْ", exact=True).click()
            page.get_by_role("button", name="تاء الفاعل (ضمير متصل)", exact=True).click()
            page.get_by_role("button", name="الكسرة (ـِ)", exact=True).click()
            page.get_by_role("button", name="كَتَبُوا", exact=True).click()
            page.click("#checkQuizBtn")
            page.wait_for_selector(".fb-box.ok")

            # Global search across all 746 lessons
            page.click('a[href="#curriculum"]')
            page.fill("#globalSearch", "الأفعال الخمسة")
            assert page.locator(".lesson-row").count() >= 1

            # Wait for SW active and verify TRUE offline reload
            page.wait_for_timeout(1200)
            ctx.set_offline(True)
            page.goto(BASE + "#progress", wait_until="domcontentloaded")
            page.wait_for_selector("#toggleMotionBtn", timeout=8000)
            assert "دون اتصال" in page.locator("#netBadge").inner_text()
            assert page.locator("#starPill span").inner_text() != "0"

        assert not errors, f"Console/page errors at {w}px: {errors}"
        print(f"OK {w}x{h}")
        ctx.close()
    browser.close()
