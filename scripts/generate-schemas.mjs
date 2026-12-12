// Usage: node scripts/generate-schemas.mjs [--check]
// Writes schemas/*.schema.json from the zod schemas in packages/core/dist (build first).
// With --check, writes nothing and exits 1 if schemas/ differs from what would be generated.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { generateJsonSchemas } = await import('../packages/core/dist/index.js');

const outDir = fileURLToPath(new URL('../schemas/', import.meta.url));
const check = process.argv.includes('--check');
const generated = generateJsonSchemas();

const normalize = (text) => text.replace(/\r\n/g, '\n');
const existing = new Map();
try {
  for (const name of await readdir(outDir)) {
    if (name.endsWith('.schema.json')) {
      existing.set(name, normalize(await readFile(outDir + name, 'utf8')));
    }
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const drift = [];
for (const [name, content] of generated) {
  if (!existing.has(name)) drift.push(`missing:  schemas/${name}`);
  else if (existing.get(name) !== content) drift.push(`changed:  schemas/${name}`);
}
for (const name of existing.keys()) {
  if (!generated.has(name)) drift.push(`orphaned: schemas/${name}`);
}

if (check) {
  if (drift.length > 0) {
    console.error(
      `Schema drift detected:\n  ${drift.join('\n  ')}\nRun: pnpm run schemas:generate`,
    );
    process.exit(1);
  }
  console.log(`schemas/ is up to date (${generated.size} files).`);
} else {
  await mkdir(outDir, { recursive: true });
  for (const [name, content] of generated) await writeFile(outDir + name, content);
  for (const name of existing.keys()) {
    if (!generated.has(name)) await rm(outDir + name);
  }
  console.log(`Wrote ${generated.size} files to schemas/ (${drift.length} changed).`);
}
