import { z } from 'zod';
import { Autonomy, KebabId, SchemaVersion, SkillName } from './common.js';

export const Gate = z.enum([
  'baseline_green',
  'plan_approved',
  'risk_ack',
  'tests_pass',
  'check_diff',
]);

export const PlaybookStep = z.strictObject({
  skill: SkillName,
  phase: z.string().min(1).optional(),
  when: z.string().min(1).optional(),
  gate: Gate.optional(),
});

/** `playbooks/<name>.yml` (doc 03 s.7) */
export const PlaybookSchema = z
  .strictObject({
    schemaVersion: SchemaVersion,
    name: KebabId,
    when: z.string().min(1),
    autonomy_floor: Autonomy,
    steps: z.array(PlaybookStep).min(1),
    verify: z
      .array(z.string().regex(/^[a-z][a-z0-9_]*$/, 'must be snake_case'))
      .default([]),
  })
  .meta({
    title: 'Skillfa playbook',
    description: 'A declarative sequence of skills with gates, followed by host agents or the runtime.',
  });

export type Playbook = z.infer<typeof PlaybookSchema>;
