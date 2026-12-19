# مُرسَل | Mersel Arabic

A static, right-to-left Arabic curriculum explorer for Algerian primary years 1–5. Choose a year, switch units, filter by strand or search across that year. Open an entry to see suggested actions, references and related questions for teachers.

## Run

Use Node.js 22 or later. No dependency installation, API key or build step is required for the site.

    npm start

Open http://127.0.0.1:4173/ and wait for متاح دون اتصال before trying offline mode. Serve the directory over HTTPS or localhost. The service worker stores the shell and eight packs in the browser. Increment the cache version in sw.js on each release. The local server is for development only.

## Verify

    npm test
    # Optional checks after npm test
    python -m pip install jsonschema playwright
    python -m playwright install chromium
    (cd data && python check.py)
    # In a second terminal while npm start is running
    python tests/browser.py

## Data and scope

The eight packs in data/parts are canonical. Run npm run build:data to create the equivalent ignored data/arabic-dz.json. See [data tools](data/README.md) and [Arabic index](data/curriculum-ar.md). The research map uses a September 2022 baseline. Some entries need edition checks. The total of 746 includes repeated topics, texts, suggested practice and skill groups.

The example word in data/example.json is a test fixture. The app loads no example bank and calls no AI service. Future sentence packs can use the analysis and activity records in data/schema.json. The existing inference helper checks supplied features only. Free-text parsing and student grading remain outside this skeleton.
