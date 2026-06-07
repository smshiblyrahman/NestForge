/**
 * JSON schema that the AI must conform to when generating module files.
 * This schema is injected into the prompt and validated on the output.
 */

export const OUTPUT_SCHEMA = {
  type: 'object',
  description: 'The complete NestJS module output',
  properties: {
    moduleName: {
      type: 'string',
      description: 'PascalCase module name, e.g. "Auth", "Product"',
    },
    files: {
      type: 'array',
      description: 'All generated files for this module',
      items: {
        type: 'object',
        required: ['filename', 'content'],
        properties: {
          filename: {
            type: 'string',
            description:
              'Relative file path within the module directory, e.g. "auth.service.ts" or "dto/create-auth.dto.ts"',
          },
          content: {
            type: 'string',
            description: 'Full, valid TypeScript source code for this file',
          },
        },
      },
      minItems: 5,
    },
  },
  required: ['moduleName', 'files'],
} as const;

export const OUTPUT_SCHEMA_STRING = JSON.stringify(OUTPUT_SCHEMA, null, 2);

/** The list of files every module MUST contain */
export const REQUIRED_FILES = [
  '{name}.module.ts',
  '{name}.controller.ts',
  '{name}.service.ts',
  '{name}.repository.ts',
  'dto/create-{name}.dto.ts',
  'dto/update-{name}.dto.ts',
  '{name}.service.spec.ts',
  'index.ts',
] as const;

export type RequiredFile = (typeof REQUIRED_FILES)[number];
