import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Subject } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { GenerateRequestDto } from './dto/generate-request.dto';
import { GenerateResponseDto, GeneratedFile, StreamEvent, ValidationStatus } from './dto/generate-response.dto';
import { PromptBuilderService } from './prompt-builder.service';
import { AiEngineService } from './ai-engine.service';
import { ValidatorService } from './validator.service';
import { EmitterService } from './emitter.service';
import { SecurityReviewerService } from '../security/security-reviewer.service';

const MAX_RETRIES = 3;

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  constructor(
    private readonly promptBuilder: PromptBuilderService,
    private readonly aiEngine: AiEngineService,
    private readonly validator: ValidatorService,
    private readonly emitter: EmitterService,
    private readonly securityReviewer: SecurityReviewerService,
  ) {}

  /**
   * Main generation pipeline with retry loop.
   *
   * Flow:
   *   1. Parse spec → build prompt
   *   2. Call Claude (streaming)
   *   3. ts-morph validation
   *   4. On failure: inject error context into next prompt, retry (max 3)
   *   5. Security review pass
   *   6. Emit files (zip or stream)
   *
   * @param dto - Validated request DTO
   * @param eventSubject - Optional RxJS Subject for SSE streaming
   */
  async generate(
    dto: GenerateRequestDto,
    eventSubject?: Subject<StreamEvent>,
  ): Promise<GenerateResponseDto> {
    const startTime = Date.now();
    const id = uuidv4();

    this.logger.log(`[${id}] Starting generation for spec: "${dto.spec.slice(0, 80)}..."`);

    const emit = (event: StreamEvent) => eventSubject?.next(event);

    emit({ type: 'status', data: { status: 'parsing', message: 'Parsing your specification...' } });

    let files: GeneratedFile[] = [];
    let moduleName = '';
    let retryCount = 0;
    let lastError = '';
    let status: ValidationStatus = 'pending';

    // ─────────────────────────────────────────────
    // RETRY LOOP — the core reliability mechanism
    // ─────────────────────────────────────────────
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      retryCount = attempt - 1;

      if (attempt > 1) {
        this.logger.warn(`[${id}] Retry ${attempt}/${MAX_RETRIES} — injecting error context`);
        emit({
          type: 'status',
          data: {
            status: 'retry',
            retryCount,
            message: `Retry ${attempt - 1}/${MAX_RETRIES - 1}: Fixing TypeScript errors...`,
          },
        });
      }

      // Build prompt (with error context on retries)
      const { prompt } = this.promptBuilder.buildPrompt(
        dto.spec,
        lastError || undefined,
        attempt,
      );

      // Call Claude
      emit({ type: 'status', data: { status: 'parsing', message: `Generating with Claude AI (attempt ${attempt})...` } });

      let aiResult: { moduleName: string; files: GeneratedFile[] };
      try {
        aiResult = await this.aiEngine.generate(prompt, {
          onFile: (file) => {
            emit({ type: 'file', data: { file } });
          },
          onStatus: (message) => {
            emit({ type: 'status', data: { message } });
          },
        });
      } catch (err: any) {
        lastError = `AI generation error: ${err.message}`;
        this.logger.error(`[${id}] AI error on attempt ${attempt}: ${err.message}`);
        if (attempt === MAX_RETRIES) {
          emit({ type: 'error', data: { message: lastError } });
          throw new BadRequestException(`Generation failed after ${MAX_RETRIES} attempts: ${lastError}`);
        }
        continue;
      }

      files = aiResult.files;
      moduleName = aiResult.moduleName;

      // Validate
      emit({ type: 'status', data: { status: 'parsing', message: 'Validating TypeScript...' } });
      const validation = await this.validator.validate(files);

      if (validation.valid) {
        status = 'success';
        this.logger.log(`[${id}] ✅ Validation passed on attempt ${attempt}`);
        break;
      }

      // Validation failed — prepare error context for next retry
      lastError = validation.errorContext;
      this.logger.warn(`[${id}] ❌ Validation failed on attempt ${attempt}:\n${lastError}`);

      if (attempt === MAX_RETRIES) {
        // Max retries reached — emit what we have with failed status
        status = 'failed';
        emit({
          type: 'error',
          data: {
            message: `Validation failed after ${MAX_RETRIES} attempts. Returning best effort output.`,
          },
        });
        this.logger.error(`[${id}] Max retries reached. Returning partial output.`);
      }
    }

    // ─────────────────────────────────────────────
    // Security review pass
    // ─────────────────────────────────────────────
    let securityReport: GenerateResponseDto['securityReport'] | undefined;

    if (dto.includeSecurityReview && files.length > 0) {
      emit({ type: 'status', data: { message: 'Running security review...' } });
      try {
        securityReport = await this.securityReviewer.review(files);
        emit({ type: 'security', data: { securityReport } });
        this.logger.log(`[${id}] Security review complete. Score: ${securityReport.score}/100`);
      } catch (err: any) {
        this.logger.warn(`[${id}] Security review failed (non-fatal): ${err.message}`);
      }
    }

    const durationMs = Date.now() - startTime;
    const zip = dto.outputFormat === 'zip' && files.length > 0
      ? await this.emitter.emitToZip(files, moduleName)
      : undefined;

    const response: GenerateResponseDto = {
      id,
      moduleName,
      files,
      retryCount,
      status,
      securityReport,
      durationMs,
      createdAt: new Date().toISOString(),
      zipBase64: zip?.zipBuffer?.toString('base64'),
    };

    emit({ type: 'done', data: response });

    this.logger.log(
      `[${id}] Generation complete: ${files.length} files, ${retryCount} retries, ${durationMs}ms`,
    );

    return response;
  }
}
