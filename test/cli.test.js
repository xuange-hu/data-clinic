import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'data-clinic-cli-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
function run(args){return spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});}

test('writes JSON and HTML findings without exposing matched values',t=>{
  const dir=fixture(t),input=path.join(dir,'data.jsonl'),html=path.join(dir,'report.html');
  const email='private.person@example.test';
  const token='ghp_'+'x'.repeat(32);
  fs.writeFileSync(input,JSON.stringify({completion:email,metadata:{credential:token}}));
  const result=run(['scan',input,'--html',html]);
  assert.equal(result.status,1,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.ok(report.issues.some(issue=>issue.code==='possible-email'));
  assert.ok(report.issues.some(issue=>issue.code==='possible-credential'));
  assert.ok(fs.readFileSync(html,'utf8').includes('possible-credential'));
  assert.equal(result.stdout.includes(email),false);
  assert.equal(result.stdout.includes(token),false);
  const htmlText=fs.readFileSync(html,'utf8');
  assert.equal(htmlText.includes(email),false);
  assert.equal(htmlText.includes(token),false);
});

test('returns success for a clean file and refuses to overwrite an HTML report',t=>{
  const dir=fixture(t),input=path.join(dir,'clean.jsonl'),html=path.join(dir,'report.html');
  fs.writeFileSync(input,JSON.stringify({text:'clean sample',split:'train',label:'ok'}));
  const clean=run(['scan',input]);
  assert.equal(clean.status,0,clean.stderr);
  assert.equal(JSON.parse(clean.stdout).issueCount,0);
  fs.writeFileSync(html,'keep this report');
  const overwrite=run(['scan',input,'--html',html]);
  assert.equal(overwrite.status,2);
  assert.equal(fs.readFileSync(html,'utf8'),'keep this report');
});

test('explains missing input, directories and existing HTML reports',t=>{
  const dir=fixture(t),input=path.join(dir,'clean.jsonl'),html=path.join(dir,'report.html');
  fs.writeFileSync(input,JSON.stringify({text:'clean sample',split:'train',label:'ok'}));
  const missing=run(['scan',path.join(dir,'nope.jsonl')]);
  assert.equal(missing.status,2);
  assert.match(missing.stderr,/Input file not found: /);
  const directory=run(['scan',dir]);
  assert.equal(directory.status,2);
  assert.match(directory.stderr,/Input is not a file: /);
  fs.writeFileSync(html,'keep this report');
  const overwrite=run(['scan',input,'--html',html]);
  assert.equal(overwrite.status,2);
  assert.match(overwrite.stderr,/HTML report already exists: /);
  assert.equal(fs.readFileSync(html,'utf8'),'keep this report');
});

test('can make warning findings fail a CI command',t=>{
  const dir=fixture(t),input=path.join(dir,'warning.jsonl');
  fs.writeFileSync(input,JSON.stringify({text:'contact dev@example.test',split:'train'}));
  const defaultMode=run(['scan',input]);
  assert.equal(defaultMode.status,0,defaultMode.stderr);
  const strictMode=run(['scan',input,'--fail-on-warning']);
  assert.equal(strictMode.status,1,strictMode.stderr);
  assert.ok(JSON.parse(strictMode.stdout).issues.some(issue=>issue.severity==='warning'));
});
