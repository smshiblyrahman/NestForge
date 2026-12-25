import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { EmitterService } from './emitter.service';
import { GeneratedFile } from './dto/generate-response.dto';

const files: GeneratedFile[] = [
  { filename: 'index.ts', content: 'export {}', validated: true },
  { filename: 'nested/empty.ts', content: '', validated: true },
];

describe('EmitterService', () => {
  let emitter: EmitterService;
  let root: string;

  beforeEach(() => {
    emitter = new EmitterService();
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'nestforge-emitter-'));
  });

  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('writes nested files without overwriting existing files', async () => {
    const result = await emitter.emitToDisk(files, root, 'Products');
    expect(fs.readFileSync(path.join(result.outputDir!, 'index.ts'), 'utf8')).toBe('export {}');
    await expect(emitter.emitToDisk(files, root, 'Products')).rejects.toThrow('EEXIST');
  });

  it('rejects a symlinked module directory', async () => {
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'nestforge-outside-'));
    fs.symlinkSync(outside, path.join(root, 'products'), 'dir');
    await expect(emitter.emitToDisk(files, root, 'Products')).rejects.toThrow(/symlink/);
    fs.rmSync(outside, { recursive: true, force: true });
  });

  it('creates a zip with a ZIP signature and generated README', async () => {
    const result = await emitter.emitToZip(files, 'Products');
    expect(result.zipBuffer?.subarray(0, 2).toString()).toBe('PK');
    expect(result.zipBuffer?.includes(Buffer.from('src/products/README.md'))).toBe(true);
  });

  it('rejects archive README collisions', async () => {
    await expect(emitter.emitToZip([{ filename: 'README.md', content: 'x', validated: true }], 'Products'))
      .rejects.toThrow('archive README.md');
  });
});
