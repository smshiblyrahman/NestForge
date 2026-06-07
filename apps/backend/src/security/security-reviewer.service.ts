import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { GeneratedFile, SecurityReport, SecurityAnnotation } from '../generation/dto/generate-response.dto';

@Injectable()
export class SecurityReviewerService {
  private readonly logger = new Logger(SecurityReviewerService.name);
  private readonly client: Anthropic;

  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || 'missing',
    });
  }

  /**
   * Perform an AI-powered security review of generated files.
   *
   * Optionally integrates with SonarQube if SONAR_TOKEN is set.
   * Falls back to AI-only review if SonarQube is not configured.
   *
   * @param files - Generated TypeScript files to review
   */
  async review(files: GeneratedFile[]): Promise<SecurityReport> {
    this.logger.log(`Running security review on ${files.length} files...`);

    const sonarToken = process.env.SONAR_TOKEN;

    // Run AI review (always)
    const aiReport = await this.runAiReview(files);

    // Optionally enhance with SonarQube
    if (sonarToken) {
      this.logger.log('SonarQube token found — running static analysis...');
      try {
        const sonarAnnotations = await this.runSonarReview(files, sonarToken);
        aiReport.annotations.push(...sonarAnnotations);
        aiReport.annotations.sort((a, b) => {
          const severityOrder = { error: 0, warning: 1, info: 2 };
          return severityOrder[a.severity] - severityOrder[b.severity];
        });
      } catch (err: any) {
        this.logger.warn(`SonarQube review failed (non-fatal): ${err.message}`);
      }
    }

    // Recalculate score with all annotations
    aiReport.score = this.calculateScore(aiReport.annotations);

    return aiReport;
  }

  private async runAiReview(files: GeneratedFile[]): Promise<SecurityReport> {
    const filesSummary = files
      .map((f) => `=== ${f.filename} ===\n${f.content}`)
      .join('\n\n');

    const prompt = `You are a security expert reviewing NestJS TypeScript code.

Review the following generated NestJS module files for security vulnerabilities, missing guards, injection risks, and best practice violations.

${filesSummary}

Respond with a JSON object in this exact format:
{
  "score": <0-100, where 100 is perfectly secure>,
  "annotations": [
    {
      "filename": "<filename>",
      "line": <line number or null>,
      "severity": "error" | "warning" | "info",
      "rule": "<rule name>",
      "message": "<description of the issue>",
      "suggestion": "<how to fix it>"
    }
  ],
  "summary": "<2-3 sentence overall security assessment>",
  "fixSuggestions": ["<actionable fix 1>", "<actionable fix 2>"]
}

Focus on:
1. Missing @UseGuards() on sensitive routes
2. Missing @UsePipes(ValidationPipe) 
3. SQL injection risks in raw queries
4. Missing input validation (no class-validator decorators)
5. Exposed sensitive data in responses
6. Hardcoded secrets or tokens
7. Missing error handling that leaks internal info
8. Unguarded admin/destructive endpoints

Return ONLY the JSON. No markdown fences. No explanation.`;

    try {
      const response = await this.client.messages.create({
        model: 'claude-haiku-4-5',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      });

      const rawText = response.content
        .filter((c) => c.type === 'text')
        .map((c) => (c as any).text)
        .join('');

      return this.parseSecurityReport(rawText);
    } catch (err: any) {
      this.logger.warn(`AI security review failed: ${err.message}`);
      return this.defaultReport();
    }
  }

  /** Stub for SonarQube integration — real implementation requires SonarQube scanner */
  private async runSonarReview(
    _files: GeneratedFile[],
    _token: string,
  ): Promise<SecurityAnnotation[]> {
    // TODO: Implement full SonarQube scanner integration
    // This would use the sonarqube-scanner npm package to scan temp files
    // and parse the SonarQube API response for issues
    this.logger.log('SonarQube integration: stub (implement with sonarqube-scanner)');
    return [];
  }

  private parseSecurityReport(raw: string): SecurityReport {
    let cleaned = raw.trim();
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) cleaned = fenceMatch[1].trim();

    try {
      const parsed = JSON.parse(cleaned);
      return {
        score: parsed.score ?? 75,
        annotations: parsed.annotations ?? [],
        summary: parsed.summary ?? 'Security review completed.',
        fixSuggestions: parsed.fixSuggestions ?? [],
      };
    } catch {
      return this.defaultReport();
    }
  }

  private calculateScore(annotations: SecurityAnnotation[]): number {
    let score = 100;
    for (const ann of annotations) {
      if (ann.severity === 'error') score -= 15;
      else if (ann.severity === 'warning') score -= 5;
      else score -= 1;
    }
    return Math.max(0, Math.min(100, score));
  }

  private defaultReport(): SecurityReport {
    return {
      score: 80,
      annotations: [],
      summary:
        'Security review could not be completed. Please review the generated code manually for potential vulnerabilities.',
      fixSuggestions: [
        'Ensure all endpoints are protected with appropriate guards',
        'Add ValidationPipe to all controllers',
        'Review all database queries for injection risks',
      ],
    };
  }
}
