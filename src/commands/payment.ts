import { Command } from 'commander';
import chalk from 'chalk';
import { paperClient } from '../lib/client.js';
import {
  createSpinner,
  printSuccess,
  printError,
  printTable,
  formatCurrency,
  formatDateTime,
  statusBadge,
  confirm,
} from '../lib/utils.js';
import {
  PaymentTransaction,
  PaymentMethodInfo,
  DigitalBalance,
  BalanceTransaction,
  WithdrawalRequest,
  CreatePaymentInput,
  CreateWithdrawalInput,
  PaginatedData,
  ApiSuccessResponse,
  ListQueryParams,
} from '../types/index.js';

export function createPaymentCommand(): Command {
  const payment = new Command('payment')
    .alias('pay')
    .description('Manage payments, balance, and withdrawals');

  // ==================== PAYMENT TRANSACTIONS ====================

  payment
    .command('create')
    .description('Create a payment transaction')
    .requiredOption('-i, --invoice <id>', 'Invoice ID')
    .requiredOption('-m, --method <method>', 'Payment method')
    .option('-a, --amount <amount>', 'Amount (optional, uses invoice total)')
    .action(async (options) => {
      const data: CreatePaymentInput = {
        invoice_id: parseInt(options.invoice),
        payment_method: options.method,
      };
      if (options.amount) {
        data.amount = parseFloat(options.amount);
      }

      const spinner = createSpinner('Creating payment...');
      spinner.start();

      try {
        const response = await paperClient.post<ApiSuccessResponse<PaymentTransaction>>(
          '/api/v1/payment-request',
          data as unknown as Record<string, unknown>
        );
        spinner.stop();

        const tx = response.data;
        printSuccess(`Payment created (ID: ${tx.id})`);

        console.log(chalk.bold('\n💳 Payment Details\n'));
        console.log(`  ${chalk.gray('ID:')}            ${tx.id}`);
        console.log(`  ${chalk.gray('Amount:')}        ${formatCurrency(tx.amount)}`);
        console.log(`  ${chalk.gray('Method:')}        ${tx.payment_method}`);
        console.log(`  ${chalk.gray('Status:')}        ${statusBadge(tx.status)}`);
        console.log(`  ${chalk.gray('Expires:')}       ${formatDateTime(tx.expired_at)}`);

        if (tx.payment_url) {
          console.log(`\n  ${chalk.gray('Payment URL:')}`);
          console.log(`  ${chalk.blue.underline(tx.payment_url)}`);
        }
        if (tx.va_number) {
          console.log(`  ${chalk.gray('VA Number:')}     ${chalk.bold(tx.va_number)}`);
        }
        if (tx.qr_code) {
          console.log(`  ${chalk.gray('QR Code:')}       ${tx.qr_code}`);
        }
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to create payment');
      }
    });

  payment
    .command('get <id>')
    .alias('show')
    .description('Get payment transaction details')
    .option('--json', 'Output as JSON')
    .action(async (id: string, options) => {
      const spinner = createSpinner('Fetching payment...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<PaymentTransaction>>(
          `/api/v1/payment-request/${id}`
        );
        spinner.stop();

        const tx = response.data;

        if (options.json) {
          console.log(JSON.stringify(tx, null, 2));
          return;
        }

        console.log(chalk.bold('\n💳 Payment Transaction\n'));
        console.log(`  ${chalk.gray('ID:')}            ${tx.id}`);
        console.log(`  ${chalk.gray('Invoice ID:')}    ${tx.invoice_id}`);
        console.log(`  ${chalk.gray('Amount:')}        ${formatCurrency(tx.amount)}`);
        console.log(`  ${chalk.gray('Method:')}        ${tx.payment_method}`);
        console.log(`  ${chalk.gray('Status:')}        ${statusBadge(tx.status)}`);
        console.log(`  ${chalk.gray('Created:')}       ${formatDateTime(tx.created_at)}`);
        console.log(`  ${chalk.gray('Expires:')}       ${formatDateTime(tx.expired_at)}`);
        if (tx.paid_at) {
          console.log(`  ${chalk.gray('Paid:')}          ${formatDateTime(tx.paid_at)}`);
        }
        if (tx.payment_url) {
          console.log(`  ${chalk.gray('Payment URL:')}   ${chalk.blue(tx.payment_url)}`);
        }
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch payment');
      }
    });

  payment
    .command('cancel <id>')
    .description('Cancel a payment transaction')
    .option('-y, --yes', 'Skip confirmation')
    .action(async (id: string, options) => {
      if (!options.yes) {
        const confirmed = await confirm(`Cancel payment ${id}?`);
        if (!confirmed) {
          console.log(chalk.gray('Operation cancelled.\n'));
          return;
        }
      }

      const spinner = createSpinner('Cancelling payment...');
      spinner.start();

      try {
        await paperClient.post(`/api/v1/payment-request/${id}/cancel`);
        spinner.stop();
        printSuccess(`Payment ${id} cancelled`);
      } catch (error) {
        spinner.stop();
        printError('Failed to cancel payment');
      }
    });

  payment
    .command('cc-url <invoiceId>')
    .description('Generate credit card payment URL')
    .action(async (invoiceId: string) => {
      const spinner = createSpinner('Generating credit card URL...');
      spinner.start();

      try {
        const response = await paperClient.post<ApiSuccessResponse<{ url: string }>>(
          '/api/v1/generate-cc-url',
          { invoice_id: parseInt(invoiceId) }
        );
        spinner.stop();

        console.log(chalk.bold('\n💳 Credit Card Payment URL\n'));
        console.log(`  ${chalk.blue.underline(response.data.url)}\n`);
      } catch (error) {
        spinner.stop();
        printError('Failed to generate credit card URL');
      }
    });

  // ==================== PAYMENT METHODS ====================

  payment
    .command('methods')
    .alias('ls')
    .description('List available payment methods')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching payment methods...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<PaymentMethodInfo[]>>(
          '/api/v1/payment-methods'
        );
        spinner.stop();

        const methods = response.data || [];

        if (options.json) {
          console.log(JSON.stringify(methods, null, 2));
          return;
        }

        console.log(chalk.bold('\n💳 Available Payment Methods\n'));

        // Group by category
        const grouped: Record<string, PaymentMethodInfo[]> = {};
        for (const m of methods) {
          const cat = m.category || 'Other';
          if (!grouped[cat]) grouped[cat] = [];
          grouped[cat].push(m);
        }

        for (const [category, items] of Object.entries(grouped)) {
          console.log(chalk.cyan(`  ${category}:`));
          for (const m of items) {
            const status = m.is_active ? chalk.green('●') : chalk.red('○');
            const limits =
              m.min_amount || m.max_amount
                ? chalk.gray(
                    ` (${m.min_amount ? formatCurrency(m.min_amount) : '-'} - ${
                      m.max_amount ? formatCurrency(m.max_amount) : '-'
                    })`
                  )
                : '';
            console.log(`    ${status} ${chalk.bold(m.code)} - ${m.name}${limits}`);
          }
          console.log();
        }
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch payment methods');
      }
    });

  // ==================== BALANCE ====================

  payment
    .command('balance')
    .alias('bal')
    .description('Get digital payment balance')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching balance...');
      spinner.start();

      try {
        const response = await paperClient.get<ApiSuccessResponse<DigitalBalance>>(
          '/api/v1/digital-payment-balance'
        );
        spinner.stop();

        const bal = response.data;

        if (options.json) {
          console.log(JSON.stringify(bal, null, 2));
          return;
        }

        console.log(chalk.bold('\n💰 Digital Payment Balance\n'));
        console.log(`  ${chalk.gray('Available:')}  ${chalk.green.bold(formatCurrency(bal.available_balance))}`);
        console.log(`  ${chalk.gray('Pending:')}    ${chalk.yellow(formatCurrency(bal.pending_balance))}`);
        console.log(`  ${chalk.gray('Currency:')}   ${bal.currency}`);
        console.log();
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch balance');
      }
    });

  payment
    .command('transactions')
    .alias('txs')
    .description('List balance transactions')
    .option('-p, --page <number>', 'Page number', '1')
    .option('-l, --limit <number>', 'Items per page', '20')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const spinner = createSpinner('Fetching transactions...');
      spinner.start();

      try {
        const params: ListQueryParams = {
          page: parseInt(options.page),
          per_page: parseInt(options.limit),
        };

        const response = await paperClient.get<ApiSuccessResponse<PaginatedData<BalanceTransaction>>>(
          '/api/v1/balance-transactions',
          params
        );
        spinner.stop();

        if (options.json) {
          console.log(JSON.stringify(response.data, null, 2));
          return;
        }

        const txs = response.data?.data || [];
        const meta = response.data?.meta;

        if (txs.length === 0) {
          console.log(chalk.yellow('\n  No transactions found.\n'));
          return;
        }

        console.log(chalk.bold('\n💰 Balance Transactions\n'));

        printTable(
          ['ID', 'Type', 'Amount', 'Balance After', 'Description', 'Date'],
          txs.map((tx) => [
            String(tx.id),
            tx.type === 'credit' ? chalk.green('CREDIT') : chalk.red('DEBIT'),
            (tx.type === 'credit' ? '+' : '-') + formatCurrency(tx.amount),
            formatCurrency(tx.balance_after),
            tx.description.slice(0, 25),
            formatDateTime(tx.created_at).split(',')[0],
          ])
        );

        if (meta) {
          console.log(
            chalk.gray(`  Page ${meta.current_page} of ${meta.last_page} (${meta.total} total)\n`)
          );
        }
      } catch (error) {
        spinner.stop();
        printError('Failed to fetch transactions');
      }
    });

  // ==================== WITHDRAWALS ====================

  const withdraw = payment
    .command('withdraw')
    .alias('wd')
    .description('Manage withdrawals');

  withdraw
    .command('create')
    .description('Create a withdrawal request')
    .requiredOption('-a, --amount <amount>', 'Amount to withdraw')
    .requiredOption('-b, --bank <id>', 'Withdrawal bank account ID')
    .action(async (options) => {
      const data: CreateWithdrawalInput = {
        amount: parseFloat(options.amount),
        bank_account_id: parseInt(options.bank),
      };

      const confirmed = await confirm(
        `Withdraw ${formatCurrency(data.amount)} to bank account ${data.bank_account_id}?`
      );
      if (!confirmed) {
        console.log(chalk.gray('Operation cancelled.\n'));
        return;
      }

      const spinner = createSpinner('Creating withdrawal...');
      spinner.start();

      try {
        const response = await paperClient.post<ApiSuccessResponse<WithdrawalRequest>>(
          '/api/v1/withdrawal-request',
          data as unknown as Record<string, unknown>
        );
        spinner.stop();

        const wd = response.data;
        printSuccess(`Withdrawal created (ID: ${wd.id})`);
        console.log(`  ${chalk.gray('Status:')} ${statusBadge(wd.status)}\n`);
      } catch (error) {
        spinner.stop();
        printError('Failed to create withdrawal');
      }
    });

  // ==================== OTP VERIFICATION ====================

  payment
    .command('otp')
    .description('Request OTP verification')
    .action(async () => {
      const spinner = createSpinner('Requesting OTP...');
      spinner.start();

      try {
        await paperClient.get('/api/v2/verification/request');
        spinner.stop();
        printSuccess('OTP sent! Check your registered phone/email.');
      } catch (error) {
        spinner.stop();
        printError('Failed to request OTP');
      }
    });

  // ==================== WITHDRAWAL BANK ACCOUNTS ====================

  payment
    .command('add-withdrawal-bank')
    .description('Add withdrawal bank account')
    .requiredOption('--bank <name>', 'Bank name')
    .requiredOption('--account <number>', 'Account number')
    .requiredOption('--holder <name>', 'Account holder name')
    .requiredOption('--otp <code>', 'OTP verification code')
    .action(async (options) => {
      const spinner = createSpinner('Adding withdrawal bank account...');
      spinner.start();

      try {
        await paperClient.post('/api/v2/withdrawal-bank-accounts', {
          bank_name: options.bank,
          account_number: options.account,
          account_holder_name: options.holder,
          otp: options.otp,
        });
        spinner.stop();
        printSuccess('Withdrawal bank account added');
      } catch (error) {
        spinner.stop();
        printError('Failed to add withdrawal bank account');
      }
    });

  return payment;
}
