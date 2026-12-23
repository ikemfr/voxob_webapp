// Runs the sections of regress.mjs (and any other *.test.mjs here) side by side, a few browsers at a time.
// usage: node tests/all.mjs [section ...] [--compare baseline.json]   — same environment variables as regress.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
const args = process.argv.slice(2), ci = args.indexOf('--compare'), cmp = ci >= 0 ? args.splice(ci, 2) : [];
const SECTIONS = ['convert', 'more', 'data', 'files', 'big', 'editing', 'phone', 'languages'];
const jobs = SECTIONS.map((s) => [s, ['tests/regress.mjs', '--only', s, ...cmp]]).concat(fs.readdirSync('tests').filter((f) => f.endsWith('.test.mjs')).map((f) => [f.replace('.test.mjs', ''), ['tests/' + f]])).filter(([s]) => !args.length || args.includes(s));
let bad = 0, next = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, async () => {
  while (next < jobs.length) { const [name, a] = jobs[next++], t = Date.now(); let out = ''; const code = await new Promise((r) => { const p = spawn(process.execPath, a); p.stdout.on('data', (d) => out += d); p.stderr.on('data', (d) => out += d); p.on('close', r) });
    if (code) bad++; const n = (out.match(/✓/g) || []).length; console.log(`${code ? '✗' : '✓'} ${name}: ${n} passed, ${((Date.now() - t) / 1000).toFixed(0)} s`); if (code || process.env.VERBOSE) console.log(out.split('\n').filter((l) => process.env.VERBOSE || /✗|≠|Error|error/.test(l)).slice(0, 40).join('\n')) }
}));
console.log(`${bad ? bad + ' failed' : 'all passed'} in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
