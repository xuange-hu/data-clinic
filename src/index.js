// Dataset checks return locations and counts, never the sensitive values themselves.
const piiPatterns = [
  ['email', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],
  ['credential', /\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16})\b/g]
];

function containsPattern(value, pattern) {
  const pending=[value];
  while(pending.length){
    const current=pending.pop();
    if(typeof current==='string'){
      pattern.lastIndex=0;
      if(pattern.test(current)) return true;
    } else if(Array.isArray(current)) {
      for(const child of current) pending.push(child);
    } else if(current&&typeof current==='object') {
      for(const child of Object.values(current)) pending.push(child);
    }
  }
  return false;
}

export function scanJsonl(source, options = {}) {
  const textField = options.text ?? 'text';
  const splitField = options.split ?? 'split';
  const labelField = options.label ?? 'label';
  const issues = [];
  const seen = new Map();
  const tokenIndex = new Map();
  const near = options.near ?? 0.85;
  if (!Number.isFinite(near) || near < 0 || near > 1) throw new Error('Similarity must be between 0 and 1.');
  let records = 0;
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const line = i + 1;
    let row;
    try { row = JSON.parse(lines[i]); }
    catch { issues.push({code:'invalid-json', line, severity:'error'}); continue; }
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      issues.push({code:'invalid-record', line, severity:'error'}); continue;
    }
    records++;
    for (const [kind, pattern] of piiPatterns) {
      if(containsPattern(row,pattern)) issues.push({code:'possible-' + kind,line,severity:'warning'});
    }
    const text = row[textField];
    if (typeof text !== 'string' || !text.trim()) {
      issues.push({code:'missing-text', line, severity:'error'}); continue;
    }
    if (row[labelField] === undefined || row[labelField] === null || row[labelField] === '') {
      issues.push({code:'missing-label', line, severity:'warning'});
    }
    const normalized = text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
    const split = typeof row[splitField] === 'string' ? row[splitField] : '';
    const previous = seen.get(normalized);
    if (previous) {
      const otherSplitLine = split ? [...previous.splits].find(([name]) => name !== split)?.[1] : undefined;
      const crossSplit = otherSplitLine !== undefined;
      issues.push({code:crossSplit ? 'split-leakage' : 'duplicate-text', line,
        relatedLine:otherSplitLine ?? previous.line, severity:crossSplit ? 'error' : 'warning'});
      if (split && !previous.splits.has(split)) previous.splits.set(split,line);
    } else {
      seen.set(normalized, {line, splits:new Map(split ? [[split,line]] : [])});
      // Bound both token count and candidate comparisons for predictable scans.
      const tokens = new Set((normalized.match(/[\p{L}\p{N}]+/gu) ?? []).slice(0,128));
      if (near > 0 && tokens.size >= 5) {
        const candidates = new Map();
        for (const token of tokens) {
          for (const entry of tokenIndex.get(token) ?? []) {
            candidates.set(entry,(candidates.get(entry) ?? 0)+1);
          }
        }
        const best = [...candidates].sort((a,b)=>b[1]-a[1]).slice(0,100);
        let match = null;
        for (const [entry,overlap] of best) {
          const score = overlap/(tokens.size+entry.tokens.size-overlap);
          if (score >= near && (!match || score > match.score)) match={entry,score};
        }
        if (match) issues.push({code:split && match.entry.split && split!==match.entry.split
          ? 'near-split-leakage' : 'near-duplicate-text',line,relatedLine:match.entry.line,
          score:Math.round(match.score*1000)/1000,severity:'warning'});
        const entry={line,split,tokens};
        for (const token of tokens) {
          const bucket=tokenIndex.get(token) ?? [];
          if (bucket.length<100) bucket.push(entry);
          tokenIndex.set(token,bucket);
        }
      }
    }
  }
  return {schemaVersion:1, records, issueCount:issues.length,
    errors:issues.filter(x => x.severity === 'error').length, issues};
}
