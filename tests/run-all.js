// Runs every tests/*.test.js in turn and prints one line per script, then the totals.
// Usage: npm test            (all scripts)
//        npm test -- presets (only scripts whose name contains "presets")
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const filter = process.argv[2] || '';
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && f.includes(filter)).sort();
let passed = 0, failed = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', timeout: 300000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const p = (out.match(/^PASS /gm) || []).length;
  let fl = (out.match(/^FAIL /gm) || []).length;
  if (!p && !fl) fl = 1; // a script that crashed or timed out counts as a failure
  passed += p; failed += fl;
  console.log(`${f.padEnd(30)} ${String(p).padStart(3)} passed, ${fl} failed`);
  if (fl) out.split('\n').filter(l => /^(FAIL|ERROR)/.test(l)).slice(0, 5).forEach(l => console.log('    ' + l.slice(0, 220)));
}
console.log(`\nTOTAL: ${files.length} scripts, ${passed} checks passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
