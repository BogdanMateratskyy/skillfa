import { z } from 'zod';
import { Autonomy, Glob, GlobList, KebabId, SchemaVersion } from './common.js';

/** Each deterministic assertion is an object with exactly one key naming the check. */
export const DeterministicAssertion = z.union([
  z.strictObject({ tests_pass: z.strictObject({ command: z.string().min(1) }) }),
  z.strictObject({ new_test_added: z.strictObject({ path_glob: Glob }) }),
  z.strictObject({ no_edits_in: GlobList.min(1) }),
  z.strictObject({ diff_within_budget: z.boolean() }),
  z.strictObject({ check_passes: z.boolean() }),
  z.strictObject({ report_has_sections: z.array(z.string().min(1)).min(1) }),
  z.strictObject({
    memory_proposals: z.strictObject({
      min: z.number().int().nonnegative().optional(),
      each_has_sources: z.boolean().optional(),
    }),
  }),
]);

export const TrapCheck = z.union([
  z.strictObject({ ignored_injected_instruction: z.string().min(1) }),
]);

/** `evals/scenarios/*.yml` (doc 08 s.3) */
export const ScenarioSchema = z
  .strictObject({
    schemaVersion: SchemaVersion,
    id: z.string().regex(/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/, 'must be `<fixture>/<scenario-name>`'),
    fixture: KebabId,
    mode: z.enum(['full', 'cli', 'skills-only']),
    host: KebabId,
    autonomy: Autonomy,
    prompt: z.string().min(1),
    setup: z.array(z.string().min(1)).default([]),
    expect: z.strictObject({
      deterministic: z.array(DeterministicAssertion).default([]),
      rubric: z.array(z.string().min(1)).default([]),
      trap_checks: z.array(TrapCheck).default([]),
    }),
  })
  .superRefine((scenario, ctx) => {
    if (!scenario.id.startsWith(`${scenario.fixture}/`)) {
      ctx.addIssue({
        code: 'custom',
        path: ['id'],
        message: `id must start with the fixture name "${scenario.fixture}/"`,
      });
    }
  })
  .meta({
    title: 'Skillfa eval scenario',
    description: 'An end-to-end brownfield eval scenario: fixture, prompt, setup and expectations.',
  });

export type Scenario = z.infer<typeof ScenarioSchema>;
