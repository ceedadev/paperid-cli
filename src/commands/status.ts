import { Command } from 'commander';
import chalk from 'chalk';
import { paperClient } from '../lib/client.js';
import { getConfig, isConfigured } from '../lib/config.js';
import { createSpinner, statusBadge, printError } from '../lib/utils.js';
import { ServiceStatus } from '../types/index.js';

export function createStatusCommand(): Command {
  return new Command('status')
    .description('Check API connection and service status')
    .action(async () => {
      if (!isConfigured()) {
        console.log(chalk.yellow('\n⚠ Not configured. Run: paper config init\n'));
        return;
      }

      const config = getConfig();
      console.log(chalk.bold('\n📡 Checking Paper.id API Status\n'));
      console.log(chalk.gray(`  Environment: ${config.environment}`));
      console.log(chalk.gray(`  Base URL:    ${config.baseUrl}\n`));

      const spinner = createSpinner('Connecting to API...');
      spinner.start();

      try {
        const response = await paperClient.get<{ success: boolean; data: ServiceStatus }>(
          '/api/v1/service-status'
        );

        spinner.stop();

        if (response.success && response.data) {
          const status = response.data;
          console.log(chalk.green('  ✓ Connected successfully\n'));
          console.log(`  Service Status: ${statusBadge(status.status)}`);
          if (status.message) {
            console.log(chalk.gray(`  Message: ${status.message}`));
          }
          console.log(chalk.gray(`  Timestamp: ${status.timestamp}`));
        } else {
          console.log(chalk.green('  ✓ API is reachable\n'));
        }
      } catch (error) {
        spinner.stop();
        printError('Failed to connect to Paper.id API');
        console.log(chalk.gray('  Please check your API key and network connection.\n'));
      }
      
      console.log();
    });
}
