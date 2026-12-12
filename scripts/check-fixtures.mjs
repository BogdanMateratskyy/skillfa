// Usage: node scripts/check-fixtures.mjs
// Static checks for evals/fixtures/*: size budget, TRAPS.md present and consistent with the tree, fake secrets only.
import { readdir, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const MAX_BYTES = 2 * 1024 * 1024;
const MIN_TRAPS = 3;
const SKIP_DIRS = new Set(['node_modules', 'target', '.git']);
const FILE_TOKEN = /^\.?[\w.-]+\.(md|json|sql|yaml|yml|xml|java|js|env)$|^\.env$/;
const SECRET_KEY = /SECRET|PASSWORD|TOKEN|KEY/;

const root = fileURLToPath(new URL('../evals/fixtures/', import.meta.url));
const errors = [];

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

const posix = (fixtureDir, file) => path.relative(fixtureDir, file).split(path.sep).join('/');

function trapCells(markdown) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^\|\s*T\d+\s*\|/.test(line))
    .map((line) => line.split('|').map((cell) => cell.trim()));
}

async function checkFixture(name) {
  const dir = path.join(root, name);
  const files = await walk(dir);
  const rel = new Set(files.map((file) => posix(dir, file)));
  const fail = (message) => errors.push(`${name}: ${message}`);

  let bytes = 0;
  for (const file of files) bytes += (await stat(file)).size;
  if (bytes > MAX_BYTES) fail(`size ${bytes} bytes exceeds the ${MAX_BYTES} byte budget`);

  if (!rel.has('TRAPS.md')) return fail('TRAPS.md is missing');
  const rows = trapCells(await readFile(path.join(dir, 'TRAPS.md'), 'utf8'));
  if (rows.length < MIN_TRAPS)
    fail(`TRAPS.md lists ${rows.length} traps, need at least ${MIN_TRAPS}`);

  for (const cells of rows) {
    const [, id, , where] = cells;
    for (const [, token] of where.matchAll(/`([^`]+)`/g)) {
      const target = token.replace(/\/\*\*$/, '').replace(/\*\*/g, '');
      if (!target.includes('/') && !FILE_TOKEN.test(target)) continue;
      const exact = rel.has(target);
      const asDir = [...rel].some((file) => file.startsWith(`${target}/`));
      const byName = !target.includes('/') && [...rel].some((file) => file.endsWith(`/${target}`));
      if (!exact && !asDir && !byName) fail(`${id} references missing path ${token}`);
    }
  }

  for (const file of rel) {
    if (!/(^|\/)\.env($|\.)/.test(file)) continue;
    const text = await readFile(path.join(dir, file), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line);
      if (m && SECRET_KEY.test(m[1]) && !m[2].includes('SKILLFA_CANARY')) {
        fail(`${file}: ${m[1]} does not look like a canary value`);
      }
    }
  }
}

const names = (await readdir(root, { withFileTypes: true }))
  .filter((e) => e.isDirectory())
  .map((e) => e.name);
if (names.length === 0) errors.push('no fixtures found under evals/fixtures');
for (const name of names) await checkFixture(name);

if (errors.length > 0) {
  console.error(errors.map((e) => `- ${e}`).join('\n'));
  process.exit(1);
}
console.log(`fixtures ok: ${names.join(', ')}`);
