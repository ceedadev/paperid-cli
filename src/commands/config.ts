import { Command } from 'commander';
import chalk from 'chalk';
import * as readline from 'node:readline';
import {
  setApiKey,
  setEnvironment,
  getConfig,
  clearConfig,
  printConfig,
  isConfigured,
  ENVIRONMENTS,
} from '../lib/config.js';
import { printLogo } from '../lib/ascii.js';
import { printSuccess, printError, printWarning } from '../lib/utils.js';

async function prompt(question: string, hidden: boolean = false): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    if (hidden) {
      process.stdout.write(question);
      let input = '';
      
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.setEncoding('utf8');
      
      const onData = (char: string) => {
        if (char === '\n' || char === '\r' || char === '\u0004') {
          process.stdin.setRawMode(false);
          process.stdin.removeListener('data', onData);
          rl.close();
          console.log();
          resolve(input);
        } else if (char === '\u0003') {
          process.exit();
        } else if (char === '\u007F') {
          // Backspace
          if (input.length > 0) {
            input = input.slice(0, -1);
            process.stdout.write('\b \b');
          }
        } else {
          input += char;
          process.stdout.write('*');
        }
      };
      
      process.stdin.on('data', onData);
    } else {
      rl.question(question, (answer: string) => {
        rl.close();
        resolve(answer);
      });
    }
  });
}

export function createConfigCommand(): Command {
  const config = new Command('config')
    .description('Manage CLI configuration');

  config
    .command('init')
    .description('Initialize configuration with API key')
    .option('-k, --key <key>', 'API key')
    .option('-e, --env <environment>', 'Environment (staging|production)', 'staging')
    .action(async (options) => {
      printLogo();
      
      console.log(chalk.bold('\n🔧 Paper.id CLI Configuration\n'));
      
      if (isConfigured()) {
        printConfig();
        const overwrite = await prompt(chalk.yellow('Configuration exists. Overwrite? (y/N): '));
        if (overwrite.toLowerCase() !== 'y') {
          console.log(chalk.gray('Configuration unchanged.\n'));
          return;
        }
      }

      // Get API key
      let apiKey = options.key;
      if (!apiKey) {
        console.log(chalk.gray('Get your API key from: https://app.paper.id/settings/api\n'));
        apiKey = await prompt(chalk.cyan('Enter your API key: '), true);
      }

      if (!apiKey || apiKey.trim().length === 0) {
        printError('API key is required');
        process.exit(1);
      }

      // Get environment
      let env = options.env;
      if (!options.key) {
        console.log(chalk.gray('\nEnvironments:'));
        console.log(chalk.gray('  staging    - For development and testing'));
        console.log(chalk.gray('  production - For live transactions\n'));
        const envInput = await prompt(chalk.cyan('Environment (staging/production) [staging]: '));
        env = envInput.trim() || 'staging';
      }

      if (env !== 'staging' && env !== 'production') {
        printError('Environment must be "staging" or "production"');
        process.exit(1);
      }

      // Save configuration
      setApiKey(apiKey.trim());
      setEnvironment(env);

      printSuccess('Configuration saved successfully!');
      printConfig();
      
      console.log(chalk.gray('Next steps:'));
      console.log(chalk.gray('  paper status      - Check API connection'));
      console.log(chalk.gray('  paper invoice ls  - List invoices'));
      console.log(chalk.gray('  paper partner ls  - List partners\n'));
    });

  config
    .command('show')
    .description('Show current configuration')
    .action(() => {
      printConfig();
    });

  config
    .command('set-key <key>')
    .description('Set API key')
    .action((key: string) => {
      setApiKey(key);
      printSuccess('API key updated');
    });

  config
    .command('set-env <environment>')
    .description('Set environment (staging|production)')
    .action((env: string) => {
      if (env !== 'staging' && env !== 'production') {
        printError('Environment must be "staging" or "production"');
        process.exit(1);
      }
      setEnvironment(env as 'staging' | 'production');
      printSuccess(`Environment set to ${env}`);
      console.log(chalk.gray(`  Base URL: ${ENVIRONMENTS[env as keyof typeof ENVIRONMENTS]}\n`));
    });

  config
    .command('clear')
    .description('Clear all configuration')
    .action(async () => {
      const confirm = await prompt(chalk.yellow('Are you sure you want to clear all configuration? (y/N): '));
      if (confirm.toLowerCase() === 'y') {
        clearConfig();
        printSuccess('Configuration cleared');
      } else {
        console.log(chalk.gray('Operation cancelled.\n'));
      }
    });

  config
    .command('path')
    .description('Show configuration file path')
    .action(async () => {
      console.log(chalk.gray('\nConfiguration is stored at:\n'));
      // Import the config instance from lib/config.ts
      const { config: confInstance } = await import('../lib/config.js');
      console.log(chalk.cyan(`  ${confInstance.path}\n`));
    });

  return config;
}
