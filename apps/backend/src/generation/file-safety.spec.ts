import { assertSafeRelativePath, resolveContainedPath } from './file-safety';

describe('file safety', () => {
  it('accepts nested relative source paths', () => {
    expect(assertSafeRelativePath('dto/create-product.dto.ts')).toBe('dto/create-product.dto.ts');
  });

  it.each(['../secret.ts', 'dto/../../secret.ts', '/tmp/secret.ts', 'C:\\tmp\\secret.ts', '.env'])('rejects unsafe path %s', (filename) => {
    expect(() => assertSafeRelativePath(filename)).toThrow();
  });

  it('keeps resolved paths inside the output root', () => {
    expect(resolveContainedPath('/tmp/output', 'src/file.ts')).toBe('/tmp/output/src/file.ts');
    expect(() => resolveContainedPath('/tmp/output', '../file.ts')).toThrow();
  });
});
