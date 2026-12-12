import { z } from 'zod';
import { Autonomy, RelPosixPath, SemVer, SkillName } from './common.js';

export const SkillClass = z.enum(['protocol', 'understand', 'change', 'learn', 'meta']);
export const SkillWrites = z.enum(['none', 'knowledge', 'code']);

/** The namespaced `skillfa:` block that adapters strip for hosts that reject unknown keys. */
export const SkillfaBlock = z.strictObject({
  version: SemVer,
  class: SkillClass,
  writes: SkillWrites,
  min_autonomy: Autonomy,
  requires: z
    .strictObject({
      cli: z.enum(['none', 'optional', 'required']).default('optional'),
      tools: z.array(z.string().min(1)).default([]),
    })
    .default({ cli: 'optional', tools: [] }),
  needs_context: z.array(z.string().min(1)).default([]),
  stacks: z.union([z.literal('any'), z.array(z.string().min(1)).min(1)]).default('any'),
  budget: z
    .strictObject({
      body_lines: z.number().int().min(1).max(150).default(150),
      always_on_tokens: z.number().int().min(0).max(2500).default(0),
    })
    .default({ body_lines: 150, always_on_tokens: 0 }),
  overrides: z.literal('core').optional(),
  generated: z.boolean().optional(),
  sources: z.array(RelPosixPath).optional(),
});

/**
 * `SKILL.md` frontmatter (doc 03 s.1). Top-level keys other than `skillfa` belong to the host
 * convention (`license`, `allowed-tools`, ...) and are passed through. Routing-quality rules for
 * `description` ("Use when", "Not for") are lint rules, not schema rules.
 */
export const SkillFrontmatterSchema = z
  .looseObject({
    name: SkillName,
    description: z.string().min(1).max(250),
    license: z.string().min(1).optional(),
    skillfa: SkillfaBlock,
  })
  .meta({
    title: 'Skillfa skill frontmatter',
    description: 'YAML frontmatter of a SKILL.md, including the namespaced `skillfa:` block.',
  });

export type SkillFrontmatter = z.infer<typeof SkillFrontmatterSchema>;
