import { Command } from 'commander';
import chalk from 'chalk';
import { readFileSync } from 'node:fs';
import { paperClient } from '../lib/client.js';
import {
  createSpinner,
  printSuccess,
  printError,
  printTable,
  confirm,
  truncate,
} from '../lib/utils.js';
import {
  Partner,
  CreatePartnerInput,
  BankAccount,
  AddBankAccountInput,
  PaginatedData,
  ApiSuccessResponse,
  ListQueryParams,
} from '../types/index.js';

export function createPartnerCommand(): Command {
  const partner = new Command('partner')
    .alias('p')
    .description('Manage partners (customers/suppliers)');

  partner
    .command('ls')
    .alias('list')
    .description('List all partners')
    .option('-p, --page <number>', 'Page number', '1')
    .option('-l, --limit <number>', 'Items per page', '20')
    .option('-s, --search <query>', 'Search by name or email')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching partners...');
      spinner.start();

      try {
        const params: ListQueryParams = {
          page: parseInt(options.page),
          per_page: parseInt(options.limit),
        };
        if (options.search) params.search = options.search;

        const response = await paperClient.get<ApiSuccessResponse<PaginatedData<Partner>>>(
          '/api/v2/partners',
          params
        );
        spinner.stop();

        if (options.json) {
          console.log(JSON.stringify(response.data, null, 2));
          return;
        }

        const partners = response.data?.data || [];
        const meta = response.data?.meta;

        if (partners.length === 0) {
          console.log(chalk.yellow('\n  No partners found.\n'));
          return;
        }

        console.log(chalk.bold('\n👥 Partners\n'));

        printTable(
          ['ID', 'Name', 'Email', 'Phone', 'City'],
          partners.map((p) => [
            String(p.id),
            truncate(p.name, 25),
            truncate(p.email || '-', 25),
            p.phone || '-',
            truncate(p.city || '-', 15),
          ])
        );

        if (meta) {
          console.log(
            chalk.gray(`  Page ${meta.current_page} of ${meta.last_page} (${meta.total} total)\n`)
          );
        }
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch partners');
      }
    });

  partner
    .command('get <id>')
    .alias('show')
    .description('Get partner details')
    .option('--json', 'Output as JSON')
    .action(async (id: string, options) => {
      const spinner = createSpinner('Fetching partner...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<Partner>>(
          `/api/v2/partners/${id}`
        );
        spinner.stop();

        const p = response.data;

        if (options.json) {
          console.log(JSON.stringify(p, null, 2));
          return;
        }

        console.log(chalk.bold('\n👤 Partner Details\n'));
        console.log(`  ${chalk.gray('ID:')}          ${p.id}`);
        console.log(`  ${chalk.gray('Name:')}        ${p.name}`);
        console.log(`  ${chalk.gray('Email:')}       ${p.email || '-'}`);
        console.log(`  ${chalk.gray('Phone:')}       ${p.phone || '-'}`);
        console.log(`  ${chalk.gray('Address:')}     ${p.address || '-'}`);
        console.log(`  ${chalk.gray('City:')}        ${p.city || '-'}`);
        console.log(`  ${chalk.gray('Province:')}    ${p.province || '-'}`);
        console.log(`  ${chalk.gray('Postal Code:')} ${p.postal_code || '-'}`);
        console.log(`  ${chalk.gray('Country:')}     ${p.country || '-'}`);
        console.log(`  ${chalk.gray('Tax Number:')}  ${p.tax_number || '-'}`);
        console.log(`  ${chalk.gray('Created:')}     ${p.created_at}`);
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch partner');
      }
    });

  partner
    .command('create')
    .description('Create a new partner')
    .option('-f, --file <path>', 'JSON file with partner data')
    .option('-n, --name <name>', 'Partner name')
    .option('-e, --email <email>', 'Partner email')
    .option('--phone <phone>', 'Partner phone')
    .option('--address <address>', 'Partner address')
    .option('--city <city>', 'Partner city')
    .option('--province <province>', 'Partner province')
    .option('--postal <code>', 'Postal code')
    .option('--country <country>', 'Country')
    .option('--tax <number>', 'Tax number (NPWP)')
    .action(async (options) => {
      let data: CreatePartnerInput;

      if (options.file) {
        try {
          const content = readFileSync(options.file, 'utf-8');
          data = JSON.parse(content);
        } catch (error) {
          printError('Failed to read or parse JSON file');
          return;
        }
      } else if (options.name) {
        data = {
          name: options.name,
          email: options.email,
          phone: options.phone,
          address: options.address,
          city: options.city,
          province: options.province,
          postal_code: options.postal,
          country: options.country,
          tax_number: options.tax,
        };
      } else {
        printError('Provide --file or at least --name');
        return;
      }

      const spinner = createSpinner('Creating partner...');
      spinner.start();

      try {
        const response = await paperClient.post<ApiSuccessResponse<Partner>>(
          '/api/v2/partners',
          data as unknown as Record<string, unknown>
        );
        spinner.stop();

        const p = response.data;
        printSuccess(`Partner created: ${p.name} (ID: ${p.id})`);
      } catch (error) {
        spinner.stop();
        printError('Failed to create partner');
      }
    });

  partner
    .command('update <id>')
    .description('Update a partner')
    .option('-f, --file <path>', 'JSON file with partner data')
    .option('-n, --name <name>', 'Partner name')
    .option('-e, --email <email>', 'Partner email')
    .option('--phone <phone>', 'Partner phone')
    .option('--address <address>', 'Partner address')
    .option('--city <city>', 'Partner city')
    .action(async (id: string, options) => {
      let data: Partial<CreatePartnerInput>;

      if (options.file) {
        try {
          const content = readFileSync(options.file, 'utf-8');
          data = JSON.parse(content);
        } catch (error) {
          printError('Failed to read or parse JSON file');
          return;
        }
      } else {
        data = {};
        if (options.name) data.name = options.name;
        if (options.email) data.email = options.email;
        if (options.phone) data.phone = options.phone;
        if (options.address) data.address = options.address;
        if (options.city) data.city = options.city;

        if (Object.keys(data).length === 0) {
          printError('Provide --file or at least one field to update');
          return;
        }
      }

      const spinner = createSpinner('Updating partner...');
      spinner.start();

      try {
        await paperClient.put(`/api/v2/partners/${id}`, data);
        spinner.stop();
        printSuccess(`Partner ${id} updated`);
      } catch (error) {
        spinner.stop();
        printError('Failed to update partner');
      }
    });

  // ==================== BANK ACCOUNTS ====================

  const bank = partner
    .command('bank')
    .description('Manage partner bank accounts');

  bank
    .command('get <bankId>')
    .description('Get bank account details')
    .option('--json', 'Output as JSON')
    .action(async (bankId: string, options) => {
      const spinner = createSpinner('Fetching bank account...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<BankAccount>>(
          `/api/v1/bank-account/${bankId}`
        );
        spinner.stop();

        const bank = response.data;

        if (options.json) {
          console.log(JSON.stringify(bank, null, 2));
          return;
        }

        console.log(chalk.bold('\n🏦 Bank Account Details\n'));
        console.log(`  ${chalk.gray('ID:')}            ${bank.id}`);
        console.log(`  ${chalk.gray('Bank Name:')}     ${bank.bank_name}`);
        console.log(`  ${chalk.gray('Account No:')}    ${bank.account_number}`);
        console.log(`  ${chalk.gray('Holder Name:')}   ${bank.account_holder_name}`);
        if (bank.partner_id) {
          console.log(`  ${chalk.gray('Partner ID:')}    ${bank.partner_id}`);
        }
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch bank account');
      }
    });

  bank
    .command('add')
    .description('Add bank account to partner')
    .requiredOption('--partner <id>', 'Partner ID')
    .requiredOption('--bank <name>', 'Bank name')
    .requiredOption('--account <number>', 'Account number')
    .requiredOption('--holder <name>', 'Account holder name')
    .action(async (options) => {
      const data: AddBankAccountInput = {
        partner_id: parseInt(options.partner),
        bank_name: options.bank,
        account_number: options.account,
        account_holder_name: options.holder,
      };

      const spinner = createSpinner('Adding bank account...');
      spinner.start();

      try {
        const response = await paperClient.post<ApiSuccessResponse<BankAccount>>(
          '/api/v1/bank-account/partner',
          data as unknown as Record<string, unknown>
        );
        spinner.stop();

        const bank = response.data;
        printSuccess(`Bank account added (ID: ${bank.id})`);
      } catch (error) {
        spinner.stop();
        printError('Failed to add bank account');
      }
    });

  return partner;
}
