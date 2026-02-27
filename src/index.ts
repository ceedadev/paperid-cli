#!/usr/bin/env node

import { Command } from 'commander';
import { printLogo, MINI_LOGO } from './lib/ascii.js';
import { createConfigCommand } from './commands/config.js';
import { createStatusCommand } from './commands/status.js';
import { createInvoiceCommand } from './commands/invoice.js';
import { createPartnerCommand } from './commands/partner.js';
import { createPaymentCommand } from './commands/payment.js';
import { createUtilCommand } from './commands/util.js';

const program = new Command();

program
  .name('paper')
  .description('CLI for Paper.id Indonesian invoicing platform')
  .version('0.1.0', '-v, --version', 'Output the current version')
  .hook('preAction', (thisCommand) => {
    // Show mini logo for all commands except when showing help
    const args = process.argv.slice(2);
    if (!args.includes('-h') && !args.includes('--help') && args.length > 0) {
      // Skip logo for cleaner output in actual commands
    }
  });

// Show full logo when no command is given
if (process.argv.length <= 2) {
  printLogo();
}

// Register commands
program.addCommand(createConfigCommand());
program.addCommand(createStatusCommand());
program.addCommand(createInvoiceCommand());
program.addCommand(createPartnerCommand());
program.addCommand(createPaymentCommand());
program.addCommand(createUtilCommand());

// Custom help
program.on('--help', () => {
  console.log('');
  console.log('Examples:');
  console.log('  $ paper config init              Initialize configuration');
  console.log('  $ paper status                   Check API status');
  console.log('  $ paper invoice ls               List sales invoices');
  console.log('  $ paper invoice create -f inv.json  Create invoice from file');
  console.log('  $ paper partner ls               List partners');
  console.log('  $ paper payment methods          List payment methods');
  console.log('');
  console.log('Documentation:');
  console.log('  https://open-api-paper-id.readme.io/reference');
  console.log('');
});

program.parse();
