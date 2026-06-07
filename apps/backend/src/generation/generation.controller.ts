import {
  Controller,
  Post,
  Body,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
  Header,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiSecurity,
  ApiBody,
} from '@nestjs/swagger';
import { Response } from 'express';
import { Subject } from 'rxjs';
import { ThrottlerGuard } from '@nestjs/throttler';
import { GenerationService } from './generation.service';
import { GenerateRequestDto } from './dto/generate-request.dto';
import { GenerateResponseDto, StreamEvent } from './dto/generate-response.dto';
import { ApiKeyGuard } from '../auth/api-key.guard';

@ApiTags('generation')
@ApiSecurity('X-API-Key')
@UseGuards(ThrottlerGuard, ApiKeyGuard)
@Controller('generate')
export class GenerationController {
  private readonly logger = new Logger(GenerationController.name);

  constructor(private readonly generationService: GenerationService) {}

  /**
   * POST /generate
   *
   * Accepts a plain-English spec and generates a complete NestJS module.
   *
   * - outputFormat: 'stream' → Server-Sent Events (real-time streaming)
   * - outputFormat: 'zip'    → JSON response with base64 zip buffer
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate a NestJS module from a plain-English specification',
    description: `
Accepts a plain-English spec and returns a complete, typed, wired NestJS module.

**Streaming mode** (default): Returns SSE events as files are generated. Events are:
- \`status\` — current pipeline step
- \`file\`   — a single generated file (streams as they complete)
- \`security\` — security review results
- \`done\`   — final response with all files
- \`error\`  — validation or generation error

**Zip mode**: Returns a JSON object with a base64-encoded zip buffer.

The retry loop runs up to 3 times, injecting TypeScript error context on each failure.
    `.trim(),
  })
  @ApiBody({ type: GenerateRequestDto })
  @ApiResponse({ status: 200, description: 'Generation complete', type: GenerateResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid spec or max retries exceeded' })
  @ApiResponse({ status: 401, description: 'Missing or invalid API key' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  async generate(
    @Body() dto: GenerateRequestDto,
    @Res() res: Response,
  ): Promise<void> {
    const outputFormat = dto.outputFormat || 'stream';

    if (outputFormat === 'stream') {
      await this.handleStreamingResponse(dto, res);
    } else {
      await this.handleZipResponse(dto, res);
    }
  }

  /**
   * Server-Sent Events streaming response.
   * Each generated file is emitted as an SSE event as soon as it's ready.
   */
  private async handleStreamingResponse(
    dto: GenerateRequestDto,
    res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.flushHeaders();

    const eventSubject = new Subject<StreamEvent>();

    // Subscribe to events and write to SSE response
    const subscription = eventSubject.subscribe({
      next: (event) => {
        const data = JSON.stringify(event);
        res.write(`event: ${event.type}\n`);
        res.write(`data: ${data}\n\n`);
      },
      complete: () => {
        res.end();
      },
      error: (err) => {
        const errData = JSON.stringify({ type: 'error', data: { message: err.message } });
        res.write(`event: error\ndata: ${errData}\n\n`);
        res.end();
      },
    });

    try {
      await this.generationService.generate(dto, eventSubject);
    } catch (err: any) {
      this.logger.error(`Generation failed: ${err.message}`);
      eventSubject.next({ type: 'error', data: { message: err.message } });
    } finally {
      eventSubject.complete();
      subscription.unsubscribe();
    }
  }

  /**
   * Zip download response — returns complete result as JSON with base64 zip.
   */
  private async handleZipResponse(
    dto: GenerateRequestDto,
    res: Response,
  ): Promise<void> {
    try {
      const result = await this.generationService.generate(dto);
      res.status(HttpStatus.OK).json(result);
    } catch (err: any) {
      this.logger.error(`Generation failed: ${err.message}`);
      res.status(HttpStatus.BAD_REQUEST).json({ error: err.message });
    }
  }
}
