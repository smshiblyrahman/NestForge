import { Injectable, Logger } from '@nestjs/common';
import { NESTJS_CONVENTIONS } from './templates/nestjs-conventions';
import { OUTPUT_SCHEMA_STRING, REQUIRED_FILES } from './templates/output-schema';
import { FEW_SHOT_AUTH } from './templates/few-shot-auth';
import { FEW_SHOT_CRUD } from './templates/few-shot-crud';

export interface ParsedSpec {
  /** Original plain-English spec */
  raw: string;
  /** Inferred module name in PascalCase, e.g. "Auth", "Product" */
  moduleName: string;
  /** kebab-case resource name, e.g. "auth", "product" */
  resourceName: string;
  /** Features detected: auth, crud, events, etc. */
  features: string[];
  /** Whether to include guards */
  requiresGuards: boolean;
  /** Whether this is auth-related */
  isAuthModule: boolean;
}

export interface PromptContext {
  /** The full prompt string to send to the AI */
  prompt: string;
  /** Previous error context for retry injection */
  errorContext?: string;
  /** Attempt number (1-indexed) */
  attempt: number;
}

@Injectable()
export class PromptBuilderService {
  private readonly logger = new Logger(PromptBuilderService.name);

  /**
   * Parse the plain-English spec into structured metadata.
   * This is used to build the prompt and name the output files.
   */
  parseSpec(spec: string): ParsedSpec {
    const lower = spec.toLowerCase();

    // Detect module name — look for nouns after "create a/an" or before "module"
    const moduleName = this.extractModuleName(spec);
    const resourceName = this.toKebabCase(moduleName);

    // Feature detection via keyword scan
    const features: string[] = [];
    if (lower.includes('crud') || lower.includes('create') || lower.includes('list')) features.push('crud');
    if (lower.includes('jwt') || lower.includes('auth') || lower.includes('login')) features.push('auth');
    if (lower.includes('refresh token')) features.push('refresh-tokens');
    if (lower.includes('role') || lower.includes('rbac')) features.push('rbac');
    if (lower.includes('event') || lower.includes('webhook') || lower.includes('emit')) features.push('events');
    if (lower.includes('pagina') || lower.includes('page') || lower.includes('limit')) features.push('pagination');
    if (lower.includes('stripe') || lower.includes('payment')) features.push('stripe');
    if (lower.includes('upload') || lower.includes('file') || lower.includes('s3')) features.push('file-upload');
    if (lower.includes('email') || lower.includes('notification') || lower.includes('smtp')) features.push('notifications');
    if (lower.includes('cache') || lower.includes('redis')) features.push('caching');

    if (features.length === 0) features.push('crud'); // default

    const requiresGuards = features.includes('auth') || features.includes('rbac') || lower.includes('guard');
    const isAuthModule = features.includes('auth') && lower.includes('auth');

    this.logger.log(`Parsed spec → module: ${moduleName}, features: ${features.join(', ')}`);

    return { raw: spec, moduleName, resourceName, features, requiresGuards, isAuthModule };
  }

  /**
   * Build the full structured prompt for Claude.
   * On retries, injects the previous error context for self-correction.
   */
  buildPrompt(spec: string, errorContext?: string, attempt = 1): PromptContext {
    const parsed = this.parseSpec(spec);

    const requiredFilesList = REQUIRED_FILES
      .map((f) => `  - ${f.replace(/{name}/g, parsed.resourceName)}`)
      .join('\n');

    const retrySection = errorContext
      ? `
## ⚠️ PREVIOUS ATTEMPT FAILED — FIX THESE ERRORS (Attempt ${attempt}/3)

The previous generation attempt had TypeScript compilation errors. You MUST fix all of them:

\`\`\`
${errorContext}
\`\`\`

Carefully review and fix every error listed above. Do NOT repeat the same mistakes.
`
      : '';

    const prompt = `You are an expert NestJS TypeScript developer. Generate a complete, production-quality NestJS module based on the specification below.

${retrySection}

## Specification
${spec}

## Detected Features
${parsed.features.map((f) => `- ${f}`).join('\n')}

${NESTJS_CONVENTIONS}

## Required Output Files
Your response MUST include ALL of these files:
${requiredFilesList}
${parsed.requiresGuards ? '  - guards/{name}.guard.ts\n  - guards/roles.decorator.ts' : ''}

## Few-Shot Examples
Study these two complete module examples. Match this quality and style:

### Example 1: Auth Module
Spec: "${FEW_SHOT_AUTH.spec}"
${JSON.stringify(FEW_SHOT_AUTH.output, null, 2)}

### Example 2: Product CRUD Module
Spec: "${FEW_SHOT_CRUD.spec}"
${JSON.stringify(FEW_SHOT_CRUD.output, null, 2)}

## Output Format (STRICT JSON — no markdown, no explanation)
Respond with ONLY a valid JSON object matching this schema exactly:

${OUTPUT_SCHEMA_STRING}

Rules:
1. Every file must have complete, compilable TypeScript — NO placeholders, NO "// implement this"
2. All imports must reference only files you are generating in this response or standard packages
3. All class-validator decorators must be imported from 'class-validator'
4. All Swagger decorators must be imported from '@nestjs/swagger'
5. The barrel index.ts must export all public items from the module
6. Jest specs must have at least 3 test cases (happy path + 2 error cases)
7. Return ONLY the JSON object. No \`\`\`json fences. No explanation text.`;

    return { prompt, errorContext, attempt };
  }

  /** Extract PascalCase module name from plain English */
  private extractModuleName(spec: string): string {
    // Try to match "create a/an <noun> module" pattern
    const patterns = [
      /create\s+(?:a|an)\s+(\w+(?:\s+\w+)?)\s+module/i,
      /(\w+)\s+module/i,
      /create\s+(?:a|an)\s+(\w+(?:\s+\w+)?)\s+(?:system|service|api)/i,
      /generate\s+(?:a|an)?\s*(\w+)/i,
    ];

    for (const pattern of patterns) {
      const match = spec.match(pattern);
      if (match) {
        const name = match[1].trim().split(/\s+/)[0]; // take first word
        return this.toPascalCase(name);
      }
    }

    // Fallback: use first meaningful noun in the spec
    const words = spec.split(/\s+/).filter((w) => w.length > 3);
    return words.length > 0 ? this.toPascalCase(words[0]) : 'Module';
  }

  private toPascalCase(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  private toKebabCase(str: string): string {
    return str
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
      .replace(/^-/, '');
  }
}
