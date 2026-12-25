import * as path from 'path';

/**
 * Validate a model supplied relative file name before it reaches the file system
 * or an archive. Generated code is untrusted input.
 */
export function assertSafeRelativePath(filename: string): string {
  if (typeof filename !== 'string' || filename.length === 0 || filename.length > 240) {
    throw new Error('Generated file name must be a non empty string of at most 240 characters');
  }

  const normalized = filename.replace(/\\/g, '/');
  if (path.posix.isAbsolute(normalized) || normalized.split('/').some((part) => part === '..' || part === '')) {
    throw new Error(`Unsafe generated file path: ${filename}`);
  }
  if (!/^[a-zA-Z0-9._/-]+$/.test(normalized) || normalized.startsWith('.')) {
    throw new Error(`Invalid generated file path: ${filename}`);
  }

  return normalized;
}

export function resolveContainedPath(root: string, relativePath: string): string {
  const safePath = assertSafeRelativePath(relativePath);
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, safePath);
  if (resolved !== resolvedRoot && !resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Generated path escapes output directory: ${relativePath}`);
  }
  return resolved;
}
