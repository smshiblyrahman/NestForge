import ora from 'ora';
import chalk from 'chalk';

export type SpinnerStatus = 'info' | 'success' | 'warning' | 'error';

export class NestForgeSpinner {
  private spinner = ora({ color: 'magenta' });

  start(text: string): void {
    this.spinner.start(text);
  }

  update(text: string): void {
    this.spinner.text = text;
  }

  succeed(text: string): void {
    this.spinner.succeed(chalk.green(text));
  }

  fail(text: string): void {
    this.spinner.fail(chalk.red(text));
  }

  warn(text: string): void {
    this.spinner.warn(chalk.yellow(text));
  }

  info(text: string): void {
    this.spinner.info(chalk.cyan(text));
  }

  stop(): void {
    this.spinner.stop();
  }
}

/** Print a coloured section header */
export function sectionHeader(title: string): void {
  console.log('\n' + chalk.bold.hex('#7c3aed')(`  ── ${title} ──`));
}

/** Print a file path as emitted */
export function emittedFile(path: string, validated: boolean): void {
  const icon = validated ? chalk.green('  ✓') : chalk.gray('  ·');
  const pathStr = chalk.cyan(path);
  console.log(`${icon}  ${pathStr}`);
}

/** Print the final success box */
export function successBox(moduleName: string, fileCount: number, outputDir: string, durationMs: number): void {
  const width = 52;
  const pad = (s: string) => ' ' + s.padEnd(width - 2);
  const line = '─'.repeat(width);

  console.log('\n' + chalk.bold.hex('#7c3aed')('╔' + line + '╗'));
  console.log(chalk.bold.hex('#7c3aed')('║') + chalk.bold.white(pad(`  🔨 NestForge — Generation Complete`)) + chalk.bold.hex('#7c3aed')('║'));
  console.log(chalk.bold.hex('#7c3aed')('╠' + line + '╣'));
  console.log(chalk.bold.hex('#7c3aed')('║') + chalk.white(pad(`  Module:   ${moduleName}Module`)) + chalk.bold.hex('#7c3aed')('║'));
  console.log(chalk.bold.hex('#7c3aed')('║') + chalk.white(pad(`  Files:    ${fileCount}`)) + chalk.bold.hex('#7c3aed')('║'));
  console.log(chalk.bold.hex('#7c3aed')('║') + chalk.white(pad(`  Output:   ${outputDir}`)) + chalk.bold.hex('#7c3aed')('║'));
  console.log(chalk.bold.hex('#7c3aed')('║') + chalk.white(pad(`  Duration: ${(durationMs / 1000).toFixed(1)}s`)) + chalk.bold.hex('#7c3aed')('║'));
  console.log(chalk.bold.hex('#7c3aed')('╚' + line + '╝\n'));
}
