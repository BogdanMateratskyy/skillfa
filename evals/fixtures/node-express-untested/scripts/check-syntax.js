'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  });
  return out;
}

const files = walk(path.join(__dirname, '..', 'src'), []);
let failed = 0;
files.forEach(function (file) {
  const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (res.status !== 0) {
    failed++;
    process.stderr.write(res.stderr);
  }
});
console.log('checked ' + files.length + ' files, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
