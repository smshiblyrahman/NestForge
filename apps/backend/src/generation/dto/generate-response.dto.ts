import { ApiProperty } from '@nestjs/swagger';

export type ValidationStatus = 'pending' | 'parsing' | 'retry' | 'success' | 'failed';

export interface GeneratedFile {
  /** Relative path of the file within the module, e.g. "auth.service.ts" */
  filename: string;
  /** Full TypeScript source content */
  content: string;
  /** Whether this file passed TS AST validation */
  validated: boolean;
}

export interface SecurityAnnotation {
  filename: string;
  line: number;
  severity: 'error' | 'warning' | 'info';
  rule: string;
  message: string;
  suggestion?: string;
}

export interface SecurityReport {
  score: number; // 0–100
  annotations: SecurityAnnotation[];
  summary: string;
  fixSuggestions: string[];
}

export class GenerateResponseDto {
  @ApiProperty({ description: 'Unique generation ID' })
  id: string;

  @ApiProperty({ description: 'Module name extracted from spec' })
  moduleName: string;

  @ApiProperty({ description: 'All generated files' })
  files: GeneratedFile[];

  @ApiProperty({ description: 'Number of retry attempts made (0–3)' })
  retryCount: number;

  @ApiProperty({ enum: ['pending', 'parsing', 'retry', 'success', 'failed'] })
  status: ValidationStatus;

  @ApiProperty({ description: 'Security review results (if requested)' })
  securityReport?: SecurityReport;

  @ApiProperty({ description: 'Time taken in milliseconds' })
  durationMs: number;

  @ApiProperty({ description: 'ISO timestamp of generation' })
  createdAt: string;

  @ApiProperty({ required: false, description: 'Base64 encoded zip when outputFormat is zip' })
  zipBase64?: string;
}

/** Streaming event shape — one event per file as it becomes available */
export interface StreamEvent {
  type: 'file' | 'status' | 'error' | 'done' | 'security';
  data: Partial<GenerateResponseDto> & {
    file?: GeneratedFile;
    message?: string;
    retryCount?: number;
    status?: ValidationStatus;
  };
}
