import { z } from 'zod';
import { InstallMode, IsoDateTime, RelPosixPath, SchemaVersion, SemVer, Sha256 } from './common.js';

/** `template`, `skill:sf-core@0.1.0`, `pack:java-spring@0.1.0`, ... */
const Origin = z.string().regex(/^(template|[a-z][a-z-]*:\S+)$/, 'must be `template` or `<kind>:<ref>`');

const FileEntry = z.strictObject({
  path: RelPosixPath,
  kind: z.literal('file'),
  origin: Origin,
  sha256: Sha256,
});

const BlockEntry = z.strictObject({
  path: RelPosixPath,
  kind: z.literal('block'),
  blockId: z.string().min(1),
  /** `false` when the host file pre-existed: eject removes only the block. */
  created: z.boolean(),
  sha256: Sha256,
});

export const ManifestEntry = z.discriminatedUnion('kind', [FileEntry, BlockEntry]);
export type ManifestEntry = z.infer<typeof ManifestEntry>;

/** `.skillfa/manifest.json` (doc 05 s.4) */
export const ManifestSchema = z
  .strictObject({
    schemaVersion: SchemaVersion,
    skillfaVersion: SemVer,
    mode: InstallMode,
    createdAt: IsoDateTime,
    entries: z.array(ManifestEntry),
  })
  .superRefine((manifest, ctx) => {
    const seen = new Set<string>();
    manifest.entries.forEach((entry, index) => {
      const key = entry.kind === 'block' ? `block:${entry.path}#${entry.blockId}` : `file:${entry.path}`;
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['entries', index],
          message: `duplicate manifest entry: ${key}`,
        });
      }
      seen.add(key);
    });
  })
  .meta({
    title: 'Skillfa manifest',
    description: 'Contents of .skillfa/manifest.json: the ledger of every file and block init wrote.',
  });

export type Manifest = z.infer<typeof ManifestSchema>;
