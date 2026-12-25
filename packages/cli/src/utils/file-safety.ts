import * as fs from 'fs';
import * as path from 'path';

export function safeGeneratedPath(root: string, filename: string): string {
  const normalized = filename.replace(/\\/g, '/');
  if (!normalized || path.posix.isAbsolute(normalized) || normalized.split('/').some((part) => !part || part === '..') || !/^[a-zA-Z0-9._/-]+$/.test(normalized) || normalized.startsWith('.')) {
    throw new Error(`Unsafe generated file path: ${filename}`);
  }
  const resolvedRoot = path.resolve(root);
  if (fs.existsSync(resolvedRoot) && fs.lstatSync(resolvedRoot).isSymbolicLink()) throw new Error(`Refusing symlink output root: ${resolvedRoot}`);
  const resolved = path.resolve(resolvedRoot, normalized);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) throw new Error(`Generated path escapes output directory: ${filename}`);
  return resolved;
}

export function writeNewGeneratedFile(root: string, filename: string, content: string): void {
  const filePath = safeGeneratedPath(root, filename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const descriptor = fs.openSync(filePath, 'wx', 0o600);
  try {
    fs.writeFileSync(descriptor, content, 'utf8');
  } finally {
    fs.closeSync(descriptor);
  }
}
