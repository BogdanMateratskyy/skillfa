import { z } from 'zod';
import { RelPosixPath, SchemaVersion } from './common.js';

export const Diagnostic = z.strictObject({
  level: z.enum(['error', 'warning', 'info']),
  code: z.string().min(1),
  message: z.string().min(1),
  hint: z.string().min(1).optional(),
  path: RelPosixPath.optional(),
});
export type Diagnostic = z.infer<typeof Diagnostic>;

/** Builds the envelope for a command whose `data` payload is described by `data` (doc 07 s.1). */
export function envelopeOf<T extends z.ZodType>(data: T) {
  return z.strictObject({
    schemaVersion: SchemaVersion,
    ok: z.boolean(),
    data,
    diagnostics: z.array(Diagnostic),
  });
}

/** `--format json` output of every CLI command; `data` is command-specific. */
export const CliEnvelopeSchema = envelopeOf(z.unknown().optional()).meta({
  title: 'Skillfa CLI envelope',
  description: 'Stable, versioned JSON envelope wrapping the output of every skillfa command.',
});

export type CliEnvelope = z.infer<typeof CliEnvelopeSchema>;
