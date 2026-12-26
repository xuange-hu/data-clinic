#!/usr/bin/env node
import fs from 'node:fs';
import { scanJsonl } from './index.js';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function htmlReport(report) {
  const rows = report.issues.map(x => '<tr><td>' + x.line + '</td><td>' +
    escapeHtml(x.code) + '</td><td>' + escapeHtml(x.severity) + '</td><td>' +
    (x.relatedLine ?? '') + '</td></tr>').join('');
  return '<!doctype html><html lang="en"><meta charset="utf-8"><title>DataClinic report</title>' +
    '<style>body{font:16px system-ui;max-width:900px;margin:3em auto;padding:0 1em}table{border-collapse:collapse;width:100%}td,th{padding:.6em;border-bottom:1px solid #ccc;text-align:left}</style>' +
    '<h1>DataClinic report</h1><p>' + report.records + ' records · ' + report.issueCount + ' findings</p>' +
    '<table><thead><tr><th>Line</th><th>Finding</th><th>Severity</th><th>Related line</th></tr></thead><tbody>' +
    rows + '</tbody></table><p>Privacy checks are heuristic. Values are not included in this report.</p></html>';
}
function main(args) {
  if (args.includes('--help') || !args.length) {
    console.log('dataclinic scan <file.jsonl> [--text field] [--split field] [--label field] [--near 0.85] [--html new-file.html] [--fail-on-warning]');
    return;
  }
  if (args[0] !== 'scan' || !args[1]) throw new Error('Expected: scan <file.jsonl>');
  const options = {};
  let html, failOnWarning=false;
  for (let i = 2; i < args.length;) {
    const key=args[i];
    if(key==='--fail-on-warning'){failOnWarning=true;i++;continue;}
    const value=args[i+1];
    if (!['--text','--split','--label','--near','--html'].includes(key) || !value || value.startsWith('--')) throw new Error('Invalid option: ' + key);
    if (key === '--html') html = value;
    else if (key === '--near') options.near=Number(value);
    else options[key.slice(2)] = value;
    i+=2;
  }
  let stat;
  try { stat = fs.statSync(args[1]); } catch { throw new Error('Input file not found: ' + args[1]); }
  if (!stat.isFile()) throw new Error('Input is not a file: ' + args[1]);
  if (stat.size > 20_000_000) throw new Error('Input exceeds the 20 MB limit.');
  if (html && fs.existsSync(html)) throw new Error('HTML report already exists: ' + html);
  const report = scanJsonl(fs.readFileSync(args[1], 'utf8'), options);
  if (html) fs.writeFileSync(html, htmlReport(report), {flag:'wx'});
  console.log(JSON.stringify(report, null, 2));
  if (report.errors || (failOnWarning && report.issues.some(issue=>issue.severity==='warning'))) process.exitCode = 1;
}
try { main(process.argv.slice(2)); } catch (e) { console.error('dataclinic: ' + e.message); process.exitCode = 2; }
