# How to Add a New Interactive Lesson

1. Find the canonical lesson ID in `data/parts/grade*.json` (never invent an ID or duplicate curriculum data).
2. Add a new object to `INTERACTIVE_LESSONS` in `src/lessons.js` with:
   - `id`, `title`, `status: 'ready-review'`, `duration`
   - `canonicalIds`: array of exact IDs from `data/parts/*.json`
   - `objective`: short Arabic goal
   - `observe`: `{ prompt, words, note }`
   - `discover`: array of animated step objects (`q`, `look`, `words`, optional `arrows`, optional `loupe`, `explain`, optional `why`)
   - `understand`: `{ rule, compare }`
   - `apply`: `{ type }` (`conjugation`, `transform`, `skeleton`, `vowels`, `letter-pos`, `sun-moon`, `root`, `match`, `sequence`)
   - `quiz`: array of `{ q, opts, ans, ok, bad }`
3. Run `npm run coverage && npm test` to verify all linked IDs exist and update `docs/coverage-report.json`.
4. Bump `VERSION` in `sw.js` so installed PWAs receive the update prompt cleanly.
