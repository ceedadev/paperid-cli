import { Command } from 'commander';
import chalk from 'chalk';
import { paperClient } from '../lib/client.js';
import { createSpinner, printError, printTable } from '../lib/utils.js';
import { TaxCode, UnitOfMeasurement, ApiSuccessResponse } from '../types/index.js';

export function createUtilCommand(): Command {
  const util = new Command('util')
    .alias('u')
    .description('Utility commands (tax codes, UOM, etc.)');

  util
    .command('taxes')
    .alias('tax')
    .description('List available tax codes')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching tax codes...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<TaxCode[]>>(
          '/api/v1/tax-list'
        );
        spinner.stop();

        const taxes = response.data || [];

        if (options.json) {
          console.log(JSON.stringify(taxes, null, 2));
          return;
        }

        console.log(chalk.bold('\n🏛️  Tax Codes\n'));

        printTable(
          ['Code', 'Name', 'Rate'],
          taxes.map((t) => [
            t.code,
            t.name,
            `${t.rate}%`,
          ])
        );
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch tax codes');
      }
    });

  util
    .command('uom')
    .description('List units of measurement')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching units of measurement...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<UnitOfMeasurement[]>>(
          '/api/v1/uom-list'
        );
        spinner.stop();

        const uoms = response.data || [];

        if (options.json) {
          console.log(JSON.stringify(uoms, null, 2));
          return;
        }

        console.log(chalk.bold('\n📏 Units of Measurement\n'));

        // Display in columns
        const columns = 3;
        const rows: string[][] = [];
        let currentRow: string[] = [];

        for (let i = 0; i < uoms.length; i++) {
          const uom = uoms[i];
          currentRow.push(`${chalk.cyan(uom.code.padEnd(8))} ${uom.name}`);
          
          if (currentRow.length === columns || i === uoms.length - 1) {
            rows.push([...currentRow]);
            currentRow = [];
          }
        }

        for (const row of rows) {
          console.log('  ' + row.map(cell => cell.padEnd(25)).join(''));
        }
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch units of measurement');
      }
    });

  util
    .command('sample-invoice')
    .description('Generate a sample invoice JSON file')
    .option('-o, --output <path>', 'Output file path', 'sample-invoice.json')
    .action(async (options) => {
      const sample = {
        partner_id: 123,
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0],
        currency: 'IDR',
        notes: 'Thank you for your business!',
        items: [
          {
            name: 'Product A',
            description: 'High quality product',
            quantity: 2,
            unit_price: 150000,
            unit: 'PCS',
            tax_code: 'PPN',
          },
          {
            name: 'Service B',
            description: 'Professional service',
            quantity: 1,
            unit_price: 500000,
            unit: 'UNIT',
            discount: 10,
            discount_type: 'percentage',
          },
        ],
      };

      const { writeFileSync } = await import('node:fs');
      writeFileSync(options.output, JSON.stringify(sample, null, 2));

      console.log(chalk.green(`\n✓ Sample invoice saved to: ${options.output}`));
      console.log(chalk.gray('\n  Edit the file and use:'));
      console.log(chalk.gray(`  paper invoice create -f ${options.output}\n`));
    });

  util
    .command('sample-partner')
    .description('Generate a sample partner JSON file')
    .option('-o, --output <path>', 'Output file path', 'sample-partner.json')
    .action(async (options) => {
      const sample = {
        name: 'PT Contoh Perusahaan',
        email: 'contact@contoh.co.id',
        phone: '+6281234567890',
        address: 'Jl. Sudirman No. 123',
        city: 'Jakarta Selatan',
        province: 'DKI Jakarta',
        postal_code: '12190',
        country: 'Indonesia',
        tax_number: '01.234.567.8-901.000',
      };

      const { writeFileSync } = await import('node:fs');
      writeFileSync(options.output, JSON.stringify(sample, null, 2));

      console.log(chalk.green(`\n✓ Sample partner saved to: ${options.output}`));
      console.log(chalk.gray('\n  Edit the file and use:'));
      console.log(chalk.gray(`  paper partner create -f ${options.output}\n`));
    });

  return util;
}
