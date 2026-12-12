import { z } from 'zod';
import { CliEnvelopeSchema } from './envelope.js';
import { ConfigSchema } from './config.js';
import { ManifestSchema } from './manifest.js';
import { PackSchema } from './pack.js';
import { PlaybookSchema } from './playbook.js';
import { PolicySchema } from './policy.js';
import { ProfileSchema } from './profile.js';
import { ScenarioSchema } from './scenario.js';
import { SkillFrontmatterSchema } from './skill-frontmatter.js';

export * from './common.js';
export * from './config.js';
export * from './envelope.js';
export * from './manifest.js';
export * from './pack.js';
export * from './playbook.js';
export * from './policy.js';
export * from './profile.js';
export * from './scenario.js';
export * from './skill-frontmatter.js';

/** Every public schema, keyed by the name of its generated `schemas/<name>.schema.json`. */
export const SCHEMA_REGISTRY = {
  config: ConfigSchema,
  policy: PolicySchema,
  manifest: ManifestSchema,
  'skill-frontmatter': SkillFrontmatterSchema,
  playbook: PlaybookSchema,
  pack: PackSchema,
  profile: ProfileSchema,
  scenario: ScenarioSchema,
  'cli-envelope': CliEnvelopeSchema,
} as const;

export type SchemaName = keyof typeof SCHEMA_REGISTRY;

/**
 * Deterministic JSON Schema (draft-07, for editor validation) for every registered schema, as
 * `<name>.schema.json` -> file content. `io: 'input'` keeps defaulted fields optional.
 */
export function generateJsonSchemas(): Map<string, string> {
  const files = new Map<string, string>();
  for (const [name, schema] of Object.entries(SCHEMA_REGISTRY)) {
    const jsonSchema = z.toJSONSchema(schema, { target: 'draft-7', io: 'input' });
    files.set(`${name}.schema.json`, `${JSON.stringify(jsonSchema, null, 2)}\n`);
  }
  return files;
}
