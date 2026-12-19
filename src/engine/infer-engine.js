/**
 * Forward-chaining grammar rule checker driven by data/parts/analysis.json records.
 * Never overwrites conflicting features and never guesses unstated text meanings.
 */
export function inferFeatures(initialFacts, recordsDict) {
  const facts = { ...initialFacts };
  const rules = Object.entries(recordsDict)
    .filter(([, r]) => r && r.kind === 'rule' && r.when && r.infer);

  const derivedBy = {};
  const firedRules = [];
  const conflicts = [];
  const trace = [];
  const used = new Set();

  let changed = true;
  while (changed) {
    changed = false;
    for (const [ruleId, rule] of rules) {
      if (used.has(ruleId)) continue;
      const matches = Object.entries(rule.when).every(([k, v]) => facts[k] === v);
      if (!matches) continue;

      used.add(ruleId);
      let ruleApplied = false;
      for (const [k, v] of Object.entries(rule.infer)) {
        if (Object.hasOwn(facts, k) && facts[k] !== v) {
          conflicts.push({ ruleId, ruleLabel: rule.label, key: k, existing: facts[k], proposed: v });
          trace.push({ type: 'conflict', ruleId, key: k, existing: facts[k], proposed: v });
        } else if (!Object.hasOwn(facts, k)) {
          facts[k] = v;
          derivedBy[k] = ruleId;
          ruleApplied = true;
          changed = true;
          trace.push({ type: 'infer', ruleId, key: k, value: v });
        }
      }
      if (ruleApplied) firedRules.push({ id: ruleId, label: rule.label });
    }
  }

  return {
    facts,
    derivedBy,
    firedRules,
    conflicts,
    trace,
    isConsistent: conflicts.length === 0
  };
}
