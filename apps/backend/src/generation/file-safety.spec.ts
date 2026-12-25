import { assertSafeModuleName, assertSafeRelativePath, resolveContainedPath } from './file-safety';

describe('file safety', () => {
  it('accepts nested relative source paths', () => {
    expect(assertSafeRelativePath('dto/create-product.dto.ts')).toBe('dto/create-product.dto.ts');
  });

  it.each(['../secret.ts', 'dto/../../secret.ts', '/tmp/secret.ts', 'C:\\tmp\\secret.ts', '.env', 'file\u0000.ts', 'dto//file.ts', 'файл.ts'])('rejects unsafe path %s', (filename) => {
    expect(() => assertSafeRelativePath(filename)).toThrow();
  });

  it('rejects unsafe module names', () => {
    expect(assertSafeModuleName('products')).toBe('products');
    expect(() => assertSafeModuleName('../secrets')).toThrow();
    expect(() => assertSafeModuleName('products/other')).toThrow();
  });

  it('keeps resolved paths inside the output root', () => {
    expect(resolveContainedPath('/tmp/output', 'src/file.ts')).toBe('/tmp/output/src/file.ts');
    expect(() => resolveContainedPath('/tmp/output', '../file.ts')).toThrow();
  });
});
