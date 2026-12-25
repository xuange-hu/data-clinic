import test from 'node:test';
import assert from 'node:assert/strict';
import {scanJsonl} from '../src/index.js';
test('detects malformed records, duplicates, split leakage and private values', () => {
  const data = [
    JSON.stringify({text:'Hello   world',split:'train',label:1}),
    JSON.stringify({text:'hello world',split:'test',label:1}),
    JSON.stringify({text:'contact person@example.com',split:'train'}),
    'not json'
  ].join('\n');
  const report = scanJsonl(data);
  assert.equal(report.records,3);
  assert.ok(report.issues.some(x => x.code === 'split-leakage' && x.relatedLine === 1));
  assert.ok(report.issues.some(x => x.code === 'missing-label'));
  assert.ok(report.issues.some(x => x.code === 'possible-email'));
  assert.ok(report.issues.some(x => x.code === 'invalid-json'));
  assert.doesNotMatch(JSON.stringify(report), /person@example/);
});
test('accepts custom field names and detects same split duplicates', () => {
  const report = scanJsonl('{"body":"A","group":"train","tag":"x"}\n{"body":"a","group":"train","tag":"x"}',
    {text:'body',split:'group',label:'tag'});
  assert.deepEqual(report.issues.map(x => x.code), ['duplicate-text']);
});
test('reports every occurrence shared between splits', () => {
  const rows=['train','test','test'].map(split=>JSON.stringify({text:'same',split,label:1})).join('\n');
  const report=scanJsonl(rows);
  assert.deepEqual(report.issues.map(x=>x.code),['split-leakage','split-leakage']);
  assert.equal(report.issues[1].relatedLine,1);
});
test('flags approximate overlap across splits and allows disabling it',()=>{
  const rows=['the quick brown fox jumps over lazy dogs','the quick brown fox jumps over lazy dogs today']
    .map((text,i)=>JSON.stringify({text,split:i?'test':'train',label:1})).join('\n');
  assert.ok(scanJsonl(rows).issues.some(x=>x.code==='near-split-leakage'&&x.relatedLine===1));
  assert.equal(scanJsonl(rows,{near:0}).issueCount,0);
  assert.throws(()=>scanJsonl(rows,{near:2}));
});
test('checks private values in other and nested fields even when text is missing',()=>{
  const email='private.person@example.test';
  const token='ghp_'+'x'.repeat(32);
  const row=JSON.stringify({completion:email,metadata:{credential:token}});
  const report=scanJsonl(row);
  assert.ok(report.issues.some(x=>x.code==='possible-email'&&x.line===1));
  assert.ok(report.issues.some(x=>x.code==='possible-credential'&&x.line===1));
  assert.ok(report.issues.some(x=>x.code==='missing-text'&&x.line===1));
  assert.doesNotMatch(JSON.stringify(report),new RegExp(email.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  assert.doesNotMatch(JSON.stringify(report),new RegExp(token));
});
