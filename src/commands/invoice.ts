import { Command } from 'commander';
import chalk from 'chalk';
import { readFileSync } from 'node:fs';
import { paperClient } from '../lib/client.js';
import {
  createSpinner,
  printSuccess,
  printError,
  printTable,
  formatCurrency,
  formatDate,
  statusBadge,
  confirm,
  truncate,
} from '../lib/utils.js';
import {
  SalesInvoice,
  PurchaseInvoice,
  CreateSalesInvoiceInput,
  CreatePurchaseInvoiceInput,
  PaginatedData,
  ApiSuccessResponse,
  InvoiceListParams,
} from '../types/index.js';

export function createInvoiceCommand(): Command {
  const invoice = new Command('invoice')
    .alias('inv')
    .description('Manage invoices (sales & purchase)');

  // ==================== SALES INVOICES ====================

  invoice
    .command('ls')
    .alias('list')
    .description('List sales invoices')
    .option('-p, --page <number>', 'Page number', '1')
    .option('-l, --limit <number>', 'Items per page', '20')
    .option('-s, --status <status>', 'Filter by status (draft|sent|paid|overdue|cancelled)')
    .option('--partner <id>', 'Filter by partner ID')
    .option('--from <date>', 'Filter from date (YYYY-MM-DD)')
    .option('--to <date>', 'Filter to date (YYYY-MM-DD)')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching invoices...');
      spinner.start();

      try {
        const params: InvoiceListParams = {
          page: parseInt(options.page),
          per_page: parseInt(options.limit),
        };
        if (options.status) params.status = options.status;
        if (options.partner) params.partner_id = parseInt(options.partner);
        if (options.from) params.date_from = options.from;
        if (options.to) params.date_to = options.to;

        const response = await paperClient.get<ApiSuccessResponse<PaginatedData<SalesInvoice>>>(
          '/api/v1/sales-invoices',
          params
        );
        spinner.stop();

        if (options.json) {
          console.log(JSON.stringify(response.data, null, 2));
          return;
        }

        const invoices = response.data?.data || [];
        const meta = response.data?.meta;

        if (invoices.length === 0) {
          console.log(chalk.yellow('\n  No invoices found.\n'));
          return;
        }

        console.log(chalk.bold('\n📄 Sales Invoices\n'));

        printTable(
          ['ID', 'Number', 'Partner', 'Status', 'Due Date', 'Total'],
          invoices.map((inv) => [
            String(inv.id),
            inv.invoice_number,
            truncate(inv.partner?.name || '-', 20),
            statusBadge(inv.status).replace(/\[|\]/g, ''),
            formatDate(inv.due_date),
            formatCurrency(inv.total),
          ])
        );

        if (meta) {
          console.log(
            chalk.gray(`  Page ${meta.current_page} of ${meta.last_page} (${meta.total} total)\n`)
          );
        }
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch invoices');
      }
    });

  invoice
    .command('get <id>')
    .alias('show')
    .description('Get sales invoice details')
    .option('--json', 'Output as JSON')
    .action(async (id: string, options) => {
      const spinner = createSpinner('Fetching invoice...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<SalesInvoice>>(
          `/api/v1/sales-invoices/${id}`
        );
        spinner.stop();

        const inv = response.data;

        if (options.json) {
          console.log(JSON.stringify(inv, null, 2));
          return;
        }

        console.log(chalk.bold('\n📄 Sales Invoice Details\n'));
        console.log(`  ${chalk.gray('ID:')}           ${inv.id}`);
        console.log(`  ${chalk.gray('Number:')}       ${inv.invoice_number}`);
        console.log(`  ${chalk.gray('Status:')}       ${statusBadge(inv.status)}`);
        console.log(`  ${chalk.gray('Partner:')}      ${inv.partner?.name || '-'}`);
        console.log(`  ${chalk.gray('Issue Date:')}   ${formatDate(inv.issue_date)}`);
        console.log(`  ${chalk.gray('Due Date:')}     ${formatDate(inv.due_date)}`);
        console.log(`  ${chalk.gray('Subtotal:')}     ${formatCurrency(inv.subtotal)}`);
        console.log(`  ${chalk.gray('Tax:')}          ${formatCurrency(inv.tax_amount)}`);
        console.log(`  ${chalk.gray('Discount:')}     ${formatCurrency(inv.discount_amount)}`);
        console.log(`  ${chalk.gray('Total:')}        ${chalk.bold(formatCurrency(inv.total))}`);

        if (inv.notes) {
          console.log(`  ${chalk.gray('Notes:')}        ${inv.notes}`);
        }

        if (inv.items && inv.items.length > 0) {
          console.log(chalk.bold('\n  Items:\n'));
          printTable(
            ['Name', 'Qty', 'Unit Price', 'Total'],
            inv.items.map((item) => [
              truncate(item.name, 30),
              String(item.quantity),
              formatCurrency(item.unit_price),
              formatCurrency(item.quantity * item.unit_price),
            ])
          );
        }

        if (inv.payment_url) {
          console.log(`  ${chalk.gray('Payment URL:')} ${chalk.blue(inv.payment_url)}`);
        }
        if (inv.pdf_url) {
          console.log(`  ${chalk.gray('PDF URL:')}     ${chalk.blue(inv.pdf_url)}`);
        }
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch invoice');
      }
    });

  invoice
    .command('create')
    .description('Create a new sales invoice')
    .requiredOption('-f, --file <path>', 'JSON file with invoice data')
    .option('--send', 'Send invoice after creation')
    .action(async (options) => {
      try {
        const content = readFileSync(options.file, 'utf-8');
        const data: CreateSalesInvoiceInput = JSON.parse(content);

        const spinner = createSpinner('Creating invoice...');
        spinner.start();

        const response = await paperClient.post<ApiSuccessResponse<SalesInvoice>>(
          '/api/v1/store-invoice',
          data as unknown as Record<string, unknown>
        );
        spinner.stop();

        const inv = response.data;
        printSuccess(`Invoice created: ${inv.invoice_number} (ID: ${inv.id})`);

        if (options.send) {
          const sendSpinner = createSpinner('Sending invoice...');
          sendSpinner.start();
          await paperClient.post(`/api/v1/sales-invoices/${inv.id}/send`);
          sendSpinner.stop();
          printSuccess('Invoice sent!');
        }
      } catch (error) {
        printError('Failed to create invoice');
        if (error instanceof SyntaxError) {
          console.log(chalk.gray('  Invalid JSON file format.\n'));
        }
      }
    });

  invoice
    .command('update <id>')
    .description('Update a sales invoice')
    .requiredOption('-f, --file <path>', 'JSON file with invoice data')
    .action(async (id: string, options) => {
      try {
        const content = readFileSync(options.file, 'utf-8');
        const data = JSON.parse(content);

        const spinner = createSpinner('Updating invoice...');
        spinner.start();

        await paperClient.post(`/api/v1/sales-invoices/${id}/update`, data);
        spinner.stop();

        printSuccess(`Invoice ${id} updated`);
      } catch (error) {
        printError('Failed to update invoice');
      }
    });

  invoice
    .command('send <id>')
    .description('Send a sales invoice')
    .action(async (id: string) => {
      const spinner = createSpinner('Sending invoice...');
      spinner.start();

      try {
        await paperClient.post(`/api/v1/sales-invoices/${id}/send`);
        spinner.stop();
        printSuccess(`Invoice ${id} sent`);
      } catch (error) {
        spinner.stop();
        printError('Failed to send invoice');
      }
    });

  invoice
    .command('stamp <id>')
    .description('Stamp invoice with e-Meterai')
    .action(async (id: string) => {
      const confirmed = await confirm('Stamping will use 1 e-Meterai. Continue?');
      if (!confirmed) {
        console.log(chalk.gray('Operation cancelled.\n'));
        return;
      }

      const spinner = createSpinner('Stamping invoice...');
      spinner.start();

      try {
        await paperClient.post(`/api/v1/sales-invoices/${id}/stamp`);
        spinner.stop();
        printSuccess(`Invoice ${id} stamped with e-Meterai`);
      } catch (error) {
        spinner.stop();
        printError('Failed to stamp invoice');
      }
    });

  invoice
    .command('delete <id>')
    .alias('rm')
    .description('Delete a sales invoice')
    .option('-y, --yes', 'Skip confirmation')
    .action(async (id: string, options) => {
      if (!options.yes) {
        const confirmed = await confirm(`Delete invoice ${id}?`);
        if (!confirmed) {
          console.log(chalk.gray('Operation cancelled.\n'));
          return;
        }
      }

      const spinner = createSpinner('Deleting invoice...');
      spinner.start();

      try {
        await paperClient.delete(`/api/v1/sales-invoices/${id}`);
        spinner.stop();
        printSuccess(`Invoice ${id} deleted`);
      } catch (error) {
        spinner.stop();
        printError('Failed to delete invoice');
      }
    });

  // ==================== PURCHASE INVOICES ====================

  const purchase = invoice
    .command('purchase')
    .alias('pur')
    .description('Manage purchase invoices');

  purchase
    .command('ls')
    .alias('list')
    .description('List purchase invoices')
    .option('-p, --page <number>', 'Page number', '1')
    .option('-l, --limit <number>', 'Items per page', '20')
    .option('-s, --status <status>', 'Filter by status')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching purchase invoices...');
      spinner.start();

      try {
        const params: InvoiceListParams = {
          page: parseInt(options.page),
          per_page: parseInt(options.limit),
        };
        if (options.status) params.status = options.status;

        const response = await paperClient.get<ApiSuccessResponse<PaginatedData<PurchaseInvoice>>>(
          '/api/v1/purchase-invoices',
          params
        );
        spinner.stop();

        if (options.json) {
          console.log(JSON.stringify(response.data, null, 2));
          return;
        }

        const invoices = response.data?.data || [];
        const meta = response.data?.meta;

        if (invoices.length === 0) {
          console.log(chalk.yellow('\n  No purchase invoices found.\n'));
          return;
        }

        console.log(chalk.bold('\n📥 Purchase Invoices\n'));

        printTable(
          ['ID', 'Number', 'Partner', 'Status', 'Due Date', 'Total'],
          invoices.map((inv) => [
            String(inv.id),
            inv.invoice_number,
            truncate(inv.partner?.name || '-', 20),
            statusBadge(inv.status).replace(/\[|\]/g, ''),
            formatDate(inv.due_date),
            formatCurrency(inv.total),
          ])
        );

        if (meta) {
          console.log(
            chalk.gray(`  Page ${meta.current_page} of ${meta.last_page} (${meta.total} total)\n`)
          );
        }
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch purchase invoices');
      }
    });

  purchase
    .command('get <id>')
    .alias('show')
    .description('Get purchase invoice details')
    .option('--json', 'Output as JSON')
    .action(async (id: string, options) => {
      const spinner = createSpinner('Fetching purchase invoice...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<PurchaseInvoice>>(
          `/api/v1/purchase-invoices/${id}`
        );
        spinner.stop();

        const inv = response.data;

        if (options.json) {
          console.log(JSON.stringify(inv, null, 2));
          return;
        }

        console.log(chalk.bold('\n📥 Purchase Invoice Details\n'));
        console.log(`  ${chalk.gray('ID:')}           ${inv.id}`);
        console.log(`  ${chalk.gray('Number:')}       ${inv.invoice_number}`);
        console.log(`  ${chalk.gray('Status:')}       ${statusBadge(inv.status)}`);
        console.log(`  ${chalk.gray('Partner:')}      ${inv.partner?.name || '-'}`);
        console.log(`  ${chalk.gray('Issue Date:')}   ${formatDate(inv.issue_date)}`);
        console.log(`  ${chalk.gray('Due Date:')}     ${formatDate(inv.due_date)}`);
        console.log(`  ${chalk.gray('Total:')}        ${chalk.bold(formatCurrency(inv.total))}`);
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch purchase invoice');
      }
    });

  purchase
    .command('create')
    .description('Create a new purchase invoice')
    .requiredOption('-f, --file <path>', 'JSON file with invoice data')
    .action(async (options) => {
      try {
        const content = readFileSync(options.file, 'utf-8');
        const data: CreatePurchaseInvoiceInput = JSON.parse(content);

        const spinner = createSpinner('Creating purchase invoice...');
        spinner.start();

        const response = await paperClient.post<ApiSuccessResponse<PurchaseInvoice>>(
          '/api/v1/purchase-invoices',
          data as unknown as Record<string, unknown>
        );
        spinner.stop();

        const inv = response.data;
        printSuccess(`Purchase invoice created: ${inv.invoice_number} (ID: ${inv.id})`);
      } catch (error) {
        printError('Failed to create purchase invoice');
      }
    });

  purchase
    .command('update <id>')
    .description('Update a purchase invoice')
    .requiredOption('-f, --file <path>', 'JSON file with invoice data')
    .action(async (id: string, options) => {
      try {
        const content = readFileSync(options.file, 'utf-8');
        const data = JSON.parse(content);

        const spinner = createSpinner('Updating purchase invoice...');
        spinner.start();

        await paperClient.put(`/api/v1/purchase-invoices/${id}`, data);
        spinner.stop();

        printSuccess(`Purchase invoice ${id} updated`);
      } catch (error) {
        printError('Failed to update purchase invoice');
      }
    });

  purchase
    .command('delete <id>')
    .alias('rm')
    .description('Delete a purchase invoice')
    .option('-y, --yes', 'Skip confirmation')
    .action(async (id: string, options) => {
      if (!options.yes) {
        const confirmed = await confirm(`Delete purchase invoice ${id}?`);
        if (!confirmed) {
          console.log(chalk.gray('Operation cancelled.\n'));
          return;
        }
      }

      const spinner = createSpinner('Deleting purchase invoice...');
      spinner.start();

      try {
        await paperClient.delete(`/api/v1/purchase-invoices/${id}`);
        spinner.stop();
        printSuccess(`Purchase invoice ${id} deleted`);
      } catch (error) {
        spinner.stop();
        printError('Failed to delete purchase invoice');
      }
    });

  // ==================== E-STAMP BALANCE ====================

  invoice
    .command('stamp-balance')
    .description('Check e-Meterai balance')
    .action(async () => {
      const spinner = createSpinner('Fetching e-Meterai balance...');
      spinner.start();

      try {
        const response = await paperClient.post<ApiSuccessResponse<{ available: number; used: number }>>(
          '/api/v1/e-meterai/balance'
        );
        spinner.stop();

        const balance = response.data;
        console.log(chalk.bold('\n🏛️  e-Meterai Balance\n'));
        console.log(`  ${chalk.gray('Available:')} ${chalk.green(balance.available)}`);
        console.log(`  ${chalk.gray('Used:')}      ${balance.used}`);
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch e-Meterai balance');
      }
    });

  return invoice;
}
