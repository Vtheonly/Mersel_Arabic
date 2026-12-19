# مُرسَل | Mersel Arabic

A unified, mobile-first, right-to-left Arabic learning Progressive Web App (PWA) for Algerian primary years 1–5. Powered canonically by the 8 JSON packs in `data/parts/` (1,034 records, 746 lessons, 40 units) paired with a reusable 6-stage animated lesson engine (`ألاحظ ← أكتشف ← أفهم ← أطبّق ← أتدرّب ← أتقن`).

## Quick Start (Node.js 22+, zero npm dependencies)

    npm run icons
    npm run coverage
    npm test
    npm start

Open `http://127.0.0.1:4173/` and wait until the badge shows `متاح دون اتصال` before testing offline mode.

## Verification

    (cd data && python check.py)
    npm test
    # While `npm start` is running in another terminal:
    python tests/browser.py

## Adding New Interactive Lessons

See [docs/HOW-TO-ADD-LESSONS.md](docs/HOW-TO-ADD-LESSONS.md).

## Scope & Provenance

- Baseline dataset: `dz.ar.primary.2022-map` v1.0.0 (Sept 2022 annual plans + secondary indexes).
- Verified 2026 Ministry updates (July 30, 2026 arrangements & Oct 11, 2026 Directive No. 501 — 6+1 week cycle) are noted inside the app separately from the 2022 JSON IDs.
- Interactive modules are marked ready-for-review (not Ministry-certified). Indexed entries without animated content are explicitly labeled as indexed-only.
