import { z } from 'zod';

export const SCHEMA_VERSION = 1 as const;

export const SchemaVersion = z.literal(SCHEMA_VERSION);

export const Autonomy = z.enum(['observe', 'propose', 'assist', 'auto']);
export type Autonomy = z.infer<typeof Autonomy>;

export const InstallMode = z.enum(['team', 'local', 'global', 'skills-only', 'ci']);
export type InstallMode = z.infer<typeof InstallMode>;

export const Confidence = z.enum(['high', 'medium', 'low']);
export type Confidence = z.infer<typeof Confidence>;

const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

export const SemVer = z.string().regex(SEMVER, 'must be a semantic version, e.g. 0.1.0');

export const Sha256 = z.string().regex(/^[0-9a-f]{64}$/, 'must be 64 lowercase hex characters');

export const IsoDateTime = z.iso.datetime();

/** Kebab-case identifier: `java-spring`, `fix-bug`. */
export const KebabId = z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, 'must be kebab-case');

/** Canonical skill name: `sf-` prefix, kebab-case. */
export const SkillName = z
  .string()
  .regex(/^sf-[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case with an `sf-` prefix');

/** Repo-relative POSIX path: no backslashes, no drive letter, not absolute, no `.`/`..` segments. */
export const RelPosixPath = z
  .string()
  .min(1)
  .refine((p) => !p.includes('\\'), 'must use forward slashes')
  .refine((p) => !p.startsWith('/') && !/^[A-Za-z]:/.test(p), 'must be repo-relative')
  .refine(
    (p) => p.split('/').every((s) => s !== '' && s !== '.' && s !== '..'),
    'must be normalized (no empty, `.` or `..` segments)',
  );

export const Glob = z.string().min(1);
export const GlobList = z.array(Glob);
