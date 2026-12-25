import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
import { NestForgeSpinner, sectionHeader, emittedFile, successBox } from '../utils/spinner';
import { writeNewGeneratedFile } from '../utils/file-safety';

interface GenerateOptions {
  output: string;
  apiUrl: string;
  apiKey?: string;
  dryRun: boolean;
  noTests: boolean;
  noSecurity: boolean;
}

interface GeneratedFile {
  filename: string;
  content: string;
  validated: boolean;
}

interface GenerationResult {
  id: string;
  moduleName: string;
  files: GeneratedFile[];
  retryCount: number;
  status: string;
  durationMs: number;
  securityReport?: {
    score: number;
    summary: string;
    annotations: Array<{
      filename: string;
      line?: number;
      severity: string;
      message: string;
      suggestion?: string;
    }>;
  };
}

export async function generateCommand(spec: string, options: GenerateOptions): Promise<void> {
  const spinner = new NestForgeSpinner();

  console.log('\n' + chalk.bold.hex('#7c3aed')('  🔨 NestForge') + chalk.gray(' — AI-Powered NestJS Module Generator'));
  console.log(chalk.gray('  ─'.repeat(30)));
  console.log(chalk.gray('  Spec: ') + chalk.white(`"${spec}"`));

  if (options.dryRun) {
    console.log('\n' + chalk.yellow.bold('  ⚠  DRY RUN MODE — files will NOT be written to disk\n'));
  }

  // ─── Call backend API ──────────────────────────────
  spinner.start('Connecting to NestForge API...');

  let result: GenerationResult;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (options.apiKey) {
      headers['X-API-Key'] = options.apiKey;
    }

    const response = await axios.post<GenerationResult>(
      `${options.apiUrl}/generate`,
      {
        spec,
        outputFormat: 'zip', // CLI uses non-streaming for simplicity
        includeTests: !options.noTests,
        includeSecurityReview: !options.noSecurity,
      },
      { headers, timeout: 120_000 },
    );

    result = response.data;
  } catch (err: any) {
    spinner.fail('Generation failed');
    const message = err.response?.data?.message || err.message;
    console.error(chalk.red(`\n  Error: ${message}\n`));
    process.exit(1);
  }

  spinner.succeed(`Generated ${result.files.length} files in ${(result.durationMs / 1000).toFixed(1)}s`);

  // ─── Show retry info ──────────────────────────────
  if (result.retryCount > 0) {
    console.log(
      chalk.yellow(`\n  ⚡ Fixed TypeScript errors in ${result.retryCount} retr${result.retryCount === 1 ? 'y' : 'ies'}`),
    );
  }

  // ─── Show files ──────────────────────────────────
  sectionHeader('Generated Files');

  for (const file of result.files) {
    emittedFile(file.filename, file.validated);
  }

  // ─── Security report ─────────────────────────────
  if (result.securityReport) {
    const { score, summary, annotations } = result.securityReport;
    const scoreColor = score >= 80 ? chalk.green : score >= 60 ? chalk.yellow : chalk.red;

    sectionHeader('Security Review');
    console.log(`  Score: ${scoreColor.bold(String(score))}/100`);
    console.log(chalk.gray(`  ${summary}`));

    if (annotations.length > 0) {
      console.log('');
      for (const ann of annotations.slice(0, 5)) {
        // Show first 5 annotations
        const sevColor =
          ann.severity === 'error' ? chalk.red :
          ann.severity === 'warning' ? chalk.yellow : chalk.cyan;
        console.log(`  ${sevColor(`[${ann.severity.toUpperCase()}]`)} ${ann.filename}${ann.line ? `:${ann.line}` : ''}`);
        console.log(chalk.gray(`         ${ann.message}`));
        if (ann.suggestion) {
          console.log(chalk.gray(`         Fix: ${ann.suggestion}`));
        }
        console.log('');
      }

      if (annotations.length > 5) {
        console.log(chalk.gray(`  ... and ${annotations.length - 5} more. See output directory for full report.`));
      }
    }
  }

  // ─── Write files ─────────────────────────────────
  if (!options.dryRun) {
    sectionHeader('Writing Files');

    const outputDir = path.resolve(options.output);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(result.moduleName)) {
      throw new Error(`Invalid generated module name: ${result.moduleName}`);
    }
    const moduleDir = path.join(outputDir, result.moduleName.toLowerCase());

    fs.mkdirSync(moduleDir, { recursive: true });

    const seenFiles = new Set<string>();
    for (const file of result.files) {
      const collisionKey = file.filename.replace(/\\/g, '/').toLocaleLowerCase('en-US');
      if (seenFiles.has(collisionKey) || collisionKey === 'readme.md') {
        throw new Error(`Duplicate or reserved generated file: ${file.filename}`);
      }
      seenFiles.add(collisionKey);
      writeNewGeneratedFile(moduleDir, file.filename, file.content);
    }

    if (result.securityReport) {
      writeNewGeneratedFile(moduleDir, 'security-report.json', JSON.stringify(result.securityReport, null, 2));
    }

    successBox(result.moduleName, result.files.length, moduleDir, result.durationMs);

    console.log(chalk.gray('  Next steps:'));
    console.log(chalk.cyan(`  1. Copy src/${result.moduleName.toLowerCase()}/ into your NestJS project`));
    console.log(chalk.cyan(`  2. Import ${result.moduleName}Module in your AppModule`));
    console.log(chalk.cyan(`  3. Run npm install for any missing dependencies\n`));
  } else {
    console.log('\n' + chalk.gray('  (Dry run — no files written)\n'));
  }
}
