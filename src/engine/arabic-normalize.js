// Removes Arabic combining diacritics & tatweel (kashida U+0640) for search indexing only.
const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u0640]/gu;
const COMBINING_MARK_RE = /^[\u064B-\u065F\u0670\u06D6-\u06ED]$/u;

export function stripDiacritics(input) {
  return String(input ?? '').replace(DIACRITICS_RE, '').replace(/\s+/g, ' ').trim();
}

export function normalizeArabicSearch(input) {
  return stripDiacritics(input)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase();
}

// Early-exit Levenshtein for cautious typo tolerance (maxDist = 1).
export function boundedDistance(a, b, maxDist = 1) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const dp = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) dp[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    let rowMin = dp[0];
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
      if (dp[j] < rowMin) rowMin = dp[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[b.length];
}

// Safe Unicode code-point breakdown (keeps surrogate pairs intact; display word separately!).
export function inspectCodePoints(word) {
  return Array.from(String(word ?? '')).map((char, index) => ({
    index,
    char,
    hex: 'U+' + char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'),
    isMark: COMBINING_MARK_RE.test(char)
  }));
}
