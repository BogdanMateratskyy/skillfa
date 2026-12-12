import { z } from 'zod';
import { Confidence, IsoDateTime, RelPosixPath, SchemaVersion } from './common.js';

const Evidence = z.strictObject({ path: RelPosixPath, line: z.number().int().positive().optional() });

const Command = z.strictObject({
  command: z.string().min(1),
  /** Script path or heuristic name that produced the command. */
  source: z.string().min(1),
  confidence: Confidence,
});

/**
 * `.skillfa/profile.json`, v0 subset (doc 06 s.2): repo, languages, frameworks, commands, meta.
 * Sections added in M2 (modules, hotspots, ...) are not modelled yet and pass through unvalidated.
 */
export const ProfileSchema = z
  .looseObject({
    repo: z.strictObject({
      root: z.string().min(1),
      vcs: z.enum(['git', 'none']),
      defaultBranch: z.string().min(1).optional(),
      headCommit: z.string().regex(/^[0-9a-f]{7,64}$/).optional(),
      dirty: z.boolean(),
      workspaces: z.array(RelPosixPath).default([]),
    }),
    languages: z
      .array(
        z.strictObject({
          name: z.string().min(1),
          share: z.number().min(0).max(1),
          evidence: z.array(Evidence).default([]),
        }),
      )
      .default([]),
    frameworks: z
      .array(
        z.strictObject({
          name: z.string().min(1),
          version: z.string().min(1).optional(),
          evidence: z.array(Evidence).default([]),
        }),
      )
      .default([]),
    commands: z
      .strictObject({
        build: Command.optional(),
        test: Command.optional(),
        testSingle: Command.optional(),
        testChanged: Command.optional(),
        lint: Command.optional(),
        format: Command.optional(),
        run: Command.optional(),
      })
      .default({}),
    meta: z.strictObject({
      schemaVersion: SchemaVersion,
      /** Excluded from the content hash so reruns on an unchanged repo produce no diff. */
      generatedAt: IsoDateTime,
      analyzers: z.record(z.string(), z.string().min(1)).default({}),
      partial: z.boolean().default(false),
      timeouts: z.array(z.string().min(1)).default([]),
    }),
  })
  .meta({
    title: 'Skillfa profile (v0)',
    description: 'Contents of .skillfa/profile.json: analyzer-produced facts about the repository.',
  });

export type Profile = z.infer<typeof ProfileSchema>;
