import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { GeneratedFile } from './dto/generate-response.dto';

export interface AIEngineResult {
  moduleName: string;
  files: GeneratedFile[];
  rawResponse: string;
}

export interface StreamCallback {
  onFile: (file: GeneratedFile) => void;
  onStatus: (message: string) => void;
  onError: (error: string) => void;
}

@Injectable()
export class AiEngineService {
  private readonly logger = new Logger(AiEngineService.name);
  private readonly client: Anthropic;
  private readonly MODEL = 'claude-opus-4-5';
  private readonly MAX_TOKENS = 8000;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      this.logger.warn('ANTHROPIC_API_KEY not set — generation will fail');
    }
    this.client = new Anthropic({ apiKey: apiKey || 'missing' });
  }

  /**
   * Call Claude and stream the response.
   * Returns the parsed result with all generated files.
   *
   * @param prompt - Full structured prompt from PromptBuilderService
   * @param callbacks - Optional streaming callbacks for SSE
   */
  async generate(prompt: string, callbacks?: Partial<StreamCallback>): Promise<AIEngineResult> {
    this.logger.log(`Sending prompt to Claude (${this.MODEL}), length: ${prompt.length} chars`);
    callbacks?.onStatus?.('Contacting Claude AI...');

    let rawResponse = '';

    try {
      // Use streaming API to get progressive output
      const stream = await this.client.messages.stream({
        model: this.MODEL,
        max_tokens: this.MAX_TOKENS,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        system:
          'You are an expert NestJS developer. You always respond with valid JSON only — no markdown fences, no explanation text, no preamble. Your JSON must be parseable by JSON.parse().',
      });

      callbacks?.onStatus?.('Generating module files...');

      for await (const chunk of stream) {
        if (
          chunk.type === 'content_block_delta' &&
          chunk.delta.type === 'text_delta'
        ) {
          rawResponse += chunk.delta.text;
        }
      }

      this.logger.log(`Received ${rawResponse.length} chars from Claude`);
    } catch (err: any) {
      this.logger.error(`Claude API error: ${err.message}`);
      throw new InternalServerErrorException(`AI generation failed: ${err.message}`);
    }

    return this.parseResponse(rawResponse, callbacks);
  }

  /**
   * Parse the raw AI response into structured GeneratedFile objects.
   * Attempts to extract JSON even if the model wraps it in markdown fences.
   */
  private parseResponse(
    rawResponse: string,
    callbacks?: Partial<StreamCallback>,
  ): AIEngineResult {
    // Strip markdown code fences if present
    let cleaned = rawResponse.trim();
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) {
      cleaned = fenceMatch[1].trim();
    }

    // Find the JSON object boundaries
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }

    let parsed: { moduleName: string; files: { filename: string; content: string }[] };

    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      this.logger.error(`JSON parse failed: ${err}`);
      this.logger.debug(`Raw response (first 500 chars): ${rawResponse.slice(0, 500)}`);
      throw new Error(`AI response was not valid JSON. Raw: ${rawResponse.slice(0, 300)}`);
    }

    if (!parsed.moduleName || !Array.isArray(parsed.files)) {
      throw new Error(
        `AI response missing required fields. Got keys: ${Object.keys(parsed).join(', ')}`,
      );
    }

    const files: GeneratedFile[] = parsed.files.map((f) => ({
      filename: f.filename,
      content: f.content,
      validated: false, // will be set by ValidatorService
    }));

    // Emit files one by one via callback for streaming
    for (const file of files) {
      callbacks?.onFile?.(file);
    }

    this.logger.log(`Parsed ${files.length} files from AI response`);

    return {
      moduleName: parsed.moduleName,
      files,
      rawResponse,
    };
  }
}
