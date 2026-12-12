import { z } from 'zod';
import { Glob, KebabId, RelPosixPath, SchemaVersion, SemVer } from './common.js';

/** `packs/<id>/pack.yml` (doc 03 s.8). Packs are declarative; `scripts` need an allowlist in config. */
export const PackSchema = z
  .strictObject({
    schemaVersion: SchemaVersion,
    id: KebabId,
    version: SemVer,
    description: z.string().min(1).optional(),
    detects: z.array(Glob).min(1),
    requires: z.strictObject({ skillfa: z.string().min(1) }),
    scripts: z.array(RelPosixPath).default([]),
  })
  .meta({
    title: 'Skillfa pack manifest',
    description: 'The pack.yml of a stack pack: identity, detection globs and compatibility.',
  });

export type Pack = z.infer<typeof PackSchema>;
