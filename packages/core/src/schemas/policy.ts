import { z } from 'zod';
import { Autonomy, Glob, GlobList, SchemaVersion } from './common.js';

const CommandPatternList = z.array(z.string().min(1));

/** `.skillfa/policy.yml` (doc 06 s.6) */
export const PolicySchema = z
  .strictObject({
    schemaVersion: SchemaVersion,
    autonomy: Autonomy.default('assist'),
    paths: z
      .strictObject({
        readonly: GlobList.default([]),
        protected: GlobList.default([]),
        writable: GlobList.default([]),
        overrides: z.array(z.strictObject({ glob: Glob, autonomy: Autonomy })).default([]),
      })
      .default({ readonly: [], protected: [], writable: [], overrides: [] }),
    risk_tags: z.record(z.string().min(1), GlobList).default({}),
    commands: z
      .strictObject({
        allow: CommandPatternList.default([]),
        ask: CommandPatternList.default([]),
        deny: CommandPatternList.default([]),
      })
      .default({ allow: [], ask: [], deny: [] }),
    secrets: z
      .strictObject({ deny_read: GlobList.default([]) })
      .default({ deny_read: [] }),
    change_budget: z
      .strictObject({
        max_files: z.number().int().nonnegative().optional(),
        max_loc: z.number().int().nonnegative().optional(),
        max_new_deps: z.number().int().nonnegative().optional(),
      })
      .optional(),
    require: z
      .strictObject({
        tests_for_behavior_change: z.boolean().optional(),
        characterization_for_untested: z.boolean().optional(),
        cleanup: z.enum(['none', 'touched-lines']).optional(),
      })
      .optional(),
    contracts_frozen: GlobList.default([]),
  })
  .meta({
    title: 'Skillfa policy',
    description:
      'Contents of .skillfa/policy.yml: write authority, command rules, risk tags, change budget and autonomy.',
  });

export type Policy = z.infer<typeof PolicySchema>;
