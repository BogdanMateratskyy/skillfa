import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { generateJsonSchemas, SCHEMA_REGISTRY, type SchemaName } from '../src/index.js';

const fixturesDir = fileURLToPath(new URL('./fixtures/', import.meta.url));
const schemasDir = fileURLToPath(new URL('../../../schemas/', import.meta.url));

function loadFixtures(schema: string, kind: 'valid' | 'invalid') {
  const dir = `${fixturesDir}${schema}/${kind}/`;
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({
      name,
      json: JSON.parse(readFileSync(dir + name, 'utf8')) as unknown,
    }));
}

const names = Object.keys(SCHEMA_REGISTRY) as SchemaName[];

describe.each(names)('schema: %s', (schemaName) => {
  const schema = SCHEMA_REGISTRY[schemaName];
  const valid = loadFixtures(schemaName, 'valid');
  const invalid = loadFixtures(schemaName, 'invalid');

  it('has valid and invalid fixtures', () => {
    expect(valid.length).toBeGreaterThanOrEqual(1);
    expect(invalid.length).toBeGreaterThanOrEqual(2);
  });

  it.each(valid.map((f) => [f.name, f.json] as const))('accepts valid/%s', (_name, json) => {
    const result = schema.safeParse(json);
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true);
  });

  it.each(invalid.map((f) => [f.name, f.json] as const))('rejects invalid/%s', (_name, json) => {
    const { expectIssuePath, input } = json as { expectIssuePath: string; input: unknown };
    expect(typeof expectIssuePath).toBe('string');
    const result = schema.safeParse(input);
    expect(result.success).toBe(false);
    const issuePaths = (result.error?.issues ?? []).map((issue) => issue.path.join('.'));
    expect(issuePaths).toContain(expectIssuePath);
  });
});

describe('fixtures directory', () => {
  it('has a fixture folder for every registered schema and nothing else', () => {
    expect(readdirSync(fixturesDir).sort()).toEqual([...names].sort());
  });
});

describe('defaults', () => {
  it('fills policy and config defaults from a minimal document', () => {
    const policy = SCHEMA_REGISTRY.policy.parse({ schemaVersion: 1 });
    expect(policy.autonomy).toBe('assist');
    expect(policy.paths).toEqual({ readonly: [], protected: [], writable: [], overrides: [] });
    expect(policy.change_budget).toBeUndefined();

    const config = SCHEMA_REGISTRY.config.parse({ schemaVersion: 1 });
    expect(config.mode).toBe('team');
    expect(config.guard.failMode).toBe('closed');
    expect(config.profile.commit).toBe(true);
  });

  it('keeps host-specific frontmatter keys', () => {
    const parsed = SCHEMA_REGISTRY['skill-frontmatter'].parse({
      name: 'sf-orient',
      description: 'Use when starting. Not for edits.',
      'allowed-tools': 'Read',
      skillfa: { version: '0.1.0', class: 'understand', writes: 'none', min_autonomy: 'observe' },
    });
    expect(parsed['allowed-tools']).toBe('Read');
    expect(parsed.skillfa.requires).toEqual({ cli: 'optional', tools: [] });
  });
});

describe('generated JSON Schemas', () => {
  const generated = generateJsonSchemas();

  it('generates one file per registered schema', () => {
    expect([...generated.keys()].sort()).toEqual(names.map((n) => `${n}.schema.json`).sort());
  });

  it('is deterministic', () => {
    expect([...generateJsonSchemas()]).toEqual([...generated]);
  });

  it('matches the committed schemas/ directory (run `pnpm run schemas:generate` on drift)', () => {
    const committed = readdirSync(schemasDir)
      .filter((name) => name.endsWith('.schema.json'))
      .sort();
    expect(committed).toEqual([...generated.keys()].sort());
    for (const [name, content] of generated) {
      const onDisk = readFileSync(schemasDir + name, 'utf8').replace(/\r\n/g, '\n');
      expect(onDisk, name).toBe(content);
    }
  });

  it('keeps defaulted fields optional for editors (io: input)', () => {
    const policy = JSON.parse(generated.get('policy.schema.json') ?? '{}') as {
      required: string[];
    };
    expect(policy.required).toEqual(['schemaVersion']);
  });
});
