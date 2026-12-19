const DB_NAME = 'mersel_ar_db';
const DB_VER = 1;
const LEGACY_KEY = 'mersel_ar_student_v1';
const FALLBACK_KEY = 'mersel_ar_state_v2';

const DEFAULT_STATE = {
  stars: 0,
  lessons: {},       // { [canonicalId]: { status, attempts, bestScore, lastStage, reviewNeeded, updatedAt } }
  quizzes: [],       // legacy solved quiz ids
  recent: [],        // [{ id, visitedAt }]
  position: { gradeId: 'g4', unitId: null, strandId: null, lessonId: null },
  settings: { speed: '1', reduceMotion: false, activeGrade: 'g4' }
};

function openIDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) { reject(new Error('No IndexedDB')); return; }
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const req = tx.objectStore('kv').get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key, val) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(val, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadState() {
  let state = null;
  try {
    state = await idbGet('app_state');
  } catch {
    try { state = JSON.parse(localStorage.getItem(FALLBACK_KEY) || 'null'); } catch {}
  }

  if (!state) {
    state = structuredClone(DEFAULT_STATE);
    // Migrate legacy interactive prototype progress safely (never discard stars/completed items!)
    try {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
      if (legacy && typeof legacy === 'object') {
        if (typeof legacy.stars === 'number') state.stars = legacy.stars;
        if (Array.isArray(legacy.solvedQuizzes)) state.quizzes = [...new Set(legacy.solvedQuizzes)];
        if (Array.isArray(legacy.completedLessons)) {
          for (const lid of legacy.completedLessons) {
            state.lessons[lid] = {
              status: 'practiced', attempts: 1, bestScore: null, lastStage: 5,
              reviewNeeded: false, updatedAt: Date.now(), migratedFromLegacy: true
            };
          }
        }
      }
    } catch {}
    await saveState(state);
  }
  return { ...structuredClone(DEFAULT_STATE), ...state, settings: { ...DEFAULT_STATE.settings, ...(state.settings || {}) } };
}

export async function saveState(state) {
  try {
    await idbSet('app_state', state);
  } catch {
    // fallback if IndexedDB unavailable (private browsing restrictions)
  }
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(state));
  } catch {}
}

export function touchRecent(state, lessonId) {
  state.recent = [{ id: lessonId, visitedAt: Date.now() }, ...state.recent.filter(x => x.id !== lessonId)].slice(0, 8);
  state.position.lessonId = lessonId;
}

export function recordLessonResult(state, canonicalId, { score, total, stage = 5 }) {
  const prev = state.lessons[canonicalId] || { status: 'started', attempts: 0, bestScore: 0, lastStage: 0, reviewNeeded: false };
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const mastered = total > 0 ? pct >= 75 : false;
  const wasMastered = prev.status === 'mastered';
  state.lessons[canonicalId] = {
    status: mastered || wasMastered ? 'mastered' : 'practiced',
    attempts: prev.attempts + 1,
    bestScore: Math.max(prev.bestScore || 0, pct),
    lastStage: Math.max(prev.lastStage || 0, stage),
    reviewNeeded: !mastered && !wasMastered,
    updatedAt: Date.now()
  };
  if (mastered && !wasMastered) state.stars += 3;
  else if (!prev.attempts && pct > 0) state.stars += 1;
  return { pct, mastered };
}
