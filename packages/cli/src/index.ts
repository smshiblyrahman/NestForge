#!/usr/bin/env node

import { Command } from 'commander';
import * as dotenv from 'dotenv';
import { generateCommand } from './commands/generate.command';

dotenv.config();

const program = new Command();

program
  .name('nestforge')
  .description('🔨 NestForge — AI-powered NestJS module generator')
  .version('0.1.0');

program
  .command('generate <spec>')
  .alias('g')
  .description('Generate a complete NestJS module from a plain-English specification')
  .option(
    '-o, --output <directory>',
    'Output directory (module will be created inside)',
    './generated-modules',
  )
  .option(
    '--api-url <url>',
    'NestForge API URL',
    process.env.NESTFORGE_API_URL || 'http://localhost:3001',
  )
  .option(
    '--api-key <key>',
    'NestForge API key',
    process.env.NESTFORGE_API_KEY,
  )
  .option(
    '--dry-run',
    'Preview generated files without writing to disk',
    false,
  )
  .option(
    '--no-tests',
    'Skip generating Jest unit tests',
    false,
  )
  .option(
    '--no-security',
    'Skip AI security review pass',
    false,
  )
  .action(async (spec: string, options) => {
    await generateCommand(spec, {
      output: options.output,
      apiUrl: options.apiUrl,
      apiKey: options.apiKey,
      dryRun: options.dryRun,
      noTests: options.noTests || false,
      noSecurity: options.noSecurity || false,
    });
  });

program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
