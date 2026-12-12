import { z } from 'zod';
import { GlobList, InstallMode, KebabId, RelPosixPath, SchemaVersion } from './common.js';

export const PackRef = z.strictObject({
  id: KebabId,
  /** Version range; pinned exactly in `skillfa.lock`. */
  version: z.string().min(1).optional(),
  /** Local pack directory (repo-relative) or git URL; omitted for bundled packs. */
  source: z.string().min(1).optional(),
});

export const ScriptAllowEntry = z.strictObject({
  pack: KebabId,
  /** Path of the script inside the pack; its hash is pinned in `skillfa.lock`. */
  script: RelPosixPath,
});

/** `.skillfa/config.yml` */
export const ConfigSchema = z
  .strictObject({
    schemaVersion: SchemaVersion,
    mode: InstallMode.default('team'),
    hosts: z.array(KebabId).default([]),
    packs: z.array(PackRef).default([]),
    analyzers: z.record(z.string(), z.boolean()).default({}),
    paths: z
      .strictObject({
        include: GlobList.default([]),
        exclude: GlobList.default([]),
      })
      .default({ include: [], exclude: [] }),
    guard: z
      .strictObject({ failMode: z.enum(['open', 'closed']).default('closed') })
      .default({ failMode: 'closed' }),
    profile: z
      .strictObject({ commit: z.boolean().default(true) })
      .default({ commit: true }),
    scripts: z
      .strictObject({ allow: z.array(ScriptAllowEntry).default([]) })
      .default({ allow: [] }),
  })
  .meta({
    title: 'Skillfa config',
    description: 'Contents of .skillfa/config.yml: hosts, install mode, packs and analyzer toggles.',
  });

export type Config = z.infer<typeof ConfigSchema>;
