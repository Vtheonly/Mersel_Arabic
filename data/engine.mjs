export function canonicalJSON(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
  const keys = Object.keys(value).filter(k => value[k] !== undefined).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJSON(value[k])).join(',') + '}';
}

export async function sha256(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

function assertRef(records, id, owner, field, allowedKinds = null) {
  const target = records[id];
  if (!target) throw new Error(`Missing reference ${id} from ${owner}.${field}`);
  if (allowedKinds && !allowedKinds.includes(target.kind)) {
    throw new Error(`Invalid target kind "${target.kind}" for ${id} from ${owner}.${field}`);
  }
}

function detectCycle(graph, label) {
  const state = new Map();
  function visit(node) {
    const s = state.get(node) || 0;
    if (s === 1) throw new Error(`Cycle detected in ${label} at ${node}`);
    if (s === 2) return;
    state.set(node, 1);
    for (const next of graph.get(node) || []) visit(next);
    state.set(node, 2);
  }
  for (const node of graph.keys()) visit(node);
}

export function join(parts, { partial = false } = {}) {
  if (!Array.isArray(parts) || parts.length === 0) throw new Error('join() expects at least one data pack');
  const { dataset, version } = parts[0];
  const records = {};
  for (const part of parts) {
    if (part.dataset !== dataset) throw new Error(`Dataset mismatch: ${part.dataset} vs ${dataset}`);
    if (part.version !== version) throw new Error(`Version mismatch: ${part.version} vs ${version}`);
    for (const [id, rec] of Object.entries(part.records || {})) {
      if (id in records && canonicalJSON(records[id]) !== canonicalJSON(rec)) {
        throw new Error(`Conflicting duplicate record ID: ${id}`);
      }
      records[id] = rec;
    }
  }

  if (!partial) {
    const vocab = new Map();
    for (const [id, r] of Object.entries(records)) {
      if (r.kind === 'feature') vocab.set(id.replace(/^feature\./, ''), new Set(r.values));
    }
    const checkFeatures = (obj, owner) => {
      for (const [k, v] of Object.entries(obj || {})) {
        if (!vocab.has(k)) throw new Error(`Unknown feature "${k}" in ${owner}`);
        if (!vocab.get(k).has(v)) throw new Error(`Invalid feature value "${k}:${v}" in ${owner}`);
      }
    };
    const progGraph = new Map();

    for (const [id, r] of Object.entries(records)) {
      switch (r.kind) {
        case 'grade':
        case 'scope':
          r.sourceRefs.forEach(ref => assertRef(records, ref, id, 'sourceRefs', ['source']));
          break;
        case 'unit':
          assertRef(records, r.gradeRef, id, 'gradeRef', ['grade']);
          r.sourceRefs.forEach(ref => assertRef(records, ref, id, 'sourceRefs', ['source']));
          break;
        case 'lesson':
          assertRef(records, r.unitRef, id, 'unitRef', ['unit']);
          assertRef(records, r.strandRef, id, 'strandRef', ['strand']);
          r.sourceRefs.forEach(ref => assertRef(records, ref, id, 'sourceRefs', ['source']));
          r.tagRefs.forEach(ref => assertRef(records, ref, id, 'tagRefs', ['concept', 'strand']));
          r.operationRefs.forEach(ref => assertRef(records, ref, id, 'operationRefs', ['operation']));
          break;
        case 'variant':
          assertRef(records, r.lessonRef, id, 'lessonRef', ['lesson']);
          r.sourceRefs.forEach(ref => assertRef(records, ref, id, 'sourceRefs', ['source']));
          break;
        case 'supplement':
          assertRef(records, r.unitRef, id, 'unitRef', ['unit']);
          r.sourceRefs.forEach(ref => assertRef(records, ref, id, 'sourceRefs', ['source']));
          break;
        case 'ambiguity':
          r.tagRefs.forEach(ref => assertRef(records, ref, id, 'tagRefs', ['concept', 'strand']));
          r.operationRefs.forEach(ref => assertRef(records, ref, id, 'operationRefs', ['operation']));
          break;
        case 'rule':
          r.tagRefs.forEach(ref => assertRef(records, ref, id, 'tagRefs', ['concept', 'strand']));
          checkFeatures(r.when, `${id}.when`);
          checkFeatures(r.infer, `${id}.infer`);
          break;
        case 'progression':
          assertRef(records, r.fromRef, id, 'fromRef', ['concept']);
          assertRef(records, r.toRef, id, 'toRef', ['concept']);
          if (!progGraph.has(r.fromRef)) progGraph.set(r.fromRef, []);
          progGraph.get(r.fromRef).push(r.toRef);
          break;
        case 'analysis': {
          r.lessonRefs.forEach(ref => assertRef(records, ref, id, 'lessonRefs', ['lesson']));
          const cps = Array.from(r.text);
          const readingIds = new Set();
          for (const rd of r.readings) {
            readingIds.add(rd.id);
            const segIds = new Set(rd.segments.map(s => s.id));
            for (const s of rd.segments) {
              const { start, end, surface } = s.span;
              if (start < 0 || end < start || end > cps.length || cps.slice(start, end).join('') !== surface) {
                throw new Error(`Invalid code-point span in ${id}.${rd.id}.${s.id}`);
              }
              checkFeatures(s.features, `${id}.${rd.id}.${s.id}.features`);
              if (s.governorId !== null && !segIds.has(s.governorId)) {
                throw new Error(`Missing governorId ${s.governorId} in ${id}.${rd.id}.${s.id}`);
              }
              s.ruleRefs.forEach(ref => assertRef(records, ref, id, 'ruleRefs', ['rule']));
            }
            const clauseGraph = new Map();
            const clauseIds = new Set(rd.clauses.map(c => c.id));
            for (const c of rd.clauses) {
              c.memberIds.forEach(mid => {
                if (!segIds.has(mid)) throw new Error(`Missing clause member ${mid} in ${id}.${rd.id}.${c.id}`);
              });
              if (c.parentId !== null) {
                if (!clauseIds.has(c.parentId)) throw new Error(`Missing clause parent ${c.parentId} in ${id}.${rd.id}.${c.id}`);
                clauseGraph.set(c.id, [c.parentId]);
              }
            }
            detectCycle(clauseGraph, `${id}.${rd.id}.clauses`);
            rd.ambiguityRefs.forEach(ref => assertRef(records, ref, id, 'ambiguityRefs', ['ambiguity']));
          }
          if (r.decision.selectedId !== null && !readingIds.has(r.decision.selectedId)) {
            throw new Error(`Invalid decision.selectedId ${r.decision.selectedId} in ${id}`);
          }
          break;
        }
        case 'activity':
          r.lessonRefs.forEach(ref => assertRef(records, ref, id, 'lessonRefs', ['lesson']));
          r.operationRefs.forEach(ref => assertRef(records, ref, id, 'operationRefs', ['operation']));
          r.analysisRefs.forEach(ref => assertRef(records, ref, id, 'analysisRefs', ['analysis']));
          break;
      }
    }
    detectCycle(progGraph, 'progression');
  }

  return { dataset, version, records };
}

export function links(db) {
  const index = Object.create(null);
  const add = (target, entry) => {
    if (!target) return;
    if (!index[target]) index[target] = [];
    index[target].push(entry);
  };
  for (const [id, r] of Object.entries(db.records)) {
    const pushAll = (field, arr) => (arr || []).forEach(t => add(t, { id, kind: r.kind, field }));
    if (r.gradeRef) add(r.gradeRef, { id, kind: r.kind, field: 'gradeRef' });
    if (r.unitRef) add(r.unitRef, { id, kind: r.kind, field: 'unitRef' });
    if (r.strandRef) add(r.strandRef, { id, kind: r.kind, field: 'strandRef' });
    if (r.lessonRef) add(r.lessonRef, { id, kind: r.kind, field: 'lessonRef' });
    if (r.fromRef) add(r.fromRef, { id, kind: r.kind, field: 'fromRef' });
    if (r.toRef) add(r.toRef, { id, kind: r.kind, field: 'toRef' });
    pushAll('tagRefs', r.tagRefs);
    pushAll('sourceRefs', r.sourceRefs);
    pushAll('operationRefs', r.operationRefs);
    pushAll('lessonRefs', r.lessonRefs);
    pushAll('analysisRefs', r.analysisRefs);
  }
  return index;
}

export function infer(db, supplied = {}) {
  const features = { ...supplied };
  const trace = [];
  const conflicts = [];
  const seenConflict = new Set();
  const rules = Object.entries(db.records)
    .filter(([, r]) => r.kind === 'rule')
    .sort(([a], [b]) => a.localeCompare(b));

  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, rule] of rules) {
      const ok = Object.entries(rule.when).every(([k, v]) => features[k] === v);
      if (!ok) continue;
      const added = {};
      for (const [k, v] of Object.entries(rule.infer)) {
        if (!(k in features)) {
          features[k] = v;
          added[k] = v;
          changed = true;
        } else if (features[k] !== v) {
          const ck = `${id}|${k}|${v}`;
          if (!seenConflict.has(ck)) {
            seenConflict.add(ck);
            conflicts.push({ ruleId: id, key: k, existing: features[k], proposed: v });
          }
        }
      }
      if (Object.keys(added).length > 0) trace.push({ ruleId: id, label: rule.label, added });
    }
  }
  return { features, trace, conflicts };
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

