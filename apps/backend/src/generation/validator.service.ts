import { Injectable, Logger } from '@nestjs/common';
import { Project, SourceFile, ts } from 'ts-morph';
import { GeneratedFile } from './dto/generate-response.dto';

export interface ValidationResult {
  /** True if all files passed validation */
  valid: boolean;
  /** Structured errors per file */
  errors: ValidationError[];
  /** Human-readable error summary for retry prompt injection */
  errorContext: string;
}

export interface ValidationError {
  filename: string;
  line?: number;
  column?: number;
  code: number;
  message: string;
}

@Injectable()
export class ValidatorService {
  private readonly logger = new Logger(ValidatorService.name);

  /**
   * Run TypeScript AST validation on all generated files using ts-morph.
   * Returns structured errors that can be injected into the retry prompt.
   */
  async validate(files: GeneratedFile[]): Promise<ValidationResult> {
    this.logger.log(`Validating ${files.length} files with ts-morph...`);

    const project = new Project({
      useInMemoryFileSystem: true,
      compilerOptions: {
        target: ts.ScriptTarget.ES2021,
        module: ts.ModuleKind.CommonJS,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        strict: false,
        skipLibCheck: true,
        noImplicitAny: false,
        strictNullChecks: false,
      },
    });

    // Add all generated files to the in-memory project
    const sourceFiles: SourceFile[] = [];
    for (const file of files) {
      try {
        const sf = project.createSourceFile(file.filename, file.content, {
          overwrite: true,
        });
        sourceFiles.push(sf);
      } catch (err) {
        this.logger.warn(`Could not add file ${file.filename}: ${err}`);
      }
    }

    // Collect diagnostics
    const allErrors: ValidationError[] = [];

    for (const sf of sourceFiles) {
      const diagnostics = sf.getPreEmitDiagnostics();

      for (const diag of diagnostics) {
        const message = diag.getMessageText();
        const messageStr = typeof message === 'string' ? message : message.getMessageText();
        const start = diag.getStart();
        let line: number | undefined;
        let column: number | undefined;

        if (start !== undefined) {
          const pos = sf.getLineAndColumnAtPos(start);
          line = pos.line;
          column = pos.column;
        }

        // Filter out import errors for external packages (we expect them in in-memory env)
        const code = diag.getCode();
        if (this.isExternalImportError(code, messageStr)) continue;

        allErrors.push({
          filename: sf.getFilePath().replace(/^\//, ''),
          line,
          column,
          code,
          message: messageStr,
        });
      }
    }

    // Also do a quick structural check — ensure required exports are present
    const structuralErrors = this.validateStructure(files);
    allErrors.push(...structuralErrors);

    const valid = allErrors.length === 0;
    const errorContext = this.formatErrorContext(allErrors);

    if (valid) {
      this.logger.log('✅ All files passed TypeScript validation');
    } else {
      this.logger.warn(`❌ Validation failed with ${allErrors.length} errors`);
    }

    // Mark files as validated
    for (const file of files) {
      const hasErrors = allErrors.some((e) => e.filename === file.filename || e.filename.endsWith(`/${file.filename}`) || e.filename === file.filename.split('/').pop());
      file.validated = !hasErrors;
    }

    return { valid, errors: allErrors, errorContext };
  }

  /** Validate structural requirements (e.g., barrel exports exist, service is exported) */
  private validateStructure(files: GeneratedFile[]): ValidationError[] {
    const errors: ValidationError[] = [];
    const filenames = files.map((f) => f.filename);

    // Check barrel index.ts exists
    if (!filenames.some((f) => f === 'index.ts' || f.endsWith('/index.ts'))) {
      errors.push({
        filename: 'index.ts',
        code: 9999,
        message: 'Missing barrel export file: index.ts must be included in the output',
      });
    }

    // Check at least one service file exists
    if (!filenames.some((f) => f.endsWith('.service.ts'))) {
      errors.push({
        filename: 'unknown',
        code: 9998,
        message: 'No service file found. Every module must have a <name>.service.ts',
      });
    }

    // Check at least one controller file exists
    if (!filenames.some((f) => f.endsWith('.controller.ts'))) {
      errors.push({
        filename: 'unknown',
        code: 9997,
        message: 'No controller file found. Every module must have a <name>.controller.ts',
      });
    }

    return errors;
  }

  /**
   * Format errors into a human-readable string for retry prompt injection.
   * This is what gets fed back to Claude when validation fails.
   */
  private formatErrorContext(errors: ValidationError[]): string {
    if (errors.length === 0) return '';

    return errors
      .map((e) => {
        const location = e.line ? ` (line ${e.line}, col ${e.column})` : '';
        return `  ${e.filename}${location} — TS${e.code}: ${e.message}`;
      })
      .join('\n');
  }

  /**
   * Filter out diagnostic codes that are expected in an in-memory environment
   * where external packages (NestJS, class-validator, etc.) are not installed.
   */
  private isExternalImportError(code: number, message: string): boolean {
    // External packages are not installed in the in memory project. Relative
    // imports are intentionally never suppressed because they describe the
    // generated files and must resolve.
    if (code === 2307) {
      const match = message.match(/Cannot find module ['\"](.+?)['\"]/);
      return Boolean(match && !match[1].startsWith('.'));
    }
    if (code === 2305 && /@nestjs|class-validator|typeorm/.test(message)) return true;
    return false;
  }
}
