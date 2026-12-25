import * as path from 'path';
import * as fs from 'fs';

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

export function assertSafeModuleName(moduleName: string): string {
  const normalized = moduleName.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
    throw new Error(`Invalid generated module name: ${moduleName}`);
  }
  return normalized;
}

export function assertNoSymlinkInPath(root: string, target: string): void {
  const resolvedRoot = path.resolve(root);
  const resolvedTarget = path.resolve(target);
  if (resolvedTarget !== resolvedRoot && !resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Path escapes output directory: ${target}`);
  }
  if (fs.existsSync(resolvedRoot) && fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Refusing symlink output root: ${resolvedRoot}`);
  }
  let current = resolvedRoot;
  const relative = path.relative(resolvedRoot, resolvedTarget);
  for (const segment of relative ? relative.split(path.sep) : []) {
    current = path.join(current, segment);
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) {
      throw new Error(`Refusing symlink in generated output path: ${current}`);
    }
  }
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