export function reconcile(base, left, right, pathPrefix = '') {
  const bStr = canonicalJSON(base);
  const lStr = canonicalJSON(left);
  const rStr = canonicalJSON(right);
  if (lStr === rStr) return { value: left, conflicts: [] };
  if (lStr === bStr) return { value: right, conflicts: [] };
  if (rStr === bStr) return { value: left, conflicts: [] };
  if (!isPlainObject(base) || !isPlainObject(left) || !isPlainObject(right)) {
    return { value: null, conflicts: [pathPrefix || '$'] };
  }
  const keys = new Set([...Object.keys(base), ...Object.keys(left), ...Object.keys(right)]);
  const out = {};
  const conflicts = [];
  for (const k of [...keys].sort()) {
    const p = pathPrefix ? `${pathPrefix}.${k}` : k;
    const inB = k in base;
    const inL = k in left;
    const inR = k in right;
    if (!inL && !inR) continue;
    const bVal = inB ? base[k] : undefined;
    const lVal = inL ? left[k] : undefined;
    const rVal = inR ? right[k] : undefined;
    if (canonicalJSON(lVal) === canonicalJSON(rVal)) {
      if (inL) out[k] = lVal;
    } else if (canonicalJSON(lVal) === canonicalJSON(bVal)) {
      if (inR) out[k] = rVal;
    } else if (canonicalJSON(rVal) === canonicalJSON(bVal)) {
      if (inL) out[k] = lVal;
    } else if (isPlainObject(bVal) && isPlainObject(lVal) && isPlainObject(rVal)) {
      const sub = reconcile(bVal, lVal, rVal, p);
      conflicts.push(...sub.conflicts);
      if (sub.conflicts.length === 0) out[k] = sub.value;
    } else {
      conflicts.push(p);
    }
  }
  return { value: conflicts.length ? null : out, conflicts };
}
